import fs from 'node:fs'
import assert from 'node:assert/strict'
import {MeshoptEncoder as enc} from '../../../../T8-Festiwal/tmp/meshopt/meshopt_encoder.js'
import {MeshoptDecoder as dec} from 'three/addons/libs/meshopt_decoder.module.js'
await Promise.all([enc.ready,dec.ready])
const [src,dest]=process.argv.slice(2)
const s=fs.readFileSync(src),o=20+s.readUInt32LE(12),d=JSON.parse(s.toString('utf8',20,o)),bin=s.subarray(o+8)
const ext='EXT_meshopt_compression',modes=new Map()
for(const m of d.meshes)for(const p of m.primitives){
 if(p.indices!=null){const a=d.accessors[p.indices];modes.set(a.bufferView,[a.count,a.componentType===5123?2:4,'TRIANGLES'])}
}
function record(view,count){
 if(view==null||modes.has(view))return
 const b=d.bufferViews[view],n=b.byteLength/count
 if(n%4===0&&n<=256&&n>=4)modes.set(view,[count,n,'ATTRIBUTES'])
}
for(const a of d.accessors){
 record(a.bufferView,a.count)
 if(a.sparse)record(a.sparse.values.bufferView,a.sparse.count)
}
let chunks=[],len=0,virtual=0
for(let [i,b] of d.bufferViews.entries()){
 const start=b.byteOffset||0,a=bin.subarray(start,start+b.byteLength)
 let data=a
 b.byteOffset=len
 if(modes.has(i)&&a.length>80){
  const [count,stride,mode]=modes.get(i)
  assert.equal(count*stride,a.length)
  const packed=Buffer.from(enc.encodeGltfBuffer(Uint8Array.from(a),count,stride,mode,0))
  if(packed.length<a.length){
   const test=Buffer.alloc(a.length)
   dec.decodeGltfBuffer(test,count,stride,packed,mode)
   if(mode==='TRIANGLES'){
    const read=(x,n)=>x.readUIntLE(n*stride,stride)
    for(let n=0;n<count;n+=3){
     let valid=false
     for(let k=0;k<3;k++)if([0,1,2].every(j=>read(test,n+j)===read(a,n+(k+j)%3)))valid=true
     assert(valid,'index mismatch')
    }
   }else assert(test.equals(a),'attribute mismatch')
   data=packed
   b.extensions={[ext]:{buffer:0,byteOffset:len,byteLength:data.length,byteStride:stride,count,mode}}
   b.buffer=1;b.byteOffset=virtual;virtual+=(a.length+3)&~3
  }
 }
 chunks.push(data,Buffer.alloc((-data.length)&3));len+=(data.length+3)&~3
}
if(virtual){
 for(const k of ['extensionsRequired','extensionsUsed'])(d[k]??=[]).push(ext)
 d.buffers=[{byteLength:len},{byteLength:virtual,extensions:{[ext]:{fallback:true}}}]
}
let js=Buffer.from(JSON.stringify(d));js=Buffer.concat([js,Buffer.alloc((-js.length)&3,32)])
const header=Buffer.alloc(20),end=Buffer.alloc(8)
;[0x46546c67,2,len+js.length+28,js.length,0x4e4f534a].forEach((v,i)=>header.writeUInt32LE(v,4*i))
end.writeUInt32LE(len);end.writeUInt32LE(0x004e4942,4)
const final=Buffer.concat([header,js,end,...chunks])
fs.writeFileSync(dest,final);console.log(dest,final.length)

