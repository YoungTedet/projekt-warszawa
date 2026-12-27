// node src/test-athletics.mjs [--stress]
import assert from 'node:assert/strict'
import {Vector3,Box3} from 'three'
import {createEngine,modular,presets,training,withTraining,encode,decode} from './engine.mjs'
import {nodeLoad} from './read.mjs'
import {pivot} from './sculpt.mjs'
import {makeAthletics} from './athletics.mjs'

const stress=process.argv.includes('--stress')
const engine=createEngine({limit:8,load:nodeLoad})
const all={bodyFat:1,upperMuscle:1,legMuscle:1,definition:1}
let models=0,minDet=1

// Cross the real triangles with a plane perpendicular to the bone. Use
// both diameters so that a longer limb cannot masquerade as more muscle.
function section(actor,start,end,t,radius){
 const sk=actor.skeleton,a=pivot(sk,start),b=pivot(sk,end)
 const centre=a.clone().lerp(b,t),axis=b.sub(a).normalize()
 const lateral=new Vector3(-axis.y,axis.x,0).normalize()
 const front=axis.clone().cross(lateral),box=new Box3(),tmp=new Vector3()
 const g=actor.rig.getObjectByName('Body_0').geometry
 const {position:p}=g.attributes,ix=g.index.array
 const pts=Array.from({length:p.count},(_,i)=>{
  const v=new Vector3().fromBufferAttribute(p,i).sub(centre)
  if(Math.abs(v.dot(axis))>.135||v.x< -radius-.10||v.x>radius+.10)return null
  return v.set(v.dot(lateral),v.dot(front),v.dot(axis))
 })
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){
  const u=pts[ix[i+k]],v=pts[ix[i+(k+1)%3]]
  if(!u||!v||u.z*v.z>0||u.z===v.z)continue
  tmp.lerpVectors(u,v,u.z/(u.z-v.z))
  if(tmp.lengthSq()<radius*radius)box.expandByPoint(tmp)
 }
 const size=box.getSize(tmp)
 assert(size.x>.018&&size.y>.018,start+' / brak przekroju')
 return Math.sqrt(size.x*size.y)*actor.scale*1000
}

function verifyUnchanged(actor){
 const sk=actor.skeleton,p=new Vector3(),q=new Vector3()
 const neutral=makeAthletics({...actor.recipe,fitness:1},sk)
 const muscle=makeAthletics({...actor.recipe,...all},sk)
 const {position,skinWeight,skinIndex}=actor.rig.getObjectByName('Body_0').geometry.attributes
 const top=pivot(sk,'LeftUpLeg').y
 let medial=0,hands=0
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  p.set(x+.019,y+.006,z-.028);q.copy(p)
  assert(neutral(x,y,z,p)===p&&p.equals(q),'Zmiana wcześniejszej sylwetki przy zerowych suwakach')
  muscle(x,y,z,p)
  const name=sk.bones[skinIndex.getX(i)].name
  if(/Hand/.test(name)&&skinWeight.getX(i)>.6){hands++;assert(p.equals(q),'Zmieniony kształt dłoni')}
  if(/Foot|Toe/.test(name)&&skinWeight.getX(i)>.6)assert(p.equals(q),'Zmieniona stopa')
  if(y<top&&Math.abs(x)>.0005){
   medial++
   assert((p.x-.019)*x>0,'Przekroczenie osi symetrii nóg')
  }
 }
 assert(hands>5&&medial>50)
 for(const name of ['Head','Neck','LeftHand','RightHand','LeftFoot','RightFoot']){
  const v=pivot(sk,name)
  assert(muscle(v.x,v.y,v.z,p.copy(v)).equals(v),name)
 }
 const knee=pivot(sk,'LeftLeg'),thigh=pivot(sk,'LeftUpLeg')
 const v=knee.lerp(thigh,.45).add(new Vector3(.012,0,.080))
 const amount=bodyFat=>{
  const delta=definition=>makeAthletics({...actor.recipe,bodyFat,definition},sk)(v.x,v.y,v.z,v.clone())
  return delta(1).distanceTo(delta(0))
 }
 assert(amount(-1)>amount(1)*1.5,'Tkanka tłuszczowa nie łagodzi zarysu mięśnia')
}

// A separating plane between the complete sets of exposed leg vertices
// guarantees that their triangles do not cross in the sampled pose.
function legGap(actor){
 const sk=actor.skeleton,m=actor.rig.getObjectByName('Body_0')
 const {position,skinIndex}=m.geometry.attributes
 const limit=pivot(sk,'LeftUpLeg').y-.05,vertices=[],p=new Vector3()
 for(let i=0;i<position.count;i++){
  const name=sk.bones[skinIndex.getX(i)].name
  if(name.includes('Leg')&&position.getY(i)<limit)vertices.push({i,left:name.startsWith('Left')})
 }
 for(const move of ['pose','walk','run'])for(let j=0;j<(move==='pose'?1:12);j++){
  const clip=actor.clips[move==='run'?2:1]
  actor.sample(clip.duration*j/12,move,'natural')
  let l=Infinity,r=-Infinity
  for(const {left,i} of vertices){
   m.getVertexPosition(i,p)
   if(left)l=Math.min(l,p.x)
   else r=Math.max(r,p.x)
  }
  assert(Number.isFinite(l-r)&&l>r,actor.recipe.source+' / '+move+' / odstęp nóg '+(l-r))
 }
}

async function measure(r,detail,check=false,moving=false){
 const actor=await engine.create(r,{detail,underwear:true})
 try{
  minDet=Math.min(minDet,actor.diagnostics.minDet);models++
  if(check)verifyUnchanged(actor)
  if(moving)legGap(actor)
  return [
   section(actor,'LeftArm','LeftForeArm',.56,.082),
   section(actor,'LeftForeArm','LeftHand',.31,.073),
   section(actor,'LeftLeg','LeftUpLeg',.39,.12),
   section(actor,'LeftFoot','LeftLeg',.63,.092),
   section(actor,'Hips','Neck',.31,.21)]
 }finally{actor.dispose()}
}

const extremes=[]
for(const build of [-1,0,1])for(let i=0;i<16;i++){
 if(!stress&&!(i===0&&build===-1||i===15&&build===1||i===14&&build===0))continue
 const shape=Object.fromEntries(['build','chest','waist','hips','arms','belly','thighs','calves','legs','shoulders'].map(k=>[k,build]))
 const anatomy=Object.fromEntries(Object.keys(all).map((k,j)=>[k,(i>>j)&1?1:-1]))
 extremes.push({...shape,fitness:build===1?1:0,...anatomy})
}

for(const {recipe:r} of presets)for(const detail of [0,1]){
 const tag=r.source+' LOD'+detail
 const neutral=await measure(r,detail,true)
 const upper=await measure({...r,upperMuscle:1},detail)
 const lower=await measure({...r,legMuscle:1},detail)
 const soft=await measure({...r,bodyFat:1},detail)
 for(const j of [0,1]){
  assert(upper[j]>neutral[j]+3,tag+' / brak przyrostu ramienia')
  assert.equal(lower[j],neutral[j])
 }
 for(const j of [2,3]){
  assert(lower[j]>neutral[j]+4,tag+' / brak przyrostu nóg')
  assert.equal(upper[j],neutral[j])
 }
 assert(soft[4]>neutral[4]+9,tag+' / brak zmiany w talii')
 const sport={}
 for(const {id} of training){
  const next=withTraining(r,id)
  assert.deepEqual(decode(encode(next)),JSON.parse(JSON.stringify(next)))
  sport[id]=await measure(next,detail,false,id==='rower'||id==='sila')
 }
 assert(sport.basen[0]>sport.rower[0]&&sport.rower[2]>sport.basen[2],tag+' / brak specjalizacji')
 assert(sport.sila[0]>sport.lekka[0]&&sport.sila[2]>sport.lekka[2],tag+' / brak wpływu treningu')
 const show=a=>a.map(Math.round).join('/')
 console.log(tag,'ramię, przedramię, udo, łydka, talia [mm]',show(neutral),'→ siła',show(sport.sila))
 for(const o of extremes)for(const layer of ['body','source','modular']){
  const base=layer==='modular'?modular(r):r
  const a=await engine.create({...base,...o},{detail,underwear:layer==='body'})
  try{
   assert(a.diagnostics.minDet>.07,tag+' / '+layer+' / za duże odkształcenie')
   if(layer==='body'&&o.build===1&&o.legMuscle===1&&o.definition===1&&o.bodyFat===1)legGap(a)
   minDet=Math.min(minDet,a.diagnostics.minDet);models++
  }finally{a.dispose()}
 }
}
assert.equal(engine.stats().refs,0)
engine.dispose()
console.log('Sprawdzono',models,'modeli, minimalny wyznacznik',minDet.toFixed(3))
