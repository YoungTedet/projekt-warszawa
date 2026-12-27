import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'

export const descriptor={id:'A09',base:'f',key:'f-photoai',label:'Ada',age:28,photo:'P01/09',group:'Na mieście',
 height:176,top:'sweatshirt',bottom:'wide',tc:'#402f2c',bc:'#bcaa8f',hair:'bun',shade:'#23171a',extras:'glasses'}
export const settings={source:'A09',face:'A09',head:'A09',base:'f',blend:0,seed:9,height:176,stylize:.28,style:'source',
 hairColor:descriptor.shade,brow:'silk',browColor:'#251816',skin:'#c59779',iris:'#59362a',build:-.33,bodyFat:-.33,shoulders:-.17,bust:-.16,
 hips:.056,legs:.39,waist:-.48,arms:-.22,thighs:-.12,eyes:-.05,lids:-.08,jaw:-.31,width:-.27,length:.28,tilt:.22,brows:.12,cheeks:.25,
 chin:.2,noseTip:-.06,nose:.08,bridge:-.06,browArch:.29,browWeight:.47,lips:.46,mouth:.2,corners:-.09,
 lipTint:.42,lipColor:'#8a4130',gloss:.29,blush:.23,blushColor:'#9d4c42',liner:.41,linerStyle:'kitten',mascara:.55,contour:.30,shadow:.42,shadowColor:'#5c372d',
 earrings:'hoop',glasses:'square',topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'}
export async function preview(load,detail=0){
 const model=await load(detail?'A09-daleko.glb':'A09.glb')
 const engine=createEngine({load:async()=>model})
 const prior=bySource.get('A09')
 if(!prior)bySource.set('A09',descriptor)
 let actor
 try{
  actor=await engine.create(settings,{detail})
  tailor(actor)
  actor.sample(0,'pose')
  return {...actor,dispose(){actor.dispose();engine.dispose()}}
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!prior)bySource.delete('A09')}
}
const {sin,cos,abs,exp,min,max,PI,atan2}=Math,tau=2*PI
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
const sq=x=>x*x,fract=x=>x-Math.floor(x)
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

const blend=(a,b,t)=>a+(b-a)*t
const clamp=t=>max(0,min(1,t))
const bell=x=>exp(-x*x)
function builder(actor,name,color,roughness=.8,metalness=0){
 const pos=[],uv=[],colors=[],si=[],sw=[],tri=[]
 const sk=actor.skeleton,lod=actor.detail
 const bone=Object.fromEntries(sk.bones.map((b,i)=>[b.name,i]))
 function grid(nx,ny,fn){
  const level=[1,.52,.33,.23][lod]
  nx=max(2,Math.ceil(nx*level));ny=max(2,Math.ceil(ny*level))
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const k=pos.length/3
   const [x,y,z,shade=1,a='Head',b='Neck',f=0,u=i/nx,v=j/ny]=fn(i/nx,j/ny)
   pos.push(x,y,z);uv.push(u,v);si.push(bone[a],bone[b],0,0);sw.push(1-f,f,0,0)
   colors.push(...(Array.isArray(shade)?shade:[shade,shade,shade]))
   if(i&&j){const q=k-nx-2;tri.push(q,q+1,k,q,k,k-1)}
  }
 }
 function ball(center,radius,a='Head',b='Neck',f=0,steps=16){
  grid(steps,Math.ceil(.56*steps),(u,t)=>{
   const p=(t-.5)*3.11,d=cos(p),w=u*tau
   return [center[0]+radius[0]*d*sin(w),center[1]+radius[1]*sin(p),center[2]+radius[2]*d*cos(w),.89+.10*t,a,b,f]
  })
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3],['skinWeight',sw,4]])
   g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(tri);g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({name,color,roughness,metalness,vertexColors:true,side:T.DoubleSide})
  const m=new T.SkinnedMesh(g,mat);m.name='A09_'+name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true
  m.bind(sk,new T.Matrix4());actor.rig.add(m)
  actor.diagnostics.triangles+=tri.length/3;actor.diagnostics.draws++
  return m
 }
 return {grid,ball,build}
}

function denim(u,v){
 const y=.025+.85*v,du=abs(u-.5)
 let s=.971+.024*sin(19*u+2.6*sin(8*v))+.018*sin(39*u+1.3*sin(16*v))+.009*cos(194*u+v)
 const stitch=fract(148*v)<.68
 if(du<.0033)s*=.63
 else if(du<.008)s*=1.11
 else if(du<.011&&stitch)s*=1.36
 if(y>.803){
  const edge=min(y-.803,.847-y)
  s*=edge<.002?.65:edge<.004?1.23:.955
  const loop=abs(u-.132)
  if(loop<.026)s*=loop>.019?.64:1.12
 }
 if(u<.19&&y>.66){
  s*=1-.43*bell(u/.009)+.14*bell((u-.016)/.009)
  const hook=abs(u-.077*smooth((y-.688)/.048))
  if(y>.688&&y<.804&&hook<.005)s*=stitch?.66:.87
 }
 if(y>.721&&y<.807&&u>.181&&u<.445){
  const v=abs(y-.804+.065*Math.sqrt(max(0,1-sq((u-.407)/.219))))
  if(v<.0026)s*=.55
  else if(v<.006)s*=1.21
  else if(v<.008)s*=.81
 }
 if(y>.66&&u<.469){
  for(const [a,b] of [[.135,.743],[.302,.691],[.366,.73]]){
   const f=bell((u-a)/.023)*bell((y-b)/.011)
   s+=f*(.28+.16*cos(1736*y+8*sin(238*u))+.11*sin(619*u+312*y))
  }
 }
 const hem=abs(y-.081)
 if(hem<.0028)s*=hem<.0013?.72:1.16
 return [176*s,152*s,119*s]
}

function jeans(m,actor){
 const g=m.geometry,{position:p,skinIndex:si,skinWeight:sw,uv}=g.attributes,colors=[]
 const sk=actor.skeleton,leg=sk.bones.findIndex(b=>b.name==='LeftLeg')
 const low=actor.detail!==0
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x),side=Math.sign(x)
  const dz=z-.017-.024*smooth((y-.272)/.165)+.012*smooth((y-.615)/.166)
  const face=smooth((dz-.012)/.072),front=Math.tanh(18*dz)
  const waist=smooth((y-.692)/.146)
  const legSpace=smooth((.663-y)/.082)*(1-smooth((a-.035)/.101))
  const saddle=bell((y-.673)/.171)*bell(a/.078)
  const knee=bell((y-.418)/.102)
  const line=a-.064-.052*smooth((.739-y)/.337)
  const t=y-.653+.24*(a-.074)+side*.012
  const tuck=.010*(bell(t/.014)-.82*bell((t+.018)/.014))*bell((a-.088)/.074)
  const q=y-.544-.93*(a-.110)
  const fold=(side>0?.019:.008)*(bell((q-.033)/.032)-bell(q/.019))*bell((y-.564)/.099)
  const pleat=smooth((.803-y)/.073)*smooth((y-.395)/.135)*(.008*bell((line+.013)/.021)-.009*bell(line/.012))
  let xx=a+.014*legSpace-.004*smooth((a-.110)/.068)
  let yy=y-.061*saddle*smooth((.811-y)/.124)+.015*waist*smooth(a/.126)
  let zz=z+face*(fold+tuck+pleat+.007*saddle)-front*(.008*knee+.004*legSpace)
  let shade=1+face*(fold*7+tuck*8+pleat*5)-.12*legSpace
  if(x>0&&y<.51){
   // Compress the fabric toward the knee around the actual shin axis.
   const h=smooth((.51-y)/.102),s=clamp((y-(low?.052:.066))/(low?.456:.442))
   const center=.157-.10*y,dx=a-center
   const v=1-(1-s)**1.17
   const radius=blend(low?.665:.733,1.08,smooth((s-.084)/.32))
   const buckle=y-.31-.46*dx
   const roll=.012*bell((buckle-.04)/.034)-.012*bell(buckle/.033)+.006*sin(45*y+dx*41)
   const by=.329+.146*v+.032*sq(s)+.006*s*sin(32*dx+21*z)
   const stack=.005*sin(35*y+dx*27)+.56*roll
   const lateral=(dx/(low?.088:.067))*radius*.060
   xx=blend(xx,.157-.10*by+lateral+stack*smooth(s*6)*Math.tanh(23*dx),h)
   yy=blend(yy,by,h)
   zz=blend(zz,.036+(dz/(low?.094:.079))*radius*.061+.80*roll*front*smooth(s*6),h)
   const transfer=smooth((.405-y)/.107)
   let k=0
   for(let j=0;j<4;j++)if(si.getComponent(i,j)===leg)k=j
   for(let j=0;j<4;j++)sw.setComponent(i,j,sw.getComponent(i,j)*(1-transfer))
   si.setComponent(i,k,leg);sw.setComponent(i,k,sw.getComponent(i,k)+transfer)
   shade*=1+stack*7*h
  }else if(x<0&&y<.44){
   const h=smooth((.44-y)/.256)
   const center=.157-.10*y
   xx=blend(xx,.157-.10*(y+.032)+(a-center)*(low?.66:.85),h)
   yy+=h*(low?.045:.031)
   zz=blend(zz,.021+dz*(low?.755:.859)+.003*cos(33*y+35*x),h)
  }
  p.setXYZ(i,side*xx,yy,zz)
  uv.setXY(i,.001+.998*atan2(a,dz)/PI,(y-.025)/.85)
  colors.push(shade,shade,shade)
 }
 paint(m.material,'Ada • piaskowy denim',low?256:512,low?512:1024,denim)
 m.material.vertexColors=true;g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals();g.computeBoundingSphere()
}

// Relax only the gathered sleeves. Keep the centre print panel and
// shoulder facing fixed, including their original interpolation weights.
function relaxSleeves(g,low){
 const p=g.attributes.position,ix=g.index.array
 const adjacent=Array.from({length:p.count},()=>new Set())
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){
  const a=ix[i+k],b=ix[i+(k+1)%3]
  adjacent[a].add(b);adjacent[b].add(a)
 }
 const ids=[]
 for(let i=0;i<p.count;i++){
  const a=abs(p.getX(i))
  const w=smooth((a-.128)/.093)*(1-smooth((a-.331)/.042)*.65)
  if(w>0&&adjacent[i].size>2)ids.push([i,w*(low?.22:.58)])
 }
 for(let n=0;n<(low?2:8);n++){
  const input=p.array.slice()
  for(const [i,w] of ids)for(let q=0;q<3;q++){
   let mean=0
   for(const j of adjacent[i])mean+=input[3*j+q]
   p.array[3*i+q]=blend(input[3*i+q],mean/adjacent[i].size,w)
  }
 }
}
// Decimation can drop narrow triangles in the fan connecting the waist
// to the hem. Pair two open edges sharing a tip, without bridging the
// actual waist opening. The existing weights and UVs remain intact.
function mendHem(m,actor){
 if(actor.detail<2)return
 const g=m.geometry,ix=g.index.array,p=g.attributes.position
 const edges=new Map(),fans=new Map(),extra=[]
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){
  const a=ix[i+k],b=ix[i+(k+1)%3]
  const key=min(a,b)*p.count+max(a,b)
  if(edges.has(key))edges.set(key,null)
  else edges.set(key,[a,b])
 }
 const pos=i=>new T.Vector3().fromBufferAttribute(p,i)
 for(const pair of edges.values()){
  if(!pair)continue
  const [a,b]=pair,tip=abs(p.getY(a)-.87)<abs(p.getY(b)-.87)?b:a
  const near=tip===a?b:a
  const step=p.getY(tip)>.885?.009:.047
  if(abs(p.getY(near)-.87)>.053||abs(p.getX(near))>.148||abs(p.getY(tip)-p.getY(near))<step)continue
  if(!fans.has(tip))fans.set(tip,[])
  fans.get(tip).push(near)
 }
 const point=i=>atan2(p.getX(i),p.getZ(i)-.03)
 const existing=new Set()
 const tri=(a,b,c)=>[a,b,c].sort((a,b)=>a-b).join(',')
 for(let i=0;i<ix.length;i+=3)existing.add(tri(ix[i],ix[i+1],ix[i+2]))
 for(const [tip,fan] of fans){
  const sorted=[...new Set(fan)].sort((a,b)=>point(a)-point(b))
  for(let i=0;i<sorted.length;i++){
   const a=sorted[i],b=sorted[(i+1)%sorted.length]
   if(existing.has(tri(tip,a,b)))continue
   const distance=pos(a).distanceTo(pos(b))
   if(distance>.032||distance<.00015)continue
   const q=pos(tip)
   const normal=pos(a).sub(q).cross(pos(b).sub(q))
   if(normal.lengthSq()<1e-14)continue
   if(normal.dot(new T.Vector3(q.x,0,q.z-.03))>0)extra.push(tip,a,b)
   else extra.push(tip,b,a)
   existing.add(tri(tip,a,b))
  }
 }
 if(extra.length){
  actor.diagnostics.triangles+=extra.length/3
  g.setIndex([...ix,...extra]);g.computeVertexNormals()
 }
}
function pullover(m,actor){
 const g=m.geometry,{position:p,skinIndex:si,skinWeight:sw,uv}=g.attributes,colors=[]
 const sk=actor.skeleton,low=actor.detail>0,spine=sk.bones.findIndex(b=>b.name==='Spine2')
 const sleeveBone=sk.bones.map(b=>/Arm|Hand/.test(b.name))
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x),side=Math.sign(x)
  let weight=0
  for(let j=0;j<4;j++)if(sleeveBone[si.getComponent(i,j)])weight+=sw.getComponent(i,j)
  const sleeve=max(smooth((a-.183)/.052),smooth((weight-.25)/.54))
  const body=1-sleeve
  const neck=smooth((y-1.12)/.095)*(1-smooth((a-.035)/.047))
  const v=smooth((y-1.122-a*1.12)/.028)*smooth((z-.012)/.053)
  const f=smooth((z-.022)/.087)
  const lowBand=body*clamp((1.114-y)/.337)
  const fold=.0049*sin(74*x+12*y)+.005*sin(35*x-11*y)
  const drape=.006*cos(x*27)+.008*sin(x*18+z*13)+.028*smooth((x+.08)/.172)*f
  const cuff=sleeve*smooth((a-.29)/.063)
  const folds=sleeve*(.0028*cos(111*y+24*z)+.003*sin(67*y-7*z+14*a))
  const base=y+lowBand*((low?.117:.093)+drape)
  const hem=body*smooth((.94-y)/.145)
  const fall=.009*sin(x*52-18*z)+.005*sin(21*x+26*z)
  const xx=x*(1+.123*lowBand+.045*body-.21*neck-.153*hem)+side*folds+.31*hem*fall
  const yy=base-.021*neck-.007*cuff+folds+.004*lowBand*sin(x*54+32*z)+hem*(.49*fall-.006)
  const front=blend(z,min(z,.045),neck*.94*smooth((z-.029)/.041))
  const board=f*body*smooth((y-.821)/.148)*(1-smooth((y-1.092)/.037))*(1-smooth((a-.115)/.062))
  const zz=blend(front,.15-.017*sq(x/.165)-.092*(y-1.013),board*.76)+lowBand*(fold+.001)+folds-.033*v+hem*(.73*fall-.014*Math.tanh(28*(z-.03)))
  p.setXYZ(i,xx,yy,zz)
  if(lowBand>.01){
   const t=smooth((lowBand-.01)/.61)
   let k=0
   for(let j=0;j<4;j++)if(si.getComponent(i,j)===spine)k=j
   for(let j=0;j<4;j++)sw.setComponent(i,j,sw.getComponent(i,j)*(1-t))
   si.setComponent(i,k,spine);sw.setComponent(i,k,sw.getComponent(i,k)+t)
  }
  uv.setXY(i,8*(x+.47*z),8*(y+.17*z))
  const s=1+fold*9*lowBand+folds*8-.15*cuff-.20*neck-.07*smooth((.824-y)/.02)*body
  colors.push(s,s,s)
 }
 relaxSleeves(g,low)
 paint(m.material,'Ada • bawełna pętelkowa',192,192,(u,v)=>{
  const t=.97+.049*cos(52*tau*u+2.7*sin(28*tau*v))+.026*cos(78*tau*v)
  return [55*t,39*t,35*t]
 })
 m.material.vertexColors=true;m.material.side=T.DoubleSide
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere()
}

function finish(actor){
 const exposed=builder(actor,'Talia i dekolt','#ffffff',.75)
 const zipper=builder(actor,'Suwak i nity','#d4b28b',.35,.42)
 const knit=builder(actor,'Stójka','#392a27')
 const seam=builder(actor,'Obszycie','#211716')
 exposed.grid(60,25,(u,v)=>{
  const a=tau*(u-.5),f=cos(a),x=.102*sin(a)*(1-.07*sin(3*v))*(.80+.20*smooth((v-.18)/.21))
  const navel=bell((v-.522)/.043)*bell(x/.006)
  const y=.811+.153*v,z=.031+f*(.034+.023*smooth((v-.355)/.157)-.014*smooth((v-.59)/.34)-.003*navel+.0015*cos(69*x))
  const shade=.94-.28*smooth((v-.526)/.214)-.24*navel-.21*(1-smooth((v-.346)/.143))+.039*cos(75*x)
  return [x,y,z,shade,'Spine','Spine1',smooth(v*1.27),.382+.10*sin(a),.441+.135*(.522-v)]
 })
 zipper.ball([0,.827,.104],[.009,.008,.003],'Hips','Spine',.51)
 for(const x of [-.002,.002])zipper.ball([x,.895,.088],[.0024,.0025,.0019],'Spine','Spine1',.54,10)
 for(const s of [-1,1]){
  const hand=s>0?'LeftHand':'RightHand',arm=s>0?'LeftForeArm':'RightForeArm'
  const sk=actor.skeleton
  const pivot=name=>new T.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.findIndex(b=>b.name===name)].clone().invert())
  const end=pivot(hand),axis=end.clone().sub(pivot(arm)).normalize()
  const across=axis.clone().cross(new T.Vector3(0,0,1)).normalize()
  const out=axis.clone().cross(across)
  knit.grid(38,15,(u,v)=>{
   const a=tau*u,t=min(1,v*1.18),roll=smooth((v-.849)/.151)
   const gather=.0025*sin(3*a+6*t)+.002*cos(14*t+sin(2*a))
   const r=.040-.009*smooth(t*1.5)+.00085*cos(17*a)+gather-.017*roll
   const h=-.058+.080*t-.004*roll+.005*t*sin(a+.45*s)
   const p=end.clone().addScaledVector(axis,h).addScaledVector(across,r*cos(a)).addScaledVector(out,r*sin(a))
   return [p.x,p.y,p.z,.78+.07*cos(17*a)+gather*22-.28*roll,arm,hand,smooth(.261+.584*t)]
  })
 }
 // The folded stand curves around a shallow V. Use the same profile to
 // seat the zip teeth and the inside facing on the open edges.
 function stand(side,u,t){
  const a=(.039+.831*t)+(PI-.039-.831*t)*u,front=cos(a)
  const pitch=smooth(u*3.1)
  const y=blend(1.134+.046*pitch-.022*bell((u-.357)/.24)*smooth(7*u),1.258-.013*pitch,t)
  const z=.012+(front>=0?.124-.042*pitch+.019*t:.072+.011*t)*front
  const x=side*(.094+.018*t-.014*pitch)*sin(a)
  return [x,y,z]
 }
 for(const side of [-1,1]){
  knit.grid(32,13,(u,t)=>{
   const [x,y,z]=stand(side,u,t)
   return [x,y,z,.77+.16*t+.07*sin(8*u),'Spine2','Neck',.31*t]
  })
  // Return the fabric under the slider. Match the first sampled edges
  // of the collar exactly on the two simplified shirt meshes.
  if(actor.detail>=2)knit.grid(8,2,(u,t)=>{
   const [x,y,z]=stand(side,(actor.detail===2?3/11:2/8)*u,0)
   const turn=1-t
   return [x*(1-.05*turn),y-.026*turn,z-.04*turn,.61+.10*t,'Spine2','Neck',0]
  })
  seam.grid(32,3,(u,t)=>{
   const [x,y,z]=stand(side,u,1-.026*t)
   return [x*1.012,y,z*1.016,.86,'Spine2','Neck',.31]
  })
  zipper.grid(6,42,(u,t)=>{
   const [x,y,z]=stand(side,0,t)
   return [x+.0021*cos(u*tau),y,z+.0022*sin(u*tau),.86+.14*cos(t*PI*42),'Spine2','Neck',.31*t]
  })
 }
 exposed.grid(22,20,(u,t)=>{
  const [a,y,z]=stand(1,0,t*.675)
  const k=2*u-1,x=k*a
  const f=smooth((t-.30)/.70)
  const inside=smooth((t-.76)/.24)
  const depth=blend(z-.001+.003*(1-k*k),.035+.012*(1-k*k)-.013*inside,f)
  const shade=.72+.12*t-.1*k*k
  return [x*(1-.13*f*f-.23*inside),y,depth,shade,'Spine2','Neck',.31*t,.381+x*1.12,.235-.116*t]
 })
 zipper.ball([0,1.133,.141],[.0045,.006,.0037],'Spine2')
 zipper.grid(24,7,(u,v)=>{
  const a=tau*u,b=tau*v,r=.006+.0018*cos(b)
  return [r*cos(a),1.122+r*sin(a),.145+.0017*sin(b),1,'Spine2']
 })
 // Sample the atlas and lighting model of the actual character. This
 // avoids a visible material seam where the open neckline meets skin.
 const bare=exposed.build(),g=bare.geometry
 let skin
 actor.rig.traverse(m=>{if(m.material?.name==='Cera')skin=m.material})
 const mat=bare.material
 mat.color.copy(skin.color);mat.map=skin.map;mat.roughness=skin.roughness
 mat.onBeforeCompile=skin.onBeforeCompile;mat.customProgramCacheKey=skin.customProgramCacheKey
 const p=g.attributes.position,n=g.attributes.normal
 for(let i=0;i<p.count;i++){
  if(p.getY(i)<1.1)continue
  const v=new T.Vector3(p.getX(i)*3,.34-.30*smooth((p.getY(i)-1.174)/.044),1).normalize()
  n.setXYZ(i,v.x,v.y,v.z)
 }
 for(const b of [knit,seam,zipper])b.build()
}
function styleHair(actor){
 const style=builder(actor,'Włosy • przedziałek','#1e1516',.53)
 style.grid(72,28,(u,t)=>{
  const a=(u-.5)*tau,front=cos(a)
  const part=bell(a/.078)
  const y0=1.293+.116*smooth((front+.35)/1.30)-.004*part
  const v=blend(Math.asin((y0-1.354)/.116),1.558,t)
  const w=.0016*sin(37*a+5*t)+.0023*cos(18*a+7*t)-.003*part
  const x=(.086+w)*cos(v)*sin(a),z=.035+(.110+w)*cos(v)*front
  return [x,1.354+.116*sin(v),z,.82+.14*cos(34*a+3*t)+.18*part,'Head','Neck',0,u*5+t*.34,t]
 })
 for(let k=0;k<6;k++){
  const a=tau*k/6
  style.grid(17,11,(u,t)=>{
   const p=tau*u,w=(t-.5)*3.11,f=cos(w)
   const x=.023*sin(a)+.025*f*cos(p),z=-.067+.020*cos(a)+.024*f*sin(p)
   const y=1.292+.010*cos(a)+.032*sin(w)
   return [x,y,z,.91+.11*sin(5*p+w),'Head','Neck',0,u,t]
  })
 }
 for(const s of [-1,1])for(let k=0;k<(actor.detail>1?2:5);k++){
  style.grid(7,28,(u,t)=>{
   const a=tau*u,q=k*.0037
   const x=s*(.006+.052*smooth(t*2.76)+.003*sin(7*t+2*k)+q*(.68-t))
   const y=1.429-(.176-.008*k+.006*s)*t
   const z=.108+.023*bell((t-.155)/.224)+.005*sin(3.46*t)-.0011*k+.001*sin(k+6*t)
   const r=(k<2?.0053:.0016)*(.089+.91*Math.pow(1-t,.56))
   return [x+r*cos(a),y,z+.57*r*sin(a),1+.16*cos(a),'Head','Neck',0,u,t]
  })
 }
 const m=style.build()
 paint(m.material,'Ada • gładkie upięcie',128,128,(u,v)=>{
  const t=.9+.21*sin(15*tau*u+1.6*sin(v*tau))+.17*cos(32*tau*u+.5*sin(v*tau))+.11*sin(v*tau)
  return [36*t,23*t,22*t]
 })
 m.material.vertexColors=true;m.material.roughness=.53
}
function tailor(actor){
 const old=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material
  if(/^Akcesoria_|^Wykończenie_|^Przeszycia_nogawek|^Twarz_i_nakrycie/.test(m.name)||mat.name==='Włosy')old.push(m)
  if(mat.name==='Dół • wide'){jeans(m,actor);mendHem(m,actor)}
  if(mat.name==='Góra • sweatshirt'){pullover(m,actor);mendHem(m,actor)}
  if(m.name==='Frames'){
   const g=m.geometry,p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    p.setXYZ(i,x*1.058,1.354+(y-1.354)*.74,z+.0017)
   }
   g.computeVertexNormals();g.computeBoundingSphere()
   mat.color.set('#301b17');mat.roughness=.25
  }
  if(m.name==='Earrings'){mat.color.set('#fed888');mat.metalness=.54;mat.roughness=.24}
  if(mat.name==='Cera'){
   const g=m.geometry,p=g.attributes.position,ix=g.index.array,kept=[]
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(y<1.135||y>1.233||abs(x)>.107)continue
    const q=smooth((abs(x)-.038)/.048)*smooth((1.233-y)/.046)
    const tucked=smooth((1.195-y)/.037)*smooth((abs(x)-.014)/.026)
    const cap=.021+.046*smooth((y-1.159)/.044)
    p.setXYZ(i,Math.sign(x)*min(cap,abs(x)*(1-.18*q-.34*tucked)),y-.006*q,z-.013*q-.012*tucked)
   }
   for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    const y=(p.getY(a)+p.getY(b)+p.getY(c))/3
    const x=abs(p.getX(a)+p.getX(b)+p.getX(c))/3
    if(y>1.075&&y<1.209&&x>.078)continue
    if(x>.227&&y<1.073){
     const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
     if(.51*(x-.352)-.56*(y-.882)+.65*(z-.141)<-.013)continue
    }
    kept.push(a,b,c)
   }
   actor.diagnostics.triangles+=(kept.length-ix.length)/3
   g.setIndex(kept)
  }
 })
 if(!actor.rig.getObjectByName('Earrings')){
  const studs=builder(actor,'Złoto','#fed888',.3,.51)
  for(const s of [-1,1])studs.grid(43,13,(u,v)=>{
   const a=tau*u,b=tau*v,r=.016+.002*cos(b)
   return [s*(.071+r*cos(a)*.64+.002*sin(b)),1.305+r*sin(a),.024+r*cos(a)*.76,1]
  })
  studs.build().name='Earrings'
 }
 for(const m of old){actor.diagnostics.triangles-=m.geometry.index.count/3;actor.diagnostics.draws--;m.removeFromParent();m.geometry.dispose();m.material.dispose()}
 finish(actor);styleHair(actor)
}

