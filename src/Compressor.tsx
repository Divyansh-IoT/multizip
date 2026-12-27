import {useState} from 'react'
import {makeZip,inspectZip,readMember} from './zip.mjs'
import {Button} from './components/ui/button'
export function Compressor(){
 const [files,pick]=useState<File[]>([])
 const [msg,report]=useState('')
 const [busy,lock]=useState(false)
 const [compress,set]=useState(false)
 async function build(){
  lock(true);report('Creating and checking ZIP…')
  try{
   const blob=await makeZip(files,compress)
   const entries=await inspectZip(blob)
   for(const entry of entries)await readMember(blob,entry,33554432)
   const a=document.createElement('a')
   const url=URL.createObjectURL(blob)
   a.href=url;a.download='MultiZIP.zip';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),60000)
   report('ZIP checked. Download requested. Check your downloads to confirm it saved.')
  }catch(e){report(e instanceof Error?e.message:'Creation failed.')}
  finally{lock(false)}
 }
 return <article><h3>Create ZIP</h3>
 <p>Up to 500 files, 32 MiB total. File names only. Modified dates are reset.</p>
 <input aria-label="Choose files" type="file" multiple disabled={busy} className="my-5 block" onChange={e=>{pick(Array.from(e.currentTarget.files||[]));report('')}}/>
 <label><input type="checkbox" disabled={busy} checked={compress} onChange={e=>set(e.target.checked)}/> Try Deflate compression</label>
 <p>{files.length} files · {files.reduce((s,f)=>s+f.size,0).toLocaleString()} bytes</p>
 <Button disabled={busy||!files.length} className="mt-4 border disabled:opacity-50" onClick={build}>Create ZIP</Button>
 <p role="status">{msg}</p></article>
}