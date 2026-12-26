import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {makeCarry} from './carry.mjs'
import {modelDetail} from './quality.mjs'

const {abs,sin,cos,PI,pow,exp,max,min}=Math
const TAU=2*PI,V=(x,y,z)=>new T.Vector3(x,y,z),bell=x=>exp(-x*x)
const clamp=(x,a,b,d)=>Number.isFinite(x)?min(b,max(a,x)):d
const cut=(id,label,width,height,depth,drop,material,color)=>({id,label,width,height,depth,drop,material,color})
export const bagCuts=[
 cut('tote','Kufer',.405,.281,.126,.132,'grain','#412931'),
 cut('crescent','Półksiężyc',.334,.211,.102,.164,'suede','#885639'),
 cut('shopper','Shopper',.342,.355,.107,.173,'canvas','#c6ad83'),
 cut('satchel','Bagietka',.346,.161,.152,.184,'grain','#654436'),
 cut('barrel','Weekend',.431,.224,.19,.139,'canvas','#304845')
]
export const bagMaterials={grain:'Skóra licowa',suede:'Zamsz',canvas:'Płótno',spots:'Panterka'}
export function bagRecipe(input={}){
 const c=bagCuts.find(c=>c.id===input?.cut)||bagCuts[0]
 const size=clamp(input?.size,.68,1.18,1)
 return {cut:c.id,hand:input?.hand==='left'?'left':'right',size,
  color:/^#[0-9a-f]{6}$/i.test(input?.color)?input.color:c.color,
  material:Object.hasOwn(bagMaterials,input?.material)?input.material:c.material,
  drop:clamp(input?.drop,.092,.218,c.drop)}
}
function grainTexture(material){
 const n=128,a=new Uint8Array(n*n*4)
 let seed=341
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const w=(seed/4294967296-.5),twist=sin((x+y)*PI*.5)
  const value=material==='canvas'?211+18*cos(x*PI*.5)+12*cos(y*PI*.5)+8*twist+16*w:
   material==='suede'?223+53*w+5*twist:225+25*w+7*cos(x*TAU/8+sin(y*TAU/16))*sin(y*TAU/8)
  const l=min(255,value)
  a.set([l,l,l,255],4*(x+y*n))
 }
 if(material==='spots'){
  // Tile irregular, open rosettes with independent centres and nap.
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const h=i+4*j,phase=19.78*h
   const x0=32*i+16+6*sin(phase),y0=32*j+16+7*cos(2.94*phase)
   for(let dy=-18;dy<=18;dy++)for(let dx=-18;dx<=18;dx++){
    const u=dx/14,v=dy/10,angle=Math.atan2(v,u)
    const r=Math.hypot(u,v)+.13*sin(3*angle+phase)+.11*sin(5*angle-phase)+.06*cos(dx*23-dy*12)
    if(r>1)continue
    const stripe=r>.49+.16*cos(3*angle)&&sin(2*angle+phase)<.89
    const value=(stripe?.055:r>.63?.83:.44)+.042*sin(2*dx+5*dy)
    const k=4*((Math.round(x0)+dx+n)%n+n*((Math.round(y0)+dy+n)%n))
    for(let b=0;b<3;b++)a[k+b]*=value*(1-b*.127)
   }
  }
 }
 const m=new T.DataTexture(a,n,n)
 m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true;m.anisotropy=4
 m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true
 return m
}

// The handle is authored at the origin. Size changes the bag, not the hand.
export function makeBag(input={},detail=0){
 const r=bagRecipe(input),l=modelDetail(detail),c=bagCuts.find(a=>a.id===r.cut)
 const width=c.width*r.size,height=c.height*r.size,depth=c.depth*r.size
 const dims={width,height,depth,drop:r.drop,hand:r.hand}
 const h=height,w=width/2,d=depth/2,drop=r.drop
 const mini=r.cut==='satchel',soft=r.cut==='crescent',sport=r.cut==='barrel'||mini,shop=r.cut==='shopper'
 const pieces=[[],[],[]],group=new T.Group()
 group.name='Torba • '+c.label
 const base=new T.Color(r.color),edge=mini?new T.Color('#a16137'):shop||sport?new T.Color('#492e26'):base.clone().multiplyScalar(.56)
 const trim=new T.Color('#d6a467'),thread=new T.Color('#cfae88').lerp(base,.54)
 const map=l<2?grainTexture(r.material):null
 if(mini&&map&&r.material!=='spots'){
  const {data,width:n}=map.image
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=4*(i+n*j)
   const x=(i+.5)/n*2-1,y=(j+.5)/n*2-1
   const stem=abs(abs(x)-.27-.37*y)
   const split=abs(abs(x)-.26+.36*y)
   const petal=abs(abs(x)+abs(y)-1.48)
   if(((stem<.051||split<.046)&&abs(y)<.53)||(petal<.06&&max(abs(x),abs(y))<.96)){
    data[k]=255;data[k+1]=247;data[k+2]=185
   }else{data[k]*=.54;data[k+1]*=.53;data[k+2]*=.48}
  }
 }
 const materials=[
  new T.MeshStandardMaterial({name:'Poszycie',vertexColors:true,map,bumpMap:l===0?map:null,bumpScale:.00012,
   roughness:({canvas:.89,grain:.5,suede:.83,spots:.71})[r.material],side:T.DoubleSide}),
  new T.MeshStandardMaterial({name:'Rymarstwo',vertexColors:true,roughness:.48}),
  new T.MeshStandardMaterial({name:'Okucia',vertexColors:true,metalness:.8,roughness:.28})
 ]
 function part(g,tint,bucket=1){
  const n=g.attributes.position.count
  if(!g.attributes.color){
   const a=new Float32Array(n*3)
   for(let i=0;i<n;i++)tint.toArray(a,3*i)
   g.setAttribute('color',new T.BufferAttribute(a,3))
  }
  if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
  pieces[bucket].push(g.index?g.toNonIndexed():g)
  if(g.index)g.dispose()
 }
 function tube(pts,radius,tint=edge,bucket=1,segments=12,closed=false){
  const path=new T.CatmullRomCurve3(pts,closed)
  part(new T.TubeGeometry(path,segments,radius,[6,4,3,3][l],closed),tint,bucket)
 }
 function block(x,y,z,sx,sy,sz,tint=edge,bucket=1,lean=0){
  const g=!l&&max(sx,sy,sz)>.024?new RoundedBoxGeometry(sx,sy,sz,1,.002):new T.BoxGeometry(sx,sy,sz)
  part(g.rotateZ(lean).translate(x,y,z),tint,bucket)
 }
 const N=[64,28,16,10][l],M=[24,10,5,3][l]
 const power=sport?3.7:shop?6:5.4
 function profile(t,a){
  const b=cos(a),f=sin(a),q=pow(abs(b)**power+abs(f)**power,-1/power)
  const u=b*q,v=f*q
  const taper=soft?.65+.34*Math.sqrt(max(0,1-(1-t)**2)):shop?.84+.16*t:sport?.94+.06*sin(PI*t):1-.159*t
  const fullness=sport?.39+.61*sin((t*.91+.04)*PI)**.56:soft?.43+.57*sin(PI*t)**.54:
    1-.41*t**3+.026*sin(TAU*t)
  const end=abs(u)**8,gusset=bell(v/.42)*end*t**2
  const fall=(1-u*u)*(soft?.38:shop?.072:sport?.045:.036)
  const pressure=bell((abs(u)-.56)/.17)*t**4
  const fold=.0045*sin(9*t+2.1*u+4*abs(u))*bell((abs(u)-.77)/.26)+
    .003*sin(24*t+6*u+2*v)*bell((t-.18)/.2)+.0023*sin(16*u-t*4)*t**3
  const rumple=fold*(soft||shop?1.8:1)
  const x=w*u*(taper-.115*gusset)*(1-.041*bell(t/.048))
  const y=-drop-h*(1-t+fall*t*t+(soft?-.30*u*u*(1-t):0))+.003*sin(u*6+v)*t
  const z=v*(d*(fullness-.12*pressure)+rumple)*(1-.072*bell(t/.048))
  const light=1-.33*gusset-.21*pressure-.24*bell(t/.075)-.17*end+.12*rumple/.007
  return {point:V(x,y,z),light}
 }
 const xyz=[],color=[],uv=[],ix=[]
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
  const t=(1-cos(PI*j/M))*.5
  const {point:p,light}=profile(t,TAU*i/N)
  xyz.push(p.x,p.y,p.z);color.push(base.r*light,base.g*light,base.b*light)
  uv.push(...(r.material==='spots'?[i/N*7,t*2]:[i/N*(mini?16:10),t*(mini?4:3)]))
  const k=j*(N+1)+i
  if(i<N&&j<M)ix.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)
 }
 for(const j of [0,M]){
  const off=(N+1)*j
  // Bridge matching points across the opening. A flat fan would fill in
  // the characteristic dips at the zipper and the curved base.
  for(let i=0;i<N/2;i++){
   const a=off+i,b=off+i+1,c=off+N-i,d=off+N-i-1
   if(i>0)ix.push(...(j?[a,c,b]:[a,b,c]))
   if(i+1<N/2)ix.push(...(j?[c,d,b]:[c,b,d]))
  }
 }
 const body=new T.BufferGeometry()
 for(const [key,a,n] of [['position',xyz,3],['color',color,3],['uv',uv,2]])body.setAttribute(key,new T.Float32BufferAttribute(a,n))
 body.setIndex(ix);body.computeVertexNormals();part(body,base,0)
 const loop=t=>Array.from({length:N},(_,i)=>profile(t,TAU*i/N).point)
 if(l<2){
  tube(loop(1),.0035,edge,1,N,true)
  if(!l){
   tube(loop(.977),.00073,thread,1,N,true)
   tube(loop(.017),.0025,edge,1,N,true)
   for(const a of [.77,-.77,PI-.77,PI+.77]){
    tube(Array.from({length:15},(_,j)=>profile(j/14,a).point),.0019,edge,1,16)
   }
  }
 }
 const ring=soft?.84:shop?.55:mini?.49:.59
 for(const s of [-1,1]){
  if(l>=2&&s===-1)continue
  const strap=[]
  for(const k of [-1,1]){
   const a=Math.atan2(s,k*ring)
   const p=profile(1,a).point
   const x=p.x,y=p.y+.002,z=p.z+s*.006
   const point=V(x,y+.005,z)
   const ctrl=mini?V(x*1.29,-drop*.36,s*.034):V(.65*x,-drop*.39,s*.013)
   const neck=mini?V(.059*k,-.021,s*.017):V(.028*k,-.002,s*.0034)
   if(k===-1)strap.push(point,ctrl,neck,V(0,0,s*.0034))
   else strap.push(neck,ctrl,point)
   if(l<2){
    part(new T.TorusGeometry(.0107,.0021,l?3:6,l?8:16).translate(x,y,z),trim,2)
    const tab=Array.from({length:9},(_,i)=>{
     const pt=profile(1-i*(shop||sport?.125:.031),a).point
     pt.z+=s*.004;return pt
    })
    tube(tab,shop||sport?.011:.0087,edge,1,l?5:12)
    if(!l){
     for(const side of [-1,1])tube(tab.map(t=>t.clone().add(V(side*.005,0,s*.0067))),.00073,thread,1,12)
     const nail=tab[shop||sport?1:6]
     part(new T.SphereGeometry(.0036,8,5).scale(1,1,.62).translate(nail.x,nail.y,nail.z+s*.0086),trim,2)
     if(!shop&&!sport)block(x,y+.015,z,.014,.017,.011)
    }
   }
  }
  tube(strap,l>1?.008:.0063,edge,1,[32,16,9,6][l])
  if(!l)tube(strap.map(p=>p.clone().add(V(0,0,s*.0057))),.00065,thread,1,32)
 }
 if(l<2){
  if(mini){
   for(const side of [-1,1]){
    for(const dir of [-1,1]){
     const seam=[]
     for(let j=0;j<=16;j++){
      const t=j/16
      const p=profile(t,Math.atan2(side,dir*.49)).point
      p.z+=side*.002;seam.push(p)
     }
     tube(seam,.007,edge,1,l?7:16)
    }
   }
   if(!l){
    const p=profile(.91,Math.atan2(1,-.49)).point
    for(let i=0;i<4;i++)part(new T.TorusGeometry(.009,.0018,4,10).rotateY(i%2*.9).translate(p.x-.008-i*.004,p.y-i*.014,p.z+.024+i*.005),trim,2)
    part(new T.TorusGeometry(.017,.004,5,16).translate(p.x-.021,p.y-.061,p.z+.042),trim,2)
   }
  }
  const seam=Array.from({length:19},(_,i)=>{
   const p=profile(1,Math.atan2(1,(i-9)/8)).point
   p.z=0;p.y+=.001;return p
  })
  tube(seam,.004,edge,1,l?10:21)
  if(!l)tube(seam.map(p=>p.clone().add(V(0,.0036,0))),.0013,trim,2,22)
  const stamp=profile(.82,PI/2).point
  block(0,stamp.y,stamp.z+.001,.036,.012,.003,edge)
  for(const s of [-1,1]){
   block(s*.0065,stamp.y,stamp.z+.003,.012,.002,.0016,trim,2,s*.40)
   block(s*.004,stamp.y-.0036,stamp.z+.003,.007,.0012,.0016,trim,2,s*.39)
  }
  if(!l&&!soft){
   const p=profile(1,Math.atan2(1,-ring)).point
   const tag=p.clone().add(V(-.033,-.092,.027))
   tube([p.clone().add(V(0,0,.009)),p.clone().add(V(-.015,.009,.014)),tag],.0032,edge,1,16)
   block(tag.x,tag.y,tag.z,.029,.054,.007,edge,1,-.28)
   block(tag.x,tag.y+.004,tag.z+.004,.021,.023,.002,base,1,-.28)
   block(tag.x+.005,tag.y+.018,tag.z+.004,.006,.004,.002,trim,2)
   for(const s of [-1,1])for(const k of [-1,1])
    block(s*w*.67,-drop-h-.001,k*d*.62,.014,.006,.013,trim,2)
  }
 }
 let triangles=0,disposed=false
 pieces.forEach((batch,i)=>{
  if(!batch.length)return
  const g=mergeGeometries(batch)
  for(const part of batch)part.dispose()
  const mesh=new T.Mesh(g,materials[i])
  mesh.castShadow=mesh.receiveShadow=true;mesh.name=materials[i].name
  group.add(mesh);triangles+=g.attributes.position.count/3
 })
 group.userData.bag=r
 function dispose(){
  if(disposed)return
  disposed=true;group.removeFromParent()
  for(const m of group.children)m.geometry.dispose()
  for(const mat of materials)mat.dispose()
  map?.dispose()
 }
 return {group,settings:r,dims,triangles,dispose}
}

const worn=new WeakMap()
export function attachBag(actor,input={}){
 const {root,attachments}=actor
 if(!attachments)throw Error('Brak obsługi dodatków w tej wersji szkieletu')
 worn.get(root)?.dispose()
 if(!input||input.cut==='none')return null
 const bag=makeBag(input,actor.detail)
 const carry=makeCarry(actor,bag.group,bag.dims)
 if(actor.cup&&bag.settings.hand==='left'){
  const hold=carry.update,elbow=actor.skeleton.getBoneByName('LeftForeArm'),wrist=actor.skeleton.getBoneByName('LeftHand')
  carry.update=(time,mode)=>{
   if(mode!=='pose'||!actor.cup.userData.enabled)return hold(time,mode)
   const anchor=elbow.getWorldPosition(V()).lerp(wrist.getWorldPosition(V()),.19)
   actor.root.worldToLocal(anchor)
   const g=bag.group
   g.visible=true
   g.position.copy(anchor).add(V(.014,actor.rig.getObjectByName('A10_Koszula')?.visible?.046:.067,.034))
   if(actor.recipe.source==='A02'){
    g.position.copy(anchor).add(V(.014,.053,.021))
    g.rotation.set(.09,-1.27,-.11,'YXZ')
   }else g.rotation.set(.13,-.28,.306,'YXZ')
   g.updateMatrixWorld(true)
  }
 }
 root.add(bag.group)
 let removed=false
 const handle={...bag,...carry,dispose(){
  if(removed)return
  removed=true;carry.reset();attachments.delete(handle)
  worn.delete(root);bag.dispose()
 }}
 attachments.add(handle);worn.set(root,handle)
 carry.update(0,'pose')
 return handle
}

