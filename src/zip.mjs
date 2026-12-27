// Only reads the tail and central directory. Never use these names for extraction.
export async function inspectZip(file) {
 const reject = message => { throw new Error(message) }
 const bad = () => reject('Missing or inconsistent ZIP directory.')
 if(file.size < 22) bad()
 if(file.size >= 0xffffffff) reject('Files of 4 GiB or larger and ZIP64 are unsupported.')
 const start=Math.max(0,file.size-65557)
 const tail=new DataView(await file.slice(start).arrayBuffer())
 let end=tail.byteLength-22
 for(;end>=0;end--){
  if(tail.getUint32(end,true)===0x06054b50 &&
     end+22+tail.getUint16(end+20,true)===tail.byteLength) break
 }
 if(end<0) bad()
 const count=tail.getUint16(end+10,true)
 const length=tail.getUint32(end+12,true)
 const offset=tail.getUint32(end+16,true)
 if(tail.getUint32(end+4,true)!==0 || tail.getUint16(end+8,true)!==count ||
    count===65535 || length===0xffffffff || offset===0xffffffff)
   reject('Split ZIP and ZIP64 are unsupported.')
 if(count>10000 || length>4194304) reject('Directory exceeds 10,000 entries or 4 MiB.')
 if(offset+length!==start+end || count*46>length || (!count && offset)) bad()
 const data=new DataView(await file.slice(offset,offset+length).arrayBuffer())
 let p=0
 const entries=[]
 for(let i=0;i<count;i++){
  if(p+46>data.byteLength || data.getUint32(p,true)!==0x02014b50) bad()
  const word=k=>data.getUint16(p+k,true)
  const long=k=>data.getUint32(p+k,true)
  const flags=word(8), packed=long(20), size=long(24), n=word(28)
  const next=p+46+n+word(30)+word(32)
  if(word(34)||[size,packed,long(42)].includes(0xffffffff)) reject('Split ZIP and ZIP64 are unsupported.')
  if(!n || next>data.byteLength || long(42)+30+n+packed>offset) bad()
  if(n>1024) reject('A path exceeds the 1,024-byte display limit.')
  const bytes=new Uint8Array(data.buffer,p+46,n)
  const raw=String.fromCharCode(...bytes)
  let path=raw
  if(bytes.some(x=>x>127)){
   if(!(flags&2048)) reject('Legacy non-ASCII names are unsupported.')
   try{path=decodeURIComponent(raw.replace(/./gs,c=>'%'+c.charCodeAt(0).toString(16).padStart(2,'0')))}
   catch{reject('Invalid UTF-8 entry name.')}
  }
  if(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(path)) reject('Control characters in an entry name.')
  entries.push({date:word(14),time:word(12),path,packed,size,encrypted:Boolean(flags&1),flags,method:word(10),crc:long(16),local:long(42),directory:offset,raw})
  p=next
 }
 if(p!==length) bad()
 return entries
}

export function previewLimit(e){
 if(e.flags&1) return 'Encrypted'
 if(e.method!==0) return 'Stored only'
 if(e.flags&~2048) return 'Unsupported flags'
 if(e.size!==e.packed || e.size>65536) return 'Size limit'
 if(!/\.(txt|md|log|csv|json|ini)$/i.test(e.path)) return 'Text only'
 return ''
}
export function crc32(bytes){
 let crc=0xffffffff
 for(const b of bytes){
  crc^=b
  for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 return (~crc)>>>0
}
export async function previewText(file,e){
 const reason=previewLimit(e)
 if(reason) throw Error(reason)
 const fail=()=>{throw Error('Local ZIP header does not match the directory.')}
 const pos=e.local
 const header=new DataView(await file.slice(pos,pos+30).arrayBuffer())
 const w=k=>header.getUint16(k,true),l=k=>header.getUint32(k,true)
 if(header.byteLength!==30||l(0)!==0x04034b50||w(6)!==e.flags||w(8)!==0||
    l(14)!==e.crc||l(18)!==e.size||l(22)!==e.size||w(26)!==e.raw.length) fail()
 const start=pos+30+w(26)+w(28)
 if(start+e.size>e.directory) fail()
 const name=new Uint8Array(await file.slice(pos+30,pos+30+w(26)).arrayBuffer())
 if(String.fromCharCode(...name)!==e.raw) fail()
 const bytes=new Uint8Array(await file.slice(start,start+e.size).arrayBuffer())
 if(bytes.length!==e.size||crc32(bytes)!==e.crc) throw Error('CRC-32 or length mismatch.')
 let text
 try{
  let encoded=''
  for(const b of bytes) encoded+='%'+b.toString(16).padStart(2,'0')
  text=decodeURIComponent(encoded)
 }catch{throw Error('Invalid UTF-8.')}
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(text))
  throw Error('Unsupported control characters.')
 return text
}
export function nameOK(path){
 return path.length>0&&path.length<=240&&path.split('/').every(s=>s&&
 !/[\\:*?"<>|\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]|[. ]$/u.test(s)&&
 !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(s))
}
function binary(n){
 const bytes=new Uint8Array(n),v=new DataView(bytes.buffer)
 return {bytes,w:(p,x)=>v.setUint16(p,x,true),l:(p,x)=>v.setUint32(p,x,true)}
}
export async function makeZip(files,compress=false){
 if(!files.length||files.length>500||files.reduce((s,f)=>s+f.size,0)>33554432)throw Error('Choose 1–500 files up to 32 MiB total.')
 const local=[],directory=[],seen=new Set()
 let offset=0,dirSize=0
 for(const f of files){
  const key=f.name.normalize('NFC').toLowerCase()
  if(!nameOK(f.name)||seen.has(key))throw Error('Unsafe or duplicate name: '+f.name)
  seen.add(key)
  const name=new TextEncoder().encode(f.name)
  const data=new Uint8Array(await f.arrayBuffer())
  if(data.length!==f.size)throw Error('File size changed.')
  let body=data,method=0
  if(compress&&data.length){
   const stream=new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))
   const compressed=new Uint8Array(await new Response(stream).arrayBuffer())
   if(compressed.length<data.length){body=compressed;method=8}
  }
  const crc=crc32(data)
  const a=binary(30),b=binary(46)
  a.l(0,0x04034b50);b.l(0,0x02014b50);b.w(4,20);b.l(42,offset)
  for(const [h,i] of [[a,4],[b,6]]){
   h.w(i,20);h.w(i+2,2048);h.w(i+4,method);const stamp=new Date(f.lastModified||Date.now())
   h.w(i+6,stamp.getHours()*2048+stamp.getMinutes()*32+Math.floor(stamp.getSeconds()/2))
   h.w(i+8,(Math.max(1980,Math.min(2107,stamp.getFullYear()))-1980)*512+(stamp.getMonth()+1)*32+stamp.getDate())
   h.l(i+10,crc);h.l(i+14,body.length);h.l(i+18,data.length);h.w(i+22,name.length)
  }
  local.push(a.bytes,name,body);directory.push(b.bytes,name)
  offset+=30+name.length+body.length;dirSize+=46+name.length
 }
 const end=binary(22)
 end.l(0,0x06054b50);end.w(8,files.length);end.w(10,files.length);end.l(12,dirSize);end.l(16,offset)
 return new Blob([...local,...directory,end.bytes],{type:'application/zip'})
}
export async function readMember(file,e,limit=16777216){
 if(!nameOK(e.path)||e.flags&~2062||![0,8].includes(e.method)||e.size>limit||
 e.packed>limit||(limit<=16777216&&e.size>Math.max(1048576,e.packed*200)))throw Error('Unsupported path, flags, method or size limit.')
 const pos=e.local,h=new DataView(await file.slice(pos,pos+30).arrayBuffer())
 const w=i=>h.getUint16(i,true),l=i=>h.getUint32(i,true)
 if(h.byteLength!==30||l(0)!==0x04034b50||w(6)!==e.flags||w(8)!==e.method||(!(e.flags&8)&&(l(14)!==e.crc||
 l(18)!==e.packed||l(22)!==e.size))||w(26)!==e.raw.length)throw Error('Header mismatch.')
 const start=pos+30+w(26)+w(28)
 const name=new Uint8Array(await file.slice(pos+30,pos+30+w(26)).arrayBuffer())
 if(start+e.packed>e.directory||String.fromCharCode(...name)!==e.raw)throw Error('Inconsistent entry.')
 const slice=file.slice(start,start+e.packed)
 let data
 if(e.method===0)data=new Uint8Array(await slice.arrayBuffer())
 else{
  const reader=slice.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  data=new Uint8Array(e.size)
  let n=0
  try{
   while(true){
    const {done,value}=await reader.read()
    if(done)break
    if(n+value.length>e.size)throw Error('Output exceeds declared size.')
    data.set(value,n);n+=value.length
   }
   if(n!==e.size)throw Error('Truncated entry.')
  }finally{await reader.cancel().catch(()=>{})}
 }
 if(data.length!==e.size||crc32(data)!==e.crc)throw Error('CRC-32 or size mismatch.')
 return data
}