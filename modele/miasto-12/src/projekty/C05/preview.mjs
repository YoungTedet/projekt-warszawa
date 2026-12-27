import {make} from '../A11/model.mjs'
const source={id:'C05',label:'Staszek',group:'Miasto',base:'m',key:'m-probace',age:52,height:178,
 photo:'P03/05',top:'hawaii',bottom:'regular',hair:'bald',shade:'#72614e',tc:'#1e2b40',bc:'#27262c',extras:'heavy'}
export const settings={
 source:'C05',base:'m',head:'C05',face:'C05',blend:0,seed:305,height:178,
 style:'buzz',volume:-.94,hairColor:'#79645a',roots:.02,beard:'none',brow:'thick',brows:-.18,
 browWeight:-.12,browArch:-.08,browDensity:-.21,browColor:'#765948',glasses:'none',
 skin:'#faece0',iris:'#675948',irisSize:.06,pupil:.07,stylize:.58,age:.56,
 build:.32,bodyFat:.49,waist:.43,belly:.49,chest:.14,arms:.17,shoulders:-.08,legs:-.06,hips:.16,thighs:.24,
 definition:-.76,fitness:-.19,upperMuscle:-.36,legMuscle:.01,
 width:.95,length:-.36,chin:-.42,chinDepth:.24,jaw:.76,cheeks:.97,eyes:-.16,lids:.32,tilt:-.14,
 nose:-.09,noseWidth:.23,noseTip:.21,bridge:.08,mouth:.22,corners:.33,lips:-.25,
 stubble:.43,freckles:.09,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export function preview(read,detail=0){
 return make(source,settings,read,detail,dress)
}
import * as T from 'three'
import {form,color,smooth,ridge,bell} from '../D15/cloth.mjs'
import {assign,drape,trousers,settle} from '../A11/textile.mjs'
import {cuff} from '../B11/cuff.mjs'
import {bouquet} from './bouquet.mjs'
import {createLayers} from './layers.mjs'
import {project} from '../D15/cloth.mjs'
const {abs,min,max,cos,sin,PI}=Math,tau=2*PI

// Four repeats around the body. Split the rear centre seam before
// wrapping the longitude, retaining one continuous motif on the belly.
function layout(g){
 const p=g.attributes.position,ix=g.index.array
 const ids=new Map(),order=[],uv=[],out=[]
 for(let j=0;j<ix.length;j+=3){
  let x=0,z=0
  for(let k=j;k<j+3;k++){x+=p.getX(ix[k]);z+=p.getZ(ix[k])}
  const sleeve=abs(x)>.856||(abs(x)>.742&&abs(z-.08)<.253)
  const back=z<0
  for(let k=j;k<j+3;k++){
   const i=ix[k],X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
   const a=Math.atan2(X,Z-.037)
   const wrap=back&&x<0&&a>2?1:back&&x>0&&a< -2?-1:0
   const key=i+p.count*(sleeve?3:wrap+1)
   if(!ids.has(key)){
    ids.set(key,order.length);order.push(i)
    if(sleeve)uv.push((X*.68+Z*.91)/.4+.22,(1.59-Y+.27*abs(X))/.4)
    else uv.push(.41+4*(a/tau-wrap),(1.59-Y-.055*bell((Y-1.42)/.24))/.40)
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
function hawaii(a,shirt){
 const d=a.detail
 drape(shirt,(x,y,z)=>{
  const w=abs(x),side=Math.sign(x),v=smooth((1350-y)/207),front=smooth((z+58)/151)
  const fold=3.1*ridge(y-1340-.42*w+12*side,25)+3.6*ridge(y-1220+.26*x,26)+
    3.2*ridge(y-1079-.18*x,27)+v*(2.5*sin(.054*x+.01*y)+1.4*cos(x*.082-.013*y))
  const hem=smooth((1130-y)/166),chest=smooth((1611-y)/207)
  // Ease the sleeve head down towards the deltoid. The lower shirt
  // hangs from the belly instead of following its underside tightly.
  const shoulder=smooth((w-79)/159)*smooth((y-1327)/153)
  const u=Math.atan2(x/256,(z-40)/204)
  const drape=hem*(3.2*sin(6*u+.4)+2.3*sin(11*u+.9))
  const flow=smooth((1339-y)/169)*smooth((322-w)/54)
  const belly=bell((y-1157)/164),radius=237+9*belly+fold+drape
  const nextX=radius*sin(u)
  const nextZ=32+23*belly+(187+7*belly+fold+drape)*cos(u)
  const back=z+fold*Math.tanh((z-48)/68)-front*chest*(34*belly+19*v)
  const underarm=bell((w-234)/54)*bell((y-1304)/113)*bell((z-19)/121)
  const cuff=smooth((w-245)/57)*bell((y-1353)/102)*(d>=2?.29:0)
  const pitch=cuff*((w-213)*.753+(y-1496)*.659+11)
  const X=x+.79*flow*(nextX-x)-side*(13*shoulder+6*bell((y-1375)/85)*smooth((w-302)/75)
   +21*underarm-.753*pitch)
  const Y=y-hem*(32+19*front-3.5*sin(2*u))+1.9*sin(3*u)*v-16*shoulder+.659*pitch
  const Z=back+.84*flow*(nextZ-back)-.054*shoulder*(z-31)+cuff*(z-14)
  return [X,Y,Z,.967+.019*fold-.052*hem]
 })
 settle(a,shirt,942)
 // Support the centre placket from both thighs. A gap in the weighting
 // between left and right would leave a V-shaped point at the hem.
 const {position:p,skinIndex:ids,skinWeight:weights}=shirt.geometry.attributes
 const bones=['LeftUpLeg','RightUpLeg','Hips','Spine'].map(name=>a.skeleton.bones.findIndex(b=>b.name===name))
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000
  if(y>1060||abs(x)>114)continue
  const k=.687*smooth((1060-y)/103),b=smooth((114+x)/228)
  const wt=[k*b,k*(1-b),(1-k)*.51,(1-k)*.49]
  for(let j=0;j<4;j++){ids.setComponent(i,j,bones[j]);weights.setComponent(i,j,wt[j])}
 }
 const hit=project(shirt.geometry,'y',p=>abs(p.x)<155&&p.z>35)
 const point=(x,y,h)=>hit(x,y,490,0,0,-1,-h)
 const collar=form(a,'C05_Kołnierz','Rewers • hawaii')
 const work=form(a,'C05_Listwa','Kokos • guziki')
 const inside=color('#15191f'),seam=color('#303743'),buttons=color('#b9a78e')
 const n=[34,20,12,9][d]
 work.panel(8,d?4:9,(u,v)=>point((u-.5)*(1-v)*117,1567-82*v,3),inside)
 for(const s of [-1,1]){
  const lapel=(u,v)=>{
   const x=s*((1-u)*(52-48*v)+u*(119-31*v))
   const y=(1-u)*(1571-103*v)+u*(1573-75*v)+16*sin(PI*u)
   return point(x,y,7+9*sin(PI*u)+3*v)
  }
  collar.panel(d?5:12,d?6:11,lapel,(u,v)=>.73+.45*sin(PI*u)+.09*v,(u,v)=>[u*.26+.2,v*.29+.08])
  if(d<2)collar.panel(1,11,(u,v)=>point(s*(54-48*v+1.1*u),1568-103*v,9),1.26)
 }
 const placket=(u,v)=>point((u-.5)*27,932+v*547,4.2)
 collar.panel(2,n,placket,.85,(u,v)=>[.41+.063*(u-.5),1.42-v*1.35])
 for(const side of [-1,1])work.panel(1,n,(u,v)=>point(13*side+u,937+539*v,5.3),seam)
 for(let k=0;k<6;k++){
  const y=1025+86*k
  const [x,Y,z,skin]=point(1,y,9)
  work.panel(d?8:16,1,(u,v)=>[x+6.6*v*cos(u*tau),Y+6.6*v*sin(u*tau),z+2*(1-v),skin],buttons)
  if(!d)for(const s of [-1,1])work.panel(1,1,(u,v)=>[x+1.5*s+1.3*u,Y+1.6*v-1,z+2.6,skin],inside)
 }
 const lapels=collar.finish()
 work.finish()
 layout(shirt.geometry)
 assign(a,[shirt,lapels],bouquet(d,true),bouquet(d,false))
}
function wristwatch(a){
 const d=a.detail,watch=form(a,'C05_Zegarek','Koperta • grafit')
 const {band,at}=cuff(a,1)
 const black=color('#161d27'),casework=color('#535b5c'),glass=color('#1b282d')
 watch.panel(d?16:36,d?1:4,(u,v)=>band(u,8+32*v,33+3*v+1.5*sin(PI*v)),black)
 const face=(u,v,h)=>at(v*24*cos(u*tau),24+v*24*sin(tau*u),h-9)
 watch.panel(d?12:32,1,(u,v)=>face(u,1,39+12*v),casework)
 watch.panel(d?12:32,1,(u,v)=>face(u,v,51),casework)
 watch.panel(d?12:32,1,(u,v)=>face(u,v*.92,51.7),glass)
 if(d<2){
  const silver=color('#cdc5b0')
  for(let k=0;k<12;k++)watch.panel(1,1,(u,v)=>face((k+.16*u)/12,.73+.105*v,52.4),silver)
  for(const angle of [1.01,2.4])watch.panel(1,1,(u,v)=>at(16*v*cos(angle)+2*u,24+16*v*sin(angle),53),silver)
 }
 watch.finish({roughness:.36,metalness:.22})
}
function insideSleeves(a,m){
 // The arm mesh ends beneath the sleeve. Tuck that concealed open ring
 // into the upper arm along its own axis, leaving the elbow untouched.
 const g=m.geometry,p=g.attributes.position
 const amount=[.23,.28,.36,.48][a.detail]
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)*1000-1496,x=p.getX(i)*1000,z=p.getZ(i)*1000-20
  if(abs(x)<227||y< -259)continue
  const u=(abs(x)-213)*.659-y*.753,v=(abs(x)-213)*.753+y*.659+8
  const k=amount*smooth((242-u)/79)
  if(!k)continue
  p.setXYZ(i,.001*(x-Math.sign(x)*k*v*.753),.001*(1496+y-k*v*.659),.001*(20+z*(1-k)))
 }
 g.computeBoundingSphere()
}
function dress(a,parts,eye){
 hawaii(a,parts['Góra • hawaii'])
 insideSleeves(a,parts.Cera)
 trousers(a,parts,'regular','#25232b')
 wristwatch(a)
 const g=parts['Hair • buzz'].geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)-eye.y,z=p.getZ(i)-eye.z
  const top=smooth((y-.01)/.081),front=smooth((z+.141)/.109)
  const recede=front*(1-top)*(.035+.021*bell((abs(x)-.038)/.014))
  const thin=top*front*(.0011+.00022*sin(353*x+87*z))
  p.setXYZ(i,x*(1+.019*top),p.getY(i)+recede-.0038*top-thin,p.getZ(i)-.68*recede)
 }
 g.computeVertexNormals();g.computeBoundingSphere()
 createLayers(a)
}
