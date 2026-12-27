import {test,expect} from 'vitest'
import {makeZip,inspectZip,readMember} from './zip.mjs'
function file(name,data){
 const b=new Blob([new Uint8Array(data)])
 return Object.assign(b,{name})
}
test('store and recover multiple files',async()=>{
 const z=await makeZip([file('hello.txt',[97]),file('é.txt',[0,1,2]),file('empty',[])])
 const rows=await inspectZip(z)
 expect(rows.length).toBe(3)
 expect(rows[1].path).toBe('é.txt')
 expect((await readMember(z,rows[1])).join(',')).toBe('0,1,2')
 expect((await readMember(z,rows[2])).length).toBe(0)
})
for(const name of ['../bad','CON','D:x','a\\b','file.','a//b']){
 test('reject '+name,async()=>{await expect(makeZip([file(name,[1])])).rejects.toThrow()})
}
test('reject duplicates',async()=>{await expect(makeZip([file('a',[]),file('A',[])])).rejects.toThrow()})
test('reject too large',async()=>{await expect(makeZip([{size:33554433}])).rejects.toThrow()})
test('reject corruption',async()=>{
 const z=await makeZip([file('a',[42])])
 const [row]=await inspectZip(z)
 const b=new Uint8Array(await z.arrayBuffer());b[31]^=1
 await expect(readMember(new Blob([b]),row)).rejects.toThrow()
})