import * as T from 'three'
import {form,mixed,project,weave,smooth,bell,ridge,color} from '../D15/cloth.mjs'
import {pivot} from '../../sculpt.mjs'
const {abs,sin,cos,min,max,PI}=Math,tau=PI*2
function throat(actor,skin){
 const neck=form(actor,'C04_Dekolt','Szyja • dekolt')
 const g=skin.geometry,ix=g.index.array
 const {position:p,normal,uv,skinIndex:si,skinWeight:sw}=g.attributes
 const border=new Set()
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){
  const a=ix[i+k],b=ix[i+(k+1)%3]
  if(min(p.getY(a),p.getY(b))>1.45||max(p.getY(a),p.getY(b))<1.39)continue
  const key=min(a,b)*p.count+max(a,b)
  if(border.has(key))border.delete(key)
  else border.add(key)
 }
 const edge=[...new Set([...border].flatMap(k=>[Math.floor(k/p.count),k%p.count]))]
  .filter(i=>abs(p.getX(i))<.062&&p.getZ(i)>.062&&p.getY(i)>1.396&&p.getY(i)<1.449)
  .sort((a,b)=>p.getX(a)-p.getX(b))
 if(edge.length<2)return
 const N=edge.length-1,rows=actor.detail>1?3:6
 const at=u=>edge[Math.round(u*N)]
 const spine={skin:[[actor.skeleton.bones.findIndex(b=>b.name==='Spine2'),1]]}
 neck.panel(N,rows,(u,v)=>{
  const i=at(u),t=1-v
  const x=p.getX(i)*1000*(1+t*.3),y=p.getY(i)*1000*v+1350*t
  const z=p.getZ(i)*1000+(48-.004*x*x)*t**1.48
  const bind={skin:Array.from({length:4},(_,j)=>[si.getComponent(i,j),sw.getComponent(i,j)])}
  return [x,y,z,mixed([[bind,v],[spine,t]])]
 },(u,v)=>1-(1-v)*(.49+.12*abs(2*u-1)),(u,v)=>[uv.getX(at(u)),uv.getY(at(u))-.027*(1-v)])
 const added=neck.finish({map:skin.material.map,color:skin.material.color,roughness:.72})
 const ns=added.geometry.attributes.normal
 for(let i=0;i<=N;i++)ns.copyAt(i*(rows+1)+rows,normal,edge[i])
}

export function details(actor,jacket,shirt,pants,skin){
 const d=actor.detail
 const trim=form(actor,'C04_Obszycie','Kurtka • obszycia')
 const shirtTrim=form(actor,'C04_Pliszka','Henley • listwa')
 const cargo=form(actor,'C04_Kieszenie','Bojówki • kieszenie i przeszycia')
 const frontal=m=>{
  const probe=project(m.geometry,'y',p=>abs(p.x)<216&&p.z>27)
  return (x,y,h=0)=>probe(x,y,0,0,0,1,h)
 }
 const front=frontal(shirt),outside=frontal(jacket)
 const shoulder=project(jacket.geometry,'x',p=>p.y>1125&&abs(p.x)<241)
 const bone=k=>actor.skeleton.bones.findIndex(b=>b.name===k)
 const neck=bone('Neck'),spine=bone('Spine2')
 const strip=(model,n,fn,tint)=>model.panel(d?1:3,n,fn,tint,(u,v)=>[u*.044,v*.56])
 const brass=color('#b59867'),dark=color('#181814'),trimColor=color('#373a34')
 const stud=(model,[x,y,z,bind],r,tint)=>{
  model.panel([12,8,6,5][d],d?1:3,(u,v)=>{
   const q=r*(1-v)
   return [x+q*cos(tau*u),y+q*sin(tau*u),z+1.6+1.4*sin(PI*v),bind]
  },(u,v)=>tint.clone().multiplyScalar(.61+.45*sin(v*PI*.72)))
 }
 throat(actor,skin)
 strip(shirtTrim,d?5:12,(u,v)=>front(25*(u-.5),1236+138*v,4+1.2*sin(PI*u)),color('#b9ad90'))
 for(const y of [1251,1301,1351])stud(shirtTrim,front(0,y,5),5.2,color('#736041'))
 const n=[33,17,10,7][d]
 strip(trim,n,(u,v)=>outside(26*(u-.5),912+350*v,5+1.4*sin(PI*u)),u=>u<.1||u>.9?dark:trimColor)
 strip(trim,n,(u,v)=>outside(4*(u-.5),913+349*v,7.6),color('#797052'))
 for(const s of [-1,1]){
  strip(shirtTrim,d?5:11,(u,v)=>{
   const y=1366+67*v
   return front(s*((y-1370)*.412+13*u-1),y,3.8+1.2*sin(PI*u)-5.9*v**6)
  },color('#dfcfaa'))
  const seam=(u,v)=>{
   const y=1256+197*v,x=s*((y-1260)*.365+26*u-1.6)
   return outside(x,y,4.2+1.9*sin(PI*u))
  }
  strip(trim,d?8:18,seam,u=>u<.12?color('#8f7e60'):u>.85?dark:color('#464943'))
  const stand=(u,v)=>{
   const a=.57+v*(PI-.57),q=smooth((a-.6)/1.01)
   return [s*(78+21*u)*sin(a),1470+50*q-41*u,13+(96-29*q+19*u)*cos(a),[[neck,.49],[spine,.51]]]
  }
  const cord=(u,v)=>color('#432f28').multiplyScalar(.77+.27*sin(PI*u)+.074*sin(118*u))
  trim.panel(d?4:10,[18,10,6,4][d],stand,cord,(u,v)=>[u*.13,v*.81])
  const wing=(u,v)=>{
   const y=1453+34*u-(105-13*u)*v
   const x=s*(51+34*u+(1+42*u)*v+9*sin(PI*v))
   const q=outside(x,min(y,1434),6.2+10*sin(PI*v)+5*u)
   const root=stand(0,.348*u),t=smooth(1-1.95*v)
   for(let i=0;i<3;i++)q[i]+=(root[i]-q[i])*t
   q[3]=mixed([[{skin:root[3]},t],[{skin:q[3]},1-t]])
   return q
  }
  trim.panel([14,7,5,3][d],[14,8,6,4][d],wing,cord,(u,v)=>[u*.21,v*.32])
  if(d<2)for(const edge of [0,1])trim.panel(1,11,(u,v)=>{
   const p=wing(.047+.91*edge+.012*u,v);p[2]+=1;return p
  },color('#785f4c'))
  const limb=s<0?'Right':'Left',arm=bone(limb+'ForeArm'),hand=bone(limb+'Hand')
  const end=pivot(actor.skeleton,limb+'Hand').multiplyScalar(1000)
  const axis=end.clone().sub(pivot(actor.skeleton,limb+'ForeArm').multiplyScalar(1000)).normalize()
  const out=new T.Vector3(-s*axis.y,s*axis.x,0).normalize(),toward=axis.clone().cross(out).multiplyScalar(s)
  const rolled=(u,v,offset=0)=>{
   const a=tau*u,t=-54+54*v+2*sin(2*a)
   const r=44+3*sin(PI*v)+1.2*sin(3*a+v)+offset
   const point=end.clone().addScaledVector(axis,t).addScaledVector(out,r*cos(a)).addScaledVector(toward,r*sin(a))
   const w=.27*smooth(v)
   return [...point.toArray(),[[arm,1-w],[hand,w]]]
  }
  const k=[24,14,9,7][d]
  trim.panel(k,d?3:7,rolled,(u,v)=>color('#373933').multiplyScalar(.65+.4*sin(PI*v)**.47),(u,v)=>[u,v*.168])
  trim.panel(k,1,(u,v)=>rolled(u,1,-28*v),dark)
  if(d<2){
   // Follow the shoulder in three dimensions. The two rows of pale
   // thread sit on the fold rather than running across the opening.
   const topstitch=(u,v)=>{
    const a=-.72+v*(PI+1.58),x=168+11*sin(a)+5.7*u
    return shoulder(s*x,1333,8,0,sin(a),cos(a),.84+.86*sin(PI*u))
   }
   const twill=u=>color(u<.19||u>.81?'#242721':'#4a4b41')
   trim.panel(d?2:5,d?17:36,topstitch,twill,(u,v)=>[u*.024,v*1.35])
   trim.panel(d?2:5,d?6:14,(u,v)=>{
    const x=88+90*v,a=.74+.058*u-.13*v
    return shoulder(s*x,1333,8,0,sin(a),cos(a),1.04+.61*sin(PI*u))
   },twill,(u,v)=>[u*.024,v*.4])
  }
  const opening=(u,v)=>outside(s*(85+60*v+16*(u-.5)),962+121*v-6*u,5+1.8*sin(PI*u))
  strip(trim,[12,6,4,3][d],opening,u=>u<.18||u>.9?dark:trimColor)
  const sideProbe=project(pants.geometry,'y',p=>s*p.x>101)
  for(const flap of [false,true]){
   const k=[11,7,4,3][d]
   cargo.panel(k,flap?max(2,k/2|0):k,(u,v)=>{
    const a=abs(2*u-1),y=(flap?764-(47-10*a*a)*v:757-(168-12*a**5)*v)+6*u+3*s
    const z=24+132*(u-.5)-.044*(790-y)+2.8*sin(PI*v)
    const bellow=11+4*sin(14*u+.7*v)+5*ridge(u-.5,.085)
    const h=flap?3+sin(PI*u)**.41*(6+15*sin(v*1.67)):2+sin(PI*v)**.39*sin(PI*u)**.37*bellow
    return sideProbe(s*102,y,z,s,0,0,h)
   },(u,v)=>color('#cdc5b0').multiplyScalar((flap?1.12:1)*(.73+.32*sin(PI*u)**.35)*(flap?.89+.28*sin(PI*v):
    1-.34*bell((v-.24)/.052)-.23*bell((u-.4)/.052)+.19*bell((u-.53)/.06))),
    (u,v)=>[u*.39,flap?.14*v:.51*v])
  }
  if(d<2)strip(cargo,d?26:56,(u,v)=>sideProbe(s*110,92+758*v,22+4*u,s,0,0,2.4),color('#a69780'))
 }

 // Chest zip and the workshop's two nested chevrons.
 strip(trim,d?5:12,(u,v)=>outside(51+95*v,1267+16*u-3*v,5+1.6*sin(PI*u)),u=>u<.1||u>.9?dark:trimColor)
 strip(trim,d?5:12,(u,v)=>outside(51+95*v,1273+3*u-3*v,7.7),color('#181714'))
 strip(trim,3,(u,v)=>outside(135+5*u-4*v,1273-23*v,9),brass)
 stud(trim,outside(135,1272,8),4.6,brass)
 strip(trim,3,(u,v)=>outside(4+7*u+4*v,1264-29*v,10),brass)
 stud(trim,outside(6,1257,9),5.2,brass)
 trim.panel(d?2:5,d?2:5,(u,v)=>outside(77+35*u,1202+35*v,5.4),color('#c6bfad'))
 for(const s of [-1,1])for(let i=0;i<2;i++)trim.panel(2,1,(u,v)=>outside(94.5+12*u*s,1216-7*u+6*v+9*i,7),color(i?'#a56430':'#4a433a'))
 // An unfinished horizontal rip with pale strands on the right knee.
 if(d<2){
  const leg=project(pants.geometry,'y',p=>p.x< -80&&p.z>38)
  const rip=(u,v,h=3)=>{
   const x=-166+62*u,y=532+5*sin(6*u)+1.4*cos(32*u)+(2*v-1)*(7*sin(PI*u)+.62)
   return leg(x,y,0,0,0,1,h)
  }
  cargo.panel(15,4,rip,(u,v)=>color(v<.2||v>.81?'#e7e0cc':'#948774'))
  for(let i=0;i<13;i++)cargo.panel(1,3,(u,v)=>{
   const q=rip(.035+.073*i+.018*u,.9,5)
   q[1]-=v*(6+5.3*sin(16*i)+8*(i%3===0));q[2]+=3*v
   return q
  },color('#ece3cc'))
 }
 for(const group of [trim,shirtTrim,cargo])weave(group.finish().material,'#ffffff',d,true)
}
