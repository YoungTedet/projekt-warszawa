import {
 BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,MeshStandardMaterial,
 DoubleSide,DataTexture,RepeatWrapping,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter
} from 'three'

const {min,max,sin,cos,abs,sign,PI}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>Math.exp(-x*x)
const styles=['plaid','white','ink','oxford']

// A 116 mm repeat, with a different warp and weft colour on the flannel.
// The finer diagonal threads are averaged out by the mip chain at distance.
function cotton(style){
 const n=384,data=new Uint8Array(n*n*4)
 const band=t=>{
  const d=abs(t-.5)
  if(d<.009||abs(d-.3)<.009)return [211,168,103]
  if(abs(d-.21)<.014||abs(d-.252)<.009)return [169,169,137]
  if(d<.093)return [125,47,37]
  if(d<.163||d>.408)return [35,49,49]
  return [77,34,32]
 }
 for(let j=0;j<n;j++){
  const weft=band(j/n)
  for(let i=0;i<n;i++){
   const k=4*(j*n+i),warp=band(i/n)
   const mix=((i+j)&3)<2?.66:.34
   const detail=3*sin(i*1.41-j*.73)+2.4*sin(j*1.31+i*1.21)+(j%2?1.5:-1.5)
   const stripe=abs((i%32)-16)
   const color=style==='white'?[234,231,220]:style==='ink'?[36,50,68]:
    stripe<6?[93,132,165]:stripe===8?[116,153,181]:[198,215,222]
   for(let c=0;c<3;c++)data[k+c]=Math.round((style==='plaid'?mix*warp[c]+(1-mix)*weft[c]:color[c])+detail)
   data[k+3]=255
  }
 }
 const map=new DataTexture(data,n,n)
 map.name='Edmund • '+style
 map.wrapS=map.wrapT=RepeatWrapping;map.colorSpace=SRGBColorSpace
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=LinearFilter
 map.minFilter=LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}
function blend(a,b,t){
 const w=new Map()
 for(const [p,f] of [[a,1-t],[b,t]])p.j.forEach((j,i)=>w.set(j,(w.get(j)??0)+f*p.w[i]))
 const top=Array.from(w).sort((a,b)=>b[1]-a[1]).slice(0,4)
 const total=top.reduce((v,[,f])=>v+f,0)
 while(top.length<4)top.push([0,0])
 const mix=(l,r)=>l.map((x,i)=>x+(r[i]-x)*t)
 return {p:mix(a.p,b.p),c:mix(a.c,b.c),n:mix(a.n,b.n),u:mix(a.u,b.u),
  j:top.map(([j])=>j),w:top.map(([,f])=>f/total)}
}
function cloth(){
 const vertices=[],indices=[]
 function triangle(a,b,c){indices.push(a,b,c)}
 function add(o){vertices.push(o);return vertices.length-1}
 function grid(nx,ny,fn){
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   const i=add(fn(x/nx,y/ny))
   if(x&&y){triangle(i-nx-2,i-nx-1,i);triangle(i-nx-2,i,i-1)}
  }
 }
 function geometry(normals=false){
  const g=new BufferGeometry()
  const attr=(name,k,sz,Type=Float32BufferAttribute)=>g.setAttribute(name,new Type(vertices.flatMap(o=>o[k]),sz))
  attr('position','p',3);attr('uv','u',2);attr('color','c',3)
  attr('skinIndex','j',4,Uint16BufferAttribute);attr('skinWeight','w',4)
  g.setIndex(indices)
  if(normals)attr('normal','n',3)
  else g.computeVertexNormals()
  g.computeBoundingBox();g.computeBoundingSphere()
  return g
 }
 return {vertices,indices,triangle,add,grid,geometry}
}
const opening=y=>.050+.010*smooth((1.08-y)/.183)+.028*smooth((y-1.355)/.105)
function colour(f){return [f,f,f]}
const uv=(x,y)=>[x/.116+.50,(y-.894)/.116]
function shirt(point,inset=false){
 const [x,y,z]=point.p,a=abs(x),side=sign(x)
 const arm=smooth((a-.199)/.082)*smooth((y-1.021)/.114)
 const waist=smooth((1.38-y)/.28)*(1-arm)
 const hem=smooth((1.155-y)/.294)*(1-arm)
 const front=smooth((abs(z)-.024)/.078)
 const r=a-.369,l=1.224-y,h=z-.021
 const top=r*.683+l*.732+h*.046,fore=r*.508+l*.477+h*.717
 const t=smooth((top+fore+.18)/.36),d=top*(1-t)+fore*t
 const cuff=smooth((d-.153)/.017)
 const slim=arm*(.16+.078*bell((d+.108)/.16)-.134*cuff)
 const dx=r-.683*top*(1-t)-.508*fore*t
 const dy=-l+.732*top*(1-t)+.477*fore*t
 const dz=h-.046*top*(1-t)-.717*fore*t
 const crease=.0037*sin(87*x+sin(y*14)*1.8)*bell((y-1.126)/.151)*front
 const tuck=.003*sin(59*y+3*sin(x*14))*bell((y-1.075)/.093)
 const band=opening(y)-a
 let X=x,Y=y,Z=z
 if(inset)Z-=.011*smooth(band/.039)
 else{
  X-=side*(waist*a*.073+slim*dx)
  Y+=hem*(.077+.026*smooth((a-.074)/.139))-.002*cos(x*27)*hem-slim*dy
  Z+=sign(z)*waist*front*(crease+tuck-.021)-slim*dz
 }
 const wrap=side*smooth((a-.10)/.12)*(.15-abs(z-.021))
 const across=(dx+dy)*.7+dz*.34
 const U=(X+wrap)*(1-arm)+arm*side*(.318+across)
 const V=Y*(1-arm)+arm*(1.215-d)
 const shade=inset?.65+.33*smooth(band/.033):
   1-.27*bell((a-.204)/.039)*bell((y-1.263)/.085)-.15*bell((Y-.959)/.013)
    -.16*cuff-.20*arm*bell((d-.162)/.006)+crease*17-.18*smooth((y-1.437)/.085)
 return {...point,p:[X,Y,Z],u:uv(U,V),c:colour(shade)}
}

// Cut the opening into the actual topology. Every new vertex interpolates
// the four strongest skin weights along the original edge. Only the exposed
// part of the shirt survives in the layered version.
function patterns(g){
 const read=(name,i)=>Array.from({length:g.attributes[name].itemSize},(_,j)=>g.attributes[name].getComponent(i,j))
 const points=Array.from({length:g.attributes.position.count},(_,i)=>({
  p:read('position',i),n:read('normal',i),c:read('color',i),u:read('uv',i),
  j:read('skinIndex',i),w:read('skinWeight',i)
 }))
 const coat=cloth(),full=cloth(),inset=cloth(),cuffs=cloth()
 const used=new Map([[coat,new Map()],[inset,new Map()],[cuffs,new Map()]])
 for(const o of points)full.add(shirt(o))
 function emit(dst,poly){
  if(poly.length<3)return
  const map=used.get(dst)
  const ids=poly.map(o=>{
   if(!map.has(o))map.set(o,dst.add(dst===inset?shirt(o,true):o))
   return map.get(o)
  })
  for(let i=2;i<ids.length;i++)dst.triangle(ids[0],ids[i-1],ids[i])
 }
 function split(poly,dist){
  const inside=[],outside=[]
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],x=dist(...a.p),y=dist(...b.p)
   ;(x>=0?inside:outside).push(a)
   if((x>=0)!==(y>=0)){
    const o=blend(a,b,x/(x-y))
    inside.push(o);outside.push(o)
   }
  }
  return [inside,outside]
 }
 const ix=g.index.array
 for(let i=0;i<ix.length;i+=3){
  full.triangle(ix[i],ix[i+1],ix[i+2])
  let patch=[points[ix[i]],points[ix[i+1]],points[ix[i+2]]]
  // Split at a plane perpendicular to the forearm. Sharing the exact edge
  // with the sleeve keeps the roll clean in a bent arm and at low detail.
  if(patch.some(o=>abs(o.p[0])>.36)){
   const [turned,sleeve]=split(patch,(x,y,z)=>(abs(x)-.369)*.508-(y-1.224)*.477+(z-.021)*.717-.164)
   emit(cuffs,turned);emit(coat,sleeve);continue
  }
  if(patch.every(o=>o.p[2]<.042)||patch.every(o=>o.p[0]>.08)||patch.every(o=>o.p[0]<-.08)){
   emit(coat,patch);continue
  }
  for(const distance of [(x,y,z)=>z-.042,(x,y)=>opening(y)-x,(x,y)=>opening(y)+x]){
   const [inner,outer]=split(patch,distance)
   emit(coat,outer);patch=inner
  }
  emit(inset,split(patch,(x,y)=>y-.948)[0])
 }
 return {coat,full,inset,cuffs}
}
function details(panel,inset,low){
 const {vertices,indices}=panel
 const pieces=cloth(),buttons=cloth(),faces=[]
 for(let i=0;i<indices.length;i+=3){
  const a=vertices[indices[i]],b=vertices[indices[i+1]],c=vertices[indices[i+2]]
  const [x,y,z]=a.p
  if(z<.025||abs(x)>.245||y<.88)continue
  const dx=b.p[0]-x,dy=b.p[1]-y,ex=c.p[0]-x,ey=c.p[1]-y
  const det=dx*ey-dy*ex
  if(abs(det)>1e-10)faces.push({a,b,c,x,y,dx,dy,ex,ey,det,x0:x+min(0,dx,ex),x1:x+max(0,dx,ex),y0:y+min(0,dy,ey),y1:y+max(0,dy,ey)})
 }
 function on(x,y,d,f=1,turn=0){
  let hit,best=-1
  for(const t of faces){
   if(x<t.x0||x>t.x1||y<t.y0||y>t.y1)continue
   const u=((x-t.x)*t.ey-(y-t.y)*t.ex)/t.det,v=((y-t.y)*t.dx-(x-t.x)*t.dy)/t.det
   if(u<0||v<0||u+v>1)continue
   const z=t.a.p[2]*(1-u-v)+t.b.p[2]*u+t.c.p[2]*v
   if(z>best){best=z;hit=blend(blend(t.a,t.b,u/max(1e-8,1-v)),t.c,v)}
  }
  if(!hit){
   let delta=Infinity
   for(const o of vertices){
    const dist=(o.p[0]-x)**2+(o.p[1]-y)**2
    if(o.p[2]>.038&&dist<delta){hit=o;delta=dist;best=o.p[2]}
   }
  }
  const u=x*cos(turn)-y*sin(turn),v=x*sin(turn)+y*cos(turn)
  return {...hit,p:[x,y,best+d],c:colour(f),u:uv(u,v)}
 }
 // Topstitched placket and small shell buttons.
 pieces.grid(low?4:8,low?20:52,(u,v)=>on((u-.5)*.032,.959+.483*v,.0026+.0022*sin(PI*u),
   u===0||u===1?.59:abs(u-.5)>.33?1.13:.95))
 for(let i=0;i<6;i++)buttons.grid(low?8:16,low?3:6,(u,v)=>{
  const t=-2*PI*u,r=(.018+.982*v)*.0061
  return on(cos(t)*r,.995+.085*i+sin(t)*r,.0067+.0026*Math.sqrt(1-v*v),
    v<.4?.57:v<.72?.88:v<.99?1.14:.46)
 })
 // Neck stand turns in toward the nape, covering the open ends of the
 // original neck seam even when the head tilts down. Match the neck blend.
 const stand=(x,y,z,shade)=>{
  const neck=.26+.43*smooth((y-1.446)/.069)
  return {p:[x,y,z],n:[0,0,1],j:[3,4,0,0],w:[1-neck,neck,0,0],c:colour(shade),u:uv(x,y)}
 }
 pieces.grid(low?25:76,low?5:10,(u,v)=>{
  const theta=(2*u-1)*PI
  const h=cos(theta),front=max(0,h),turn=smooth((v-.67)/.33)
  const rx=.098+.014*(1-v)-.046*turn
  const rz=.086+.010*(1-v)-.043*turn
  const y=1.555-.071*front**1.8-.065*(1-v)-.019*turn
  const pt=stand(rx*sin(theta),y,.022+rz*h,.85+.16*sin(v*PI)-.44*turn)
  pt.u=uv(.095*theta,.05*v)
  return pt
 })
 // Bias-cut collar with a curled hinge and turned front corners.
 for(const side of [-1,1]){
  pieces.grid(low?6:14,low?7:16,(u,v)=>{
   const w=inset?.77:1
   const x=side*w*(.011+.078*u+.039*(1-v)*(1-u)+.002*v)
   const y=1.416+.052*v+.041*u+.009*(1-v)*u*u
   const d=.006+.007*sin(u*PI)+.008*(1-v)
   const piece=on(x,y,d,.72+.36*sin(PI*u)+.07*sin(PI*v),side*.72)
   const z=.126-.021*v-.039*u*u+.014*sin(u*PI)+.006*sin(v*PI)
   const out=blend(piece,stand(x,y,z,.95),smooth((y-1.424)/.045))
   out.u=piece.u
   out.c=piece.c
   return out
  })
 }
 if(!inset){
  // The sewn-on chest pocket turns the check on the bias.
  pieces.grid(low?8:20,low?9:22,(u,v)=>{
   const h=u*2-1,x=.102+h*(.052-.004*bell(v/.086))
   const y=1.17+.115*v+.014*h*h*(1-v)-.004*h
   const edge=min(u,1-u,v)
   return on(x,y,.0028+.0037*smooth(edge/.09)+.0017*bell((v-.95)/.047),
    edge<.035?.62:v>.89?.78:edge<.061?1.14:.99,.785)
  })
 }
 return {pieces,buttons}
}

export function createLayers(actor){
 const rig=actor.rig,coat=rig.getObjectByName('Krój_•_jacket')
 const accessories=[],scarves=[],newMeshes=[],original=coat.geometry
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(['Edmund_Szal','Edmund_Frędzle'].includes(m.name))scarves.push(m)
  if(m===coat||/^(Edmund_Klapy|Akcesoria_[3678]|Pasmanteria_i_zapięcia_[134])$/.test(m.name))accessories.push(m)
 })
 const old=[...accessories,...scarves].map(m=>[m,m.visible])
 const maps=new Map()
 const fabric=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.94})
 fabric.name='Koszula • Edmund'
 const pearl=new MeshStandardMaterial({color:0xe9ddc9,side:DoubleSide,vertexColors:true,roughness:.39})
 pearl.name='Koszula • guziki'
 const cuts=patterns(original),outside=cuts.coat.geometry(true)
 function mount(name,g,mat){
  const m=coat.clone(false)
  m.name='Edmund_Koszula_'+name
  m.geometry=g;m.material=mat
  coat.parent.add(m);newMeshes.push(m)
  return m
 }
 const cord=new MeshStandardMaterial({name:'Edmund • sztruks',color:0xb9925e,side:DoubleSide,roughness:.96})
 const turned=mount('Mankiety',cuts.cuffs.geometry(true),cord)
 const sets=[false,true].map(inset=>{
  const panel=inset?cuts.inset:cuts.full
  const {pieces,buttons}=details(panel,inset,actor.detail>0)
  const name=inset?'Rozpięcie':'Cała'
  return [mount(name,panel.geometry(),fabric),mount(name+'_Detale',pieces.geometry(),fabric),mount(name+'_Guziki',buttons.geometry(),pearl)]
 })
 coat.geometry=outside
 let active=true,state={jacket:true,scarf:true,shirt:'plaid'}
 function set(changes={}){
  if(!active)return
  state={...state,...changes}
  if(!styles.includes(state.shirt))state.shirt='plaid'
  if(!maps.has(state.shirt))maps.set(state.shirt,cotton(state.shirt))
  fabric.map=maps.get(state.shirt);fabric.needsUpdate=true
  turned.visible=!!state.jacket
  for(const m of accessories)m.visible=!!state.jacket
  for(const m of scarves)m.visible=!!state.scarf
  sets.forEach((items,i)=>{for(const m of items)m.visible=i===+!!state.jacket})
  rig.updateMatrixWorld(true)
 }
 function dispose(){
  if(!active)return
  active=false
  for(const [m,visible] of old)m.visible=visible
  coat.geometry=original;outside.dispose()
  for(const m of newMeshes){m.removeFromParent();m.geometry.dispose()}
  fabric.dispose();pearl.dispose();cord.dispose()
  for(const map of maps.values())map.dispose()
 }
 set()
 return {set,dispose}
}
