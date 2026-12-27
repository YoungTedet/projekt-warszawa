import * as T from 'three'
const {abs,sin,cos,min,max,exp,PI}=Math,tau=PI*2
const sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
const bell=t=>exp(-t*t),ridge=(d,w)=>bell(d/w)-.74*bell((d+1.4*w)/(.76*w))
const color=s=>new T.Color(s)
function mixed(weighted){
 const map=new Map()
 for(const [v,a] of weighted)for(const [id,w] of v.skin)if(w>0)map.set(id,(map.get(id)||0)+a*w)
 const best=[...map].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const sum=best.reduce((n,k)=>n+k[1],0)
 return best.map(([id,w])=>[id,w/sum])
}
function form(actor,name,label){
 const p=[],col=[],ix=[],uv=[],si=[],sw=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 function panel(n,m,fn,tint,map=(u,v)=>[u,v]){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=p.length/3,u=i/n,v=j/m,[x,y,z,skin=[[head,1]]]=fn(u,v)
   p.push(x*.001,y*.001,z*.001)
   for(let h=0;h<4;h++){si.push(skin[h]?.[0]||0);sw.push(skin[h]?.[1]||0)}
   const c=typeof tint==='function'?tint(u,v):tint
   if(typeof c==='number')col.push(c,c,c)
   else col.push(c.r,c.g,c.b)
   uv.push(...map(u,v))
   if(i<n&&j<m){
    const l=k+m+1
    ix.push(k,l,k+1,l,l+1,k+1)
   }
  }
 }
 function finish(opts={}){
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',p,3],['color',col,3],['uv',uv,2],['skinWeight',sw,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const mat=new T.MeshStandardMaterial({name:label,side:T.DoubleSide,roughness:.89,vertexColors:true,...opts})
  const m=new T.SkinnedMesh(g,mat)
  m.name=name;m.frustumCulled=false;m.castShadow=!mat.transparent;m.receiveShadow=true
  m.bind(actor.skeleton,new T.Matrix4())
  actor.rig.add(m)
  actor.diagnostics.draws++
  actor.diagnostics.triangles+=ix.length/3
  return m
 }
 return {panel,finish}
}

// Dominant-plane UV charts bound stretch to sqrt(3), even across bent
// sleeves, without needing triplanar shaders or additional draw calls.
function metricUV(g){
 const p=g.attributes.position,ix=g.index.array
 const ids=new Int32Array(3*p.count).fill(-1),order=[],uv=[],out=[]
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(let j=0;j<ix.length;j+=3){
  a.fromBufferAttribute(p,ix[j])
  b.fromBufferAttribute(p,ix[j+1]).sub(a)
  c.fromBufferAttribute(p,ix[j+2]).sub(a)
  const n=b.cross(c),ax=abs(n.x),ay=abs(n.y),az=abs(n.z)
  const chart=az>=ax&&az>=ay?0:ax>=ay?1:2
  for(let k=j;k<j+3;k++){
   const i=ix[k],key=i+chart*p.count
   if(ids[key]===-1){
    const u=chart===1?p.getZ(i):p.getX(i)
    const v=chart===2?p.getZ(i):p.getY(i)
    ids[key]=order.length;order.push(i)
    uv.push(.5+u/.4,.5-v/.4)
   }
   out.push(ids[key])
  }
 }
 for(const [name,src] of Object.entries(g.attributes)){
  if(name==='uv')continue
  const attr=new T.BufferAttribute(new src.array.constructor(order.length*src.itemSize),src.itemSize,src.normalized)
  for(let i=0;i<order.length;i++)attr.copyAt(i,src,order[i])
  g.setAttribute(name,attr)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(out)
}
// Use a narrow band of candidate faces for each ray in bind space. On the
// front, back and shoulders this keeps the strap stitched to the moving armhole.
function project(g,axis='y',filter=()=>true){
 const {position:p,skinIndex,skinWeight}=g.attributes,ix=g.index.array
 const pts=Array.from({length:p.count},(_,i)=>{
  const v=new T.Vector3().fromBufferAttribute(p,i).multiplyScalar(1000)
  v.skin=Array.from({length:4},(_,j)=>[skinIndex.getComponent(i,j),skinWeight.getComponent(i,j)])
  return v
 })
 const bins=new Map(),unit=16
 for(let i=0;i<ix.length;i+=3){
  const a=pts[ix[i]],b=pts[ix[i+1]],c=pts[ix[i+2]]
  if(!filter(a)&&!filter(b)&&!filter(c))continue
  const lo=Math.floor(min(a[axis],b[axis],c[axis])/unit)
  const hi=Math.floor(max(a[axis],b[axis],c[axis])/unit)
  for(let j=lo;j<=hi;j++){
   if(!bins.has(j))bins.set(j,[])
   bins.get(j).push([a,b,c])
  }
 }
 const ray=new T.Ray(),hit=new T.Vector3(),w=new T.Vector3()
 return (x,y,z,dx,dy,dz,h=0)=>{
  ray.origin.set(x,y,z);ray.direction.set(dx,dy,dz).normalize()
  const bin=bins.get(Math.floor(ray.origin[axis]/unit))||[]
  let best=Infinity,skin
  for(const [a,b,c] of bin){
   if(!ray.intersectTriangle(a,b,c,false,hit))continue
   const d=hit.distanceTo(ray.origin)
   if(d>=best||!T.Triangle.getBarycoord(hit,a,b,c,w))continue
   best=d
   skin=mixed([[a,w.x],[b,w.y],[c,w.z]])
  }
  if(!skin){
   let score=Infinity
   for(const a of pts){
    if(!filter(a))continue
    const dist=ray.distanceSqToPoint(a)
    if(dist>=score)continue
    score=dist;skin=a.skin
    best=a.clone().sub(ray.origin).dot(ray.direction)
   }
  }
  return [...ray.at(best+h,hit).toArray(),skin]
 }
}

function weave(mat,hex,d,denim=false){
 const n=[512,256,128,64][d],pixels=new Uint8Array(4*n*n)
 let seed=4195
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)-.5
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(n*y+x),u=tau*x/n,v=tau*y/n
  const patina=.032*sin(3*u+sin(7*v))+.018*cos(12*v+4*sin(5*u))+.018*sin(19*u+2*cos(9*v))
  const weft=denim?sin(128*(u+v)):.62*sin(128*u)*cos(64*v)+.48*cos(128*v)
  const k=224*(1+patina+.11*rand()+weft*(d?.03:.081))
  pixels[i]=pixels[i+1]=pixels[i+2]=min(255,k);pixels[i+3]=255
 }
 const t=new T.DataTexture(pixels,n,n)
 t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true
 t.name='D15 • '+mat.name
 mat.color.set(hex);mat.map=t;mat.roughness=denim?.91:.86;mat.side=T.DoubleSide;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>t.dispose())
}
export {form,mixed,project,metricUV,weave,sat,smooth,bell,ridge,color}
