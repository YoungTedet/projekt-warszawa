import fs from 'node:fs'
import {MeshoptSimplifier as simplify} from 'three/addons/libs/meshopt_simplifier.module.js'

// Treat garment contours as additional continuous dimensions during edge
// collapses. This keeps small shoulder openings and horizontal piping intact.
await simplify.ready
const b=fs.readFileSync(0)
let offset=0
function take(type,count){
 const a=new type(b.buffer,b.byteOffset+offset,count)
 offset+=a.byteLength
 return a
}
const [size,count,high,low]=take(Uint32Array,4)
const p=take(Float32Array,size*3)
const attr=take(Float32Array,size*8)
const f=take(Uint32Array,count)
const importance=[.01,.01,.01,.016,.016,.65,.31,.14]
for(const goal of [high,low]){
 const [out]=simplify.simplifyWithAttributes(f,p,3,attr,8,importance,null,3*goal,.13,['LockBorder'])
 fs.writeSync(1,new Uint32Array([out.length]))
 fs.writeSync(1,out)
}
