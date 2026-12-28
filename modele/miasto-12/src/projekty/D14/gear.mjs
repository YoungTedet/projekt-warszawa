import * as T from 'three'

const {PI,sin,cos,abs,min,max}=Math
const TAU=2*PI,V=(x,y,z)=>new T.Vector3(x,y,z)
const frameOptions=new WeakMap()
const colors=new Map()

// Shared geometry for one rigid item. All distances in this module are mm.
function form(actor,name,label){
 const p=[],rgb=[],index=[],si=[],sw=[]
 const sk=actor.skeleton,head=sk.bones.findIndex(b=>b.name==='Head')
 const level=actor.detail
 function vertex(v,hex,value=1){
  const k=p.length/3
  p.push(v.x*.001,v.y*.001,v.z*.001)
  if(!colors.has(hex))colors.set(hex,new T.Color(hex))
  const c=colors.get(hex)
  rgb.push(value*c.r,value*c.g,value*c.b)
  si.push(head,0,0,0);sw.push(1,0,0,0)
  return k
 }
 function sheet(n,m,fn,tint){
  const start=p.length/3
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const u=i/n,v=j/m
   const color=typeof tint==='function'?tint(u,v):tint
   const a=vertex(fn(u,v),color)
   if(i<n&&j<m){
    const b=a+m+1
    index.push(a,b,a+1,b,b+1,a+1)
   }
  }
  return start
 }
 function tube(path,n,w,c,flat=1){
  const spline=new T.CatmullRomCurve3(path.map(q=>V(...q)))
  const frame=spline.computeFrenetFrames(n,false)
  const centers=Array.from({length:n+1},(_,i)=>spline.getPointAt(i/n))
  sheet(n,level?4:6,(u,v)=>{
   const i=Math.round(n*u),a=v*TAU
   return centers[i].clone().addScaledVector(frame.normals[i],w*cos(a)).addScaledVector(frame.binormals[i],w*flat*sin(a))
  },c)
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',p,3],['color',rgb,3],['skinWeight',sw,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
  const mat=new T.MeshStandardMaterial({name:label,vertexColors:true,roughness:.48,metalness:.06,side:T.DoubleSide})
  const m=new T.SkinnedMesh(g,mat)
  m.name=name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true
  m.bind(sk,new T.Matrix4())
  actor.rig.add(m)
  actor.diagnostics.draws++
  actor.diagnostics.triangles+=index.length/3
  return m
 }
 return {sheet,tube,finish}
}

const black='#172330',padding='#20252a',trim='#548798'
function rim(a){
 const front=cos(a)
 return 1727+14*front-30*max(0,-front)**2+5*cos(2*a)
}

// Keep the full crew cut for the uncovered head and a compact, separately
// indexed nape-and-temples mesh under the helmet. Both share the material.
const hairOptions=new WeakMap()
function prepareHair(actor){
 const mesh=actor.rig.getObjectByName('Hair_crew')
 if(!mesh)return
 const full=mesh.geometry,p=full.attributes.position,ix=full.index.array
 const keep=new Uint8Array(p.count),lookup=new Int32Array(p.count).fill(-1)
 const used=[],ids=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const a=Math.atan2(x/96,(z-52)/124)
  // Soft, slightly irregular neckline below the rear retention band.
  if(y<1685&&z<22){
   const t=min(1,(1685-y)/39)*min(1,(22-z)/20)
   p.setY(i,(y-t*(11+2*cos(.31*x)+2*sin(.83*x)))*.001)
   p.setZ(i,(z+t*(4+1.5*sin(.21*x)))*.001)
  }
  keep[i]=y<rim(a)+9
 }
 full.computeBoundingBox();full.computeBoundingSphere()
 const trim=new T.BufferGeometry()
 for(let i=0;i<ix.length;i+=3){
  if(!keep[ix[i]]&&!keep[ix[i+1]]&&!keep[ix[i+2]])continue
  for(let j=i;j<i+3;j++){
   const k=ix[j]
   if(lookup[k]===-1){lookup[k]=used.length;used.push(k)}
   ids.push(lookup[k])
  }
 }
 for(const [name,attr] of Object.entries(full.attributes)){
  const n=attr.itemSize,packed=new T.BufferAttribute(new attr.array.constructor(used.length*n),n,attr.normalized)
  for(let i=0;i<used.length;i++)packed.copyAt(i,attr,used[i])
  trim.setAttribute(name,packed)
 }
 trim.setIndex(ids);trim.computeBoundingBox();trim.computeBoundingSphere()
 hairOptions.set(actor,{mesh,full,trim})
 actor.attachments.add({
  reset(){},update(){},
  dispose(){
   if(mesh.geometry!==trim)trim.dispose()
   if(mesh.geometry!==full)full.dispose()
   hairOptions.delete(actor)
  }
 })
 underHelmet(actor,true)
}
export function underHelmet(actor,on){
 const state=hairOptions.get(actor)
 if(!state)return
 const {mesh,full,trim}=state,g=on?trim:full
 if(mesh.geometry===g)return
 actor.diagnostics.triangles+=(g.index.count-mesh.geometry.index.count)/3
 actor.diagnostics.hairTriangles=g.index.count/3
 mesh.geometry=g
 mesh.boundingBox=mesh.boundingSphere=null
}

function helmet(actor){
 const {sheet,tube,finish}=form(actor,'D14_Kask','Kask • Wisła Trail')
 const level=actor.detail,n=[52,32,20,16][level],rows=[14,8,5,4][level]
 // A deeper rear shell, clearance above the ear and a low swept peak.
 function shell(a,v,t=0){
  const h=PI*.5*v,c=cos(h)**.82,r=sin(h)
  const y=rim(a)
  return V((96+t)*sin(a)*c,y+(1836-y)*r+t*r,52+(124+t)*cos(a)*c+7*(1-v))
 }
 sheet(n,rows,(u,v)=>shell(TAU*u,v),padding)
 sheet(n,1,(u,v)=>shell(TAU*u,0,2).add(V(0,-13+13*v,0)),black)
 sheet(n,1,(u,v)=>shell(TAU*u,0,2-16*v).add(V(0,-13,0)),padding)
 // Raised panels sit over dark channels that narrow towards the crown.
 const lobes=level>1?8:12
 for(let k=0;k<lobes;k++){
  const center=TAU*k/lobes
  sheet(rows,level>1?2:5,(u,v)=>{
   const span=.465-.15*sin(PI*u)**1.5
   const a=center+TAU/lobes*(v-.5)*2*span+.11*sin(center)*sin(PI*u)
   return shell(a,.015+.982*u,5+3*sin(PI*v)+1.2*sin(PI*u))
  },(u,v)=>v===0||v===1?'#193748':abs(sin(center))>.48?'#24648a':'#245477')
 }
 // Continuous lower binding crossing the panel ends.
 sheet(n,2,(u,v)=>shell(TAU*u,.008+.082*v,9),(_,v)=>v===0?'#142d43':'#29719a')
 for(const s of [-1,1]){
  sheet(level?6:15,2,(u,v)=>shell(s*(1.16+1.23*u),.155+.107*u+(.063-.037*u)*v,10),trim)
  sheet(level?5:10,1,(u,v)=>shell(s*(1.2+.63*u),.122+.101*u+.013*v,10.4),'#dbe6dd')
 }
 function brim(u,v){
  const side=2*u-1,q=1-side*side
  return V(97*side*(1+.035*v),1735-2*v+9*q+2*sin(PI*v),118+60*q+38*v*(.5+.5*q))
 }
 sheet(n/2,level>1?1:3,brim,'#13232a')
 sheet(n/2,1,(u,v)=>brim(u,1).add(V(0,3*v,0)),trim)
 for(const s of [-1,1]){
  const arc=(a,b,c)=>[a*s,b,c]
  const yoke=[arc(90,1728,84),arc(79,1674,74),arc(64,1626,79),arc(39,1590,108),arc(0,1583,119)]
  tube(yoke,level>1?5:12,4.2,black,1.52)
  tube([arc(72,1709,-2),arc(68,1663,14),arc(65,1641,49),arc(64,1626,79)],level>1?4:8,3.8,black,1.39)
  if(level<2){
   tube([arc(66,1633,79),arc(58,1619,87)],2,6.2,'#345466',1.33)
   tube([arc(36,1590,112),arc(18,1585,119)],3,6.5,padding,1.18)
  }
 }
 if(!level)tube([[20,1586,122],[30,1578,123],[32,1554,117]],6,3.3,black,1.6)
 return finish()
}

// The same curved shield can live either on the helmet or over the eyes.
function shades(actor){
 const {sheet,tube,finish}=form(actor,'D14_Okulary','Okulary • Przełaj')
 const n=[36,20,14,10][actor.detail]
 function point(u,v){
  const a=2*u-1,x=84*a*(.93+.055*v)
  const lower=1687+6*abs(a)**4+12*max(0,1-abs(a)*4.7)
  const top=1725+3*(1-a*a)
  return V(x,lower+(top-lower)*v,180-49*a*a-5*v)
 }
 sheet(n,actor.detail?3:7,point,(u,v)=>v>.78?'#12333a':v>.45?'#1a4a4b':v>.25?'#194448':'#10292e')
 for(const v of [0,1])tube(Array.from({length:n+1},(_,i)=>point(i/n,v).toArray()),n,2.4,'#1c766e')
 for(const u of [0,1]){
  const s=u?1:-1
  const p=point(u,.72)
  tube([point(u,0).toArray(),p.toArray(),point(u,1).toArray()],3,2.7,'#226b65')
  tube([p.toArray(),[83*s,1719,100],[86*s,1713,55],[83*s,1698,22]],actor.detail?3:8,3.1,'#17464a',1.4)
  tube([[81*s,1720,126],[84*s,1720,104]],2,3.9,'#52b3a5')
 }
 const mesh=finish(),g=mesh.geometry
 mesh.material.roughness=.23;mesh.material.metalness=.31
 const face=g.attributes.position.clone(),onTop=face.clone()
 for(let i=0;i<face.count;i++){
  const z=face.getZ(i),back=Math.max(0,(.135-z)/.12)
  onTop.setXYZ(i,face.getX(i)*(1.02+.21*back),face.getY(i)+.074-.014*back,z+.014)
 }
 frameOptions.set(mesh,{face,onTop,up:false})
 moveShades(mesh,true)
}
export function moveShades(mesh,up){
 const state=frameOptions.get(mesh)
 if(!state)return
 const g=mesh.geometry,p=up?state.onTop:state.face
 if(state.up===up)return
 state.up=up
 g.attributes.position.copyArray(p.array)
 g.attributes.position.needsUpdate=true
 g.computeVertexNormals();g.computeBoundingSphere()
}

// Build after mesh reduction so that the lip line stays continuous even in the crowd.
function moustache(actor){
 const {sheet,finish}=form(actor,'D14_Was','Wąs • kasztan')
 const level=actor.detail
 function arc(u,t){
  const a=abs(u),k=1-t
  const x=38*u*(.87+.13*t)
  const top=1655-14*a*a-2.1*Math.exp(-300*a*a)
  const lower=1638-12*a*a+1.6*cos(a*PI*2)
  const y=top*k+lower*t
  const z=168.8-19.7*(abs(x)/38)**1.62+6.6*sin(PI*t)+1.2*k-1.6*t-1.4*a**4
  return V(x,y,z)
 }
 sheet([36,24,16,12][level],[7,5,4,3][level],(u,t)=>arc(2*u-1,t),
  (u,t)=>t<.14||t>.94?'#342622':t>.71?'#423028':'#51372a')
 let state=7331
 const rand=()=>((state=(state*1664525+1013904223)>>>0)/4294967296)
 const density=[94,49,22,10][level]
 for(const s of [-1,1])for(let i=0;i<density;i++){
  const start=(i+rand())/density
  const root=max(0,start-.1-.08*rand()),end=.9+.28*rand(),width=(.4+rand()*.45)/(level?22:34)
  const c=['#3b2b24','#392720','#432e24','#654938','#54382a','#674a38'][i%6]
  sheet(level?3:6,1,(t,v)=>{
   const u=root+(start-root)*t+.019*sin(PI*t)
   const p=arc(s*(u+width*(v-.5)*(1-t)),min(1,t*end))
   p.z+=.45+.4*sin(PI*t)
   p.y-=13*max(0,t*end-1)
   return p
  },c)
 }
 const mesh=finish()
 mesh.material.roughness=.83;mesh.material.metalness=0
 // The ends follow the raised corners of the mouth. The center stays
 // anchored to the philtrum when the rider laughs.
 const g=mesh.geometry,p=g.attributes.position
 const delta=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
 delta.name='mouthSmile'
 for(let i=0;i<p.count;i++){
  const a=p.getX(i)/.038,h=max(0,min(1,(1.656-p.getY(i))/.019))
  delta.setXYZ(i,.0017*a,.0004+h*(.0017+.005*abs(a)**1.25),-.003*a*a*h)
 }
 g.morphAttributes.position=[delta];g.morphTargetsRelative=true
 mesh.updateMorphTargets();g.computeBoundingSphere()
}

export function fitGear(actor){
 const old=[]
 actor.rig.traverse(m=>{
  if(m.isMesh&&['27385a','151f32','201e23'].includes(m.material.name)&&m.name.startsWith('Twarz_i_nakrycie'))old.push(m)
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.material.dispose();m.geometry.dispose()
 }
 prepareHair(actor);moustache(actor);helmet(actor);shades(actor)
}
