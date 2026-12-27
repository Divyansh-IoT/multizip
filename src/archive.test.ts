import {test,expect} from 'vitest'
import {listing,chosen,processEntries} from './archive'
import {makeZip,inspectZip} from './zip.mjs'
async function source(){
 const z=await makeZip(['folder/a.txt','folder/b.txt','root.txt'].map(name=>({name,size:2,arrayBuffer:async()=>new Uint8Array([65,66]).buffer})))
 return new File([z],'archive.zip')
}
test('folder selection and extraction payload',async()=>{
 const f=await source(),items=await inspectZip(f)
 const rows=listing(items,'','')
 expect(rows.map(x=>x.name)).toEqual(['folder','root.txt'])
 expect(chosen(items,[rows[0]])).toHaveLength(2)
 const out=await processEntries(f,[items[2]],true,()=>{},new AbortController().signal)
 expect([...out]).toEqual([8,0,0,0,114,111,111,116,46,116,120,116,2,0,0,0,65,66])
})
test('cancel before output and block duplicates',async()=>{
 const f=await source(),items=await inspectZip(f)
 const stop=new AbortController()
 await expect(processEntries(f,[items[0],items[0]],true,()=>{},stop.signal)).rejects.toThrow('duplicate')
 stop.abort()
 await expect(processEntries(f,items,true,()=>{},stop.signal)).rejects.toThrow()
})