import {form,project,weave,color} from '../D15/cloth.mjs'
const fits=new WeakMap()
const {PI,sin,cos,abs}=Math,tau=2*PI

// The two fits share topology and tools. The belt lies on the outermost
// garment. Rigid items are constructed in a frame sampled at each belt loop.
export function toolbelt(actor,jacket,shirt){
 const d=actor.detail,model=form(actor,'C04_Pas','Pas • narzędzia')
 const leather=color('#684024'),honey=color('#9b6039'),dark=color('#271f1a'),metal=color('#b8aca0')
 const probes=[jacket,shirt].map(m=>project(m.geometry,'y',q=>abs(q.x)<232))
 const bare=[]
 const waist=a=>1034-10*cos(a)-4*sin(2*a)
 const surface=(k,a,y,r)=>probes[k](0,y,16,sin(a),0,cos(a),r)
 function panel(n,m,fn,tint){
  model.panel(n,m,(u,v)=>{
   const p=fn(0,u,v),q=fn(1,u,v)
   bare.push(q[0]*.001,q[1]*.001,q[2]*.001)
   return p
  },tint,(u,v)=>[u*.37,v*.26])
 }
 const n=[72,42,24,16][d]
 panel(n,d?3:6,(k,u,v)=>surface(k,tau*u,waist(tau*u)+50*(v-.5),11+2*sin(PI*v)),(u,v)=>leather.clone().multiplyScalar(.7+.4*sin(PI*v)))
 for(const s of [-1,1]){
  panel(n,1,(k,u,v)=>surface(k,tau*u,waist(tau*u)+25*s,11-16*v),dark)
  if(d<2)panel(n,1,(k,u,v)=>surface(k,tau*u,waist(tau*u)+(20+v)*s,14),honey)
 }
 function frame(a){
  const anchors=[0,1].map(k=>surface(k,a,waist(a),13))
  function point(k,x,y,z){
   const [X,Y,Z,skin]=anchors[k]
   return [X+x*cos(a)+z*sin(a),Y+y,Z+z*cos(a)-x*sin(a),skin]
  }
  function box(x,y,z,w,h,b,tint){
   const round=(u,v)=>{
    const angle=tau*u+PI*.25,q=(cos(angle)**6+sin(angle)**6)**(-1/6)
    return [w*.5*cos(angle)*q,h*.5*sin(angle)*q]
   }
   const sides=d>1?4:12
   panel(sides,1,(k,u,v)=>{
    const [dx,dy]=round(u,v)
    return point(k,x+dx,y+dy,z+b*(v-.5))
   },(u,v)=>tint.clone().multiplyScalar(.53+.33*v))
   for(const s of [-1,1])panel(sides,1,(k,u,v)=>{
    const [dx,dy]=round(u,v)
    return point(k,x+dx*v,y+dy*v,z+s*b*.5)
   },tint)
  }
  function disk(x,y,z,r,tint){
   panel(d?8:18,2,(k,u,v)=>point(k,x+r*v*cos(tau*u),y+r*v*sin(tau*u),z+1.6*(1-v)),tint)
  }
  return {point,box,disk}
 }
 const clasp=frame(0)
 clasp.box(0,0,4,73,55,7,metal);clasp.box(0,0,9,62,43,5,dark)
 clasp.box(1,0,12,56,35,3,leather);clasp.box(21,0,16,30,6,4,metal)
 for(const a of [-.42,.42,-1.28,1.28,2.7,-2.7])frame(a).box(0,0,2,18,59,12,honey)
 for(const a of [-.93,.91]){
  const {point,box,disk}=frame(a)
  box(0,-42,6,111,135,13,leather)
  panel(d?6:14,d?4:9,(k,u,v)=>point(k,104*(u-.5),-114+86*v-5*sin(u*PI),7+(24+20*v)*sin(PI*u)**.52+2*sin(13*u+v)),(u,v)=>honey.clone().multiplyScalar(.57+.51*sin(PI*v)**.36))
  box(0,-31,30,98,11,45,leather)
  for(const s of [-1,1])disk(39*s,-31,54,4.7,metal)
  if(a<0){
   box(0,-52,60,67,65,31,dark)
   disk(0,-52,77,29,color('#d6a037'));disk(0,-52,79,20,dark)
   disk(0,-52,81,12,color('#e7c471'))
   box(30,-82,66,21,9,20,metal)
   if(d<2)for(let i=0;i<5;i++)box(0,-61+i*4,84,i%2?10:17,1.8,1,dark)
  }else{
   // A folded wooden rule, an awl and two insulated drivers.
   box(22,4,28,21,95,11,color('#d7bb79'))
   if(d<2)for(let i=0;i<11;i++)box(15,1+4*i,34,i%5?5:12,1,1,dark)
   for(let j=0;j<2;j++){
    const x=-29+24*j
    box(x,-7,31,6,46,6,metal)
    box(x,41-j*11,31,17,65,17,dark)
    box(x,44-j*11,31,19,49,19,j?color('#b4472e'):color('#ba812c'))
    box(x,20-j*11,31,20,8,20,dark)
   }
  }
 }
 const mesh=model.finish()
 weave(mesh.material,'#ffffff',d)
 const p=mesh.geometry.attributes.position
 fits.set(actor,{mesh,on:p.array.slice(),off:Float32Array.from(bare),worn:true})
}
export function fitTools(actor,worn){
 const fit=fits.get(actor)
 if(!fit||worn===fit.worn)return
 const g=fit.mesh.geometry
 g.attributes.position.array.set(worn?fit.on:fit.off)
 g.attributes.position.needsUpdate=true
 g.computeVertexNormals();g.computeBoundingSphere()
 fit.worn=worn
}
