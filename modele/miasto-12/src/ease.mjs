import {Vector3} from 'three'
import {physique} from './body.mjs'
import {pivot} from './sculpt.mjs'

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// A loose layer bridges the valleys between muscles. Sample the full field
// at the joints and waistband, and a softer field under the excess fabric.
// Garment pieces, trims and seams share this transform; skin keeps its own.
export function garmentField(r,sk,body){
 if(!(r.bodyFat||r.upperMuscle||r.legMuscle||r.definition||r.bust||r.glutes))return body
 const hip=pivot(sk,'LeftUpLeg'),ankle=pivot(sk,'LeftFoot'),arm=pivot(sk,'LeftArm')
 const elbow=pivot(sk,'LeftForeArm'),hand=pivot(sk,'LeftHand'),neck=pivot(sk,'Neck')
 const upper=elbow.clone().sub(arm),lower=hand.clone().sub(elbow)
 const U=upper.length(),L=lower.length()
 upper.normalize();lower.normalize()
 const trousers=r.source?r.source!=='H02':!['bermuda','jorts'].includes(r.bottom)
 const sleeves=r.source||!['tee','street','cycling'].includes(r.top)
 const loose=r.legCut==='wide'||r.bottom==='cargo'||r.source==='D16'
 const legFollow=loose?.22:r.legCut==='taper'?.58:.36
 const sleeveFollow=r.source==='A03'?.48-.21*r.sleeve:.49
 const fabric=physique({...r,
   legMuscle:r.legMuscle*legFollow,thighs:r.thighs*(legFollow+.13),calves:r.calves*legFollow,
   arms:r.arms*sleeveFollow,upperMuscle:r.upperMuscle*sleeveFollow,
   fitness:r.fitness*.31,definition:r.definition*.12,bodyFat:r.bodyFat*.64},sk)
 const q=new Vector3()
 return (x,y,z,p)=>{
  body(x,y,z,p)
  const ax=Math.abs(x)
  if(y>neck.y||y<ankle.y)return p
  let k=0
  if(trousers&&y<hip.y-.015){
   k=smooth((hip.y-y-.015)/.206)*smooth((y-ankle.y)/.117)
  }else if(sleeves&&ax>arm.x+.022&&y>hip.y){
   const u=(ax-arm.x)*upper.x+(y-arm.y)*upper.y+(z-arm.z)*upper.z
   const v=(ax-elbow.x)*lower.x+(y-elbow.y)*lower.y+(z-elbow.z)*lower.z
   k=smooth((ax-arm.x-.022)/.096)*smooth((u-.008)/(.38*U))*smooth((L-v)/.096)
  }
  if(k)p.lerp(fabric(x,y,z,q),k)
  return p
 }
}

