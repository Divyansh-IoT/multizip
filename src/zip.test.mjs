import {test,expect} from 'vitest'
import {inspectZip} from './zip.mjs'
function fixture(name=[97],flags=0){
 const c=30+name.length,e=c+46+name.length
 const bytes=new Uint8Array(e+22),d=new DataView(bytes.buffer)
 const w=(p,v)=>d.setUint16(p,v,true),l=(p,v)=>d.setUint32(p,v,true)
 l(0,0x04034b50);w(4,20);w(6,flags);w(26,name.length);bytes.set(name,30)
 l(c,0x02014b50);w(c+4,20);w(c+6,20);w(c+8,flags);w(c+28,name.length);bytes.set(name,c+46)
 l(e,0x06054b50);w(e+8,1);w(e+10,1);l(e+12,e-c);l(e+16,c)
 return {bytes,c,e,w,l}
}
test('ASCII and UTF-8 paths',async()=>{
 for(const [bytes,path] of [[[97],'a'],[[0xc3,0xa9],'é'],[[97,47,98],'a/b']]){
  const rows=await inspectZip(new Blob([fixture(bytes,2048).bytes]))
  expect(rows[0].path).toBe(path)
 }
})
test('reads encryption flag without opening data',async()=>{
 const f=fixture([97],1)
 expect((await inspectZip(new Blob([f.bytes])))[0].encrypted).toBe(true)
})
test('empty archive and comment',async()=>{
 const bytes=new Uint8Array(25)
 bytes.set([80,75,5,6]);bytes.set([3,0,97,98,99],20)
 expect((await inspectZip(new Blob([bytes]))).length).toBe(0)
})
for(const [label,edit] of Object.entries({
 split:f=>f.w(f.e+4,1),
 zip64:f=>f.l(f.c+24,0xffffffff),
 truncated:f=>f.w(f.e+20,3),
 mismatch:f=>f.w(f.e+8,2),
 excessive:f=>{f.w(f.e+8,10001);f.w(f.e+10,10001)},
 oversized:f=>f.l(f.e+12,4194305),
 offset:f=>f.l(f.e+16,5),
 packed:f=>f.l(f.c+20,42),
 signature:f=>f.l(f.c,0),
 path:f=>f.w(f.c+28,9),
 comment:f=>f.w(f.c+32,1),
 extra:f=>f.w(f.c+30,1)
})){
 test('rejects '+label,async()=>{
  const f=fixture();edit(f)
  await expect(inspectZip(new Blob([f.bytes]))).rejects.toThrow()
 })
}
for(const [label,bytes,flags] of [['NUL',[0],0],['bad UTF8',[255],2048],['legacy',[255],0],['bidi',[226,128,174],2048],['long',Array(1025).fill(97),0]]){
 test('rejects '+label,async()=>{
  await expect(inspectZip(new Blob([fixture(bytes,flags).bytes]))).rejects.toThrow()
 })
}
