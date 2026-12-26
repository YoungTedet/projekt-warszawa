import {pivot} from './sculpt.mjs'

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// Elliptical sections with a broad crown. At the support boundary both
// displacement and slope vanish. Growth is distributed in three axes.
function roundSection(d,fullness){
 const d2=d*d
 return d2>=1?0:(1-d2)*(1-d2)*(1+fullness*d2)
}
const unchanged=(x,y,z,p)=>p

// x, y, z pochodzą z pozycji wiązania, p zawiera wcześniejsze zmiany
// proporcji. Wszystkie warstwy korzystają z tych samych współrzędnych,
// także dwie strony cięcia na granicy skóry i sportowej bielizny.
export function makeCurves(r,sk){
 const {bust=0,bustHeight=0,glutes=0,gluteHeight=0}=r
 if(!bust&&!bustHeight&&!glutes&&!gluteHeight)return unchanged
 const hip=pivot(sk,'Hips'),neck=pivot(sk,'Neck')
 const arm=pivot(sk,'LeftArm'),leg=pivot(sk,'LeftUpLeg')
 const H=neck.y-hip.y,male=r.base==='m'
 // Wysokość pod biustem i szczyt klatki na rzeczywistej siatce H02
 // leżą niżej. Po zmianie garderoby szkielet modułowy ma proporcje A03.
 const low=!male&&neck.z-hip.z>.005
 const growth=Math.max(0,bust),fullness=Math.max(0,glutes)
 const chestY=low?.572:male?.614:.618-.018*growth
 const band=low?.44:male?.405:.474
 const chestX=arm.x*(male?.9:1)
 const seatX=leg.x
 const seatY=(male?-.081:-.09)-.015*fullness
 const scale=H/.5
 const lift=(male?.018:low&&bustHeight<0?.018:.023)*scale*bustHeight
 const rise=.020*scale*gluteHeight
 const forward=neck.z+.003
 const depth=(male?.108:.103)*scale
 // Krótszy zakres redukcji chroni istniejącą objętość klatki i miednicy.
 const narrow=Math.max(0,-.55*(r.build||0)-.45*(r.chest||0))
 const slim=Math.max(0,-.55*(r.build||0)-.30*(r.hips||0)-.15*(r.waist||0))
 const chestSize=bust*scale*(bust>0?(male?.027:.042):.012*(1-.38*narrow))
 const seatSize=glutes*scale*(glutes>0?(male?.028:.033):.014*(1-.55*slim))
 return (x,y,z,p)=>{
  const h=(y-hip.y)/H
  if((bust||lift)&&h>band&&h<.888&&z>forward){
   const u=x/chestX,a=Math.abs(u),v=h-chestY
   if(a>=1.12)return p
   // The lower arc fills first. A longer, shallower upper arc blends
   // into the sternum. Keep the underband and the armhole stationary.
   const shoulder=smooth((h-.58)/.19)*(male?.32:.216)
   const armhole=1-smooth((h-.704)/.108)*smooth((a-.49)/.19)
   const side=armhole*smooth((1.12-a-shoulder)/.415)*smooth((1.042-a)/.23)
   const front=smooth((z-forward)/(depth*(1-.18*growth)))
   const d=v/(v<0?chestY-band:.888-chestY)
   const liftMask=side*front*smooth(1-Math.abs(d))
   const profile=roundSection(d,male?.9:v<0?1.26:1.04)
   const lobes=(Math.sqrt(u*u+.027)-(.51+.052*growth))/.71
   const pair=roundSection(lobes,.92)
   const across=male?.71+.29*pair:.39+.61*pair
   const cover=side*front*profile
   // Translate tissue vertically instead of adding depth at the apex.
   // Widen each side independently while preserving the centre line.
   p.z+=cover*(chestSize*across+lift*.13*pair*d)
   p.y+=liftMask*lift+cover*chestSize*(male?.045:.115)*d
   p.x+=u*cover*chestSize*(male?.23:.41)
  }else if((glutes||rise)&&h>-.409&&h<.115&&z<hip.z){
   const u=x/seatX,a=Math.abs(u),v=h-seatY
   if(a>=1.84)return p
   // The upper support stays under the belt. Spread volume laterally
   // below the hip and taper into the back of the thigh.
   const rear=smooth((hip.z-z)/(.075*scale))
   const side=smooth((1.84-a)/.86)
   const d=v/(v<0?.409+seatY:.115-seatY)
   const profile=roundSection(d,v<0?1.45:1.28)
   const cover=side*rear*profile
   const pair=roundSection((Math.sqrt(u*u+.075)-.846)/1.14,1.08)
   const across=glutes>0?.30+.70*pair:1
   p.z-=cover*(seatSize*across+rise*.12*pair*d)
   p.y+=side*rear*smooth(1-Math.abs(d))*rise+cover*seatSize*.17*d
   p.x+=u*cover*seatSize*.245
  }
  return p
 }
}
