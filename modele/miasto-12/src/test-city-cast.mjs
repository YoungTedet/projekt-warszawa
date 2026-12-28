import assert from 'node:assert/strict'
import {createCityCast,generateResidents} from '../web/warszawa.js'
import {nodeLoad} from './read.mjs'
let count=0
const load=path=>{count++;return nodeLoad(path)}
const cast=createCityCast({load})
assert.equal(new Set(cast.people.map(p=>p.id)).size,238)
assert.equal(cast.people.filter(p=>p.generated).length,200)
assert.equal(cast.people.filter(p=>p.bike).length,5)
assert.equal(count,0)
assert.throws(()=>createCityCast({load,residents:[{id:'D16'}]}))
await assert.rejects(cast.create('M000'),RangeError)
await assert.rejects(cast.create('M001',{detail:-1}),RangeError)
await assert.rejects(cast.create('A03',{signal:AbortSignal.abort()}),{name:'AbortError'})
assert.equal(count,0)
const check=new Set(['M023','M098','M150','M111','M199','M087'])
const residents=generateResidents()
for(const detail of [3,0,1,2]){
 let sampled=0
 for(const p of cast.people){
  if(p.generated&&!check.has(p.id))continue
  const a=await cast.create(p.id,{detail})
  try{
   assert.equal(a.root.userData.castId,p.id)
   assert.equal(a.detail,detail)
   if(p.generated)assert.deepEqual(a.catalogOutfit,residents.find(c=>c.id===p.id).outfit)
   else assert.equal(a.recipe.source,p.id)
   assert.equal(!!a.bicycle,p.bike)
   for(const move of p.bike?['pose','walk','cycle']:['pose','walk','run']){
    a.sample(1.47,move)
    assert(a.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
   }
   sampled++
  }finally{a.dispose()}
 }
 assert.equal(cast.closet.stats().refs,0)
 console.log('LOD',detail,sampled,'people including 5 riders')
}
for(const id of ['B09','M098']){
 const a=await cast.create(id,{detail:2,changes:{top:'A13-top',outer:null,bottom:'D16-bottom'}})
 try{assert(a.rig.children.some(m=>m.userData.piece==='A13-top'))}finally{a.dispose()}
}
cast.dispose()
await assert.rejects(cast.create('A03'),{name:'AbortError'})
console.log('OK: 238 IDs, 4 levels, shared clothes, no startup GLB requests')

