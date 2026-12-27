import {pivot} from '../../sculpt.mjs'
import {make} from '../A11/model.mjs'
import {drape,assign,map,settle} from '../A11/textile.mjs'
import {form,metricUV,weave,smooth,bell,ridge,color,project} from '../D15/cloth.mjs'
import {line,oval} from '../C06/racing.mjs'
import {createLayers} from './layers.mjs'
const source={id:'B08',label:'Paweł',group:'Skatepark',base:'m',key:'m-probabp',age:26,height:179,
 photo:'P02/08',top:'tee',bottom:'cargo',hair:'short',shade:'#211c1d',tc:'#18171c',bc:'#676350',extras:'shades,earbuds',print:''}
export const settings={
 source:'B08',base:'m',head:'B08',face:'B08',blend:0,seed:208,height:179,
 style:'fade',volume:.33,hairColor:'#241b20',roots:.41,beard:'goatee',brow:'low',
 brows:.18,browWeight:.22,browArch:.14,browDensity:.31,browColor:'#251c1f',glasses:'none',
 skin:'#ffe7d2',iris:'#523525',irisSize:.084,pupil:.11,stylize:.04,age:.05,
 build:.02,chest:.07,shoulders:.045,arms:.045,waist:-.17,bodyFat:-.19,legs:.06,
 definition:.45,fitness:.53,upperMuscle:.08,legMuscle:.15,thighs:-.06,
 width:-.13,length:.12,chin:.1,chinDepth:.07,jaw:.23,cheeks:.13,eyes:.046,lids:.21,tilt:.29,
 nose:-.06,noseWidth:.04,noseTip:.08,bridge:.05,mouth:.22,corners:.09,lips:.12,
 stubble:.17,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export function preview(read,detail=0){return make(source,settings,read,detail,dress)}
const {abs,sin,cos,PI,sign,tanh}=Math,tau=2*PI
import {legUV,woodland} from './woodland.mjs'

function trousers(a,m){
 drape(m,(x,y,z)=>{
  const w=abs(x),s=sign(x),lat=w-174+.113*y
  const leg=smooth((720-y)/167),hem=smooth((239-y)/162),tuck=smooth((y-716)/107)
  const fork=bell(w/107)*bell((y-676)/155),hip=bell((y-603)/135)
  const fold=leg*(6.3*ridge(y-442-.32*lat+14*s,23)+5.2*ridge(y-381+.33*lat+19*s,22)
   +9*ridge(y-168+.39*lat-.21*z+9*s,20)+10*ridge(y-103-.33*lat-.19*z-5*s,18)
   +2.6*sin(.049*x+.011*y)+1.4*sin(.119*x-.012*y))
  const pleat=hip*(3.3*sin(.093*x+.013*y)+1.4*cos(.16*x-.005*y))
  const dart=10*hip*smooth((w-103)/110)
  const X=x+s*((.66*fold-.067*lat-2*hem)*tanh(abs(lat)/45)*sign(lat)-dart+3*hem)
  const Y=y-85*fork+hem**2*(1+13*smooth((z+15)/80)+4*sin(.043*x))+.18*fold
  const Z=17+(z-17)*(1-.046*hem-.066*tuck)+tanh((z-17)/49)*(fold+pleat-.37*dart)
  return [X*(1+.115*tuck+.068*bell((y-725)/80)),Y,Z,.98+.016*(fold+pleat)-.125*fork-.08*tuck]
 })
 const surfaces=[m],d=a.detail
 if(d<3){
  const pockets=form(a,'B08_Kieszenie','Patki • diagonal')
  for(const s of [-1,1]){
   const hit=project(m.geometry,'y',v=>s*v.x>91)
   for(const flap of [false,true]){
    const nx=[12,7,4][d],ny=flap?[6,3,2][d]:[10,6,3][d]
    pockets.panel(nx,ny,(u,v)=>{
     const z=-54+131*u,y=532+s*6-7*u+(flap?7:0)-v*(flap?38+8*sin(PI*u):132+6*sin(PI*u))
     const edge=smooth(Math.min(u,1-u)*9)*smooth(Math.min(v,1-v)*9)
     const depth=flap?8+9*v+2*edge:1.9+edge*(8+3*bell((u-.56)/.15))
     return hit(s*355,y,z,-s,0,0,-depth)
    },(u,v)=>flap?.89+.14*v:.86+.12*sin(PI*u)-.23*bell((v-.25)/.07)-.17*bell((u-.49)/.05),
    (u,v)=>[.265+.21*u+s*.28,.14+(flap?.067:.21)*v])
   }
  }
  surfaces.push(pockets.finish())
 }
 legUV(m.geometry)
 assign(a,surfaces,...woodland(d))
}

function jersey(a,m){
 drape(m,(x,y,z)=>{
  const w=abs(x),u=Math.atan2(x/177,(z-25)/126)
  const torso=Math.max(smooth((216-w)/67),smooth((1088-y)/95)),flow=torso*smooth((1174-y)/200)
  const hem=smooth((913-y)/122),hip=bell((y-837)/103),front=smooth((z+17)/94)
  const crease=flow*(3.8*sin(8*u+.006*y)+2.4*sin(14*u-.004*y)+1.3*cos(24*u+.012*y)+
   4.7*ridge(y-813-.19*x,16)+4*ridge(y-868+.26*x,21)-4.5*ridge(y-798+.078*x,10))
  const x1=x+(sin(u)*(174+crease)-x)*flow*.83
  const z1=z+(25+cos(u)*(132+crease)-z)*flow*.79
  const sleeve=smooth((w-189)/50)*smooth((1280-y)/175)
  const y1=y-12*sleeve+hem*(18+5*sin(.019*x)+3*front)+hip*3*sin(.027*x)+2*flow*cos(8*u)
  const plane=158-.00147*Math.max(0,y-1059)**2-.00124*x1*x1
  const taut=smooth((y-925)/127)*smooth((1250-y)/109)*smooth((z1-28)/57)*smooth((184-abs(x1))/47)
  // Measure along the diagonal arm in bind pose. Reduce excess sleeve cap
  // ease while retaining a generous opening over the lower biceps.
  const along=.607*(w-181)-.794*(y-1192)
  const radial=.794*(w-181)+.607*(y-1192)
  const cap=bell((along-30)/89)*smooth((w-103)/88)*smooth((128-along)/75)
  const shoulder=cap*smooth((radial+7)/51)
  const dart=radial*(a.detail?.04:.27)*shoulder
  const depth=z1+taut*(plane-z1)+sleeve*2.7*sin(x*.057)
  const drop=(a.detail?2:13)*smooth((w-67)/104)*smooth((y-1125)/81)
  return [x1+sign(x)*(sleeve*3-.794*dart+4*bell((along-112)/36)*smooth(radial/38)),y1-drop-.607*dart,
   depth-(a.detail?.03:.21)*(depth-13),.99+.016*crease-.06*hem]
 })
 settle(a,m,795)
 metricUV(m.geometry);weave(m.material,'#201f24',a.detail)
 m.material.normalMap=null;m.material.map.name='B08 • czarny singiel'
 const hit=project(m.geometry,'y',v=>v.z>27&&abs(v.x)<176)
 const front=(x,y,h=3)=>hit(x,y,299,0,0,-1,-h)
 const trim=form(a,'B08_Metka','Obszycie • jersey')
 trim.panel(a.detail>1?1:4,1,(u,v)=>front(-76+19*u,823+3*u+10*v),color('#ddd8cb'))
 if(a.detail<2)trim.panel(1,1,(u,v)=>front(-74+5*u,824+4*v,4),color('#a64735'))
 // The distance mesh skips the outer edge between the shoulder and
 // cuff. A short lining keeps the sleeve over the arm as the elbow bends.
 if(a.detail>=2){
  for(const name of ['Left','Right']){
   const start=pivot(a.skeleton,name+'Arm').multiplyScalar(1000)
   const end=pivot(a.skeleton,name+'ForeArm').multiplyScalar(1000)
   const axis=end.clone().sub(start).normalize(),side=axis.clone().set(-axis.y,axis.x,0)
   const weight=[[a.skeleton.bones.findIndex(b=>b.name===name+'Arm'),1]]
   trim.panel(a.detail===2?10:8,2,(u,v)=>{
    const r=40+14*v
    const q=start.clone().lerp(end,.072+.665*v).addScaledVector(side,r*sin(tau*u))
    return [q.x,q.y,q.z+r*cos(tau*u),weight]
   },color('#1e1d22'))
  }
 }
 trim.finish()
 return front
}
function shades(a,eye){
 const d=a.detail,n=[40,24,16,12][d],Y=1000*eye.y,Z=1000*eye.z
 const frame=form(a,'B08_Oprawki','Acetat • fortepian'),glass=form(a,'B08_Szkła','Szkło • grafit')
 const black=color('#16151a'),silver=color('#b9b7ac')
 for(const s of [-1,1]){
  function point(u,r,k=0){
   const b=sin(tau*u),c=cos(tau*u),q=(c**4+b**4)**(-.25),x=c*q*r,y=b*q*r
   return [s*(35+26*x+1.6*y),Y+2+16*y+1.3*x,Z+39-6*x-5.3*x*x+.2*y+k]
  }
  glass.panel(n,d?1:4,(u,v)=>point(u,v,1.4*(1-v)),(u,v)=>color('#24212c').multiplyScalar(1-.48*sin(tau*u)*v))
  frame.panel(n,d>1?1:d?4:7,(u,v)=>point(u,1.082+(d>1?.25*(v-.5):.136*cos(tau*v)),2.8*sin(tau*v)),black)
  frame.panel(7,1,(u,v)=>[s*(62+17*sin(1.48*u)),Y+2+12*v-16*u**3,Z+32-111*u],black)
  if(d<2)frame.panel(1,1,(u,v)=>[s*(65+3*u),Y+8+v*1.6,Z+32],silver)
 }
 frame.panel(6,1,(u,v)=>[22*(u-.5),Y+5+5*v+3*sin(PI*u),Z+42+2*sin(PI*u)],black)
 frame.finish({roughness:.20,metalness:.15})
 glass.finish({roughness:.128,transparent:true,opacity:.94,depthWrite:false,metalness:.18})
}
function earbuds(a,eye,front,pants){
 const Y=1000*eye.y,Z=1000*eye.z,d=a.detail
 const kit=form(a,'B08_Słuchawki','Przewód • śmietanka'),white=color('#ebe9e2'),gray=color('#bdbcb8')
 const head=a.skeleton.bones.findIndex(b=>b.name==='Head'),root=[[head,1]]
 const cable=pts=>line(kit,pts,d<2?1.13:1.55,gray,pts.length-1,d>1?3:5,u=>pts[Math.round(u*(pts.length-1))][3])
 const split=front(8,1081,7)
 for(const s of [-1,1]){
  const X=s*78
  oval(kit,[X,Y-19,Z-61],[7.2,8.2,6.1],white,[12,8,6,5][d])
  line(kit,[[X,Y-20,Z-59],[s*80,Y-35,Z-53],[s*80,Y-43,Z-50]],3.1,white,3,d?4:7)
  const pts=[[s*80,Y-42,Z-50,root],[s*79,1330,76,root],[s*76,1292,104,front(s*75,1230)[3]]]
  for(let i=0,n=[16,10,7,5][d];i<n;i++){
   const k=i/n,x=s*(69*(1-k)+6*sin(PI*2*k))+k*8,y=1250-k*169
   const pt=front(x,y,5+4*sin(PI*k))
   pt[2]=Math.max(pt[2],114+41*k)
   pts.push(pt)
  }
  cable([...pts,split])
 }
 const [X,y,z,skin]=split
 line(kit,[split,[X+1,y-18,z+1]],2.5,white,1,d?4:7,skin)
 const tail=[]
 for(let i=0,n=[24,17,11,7][d];i<=n;i++){
  const t=i/n,x=8-50*t*t+12*sin(5*t),y=1081-254*t,p=front(x,y,10+5*sin(2*PI*t)+7*t**4)
  tail.push(p)
 }
 const hit=project(pants.geometry,'y',v=>v.z>18)
 for(const [x,y,z] of [[-56,803,168],[-53,779,151],[-59,739,143],[-85,695,161],[-93,660,164],[-81,647,168],[-89,625,172],[-113,611,170],[-139,613,163],[-166,642,143],[-174,673,118],[-170,687,83],[-167,694,64]]){
  const pt=hit(x,y,255,0,0,-1,-5);pt[2]=Math.max(pt[2],z)
  tail.push(pt)
 }
 cable(tail)
 kit.finish({roughness:.47})
}
function dress(a,parts,eye){
 // The far rigs have long straight triangles across the armpit. Keep the
 // hidden upper-arm stump inside the sleeve, tapering to full size before
 // the elbow. This avoids increasing the sleeve volume on distant actors.
 {
  const g=parts.Cera.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=abs(x)
   if(a.detail>=2&&w<.12&&y>1.21&&y<1.297&&z<.01)
    p.setZ(i,z+(a.detail===2?.036:.013)*smooth((1.308-y)/.040))
   if(w<.15||y<.946||y>1.167)continue
   const radial=.791*(w-.175)+.613*(y-1.191)
   const axial=.613*(w-.175)-.791*(y-1.191)
   const r=(!a.detail?.18:a.detail===1?.26:.33)*smooth((.174-axial)/.055)
   p.setXYZ(i,x-sign(x)*r*radial*.791,y-r*radial*.613,z-r*(z-.012))
  }
  g.computeBoundingSphere();p.needsUpdate=true
 }
 const pants=parts['Dół • cargo']
 trousers(a,pants)
 const front=jersey(a,parts['Góra • tee'])
 shades(a,eye);earbuds(a,eye,front,pants)
 createLayers(a)
}
