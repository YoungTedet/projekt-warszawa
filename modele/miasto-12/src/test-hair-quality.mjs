// node src/test-hair-quality.mjs — trzy postacie, wszystkie fryzury, bez WebGL.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Group,PerspectiveCamera,SRGBColorSpace} from 'three'
import {createEngine,presets,hair,encode,recipe} from './engine.mjs'
import {hairQualities,resolveHairQuality,streetHairQuality} from './hair-quality.mjs'
import {createVisitor} from './game.mjs'
import {nodeLoad} from './read.mjs'
import {bake} from './export.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const start=performance.now()
const tiers=['low','medium','high','ultra']
const styles=hair.map(h=>h.id).filter(id=>id!=='none')
const flexible=new Set(hair.filter(c=>c.stretch).map(c=>c.id))
assert.equal(styles.length,60)
const engine=createEngine({load:nodeLoad,limit:4})
const released=new WeakSet()
const report=tiers.map(quality=>({quality,models:0,min:Infinity,max:0,cascade:{},baked:0}))
const stats={samples:0,releases:0,city:0}
assert.deepEqual(presets.map(p=>p.recipe.source).sort(),['A03','D16','H02'])
assert.deepEqual(hairQualities,['auto',...tiers])
for(const value of ['auto','?',undefined]){
 assert.equal(resolveHairQuality(value,0),'high')
 assert.equal(resolveHairQuality(value,1),'low')
}
for(const tier of tiers){
 assert.equal(streetHairQuality(tier,0),tier)
 assert.equal(streetHairQuality(tier,1),tier==='ultra'?'medium':'low')
}

function unchanged(actor,r,code){
 assert.equal(encode(r),code)
 assert.deepEqual(actor.recipe,r)
 assert.deepEqual(actor.root.userData.character,r)
 assert(!Object.hasOwn(r,'hairQuality'))
}

// Oczekiwania niezależne od implementacji hairBudget.
function inspect(actor,r,i){
 const q=tiers[i],m=actor.root.getObjectByName('Hair_'+r.style)
 assert(m?.isSkinnedMesh&&m.skeleton===actor.skeleton)
 assert.equal(actor.diagnostics.hairQuality,q)
 assert.equal(m.userData.hairQuality,q)
 const g=m.geometry,triangles=g.index.count/3
 assert(Number.isInteger(triangles)&&triangles>0)
 assert.equal(actor.diagnostics.hairTriangles,triangles)
 const mat=m.material,map=mat.map
 assert.equal(mat.type,i<2?'MeshStandardMaterial':'MeshPhysicalMaterial')
 if(i>=2)assert(mat.anisotropy>0)
 assert(mat.vertexColors&&mat.roughness>0&&mat.roughness<1)
 assert(map?.isDataTexture&&!released.has(map))
 assert.equal(map.colorSpace,SRGBColorSpace)
 assert.equal(map.anisotropy,2**i)
 assert(map.generateMipmaps)
 const {width,height,data}=map.image
 assert.deepEqual([width,height,data.byteLength],[128<<i,32<<i,1<<(14+2*i)])
 const modes=flexible.has(r.style)?Math.min(i,2):0
 assert.equal(m.morphTargetInfluences?.length??0,modes)
 assert.equal(g.morphAttributes.position?.length??0,modes)
 if(modes)assert(g.morphTargetsRelative)
 const p=g.attributes.position
 for(let k=0;k<modes;k++){
  const delta=g.morphAttributes.position[k]
  assert.equal(m.morphTargetDictionary[k?'HairLift':'HairSway'],k)
  assert.equal(delta.count,p.count)
  let fixed=0,peak=0
  for(let j=0;j<p.count;j++){
   const shift=delta.getX(j)**2+delta.getY(j)**2+delta.getZ(j)**2
   if(p.getY(j)>g.boundingBox.max.y-.04){
    fixed++
    if(shift!==0)assert.fail('Przesunięcie włosów na czubku głowy')
   }
   peak=Math.max(peak,shift)
  }
  assert(fixed>0&&peak>1e-8&&peak<.03**2,'Błędny zakres ruchu pasm')
 }
 const row=report[i]
 row.models++
 row.min=Math.min(row.min,triangles)
 row.max=Math.max(row.max,triangles)
 if(r.style==='cascade'){
  row.cascade[r.source]=triangles
  row.texture=width+'×'+height
  row.anisotropy=map.anisotropy
  row.material=mat.type
  row.motion=modes
 }
 return m
}

function motion(actor,m){
 const weights=()=>[...m.morphTargetInfluences??[]]
 const read=(mode,t)=>{
  actor.sample(t,mode)
  const v=weights()
  assert(v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))
  stats.samples++
  return v
 }
 const neutral=read('pose',0)
 assert(neutral.every(x=>x===0))
 const peak=[]
 for(const [mode,index] of [['walk',1],['run',2]]){
  const d=actor.clips[index].duration,at=x=>read(mode,d*x)
  const first=at(.19),second=at(.73)
  assert.deepEqual(at(.19),first,'Przewijanie zmieniło ruch pasm')
  assert.deepEqual(at(0),at(1),'Skok na granicy pętli')
  if(first.length){
   assert(first.every((x,j)=>Math.abs(x-second[j])>1e-4))
   peak.push(Math.abs(first[0]))
  }
 }
 if(peak.length)assert(peak[1]>peak[0],'Brak wzmocnienia ruchu w biegu')
 assert.deepEqual(read('pose',.33),neutral)
}

function verifyBake(actor,m,row){
 const n=m.morphTargetInfluences?.length??0
 for(const mode of ['pose','walk','run','wave']){
  const clip=bake(actor,mode),tracks=clip.tracks.filter(t=>t.name===m.name+'.morphTargetInfluences')
  assert.equal(tracks.length,n?1:0)
  row.baked++
  if(!n)continue
  const [track]=tracks
  assert(track.validate()&&track.getValueSize()===n)
  assert.deepEqual(track.values.slice(0,n),track.values.slice(-n),'Niedomknięta pętla '+mode)
  if(mode==='pose')assert(track.values.every(v=>v===0))
  else assert(track.times.length>2)
  if(mode==='wave')for(let k=0;k<n;k++){
   const j=track.values.length-n+k
   assert(Math.abs(track.values[j]-track.values[j-n])<.025,'Skok podczas zapętlenia powitania')
  }
  for(let j=0;j<track.times.length-1;j++){
   actor.sample(track.times[j],mode)
   for(let k=0;k<n;k++)assert(Math.abs(track.values[j*n+k]-m.morphTargetInfluences[k])<1e-5,mode+' / próbka '+j)
  }
 }
}

async function matrix(r){
 const last=new Map()
 for(const [i,hairQuality] of tiers.entries()){
  const settings=recipe({...r,style:'cascade'}),code=encode(settings)
  const first=await engine.create(settings,{hairQuality})
  let disposed=0
  try{
   const primary=inspect(first,settings,i),shared=primary.material.map
   shared.addEventListener('dispose',()=>{disposed++;released.add(shared)})
   motion(first,primary)
   verifyBake(first,primary,report[i])
   unchanged(first,settings,code)
   for(const style of styles){
    // Wymuszenie jakości ma też działać na dalekim modelu. Równocześnie
    // utrzymujemy pierwszą fryzurę, aby sprawdzić współdzielenie atlasu.
    const options={hairQuality,detail:style==='cascade'?1:0}
    const input=recipe({...r,style}),saved=encode(input)
    const actor=await engine.create(input,options)
    try{
     const mesh=style==='cascade'?actor.root.getObjectByName('Hair_cascade'):inspect(actor,input,i)
     assert.equal(actor.diagnostics.hairQuality,hairQuality)
     assert(mesh.material!==primary.material&&mesh.material.map===shared,'Atlas włosów')
     const count=actor.diagnostics.hairTriangles
     assert(count>(last.get(style)??0),'Brak wzrostu szczegółowości '+style)
     last.set(style,count)
     motion(actor,mesh)
     unchanged(actor,input,saved)
    }catch(error){throw Error(style+' / '+error.message,{cause:error})}
    finally{actor.dispose()}
    assert.equal(disposed,0,'Zbyt wczesne zwolnienie tekstury')
   }
  }catch(error){throw Error(r.source+' / '+hairQuality+' / '+error.message,{cause:error})}
  finally{first.dispose();first.dispose()}
  assert.equal(disposed,1,'Atlas powinien zostać zwolniony dokładnie raz')
  stats.releases++
  assert.equal(engine.stats().refs,0)
 }
}

async function defaults(r){
 for(const [detail,quality] of ['high','low'].entries()){
  for(const style of ['source','none','cascade']){
   const input=recipe({...r,style}),code=encode(input)
   const actor=await engine.create(input,{detail})
   try{
    unchanged(actor,input,code)
    if(style==='cascade')assert.equal(actor.diagnostics.hairQuality,quality)
    else{
     assert.equal(actor.diagnostics.hairQuality,undefined)
     actor.root.traverse(m=>assert(!m.userData.hairQuality))
    }
   }finally{actor.dispose()}
  }
 }
}

async function city(r,hairQuality){
 const scene=new Group(),camera=new PerspectiveCamera()
 const settings=recipe({...r,style:'cascade'}),saved=encode(settings)
 const visitor=createVisitor({scene,engine,settings,hairQuality,position:scene.position})
 const maps=new Set()
 try{
  for(const [distance,detail] of [[2,0],[12,1],[3,0]]){
   camera.position.z=distance
   visitor.update(.03,camera)
   await visitor.ready
   const a=visitor.actor
   assert.equal(a?.detail,detail)
   assert.equal(a.diagnostics.hairQuality,streetHairQuality(hairQuality,detail))
   const m=a.root.getObjectByName('Hair_cascade')
   assert(m.material.isMeshPhongMaterial)
   const map=m.material.map
   assert(map?.isDataTexture&&!released.has(map))
   maps.add(map)
   map.addEventListener('dispose',()=>released.add(map))
   unchanged(a,settings,saved)
   stats.city++
  }
  camera.position.z=42
  visitor.update(.03,camera)
  assert.equal(visitor.actor,null)
 }finally{visitor.dispose()}
 assert([...maps].every(m=>released.has(m)),'Niezwrócona tekstura w mieście')
 assert.equal(scene.children.length,0)
 assert.equal(engine.stats().refs,0)
}

try{
 for(const {recipe:r} of presets){
  const before=structuredClone(r)
  await defaults(r)
  await matrix(r)
  assert.deepEqual(before,r,'Zmiana oryginalnej postaci')
  console.log(r.source,'OK')
 }
 for(const q of tiers)await city(presets[0].recipe,q)
}finally{
 engine.dispose()
 assert.deepEqual(engine.stats(),{assets:0,refs:0})
}
console.log(JSON.stringify({report,...stats,seconds:+((performance.now()-start)/1000).toFixed(2)}))
