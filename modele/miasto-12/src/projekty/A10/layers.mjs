import * as T from 'three'

const {abs,min,max,sin,cos,PI,exp}=Math
const TAU=2*PI,smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const lerp=(a,b,t)=>a+(b-a)*t
const clamp=t=>max(0,min(1,t))
const shirts={white:[235,235,229],oxford:[147,185,216],ink:[35,40,53]}
const ties={wine:[86,46,37],navy:[26,42,76],black:[22,20,25]}
const line=x=>abs(x-Math.round(x))
function cloth(key,belt=false){
 const silk=!!ties[key],base=(silk?ties:shirts)[key],n=256,h=belt?512:n
 const pixels=new Uint8ClampedArray(n*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<n;x++){
  const i=y*n+x,u=x/n,v=y/h
  const grain=4*cos(x*PI*.5)*sin(y*PI*.5)+2*sin((x+y)*PI*.75)
  if(belt){
   const side=u>=.5,a=u*2-(side?1:0),b=a-.5
   const ink=side?(key==='wine'?[105,50,45]:base):key==='wine'?[174,147,111]:key==='black'?[83,80,74]:[92,108,119]
   const stitch=abs(b)>.46
   const A=line(4*a),B=line(25*v)
   const plaid=(A<.11?-.26:A<.17?.16:0)+(B<.14?-.19:B<.18?.14:0)
   const diamond=abs(line(4*a+25*v)-.5)+line(25*v-4*a)
   const O=Math.hypot((b+(v-.848)*2)*3.95,(v-.848)*19)
   const monogram=abs(O-.82)<.106||abs(v-.832+.049*b)<.003&&abs(b)<.236
   const shade=side?1+.081*cos(26*a+192*v)+(diamond<.18?.43:0):1+plaid
   for(let j=0;j<3;j++)pixels[4*i+j]=(side&&monogram?235-9*j:ink[j]*shade*(stitch?.58:1))+grain
   pixels[i*4+3]=255
   continue
  }
  const stripe=line(3*v+2*u)
  const bar=line(9*u)
  let c=grain,t=0
  if(key==='oxford'){t=bar<.108?.84:bar<.174?.30:0;c+=bar<.18?-15:0}
  if(key==='wine'){t=stripe<.062?.31:stripe<.16?.07:0;c+=stripe<.18?-15:0}
  if(key==='navy'){t=stripe<.045?.56:stripe>.092&&stripe<.121?.25:0;c+=stripe<.19?-5:0}
  if(silk)c+=5*cos((x+y)*PI*.25)
  for(let j=0;j<3;j++)pixels[4*i+j]=lerp(base[j]+c,246+grain-j*3,t)
  pixels[i*4+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,h)
 map.name='A10 • '+(belt?'pas • ':'')+key
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true;map.anisotropy=8;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}

function recut(original){
 const g=original.clone(),{position:p,uv}=g.attributes,shades=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x)
  const lower=smooth((.998-y)/.189)*(1-smooth((a-.162)/.045))
  const tuck=.16*lower
  p.setXYZ(i,x*(1-tuck),y+.008*lower,z*(1-tuck))
  uv.setXY(i,(x+.28*z)*10,(y-.18*z)*10)
  const shade=.96-.23*smooth((.855-y)/.079)
  shades.push(shade,shade,shade)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 g.computeVertexNormals();g.computeBoundingSphere()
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
  if(lod){const f=lod===1?.49:lod===2?.29:.19;n=max(2,Math.ceil(n*f));m=max(1,Math.ceil(m*f))}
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

function front(source,lod,cardigan){
 const {at,stand}=source,shirt=maker(lod),buttons=maker(lod),silk=maker(lod)
 const scale=1/.062
 if(cardigan)shirt.grid(29,23,(t,v)=>{
  const u=2*v-1
  const y=1.054+.166*t-.010*u*u*t,x=u*(.001+.063*t)
  return [at(x,y,.0027+.001*sin(v*PI)),x*scale,y*scale,abs(v-.5)>.457?.60:.92]
 })
 const start=cardigan?1.06:.86
 shirt.grid(cardigan?18:42,6,(t,v)=>{
  const y=lerp(start,1.22,t),x=(v-.5)*.021*(cardigan?smooth(t*5):1)
  return [at(x,y,.004+.0015*sin(PI*v)),x*scale,y*scale,v<.07||v>.93?.64:.98]
 })
 shirt.grid(8,40,(t,v)=>{
  const a=(v-.5)*TAU,front=cos(a),height=min(1,t*1.28),inside=smooth((t-.78)/.22)
  const x=(.071-.018*height-.016*inside)*sin(a)
  const y=lerp(1.185,1.243-.024*front,height)-.009*inside
  const z=.012+(front>0?.087-.025*height-.019*inside:.070-.017*height-.021*inside)*front
  return [stand(x,y,z),a,scale*y,.94-.41*inside]
 })
 for(const side of [-1,1]){
  shirt.grid(16,12,(t,v)=>{
   const u=v*2-1
   const x=side*(lerp(.041+u*.002,.008+.049*v,t)+.005*sin(PI*t))
   const y=1.167+t*(.045+.023*v)+.0015*side
   const z=lerp(.115,.089-.052*v*v,t)+.006*sin(PI*t)+.003*(1-u*u)
   const q=at(x,min(y,1.22),.011)
   const f=smooth((y-1.202)/.026)
   const point=stand(x,y,max(z,lerp(q.z,z,f)))
   return [point,x*scale,y*scale,v<.042||v>.96||t<.023?.51:.98-.15*v*v]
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
  if(!lod)for(const s of [-1,1])buttons.grid(1,7,(u,v)=>{
   const a=TAU*v,h=(u+.016)*r*.122
   return [{...c,x:c.x+h*cos(a)+s*.31*r,y:c.y+h*sin(a),z:c.z+.0019},u,v,.13]
  })
 }
 for(let j=0;j<(cardigan?4:6);j++)button(0,(cardigan?1.025:1.174)-j*.058,cardigan?.009:.0048)
 const bottom=cardigan?1.061:.882
 silk.grid(cardigan?26:43,12,(t,v)=>{
  const y=lerp(bottom,1.207,t),u=2*v-1
  const width=lerp(cardigan?.027:.032,.0105,t)*min(1,.025+(y-bottom)/.032,cardigan?.42*(y-bottom)/.027:1)
  const x=width*u+.005*sin(t*4.8)*(1-t)
  const puff=(1-u*u)*(.0055-.0025*exp(-((u/.23)**2))*smooth((t-.6)/.4))
  const q=at(x,y,.011+puff)
  return [q,x/.057,(y-1.207)/.057,.72+.26*(1-u*u)]
 })
 silk.grid(10,14,(t,v)=>{
  const y=1.199+.021*t,u=v*2-1,x=u*(.012+.005*t)
  const q=at(x,y,.014+.008*(1-u*u)+.0018*sin(PI*t))
  return [q,-x/.057,(y-1.199)/.057,.68+.31*sin(PI*v)]
 })
 return {shirt:shirt.build(),buttons:buttons.build(),tie:silk.build()}
}
function belt(sk,detail){
 const ties=maker(detail),hips=sk.bones.findIndex(b=>b.name==='Hips'),leg=sk.bones.findIndex(b=>b.name==='LeftUpLeg')
 for(const side of [-1,1])ties.grid(28,9,(t,v)=>{
  const u=2*v-1,w=(.012+(.011-.002*side)*smooth(t*5))*min(1,.012+(1-t)*13)
  const x=.089+.023*side+u*w+side*(side<0?.034:.017)*t+.009*sin(4.6*t+side)
  const y=.866-(.431-.021*side)*t+.004*side*u
  const z=.073+.099*smooth(t*3.11)+.006*sin(4.9*t+side)-.004*side+.004*cos(3*u)+.014*t*t+.004*u*sin(t*8)
  const f=smooth((t-.18)*1.25)
  return [{x,y,z,joints:[hips,leg,0,0],weights:[1-f,f,0,0]},(side>0?.506:.006)+.488*v,t,.94-.15*u*u]
 })
 return ties.build()
}
export function createLayers(actor){
 const {rig,skeleton,detail}=actor
 const old=[],hats=[],owned=[],maps=new Map(),materials=[]
 let coat
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const name=m.material.name
  if(name==='Góra • cardigan')coat=m
  if(name==='Góra • cardigan')old.push({m,visible:m.visible})
  if(name==='Kapelusz')hats.push(m)
 })
 if(!coat)throw Error('Missing A10 cardigan block')
 function fabric(name,roughness,color='#ffffff'){
  const mat=new T.MeshStandardMaterial({name,roughness,color,side:T.DoubleSide,vertexColors:true})
  materials.push(mat);return mat
 }
 const poplin=fabric('Koszula • popelina',.79)
 const satin=fabric('Krawat • jedwab',.48),pearl=fabric('Guziki • macica perłowa',.36,'#dbc487')
 const body=recut(coat.geometry)
 const add=(g,mat,name,mode,onlyTie=false)=>{
  const m=new T.SkinnedMesh(g,mat)
  m.name='A10_'+name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true
  m.bind(skeleton,coat.bindMatrix);rig.add(m)
  owned.push({m,mode,onlyTie})
 }
 add(body,poplin,'Koszula',false)
 for(const cardigan of [true,false]){
  const geometry=front(surface(cardigan?coat.geometry:body,skeleton),detail,cardigan)
  const suffix=cardigan?'_V':'_pelny'
  add(geometry.shirt,poplin,'Kolnierzyk'+suffix,cardigan)
  add(geometry.buttons,pearl,'Guziki'+suffix,cardigan)
  add(geometry.tie,satin,'Krawat'+suffix,cardigan,true)
 }
 const sash=fabric('Krawaty przy pasie • żakard',.59)
 add(belt(skeleton,detail),sash,'KrawatPas',null,true)
 const defaults={sash:true,hat:true,cardigan:true,shirt:'white',tie:'wine'}
 let state=defaults,disposed=false
 function texture(key,belt=false){
  const id=(belt?'belt-':'')+key
  if(!maps.has(id))maps.set(id,cloth(key,belt))
  return maps.get(id)
 }
 function set(patch={}){
  if(disposed)return
  const {hat,cardigan,shirt,tie,sash:showSash}={...state,...patch}
  if(typeof cardigan!=='boolean'||!Object.hasOwn(shirts,shirt)||!(tie==='none'||Object.hasOwn(ties,tie)))throw Error('Nieznany wariant koszuli A10')
  state={hat,cardigan,shirt,tie,sash:showSash}
  for(const m of hats)m.visible=hat
  poplin.map=texture(shirt)
  if(tie!=='none')satin.map=texture(tie)
  sash.map=texture(tie==='none'?'wine':tie,true)
  for(const {m,replace,visible} of old)m.visible=visible&&cardigan&&!replace
  for(const {m,mode,onlyTie} of owned)m.visible=mode===null?showSash:cardigan===mode&&(!onlyTie||tie!=='none')
  rig.updateMatrixWorld(true)
  return {...state}
 }
 function dispose(){
  if(disposed)return
  disposed=true
  for(const m of hats)m.visible=true
  for(const {m,visible} of old)m.visible=visible
  for(const {m} of owned){m.removeFromParent();m.geometry.dispose()}
  for(const m of materials)m.dispose()
  for(const t of maps.values())t.dispose()
  maps.clear()
 }
 set(defaults)
 return {set,dispose}
}
