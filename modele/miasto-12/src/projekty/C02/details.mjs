import * as T from 'three'
import {form,mixed,project,weave,smooth,color} from '../D15/cloth.mjs'
import {pivot} from '../../sculpt.mjs'
const {abs,sin,cos,min,PI}=Math,tau=PI*2
export function details(actor,jacket,shirt,pants,skin,opening){
 const d=actor.detail
 const trim=form(actor,'C02_Obszycie','Skóra • patki i zamek')
 const knit=form(actor,'C02_Brzeg','Dzianina • lamówka')
 const denim=form(actor,'C02_Szwy','Jeans • szwy')
 const shoulder=project(jacket.geometry,'x',p=>p.y>1198&&abs(p.x)<241)
 const probe=project(jacket.geometry,'y',p=>abs(p.x)<217&&p.z>24)
 const outside=(x,y,h=0)=>probe(x,y,0,0,0,1,h)
 const bone=k=>actor.skeleton.bones.findIndex(b=>b.name===k)
 const neck=bone('Neck'),spine=bone('Spine2')
 const bonePair=w=>[[neck,w],[spine,1-w]]
 const dark=color('#221815'),leather=color('#412e24'),wax=color('#826550'),steel=color('#bbac94')
 const stud=([x,y,z,bind],r,tint)=>{
  trim.panel([12,8,6,5][d],d?1:3,(u,v)=>{
   const q=r*(1-v)
   return [x+q*cos(tau*u),y+q*sin(tau*u),z+1.6+1.4*sin(PI*v),bind]
  },(u,v)=>tint.clone().multiplyScalar(.61+.45*sin(PI*v*.72)))
 }
 // Concentric jersey ribbing, with a slim off-white undershirt edge.
 const band=(u,v)=>{
  const a=tau*u,f=cos(a),t=1-v,back=smooth(-f)
  return [(67+16*t)*sin(a),1547-35*f-17*t+2*sin(2*a)-26*back,
   14+(79+11*t-17*back)*f+3*t,bonePair(.43+.12*v)]
 }
 knit.panel([52,32,20,14][d],d?3:7,band,(u,v)=>color(v>.76?'#ebe4d9':'#8c877f').multiplyScalar(.86+.16*sin(PI*v)),(u,v)=>[u*1.6,v*.11])
 knit.finish({roughness:.88})
 for(const s of [-1,1]){
  const tab=(u,v,h=0)=>{
   const y=948+546*v,x=s*(opening(y)+21*u-2.8)
   return outside(x,y,5+1.6*sin(PI*u)+h)
  }
  trim.panel(d?3:7,[44,24,14,9][d],tab,u=>u<.1||u>.9?dark:leather,(u,v)=>[u*.083,v*1.56])
  trim.panel(1,[42,20,12,8][d],(u,v)=>tab(.081*u,v,1.8),color('#958472'))
  if(!d){
   for(let i=0;i<82;i++)trim.panel(1,1,(u,v)=>tab(.18*u,(i+.47*v)/82,2.4),color('#bda887'))
   trim.panel(1,42,(u,v)=>tab(.82+.037*u,v,1.4),wax)
  }
  // The pointed wing and standing collar share the same neckline.
  const stand=(u,v)=>{
   const a=.87+v*(PI-.87),q=smooth((a-.68)/1.01)
   return [s*(79+18*u)*sin(a),1530+44*q-42*u,11+(104-30*q+16*u)*cos(a),bonePair(.47)]
  }
  trim.panel(d?3:6,[18,11,7,5][d],stand,u=>leather.clone().multiplyScalar(.72+.4*sin(PI*u)),(u,v)=>[u*.13,v*.8])
  const wing=(u,v,h=0)=>{
   const x=s*(59+36*u+(2+32*u)*v+3*sin(PI*v))
   const q=outside(x,min(1492,1520+23*u-(54+48*u)*v),9.2+11*sin(PI*v)+4*u)
   const root=stand(0,.335*u),t=smooth(1-1.42*v)
   for(let i=0;i<3;i++)q[i]+=(root[i]-q[i])*t
   q[2]+=h;q[3]=mixed([[{skin:root[3]},t],[{skin:q[3]},1-t]])
   return q
  }
  trim.panel([9,6,4,3][d],[14,9,6,4][d],wing,(u,v)=>color('#49362c').multiplyScalar(.54+.83*sin(PI*u)**.38+.09*sin(18*v+4*u)),(u,v)=>[u*.22,v*.28])
  trim.panel(d?4:9,2,(u,v)=>wing(u,1,-v*7),dark)
  if(d<2){
   for(const edge of [0,1])trim.panel(1,12,(u,v)=>wing(.063+.87*edge+.022*u,v,1.2),wax)
   trim.panel(8,1,(u,v)=>wing(u,.94+.022*v,1.5),wax)
  }
  const limb=s<0?'Right':'Left',arm=bone(limb+'ForeArm'),hand=bone(limb+'Hand')
  const end=pivot(actor.skeleton,limb+'Hand').multiplyScalar(1000)
  const axis=end.clone().sub(pivot(actor.skeleton,limb+'ForeArm').multiplyScalar(1000)).normalize()
  const out=new T.Vector3(-s*axis.y,s*axis.x,0).normalize(),toward=axis.clone().cross(out).multiplyScalar(s)
  const rolled=(u,v,offset=0)=>{
   const a=tau*u,t=-71+69*v+2*sin(2*a)
   const r=[48,44,43,43][d]+4*sin(PI*v)+1.2*sin(3*a+v)+offset
   const point=end.clone().addScaledVector(axis,t).addScaledVector(out,r*cos(a)).addScaledVector(toward,r*sin(a))
   const w=.27*smooth(v)
   return [...point.toArray(),[[arm,1-w],[hand,w]]]
  }
  const k=[24,14,9,7][d]
  trim.panel(k,d?3:7,rolled,(u,v)=>color('#39281f').multiplyScalar(.65+.4*sin(PI*v)**.47),(u,v)=>[u,v*.168])
  trim.panel(k,1,(u,v)=>rolled(u,1,-28*v),dark)
  if(d<2){
   // Follow the shoulder in three dimensions. The two rows of pale
   // thread sit on the fold rather than running across the opening.
   const topstitch=(u,v)=>{
    const a=-.72+v*(PI+1.58),x=169+13*sin(a)+5.7*u
    return shoulder(s*x,1398,8,0,sin(a),cos(a),.84+.86*sin(PI*u))
   }
   const twill=u=>color(u<.19||u>.81?'#241b18':'#6e5442')
   trim.panel(d?2:5,d?17:36,topstitch,twill,(u,v)=>[u*.024,v*1.35])
   trim.panel(d?2:5,d?6:14,(u,v)=>{
    const x=88+90*v,a=.74+.058*u-.13*v
    return shoulder(s*x,1398,8,0,sin(a),cos(a),1.04+.61*sin(PI*u))
   },twill,(u,v)=>[u*.024,v*.4])
  }

  const dart=(u,v)=>outside(s*(105+49*v+13*u),1038+132*v-7*u,4.2+1.9*sin(PI*u))
  trim.panel(d?2:5,d?6:14,dart,u=>u>.8||u<.2?dark:leather)
  if(d<2){
   const side=project(pants.geometry,'y',q=>q.x*s>91)
   denim.panel(3,d?32:63,(u,v)=>side(s*118,97+877*v,4+12*u,s,0,0,1.9),
    u=>color(u<.23||u>.79?'#555963':'#222935'))
  }
 }
 if(d<2)denim.finish({roughness:.92})
 stud(outside(78,1444,9),6.2,steel)
 // One box-pleated chest pocket with a rounded overhanging flap.
 for(const flap of [false,true]){
  const patch=(u,v,h=0)=>{
   const x=81+85*u-2.2*v,y=1368+12*u-v*((flap?46:146)-9*abs(2*u-1)**6)
   const pull=(flap?10+10*sin(PI*v*.58):3.6+5.9*sin(PI*v)**.47*sin(PI*u)**.36)+2.3*d
   return outside(x,y,pull+h)
  }
  trim.panel([13,8,4,3][d],[12,7,4,3][d],patch,(u,v)=>color(flap?'#4b382c':'#3e2d24')
   .multiplyScalar(.6+.51*sin(PI*u)**.38+.12*sin(14*u+1.6*v)),(u,v)=>[.41*u,.39*v])
  if(d<2){
   for(const x of [.053,.94])trim.panel(1,12,(u,v)=>patch(x+u*.012,v,1.33),wax)
   trim.panel(12,1,(u,v)=>patch(u,.936+v*.019,1.41),wax)
  }
 }
 const mat=trim.finish({roughness:.47}).material
 weave(mat,'#ffffff',d)
 mat.roughness=.515
}
