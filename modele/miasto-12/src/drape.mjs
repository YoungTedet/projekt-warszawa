import {pivot} from './sculpt.mjs'
import {physique} from './body.mjs'
import {fabrics} from './collection.mjs'

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const mix=(x,y,t)=>x+(y-x)*t
const swatches=new Map(fabrics.map(o=>[o.id,o]))

// One continuous field per garment. Trims and pockets follow the same field.
// Skin, joints, shoe soles and hair are never part of these transforms.
export function drape({rig,sk,r}){
 const field=physique(r,sk)
 const [hip,neck,shoulder,thigh,knee,ankle]=['Hips','Neck','LeftArm','LeftUpLeg','LeftLeg','LeftFoot'].map(n=>field.joint(n,pivot(sk,n)))
 const top=swatches.get(r.fabric),bottom=swatches.get(r.trouserFabric)
 const short=['bermuda','jorts'].includes(r.bottom)
 const main=rig.children.find(m=>m.name.startsWith('Bottom_')&&m.material?.name==='Tkanina')
 if(!main)return
 main.geometry.computeBoundingBox()
 const end=main.geometry.boundingBox.min.y
 const length=thigh.y-end
 const opening=short?.16:.26
 // Short hems must maintain an overlap with the visible calf. Long trousers
 // have no hidden shins, so their hem stays inside the footwear overlap.
 const shift=short?(r.legHem>0?-.048:.024)*r.legHem:-.007*r.legHem
 const masks=sk.bones.map(b=>/Arm|Hand/.test(b.name))
 for(const m of rig.children){
  if(!m.isSkinnedMesh||m.material.name==='Cera')continue
  const shirt=m.name.startsWith('Top_')
  if(!shirt&&!m.name.startsWith('Bottom_'))continue
  const {stiffness:s,thickness:d,relief:f}=shirt?top:bottom
  if(!d&&(shirt?!r.shoulderDrop:!(r.legFit||r.legOpening||r.legHem)))continue
  const g=m.geometry,{position:p,skinIndex,skinWeight}=g.attributes
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.sign(x),a=Math.abs(x)
   if(shirt){
    const t=(y-hip.y)/(neck.y-hip.y)
    let w=0
    for(let j=0;j<4;j++)if(masks[skinIndex.getComponent(i,j)])w+=skinWeight.getComponent(i,j)
    const drop=r.shoulderDrop*smooth((a-.08)/.10)*smooth((y-shoulder.y+.19)/.14)
    // Keep the armhole seam fixed under rotation. Add ease to the outer
    // sleeve, leaving a gap for the swinging arm on bulky textiles.
    const armhole=smooth((a-.08)/.055)*smooth((t-.18)/.21)
    const mask=(1-smooth(w))*smooth((1-t)/.26)*(1-.91*armhole)
    const clearance=smooth((w-.25)/.53)*smooth((t-.20)/.16)*smooth((.88-t)/.19)*(.001+.008*s+.5*d+.005*Math.max(0,r.fit))
    const edge=smooth((a-.038)/.092)
    const fall=1-smooth((t-.05)/.75)
    const pleat=.004*f*Math.sin(74*x+5*t+1.5*Math.sin(t*7+x*22))*edge*fall
    const ease=d+(.009*s+pleat)*fall
    p.setXYZ(i,x+side*(.011*drop+edge*mask*ease+clearance),y-.021*drop+mask*fall*(pleat-.006*f),
      z+Math.tanh((z-.018)/.05)*mask*(d+.009*s*fall+pleat))
   }else{
    const t=smooth((thigh.y-y)/length)
    const u=smooth((y-ankle.y)/(knee.y-ankle.y)),v=smooth((y-knee.y)/(thigh.y-knee.y))
    const ox=mix(mix(ankle.x,knee.x,u),thigh.x,v),oz=mix(mix(ankle.z,knee.z,u),thigh.z,v)
    const radial=Math.hypot(a-ox,z-oz)||1
    const loose=r.legFit*(short?.118:.16)*smooth(t/.21)*(1-.8*smooth((t-.45)/.42))
    const cuff=r.legOpening*opening*smooth((t-.38)/.62)
    const pleat=.003*f*Math.sin(6*Math.atan2(a-ox,z-oz)+Math.sin(y*12))
    const amount=Math.max(short?-.105:-.18,loose+cuff)+(d+.003*s+t*pleat)*smooth(t/.25)/Math.max(radial,.06)
    const inset=smooth(a/.062)
    p.setXYZ(i,x+side*inset*(a-ox)*amount,y+shift*smooth((t-.36)/.64),z+(z-oz)*amount)
   }
  }
  p.needsUpdate=true
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 }
}

