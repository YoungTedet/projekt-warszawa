// node src/test-tailoring.mjs
// Pomiar skóry po przecięciu trójkątów płaszczyznami prostopadłymi do kości.
// Wymiary po przeliczeniu do wzrostu postaci, w milimetrach.
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {createEngine,modular,presets,tops} from './engine.mjs'
import {nodeLoad} from './read.mjs'
import {pivot} from './sculpt.mjs'

const engine=createEngine({limit:8,load:nodeLoad})
const moves=[['pose',0],['walk',.39],['run',.11],['wave',1.22]]
const short=new Set(['street','tee','cycling'])
const mm=values=>values.map(n=>Math.round(n)).join('×')
const close=(a,b,tolerance,label)=>{
 assert.equal(a.length,b.length,label)
 for(let i=0;i<a.length;i++){
  const diff=Math.abs(a[i]-b[i])
  assert(diff<=tolerance,label+' '+mm(a)+' / '+mm(b)+' mm')
 }
}
function measure(actor,side){
 const sk=actor.skeleton,scale=actor.scale*1000
 const names=['Arm','ForeArm','Hand'].map(k=>side+k)
 const [shoulder,elbow,wrist]=names.map(n=>pivot(sk,n))
 const up=elbow.clone().sub(shoulder),axis=wrist.clone().sub(elbow)
 const lengths=[up.length()*scale,axis.length()*scale]
 axis.normalize()
 const lateral=new Vector3(-up.y,up.x,0)
 lateral.addScaledVector(axis,-lateral.dot(axis)).normalize()
 const normal=axis.clone().cross(lateral)
 const arm=sk.bones.map(b=>b.name.startsWith(side)&&/Arm|Hand/.test(b.name))
 const hand=sk.bones.map(b=>b.name.startsWith(side+'Hand'))
 const palm=new Box3(),sections=[.15,.35,.60,1].map(t=>({at:t*lengths[1],box:new Box3()}))
 const tmp=new Vector3()
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh||!/^(Body|Top)_/.test(m.name)||m.material.name!=='Cera')return
  const {position,skinWeight,skinIndex}=m.geometry.attributes,idx=m.geometry.index.array
  const pts=Array.from({length:position.count},(_,i)=>{
   let a=0,h=0
   for(let j=0;j<4;j++){
    const bone=skinIndex.getComponent(i,j),w=skinWeight.getComponent(i,j)
    if(arm[bone])a+=w
    if(hand[bone])h+=w
   }
   if(a<.6)return null
   const v=new Vector3().fromBufferAttribute(position,i).sub(elbow)
   v.set(v.dot(lateral),v.dot(normal),v.dot(axis)).multiplyScalar(scale)
   if(h>=.5)palm.expandByPoint(v)
   return v
  })
  for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){
   const a=pts[idx[i+k]],b=pts[idx[i+(k+1)%3]]
   if(!a||!b||a.z===b.z)continue
   for(const {at,box} of sections){
    const t=(at-a.z)/(b.z-a.z)
    if(t>=0&&t<=1)box.expandByPoint(tmp.lerpVectors(a,b,t))
   }
  }
 })
 const widths=sections.map(({box})=>box.getSize(new Vector3()).toArray().slice(0,2))
 const handSize=palm.getSize(new Vector3()).toArray()
 const motion=[]
 for(const [mode,t] of moves){
  actor.sample(t,mode)
  const [a,b,c]=names.map(n=>sk.getBoneByName(n).getWorldPosition(new Vector3()).multiplyScalar(1000))
  close([a.distanceTo(b),b.distanceTo(c)],lengths,.05,mode+' / długość w ruchu')
  motion.push(...a.toArray(),...b.toArray(),...c.toArray())
 }
 return {lengths,handSize,widths,motion}
}
async function inspect(r,detail,underwear=false){
 const actor=await engine.create({...r,style:'none'},{underwear,detail})
 try{
  return ['Left','Right'].map(side=>measure(actor,side))
 }finally{actor.dispose()}
}
let total=0,variations=0
for(const {recipe:r} of presets)for(const detail of [0,1]){
 const body=await inspect(r,detail,true)
 let first
 const rows=[]
 for(const {id:top} of tops){
  const dressed=await inspect({...modular(r),top},detail)
  first??=dressed
  for(const [side,v] of dressed.entries()){
   const ref=body[side],tag=[r.source,detail,top,side].join(' / ')
   assert(ref.handSize.every(x=>x>20)&&ref.widths.flat().every(x=>x>20),tag+' / brak wzorca')
   close(v.lengths,ref.lengths,5,tag+' / kości')
   close(v.motion,first[side].motion,.05,tag+' / pozycja po zmianie stroju')
   close(v.handSize,ref.handSize,7,tag+' / dłoń')
   close(v.widths[3],ref.widths[3],5,tag+' / nadgarstek')
   // Przy długim rękawie plik zawiera tylko skórę nadgarstka i dłoni.
   if(short.has(top))for(let i=0;i<3;i++)close(v.widths[i],ref.widths[i],7,tag+' / przekrój '+i)
   total++
  }
  if(top==='street')for(const sign of [-1,1]){
   const variant=await inspect({...modular(r),top,fit:sign,hem:sign,sleeve:sign,shoulderDrop:sign},detail)
   // Przesunięcia szwów i nadruku nie mogą przesuwać ani ściskać skóry.
   assert.deepEqual(variant,dressed,r.source+' / zmiana kroju zmieniła anatomię')
   variations++
  }
  const v=dressed[0]
  rows.push([top,mm(v.lengths),short.has(top)?mm(v.widths[0]):'—',mm(v.widths[3]),mm(v.handSize)].join('  '))
 }
 const b=body[0]
 console.log(r.source,'LOD',detail,'| ramię × przedramię | przekrój przy łokciu | nadgarstek | dłoń (mm)')
 console.log('bielizna',mm(b.lengths),mm(b.widths[0]),mm(b.widths[3]),mm(b.handSize))
 console.log(rows.join('\n'))
}
assert.equal(engine.stats().refs,0)
engine.dispose()
console.log('Sprawdzono',total,'kończyn w',moves.length,'ruchach i',variations,'skrajnych ustawień kroju Powiśla')
