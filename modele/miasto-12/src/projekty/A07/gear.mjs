import * as T from 'three'
const {sin,cos,abs,min,max,PI}=Math,tau=2*PI
const clamp=x=>max(0,min(1,x))
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const V=(x,y,z)=>new T.Vector3(x,y,z)
const white=0xffffff
export function garment(actor,name,label,layer,opts={}){
 const p=[],col=[],ix=[],uv=[],si=[],sw=[]
 const sk=actor.skeleton,indices=Object.fromEntries(sk.bones.map((b,i)=>[b.name,i]))
 function grid(n,m,fn,tint=white,fan=false){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=p.length/3,u=i/n,v=j/m
   const [x,y,z,bone='Head',other=bone,t=0,a=u,b=v,shade=1]=fn(u,v)
   p.push(x*.001,y*.001,z*.001)
   if(Array.isArray(bone)){
    for(let i=0;i<4;i++){si.push(bone[i]?.[0]??0);sw.push(bone[i]?.[1]??0)}
   }else{si.push(indices[bone],indices[other],0,0);sw.push(1-t,t,0,0)}
   uv.push(a,b)
   const color=new T.Color(typeof tint==='function'?tint(u,v):tint)
   col.push(...color.multiplyScalar(shade).toArray().map(clamp))
   if(i&&j){
    if(!fan||j>1)ix.push(k-m-2,k-1,k)
    ix.push(k-m-2,k,k-m-1)
   }
  }
 }
 function thread(steps,sides,fn,r,tint,axis=V(0,0,1)){
  const path=Array.from({length:steps+1},(_,i)=>fn(i/steps))
  const points=path.map(q=>V(...q))
  const frames=points.map((q,i)=>{
   const d=points[min(steps,i+1)].clone().sub(points[max(0,i-1)]).normalize()
   const a=axis.clone().cross(d)
   if(a.lengthSq()<.001)a.set(0,1,0).cross(d)
   a.normalize()
   return [a,d.clone().cross(a)]
  })
  grid(steps,sides,(u,v)=>{
   const i=Math.round(u*steps),[a,b]=frames[i],radius=typeof r==='function'?r(u):r
   const offset=points[i].clone().addScaledVector(a,radius*cos(tau*v)).addScaledVector(b,radius*sin(tau*v))
   return [...offset.toArray(),...path[i].slice(3)]
  },tint)
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [key,a,d] of [['position',p,3],['color',col,3],['uv',uv,2],['skinWeight',sw,4]])
   g.setAttribute(key,new T.Float32BufferAttribute(a,d))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const mat=new T.MeshStandardMaterial({name:label,vertexColors:true,side:T.DoubleSide,roughness:.73,...opts})
  const m=new T.SkinnedMesh(g,mat)
  m.name='A07_'+name;m.userData.marta=layer
  m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false
  m.bind(sk,new T.Matrix4());actor.rig.add(m)
  actor.diagnostics.draws++
  actor.diagnostics.triangles+=ix.length/3
  return m
 }
 return {grid,thread,build}
}
export function accessories(actor){
 const detail=actor.detail
 const m=actor.rig.getObjectByName('Frames')
 const g=m.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=smooth((z-.04)/.068)
  p.setXYZ(i,x*(1+.064*k),y+k*(.14*(1.507-y)+.095*(abs(x)-.03)-.002),z+.001*k)
 }
 g.computeVertexNormals();g.computeBoundingSphere()
 m.material.color.set('#dfcec0');m.material.metalness=.34;m.material.roughness=.21
 m.material.transparent=true;m.material.opacity=.79;m.material.depthWrite=false;m.castShadow=false
 const ear=actor.rig.getObjectByName('Earrings')
 if(ear){
  const g=ear.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   p.setXYZ(i,Math.sign(x)*(.076+(abs(x)-.076)*.68),1.48+(y-1.48)*.68,.034+(z-.034)*.68)
  }
  g.computeBoundingSphere()
 }
 const hair=garment(actor,'Kosmyki','Marta • pasma','hair',{roughness:.52})
 for(const s of [-1,1]){
  const h=s>0?0:28
  const path=new T.CatmullRomCurve3([[s*8,1595,79],[s*21,1571,124],[s*44,1543,140],
    [s*52,1511,155],[s*57,1474,154],[s*52,1439+h*.7,150],[s*46,1401+h,131],[s*52,1378+h,109]].map(q=>V(...q)))
  if(detail<2){
   const count=detail?2:9
   for(let j=0;j<count;j++){
    const a=7+j*3.2,t=j*.66
    const strand=new T.CatmullRomCurve3([
     [s*a,1588-.29*a,95],[s*(a+5),1573-.26*a,123-8*sin(t)],
     [s*(a+16),1561-.32*a,129-.36*a+4*sin(t)],
     [s*(a+20),1565-.34*a,116-.29*a],
     [s*(a+32),1575-.33*a,92-.55*a]].map(p=>V(...p)))
    hair.thread(detail?6:11,3,u=>strand.getPoint(u).toArray(),u=>.18+.36*sin(u*PI),j%2?0x422a22:0x301c15)
   }
  }
  const n=detail?1:4
  for(let j=0;j<n;j++){
   hair.thread([28,12,8,6][detail],[7,4,3,3][detail],u=>{
    const v=path.getPoint(u*(1-.056*j))
    return [v.x+s*j*2.7*sin(u*6+j*.4),v.y,v.z+.8*j*sin(11*u)]
   },u=>(j?j===1?1.65:.7:3.85)*(1-.9*u)*(.65+.35*smooth((1-u)*7)),(u,v)=>[0x37221c,0x513228,0x271712,0x3e241d][j])
  }
 }
 hair.build()
}
