import {Vector3,CatmullRomCurve3} from 'three'
import {form,color} from '../D15/cloth.mjs'
import {surfaceFit} from '../../surface-fit.mjs'

// Jeden obwód, bez drugiego luźnego panelu przy pachach. Pierwsze i ostatnie
// rzędy ramiączek współdzielą położenie i wagi z wycięciem topu.
export function camisole(a,{skin,top,neck}){
 const d=a.detail,N=[80,52,36,24][d],H=[21,13,9,6][d],K=[24,17,12,8][d]
 const find=surfaceFit(a,m=>m===skin,920,neck+26,115)
 const spine=a.skeleton.bones.findIndex(b=>b.name==='Spine2')
 const V=(...q)=>new Vector3(...q)
 const {sin,cos,abs,PI,max,min,exp}=Math
 const bell=x=>exp(-x*x)
 const at=(p,dir,r,space=3)=>{
  const hit=find(p,dir,r)
  if(hit)p=hit.point.addScaledVector(dir.clone().normalize(),space)
  return [...p.toArray(),hit?.weights??[[spine,1]]]
 }
 const line=(u,v)=>{
  const t=(u-.5)*2*PI,x=sin(t),z=cos(t),b=abs(x)
  const peak=bell((b-.694)/.35),f=max(0,z),back=max(0,-z)
  const high=1029+f*(8+55*peak)+back*(28+21*peak)
  const y=948+3*z+(high-948)*v,s=(y-950)/120
  const p=V((84+17*s)*x,y,37-22*s+(63+23*s+20*f*bell((y-1006)/39))*z)
  return at(p,V(x,0,z),35,5.5+(d>1?2:0)+1.2*bell((v-.14)/.04)+3.6*f*bell((y-1007)/25))
 }
 // Osłonięty środek przodu i tyłu nie przebija przez dzianinę podczas ruchu.
 const geo=skin.geometry,ix=geo.index.array,xyz=geo.attributes.position,kept=[]
 const covered=i=>Math.abs(xyz.getX(i))<.084&&xyz.getY(i)>.958&&xyz.getY(i)<1.027
 for(let j=0;j<ix.length;j+=3)if(!covered(ix[j])||!covered(ix[j+1])||!covered(ix[j+2]))kept.push(ix[j],ix[j+1],ix[j+2])
 const rings=Array.from({length:N},(_,i)=>Array.from({length:H+1},(_,j)=>line(i/N,j/H)))
 // Złagodzenie śladów po trójkątach ciała. Zostaw zapas na szew i oddech.
 for(let t=0;t<3;t++){
  const patches=rings.map((row,i)=>row.map((p,j)=>[0,2].map(k=>p[k]*.44+.14*(
   rings[(i+1)%N][j][k]+rings[(i+N-1)%N][j][k]+row[max(j-1,0)][k]+row[min(j+1,H)][k]))))
  patches.forEach((row,i)=>row.forEach(([x,z],j)=>{rings[i][j][0]=x;rings[i][j][2]=z}))
 }
 const point=(u,j)=>rings[(N+Math.round(u*N))%N][j]
 const bodice=form(a,'B04_baza','Dzianina')
 bodice.panel(N,H,(u,v)=>point(u,Math.round(v*H)),1,(u,v)=>[u,v*.76])
 const shell=bodice.finish()
 a.diagnostics.triangles-=top.geometry.index.count/3
 a.diagnostics.draws--
 top.geometry.dispose();top.geometry=shell.geometry
 shell.removeFromParent();shell.material.dispose()
 const edge=form(a,'B04_Ramiączka','Lamówka'),ivory=color(0xfffaf1)
 for(const j of [0,H]){
  edge.panel(N,4,(u,v)=>{
   const [x,y,z,w]=point(u,j),t=(u-.5)*2*PI,r=1.1+1.35*sin(PI*v)
   return [x+r*sin(t),y+(v-.5)*4.6,z+r*cos(t),w]
  },(u,v)=>ivory.clone().multiplyScalar(.82+.18*sin(PI*v)))
 }
 for(const sign of [-1,1]){
  const front=point(.5+sign*.125,H),back=point(.5+sign*.375,H)
  const path=new CatmullRomCurve3([V(...front.slice(0,3)),V(sign*72,1103,65),V(sign*78,1142,42),
   V(sign*79,1159,11),V(sign*77,1144,-32),V(sign*72,1104,-52),V(...back.slice(0,3))])
  edge.panel(K,4,(u,v)=>{
   const q=path.getPointAt(u),f=cos(PI*u)
   q.x+=(v-.5)*13
   if(u===0||u===1)return [q.x,q.y-2,q.z+(u===0?2:-2),(u===0?front:back)[3]]
   return at(q,V(.12*sign,sin(PI*u),f),23,3.8)
  },(u,v)=>ivory.clone().multiplyScalar(v===0||v===1?.83:1))
 }
 edge.finish()
 geo.setIndex(kept);a.diagnostics.triangles-=(ix.length-kept.length)/3
}

