import {form,project,color,smooth,bell} from '../D15/cloth.mjs'
import {cuff} from '../B11/cuff.mjs'
import {pivot} from '../../sculpt.mjs'

const {sin,cos,abs,min,max,PI}=Math,tau=2*PI

// Pull back the top sleeve at the wrist and stack the flannel above it.
// The ribbed cuff belongs to the thin charcoal layer underneath.
export function gathered(a,m){
 const g=m.geometry,p=g.attributes.position
 for(const s of [-1,1]){
  const side=s<0?'Right':'Left'
  const wrist=pivot(a.skeleton,side+'Hand').multiplyScalar(1000)
  const axis=pivot(a.skeleton,side+'ForeArm').multiplyScalar(1000).sub(wrist).normalize()
  const t=wrist.clone()
  for(let i=0;i<p.count;i++){
   if(s*p.getX(i)<.282)continue
   t.fromBufferAttribute(p,i).multiplyScalar(1000).sub(wrist)
   const dist=t.dot(axis)
   if(dist>175)continue
   t.addScaledVector(axis,-dist)
   const shift=26*smooth((160-dist)/148)
   const fold=5.5*bell((dist-52)/15)-3.4*bell((dist-67)/10)+4.8*bell((dist-86)/18)
   const ease=smooth((175-dist)/115)*(.145+.05*sin(.061*t.z))
   t.multiplyScalar(1+ease+fold/51).addScaledVector(axis,dist+shift).add(wrist)
   p.setXYZ(i,t.x*.001,t.y*.001,t.z*.001)
  }
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
}

export function tailored(a,shirt){
 const d=a.detail
 const cotton=form(a,'B09_Zapięcie','Bawełna • kawa')
 const trim=form(a,'B09_Kołnierzyk','Kołnierzyk i kieszeń • flanela')
 const dark=color('#332c2c'),edge=color('#291d1a'),thread=color('#8e5335')
 const button=color('#442d24'),light=color('#d09e62')
 const hit=project(shirt.geometry,'y',p=>abs(p.x)<178&&p.z>44)
 const point=(x,y,h)=>hit(x,y,350,0,0,-1,-h)
 const n=[25,14,9,6][d]
 // The front folds out below the last button. The strip on the right
 // shows the buttonholes; the placket on the left carries the buttons.
 const split=y=>55*smooth((1039-y)/246)
 const rim=(s,v)=>[s*(9+split(820+549*v)),820+549*v]
 cotton.panel(d?4:9,d?6:15,(u,v)=>{
  const y=818+236*v
  return point((2*u-1)*(10+split(y)),y,3.8+1.4*sin(PI*u))
 },(u,v)=>dark.clone().multiplyScalar(.69+.26*sin(PI*u)+.14*sin(16*u+2*v)))
 for(const s of [-1,1]){
  trim.panel(2,n,(u,v)=>{
   const [x,y]=rim(s,v)
   return point(x+s*(u-.5)*18,y+6,7+2.3*sin(PI*u))
  },(u,v)=>.73+.26*sin(PI*u),(u,v)=>[.578+s*.047*u,.243+1.52*(1-v)])
  if(d<2)cotton.panel(1,n,(u,v)=>{
   const [x,y]=rim(s,v)
   return point(x+s*(9+1.3*u),y+6,8.5)
  },thread)
 }
 // Dark crew neck in the open V. The angled collar is a separate
 // doubled patch with a little ease along its rolled outer edge.
 cotton.panel(d?4:8,d?3:6,(u,v)=>point((u-.5)*111*(1-v),1399-56*v,8),dark)
 for(const s of [-1,1]){
  function lapel(u,v){
   const x=s*((1-u)*(58-52*v)+u*(103-54*v))
   const y=(1-u)*(1425-65*v)+u*(1405-81*v)+7*sin(u*PI)
   return point(x,y,11+14*sin(PI*u)+4*v)
  }
  trim.panel(d?5:12,d?5:10,lapel,(u,v)=>.68+.46*sin(PI*u)+.12*v,
   (u,v)=>[.62+.185*u-.12*v,.137+.222*v+.098*u])
  if(!d)cotton.panel(10,1,(u,v)=>lapel(u,1-.013*v),thread)
  const {band}=cuff(a,s)
  cotton.panel(d>1?12:d?17:37,d?2:6,(u,v)=>band(u,-4+43*v,30+5.5*v+2*sin(PI*v)),
   (u,v)=>dark.clone().multiplyScalar(.61+.23*sin(PI*v)+.07*cos(18*tau*u)))
 }
 function stud(x,y,r,z){
  const [X,Y,Z,sk]=point(x,y,z),k=d>1?6:d?9:16
  cotton.panel(k,d?1:3,(u,v)=>[X+v*r*cos(u*tau),Y+v*r*sin(u*tau),Z+1.8*(1-v*v),sk],
   (u,v)=>v>.95?edge:v>.61?thread:button)
  if(!d)for(const side of [-1,1])cotton.panel(1,1,(u,v)=>[X+side*1.5+u*.88,Y+v*1.6-.81,Z+2,sk],light)
 }
 for(let i=0;i<7;i++){
  const y=869+i*80
  stud(-split(y)-4,y,5.8,11.5)
  if(i<3&&d<2)cotton.panel(2,1,(u,v)=>point(split(y)+6+1.9*v,y+9*(u-.5),11),edge)
 }
 // Patch pocket. Match its check direction and offset it by a quarter
 // repeat, just enough to separate the folded edge from the body.
 function pocket(u,v){
  const x=45+104*u
  const y=1213-119*v-8*v*(1-(2*u-1)**2)
  return point(x,y,5.4+4.6*sin(PI*u)*(.9-.65*v))
 }
 trim.panel(d>1?5:d?7:13,d?6:13,pocket,(u,v)=>.81+.22*sin(PI*u)+.12*bell((v-.061)/.044),
  (u,v)=>[.733+.294*u,.687+.347*v])
 if(d<2){
  cotton.panel(11,1,(u,v)=>pocket(u,.08+.018*v),thread)
  // Tiny embroidered amber mountain against a dark rectangular tab.
  cotton.panel(2,2,(u,v)=>point(129+15*u,1184-12*v,12),edge)
  for(const s of [-1,1])cotton.panel(2,1,(u,v)=>point(136+s*(4*u+1.45*v),1181-5*u,13),light)
 }
 cotton.finish({roughness:.89})
 return trim.finish()
}
