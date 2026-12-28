import * as T from 'three'
const {abs,floor,sin,cos,min,max,hypot,PI}=Math
const fract=x=>x-floor(x),sq=x=>x*x
function paint(name,size,h,fn){
 const pixels=new Uint8ClampedArray(size*h*4)
 let noise=824
 for(let j=0;j<h;j++)for(let i=0;i<size;i++){
  const k=4*(i+j*size),tone=fn((i+.5)/size,(j+.5)/h)
  if(!tone)continue
  noise=(Math.imul(noise,1664525)+1013904223)>>>0
  const grain=.905+.155*noise/4294967296+.044*cos(PI*i+.8*sin(PI*j/3))+.028*sin(PI*.5*(i+j%2))
  for(let c=0;c<3;c++)pixels[k+c]=tone[c]*grain
  pixels[k+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),size,h)
 map.name=name;map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return map
}
function bind(mat,map){
 mat.color.set('#ffffff')
 mat.normalMap=null;mat.map=map;mat.metalness=0;mat.roughness=.92;mat.vertexColors=false
 mat.needsUpdate=true
 mat.addEventListener('dispose',()=>map.dispose())
}
const clamp=x=>min(1,max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),bell=x=>Math.exp(-x*x)
const trim=(x,y)=>abs(x)-(.051+.013*smooth((y-1.11)/.11)-.014*smooth((y-1.224)/.084)+.029*smooth((.998-y)/.23)+.006*sin(y*13)+.003*Math.sign(x))
const seam=(a,h)=>(abs(a)<.0017?.66:abs(a)<.0041?1.14:abs(a)<.0057&&fract(h*142)<.61?1.28:1)
function coat(u,v){
 const arm=u>.635,back=u>.34&&!arm
 const x=arm?(u-.82)*1.6:(u-(back?.49:.17))*2
 const y=1.36-.645*v,a=abs(x),w=trim(x,y)
 if(!arm&&!back&&w<0)return null
 const hem=arm?y-.927:y-.816
 const weave=(n,t)=>abs(fract(n/.034)-.5)<t
 const warp=x+.0017*sin(y*32),weft=y+.002*sin(x*39)
 let c=1+.045*cos(x*61+y*38)+.031*sin(78*y+.6*cos(29*x))+.015*sin(155*x-6*cos(34*y))
 if(weave(warp,.070))c*=.946
 if(weave(weft,.070))c*=.953
 if(weave(warp+.006,.021)||weave(weft+.006,.021))c*=1.075
 if(arm){
  c*=seam(a-.102,y)
  c*=seam(y-1.228,x)
 }else if(!back){
  if(w<.0044&&y<1.17)return fract(201*y)<.58?[198,170,135]:[58,43,37]
  if(w<.014&&y<1.17)c*=.56
  c*=seam(w-.017,y)
  if(y<1.007&&y>.867){
   const welt=a-.13-.38*(y-.926)
   if(abs(welt)<.012)c*=welt<-.005?.47:1.04
   c*=seam(abs(welt)-.012,y)
  }
  if(y>1.149){
   const lapel=w-.044*smooth((y-1.149)/.098)
   if(lapel<0)c*=.87
   c*=seam(lapel,y)*seam(w-.004,y)
  }
 }else{
  c*=seam(y-1.122+.036*abs(x),x)*seam(a-.111,y)
 }
 if(hem<0){
  const k=.95+.096*cos(1385*x)
  return [54*k,39*k,35*k]
 }
 c*=seam(hem-.005,x)
 return [82*c,63*c,53*c]
}
function cotton(u,v){
 const x=(u-.5)*.98,y=1.36-.645*v
 const rim=hypot(x,.93*(y-1.33))
 let k=.977+.009*cos(1597*x)+.011*sin(34*y+17*x)
 if(rim<.099)k*=.89+.056*cos(1359*x)
 k*=seam(rim-.099,x)
 return [249*k,246*k,238*k]
}
// Piecewise charts keep the open front clear of the back and the two sleeves.
// Every split seam retains the original weights for all four skin joints.
function charts(m,arm,along){
 const src=m.geometry,attrs=src.attributes,p=attrs.position
 const tri=src.index.array,ix=[],verts=[],keys=new Map(),uv=[]
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i],b=tri[i+1],c=tri[i+2]
  const sleeve=arm[a]+arm[b]+arm[c]>1.37&&min(abs(p.getX(a)),abs(p.getX(b)),abs(p.getX(c)))>.10
  const back=!sleeve&&(p.getZ(a)+p.getZ(b)+p.getZ(c))<.055
  for(let j=0;j<3;j++){
   const k=tri[i+j],key=3*k+(sleeve?2:back?1:0)
   if(!keys.has(key)){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
    const offset=.76*(abs(x)-.137)-.65*(1.20-y)
    const line=offset+.19*max(0,z-.08)
    const U=sleeve?.82+line/1.6:(back?.49:.17)+x/2
    const V=sleeve?along[k]/.645:(1.36-y)/.645
    keys.set(key,verts.length);verts.push(k);uv.push(U,V)
   }
   ix.push(keys.get(key))
  }
 }
 const dst=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(attrs)){
  if(name==='uv')continue
  const size=attr.itemSize,packed=new T.BufferAttribute(new attr.array.constructor(size*verts.length),size,attr.normalized)
  verts.forEach((v,i)=>{for(let k=0;k<size;k++)packed.setComponent(i,k,attr.getComponent(v,k))})
  dst.setAttribute(name,packed)
 }
 dst.setIndex(ix);dst.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 m.geometry=dst;src.dispose()
}
// When the jacket is on, send only the shirt panel behind the opening.
// The insert shares the shirt's skinned streams and has its own index.
function chestPanel(actor,shirt,arm){
 const src=shirt.geometry,ix=src.index.array,p=src.attributes.position,kept=[]
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  if(arm[a]+arm[b]+arm[c]>1.4&&min(abs(p.getX(a)),abs(p.getX(b)),abs(p.getX(c)))>.113)continue
  const x=(p.getX(a)+p.getX(b)+p.getX(c))/3
  const y=(p.getY(a)+p.getY(b)+p.getY(c))/3
  const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
  if(z>.004&&trim(x,y)<.066)kept.push(a,b,c)
 }
 const panel=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(src.attributes))panel.setAttribute(name,attr)
 panel.setIndex(kept)
 const insert=new T.SkinnedMesh(panel,shirt.material)
 insert.name='A01_Wstawka';insert.castShadow=true;insert.receiveShadow=true;insert.frustumCulled=false
 insert.bind(actor.skeleton,new T.Matrix4());actor.rig.add(insert)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=kept.length/3
 shirt.visible=false
}
function fitCuffs(g,sk,shirt){
 const p=g.attributes.position
 const joint=name=>new T.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.findIndex(b=>b.name===name)].clone().invert())
 const v=new T.Vector3(),radial=new T.Vector3()
 for(const side of ['Left','Right']){
  const hand=joint(side+'Hand'),axis=hand.clone().sub(joint(side+'ForeArm')).normalize()
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).sub(hand)
   if(v.lengthSq()>.011)continue
   const offset=v.dot(axis)
   radial.copy(v).addScaledVector(axis,-offset)
   const r=radial.length(),target=(shirt?.024:.026)-.055*offset
   if(r<target)continue
   v.addScaledVector(radial,smooth((offset+.065)/.043)*(target/r-1)*.86)
   v.add(hand);p.setXYZ(i,v.x,v.y,v.z)
  }
 }
}
function jacket(actor,m){
 const clone=m.geometry.clone(),shirt=new T.SkinnedMesh(clone,new T.MeshStandardMaterial({name:'Iga • bawełna',side:T.DoubleSide}))
 shirt.name='A01_Bawelna';shirt.bind(actor.skeleton,new T.Matrix4());shirt.castShadow=true;shirt.receiveShadow=true;shirt.frustumCulled=false
 actor.rig.add(shirt)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=clone.index.count/3
 const g=m.geometry,{position:p,skinIndex:si,skinWeight:sw}=g.attributes,{position:q,uv}=clone.attributes
 const bone=actor.skeleton.bones.map(b=>/(Arm|Hand)$/.test(b.name))
 const arm=[],along=[],size=[1024,512,384,256][actor.detail]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x),side=Math.sign(x)
  let weight=0
  for(let j=0;j<4;j++)if(bone[si.getComponent(i,j)])weight+=sw.getComponent(i,j)
  const h=arm[i]=smooth((weight-.06)/.76),s=along[i]=hypot(a-.134,y-1.20,z-.018)+.09
  const t=clamp((s-.30)/.20),dx=a-.134-.138*clamp((s-.09)/.213)-.093*t
  const dy=y-1.20+.17*clamp((s-.09)/.213)+.114*t,dz=z-.016-.118*t
  const fold=s+.28*dx+.15*dz+.01*side
  const elbow=bell((s-.313)/.084)
  const gathering=-.036+.049*sin(91*(fold+.22*dy))+.038*elbow*sin(112*fold+19*dy)
  const cuff=smooth((s-.401)/.043)
  const expand=gathering*(1-cuff)-.14*cuff
  const drape=.005*sin(65*x+11*y)+.0023*cos(32*x-35*y)+.008*sin(75*y+side*22*x)*bell((y-.857)/.084)
  const front=Math.tanh(21*(z-.033)),shoulder=smooth((y-1.19)/.094)
  const outer=1-h,lift=outer*smooth((.971-y)/.186)
  const opening=trim(x,y)
  const facing=bell((opening-.014)/.016)*smooth((z-.043)/.05)
  const flap=shoulder*bell((opening-.026)/.032)*smooth((z-.024)/.034)
  const flare=.008*facing+.003*shoulder+.012*flap
  const gather=smooth((.85-y)/.05)
  const radius=.008+drape+flare-.012*gather
  const depth=front*radius
  p.setXYZ(i,x+side*(outer*radius*smooth(a/.132)+h*dx*expand),
    y+dy*expand*h+.002*sin(23*x)*lift+.003*shoulder*outer+.007*flap,z+outer*depth+h*dz*expand)
  const taper=outer*(.55+.45*smooth((y-.85)/.112))
  q.setXYZ(i,x-side*(.027*taper*smooth(a/.099)*(1-.59*shoulder)+h*dx*.185),
    y-h*dy*.185+.049*lift-.014*shoulder*outer,z-.186*h*dz-front*((.028-.013*shoulder)*taper-.012*lift+.002*sin(y*48+13*x)))
  uv.setXY(i,.5+x/.98,(1.36-y)/.645)
 }
 for(const geo of [g,clone]){
  fitCuffs(geo,actor.skeleton,geo===clone)
  geo.computeVertexNormals();geo.computeBoundingSphere()
 }
 chestPanel(actor,shirt,arm)
 m.name='A01_Kurtka'
 charts(m,arm,along)
 bind(m.material,paint('Iga • skóra w kratę',size,size/2,coat))
 m.material.side=T.DoubleSide;m.material.alphaTest=.51;m.material.roughness=.49
 bind(shirt.material,paint('Iga • dzianina',size/2,size/2,cotton))
}
function denim(u,v){
 const y=.023+.91*v,x=u-.5
 let k=.98+.017*sin(99*u+5*sin(v*4))+.014*cos(21*v+31*u)+.023*sin(825*(u+v))
 k+=.073*bell((u-.267)/.094)*bell((y-.54)/.225)
 k*=seam(x,y)*seam(abs(x)-.013,y)*seam(y-.095,u)
 if(y>.824)k*=seam(y-.853,u)*.986
 if(y>.703&&y<.856&&u<.445){
  const edge=.765+.085*sq((u-.447)/.218)
  if(u>.224)k*=seam(y-edge,u)
  if(u<.193)k*=.52+.48*seam(u-.048*smooth((y-.704)/.046),y)
 }
 return [169*k,191*k,209*k]
}
function jeans(actor,m){
 const g=m.geometry,{position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x),side=Math.sign(x)
  const dz=z-.018-.022*smooth((y-.29)/.129)+.016*smooth((y-.62)/.12)
  const dx=a-.16+.106*y,front=Math.tanh(23*dz)
  const folded=y+.32*dx+side*.021+.13*dz
  const knee=bell((y-.424)/.109),stack=bell((y-.17)/.081)
  const drape=.0031*sin(103*dx+.8*sin(12*y))*smooth((.80-y)/.119)
  const pleats=.0065*sin(78*folded)*stack+.0052*sin(81*(y-.37*dx)+side*.6)*knee+drape
  const gap=.011*smooth((.66-y)/.145)*smooth((.093-a)/.064)
  const shift=.009*stack+.004*smooth((.35-y)/.15)
  const rise=bell((y-.704)/.109)*bell(a/.052)
  const tuck=y-.701-.31*(a-.047)-side*.015
  const bias=.0063*bell((a-.08)/.047)*(bell(tuck/.022)-.81*bell((tuck+.025)/.023))
  p.setXYZ(i,x+side*((shift+pleats)*Math.tanh(32*dx)+gap),
   y-.003*rise+.0027*sin(31*x)*stack,z+front*(pleats+shift)+max(0,front)*(bias-.024*rise))
  uv.setXY(i,.001+.998*Math.atan2(a,dz)/PI,(y-.023)/.91)
 }
 g.computeVertexNormals();g.computeBoundingSphere()
 const w=[512,256,128,64][actor.detail]
 bind(m.material,paint('Iga • błękitny jeans',w,2*w,denim))
}
export function wardrobe(actor){
 const meshes=[]
 actor.rig.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)})
 for(const m of meshes){
  if(m.material.name==='Góra • jacket')jacket(actor,m)
  if(m.material.name==='Dół • baggy')jeans(actor,m)
 }
}
