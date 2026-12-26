import * as T from 'three'
import {pivot} from '../../sculpt.mjs'

const {sin,cos,abs,min,max,PI,floor}=Math,tau=PI*2
const fract=x=>x-floor(x)
const coal=[27,33,42],wool=[77,77,81],poppy=[148,40,44],spruce=[41,104,101],edge=[107,108,103]
const checked=[128,115,98],sky=[67,86,99],oat=[158,150,129],brown=[61,52,48]
function jacquard(u,v){
 const x=u-.5
 if(v>.44&&v<.669){
  const y=abs(v-.5545)
  if(y>.106)return coal
  if(y>.081)return poppy
  if(y>.074)return edge
  const p=fract(x*7+.5),q=abs(p-.5)
  if(q>.465)return coal
  if(q<.091&&y<.059||q<.327&&y>.044&&y<.061||q>.21&&q<.33&&y>.023&&y<.059)return coal
  return wool
 }
 if(v>.84){
  if(v<.857||v>.969)return coal
  const a=abs(fract(x*6)-.5)
  if(abs(a-8*abs(v-.913))<.099||a<.11&&abs(v-.913)<.016)return poppy
  return wool
 }
 if(v>.672){
  const a=fract(x*5+.5)
  if(abs(a-.5)*.24+abs(v-.758)<.061)return poppy
  if(abs(a-.5)*.24+abs(v-.758)<.079)return edge
  if(min(a,1-a)*.22+abs(v-.758)<.06)return spruce
  return wool
 }
 const a=abs(fract(2.5*x)-.5)
 const y=.281+.38*a
 if(abs(v-y)<.018)return spruce
 if(v>.292&&v<.435){
  const k=abs(fract(2.5*x)-.5)
  if(k<.033&&v>.339||k>.064&&k<.095&&v>.353)return poppy
  if(abs(v-y-.048)<.012||abs(v-y-.093)<.011)return poppy
 }
 const p=abs(fract(3*x)-.5)
 if(p*.35+abs(v-.158)<.055)return poppy
 if(abs(p*.35+abs(v-.158)-.078)<.016)return spruce
 return wool
}
function plaid(u,v){
 const x=abs(fract(4*u)-.5),y=abs(fract(4*v)-.5),a=min(x,y)
 if(max(x,y)<.099||abs(a-.13)<.015)return coal
 if(a<.086)return sky
 if(abs(x-.32)<.023||abs(y-.32)<.023)return brown
 if(abs(x-.27)<.029||abs(y-.27)<.029)return checked
 return oat
}
export function fabric(detail,knit){
 const size=knit?[1024,512,256,128][detail]:[512,256,128,128][detail]
 const data=new Uint8Array(size*size*4)
 let seed=29
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)-.5
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=4*(y*size+x),u=x/size,v=y/size
  const vx=fract(u*144)-.5,t=fract(v*126-.71*abs(vx))
  const pattern=knit?jacquard(fract(u-(fract(u*144)-.5)*.0039),v-(fract(v*126)-.5)*.0053):plaid(u,v)
  const slub=sin(237*u+11*sin(v*64))+sin(621*v+.6*cos(24*u))
  const k=knit?1+.13*cos(tau*t)+.06*sin(448*u)+.04*slub+.53*rand()+.17*rand():1+.048*slub+.16*rand()
  for(let j=0;j<3;j++)data[i+j]=min(255,max(0,k*pattern[j]+2*rand()))
  data[i+3]=255
 }
 const m=new T.DataTexture(data,size,size)
 m.name=knit?'Roch • żakard z rombami':'Roch • krata w kolorze lnu'
 m.colorSpace=T.SRGBColorSpace;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter
 m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;m.generateMipmaps=true;m.needsUpdate=true
 return m
}

// Wrap two complete repeats around the body. Arms have one repeat around
// the biceps, with the transverse motif running perpendicular to each sleeve.
export function garmentUV(mesh,knit){
 const sk=mesh.skeleton,g=mesh.geometry
 const {position:p,skinIndex,skinWeight}=g.attributes,ix=g.index.array
 const ids=[],idx=[],uv=[],known=new Map()
 const a=pivot(sk,'LeftArm'),b=pivot(sk,'LeftForeArm'),c=pivot(sk,'LeftHand')
 const ab=b.clone().sub(a).normalize(),bc=c.clone().sub(b).normalize()
 const length=b.distanceTo(a),forward=ab.clone().add(bc).normalize()
 const out=new T.Vector3(-forward.y,forward.x,0).normalize(),f=forward.clone().cross(out)
 const isArm=sk.bones.map(b=>/Arm|Hand/.test(b.name))
 const coords=Array.from({length:p.count},(_,i)=>{
  let w=0
  for(let j=0;j<4;j++)if(isArm[skinIndex.getComponent(i,j)])w+=skinWeight.getComponent(i,j)
  const v=new T.Vector3().fromBufferAttribute(p,i)
  const angle=Math.atan2(v.x/.204,(v.z-.019)/.159)
  const torso=[.5+angle/PI,(1.458-v.y)/.610]
  v.x=abs(v.x);v.sub(b)
  const t=v.dot(forward)/ab.dot(forward)
  v.addScaledVector(t>=0?bc:ab,-t)
  const sleeve=[.5+Math.atan2(v.dot(f),v.dot(out))/tau,.013+abs((t+length+.008)/.532)]
  return {w,torso,sleeve}
 })
 for(let j=0;j<ix.length;j+=3){
  const face=[ix[j],ix[j+1],ix[j+2]]
  const arm=face.reduce((w,i)=>w+coords[i].w,0)>1.37
  const chart=arm?'sleeve':'torso',period=arm?1:2
  const u=face.map(i=>coords[i][chart][0])
  const cut=max(...u)-min(...u)>period*.5
  for(const i of face){
   const [u,v]=coords[i][chart]
   const seam=cut&&u<.5
   const key=i+((arm?2:0)+(seam?1:0))*p.count
   if(!known.has(key)){
    known.set(key,ids.length);ids.push(i)
    uv.push((u+(seam?period:0))*(knit?1:arm?1:2),v*(knit?1:2))
   }
   idx.push(known.get(key))
  }
 }
 for(const [key,a] of Object.entries(g.attributes)){
  if(key==='uv')continue
  const attr=new T.BufferAttribute(new a.array.constructor(ids.length*a.itemSize),a.itemSize,a.normalized)
  ids.forEach((v,i)=>attr.copyAt(i,a,v))
  g.setAttribute(key,attr)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
}
