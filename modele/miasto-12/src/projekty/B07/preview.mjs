import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {pivot} from '../../sculpt.mjs'
import {form,metricUV,weave,project,color,sat,smooth,bell,ridge} from '../D15/cloth.mjs'

import {pattern} from './type.mjs'
import {createLayers,shirtMaps} from './layers.mjs'
const source={id:'B07',label:'Witek',group:'Rower',base:'m',key:'m-probabh',age:28,height:180,
 photo:'P02/07',top:'hoodie',bottom:'baggy',hair:'short',shade:'#292017',tc:'#1c293f',bc:'#658199',
 extras:'beanie:yellow,bike:bmx',print:'BRUK'}
export const settings={
 source:'B07',base:'m',head:'B07',face:'B07',blend:0,seed:207,height:180,age:.05,
 style:'twists',hairColor:'#251c19',volume:-.31,hairLength:-.48,beard:'none',brow:'thick',
 browWeight:.12,browDensity:.16,browColor:'#271d19',glasses:'none',skin:'#fffefd',iris:'#52311f',stylize:.03,
 build:-.2,shoulders:-.13,arms:-.14,waist:-.17,belly:-.19,bodyFat:-.14,
 definition:.33,fitness:.41,upperMuscle:.12,legMuscle:.24,calves:.08,thighs:-.12,
 width:-.09,length:-.08,chin:-.14,chinDepth:-.12,jaw:-.03,cheeks:.12,eyes:-.16,brows:-.01,
 nose:-.17,noseWidth:.23,noseTip:.1,bridge:-.19,mouth:.36,corners:.31,lips:.23,
 stubble:.12,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'B07-daleko.glb':'B07.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  dress(actor)
  createLayers(actor)
  actor.sample(0,'pose')
  actor.root.name='B07_Witek'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
const {sin,cos,abs,min,max,PI,hypot}=Math,tau=2*PI

// Preserve all vertices and skin weights along the original sewn seams.
// Split only UVs at the two side seams so the letters cannot wrap to the back.
function frontChart(g){
 const p=g.attributes.position,edges=g.index.array
 const ids=new Int32Array(2*p.count).fill(-1),order=[],uv=[],out=[]
 for(let k=0;k<edges.length;k+=3){
  const front=p.getZ(edges[k])+p.getZ(edges[k+1])+p.getZ(edges[k+2])>.174
  for(let j=k;j<k+3;j++){
   const i=edges[j],key=i+(front?0:p.count)
   if(ids[key]===-1){
    const x=p.getX(i),y=p.getY(i)
    ids[key]=order.length;order.push(i)
    uv.push(front?.5+x/.374:.048+x*.093,(1.381-y)/.374)
   }
   out.push(ids[key])
  }
 }
 for(const [name,src] of Object.entries(g.attributes)){
  if(name==='uv')continue
  const attr=new T.BufferAttribute(new src.array.constructor(order.length*src.itemSize),src.itemSize,src.normalized)
  order.forEach((v,i)=>attr.copyAt(i,src,v))
  g.setAttribute(name,attr)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(out)
}

function fleece(m){
 const g=m.geometry,{position:p,color:c}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,w=abs(x),s=Math.sign(x)
  const torso=smooth((274-w)/69),hem=smooth((1186-y)/337)*torso,welt=smooth((936-y)/64)*torso
  const creases=5*ridge(y-941+.16*x,21)+6*ridge(y-985-.12*x+z*.08,23)+4*ridge(y-1068+.28*x,23)
  const t=torso*(1-welt)*smooth((1167-y)/81)
  const fall=2.7*sin(x*.057+.007*y)+1.4*cos(x*.113-.02*y)
  const slouch=3*bell((y-947)/66)+3*bell((y-1033)/107)
  const hx=fall*torso+creases*t+slouch*torso
  const fold=5*ridge(y-1240-.34*w-2*s,14)+6*ridge(y-1162+.31*(w-335)-.27*z+7*s,17)
   +4.8*ridge(y-1127+.29*(w-320)+.17*z,13)+7*ridge(y-1045-.18*z+.13*w,15)
  const inside=smooth((w-173)/90)*smooth((y-997)/50)*smooth((1372-y)/80)
  const wrist=smooth((z-134)/71)*smooth((w-380)/78)
  const drape=(4.5*sin((y-.26*z)*.064)+fold)*inside
  const armZ=19+max(0,1137-y)*.77
  let X=x+s*(hx*.55-22*welt)*smooth((w-69)/91)
  let Y=y+hem*(56+3*sin(x*.024))+1.1*t*fall+.4*welt*fall
  let Z=30+(z-30)*(1-.12*welt)+Math.sign(z-30)*hx*torso
  const rib=smooth((995-y)/132)*torso
  const angle=Math.atan2(w/181,(z-25)/134)
  const radius=1-.094*welt+.023*bell((y-955)/58)+.002*hx
  X+=rib*.78*(s*189*radius*sin(angle)-X)
  Z+=rib*.81*(26+133*radius*cos(angle)-Z)
  // Soften the transition from the armscye to the gathered waist.
  const side=smooth((w-109)/52)*smooth((229-w)/49)
  X+=s*side*(14*bell((y-1074)/45)-6*bell((y-991)/58))
  X+=s*inside*(drape*.58-7*bell((y-1183)/74))
  Y+=inside*(-6+.49*drape)+wrist*3
  Z+=inside*drape*Math.tanh((z-armZ)/51)
  p.setXYZ(i,.001*X,.001*Y,.001*Z)
  if(c){
   const shade=sat((.38+.62*c.getX(i))*(.94+.026*hx+.025*drape-.17*welt))
   c.setXYZ(i,shade,shade,shade)
  }
 }
 g.computeVertexNormals();g.computeBoundingSphere()
}

function baggy(m){
 const g=m.geometry,{position:p,color:c}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,w=abs(x),s=Math.sign(x)
  const center=190-86*y/897,lat=w-center
  const leg=smooth((837-y)/110),hip=bell((y-834)/95),hem=smooth((326-y)/173)
  const crease=7*ridge(y-759-.16*lat-5*s,16)+6*ridge(y-693+.24*lat-17*s,23)
   +10*ridge(y-517-.33*lat-z*.125-23*s,24)+9*ridge(y-445+.34*lat-14*s,16)
   +8*ridge(y-172-.42*lat+z*.19+s*7,23)+9*ridge(y-118+.32*lat+11*s,16)
  const lilt=2.1*sin(.07*lat+.007*y)+3.6*cos(.041*lat-.004*y)
  const folds=leg*(lilt+crease)
  const dx=21*hip*smooth((w-64)/92)+smooth((w-16)/127)*leg*(6+5*hem)+.48*folds*Math.tanh(lat/48)
  const x1=x+s*dx,y1=y+hem*(-15+4*sin(.037*x))+.18*folds
  const z1=24+(z-24)*(1+.12*hip+.028*leg)+folds*Math.tanh((z-24)/55)
  p.setXYZ(i,.001*x1,.001*y1,.001*z1)
  if(c){
   const patina=.045*bell((y-580)/130)*smooth((z-23)/59)
   const shade=sat((.37+.63*c.getX(i))*(.94+.016*folds+patina-.13*smooth((y-841)/83)))
   c.setXYZ(i,shade,shade,shade)
  }
 }
 g.computeVertexNormals();g.computeBoundingSphere()
}

function dress(actor){
 const old=[]
 let tee,pants
 const eye=pivot(actor.skeleton,'LeftEye')
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const name=m.material.name
  if(m.name==='Akcesoria_1'||m.name.startsWith('Twarz_i_nakrycie')||name==='4c6274')old.push(m)
  else if(name==='Góra • hoodie'||name==='111a28'){
   fleece(m)
   if(name==='Góra • hoodie')tee=m
   else m.material.color.set('#18243a')
  }else if(['Dół • baggy','405261','Szew boczny','Stębnówka','f3f0e2'].includes(name)){
   baggy(m)
   if(name==='Dół • baggy')pants=m
   else m.material.color.set(name==='Stębnówka'?'#d3b88a':name==='405261'?'#567082':'#526782')
  }else if(m.name.startsWith('Hair_'))m.userData.witekHair=true
  else if(name==='Cera'){
   const {position:p,color:c}=m.geometry.attributes
   if(c)for(let i=0;i<p.count;i++){
    const x=abs(p.getX(i)),y=p.getY(i)-eye.y,z=p.getZ(i)-eye.z
    const light=.64*bell((x-.027)/.027)*bell(y/.023)*smooth((z+.046)/.04)
    const lift=k=>k+(1-k)*light
    c.setXYZ(i,lift(c.getX(i)),lift(c.getY(i)),lift(c.getZ(i)))
   }
  }
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
 const d=actor.detail
 frontChart(tee.geometry)
 const logo=pattern(d,'logo'),plain=pattern(d,'plain')
 tee.material.map=logo;tee.material.normalMap=null;tee.material.roughness=.91
 tee.material.color.set(0xffffff)
 tee.material.addEventListener('dispose',()=>{logo.dispose();plain.dispose()})
 tee.userData.witekShirt=true
 shirtMaps.set(tee,{logo,plain})
 metricUV(pants.geometry)
 weave(pants.material,'#7289a3',d,true)
 pants.material.map.name='Witek • stonewash'
 pants.material.normalMap=null
 if(d<2)pockets(actor,pants)
 makeHood(actor)
 makeHat(actor)
}
// Fit seams directly to the new denim panels. Copy the intersected
// triangle's weights so the front pockets travel with each lifted thigh.
function pockets(actor,pants){
 const d=actor.detail
 const g=form(actor,'B07_Kieszenie','Kieszenie • podwójna stębnówka')
 const hit=project(pants.geometry,'y',p=>p.y>700&&p.z>0)
 const point=(x,y,h)=>hit(x,y,300,0,0,-1,-h)
 const indigo=color('#405976'),light=color('#8398ad'),flax=color('#b4a081')
 for(const s of [-1,1]){
  g.panel(d?14:33,d?3:6,(u,v)=>{
   const a=u*1.76,b=v*8
   return point(s*(151-(63+b)*cos(a)),903-(66+b)*sin(a),2.6+1.9*sin(v*PI))
  },(u,v)=>v>.57&&v<.78?flax:v<.4?indigo:light)
 }
 g.panel(d?9:17,3,(u,v)=>{
  const a=PI*.5*sat((u-.68)/.32)
  return point(-21+20*(1-cos(a))+3*v,908-108*min(u,.68)-21*sin(a),2.1)
 },(u,v)=>v<.5?indigo:light)
 g.finish()
 const tag=form(actor,'B07_Brelok','Brelok • szczotkowane aluminium')
 tag.panel(d?10:21,d?4:6,(u,v)=>{
  const a=u*tau,b=v*tau
  const x=81+(11+1.85*cos(b))*sin(a),y=861+(26+1.85*cos(b))*cos(a)
  return point(x,y,6+2*sin(b))
 },color('#564f47'))
 tag.panel(d?5:12,d?2:4,(u,v)=>{
  const width=10-2*bell(u/.09)-2*bell((1-u)/.09)
  return point(80+u*7+(2*v-1)*width,841-43*u,9+1.3*sin(PI*v))
 },(u,v)=>u<.1?indigo:color('#d4dbdf'))
 tag.finish({metalness:.36,roughness:.36})
}

// A continuous folded hood, from the buried hem over the rolled seam,
// back into the shaded lining. The back is free of shoulder rotation.
function makeHood(actor){
 const d=actor.detail,g=form(actor,'B07_Kaptur','Kaptur • granatowa dzianina')
 const spine=actor.skeleton.bones.findIndex(b=>b.name==='Spine2')
 const neck=actor.skeleton.bones.findIndex(b=>b.name==='Neck')
 const ring=[
  [0,77,91],[.07,100,121],[.16,121,140],[.29,129,147],[.42,129,149],
  [.54,125,146],[.65,137,156],[.76,139,152],[.82,134,148],
  [.91,137,150],[.98,130,142],[1,121,136],[.96,110,128],
  [.8,107,117],[.51,102,105],[.15,78,93],[0,77,91]]
 const rows=[ring,[0,1,3,5,6,8,9,11,12,14,16].map(k=>ring[k]),
  [0,2,5,7,10,12,14,16].map(k=>ring[k]),[0,2,6,10,12,16].map(k=>ring[k])][d]
 function shape(u,v){
  const a=(u-.5)*tau,s=sin(a),f=(1+cos(a))*.5
  const [t,rx,rz]=rows[Math.round(v*(rows.length-1))]
  const base=1331+23*s*s-41*f**3
  const h=1514-163*f**1.76+8*s
  const w=(3.8*sin(5*a+3*t)+6*sin(3*a-4*t))*sin(t*PI)
  const x=s*(rx+w)*(.944-.042*f)+6*sin(t*PI)
  const y=base+(h-base)*t+sin(5*a+2*t)*5*t-14*bell(a/.28)*t
  const z=5+(rz+w)*cos(a)*(.85+.075*f)-8*s*s+4*sin(3*a+t)
  const mix=.26*t+.05*f
  return [x,y,z,[[spine,1-mix],[neck,mix]]]
 }
 g.panel([62,35,23,14][d],rows.length-1,shape,(u,v)=>{
  const t=rows[Math.round(v*(rows.length-1))][0]
  return sat(.74+.17*sin(20*t)+.06*cos(24*u+5*t)+.2*t-.44*smooth((v-.7)/.24))
 },(u,v)=>[u*2,v])
 const hood=g.finish()
 weave(hood.material,'#202e47',d)
 hood.material.map.name='Witek • kaptur'
}

// Slouch beanie. Keep U continuous across the front of the knitted band.
// The hidden lower edge rolls back under the rim instead of ending in air.
function makeHat(actor){
 const d=actor.detail,g=form(actor,'B07_Czapka','Czapka • Miejski Sport')
 const rings=[
  [-1,67,86],[-4,79,99],[0,88,109],[5,91,112],[11,90,111],[15,88,109],
  [21,89,109],[34,89,110],[48,88,111],[61,87,111],[78,88,110],[92,86,109],
  [102,84,108],[107,84,103],[113,88,105],[121,87,102],[126,81,98],[132,83,98],
  [140,77,88],[149,65,75],[157,47,50],[160,27,27],[161,.32,.32]]
 const rows=[rings,[0,1,2,3,5,7,9,11,13,14,16,17,18,19,21,22].map(i=>rings[i]),
  [0,2,3,6,9,11,13,15,18,20,22].map(i=>rings[i]),[0,2,4,8,11,15,18,21,22].map(i=>rings[i])][d]
 const params=(u,v)=>{
  const t=(u-.5)*tau,co=cos(t),si=sin(t),[h,rx,rz]=rows[Math.round(v*(rows.length-1))]
  const tip=smooth((h-58)/105),rise=smooth((h-28)/66),bend=1-smooth((h-136)/26)
  const tuck=(1+.92*rise)*(sin(5*t-.074*h)+.6*cos(9*t+.065*h))*bend
  const x=(rx+tuck)*si+22*tip
  const y=1552+.92*h+(22*co-3*si)*(1-tip)+bend*rise*(4*sin(3*t-.5)+3*cos(5*t+.21))
  const z=53+(rz+tuck)*co-22*tip
  const tone=.95-.27*bell((h+2)/4)-.14*bell((h-107)/6)+.012*tuck
  return {x,y,z,tone,v:1-(h+7)/170}
 }
 g.panel([65,33,20,13][d],rows.length-1,(u,v)=>{
  const {x,y,z}=params(u,v)
  return [x,y,z]
 },(u,v)=>sat(params(u,v).tone),(u,v)=>[u,params(u,v).v])
 const map=pattern(d,'hat'),hat=g.finish({map,roughness:.96})
 hat.material.addEventListener('dispose',()=>map.dispose())
}

