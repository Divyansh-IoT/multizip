import {useEffect,useMemo,useRef,useState} from 'react'
import {invoke} from '@tauri-apps/api/core'
import {Archive,FolderOpen,FolderOutput,PackagePlus,FileCheck2,BookOpen,Search,Info,Sun,Moon,ArrowUp,Folder,FileText,File as FileIcon,ChevronRight,LockKeyhole,X,FileImage} from 'lucide-react'
import {useTheme} from './theme'
import {inspectZip,makeZip,readMember} from './zip.mjs'
import {listing,chosen,processEntries,type Entry,type Row} from './archive'
const fmt=(n:number)=>n.toLocaleString()
const size=(n:number)=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB'
function stamp(e:Entry){
 const d=e.date,t=e.time
 return d?[(d>>9)+1980,(d>>5)&15,d&31].map(n=>String(n).padStart(2,'0')).join('-')+' '+[t>>11,(t>>5)&63].map(n=>String(n).padStart(2,'0')).join(':'):'—'
}
const method=(e:Entry)=>e.method===8?'Deflate':e.method===0?'Store':'#'+e.method
const crc=(e:Entry)=>e.crc.toString(16).toUpperCase().padStart(8,'0')
const cols=['Name','Size','Packed','Type','Modified','CRC32']
const kind=(r:Row)=>r.folder?'Folder':r.name.includes('.')?r.name.split('.').pop()!.toUpperCase()+' file':'File'
const value=(r:Row,i:number)=>[r.name,r.item.size,r.item.packed,kind(r),stamp(r.item),crc(r.item)][i]
export default function App(){
 const {theme,choose,warning}=useTheme()
 const [file,setFile]=useState<File>()
 const [entries,setEntries]=useState<Entry[]>([])
 const [dir,path]=useState(''),[query,search]=useState('')
 const [selection,select]=useState<number[]>([])
 const [sort,order]=useState(0),[asc,ascending]=useState(true)
 const [status,report]=useState('Ready'),[busy,lock]=useState(false)
 const [popup,show]=useState(''),[body,content]=useState('')
 const [menu,toggle]=useState(''),[drag,hover]=useState(false)
 const [files,pick]=useState<File[]>([]),[compress,setCompress]=useState(true)
 const [page,go]=useState(0)
 const open=useRef<HTMLInputElement>(null),add=useRef<HTMLInputElement>(null),find=useRef<HTMLInputElement>(null)
 const dialog=useRef<HTMLDialogElement>(null),abort=useRef<AbortController|null>(null),anchor=useRef(-1)
 const [cancelable,allowCancel]=useState(false)
 const rows=useMemo(()=>listing(entries,dir,query).sort((a,b)=>{
  if(a.folder!==b.folder)return a.folder?-1:1
  const x=value(a,sort),y=value(b,sort)
  return (asc?1:-1)*(typeof x==='number'?x-Number(y):String(x).localeCompare(String(y),undefined,{numeric:true}))
 }),[entries,dir,query,sort,asc])
 const selected=new Set(selection),marked=rows.filter(r=>selected.has(r.key))
 const one=marked.length===1?marked[0]:undefined
 const targets=useMemo(()=>chosen(entries,marked),[entries,selection,dir,query])
 const sum=entries.reduce((s,e)=>s+e.size,0)
 const reset=()=>{select([]);go(0);anchor.current=-1}
 function navigate(folder:string){path(folder);search('');reset()}
 function up(){if(query)navigate(dir);else navigate(dir.slice(0,-1).split('/').slice(0,-1).map(x=>x+'/').join(''))}
 function message(title:string,text:string){content(text);show(title)}
 useEffect(()=>{if(popup&&!dialog.current?.open)dialog.current?.showModal();if(!popup&&dialog.current?.open)dialog.current.close()},[popup])
 async function work(fn:()=>Promise<void>){
  if(busy)return
  lock(true);toggle('');report('Working…')
  try{await fn()}catch(e){
   if(abort.current?.signal.aborted)report('Cancelled before writing files.')
   else{report('Operation failed');message('Operation failed',e instanceof Error?e.message:String(e))}
  }finally{abort.current=null;allowCancel(false);lock(false)}
 }
 async function load(f:File){
  const data=await inspectZip(f)
  setEntries(data);setFile(f);navigate('');report('Opened '+f.name)
 }
 function view(row:Row){
  if(row.folder){navigate(row.path);return}
  void work(async()=>{
   if(!file)return
   if(row.item.size>65536||!/[.](txt|md|log|csv|json|ini)$/i.test(row.name))throw Error('View supports UTF-8 text files up to 64 KiB (TXT, MD, LOG, CSV, JSON, INI).')
   const bytes=await readMember(file,row.item)
   const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
   if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(text))throw Error('Unsupported control characters.')
   message('View · '+row.name,text||'(Empty file)');report('Entry CRC-32 matched')
  })
 }
 function run(extract:boolean){
  if(!file||!targets.length)return
  void work(async()=>{
   const controller=new AbortController();abort.current=controller;allowCancel(true)
   const bytes=await processEntries(file,targets,extract,n=>report('Checking '+n+' / '+targets.length),controller.signal)
   allowCancel(false)
   if(!extract){report('CRC check passed');message('Test results',fmt(targets.length)+' files passed size and CRC-32 checks. This does not check for malware.');return}
   report('Choose a parent folder. Existing files will remain unchanged.')
   const folder=await invoke<string|null>('extract',bytes)
   report(folder?'Extracted '+targets.length+' files':'Extraction cancelled')
   if(folder)message('Extraction complete',fmt(targets.length)+' files written to\n'+folder+'\n\nOriginal ZIP retained. No malware scan was run.')
  })
 }
 function create(){
  show('')
  void work(async()=>{
   const blob=await makeZip(files,compress)
   const archive=new File([blob],'MultiZIP.zip')
   const data=await inspectZip(archive)
   for(const e of data)await readMember(archive,e,33554432)
   const saved=await invoke<string|null>('save_zip',new Uint8Array(await blob.arrayBuffer()))
   if(saved){
    await load(new File([blob],saved.split(/[\\/]/).pop()||'MultiZIP.zip'))
    report('Created '+saved)
   }else report('Save cancelled')
  })
 }
 const info=()=>message('Archive information',file?[file.name,'Classic ZIP · '+fmt(entries.length)+' entries','Archive size  '+fmt(file.size)+' bytes','Unpacked  '+fmt(sum)+' bytes','Encrypted  '+entries.filter(e=>e.encrypted).length,'Methods  '+[...new Set(entries.map(method))].join(', '),one&&!one.folder?'Selected  '+one.path+' · CRC32 '+crc(one.item):'','No malware scan performed.'].join('\n'):'MultiZIP 0.2 · Windows x64\nExtract. Organize. Optimize.\n\nOpen a classic ZIP or use Add to build a new ZIP. RAR and encrypted archives cannot be extracted.')
 const about=()=>message('About MultiZIP','MultiZIP 0.2 · Windows x64\n\nOpen a ZIP with Ctrl+O. Add files to a new ZIP with Ctrl+N. Select files with Ctrl or Shift. Double-click to browse folders or view text. Use Ctrl+A to select the current list.\n\nExtract To and Test process selected files or the whole archive if nothing is selected. Empty directories are omitted. Limits are 32 MiB per file and 128 MiB per operation. ZIP64, split and encrypted entries are unsupported.')
 const tools=[
  ['Open',FolderOpen,'#c88710',()=>open.current?.click(),false,'Ctrl+O'],
  ['Add',PackagePlus,'#29864a',()=>add.current?.click(),false,'Ctrl+N · Create a new ZIP'],
  ['Extract To',FolderOutput,'#287dca',()=>run(true),!targets.length,'Alt+E'],
  ['Test',FileCheck2,'#168c70',()=>run(false),!targets.length,'Alt+T'],
  ['View',BookOpen,'#7054b8',()=>one&&view(one),!one,'Enter'],
  ['Find',Search,'#267cca',()=>{find.current?.focus();find.current?.select()},!file,'Ctrl+F'],
  ['Info',Info,'#3475c2',info,false,'Archive properties']
 ] as const
 const menus:Record<string,number[]>={File:[0,1,6],Commands:[2,3,4],Tools:[5,6],Options:[],Help:[]}
 function activate(i:number){toggle('');if(!busy&&!tools[i][4])tools[i][3]()}
 useEffect(()=>{
  function keys(e:KeyboardEvent){
   if(popup||busy)return
   const key=e.key.toLowerCase()
   if(key==='escape'){toggle('');if(query)navigate(dir);else select([]);return}
   const idx=e.ctrlKey?['o','n','','','','f'].indexOf(key):e.altKey?['','','e','t'].indexOf(key):-1
   if(idx>=0){e.preventDefault();activate(idx);return}
   if(e.target instanceof HTMLInputElement)return
   if(e.ctrlKey&&key==='a'){e.preventDefault();select(rows.map(r=>r.key))}
   if(key==='backspace'){e.preventDefault();up()}
   if(key==='enter'&&one&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();view(one)}
  }
  window.addEventListener('keydown',keys);return()=>window.removeEventListener('keydown',keys)
 })
 function mark(index:number,extend:boolean,multi:boolean){
  const key=rows[index].key
  if(extend&&anchor.current>=0)select(rows.slice(Math.min(index,anchor.current),Math.max(index,anchor.current)+1).map(r=>r.key))
  else{anchor.current=index;select(multi?selected.has(key)?selection.filter(x=>x!==key):[...selection,key]:[key])}
 }
 return <main data-theme={theme} onClick={()=>toggle('')} onDragOver={e=>{e.preventDefault();if(!busy)hover(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))hover(false)}} onDrop={e=>{
  e.preventDefault();hover(false);if(busy)return
  const items=Array.from(e.dataTransfer.files)
  if(items.length===1&&/\.zip$/i.test(items[0].name))void work(()=>load(items[0]))
  else if(items.length){pick(items);show('Create ZIP')}
 }}>
 <input type="file" hidden ref={open} accept=".zip" aria-label="Open ZIP file" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void work(()=>load(f))}}/>
 <input type="file" hidden ref={add} multiple aria-label="Add files to new ZIP" onChange={e=>{const items=Array.from(e.target.files||[]);e.target.value='';if(items.length){pick(items);show('Create ZIP')}}}/>
 <nav aria-label="Main menu"><strong><Archive size={17}/>MultiZIP</strong>
 {Object.keys(menus).map(m=><div className="menu" key={m}>
 <button aria-expanded={menu===m} disabled={busy} onClick={e=>{e.stopPropagation();toggle(menu===m?'':m)}}>{m}</button>
 {menu===m&&<aside>{menus[m].map(i=><button key={i} disabled={tools[i][4]} onClick={()=>activate(i)}>{tools[i][0]}<small>{tools[i][5]}</small></button>)}
 {m==='File'&&<button disabled={!file} onClick={()=>{setFile(undefined);setEntries([]);navigate('');report('Ready')}}>Close archive</button>}
 {m==='Options'&&<button onClick={()=>choose(theme==='dark'?'light':'dark')}>Use {theme==='dark'?'light':'dark'} theme</button>}
 {m==='Help'&&<button onClick={about}>About &amp; shortcuts</button>}</aside>}</div>)}
 <button className="push" aria-label="Switch theme" onClick={()=>choose(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={16}/>:<Moon size={16}/>}</button>
 </nav>
 <div className="tools" role="toolbar" aria-label="Archive actions">{tools.map(([label,Icon,color,,disabled,hint],i)=>
 <button key={label} title={hint} disabled={busy||disabled} onClick={()=>activate(i)}><Icon size={29} strokeWidth={1.8} style={{color}}/>{label}</button>)}
 <div className="summary">{file?<><b>{file.name}</b><small>ZIP archive · {size(file.size)}</small></>:<><b>Local workspace</b><small>ZIP archives</small></>}</div></div>
 <div className="address"><button disabled={busy||(!dir&&!query)} aria-label="Up one level" onClick={up}><ArrowUp size={18}/></button>
 <div className="crumb"><Archive size={16}/><button disabled={busy} onClick={()=>file?navigate(''):activate(0)}>{file?.name||'Open an archive'}</button>
 {dir.split('/').filter(Boolean).map((s,i)=><span key={i}><ChevronRight size={13}/><button disabled={busy} onClick={()=>navigate(dir.split('/').slice(0,i+1).join('/')+'/')}>{s}</button></span>)}</div>
 <label><Search size={15}/><input type="search" ref={find} disabled={busy||!file} placeholder="Search archive" aria-label="Search archive" value={query} onChange={e=>{search(e.target.value);reset()}}/></label></div>
 <div className="grid" key={page+'-'+dir} onClick={e=>{if(e.target===e.currentTarget)select([])}}>
 <table aria-label="Archive contents"><thead><tr>{cols.map((c,i)=><th key={c} aria-sort={sort===i?asc?'ascending':'descending':'none'}><button onClick={()=>{ascending(i===sort?!asc:true);order(i);go(0);anchor.current=-1}}>{c}{sort===i?(asc?' ↑':' ↓'):''}</button></th>)}</tr></thead>
 <tbody>
 {!!(dir||query)&&!page&&<tr><td colSpan={6}><button onClick={up}><Folder size={17} fill="#f7ca5d" color="#bc8519"/> ..</button></td></tr>}
 {rows.slice(page*200,page*200+200).map((r,i)=>{
 const Glyph=r.folder?Folder:r.item.encrypted?LockKeyhole:/[.](jpg|png|gif)$/i.test(r.name)?FileImage:/[.](txt|md|json|log)$/i.test(r.name)?FileText:FileIcon
 return <tr key={r.key} tabIndex={0} aria-selected={selected.has(r.key)} 
 onClick={e=>mark(page*200+i,e.shiftKey,e.ctrlKey||e.metaKey)} onDoubleClick={()=>!busy&&view(r)}
 onKeyDown={e=>{if(e.key==='Enter'){e.stopPropagation();if(!busy)view(r);return}if(e.key===' '){e.preventDefault();mark(page*200+i,e.shiftKey,true)}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const el=e.key==='ArrowUp'?e.currentTarget.previousElementSibling:e.currentTarget.nextElementSibling;if(el instanceof HTMLElement&&el.tabIndex===0){el.focus();mark(page*200+i+(e.key==='ArrowUp'?-1:1),e.shiftKey,false)}}}}>
 <td title={r.path}><span><Glyph size={17} fill={r.folder?'#f7ca5d':'none'} color={r.folder?'#bc8519':'var(--blue)'}/><bdi>{r.name}</bdi></span></td>
 <td>{!r.folder&&fmt(r.item.size)}</td><td>{!r.folder&&fmt(r.item.packed)}</td><td>{kind(r)}</td><td>{!r.folder&&stamp(r.item)}</td><td>{!r.folder&&crc(r.item)}</td></tr>
 })}</tbody></table>
 {!rows.length&&<div className="empty">{!file?<><div className="art"><Archive size={44}/></div><h1>Open a ZIP archive</h1><p>Drop a ZIP here to browse it, or add files to create a new archive.</p><div><button disabled={busy} className="primary" onClick={()=>activate(0)}>Open ZIP</button> <button className="secondary" disabled={busy} onClick={()=>activate(1)}>Add files</button></div></>:<p>{query?'No matching paths':'This folder is empty'}</p>}</div>}
 </div>
 {rows.length>200&&<div className="pages"><button disabled={!page} onClick={()=>go(page-1)}>Previous</button> {page+1} / {Math.ceil(rows.length/200)} <button disabled={(page+1)*200>=rows.length} onClick={()=>go(page+1)}>Next</button></div>}
 <footer><span role="status">{warning?'Theme preference could not be saved':status}</span>{cancelable&&<button onClick={()=>abort.current?.abort()}>Cancel</button>}
 <span>{marked.length?marked.length+' selected · '+size(targets.reduce((s,e)=>s+e.size,0)):'No selection'}</span><span>{entries.length} entries · {size(sum)}</span></footer>
 {drag&&<div className="drop">Drop ZIP to open or files to add</div>}
 <dialog ref={dialog} onCancel={()=>show('')}><header><h2>{popup}</h2><button aria-label="Close" onClick={()=>show('')}><X size={17}/></button></header>
 {popup==='Create ZIP'?<><p>Create a new archive from {files.length} files ({size(files.reduce((n,f)=>n+f.size,0))}). The open archive will stay unchanged.</p>
 <ul>{files.map((f,i)=><li key={i}>{f.name}</li>)}</ul>
 <label><input type="checkbox" checked={compress} onChange={e=>setCompress(e.target.checked)}/> Use Deflate when it reduces size</label>
 <p>500 files · 32 MiB total · Choose an unused ZIP name.</p>
 <button className="primary" onClick={create}>Save ZIP…</button></>:<><pre>{body}</pre><button className="primary" onClick={()=>show('')}>OK</button></>}</dialog>
 </main>
}