import {
 Vector3,BufferAttribute,Float32BufferAttribute,
 DataTexture,SRGBColorSpace,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter
} from 'three'

const {sin,cos,min,max,sqrt,PI,round}=Math
const tau=2*PI
const pitch=.022,repeat=4*pitch
const names=new Set(['Góra • blouse','Rękawy kostiumu','Klapy kostiumu','Spódnica • zakładki'])
const dressed=new WeakSet(),tiles=new Map()
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// A half-drop repeat. Sample the rounded edges in linear light so a small
// pearl dot keeps its area when the pattern is far from the camera.
function twill(level){
 const size=[256,128,64,32][level]
 const pixels=new Uint8Array(size*size*4)
 const samples=[3,4,7,12][level],cell=size/4
 const radius=.00153/pitch
 const base=[12,30,61],ivory=[189,201,206]
 const tones=Array.from({length:samples*samples+1},(_,i)=>{
  const t=i/(samples*samples)
  return base.map((v,j)=>sqrt(v*v*(1-t)+ivory[j]*ivory[j]*t))
 })
 let seed=6729
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const sx=tau*(x+.5)/size,sy=tau*(y+.5)/size
  // The resist print follows the slight bow of the warp and weft.
  const warp=.009*cos(sy)+.004*sin(3*sy+sx)
  const weft=.008*sin(2*sx)+.003*cos(sy-4*sx)
  let hits=0
  for(let a=0;a<samples;a++)for(let b=0;b<samples;b++){
   const u=(x+(a+.5)/samples)/cell+warp,v=(y+(b+.5)/samples)/cell+weft
   const i=Math.floor(v*2)
   const du=u-(i%2?.75:.25),dv=v-(i+.5)*.5
   if((du-round(du))**2+dv*dv<radius*radius)hits++
  }
  // Fine diagonal ribs over softer streaks of indigo in the yarn.
  const rib=level>1?0:(6.5*rand()+3.4*sin(tau*(x-2*y)/4)+1.5*cos(tau*y/16))/(1+level)
  const wash=1.6*cos(3*sx+sy)+1.5*sin(7*sy+sin(2*sx))+.95*cos(10*sx-sy)
  const shade=rib+wash
  const i=4*(x+y*size)
  for(let j=0;j<3;j++)pixels[i+j]=round(tones[hits][j]+shade*(.80+.19*j))
  pixels[i+3]=255
 }
 const map=new DataTexture(pixels,size,size)
 map.name='Stefania • granat w perłowe groszki'
 map.wrapS=map.wrapT=RepeatWrapping
 map.colorSpace=SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter
 map.anisotropy=4;map.needsUpdate=true
 return map
}

// Work in metres. The sewn charts already have separate seam vertices.
// Relax the local edge lengths on the rounded shoulders and lapel folds,
// preserving the scale of the dots as the panels change their taper.

// Separate the yoke along an existing horizontal row. The rolled top of
// the shoulder lies nearly flat in XZ. A cylindrical projection here would
// squeeze the dots together near the collar. Duplicate only seam vertices.
function yoke(g){
 const {position:p,uv}=g.attributes,ix=g.index.array
 const ids=[],idx=[],lookup=new Map()
 for(let j=0;j<ix.length;j+=3){
  const tri=[ix[j],ix[j+1],ix[j+2]]
  const cap=tri.every(id=>uv.getY(id)>=.817)
  for(const id of tri){
   const key=id+(cap?p.count:0)
   if(!lookup.has(key)){lookup.set(key,ids.length);ids.push(key)}
   idx.push(lookup.get(key))
  }
 }
 for(const [name,a] of Object.entries(g.attributes)){
  const attr=new BufferAttribute(new a.array.constructor(ids.length*a.itemSize),a.itemSize,a.normalized)
  ids.forEach((v,i)=>attr.copyAt(i,a,v%p.count))
  g.setAttribute(name,attr)
 }
 g.setIndex(idx)
 return ids.map(i=>i>=p.count)
}

function fit(g,name){
 const shoulder=name==='Góra • blouse'?yoke(g):null
 const {position:p,uv}=g.attributes,ix=g.index.array
 const u=new Float64Array(p.count),v=new Float64Array(p.count)
 for(let i=0;i<p.count;i++){
  const a=uv.getX(i),b=uv.getY(i),x=p.getX(i),y=p.getY(i)
  if(shoulder?.[i]){
   u[i]=x*1.19
   v[i]=(p.getZ(i)-.03)*1.31
  }else if(name==='Góra • blouse'){
   const ang=(a-.5)*tau
   const neck=smooth((y-1.189)/.091)
   u[i]=(ang*.161+.012*sin(2*ang))*(1-0.16*neck)
   v[i]=y-.817
  }else if(name==='Rękawy kostiumu'){
   u[i]=(a-.5)*.411
   v[i]=.183*b
  }else if(name==='Klapy kostiumu'){
   u[i]=1.06*x+.008
   v[i]=y-.918
  }else{
   u[i]=(a-.5)*(1.14+.205*b)
   v[i]=.518*b
  }
 }
 const pieces=[]
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const x=new Vector3().fromBufferAttribute(p,a)
  const d=new Vector3().fromBufferAttribute(p,ix[i+1]).sub(x)
  const e=new Vector3().fromBufferAttribute(p,ix[i+2]).sub(x)
  const l=d.length()
  if(l<1e-6)continue
  const dx=e.dot(d)/l
  const dy=d.cross(e).length()/l*Math.sign((u[b]-u[a])*(v[c]-v[a])-(u[c]-u[a])*(v[b]-v[a]))
  if(Math.abs(dy)<1e-6)continue
  pieces.push({a,b,c,l,dx,dy})
 }
 for(let step=0;step<36;step++){
  for(const {a,b,c,l,dx,dy} of pieces){
   const mx=(u[a]+u[b]+u[c])/3,my=(v[a]+v[b]+v[c])/3
   const x=(u[b]-mx)*l+(u[c]-mx)*dx+(v[c]-my)*dy
   const y=(v[b]-my)*l+(v[c]-my)*dx-(u[c]-mx)*dy
   const n=Math.sqrt(x*x+y*y)
   if(n<1e-14)continue
   const rx=x/n,ry=y/n,sx=l*rx,sy=l*ry,tx=dx*rx-dy*ry,ty=dx*ry+dy*rx
   const ox=mx-(sx+tx)/3,oy=my-(sy+ty)/3,k=.39
   u[a]+=k*(ox-u[a]);v[a]+=k*(oy-v[a])
   u[b]+=k*(ox+sx-u[b]);v[b]+=k*(oy+sy-v[b])
   u[c]+=k*(ox+tx-u[c]);v[c]+=k*(oy+ty-v[c])
  }
 }
 for(let i=0;i<p.count;i++)uv.setXY(i,u[i]/repeat,v[i]/repeat)
 uv.needsUpdate=true
}
// Contact shade belongs to the cut, not the repeating print. Bake it once
// in the original panel coordinates so it stays put through every pose.
const bell=x=>Math.exp(-x*x)
function tint(g,mat){
 const {position:p,uv}=g.attributes
 const c=g.attributes.color??new Float32BufferAttribute(new Float32Array(p.count*3).fill(1),3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(x)
  const u=uv.getX(i),v=uv.getY(i),front=smooth((z-.045)/.058)
  let tone=1
  if(mat.name==='Góra • blouse'){
   // Shadow beneath the folded collar, darts and pulls towards the buttons.
   const h=smooth((y-.964)/.172)
   const lapel=bell((a-.084*h)/(.016+.024*h))*smooth((y-.925)/.105)
   const underarm=bell((a-.164)/.037)*bell((y-1.10)/.112)
   const dart=bell((a-.103+.016*sin(14*y))/.013)*bell((y-1.013)/.095)
   const fold=y-.947-.27*a+.012*cos(24*x)
   const pull=bell(fold/.013)-.41*bell((fold-.022)/.018)
   const fullness=bell((a-.058)/.056)*bell((y-1.073)/.076)
   tone=.98-.33*underarm-.11*bell((y-.828)/.012)
    +front*(.13*fullness-.39*lapel-.21*dart-.18*pull)
    +.055*sin(14*u*tau+v*6)+.04*cos(9*u*tau-v*4)
  }else if(mat.name==='Rękawy kostiumu'){
   tone=.93+.13*sin(6*tau*u+3*v)-.23*bell((v-.05)/.048)
    -.28*smooth((v-.75)/.19)+.042*sin(2*tau*u-4*v)
  }else if(mat.name==='Klapy kostiumu'){
   tone=.74+.35*sin(PI*u)-.09*smooth((v-.69)/.22)
  }else{
   // Follow the seven soft pleats already modelled at the hem.
   const flare=smooth((.714-y)/.362)
   const angle=Math.atan2(x/.24,(z-.032)/.18)
   const wave=7*angle+.53*sin(3*angle+1.6)+1.4*flare
   const tuck=smooth((y-.758)/.082)
   tone=.95+(.09+.12*flare)*sin(wave)+.08*sin(2*wave+.2)
    -.36*tuck-.07*bell((y-.364)/.016)
  }
  for(let k=0;k<3;k++)c.setComponent(i,k,min(1,max(.29,c.getComponent(i,k)*tone)))
 }
 c.needsUpdate=true
 g.setAttribute('color',c)
 mat.vertexColors=true
}

export function fabric(actor){
 const level=min(3,max(0,actor.detail|0))
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh||!names.has(m.material.name)||dressed.has(m))return
  const mat=m.material
  tint(m.geometry,mat)
  fit(m.geometry,mat.name)
  let entry=tiles.get(level)
  if(!entry){
   entry={map:twill(level),users:0}
   tiles.set(level,entry)
  }
  entry.users++
  mat.map=entry.map;mat.color.set(0xffffff)
  mat.roughness=mat.name==='Klapy kostiumu'?.74:.87
  mat.metalness=0;mat.needsUpdate=true
  function release(){
   mat.removeEventListener('dispose',release)
   if(!--entry.users){entry.map.dispose();tiles.delete(level)}
  }
  mat.addEventListener('dispose',release)
  dressed.add(m)
 })
}

