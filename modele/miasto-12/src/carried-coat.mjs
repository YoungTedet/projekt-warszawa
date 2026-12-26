import * as T from 'three'
import {makeCarry} from './carry.mjs'

const {sin,cos,PI,max,min}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const tau=2*PI

// Folded leather coat suspended from its collar. Work in the same hand
// frame and use the same leg clearance envelope as the handbags.
export function mountCoat(actor){
 const l=actor.detail,group=new T.Group(),pos=[],col=[],ix=[],uv=[]
 const garment=new T.Color('#2b1c1b'),lining=new T.Color('#221920'),piping=new T.Color('#623e32')
 const main=[26,14,9,7][l],across=[34,16,10,7][l]
 function panel(n,m,fn,tint){
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const k=pos.length/3,[x,y,z,shade]=fn(i/n,j/m)
   pos.push(x,y,z);uv.push((x+.73*z)*11,y*11);col.push(tint.r*shade,tint.g*shade,tint.b*shade)
   if(i&&j){const q=k-n-2;ix.push(q,q+1,k,q,k,k-1)}
  }
 }
 function cloth(u,t){
  const a=u*tau+.49*t+.17*sin(5*t)
  const open=smooth(t*3.1),f=cos(a),s=sin(a)
  const fold=sin(6*a+1.6*t+.26*sin(t*9+a))+.48*cos(13*a-1.6*t)
  const length=.632+.013*sin(2*a+.68)+.021*s+.003*fold
  const shoulder=smooth(t*8)*(1-smooth(t*3))
  const hem=smooth((t-.85)/.15)
  const spread=.019+.098*open+.045*t+.019*shoulder-.019*hem
  const pinch=.016+.055*open+.011*sin(3.4*t)+.019*shoulder-.008*hem
  const x=s*spread+.011*fold*open-.021*t+.009*sin(t*6)*open
  const y=.021-length*t+.006*cos(a*3+3*t)*open+.006*hem
  const z=f*(pinch+.015*fold*open)-.009*s+.004*sin(4*t+3*a)+.011*open*sin(t*5+.9)+.005*shoulder*cos(7*a-19*t)
  return [x,y,z,.82+.21*fold+.16*open-.18*smooth((t-.97)*36)]
 }
 panel(across,main,cloth,garment)
 // Folded-back facing, inside edge and sleeve cuff.
 panel(l?3:7,main,(u,t)=>{
  const w=.026+.092*smooth(t*4)
  const [x,y,z]=cloth(.078+u*w*.8-.076*t,t)
  return [x+.009*sin(u*PI)*t,y-.013*t,z+.012*sin(PI*u)*smooth(t*7)+.002,.96-.38*u]
 },lining)
 panel([14,8,6,4][l],[17,9,5,4][l],(u,t)=>{
  const a=tau*u,r=.015+.03*smooth(t*4)+.003*cos(4*a+t*7)
  const x=-.111*sin(t*2.2)+r*sin(a)+.004*sin(19*t)
  return [x,-.006-.566*t+.012*sin(a)*t,.008+.038*smooth(t*3.5)+r*cos(a),.9+.15*sin(3*a)+.08*cos(11*t)]
 },garment)
 if(l<2){
  for(const edge of [0,1])panel(1,main,(u,t)=>{
   const [x,y,z]=cloth(.078+edge*(.026+.092*smooth(t*4))*.8-.076*t,t)
   return [x+.0018*u,y-.013*t,z+.0032,.87]
  },piping)
  panel(across,1,(u,t)=>{
   const [x,y,z]=cloth(u,1)
   return [x*(1-.18*t),y,z*(1-.22*t),.8]
  },lining)
  panel(14,3,(u,t)=>[-.097+.01*t+.048*sin(tau*u),-.536-.047*t+.013*sin(tau*u),.046+.048*cos(tau*u),1-.26*sin(PI*t)],lining)
  // Rolled lower edge follows the low points of the hanging panels.
  panel(across,3,(u,t)=>{
   const [x,y,z,shade]=cloth(u,.974+.026*t)
   return [x*1.012,y,z*1.02,shade*(.77+.2*sin(t*PI))]
  },garment)
  // A lapel folded away from the centre opening.
  panel(l?3:6,l?6:12,(u,t)=>{
   const w=.34*sin(t*PI)**.63*(.65+.35*t)
   const [x,y,z,shade]=cloth(.078+u*w*.34-.029*t,.04+t*.43)
   return [x+.022*w*u,y-.041*u*w,z+.006+.011*sin(u*PI)*sin(t*PI),shade*(.72+.41*u)]
  },garment)
  if(!l){
   const brass=new T.Color('#b08d61')
   for(const at of [.36,.49,.63,.77,.91]){
    const [x,y,z]=cloth(.13-.076*at,at)
    panel(9,2,(u,t)=>[x+.006*t*sin(tau*u),y+.006*t*cos(tau*u),z+.016-.002*t,.5+.52*t],brass)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,data] of [['position',pos],['color',col],['uv',uv]])g.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3))
 g.setIndex(ix);g.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({name:'Płaszcz • gorzka czekolada',vertexColors:true,side:T.DoubleSide,roughness:.48})
 if(l<2){
  // Pebbled leather. A small repeated height field keeps it inexpensive.
  const n=96,data=new Uint8Array(n*n)
  let seed=2981
  for(let i=0;i<data.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   data[i]=70+(seed>>>25)
  }
  const map=new T.DataTexture(data,n,n,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
  map.needsUpdate=true;mat.bumpMap=map;mat.bumpScale=.00057
  mat.addEventListener('dispose',()=>map.dispose())
 }
 const coat=new T.Mesh(g,mat)
 coat.castShadow=coat.receiveShadow=true;coat.name='A09_Plaszcz'
 group.name='Płaszcz w dłoni';group.add(coat)
 actor.root.add(group)
 const grip=makeCarry(actor,group,{hand:'right',width:.32,height:.634,depth:.174,drop:.02})
 const handle={
  enabled:true,group,reset:grip.reset,
  update(t,mode){
   if(!handle.enabled){group.visible=false;return}
   grip.update(t,mode)
   const sway=mode==='pose'?0:sin(2*PI*t/(actor.clips[mode==='run'?2:1]?.duration||1))
   group.rotation.z-=.027
   group.rotation.x+=.014*sway
   group.updateMatrixWorld(true)
  },dispose(){group.removeFromParent();mat.dispose();g.dispose()}
 }
 actor.coat=handle;actor.attachments.add(handle)
}

