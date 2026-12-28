// node src/test-hair.mjs — fryzury na trzech szkieletach ze zdjęć, bez WebGL.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Mesh,Raycaster,Vector3} from 'three'
import {createEngine,presets,recipe,encode,decode} from './engine.mjs'
import {hairStyles} from './hair.mjs'
import {bookOrder,trends} from './lookbook.mjs'
import {nodeLoad} from './read.mjs'
import {pivot} from './sculpt.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const start=performance.now()
const styles=hairStyles.map(h=>h.id)
const long='cascade'
assert.deepEqual(presets.map(p=>p.recipe.source).sort(),['A03','D16','H02'])
assert(styles.includes(long),'Brak fryzury '+long)
assert.equal(new Set(styles).size,styles.length)
assert.equal(styles.length,60)
assert.equal(new Set(hairStyles.map(s=>s.label)).size,60)
assert.deepEqual(bookOrder(hairStyles).slice(0,trends.length).map(x=>x.id),trends)
assert.equal(bookOrder(hairStyles).length,60)
for(const cut of hairStyles)assert.equal(decode(encode({...presets[0].recipe,style:cut.id})).style,cut.id)
const stats={styles:styles.length,models:0,poses:0,rays:0,minCoverMm:Infinity}
const engine=createEngine({limit:2,load:nodeLoad})

function geometry(mesh,sk){
 assert(mesh.isSkinnedMesh&&mesh.skeleton===sk,'Brak wspólnego szkieletu')
 const g=mesh.geometry,{position,normal,skinIndex,skinWeight}=g.attributes
 assert(position.count>0&&g.index?.count>0&&g.index.count%3===0,'Pusta lub niepełna siatka')
 for(const [key,n] of Object.entries({position:3,normal:3,uv:2,color:3,skinIndex:4,skinWeight:4})){
  const attr=g.attributes[key]
  assert.equal(attr?.itemSize,n,key)
  assert.equal(attr.count,position.count,key)
  for(let i=0;i<attr.array.length;i++)if(!Number.isFinite(attr.array[i]))assert.fail(key+'['+i+']')
 }
 const a=new Vector3(),b=new Vector3(),c=new Vector3()
 for(let i=0;i<position.count;i++){
  const n=a.fromBufferAttribute(normal,i).lengthSq()
  if(Math.abs(n-1)>.001)assert.fail('Normalna '+i)
  let sum=0
  for(let j=0;j<4;j++){
   const k=skinIndex.getComponent(i,j),w=skinWeight.getComponent(i,j)
   if(!sk.bones[k]||w<0||w>1)assert.fail('Kość lub waga '+i)
   sum+=w
  }
  if(Math.abs(sum-1)>1e-5)assert.fail('Suma wag '+i)
 }
 const ix=g.index.array
 for(const i of ix)if(!Number.isInteger(i)||i<0||i>=position.count)assert.fail('Indeks '+i)
 for(let i=0;i<ix.length;i+=3){
  a.fromBufferAttribute(position,ix[i])
  b.fromBufferAttribute(position,ix[i+1]).sub(a)
  c.fromBufferAttribute(position,ix[i+2]).sub(a)
  if(!b.cross(c).lengthSq())assert.fail('Trójkąt o zerowym polu '+i/3)
 }
}

// W pozie wiązania rzucamy promienie od zewnątrz w stronę środka czaszki.
// Porównujemy najbliższe widoczne trójkąty skóry i włosów, bez zakładania
// rozmiaru głowy ani kolejności wierzchołków czepka.
const directions=[[0,1,0],[0,1,.65],[0,.12,-1],[0,.7,-1]]
for(const x of [-1,1])directions.push([x,1,.6],[x,1,-.4],[x,.38,0],[x,.15,-1],[x,.5,.5],[x,.8,1])
function coverage(skin,hair,center){
 const face=new Mesh(skin.geometry,skin.material),cap=new Mesh(hair.geometry,hair.material)
 for(const dir of directions){
  const inward=new Vector3(...dir).normalize().negate()
  const ray=new Raycaster(center.clone().addScaledVector(inward,-.45),inward,0,.45)
  const head=ray.intersectObject(face,false)[0],lock=ray.intersectObject(cap,false)[0]
  assert(head&&lock,'Brak pokrycia w kierunku '+dir)
  const mm=(head.distance-lock.distance)*1000
  assert(mm>0,'Skóra nad włosami w kierunku '+dir+' ('+mm.toFixed(2)+' mm)')
  stats.minCoverMm=Math.min(stats.minCoverMm,mm)
  stats.rays++
 }
}

function motion(actor,hair,center){
 const sk=actor.skeleton,head=sk.getBoneByName('Head'),inverse=sk.boneInverses[sk.bones.indexOf(head)]
 const p=hair.geometry.attributes.position,rest=new Vector3(),world=new Vector3()
 const initial=head.matrixWorld.clone()
 for(const [mode,t] of [['walk',.21],['run',.45],['question',1.39]]){
  actor.sample(t,mode,'natural')
  const transform=head.matrixWorld.clone().multiply(inverse)
  let anchored=0
  for(let i=0;i<p.count;i++){
   hair.getVertexPosition(i,world).applyMatrix4(hair.matrixWorld)
   if(!Number.isFinite(world.x+world.y+world.z))assert.fail(mode+' / wierzchołek '+i)
   // Pasma na ramionach mogą podążać za tułowiem. Góra musi trzymać się głowy.
   if(p.getY(i)<center.y+.025)continue
   rest.fromBufferAttribute(p,i).applyMatrix4(transform)
   if(rest.distanceTo(world)>.001)assert.fail(mode+' / przesunięcie włosów na głowie '+i)
   anchored++
  }
  assert(anchored>0&&!head.matrixWorld.equals(initial),'Brak ruchu głowy lub nasad '+mode)
  stats.poses++
 }
}

async function check(r,detail,changes){
 const settings={...r,...changes}
 const label=r.source+' / LOD '+detail+' / '+JSON.stringify(changes)
 const actor=await engine.create(settings,{detail})
 try{
  assert.equal(actor.recipe.source,r.source)
  for(const [key,v] of Object.entries(changes))assert.equal(actor.recipe[key],v,key)
  const hair=actor.root.getObjectByName('Hair_'+settings.style)
  assert(hair?.visible,'Brak fryzury')
  let skin
  actor.root.traverse(m=>{
   if(!m.isMesh)return
   if(m.material?.name==='Cera'&&m.morphTargetDictionary)skin=m
   assert(m.material?.name!=='Włosy'&&m.name!=='Chusta'&&!m.name.startsWith('Twarz_i_nakrycie'),'Pozostało nakrycie lub włosy źródłowe')
  })
  assert(skin,'Brak skóry głowy')
  geometry(hair,actor.skeleton)
  const center=pivot(actor.skeleton,'HeadTop_End')
  center.y=(pivot(actor.skeleton,'LeftEye').y+pivot(actor.skeleton,'RightEye').y)/2
  coverage(skin,hair,center)
  motion(actor,hair,center)
  stats.models++
  const g=hair.geometry,result={triangles:g.index.count/3}
  // Kopie tylko dla prób porównawczych. Nie zapisujemy wzorców zależnych od ziarna.
  if(settings.style===long){
   result.minY=g.boundingBox.min.y
   result.index=Buffer.copyBytesFrom(g.index.array)
   for(const [key,attr] of Object.entries(g.attributes))result[key]=Buffer.copyBytesFrom(attr.array)
  }
  return result
 }catch(e){throw Error(label+' / '+e.message,{cause:e})}
 finally{actor.dispose();assert.equal(engine.stats().refs,0)}
}

async function controls(r,detail){
 const settings={style:long,hairSeed:9587,volume:.28,parting:-.31,hairLength:.64,waviness:.75,roots:-.21}
 const custom=recipe({...r,...settings}),saved=decode(encode(custom))
 for(const [key,v] of Object.entries(settings))assert.equal(saved[key],v,'Zapis '+key)
 const first=await check(r,detail,settings)
 const keys=['volume','hairLength','parting','waviness','roots','hairSeed','hairColor']
 for(const key of keys){
  const [lo,hi]=key==='hairSeed'?[0,2147483647]:key==='hairColor'?['#301f18','#dab37a']:[-1,1]
  const low=await check(r,detail,{style:long,[key]:lo})
  const high=await check(r,detail,{style:long,[key]:hi})
  const channel=key==='roots'||key==='hairColor'?'color':'position'
  assert(!low[channel].equals(high[channel]),'Brak efektu '+key+' / LOD '+detail)
  if(key==='hairLength')assert(high.minY<low.minY-.001,'Dłuższe włosy nie sięgają niżej')
  if(channel==='color')assert(low.position.equals(high.position),'Kolor zmienił geometrię '+key)
 }
 const replay=await check(saved,detail,{style:long})
 for(const [key,value] of Object.entries(first))if(Buffer.isBuffer(value)){
  assert(value.equals(replay[key]),'Niepowtarzalne '+key+' / LOD '+detail)
 }
}

try{
 for(const {recipe:r} of presets){
  const close=new Map()
  for(const detail of [0,1]){
   for(const style of styles){
    const {triangles}=await check(r,detail,{style})
    if(!detail)close.set(style,triangles)
    else assert(triangles<close.get(style),'LOD nie upraszcza fryzury '+style)
   }
   console.log(r.source,'LOD',detail,'sprawdzono fryzur',styles.length)
  }
 }
 const lucja=presets.find(p=>p.recipe.source==='A03').recipe
 for(const detail of [0,1])await controls(lucja,detail)
}finally{
 engine.dispose()
 assert.deepEqual(engine.stats(),{assets:0,refs:0})
}
console.log(JSON.stringify({...stats,minCoverMm:+stats.minCoverMm.toFixed(2),seconds:+((performance.now()-start)/1000).toFixed(2)}))
