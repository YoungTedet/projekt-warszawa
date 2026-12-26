import fs from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {tops,bottoms} from './index.mjs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../..',import.meta.url))
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
globalThis.self=globalThis
// Kontrola danych geometrii bez tworzenia tekstur GPU. Dekodowanie JPEG wykonuje check.py.
globalThis.createImageBitmap=async blob=>({width:1,height:1,close(){}})
async function load(path) {
 const b=fs.readFileSync(root+'/'+path)
 const parsed=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 const skins=[]
 parsed.scene.traverse(obj=>{if(obj.isSkinnedMesh)skins.push(obj)})
 assert(skins.length)
 return [skins,parsed]
}
for(const base of ['f','m']) for(const lod of ['','-low']){
 const [[rig]]=await load('web/rigs/'+base+lod+'.glb')
 for(const {id} of [...tops,...bottoms]){
  const name=base+'-'+id+lod
  const [parts,file]=await load('web/wardrobe/'+name+'.glb')
  let tri=0
  assert(!file.animations.length)
  assert(parts.some(p=>p.material.name==='Tkanina'))
  assert(parts.some(p=>p.material.name==='Cera')===!['denim','cargo','chino','jogger'].includes(id))
  for(const p of parts){
   assert.equal(p.skeleton.bones.length,69)
   p.skeleton.bones.forEach((b,i)=>{
    const dst=rig.skeleton.bones[i]
    assert.equal(b.name,dst.name)
    assert(p.skeleton.boneInverses[i].equals(rig.skeleton.boneInverses[i]))
   })
   const {position,normal,uv,skinIndex,skinWeight}=p.geometry.attributes
   for(const a of [position,normal,uv,skinIndex,skinWeight]){
    assert.equal(a.count,position.count)
    assert(a.array.every(Number.isFinite))
   }
   for(let i=0;i<skinWeight.count;i++){
    let sum=0
    for(let k=0;k<4;k++){
     assert(skinIndex.getComponent(i,k)<69);sum+=skinWeight.getComponent(i,k)
    }
    assert(Math.abs(sum-1)<1e-5)
   }
   const index=p.geometry.index
   assert(index.array.every(i=>i<position.count))
   tri+=index.count/3
  }
  console.log(name,tri)
 }
}
