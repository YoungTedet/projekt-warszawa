import {Matrix4,Quaternion,Vector3,VectorKeyframeTrack} from 'three'
import {pivot} from './sculpt.mjs'
import {makeAthletics} from './athletics.mjs'
import {makeCurves} from './curves.mjs'

const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>Math.exp(-x*x)
const mix=(a,b,u)=>a+(b-a)*u

// One continuous field for skin, seams, hair, shoes and overlapping garments.
// Distances here are in metres in the unscaled bind pose of the selected rig.
export function physique(r,sk,separates=false){
 const {build=0,waist=0,hips=0,shoulders=0,legs=0,thighs=0,calves=0,
        arms=0,chest=0,belly=0,feet=0,fitness=0}=r
 const [hip,neck,thigh,knee,ankle,arm,elbow,wrist]=
   ['Hips','Neck','LeftUpLeg','LeftLeg','LeftFoot','LeftArm','LeftForeArm','LeftHand'].map(k=>pivot(sk,k))
 const height=neck.y-hip.y, length=legs*.073, rise=length*(hip.y-ankle.y)
 const shoeWidth=.115*feet,shoeLength=.159*feet
 const volume=Math.max(0,build,hips,waist,belly*.86,chest*.72,thighs*.62)
 // Sylwetka nie zależy od fasonu. Zapas potrzebny na ruch rąk
 // realizujemy obrotem ramienia, bez przesuwania kości dla danego stroju.
 const modular=!r.source
 const broad=modular&&arm.x<.15
 // The old one-piece wardrobe required extra clearance around the
 // armpit. Separate garments are projected around the actual arm axes.
 const fitted=separates&&modular
 const offset=fitted?(r.base==='f'?.007:.014):(broad?.021:.023)
 // Stosunek wymiarów w bieliźnie i na szkielecie modułowym
 // po przeliczeniu obu baz do tego samego wzrostu.
 const senior=modular&&r.frame==='H02'&&r.base==='f'
 const tall=modular&&r.frame==='D16'&&r.base==='m'
 const addUpper=tall?.034:0
 const addFore=tall?.065:senior?.134:0
 const addHand=tall?.055:senior?.155:0
 const compact=volume*Math.max(0,-legs)*Math.max(0,-shoulders)
 const clearance=(broad ? .011+.016*compact : 0)+volume*(.011*Math.max(0,-legs)+.008*Math.max(0,-shoulders))+.007*compact
 const reach=.015*build+.018*shoulders+.023*volume+.009*Math.max(0,arms)+clearance
 // A forward abdomen and a heavy frame distribute volume differently.
 // Keep the new terms small near neutral and clear of the arm sockets.
 const soft=clamp(r.bodyFat||0)
 const paunch=clamp(belly)**2*(.68+.32*soft)
 const mass=soft*clamp(build)
 const tone=clamp(fitness)
 const neutral=!broad&&!tone&&!build&&!waist&&!hips&&!shoulders&&!legs&&!thighs&&!calves&&!arms&&!chest&&!belly&&!feet
 const upper=elbow.clone().sub(arm),lower=wrist.clone().sub(elbow)
 const u2=upper.lengthSq(),v2=lower.lengthSq()
 const palm=lower.clone().cross(new Vector3(-upper.y,upper.x,0)).normalize()
 const armStart=arm.x+.014
 function baseField(x,y,z,p){
  p.set(x,y,z)
  if(neutral||y>=neck.y)return p
  const side=Math.sign(x),ax=Math.abs(x),h=(y-hip.y)/height
  const forearm=smooth((ax-.237)/.084)*smooth((h+.45)/.28)
  const outer=mix(smooth((ax-.172)/.137)*smooth((h+.26)/.40),1,forearm)*smooth((neck.y-y)/.082)
  const trunk=1-outer
  // Keep the head, soles and hand lengths fixed while moving the pelvis.
  const legRise=length*(y-ankle.y)*smooth((y-ankle.y)/.108)
  p.y+=mix(h<=0?legRise:rise*smooth((1-h)/.98),rise*.09,outer)

  if(h<.27){
   const f=clamp((y-ankle.y)/(knee.y-ankle.y)),u=clamp((y-knee.y)/(thigh.y-knee.y))
   const cx=mix(mix(ankle.x,knee.x,f),thigh.x,u),cz=mix(mix(ankle.z,knee.z,f),thigh.z,u)
   const axis=smooth(ax/.084)
   const lowerBody=smooth((.27-h)/.33)*trunk
   const cuff=smooth((y-.111)/.115),shoe=1-smooth((y-.087)/.107)
   const thighBand=bell((u-.56)/.47)*smooth((y-knee.y+.115)/.216)
   const calfBand=bell((f-.59)/.35)*smooth((knee.y+.097-y)/.175)
   const radial=(.209*thighs*thighBand+.242*calves*calfBand+.077*build)*lowerBody*cuff
   p.x+=side*((cx*length*lowerBody+(ax-cx)*radial)*axis+(ax-ankle.x)*shoeWidth*shoe)
   p.z+=(cz-hip.z)*length*lowerBody+(z-cz)*radial+(z-ankle.z)*shoeLength*shoe
   if(tone&&y>.13&&y<thigh.y){
    // Separate the inner teardrop above the knee and the higher outer quad.
    // The calf peaks behind the shin and tapers into the Achilles tendon.
    const fw=smooth((z-cz+.04)/.075),lateral=smooth((ax-cx+.04)/.08)
    const outerQuad=bell((u-.56)/.26),innerQuad=bell((u-.24)/.16)
    const quad=(outerQuad*lateral+innerQuad*(1-lateral))*smooth((y-knee.y)/.076)
    const ham=bell((u-.61)/.25)*smooth((y-knee.y)/.07)
    const calf=bell((f-.65+.09*lateral)/.21)*smooth((knee.y-y)/.066)
    const shin=bell((f-.62)/.30)*smooth((knee.y-y)/.093)
    const mass=tone*cuff*lowerBody*smooth((thigh.y-y)/.085)*smooth((y-.13)/.055)
    p.x+=side*(ax-cx)*axis*mass*(.106*quad+.118*calf+.058*ham)
    p.z+=mass*(fw*(.014*quad+.004*shin)-(1-fw)*(.010*ham+.012*calf))
   }
  }
  if(h<=-.78)return p
  const t=smooth((1-h)/.194)*smooth((h+.78)/.71)
  const w=waist*bell((h-.32)/.263),b=hips*bell((h-.008)/.315),s=shoulders*bell((h-.84)/.268)
  const chestBand=chest*bell((h-.646)/.202),abdomen=belly*bell((h-.245)/.235)
  const raw=.117*build+.144*w+.137*b+.131*s+.063*chestBand+.038*abdomen
  const width=raw>.12 ? .12+.103*(1-Math.exp((.12-raw)/.103)) : raw
  const depth=.151*build+.149*w+.121*b+.074*s
  // Shoulder mobility needs clearance at the widest point of the outfit.
  const sideSpace=.018*volume+.005*Math.max(0,arms)+clearance
  p.x+=trunk*t*(x*width+side*sideSpace*smooth((ax-.068)/.097)*smooth((h-.19)/.49))+side*outer*reach
  p.z+=(z-.019)*depth*trunk*t
  const front=smooth((z+.066)/.182)
  p.z+=trunk*t*(chestBand*(chest<0 ? .035*front-.006 : .047*front-.007)+abdomen*(belly<0 ? .039*front-.005 : .054*front-.006))

  if((paunch||mass)&&h>-.18&&h<.91&&ax<.24){
   const zone=smooth((.24-ax)/.096)*smooth((h+.18)/.21)*smooth((.91-h)/.19)
   const profile=bell((h-.259)/.277)
   const upperWall=bell((h-.44)/.465)
   const core=smooth((z-hip.z+.01)/.119)
   const abdomen=.055*paunch*profile+.028*mass*upperWall
   p.z+=zone*core*abdomen*(.64+.36*bell(ax/.121))
   p.x+=zone*x*(mass*(.094+.062*upperWall)+.038*paunch*profile)
  }
  if(tone){
   // The torso narrows below the ribs. Follow the pectoral arch, leaving
   // the sternum and the middle of the back less prominent under fabric.
   const waistLine=bell((h-.349)/.178)
   const pec=bell((h-.671+.36*ax)/.122)*bell((ax-.076)/.064)
   const lat=bell((h-.642)/.184)
   const cap=bell((h-.827)/.104)*smooth((ax-.081)/.076)
   const back=1-front,mass=tone*trunk*t
   p.x+=mass*(x*(.065*lat-.088*waistLine)+side*.012*cap)
   p.y+=mass*.006*cap
   p.z+=mass*(front*(.014*pec-.011*waistLine)-back*.008*lat*smooth(ax/.096))
  }

  // Inflate cross-sections perpendicular to the upper arm and forearm.
  // Feather the elbow and cuffs, without stretching fingers or fingernails.
  if((arms||build||tone)&&ax>armStart&&h>-.06){
   const u=clamp(((ax-arm.x)*upper.x+(y-arm.y)*upper.y+(z-arm.z)*upper.z)/u2)
   const v=clamp(((ax-elbow.x)*lower.x+(y-elbow.y)*lower.y+(z-elbow.z)*lower.z)/v2)
   const a=smooth((u+v-.78)/.44)
   const mask=smooth((ax-armStart)/.087)*smooth((h+.06)/.248)
            *smooth((1-v)/.46)*smooth((neck.y-y)/.094)
   const dx=ax-mix(arm.x+u*upper.x,elbow.x+v*lower.x,a)
   const dy=y-mix(arm.y+u*upper.y,elbow.y+v*lower.y,a)
   const dz=z-mix(arm.z+u*upper.z,elbow.z+v*lower.z,a)
   let k=(.233*arms+.071*build)*(1-.32*a)
   if(tone){
    const bicep=bell((u-.61)/.233),tricep=bell((u-.52)/.283)
    const deltoid=bell((u-.243)/.213),flexor=bell((v-.293)/.201)
    k+=tone*mix(.168*deltoid+.159*mix(tricep,bicep,smooth((dz+.024)/.048)),.132*flexor,a)
   }
   // A gradual falloff prevents a deep crease on the side of oversized tops.
   const radius2=(dx*dx+dy*dy+dz*dz)/(.11*.11)
   const amount=k*mask/(1+radius2*radius2*radius2)
   p.x+=side*dx*amount
   p.y+=dy*amount
   p.z+=dz*amount
  }
  return p
 }
 // Apply local tissue changes in the original bind frame. Do not shift
 // joint pivots with the surface, even where an offset passes near a bone.
 const curves=r.bust||r.bustHeight||r.glutes||r.gluteHeight?makeCurves(r,sk):null
 const muscle=r.bodyFat||r.upperMuscle||r.legMuscle||r.definition?makeAthletics(r,sk):null
 function field(x,y,z,p){
  baseField(x,y,z,p)
  if(y>=neck.y||y<=ankle.y)return p
  if(muscle)muscle(x,y,z,p)
  if(curves)curves(x,y,z,p)
  return p
 }
 // Długość ramienia wynika z bazy anatomicznej. Tę samą transformację
 // stosujemy na kościach oraz na wierzchołkach należących do kończyny.
 field.extendArm=(p,weight)=>{
  if(!modular||!weight)return p
  const side=Math.sign(p.x),ax=Math.abs(p.x),y=p.y,z=p.z
  // Odsuń całą kończynę od tułowia razem ze stawem barkowym.
  // Wspólne przesunięcie zachowuje długość kości i oś zginania.
  p.x+=side*weight*offset
  if(addFore&&ax>armStart){
   const u=clamp(((ax-arm.x)*upper.x+(y-arm.y)*upper.y+(z-arm.z)*upper.z)/u2)
   const v=((ax-elbow.x)*lower.x+(y-elbow.y)*lower.y+(z-elbow.z)*lower.z)/v2
   const mask=smooth((ax-armStart)/.10)*weight
   const a=addUpper*u*mask,b=addFore*clamp(v)*mask
   const hand=smooth((v-.67)/.38)*mask
   const c=addHand*hand
   // Rozstaw kciuka i palców w krótszej bazie, w osi poprzecznej dłoni.
   const span=senior?.096*hand*((ax-wrist.x)*palm.x+(y-wrist.y)*palm.y+(z-wrist.z)*palm.z):0
   p.x+=side*(a*upper.x+b*lower.x+c*(ax-wrist.x)+span*palm.x)
   p.y+=a*upper.y+b*lower.y+c*(y-wrist.y)+span*palm.y
   p.z+=a*upper.z+b*lower.z+c*(z-wrist.z)+span*palm.z
  }
  return p
 }
 field.open=(fitted?.017:modular?.126:0)+Math.max(0,.021*hips+.012*build+.012*thighs+.011*Math.abs(legs)-.012*shoulders+.009*volume+.013*Math.max(0,-legs)*volume)
 field.run=fitted?.158:modular?.193:0
 field.idle=arm.x<.15 ? .067*Math.max(0,.42*belly+.31*waist+.27*build) : 0
 // The pelvis, thigh, shin and ankle must use the same length ratio for
 // every rotation in the source clip. Toe pivots follow the shoe last.
 field.ratio=1+length
 field.joint=(name,v)=>{
  if(/^(Hips|(Left|Right)(UpLeg|Leg|Foot))$/.test(name)){
   v.x*=field.ratio
   v.y+=(v.y-ankle.y)*length
   v.z+=(v.z-hip.z)*length
  }else if(/Toe/.test(name)){
   const x=Math.sign(v.x)*ankle.x
   v.x+=x*length+(v.x-x)*shoeWidth
   v.z+=(ankle.z-hip.z)*length+(v.z-ankle.z)*shoeLength
  }else{
   baseField(v.x,v.y,v.z,v)
   if(/Arm|Hand/.test(name))field.extendArm(v,1)
  }
  // Translate the entire leg with its hip, including the foot and toes.
  if(fitted&&r.base==='f'&&/^(Left|Right)(UpLeg|Leg|Foot|Toe)/.test(name))
   v.x+=Math.sign(v.x)*(.006+.006*hips)
  return v
 }
 return field
}

export function fitJoints(sk,body){
 const matrices=sk.boneInverses.map((m,i)=>{
  const world=m.clone().invert()
  return world.setPosition(body.joint(sk.bones[i].name,new Vector3().setFromMatrixPosition(world)))
 })
 // Cloned rigs may initially share inverse matrices with the GLB cache.
 sk.boneInverses=matrices.map(m=>m.clone().invert())
 sk.bones.forEach((b,i)=>{
  const j=sk.bones.indexOf(b.parent)
  b.position.setFromMatrixPosition(matrices[i])
  if(j!==-1)b.position.applyMatrix4(sk.boneInverses[j])
 })
}

// Evaluate only the lower chain in rig space. No live mixer or scene state
// is touched, so this also works when the actor already has a world scale.
function measureSole(sk,rig,clip){
 // On reduced rigs the outsole and upper share one indexed mesh.
 // Unused vertices left by decimation must not support the actor.
 let rubber,shoe,bare,fitted,floor=Infinity
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  // A transferred pair can have a merged outsole and upper, or separate
  // rubber, straps and toes. Use its lowest indexed island, never the ankle.
  if(m.userData.wardrobe==='shoes'){
   const g=m.geometry,p=g.attributes.position
   for(const i of g.index.array)if(p.getY(i)<floor){floor=p.getY(i);fitted=g}
  }
  if(m.material.name==='Guma'||m.name==='Kolarstwo_Buty')rubber=m.geometry
  else if(m.material.name==='Buty'&&m.name.startsWith('Buty_i_skarpety_'))shoe=m.geometry
  else if(m.name.startsWith('Body_')&&m.material.name==='Cera')bare=m.geometry
 })
 const sole=fitted||rubber||shoe||bare
 if(!sole)return ()=>0
 const {position,skinIndex,skinWeight}=sole.attributes
 const support=[]
 const used=sole.index&&new Set(sole.index.array)
 for(let i=0;i<position.count;i++)if(position.getY(i)<.15&&(!used||used.has(i)))support.push(i)
 if(!support.length)return ()=>0
 const chain=[],skin=[]
 const q=new Quaternion(),tmp=new Matrix4()
 for(const [i,b] of sk.bones.entries()){
  if(!/Hips|Leg|Foot|Toe/.test(b.name))continue
  const track=clip.tracks.find(t=>t.name===b.name+'.quaternion')
  const parent=chain.find(j=>j.b===b.parent)
  skin[i]=new Matrix4()
  chain.push({i,b,parent,local:track?.createInterpolant(),world:new Matrix4()})
 }
 return (time,hip)=>{
  for(const {b,i,parent,world,local} of chain){
   tmp.compose(parent?b.position:hip,local?q.fromArray(local.evaluate(time)):b.quaternion,b.scale)
   if(parent)world.multiplyMatrices(parent.world,tmp)
   else world.copy(tmp)
   skin[i].multiplyMatrices(world,sk.boneInverses[i])
  }
  let bottom=Infinity
  for(const i of support){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   let h=0
   for(let j=0;j<4;j++){
    const w=skinWeight.getComponent(i,j)
    if(!w)continue
    const a=skin[skinIndex.getComponent(i,j)].elements
    h+=w*(x*a[1]+y*a[5]+z*a[9]+a[13])
   }
   bottom=Math.min(bottom,h)
  }
  return bottom
 }
}

// A replacement cycling shoe has a rigid sole. Refit the already sampled
// contact tracks in place, keeping the interpolants used by the mixer.
export function refitSoles({skeleton,rig,clips}){
 const pos=new Vector3()
 for(const [index,clip] of clips.entries()){
  const measure=measureSole(skeleton,rig,clip)
  const {times,values}=clip.tracks.find(t=>t.name==='Hips.position')
  for(let i=0;i<times.length;i++){
   const h=measure(times[i],pos.fromArray(values,3*i))
   const phase=(i/(times.length-1))%.5
   const contact=index===2?smooth(phase/.03125)*smooth((.34375-phase)/.03125):1
   values[3*i+1]-=h<0?h:h*contact
  }
 }
}

// Bake the support constraint once. Preserve the airborne portion of the
// run cycle, where both feet intentionally leave the floor.
export function fitClips(clips,sk,body,rig){
 const hip=sk.bones.find(b=>b.name==='Hips').position.clone()
 return clips.map((source,index)=>{
  const clip=source.clone(),measure=measureSole(sk,rig,clip)
  // Reduced levels may omit small facial parts. Never bind tracks to
  // a discarded mesh. The cached source clip is not modified.
  clip.tracks=clip.tracks.filter(t=>!t.name.endsWith('.morphTargetInfluences')||rig.getObjectByName(t.name.slice(0,t.name.lastIndexOf('.'))))
  // Keep the fingers clear of wider pockets during a backward swing.
  const open=index===2?body.run:body.open+(index===0?body.idle:0)
  if(open>0)for(const side of ['Left','Right']){
   const arm=clip.tracks.find(t=>t.name===side+'Arm.quaternion')
   if(!arm)continue
   const j=sk.bones.findIndex(b=>b.name===side+'Shoulder')
   const axis=new Vector3(0,0,side==='Left'?1:-1).transformDirection(sk.boneInverses[j])
   const shift=new Quaternion().setFromAxisAngle(axis,open),q=new Quaternion()
   for(let p=0;p<arm.values.length;p+=4)q.fromArray(arm.values,p).premultiply(shift).toArray(arm.values,p)
  }
  const track=clip.tracks.find(t=>t.name==='Hips.position')
  const n=track?(track.times.length-1)*4:1,dt=clip.duration/n
  const raw=track?.createInterpolant(),pos=hip.clone(),times=[],values=[]
  const run=index===2
  for(let i=0;i<=n;i++){
   const t=i*dt
   if(raw)body.joint('Hips',pos.fromArray(raw.evaluate(t)))
   else pos.copy(hip)
   const bottom=measure(t,pos)
   const phase=i/n%0.5
   const contact=run?smooth(phase/.03125)*smooth((.34375-phase)/.03125):1
   pos.y-=bottom<0?bottom:bottom*contact
   times.push(t)
   values.push(pos.x,pos.y,pos.z)
  }
  const motion=new VectorKeyframeTrack('Hips.position',times,values)
  if(track)clip.tracks[clip.tracks.indexOf(track)]=motion
  else clip.tracks.push(motion)
  return clip
 })
}
