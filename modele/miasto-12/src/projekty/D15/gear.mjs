import * as T from 'three'
import {form,smooth,color,weave} from './cloth.mjs'
const {abs,sin,cos,min,max,PI}=Math,tau=2*PI
const fitted=new WeakMap()
const rim=a=>1674+17*cos(a)-22*max(0,-cos(a))
function cap(actor){
 const hat=form(actor,'D15_Czapka','Kolarska • Zalew')
 const d=actor.detail,n=[12,7,5,4][d],m=[12,6,4,3][d]
 function crown(a,v,h=0){
  const u=v*PI*.5,c=cos(u)**.68,s=sin(u),f=cos(a)
  const tuck=sin(v*PI)**1.35*(2*cos(6*a)+1.2*sin(11*a+3*v))+
   sin(v*PI)*max(0,1-f)*(2.2*sin(5*a+11*v)+1.5*cos(17*v-.9))
  const y=rim(a)
  return [sin(a)*c*(93+h+tuck),y+(1795-y)*s+s*(h+tuck),47+c*f*(116+h+tuck)+7*f*(1-v)]
 }
 for(let k=0;k<6;k++){
  const at=(u,v)=>tau*(k-.5+u)/6
  hat.panel(n,m,(u,v)=>crown(at(u,v),v),(u,v)=>.82+.21*sin(PI*u)**.39+.05*v,(u,v)=>[u*.53,v*.66])
  if(d<2)for(const dir of [-1,1])hat.panel(1,m,(u,v)=>crown(at(0,v)+dir*(.018+.009*u),v,.82),dir<0?.65:1.39)
 }
 hat.panel(n*6,2,(u,v)=>crown(tau*u,0,1.1).map((a,i)=>i===1?a-2+6*v:a),(_,v)=>v===.5?.92:.67)
 hat.panel(n*6,1,(u,v)=>crown(tau*u,0,1-18*v).map((a,i)=>i===1?a-2:a),.44)
 const peak=(u,v,h=0)=>{
  const t=2*u-1,q=1-t*t
  return [t*(85+2*sin(PI*v)-2*v),1692-11*t*t-v*(16+3*t*t)+1.6*sin(PI*v)+h,85+80*q+v*(13+25*q+22*Math.sqrt(max(0,q)))]
 }
 hat.panel(n*2,d?3:6,peak,.95)
 hat.panel(n*2,1,(u,v)=>peak(u,1,-v*2.7),.67)
 hat.panel(n*2,2,(u,v)=>peak(u,v,-2.7),.5)
 for(const edge of [0,1])hat.panel(3,1,(u,v)=>peak(edge,u,-v*2.7),.55)
 if(!d)for(let k=0;k<4;k++)hat.panel(n*2,1,(u,v)=>peak(u,.94-k*.075+v*.011,.42),1.42)
 // A small embroidered sunrise above the brow.
 for(let i=-3;i<=3;i++)hat.panel(d?1:2,d?3:5,(u,v)=>{
  const a=(i*.081+(u-.5)*.045)*(.93+.15*v)
  return crown(a,.257+(.176-.011*i*i)*v,1.1)
 },(u,v)=>color('#e8d8ae').multiplyScalar(u===.5?1.12:.87))
 hat.panel(d?10:17,2,(u,v)=>[7*cos(tau*u)*(1-.59*v),1794+4*v,47+7*sin(tau*u)*(1-.59*v)],.75)
 const mHat=hat.finish()
 // Tinted monochrome weave leaves the cream embroidery unchanged.
 const c=color('#276676'),p=mHat.geometry.attributes.color
 for(let i=0;i<p.count;i++)if(p.getX(i)===p.getY(i))p.setXYZ(i,p.getX(i)*c.r,p.getY(i)*c.g,p.getZ(i)*c.b)
 weave(mHat.material,'#ffffff',d)
}
function shades(actor){
 const d=actor.detail,frame=form(actor,'D15_Okulary','Szkła • bursztyn')
 const n=[40,24,16,12][d],rim=color('#211b18'),amber=color('#644332')
 function wire(points,w,tint){
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const N=points.length-1,path=line.getSpacedPoints(N),axes=line.computeFrenetFrames(N,false)
  frame.panel(N,d?4:6,(u,v)=>{
   const i=Math.round(u*N),r=path[i].clone().addScaledVector(axes.normals[i],cos(tau*v)*w).addScaledVector(axes.binormals[i],sin(tau*v)*w)
   return r.toArray()
  },tint)
 }
 const shade=(u,v)=>{
  const x=v*cos(tau*u),y=v*sin(tau*u)
  return color(y>.55?'#35414a':y>.29-.29*x?'#1f282e':y>-.55?'#0c1012':'#172127')
 }
 for(const s of [-1,1]){
  const at=(a,k=1,h=0)=>{
   const y=sin(a)*k,x=37+30.5*cos(a)*k*(1+.14*y)+1.4*y
   return [s*x,1715+24.8*y+1.6*cos(a)*k,183-19.8*(x/68)**2-4*y+2.7*(1-k*k)+h]
  }
  frame.panel(n,[7,4,3,2][d],(u,v)=>at(u*tau,v),shade)
  frame.panel(n,d?3:6,(u,v)=>at(tau*u,1+.083*cos(v*tau),2.6*sin(v*tau)),(u,v)=>sin(137*u+8*v)>.55?amber:rim)
  wire([[s*66,1725,162],[s*79,1719,138],[s*92,1705,99],[s*96,1689,64],[s*94,1676,43],[s*85,1657,21]],3.5,(u,v)=>sin(63*u+2*v)>.45?amber:rim)
  if(d<2){
   wire([[s*68,1724,164],[s*75,1722,154]],3.9,color('#948363'))
   frame.panel(5,1,(u,v)=>at(.98+.71*u,.77+.042*v,.58),color('#57646a'))
  }
 }
 wire([[-10,1723,182],[-6,1726,183],[0,1727,184],[6,1726,183],[10,1723,182]],2.75,rim)
 const mesh=frame.finish({metalness:.25,roughness:.21})
 return mesh
}
export function headwear(actor){
 const m=actor.rig.getObjectByName('Hair_pony'),g=m.geometry
 const {position:p,skinWeight:w}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  // Lower the tie to the nape, preserve volume and cant the ponytail
  // over the right shoulder. A soft V across the tips breaks the outline.
  const tail=smooth((-.042-z)/.072)
  if(!tail)continue
  const t=min(1,max(0,(1.753-y)/.397))
  const turn=smooth(t/.63)
  const strand=sin(x*78+z*38+6*t)
  const bend=sin(10*t+.36+z*5)
  const X=x*1.17-.071*turn+.014*bend+.005*strand
  const Y=1.647+.64*(y-1.753)+.008*strand+.004*sin(151*x+93*z)*turn
  const Z=z-.011-.023*turn+.011*sin(10*t+.28+24*x)-.005*strand
  p.setXYZ(i,x+(X-x)*tail,y+(Y-y)*tail,z+(Z-z)*tail)
  // Keep the tip from folding back through the center of the ponytail
  // as the rider leans forward. The original bending morphs remain live.
  const neck=.18*turn,back=.31*smooth((t-.23)/.77)
  w.setXYZW(i,(1-tail)*w.getX(i)+tail*(1-neck-back),
   (1-tail)*w.getY(i)+tail*neck,(1-tail)*w.getZ(i)+tail*back,(1-tail)*w.getW(i))
 }
 const full=p.array.slice()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const a=Math.atan2(x/.093,(z-.047)/.116),edge=rim(a)*.001
  const tuck=smooth((y-edge+.025)/.045)*smooth((z+.139)/.083)
  const temple=smooth((Math.abs(x)-.046)/.018)*smooth((z-.026)/.022)*smooth((1.686-y)/.038)
  p.setXYZ(i,x*(1-.15*tuck-.108*temple),y-.03*tuck,.047+(z-.047)*(1-.18*tuck-.16*temple))
 }
 const trimmed=p.array.slice()
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 cap(actor)
 const glasses=shades(actor),q=glasses.geometry.attributes.position
 const onCap=q.array.slice()
 for(let i=0;i<q.count;i++){
  const x=q.getX(i),y=q.getY(i),z=q.getZ(i),t=smooth((.165-z)/.11)
  q.setXYZ(i,x*(.923-.055*t),y-.061+.032*t,z-.013+.007*t)
 }
 const onFace=q.array.slice()
 q.copyArray(onCap)
 fitted.set(actor,{m,glasses,onCap,onFace,trimmed,full,up:true})
}
export function moveGear(actor,up){
 const state=fitted.get(actor)
 if(!state||state.up===up)return
 state.up=up
 const {m,glasses,onCap,onFace,trimmed,full}=state
 for(const [mesh,positions] of [[m,up?trimmed:full],[glasses,up?onCap:onFace]]){
  const g=mesh.geometry
  g.attributes.position.copyArray(positions);g.attributes.position.needsUpdate=true
  g.computeVertexNormals()
  g.computeBoundingBox();g.computeBoundingSphere()
  mesh.boundingBox=mesh.boundingSphere=null
 }
}
