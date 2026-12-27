import * as T from 'three'
import {drawCap} from './print.mjs'
import {fabric} from './kit.mjs'

const {PI,abs,sin,cos,min,max}=Math,tau=PI*2
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const options=new WeakMap()

// Head-relative rigid surfaces. Dimensions in millimetres in A12 bind space.
function form(actor,name,label){
 const p=[],col=[],ix=[],uv=[],si=[],sw=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 function panel(n,m,fn,tint,map=false){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=p.length/3,u=i/n,v=j/m,[x,y,z]=fn(u,v)
   p.push(x*.001,y*.001,z*.001)
   si.push(head,0,0,0);sw.push(1,0,0,0)
   const c=typeof tint==='function'?tint(u,v):tint
   if(typeof c==='number')col.push(c,c,c)
   else col.push(c.r,c.g,c.b)
   if(map)uv.push(.5+x/112,.5+(1596-y)/104)
   else uv.push(.018,.021)
   if(i<n&&j<m){
    const l=k+m+1
    ix.push(k,l,k+1,l,l+1,k+1)
   }
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',p,3],['color',col,3],['uv',uv,2],['skinWeight',sw,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const mat=new T.MeshStandardMaterial({name:label,side:T.DoubleSide,roughness:.89,vertexColors:true})
  const m=new T.SkinnedMesh(g,mat)
  m.name=name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true
  m.bind(actor.skeleton,new T.Matrix4())
  actor.rig.add(m)
  actor.diagnostics.draws++
  actor.diagnostics.triangles+=ix.length/3
  return m
 }
 return {panel,finish}
}
function rim(a){return 1548+16*cos(a)-7*max(0,-cos(a))}
function crown(a,v,offset=0){
 const h=PI*.5*v,r=cos(h)**.58,f=cos(a),seam=.9*cos(6*a)*sin(h*2)
 const y=rim(a)
 return [(93+seam+offset)*sin(a)*r,y+(1658-y)*sin(h)+offset*sin(h),
 52+(117+offset+seam)*f*r+6*max(0,f)*(1-v)]
}
function cap(actor){
 const {panel,finish}=form(actor,'A12_Czapka','Czapka • atrament')
 const d=actor.detail,n=[14,8,6,4][d],rows=[12,7,5,4][d]
 for(let i=0;i<6;i++){
  const arc=(u,v)=>crown(tau*(i+u-.5)/6,v)
  panel(n,rows,arc,(u,v)=>.85+.14*sin(PI*u)+.05*v,i===0)
  if(d<2){
   panel(1,rows,(u,v)=>crown(tau*(i-.5)/6+(u-.5)*.021,v,.61),.65)
   for(const s of [-1,1])panel(1,rows,(u,v)=>crown(tau*(i-.5)/6+.023*s+(u-.5)*.006,v,.8),1.42)
  }
 }
 panel(n*6,1,(u,v)=>crown(tau*u,0,1.2).map((x,k)=>k===1?x+v*5-3:x),.72)
 panel(n*6,1,(u,v)=>crown(tau*u,0,1.2-15*v).map((x,k)=>k===1?x-3:x),.5)
 // Slight curl, rounded corners and a stitched edge around the peak.
 function peak(u,v,dy=0){
  const a=2*u-1,q=1-a*a
  return [a*(90+4*sin(PI*v)),1564-10*a*a-v*(10+6*a*a)+1.4*sin(PI*v)+dy,83+84*q+v*(37+8*q+22*Math.sqrt(max(0,q)))]
 }
 panel(n*2,d>1?2:6,peak,.92)
 panel(n*2,1,(u,v)=>peak(u,1,-v*3),.62)
 panel(n*2,2,(u,v)=>peak(u,v,-3),.51)
 for(const s of [0,1])panel(4,1,(u,v)=>peak(s,u,-v*3),.66)
 if(!d)for(let k=0;k<4;k++)panel(n*2,1,(u,v)=>peak(u,.94-k*.05+.008*v,.31),1.34)
 panel(d?8:16,3,(u,v)=>[6*cos(tau*u)*(1-.66*v),1657+4*v,52+6*sin(tau*u)*(1-.66*v)],.74)
 const mesh=finish()
 mesh.material.color.set('#192039')
 fabric(mesh.material,ctx=>{
  ctx.fillStyle='#192039';ctx.fillRect(0,0,1024,1024)
  ctx.save();ctx.translate(217,443);ctx.scale(590/1024,138/1024);drawCap(ctx);ctx.restore()
 },[1024,512,256,128][d])
}

function moustache(actor){
 const {panel,finish}=form(actor,'A12_Was','Wąs • orzech')
 const level=actor.detail
 const colors=['#765542','#664533','#85624d','#4e3529','#916951'].map(h=>new T.Color(h))
 function line(u,v){
  const a=abs(u),x=25.2*u*(.84+.16*v)
  const y=1487.5-8*a*a-3.6*Math.exp(-82*a*a)+.52*u+.21*sin(27*u)
   -v*(6.45+3.45*sin(PI*a)-3.5*a*a-1.7*Math.exp(-104*a*a))
  const z=161.8-14.1*(abs(x)/24)**1.68+2.55*sin(PI*v)+1.3*(1-v)
  return [x,y,z]
 }
 panel([34,19,14,10][level],level?3:6,(u,v)=>line(u*2-1,v),(u,v)=>colors[v<.18||v>.89||abs(u-.5)<.055?2:0])
 const n=[92,42,18,8][level]
 for(let i=0;i<n;i++){
  const u=(i+.52)/n*2-1,s=Math.sign(u)
  panel(level?2:4,1,(t,v)=>{
   const p=line(u-s*(1-t)*.128+(v-.5)*.041*(1-t),t)
   p[1]-=t*t*(1.1+1.25*sin(81*i));p[2]+=.26+.26*cos(71*i)
   return p
  },colors[i%5])
 }
 const m=finish(),g=m.geometry,p=g.attributes.position
 const delta=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
 delta.name='mouthSmile'
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)/.025
  delta.setXYZ(i,.001*x,.001+.004*x*x,-.0017*x*x)
 }
 g.morphAttributes.position=[delta];g.morphTargetsRelative=true;m.updateMorphTargets()
 const face=actor.rig.getObjectByName('A12_•_Grzesiek_1')
 actor.attachments.add({reset(){m.morphTargetInfluences[0]=0},update(){
  m.morphTargetInfluences[0]=face.morphTargetInfluences[face.morphTargetDictionary.mouthSmile]
 }})
}
// At long range the separate curls reduce to small open triangles. Fill
// the backs of the locks by bringing the continuous scalp closer to them.
function dense(g,d){
 const p=g.attributes.position,ix=g.index.array
 const ids=Int32Array.from({length:p.count},(_,i)=>i),root=i=>ids[i]===i?i:(ids[i]=root(ids[i]))
 for(let i=0;i<ix.length;i+=3){ids[root(ix[i])]=root(ix[i+1]);ids[root(ix[i+2])]=root(ix[i+1])}
 const counts=new Uint32Array(p.count)
 for(let i=0;i<ix.length;i+=3)counts[root(ix[i])]++
 const base=counts.indexOf(Math.max(...counts))
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
  const amount=[.41,.56,.72,1][d]*Math.min(1,Math.max(0,(.135-z)/.08))
  const f=root(i)===base?1+amount*.195:1-amount*.067
  p.setXYZ(i,x*f,y+Math.max(0,y-1.566)*(f-1)*.52,.052+(z-.052)*f)
 }
}
function hair(actor){
 const m=actor.rig.getObjectByName('Hair_curls'),full=m.geometry
 dense(full,actor.detail)
 const p=full.attributes.position,active=new Uint8Array(p.count)
 const trim=full.clone(),q=trim.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const a=Math.atan2(x/93,(z-52)/117)
  const base=rim(a)
  // Compress only the tips, retaining the entire cap around the skull.
  const u=x-.4*Math.sign(x)*max(0,abs(x)-90),back=z+.44*max(0,-62-z)
  const drop=smooth((abs(x)-52)/39)*smooth((y-1482)/45)*smooth((1660-y)/64)
  const h=y-25*drop
  p.setXYZ(i,u*.001,(h-.44*max(0,h-1652))*.001,back*.001)
  const r=Math.hypot(x/93,(z-52)/117)
  const tip=smooth((base-h+4)/34)
  const factor=min(.95,(1.02-.14*smooth((h-base+15)/17))/max(.05,r))
  q.setXYZ(i,x*(factor-.064*tip)*.001,min(base+12,h+5*tip)*.001,
   (52+(z-52)*factor-8*tip*smooth((z+23)/65))*.001)
  active[i]=h<base+6
 }
 const ix=full.index.array,out=[]
 for(let i=0;i<ix.length;i+=3)if(active[ix[i]]||active[ix[i+1]]||active[ix[i+2]])out.push(ix[i],ix[i+1],ix[i+2])
 trim.setIndex(out)
 for(const g of [full,trim]){g.computeBoundingBox();g.computeBoundingSphere()}
 options.set(actor,{m,full,trim})
 actor.attachments.add({reset(){},update(){},dispose(){
  if(m.geometry!==full)full.dispose()
  if(m.geometry!==trim)trim.dispose()
  options.delete(actor)
 }})
 underCap(actor,true)
}
export function underCap(actor,on){
 const {m,full,trim}=options.get(actor)
 const g=on?trim:full
 if(g===m.geometry)return
 actor.diagnostics.triangles+=(g.index.count-m.geometry.index.count)/3
 actor.diagnostics.hairTriangles=g.index.count/3
 m.geometry=g;m.boundingBox=m.boundingSphere=null
}
export function headwear(actor){
 hair(actor);cap(actor);moustache(actor)
}
