import {normalizeWeights} from '../../surface-fit.mjs'
import {fitNecklace} from '../../necklace.mjs'
import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'

const source={id:'D09',label:'Pola',group:'Rower',base:'f',key:'f-probadi',age:23,height:168,
 photo:'P04/09',top:'jersey',bottom:'bike',hair:'long',shade:'#583119',tc:'#f5f5f6',bc:'#212431',
 extras:'bike:road,sock:white',print:'adi'}
export const settings={
 source:'D09',base:'f',face:'D09',head:'D09',blend:0,height:source.height,seed:39,age:.05,
 style:'cascade',hairColor:'#67452e',hairLength:-.82,parting:.73,volume:-.8,waviness:-.44,roots:.2,
 skin:'#e7c5aa',iris:'#6f492d',irisSize:.04,stylize:.34,brow:'silk',browColor:'#533829',browWeight:.05,
 brows:-.16,browArch:-.07,tilt:.15,eyes:-.1,lids:.025,spacing:.09,chin:.1,jaw:-.31,width:-.14,length:.16,
 nose:-.07,noseWidth:-.13,noseTip:-.05,bridge:.08,cheeks:.26,mouth:.33,lips:.19,corners:.07,
 lipTint:.31,lipColor:'#b8756e',gloss:.06,blush:.075,blushColor:'#bf7058',liner:.055,mascara:0,
 shadow:.015,shadowColor:'#9d7d69',freckles:.12,contour:.07,
 bodyFat:-.32,definition:.45,upperMuscle:.25,legMuscle:.41,bust:.05,glutes:.06,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'D09-daleko.glb':'D09.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  tailor(actor)
  actor.sample(0,'pose','happy',.8)
  actor.root.name='D09_Pola'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
const {sin,cos,abs,min,max,exp,PI}=Math,tau=2*PI,smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x),bell=x=>exp(-x*x)
// A compact knit map, generated with the same pattern in Node and WebGL.
const marks={
 a:['0110','0001','0111','1001','0111'],d:['0001','0001','0111','1001','1001','0111'],i:['1','0','1','1','1','1'],
 K:['10001','10010','11100','10010','10001'],R:['11110','10001','11110','10010','10001'],
 E:['1111','1000','1110','1000','1111'],C:['01111','10000','10000','10000','01111'],
 I:['111','010','010','010','111'],O:['01110','10001','10001','10001','01110']
}
function textile(mat,top,level){
 const w=[1024,512,256,128][level],h=w/2,data=new Uint8Array(4*w*h)
 function rgb(i,r,g,b){data[i]=min(255,max(0,r));data[i+1]=min(255,max(0,g));data[i+2]=min(255,max(0,b));data[i+3]=255}
 let seed=2114
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,v=j/h,a=abs(u-.5),k=(j*w+i)*4
  const dot=(i+(j%4<2?0:1))%3===0,noise=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  const knit=(dot?-7:2)+noise*12
  if(top){
   const y=v*.64
   // Curved flatlock at the insert, fine ventilation holes on the side,
   // and a folded raglan seam terminating below the shoulder.
   const panel=.196+.033*bell((y-.231)/.079)-.021*bell((y-.423)/.088)
   const sleeve=.126+.118*smooth((y-.096)/.116)
   const d=a-panel,side=smooth((y-.237)/.084)*smooth((.343-a)/.062)
   const stripe=d>0?side*(dot&&j%3===0?-43:-14):0
   const join=t=>abs(t)<.0024?-33:abs(t-.004)<.0018?12:abs(t-.008)<.0013?(j%4?-27:4):0
   const seam=side*join(d)+smooth((.245-y)/.038)*smooth((y-.095)/.047)*join(a-sleeve)
   const band=y-.122+.61*a*a+.004*sin(12*a)
   const collar=(1-smooth((a-.19)/.047))*(band<.011?-14+3*sin(i*1.72):band<.0125?-30:band<.014?-8:band<.015?-21:0)
   const rib=(j%6<2?-4:1)+(i%5===0?-4:1)
   const base=216+stripe+seam+knit+collar+rib
   rgb(k,base,base+2,base+10)
  }else{
   const y=.901-v*.45,x=a*.38
   const outer=.071+.58*(y-.52)**2+.013*sin(9*y)
   const panel=smooth((x-outer)*420)*smooth((.798-y)*18)
   const seam=x-outer
   const gripper=y<(level?.506:.531)
   const hem=level?.505:.53
   const stitch=((abs(seam)<.0012||abs(seam-.004)<.0008)&&y<.784||abs(y-hem)<.0011||abs(y-hem-.004)<.0008)
   const trim=gripper?(i%4===0?-18:-10):0
   const welt=abs(seam-.002)<.001&&y<.784?-9:abs(y-hem-.002)<.001?-11:0
   const stretch=panel*(.5+.5*cos(seam*73))*smooth((.764-y)/.125)
   const base=26+panel*17+stretch*13+trim+welt+knit*.76+(stitch?(j%3?45:19):0)
   rgb(k,base,base+5,base+15)
  }
 }
 function lettermark(word,cx,y,size,color){
  const width=Array.from(word,l=>marks[l][0].length+1).reduce((a,b)=>a+b,0)-1
  let x=cx-width*size/2
  for(const l of word){
   const mask=marks[l]
   for(let j=0;j<mask.length;j++)for(let i=0;i<mask[j].length;i++)if(mask[j][i]==='1'){
    const b=y-size*(mask.length-j),a=x+size*i+.23*(y-b)
    for(let v=Math.round(b);v<Math.round(b+size);v++)for(let u=Math.round(a);u<Math.round(a+size);u++)rgb(4*(u+v*w),...color)
   }
   x+=size*(mask[0].length+1)
  }
 }
 if(level<2){
  if(top){
   // Tonal heat transfer, with a cool edge so the white-on-white emblem
   // stays legible at distance and in the bright outdoor studio.
   for(const shadow of [true,false]){
    const color=shadow?[145,150,165]:[255,255,255]
    const dy=shadow?h*.0042:0
    for(let j=0;j<3;j++){
     const x0=w*(.475+.022*j)+dy*.3,y0=h*.426+dy
     for(let b=0;b<h*(.018+.016*j);b++)for(let a=0;a<w*.014;a++)rgb(4*(Math.floor(x0+a-b*.50)+w*Math.floor(y0-b)),...color)
    }
    lettermark('adi',w*.498+dy*.3,h*.467+dy,w*.00275,color)
   }
  }else for(const s of [-1,1])lettermark('KRECIO',w*(.5+s*.324),h*(level?.819:.761),w*.003,[226,231,236])
 }
 const tex=new T.DataTexture(data,w,h)
 tex.name=top?'Pola • microfibre':'Pola • KRECIO'
 tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.anisotropy=4;tex.needsUpdate=true
 mat.color.set('#ffffff');mat.map=tex;mat.normalMap=null;mat.metalnessMap=null;mat.roughnessMap=null;mat.roughness=top?.77:.82
 mat.metalness=0;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>tex.dispose())
}
// The distant rigs keep a short overlap of bare arm under each cuff.
// Their coarse triangles can cut through the jersey when the rider bends.
// Bring only that hidden overlap inward, using the actual elbow axes.
function fitUnderJersey(actor,skin,jersey){
 const p=skin.attributes.position
 const joint=name=>new T.Vector3().setFromMatrixPosition(actor.skeleton.boneInverses[actor.skeleton.bones.findIndex(b=>b.name===name)].clone().invert())
 const shoulder=joint('LeftArm'),axis=joint('LeftForeArm').sub(shoulder).normalize()
 const point=new T.Vector3()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=abs(x)
  if(w>.117&&y>.965&&y<1.175){
   point.set(w,y,z).sub(shoulder)
   const d=point.dot(axis),amount=.335*smooth((.145-d)/.05)
   if(!amount)continue
   point.addScaledVector(axis,-d).multiplyScalar(1-amount).addScaledVector(axis,d).add(shoulder)
   p.setXYZ(i,Math.sign(x)*point.x,point.y,point.z)
  }else if(w<.108&&y>1.116&&y<1.244){
   const below=smooth((1.244-y)/.038)*smooth((y-1.116)/.044)*smooth((.108-w)/.042)
   const shoulderEdge=smooth((w-.032)/.034)*below
   p.setXYZ(i,x*(1-.15*below-.23*shoulderEdge),y-.006*shoulderEdge,
    z-.015*below*smooth((z+.006)/.044))
  }
 }
 p.needsUpdate=true
 skin.computeBoundingSphere()
 const q=jersey.attributes.position
 for(let i=0;i<q.count;i++){
  const x=q.getX(i),y=q.getY(i),z=q.getZ(i),w=abs(x)
  if(w<.145||y<.946||y>1.17)continue
  point.set(w,y,z).sub(shoulder)
  const d=point.dot(axis)
  point.addScaledVector(axis,-d)
  const r=point.length(),k=smooth((d-.039)/.056)
  if(!k||r<.001||r>.07)continue
  point.multiplyScalar(1+k*(max(.041/r,1.023)-1)).addScaledVector(axis,d).add(shoulder)
  point.z+=.003*k
  q.setXYZ(i,Math.sign(x)*point.x,point.y,point.z)
 }
 jersey.computeVertexNormals();jersey.computeBoundingSphere()
}

// The collar and the jersey under its edge need the same shoulder motion.
// This also limits influences from distant arm vertices on coarse triangles.
function alignCollar(actor,g,under=false){
 const {position:p,skinIndex:index,skinWeight:weight}=g.attributes
 const chest=actor.skeleton.bones.findIndex(b=>b.name==='Spine2')
 const neck=actor.skeleton.bones.findIndex(b=>b.name==='Neck')
 for (let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const k=smooth((.145-abs(x))/.066)*smooth((y-1.026)/.079)*smooth((z+.024)/.046)*
    (under?smooth((1.253-y)/.034)*smooth((abs(x)-.038)/.014):1)
  if(under&&k>0){
   const inset=.013*k*smooth((abs(x)-.045)/.027)
   p.setXYZ(i,x-Math.sign(x)*inset*.48,y-inset,z-inset*.4)
  }
  if(k<=0)continue
  const f=smooth((Math.min(1,(z-.015)/.051)+.13)/1.13)
  const bias=(.54-.315*f)*smooth((y-1.121)/(.115-.037*f))
  const weights=new Map([[chest,k*(1-bias)],[neck,k*bias]])
  for(let j=0;j<4;j++){
   const id=index.getComponent(i,j)
   weights.set(id,(weights.get(id)||0)+(1-k)*weight.getComponent(i,j))
  }
  const fitted=normalizeWeights(weights)
  for(let j=0;j<4;j++){
   index.setComponent(i,j,fitted[j]?.[0]??0)
   weight.setComponent(i,j,fitted[j]?.[1]??0)
  }
 }
}
function tailor(actor){
 const remove=[]
 let skin,jersey
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,g=m.geometry
  if(mat.name==='Cera')skin=g
  if(mat.name==='Góra • jersey')jersey=g
  if(m.name.startsWith('Wykończenie_')||mat.name==='111419'){remove.push(m);return}
  if(mat.name==='Usta')mat.color.multiply(new T.Color(.98,1.62,1.53))
  if(mat.name==='Zęby'){
   mat.color.set('#c6bcaa')
   const p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(y<1.292||z<.105)continue
    // Narrow the space between neighbouring incisors; retain the gum edge.
    const center=abs(x)<.005?0:Math.sign(x)*.011
    p.setX(i,x+.082*(x-center))
   }
  }
  if(mat.name==='Rzęsy'){
   mat.transparent=true;mat.depthWrite=false;mat.alphaTest=.09;mat.opacity=.45
   mat.color.set('#70473b')
  }
  if(mat.name.startsWith('Hair •')){
   comb(g)
   mat.roughness=.65
  }
  const top=mat.name==='Góra • jersey',bottom=mat.name==='Dół • bike',tape=mat.name==='999893'
  if(!top&&!bottom&&!tape)return
  if(tape){
   mat.color.set('#c2c5d1');mat.roughness=.76
   const ix=g.index.array,filtered=[]
   for(let j=0;j<ix.length;j+=3)if(g.attributes.position.getY(ix[j])<1.17)filtered.push(ix[j],ix[j+1],ix[j+2])
   actor.diagnostics.triangles-=(ix.length-filtered.length)/3
   g.setIndex(filtered)
  }
  else textile(mat,top,actor.detail)
  const {position:p,uv,normal:n}=g.attributes
  const tint=new T.Float32BufferAttribute(new Float32Array(p.count*3).fill(1),3)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(bottom){
    uv.setXY(i,.5+x/.38,(.901-y)/.45)
    // The hem's tiny closing triangles in the imported mesh used to drag
    // its outside normals into the cap. Restore the cylindrical tangent.
    const hem=1-smooth((y-(actor.detail?.474:.500))/.011)
    if(hem){
     const radial=new T.Vector3((x-Math.sign(x)*.104)*1.13,-.003,z-.052).normalize()
     const normal=new T.Vector3().fromBufferAttribute(n,i).lerp(radial,hem).normalize()
     n.setXYZ(i,normal.x,normal.y,normal.z)
    }
    const q=(.82+.18*smooth((z+.027)/.105))*(1-.29*smooth((y-.703)/.097))
    tint.setXYZ(i,q,q,q)
    continue
   }
   if(top)uv.setY(i,uv.getY(i)/.64)
   const waist=smooth((1.027-y)/.064)*smooth((y-.836)/.06)
   const hem=1-smooth((y-.838)/.093)
   const q=y-.09*x-.009*sin(18*x+1.4)
   const fold=waist*(.0031*sin(131*q)+.00125*cos(202*q+17*x)+.0015*sin(152*y+32*x))
   const z2=z-.012*hem*smooth((z-.051)/.066)+fold*Math.sign(z-.021)
   p.setXYZ(i,x*(1-.029*waist-.044*hem)+fold*n.getX(i),y+.113*x*hem+.013*hem,z2)
   const light=1+fold*33-.072*bell((y-.995)/.011)-.054*waist-.14*smooth((y-1.18)/.027)*bell(x/.078)
   tint.setXYZ(i,light,light,light)
  }
  g.setAttribute('color',tint);mat.vertexColors=true
  if(top)g.computeVertexNormals()
  g.computeBoundingSphere()
 })
 for(const m of remove){
  actor.diagnostics.draws--;actor.diagnostics.triangles-=m.geometry.index.count/3
  m.removeFromParent();m.geometry.dispose();m.material.dispose()
 }
 if(actor.detail>=1)fitUnderJersey(actor,skin,jersey)
 alignCollar(actor,jersey)
 alignCollar(actor,skin,true)
 accessories(actor)
 expression(actor)
}

// Work in the rig's original bind space. Skinned details share the same
// skeleton as the rider, including the wrist when turning the handlebars.
function accessory(actor,name,color,roughness,metal,fn){
 const pos=[],rgb=[],skin=[],weights=[],indices=[]
 const scale=[1,.59,.42,.29][actor.detail]
 const bone=Object.fromEntries(actor.skeleton.bones.map((b,i)=>[b.name,i]))
 function grid(nx,ny,sample){
  nx=max(4,Math.round(nx*scale));ny=max(4,Math.round(ny*scale))
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const k=pos.length/3
   const [x,y,z,shade,a,b,f]=sample(i/nx,j/ny)
   pos.push(x,y,z);rgb.push(shade,shade,shade)
   skin.push(bone[a],bone[b],0,0);weights.push(1-f,f,0,0)
   if(i&&j){const q=k-nx-2;indices.push(q,q+1,k,q,k,k-1)}
  }
 }
 fn(grid)
 const geometry=new T.BufferGeometry()
 for(const [key,data,size] of [['position',pos,3],['color',rgb,3],['skinWeight',weights,4]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,size))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));geometry.setIndex(indices);geometry.computeVertexNormals()
 const material=new T.MeshStandardMaterial({name,color,roughness,metalness:metal,vertexColors:true,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.name='D09_'+name;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
 mesh.bind(actor.skeleton,new T.Matrix4());actor.rig.add(mesh)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=indices.length/3
}
function accessories(actor){
 // Turned rib knit. Its upper lip returns under the neck to cover the
 // tiny uneven cut edge of the source shirt on both meshes.
 accessory(actor,'Lamówka dekoltu','#ececf2',.81,0,grid=>{
  grid(96,14,(u,v)=>{
   const a=tau*u,b=tau*v,c=cos(a),f=smooth((c+.13)/1.13)
   const y=1.236-.037*f-.004*sin(a)**2*f
   const dr=.0066*cos(b)-.003*sin(b)
   return [(.061+dr)*sin(a),y+.0059*sin(b)-.0034*cos(b),.015+(.051+dr)*c,
    .948+.043*cos(42*a)+.043*sin(b)-.13*bell((v-.92)/.046),'Spine2','Neck',.54-.315*f]
  })
  // The simplified neckline and separate folded trim can open along the
  // front. Continue the inner facing beneath both edges on distant rigs.
  if(actor.detail>=2)grid(52,4,(u,v)=>{
   const a=(u-.5)*4.84,c=cos(a),f=smooth((c+.13)/1.13)
   const y=1.236-.037*f-.004*sin(a)**2*f
   const inside=max(0,1-2*v),outside=max(0,2*v-1)
   const side=smooth((abs(a)-.55)/.54)
   const inner=inside*(1-.64*side),outer=outside*(.08+.92*side)
   return [(.062-.019*inner+.012*outer)*sin(a),y-.004+.015*inner-.024*outer,.015+(.052-.018*inner+.008*outer)*c,
    .84+.07*v,'Spine2','Neck',.54-.315*f+.15*inner-.16*outer]
  })
 })
 const bone=name=>new T.Vector3().setFromMatrixPosition(actor.skeleton.boneInverses[actor.skeleton.bones.findIndex(b=>b.name===name)].clone().invert())
 const hand=bone('RightHand'),fore=bone('RightForeArm'),axis=hand.clone().sub(fore).normalize()
 const radial=new T.Vector3().crossVectors(axis,new T.Vector3(1,0,0)).normalize()
 const other=new T.Vector3().crossVectors(axis,radial).normalize()
 const at=hand.clone().addScaledVector(axis,-.022)
 accessory(actor,'Frotka','#16453d',.73,.02,grid=>{
  grid(108,14,(u,v)=>{
   const a=tau*u,b=tau*v,fold=sin(14*a+.64*cos(b)+sin(3*a)),pleat=sin(23*a+2*cos(b+3*a))
   const r=.030+(.012+.003*sin(5*a))*cos(b)+.0036*fold+.0019*pleat
   const z=.015*sin(b)+.005*sin(11*a+.8*cos(b))+.003*sin(5*a)
   const p=at.clone().addScaledVector(radial,r*cos(a)).addScaledVector(other,r*sin(a)).addScaledVector(axis,z)
   return [...p.toArray(),.83+.18*fold+.16*pleat+.12*cos(b),'RightForeArm','RightHand',.14]
  })
 })
 fitNecklace(actor,'crescent')
}
function expression(actor){
 const parts=[],seen=new Set()
 actor.rig.traverse(m=>{
  const d=m.morphTargetDictionary,w=m.morphTargetInfluences
  if(d?.mouthSmile===undefined||d.jawOpen===undefined||seen.has(w))return
  seen.add(w);parts.push({d,w})
 })
 actor.attachments.add({
  reset(){},update(t,mode){
   for(const {d,w} of parts){
    const smile=smooth((w[d.mouthSmile]-.08)/.55)
    w[d.mouthSmile]=min(.43,w[d.mouthSmile]*.61)
    w[d.jawOpen]=min(.11,max(w[d.jawOpen],.075*smile))
    w[d.mouthUpperUp]=min(.17,max(w[d.mouthUpperUp],.12*smile))
    w[d.mouthStretch]=max(w[d.mouthStretch],.25*smile)
    for(const side of ['Left','Right']){
     const i=d['eyeSquint'+side]
     w[i]=max(w[i],(side==='Left'?.35:.31)*smile*(1-w[d['eyeBlink'+side]]))
    }
   }
  }
 })
}
function comb(g){
 const {position:p}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.sign(x)
  const front=smooth((z-.017)/.06),tip=smooth((1.242-y)/.119),lower=smooth((1.333-y)/.122)
  const fall=smooth((1.306-y)/.092)
  const wave=sin(28*y+4*x+z*24)
  const y2=y+tip*(side*.004+.005*sin(x*147+z*28))-.006*fall*wave
  const trim=.017*front*tip+.024*lower*(1-front)
  const root=bell((y-1.413)/.041)*bell((x-.013)/.041)*smooth((z-.05)/.048)
  const high=smooth((y-1.286)/.093)
  const edge=smooth((abs(x)-.047)/.052)
  const x2=x*(1-.136*lower-.058*tip*(1-front)-.156*edge*(1-lower))+
   side*.009*front*tip-.005*wave*tip-.007*fall*x-.012*Math.tanh((x-.013)*73)*root
  const fringe=bell((y-1.401)/.018)*bell((x-.013)/.021)*smooth((z-.065)/.035)
  const z2=z+(1-2*front)*trim-.014*high*smooth((z-.106)/.025)+.001*root+.011*smooth((-z-.066)/.04)
  const join=.0022*Math.tanh((x2-.0121)*395)*fringe
  p.setXYZ(i,x2-join,y2+.004*root-.002*fringe-.005*smooth((y-1.445)/.022),z2+.002*fringe)
 }
 g.computeBoundingSphere()
}
