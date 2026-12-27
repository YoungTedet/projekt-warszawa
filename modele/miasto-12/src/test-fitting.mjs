// node src/test-fitting.mjs
// Test runtime animation, deterministic seeking, and the clip sent to GLTFExporter.
// Positions are measured after posing, in world millimetres. Angles are degrees.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Vector3,Quaternion} from 'three'
import {createEngine,presets,modular,actions,expressions} from './engine.mjs'
import {bake} from './export.mjs'
import {fittingDuration} from './fitting.mjs'
import {nodeLoad} from './read.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const hz=30,end=hz*fittingDuration,deg=180/Math.PI
assert.equal(fittingDuration,10.8)
assert(actions.some(a=>a.id==='fitting'))
assert.deepEqual(presets.map(({recipe:r})=>r.source).sort(),['A03','D16','H02'])
const sides=['Left','Right']
const joints=['Hips','Head',...sides.flatMap(s=>['Foot','ToeBase','Toe_End','UpLeg','Leg','Shoulder','Arm','ForeArm','Hand'].map(k=>s+k))]
const metrics={models:0,frames:0,clips:0,seeks:0,returns:0,periods:0}
const warnings=[],failures=[]
const round=x=>+x.toFixed(4)
const limits=(x,low,high,name)=>assert(x>=low&&x<=high,name+' = '+x+' ('+low+' … '+high+')')
const orientation=(a,b)=>a.angleTo(b)*deg
function frame(nodes){
 const pose={}
 for(const [name,b] of nodes){
  const p=new Vector3().setFromMatrixPosition(b.matrixWorld).multiplyScalar(1000)
  const q=b.getWorldQuaternion(new Quaternion()).normalize()
  assert(Number.isFinite(p.x+p.y+p.z+q.lengthSq()),name)
  pose[name]={p,q}
 }
 return pose
}

// Bone anchors alone cannot establish contact with the floor. Measure the
// deformed sole as well, allowing for the simplification in the distant LOD.
function soleProbe(actor){
 const side=actor.skeleton.bones.map(b=>/Foot|Toe/.test(b.name)?Number(b.name.startsWith('Right')):-1)
 const points=[],p=new Vector3()
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {skinIndex:ids,skinWeight:w}=m.geometry.attributes
  for(let i=0;i<ids.count;i++)for(let j=0;j<4;j++){
   const k=side[ids.getComponent(i,j)]
   if(k<0||!w.getComponent(i,j))continue
   points.push({m,i,k})
   break
  }
 })
 return ()=>{
  const low=[Infinity,Infinity]
  for(const {m,i,k} of points){
   m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld)
   low[k]=Math.min(low[k],1000*p.y)
  }
  return low
 }
}
function planted(t){
 // Hold before the step, during the sleeve check, and after stepping back.
 return t<=.9||t>=8.01?0:t>=1.74&&t<=7.2?1:-1
}
function inspectMotion(a){
 const nodes=joints.map(name=>[name,a.skeleton.getBoneByName(name)])
 const floor=soleProbe(a),poses=[]
 let ground=0
 for(let i=0;i<=end;i++){
  const t=i/hz
  a.sample(t,'fitting')
  poses.push(frame(nodes))
  metrics.frames++
  // Sample the actual footwear every 0.3 s and near both lift apices.
  if(i%9===0||i===39||i===228){
   const [l,r]=floor()
   ground=Math.max(ground,Math.abs(r),planted(t)<0?0:Math.abs(l))
   limits(l,-6,42,'lewy but '+t)
   if(i===39||i===228)limits(l,16,42,'uniesienie buta '+t)
  }
 }
 limits(ground,0,6,'odległość buta od podłoża')
 let slip=0,lengthError=0
 for(const s of sides){
  for(const key of ['Foot','ToeBase','Toe_End']){
   const name=s+key
   for(const [i,f] of poses.entries()){
    const step=s==='Right'?0:planted(i/hz)
    if(step<0)continue
    const base=poses[step?3*hz:0][name]
    slip=Math.max(slip,base.p.distanceTo(f[name].p))
    limits(orientation(base.q,f[name].q),0,.1,'obrót podpartej stopy '+name+' '+i)
   }
  }
  for(const [x,y] of [['UpLeg','Leg'],['Leg','Foot'],['Arm','ForeArm'],['ForeArm','Hand']]){
   const length=f=>f[s+x].p.distanceTo(f[s+y].p)
   const rest=length(poses[0])
   limits(rest,120,680,s+x+' długość')
   for(const pose of poses)lengthError=Math.max(lengthError,Math.abs(length(pose)-rest))
  }
 }
 limits(lengthError,0,.1,'zmiana długości odcinka')
 limits(slip,0,.2,'poślizg podpartej stopy')
 const span=(name,axis)=>{
  const values=poses.map(f=>f[name].p[axis])
  return Math.max(...values)-Math.min(...values)
 }
 const stride=poses[3*hz].LeftFoot.p.z-poses[0].LeftFoot.p.z
 const lift=span('LeftFoot','y'),hip=span('Hips','x')
 limits(stride,60,115,'dostawienie stopy')
 limits(lift,20,45,'wysokość kroku')
 limits(hip,22,85,'przeniesienie ciężaru')
 limits(span('Hips','y'),0,20,'ruch bioder w pionie')
 limits(span('Hips','z'),5,50,'ruch bioder w przód')
 limits(span('LeftHand','y'),150,540,'gest nadgarstka')
 // Bound displacement, change of velocity, and angular step at 30 Hz.
 // The complete trace includes take-off, landing, both arm transitions
 // and the transition from the end of one cycle into the next.
 a.sample(fittingDuration+1/hz,'fitting')
 poses.push(frame(nodes))
 function continuity(keys,maxStep,maxDelta,maxAngle){
  let speed=0,delta=0,angle=0
  for(const key of keys){
   const change=new Vector3(),previous=new Vector3()
   for(let i=1;i<poses.length;i++){
    const now=poses[i][key],last=poses[i-1][key]
    change.subVectors(now.p,last.p)
    const v=change.length(),d=i===1?0:change.distanceTo(previous),turn=orientation(now.q,last.q)
    if(v>maxStep||d>maxDelta||turn>maxAngle)assert.fail(key+' '+round(i/hz)+' s '+JSON.stringify({v,d,turn}))
    speed=Math.max(speed,v);delta=Math.max(delta,d);angle=Math.max(angle,turn)
    previous.copy(change)
   }
  }
  return {speed,delta,angle}
 }
 const wrist=continuity(['LeftHand','RightHand'],36,6,9)
 const shoulder=continuity(['LeftShoulder','RightShoulder','LeftArm','RightArm'],8,2,3.5)
 continuity(['LeftForeArm','RightForeArm'],14,3,8)
 continuity(['Hips','LeftFoot','RightFoot'],11,3,1)
 continuity(['Head'],10,3,4)
 return {slip,ground,hip,stride,lift,wrist:wrist.speed,wristDelta:wrist.delta,wristDeg:wrist.angle,
  shoulder:shoulder.speed,shoulderDelta:shoulder.delta,shoulderDeg:shoulder.angle}
}

// No action blending is assumed. The requested frame must be independent
// of the previous mode, including all facial morphs and moving hair tips.
function inspectSeeking(a){
 const nodes=[]
 a.rig.traverse(m=>{if(m.morphTargetInfluences?.length)nodes.push(m)})
 function read(mode,t,mood='natural'){
  a.sample(t,mode,mood)
  const out=[]
  for(const b of a.skeleton.bones)out.push(...b.matrixWorld.elements)
  for(const m of nodes)out.push(...m.morphTargetInfluences)
  return out
 }
 function same(actual,expected,label){
  assert.equal(actual.length,expected.length)
  for(let i=0;i<actual.length;i++)if(!(Math.abs(actual[i]-expected[i])<1e-6)){
   assert.fail(label+' ['+i+'] '+actual[i]+' ≠ '+expected[i])
  }
 }
 // Look at the actual live state, not just the repeated frame that bake()
 // writes as the final key. Include facial moods with a wink or pulse.
 for(const {id} of expressions)for(const t of [0,1.37,3.54,4.36,5.6,7.88,10.75]){
  same(read('fitting',t+fittingDuration,id),read('fitting',t,id),'cykl '+id+' '+t)
  metrics.periods++
 }
 const times=[0,.92,1.31,1.71,2.78,3.88,4.36,4.87,5.97,7.23,7.61,7.99,10.799,10.8,14.31]
 const reference=times.map(t=>read('fitting',t))
 for(const i of [14,6,11,0,10,7,8,2,12,4,13,1,5,9,3]){
  same(read('fitting',times[i]),reference[i],'przewijanie '+times[i])
  metrics.seeks++
 }
 for(const {id} of actions){
  if(id==='fitting')continue
  const other=read(id,.417,'happy')
  same(read('fitting',times[6]),reference[6],id+' → fitting')
  same(read(id,.417,'happy'),other,'fitting → '+id)
  same(read('fitting',0),reference[0],id+' → początek')
  metrics.returns++
 }
}
function inspectBake(a,label){
 const clip=bake(a,'fitting')
 assert.equal(clip.duration,10.8)
 assert.equal(clip.name,'fitting')
 assert(clip.validate())
 const tracks=new Map(clip.tracks.map(t=>[t.name,t]))
 for(const b of a.skeleton.bones)assert(tracks.has(b.name+'.quaternion'),b.name)
 assert(tracks.has('Hips.position'))
 a.rig.traverse(m=>{
  if(m.morphTargetInfluences?.length){
   const track=tracks.get(m.name+'.morphTargetInfluences')
   assert.equal(track?.getValueSize(),m.morphTargetInfluences.length,'mimika lub włosy '+m.name)
  }
 })
 const last=clip.duration/Math.ceil(24*clip.duration)
 let headEnd=0
 for(const track of clip.tracks){
  const {times,values,name}=track,size=track.getValueSize()
  assert.equal(times[0],0,name)
  limits(Math.abs(times.at(-1)-clip.duration),0,1e-6,name+' długość')
  assert(values.every(Number.isFinite),name)
  if(name.endsWith('.quaternion')){
   const q=new Quaternion().fromArray(values,0).normalize()
   const end=new Quaternion().fromArray(values,values.length-4).normalize()
   limits(orientation(q,end),0,.001,name+' domknięcie')
   const prev=new Quaternion().fromArray(track.createInterpolant().evaluate(clip.duration-last)).normalize()
   const jump=orientation(prev,end)
   if(name==='Head.quaternion'){
    headEnd=jump
    if(jump>1)warnings.push(label+' ostatni krok głowy '+round(jump)+'°')
   }
   limits(jump,0,5,name+' ostatni krok')
  }else{
   for(let i=0;i<size;i++)limits(Math.abs(values[i]-values[values.length-size+i]),0,1e-6,name+' domknięcie')
  }
 }
 // Validate actual bone values in the baked stream against the live actor
 // at exact sampled key times, including the raised hand and the return.
 for(const frame of [0,32,89,108,185,246]){
  const t=last*frame
  a.sample(t,'fitting')
  for(const key of joints){
   const b=a.skeleton.getBoneByName(key)
   const q=new Quaternion().fromArray(tracks.get(key+'.quaternion').createInterpolant().evaluate(t)).normalize()
   limits(orientation(q,b.quaternion.clone().normalize()),0,.01,key+' po wypaleniu')
  }
  const pos=new Vector3().fromArray(tracks.get('Hips.position').createInterpolant().evaluate(t))
  limits(pos.distanceTo(a.skeleton.getBoneByName('Hips').position),0,1e-6,'biodra po wypaleniu')
 }
 metrics.clips++
 return headEnd
}

const engine=createEngine({load:nodeLoad}),start=performance.now()
try{
 for(const {recipe} of presets)for(const r of [recipe,modular(recipe)])for(const detail of [0,1]){
  const label=recipe.source+' '+(r.source?'foto':'modular')+' LOD'+detail
  const a=await engine.create(r,{detail})
  try{
   const result=inspectMotion(a)
   inspectSeeking(a)
   result.headEnd=inspectBake(a,label)
   console.log(label,JSON.stringify(result,(_,x)=>typeof x==='number'?round(x):x))
   metrics.models++
  }catch(e){failures.push(label+' '+e.message)}
  finally{a.dispose()}
 }
}finally{engine.dispose()}
assert.deepEqual(engine.stats(),{assets:0,refs:0})
console.log(JSON.stringify({...metrics,seconds:round((performance.now()-start)/1000)}))
if(warnings.length)console.warn(warnings.join('\n'))
assert.equal(failures.length,0,failures.join('\n'))
assert.equal(metrics.models,12)
assert.equal(metrics.clips,12)
assert.equal(metrics.frames,12*325)
