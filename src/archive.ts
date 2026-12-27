import {inspectZip,nameOK,readMember} from './zip.mjs'
export type Entry=Awaited<ReturnType<typeof inspectZip>>[number]
export type Row={name:string,path:string,folder:boolean,item:Entry,key:number}
export function listing(entries:Entry[],dir:string,query:string){
 const folders=new Set<string>(),rows:Row[]=[]
 const q=query.toLowerCase()
 entries.forEach((item,key)=>{
  const path=item.path
  if(q?!path.toLowerCase().includes(q):!path.startsWith(dir))return
  const rest=q?path:path.slice(dir.length)
  if(!rest)return
  const slash=rest.indexOf('/')
  const folder=q?path.endsWith('/'):slash!==-1
  const name=folder&&!q?rest.slice(0,slash):rest
  const full=folder&&!q?dir+name+'/':path
  if(folder){
   if(folders.has(full))return
   folders.add(full)
  }
  rows.push({name,path:full,folder,item,key})
 })
 return rows
}
export function chosen(entries:Entry[],rows:Row[]){
 const keys=new Set(rows.filter(r=>!r.folder).map(r=>r.key))
 const dirs=new Set(rows.filter(r=>r.folder).map(r=>r.path))
 return entries.filter((e,i)=>{
  if(e.path.endsWith('/'))return false
  if(!rows.length||keys.has(i))return true
  for(let p=e.path.indexOf('/');p>=0;p=e.path.indexOf('/',p+1))
   if(dirs.has(e.path.slice(0,p+1)))return true
  return false
 })
}
export async function processEntries(file:File,entries:Entry[],extract:boolean,progress:(i:number)=>void,signal:AbortSignal){
 if(!entries.length)throw Error('No regular files to process.')
 const total=entries.reduce((s,e)=>s+e.size,0)
 if(total>134217728)throw Error('Select fewer files. The total limit is 128 MiB.')
 const seen=new Set<string>()
 const encoder=new TextEncoder()
 const names=entries.map(e=>{
  const key=e.path.normalize('NFC').toLowerCase()
  if(!nameOK(e.path)||seen.has(key))throw Error('Unsafe or duplicate path — '+e.path)
  seen.add(key)
  return encoder.encode(e.path)
 })
 const out=new Uint8Array(extract?total+names.reduce((s,n)=>s+8+n.length,0):0)
 let p=0
 function add(bytes:Uint8Array){
  new DataView(out.buffer).setUint32(p,bytes.length,true)
  out.set(bytes,p+4);p+=4+bytes.length
 }
 for(let i=0;i<entries.length;i++){
  signal.throwIfAborted()
  const e=entries[i]
  try{
   const bytes=await readMember(file,e,33554432)
   if(extract){add(names[i]);add(bytes)}
  }catch(err){throw Error(e.path+' — '+String(err))}
  if(i%20===0||i+1===entries.length){progress(i+1);await new Promise(r=>setTimeout(r,0))}
 }
 signal.throwIfAborted()
 return out
}