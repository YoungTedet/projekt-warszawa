import * as T from 'three'
import {form,metricUV,weave,smooth,bell,ridge,color} from '../D15/cloth.mjs'
import {chart,jersey} from './print.mjs'
const {abs,min,max,sin,cos,PI,atan2,sign}=Math,tau=2*PI
export const shirts=new WeakMap()

// On the straight grain the knit spans the chest as one piece. A long,
// nearly flat centre blends into the steeper curve under the collar.
function front(x,y){
 const t=smooth((y-1040)/210),h=smooth((y-1235)/155)
 const z=116.8+3.9*t-.00096*max(0,y-1240)**2
 const q=x*x
 return z-q*(.00252-.00091*t-.00069*h+q*(.000000095-.000000044*t-.000000037*h))
}

function fit(actor,m,isTop){
 const g=m.geometry,{position:p,color:c,skinIndex,skinWeight}=g.attributes
 const tension=isTop?new Float32Array(p.count):null
 const bones=['Spine','Hips','Spine1'].map(n=>actor.skeleton.bones.findIndex(b=>b.name===n))
 const tint=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const w=abs(x),s=sign(x),a=atan2(x/148,(z-25)/99)
  let X=x,Y=y,Z=z,shade=.98,k
  if(isTop){
   // Follow the chest, ribs and waist. Keep the centre of the printed
   // jersey taut, with only shallow diagonal tension at the side seams.
   const torso=max(smooth((199-w)/39),smooth((1166-y)/61))*smooth((1386-y)/108)
   const rise=bell((y-1026)/31),stop=smooth((y-974)/42)
   const side=smooth((w-55)/76),ribs=smooth((y-1075)/213)
   const fold=stop*(side*(1.8*ridge(y-1127+.26*x,17)+2.2*ridge(y-1171-.19*x,22))+
    rise*(2.1*sin(11*a+.004*y)+1.4*cos(16*a-.005*y)))
   Y=y+(986+.18*(y-956)-y)*smooth((1034-y)/102)
   Y+=stop*torso*(1.2*sin(8*a)+.024*x*rise)
   const width=140-6*bell((y-1088)/58)+21*ribs+fold+2.2*rise
   const depth=92+18*ribs+fold+2.8*rise
   X+=(sin(a)*width-X)*torso
   Z+=(25+cos(a)*depth-Z)*torso
   // The folded arms in the standing pose pull in the underarm seam.
   // Taper the panel below it instead of leaving a flare above the ribs.
   const seam=smooth((abs(X)-92)/54)*smooth((209-abs(X))/42)
   X-=s*seam*(15.9*bell((Y-1212)/54)+5.7*bell((Y-1148)/48))
   Z-=seam*4.4*bell((Y-1349)/54)*smooth((Z-21)/42)
   const arm=smooth((w-170)/49)*smooth((1403-y)/116)
   const radial=(w-271)*.805+(y-1201)*.593
   // The final simplification replaces the round cuff with a few chords.
   const shrink=arm*[.153,.108,.108,-.036][actor.detail]
   X-=s*(.805*radial*shrink+2.2*arm)
   Y-=.593*radial*shrink
   Z-=(z-22)*shrink
   const shoulder=smooth((w-88)/97)*bell((y-1371)/80)
   X-=s*6*shoulder;Y-=6.5*shoulder;Z-=(z-23)*.071*shoulder
   // Lay the folded rib down against the base of the neck. Use the same
   // contour for the colour chart and the edge, including the back panel.
   if(y>1350&&w<145){
    const r=Math.hypot(X,Z-26),c=(Z-26)/r,f=max(0,c)
    const oldY=1460-53*f**1.6,oldR=79-4*c*c
    const gap=Math.hypot(r-oldR,oldY-Y)
    const grab=1-smooth((gap-10)/40)
    const neck=66+.66*(r-oldR)
    X*=1+grab*(neck/r-1)
    Z=26+(Z-26)*(1+grab*(neck/r-1))
    Y+=grab*(1444-37*f**1.55+.45*(Y-oldY)-Y)
   }
   shade+=.012*fold-.065*torso+.032*rise
   const fit=smooth((Y-1026)/56)*smooth((1399-Y)/39)*smooth((Z-32)/43)*
    smooth((150-abs(X))/44)
   Z+=fit*(front(X,Y)-Z)
   tension[i]=fit
   k=smooth((1050-Y)/55)
  }else{
   const leg=smooth((900-y)/150),hem=smooth((294-y)/162)
   const hip=smooth((y-717)/192),lat=w-(183-81*y/896)
   const fold=leg*(7*ridge(y-485-.43*lat+16*s,24)+6*ridge(y-417+.31*lat,17)+
    8*ridge(y-178+.29*x+19*s,22)+6*ridge(y-113-.4*lat+11*s,19)+4*sin(.034*y+.029*x))
   X+=s*(-.115*lat*leg+.6*fold*Math.tanh(lat/41)+20*hip*smooth((w-42)/81))
   Y-=hem*(22+4*sin(.048*x)-6*bell((z-89)/57))+.21*fold+14*smooth((y-940)/74)
   Z=23+(z-23)*(1-.037*leg+.16*hip)+fold*Math.tanh((z-23)/41)
   const waist=smooth((y-894)/95)
   X+=(146*sin(a)-X)*waist
   Z+=(25+99*cos(a)-Z)*waist
   shade+=.018*fold+.025*sin(x*.073)-.16*waist
   k=smooth((y-914)/70)
  }
  if(k>.01){
   const weights=new Map()
   for(let j=0;j<4;j++){
    const id=skinIndex.getComponent(i,j)
    weights.set(id,(weights.get(id)||0)+skinWeight.getComponent(i,j)*(1-k))
   }
   bones.forEach((b,j)=>weights.set(b,(weights.get(b)||0)+[.56,.36,.08][j]*k))
   const top=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4)
   const sum=top.reduce((r,p)=>r+p[1],0)
   for(let j=0;j<4;j++){
    skinIndex.setComponent(i,j,top[j]?.[0]||0)
    skinWeight.setComponent(i,j,(top[j]?.[1]||0)/sum)
   }
  }
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  const raw=shade*(c?.28+.72*c.getX(i):1)
  const value=max(.4,raw+(isTop?tension[i]*(.93-raw):0))
  tint.setXYZ(i,value,value,value)
 }
 g.setAttribute('color',tint)
 m.material.vertexColors=true
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 if(isTop){
  // Keep the smooth slope continuous across duplicated UV vertices, even
  // on the sparse meshes where a face-weighted normal makes a hard ridge.
  const normal=g.attributes.normal,n=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<p.count;i++)if(tension[i]){
   const x=p.getX(i)*1000,y=p.getY(i)*1000
   v.set(front(x-.5,y)-front(x+.5,y),front(x,y-.5)-front(x,y+.5),1).normalize()
   n.fromBufferAttribute(normal,i).lerp(v,tension[i]).normalize()
   normal.setXYZ(i,n.x,n.y,n.z)
  }
 }
}

function belt(actor){
 const d=actor.detail,n=[64,38,26,17][d]
 const pas=form(actor,'A13_Pasek','Skóra • kasztan'),keys=form(actor,'A13_Klucze','Stal • pęk')
 const leather=color('#55372e'),trim=color('#997057'),dark=color('#331e1a'),metal=color('#b9b1a2')
 const sk=['Spine','Hips','Spine1'].map((name,i)=>[actor.skeleton.bones.findIndex(b=>b.name===name),[.56,.36,.08][i]])
 const front=(x,y,z)=>[x,y,z,sk]
 const at=(a,v,h)=>front((153+h)*sin(a),963+38*v-4*cos(a),25+(106+h)*cos(a))
 pas.panel(n,d?1:3,(u,v)=>at(tau*u,v,0),(u,v)=>leather.clone().multiplyScalar(.69+.3*sin(v*PI)))
 for(const v of [0,1]){
  pas.panel(n,1,(u,t)=>at(tau*u,v,-11*t),dark)
  if(d<=1)pas.panel(n,1,(u,t)=>at(tau*u,v? .84+.048*t:.096+.048*t,1),trim)
 }
 for(const a of [-.61,.62,1.58,-1.58,2.7,-2.7]){
  pas.panel(2,2,(u,v)=>at(a+.104*(u-.5),1.25*v-.125,2.8+3*sin(PI*v)),color('#39292b'))
 }
 function ring(m,x,y,z,w,h,b,tint,round=1,angle=0){
  const n=d>1?8:d?14:28
  m.panel(n,d>1?1:4,(u,v)=>{
   const a=tau*u,q=1/(abs(cos(a))**round+abs(sin(a))**round)**(1/round)
   const r=b*(d>1?2*v-1:cos(v*tau)),X=(w+r)*q*cos(a),Y=(h+r)*q*sin(a)
   return front(x+X*cos(angle)-Y*sin(angle),y+Y*cos(angle)+X*sin(angle),z+b*sin(tau*v))
  },tint)
 }
 ring(pas,0,978,135,33,21,3.8,metal,5)
 pas.panel(1,1,(u,v)=>front(1+32*u,975+5*v,138),metal)
 for(let i=0;i<4;i++)pas.panel(1,1,(u,v)=>at(.32+.116*i+u*.026,.41+.12*v,1.7),dark)
 pas.finish({roughness:.65})
 ring(keys,-73,953,133,14,30,2.9,metal,3,.12)
 ring(keys,-77,910,145,16,16,2.2,metal,2)
 for(let i=0;i<(d>1?2:3);i++){
  const ang=[-.23,.25,.49][i],x=-79+12*(i-1),y=892-5*i,z=146+5*i
  const p=(a,b)=>front(x+cos(ang)*a-b*sin(ang),y+b*cos(ang)+a*sin(ang),z-.17*b)
  const tint=i===1?color('#b78b53'):metal
  keys.panel(1,1,(u,v)=>p(10*u-5,-8-42*v),tint)
  keys.panel(d?6:14,1,(u,v)=>p((4+9*v)*sin(tau*u),(4+9*v)*cos(tau*u)),i===2?dark:tint)
  if(d<2)for(let k=0;k<3;k++)keys.panel(1,1,(u,v)=>p(4+u*(4+k),-46+7*k+4*v),tint)
 }
 const clip=keys.finish({roughness:.29,metalness:.6})
 // Keys are suspended from the belt above the right thigh. Transition
 // toward the same joints as the denim as the advancing leg lifts them.
 const leg=actor.skeleton.bones.findIndex(b=>b.name==='RightUpLeg')
 const {position,skinWeight,skinIndex}=clip.geometry.attributes
 for(let i=0;i<position.count;i++){
  const y=position.getY(i)*1000
  const turn=.86*smooth((969-y)/128)
  const spine=.56*(1-smooth((972-y)/99))
  const chest=.08*(1-smooth((968-y)/42))
  skinIndex.setW(i,leg)
  skinWeight.setXYZW(i,spine,1-spine-turn-chest,chest,turn)
 }
}
export function clothes(actor){
 const d=actor.detail,old=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,name=mat.name,g=m.geometry
  if(name==='Góra • tee'){
   fit(actor,m,true);chart(g)
   const logo=jersey(d,true),plain=jersey(d,false)
   mat.color.set('#ffffff');mat.map=logo;mat.normalMap=null;mat.roughness=.91
   mat.addEventListener('dispose',()=>{logo.dispose();plain.dispose()})
   shirts.set(actor,{m,logo,plain})
  }else if(name==='8f7937'){
   fit(actor,m,true)
   const keep=[],idx=g.index.array
   for(let j=0;j<idx.length;j+=3)if(abs(g.attributes.position.getX(idx[j]))>.19)keep.push(idx[j],idx[j+1],idx[j+2])
   g.setIndex(keep);actor.diagnostics.triangles+=(keep.length-idx.length)/3
   mat.color.set('#273344')
  }else if(name==='Dół • wide'){
   fit(actor,m,false);metricUV(g)
   weave(mat,'#3b3136',d,true)
   mat.map.name='Jonasz • grafit';mat.normalMap=null
  }else if(['Szew boczny','Stębnówka','281f20'].includes(name)){
   fit(actor,m,false);mat.color.set(name==='Stębnówka'?'#6a544b':'#34282a')
  }else if(name==='211a1b')old.push(m)
 })
 for(const m of old){
  m.removeFromParent();m.geometry.dispose();m.material.dispose()
  actor.diagnostics.draws--;actor.diagnostics.triangles-=m.geometry.index.count/3
 }
 belt(actor)
}
