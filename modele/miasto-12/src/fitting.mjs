// A 10.8 second, seekable fitting-room action. All distances are metres
// in the unscaled rig. Only bone rotations and root translation are baked.
export const fittingDuration=10.8
const {sin,cos,sqrt,max,min,PI}=Math
const smooth=x=>(x=min(1,max(0,x)),x*x*(3-2*x))
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))

export function createFitting({bones,bind,sideNames,Q,V,rot,align,delta,ray,set,basis,unit,source,clearance=null}){
 const hips=bones.Hips
 const limbs=sideNames.map((sd,i)=>{
  const sign=i===0?1:-1
  const thigh=bones[sd+'UpLeg'],shin=bones[sd+'Leg'],foot=bones[sd+'Foot']
  const upper=V().subVectors(bind.get(shin),bind.get(thigh)).clone()
  const lower=V().subVectors(bind.get(foot),bind.get(shin)).clone()
  const socket=V().subVectors(bind.get(thigh),bind.get(hips)).clone()
  const A=upper.length(),B=lower.length()
  const shoulder=bones[sd+'Shoulder'],arm=bones[sd+'Arm'],elbow=bones[sd+'ForeArm'],hand=bones[sd+'Hand']
  const palm=basis(ray(hand,bones[sd+'HandMiddle1']),ray(bones[sd+'HandPinky1'],bones[sd+'HandIndex1'])).invert().clone()
  const fingers=['Index','Middle','Ring','Pinky'].map((key,j)=>[1,2,3].map(i=>{
   const name=sd+'Hand'+key
   return {b:bones[name+i],tip:ray(bones[name+i],bones[name+(i+1)]).clone(),curl:(.11+j*.03)*i}
  }))
  return {sign,thigh,shin,foot,upper,lower,socket,A,B,shoulder,arm,elbow,hand,palm,fingers}
 })
 const scale=(limbs[0].A+limbs[0].B)/.84
 const conservative=source==='H02'?.63:1
 let supports
 function stand(shift,turn,step,air){
  // Capture the calibrated, grounded frame once. Never use the previous
  // sample as an input to the solver, including when seeking backwards.
  if(!supports){
   const hip=delta(hips)
   supports=limbs.map(({thigh,shin,foot,upper,lower,socket})=>{
    const goal=socket.clone().applyQuaternion(hip)
     .add(upper.clone().applyQuaternion(delta(thigh))).add(lower.clone().applyQuaternion(delta(shin)))
    return {goal,rotation:delta(foot).clone()}
   })
  }
  const pelvis=rot(.4*shift,3.8*turn,2.4*shift)
  const dx=.038*scale*shift,dz=(.013*step-.008*shift)*scale
  let dy=0
  for(let i=0;i<2;i++){
   const l=limbs[i]
   const v=l.reach=V().copy(supports[i].goal)
   if(!i){v.z+=step*.088*scale;v.x-=step*.016*scale;v.y+=air*.031*scale}
   v.x-=dx;v.z-=dz
   v.sub(V().copy(l.socket).applyQuaternion(pelvis))
   const reach=l.A+l.B-.0028*scale
   dy=min(dy,v.y+sqrt(max(.001,reach*reach-v.x*v.x-v.z*v.z)))
  }
  hips.position.add(V(dx,dy-.0012*scale,dz))
  set(hips,pelvis)
  for(let i=0;i<2;i++){
   const {sign,thigh,shin,foot,upper,lower,reach:v,A,B}=limbs[i]
   v.y-=dy-.0012*scale
   const D=v.length(),projection=(A*A-B*B+D*D)/(2*D)
   const axial=V().copy(v).divideScalar(D)
   const forward=V(sign*.16,0,1)
   const bend=forward.addScaledVector(axial,-forward.dot(axial)).normalize()
   const knee=V().copy(axial).multiplyScalar(projection).addScaledVector(bend,sqrt(max(0,A*A-projection*projection)))
   set(thigh,align(V().copy(upper).normalize(),V().copy(knee).normalize()))
   set(shin,align(V().copy(lower).normalize(),v.sub(knee).normalize()))
   set(foot,supports[i].rotation)
  }
 }
 function arms(phase,shift,turn,lift,roll){
  for(const {sign:s,shoulder,arm,elbow,hand,palm,fingers} of limbs){
   const gesture=s===1?lift:0
   const swing=sin(phase*2-.45)*s
   const release=sin(gesture*PI)
   set(shoulder,rot(.9+2.7*gesture,5.6*turn,2.7*shift-s*1.1))
   // The elbow stays below the shoulder as the forearm rises. Sweep out
   // before supination, returning along the same unobstructed corridor.
   const spread=clearance===null?(source?.296:.456):clearance+.054
   const u=unit(s*(spread+.018*swing+.07*gesture+.039*release),-.975,-.099+.072*swing+.47*gesture-.09*s*turn)
   const flex=.24+.055*swing+1.53*gesture
   const v=unit(s*((source?.108:.038)-.026*swing+.105*release-.375*gesture*gesture),-cos(flex),sin(flex))
   const proximal=align(ray(arm,elbow),u)
   set(arm,proximal)
   const neutral=align(ray(elbow,hand).applyQuaternion(proximal),v).multiply(proximal)
   const along=unit(v.x-.085*s-.19*s*gesture,v.y-.08*gesture,v.z-.083+.08*gesture)
   const across=unit(s*(.24-.63*gesture),.17+.77*gesture,1-.86*gesture)
   const handPose=basis(along,across).multiply(palm)
   if(gesture)handPose.premultiply(Q().setFromAxisAngle(along,.25*roll*gesture))
   // Split forearm pronation between the elbow and wrist to keep the ring
   // of blended skin vertices around the wrist from collapsing.
   const forePose=align(ray(elbow,hand).applyQuaternion(handPose),v).multiply(handPose)
   set(elbow,neutral.slerp(forePose,.64))
   set(hand,handPose)
   for(const chain of fingers)for(const {b,tip,curl} of chain){
    const target=V().copy(tip).applyQuaternion(handPose)
    const bend=Q().setFromAxisAngle(across,s*curl*(.85-.40*gesture))
    set(b,align(target,V().copy(target).applyQuaternion(bend)).multiply(handPose))
   }
  }
 }
 return (seconds,breath)=>{
  const t=seconds-fittingDuration*Math.floor(seconds/fittingDuration)
  const phase=t*2*PI/fittingDuration
  const step=pulse(t,.92,1.71,7.23,7.99)
  const air=sin(PI*step)
  const shift=conservative*(.54*cos(phase*2+.6)-.39*step-.22*air)
  const turn=sin(phase-.73)*conservative
  const lift=pulse(t,2.78,3.88,4.87,5.97)
  const roll=sin(phase*4-1.6)
  stand(shift,turn,step,air)
  set(bones.Spine,rot(.51*breath,4*turn,-2.5*shift))
  set(bones.Spine1,rot(.63*breath+lift,7*turn,-1.7*shift))
  set(bones.Spine2,rot(-1+.6*breath+2*lift,9*turn,2.4*shift))
  arms(phase,shift,turn,lift,roll)
 }
}

