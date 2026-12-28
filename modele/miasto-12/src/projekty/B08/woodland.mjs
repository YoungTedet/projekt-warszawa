import {BufferAttribute} from 'three'
import {map} from '../A11/textile.mjs'
import {smooth} from '../D15/cloth.mjs'
const {abs,atan2,round,sin,cos,floor,PI}=Math,tau=2*PI

// Each trouser leg gets a full circumference. At the fly they blend into
// a single seat. Split vertices only at the wrapped edge on the back.
export function legUV(g){
 const p=g.attributes.position,U=[],dup=new Map(),order=[],ids=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const ctr=(.174-.113*y)*(1-smooth((y-.615)/.129))
  U.push(atan2(x-Math.sign(x)*ctr,z-.016)/tau)
 }
 const uv=[]
 for(let k=0;k<g.index.count;k+=3){
  const u0=U[g.index.getX(k)]
  for(let j=k;j<k+3;j++){
   const i=g.index.getX(j),turn=round(u0-U[i]),key=i+p.count*turn
   if(!dup.has(key)){
    dup.set(key,order.length);order.push(i)
    const x=p.getX(i),y=p.getY(i)
    uv.push(U[i]+turn+.19*Math.sign(x)*(1-smooth((y-.60)/.131)),.4-y/.63)
   }
   ids.push(dup.get(key))
  }
 }
 for(const [name,src] of Object.entries(g.attributes)){
  if(name==='uv')continue
  const attr=new BufferAttribute(new src.array.constructor(order.length*src.itemSize),src.itemSize,src.normalized)
  order.forEach((v,i)=>attr.copyAt(i,src,v))
  g.setAttribute(name,attr)
 }
 g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));g.setIndex(ids)
}

// Periodic value noise in dye space. Different screens overlap, leaving
// crisp edges between the sage, wood, lichen and charcoal dyes.
export function woodland(detail){
 const n=[512,256,128,64][detail],ink=new Uint8Array(4*n*n),plain=new Uint8Array(ink.length)
 let seed=208034
 const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)-.5
 const hash=Float32Array.from({length:65536},random)
 function noise(x,y,w,h,offset){
  x=(x+4)*w;y=(y+4)*h
  const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j)
  const a=i%w,b=(i+1)%w,c=(j%h)*256+offset,d=((j+1)%h)*256+offset
  return (hash[a+c]*(1-u)+hash[b+c]*u)*(1-v)+(hash[a+d]*(1-u)+hash[b+d]*u)*v
 }
 const slate=[49,49,45],green=[110,111,85],wood=[83,77,64],lichen=[170,166,139],plainDye=[106,105,87]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n,k=4*(j*n+i)
  const u=x+.048*noise(x,y,7,9,0)+.022*noise(x,y,17,28,6)
  const v=y+.057*noise(x,y,6,9,5)+.013*noise(x,y,28,32,12)
  const stain=(a,b,k)=>noise(u,v,a,b,k)+.44*noise(u,v,a*2,b*2,k+31)+.17*noise(u,v,a*5,b*5,k+17)+.057*noise(x,y,91,113,k+44)
  const rgb=stain(7,15,24)>.213?slate:stain(6,10,9)>.144?lichen:stain(5,9,62)>.014?wood:green
  const grain=1+.088*random()+.036*noise(x,y,23,15,18)+(!detail?.034*cos(128*tau*(x+y)):.015*sin(31*tau*x))
  for(let c=0;c<3;c++){
   ink[k+c]=round(rgb[c]*grain);plain[k+c]=round(plainDye[c]*grain)
  }
  ink[k+3]=plain[k+3]=255
 }
 return [map(ink,n,'B08 • leśne moro'),map(plain,n,'B08 • oliwkowy diagonal')]
}
