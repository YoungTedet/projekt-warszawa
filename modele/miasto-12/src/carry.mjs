import {Vector3,Quaternion,Matrix4} from 'three'

const {min,max,sin,cos,PI,sqrt}=Math
const clip=(x,a,b)=>min(b,max(a,x))
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z),q=()=>new Quaternion()
function frame(axis,width){
 const normal=v().crossVectors(axis,width).normalize()
 return q().setFromRotationMatrix(new Matrix4().makeBasis(axis,v().crossVectors(normal,axis),normal))
}

// Keep only the outer samples of the clothed hip, thigh and knee. These
// points follow the actual skinned fabric, including wide skirts and trousers.
function envelope(rig,sk,s){
 const bins=new Map(),tmp=v()
 const lower=sk.bones.map(b=>/^(Hips|Spine|(?:Left|Right)(?:Up)?Leg)$/.test(b.name))
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {position:p,skinIndex:j,skinWeight:w}=m.geometry.attributes
  for(let i=0;i<p.count;i++){
   const x=s*p.getX(i)
   if(x<.025||p.getY(i)>1.12||p.getY(i)<.15)continue
   let k=0
   for(let h=1;h<4;h++)if(w.getComponent(i,h)>w.getComponent(i,k))k=h
   if(!lower[j.getComponent(i,k)])continue
   const key=Math.floor(p.getY(i)*13)*32+Math.floor(p.getZ(i)*16)
   if((bins.get(key)?.x??0)<x)bins.set(key,{m,i,x})
  }
 })
 const points=[...bins.values()]
 return (inv,fn)=>{
  for(const {m,i} of points)fn(m.getVertexPosition(i,tmp).applyMatrix4(m.matrixWorld).applyMatrix4(inv))
 }
}

// The grip origin is midway between the curled knuckles. The occupied
// arm overrides the animation for one sample, never the opposite shoulder.
export function makeCarry(actor,group,{hand='right',width=.405,height=.28,depth=.126,drop=.132}={}){
 const {root,rig,skeleton:sk}=actor,s=hand==='left'?1:-1,sd=s===1?'Left':'Right'
 const bind=new Map(),rest=new Map(),bones={}
 sk.bones.forEach((b,i)=>{
  const m=sk.boneInverses[i].clone().invert()
  bind.set(b,v().setFromMatrixPosition(m))
  rest.set(b,q().setFromRotationMatrix(new Matrix4().extractRotation(m)))
  bones[b.name]=b
 })
 const bone=key=>bones[sd+key],axis=(a,b)=>bind.get(b).clone().sub(bind.get(a)).normalize()
 const shoulder=bone('Shoulder'),arm=bone('Arm'),elbow=bone('ForeArm'),wrist=bone('Hand')
 const upper=axis(arm,elbow),lower=axis(elbow,wrist)
 const A=bind.get(arm).distanceTo(bind.get(elbow)),B=bind.get(elbow).distanceTo(bind.get(wrist))
 const finger=(name,i)=>bone('Hand'+name+i)
 const rays=['Index','Middle','Ring','Pinky','Thumb'].map(name=>[1,2,3].map(i=>{
  const b=finger(name,i)
  return {b,dir:axis(b,finger(name,i+1))}
 }))
 const palm=frame(axis(wrist,finger('Middle',1)),axis(finger('Pinky',1),finger('Index',1))).invert()
 const handSize=bind.get(wrist).distanceTo(bind.get(finger('Middle',1)))
 const saved=[shoulder,arm,elbow,wrist,...rays.flat().map(j=>j.b)].map(b=>[b,q()])
 const original=group.position.clone(),rotation=group.quaternion.clone()
 const samples=envelope(rig,sk,s)
 const inv=new Matrix4()
 const point=b=>v().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv)
 const world=b=>{
  const out=q()
  while(rest.has(b)){out.premultiply(b.quaternion);b=b.parent}
  return out
 }
 function set(b,pose){
  b.quaternion.copy(world(b.parent).invert()).multiply(pose).multiply(rest.get(b)).normalize()
 }
 let active=false
 function reset(){
  if(!active)return
  for(const [b,r] of saved)b.quaternion.copy(r)
  group.position.copy(original);group.quaternion.copy(rotation)
  shoulder.updateMatrixWorld(true);group.updateMatrixWorld(true)
  active=false
 }
 function update(t=0,mode='pose'){
  reset()
  group.visible=mode!=='cycle'&&mode!=='rest'
  if(!group.visible)return
  for(const [b,r] of saved)r.copy(b.quaternion)
  active=true
  inv.copy(root.matrixWorld).invert()
  const run=mode==='run',moving=run||mode==='walk',fit=mode==='fitting',fixed=mode==='pose'
  const duration=moving?(actor.clips?.[run?2:1]?.duration??1):fit?10.8:6
  const phase=2*PI*t/duration*(fit?3:1)
  const wave=fixed?0:sin(phase-.31)*s
  const side=s*(1.305+.027*wave)
  const front=v(sin(side),0,cos(side)),across=v(-s*cos(side),0,s*sin(side))
  const thigh=point(bone('UpLeg')),knee=point(bone('Leg'))
  const step=moving?clip((thigh.z-knee.z+.050)/.24,-1,1):0
  const stride=step*(run?.285:.212)+(moving?0:.027*wave)
  const sway=moving?.084*step+.036*wave:.023*wave
  group.rotation.set(sway,side,s*(.064+.019*wave),'ZXY')
  // Clavicle follows the torso even in a wave or cheer.
  const body=world(shoulder.parent).multiply(rest.get(shoulder.parent).clone().invert())
  set(shoulder,q().slerp(body,.73))
  shoulder.updateMatrixWorld(true)
  const socket=point(arm),scale=actor.scale??rig.scale.x,a=A*scale,b=B*scale
  const uz=-.12+stride,vz=.218+stride+(run?.13:0)
  const gripZ=socket.z+a*uz+b*vz-.015
  const gripY=socket.y-(a+b)*.917-handSize*scale
  let limit=max(s*socket.x+.297*(a+b),s*thigh.x+.164)
  samples(inv,p=>{
   const dz=p.z-gripZ
   const excess=max(0,p.y-gripY+drop-.065,gripY-drop-height-p.y-.060,Math.abs(dz)-width*.5-.045)
   const extent=depth*.5/Math.abs(front.x)+clip(dz*front.z/Math.abs(front.x),-width*.5*front.z,width*.5*front.z)
   limit=max(limit,s*p.x+extent+.014-.72*excess)
  })
  const reach=limit+.020-s*socket.x
  const ux=clip(reach/(a+b)+.081,.25,.68),vx=clip((reach-a*ux)/b,-.06,.61)
  const aim=(x,z)=>v(s*x,-sqrt(max(.001,1-x*x-z*z)),z).normalize()
  const u=aim(ux,uz),f=aim(vx,vz)
  const upperPose=q().setFromUnitVectors(upper,u)
  set(arm,upperPose)
  const along=v(0,-1,.131).addScaledVector(front,.075).normalize()
  const palmPose=frame(along,across).multiply(palm)
  const direct=q().setFromUnitVectors(lower.clone().applyQuaternion(upperPose),f).multiply(upperPose)
  const roll=q().setFromUnitVectors(lower.clone().applyQuaternion(palmPose),f).multiply(palmPose)
  set(elbow,direct.slerp(roll,.64))
  set(wrist,palmPose)
  // Flexion around the handle, from proximal to distal phalanx. The thumb
  // approaches from the other side, in opposition to the index finger.
  rays.forEach((chain,j)=>chain.forEach(({b,dir},i)=>{
   const angle=i===0?[.21,.36,.33,.15,0][j]:i===1?1.57:2.70
   const target=j===4
    ?v(0,-1,0).addScaledVector(front,[-.90,-.54,.12][i]).addScaledVector(across,[.47,.15,-.15][i]).normalize()
    :v(0,-cos(angle),0).addScaledVector(front,-sin(angle)).addScaledVector(across,(j-1.5)*.032).normalize()
   set(b,q().setFromUnitVectors(dir.clone().applyQuaternion(palmPose),target).multiply(palmPose))
  }))
  shoulder.updateMatrixWorld(true)
  const middle=point(finger('Middle',1)).lerp(point(finger('Ring',1)),.5)
  group.position.copy(middle).addScaledVector(front,-handSize*scale*.195)
  group.position.y-=handSize*scale*.080
  group.updateMatrixWorld(true)
 }
 return {update,reset}
}
