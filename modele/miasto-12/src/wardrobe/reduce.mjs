import fs from 'node:fs'
import {MeshoptSimplifier as s} from 'three/addons/libs/meshopt_simplifier.module.js'
await s.ready
const b=fs.readFileSync(0)
let offset=0
while(offset<b.length) {
  const [size,count,goal,lock]=new Uint32Array(b.buffer,b.byteOffset+offset,4)
  offset+=16
  const p=new Float32Array(b.buffer,b.byteOffset+offset,size*3)
  offset+=size*12
  const attr=new Float32Array(b.buffer,b.byteOffset+offset,size*5)
  offset+=size*20
  const f=new Uint32Array(b.buffer,b.byteOffset+offset,count)
  offset+=count*4
  const run=flags=>s.simplifyWithAttributes(f,p,3,attr,5,[.012,.012,.012,.029,.029],null,3*goal,.13,flags)[0]
  let out=goal*3<count ? run(lock?['Permissive','LockBorder']:['Permissive']) : f
  if(lock && out.length>3*goal*1.14)out=run(['Permissive'])
  if(!out.length)out=f
  fs.writeSync(1,new Uint32Array([out.length]))
  fs.writeSync(1,out)
}
