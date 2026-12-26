import {Vector3,CatmullRomCurve3,Color} from 'three'
import {form,smooth} from '../D15/cloth.mjs'
const {sin,cos,PI,max,min,abs}=Math,tau=2*PI
const rnd=i=>.5+.5*sin(i*731.42+8.66*cos(i*27.3))

// The parting and rows are fixed on the scalp. At a distance neighbouring
// locks are combined while retaining the two longest twists at each temple.
export function twists(a,base,eye){
 const d=a.detail,hair=form(a,'B11_Skręty','Skręty • czarny brąz')
 const p=base.geometry.attributes.position
 const c=base.geometry.attributes.color
 const y=eye.y*1000,z=eye.z*1000
 for(let i=0;i<p.count;i++){
  const X=p.getX(i)*1000,Y=p.getY(i)*1000-y,Z=p.getZ(i)*1000-z
  const lines=Math.exp(-((sin(.098*X)/.23)**2))+.62*Math.exp(-((sin(.118*Z)/.22)**2))
  const k=.024+.155*min(1,lines)*smooth((Y-22)/52)
  c.setXYZ(i,k,k*.62,k*.47)
 }
 const strands=[13,11,8,6][d],extra=[8,4,0,0][d],steps=[36,14,9,7][d],sides=[7,4,4,3][d]
 const brown=new Color('#2b1d22')
 function lock(path,width,seed){
  const pts=path.map(([px,py,pz])=>new Vector3(px,y+py,z+pz))
  const curve=new CatmullRomCurve3(pts),rings=[]
  let normal=new Vector3(1,.1,.036)
  for(let i=0;i<=steps;i++){
   const t=i/steps,v=curve.getPoint(t),axis=curve.getTangent(t)
   const binormal=axis.clone().cross(normal).normalize()
   normal=binormal.clone().cross(axis).normalize()
   const phase=seed+tau*t*(10+2*rnd(seed))
   const sway=1.23*smooth(t/.32)
   v.addScaledVector(normal,sway*sin(phase)).addScaledVector(binormal,sway*cos(phase))
   const taper=(.66+.34*smooth(t/.19))*(1-.92*smooth((t-.86)/.14))
   rings.push({v,n:normal,b:binormal,phase,r:width*taper*(.96+.042*cos(phase))})
  }
  hair.panel(steps,sides,(u,v)=>{
   const {v:p,n,b,phase,r}=rings[Math.round(u*steps)]
   const phi=tau*v,roll=r*(1+.19*sin(2*phi+phase))
   return p.clone().addScaledVector(n,roll*cos(phi)).addScaledVector(b,roll*sin(phi)).toArray()
  },(u,v)=>{
   const {phase}=rings[Math.round(u*steps)]
   const light=.94+.28*cos(tau*2*v+phase)+.23*sin(phase+.44)+.26*rnd(seed)
   return brown.clone().multiplyScalar(light)
  })
 }
 for(const s of [-1,1]){
  const front=s>0?1:0
  for(let i=0;i<strands;i++){
   const t=i/(strands-1),k=37*front+i
   const angle=.88+2.17*t,flank=sin(angle),depth=cos(angle)
   const X=s*(88+6*rnd(k))*flank,Z=-78+(99+5*rnd(k))*depth
   const curl=(u,h,r)=>[X*r+s*4.4*cos(u+k),h,-78+(Z+78)*r+4.1*sin(u+k)]
   const end=-43-46*rnd(k+9)-21*t
   const root=18+14*rnd(k+2)
   const pts=[curl(.1,75,.39),curl(.5,99,.53),curl(2,89,.79),curl(4,47,1.02),curl(6,5,1.04),
    curl(7,-28,1.05),curl(10,end+13,1.06),curl(12,end,.98)]
   if(i===0){
    // The leading twist sweeps over the temple behind the rim.
    pts.splice(0,8,[s*root,82,-49],[s*(root+7),98,-31],[s*43,81,-9],
     [s*60,52,5],[s*73,25,11],[s*78,-19,10],[s*70,end+19,6],[s*72,end,1])
   }else if(t<.23){
    for(let j=2;j<8;j++){
     pts[j][0]+=s*(6-11*t)
     pts[j][2]+=(15-33*t)*smooth(j/3)
    }
   }
   lock(pts,([5.4,6.6,8.5,10.8][d]+rnd(k))*(i?1:.86),k)
  }
  for(let i=0;i<extra;i++){
   const a=1.08+1.93*(i+.3)/extra,x=sin(a)*s*97,z0=cos(a)*106
   const k=i+front*43+119,y0=-47-47*rnd(k)
   const at=(f,y,r)=>[x*r+s*4.4*sin(f+k),y,-78+z0*r+3.3*cos(f+k)]
   lock([at(.6,43,.66),at(1,70,.85),at(2,59,.99),at(4,23,1.05),
    at(5,-9,1.04),at(6,-46,1.06),at(9,y0+12,1.07),at(10,y0,1.03)],d?6.7:5.1,k)
  }
 }
 const mesh=hair.finish({roughness:.48})
 mesh.material.metalness=.025
}
