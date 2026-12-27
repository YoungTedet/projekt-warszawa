import {pivot} from './sculpt.mjs'

const {abs,exp,max}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>exp(-x*x)
const mix=(a,b,t)=>a+(b-a)*t
const unchanged=(x,y,z,p)=>p

// Add to the previous physique in bind space. Read the original coordinates
// throughout: skin, a garment and its trim use exactly the same field.
export function makeAthletics(r,sk){
 const {bodyFat=0,upperMuscle=0,legMuscle=0,definition=0,fitness=0,
        build=0,waist:waistSize=0,shoulders=0,arms:armSize=0,thighs=0,calves=0,belly=0}=r
 if(!bodyFat&&!upperMuscle&&!legMuscle&&!definition)return unchanged
 const [hip,neck,thigh,knee,ankle,arm,elbow,wrist]=
  ['Hips','Neck','LeftUpLeg','LeftLeg','LeftFoot','LeftArm','LeftForeArm','LeftHand'].map(k=>pivot(sk,k))
 const height=neck.y-hip.y,femur=thigh.y-knee.y,shin=knee.y-ankle.y
 const upper=elbow.clone().sub(arm),lower=wrist.clone().sub(elbow)
 const U=upper.length(),V=lower.length()
 upper.divideScalar(U);lower.divideScalar(V)
 const size=height/.52,span=arm.x
 const male=r.base==='m',width=male?.13*size:.103*size
 const soft=max(0,bodyFat),lean=max(0,-bodyFat)
 const tissue=soft-.71*lean
 const tone=1-.23*fitness
 const upperMass=upperMuscle*(upperMuscle>0?tone:.58)
 const legMass=legMuscle*(legMuscle>0?tone:.59)
 // Fat softens the boundaries between groups. Definition can also bring
 // out the underlying relief independently of changes in circumference.
 const relief=definition*(1-.63*soft+.17*lean)
 const clarity=(.44*max(0,upperMuscle)+.56*max(0,definition))
             *(.64+.36*fitness)*(1-.83*soft+.21*lean)
 const arms=relief*(.73+.27*upperMuscle)+upperMass*(.16-.41*soft)
 const legs=relief*(.73+.27*legMuscle)+legMass*(.16-.41*soft)
 const armRadius=U*.175,calfRadius=shin*.115,quadRadius=femur*.16
 const lateralX=-upper.y,lateralY=upper.x
 // Reserve room when the existing sliders have already narrowed a limb.
 // Tissue and tone must taper together on the smallest builds.
 const armEase=(1-.27*max(0,armSize))*(1-.78*smooth(-.32*build-.24*shoulders-.44*armSize))
 const legEase=(1-.29*max(0,thighs))*(1-.54*smooth(-.31*build-.69*thighs))
 const calfEase=1-.55*smooth(-.31*build-.69*calves)
 const coreEase=(1-.27*max(0,waistSize,belly))*(1-.65*smooth(-.47*build-.38*waistSize-.15*belly))
 return function athletics(x,y,z,p){
  if(y>=neck.y||y<=ankle.y+.045)return p
  const side=Math.sign(x),a=abs(x)
  if(y<thigh.y){
   if(!legMass&&!tissue&&!legs)return p
   // The shin sits in front of the calf, the femur behind the centre
   // of the thigh. Retain the knee, Achilles tendon and medial clearance.
   const above=y>knee.y
   const t=above?(y-knee.y)/femur:(y-ankle.y)/shin
   const cx=above?mix(knee.x,thigh.x,t):mix(ankle.x,knee.x,t)
   const cz=above?mix(knee.z,thigh.z,t)+.017*bell((t-.53)/.41)
                 :mix(ankle.z,knee.z,t)-.016*bell((t-.64)/.31)
   const dx=a-cx,dz=z-cz,R=above?quadRadius:calfRadius
   const outer=smooth(.5+dx/(1.45*R)),front=smooth(.5+dz/(1.35*R))
   const medial=smooth(a/(.084*size))
   let lateral,depth
   if(above){
    const mask=smooth(t/.145)*smooth((1-t)/.32)
    const vastus=bell((t-.485)/.28),drop=bell((t-.205)/.15)
    const rectus=bell((t-.455)/.34)*bell((dx/R-.16+.34*t)/.48)
    const ham=bell((t-.58)/.28)
    const quad=mix(drop,vastus,outer)
    const cut=rectus-.57*vastus*bell((abs(dx)/R-.53)/.20)
    const mass=mask*legMass,fat=mask*tissue*(.063+.069*bell((t-.72)/.31))
    lateral=fat+mass*(.056+.178*quad+.057*ham*(1-front))
                +mask*legs*(.074*quad-.058*bell((t-.305)/.12)*outer)
    depth=fat+mass*(.044+front*(.081*quad+.085*rectus)+(1-front)*.133*ham)
              +mask*legs*(front*(.080*cut+.044*drop*(1-outer))+(1-front)*ham*(.06*outer-.032))
   }else{
    const mask=smooth((t-.13)/.24)*smooth((1-t)/.18)
    const calf=bell((t-.68+.10*outer)/.225)
    const tibia=bell((t-.52)/.29)*outer
    const seam=bell((dx/R+.16)/.27)
    const fat=mask*tissue*(.044+.045*calf)
    lateral=fat+mask*(legMass*(.042+.205*calf+.049*tibia)+legs*(.077*calf-.04*bell((t-.32)/.14)))
    depth=fat+mask*(legMass*(.021+.215*calf*(1-front)+.092*tibia*front)
              +legs*(.092*calf*(1-front)*(1-1.6*seam)+.047*tibia*front))
   }
   // On the tall rig the fingertips reach below the hip joint.
   const ease=(above?legEase:calfEase)*(1-smooth((a-.297)/.124))
   p.x+=side*dx*lateral*medial*ease
   p.z+=dz*depth*ease
   return p
  }
  if(!upperMass&&!tissue&&!arms)return p
  const h=(y-hip.y)/height
  if(h<=0)return p
  // Scale the waist, flank and upper back relative to the person's own
  // rib cage. Keep the centre of the chest and the pelvis out of the field.
  if(a<span+.10){
   const trunk=1-smooth((a-span-.007)/.093)
   const midZ=mix(hip.z,neck.z,h)+(male?.008:.022)
   const front=smooth(.5+(z-midZ)/(.183*size))
   const waist=bell((h-.292)/.215)*smooth(h/.15)
   const lats=bell((h-.631)/.186)*smooth((1-h)/.19)*smooth(h/.41)
   const sideWall=smooth(a/width),back=1-front
   const ab=smooth((.545-h)/.135)*waist
   const ribs=bell((a/width-.77)/.22)
   const absLine=bell((a/width-.30)/.20)
   const pad=tissue*coreEase
   p.x+=trunk*x*(pad*(.182*waist+.041*lats)
          +upperMass*(.089*lats*(.45+.55*back)-.027*waist)-.036*arms*waist)
   p.z+=trunk*size*(pad*(front*.032*ab-back*(.014*waist+.006*lats))
     -upperMass*.014*back*lats*sideWall
     +arms*(front*ab*(.0055*absLine+.003*ribs-.004)
             -back*lats*(.006*ribs-.002*bell(a/.022))))
   if(clarity&&front&&h>.09&&h<.91){
    // Broad paired abdominal bellies, with a shallower midline. Taper
    // under the ribs rather than outlining a grid on loose garments.
    const w=a/width,arch=h+.041*w*w
    const rectus=bell((w-.255)/.232)*smooth((h-.09)/.16)*smooth((.548-h)/.10)
    const ridge=.003*bell((arch-.219)/.075)+.005*bell((arch-.334)/.058)
               +.006*bell((arch-.448)/.058)
    let contour=rectus*ridge
    if(male){
     // Clavicular fibres slope up towards the shoulder. Leave the
     // sternum and the junction with the deltoid slightly recessed.
     const chest=bell((w-.56)/.535)*smooth(w/.235)*smooth((.91-h)/.12)
     const level=h-.066*w
     contour+=chest*(.012*bell((level-.64)/.122)-.003*bell((level-.517)/.039))
                *smooth((h-.41)/.09)
    }
    p.z+=trunk*size*clarity*front*contour
   }
  }
  // Separate bone-local cross sections keep the biceps and triceps
  // aligned when the upper arm and forearm point in different directions.
  if(a<=span-.027||h<.032)return p
  const ax=a-arm.x,ay=y-arm.y,az=z-arm.z
  const u=(ax*upper.x+ay*upper.y+az*upper.z)/U
  const bx=a-elbow.x,by=y-elbow.y,bz=z-elbow.z
  const v=(bx*lower.x+by*lower.y+bz*lower.z)/V
  if(v>=.89||u<-.29)return p
  const blend=smooth((u+v-.80)/.42)
  const dx=mix(ax-u*U*upper.x,bx-v*V*lower.x,blend)
  const dy=mix(ay-u*U*upper.y,by-v*V*lower.y,blend)
  const dz=mix(az-u*U*upper.z,bz-v*V*lower.z,blend)
  const radius=(dx*dx+dy*dy+dz*dz)/(.103*.103)
  const mask=smooth((a-span+.027)/.089)*smooth((h-.032)/.23)
            *smooth((neck.y-y)/.066)*smooth((u+.29)/.37)
            *smooth((.89-v)/.34)/(1+radius*radius)
  const outside=smooth(.5+(dx*lateralX+dy*lateralY)/(1.46*armRadius))
  const front=smooth(.5+dz/(1.23*armRadius))
  const delt=bell((u-.17)/.239),biceps=bell((u-.59)/.251),triceps=bell((u-.47)/.277)
  const flexor=bell((v-.282)/.297)
  const peak=mix(triceps,biceps,front)
  const groove=bell((u-.37)/.138)*outside
  const shape=mix(.055+.245*delt*(.38+.62*outside)+.198*peak,.034+.162*flexor,blend)
  const cut=mix(.085*delt+.078*peak-.064*groove-.032*bell((u-.86)/.152),
                flexor*(.092*outside-.032),blend)
  const strength=mask*armEase*(upperMass*shape+tissue*mix(.14,.08,blend)+arms*cut)
  p.x+=side*dx*strength
  p.y+=dy*strength
  p.z+=dz*strength
  return p
 }
}
