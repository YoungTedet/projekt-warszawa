// Run from the engine directory with node src/test-riders.mjs.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {AnimationMixer,Matrix4,Ray,Triangle,Vector3} from 'three'
import {designs,loadDesign} from './designs.mjs'
import {nodeLoad} from './read.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))

const sides=[['Left',1],['Right',-1]]
const wheels=['Przednie_koło','Tylne_koło']
const targets=[...wheels,'Korba','Pedał_1','Pedał_-1']
const v=()=>new Vector3()
const position=(node,space)=>space.worldToLocal(node.getWorldPosition(v()))
const near=(a,b,label)=>assert.ok(a.elements.every((x,i)=>Math.abs(x-b.elements[i])<1e-6),label)

function geometry(mesh){
 const g=mesh.geometry,p=g.attributes.position,ix=g.index.array
 assert.ok(p.count>0&&ix.length>0&&ix.length%3===0,mesh.name)
 for(const a of Object.values(g.attributes)){
  assert.equal(a.count,p.count,mesh.name)
  assert.ok(a.array.every(Number.isFinite),mesh.name)
 }
 assert.ok(ix.every(i=>i<p.count),mesh.name)
 const points=Array.from({length:p.count},(_,i)=>v().fromBufferAttribute(p,i))
 const triangle=new Triangle()
 for(let i=0;i<ix.length;i+=3){
  triangle.set(points[ix[i]],points[ix[i+1]],points[ix[i+2]])
  assert.ok(triangle.getArea()>1e-13,mesh.name+' degenerate triangle '+i/3)
 }
 return ix.length/3
}

function footwear(mesh,socks){
 const {skinIndex,skinWeight,uv,position:p}=mesh.geometry.attributes
 assert.ok(mesh.isSkinnedMesh&&mesh.material.map?.isTexture&&uv,mesh.name)
 const used=new Set()
 for(let i=0;i<p.count;i++){
  const side=p.getX(i)>0?'Left':'Right'
  let total=0
  for(let k=0;k<4;k++){
   const weight=skinWeight.getComponent(i,k)
   assert.ok(weight>=0&&weight<=1)
   if(!weight)continue
   const bone=mesh.skeleton.bones[skinIndex.getComponent(i,k)]?.name
   assert.ok(bone===side+'Foot'||(socks&&bone===side+'Leg'),mesh.name+' on '+bone)
   used.add(bone)
   total+=weight
  }
  assert.ok(Math.abs(total-1)<1e-5,mesh.name+' weights')
 }
 for(const [side] of sides)assert.ok(used.has(side+'Foot'))
 return geometry(mesh)
}

// Cast from underneath the crank spindle through the actual animated sole.
// The pedal platform is rounded, so a few millimetres of overlap are normal.
function contacts(shoe,bike){
 const ix=shoe.geometry.index.array
 const meshToBike=new Matrix4().copy(bike.matrixWorld).invert().multiply(shoe.matrixWorld)
 const points=Array.from({length:shoe.geometry.attributes.position.count},
  (_,i)=>shoe.getVertexPosition(i,v()).applyMatrix4(meshToBike))
 const ray=new Ray(v(),new Vector3(0,1,0)),hit=v()
 return sides.map(([side,s])=>{
  const pedal=bike.getObjectByName('Pedał_'+s),centre=position(pedal,bike)
  const platform=pedal.geometry.attributes.position
  const toBike=new Matrix4().copy(bike.matrixWorld).invert().multiply(pedal.matrixWorld)
  let top=-Infinity,sole=Infinity
  for(let i=0;i<platform.count;i++)top=Math.max(top,hit.fromBufferAttribute(platform,i).applyMatrix4(toBike).y)
  ray.origin.copy(centre).y-=.16
  for(let k=0;k<ix.length;k+=3){
   if(ray.intersectTriangle(points[ix[k]],points[ix[k+1]],points[ix[k+2]],false,hit))sole=Math.min(sole,hit.y)
  }
  const gap=sole-top
  assert.ok(gap>=-.011&&gap<=.006,side+' sole gap '+gap)
  return gap
 })
}

function visible(mesh){
 for(let p=mesh;p;p=p.parent)if(!p.visible)return false
 return true
}

async function check(design,level){
 const road=design.id==='D09'||design.id==='D10',label=design.id+' LOD '+level
 let original,turn
 const actor=await loadDesign(design,async path=>{
  const asset=await nodeLoad(path)
  if(path==='rigs/'+design.bike+'.glb'){
   original=asset.scene.clone()
   turn=asset.animations.find(a=>a.name==='Rower')
  }
  return asset
 },level)
 const {bicycle:bike,rig,root}=actor
 const shoe=rig.getObjectByName('Kolarstwo_Buty'),socks=rig.getObjectByName('Kolarstwo_Skarpety')
 const maps=new Map()
 const watch=mesh=>{
  const map=mesh.material.map
  if(!map||maps.has(map))return
  maps.set(map,0)
  map.addEventListener('dispose',()=>maps.set(map,maps.get(map)+1))
 }
 try{
  assert.ok(bike&&turn&&turn.duration>0&&shoe&&socks,label)
  assert.equal(actor.detail,level)
  assert.equal(shoe.material.name,road?'Szosa • mikrofibra':'Gravel • skóra i guma')
  const shoes=footwear(shoe,false),knit=footwear(socks,true)
  watch(shoe);watch(socks)
  rig.traverse(m=>{
   if(m.isSkinnedMesh)assert.ok(!/^(Obuwie_|Buty_i_skarpety_|MTB_Buty)/.test(m.name),'old shoe '+m.name)
  })
  let triangles=0
  bike.traverse(m=>{if(m.isMesh){triangles+=geometry(m);watch(m)}})
  for(const name of wheels){
   const wheel=bike.getObjectByName(name)
   const p=wheel.getObjectByName('Obręcz • '+name).geometry.attributes.position
   let radius=0
   for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getY(i),p.getZ(i)))
   assert.ok(Math.abs(radius-wheel.position.y)<1e-6,name+' tyre radius')
  }
  const grips=sides.map(([side,s])=>new Vector3(...(road?[.180*s,.967,.357]:[.201*s,1.029,.458])))
  const bar=bike.getObjectByName((road?'LOTNA':'GLINA')+' • widelec i osprzęt').geometry.attributes.position
  // Check an actual handlebar ring at each IK target, even on LOD 3.
  for(const grip of grips){
   let best=Infinity
   for(let i=0;i<bar.count;i++){
    const q=v().fromBufferAttribute(bar,i)
    if(q.distanceTo(grip)>.02)continue
    for(let n=2;n<=8&&i+n<=bar.count;n++){
     q.add(v().fromBufferAttribute(bar,i+n-1))
     if(n>=3)best=Math.min(best,q.clone().divideScalar(n).distanceTo(grip))
    }
   }
   assert.ok(best<.0005,label+' handlebar position')
  }
  const mixer=new AnimationMixer(original)
  mixer.clipAction(turn).play()
  const bone=name=>rig.getObjectByName(name)
  function sample(t,mode){
   actor.sample(t,mode)
   root.updateMatrixWorld(true)
   assert.equal(visible(bike),mode==='cycle'||mode==='rest',label+' '+mode+' bicycle')
   assert.equal(visible(shoe),mode!=='rest',label+' '+mode+' shoes')
   assert.ok(visible(socks),label+' '+mode+' socks')
   for(const node of actor.skeleton.bones)assert.ok(node.matrixWorld.elements.every(Number.isFinite),node.name)
  }
  const snapshots=()=>[...actor.skeleton.bones,bike,...targets.map(n=>bike.getObjectByName(n))].map(m=>m.matrixWorld.clone())
  const same=before=>snapshots().forEach((m,i)=>near(m,before[i],label+' pose changed at '+i))
  sample(.35,'walk')
  const walk=snapshots()
  sample(4.23,'cycle')
  const ride=snapshots()
  function pause(){
   if(road){
    sample(.8,'rest')
    assert.ok(bike.position.length()>.35&&bike.quaternion.angleTo(original.quaternion)>1)
    assert.ok(position(bone('Hips'),rig).y<.18)
    for(const [side] of sides)assert.ok(position(bone(side+'Hand'),rig).y<.10)
   }else{
    sample(1.2,'cycle')
    assert.ok(position(bone('RightHand'),bike).distanceTo(grips[1])>.17,'missing wave')
    assert.ok(position(bone('LeftHand'),bike).distanceTo(grips[0])<.11,'wave lost left grip')
   }
  }
  pause();sample(4.23,'cycle');same(ride)
  pause();sample(.35,'walk');same(walk)
  sample(.72,'pose')
  const gaps=[]
  for(let i=0;i<=48;i++){
   // After the wave, both hands stay on the bar for a full crank turn.
   const t=4+turn.duration*i/48
   sample(t,'cycle')
   mixer.setTime(t%turn.duration);original.updateMatrixWorld(true)
   near(bike.matrix,original.matrix,label+' parked transform')
   const worldToBike=new Matrix4().copy(bike.matrixWorld).invert()
   for(const name of targets){
    const local=worldToBike.clone().multiply(bike.getObjectByName(name).matrixWorld)
    near(local,original.getObjectByName(name).matrixWorld,name+' at '+t)
   }
   for(const [j,[side]] of sides.entries()){
    const hand=position(bone(side+'Hand'),bike)
    const middle=position(bone(side+'HandMiddle1'),bike).lerp(position(bone(side+'HandMiddle2'),bike),.5)
    assert.ok(hand.distanceTo(grips[j])<.11&&middle.distanceTo(grips[j])<(road?.033:.058),label+' '+side+' grip')
   }
   gaps.push(...contacts(shoe,bike))
  }
  sample(.35,'walk');same(walk)
  console.log(label,'bike',triangles,'shoes',shoes,'socks',knit,'sole gap mm',
   [Math.min(...gaps),Math.max(...gaps)].map(x=>(1000*x).toFixed(1)))
  return [triangles,shoes,knit]
 }finally{
  actor.dispose()
  for(const [map,count] of maps)assert.equal(count,1,label+' disposed '+map.name)
 }
}

for(const id of ['D09','D10','D15']){
 const design=designs.find(c=>c.id===id)
 let previous=[Infinity,Infinity,Infinity]
 for(let level=0;level<4;level++){
  const result=await check(design,level)
  assert.ok(result.every((n,i)=>n>0&&n<previous[i]),id+' LOD budget')
  previous=result
 }
}
