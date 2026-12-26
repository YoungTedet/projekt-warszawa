// Stance width, step, weight shift, head turn and roll, wrist clearance,
// shoulder abduction and elbow bend. Distances are in rig-space metres.
const stance={
 A02:[.094,-.046,.026,14,2,.265,.36,.33],
 B08:[.108,.134,-.027,19,-3,.286,.36,.27],
 B09:[.137,-.056,.018,-5,2,.282,.28,.41],
 A06:[.104,.068,-.031,24,3,.255,.368,.28],
 A11:[.14,-.080,.015,-9,3,.289,.345,.32],
 B11:[.136,.069,-.019,43,-3,.29,.34,.29],
 B03:[.121,-.07,.027,-7,4,.265,.32,.33],
 B04:[.082,.071,.047,-12,4,.281,.36,.38],
 C05:[.155,-.027,.007,7,2,.335,.39,.49],
 C06:[.119,.10,-.032,-12,4,.285,.28,.66],
 C07:[.109,-.096,.026,6,3,.25,.38,.61],
 D10:[.101,.061,-.018,-10,-1,.251,.366,.48],
 C09:[.096,-.085,.024,-6,-2,.258,.434,.354]
}
import {Euler,Quaternion,Vector3,Matrix4} from 'three'

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z),Q=()=>new Quaternion()
const rad=Math.PI/180
const rot=(x,y,z)=>Q().setFromEuler(new Euler(x*rad,y*rad,z*rad,'YXZ'))
const clamp=x=>Math.max(-1,Math.min(1,x))

// Tamara rests on her left foot. All targets are in the actor's local frame,
// so turning, moving or scaling the preview cannot move the hand off the hip.
export function makeLook(actor){
 const {root,rig,skeleton}=actor
 const bones=Object.fromEntries(skeleton.bones.map(b=>[b.name,b]))
 const saved=new Map()
 const get=k=>rig.worldToLocal(bones[k].getWorldPosition(V()))
 const facing=k=>rig.getWorldQuaternion(Q()).invert().multiply(bones[k].getWorldQuaternion(Q()))
 function remember(b){
  if(!saved.has(b))saved.set(b,[b.position.clone(),b.quaternion.clone()])
 }
 function set(k,q){
  const bone=bones[k]
  remember(bone)
  bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert())
   .multiply(rig.getWorldQuaternion(Q())).multiply(q).normalize()
 }
 function tilt(k,x,y,z){set(k,rot(x,y,z).multiply(facing(k)))}
 function reset(){
  if(!saved.size)return
  for(const [b,[p,q]] of saved){b.position.copy(p);b.quaternion.copy(q)}
  saved.clear()
  root.updateMatrixWorld(true)
 }

 // Analytical two-link solve. The pole picks a side of the bending plane.
 // Split the roll between the upper and lower bone to protect roomy sleeves.
 function reach(a,b,c,goal,pole,twist){
  const start=get(a),mid=get(b),end=get(c)
  const upper=mid.clone().sub(start),lower=end.clone().sub(mid)
  const u=upper.length(),v=lower.length()
  const axis=goal.clone().sub(start),d=Math.min(axis.length(),u+v-1e-6)
  axis.normalize()
  const height=(u*u-v*v+d*d)/(2*d)
  const bend=pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const high=axis.clone().multiplyScalar(height).addScaledVector(bend,Math.sqrt(Math.max(0,u*u-height*height)))
  const low=axis.multiplyScalar(d).sub(high).normalize()
  high.normalize()
  const swing=Q().setFromUnitVectors(upper.normalize(),high)
  const along=lower.normalize().applyQuaternion(swing)
  const old=high.clone().cross(along).normalize()
  const next=high.clone().cross(low).normalize()
  const angle=Math.atan2(high.dot(old.clone().cross(next)),clamp(old.dot(next)))
  const roll=Q().setFromAxisAngle(high,angle*twist)
  const turn=roll.clone().multiply(swing),fore=facing(b)
  set(a,turn.clone().multiply(facing(a)))
  const adjust=Q().setFromUnitVectors(along.applyQuaternion(roll),low)
  set(b,adjust.multiply(turn).multiply(fore))
 }
 // The reference rigs have unequal finger curls. Set an anatomical
 // frame for the palm and relax each knuckle by a different amount.
 function restHand(s,axis,edge,flex){
  const wrist=(s>0?'Left':'Right')+'Hand'
  const frame=(dir,across)=>{
   const normal=dir.clone().cross(across).normalize()
   return Q().setFromRotationMatrix(new Matrix4().makeBasis(dir,normal.clone().cross(dir),normal))
  }
  const along=get(wrist+'Middle1').sub(get(wrist)).normalize()
  const across=get(wrist+'Index1').sub(get(wrist+'Pinky1')).normalize()
  axis.normalize()
  const pose=frame(axis,edge)
  set(wrist,pose.clone().multiply(frame(along,across).invert()).multiply(facing(wrist)))
  const fingers=['Index','Middle','Ring','Pinky','Thumb']
  for(let f=0;f<5;f++){
   for(let j=1;j<=3;j++){
    const name=wrist+fingers[f]
    const direction=get(name+(j+1)).sub(get(name+j)).normalize()
    const bend=(.75+.16*f)*flex
    const curl=(flex>1.35?[.95,2.19,2.82]:[.67,1.58,2.3])[j-1]+f*.05
    const to=f!==4&&flex>1.2?V(Math.cos(curl),(.07-f*.047)*(j===1?1:.4),s*Math.sin(curl)):f===4&&flex>1.3?V(.23,.94,.06*s):f===4?V(.79,[.64,.42,.18][j-1],s*[.31,.55,.69][j-1]):
      V(1,[.105,.015,-.072,-.145][f],s*bend*[.21,.53,.73][j-1])
    set(name+j,Q().setFromUnitVectors(direction,to.normalize().applyQuaternion(pose)).multiply(facing(name+j)))
   }
  }
 }
 function update(t,mode){
  reset()
  const side=(a,b,x,y,z)=>{
   const direction=get(b).sub(get(a)).normalize()
   set(a,Q().setFromUnitVectors(direction,V(x,y,z).normalize()).multiply(facing(a)))
  }
  const road=['D09','D10'].includes(actor.recipe.source),gravel=actor.recipe.source==='D15'
  if(road&&mode==='rest'){
   // Przerwa na trasie. Podparcie bioder i dłoni na poziomie podłoża.
   const spine=facing('Spine'),chest=facing('Spine2'),head=facing('Head')
   const foot=[facing('RightFoot'),facing('LeftFoot')]
   remember(bones.Hips)
   bones.Hips.position.copy(V(0,.100,.012))
   tilt('Hips',-56,0,0)
   set('Spine',rot(-22,0,0).multiply(spine))
   set('Spine2',rot(-6,0,0).multiply(chest))
   set('Head',rot(-40+.8*Math.cos(1.7*t),-6,4).multiply(head))
   for(const s of [-1,1]){
    const nm=s>0?'Left':'Right',k=s>0?1:0
    reach(nm+'UpLeg',nm+'Leg',nm+'Foot',V(s*.173,.063,k?.601:.641),V(s*.85,1.08,0),.43)
    set(nm+'Foot',rot(-8,k?54:-11,8*s).multiply(foot[k]))
    const hand=nm+'Hand'
    reach(nm+'Arm',nm+'ForeArm',hand,V(s*.212,.052,k?-.168:-.191),V(s*.4,.47,-1),.64)
    restHand(s,V(s,-.18,.32),V(-s*.27,.08,1),.22)
   }
   root.updateMatrixWorld(true)
   return
  }
  if(mode==='cycle'&&(road||gravel)){
   if(road){
    // Korekta względem szerokiej miejskiej kierownicy. Zachowujemy
    // obrót zaciśniętej dłoni, łokieć opada przy zwężeniu chwytu.
    for(const s of [-1,1]){
     const arm=s>0?'Left':'Right',hand=arm+'Hand',q=facing(hand)
     reach(arm+'Arm',arm+'ForeArm',hand,V(s*.185,1.014,.289),V(s*.3,-.55,-1),.6)
     set(hand,q)
    }
    tilt('Head',-3,3.8*Math.sin(t*1.35),-2)
   }else{
    const targets=['Left','Right'].map(n=>[n,get(n+'Hand'),facing(n+'Hand')])
    tilt('Spine',5.4,0,0)
    tilt('Spine1',4.6,0,0)
    tilt('Head',-6,5,-2)
    for(const [arm,p,q] of targets){
     reach(arm+'Arm',arm+'ForeArm',arm+'Hand',p,V(arm==='Left'?.42:-.65,-.66,-1),.59)
     set(arm+'Hand',q)
    }
    // Pozdrowienie trwa krócej niż trzy obroty korby. Po nim dłoń
    // wraca dokładnie na klamkę. Poza zależy tylko od czasu klipu.
    const u=((t%9.6)+9.6)%9.6
    const ramp=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)}
    const f=ramp(u/.59)*ramp((2.72-u)/.72)
    if(f>0){
     const key='RightHand',savedHand=facing(key)
     const goal=get(key).lerp(V(-.319,1.217+.016*Math.sin(6*u),.376),f)
     goal.x-=.056*4*f*(1-f)
     reach('RightArm','RightForeArm',key,goal,V(-.45-.55*f,-.72,-.83),.54)
     const rotations=[]
     const digit=(finger,list)=>list.forEach(([x,y,z],i)=>{
      const name=key+finger+(i+1)
      rotations.push([bones[name],bones[name].quaternion.clone()])
      side(name,key+finger+(i+2),x,y,z)
     })
     const aim=V(.12,.83,.49).normalize(),edge=V(.88,.09,.43)
     const frame=(axis,edge)=>{
      const normal=axis.clone().cross(edge).normalize()
      return Q().setFromRotationMatrix(new Matrix4().makeBasis(axis,normal.clone().cross(axis),normal))
     }
     const palm=frame(get(key+'Middle1').sub(get(key)).normalize(),get(key+'Index1').sub(get(key+'Pinky1')))
     const q=frame(aim,edge).multiply(palm.invert()).multiply(facing(key))
     set(key,q)
     digit('Index',[[.34,.83,.46],[.31,.86,.54],[.28,.8,.58]])
     digit('Middle',[[-.105,.96,.32],[-.12,.94,.34],[-.16,.94,.39]])
     digit('Ring',[[-.45,.03,.87],[-.29,-.92,-.31],[.05,-.46,-.91]])
     digit('Pinky',[[-.43,-.03,.82],[-.16,-.95,-.39],[.11,-.44,-.91]])
     digit('Thumb',[[.25,.25,.84],[-.44,.59,.78],[-.88,.41,.13]])
     for(const [bone,base] of rotations)bone.quaternion.slerp(base,1-f)
     set(key,savedHand.slerp(q,f))
     tilt('Head',-7*f,-11*f,3*f)
    }
   }
   root.updateMatrixWorld(true)
   return
  }
  const iga=actor.recipe.source==='A01',service=actor.recipe.source==='C04',bmx=actor.recipe.source==='B07'
  const marta=actor.recipe.source==='A07',jonasz=actor.recipe.source==='A13',dominik=actor.recipe.source==='C02'
  const town=marta||jonasz||dominik,next=stance[actor.recipe.source]
  if(mode==='cycle'&&bmx)return
  if(mode!=='pose'){
   if((iga||service||bmx||town||next)&&['walk','run','idle','fitting'].includes(mode)){
    // Measure the swing against the moving pelvis. The low rigs use a
    // narrower walking clip, especially with oversize jeans and tool belts.
    // The simplified forefoot on the pointed boots omits the low rim.
    if(marta&&actor.detail===3&&mode==='walk'){
     remember(bones.Hips)
     bones.Hips.position.y-=.0009/actor.scale
    }
    const hip=get('Hips'),clearance=next?next[5]:marta?.254:jonasz?.266:dominik?.267:iga?.231:service?.293:.285
    for(const s of [-1,1]){
     const arm=(s>0?'Left':'Right')+'Arm',wrist=(s>0?'Left':'Right')+'Hand'
     const hand=get(wrist),upper=get(arm),dy=Math.max(.24,upper.y-hand.y)
     const delta=clearance-s*(hand.x-hip.x)
     const nudge=.5*(delta+Math.hypot(delta,.014))
     tilt(arm,0,0,s*Math.atan2(nudge,dy)/rad)
     const axis=get(wrist+'Middle1').sub(get(wrist)).normalize()
     const edge=get(wrist+'Index1').sub(get(wrist+'Pinky1')).normalize()
     axis.x*=.25
     restHand(s,axis,edge,.76)
    }
    root.updateMatrixWorld(true)
    return
   }
   // Preserve the arm swing. Allow room for the skirt and trousers as the
   // free hand passes the outside of the thigh.
   if((mode==='walk'||mode==='run'||mode==='idle'||mode==='fitting')&&['G02','H07','H08','G04','B10'].includes(actor.recipe.source)){
    const work=actor.recipe.source==='G02'
    for(const s of [-1,1]){
     const arm=s===1?'Left':'Right'
     const wrist=arm+'Hand'
     const hand=get(wrist),upper=get(arm+'Arm')
     const dx=(hand.x-upper.x)*s
     const correction=(work?.094:.127)-dx
     tilt(arm+'Arm',0,0,s*clamp(correction/.427)*48)
     const axis=get(wrist+'Middle1').sub(get(wrist)).normalize()
     const spread=get(wrist+'Index1').sub(get(wrist+'Pinky1')).normalize()
     axis.x*=.35
     restHand(s,axis,spread,.82)
    }
    root.updateMatrixWorld(true)
   }
   return
  }
  if(['H08','G04','B10'].includes(actor.recipe.source)){
   const old=actor.recipe.source==='H08',wool=actor.recipe.source==='G04'
   const sway=Math.sin(t*1.48),head=facing('Head')
   const left=get('LeftFoot'),right=get('RightFoot'),lf=facing('LeftFoot'),rf=facing('RightFoot')
   remember(bones.Hips)
   bones.Hips.position.add(old?V(.012,-.015,-.027):wool?V(-.031,-.018,-.028):V(.035,-.026,-.009))
   tilt('Hips',0,old?-6:wool?7:-4,old?.5:wool?2:3)
   left.x=old?.081:wool?.156:.096;left.z=old?.078:wool?.12:-.039
   right.x=old?-.077:wool?-.121:-.20;right.z=old?-.013:wool?-.021:.113
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.14,0,1),.29)
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.21,0,1),.31)
   set('LeftFoot',rot(0,old?2:wool?11:3,0).multiply(lf))
   set('RightFoot',rot(0,old?-6:wool?-9:-14,0).multiply(rf))
   // The final ankle turn lowers the outside edge of each sole a little.
   bones.Hips.position.y+=(old?.0008:wool?.0012:.0025)/actor.scale
   tilt('Spine',old?3:wool?6:1,old?4:wool?-4:5,old?1.5:wool?1.3:.9)
   tilt('Spine1',old?5:wool?4:-2,old?3:wool?-3:1,old?1:wool?-3:.6)
   tilt('Spine2',(old?4:wool?6:-1)+.27*sway,old?-2:wool?-10:0,old?-1.5:wool?-3:.5)
   tilt('Neck',old?4:wool?3:-2,0,old?-1:1)
   set('Head',rot((old?.4:wool?-12.5:-1.3)+.52*sway,(old?-6:wool?6:-14)+Math.sin(.86*t),old?-4:wool?1.2:7.7).multiply(head))
   for(const s of [-1,1]){
    const nm=s>0?'Left':'Right',wrist=nm+'Hand'
    if(old&&!actor.bag){
     const y=.891+.003*sway
     reach(nm+'Arm',nm+'ForeArm',wrist,s>0?V(.10,y,.231):V(-.089,y+.037,.269),V(s*.73,-1,-.38),.59)
     restHand(s,s>0?V(-1,-.33,.16):V(1,-.41,.03),V(-.35*s,1,.04),.63)
    }else if(wool&&s<0&&!actor.bag){
     reach(nm+'Arm',nm+'ForeArm',wrist,get('Hips').add(V(-.218,.133,.119)),V(-1,.03,-.83),.54)
     restHand(s,V(.36,-.62,.76),V(.65,.66,.36),.6)
    }else{
     side(nm+'Arm',nm+'ForeArm',s*(old?.35:wool?.23:.358),-1,(old?-.21:wool?.032:-.02)+.04*s)
     side(nm+'ForeArm',wrist,s*(wool?.025:old?.12:.179),-1,(wool?.47:old?.31:.465)+.03*s+.012*sway)
     restHand(s,V((wool||old?-.076:-.036)*s,-1,.16+.06*s),V(-.35*s,.11,1),.73)
    }
   }
   root.updateMatrixWorld(true)
   return
  }
  if(next&&!actor.board?.userData.enabled){
   const [width,step,lean,yaw,roll,,arm,bend]=next,lead=Math.sign(step)
   const head=facing('Head'),lf=facing('LeftFoot'),rf=facing('RightFoot')
   const left=get('LeftFoot'),right=get('RightFoot')
   const breath=Math.sin(t*1.52+roll)
   remember(bones.Hips)
   bones.Hips.position.add(V(lean,-.023,-.014))
   tilt('Hips',0,lead*7,lean*91)
   left.x=width-.012*lead;left.z=.016+step
   right.x=-width-.012*lead;right.z=.016-step
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.17,0,1),.31)
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.18,0,1),.31)
   set('LeftFoot',rot(0,11-4*lead,0).multiply(lf))
   set('RightFoot',rot(0,-11-4*lead,0).multiply(rf))
   bones.Hips.position.y+=((road||actor.rig.getObjectByName('Japonki'))?.001:actor.detail===3?.0023:.0030)/actor.scale
   tilt('Spine',-1,-3*lead,actor.recipe.source==='B04'?7.8:0)
   tilt('Spine1',1,-5*lead,-68*lean)
   tilt('Spine2',-1+breath*.29,-3*lead,breath*.46)
   set('Head',rot((bend>.5?2:-1)+.52*breath,yaw+.9*Math.sin(.82*t),roll).multiply(head))
   for(const s of [-1,1]){
    const nm=s>0?'Left':'Right',wrist=nm+'Hand',swing=lead*s
    const id=actor.recipe.source
    if(id==='A02'&&actor.cup?.userData.enabled){
     const prop=actor.cup.children[s>0?1:0].position.clone().multiplyScalar(.001)
     const goal=prop.add(s>0?V(.084,-.026,-.074):V(-.112,.003,-.063))
     reach(nm+'Arm',nm+'ForeArm',wrist,goal,V(s*.83,-1,-.53),.52)
     if(s>0)restHand(s,V(-.76,.018,.65),V(.66,.02,.75),.19)
     else{
      restHand(s,V(.56,0,.83),V(0,1,0),1.42)
      side(wrist+'Thumb1',wrist+'Thumb2',.53,.39,.69)
      side(wrist+'Thumb2',wrist+'Thumb3',.71,-.06,.51)
      side(wrist+'Thumb3',wrist+'Thumb4',.82,-.24,.42)
     }
     continue
    }
    if(!actor.bag&&id==='B04'){
     if(s>0){
      const goal=get('Head').add(V(.234,.185+.005*breath,-.035))
      reach(nm+'Arm',nm+'ForeArm',wrist,goal,V(1,.17,-.18),.44)
      restHand(s,V(-.49,1,-.23),V(.35,.15,.95),1.23)
     }else{
      reach(nm+'Arm',nm+'ForeArm',wrist,get('Hips').add(V(-.203,-.034,.163)),V(-.54,-1,-.85),.37)
      restHand(s,V(.32,-1,-.18),V(.51,.09,.92),.69)
     }
     continue
    }
    if(!actor.bag&&id==='B08'){
     reach(nm+'Arm',nm+'ForeArm',wrist,get('Hips').add(V(s*.129,.073+.044*s,-.233-.04*s)),V(s*.9,-.88,-.39),.52)
     restHand(s,V(-s*.88,-.73,.11),V(.42*s,.1,1),.87)
     continue
    }
    if(!actor.bag&&id==='B09'){
     reach(nm+'Arm',nm+'ForeArm',wrist,get('Hips').add(V(s*.207,-.064,.177-.005*s)),V(s*.93,-.9,-.9),.61)
     restHand(s,V(-s*.55,-1,.19),V(-s*.86,.35,.47),.38)
     continue
    }
    if(!actor.bag&&id==='C05'){
     // Bring both elbows forward and rotate the palms for the raised thumbs.
     const y=(s===1?.338:.244)+.008*breath*s
     reach(nm+'Arm',nm+'ForeArm',wrist,get('Hips').add(V(s*.321,y,s>0?.372:.392)),V(s*.91,-1,-.38),.57)
     restHand(s,V(-s*.29,.09,1),V(s*.06,1,-.11),1.61)
     continue
    }
    if(!actor.bag&&(id==='C09'||id==='C06'||id==='C07'&&s>0)){
     // Loose wrists with open palms for Majka, compact swing for the runners.
     const open=id==='C09'
     const y=(open?.082:id==='C06'?.173:.129)+s*(open?.014:.057)+.008*breath
     reach(nm+'Arm',nm+'ForeArm',wrist,get('Hips').add(V(s*(open?.251:.21),y,open?.235:.293)),V(s*.68,-.46,-1),.54)
     if(open)restHand(s,V(-s*.42,.067,1),V(s,.085,.12),s>0?.49:1.06)
     else restHand(s,V(-s*.5,.34,1),V(-s*.12,1,-.16),id==='C06'?1.26:1.1)
     continue
    }
    if(!actor.bag&&id==='A06'&&s<0){
     reach(nm+'Arm',nm+'ForeArm',wrist,get('Hips').add(V(-.128,.145,.304)),V(-1,-.54,-.38),.57)
     restHand(s,V(.92,-.22,.13),V(.37,.95,-.22),.78)
     continue
    }
    side(nm+'Arm',nm+'ForeArm',s*(arm+.027*swing),-1,-.155-.071*swing)
    side(nm+'ForeArm',wrist,s*(arm*.39-.026*swing),-1,bend-.099*swing+.023*breath)
    restHand(s,V(-s*.053,-1,.19-.065*swing),V(-s*.32,.12,1),.8)
   }
   root.updateMatrixWorld(true)
   return
  }
  if(town){
   // A contrapposto for each cut. Keep the pelvis motion separate from
   // the gaze, and the supporting foot fixed through the breathing loop.
   const head=facing('Head'),lf=facing('LeftFoot'),rf=facing('RightFoot')
   const left=get('LeftFoot'),right=get('RightFoot')
   const breath=Math.sin(1.37*t)
   remember(bones.Hips)
   bones.Hips.position.add(marta?V(-.032,-.023,-.01):jonasz?V(.019,-.015,-.017):V(.028,-.021,-.016))
   tilt('Hips',0,marta?7:jonasz?-6:-9,marta?-3:2)
   left.x=marta?.127:jonasz?.100:.115;left.z=marta?.081:jonasz?.082:-.051
   right.x=marta?-.108:jonasz?-.114:-.120;right.z=marta?-.069:jonasz?-.027:.095
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.18,0,1),.29)
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.21,0,1),.33)
   set('LeftFoot',rot(0,marta?9:jonasz?9:14,0).multiply(lf))
   set('RightFoot',rot(0,jonasz?-9:-14,0).multiply(rf))
   // Account for the sole thickness after setting the ankle rotation.
   const lift=marta?(actor.detail?.0007:.0027):jonasz?(actor.detail===3?.0009:.0031):actor.detail===3?.0002:.002
   bones.Hips.position.y+=lift/actor.scale
   tilt('Spine',marta?-1:2,marta?-3:2,0)
   tilt('Spine1',1,marta?-6:3,marta?2:-2)
   tilt('Spine2',-1,marta?-3:dominik?7:1,breath*.59)
   set('Head',rot((marta?2:jonasz?-1:0)+.55*breath,marta?-6:jonasz?-4:4,marta?-2:jonasz?2:8.1).multiply(head))
   for(const s of [-1,1]){
    const nm=s>0?'Left':'Right',wrist=nm+'Hand'
    side(nm+'Arm',nm+'ForeArm',s*(marta?.397:jonasz?.24:.315),-1,jonasz?-.41:-.19+.07*s)
    side(nm+'ForeArm',wrist,s*(marta?(s<0?.218:.125):jonasz?-.34:.14),-1,(jonasz?(s>0?-.325:-.22):dominik?.46:.31)+.115*s+.029*breath)
    restHand(s,V(-s*(jonasz?.44:.068),-1,jonasz?-.07:.18),V(-s*.34,.14,1),.79)
   }
   root.updateMatrixWorld(true)
   return
  }
  if(iga||service||bmx){
   const head=facing('Head'),lf=facing('LeftFoot'),rf=facing('RightFoot')
   const left=get('LeftFoot'),right=get('RightFoot')
   remember(bones.Hips)
   bones.Hips.position.add(iga?V(.028,-.02,-.011):service?V(-.014,-.015,-.009):V(.015,-.015,-.01))
   tilt('Hips',0,iga?-10:service?8:-5,iga?2:-1.3)
   left.x=iga?.074:.163;left.z=iga?-.054:.126
   right.x=iga?-.103:-.133;right.z=iga?.112:-.039
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.17,0,1),.29)
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.21,0,1),.31)
   set('LeftFoot',rot(0,iga?8:15,0).multiply(lf))
   set('RightFoot',rot(0,iga?-15:-6,0).multiply(rf))
   tilt('Spine',iga?-1:3,iga?3:-2,0)
   tilt('Spine1',1,iga?5:0,iga?-2:1)
   tilt('Spine2',iga?-2:1,iga?6:-4,.8*Math.sin(t*.92))
   set('Head',rot((iga?-1.5:service?-.5:-2)+.5*Math.sin(1.3*t),iga?8:service?-5:9,iga?-.8:service?3.7:-2).multiply(head))
   for(const s of [-1,1]){
    const nm=s>0?'Left':'Right',wrist=nm+'Hand'
    side(nm+'Arm',nm+'ForeArm',s*(iga?.33:service?.38:.35),-1,-.16+.06*s)
    const opening=iga?.132:service?.075:.11
    side(nm+'ForeArm',wrist,s*(opening+(!service&&s<0?.042:0)),-1,(iga?.38:.44)+.12*s+.04*Math.sin(t))
    restHand(s,V(-s*(iga?.01:.036),-1,.29),V(-s*.2,.21,1),.78)
   }
   root.updateMatrixWorld(true)
   return
  }
  if(road||gravel){
   const head=facing('Head'),breath=Math.sin(t*1.52)
   const left=get('LeftFoot'),right=get('RightFoot'),lf=facing('LeftFoot'),rf=facing('RightFoot')
   remember(bones.Hips)
   bones.Hips.position.add(road?V(.024,-.009,.004):V(-.022,-.009,-.007))
   tilt('Hips',0,road?7:-6,road?2:-1.3)
   left.x=road?.057:.156;left.z=road?-.024:.102
   right.x=road?-.11:-.095;right.z=road?.109:-.062
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.26,0,1),.32)
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.23,0,1),.32)
   set('LeftFoot',rot(0,road?8:4,0).multiply(lf))
   set('RightFoot',rot(0,road?-2:-8,0).multiply(rf))
   tilt('Spine',0,road?-3:4,road?-2:1.5)
   tilt('Spine1',-1,road?-5:6,road?-1:2)
   tilt('Spine2',-1+breath*.32,0,1)
   set('Head',rot(-2+breath*.73,road?-16:12,road?5:-2).multiply(head))
   for(const s of [-1,1]){
    const arm=s>0?'Left':'Right',wrist=arm+'Hand'
    if(road&&s===1){
     reach(arm+'Arm',arm+'ForeArm',wrist,get('Hips').add(V(.155,.105,.032)),V(1,-.28,-.85),.61)
     restHand(s,V(-.39,-.66,.68),V(-.42,.84,.35),.44)
    }else{
     side(arm+'Arm',arm+'ForeArm',s*(road?.19:.24),-1,-.24+.03*s)
     side(arm+'ForeArm',wrist,s*.025,-1,.27+.061*s)
     restHand(s,V(-s*.14,-.95,.28),V(-s*.33,.18,.88),.87)
    }
   }
   root.updateMatrixWorld(true)
   return
  }
  if(actor.recipe.source==='C03'||actor.recipe.source==='A09'){
   const ada=actor.recipe.source==='A09',head=facing('Head')
   const left=get('LeftFoot'),right=get('RightFoot'),lf=facing('LeftFoot'),rf=facing('RightFoot')
   remember(bones.Hips)
   bones.Hips.position.add(ada?V(-.024,-.014,-.006):V(.012,-.012,-.011))
   tilt('Hips',0,ada?-6:11,ada?-2.8:-1)
   left.x=ada?.053:.151;left.z=ada?.014:-.021
   right.x=ada?-.058:-.15;right.z=ada?.055:.107
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,ada?V(.22,0,1):V(.35,0,1),.29)
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.21,0,1),.31)
   set('LeftFoot',rot(0,ada?-12:12,0).multiply(lf))
   set('RightFoot',rot(0,ada?2:-9,0).multiply(rf))
   tilt('Spine',0,ada?3:1,1)
   tilt('Spine1',-1,ada?5:0,ada?2:1)
   tilt('Spine2',0,ada?1:-2,1)
   tilt('Neck',-1,9,0)
   set('Head',rot((ada?1:0)+.72*Math.cos(t*1.8),ada?33:34,ada?-5:1).multiply(head))
   for(const s of [-1,1]){
    const nm=s===1?'Left':'Right'
    if(ada&&s<0){
     side(nm+'Arm',nm+'ForeArm',-.23,-1,-.15)
     side(nm+'ForeArm',nm+'Hand',-.06,-1,.27)
     side(nm+'Hand',nm+'HandMiddle1',.12,-1,.18)
     continue
    }
    const offset=ada?V(.149,.055,.081):V(s*.188,.002,.066-.028*s)
    const goal=get('Hips').add(offset)
    reach(nm+'Arm',nm+'ForeArm',nm+'Hand',goal,V(s*(ada?1:.76),-.26,ada?-.77:-1.18),.6)
    const wrist=nm+'Hand'
    const hand=get(wrist+'Middle1').sub(get(wrist)).normalize()
    const spread=get(wrist+'Index1').sub(get(wrist+'Pinky1')).normalize()
    const frame=(dir,across)=>{
     const normal=dir.clone().cross(across).normalize()
     return Q().setFromRotationMatrix(new Matrix4().makeBasis(dir,normal.clone().cross(dir),normal))
    }
    const to=ada?V(-.70,-.65,-.50):V(-.52*s,-.85,-.16)
    const edge=ada?V(-.29,.89,.16):V(-.36*s,.19,.82)
    set(wrist,frame(to.normalize(),edge).multiply(frame(hand,spread).invert()).multiply(facing(wrist)))
    for(const digit of ['Index','Middle','Ring','Pinky','Thumb']){
     for(let i=1;i<=3;i++){
      const bone=wrist+digit+i
      const axis=get(wrist+digit+(i+1)).sub(get(bone)).normalize()
      const aim=digit==='Thumb'?(ada?V(-1,-.18,.49):V(-.35*s,-.87,-.25)):to
      set(bone,Q().setFromUnitVectors(axis,aim.clone().normalize()).multiply(facing(bone)))
     }
    }
   }
   root.updateMatrixWorld(true)
   return
  }
  if(actor.recipe.source==='A12'||actor.board?.userData.enabled){
   const head=facing('Head'),foot=facing('RightFoot'),left=facing('LeftFoot')
   const ground=get('LeftFoot'),right=get('RightFoot')
   const resting=actor.board?.userData.enabled
   const goal=resting?actor.board.userData.support.clone().divideScalar(actor.scale):null
   remember(bones.Hips)
   bones.Hips.position.add(V(.021,-.015,.009))
   tilt('Hips',0,8,-3)
   ground.x=.128;ground.z=.144;if(actor.recipe.source==='A12')ground.y-=.00425
   reach('LeftUpLeg','LeftLeg','LeftFoot',ground,V(.22,0,1),.23)
   set('LeftFoot',rot(0,14,0).multiply(left))
   if(goal){
    right.x=goal.x+.030;right.y+=goal.y+(actor.detail<2?.0015:.001)
    right.z=goal.z-.082
   }else{right.x=-.15;right.z=-.046}
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.205,0,1),.35)
   set('RightFoot',rot(resting?-2:0,-18,0).multiply(foot))
   tilt('Spine',0,0,-1.5);tilt('Spine1',0,1,0)
   tilt('Spine2',1,1,1)
   set('Head',rot(6.7+.72*Math.cos(1.7*t),-1,2.4).multiply(head))
   for(const s of [-1,1]){
    const nm=s===1?'Left':'Right'
    if(next){
     side(nm+'Arm',nm+'ForeArm',s*(s<0?.635:.46),-1,-.12+.05*s)
     side(nm+'ForeArm',nm+'Hand',s*(s<0?.273:.195),-1,.29+.078*s)
     restHand(s,V(-s*.076,-1,.16),V(-s*.32,.12,1),.8)
     continue
    }
    side(nm+'Arm',nm+'ForeArm',s===-1?-.403:.224,-1,s===-1?.02:-.103)
    side(nm+'ForeArm',nm+'Hand',s===-1?-.17:.033,-1,s===-1?.29:.315)
    side(nm+'Hand',nm+'HandMiddle1',s<0?-.165:.044,-1,.081)
   }
   root.updateMatrixWorld(true)
   return
  }
  if(actor.recipe.source==='A10'){
   const head=facing('Head'),left=get('LeftFoot'),right=get('RightFoot')
   const footL=facing('LeftFoot'),footR=facing('RightFoot')
   remember(bones.Hips)
   bones.Hips.position.add(V(.031,-.010,-.026))
   tilt('Hips',0,-11,4)
   left.x=.092;left.z=.003
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.08,0,1),.25)
   set('LeftFoot',rot(0,-12,0).multiply(footL))
   right.x=-.070;right.z=.073
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.1,0,1),.3)
   set('RightFoot',rot(0,-1,0).multiply(footR))
   tilt('Spine',-1,-1,1);tilt('Spine1',2,3,1)
   tilt('Spine2',1,2,-2)
   set('Head',rot(4,-32+.78*Math.sin(1.7*t),-4).multiply(head))
   const mug=actor.cup?.userData.enabled
   if(mug){
    // Left fingers hug the near side of the cup. The other hand lies over the lid.
    const center=actor.cup.position.clone().divideScalar(actor.scale)
    reach('LeftArm','LeftForeArm','LeftHand',center.clone().add(V(.094,-.024,-.009)),V(1,-.67,-.38),.53)
    reach('RightArm','RightForeArm','RightHand',center.clone().add(V(-.076,.091,.005)),V(-.74,-.94,-.4),.53)
    for(const s of [-1,1]){
     const nm=(s===1?'Left':'Right')+'Hand'
     const axis=s===1?V(-.817,.06,.579).normalize():V(.81,-.245,.49).normalize()
     const wide=s===1?V(0,.99,-.03):V(.47,.02,-.88)
     const normal=axis.clone().cross(wide).normalize()
     const across=normal.clone().cross(axis)
     const local=get(nm+'Middle1').sub(get(nm)).normalize()
     const span=get(nm+'Index1').sub(get(nm+'Pinky1')).normalize()
     const side=local.clone().cross(span).normalize()
     const from=Q().setFromRotationMatrix(new Matrix4().makeBasis(local,side.clone().cross(local),side))
     set(nm,Q().setFromRotationMatrix(new Matrix4().makeBasis(axis,across,normal)).multiply(from.invert()).multiply(facing(nm)))
     const thumb=s===1?[V(-.54,.14,-.87),V(-.72,.12,-.71),V(-1,.12,-.06)]:[V(.29,-.29,-.89),V(.62,-.52,-.65),V(.74,-.625,-.25)]
     for(let i=1;i<=3;i++){
      const bone=nm+'Thumb'+i,to=get(nm+'Thumb'+(i+1)).sub(get(bone)).normalize()
      set(bone,Q().setFromUnitVectors(to,thumb[i-1].normalize()).multiply(facing(bone)))
     }
     for(const digit of ['Index','Middle','Ring','Pinky']){
      for(let j=1;j<=3;j++){
       const bone=nm+digit+j
       const to=get(nm+digit+(j+1)).sub(get(bone)).normalize()
       const dir=s===1?[V(-1,.055,.113),V(-.92,.02,-.27),V(-.86,.07,-.44)]:[V(.53,-.57,.6),V(.22,-.92,.17),V(-.01,-1,-.26)]
       const spread=['Index','Middle','Ring','Pinky'].indexOf(digit)
       if(s===1){dir[j-1].y+=.046*(1-spread);dir[j-1].z-=.056*spread}
       else{dir[j-1].x-=spread*.058;dir[j-1].z-=spread*(j===1?.21:.12)}
       set(bone,Q().setFromUnitVectors(to,dir[j-1].normalize()).multiply(facing(bone)))
      }
     }
    }
   }else{
    for(const s of [-1,1]){
     const nm=s===1?'Left':'Right'
     side(nm+'Arm',nm+'ForeArm',s*.31,-1,-.11)
     side(nm+'ForeArm',nm+'Hand',s*.1,-1,.33)
     side(nm+'Hand',nm+'HandMiddle1',-.13*s,-1,.12)
    }
   }
   root.updateMatrixWorld(true)
   return
  }
  if(actor.recipe.source==='G02'||actor.recipe.source==='H07'){
   const work=actor.recipe.source==='G02'
   const breathe=Math.sin(t*1.41),turn=Math.sin(t*.84)
   const head=facing('Head'),lf=facing('LeftFoot'),rf=facing('RightFoot')
   const left=get('LeftFoot'),right=get('RightFoot')
   remember(bones.Hips)
   bones.Hips.position.add(work?V(-.024,-.017,-.036):V(.019,-.008,-.019))
   tilt('Hips',0,work?-5:6,work?1:-1)
   left.x=work?.121:.078;left.z=work?.114:.008
   right.x=work?-.128:-.068;right.z=work?-.019:.100
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.12,0,1),.26)
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.13,0,1),.26)
   set('LeftFoot',rot(0,work?7:4,0).multiply(lf))
   set('RightFoot',rot(0,work?-8:-10,0).multiply(rf))
   // A narrow stance, weight on one foot, raised gaze despite the stoop.
   tilt('Spine',work?3:1.5,work?2:-2,work?-1:2)
   tilt('Spine1',work?4.7:2.6,work?2:-2,1.3)
   tilt('Spine2',work?5.4:2.3,work?1:0,work?1.7:-.6)
   tilt('Neck',work?2:1,0,work?-2:1)
   set('Head',rot((work?-1.4:5.7)+.62*breathe,(work?5:-4)+.94*turn,work?-5.7:1.8).multiply(head))
   for(const s of [-1,1]){
    const nm=s===1?'Left':'Right'
    if(!work&&!actor.bag){
     // Rest one hand over the other in front of the jacket closure.
     const y=.854+.003*breathe
     const target=s>0?V(.103,y,.211):V(-.093,y+.027,.262)
     reach(nm+'Arm',nm+'ForeArm',nm+'Hand',target,V(s*.83,-1,-.28),.59)
     restHand(s,s>0?V(-1,-.32,.19):V(1,-.42,.01),V(-.35*s,1,.04),.69)
    }else{
     side(nm+'Arm',nm+'ForeArm',s*(work?(s<0?.345:.267):.30),-1,(work?-.230:-.16)+.024*s)
     side(nm+'ForeArm',nm+'Hand',s*(work?.07:.15),-1,(work?.51:.32)+.134*s+.013*breathe)
     restHand(s,V(-.122*s,-1,.21+.10*s),V(-.49*s,.11,1),1.22)
    }
   }
   root.updateMatrixWorld(true)
   return
  }
  if(actor.recipe.source==='G01'){
   const nod=Math.sin(t*1.72)
   // Thoracic bend with a forward neck and a compensating lift of the gaze.
   const head=facing('Head')
   tilt('Spine',2,1,-1);tilt('Spine1',4,-2,1);tilt('Spine2',5,0,-1)
   tilt('Neck',3,0,-1)
   set('Head',rot(4+.72*nod,5,3).multiply(head))
   for(const s of [-1,1]){
    const nm=s===1?'Left':'Right'
    side(nm+'Arm',nm+'ForeArm',s*.26,-1,-.19+.041*s)
    side(nm+'ForeArm',nm+'Hand',s*.068,-1,.34+.074*s)
    side(nm+'Hand',nm+'HandMiddle1',-s*.1,-1,.19)
   }
   root.updateMatrixWorld(true)
   return
  }
  if(actor.recipe.source==='D01'){
   const head=facing('Head'),pulse=Math.sin(t*1.71)
   const left=get('LeftFoot'),right=get('RightFoot'),q=facing('RightFoot')
   remember(bones.Hips)
   bones.Hips.position.add(V(-.033,-.006,-.034))
   tilt('Hips',0,-14,0)
   right.x=-.114;right.z=.114
   reach('RightUpLeg','RightLeg','RightFoot',right,V(-.18,0,1),.23)
   set('RightFoot',rot(0,-11,0).multiply(q))
   left.add(V(.075,.202,-.364))
   reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.02,0,1),.33)
   set('LeftFoot',rot(49,-4,0).multiply(q))
   tilt('Spine',-3,-3,-5);tilt('Spine1',0,-5,2)
   tilt('Spine2',0,-3,8)
   set('Head',rot(-6,4,-9).multiply(head))
   side('RightArm','RightForeArm',-.76,-.34,-.67)
   side('RightForeArm','RightHand',-.85,-.23,-.56)
   side('LeftArm','LeftForeArm',.75,.24+.036*pulse,.63)
   side('LeftForeArm','LeftHand',.69,.44+.036*pulse,.54)
   side('RightHand','RightHandMiddle1',-.82,-.22,-.46)
   side('LeftHand','LeftHandMiddle1',.58,.65,.36)
   root.updateMatrixWorld(true)
   return
  }
  if(actor.recipe.source==='H03'){
   const head=facing('Head')
   tilt('Spine',3,2,1);tilt('Spine1',5,-3,1);tilt('Spine2',7,0,-1)
   set('Head',rot(5+Math.sin(1.7*t),-3,-2).multiply(head))
   for(const s of [-1,1]){
    const nm=s===1?'Left':'Right'
    const target=get('Hips').add(V(s*.210,.144+.006*s,.073))
    reach(nm+'Arm',nm+'ForeArm',nm+'Hand',target,V(s,-.08,-.46),.56)
    const fingers=V(-s*.41,-.62,.67).normalize()
    const axis=V(-.69,.06*s,-.73*s).cross(fingers).normalize()
    const palm=fingers.clone().cross(axis)
    set(nm+'Hand',Q().setFromRotationMatrix(new Matrix4().makeBasis(palm,fingers,axis)).multiply(rot(0,12*s,0)))
    tilt(nm+'HandThumb1',0,-4*s,18*s)
   }
   root.updateMatrixWorld(true)
   return
  }
  if(actor.recipe.source!=='A08')return
  const left=get('LeftFoot'),right=get('RightFoot')
  const footL=facing('LeftFoot'),footR=facing('RightFoot')
  const neck=facing('Neck'),head=facing('Head')
  const spine=facing('Spine'),middle=facing('Spine1'),upper=facing('Spine2')
  const lShoulder=facing('LeftShoulder'),rShoulder=facing('RightShoulder')
  const freeArm=facing('RightArm'),freeElbow=facing('RightForeArm'),freeHand=facing('RightHand')
  remember(bones.Hips)
  bones.Hips.position.add(V(.052,0,-.045))
  tilt('Hips',0,8,7.2)
  // Place the ankle on the ground first. The almost-straight supporting
  // knee determines pelvis height without changing any segment lengths.
  const hip=get('LeftUpLeg'),knee=get('LeftLeg')
  const reachL=hip.distanceTo(knee)+knee.distanceTo(get('LeftFoot'))-.0028
  left.x=hip.x-.015;left.z=hip.z-.014
  bones.Hips.position.y+=left.y+Math.sqrt(reachL*reachL-.015**2-.014**2)-hip.y
  reach('LeftUpLeg','LeftLeg','LeftFoot',left,V(.20,0,1),.3)
  set('LeftFoot',rot(0,5,0).multiply(footL))
  right.x=-.016;right.z=.135
  reach('RightUpLeg','RightLeg','RightFoot',right,V(-.21,0,1),.45)
  set('RightFoot',rot(0,-6,0).multiply(footR))
  set('Spine',rot(-1,6,9).multiply(spine))
  set('Spine1',rot(-1,1,7).multiply(middle))
  set('Spine2',rot(1,-5,5).multiply(upper))
  set('LeftShoulder',rot(0,-3,-5).multiply(lShoulder))
  set('RightShoulder',rot(0,-3,-5).multiply(rShoulder))
  set('RightArm',rot(0,0,5).multiply(freeArm))
  set('RightForeArm',rot(-2,1,-1).multiply(freeElbow))
  set('RightHand',rot(0,2,-1).multiply(freeHand))
  // Set a real contact on the outer front of the waistband. The elbow
  // points laterally and a little behind the torso; fingers follow the hip.
  const target=get('Hips').add(V(.137,.151,actor.detail?.074:.070))
  reach('LeftArm','LeftForeArm','LeftHand',target,V(1,-.19,-.83),.64)
  const fingers=V(-.61,-.65,.50).normalize()
  const thumb=V(-.69,.06,-.73).cross(fingers).normalize()
  const palm=fingers.clone().cross(thumb)
  set('LeftHand',Q().setFromRotationMatrix(new Matrix4().makeBasis(palm,fingers,thumb)).multiply(rot(0,12,0)))
  tilt('LeftHandThumb1',0,-4,18)
  for(const name of ['Index','Middle','Ring','Pinky']){
   for(let i=1;i<=3;i++){
    const bone=bones['LeftHand'+name+i]
    remember(bone)
    bone.quaternion.slerp(Q(),name==='Index'?.14:name==='Middle'?.26:i===1?.43:.52)
   }
  }
  set('Neck',rot(-1,10,3).multiply(neck))
  const gaze=new Euler().setFromQuaternion(rot(-2,0,3).multiply(head),'YXZ')
  gaze.y=25*rad
  set('Head',Q().setFromEuler(gaze))
  root.updateMatrixWorld(true)
 }
 return {update,reset}
}
