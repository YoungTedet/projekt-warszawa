import {garment} from './gear.mjs'
import {project} from '../D15/cloth.mjs'
import * as T from 'three'
const {abs,floor,sin,cos,min,max,hypot,PI}=Math
const fract=x=>x-floor(x),sq=x=>x*x
function paint(name,size,h,fn){
 const pixels=new Uint8ClampedArray(size*h*4)
 let noise=824
 // These two yarns repeat every 3 rows and 4 columns.
 const weft=[1,cos(.4*Math.sqrt(3)),cos(.4*Math.sqrt(3))],warp=[0,1,0,-1]
 for(let j=0;j<h;j++)for(let i=0;i<size;i++){
  const k=4*(i+j*size),tone=fn((i+.5)/size,(j+.5)/h)
  if(!tone)continue
  noise=(Math.imul(noise,1664525)+1013904223)>>>0
  const grain=.905+.155*noise/4294967296+(i&1?-.044:.044)*weft[j%3]+.028*warp[(i+(j&1))&3]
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
const seam=(a,h)=>(abs(a)<.0017?.66:abs(a)<.0041?1.14:abs(a)<.0057&&fract(h*142)<.61?1.28:1)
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
    const U=sleeve?.863+line/1.89:back?.616+x/2.5:.243+x*.985
    const V=sleeve?along[k]/.645:(1.44-y)/.645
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
function jeans(actor,m){
 const g=m.geometry,{position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x),side=Math.sign(x)
  const dz=z-.018-.022*smooth((y-.29)/.129)+.016*smooth((y-.62)/.12)
  const dx=a-.16+.106*y,front=Math.tanh(23*dz)
  const folded=y+.32*dx+side*.021+.13*dz
  const knee=bell((y-.424)/.109),stack=bell((y-.17)/.081)
  const drape=.0031*sin(103*dx+.8*sin(12*y))*smooth((.80-y)/.119)
  const pleats=.0049*sin(67*folded)*stack+.0038*sin(75*(y-.37*dx)+side*.6)*knee+drape
  const gap=.011*smooth((.66-y)/.145)*smooth((.093-a)/.064)
  const shift=.009*stack+.004*smooth((.35-y)/.15)
  const rise=bell((y-.704)/.109)*bell(a/.052)
  const tuck=y-.701-.31*(a-.047)-side*.015
  const bias=.0063*bell((a-.08)/.047)*(bell(tuck/.022)-.81*bell((tuck+.025)/.023))
  p.setXYZ(i,x+side*((shift+pleats)*Math.tanh(32*dx)+gap),
   y-.003*rise+.0027*sin(31*x)*stack,z+front*(pleats+shift)+max(0,front)*(bias-.024*rise))
  const u=Math.atan2(a,dz)/PI
  uv.setXY(i,.5+Math.sign(x)*(.001+.493*u),(y-.023)/.966)
  const fit=smooth((y-.839)/.065)
  if(fit>0){
   const t=Math.atan2(x/.129,(z-.022)/.09)
   p.setXYZ(i,x+fit*(.133*sin(t)-x),y,z+fit*(.022+.092*cos(t)-z))
   if(fit>.67)waist(g,i,actor)
  }
 }
 g.computeVertexNormals();g.computeBoundingSphere()
 const w=[512,256,128,64][actor.detail]
 bind(m.material,paint('Marta • grafitowy denim',2*w,2*w,denim))
}
function waist(g,i,actor){
 const {skinIndex:s,skinWeight:w}=g.attributes
 s.setXYZW(i,actor.skeleton.bones.findIndex(b=>b.name==='Hips'),actor.skeleton.bones.findIndex(b=>b.name==='Spine'),0,0)
 w.setXYZW(i,.43,.57,0,0)
}
function denim(a,v){
 const y=.023+.966*v,u=abs(a-.5)/.493,x=u-.5
 let k=.953+.022*sin(99*u+5*sin(v*4))+.024*cos(21*v+31*u)+.039*sin(823*(u+v))
 k+=.128*bell((u-.29)/.094)*bell((y-.54)/.225)
 k*=seam(x,y)*seam(abs(x)-.013,y)*seam(y-.095,u)
 if(y>.871)k*=seam(y-.9,u)*seam(y-.908,u)*.82
 if(y>.648&&u>.516){
  const dy=y-.79-.084*(.735-u)
  const dx=abs(u-.735)-.107-.184*dy
  const edge=max(dx,dy-.064,-dy-.058+.19*abs(u-.735))
  k*=seam(y-.824-.126*(1-u),u)*seam(u-.981,y)
  if(edge<.013){
   k*=seam(edge,u+y)*seam(edge+.009,u+y)
   if(edge<=0)k*=.937+.018*sin(u*110)
   if(dx<0)k*=seam(dy-.046,u)
  }
  if(a<.14&&a>.068&&y>.913&&y<.946)return [144,99,69]
 }
 if(y>.909&&a>.497&&a<.523){
  const d=hypot((a-.51)*1.14,y-.929)
  if(d<.0085)return d<.0057?[155,104,69]:[89,77,64]
 }
 if(y>.675&&y<.901&&u<.445){
  const edge=.85+.063*sq((u-.349)/.178)
  if(u>.155)k*=seam(y-edge,u)*seam(y-edge+.007,u)
  if(u<.193)k*=seam(u-.05*smooth((y-.72)/.064),y)
  k+=.058*sin(177*y+2*sin(17*u))
  for(const [x0,y0,r] of marks){
   if(abs(y-y0)>.022)continue
   const d=hypot((a-x0)*1.44,y-y0)/r
   if(d<1.6)k*=1+.85*smooth((1.3-d+.24*sin(513*a+522*y)+.18*cos(747*y))/1.08)
  }
 }
 return [119*k,124*k,126*k]
}
const marks=[[.403,.79,.011],[.465,.862,.008],[.541,.828,.009],[.631,.778,.012],[.591,.884,.008],[.367,.711,.01]]
function belt(actor){
 const q=actor.detail,band=garment(actor,'Pasek','Skóra • mosiądz','belt',{roughness:.43,metalness:.27})
 const arc=(t,y,r=0)=>[(138+r)*sin(t),y,22+(96+r)*cos(t),'Hips','Spine',.57]
 const n=[56,32,20,16][q]
 band.grid(n,q<2?4:1,(u,v)=>arc(2*PI*u,912+31*v,-2*cos(2*PI*v)),(u,v)=>v===0||v===1?'#432f23':'#281e1a')
 const buckle=t=>arc(.142*cos(t)*Math.pow(max(.1,abs(cos(t))),-.64),927+14*sin(t)*Math.pow(max(.1,abs(sin(t))),-.64),6)
 band.thread([32,16,12,8][q],q<1?6:3,u=>buckle(u*2*PI),2.75,0xd39856)
 if(q<=1){
  band.thread(3,4,u=>arc((u-.5)*.242,927,7),1.75,0xcca15a)
  for(const a of [-.54,.54,-1.34,1.34,-2.62,2.62]){
   band.grid(2,5,(u,v)=>arc(a+.106*(u-.5),904+45*v,6*sin(PI*v)-1),0x6a6b69)
  }
 }
 band.build()
}
const opening=y=>.046*smooth((y-1.144)/.174)+.013*smooth((y-1.316)/.046)
function blue(u,v){
 const sleeve=u>.731,back=u>.485&&!sleeve
 const x=sleeve?(u-.863)*1.89:back?(u-.616)*2.5:(u-.243)/.985
 const y=1.44-.645*v,a=abs(x),edge=a-opening(y)
 let c=1+.016*cos(x*61+y*38)+.018*sin(78*y+.6*cos(29*x))+.007*sin(155*x-6*cos(34*y))
 if(!sleeve&&!back){
  if(y>1.145&&edge<0)return null
  if(y>1.145&&edge<.004)return [61,73,93]
  if(y>1.145)c*=seam(edge-.011,y)
  if(x>.037&&x<.127&&y>1.188&&y<1.222)c*=mark(x,y)
  c*=seam(a-.146+.23*(y-1.176),y)
 }else if(sleeve){
  c*=seam(v-.644,x)
  if(v>.66)c*=.9+.069*cos(1656*x)
 }
 return [123*c,154*c,192*c]
}
// LA MELA
const chars=['000646','062046432303','0600234046','40000333030646','000646','062046432303']
function mark(x,y){
 let a=(x-.043)*552,b=(1.217-y)*480
 if(a<0||a>=11&&a<12.5)return 1
 if(a>=12.5)a-=1.5
 if(b>9&&b<10&&a>6&&a<32&&fract(a*.74)>.23)return .45
 let code=chars[floor(a/6)]
 if(!code||b>8)return 1
 a%=6
 for(let j=2;j<code.length;j+=2){
  const X=+code[j-2],Y=+code[j-1],dx=code[j]-X,dy=code[j+1]-Y
  const t=clamp(((a-X)*dx+(b-Y)*dy)/(dx*dx+dy*dy||1))
  if(hypot(a-X-dx*t,b-Y-dy*t)<.59)return .29
 }
 return 1
}
function sweatshirt(actor,m){
 const g=m.geometry,{position:p,skinIndex:si,skinWeight:sw}=g.attributes
 const bone=actor.skeleton.bones.map(b=>/(Arm|Hand)$/.test(b.name))
 const arm=[],along=[],size=[1024,512,256,128][actor.detail]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x),s=Math.sign(x)
  let weight=0
  for(let j=0;j<4;j++)if(bone[si.getComponent(i,j)])weight+=sw.getComponent(i,j)
  const h=arm[i]=smooth((weight-.06)/.76),d=along[i]=hypot(a-.141,y-1.285,z-.018)+.09
  const t=clamp((d-.316)/.212),dx=a-.141-.15*clamp((d-.09)/.229)-.104*t
  const dy=y-1.285+.179*clamp((d-.09)/.229)+.118*t,dz=z-.018-.136*t
  const fold=d+.28*dx+.15*dz+.01*s
  const cuff=smooth((d-.434)/.058),expand=-.008+.036*sin(81*fold)-.132*bell((d-.399)/.057)-.1*cuff
  const pleat=.005*sin(65*x+11*y)+.0023*cos(32*x-35*y)+.0051*sin(65*y+s*19*x)*bell((y-.985)/.071)
  const outer=1-h,lift=outer*smooth((1.016-y)/.164)
  const radius=(.007+pleat+.003*bell((y-.988)/.071))*smooth((1.35-y)/.175)
  const tuck=outer*smooth((.995-y+.007*cos(47*x)-.005*sin(21*x))/.072)
  const theta=Math.atan2(x/.13,(z-.022)/.095)
  const X=x+s*(h*dx*expand+outer*radius*smooth(a/.132)-.002*cuff*h)
  const Z=z+h*(dz*expand-.003*cuff)+outer*Math.tanh((z-.026)*21)*radius
  const Y=y+h*(dy*expand+.003*cuff)+lift*(.039+.008*sin(29*x))+.008*sin(30*x+14*z)*bell((y-.987)/.051)
  p.setXYZ(i,X+tuck*(.121*sin(theta)-X),Y,Z+tuck*(.022+.08*cos(theta)-Z))
  if(tuck>.66)waist(g,i,actor)
 }
 g.computeVertexNormals();g.computeBoundingSphere()
 charts(m,arm,along)
 bind(m.material,paint('Marta • dresówka',size,size/2,blue))
 m.material.alphaTest=.5;m.material.side=T.DoubleSide
 neckline(actor,m)
}
export function wardrobe(actor){
 const top=actor.rig.getObjectByName('Krój_•_shirt'),bottom=actor.rig.getObjectByName('Krój_•_baggy')
 jeans(actor,bottom);belt(actor);sweatshirt(actor,top)
}
function neckline(actor,m){
 const d=actor.detail,q=(n,lo=3)=>max(lo,Math.round(n*[1,.55,.32,.21][d]))
 const ray=project(m.geometry,'y',v=>abs(v.x)<106&&v.y>1090&&v.z>28)
 const point=(x,y,out=0)=>{
  const p=ray(x,min(1340,y),290,0,0,-1,-out)
  if(y>1340){
   const t=smooth((y-1340)/36)
   p[1]=y;p[2]=p[2]*(1-t)+(58-.008*x*x+out)*t
  }
  return p
 }
 const collar=garment(actor,'Stojka','Marta • stójka','top')
 const trim=garment(actor,'Zamek','Marta • mosiądz','top',{metalness:.61,roughness:.31})
 for(const s of [-1,1]){
  const edge=(t,v=0)=>{
   const y=1144+238*t
   const x=s*(opening(y*.001)*1000+v*(8+13*t)-1)
   const pt=point(x,min(1340,y),3.8+8*v*t+5*t*t+2*sin(PI*v))
   const z=smooth((y-1336)/46)
   pt[1]=y+v*5*z
   pt[0]+=s*z*(-8-10*v)
   pt[2]+=z*(-4-18*v)
   return pt
  }
  collar.grid(q(26),q(5),edge,(u,v)=>v===0?0x4f6682:0x7d9bbf)
  collar.grid(q(6),q(8),(u,v)=>{
   const a=edge(1-(1-v)*Math.round(q(26)*.17)/q(26),1),b=back(s>0?0:1,v)
   return [a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])+2*sin(PI*u),'Spine2','Neck',.09+.21*v]
  },(u,v)=>v===1?0x98b0cc:0x7694ba)
  trim.thread(q(26),q(5),u=>edge(u),1.32,(u,v)=>Math.round(u*24)%2?0xa89878:0xc2b897)
 }
 // Armature of the standing collar, behind the two open front bands.
 function back(u,v){
  const t=.621+(2*PI-1.242)*u,a=sin(t),b=cos(t)
  const r=94-13*v+3*cos(v*PI*2)
  const y=1348+50*v-11*b-3*sin(3*t)
  return [r*a,y,13+(80-9*v)*b,'Spine2','Neck',.09+.21*v]
 }
 collar.grid(q(48,12),q(8,3),back,(u,v)=>v===1?0x98b0cc:0x7694ba)
 // Match each row to the neck itself instead of the garment. The
 // open neckline then follows the shoulder weights at the actual seam.
 const head=actor.rig.getObjectByName('A07_•_Marta_1')
 const neck=project(head.geometry,'y',v=>abs(v.x)<99&&v.y>1290&&v.y<1390&&v.z>10)
 function skin(x,y){
  const p=point(x,y),join=smooth((y-1248)/63)
  const dip=bell((y-1220)/65)*bell(x/16)
  const chest=p[2]-10-5*dip-.005*x*x
  if(join===0){p[2]=chest;return p}
  const up=neck(x,max(y,1312),240,0,0,-1)
  const plane=up[2]+.57*max(0,1312-y)-.28*max(0,y-1314)
  p[2]=(1-join)*chest+join*(plane-.2)
  if(join>.67)p[3]=up[3]
  return p
 }
 const chest=garment(actor,'Dekolt','Marta • szyja','top')
 chest.grid(q(16,6),q(32,12),(v,u)=>{
  const y=1141+183*u,x=(2*v-1)*(opening(y*.001)*1000+17)
  return skin(x,y)
 },(v,u)=>{
  const seam=smooth((u-.83)/.095)
  const tone=.9-.259*(2*v-1)**2-.11*u-.12*bell((u-.842-.089*abs(2*v-1))/.054)
      +.089*bell((u-.778-.067*abs(2*v-1))/.038)-.18*bell((u-.4)/.249)*bell((v-.5)/.14)
  return new T.Color(0xd8a38b).multiplyScalar(tone).lerp(new T.Color(0xb68b73),seam)
 })
 // Use the neck's real shader and the exact makeup texel sampled at
 // its lower edge. This keeps both surfaces in the same colour space.
 const body=chest.build()
 const {position:p,color:c,uv}=body.geometry.attributes
 const {position:h,uv:ref}=head.geometry.attributes
 let best=Infinity,anchor=0
 for(let i=0;i<h.count;i++){
  const dist=abs(h.getX(i))+abs(h.getY(i)-1.311)+abs(h.getZ(i)-.078)
  if(dist<best){best=dist;anchor=i}
 }
 const tint=head.material.color
 for(let i=0;i<p.count;i++){
  c.setXYZ(i,c.getX(i)/tint.r,c.getY(i)/tint.g,c.getZ(i)/tint.b)
  uv.setXY(i,ref.getX(anchor),ref.getY(anchor))
 }
 body.material.dispose();body.material=head.material
 collar.build()
 trim.grid(q(14),q(7),(u,v)=>{
  const p=point(5*cos(PI*2*u),1139+9*(v-.5),6+4*sin(2*PI*u))
  return p
 },0xb68146)
 trim.thread(q(22,8),q(5),u=>point(7*sin(u*2*PI),1127+9*cos(u*2*PI),10),2.1,0xe5ac54)
 if(d<2){
  const chain=(u)=>{
   const a=2*u-1,b=abs(a),x=49*a-3*a*b**3,y=1263+106*b*b
   const p=y>=1313?neck(x,y,240,0,0,-1):skin(x,y)
   p[2]+=4+1.6*smooth((y-1290)/29)-.48*max(0,y-1349)
   p[0]+=Math.sign(a)*11*smooth((y-1326)/41)
   return p
  }
  trim.thread(q(46),q(6),chain,2.1,(u,v)=>v>.49||Math.round(46*u)%2?0xc38647:0xfbd48d)
  const dangle=(u)=>{
   const p=skin(1.3*sin(5*u),1263-74*u)
   p[2]+=4
   return p
  }
  trim.thread(q(12),q(4),dangle,1.2,0xd39853)
  for(const u of [0,1]){
   const [x,y,z,weights]=dangle(u)
   trim.grid(q(9),q(5),(v,w)=>[x+4.4*cos(2*PI*v)*sin(.08+3*w),y+5.6*cos(.08+3*w),z+3.1*sin(2*PI*v)*sin(.08+3*w),weights],0xecbd71)
  }
 }
 trim.build()
}
