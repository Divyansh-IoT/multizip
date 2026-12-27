import {useState} from 'react'
import {inspectZip,previewText,previewLimit} from './zip.mjs'
import {Button} from './components/ui/button'
type Entry=Awaited<ReturnType<typeof inspectZip>>[number]
export function Explorer(){
 const [rows,setRows]=useState<Entry[]>([])
 const [busy,setBusy]=useState(false)
 const [message,report]=useState('Select a ZIP to inspect its directory locally.')
 const [query,filter]=useState('')
 const [page,go]=useState(0)
 const [loaded,ready]=useState(false)
 const [source,setSource]=useState<File>()
 const [preview,show]=useState<{name:string,text:string,ok:boolean}>()
 async function openText(e:Entry){
  if(!source||busy)return
  setBusy(true);show(undefined)
  try{show({name:e.path,text:await previewText(source,e),ok:true})}
  catch(err){show({name:e.path,text:err instanceof Error?err.message:'Preview unavailable',ok:false})}
  finally{setBusy(false)}
 }
 async function inspect(file:File){
  setSource(file);show(undefined)
  setBusy(true);setRows([]);ready(false);filter('');go(0);report('Reading directory…')
  try{
   const entries=await inspectZip(file)
   setRows(entries);ready(true)
   report(file.name+' · '+entries.length+' entries · '+file.size.toLocaleString()+' bytes on disk · '+entries.reduce((n,e)=>n+e.size,0).toLocaleString()+' bytes declared')
  }catch(e){report(e instanceof Error?e.message:'Could not read the selected file.')}
  finally{setBusy(false)}
 }
 const needle=query.toLowerCase()
 const found=rows.filter(e=>e.path.toLowerCase().includes(needle))
 return <article>
  <h3>ZIP directory</h3>
  <p>Preview stored UTF-8 text up to 64 KiB. No malware scan or archive-wide integrity check.</p>
  <input className="my-4 max-w-full file:cursor-pointer file:rounded-lg file:bg-[var(--selected)] file:p-3 file:mr-3" type="file" accept=".zip" aria-label="Choose ZIP file" disabled={busy} onChange={e=>{
    const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void inspect(f)
  }}/>
  <p role="status" className="break-all">{message}</p>
  {preview&&<section aria-label="Plain text preview" className="border rounded-lg p-4">
   <Button onClick={()=>show(undefined)}>Close preview</Button>
   <h3 className="break-all"><bdi>{preview.name}</bdi></h3>
   <p role="status">{preview.ok?'Entry CRC-32 matched. No malware scan.':'Preview blocked'}</p>
   <pre className="whitespace-pre-wrap break-all max-h-64 overflow-auto text-sm" tabIndex={0}>{preview.text||'(Empty text file)'}</pre>
  </section>}
  {loaded&&rows.length>0&&<>
   <input type="search" className="w-full border p-2 rounded-lg my-4" aria-label="Filter paths" placeholder="Filter paths" value={query} onChange={e=>{filter(e.target.value);go(0)}}/>
   <div className="overflow-auto"><table className="w-full text-sm text-left tabular-nums">
    <thead><tr>{['Path','Packed (B)','Size (B)','Encrypted','Method','Preview'].map(h=><th className="p-2" key={h}>{h}</th>)}</tr></thead>
    <tbody>{found.slice(page*50,page*50+50).map((e,i)=><tr key={i} className="border-t border-[var(--line)]">
     <td className="p-2 break-all whitespace-pre-wrap"><bdi>{e.path}</bdi></td>
     <td className="p-2">{e.packed.toLocaleString()}</td><td className="p-2">{e.size.toLocaleString()}</td><td className="p-2">{e.encrypted?'Yes':'No'}</td>
     <td className="p-2">{e.method===0?'Stored':e.method===8?'Deflate':e.method}</td>
     <td className="p-2">{previewLimit(e)||<Button className="border" disabled={busy} aria-label={'Preview '+e.path} onClick={()=>void openText(e)}>Preview</Button>}</td>
    </tr>)}</tbody>
   </table></div>
   <div className="mt-4 flex items-center justify-between">
    <Button disabled={!page} className="disabled:opacity-40" onClick={()=>go(page-1)}>Previous</Button>
    <span role="status">{found.length? (page*50+1)+'–'+Math.min(found.length,page*50+50)+' of '+found.length:'No matches'}</span>
    <Button disabled={(page+1)*50>=found.length} className="disabled:opacity-40" onClick={()=>go(page+1)}>Next</Button>
   </div>
  </>}
 </article>
}
