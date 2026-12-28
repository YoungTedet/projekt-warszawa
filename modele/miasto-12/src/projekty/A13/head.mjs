import * as T from 'three'
import {form,color,weave,smooth,bell} from '../D15/cloth.mjs'
import {moustache} from '../../moustache.mjs'
import {pivot} from '../../sculpt.mjs'

const {PI,sin,cos,min,max,abs,hypot}=Math,tau=2*PI
const caps=new WeakMap()
const rim=a=>1595+21*cos(a)-22*max(0,-cos(a))

function hat(actor){
 const d=actor.detail,n=[10,6,4,3][d],m=[10,6,4,3][d]
 const hat=form(actor,'A13_Czapka','Drelich • malina')
 const carmine=color('#bb233a'),thread=color('#fc6271'),cream=color('#fff2cd')
 const crown=(a,t,h=0)=>{
  const r=cos(PI*.5*t)**.68,y=sin(t*PI*.5)
  const fold=sin(t*PI)**1.43*(1.9*cos(6*a)+1.4*sin(11*a+3*t)+1.1*cos(16*t-.6))
  return [sin(a)*r*(96+h+fold),rim(a)+(1711+h-rim(a))*y,49+cos(a)*r*(120+h+fold)]
 }
 for(let k=0;k<6;k++){
  const phi=u=>tau*(k-.5+u)/6
  hat.panel(n,m,(u,v)=>crown(phi(u),v),(u,v)=>carmine.clone().multiplyScalar(.69+.37*sin(PI*u)**.43+.03*v),(u,v)=>[u*.64,v*.67])
  if(!d)for(const s of [-1,1])hat.panel(1,m,(u,v)=>crown(phi(0)+s*(.014+.009*u),v,.74),s>0?thread:carmine)
 }
 hat.panel(n*6,1,(u,v)=>crown(tau*u,0,1.4-16*v),color('#661a2a'))
 const point=(u,v,h=0)=>{
  const t=u*2-1,q=1-t*t
  return [t*(88-6*v+1.6*sin(v*PI)),1617-13*t*t-v*(8+14*t*t)+1.4*sin(v*PI)+h,84+79*q+v*(25+19*q+33*Math.sqrt(q))]
 }
 hat.panel(n*2,d?2:6,point,carmine)
 hat.panel(n*2,1,(u,v)=>point(u,1,-v*3.1),thread)
 hat.panel(n*2,2,(u,v)=>point(u,v,-3.1),color('#70182b'))
 for(const edge of [0,1])hat.panel(4,1,(u,v)=>point(edge,u,-v*3),carmine)
 if(!d)for(let k=0;k<5;k++)hat.panel(n*2,1,(u,v)=>point(u,.94-k*.054+.009*v,.52),thread)
 hat.panel(d?8:16,2,(u,v)=>[6*cos(tau*u)*(1-.68*v),1710+4*v,49+6*sin(tau*u)*(1-.68*v)],carmine)
 const emblem=(x,y,h)=>crown(x/144,2/PI*Math.asin((.61*y+48)/95),h)
 hat.panel(n*3,2,(u,v)=>emblem((5+10*v)*cos(.9+5.73*u),(5+10*v)*sin(.9+5.73*u),2.6),cream)
 hat.panel(7,1,(u,v)=>emblem(15+2*v*cos(tau*u),13+2*v*sin(tau*u),3),cream)
 const mesh=hat.finish()
 weave(mesh.material,'#ffffff',d,true);mesh.material.map.name='Jonasz • płótno'
}
function comb(actor){
 const hair=actor.rig.getObjectByName('Hair_skater')
 const free=hair.geometry,under=free.clone(),p=free.attributes.position,q=under.attributes.position,visible=new Uint8Array(p.count)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000-49
  const a=Math.atan2(x/95,z/120),r=hypot(x/95,z/120),base=rim(a)
  const low=smooth((1602-y)/81),turn=low*(1.6*cos(a*8+y*.13)+3.6*sin(.076*y+13*a))
  const width=min(1,(1.02+.063*low)/max(.04,r))
  const fit=min(width,(.83+.18*smooth((base-y+27)/49)+.11*low)/max(.04,r))
  const Y=y+low*(5+4*sin(9*a))
  p.setXYZ(i,(x*width+turn)*.001,Y*.001,(49+z*width+turn)*.001)
  q.setXYZ(i,(x*fit+turn)*.001,min(Y,base+16)*.001,(49+z*fit+turn)*.001)
  visible[i]=y<base+10
 }
 const idx=free.index.array,out=[]
 for(let i=0;i<idx.length;i+=3)if(visible[idx[i]]||visible[idx[i+1]]||visible[idx[i+2]])out.push(idx[i],idx[i+1],idx[i+2])
 under.setIndex(out)
 for(const g of [free,under]){g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()}
 caps.set(actor,{hair,under,free})
 actor.attachments.add({reset(){},update(){},dispose(){(hair.geometry===under?free:under).dispose();caps.delete(actor)}})
 wearCap(actor,true)
}
export function wearCap(actor,on){
 const {hair,under,free}=caps.get(actor)
 const g=on?under:free
 actor.diagnostics.triangles+=(g.index.count-hair.geometry.index.count)/3
 actor.diagnostics.hairTriangles=g.index.count/3
 hair.geometry=g;hair.boundingBox=hair.boundingSphere=null
}
function shades(actor){
 const d=actor.detail,n=[40,24,14,10][d]
 const optic=form(actor,'A13_Szkła','Szkło • espresso')
 const frame=form(actor,'A13_Oprawki','Acetat • szylkret')
 const amber=color('#49281c'),dark=color('#211818'),gold=color('#dcc4a1')
 for(const s of [-1,1]){
  const pt=(a,r,h)=>{
   const q=1/(abs(cos(a))**2.95+abs(sin(a))**2.95)**(1/2.95)
   const x=r*q*cos(a),y=r*q*sin(a)
   return [s*(35+26*x+1.9*y),1575+18*y+1.5*x,168-5*x-4.1*x*x+.65*y+h]
  }
  optic.panel(n,d?1:4,(u,v)=>pt(tau*u,v,.36*(1-v)),(u,v)=>color('#2f1e1a').multiplyScalar(1-.54*sin(tau*u)*v))
  frame.panel(n,d>1?1:d?4:8,(u,v)=>pt(tau*u,1.042+(d>1?.21*(v-.5):.107*cos(tau*v)),2.55*sin(tau*v)),
   (u,v)=>dark.clone().lerp(amber,.45+.37*cos(42*u+24*v)))
  frame.panel(5,1,(u,v)=>[s*(62+16*sin(1.46*u)),1584+6*v-12*u**3,162-118*u],dark)
  frame.panel(2,1,(u,v)=>[s*(58+12*u),1582+7*v,161-u],dark)
  if(d<2)frame.panel(1,1,(u,v)=>[s*(62+4*u),1584+1.7*v,162.6],gold)
 }
 frame.panel(8,1,(u,v)=>[21*(u-.5),1579+4.4*v+3*sin(PI*u),173.6+1.6*sin(PI*u)],dark)
 frame.finish({roughness:.27,metalness:.18})
 const lenses=optic.finish({roughness:.23,transparent:true,opacity:.92,depthWrite:false,metalness:.12})
 lenses.castShadow=false
}
// Follow the attached lip surface. Use the same strand tile as the hair,
// turning the fibres out from the philtrum on both sides of the face.
function groom(actor,moust){
 const g=moust.geometry,p=g.attributes.position
 const uv=new T.Float32BufferAttribute(new Float32Array(p.count*2),2)
 const bounds=new Map()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)
  const [lo,hi]=bounds.get(x)||[Infinity,-Infinity]
  bounds.set(x,[min(lo,y),max(hi,y)])
 }
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const [lo,hi]=bounds.get(x)
  const v=(y-lo)/max(.0001,hi-lo)
  const k=.29+.072*sin(x*2961)+.044*cos(x*1740)
  const s=Math.tanh(x*411)
  const crown=.00055*sin(PI*v)
  p.setXYZ(i,x,y+k*(y-.52*lo-.48*hi),z+crown)
  uv.setXY(i,.48+7.5*(x+.004*s*v),.24+.72*v)
 }
 g.setAttribute('uv',uv);g.computeVertexNormals();g.computeBoundingSphere()
 const hair=actor.rig.getObjectByName('Hair_skater')
 moust.material.map=hair.material.map
 moust.material.color.set('#62402c')
}
export function head(actor){
 const eye=pivot(actor.skeleton,'LeftEye');eye.x=0
 let skin
 actor.rig.traverse(m=>{
  if(m.material?.name==='Cera')skin=m
  if(m.material?.name==='Rzęsy'){
   m.material.transparent=true;m.material.opacity=.37;m.material.depthWrite=false;m.castShadow=false
  }
  if(m.material?.name==='Zęby')m.material.color.set('#dacbb9')
 })
 const {position:p,color:c}=skin.geometry.attributes
 if(c)for(let i=0;i<p.count;i++){
  const x=abs(p.getX(i))*1000,y=p.getY(i)*1000-eye.y*1000,z=p.getZ(i)*1000
  const light=.63*bell((x-29)/24)*bell((y+2)/20)*smooth((z-88)/42)
  for(let k=0;k<3;k++){
   const t=c.getComponent(i,k)
   c.setComponent(i,k,t+(1-t)*light)
  }
 }
 const moust=moustache({...actor.recipe,hairColor:'#593423'},skin,eye,67)
 if(moust){
  groom(actor,moust)
  moust.name='A13_Wąsy';moust.frustumCulled=false
  moust.morphTargetInfluences=skin.morphTargetInfluences
  actor.rig.add(moust);actor.diagnostics.draws++
  actor.diagnostics.triangles+=moust.geometry.index.count/3
 }
 comb(actor);hat(actor);shades(actor)
}
