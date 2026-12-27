import {BufferAttribute,Float32BufferAttribute,Vector3} from 'three'

const {sin,cos,abs,min,max,atan2,PI}=Math,tau=2*PI
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const clamp=x=>max(0,min(1,x))

// A 400 mm bolt repeat. Warp and weft share the same six checks but use
// independent, slightly slubby yarns. Filter the fine lines at smaller LODs.
function weave(ctx,plaid){
 const size=ctx.canvas.width,key=size*2+Number(plaid)
 // Collar and body request the same tile in one synchronous dress pass.
 // Keep its pixels only until that pass completes.
 if(tileCache.has(key)){
  ctx.putImageData(tileCache.get(key),0,0)
  return
 }
 const img=ctx.createImageData(size,size),data=img.data
 let state=plaid?39091:10453
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)-.5
 function yarn(){
  const values=new Float32Array(size*3)
  const filter=max(.004,4/size)
  for(let i=0;i<size;i++){
   const u=(i+.5)/size,d=abs((6*u+.5)%1-.5)
   const broad=1-smooth((d-.083)/.145)
   const secondary=1-smooth((abs(d-.264)-.012)/.023)
   const dark=1-smooth((abs(d-.206)-.006)/.018)
   const line=(x,w)=>clamp((w+filter-abs(x))/(2*filter))*min(1,w/filter)
   const pin=line(d-.154,.012)+.67*line(d,.008)+.37*line(d-.247,.006)
   const t=1+.031*rand()+.015*sin(tau*47*u)+.013*sin(tau*13*u)
   for(let j=0;j<3;j++){
    const wool=[149,56,51][j]-[98,18,9][j]*broad-[33,7,4][j]*secondary-[52,23,17][j]*dark
    const base=plaid?wool+([181,158,121][j]-wool)*pin:[20,34,58][j]
    values[3*i+j]=base*t
   }
  }
  return values
 }
 const warp=yarn(),weft=yarn()
 const high=size>=512,detail=min(1,size/768)
 // Very slight bow in each yarn and a softer, brushed surface. Both waves
 // are cyclic over the bolt. The overalls keep the straight denim grain.
 function brushed(phase){
  const bend=new Float32Array(size),nap=new Float32Array(size)
  for(let i=0;i<size;i++){
   const a=tau*(i+.5)/size
   bend[i]=size*(.00131*sin(3*a+phase)+.00085*sin(5*a-phase)
    +.00039*sin(13*a+phase)+.00023*cos(34*a-phase))+.32*rand()*detail
   nap[i]=1.74*sin(4*a+phase)+1.2*cos(16*a)+1.34*sin(29*a+phase)+.91*cos(57*a-phase)
  }
  return {bend,nap}
 }
 const ax=plaid&&brushed(.35),ay=plaid&&brushed(1.74)
 for(let y=0;y<size;y++){
  const row=rand()*2.2
  for(let x=0;x<size;x++){
   const i=4*(y*size+x)
   const u=plaid?x+ay.bend[y]+.68*detail*rand():x
   const v=plaid?y+ax.bend[x]+.68*detail*rand():y
   const iu=Math.floor(u),iv=Math.floor(v)
   const a=3*((iu+size)%size),b=3*((iv+size)%size)
   const na=(a+3)%(3*size),nb=(b+3)%(3*size)
   const over=high?((x+3*y)%4<2?.5+.16*detail:.5-.16*detail):.5
   const fleck=(rand()+rand())*detail
   const nap=plaid?.95*(ax.nap[x]+ay.nap[y])+2.4*sin(tau*(3*x-y)/size):0
   const grain=row+(plaid?24:7)*fleck+nap+(high?2.3*sin(tau*(x-y)/4):0)
   for(let j=0;j<3;j++){
    const along=warp[a+j]+(warp[na+j]-warp[a+j])*(u-iu)
    const across=weft[b+j]+(weft[nb+j]-weft[b+j])*(v-iv)
    data[i+j]=along*over+across*(1-over)+grain
   }
   data[i+3]=255
  }
 }
 if(plaid&&high){
  // Ragged short fibres carry a little of the adjacent yarn's dye over
  // each crossing. Wrap both ends across the tile boundary.
  for(let k=0;k<size*size*.074;k++){
   const x=Math.floor((rand()+.5)*size),y=Math.floor((rand()+.5)*size)
   const dy=rand()*2,dx=rand()>0?1:-1
   const n=Math.ceil((3+rand()*4)*detail)
   const light=rand()>.07?20:-13
   const origin=4*(y*size+x)
   for(let j=0;j<n;j++){
    const at=4*((x+size+dx*j)%size+((y+size+Math.round(dy*j))%size)*size)
    const fade=(1-j/n)*.72
    for(let c=0;c<3;c++)data[at+c]+=(data[origin+c]+light-data[at+c])*fade
   }
  }
 }
 if(tileCache.size===0)queueMicrotask(()=>tileCache.clear())
 tileCache.set(key,img)
 ctx.putImageData(img,0,0)
}
const tileCache=new Map()
export function drawPlaid(ctx){weave(ctx,true)}
export function drawNavy(ctx){weave(ctx,false)}

// Unroll each sleeve around the bent arm in the original bind space. A
// rounded corner at the elbow keeps checks continuous down to the cuff.
function armAxis(sk,side){
 function bone(k){
  const i=sk.bones.findIndex(b=>b.name===(side>0?'Left':'Right')+k)
  return new Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert())
 }
 const a=bone('Arm'),b=bone('ForeArm'),c=bone('Hand')
 const ab=b.clone().sub(a).normalize(),bc=c.clone().sub(b).normalize()
 const start=a.clone().addScaledVector(ab,-.13)
 const end=c.clone().addScaledVector(bc,.08)
 const low=b.clone().addScaledVector(ab,-.089),high=b.clone().addScaledVector(bc,.089)
 const path=[start]
 for(let j=0;j<=12;j++){
  const u=j/12,t=1-u
  path.push(low.clone().multiplyScalar(t*t).addScaledVector(b,2*u*t).addScaledVector(high,u*u))
 }
 path.push(end)
 let len=0
 const segments=[]
 for(let i=1;i<path.length;i++){
  const d=path[i].clone().sub(path[i-1])
  const h=d.length();d.normalize()
  const out=new Vector3(-side*d.y,side*d.x,0).normalize()
  const f=new Vector3().crossVectors(d,out).multiplyScalar(side)
  segments.push({p:path[i-1],len,h,d,f,out})
  len+=h
 }
 const delta=new Vector3()
 return point=>{
  let best=Infinity,angle=0,v=0
  for(const s of segments){
   delta.subVectors(point,s.p)
   const u=max(0,min(s.h,delta.dot(s.d)))
   delta.addScaledVector(s.d,-u)
   const dist=delta.lengthSq()
   if(dist>=best)continue
   best=dist;v=s.len+u;angle=atan2(delta.dot(s.f),delta.dot(s.out))
  }
  return [angle,v]
 }
}
const done=new WeakSet()
export function shirtUV(mesh){
 const g=mesh.geometry
 if(done.has(g))return
 const {position:p,skinIndex,skinWeight}=g.attributes,ix=g.index.array
 const flags=mesh.skeleton.bones.map(b=>/Arm|Hand/.test(b.name))
 const arms=[armAxis(mesh.skeleton,-1),armAxis(mesh.skeleton,1)]
 const points=Array.from({length:p.count},(_,i)=>{
  const v=new Vector3().fromBufferAttribute(p,i)
  let weight=0
  for(let k=0;k<4;k++)if(flags[skinIndex.getComponent(i,k)])weight+=skinWeight.getComponent(i,k)
  const side=+(v.x>0)
  const [a,t]=arms[side](v)
  const angle=atan2(v.x/.183,(v.z-.025)/.143)
  return {weight,sleeve:[a,t],torso:[angle,1.49-v.y]}
 })
 const ids=[],idx=[],uv=[],used=new Map()
 for(let j=0;j<ix.length;j+=3){
  const tri=[ix[j],ix[j+1],ix[j+2]]
  const sleeve=tri.reduce((sum,i)=>sum+points[i].weight,0)>1.42
  const chart=sleeve?'sleeve':'torso'
  const angles=tri.map(i=>points[i][chart][0])
  const seam=max(...angles)-min(...angles)>PI
  for(const i of tri){
   const [a,t]=points[i][chart]
   const turn=seam&&a<0
   const key=i+((sleeve?2:0)+(turn?1:0))*p.count
   if(!used.has(key)){
    used.set(key,ids.length);ids.push(i)
    const phi=turn?a+tau:a
    const around=sleeve?0.047*phi:.163*phi+.010*sin(2*phi)
    uv.push(.5+around/.4,t/.4)
   }
   idx.push(used.get(key))
  }
 }
 // Duplicate only UV seam vertices, preserving the original face order,
 // positions, material groups and all skinning attributes.
 for(const [key,a] of Object.entries(g.attributes)){
  if(key==='uv')continue
  const attr=new BufferAttribute(new a.array.constructor(ids.length*a.itemSize),a.itemSize,a.normalized)
  ids.forEach((v,i)=>attr.copyAt(i,a,v))
  g.setAttribute(key,attr)
 }
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 relax(g,.4,32)
 done.add(g)
}

// Inextensible patches around shoulder and elbow. Each sweep fits a
// rotated copy of each physical triangle in UV space. The vertices are
// shared at the next sweep, including duplicate vertices on normal seams.
function relax(g,repeat,passes=24){
 const {position:p,uv}=g.attributes,ix=g.index.array
 const ids=new Map(),vertex=[],u=[],v=[]
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i)].map(x=>Math.round(x*1e5)).join(',')
  if(!ids.has(key)){
   ids.set(key,u.length)
   u.push(uv.getX(i)*repeat);v.push(uv.getY(i)*repeat)
  }
  vertex.push(ids.get(key))
 }
 const pieces=[]
 for(let i=0;i<ix.length;i+=3){
  const first=ix[i],a=vertex[first],b=vertex[ix[i+1]],c=vertex[ix[i+2]]
  const x=new Vector3().fromBufferAttribute(p,first)
  const d=new Vector3().fromBufferAttribute(p,ix[i+1]).sub(x)
  const e=new Vector3().fromBufferAttribute(p,ix[i+2]).sub(x)
  const l=d.length()
  if(l<1e-6)continue
  const dx=e.dot(d)/l
  const dy=d.cross(e).length()/l*Math.sign((u[b]-u[a])*(v[c]-v[a])-(u[c]-u[a])*(v[b]-v[a]))
  if(Math.abs(dy)<1e-6)continue
  pieces.push({a,b,c,l,dx,dy})
 }
 for(let step=0;step<passes;step++){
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
 for(let i=0;i<p.count;i++)uv.setXY(i,u[vertex[i]]/repeat,v[vertex[i]]/repeat)
 uv.needsUpdate=true
}
