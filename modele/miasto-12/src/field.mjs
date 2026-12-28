import {features} from './portraits.mjs'
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const gaussian=(x,y)=>Math.exp(-x*x-y*y)
// Integrate a smooth velocity field in millimetres. Small increments prevent
// the inner lips and eyelids folding at combinations of extreme settings.
// All visible layers are carried by the same field, including teeth and eyes.
export function faceField(r,origin){
 const {width,jaw,chin,cheeks,eyes,spacing,tilt,brows,browArch,nose,noseWidth,noseTip,
  mouth,lips,corners,length,bridge,chinDepth,age}=r
 const inactive=!r.stylize&&features.every(k=>!r[k])
 const male=r.base==='m',h=male?1.19:1,w=male?1.065:1
 const soft=r.source==='A03'
 const n=3
 return (X,Y,Z,p)=>{
  p.set(X,Y,Z)
  if(inactive)return p
  let x=(X-origin.x)*1000/w,y=(Y-origin.y)*1000/h,z=(Z-origin.z)*1000
  if(Math.abs(x)>84||z< -57||y< -129||y>56)return p
  const side=Math.sign(x)
  for(let i=0;i<n;i++){
   const u=Math.abs(x)
   const mask=smooth((84-u)/34)*smooth((y+129)/36)*smooth((56-y)/34)*smooth((z+57)/52)/n
   if(mask===0)break
   const outer=smooth(u/35),inner=smooth(u/16)
   const ex=u-(soft?27:30)
   const globe=gaussian(ex/25,y/18),eye=gaussian(ex/22,y/14)
   const brow=gaussian((u-32)/23,(y-14)/9)
   const cheek=gaussian((u-44)/23,(y+23)/21)
   const mandible=gaussian((u-44)/26,(y+66)/25)
   const tip=gaussian(u/16,(y+30)/14),ridge=gaussian(u/14,(y+11)/18)
   const lip=gaussian(u/32,(y+55)/13),corner=gaussian((u-22)/12,(y+56)/12)
   const chinMask=gaussian(u/34,(y+84)/23)
   const contour=gaussian((u-49)/31,(y+31)/54)
   const lower=smooth((16-y)/102)
   // Szersza szpara powiekowa i krótsza nasada nosa bez rozciągania czaszki.
   const stylize=r.stylize
   const dx=stylize*(inner*.144*ex*globe-1.2*outer*mandible)+outer*(5.8*width*contour+7.3*jaw*mandible+3.7*cheeks*cheek)
     +inner*(4.1*spacing*globe+.256*ex*eyes*eye)
     +tip*u*.292*noseWidth+lip*u*(.245*mouth+.048*Math.abs(mouth))
   const dy=stylize*(.194*y*eye+1.62*tip+1.3*lip+1.86*chinMask)+eye*(.317*eyes*y+.148*tilt*ex)
     +brow*(3.2*brows+.158*browArch*(u-29))-2*age*globe
     +tip*(4.15*noseTip-1.6*nose)+lip*.39*lips*(y+55)+(2.35*corners+(male?1.85:0))*corner
     -5.65*chin*chinMask-5.85*length*lower-2.6*age*mandible
     +2.6*cheeks*cheek-1.6*jaw*mandible
   const dz=(soft?-3.65*gaussian(u/19,(y+51)/10)+1.2*gaussian(u/13,(y+29)/10):0)+stylize*(1.9*cheek-1.73*tip+.86*lip)+5.9*nose*tip+4.7*bridge*ridge+2.55*lips*lip+6.6*chinDepth*chinMask
    +3.2*cheeks*cheek+1.6*mandible*jaw+1.3*width*contour-age*(2*cheek+1.4*lip)
   x+=side*mask*dx;y+=mask*dy;z+=mask*dz
  }
  return p.set(origin.x+x*w*.001,origin.y+y*h*.001,origin.z+z*.001)
 }
}
