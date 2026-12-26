import * as T from 'three'

const {abs,min,max,sin,cos,PI,exp}=Math
const TAU=2*PI,smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const lerp=(a,b,t)=>a+(b-a)*t
const clamp=t=>max(0,min(1,t))
const shirts={white:[235,235,229],oxford:[147,185,216],ink:[35,40,53]}
const ties={wine:[92,36,64],navy:[26,42,76],black:[22,20,25]}
const line=x=>abs(x-Math.round(x))
function cloth(key){
 const silk=!!ties[key],base=(silk?ties:shirts)[key],n=256
 const pixels=new Uint8ClampedArray(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,u=x/n,v=y/n
  const grain=4*cos(x*PI*.5)*sin(y*PI*.5)+2*sin((x+y)*PI*.75)
  const stripe=line(5*(v+.4*u))
  const bar=line(9*u)
  let c=grain,t=0
  if(key==='oxford'){t=bar<.108?.84:bar<.174?.30:0;c+=bar<.18?-15:0}
  if(key==='wine'){t=stripe<.116?.64:stripe<.16?.12:0;c+=stripe<.18?-15:0}
  if(key==='navy'){t=stripe<.045?.56:stripe>.092&&stripe<.121?.25:0;c+=stripe<.19?-5:0}
  if(silk)c+=5*cos((x+y)*PI*.25)
  for(let j=0;j<3;j++)pixels[4*i+j]=lerp(base[j]+c,246+grain-j*3,t)
  pixels[i*4+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
 map.name='A08 • '+key
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true;map.anisotropy=8;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}

// Recut the same body block as the jacket, keeping all sleeve and wrist
// weights, seam duplication and UV boundaries. Release the gathered waist
// into a flared box hem with a small scallop over the hip.
function recut(original){
 const g=original.clone(),{position:p,uv}=g.attributes
 const shades=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=abs(x),side=Math.sign(x)
  const body=1-smooth((u-.12)/.048)
  const hem=body*(1-smooth((y-.928)/.088))
  const rear=1-smooth((z-.013)/.057)
  const gather=hem*(.0038*cos(104*x+24*z)+.0023*sin(78*x-6*y))
  const roll=.0026*sin(92*x+11*z+4*y)
  const line=.913+.014*smooth((x+.07)/.135)+roll-.006*rear
  const neck=smooth((y-1.159)/.045)*rear*body
  const s=.674*(u-.119)-.739*(y-1.10)
  const cuff=smooth((s-.269)/.043)*smooth((u-.18)/.06)
  const sleeve=smooth((u-.15)/.075)
  const slack=sleeve*(1-cuff)*(.002*sin(108*s+22*z)-.005)
  const rise=-hem*(.018+.005*rear-.004*sin(x*24))-.022*neck
  const flat=1-smooth((y-line+.004)/.020)
  const yy=y+rise+slack*.55
  const fx=x*(1+.205*hem-.084*neck)+side*(gather+slack*.72)
  const fz=z+(z-.033)*(.18*hem-.075*neck)+gather+(1-sleeve)*.002*sin(87*x-32*y)+slack*.5
  p.setXYZ(i,fx,yy,fz)
  const tint=(1-.08*flat*body)*(1-.14*cuff)*(1-.09*neck)
  shades.push(tint,tint,tint)
  uv.setXY(i,uv.getX(i)*1.46,uv.getY(i)*1.46)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 return g
}

// Bind trims to the front of the actual garment using barycentric skin
// weights. Search short horizontal strips instead of the entire torso.
function surface(g,sk){
 const {position:p,skinIndex:si,skinWeight:sw}=g.attributes,ix=g.index.array
 const bins=new Map(),bone=name=>sk.bones.findIndex(b=>b.name===name)
 const neck=bone('Neck'),chest=bone('Spine2')
 const stand=(x,y,z)=>{
  const t=.88*smooth((y-1.138)/.053)
  return {x,y,z,joints:[neck,chest,0,0],weights:[t,1-t,0,0]}
 }
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const x=p.getX(a),y=p.getY(a),u=p.getX(b)-x,v=p.getY(b)-y,s=p.getX(c)-x,t=p.getY(c)-y
  const det=u*t-v*s
  if(abs(det)<1e-10||min(abs(x),abs(x+u),abs(x+s))>.124||max(p.getZ(a),p.getZ(b),p.getZ(c))<.035)continue
  const tri={a,b,c,x,y,ux:t/det,uy:-s/det,vx:-v/det,vy:u/det}
  for(let j=Math.floor(100*min(y,y+v,y+t));j<=Math.floor(100*max(y,y+v,y+t));j++){
   if(!bins.has(j))bins.set(j,[])
   bins.get(j).push(tri)
  }
 }
 function at(x,y,h=0){
  let z=.022,face,m,n
  for(const f of bins.get(Math.floor(y*100))||[]){
   const u=(x-f.x)*f.ux+(y-f.y)*f.uy,v=(x-f.x)*f.vx+(y-f.y)*f.vy
   if(u<-.00001||v<-.00001||u+v>1.00001)continue
   const depth=p.getZ(f.a)*(1-u-v)+p.getZ(f.b)*u+p.getZ(f.c)*v
   if(depth>z){z=depth;face=f;m=u;n=v}
  }
  if(!face)return stand(x,y,.083-.016*(x/.06)**2+h)
  const sums=new Map()
  for(const [i,w] of [[face.a,1-m-n],[face.b,m],[face.c,n]])for(let j=0;j<4;j++){
   const k=si.getComponent(i,j)
   sums.set(k,(sums.get(k)||0)+max(0,w)*sw.getComponent(i,j))
  }
  const weights=[...sums].sort((a,b)=>b[1]-a[1]).slice(0,4)
  while(weights.length<4)weights.push([0,0])
  const total=weights.reduce((sum,w)=>sum+w[1],0)
  return {x,y,z:z+h,joints:weights.map(w=>w[0]),weights:weights.map(w=>w[1]/total)}
 }
 return {at,stand}
}

// All additions are ordinary skinned meshes. Vertex shading is independent
// of the chosen fabric, including collar edging, stitching and button rims.
function maker(lod){
 const position=[],color=[],uv=[],skinIndex=[],skinWeight=[],indices=[]
 function grid(n,m,fn){
  if(lod){n=max(2,Math.ceil(n*.55));m=max(1,Math.ceil(m*.55))}
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=position.length/3
   const [q,u,v,c=1]=fn(i/n,j/m)
   position.push(q.x,q.y,q.z);uv.push(u,v);color.push(c,c,c)
   skinIndex.push(...q.joints);skinWeight.push(...q.weights)
   if(i<n&&j<m)indices.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)
  }
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [name,a,n] of [['position',position,3],['uv',uv,2],['color',color,3],['skinWeight',skinWeight,4]])
   g.setAttribute(name,new T.Float32BufferAttribute(a,n))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4));g.setIndex(indices);g.computeVertexNormals()
  return g
 }
 return {grid,build}
}

function front(source,lod,jacket){
 const {at,stand}=source,shirt=maker(lod),buttons=maker(lod),silk=maker(lod)
 const scale=1/.062
 // Visible facing, confined to the open V. The placket sits above it.
 if(jacket)shirt.grid(18,18,(t,v)=>{
  const y=1.074+.092*t,x=(2*v-1)*(.001+.059*t-.009*smooth((t-.86)/.14))
  return [at(x,y,.0019+.001*sin(v*PI)),x*scale,y*scale,abs(v-.5)>.457?.60:.92]
 })
 const start=jacket?1.078:.919
 shirt.grid(jacket?18:48,10,(t,v)=>{
  const y=lerp(start,1.165,t),x=(v-.5)*.021*(jacket?smooth(t*5):1)
  const shade=v<.05||v>.95?.61:v<.14||v>.86?.90:1
  return [at(x,y,.003+.0015*sin(PI*v)),x*scale,y*scale,shade]
 })
 // Folded stand. Only the front section is exposed under a jacket; no
 // white panel is drawn under the back of the jacket collar.
 shirt.grid(12,jacket?32:60,(t,v)=>{
  const a=(v-.5)*(jacket?3.28:TAU),front=cos(a)
  const height=min(1,t*1.28),inside=smooth((t-.78)/.22)
  const x=(.067-.006*height-.022*inside)*sin(a)
  const y=lerp(1.147,1.187-.009*front,height)-.005*inside
  const z=.012+(front>0?.078-.023*height-.016*inside:.063-.009*height-.025*inside)*front
  return [stand(x,y,z),a,scale*y,.94-.41*inside]
 })
 for(const side of [-1,1]){
  shirt.grid(15,14,(t,v)=>{
   const u=v*2-1
   const x=side*lerp(.034+u*.0014,.002+.053*v,t)
   const y=1.132+t*(.043+.007*v)
   const z=lerp(.103,.070-.043*v*v,t)+.008*sin(PI*t)+.004*(1-u*u)
   const q=at(x,min(y,1.162),.009)
   const f=smooth((y-1.151)/.025)
   const point=stand(x,y,max(z,lerp(q.z,z,f)))
   return [point,x*scale,y*scale,v<.042||v>.96||t<.023?.64:.99]
  })
 }
 function button(x,y,r){
  const c=at(x,y,.0057)
  buttons.grid(5,14,(u,v)=>{
   const a=TAU*v,b=.01+u*1.77
   const x=c.x+r*sin(b)*cos(a),y=c.y+r*sin(b)*sin(a)
   const q={...c,x,y,z:c.z+.0017*cos(b)}
   return [q,u,v,u>.9?.34:u>.64?.72:.90]
  })
  for(const s of [-1,1])buttons.grid(1,7,(u,v)=>{
   const a=TAU*v,h=u*r*.122
   return [{...c,x:c.x+h*cos(a)+s*.31*r,y:c.y+h*sin(a),z:c.z+.0019},u,v,.13]
  })
 }
 for(let j=0;j<(jacket?2:6);j++)button(0,1.151-j*.040,.0048)
 if(!jacket){
  // Angled patch pocket with a bias-cut top, turned edges and pearl button.
  shirt.grid(18,15,(t,v)=>{
   const x=.038+.061*v,y=1.013+.059*t+.012*abs(2*v-1)*(1-t)
   const edge=v<.05||v>.95||t<.05||t>.97
   const lip=smooth((t-.85)/.05)
   const q=at(x,y,.002+lip*.0016+.0014*sin(PI*v))
   return [q,scale*(x+lip*.003),y*scale,edge?.65:t>.79&&t<.88?.71:.96]
  })
  button(.069,1.060,.0038)
 }
 // Rolled knot and a gently cupped, tapered silk blade. The blade ends
 // above the hem, or disappears inside the closed part of the jacket.
 const bottom=jacket?1.075:.927
 silk.grid(jacket?18:49,14,(t,v)=>{
  const y=lerp(bottom,1.145,t),u=2*v-1
  const width=lerp(jacket?.016:.024,.0105,t)*min(1,.025+(y-bottom)/.020)
  const x=width*u+(jacket?0:.004*sin(t*4.8)*(1-t))
  const puff=(1-u*u)*(.0055-.0025*exp(-((u/.23)**2))*smooth((t-.6)/.4))
  const h=(jacket?.009:.010)+puff
  const q=at(x,y,h)
  if(!jacket){
   // The blade hangs forward once it clears the chest.
   const fall=.145+.006*smooth((y-.939)/.036)+puff
   q.z=lerp(q.z,fall,1-smooth((y-.97)/.036))
  }
  return [q,x/.057,(y-1.145)/.057,.72+.26*(1-u*u)]
 })
 silk.grid(10,14,(t,v)=>{
  const y=1.14+.025*t,u=v*2-1,x=u*(.010+.006*t)
  const q=at(x,y,.014+.008*(1-u*u)+.0018*sin(PI*t))
  return [q,-x/.057,(y-1.14)/.057,.68+.31*sin(PI*v)]
 })
 return {shirt:shirt.build(),buttons:buttons.build(),tie:silk.build()}
}

export function createLayers(actor){
 const {rig,skeleton,detail}=actor
 const old=[],owned=[],maps=new Map(),materials=[]
 let coat
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const name=m.material.name
  if(name==='Góra • cropzip')coat=m
  if(['Góra • cropzip','4d4e47','5f6158','b7b2aa','Wyłogi kurtki'].includes(name)||/^A08_(Wylogi|Suwak|Lampasy|Haft)$/.test(m.name))
   old.push({m,visible:m.visible,replace:name==='Wyłogi kurtki'||m.name==='A08_Wylogi'})
 })
 if(!coat)throw Error('Missing A08 cropzip block')
 function fabric(name,roughness,color='#ffffff'){
  const mat=new T.MeshStandardMaterial({name,roughness,color,side:T.DoubleSide,vertexColors:true})
  materials.push(mat);return mat
 }
 const poplin=fabric('Koszula • popelina',.79)
 const satin=fabric('Krawat • jedwab',.48),pearl=fabric('Guziki • macica perłowa',.31,'#ebe2cc')
 const body=recut(coat.geometry)
 const add=(g,mat,name,mode,onlyTie=false)=>{
  const m=new T.SkinnedMesh(g,mat)
  m.name='A08_'+name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true
  m.bind(skeleton,coat.bindMatrix);rig.add(m)
  owned.push({m,mode,onlyTie})
 }
 add(body,poplin,'Koszula',false)
 for(const jacket of [true,false]){
  const geometry=front(surface(jacket?coat.geometry:body,skeleton),detail,jacket)
  const suffix=jacket?'_V':'_pelny'
  add(geometry.shirt,poplin,'Kolnierzyk'+suffix,jacket)
  add(geometry.buttons,pearl,'Guziki'+suffix,jacket)
  add(geometry.tie,satin,'Krawat'+suffix,jacket,true)
 }
 const defaults={jacket:true,shirt:'white',tie:'wine'}
 let state=defaults,disposed=false
 function texture(key){
  if(!maps.has(key))maps.set(key,cloth(key))
  return maps.get(key)
 }
 function set(patch={}){
  if(disposed)return
  const {jacket,shirt,tie}={...state,...patch}
  if(typeof jacket!=='boolean'||!Object.hasOwn(shirts,shirt)||!(tie==='none'||Object.hasOwn(ties,tie)))throw Error('Nieznany wariant koszuli A08')
  state={jacket,shirt,tie}
  poplin.map=texture(shirt)
  if(tie!=='none')satin.map=texture(tie)
  for(const {m,replace,visible} of old)m.visible=visible&&jacket&&!replace
  for(const {m,mode,onlyTie} of owned)m.visible=jacket===mode&&(!onlyTie||tie!=='none')
  rig.updateMatrixWorld(true)
  return {...state}
 }
 function dispose(){
  if(disposed)return
  disposed=true
  for(const {m,visible} of old)m.visible=visible
  for(const {m} of owned){m.removeFromParent();m.geometry.dispose()}
  for(const m of materials)m.dispose()
  for(const t of maps.values())t.dispose()
  maps.clear()
 }
 set(defaults)
 return {set,dispose}
}
