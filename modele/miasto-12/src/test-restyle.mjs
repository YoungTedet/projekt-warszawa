// node src/test-restyle.mjs — equivalence, resource ownership and warm-cache timings.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Vector3} from 'three'
import {createEngine,encode,modular,presets,recipe} from './engine.mjs'
import {nodeLoad} from './read.mjs'
import {bake} from './export.mjs'
import {cityMaterials} from './game.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const engine=createEngine({load:nodeLoad,limit:20})
const person=id=>presets.find(p=>p.recipe.source===id).recipe
const hair=a=>a.rig.getObjectByName('Hair_'+a.recipe.style)
const meshes=a=>{
 const list=[]
 a.rig.traverse(m=>{if(m.isMesh)list.push(m)})
 return list
}
const watch=obj=>{
 let count=0
 obj.addEventListener('dispose',()=>count++)
 return ()=>count
}
let comparisons=0,vertices=0
function compare(a,b){
 assert.deepEqual(a.diagnostics,b.diagnostics)
 assert.deepEqual(a.recipe,b.recipe)
 assert.equal(a.root.userData.character,a.recipe)
 assert.equal(encode(a.recipe),encode(b.recipe))
 assert.equal(a.eye,b.eye)
 assert.equal(a.scale,b.scale)
 const left=meshes(a),right=meshes(b)
 assert.deepEqual(left.map(x=>x.name),right.map(x=>x.name))
 const h=hair(a),fresh=hair(b)
 assert(h&&fresh)
 assert.equal(h.skeleton,a.skeleton)
 for(const key of ['name','castShadow','receiveShadow','frustumCulled'])assert.equal(h[key],fresh[key])
 for(const key of ['type','name','roughness','anisotropy','specularIntensity','map'])assert.equal(h.material[key],fresh.material[key],key)
 assert.deepEqual(h.geometry.index.array,fresh.geometry.index.array)
 assert.deepEqual(Object.keys(h.geometry.attributes),Object.keys(fresh.geometry.attributes))
 for(const [name,attr] of Object.entries(h.geometry.attributes))assert.deepEqual(attr.array,fresh.geometry.attributes[name].array,name)
 assert.deepEqual(h.morphTargetDictionary,fresh.morphTargetDictionary)
 for(const [j,m] of (h.geometry.morphAttributes.position||[]).entries())assert.deepEqual(m.array,fresh.geometry.morphAttributes.position[j].array)
 const p=new Vector3(),q=new Vector3()
 for(const [i,x] of left.entries()){
  const y=right[i]
  assert.deepEqual(x.morphTargetInfluences,y.morphTargetInfluences,x.name)
  const n=x.geometry.attributes.position.count
  assert.equal(n,y.geometry.attributes.position.count)
  for(let j=0;j<n;j++){
   x.getVertexPosition(j,p).applyMatrix4(x.matrixWorld)
   y.getVertexPosition(j,q).applyMatrix4(y.matrixWorld)
   if(!p.equals(q)||!Number.isFinite(p.lengthSq()))assert.fail(x.name+' vertex '+j+' / '+a.recipe.source)
   vertices++
  }
 }
 comparisons++
}
async function equivalent(p,opts){
 const a=await engine.create({...p,style:'crop'},opts)
 const fixed=meshes(a).filter(x=>x!==hair(a))
 const sk=a.skeleton,dispose=sk.dispose
 let released=0
 sk.dispose=function(){released++;dispose.call(this)}
 const timeline=[
  ['walk','waves','medium',{volume:.39,parting:.16}],
  ['run','cascade','high',{hairSeed:313,hairLength:.46,waviness:-.51}],
  ['wave','cascade','ultra',{roots:.34}],
  ['idle','bob','low',{hairLength:-.37}],
  ['pose','pixie','auto',{}]
 ]
 try{
  for(const [i,[action,style,hairQuality,fields]] of timeline.entries()){
   const settings={...a.recipe,...fields,style}
   if(!i&&p.beard==='none'&&!p.stubble)settings.hairColor='#3c2616'
   const options={...opts,hairQuality}
   const previous=hair(a),geometry=watch(previous.geometry),material=watch(previous.material)
   const phase=[.68+i*.12,action,'happy',.85,{x:4,y:3}]
   const b=await engine.create(settings,options)
   try{
    for(const actor of [a,b]){
     actor.root.position.set(.4,.1,-.93)
     actor.root.rotation.y=.72
     actor.sample(...phase)
    }
    const stats=engine.stats()
    assert.equal(a.tryRestyle(settings,options),true)
    assert.deepEqual(engine.stats(),stats)
    assert.equal(geometry(),1)
    assert.equal(material(),1)
    assert.equal(released,0)
    assert.equal(previous.parent,null)
    assert.equal(a.skeleton,sk)
    const rest=meshes(a).filter(x=>x!==hair(a))
    fixed.forEach((m,j)=>assert.equal(m,rest[j]))
    compare(a,b) // Includes current tip displacement before another sample.
    const installed=hair(a)
    assert(a.tryRestyle(settings,options))
    assert.equal(hair(a),installed)
    a.advance(.05);b.advance(.05)
    compare(a,b)
    if(i===1){
     const x=bake(a,'walk','happy',6),y=bake(b,'walk','happy',6)
     assert.equal(x.tracks.length,y.tracks.length)
     x.tracks.forEach((track,j)=>{
      assert.equal(track.name,y.tracks[j].name)
      assert.deepEqual(track.times,y.tracks[j].times)
      assert.deepEqual(track.values,y.tracks[j].values)
     })
    }
   }finally{b.dispose()}
  }
 }finally{a.dispose()}
 assert.equal(released,1)
 assert.equal(a.tryRestyle({...p,style:'waves'}),false)
}
async function fallback(){
 const r={...person('A03'),style:'waves'}
 const a=await engine.create(r),old=hair(a),freed=watch(old.material)
 try{
  for(const change of [{style:'source'},{style:'none'},{browColor:'#574436'},{irisSize:.31},{seed:372},{topColor:'#556632'},{fitness:.57}]){
   assert.equal(a.tryRestyle({...r,...change}),false)
  }
  for(const opts of [{detail:1},{underwear:true},{signal:AbortSignal.abort()}])assert.equal(a.tryRestyle(r,opts),false)
  assert.equal(hair(a),old)
  assert.deepEqual(a.recipe,recipe(r))
  assert.equal(freed(),0)
  a.recipe.volume=.21
  assert(a.tryRestyle(a.recipe))
  assert.notEqual(hair(a),old)
  assert.equal(freed(),1)
  a.recipe.height++
  assert.equal(a.tryRestyle(a.recipe),false)
  a.recipe.height--
  const procedural=hair(a)
  cityMaterials(a)
  assert.equal(a.tryRestyle({...r,volume:.31}),false)
  assert.equal(hair(a),procedural)
 }finally{a.dispose()}
 assert.equal(freed(),1)
 for(const p of [{...r,stubble:.62},{...person('D16'),style:'crop'},person('A03'),{...r,style:'none'}]){
  const b=await engine.create(p)
  try{assert.equal(b.tryRestyle({...p,style:'bob',hairColor:'#dfae81'}),false)}
  finally{b.dispose()}
 }
 // Two actors share a tile. Releasing the replaced material cannot evict it.
 const x=await engine.create(r),y=await engine.create(r)
 const tile=hair(x).material.map,count=watch(tile)
 try{
  assert.equal(tile,hair(y).material.map)
  assert(x.tryRestyle({...r,volume:.22}))
  assert.equal(tile,hair(x).material.map)
  assert(x.tryRestyle(r,{hairQuality:'medium'}))
  assert.equal(count(),0)
 }finally{x.dispose();y.dispose()}
 assert.equal(count(),1)
}
function median(times){
 const a=times.slice().sort((x,y)=>x-y)
 return a[Math.floor(a.length/2)]
}
async function benchmark(){
 const results=[]
 for(const detail of [0,1]){
  const swap=[],build=[],opts={detail,hairQuality:'auto'}
  for(const {recipe:p} of presets){
   const initial={...p,style:'cascade'}
   const actor=await engine.create(initial,opts)
   try{
    for(let i=0;i<6;i++){
     const settings={...initial,volume:.15+i*.06}
     const t0=performance.now()
     assert(actor.tryRestyle(settings,opts))
     const t1=performance.now()
     const fresh=await engine.create(settings,opts)
     const t2=performance.now()
     fresh.dispose()
     if(i){swap.push(t1-t0);build.push(t2-t1)}
    }
   }finally{actor.dispose()}
  }
  const quick=median(swap),full=median(build)
  results.push({detail,samples:swap.length,swapMs:+quick.toFixed(2),buildMs:+full.toFixed(2),speedup:+(full/quick).toFixed(2)})
 }
 return results
}
try{
 for(const {recipe:p} of presets){
  await equivalent({...p,legs:.38,shoulders:-.24,fitness:.51},{detail:0})
  await equivalent(p,{detail:1,underwear:true})
 }
 await equivalent(modular(person('A03')),{detail:1})
 await fallback()
 const timings=await benchmark()
 assert.equal(engine.stats().refs,0)
 console.log(JSON.stringify({comparisons,vertices,timings}))
}finally{engine.dispose()}
assert.deepEqual(engine.stats(),{assets:0,refs:0})
