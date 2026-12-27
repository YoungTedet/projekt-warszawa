import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {bySource,createEngine} from '../../engine.mjs'
import {boots} from './boots.mjs'
import {mature} from './age.mjs'

export const descriptor={id:'H03',base:'f',key:'f-photohc',label:'Halina',age:78,photo:'P05/02',group:'Sąsiedzi',
 height:157,top:'blouse',bottom:'skirt',tc:'#e1dfd7',bc:'#29458e',hair:'short',shade:'#afafa8',extras:'scarf,vest'}
export const settings={source:'H03',face:'H03',head:'H03',base:'f',blend:0,seed:53,height:157,age:.94,stylize:.28,style:'source',
 hairColor:descriptor.shade,brow:'silk',browColor:'#867969',skin:'#fff1df',iris:'#6d654f',build:.12,bodyFat:.12,shoulders:-.08,bust:-.08,
 hips:.12,belly:.024,waist:.1,eyes:-.2,lids:-.41,jaw:.21,cheeks:.06,lipTint:.13,lipColor:'#986554',blush:.09,blushColor:'#b4664e',
 lips:-.19,corners:-.23,brows:-.26,browWeight:-.15,browDensity:-.21,browArch:-.25,noseTip:-.24,chin:-.17,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'}

export async function preview(load,detail=0){
 const model=await load(detail?'H03-daleko.glb':'H03.glb')
 // A vest must survive the generic accessory cull at the two smallest LODs.
 const shell=clone(model.scene)
 shell.traverse(m=>{if(m.material?.name==='Kamizelka')m.name='Krój_•_kamizelka'})
 const engine=createEngine({load:async()=>({...model,scene:shell})})
 const prior=bySource.get('H03')
 if(!prior)bySource.set('H03',descriptor)
 let actor
 try{
  actor=await engine.create(settings,{detail})
  tailor(actor)
  mature(actor)
  boots(actor)
  actor.sample(0,'pose')
  return {...actor,dispose(){actor.dispose();engine.dispose()}}
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!prior)bySource.delete('H03')}
}
const {sin,cos,abs,hypot,exp,min,max,PI,atan2}=Math,tau=2*PI
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
const sq=x=>x*x,fract=x=>x-Math.floor(x)
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function paint(mat,name,w,h,pixel,u=1,v=1){
 const bytes=new Uint8ClampedArray(w*h*4)
 let seed=547
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(x+y*w),rgb=pixel((x+.5)/w,(y+.5)/h)
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const grain=.954+.093*seed/4294967296+.028*sin(PI*.5*(x+y%2))
  for(let k=0;k<3;k++)bytes[i+k]=rgb[k]*grain
  bytes[i+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
 map.name=name;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(u,v)
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 mat.map=map;mat.normalMap=null;mat.vertexColors=false;mat.color.set(0xffffff);mat.roughness=.91
 mat.addEventListener('dispose',()=>map.dispose());mat.needsUpdate=true
}
function calico(u,v){
 const y=8*v,x=u*8+.5*(Math.floor(y)%2)
 const angle=.76*sin(Math.floor(x)*PI*.5)+.4*cos(Math.floor(y)*PI)
 const dx=fract(x)-.5,dy=fract(y)-.5
 const a=atan2(dy,dx)+angle,d=hypot(dx,dy)
 const petals=smooth((.27+.1*cos(5*a)-d)*28)
 const leaf=exp(-sq((dx+dy-.64)*11)-sq((dx-dy)*4))
 return mix(mix([47,49,60],[239,232,212],min(1,petals+.72*leaf)),[145,138,124],smooth((.087-d)*41))
}
function stitch(u,v){
 const x=fract(u*10)-.5,y=fract(v*10-.61*abs(x))-.5
 const cross=cos(tau*(5*u+5*v))*cos(tau*(5*u-5*v))
 const light=.93+.21*cos(tau*y)+.115*sin(tau*x)+.095*cross+.095*cos(tau*2*x)-.12*exp(-sq(y*8))
 return [37*light,90*light,117*light]
}
function silk(u,v){
 const y=fract(4*v)-.5,x=fract(4*u+.5*(Math.floor(v*4)%2))-.5
 const d=hypot(x,y),a=atan2(y,x)
 const flower=smooth((.16+.048*cos(6*a)-d)*27)
 const leaves=exp(-sq((d-.29)*18))*smooth(6*cos(a*3+9*d))
 return mix([215,194,132],[114,103,64],.47*flower+.54*leaves)
}
function wool(u,v){
 const fold=tau*u,crease=.91+.156*cos(fold)+.065*sin(fold*2+.7)+.042*sin(15*fold+tau*v)
 let base=[43*crease,75*crease,144*crease]
 const hem=(v-.939)*42,x=4*u
 const vine=abs(hem-.09*sin(tau*x))
 const leaf=sq((fract(x)-.5)*5)+sq((hem-(.26-.6*(fract(x)-.5)))*8)
 const petals=abs(hem+.22)+abs(fract(x)-.5)*.51
 const gold=max(smooth((.064-vine)*46),smooth(5*(1-leaf)),smooth((.16-petals)*41),
  smooth((.043-abs(abs(hem)-.51))*66),smooth((.025-abs(v-.982)*9)*120))
 return mix(base,[193,180,136],gold*.78)
}
function tailor(actor){
 let blouse,vest
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,g=m.geometry,{position:p,uv}=g.attributes,name=mat.name
  if(name==='Góra • blouse'){
   blouse=m
   for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i),z=p.getZ(i)
    if(abs(x)>.207)continue
    const tucked=smooth((.998-y)/.046)
    const chest=smooth((z-.077)/.071)*exp(-sq((y-1.124)/.072))*smooth((abs(x)-.033)/.088)
    const radius=hypot(x/.171,(z-.071)/.139)
    const relax=1+.8*chest*(1/(radius||1)-1)
    p.setX(i,x*relax*(1-.09*tucked));p.setZ(i,.071+(z-.071)*relax-.022*tucked*smooth((z-.079)/.078))
   }
   g.computeVertexNormals()
   paint(mat,'Halina • stokrotki na batyście',256,256,calico,14,14)
  }else if(name==='Kamizelka'){
   vest=m
  }else if(name==='Spódnica • zakładki'){
   paint(mat,'Halina • plisowana wełna z haftem',128,1024,wool,14)
   for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),f=1+.051*smooth(v*2.7)*cos(tau*(14*u+.041*sin(tau*(v+3*u))))
    const waist=smooth((.23-v)/.214)
    p.setX(i,p.getX(i)*f*(1-.103*waist));p.setZ(i,.032+(p.getZ(i)-.032)*f*(1-.041*waist)+.029*waist)
   }
   g.computeVertexNormals();g.computeBoundingSphere()
  }else if(name==='1d3267')m.visible=false
  else if(name==='Chusta • kwiaty'){
   paint(mat,'Halina • chusta w drobne kwiaty',256,256,silk)
   scarf(actor,m)
  }
  else if(name==='d0a734')mat.color.set('#d7ba77')
  else if(name==='896e22')mat.color.set('#927340')
  else if(name==='f5c53e')mat.color.set('#e5c985')
  else if(name==='bc935d')mat.color.set('#a78e52')
  else if(name==='908e89')mat.color.set('#68665f')
  else if(name==='Brwi')mat.color.set('#877769')
  else if(name==='Rzęsy')mat.color.set('#837367')
  else if(name==='Włosy'&&m.name==='Pasma'){
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),frontal=smooth((z-.018)/.088)
    const tuft=frontal*smooth((y-1.482)/.055)*smooth((1.607-y)/.022)
    p.setXYZ(i,x*(1+.23*tuft),y+.014*tuft,z+.036*tuft)
   }
   g.computeVertexNormals();g.computeBoundingSphere()
  }
  else if(name==='Cera')ageFace(m)
  if(m.name.startsWith('Pasmanteria_i_zapięcia'))for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-.022*smooth((.998-p.getY(i))/.046))
 })
 if(vest&&blouse)cutVest(vest,blouse,actor)
 const discard=[]
 actor.rig.traverse(m=>{if(m.name.startsWith('Twarz_i_nakrycie_')&&m.material?.name!=='Chusta • kwiaty')discard.push(m)})
 for(const m of discard){
  m.removeFromParent()
  actor.diagnostics.triangles-=m.geometry.index.count/3
  actor.diagnostics.draws--
  m.geometry.dispose();m.material.dispose()
 }
}
function scarf(actor,m){
 const {detail}=actor,vertices=[],joints=[],weights=[],color=[],uv=[],triangles=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 const neck=actor.skeleton.bones.findIndex(b=>b.name==='Neck')
 const level=(a,b,c,d)=>[a,b,c,d][detail]
 function grid(nx,ny,fn){
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const [x,y,z,u,v,shade,warm=0]=fn(i/nx,j/ny)
   const id=vertices.length/3,low=.32*smooth((1.371-y)/.098)*smooth((.155-z)/.08)
   vertices.push(x,y,z);uv.push(u,v)
   color.push(shade,shade*(1-warm*.21),shade*(1-warm*.46))
   joints.push(head,neck,0,0);weights.push(1-low,low,0,0)
   if(i&&j){
    const a=id-nx-2
    triangles.push(a,id,a+1,a,id-1,id)
   }
  }
 }
 // Rounded crown, opening over the brow, two biased folds gathering underneath
 // the chin. Analytic rim normals are approximated by a folded-back lining.
 function veil(u,v,lining=0){
  const y0=1.621-.288*v
  const s=min(1,max(0,(1.589-y0)/.228))
  const open=.861*(4*s*(1-s))**.596*(1+.061*sin(6.7*s))
  const a=open+(tau-2*open)*u
  const side=sin(a),front=cos(a),rear=(1-front)*.5
  const crown=Math.sqrt(max(.00014,1-sq(max(0,(y0-1.522)/.099))))
  const low=smooth((1.462-y0)/.126)
  const pinch=smooth((1.427-y0)/.081),near=smooth((front-.15)/.76)
  const width=abs(u-.5)*2
  const edge=(1-width)*.23
  const peak=exp(-sq((y0-1.589)/.057))*near
  const curve=edge+.009*sin(2.84*a+6.6*v)+.012*sin(6*v+side)*sin(2.1*a)
  const fold=sin(9*a+2.6*v+sin(a*3+v))+.31*sin(19*a+.58+v*5)
  const ridge=.0034*cos(177*curve+4.3*s)*exp(-sq(edge/.055))
  const gather=exp(-sq((curve-.029)/.0056))+.45*exp(-sq((curve-.041)/.0048))
  const crease=crown*(.0032*fold+ridge+.0026*sin(5*a+4*v)-.006*gather)
  const r=(.091+.004*low-.018*pinch+.003*cos(6*v))*crown+crease
  const x=side*r+.006*low+.003*crown*sin(a*2+3.1*v)+.009*peak
  const z=.066+front*((.126-.024*rear-.011*low)*crown+crease)
   +.004*low+.004*sin(3*a)*v+.013*peak
  const y=y0-.086*rear**3*low+.003*sin(4*a+v*3)*crown+.009*low*side+.012*low*near
   +.029*low*(1-near)*side*side+.004*peak
  const seam=exp(-sq((edge-.012)/.0025))+.66*exp(-sq((edge-.018)/.0019))
  const tone=.964+.056*fold+.063*sin(138*curve+2*s)-seam*.62-.15*low-.28*lining-.22*gather
  return [x*(1-.021*lining),y,z-.002*lining,u*3.1,v*1.72,tone,seam]
 }
 grid(level(76,28,21,15),level(44,19,14,11),veil)
 for(const side of [0,1])grid(1,level(44,19,14,11),(t,v)=>veil(side,v,t))
 // The binding winds over the two free ends. Its cross section is pinched
 // where one layer of cotton pulls over the other.
 grid(level(20,10,7,5),level(12,6,4,3),(u,v)=>{
  const a=tau*u,b=PI*(v-.5)*.993,f=cos(b)*(.98+.14*cos(3*a-b)+.09*sin(6*a+b))
  return [.007+.015*sin(a)*f+.005*sin(b),1.354+.011*sin(b)+.002*cos(a)*f,.192+.011*cos(a)*f,u*.45,v*.33,.91+.19*cos(3*a-b),.12]
 })
 for(const side of [-1,1])grid(level(18,8,6,4),level(17,8,5,3),(u,t)=>{
  const a=tau*u,w=sin(a),h=cos(a)
  const width=.004+.012*smooth(t*2.7)-.005*t
  const x=.007+side*(.003+t*(.066+side*.009)+.010*w*t*t)
  const y=1.354-(.041-.018*side)*t*t+w*width+side*.005*t+.006*sin(4*t+side)
  const z=.193+.006*sin(3*t+side)+.0011*h-.023*t*t+.004*sin(5*w+3*t)
  return [x,y,z,w*.26,.58*t,.99+.17*sin(5*w+3*t)-.12*t,.12]
 })
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',vertices,3],['normal',[],3],['color',color,3],['uv',uv,2],['skinWeight',weights,4]]){
  if(data.length)g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setIndex(triangles);g.computeVertexNormals()
 actor.diagnostics.triangles+=(triangles.length-m.geometry.index.count)/3
 m.geometry.dispose();m.geometry=g
 m.material.vertexColors=true;m.material.side=T.DoubleSide
}

// Preserve the exact triangles, weights and ordering of the underlying blouse.
// The two panels have their own UV islands. This keeps the neckline smooth even
// on a very coarse shoulder, without skin-weight interpolation across a cut.
let panelPixels
function panels(mat){
 const w=1024,h=512
 if(!panelPixels){
  panelPixels=new Uint8ClampedArray(4*w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=4*(i+w*j),front=i<w/2
   const x=((i%512)-255.5)*.001,y=.9+(j+.5)*.001
   const arm=.139+.066*smooth((1.258-y)/.141)-abs(x)
   const neck=front?abs(x)-.402*(y-1.11):1.314+.46*abs(x)-y
   const border=min(arm,neck,y-.94)
   const band=front&&y<1.135?min(abs(x)+.005,border):border
   const knit=stitch((x+.05*sin(5*y))*12,y*12)
   const along=arm===border?y:front&&y>1.11?y:x
   const rib=.87+.13*cos(893*along)
   const edge=1-.27*smooth((.002-band)*580)+.11*exp(-sq((band-.016)*740))
   const shade=edge*(.99+.045*cos(x*122+y*47)+.035*sin(x*38-y*97))
   for(let c=0;c<3;c++)panelPixels[k+c]=shade*(knit[c]*smooth((band-.014)*440)+[33,81,106][c]*rib*(1-smooth((band-.014)*440)))
   panelPixels[k+3]=border>=0?255:0
  }
 }
 const map=new T.DataTexture(new Uint8Array(panelPixels.buffer),w,h)
 map.name='Halina • ścieg ryżowy i ściągacz';map.generateMipmaps=true
 map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 mat.map=map;mat.normalMap=null;mat.vertexColors=false;mat.color.set(0xffffff);mat.roughness=.91
 mat.addEventListener('dispose',()=>map.dispose());mat.needsUpdate=true
 mat.alphaTest=.5;mat.side=T.DoubleSide;mat.polygonOffset=true
 mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-1
}
function cutVest(vest,blouse,actor){
 const src=blouse.geometry,{position:p,normal:n,skinIndex:si,skinWeight:sw}=src.attributes
 const out=[],uv=[],normal=[],joint=[],weight=[],ix=[],cache=new Map()
 function vertex(i,front){
  const key=2*i+(front?1:0)
  if(cache.has(key))return cache.get(key)
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const settle=smooth((abs(x)-.087)/.047)*smooth((y-1.071)/.083)
  const lift=.00024+(.00626+.0009*cos(129*y+12*x))*(1-settle)
  const radial=new T.Vector3(x*.75,.132*smooth((y-1.216)/.128),z-.058).normalize()
  const index=out.length/3
  out.push(x+lift*radial.x,y+lift*radial.y,z+lift*radial.z)
  normal.push(n.getX(i),n.getY(i),n.getZ(i))
  uv.push((front?.25:.75)+min(.254,max(-.254,x))/1.024,(y-.9)/.512)
  for(let k=0;k<4;k++){joint.push(si.getComponent(i,k));weight.push(sw.getComponent(i,k))}
  cache.set(key,index);return index
 }
 const tri=src.index.array
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i],b=tri[i+1],c=tri[i+2]
  if(max(p.getY(a),p.getY(b),p.getY(c))<.94)continue
  if(min(p.getX(a),p.getX(b),p.getX(c))>.205||max(p.getX(a),p.getX(b),p.getX(c))<-.205)continue
  const front=(p.getZ(a)+p.getZ(b)+p.getZ(c))>.159
  ix.push(vertex(a,front),vertex(b,front),vertex(c,front))
 }
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',out,3],['normal',normal,3],['uv',uv,2],['skinWeight',weight,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));g.setIndex(ix)
 actor.diagnostics.triangles+=(ix.length-vest.geometry.index.count)/3
 vest.geometry.dispose();vest.geometry=g
 panels(vest.material)
}
function ageFace(m){
 const mat=m.material,g=m.geometry,{position:p,color:c}=g.attributes
 mat.roughness=.84
 if(!c)return
 for(let i=0;i<p.count;i++){
  const x=abs(p.getX(i)*1000),y=p.getY(i)*1000-1485,z=p.getZ(i)
  if(y<-120||y>86||z<.075||x>76)continue
  const f=smooth((z-.075)/.042),eye=x-30
  const puff=exp(-sq(eye/20)-sq((y+15-.016*eye*eye)/5))
  const smile=exp(-sq((x-23+.36*(y+45))/3)-sq((y+50)/22))
  const temple=exp(-sq((x-53)/12)-sq((y+1)/12))
  const weather=.035*sin(1.33*x+.29*y)*cos(y*.86)+.027*sin(.34*x-.61*y)
  const tone=1+f*(weather-.09*puff-.19*smile-.09*temple)
  c.setXYZ(i,min(1,c.getX(i)*tone),min(1,c.getY(i)*tone),min(1,c.getZ(i)*tone))
 }
 c.needsUpdate=true
}
