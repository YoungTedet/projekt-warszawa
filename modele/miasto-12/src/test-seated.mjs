// node src/test-seated.mjs — pozycja na trybunie, podparcie i powrót do ruchu.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Box3,Ray,Raycaster,Vector3} from 'three'
import {trybuna,createEngine,actions,modular,recipe,training} from './engine.mjs'
import {createSeatPose,fitSeat} from './seated.mjs'
import {stadiumBench} from './bench.mjs'
import {nodeLoad} from './read.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const engine=createEngine({load:nodeLoad}),source=recipe({source:'A03'})
const stats={models:0,returns:0,triangles:0,gapsMm:[]}
const V=()=>new Vector3()
function frame(actor){
 const values=[]
 for(const b of actor.skeleton.bones)values.push(...b.position,...b.quaternion,...b.matrixWorld.elements)
 actor.rig.traverse(m=>{if(m.morphTargetInfluences)values.push(...m.morphTargetInfluences)})
 assert(values.every(Number.isFinite))
 return values
}

function playback(actor){
 const sk=actor.skeleton,pose=createSeatPose(sk)
 const hips=sk.getBoneByName('Hips')
 function check(){
  assert.deepEqual(hips.position.toArray(),[0,.573,.018])
  assert.deepEqual(hips.quaternion.toArray(),[-.6034117,0,0,.7974298])
  assert.deepEqual(sk.getBoneByName('Head').quaternion.toArray(),[-.1833277,.1514964,.0445891,.9702843])
  assert.deepEqual(sk.getBoneByName('LeftLeg').quaternion.toArray(),[.7544715,.0988502,.1214787,-.637373])
  assert(sk.getBoneByName('LeftLeg').getWorldPosition(V()).y>sk.getBoneByName('RightLeg').getWorldPosition(V()).y)
 }
 for(const {id} of actions){
  if(id==='seated')continue
  actor.sample(1.84,id,'happy')
  const before=frame(actor)
  pose.apply();pose.apply();actor.root.updateMatrixWorld(true)
  check()
  const expected=sk.bones.map(b=>b.quaternion.toArray())
  pose.reset();pose.reset();actor.root.updateMatrixWorld(true)
  assert.deepEqual(frame(actor),before,'reset / '+id)
  for(const time of [.38,3.8,.12]){
   actor.sample(time,'seated')
   check()
   assert.deepEqual(sk.bones.map(b=>b.quaternion.toArray()),expected)
  }
  actor.sample(1.84,id,'happy')
  assert.deepEqual(frame(actor),before,'po powrocie do '+id)
  stats.returns++
 }
}

const ray=new Ray(),hit=V()
function crosses(a,b){
 for(let j=0;j<3;j++){
  ray.origin.copy(a[j])
  ray.direction.subVectors(a[(j+1)%3],a[j])
  const length=ray.direction.length()
  if(length<1e-8)continue
  ray.direction.divideScalar(length)
  if(ray.intersectTriangle(...b,false,hit)&&hit.distanceTo(ray.origin)<length-1e-7)return true
 }
 return false
}
function cells({min,max},visit){
 const step=25
 for(let z=Math.floor(min.z*step);z<=max.z*step;z++)
  for(let y=Math.floor(min.y*step);y<=max.y*step;y++)
   for(let x=Math.floor(min.x*step);x<=max.x*step;x++)visit(x+256*(y+256*z))
}
function triangles(mesh,visit){
 const {index,attributes:{position:p}}=mesh.geometry
 const pts=Array.from({length:p.count},(_,i)=>mesh.getVertexPosition(i,V()).applyMatrix4(mesh.matrixWorld))
 const vertex=i=>pts[index?index.getX(i):i],box=new Box3()
 for(let i=0;i<(index?.count??p.count);i+=3){
  const tri=[vertex(i),vertex(i+1),vertex(i+2)]
  visit(tri,box.setFromPoints(tri))
  stats.triangles++
 }
 return pts
}
function contact(actor,bench){
 actor.sample(.38,'seated')
 fitSeat(bench,actor)
 const matrix=bench.matrixWorld.clone()
 fitSeat(bench,actor)
 assert(bench.matrixWorld.equals(matrix),'Skala fotela narasta po ponownym dopasowaniu')
 const grid=new Map(),bounds=new Box3().setFromObject(bench)
 assert(Math.abs(bounds.min.y)<1e-6,'Stelaż nad podłogą')
 bench.traverse(m=>{
  if(m.isMesh)triangles(m,(tri,box)=>{
   const part={tri,box:box.clone(),name:m.name}
   cells(box,key=>{
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(part)
   })
  })
 })
 let support
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const pts=triangles(m,(tri,box)=>{
   if(!box.intersectsBox(bounds))return
   cells(box,key=>{
    for(const part of grid.get(key)??[]){
     if(!part.box.intersectsBox(box))continue
     assert(!crosses(tri,part.tri)&&!crosses(part.tri,tri),m.name+' / '+part.name+' / '+hit.toArray())
    }
   })
  })
  if(/^(Dół • baggy|Kieszenie • jeans)$/.test(m.material.name)){
   for(const p of pts)if(p.z<.24*actor.scale&&(!support||p.y<support.y))support=p
  }
 })
 // Pomiar na trójkątach gotowego fotela niezależnie od wzoru w fitSeat.
 assert(support)
 const down=new Raycaster(support,new Vector3(0,-1,0))
 const seat=down.intersectObject(bench,true)[0]
 assert(seat&&seat.distance<.006,'Brak styku z fotelem')
 stats.gapsMm.push(+(seat.distance*1000).toFixed(2))
}

const bench=stadiumBench()
for(const detail of [0,1])for(const options of [
 {},trybuna.settings,{height:151,build:-.17,hips:-.2,legs:-.24},
 {height:183,build:.23,hips:.24,legs:.19,legCut:'wide'},
 ...[-1,1].map(glutes=>({...trybuna.settings,glutes})),
 ...training.map(({settings})=>({...trybuna.settings,...settings}))
]){
 const actor=await engine.create({...source,...options},{detail})
 playback(actor)
 contact(actor,bench)
 stats.models++
 actor.dispose()
}
for(const spec of [modular(source),{source:'D16'},{source:'H02'}]){
 const a=await engine.create(spec)
 assert.throws(()=>a.sample(0,'seated'),'Poza zarezerwowana dla źródłowej Łucji')
 a.dispose()
}
bench.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
engine.dispose()
console.log('Łucja na trybunie',stats)
