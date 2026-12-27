import {fitNecklace} from '../../necklace.mjs'
import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {pivot,shape} from '../../sculpt.mjs'
import {project} from '../D15/cloth.mjs'
import {poster,plaid} from './print.mjs'

export const descriptor={id:'B10',label:'Marysia',group:'Na mieście',base:'f',key:'f-probabj',photo:'P02/10',age:24,
 height:174,top:'tee',bottom:'wide',tc:'#b43534',bc:'#242329',hair:'bun',shade:'#602d20',
 extras:'shades,flannel,chain',print:'ZAWSZE'}
export const settings={source:'B10',base:'f',head:'B10',face:'B10',blend:0,age:0,height:174,seed:210,stylize:.045,
 style:'chignon',hairColor:'#69432e',volume:-.33,parting:.53,waviness:-.65,roots:.17,
 skin:'#f9f0ed',brow:'silk',browColor:'#96664b',browWeight:-.18,brows:.15,browArch:.1,
 eyes:-.025,spacing:.17,tilt:.16,iris:'#7f6949',irisSize:.13,pupil:.19,
 nose:-.34,noseWidth:-.23,noseTip:.13,bridge:-.16,chin:-.37,chinDepth:-.12,jaw:-.48,width:-.08,length:-.13,cheeks:.17,
 contour:.04,mouth:.26,lips:.09,lipTint:.33,lipColor:'#91435e',gloss:.19,blush:0,
 liner:.085,linerStyle:'tight',mascara:.06,shadow:0,corners:.17,highlight:.12,
 build:-.28,bodyFat:-.23,legs:.34,hips:.02,arms:-.07,waist:-.28,bust:-.09,shoulders:-.13,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'}
export async function preview(load,detail=0){
 const model=await load(detail?'B10-daleko.glb':'B10.glb')
 const engine=createEngine({load:()=>model})
 const prior=bySource.get('B10')
 if(!prior)bySource.set('B10',descriptor)
 let actor
 try{
  actor=await engine.create(settings,{detail})
  tailor(actor)
  actor.sample(0,'pose')
  actor.root.name='B10_Marysia'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!prior)bySource.delete('B10')}
}

const {sin,cos,abs,min,max,PI,round}=Math,tau=2*PI
const clamp=x=>max(0,min(1,x))
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>Math.exp(-x*x)
const V=(x,y,z)=>new T.Vector3(x,y,z)
const white=0xffffff
function attach(mat,map){
 mat.map=map;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>map.dispose())
}
function garment(actor,name,label,layer,opts={}){
 const p=[],col=[],ix=[],uv=[],si=[],sw=[]
 const sk=actor.skeleton,indices=Object.fromEntries(sk.bones.map((b,i)=>[b.name,i]))
 function grid(n,m,fn,tint=white,fan=false){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=p.length/3,u=i/n,v=j/m
   const [x,y,z,bone='Head',other=bone,t=0,a=u,b=v,shade=1]=fn(u,v)
   p.push(x*.001,y*.001,z*.001)
   si.push(indices[bone],indices[other],0,0);sw.push(1-t,t,0,0);uv.push(a,b)
   const color=new T.Color(typeof tint==='function'?tint(u,v):tint)
   col.push(...color.multiplyScalar(shade).toArray().map(clamp))
   if(i&&j){
    if(!fan||j>1)ix.push(k-m-2,k-1,k)
    ix.push(k-m-2,k,k-m-1)
   }
  }
 }
 function thread(steps,sides,fn,r,tint,axis=V(0,0,1)){
  const path=Array.from({length:steps+1},(_,i)=>fn(i/steps))
  const points=path.map(q=>V(...q))
  const frames=points.map((q,i)=>{
   const d=points[min(steps,i+1)].clone().sub(points[max(0,i-1)]).normalize()
   const a=axis.clone().cross(d)
   if(a.lengthSq()<.001)a.set(0,1,0).cross(d)
   a.normalize()
   return [a,d.clone().cross(a)]
  })
  grid(steps,sides,(u,v)=>{
   const i=Math.round(u*steps),[a,b]=frames[i],radius=typeof r==='function'?r(u):r
   const offset=points[i].clone().addScaledVector(a,radius*cos(tau*v)).addScaledVector(b,radius*sin(tau*v))
   return [...offset.toArray(),...path[i].slice(3)]
  },tint)
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [key,a,d] of [['position',p,3],['color',col,3],['uv',uv,2],['skinWeight',sw,4]])
   g.setAttribute(key,new T.Float32BufferAttribute(a,d))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const mat=new T.MeshStandardMaterial({name:label,vertexColors:true,side:T.DoubleSide,roughness:.73,...opts})
  const m=new T.SkinnedMesh(g,mat)
  m.name='B10_'+name;m.userData.marysia=layer
  m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false
  m.bind(sk,new T.Matrix4());actor.rig.add(m)
  actor.diagnostics.draws++
  actor.diagnostics.triangles+=ix.length/3
  return m
 }
 return {grid,thread,build}
}

// Cut the front chart where the side and back of the garment meet. The
// picture stays in cm on the chest; duplicate only seam vertices.
function printFront(g){
 const p=g.attributes.position,ix=g.index.array
 const ids=[],idx=[],lookup=new Map(),uv=[]
 for(let j=0;j<ix.length;j+=3){
  const tri=[ix[j],ix[j+1],ix[j+2]]
  const front=tri.reduce((a,i)=>a+p.getZ(i),0)>.155
  for(const i of tri){
   const key=i+(front?0:p.count)
   if(!lookup.has(key)){
    lookup.set(key,ids.length);ids.push(i)
    const x=p.getX(i),y=p.getY(i)
    uv.push(front?.5+x/.282:.024+.052*x,(1.134-y)/.326)
   }
   idx.push(lookup.get(key))
  }
 }
 for(const [key,old] of Object.entries(g.attributes)){
  if(key==='uv')continue
  const attr=new T.BufferAttribute(new old.array.constructor(ids.length*old.itemSize),old.itemSize,old.normalized)
  ids.forEach((v,i)=>attr.copyAt(i,old,v))
  g.setAttribute(key,attr)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
}
function cut(actor,m){
 const g=m.geometry,{position:p,color:c}=g.attributes,tee=m.material.name==='Góra • tee'
 const a=pivot(actor.skeleton,'LeftArm'),b=pivot(actor.skeleton,'LeftForeArm')
 const axis=b.clone().sub(a).normalize()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=abs(x),s=Math.sign(x)
  const neck=smooth((1.17-y)/.103)
  const hem=smooth((.963-y)/.245)
  const sleeve=smooth((w-.138)/.056)*smooth((y-.858)/.099)
  const gather=bell((y-.845)/.066)
  const wave=sin(66*x+y*14)*.45+.35*sin(118*x-18*y)+.21*cos(50*y+41*x)
  const lift=.046*hem+.001*wave*hem
  const pleat=.004*wave*neck+.0026*gather*sin(100*y+22*x)
  const top=1+.088*neck-.264*hem
  const body=V(w*top+pleat*.6,y+lift,.028+(z-.028)*(1+.012*neck-.202*hem)+Math.sign(z-.028)*pleat)
  // Release the sharp horizontal creases in the original tucked shirt.
  // Preserve the movement of the old hem, changing only its rest profile.
  const relax=smooth((.982-y)/.102)*(1-sleeve)
  if(relax>0){
   const phi=Math.atan2(w/.15,(z-.032)/.097)
   const cinch=smooth((.876-y)/.113)
   const radius=.145-.017*cinch+.0045*gather+pleat
   const depth=.11-.019*cinch+.0035*gather+pleat
   body.x+=(sin(phi)*radius-body.x)*relax*.88
   body.z+=(.034+cos(phi)*depth-body.z)*relax*.84
  }
  const collar=smooth((y-1.128)/.054)
  body.x*=1-.087*collar
  body.z-=.122*(z-.016)*collar
  body.y-=.011*collar
  if(sleeve>0){
   const q=V(w,y,z).sub(a)
   const d=q.dot(axis),stretch=smooth(d/.165)
   const wide=.13-.095*stretch+.025*sin(z*124+d*48)
   body.lerp(q.clone().addScaledVector(axis,-d).multiplyScalar(1+wide).add(a).addScaledVector(axis,d+.023*stretch),sleeve)
  }
  // Carry the same curve through the neckline binding and the jersey.
  const shoulder=smooth((body.y-1.063)/.084)
  body.y+=shoulder*(.009*bell((body.x-.144)/.053)-.009*smooth((body.y-1.16)/.038))
  const side=smooth((body.x-.077)/.055)*(1-sleeve)
  body.x+=side*(.006*bell((body.y-.841)/.029)-.003*bell((body.y-.885)/.022)+.004*bell((body.y-.945)/.03))
  p.setXYZ(i,s*body.x,body.y,body.z)
  if(c){
   const light=min(1,.974+pleat*12-.046*gather*(1+sin(100*y+22*x))-.025*hem)
   c.setXYZ(i,light,light,light)
  }
 }
 if(tee){
  printFront(g)
  attach(m.material,poster(actor.detail))
  m.material.color.set(white);m.material.roughness=.91
 }else m.material.color.set('#872829')
 g.computeVertexNormals();g.computeBoundingSphere()
}
function pants(m){
 const g=m.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=Math.sign(x),a=abs(x)
  const hem=smooth((.345-y)/.198),leg=smooth((.715-y)/.16)
  const fold=leg*(.004*sin(58*x-5*y)+.005*cos(113*x+4*y))+
   .009*hem*bell((y-.115)/.062)*sin(152*y+58*x+13*z)
  const centre=.149-.118*y
  const relax=.052*leg+.036*hem
  p.setXYZ(i,x-s*(a-centre)*relax+fold*.46,y+(s<0?.006:.0005)*hem+.38*fold,
   .029+(z-.029)*(1-.056*leg)+fold*Math.sign(z-.03))
 }
 g.computeVertexNormals();g.computeBoundingSphere()
 if(m.material.name==='Dół • wide'){
  m.material.color.set(m.material.map?'#d8d1d1':'#201f24');m.material.roughness=.86
 }
}


function flannel(actor){
 const l=actor.detail
 const cotton=garment(actor,'Flanela','Flanela • czerwona krata','flannel',{roughness:.89})
 const metal=garment(actor,'Sprzączka','Flanela • stare srebro','flannel',{metalness:.61,roughness:.32})
 const hip='Hips',thigh='RightUpLeg'
 const hardware=0xc0ad8e
 const n=[52,32,20,14][l]
 // Waist tie and folded placket. The pointed end follows the right thigh.
 function wrap(u,v,fold=0){
  const a=u*tau,swell=3*sin(a*7+v*1.6)+3*cos(10*v+2*a)
  const r=sin(PI*v)*2.1+1.4*cos(a*3+v)+.43*swell+1.2*l-fold
  const y=766+58*v+7*sin(a+.12)+2*sin(6*a)*cos(3*v)
  return [sin(a)*(138+r),y,31+(102+r)*cos(a),hip,'Spine',.26*v,u*5.4,v*.44+.002*fold,.78+.14*sin(PI*v)+.013*swell-.013*fold]
 }
 cotton.grid(n,[7,5,4,3][l],wrap)
 // Turn the fabric back over itself at the top and bottom of the knot.
 if(l<2)for(const edge of [0,1])cotton.grid(n,1,(u,v)=>wrap(u,edge,v*(edge?17:11)))
 function tail(u,v,fold=0){
  const x=-76-24*v-(u-.5)*(127-7*v)-6*sin(5*v)
  const y=812-v*(233+63*u)+6*sin(6*u-1)*v
  const z=143+31*v-.00125*(x+75)**2+5*sin(16*u+2.3*v)+4*cos(11*u-2.7*v)
  const sway=smooth((796-y)/141)
  return [x,y,z+fold,hip,thigh,sway,u*.79+.094*v,v*1.60,.91+.079*sin(16*u+2*v)-.09*cos(11*u-2*v)]
 }
 cotton.grid([15,10,7,5][l],[15,9,6,4][l],tail)
 cotton.grid(l?3:6,l?4:8,(u,v)=>{
  const p=tail(.025+.792*u,.082+(.24+.05*sin(PI*u))*v,7+2*sin(PI*v))
  p[6]=.19+.45*v;p[7]*=.84+.16*sin(PI*v)
  return p
 })
 cotton.grid(l?2:4,l?6:14,(u,v)=>{
  const p=tail(.845+.155*u,v,5+2*sin(PI*u))
  p[5]+=.26;p[7]*=.75
  return p
 })
 cotton.grid(l?5:13,l?4:7,(u,v)=>{
  const a=(u-.5)*1.12-.13
  const r=8*sin(PI*v)+2*sin(4*PI*u)
  return [149*sin(a),767+41*v+28*u,25+(115+r)*cos(a),hip,'Spine',.12,.8*u,.26*v,.89+.07*sin(PI*v)]
 })
 if(l<2){
  for(const [x,y,z,b,o,t] of [
   ...[.17,.368,.56,.77,.94].map(v=>tail(.927,v,8)),
   ...[-13,11,35].flatMap(x=>[781,805].map(y=>[x,y+11+x*.15,148-.002*x*x,hip,'Spine',.12]))
  ]){
   metal.thread(l?7:10,3,u=>[x+3.4*cos(tau*u),y+3.4*sin(tau*u),z,b,o,t],1.2,hardware)
  }
  metal.thread(5,3,u=>[51+33*u,802+3*u,138-18*u,hip,'Spine',.12],1.6,hardware)
 }
 const buckle=[[53,779,138],[85,783,122],[85,828,122],[53,824,138],[53,779,138]]
 metal.thread(4,l?3:6,u=>[...buckle[round(u*4)],hip,'Spine',.12],3.5,hardware)
 const m=cotton.build()
 attach(m.material,plaid(l));metal.build()
}

function jewels(actor){
 const d=actor.detail
 let skin
 actor.rig.traverse(m=>{if(m.material?.name==='Cera')skin=m})
 const eye=pivot(actor.skeleton,'LeftEye').multiplyScalar(1000)
 const gold=0xe0b476
 const ears=garment(actor,'Kolczyki','Koła • pozłacane','earrings',{metalness:.72,roughness:.28})

 const p=skin.geometry.attributes.position
 for(const s of [-1,1]){
  let best=-Infinity,ear
  for(let i=0;i<p.count;i++){
   const q=V().fromBufferAttribute(p,i).multiplyScalar(1000)
   const z=q.z-eye.z,y=q.y-eye.y
   if(z< -100||z> -45||y> -8||y< -58)continue
   const score=q.x*s-.04*(y+32)**2-.013*(z+71)**2
   if(score>best){best=score;ear=q}
  }
  const {x,y,z}=ear||V(64*s,1277,29)
  ears.thread([32,19,12,9][d],[6,4,3,3][d],t=>{
   const a=tau*t
   return [x+s*(5+14*sin(a)),y+22*(cos(a)-1),z+14*sin(a)]
  },d?1.52:1.32,gold)
  if(d<2)ears.thread(3,5,u=>[x+s*(8*u),y,z+3.7],u=>2.6+sin(u*PI),gold)
 }
 ears.build()
 fitNecklace(actor,'ring')
}

// Soften the baked orbital pigment. The atlas already includes shading at
// the lash roots, so retain less red there while keeping the crease visible.
function complexion(m,eye){
 const {position:p,color:c}=m.geometry.attributes
 if(!c)return
 // Reserve room in the linear green/blue channels before reducing the
 // red from the original cheek and eyelid textures. Leave other skin alone.
 m.material.color.g*=1.17
 m.material.color.b*=1.22
 for(let i=0;i<p.count;i++){
  const x=abs(p.getX(i))*1000,y=(p.getY(i)-eye.y)*1000,z=(p.getZ(i)-eye.z)*1000
  const mask=smooth((z+36)/31)*smooth((72-x)/20)*smooth((56-abs(y))/20)
  const socket=bell((x-26)/28)*bell((y-2)/18)
  const inner=bell((x-11)/13)*bell((y-4)/13)
  const arc=bell((x-31)/18)*bell((y-6-.09*(x-31))/6)
  const lift=mask*min(.92,1.13*socket+.31*inner+.14*arc)
  const cheek=bell((x-42)/22)*bell((y+20-.22*(x-39))/17)
  const neutral=mask*min(1,.95*cheek+.87*socket+.12*inner)
  const channel=(base,target)=>base+lift*max(0,target-base)
  c.setXYZ(i,channel(c.getX(i),.88)*(1-.18*neutral),
   channel(c.getY(i),.91)*(1+.17*neutral)/1.17,channel(c.getZ(i),.94)*(1+.22*neutral)/1.22)
 }
 c.needsUpdate=true
}

// Use a small fraction of the existing squint in the neutral pose. Subtract
// the same displacement from the full blink to preserve eyelid closure.
function relaxEyes(m){
 const g=m.geometry,d=m.morphTargetDictionary
 if(!d||!g.morphTargetsRelative)return
 for(const side of ['Left','Right']){
  const q=g.morphAttributes.position[d['eyeSquint'+side]]
  const blink=g.morphAttributes.position[d['eyeBlink'+side]]
  const wide=g.morphAttributes.position[d['eyeWide'+side]]
  if(!q||!blink||!wide)continue
  for(let i=0;i<q.array.length;i++){
   const offset=.193*q.array[i]
   g.attributes.position.array[i]+=offset
   for(const a of [blink,wide,q])a.array[i]-=offset
  }
 }
 g.attributes.position.needsUpdate=true
}

function shades(actor){
 const l=actor.detail,eye=pivot(actor.skeleton,'LeftEye').multiplyScalar(1000)
 const frame=garment(actor,'Oprawki','Acetat • mała czerń','shades',{metalness:.18,roughness:.245})
 const lenses=garment(actor,'Szkła','Szkła • dymne','shades',{metalness:.38,roughness:.12})
 const black=0x17161a,gold=0xd4ac74
 const f=(x,n=.62)=>Math.sign(x)*abs(x)**n
 const n=[36,20,14,10][l],rings=[6,3,2,2][l],sides=[7,5,4,4][l]
 const tint=new T.Color('#14151b'),sky=new T.Color('#41454e')
 for(const s of [-1,1]){
  // Swept outside corners and a shallow lens wrap. The centre of the
  // bridge is closer to the face than the front of either lens.
  function rim(u,t=1){
   const a=u*tau,h=f(sin(a),.58),w=f(cos(a))
   const x=t*(25.9*w+1.55*h+1.25*max(0,w*h)),y=t*(13.9*h+2.55*w+.85*w*h)
   return [s*(34+x),eye.y+1+y,eye.z+34-.25*x-.005*x*x-.032*y]
  }
  frame.thread(n,sides,rim,u=>2.68+.72*sin(tau*u)+.37*cos(tau*u),black)
  lenses.grid(n,rings,(u,v)=>{
   const [x,y,z]=rim(u,v)
   return [x,y,z+1.35*(1-v*v)]
  },(u,v)=>tint.clone().lerp(sky,.15+.42*smooth((v*sin(tau*u)+.2)/1.22)),true)
  // Narrow acetate earpieces follow the temple then curl behind the ear.
  function temple(t){
   const hook=smooth((t-.72)/.28)
   return [s*(59.5+12.9*(1-(1-t)**5)-6.3*hook),
    eye.y+9-2.8*t+2.3*sin(PI*t)-15*hook,eye.z+23.4-114*t]
  }
  frame.grid([17,11,7,5][l],l<2?8:5,(u,v)=>{
   const [x,y,z]=temple(u)
   const thick=1-smooth(u/.47),r=1-.76*smooth((u-.936)/.064)
   return [x+s*r*(1.68+.94*thick)*f(cos(tau*v),.55),y+r*(2.64+2.64*thick)*f(sin(tau*v),.54),z]
  },black)
  frame.thread(3,l?4:6,u=>[s*(6.8+1.5*u),eye.y+1.6-7*u,eye.z+35.5-9*u],2.08,black,V(1,0,0))
  if(l<2){
   // A narrow champagne inlay and two pin heads at each hinge.
   frame.thread(l?9:16,4,u=>{
    const t=.129+.047*cos(tau*u),[x,y,z]=temple(t)
    return [x+s*2.35,y+2.91*sin(tau*u),z]
   },.83,gold,V(1,0,0))
   for(const h of [-1,1]){
    const [x,y,z]=rim(.056+.02*h)
    frame.thread(3,5,u=>[x,y,z+2.48+u*1.14],u=>.91-.33*u,gold)
   }
  }
 }
 frame.thread(l?5:9,sides,u=>[(u-.5)*18,eye.y+4.4+3*sin(PI*u),eye.z+37-6*sin(PI*u)],2.28,black)
 frame.build()
 const glass=lenses.build(),g=glass.geometry
 // Share shading across the lens fan. The nose and temple halves have
 // opposite winding, so orient the normals with the corresponding fan.
 const p=g.attributes.position,normal=g.attributes.normal
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000-eye.y,s=Math.sign(x)
  const dir=V(.25+.012*(abs(x)-34),s*(.032+.01*(y-1)),s).normalize()
  normal.setXYZ(i,-dir.x,-dir.y,-dir.z)
 }
}

function chignon(m){
 const g=m.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const bun=smooth((-.018-z)/.050)*smooth((1.343-y)/.036)
  const brow=smooth((z-.045)/.038)*smooth((y-1.304)/.042)*(1-smooth((y-1.362)/.062))
  p.setXYZ(i,x*(1-.26*bun),y+.27*(1.282-y)*bun-.009*brow,z+.25*(-.072-z)*bun+.0024*brow)
 }
 p.needsUpdate=true
 g.computeBoundingSphere()
}

// An irregular, translucent strip of fine wisps laid directly on the
// forehead. The top of the strip disappears beneath the opaque updo.
function hairline(actor,skin){
 if(actor.detail>1||!skin)return
 const high=actor.detail===0,w=high?512:256,h=high?64:32
 const pixels=new Uint8Array(w*h*4)
 let seed=127
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<w*h;i++)pixels.set([95,60,44,0],4*i)
 for(let j=0;j<620;j++){
  const u=rand(),curl=rand()-.5
  const start=.1+.39*rand()+.065*cos(33*u)
  const lean=.025+.04*rand()-.047*u
  for(let k=0;k<h;k++){
   const y=k/h,t=(y-start)/(1-start)
   if(t<0)continue
   const X=w*(u+t*lean+.018*curl*sin(PI*t))
   const a=(.29+.48*smooth((y-.34)/.27))*smooth(t/.21)*smooth((1-y)/.28)*smooth(min(u,1-u)/.12)
   for(let x=Math.floor(X);x<=Math.ceil(X);x++){
    if(x<0||x>=w)continue
    const at=4*(k*w+x)+3
    pixels[at]+=(243-pixels[at])*a*(1-abs(x-X))
   }
  }
 }
 const map=new T.DataTexture(pixels,w,h)
 map.name='Marysia • delikatne włoski'
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 const skinAt=project(skin.geometry,'y',v=>v.y>1310&&v.z>45)
 const wisps=garment(actor,'Skronie','Włosy • przy skroniach',null,{
  map,roughness:.83,transparent:true,alphaTest:.016,depthWrite:false,side:T.FrontSide})
 wisps.grid(high?52:24,high?6:3,(u,v)=>{
  const x=(u-.5)*108,a=abs(x)
  const edge=1358.9+2.7*bell((a-29)/13)-2.4*bell((x+6)/7)-1.9*x/45-25*smooth((a-36)/22)
  const y=edge+16*(v-.5)
  const z=skinAt(x,y,250,0,0,-1)[2]+.57
  return [x,y,z]
 })
 const m=wisps.build()
 m.castShadow=false
 m.material.addEventListener('dispose',()=>map.dispose())
}

function tailor(actor){
 const old=[]
 let skin
 const eye=pivot(actor.skeleton,'LeftEye')
 const lips=(x,y,z,p)=>p.set(x,y,z-.0023*bell(x/.027)*bell((y-eye.y+.055)/.016)*smooth((z-eye.z+.036)/.041))
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const name=m.material.name
  if(['Cera','Rysy','Język','Zęby','Usta'].includes(name))shape(m.geometry,lips)
  if(name==='Cera'||name==='Rzęsy')relaxEyes(m)
  if(name==='Góra • tee'||name==='7e2320')cut(actor,m)
  else if(name==='Cera'){skin=m;complexion(m,eye)}
  else if(name==='Rzęsy'){
   m.material.color.set('#4d332c')
   m.material.opacity=.72
   m.material.transparent=true
   m.material.depthWrite=false
   m.castShadow=false
  }
  else if(m.name==='Hair_chignon')chignon(m)
  else if(['Dół • wide','17161a'].includes(name))pants(m)
  else if(/^(Akcesoria_|Twarz_i_nakrycie|Przeszycia_nogawek_)/.test(m.name))old.push(m)
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.triangles-=m.geometry.index.count/3
  actor.diagnostics.draws--
  m.geometry.dispose();m.material.dispose()
 }
 hairline(actor,skin)
 flannel(actor);shades(actor);jewels(actor)
}

