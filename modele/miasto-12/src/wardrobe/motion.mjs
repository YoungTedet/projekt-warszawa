import fs from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Vector3} from 'three'
import {createEngine} from '../engine.mjs'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>({width:1,height:1,close(){}})
const engine=createEngine({load:async name=>{
 const b=fs.readFileSync('web/'+name)
 return await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
}})
const jobs=[['street','jorts'],['cycling','chino'],['track','jogger'],['nordic','jorts']]
let samples=0
for(const base of ['f','m']) for(const detail of [0,1]) for(const [top,bottom] of jobs) {
 const actor=await engine.create({base,top,bottom,style:'none',build:detail?.36:-.22,thighs:detail?.26:-.38},{detail})
 assert.equal(actor.recipe.top,top)
 assert.equal(actor.recipe.bottom,bottom)
 const count={Top:0,Bottom:0},vec=new Vector3()
 for(const act of ['pose','walk','run'])for(const t of [.09,.37,.66]){
  actor.sample(t,act)
  actor.root.traverse(m=>{
   if(!m.isSkinnedMesh||!m.name.match(/^(Top|Bottom)_/))return
   assert.equal(m.skeleton,actor.skeleton)
   const pos=m.geometry.attributes.position
   count[m.name.split('_')[0]]++
   for(let i=0;i<pos.count;i++) {
    m.getVertexPosition(i,vec)
    assert(Number.isFinite(vec.lengthSq())&&vec.lengthSq()<12)
    samples++
   }
  })
 }
 console.log(base,detail,top,bottom,count,actor.diagnostics.minDet)
 assert(count.Top>0&&count.Bottom>0)
 actor.dispose()
}
assert.equal(engine.stats().refs,0)
engine.dispose()
console.log('Sampled vertices:',samples)
