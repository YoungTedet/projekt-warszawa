import {make} from '../A11/model.mjs'
const source={id:'B11',label:'Kajtek',group:'Miasto',base:'m',key:'m-probabk',age:27,height:183,
 photo:'P02/11',top:'tee',bottom:'wide',hair:'braid',shade:'#211b19',tc:'#b82930',bc:'#29232a',extras:'shades,chain',print:'KRZYWO'}
export const settings={
 source:'B11',base:'m',head:'B11',face:'B11',blend:0,seed:211,height:183,
 style:'buzz',volume:-.23,hairColor:'#22191c',roots:.19,beard:'none',brow:'low',brows:.046,
 browWeight:.06,browArch:.15,browDensity:.16,browColor:'#2b2023',glasses:'none',
 skin:'#fff4ea',iris:'#43281c',irisSize:.025,pupil:.08,stylize:.067,age:.05,
 build:.04,chest:.09,shoulders:.13,arms:.08,waist:-.18,bodyFat:-.2,legs:.19,
 definition:.56,fitness:.55,upperMuscle:.15,legMuscle:.12,thighs:-.11,
 width:-.085,length:.26,chin:.07,chinDepth:.04,jaw:.18,cheeks:.14,eyes:.048,lids:.28,tilt:.31,
 nose:-.15,noseWidth:.23,noseTip:.18,bridge:-.25,mouth:.29,corners:-.09,lips:.32,
 stubble:.16,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export function preview(read,detail=0){
 return make(source,settings,read,detail,dress)
}
import {tee,trousers} from '../A11/textile.mjs'
import {cross} from './ink.mjs'
import {cuff} from './cuff.mjs'
import {form,color,smooth,ridge} from '../D15/cloth.mjs'
import {twists} from './twists.mjs'
import {createLayers} from './layers.mjs'
const {sin,cos,abs,PI}=Math,tau=2*PI
function bracelets(a){
 const d=a.detail,metal=form(a,'B11_Bransoletki','Mosiądz • koraliki')
 const gold=color('#c19b5c'),ebony=color('#443029'),silver=color('#c6bcb5')
 for(const s of [-1,1]){
  const {band}=cuff(a,s)
  for(let k=0;k<(s<0?3:1);k++){
   const h=14+k*12,r=28+1.48*k
   const c=k===0?s<0?gold:ebony:k===1?silver:ebony
   if(!d&&k!==1&&s<0)for(let i=0;i<23;i++){
    metal.panel(7,4,(u,v)=>band((i+.47*sin(PI*v)*cos(tau*u))/23,h+4.8*cos(PI*v),r+4.9*sin(PI*v)*sin(tau*u)),
     i%6===0?gold:c)
   }
   else metal.panel(d>1?10:22,d?1:4,(u,v)=>band(u,h+7*(v-.5),r+1.8*sin(PI*v)),c)
  }
 }
 metal.finish({metalness:.57,roughness:.36})
}
function sunglasses(a,eye){
 const d=a.detail,n=[40,24,16,10][d]
 const glass=form(a,'B11_Szkła','Szkło • dym'),frame=form(a,'B11_Oprawki','Acetat • asfalt')
 const ink=color('#181722'),chrome=color('#dac8a6')
 for(const s of [-1,1]){
  const pt=(u,r,h=0)=>{
   const c=cos(tau*u),b=sin(tau*u),q=(c**4+b**4)**(-.25),x=c*q*r,y=b*q*r
   return [s*(35+26*x+1.8*y),eye.y*1000+3+18*y+1.5*x,eye.z*1000+37-4*x-4.1*x*x+.2*y+h]
  }
  glass.panel(n,d?1:4,(u,v)=>pt(u,v,1.6*(1-v)),(u,v)=>color('#191622').multiplyScalar(1-.48*sin(tau*u)*v))
  frame.panel(n,d>1?1:d?4:8,(u,v)=>pt(u,1.1+(d>1?.29*(v-.5):.151*cos(tau*v)),3.3*sin(tau*v)),ink)
  frame.panel(5,1,(u,v)=>[s*(62+17*sin(1.48*u)),eye.y*1000+4+13*v-14*u**3,eye.z*1000+31-115*u],ink)
  if(d<2)for(let i=0;i<2;i++)frame.panel(1,1,(u,v)=>[s*(64.7+1.7*u),eye.y*1000+9+v*1.6+i*4,eye.z*1000+32],chrome)
 }
 frame.panel(5,1,(u,v)=>[23*(u-.5),eye.y*1000+7+5*v+3*sin(PI*u),eye.z*1000+41+2*sin(PI*u)],ink)
 frame.finish({roughness:.21,metalness:.23})
 glass.finish({roughness:.145,transparent:true,opacity:.94,depthWrite:false,metalness:.14})
}
function cuffs(m){
 if(!m)return
 const g=m.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const s=Math.sign(x),lat=abs(x)-196+.105*y
  const t=smooth((375-y)/260)
  if(!t)continue
  const drift=.209*t+.091*smooth((173-y)/122)
  const crease=7.6*ridge(y-139+.29*lat-14*s,19)
  p.setXYZ(i,.001*(x-s*lat*drift+.006*lat*crease*t*s),
   .001*(y+t*(6+28*smooth((z+23)/102)+.22*crease)),
   .001*(z-(z-16)*.76*drift+crease*t*Math.tanh(z/45)))
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
}
function dress(a,parts,eye){
 tee(a,parts,true,cross)
 trousers(a,parts,'wide','#28232b')
 for(const name of ['Dół • wide','Szew boczny','Stębnówka'])cuffs(parts[name])
 bracelets(a);sunglasses(a,eye)
 twists(a,parts['Hair • buzz'],eye)
 createLayers(a)
}
