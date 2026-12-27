import * as T from 'three'
import {metricUV,weave,smooth,bell,ridge} from '../D15/cloth.mjs'
const {abs,min,max,sin,cos,sign}=Math
export const textile=new WeakMap()
const mounted=new WeakMap()

export function layers(actor,flag,extras){
 if(mounted.has(actor))return mounted.get(actor)
 const groups=Object.entries(extras).map(([k,names])=>[k,names.map(name=>actor.rig.getObjectByName(name)).filter(Boolean)])
 const {surfaces,ink,plain}=textile.get(actor)
 const defaults=Object.fromEntries([flag,...Object.keys(extras)].map(k=>[k,true]))
 const state={...defaults}
 let closed=false
 function set(next={}){
  if(closed)return
  if(typeof next[flag]==='boolean'){
   state[flag]=next[flag]
   for(const m of surfaces)m.material.map=state[flag]?ink:plain
  }
  for(const [k,list] of groups){
   if(typeof next[k]!=='boolean'||next[k]===state[k])continue
   state[k]=next[k]
   for(const m of list){
    if(next[k]){actor.rig.add(m);m.updateMatrixWorld(true)}
    else m.removeFromParent()
    actor.diagnostics.draws+=next[k]?1:-1
    actor.diagnostics.triangles+=(next[k]?1:-1)*m.geometry.index.count/3
   }
  }
  return {...state}
 }
 function dispose(){
  if(closed)return
  set(defaults);closed=true
  actor.attachments.delete(entry);mounted.delete(actor)
 }
 const api={set,dispose},entry={dispose,reset(){},update(){}}
 actor.attachments.add(entry)
 mounted.set(actor,api)
 return api
}

export function assign(actor,surfaces,ink,plain){
 for(const m of surfaces){
  m.material.color.set('#ffffff')
  m.material.map=ink;m.material.roughness=.91
  m.material.normalMap=null;m.material.side=T.DoubleSide
 }
 const release=()=>{ink.dispose();plain.dispose();textile.delete(actor)}
 surfaces[0].material.addEventListener('dispose',release)
 textile.set(actor,{surfaces,ink,plain})
}
export function map(data,n,name){
 const t=new T.DataTexture(data,n,n)
 t.name=name;t.wrapS=t.wrapT=T.RepeatWrapping
 t.generateMipmaps=true;t.anisotropy=4;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
 return t
}

// Duplicate only the vertices shared by two pattern pieces. Tangents,
// colour, normals and skin binding still match along the original seam.
function chart(g,rear){
 const p=g.attributes.position,ix=g.index.array
 const ids=new Map(),order=[],uv=[],out=[]
 for(let j=0;j<ix.length;j+=3){
  let x=0,z=0
  for(let k=j;k<j+3;k++){x+=p.getX(ix[k]);z+=p.getZ(ix[k])}
  const ink=rear?z<.016&&abs(x)<.67:z>.173&&abs(x)<.538
  for(let k=j;k<j+3;k++){
   const i=ix[k],key=i+(ink?0:p.count)
   if(!ids.has(key)){
    ids.set(key,order.length);order.push(i)
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
    if(ink)uv.push(max(.02,min(.98,.5+X*(rear?-1.66:2.1))),rear?.5+(1.179-Y)/.65:.5+(1.17-Y)/.58)
    else uv.push(.061+.067*X+.1*Z,1.66-Y)
   }
   out.push(ids.get(key))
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

export function drape(m,adjust){
 const g=m.geometry,{position:p,color:c}=g.attributes
 const col=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
 for(let i=0;i<p.count;i++){
  const [x,y,z,t]=adjust(p.getX(i)*1000,p.getY(i)*1000,p.getZ(i)*1000)
  p.setXYZ(i,.001*x,.001*y,.001*z)
  const k=t*(c?.55+.45*c.getX(i):1)
  col.setXYZ(i,k,k,k)
 }
 g.setAttribute('color',col);m.material.vertexColors=true
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
}
// Irregular stacks over the tongue of the shoe. The inseams are graded
// separately so a low fork doesn't open into a keyhole above the knees.
function skaterDenim(x,y,z,detail){
 const s=sign(x),w=abs(x),axis=183-.109*y,lat=w-axis
 const knee=smooth((727-y)/174),ankle=smooth((335-y)/232),turn=smooth((139-y)/80)
 const toe=smooth((z+31)/109),fly=smooth((y-693)/114)
 const diagonal=lat+.14*z
 const crease=knee*(5.8*ridge(y-499-.22*diagonal-19*s,26)+5.6*ridge(y-422+.29*lat,22)
  +8*ridge(y-157+.27*lat-.21*z+9*s,19)+9*ridge(y-109-.21*lat-.24*z-6*s,18)
  +2.6*sin(.049*x+.011*y)+1.4*sin(.119*x-.012*y))
 const rise=smooth((y-405)/359)*smooth((953-y)/197)
 const fork=rise*bell(w/107)
 const dart=19*bell((y-727)/117)*smooth((w-52)/111)
 const inside=bell((y-643)/143)*bell(w/70)
 const taper=.106*knee+.077*ankle+.121*turn
 const radial=(crease*.82-2.5*ankle)*Math.tanh(lat/57)
 const X=w-lat*taper+radial-dart-12*inside*smooth(w/18)-9*knee*smooth((w-108)/104)
 const Y=y-132*fork+turn*(36*toe-6+3.1*sin(.04*x))+crease*.19
 const Z=8+(z-8)*(1-.078*knee-.098*ankle-.111*turn)
  +crease*Math.tanh((z-8)/49)-dart*.85*Math.tanh((z-20)/69)+turn*(7+5*toe)
 const inset=fly*(detail===3?.17:.079)
 return [s*X*(1-.64*inset),Y,20+(Z-20)*(1-inset),.976+.016*crease-.118*fly-.11*fork]
}
export function trousers(actor,parts,style,tone){
 const straight=style==='regular',baggy=style==='baggy'
 const seat=straight?917:842
 function cut(x,y,z){
  if(baggy)return skaterDenim(x,y,z,actor.detail)
  const w=abs(x),s=sign(x),lat=w-198+.089*y
  const leg=smooth((800-y)/184),hem=smooth((341-y)/217)
  const kink=(straight?4:7)*ridge(y-492-.22*lat-22*s,23)
   +(straight?5:9)*ridge(y-426+.39*lat+7*s,24)+(straight?5:11)*ridge(y-172+.33*lat-z*.16-7*s,17)
   +9*ridge(y-114-.39*lat+s*6,15)
  const texture=leg*(kink+2.7*sin(x*.048+.011*y)+1.2*sin(x*.117-.013*y))
  const wide=straight?-4:1
  // Drop the fork of the trousers, taking the inseams with it. Flatten
  // the top of each thigh, where the two legs become one trouser seat.
  const fork=bell((y-seat)/173)*bell(x/(straight?131:107))
  const seatFit=bell((y-seat+28)/117)
  const outer=smooth((w-(straight?75:52))/(straight?162:111))
  const dart=seatFit*outer*(straight?19:14)
  const X=x+s*(leg*(wide*Math.tanh(lat/48)+5*hem)+.67*texture*Math.tanh(lat/51)-dart)
  const Y=y-hem*((straight?39:28)+3.6*sin(.037*x)-7*bell((z-92)/52))+.16*texture-
   (straight?54:58)*fork
  const Z=20+(z-20)*(1+(straight?-.035:0)*leg)+texture*Math.tanh((z-20)/52)
   -.85*dart*Math.tanh((z-20)/69)
  // The portion of the fly tucked inside the shirt should not be as
  // bulky as a free waistband, especially on the lowest polygon tier.
  // The simplified back panel spans the seat with long chords.
  const allowance=straight?(actor.detail===3?94:55):42
  const tuck=smooth((Y-seat+allowance)/107)
  const inset=(straight?.183:.079)+(actor.detail===3?.091:0)
  return [X*(1-.64*tuck*inset),Y,20+(Z-20)*(1-tuck*inset),
   .975+.015*texture-.115*smooth((y-760)/152)-.115*fork]
 }
 for(const name of ['Dół • '+style,'Szew boczny','Stębnówka']){
  const m=parts[name]
  if(!m)continue
  drape(m,cut)
  if(name.startsWith('Dół')){
   metricUV(m.geometry);weave(m.material,tone,actor.detail,true)
   m.material.normalMap=null;m.material.map.name=actor.recipe.source+' • diagonal'
  }else m.material.color.set(baggy?(name==='Stębnówka'?'#d2bea0':'#758fa1'):name==='Stębnówka'?'#544848':'#30282a')
 }
}
// Let the hem travel with the thighs where it rests on the jeans. Keep
// the centre free to hang from the hips, with no hinge at the fly.
export function settle(actor,m,y0){
 const {position:p,skinIndex:ids,skinWeight:w}=m.geometry.attributes
 const leg=['RightUpLeg','LeftUpLeg'].map(name=>actor.skeleton.bones.findIndex(b=>b.name===name))
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000
  const k=.71*smooth((y0+138-y)/123)*smooth(abs(x)/67)
  if(!k)continue
  const id=leg[+(x>0)]
  let slot=0
  for(let j=0;j<4;j++){
   if(ids.getComponent(i,j)===id){slot=j;break}
   if(w.getComponent(i,j)<w.getComponent(i,slot))slot=j
  }
  ids.setComponent(i,slot,id)
  for(let j=0;j<4;j++)w.setComponent(i,j,w.getComponent(i,j)*(1-k)+(slot===j?k:0))
 }
}
export function tee(actor,parts,rear,texture){
 const m=parts['Góra • tee']
 drape(m,(x,y,z)=>{
  const w=abs(x),s=sign(x)
  const yy=y*(rear?.923:1)
  const torso=max(smooth((216-w*(rear?.91:1))/61),smooth((1088-yy)/90))
  const front=smooth((z+37)/89)
  const limit=smooth((1260-yy)/184)
  const u=Math.atan2(x/177,(z-25)/126)
  const hem=smooth((949-yy)/125),hip=bell((yy-919)/114)
  const crease=(4.6*sin(8*u+.006*y)+2.4*sin(14*u-.004*y)+1.5*cos(24*u+.012*y)+
   4.7*ridge(yy-931-.27*x,18)+4*ridge(yy-985+.21*x,23))*limit
  const folds=crease+2.5*ridge(yy-1132-.38*w,27)*smooth((w-65)/81)
  const flow=torso*limit
  const reach=rear?202:193
  const drop=rear?9:18
  const x1=x+(sin(u)*(reach+folds+5*hem)-x)*flow*.83
  const z1=z+(25+cos(u)*((rear?151:138)+folds+4*hem)-z)*flow*.79
  const y1=y-hem*(drop+4*sin(.018*x)+6*front)+hip*(rear?4:9)*sin(.012*x)+2.3*flow*cos(8*u)
   +hem*(15*smooth((w-65)/102)+4.2*sin(5*u+.73)+3*cos(9*u)+front*(rear?8:16)*bell((x-47)/39))
  const sleeve=smooth((w-(rear?219:194))/63),taper=smooth((1400-yy)/136)*sleeve
  // A generous tee hangs in a single plane across the upper chest.
  // Preserve the seam transition and the original sleeve cap.
  const y2=y1-9*taper
  const t=smooth((yy-1050)/165)
  const plane=(rear?178:164)-.052*max(0,yy-977)-.00115*max(0,yy-1110)**2
  const curve=x1*x1*(.00196-.00103*t+.000000022*x1*x1)
  const taut=smooth((yy-967)/144)*smooth((rear?1440-y2:1313-y2)/64)*
   smooth((z1-28)/57)*smooth(((rear?198:174)-abs(x1))/49)
  const z2=z1+(plane-curve-z1)*taut
  return [x1+s*2.7*taper,y2,z2+2.3*taper*sin(.064*x),.98+.017*folds-.073*hem]
 })
 settle(actor,m,rear?862:777)
 chart(m.geometry,rear)
 assign(actor,[m],texture(actor.detail,true),texture(actor.detail,false))
 return m
}
