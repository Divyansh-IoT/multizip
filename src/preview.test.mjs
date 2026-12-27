import {test,expect} from 'vitest'
import {inspectZip,previewText,crc32,previewLimit} from './zip.mjs'
function sample(body=[49,50,51,52,53,54,55,56,57]){
 const c=35+body.length,end=c+51
 const b=new Uint8Array(end+22),v=new DataView(b.buffer)
 const w=(i,x)=>v.setUint16(i,x,true),l=(i,x)=>v.setUint32(i,x,true)
 const name=[97,46,116,120,116]
 l(0,0x04034b50);w(4,20);w(26,5);b.set(name,30);b.set(body,35)
 l(c,0x02014b50);w(c+4,20);w(c+6,20);w(c+28,5);b.set(name,c+46)
 for(const i of [14,c+16]){l(i,crc32(body));l(i+4,body.length);l(i+8,body.length)}
 l(end,0x06054b50);w(end+8,1);w(end+10,1);l(end+12,51);l(end+16,c)
 return b
}
async function read(bytes){
 const file=new Blob([bytes])
 const [entry]=await inspectZip(file)
 return previewText(file,entry)
}
test('known CRC-32 vector',()=>expect(crc32([49,50,51,52,53,54,55,56,57])).toBe(0xcbf43926))
for(const [label,body,value] of [['empty',[],''],['UTF8',[195,169],'é'],['ASCII',undefined,'123456789'],['markup',[60,98,62],'<b>']])
 test(label,async()=>expect(await read(sample(body))).toBe(value))
for(const pos of [0,6,8,14,18,22,26,28,30,35]){
 test('reject altered byte '+pos,async()=>{
  const b=sample();b[pos]^=1
  await expect(read(b)).rejects.toThrow()
 })
}
for(const body of [[0],[255],[226,128,174],Array(65537).fill(97)])
 test('reject unsafe bytes '+body[0],async()=>{await expect(read(sample(body))).rejects.toThrow()})
for(const [field,value] of [['method',8],['flags',1],['flags',8],['path','run.exe']])
 test('deny '+field+' '+value,()=>expect(Boolean(previewLimit({method:0,flags:0,path:'a.txt',size:1,packed:1,[field]:value}))).toBe(true))
test('exact limit',async()=>expect((await read(sample(Array(65536).fill(97)))).length).toBe(65536))
