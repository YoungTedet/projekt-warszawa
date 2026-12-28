import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {generateResidents,createPopulation,wardrobePlan,layerFit,crowdOutfit} from '../web/warszawa.js'
import {nodeLoad} from './read.mjs'
const json=readFileSync('web/closet/residents.json','utf8')
const profiles=JSON.parse(json)
assert.equal(profiles.length,200)
assert.deepEqual(profiles,JSON.parse(JSON.stringify(generateResidents())))
assert.equal(new Set(profiles.map(c=>JSON.stringify(c.outfit))).size,200)
assert.equal(new Set(profiles.map(c=>c.id)).size,200)
assert.equal(new Set(profiles.map(c=>c.body.head)).size,64)
assert.equal(new Set(profiles.map(c=>JSON.stringify([c.body.head,c.body.second,c.body.mix,c.body.brow,c.body.nose]))).size,200)
assert.equal(profiles.filter(c=>c.body.age>=.60).length,20)
assert.equal(profiles.filter(c=>parseInt(c.body.skin.slice(1,3),16)>=0xf0).length,180)
const paths=new Set()
const pool=createPopulation({load:path=>{paths.add(path);return nodeLoad(path)}})
const v=new Vector3()
for(const profile of profiles){
 assert(!profile.body.source)
 for(let i=0;i<8;i++){
  const {style,outfit}=crowdOutfit(profile.body,i)
  if(profile.body.age>=.60){
   assert(['trening','klasyka','miasto','weekend'].includes(style))
   assert(!['basic-street','A12-top','B07-top','A11-top','A13-top','B10-top','B11-top','basic-varsity'].includes(outfit.top.id))
   assert(!['basic-jorts','A12-bottom','B10-bottom','B07-bottom'].includes(outfit.bottom.id))
  }
  assert(layerFit(outfit.top,outfit.outer).compatible)
  if(style==='biuro')assert(!['A08-shirt','B03-top','B04-top'].includes(outfit.top.id))
  if(style==='warstwy')assert(outfit.outer)
  if(['B04-shoes','B08-shoes'].includes(outfit.shoes.id))assert(!outfit.socks)
  if(outfit.bottom.id==='B08-bottom')assert(!['B11-top','A13-top','basic-street','A11-top'].includes(outfit.top.id))
  assert(outfit.bottom&&outfit.top&&outfit.shoes)
 }
}
assert(!layerFit({id:'B07-top',size:1},{id:'A08-shirt',size:-1}).compatible)
assert(layerFit({id:'A01-top'},{id:'B09-shirt'}).compatible)
const details=process.argv.length>2?process.argv.slice(2).map(Number):[2,3,1,0]
for(const detail of details){
 let total=0,max=0,min=Infinity,worst=0
 for(const c of profiles){
  const a=await pool.create(c,{detail})
  try{
   assert(!a.recipe.source&&a.recipe.frame==='base'&&a.recipe.head===c.body.head)
   assert.equal(a.detail,detail)
   assert.deepEqual(wardrobePlan(a).actual,c.outfit)
   const visible=new Set(),meshes=[]
   let n=0
   a.rig.traverseVisible(m=>{
    if(!m.isSkinnedMesh||!m.geometry.index?.count)return
    if(m.userData.piece)visible.add(m.userData.piece)
    meshes.push(m);n+=m.geometry.index.count/3
   })
   for(const p of Object.values(c.outfit))if(p)assert(visible.has(p.id),c.id+' '+p.id)
   for(const [time,move] of [[.27,'pose'],[.56,'walk'],[.82,'run']]){
    a.sample(time,move)
    if(move==='pose'){
     let floor=Infinity
     for(const m of meshes)if(m.userData.wardrobe==='shoes'){
      for(const i of new Set(m.geometry.index.array)){
       m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld)
       floor=Math.min(floor,v.y)
      }
     }
     if(Math.abs(floor)>.012)console.log('floor',c.id,detail,c.outfit.shoes.id,floor)
     worst=Math.max(worst,Math.abs(floor))
    }
    for(const m of meshes){
     const idx=m.geometry.index.array
     for(let i=0;i<idx.length;i+=Math.max(1,Math.floor(idx.length/45))){
      m.getVertexPosition(idx[i],v).applyMatrix4(m.matrixWorld)
      assert(Number.isFinite(v.lengthSq())&&v.lengthSq()<16,c.id+' '+m.name)
     }
    }
   }
   if(c.id==='M001'||c.id==='M200'){
    const saved=JSON.stringify(c)
    await pool.closet.dress(a,{top:'A06-top',outer:null,bottom:'D16-bottom'})
    await pool.closet.clear(a)
    assert.equal(JSON.stringify(c),saved)
    assert(a.rig.children.some(m=>m.userData.piece===c.outfit.top.id))
   }
   total+=n;min=Math.min(n,min);max=Math.max(n,max)
  }finally{a.dispose()}
  assert.equal(pool.closet.stats().refs,0)
 }
 console.log('LOD',detail,profiles.length,'residents: triangles min/mean/max',min,Math.round(total/profiles.length),max,'floor',worst)
 assert(worst<.012,'shoe contact')
}
pool.dispose()
assert.equal(pool.closet.stats().assets,0)
console.log('OK',paths.size,'assets, JSON',Buffer.byteLength(json),'bytes')

