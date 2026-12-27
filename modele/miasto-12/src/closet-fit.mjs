import {Matrix4,Quaternion,Vector3} from 'three'

const {abs,min,max}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>max(0,min(1,t))
function ramp(a,b,x){
 const t=clamp((x-a)/(b-a))
 return t*t*(3-2*t)
}
const vector=()=>new Vector3()

// All distances refer to the unscaled rest mesh in metres. A packaged part
// carries inverse bind matrices and names, but no hierarchy or live pose.
function frame(sk,r={}){
 const byName=new Map()
 for(let i=0;i<sk.bones.length;i++)byName.set(sk.bones[i].name,i)
 function joint(name){
  const inv=sk.boneInverses[byName.get(name)]
  if(!inv)throw new Error('Dopasowanie ubrania wymaga kości '+name)
  return vector().setFromMatrixPosition(inv.clone().invert())
 }
 const hip=joint('Hips'),neck=joint('Neck'),head=joint('Head')
 const eye=joint('LeftEye'),crown=joint('HeadTop_End')
 const sides=['Right','Left'].map(side=>{
  const [arm,elbow,wrist,hand,thigh,knee,foot,toe]=
   ['Arm','ForeArm','Hand','HandMiddle1','UpLeg','Leg','Foot','Toe_End'].map(k=>joint(side+k))
  return {arm,elbow,wrist,hand,thigh,knee,foot,toe}
 })
 const {arm,foot,thigh}=sides[1]
 const length=neck.y-foot.y,trunk=neck.y-hip.y
 const female=r.base?r.base==='f':hip.z>.015
 const {build=0,hips=0,thighs=0,waist=0,chest=0,belly=0,glutes=0,bust=0,
  arms=0,calves=0,bodyFat=0,fitness=0,feet=0}=r
 const modular=!r.source&&r.frame==='base'&&!!r.base
 const soft=bodyFat*.037+.09*build
 // Independent widths, depths and front/back offsets at the pelvis, waist,
 // ribcage and collar. Moving an elbow or enlarging a bust should never
 // broaden the entire coat. Radius estimates use the same landmarks as body.
 const pelvis=thigh.x*1.5*(1+soft+.105*hips+.03*thighs)
 const waistX=length*(female?.106:.112)*(1+soft+.143*waist+.05*belly-.047*fitness)
 const chestX=(arm.x*.53+length*.062)*(1+.045*build+.043*chest)
 const neckX=eye.x*(female?2.54:2.79)
 const hipD=length*(female?.086:.077)*(1+soft+.1*hips+.1*glutes)
 const waistD=length*.079*(1+soft+.125*waist+.21*belly)
 const chestD=length*(female?.087:.081)*(1+soft+.14*chest+.13*bust)
 const collarD=eye.x*2.15
 const hipZ=hip.z+length*(.006-.012*glutes)
 const waistZ=hip.z+length*(.013+.018*belly)
 const chestZ=hip.z+length*(.014+.014*bust+.008*chest)
 const collarZ=neck.z+length*.018
 const armR=length*(female?.036:.039)*(1+.084*build+.18*arms+.09*fitness)
 const thighR=length*(female?.069:.06)*(1+.08*build+.18*thighs+.055*hips)
 const calfR=length*(female?.044:.041)*(1+.076*build+.205*calves)
 const shoeW=length*(female?.042:.043)*(1+.117*feet)
 return {skeleton:sk,female,modular,byName,hip,neck,head,eye,crown,sides,length,trunk,pelvis,waistX,chestX,neckX,
  hipD,waistD,chestD,collarD,hipZ,waistZ,chestZ,collarZ,armR,thighR,calfR,shoeW}
}

// A rigid rotation transports the cross section, an independent stretch
// places both endpoints on the new joints. Feather two spans at the elbow.
function segment(a,b,c,d){
 const from=b.clone().sub(a),to=d.clone().sub(c)
 const length=from.length(),next=to.length()
 const q=new Quaternion().setFromUnitVectors(from.normalize(),to.normalize())
 return function map(p,radius,slide,out){
  out.subVectors(p,a)
  const t=out.dot(from)/length
  out.applyQuaternion(q).multiplyScalar(radius)
  out.addScaledVector(to,t*(next-radius*length)+slide).add(c)
  return t
 }
}
function sleeve(src,dst,s,t,size,extra,top,cap){
 const upper=segment(s.arm,s.elbow,t.arm,t.elbow)
 const lower=segment(s.elbow,s.wrist,t.elbow,t.wrist)
 const hand=segment(s.wrist,s.hand,t.wrist,t.hand)
 const radius=dst.armR/src.armR*(top&&src.female&&!dst.female?.86:1)
 const trim=top&&dst.modular&&dst.female
 const palm=t.hand.distanceTo(t.wrist)/s.hand.distanceTo(s.wrist)
 const rise=top?dst.length*size*.019:0
 const elbow=vector(),fingers=vector(),axis=s.elbow.clone().sub(s.arm)
 const upperLength=axis.length();axis.normalize()
 // Limit the surplus of an already loose donor sleeve around its new
 // arm axis. Avoid moving the elbow, cuff length or the exposed hand.
 const axis1=t.elbow.clone().sub(t.arm),axis2=t.wrist.clone().sub(t.elbow)
 const dir=vector(),center=vector()
 function taper(out,u){
  if(!top||u<(trim?-.17:.04)||u>2.25)return out
  const fore=u>1,origin=fore?t.elbow:t.arm,line=fore?axis2:axis1
  const v=dir.subVectors(out,origin).dot(line)/line.lengthSq()
  if(fore&&v>1.05)return out
  center.copy(origin).addScaledVector(line,v)
  const d=dir.subVectors(out,center).length()
  const across=dst.armR*((trim?1.04:1.17)-.28*ramp(.28,1.9,u)-cap*4*ramp(1.95,1.32,u))*(1+extra*(trim?.74:1.35)+.10*size)
  if(d<=across)return out
  const weight=(trim?ramp(-.17,.23,u):ramp(.04,.40,u))*(fore?ramp(1.05,.86,v):1)
  const reduce=trim?min(.32,.85*(1-across/d))*weight:min(.237,.65*(1-across/d))*weight
  return out.addScaledVector(dir,-reduce)
 }
 return (p,out)=>{
  const u=((p.x-s.arm.x)*axis.x+(p.y-s.arm.y)*axis.y+(p.z-s.arm.z)*axis.z)/upperLength
  const flex=ramp(.72,1.26,u),ease=ramp(-.2,.38,u)
  const dr=extra*.83+size*(.073+.057*ease)
  upper(p,radius*(1+dr),rise*ease,out)
  if(!flex)return taper(out,u)
  const f=lower(p,radius*(1+dr),rise,elbow)
  if(f>.53){
   hand(p,palm*(1+dr*.74),rise,fingers)
   elbow.lerp(fingers,ramp(.53,1.11,f))
  }
  return taper(out.lerp(elbow,flex),u)
 }
}
function legs(src,dst,s,t,size,bottom,shoe){
 const thigh=segment(s.thigh,s.knee,t.thigh,t.knee)
 const calf=segment(s.knee,s.foot,t.knee,t.foot)
 const toeLength=(t.toe.z-t.foot.z)/(s.toe.z-s.foot.z)
 const shoeW=dst.shoeW/src.shoeW
 const v=vector()
 return function map(p,out){
  const knee=ramp(s.knee.y+.087*src.length,s.knee.y-.087*src.length,p.y)
  const ankle=ramp(s.foot.y+.131*src.length,s.foot.y+.014*src.length,p.y)
  const leg=ramp(s.thigh.y+.06*src.length,s.thigh.y-.26*src.length,p.y)
  const change=bottom?size:shoe?.69*size:0
  if(knee<1)thigh(p,dst.thighR/src.thighR*(1+.11*change),0,out)
  if(knee>0){
   calf(p,dst.calfR/src.calfR*(1+.145*change),0,v)
   if(knee===1)out.copy(v)
   else out.lerp(v,knee)
  }
  // Fade the added inseam length near the floor. Boots and socks use the
  // same last; the sole stays at y=0 even when changing size.
  if(ankle>0){
   const h=p.y/s.foot.y
   const x=t.foot.x+(p.x-s.foot.x)*shoeW*(1+size*(bottom?.145:.084))
   const y=h*t.foot.y*(1+size*(bottom?0:.056))
   const z=t.foot.z+(p.z-s.foot.z)*toeLength*(1+size*(bottom?.133:.092))
   out.lerp(v.set(x,y,z),ankle)
  }
  if(bottom)out.y-=dst.length*.029*size*leg*ramp(.002,.161,p.y/src.length)
  else if(shoe)out.y+=.084*size*max(0,out.y-t.foot.y)*(1-ankle)
  return out
 }
}

// Each coordinate is evaluated independently of material, mesh order and
// visibility. Trim and its supporting panel use the same deformation.
function field(src,dst,{slot='top',size=0,layered,allowance=.092,capDrop=0}){
 const body=slot==='body'
 size=body||!Number.isFinite(size)?0:max(-1,min(1,size))
 const bottom=slot==='bottom',outer=slot==='outer'
 const shoe=slot==='shoes'||slot==='socks',ear=slot==='earrings'
 const head=slot==='head'||slot==='glasses'||ear
 const hanging=slot==='waist'||slot==='accessory'||slot==='apron'
 const top=slot==='top'||outer
 const accessory=!top&&!bottom&&!body&&!shoe
 const extra=outer&&layered!==false?allowance:0
 const grow=(accessory&&slot!=='waist'?.085:.129)*size+extra
 const cap=dst.modular&&dst.female?capDrop*ramp(.55,-.5,size):0
 const arms=src.sides.map((s,i)=>sleeve(src,dst,s,dst.sides[i],size,extra,top,cap))
 const lower=src.sides.map((s,i)=>legs(src,dst,s,dst.sides[i],size,bottom,shoe))
 const limb=vector(),delta=vector()
 const eyeX=dst.eye.x/src.eye.x,eyeZ=(dst.eye.z-dst.head.z)/(src.eye.z-src.head.z)
 const eyeY=(dst.crown.y-dst.eye.y)/(src.crown.y-src.eye.y)
 const loose=1+size*.078
 const hipRatio=dst.pelvis/src.pelvis
 const waistRatio=dst.waistX/src.waistX,chestRatio=dst.chestX/src.chestX
 const collarRatio=dst.neckX/src.neckX
 const hipDepth=dst.hipD/src.hipD,waistDepth=dst.waistD/src.waistD
 const chestDepth=dst.chestD/src.chestD,collarDepth=dst.collarD/src.collarD
 const legY=(dst.hip.y-dst.sides[1].foot.y)/(src.hip.y-src.sides[1].foot.y)
 const headY=(dst.eye.y-dst.neck.y)/(src.eye.y-src.neck.y)
 return (p,out,binding)=>{
  const side=+(p.x>=0),s=src.sides[side],ax=abs(p.x)
  const h=(p.y-src.hip.y)/src.trunk
  if(shoe)return lower[side](p,out)
  const crown=head?1:ramp(.975,1.19,h)
  if(crown>0){
   // Earrings grow down from the lobe, not away from the head.
   const x0=ear?(side?1:-1)*src.eye.x*2.7:0
   const y0=ear?src.eye.y-.031:src.eye.y,z0=ear?src.head.z:src.eye.z
   limb.set((p.x+(loose-1)*(p.x-x0))*eyeX,
    dst.eye.y+(p.y-src.eye.y+(loose-1)*(p.y-y0))*eyeY,
    dst.eye.z+(p.z-src.eye.z+(loose-1)*(p.z-z0))*eyeZ)
   if(crown===1)return out.copy(limb)
  }
  const waist=ramp(-.09,.34,h),bust=ramp(.34,.66,h),neck=ramp(.68,1.035,h)
  const band=(hip,w,b,n)=>mix(mix(mix(hip,w,waist),b,bust),n,neck)
  const zx=band(src.hipZ,src.waistZ,src.chestZ,src.collarZ)
  const zz=band(dst.hipZ,dst.waistZ,dst.chestZ,dst.collarZ)
  const ease=1+grow*(1-.65*neck)
  const x=p.x*band(hipRatio,waistRatio,chestRatio,collarRatio)*ease
  const z=zz+(p.z-zx)*band(hipDepth,waistDepth,chestDepth,collarDepth)*ease
  let y=h>1?dst.neck.y+(p.y-src.neck.y)*headY:
   dst.hip.y+(h<0?(p.y-src.hip.y)*legY:h*dst.trunk)
  if(top)y-=dst.length*.032*size*ramp(.86,.06,h)
  if(hanging)y+=.112*size*(y-dst.hip.y-.11*dst.trunk)*ramp(.48,.25,h)
  if(slot==='neck'||slot==='necklace')y+=.095*size*(y-dst.neck.y)
  out.set(x,y,z)
  if(crown>0)out.lerp(limb,crown)
  // The arms angle outwards in the rest pose. Following that angle keeps
  // loose side seams and wide hips clear of the wrist field at waist level.
  const sideways=ax-.053*src.length*ramp(.835,.21,h)
  let arm=bottom||hanging?0:
   ramp(.81*abs(s.arm.x),1.13*abs(s.arm.x)+.047*src.length,sideways)*ramp(-.21,.065,h)*ramp(1.06,.91,h)
  // Near the elbow a folded sleeve can share X with a loose waist. Use
  // the source arm influence only in this ambiguous part of the cut.
  if(!bottom&&!hanging&&binding!==undefined)
   arm=mix(arm,binding,ramp(.75,.49,h)*ramp(-.21,.025,h)*ramp(.3,.72,ax/abs(s.arm.x)))
  if(arm>0)out.lerp(arms[side](p,limb),arm)
  if(cap){
   // Roll the shoulder seam down towards the deltoid. The effect fades
   // before the neck band and the elbow. Do not edit the skeleton.
   const reach=abs(out.x)/abs(dst.sides[side].arm.x)
   const crown=ramp(.43,1.12,reach)*ramp(.55,.88,h)*ramp(1.1,.98,h)
   out.y-=cap*crown
   out.x-=Math.sign(out.x)*.47*cap*crown*ramp(.7,1.25,reach)
  }
  const leg=(body||bottom)?(1-arm)*ramp(.03,-.39,h):0
  if(leg>0){
   lower[side](p,limb)
   // Keep the crotch and shared centre vertices continuous while moving
   // the two legs apart. The same field can carry a full-width skirt.
   const join=ramp(0,.64*abs(s.thigh.x),ax)
   delta.copy(limb).sub(out);delta.x*=join
   out.addScaledVector(delta,leg)
  }
  return out
 }
}

// The collar and buttons can have more vertices than a simplified jacket.
// Find its large panel by surface area once, then use the same deformation
// for all trims and prints, even if they are loaded first.
const panels=new WeakMap()
function mainPanel(group,fallback){
 if(!group)return fallback
 if(panels.has(group))return panels.get(group)
 let panel=null,best=0
 const a=vector(),b=vector(),c=vector()
 group.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const g=m.geometry,p=g.attributes.position,ix=g.index?.array
  let area=0
  for(let i=0;i<(ix?.length??p.count);i+=3){
   a.fromBufferAttribute(p,ix?ix[i]:i)
   b.fromBufferAttribute(p,ix?ix[i+1]:i+1).sub(a)
   c.fromBufferAttribute(p,ix?ix[i+2]:i+2).sub(a)
   area+=b.cross(c).length()
  }
  // Two-sided straps and piping may have more surface than a cropped top.
  if(m.name.startsWith('Krój_'))area*=2
  if(area>best){best=area;panel=g}
 })
 if(panel)panels.set(group,panel)
 return panel??fallback
}

// Sample the cut, not just its author. Intersect the actual panel edges
// with horizontal planes in the recipient's bind space. A coarse vertical
// profile preserves creases and does not depend on vertex density or LOD.
function sections(g,src,dst,slot){
 const {position:p,skinIndex,skinWeight}=g.attributes,ix=g.index?.array
 const arms=src.skeleton.bones.map(b=>/Arm|Hand/.test(b.name))
 const bottom=slot==='bottom',map=field(src,dst,{slot,layered:false})
 const rows=Array.from({length:35},()=>({w:0,front:0,side:0,back:0,span:0}))
 const q=vector(),v=[]
 for(let i=0;i<p.count;i++){
  let a=0
  for(let k=0;k<4;k++)if(arms[skinIndex.getComponent(i,k)])a+=skinWeight.getComponent(i,k)
  const pt=map(q.fromBufferAttribute(p,i),vector(),a)
  pt.y=14+20*(pt.y-dst.hip.y)/dst.trunk
  pt.arm=a
  v.push(pt)
 }
 const width=dst.chestX
 function measure(row,x,z){
  x=abs(x)
  row.w=max(row.w,x)
  if(x<width*.48||bottom)row.front=max(row.front,z)
  if(x>width*.59&&x<width*.92)row.side=max(row.side,z)
  row.back=max(row.back,-z)
 }
 const samples=[-.76*width,0,.76*width]
 for(let i=0;i<(ix?.length??p.count);i+=3){
  let a=v[ix?ix[i]:i],b=v[ix?ix[i+1]:i+1],c=v[ix?ix[i+2]:i+2]
  if(a.y>b.y)[a,b]=[b,a]
  if(b.y>c.y)[b,c]=[c,b]
  if(a.y>b.y)[a,b]=[b,a]
  if(a.y===c.y)continue
  const end=min(rows.length-1,c.y)
  for(let k=max(0,Math.ceil(a.y));k<=end;k++){
   const row=rows[k],other=k<b.y||b.y===c.y?a:c
   const s=(k-a.y)/(c.y-a.y),t=(k-other.y)/(b.y-other.y)
   const x=mix(a.x,c.x,s),z=mix(a.z,c.z,s),arm=mix(a.arm,c.arm,s)
   const u=mix(other.x,b.x,t),w=mix(other.z,b.z,t),elbow=mix(other.arm,b.arm,t)
   if(bottom||arm<=.36)measure(row,x,z)
   if(bottom||elbow<=.36)measure(row,u,w)
   // A distant LOD may span the entire chest in one triangle. Include
   // the inside of a section where its endpoints skip a measuring line.
   if(!bottom)for(const at of samples)if((x>at)!==(u>at)){
    const f=(at-x)/(u-x)
    if(mix(arm,elbow,f)>.36)continue
    const depth=mix(z,w,f)
    if(!at&&depth>.6*dst.chestD)row.span=max(row.span,min(abs(x),abs(u)))
    measure(row,at,depth)
   }
  }
 }
 return rows
}
const profiles=new WeakMap()
function tailoredProfile(g,src,dst,slot){
 let cache=profiles.get(g)
 if(!cache)profiles.set(g,cache=new WeakMap())
 const cached=cache.get(dst.skeleton)
 if(cached?.slot===slot)return cached.profile
 const cuts=sections(g,src,dst,slot)
 const width=dst.chestX,depth=dst.chestD,bottom=slot==='bottom'
 function sample(j,key){
  let sum=0,weight=0
  for(let k=max(0,j-1);k<=min(cuts.length-1,j+1);k++){
   const a=cuts[k][key],w=j===k?2:1
   if(a>0){sum+=w*a;weight+=w}
  }
  return weight?sum/weight:0
 }
 const scale=dst.length
 const cross=src.female!==dst.female
 const strength=bottom?.79:cross?(dst.female?.38:.86):.24
 // Average the chest and lower ribs. This is the pattern's ease, so a
 // roomy sweatshirt and a close ringer stay distinct on the new torso.
 const w=.34*sample(23,'w')+.36*sample(25,'w')+.30*sample(20,'w')
 const chest=.6*sample(24,'front')+.4*sample(23,'front')
 const back=.56*sample(25,'back')+.44*sample(20,'back')
 const upper=sample(16,'w'),lower=sample(4,'w')
 const zip=sample(15,'front'),thigh=sample(3,'front')
 const valid=bottom?upper>.065*scale&&lower>upper&&lower<upper*2.15:
  w>.078*scale&&chest>.062*scale
 const profile=valid?cuts.map((row,j)=>{
  const h=(j-14)*.05
  const x=sample(j,'w'),z=sample(j,'front'),r=sample(j,'back')
  // On a very coarse mesh both chest sides can share a single edge.
  // Preserve depth at its midpoint when reducing the lateral volume.
  const span=ramp(.30*w,.66*w,sample(j,'span'))
  let side=0,front=0,rear=0,k=0
  if(bottom){
   const blend=clamp((.10-h)/.60)
   const weight=strength*ramp(.14,-.12,h)*ramp(-.63,-.31,h)
   // Grade the surplus above each thigh into the waistband. Keep the
   // leg width below the seat and the position of the belt unchanged.
   const band=dst.waistX*(dst.female?.93:.97)
   const seat=dst.pelvis*(dst.female?1.46:1.26)
   // Grade the yoke between two landmarks rather than inheriting the
   // tiny upper edge of wide trousers designed for a different frame.
   const fraction=ramp(.22,-.38,h)
   const silhouette=mix(band,seat,fraction)
   const target=mix(mix(upper,lower,blend),silhouette,.56)
   if(x>.05){
    const support=ramp(.31,.09,h)*ramp(-.60,-.18,h)
    const minimum=silhouette*.94
    k=x<minimum?support*min(.28,minimum/x-1):
     weight*max(-.133,min(0,target/x-1))
   }
   if(zip&&thigh)front=weight*max(-.018*scale,min(0,mix(zip,thigh,blend)-z))
  }else{
   const weight=strength*ramp(-.19,.07,h)*ramp(.82,.61,h)
   const target=w*(1-.036*ramp(.1,.42,h)*ramp(.61,.4,h))
   if(x>.6*w)k=weight*max(-.177,min(.084,target/x-1))
   if(x>.48*w&&w>.08*scale){
    const waistEase=ramp(-.2,.06,h)*ramp(.42,.18,h)
    const relaxed=mix(target,dst.waistX*1.14,.42)
    if(x<relaxed*.90)k=max(k,waistEase*min(.27,relaxed*.90/x-1))
    if(x>relaxed*1.15)k=min(k,waistEase*max(-.13,relaxed*1.15/x-1))
   }
   // Fit the unscaled pattern before adding ease. The small modular
   // base can otherwise inherit both a man's coat width and a second
   // allowance for its lining. Keep the collar and full hem intact.
   if(dst.modular&&dst.female&&x>.06){
    const rib=dst.chestX*.825
    const waist=dst.waistX*.89
    const belt=dst.pelvis*1.14
    const limit=mix(mix(belt,waist,ramp(.04,.33,h)),rib,ramp(.34,.62,h))
    const torso=ramp(-.22,.07,h)*ramp(.93,.66,h)
    const cap=max(slot==='outer'?-.396:-.31,min(0,limit/x-1))
    k=mix(k,min(k,(slot==='outer'?.97:.88)*cap),torso)
   }
   // A convex front replaces two local peaks on a flatter chest. Retain
   // depth over the sternum; ease the sides smoothly into the armhole.
   if(cross&&!dst.female){
    const flank=sample(j,'side')
    const lift=ramp(.09,.40,h)*ramp(.83,.63,h)
    if(z>.54*chest){
     front=weight*max(-.016*scale,min(.011*scale,chest-z))
     side=(1-span)*lift*max(-.026*scale,min(.004*scale,z-.173*depth-flank))
    }
    if(back&&r>.42*back)rear=weight*max(-.021*scale,min(.026*scale,r-back))
   }
  }
  return {k,front,side,rear,span}
 }):null
 const result=profile&&{rows:profile,w,chest}
 cache.set(dst.skeleton,{slot,profile:result})
 return result
}
function grade(map,src,dst,slot,panel,{size,layered,allowance=.092,untuck,hemDrop=0}){
 const cut=tailoredProfile(panel,src,dst,slot)
 if(!cut)return map
 const {rows,w,chest}=cut
 const bottom=slot==='bottom'
 const ease=1+.129*max(-1,min(1,size||0))+(slot==='outer'&&layered?allowance:0)
 const rounded=src.female&&!dst.female&&!bottom
 const hipScale=(dst.hip.y-dst.sides[1].foot.y)/(src.hip.y-src.sides[1].foot.y)/dst.trunk
 return (p,out,binding)=>{
  map(p,out,binding)
  const f=14+20*(p.y-src.hip.y)*(p.y<src.hip.y?hipScale:1/src.trunk)
  if(f<=0||f>=rows.length-1||binding>=.98)return out
  const i=Math.floor(f),a=rows[i],b=rows[i+1],t=f-i
  const core=ramp(.93,.18,binding||0)
  // Reverse the asymmetric tuck of a shirt when its supporting belt
  // is gone. Keep a little drape and carry the button strip with it.
  if(hemDrop)out.y-=hemDrop*ramp(.45,.04,(f-14)*.05)*core
  if(untuck){
   const front=ramp(.032,.079,p.z),lower=ramp(.982,.789,p.y)
   out.y-=.046*ramp(-.08,.13,p.x)*front*lower*core
  }
  const x=abs(out.x)/dst.chestX
  const k=mix(a.k,b.k,t)
  const z=out.z-dst.chestZ
  const side=mix(a.side,b.side,t)*ramp(.23,.82,x)
  const front=(mix(a.front,b.front,t)+side)*ramp(.06,.77,z/dst.chestD)
  const rear=mix(a.rear,b.rear,t)*ramp(.08,.84,-z/dst.chestD)
  out.x*=1+k*core*(bottom?ramp(.22,.96,x):1)
  out.z+=core*(front+rear)
  if(rounded&&z>0){
   // Redirect surplus around the sides of the chest into a continuous
   // rounded cross section. Preserve the fabric's vertical ease and leave
   // the collar, armholes and the centre of a button placket untouched.
   const v=(f-14)*.05
   const side=ramp(.22,.49,x)
   const influence=core*side*(1-.83*mix(a.span,b.span,t))*ramp(.28,.47,v)*ramp(.82,.67,v)
   if(influence){
    const depth=out.z-dst.chestZ
    const u=abs(out.x)/(w*ease),q=max(0,depth/((chest-dst.chestZ)*ease))
    const radius=(u**2.25+q**2.25)**(1/2.25)
    if(radius>.95){
     const excess=radius>=1.05?radius-1:5*(radius-.95)**2
     const k=1-.78*influence*excess/radius
     out.x*=k;out.z=dst.chestZ+k*depth
    }
   }
  }
  return out
 }
}

// Apply the inverse transpose of the local deformation to the authored
// normals, including duplicate vertices on UV seams. Transform expression
// deltas with the forward differential; avoid looking up a pose per target.
function reshape(g,map,source){
 const {position,normal,tangent,skinIndex,skinWeight}=g.attributes
 const arms=source.bones.map(b=>/Arm|Hand/.test(b.name))
 const morph=g.morphAttributes.position||[]
 const p=vector(),out=vector(),near=vector(),grad=[vector(),vector(),vector()]
 const u=vector(),v=vector(),n=vector(),q=vector(),axis=vector()
 const step=.00012
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i)
  let binding=0
  for(let k=0;k<4;k++)if(arms[skinIndex.getComponent(i,k)])binding+=skinWeight.getComponent(i,k)
  binding=clamp(binding)
  map(p,out,binding)
  position.setXYZ(i,out.x,out.y,out.z)
  if(!normal&&!tangent&&!morph.length)continue
  for(let k=0;k<3;k++){
   near.copy(p).setComponent(k,p.getComponent(k)+step)
   map(near,grad[k],binding).sub(out).multiplyScalar(1/step)
  }
  const [a,b,c]=grad
  if(normal){
   n.fromBufferAttribute(normal,i)
   u.crossVectors(b,c).multiplyScalar(n.x)
   u.addScaledVector(v.crossVectors(c,a),n.y)
   u.addScaledVector(v.crossVectors(a,b),n.z)
   if(u.lengthSq()>1e-14){
    u.normalize()
    normal.setXYZ(i,u.x,u.y,u.z)
   }
  }
  if(tangent){
   axis.fromBufferAttribute(tangent,i)
   q.copy(a).multiplyScalar(axis.x).addScaledVector(b,axis.y).addScaledVector(c,axis.z).normalize()
   tangent.setXYZ(i,q.x,q.y,q.z)
  }
  for(const attr of morph){
   axis.fromBufferAttribute(attr,i)
   if(!g.morphTargetsRelative)axis.sub(p)
   else if(axis.lengthSq()===0)continue
   q.copy(a).multiplyScalar(axis.x).addScaledVector(b,axis.y).addScaledVector(c,axis.z)
   if(!g.morphTargetsRelative)q.add(out)
   attr.setXYZ(i,q.x,q.y,q.z)
  }
 }
 for(const attr of [position,normal,tangent,...morph])if(attr)attr.needsUpdate=true
}

function rebind(g,source,target){
 const {skinIndex:index,skinWeight:weight}=g.attributes
 const to=source.bones.map(b=>target.byName.get(b.name))
 const zero=target.byName.get('Hips')
 for(let i=0;i<index.count;i++){
  let sum=0
  for(let k=0;k<4;k++){
   const j=index.getComponent(i,k),w=weight.getComponent(i,k)
   if(!Number.isFinite(w))throw new Error('Nieprawidłowa waga kości ubrania')
   // A few hand-authored fold weights extrapolate past a joint.
   // Project them back onto the positive span before normalizing.
   if(w<0)weight.setComponent(i,k,0)
   if(w>0&&to[j]===undefined)throw new Error('Nieznana kość ubrania: '+(source.bones[j]?.name??j))
   index.setComponent(i,k,to[j]??zero)
   sum+=max(0,w)
  }
  if(!sum)throw new Error('Wierzchołek bez przypisanej kości ubrania')
  if(abs(sum-1)>1e-6)for(let k=0;k<4;k++)weight.setComponent(i,k,weight.getComponent(i,k)/sum)
 }
 index.needsUpdate=weight.needsUpdate=true
}

function sameFrame(source,target){
 return source.bones.every(({name},i)=>{
  const j=target.byName.get(name)
  if(j===undefined)return false
  const p=source.boneInverses[i].elements,q=target.skeleton.boneInverses[j].elements
  return p.every((v,k)=>abs(v-q[k])<.000003)
 })
}

// Input geometry is a private clone in the source bind coordinates. Always
// start a fresh copy for a size change. No source scene graph is required.
export function fitPiece(mesh,sourceSkeleton,actor,options={}){
 const g=mesh.geometry
 if(!mesh.isSkinnedMesh||!g?.attributes.skinWeight||!g.attributes.skinIndex)
  throw new TypeError('Ubranie wymaga siatki ze szkieletem i wagami')
 const dst=frame(actor.skeleton,actor.recipe)
 const same=sourceSkeleton===actor.skeleton||sameFrame(sourceSkeleton,dst)
 const src=same?dst:frame(sourceSkeleton,options.sourceRecipe??sourceSkeleton.userData?.recipe)
 const layered=options.layered??!same
 const fit={...options,layered}
 if(!same||(fit.slot!=='body'&&fit.size)||(fit.slot==='outer'&&layered)){
  let map=field(src,dst,fit)
  if(!same&&['top','outer','bottom'].includes(fit.slot)){
   const panel=mainPanel(options.sourceGroup,g)
   map=grade(map,src,dst,fit.slot,panel,fit)
  }
  reshape(g,map,sourceSkeleton)
 }
 rebind(g,sourceSkeleton,dst)
 mesh.bind(actor.skeleton,new Matrix4())
 g.computeBoundingBox();g.computeBoundingSphere()
 mesh.boundingBox=mesh.boundingSphere=null
 return mesh
}
