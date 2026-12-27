import * as T from 'three'

// Pattern dimensions in H02's bind pose, in millimetres. Advect all fastenings
// with the actual coat surface rather than placing them on a single spine bone.
const {abs,exp,sin,cos,PI,max,min,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>max(0,min(1,t))
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const bell=x=>exp(-x*x)
const curve=new T.CatmullRomCurve3([
 [820,174],[880,192],[945,207],[1010,212],[1065,210],[1120,197],
 [1170,172],[1215,149],[1260,128],[1310,101]
].map(([y,z])=>new T.Vector3(0,y,z)))
function profile(y){
 let a=0,b=1,p
 for(let k=0;k<14;k++){
  const t=(a+b)*.5
  p=curve.getPoint(t)
  if(p.y<y)a=t
  else b=t
 }
 return p.z
}
const frontZ=Array.from({length:501},(_,i)=>profile(815+i))
function depth(x,y){
 const l=clamp((y-815)/500)*499,i=Math.floor(l)
 const radius=abs(x)/100
 const broad=mix(13,20,smooth((y-1060)/125))
 return mix(frontZ[i],frontZ[i+1],l-i)-broad*radius**2-5.2*radius**4
}
const buttonX=y=>46+.071*(y-924)
const levels=[855,919,983,1047,1111]

// A shared waist transition lets the coat hem and the pleated waistband
// follow both upper legs together in the walking and seated poses.
function lowerFit(mesh,sk,skirt=false){
 const {position:p,skinIndex:j,skinWeight:w}=mesh.geometry.attributes
 const [hip,spine,left,right]=['Hips','Spine','LeftUpLeg','RightUpLeg'].map(name=>sk.bones.findIndex(b=>b.name===name))
 for(let i=0;i<p.count;i++){
  let x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  if(skirt){
   const fit=smooth((y-417)/344)
   x*=1-.224*fit;z=34+(z-34)*(1-.228*fit)
   y-=128*smooth((y-445)/459)
  }else{
   if(y>1210&&abs(x)<170){
    const roll=smooth((y-1246)/61)*smooth((abs(x)-28)/45)*(1-smooth((abs(x)-94)/67))
    p.setXYZ(i,x*.001*(1-.12*roll),(y-12*roll)*.001,z*.001)
   }
   if(y>=953||abs(x)>240)continue
   const spread=smooth((937-y)/252),mask=smooth((953-y)/151)
   const z0=71-39*smooth((910-y)/220)
   const t=Math.atan2((z-z0)*1.27,x)
   const drape=.7*sin(t*9)+1.2*sin(13*t+.006*y)
   x=mix(x,(176+32*spread+drape)*cos(t),mask)
   z=mix(z,70-33*spread+(139+29*spread+drape)*sin(t),mask)
   y=mix(676+.8*sin(3*t),y,smooth((y-677)/13))
  }
  p.setXYZ(i,x*.001,y*.001,z*.001)
  const blend=smooth((y-540)/120)*(1-smooth((y-765)/117))
  if(!blend)continue
  const side=smooth((x+122)/244)
  const leg=.13+.145*smooth((796-y)/174)
  const back=.12+.21*smooth((y-681)/151)
  const skin=new Float32Array(69)
  skin[hip]=blend*(1-leg-back);skin[spine]=blend*back
  skin[left]=blend*side*leg;skin[right]=blend*(1-side)*leg
  for(let k=0;k<4;k++)skin[j.getComponent(i,k)]+=(1-blend)*w.getComponent(i,k)
  setSkin(j,w,i,sortSkin(skin))
 }
 p.needsUpdate=j.needsUpdate=w.needsUpdate=true
 mesh.geometry.computeVertexNormals()
 mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox()
}
function reshape(garment,detail){
 const g=garment.geometry,{position:p,skinIndex:j,skinWeight:w}=g.attributes
 const col=g.attributes.color||new T.Float32BufferAttribute(new Float32Array(p.count*3).fill(1),3)
 g.setAttribute('color',col);garment.material.vertexColors=true
 // Weld UV seams only for fairing. Keep their two UVs and the original hem.
 const weld=new Map(),vertices=[],v=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const key=[x,y,z].map(q=>Math.round(q*1000)).join('/')
  if(!weld.has(key)){
   const ax=abs(x),shoulder=smooth((y-1090)/107)*smooth((ax-58)/84)*(1-smooth((ax-236)/81))
   const front=smooth((z-46)/80)*(1-smooth((ax-123)/58))*smooth((y-855)/84)*(1-smooth((y-1210)/68))
   const free=bell((ax-152)/31)*bell((y-1012)/106)*smooth((z-5)/66)
   const crease=2.2*bell((ax-90+.08*(y-900))/11)*bell((y-913)/86)
   const vec=new T.Vector3(x+Math.sign(x)*free*6,y,mix(z,depth(x,y)-crease,front))
   const weights=new Float32Array(69)
   for(let q=0;q<4;q++)weights[j.getComponent(i,q)]+=w.getComponent(i,q)
   const data={vec,weights,shade:col.getX(i),shoulder,front,free,next:new Set(),rim:false}
   vertices.push(data);weld.set(key,data)
  }
  v.push(weld.get(key))
 }
 const f=g.index.array
 for(let i=0;i<f.length;i+=3)for(let k=0;k<3;k++){
  const a=v[f[i+k]],b=v[f[i+(k+1)%3]]
  a.next.add(b)
 }
 for(const a of vertices)for(const b of a.next)if(!b.next.has(a))a.rim=b.rim=true
 const active=vertices.filter(a=>!a.rim&&(a.shoulder+a.front+a.free)>.002&&a.next.size)
 for(let k=0;k<(detail?2:6);k++){
  for(const a of active){
   const b=new T.Vector3(),weights=a.newSkin||new Float32Array(69)
   weights.fill(0)
   const d=1/a.next.size
   for(const c of a.next){
    b.addScaledVector(c.vec,d)
    for(let i=0;i<69;i++)weights[i]+=c.weights[i]*d
   }
   const m=(detail?.22:.44)*min(1,a.shoulder+a.front*.36+a.free)
   a.newPos=a.vec.clone().lerp(b,m)
   a.newSkin=weights
  }
  for(const a of active){
   a.vec=a.newPos
   const beta=(detail?.23:.49)*min(1,a.shoulder+a.front*.8+a.free)
   for(let i=0;i<69;i++)a.weights[i]=mix(a.weights[i],a.newSkin[i],beta)
  }
 }
 for(const a of vertices){
  a.skin=sortSkin(a.weights)
  const {x,y,z}=a.vec,ax=abs(x)
  let c=mix(a.shade,.93-.14*smooth((ax-115)/46),min(1,a.front*1.35+.65*a.free))
  if(z>80&&ax<155){
   const lapel=bell((ax-48-(y-1170)*.39)/41)*bell((y-1198)/68)
   c*=1-.41*lapel
   c*=1-.19*bell((x+14)/11)*smooth((y-890)/30)*(1-smooth((y-1145)/36))
   for(const row of levels)c*=1-.48*bell((ax-buttonX(row))/15)*bell((y-row+4)/13)
  }
  a.color=c
 }
 for(let i=0;i<p.count;i++){
  const a=v[i],{x,y,z}=a.vec,c=a.color
  p.setXYZ(i,x*.001,y*.001,z*.001);col.setXYZ(i,c,c,c)
  setSkin(j,w,i,a.skin)
 }
 for(const a of [j,w,col,p])a.needsUpdate=true
 g.computeVertexNormals()
 const n=g.attributes.normal
 for(const a of vertices)a.normal=new T.Vector3()
 for(let i=0;i<n.count;i++)v[i].normal.add(new T.Vector3().fromBufferAttribute(n,i))
 for(const a of vertices){
  const {x,y}=a.vec
  a.normal.normalize()
  if(a.front>.01){
   const flat=new T.Vector3(depth(x-1,y)-depth(x+1,y),depth(x,y-1)-depth(x,y+1),2).normalize()
   a.normal.lerp(flat,a.front*.93).normalize()
  }
 }
 for(let i=0;i<n.count;i++){
  const a=v[i].normal;n.setXYZ(i,a.x,a.y,a.z)
 }
 g.computeBoundingSphere();g.computeBoundingBox()
 return makeSampler(v,f)
}
function setSkin(j,w,i,sorted){
 for(let q=0;q<4;q++){
  j.setComponent(i,q,sorted[q]?.[0]??0)
  w.setComponent(i,q,sorted[q]?.[1]??0)
 }
}
function sortSkin(weights){
 const out=[]
 for(let i=0;i<weights.length;i++)if(weights[i]>.000001)out.push([i,weights[i]])
 out.sort((a,b)=>b[1]-a[1]);out.length=min(out.length,4)
 const total=out.reduce((s,p)=>s+p[1],0)
 for(const x of out)x[1]/=total
 return out
}
function makeSampler(vertices,f){
 const buckets=new Map(),points=vertices.filter(v=>v.vec.z>50&&v.vec.y>650&&abs(v.vec.x)<146)
 const bin=(x,y)=>Math.floor(x/20)+100*Math.floor(y/20)
 for(let i=0;i<f.length;i+=3){
  const A=vertices[f[i]],B=vertices[f[i+1]],C=vertices[f[i+2]]
  const a=A.vec,b=B.vec,c=C.vec
  if(max(a.z,b.z,c.z)<50||max(a.y,b.y,c.y)<650||min(abs(a.x),abs(b.x),abs(c.x))>148)continue
  const u=b.clone().sub(a),v=c.clone().sub(a)
  const det=u.x*v.y-v.x*u.y
  if(det<1e-5)continue
  const face={A,B,C,u,v,det}
  for(let y=Math.floor(min(a.y,b.y,c.y)/20);y<=Math.floor(max(a.y,b.y,c.y)/20);y++)
   for(let x=Math.floor(min(a.x,b.x,c.x)/20);x<=Math.floor(max(a.x,b.x,c.x)/20);x++){
    const id=x+100*y
    if(!buckets.has(id))buckets.set(id,[])
    buckets.get(id).push(face)
   }
 }
 return (x,y)=>{
  let z=-Infinity,skin=null
  for(const {A,B,C,u,v,det} of buckets.get(bin(x,y))||[]){
   const dx=x-A.vec.x,dy=y-A.vec.y
   const s=(dx*v.y-dy*v.x)/det,t=(dy*u.x-dx*u.y)/det
   if(min(s,t,1-s-t)<-.000001)continue
   const h=A.vec.z+u.z*s+v.z*t
   if(h<=z)continue
   const weights=new Float32Array(69)
   for(const [vertex,k] of [[A,1-s-t],[B,s],[C,t]])for(const [id,w] of vertex.skin)weights[id]+=k*w
   z=h;skin=sortSkin(weights)
  }
  if(!skin){
   let best=Infinity
   for(const t of points){
    const d=(t.vec.x-x)**2+(t.vec.y-y)**2
    if(d<best){best=d;z=t.vec.z;skin=t.skin}
   }
  }
  return {x,y,z,skin}
 }
}
function fittings(sample,detail,buttons){
 const pos=[],tint=[],index=[],links=[],uv=[]
 const color=new T.Color()
 function pt(hit,offset,base,shade=1){
  const {x,y,z,skin}=hit
  pos.push(x*.001,y*.001,(z+offset)*.001)
  links.push(skin);uv.push(x*.003,y*.003)
  color.set(base).multiplyScalar(shade)
  tint.push(color.r,color.g,color.b)
  return links.length-1
 }
 function strip(a,b,flip=false,loop=false){
  if(flip)[a,b]=[b,a]
  for(let i=0;i<a.length-(loop?0:1);i++){
   const k=(i+1)%a.length
   index.push(a[i],a[k],b[i],b[i],a[k],b[k])
  }
 }
 // The raised placket and its shadow turn into the two rolled lapels.
 function placket(){
  let last
  const n=detail?20:42
  for(let i=0;i<=n;i++){
   const y=694+421*(i/n),x=-14+1.6*sin(i/n*4)
   const row=[[-5,-.4,.36],[-2,.8,.55],[0,2.1,1.1],[2,1.8,.95],[5,-.3,.82]].map(([u,h,c])=>pt(sample(x+u,y),h,'#b1b1b1',c))
   if(last)strip(last,row)
   last=row
  }
 }
 if(!buttons)placket()
 // Two separate pattern pieces leave an actual notch behind the fold.
 function panel(sign,pattern,upper){
  const steps=detail?[0,.09,.43,.84,.97,1]:[0,.03,.063,.10,.19,.33,.52,.71,.85,.938,.964,1]
  let last
  for(let i=0;i<pattern.length;i++){
   const [y,inside,outside,roll]=pattern[i]
   const row=steps.map(t=>{
    const x=sign*mix(inside,outside,t)
    const v=sample(x,y)
    const edge=min(t,1-t)
    const rise=roll*(.55+.45*sin(t*PI))+1.9*smooth(edge/.09)
    const fold=upper?2.5:0
    const light=(upper?1.06:1)*(.93+.13*sin(t*PI))*(i===0?.73:1)
    const wool=edge<.015?.48:edge<.046?.93:edge<.073?1.18:1
    return pt(v,edge<.01?-.7:2+rise+fold,'#e5e5e5',light*wool)
   })
   if(last)strip(last,row,sign<0)
   last=row
  }
 }
 if(!buttons)for(const s of [-1,1]){
  panel(s,[[1114,16,19,1],[1126,18,31,3],[1140,21,46,5],[1155,25,61,6],[1172,30,78,7],[1188,35,94,8],[1203,39,109,9],[1212,42,118,9],[1217,45,103,7],[1222,48,88,6],[1228,51,73,4],[1233,55,60,2]],false)
  panel(s,[[1222,86,92,5],[1227,67,98,6],[1232,50,104,8],[1240,47,114,10],[1246,49,109,10],[1255,53,102,9],[1265,58,93,8],[1275,63,84,6],[1284,69,76,4]],true)
 }
 const segments=detail?10:20
 function roundel(location,rings,n=segments){
  let last
  for(const [radius,height,base,c] of rings){
   if(radius===0){
    const centre=pt(location(0,0),height,base,c)
    for(let i=0;i<n;i++)index.push(last[i],last[(i+1)%n],centre)
   }else{
    const row=Array.from({length:n},(_,i)=>{
     const t=2*PI*i/n
     return pt(location(radius*cos(t),radius*sin(t)),height,base,c)
    })
    if(last)strip(last,row,false,true)
    last=row
   }
  }
 }
 if(buttons)for(const y of levels)for(const sign of [-1,1]){
  const x=sign*buttonX(y)
  const hit=sample(x,y)
  const dx=(sample(x+7,y).z-sample(x-7,y).z)/14
  const dy=(sample(x,y+7).z-sample(x,y-7).z)/14
  const local=(u,v)=>({x:x+u,y:y+v,z:hit.z+dx*u+dy*v,skin:hit.skin})
  roundel((u,v)=>sample(x+u,y+v-1.6),[[11,1.1,'#3b3d3f',1],[9,1.5,'#27282a',1],[0,1.6,'#232427',1]],detail?8:14)
  const bronze='#b59e7c'
  roundel(local,[[7.1,1.5,bronze,.33],[8.2,3.9,bronze,.68],[7.5,5.9,bronze,1.16],[6.5,6.1,bronze,1.26],[5.6,5.1,bronze,.67],[0,5.2,bronze,.95]])
  if(!detail)for(const sx of [-1,1])for(const sy of [-1,1]){
   roundel((u,v)=>local(u+sx*1.65,v+sy*1.65),[[1.04,5.32,'#443933',1],[0,5.38,'#272127',1]],6)
  }
 }
 const g=new T.BufferGeometry(),j=new T.Uint16BufferAttribute(new Uint16Array(links.length*4),4),w=new T.Float32BufferAttribute(new Float32Array(links.length*4),4)
 links.forEach((skin,i)=>setSkin(j,w,i,skin))
 for(const [key,data,size] of [['position',pos,3],['color',tint,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',j);g.setAttribute('skinWeight',w)
 g.setIndex(index);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
// SkeletonUtils.clone shares the original inverse-bind array until fitJoints.
// Cache only neutral geometry and release it with the loader cache entry.
const patterns=new WeakMap()
export function tailorCoat({parts,detail=0,sk}){
 const garment=parts.find(m=>m.material.name==='Góra • coat')
 const lapel=parts.find(m=>m.name.startsWith('Akcesoria_')&&m.material.name==='434141')
 if(!garment||!lapel)return
 sk??=garment.skeleton
 const skirt=parts.find(m=>m.material.name.startsWith('Spódnica'))
 const edging=parts.find(m=>m.name.startsWith('Akcesoria_')&&m.material.name==='373535')
 const owner=sk.boneInverses
 const pieces=[garment,skirt,edging,lapel]
 const stored=patterns.get(owner)
 let metal
 if(stored&&stored.detail===detail){
  pieces.forEach((m,i)=>{
   if(!m)return
   m.geometry.dispose()
   m.geometry=stored.shapes[i].clone()
  })
  metal=stored.buttons.clone()
 }else{
  lowerFit(garment,sk)
  if(skirt)lowerFit(skirt,sk,true)
  if(edging)lowerFit(edging,sk)
  const sample=reshape(garment,detail)
  lapel.geometry.dispose()
  lapel.geometry=fittings(sample,detail,false)
  metal=fittings(sample,detail,true)
  patterns.set(owner,{detail,shapes:pieces.map(m=>m?.geometry.clone()),buttons:metal.clone()})
 }
 garment.material.vertexColors=true
 lapel.material.dispose()
 lapel.material=new T.MeshStandardMaterial({name:'434141',vertexColors:true,side:T.DoubleSide,roughness:.72,metalness:.035})
 const buttons=new T.SkinnedMesh(metal,new T.MeshStandardMaterial({name:'Guziki · mosiądz',vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.26}))
 buttons.bind(sk,new T.Matrix4());buttons.name='Guziki_płaszcza'
 lapel.parent.add(buttons);parts.push(buttons)
 for(let i=parts.length-1;i>=0;i--){
  const m=parts[i]
  if(/^Pasmanteria_i_zapięcia_[345]$/.test(m.name)){
   m.removeFromParent();m.geometry.dispose();m.material.dispose();parts.splice(i,1)
  }
 }
}
