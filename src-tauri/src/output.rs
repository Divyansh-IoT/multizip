use std::{fs, io::Write, path::{Path,PathBuf}};
use tauri::ipc::{Request,InvokeBody};

fn payload<'a>(req: &'a Request<'_>) -> Result<&'a [u8],String> {
    match req.body() {
        InvokeBody::Raw(bytes) if !bytes.is_empty() && bytes.len() <= 136_000_000 => Ok(bytes.as_slice()),
        _ => Err("Missing data or size limit exceeded".into()),
    }
}

fn clean(name: &str) -> bool {
    !name.is_empty() && name.encode_utf16().count() <= 240 && name.split('/').count() <= 32 &&
    name.split('/').all(|s| {
        let base = s.split('.').next().unwrap_or("").trim().to_ascii_uppercase();
        !s.is_empty() && !s.ends_with(' ') && !s.ends_with('.') &&
        !s.chars().any(|c| c.is_control() || "\\:<>\"|?*".contains(c) ||
            matches!(c,'\u{202a}'..='\u{202e}'|'\u{2066}'..='\u{2069}')) &&
        !matches!(base.as_str(),"AUX"|"CON"|"CONOUT$"|"CONIN$"|"PRN"|"NUL"|"CLOCK$") &&
        !["COM","LPT"].iter().any(|p|base.strip_prefix(*p).is_some_and(|n|
            n.chars().count()==1 && "0123456789¹²³".contains(n)))
    })
}

fn take<'a>(data:&mut &'a [u8], len:usize)->Result<&'a [u8],String>{
    if data.len()<len {return Err("Incomplete extraction data".into());}
    let (part,rest)=data.split_at(len);
    *data=rest;
    Ok(part)
}
fn field<'a>(data:&mut &'a [u8])->Result<&'a [u8],String>{
    let len=u32::from_le_bytes(take(data,4)?.try_into().unwrap()) as usize;
    take(data,len)
}
fn create(path:&Path,bytes:&[u8])->Result<(),String>{
    let mut file=fs::OpenOptions::new().write(true).create_new(true).open(path)
        .map_err(|e|format!("Cannot create file. No overwrites allowed. {e}"))?;
    file.write_all(bytes).and_then(|_|file.sync_all()).map_err(|e|e.to_string())
}
fn unpack(parent:&Path,mut data:&[u8])->Result<PathBuf,String>{
    let free=fs2::available_space(parent).map_err(|e|e.to_string())?;
    if free<data.len() as u64+4_194_304{return Err("Insufficient free space".into());}
    let root=tempfile::Builder::new().prefix("MultiZIP-").tempdir_in(parent).map_err(|e|e.to_string())?;
    let mut count=0;
    while !data.is_empty(){
        count+=1;
        let name=std::str::from_utf8(field(&mut data)?).map_err(|e|e.to_string())?;
        let bytes=field(&mut data)?;
        if !clean(name) || count>10000 || bytes.len()>33_554_432{return Err(format!("Blocked path or extraction limit at item {count}"));}
        let mut path=root.path().to_owned();
        let mut parts=name.split('/').peekable();
        while let Some(part)=parts.next(){
            path.push(part);
            if parts.peek().is_some(){
                match fs::create_dir(&path){
                    Ok(())=>{},
                    Err(e) if e.kind()==std::io::ErrorKind::AlreadyExists=>{},
                    Err(e)=>return Err(e.to_string())
                }
                let m=fs::symlink_metadata(&path).map_err(|e|e.to_string())?;
                if !m.is_dir() || m.file_type().is_symlink(){return Err("Blocked non-directory".into());}
                #[cfg(windows)]
                if std::os::windows::fs::MetadataExt::file_attributes(&m)&0x400!=0{return Err("Blocked reparse point".into());}
            }
        }
        create(&path,bytes).map_err(|e|format!("{name} — {e}"))?;
    }
    if count==0{return Err("No files selected".into());}
    Ok(root.keep())
}
#[tauri::command]
pub async fn extract(request: Request<'_>)->Result<Option<String>,String>{
    let data=payload(&request)?.to_vec();
    tauri::async_runtime::spawn_blocking(move || {
        let Some(parent)=rfd::FileDialog::new().set_title("Choose parent for a new MultiZIP folder").pick_folder() else{return Ok(None);};
        unpack(&parent,&data).map(|p|Some(p.display().to_string()))
    }).await.map_err(|e|e.to_string())?
}
#[tauri::command]
pub async fn save_zip(request: Request<'_>)->Result<Option<String>,String>{
    let data=payload(&request)?.to_vec();
    if !data.starts_with(b"PK\x03\x04") || data.len()>35_000_000 {return Err("Invalid ZIP output".into());}
    tauri::async_runtime::spawn_blocking(move || -> Result<Option<String>,String> {
        let Some(p)=rfd::FileDialog::new().set_title("Save new ZIP under an unused name").add_filter("ZIP",&["zip"]).set_file_name("MultiZIP.zip").save_file() else{return Ok(None);};
        if !p.extension().is_some_and(|s|s.eq_ignore_ascii_case("zip")){return Err("Choose a .zip name".into());}
        let mut tmp=tempfile::NamedTempFile::new_in(p.parent().ok_or("Invalid folder")?).map_err(|e|e.to_string())?;
        tmp.write_all(&data).and_then(|_|tmp.as_file().sync_all()).map_err(|e|e.to_string())?;
        tmp.persist_noclobber(&p).map_err(|e|format!("Choose a new name. {e}"))?;
        Ok(Some(p.display().to_string()))
    }).await.map_err(|e|e.to_string())?
}

#[cfg(test)]
mod tests {
 use super::*;
 #[test] fn unsafe_names(){
    for s in ["../a","a/../b","a:b","NUL.txt","a/COM¹","x\\y","/a","a//x","x.","dir/..","C:/test"] {assert!(!clean(s),"{s}");}
    assert!(clean("folder/a.txt"));
 }
 #[test] fn extracts_and_rolls_back(){
    let tmp=tempfile::tempdir().unwrap();
    let record=b"\x07\0\0\0a/x.txt\x02\0\0\0ok";
    let output=unpack(tmp.path(),record).unwrap();
    assert_eq!(fs::read(output.join("a/x.txt")).unwrap(),b"ok".to_vec());
    assert!(unpack(tmp.path(),&record.repeat(2)).is_err());
    assert!(unpack(tmp.path(),&record[..10]).is_err());
    assert_eq!(tmp.path().read_dir().unwrap().count(),1);
 }
}