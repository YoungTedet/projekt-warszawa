import * as T from 'three'
import {form,smooth,bell} from '../D15/cloth.mjs'
const {abs,min,max,sin,cos,PI}=Math,tau=2*PI
const fittings=new WeakMap()

// One continuous cross section from the sweatband around the edge of the
// brim, up the folded band and over the pinched crown. All lengths are mm.
function section(a){
 const s=sin(a),f=cos(a),axis=1620+10*f-8*s+1.6*sin(3*a-.2)
 const radius=97+1.8*cos(3*a+.9)+1.2*sin(5*a)
 const pinch=bell((a+.39)/.106),returnFold=bell((a+.29)/.075)
 const tip=bell((a-.81)/.16),lift=bell((a-.96)/.18)
 const roll=-6.4*pinch+3.1*returnFold-4.1*tip+4.4*lift
 const depth=52-22*f-2.8*cos(2*a+.55)-1.9*sin(4*a+.24)
 const spread=31+4*sin(3*a)+2*cos(5*a)-4*s
 const chatter=1.1*sin(17*a)+.46*cos(23*a+1.2)+.32*sin(31*a-.28)
 function point(r,y,shift=0){
  return [s*r+shift,y,40+f*(1.265*r+.12*shift)]
 }
 function brim(t,dr=0,dy=0){
  const fold=t*t*(roll+.53*chatter)
  const r=radius+spread*t+fold*.75-2.1*sin(PI*t)+dr
  const y=axis-depth*t+fold+(.9-2.8*f)*sin(PI*t)+dy
  return point(r,y)
 }
 function band(t,dr=0){
  const crease=1.34*sin(3*a+1.1)+.72*sin(7*a)
  const r=radius-3.1*t+1.4*sin(PI*t)+dr
  return point(r,axis+(16.3+crease)*t)
 }
 function crown(t){
  // A soft ridge leans to the wearer's left. Its two sides are pinched
  // inward, with a shallower crease interrupted just above the hatband.
  const [,y0]=band(1)
  const bend=sin(.5*PI*t),middle=sin(PI*t)
  const pinch=9.7*bell((a-.42)/.4)+7.4*bell((a+1.05)/.32)+5.5*bell(sin((a-2.5)*.5)/.26)
  const seam=sin(4*a+1.5*t)*2.6+sin(7*a-1.6*t)*1.1
  const r=(radius-3.1)*(1-.19*t-.28*t*t)+middle*(seam-pinch)
  const y=y0+(1700-y0+11*s+3.7*sin(3*a-.7)-.9*f)*bend+2.6*middle
  return point(r,y,15*t*t)
 }
 function top(t){
  const [x,y,z]=crown(1),fold=sin(t*PI)
  const peak=1714+10*s-4*f+2.6*sin(3*a+.8)
  const h=y+(peak-y)*sin(PI*t*.84)-16.5*t**3+3.3*fold*cos(4*a+1.2)
  return [x*(1-t)+t*19,h*(1-smooth((t-.53)/.47))+1698*smooth((t-.53)/.47),z*(1-t)+42*t]
 }
 return {brim,band,crown,top}
}

// The upper side and the shaded underside share a millimetre-scale felt
// grain. The scattered fibres wrap at both boundaries, even in mip levels.
function felt(mat,d){
 const size=[512,256,128,64][d],pixels=new Uint8ClampedArray(size*size*4)
 let seed=812
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=tau*x/size,v=tau*y/size
  const cloud=5.5*sin(2*u+sin(4*v))+3.3*sin(6*v+sin(5*u))+3*cos(13*u+2*sin(9*v))
  const speck=(rand()+rand()-1)*(d?39:73)+4*sin(15*u+3*cos(13*v))
  const i=4*(y*size+x),k=207+cloud+speck
  pixels[i]=k;pixels[i+1]=k;pixels[i+2]=k;pixels[i+3]=255
 }
 for(let i=0;i<size*size*.071;i++){
  const x=rand()*size,y=rand()*size,theta=tau*rand()
  const length=(2+rand()*8)*(d?.63:1),light=rand()>.42?39:-52
  for(let j=0;j<=length;j++){
   const arc=theta+j*.043
   const dx=Math.round(x+j*cos(arc))&(size-1),dy=Math.round(y+j*sin(arc))&(size-1)
   const k=4*(dy*size+dx),s=light*sin(PI*j/length)
   for(let c=0;c<3;c++)pixels[k+c]+=s
  }
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),size,size)
 map.name='Roch • spilśniona wełna'
 map.generateMipmaps=true;map.wrapS=map.wrapT=T.RepeatWrapping
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true
 mat.map=map;mat.color.set('#a69980');mat.roughness=.97
 if(d<2){mat.bumpMap=map;mat.bumpScale=.000065}
 mat.addEventListener('dispose',()=>map.dispose())
}

// Attach soft contact shade to the head rather than the scene lighting.
// Restore the exact free hair silhouette and complexion when taking it off.
function fit(actor){
 const restore=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const hair=m.name==='Hair_shag'
  if(!hair&&!['Cera','Rysy','Brwi'].includes(m.material.name))return
  const g=m.geometry,{position:p,color:c}=g.attributes
  if(!c)return
  const copy=a=>{const off=a.array.slice();restore.push({a,off});return a}
  copy(c)
  if(hair){copy(p);copy(g.attributes.normal)}
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000-40
   if(y<1494)continue
   const shade=hair?.68*smooth((y-1498)/98):.54*smooth((y-1557+.22*x)/51)
   c.setXYZ(i,c.getX(i)*(1-shade),c.getY(i)*(1-shade),c.getZ(i)*(1-.96*shade))
   if(!hair||y<1542)continue
   const r=Math.hypot(x,z/1.26),angle=Math.atan2(x,z/1.26)
   const h=y+8*sin(angle)-10*cos(angle)
   const limit=116-26*smooth((h-1542)/77)-22*smooth((h-1618)/57)
   const excess=max(0,r-limit+6),s=r>0?1-excess*excess/((excess+6)*r):1
   p.setXYZ(i,x*s*.001,(y-6*smooth((y-1640)/48))*.001,(40+z*s)*.001)
  }
  if(hair)g.computeVertexNormals()
 })
 for(const entry of restore)entry.on=entry.a.array.slice()
 fittings.set(actor,restore)
}
export function fitHat(actor,worn){
 for(const {a,on,off} of fittings.get(actor)||[]){
  a.array.set(worn?on:off);a.needsUpdate=true
 }
}

export function hat(actor){
 const d=actor.detail,n=[96,48,28,18][d],rows=[]
 const model=form(actor,'G04_Kapelusz','Kapelusz • filc')
 const add=(point,light)=>rows.push({point,light})
 const steps=(count,point,light)=>{for(let i=1;i<=count;i++)add(p=>point(p,i/count),light(i/count))}
 add(p=>p.brim(0,-6,9),.09)
 add(p=>p.brim(0,-1,-3.3),.12)
 const brimSteps=[10,5,3,2][d]
 steps(brimSteps,(p,t)=>p.brim(t,0,-3.3),t=>.135+.11*t)
 steps([5,3,2,2][d],(p,t)=>p.brim(1,1.8*sin(PI*t),-1.65-1.65*cos(PI*t)),t=>.53+.27*t)
 steps(brimSteps,(p,t)=>p.brim(1-t),t=>.95+.09*sin(t*PI)-.44*t**6)
 if(d<2){
  add(p=>p.band(.055,1.2),.55)
  add(p=>p.band(.10,2.0),.64)
 }
 add(p=>p.band(.22,2.6),.86)
 add(p=>p.band(.81,2.5),.91)
 if(d<2)add(p=>p.band(.94,2.1),.77)
 add(p=>p.band(1),.57)
 steps([15,7,5,3][d],(p,t)=>p.crown(t),t=>.91+.14*sin(t*PI))
 steps([10,5,3,2][d],(p,t)=>p.top(t),t=>1-.34*smooth((t-.35)/.56))
 const m=rows.length-1,cols=[]
 for(let i=0;i<=n;i++){
  const p=section((i%n/n-.5)*tau)
  let v=0
  cols.push(rows.map(({point,light},j)=>{
   const xyz=point(p)
   if(j){const q=rows[j-1].point(p);v+=Math.hypot(...xyz.map((x,k)=>x-q[k]))}
   return {xyz,light,v:v/175}
  }))
 }
 const at=(u,v)=>cols[Math.round(u*n)][Math.round(v*m)]
 model.panel(n,m,(u,v)=>at(u,v).xyz,(u,v)=>at(u,v).light,(u,v)=>[u*4,at(u,v).v])
 if(!d){
  for(let i=0;i<148;i++){
   const a=tau*(i/148-.5)
   model.panel(1,1,(u,v)=>section(a+.026*u).band(.172+.036*v,2.65),.37)
  }
 }
 const cap=model.finish(),g=cap.geometry,{normal}=g.attributes
 // Weld normals along the UV join and the centre of the pinched crown.
 for(let j=0;j<m;j++){
  const k=j+n*(m+1)
  const v=new T.Vector3().fromBufferAttribute(normal,j).add(new T.Vector3().fromBufferAttribute(normal,k)).normalize()
  normal.setXYZ(j,v.x,v.y,v.z);normal.setXYZ(k,v.x,v.y,v.z)
 }
 for(let i=0;i<=n;i++)normal.setXYZ(i*(m+1)+m,0,1,0)
 const ix=Array.from(g.index.array).filter((_,i)=>i>=6*m*n||i%(6*m)<6*m-3)
 g.setIndex(ix);actor.diagnostics.triangles-=n
 felt(cap.material,d)
 fit(actor)
}
