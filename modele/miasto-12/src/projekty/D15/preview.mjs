import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {headwear} from './gear.mjs'
import {portrait} from './portrait.mjs'
import {form,mixed,project,metricUV,weave,sat,smooth,bell,ridge,color} from './cloth.mjs'
import {pivot} from '../../sculpt.mjs'

const source={id:'D15',label:'Kaj',group:'Rower',base:'m',key:'m-probado',age:41,height:177,
 photo:'P04/15',top:'shirt',bottom:'shorts',hair:'tail',shade:'#36241b',tc:'#333232',bc:'#655d46',
 extras:'cap:teal,shades,bike:gravel,sock:white',print:''}

export const settings={
 source:'D15',base:'m',head:'D15',face:'D15',blend:0,seed:215,height:177,age:.62,
 style:'pony',hairColor:'#422b1e',volume:-.23,hairLength:-.47,beard:'none',brow:'low',
 browWeight:.35,browDensity:.38,browColor:'#241811',glasses:'none',skin:'#e6c6af',iris:'#64583f',stylize:.015,
 build:-.18,shoulders:-.17,arms:-.17,waist:-.14,belly:-.18,bodyFat:-.23,
 definition:.52,fitness:.36,upperMuscle:.08,legMuscle:.24,calves:.08,thighs:-.16,
 width:-.02,length:.22,chin:.23,chinDepth:.21,jaw:.42,cheeks:-.34,eyes:-.20,brows:-.29,
 lids:.32,nose:.23,noseWidth:.14,noseTip:.14,bridge:.28,mouth:.22,corners:.27,lips:-.16,
 stubble:.57,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'D15-daleko.glb':'D15.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  dress(actor)
  headwear(actor)
  portrait(actor)
  actor.sample(0)
  actor.root.name='D15_Kaj'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
const {abs,sin,cos,min,max,exp,PI}=Math,tau=2*PI
// Cut two V openings into the actual front. The top and bottom V only
// affect the front panel. Uncut vertices, texture coordinates and skin survive.
function cut(g){
 const {position:p,skinIndex:si,skinWeight:sw}=g.attributes,ix=g.index.array
 const made=[],out=[],all=Array.from({length:p.count},(_,i)=>({i,x:p.getX(i)*1000,y:p.getY(i)*1000,z:p.getZ(i)*1000}))
 function skin(v){return v.skin??=Array.from({length:4},(_,j)=>[si.getComponent(v.i,j),sw.getComponent(v.i,j)])}
 const split=(poly,distance)=>{
  const keep=[]
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],A=distance(a),B=distance(b)
   if(A>=0)keep.push(a)
   if(A*B>=0)continue
   const t=A/(A-B)
   skin(a);skin(b)
   const v={i:p.count+made.length,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,
    skin:mixed([[a,1-t],[b,t]]),a:a.i,b:b.i,t}
   keep.push(v);made.push(v)
  }
  return keep
 }
 const half=v=>max((v.y-1245)*.257,(990-v.y)*.44)
 for(let i=0;i<ix.length;i+=3){
  const a=all[ix[i]],b=all[ix[i+1]],c=all[ix[i+2]]
  if(max(abs(a.x),abs(b.x),abs(c.x))>272){
   const poly=split([a,b,c],v=>-24-(abs(v.x)-370)*.662+(v.y-1223)*.749)
   for(let j=2;j<poly.length;j++)out.push(poly[0].i,poly[j-1].i,poly[j].i)
   continue
  }
  if(a.z+b.z+c.z<116||[1,-1].some(s=>s*a.x>=half(a)&&s*b.x>=half(b)&&s*c.x>=half(c))){
   out.push(a.i,b.i,c.i);continue
  }
  for(const s of [-1,1]){
   let poly=split([a,b,c],v=>s*v.x)
   poly=split(poly,v=>s*v.x-(v.y-1245)*.257)
   poly=split(poly,v=>s*v.x-(990-v.y)*.44)
   for(let j=2;j<poly.length;j++)out.push(poly[0].i,poly[j-1].i,poly[j].i)
  }
 }
 for(const [k,a] of Object.entries(g.attributes)){
  const attr=new T.BufferAttribute(new a.array.constructor((p.count+made.length)*a.itemSize),a.itemSize,a.normalized)
  attr.array.set(a.array)
  for(const v of made)for(let j=0;j<a.itemSize;j++){
   const val=k==='skinIndex'?v.skin[j]?.[0]||0:k==='skinWeight'?v.skin[j]?.[1]||0:
    attr.getComponent(v.a,j)*(1-v.t)+attr.getComponent(v.b,j)*v.t
   attr.setComponent(v.i,j,val)
  }
  g.setAttribute(k,attr)
 }
 g.setIndex(out)
 return (out.length-ix.length)/3
}
function dress(actor){
 let skin,shirt,pants
 const old=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(/^(Akcesoria_[123]$|Przeszycia_nogawek_|Wykończenie_)/.test(m.name))old.push(m)
  if(m.material.name==='Cera')skin=m
  if(m.material.name==='Góra • shirt')shirt=m
  if(m.material.name==='Dół • shorts')pants=m
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
 const d=actor.detail
 for(const m of [shirt,pants]){
  const g=m.geometry,{position:p,color:c}=g.attributes
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,a=abs(x),s=Math.sign(x)
   let X=x,Y=y,Z=z,tone=.96
   if(m===shirt){
    const t=smooth((257-a)/73)
    const sag=2.8*sin(x*.047+y*.008)+2.4*sin(.069*x-y*.011)
    const folds=5*ridge(y-1100+s*12-.39*a,18)+4.8*ridge(y-1027+.23*a+s*8,15)+3.6*ridge(y-1015-.22*a-s*11,14)
    const slack=(sag+folds)*smooth((1310-y)/161)*(.45+.55*smooth((y-957)/109))
    const extra=t*(.142*bell((y-1132)/114)+.036*bell((y-1201)/85)-.025*bell((y-986)/71))
    X=x*(1+extra)+s*(slack*t*smooth((a-58)/120))
    X-=s*smooth((a-137)/50)*smooth((1090-y)/106)*max(0,abs(X)-177)*.69
    Z=22+(z-22)*(1+.49*extra)+Math.sign(z-22)*t*(slack+4*bell((y-960)/97))
    Y+=t*smooth((1020-y)/101)*(8+5*smooth(a/160)+sag)
    const depth=(a-370)*.662-(y-1223)*.749
    const lat=(a-370)*.749+(y-1223)*.662
    const sleeve=smooth((a-209)/68)
    const bunch=(6*ridge(depth+55+.38*(z-19),14)+5*ridge(depth+104-.33*lat+s*7,16)+4*ridge(depth+152+.27*(z-19),18))*sleeve
    const relax=bell((depth+211)/92)*smooth((a-159)/104)
    Y-=14*relax
    X-=s*7*relax
    const k=(bunch+2.6*sleeve)*.016-.07*relax
    X+=s*lat*k*.749;Y+=lat*k*.662;Z+=(z-19)*k
    tone+=.022*slack*t+.028*bunch
   }else{
    const lat=a-129
    const h=smooth((837-y)/141)
    const fold=5*ridge(y-811+.31*lat+s*8,16)+3.8*ridge(y-767-.24*lat,17)+4*ridge(y-918+.38*a+9*s,22)
    Y+=h*(d?62:21)+h*(s*2-.044*lat)
    X+=s*(fold*.44-.042*h*lat+9*smooth((109-a)/78)*smooth((812-y)/102))
    Z+=fold*Math.sign(z-25)
    tone+=.033*fold-.12*smooth((y-866)/85)
   }
   p.setXYZ(i,X*.001,Y*.001,Z*.001)
   if(c){const k=sat((.65+.35*c.getX(i))*tone);c.setXYZ(i,k,k,k)}
  }
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  weave(m.material,m===shirt?'#383c40':'#7b705a',d,m===pants)
  m.material.vertexColors=!!c
 }
 const a=skin.geometry.attributes.position
 if(d){
  for(let i=0;i<a.count;i++){
   const y=a.getY(i)
   if(y>.532&&y<.744)a.setY(i,y+.057*smooth((y-.532)/.126))
  }
 }
 const front=project(shirt.geometry,'y',p=>abs(p.x)<183&&p.z>0)
 const at=(x,y,h=0)=>front(x,y,0,0,0,1,h)
 details(actor,at,skin,pants)
 actor.diagnostics.triangles+=cut(shirt.geometry)
 metricUV(shirt.geometry);metricUV(pants.geometry)
}
function details(actor,front,skin,pants){
 const d=actor.detail,coarse=d>1
 const trim=form(actor,'D15_Listwa','Len • listwa i podwinięcia')
 const patch=form(actor,'D15_Szorty','Twill • nogawki i kieszenie')
 const parts=form(actor,'D15_Guziki','Zapięcia • oksydowane')
 const flesh=form(actor,'D15_Dekolt','Skóra • dekolt')
 const bone=n=>actor.skeleton.bones.findIndex(b=>b.name===n)
 const button=([x,y,z,bind],r=5.1)=>{
  parts.panel([14,9,7,5][d],coarse?1:3,(u,v)=>{
   const q=r*(1-v)
   return [x+q*cos(tau*u),y+q*sin(tau*u),z+1.6+1.4*sin(v*PI),bind]
  },(u,v)=>color(v===0?'#222324':v>.5?'#414345':'#86827a'))
 }
 const a=skin.geometry.attributes
 const p=a.position
 let neck=0,best=Infinity,wrist=0,dist=Infinity
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const q=abs(x)+abs(y-1.46)+abs(z-.077),w=abs(x-.5)+abs(y-1.122)+abs(z-.163)
  if(q<best){best=q;neck=i}
  if(w<dist){dist=w;wrist=i}
 }
 const uv=(i,u,v)=>[a.uv.getX(i)+.004*(u-.5),a.uv.getY(i)+.008*(v-.5)]
 // Continue the neck's actual edge loop down to the opening. Normals,
 // texture coordinates and joint weights are shared exactly at that edge.
 const spine=bone('Spine2'),throat=bone('Neck')
 const ix=skin.geometry.index.array,border=new Set()
 for(let j=0;j<ix.length;j+=3)for(let k=0;k<3;k++){
  const i=ix[j+k],l=ix[j+(k+1)%3]
  if(min(p.getY(i),p.getY(l))>1.49||max(p.getY(i),p.getY(l))<1.44)continue
  const pair=min(i,l)*p.count+max(i,l)
  if(border.has(pair))border.delete(pair)
  else border.add(pair)
 }
 const neckline=[...new Set([...border].flatMap(k=>[Math.floor(k/p.count),k%p.count]))]
  .filter(i=>abs(p.getX(i))<.089&&p.getZ(i)>.03&&p.getY(i)>1.435&&p.getY(i)<1.487)
  .sort((i,j)=>p.getX(i)-p.getX(j))
 const edge=neckline.length>1?neckline:[neck,neck]
 const top=u=>edge[Math.round(u*(edge.length-1))],rows=d?10:17
 flesh.panel(edge.length-1,rows,(u,v)=>{
  const i=top(u),t=1-v
  const x=p.getX(i)*1000*(1+t*.28),y=1212*t+p.getY(i)*1000*v
  const origin={skin:Array.from({length:4},(_,j)=>[a.skinIndex.getComponent(i,j),a.skinWeight.getComponent(i,j)])}
  const q=front(x,y,-14)
  const blend=smooth((y-1328)/161)
  const h=bell((x-42)/24)+bell((x+42)/24)
  const z=v===1?p.getZ(i)*1000:(1-blend)*(q[2]-5*bell(x/16))+blend*(p.getZ(i)*1000+17*t)+
   2.7*h*bell((y-1418+.2*abs(x))/9)
  return [x,y,z,mixed([[{skin:q[3]},1-v*v],[origin,v*v]])]
 },(u,v)=>1-.47*(1-v)-.19*abs(u*2-1)*sin(PI*v)**.47,
  (u,v)=>[a.uv.getX(top(u)),a.uv.getY(top(u))-.011*(1-v)])
 const band=(n,fn,fade=.93)=>{
  trim.panel(coarse?2:4,n,fn,u=>fade*(.75+.32*sin(u*PI)),(u,v)=>[u*.16,v*.67])
 }
 band([27,15,8,6][d],(u,v)=>front(29*(u-.5),986+261*v,4+1.3*sin(PI*u)))
 for(const y of [1004,1082,1160,1238])button(front(0,y,5.4))

 for(const s of [-1,1]){
  const leg=project(pants.geometry,'y',p=>p.y<993&&s*p.x>4)
  const tab=(u,v)=>{
   const y=1239+228*v
   const taper=smooth((v-.78)/.22)
   return front(s*((y-1245)*.257+u*(26-7*taper)-2.6+3*taper),y,3.8+1.4*sin(PI*u)-3.5*taper)
  }
  band([23,13,7,4][d],tab)
  band(5,(u,v)=>front(s*((990-(939+52*v))*.44+u*25-2),939+52*v,4))
  if(s<0)for(const y of [.29,.602])button(tab(.53,y))
  const stand=(u,v)=>{
   const a=.813+v*(PI-.813),q=smooth((a-.77)/.84),back=smooth((a-1.65)/1.22)
   const w=.49+.17*q-.11*back
   return [s*(79+12*u)*sin(a),1492+54*q-6*back-35*u,13+(101-43*back+13*u)*cos(a),[[throat,w],[spine,1-w]]]
  }
  trim.panel(d?2:4,[16,9,6,4][d],stand,u=>.71+.28*sin(PI*u))
  const lapel=(u,v)=>{
   const x=s*(57+37*u+(19+17*u)*v)
   const y=1488+30*u-(99-42*u)*v
   const pt=front(x,y,4.1+4.4*sin(PI*v)+3.6*(1-u)*bell((v-.34)/.26))
   const root=stand(0,.27*u),t=smooth(1-2*v)
   for(let i=0;i<3;i++)pt[i]+=(root[i]-pt[i])*t
   pt[3]=mixed([[{skin:pt[3]},1-t],[{skin:root[3]},t]])
   return pt
  }
  band(d?6:11,lapel,1.14)
  const limb=s<0?'Right':'Left'
  const elbow=pivot(actor.skeleton,limb+'ForeArm').multiplyScalar(1000)
  const upper=elbow.clone().sub(pivot(actor.skeleton,limb+'Arm').multiplyScalar(1000)).normalize()
  const fore=pivot(actor.skeleton,limb+'Hand').multiplyScalar(1000).sub(elbow).normalize()
  const joint=bone(limb+'ForeArm'),arm=bone(limb+'Arm')
  function cuff(theta,t,r){
   const f=.24*smooth((t+43)/49)
   const x=elbow.x+upper.x*t+s*r*.749*cos(theta)
   const y=elbow.y+upper.y*t+r*.662*cos(theta)
   return [x,y,elbow.z+r*sin(theta),[[joint,f],[arm,1-f]]]
  }
  const n=[36,19,12,9][d]
  const rolled=(u,v)=>{
   const a=u*tau,t=-86+v*75+4.9*sin(3*a+1.6*v)+2.4*sin(6*a)
   const r=61+7.6*sin(PI*v)**.47+3.2*sin(3*a-.64)+3*sin(6*a+1.3*v)+3.8*sin(10*v+1.54*sin(a))
   return cuff(a,t,r)
  }
  trim.panel(n,[12,7,5,4][d],rolled,(u,v)=>.92+.19*sin(10*v+1.54*sin(tau*u)))
  for(const edge of [0,1])trim.panel(n,1,(u,v)=>{
   const p=rolled(u,edge),q=cuff(u*tau,edge?-20:-73,36)
   return [p[0]+(q[0]-p[0])*v,p[1]+(q[1]-p[1])*v,p[2]+(q[2]-p[2])*v,p[3]]
  },.53)
  trim.panel(d?2:4,d?4:8,(u,v)=>cuff(1.19+(u-.5)*.47,-119+v*66,67+7*v),u=>.91+.18*sin(PI*u))
  button(cuff(1.19,-105,70))
  button(cuff(1.19,-65,74))
  if(d){
   const out=new T.Vector3(-s*fore.y,s*fore.x,0).normalize(),toward=fore.clone().cross(out).multiplyScalar(s)
   flesh.panel([0,13,10,8][d],d===1?10:7,(u,v)=>{
    const a=tau*u,t=-54+301*v,f=smooth((t+38)/85)
    const r=39+5*bell((t-64)/55)-12*smooth((t-87)/127)-6*smooth((t-216)/30)
    const p=elbow.clone().addScaledVector(t>=0?fore:upper,t).addScaledVector(out,r*cos(a)).addScaledVector(toward,1.05*r*sin(a))
    return [...p.toArray(),[[arm,1-f],[joint,f]]]
   },(u,v)=>.79+.19*smooth(v*4),(u,v)=>uv(wrist,u,v))
  }
  const bottom=(u,v)=>{
   const theta=u*tau
   const y=694+59*v-5.7*cos(theta)+3.4*sin(3*theta+.6)+s*2
   // Start above the sloping hem so even an inner ray cannot cross
   // through the leg opening to the opposite cuff.
   const point=leg(s*128,max(708,y),23,s*sin(theta),0,cos(theta),2.7+3.2*sin(PI*v)+1.9*sin(9*v+theta*2))
   point[1]=y
   return point
  }
  patch.panel([40,24,16,12][d],d?4:9,bottom,(u,v)=>v===0?.81:1.13+.14*sin(PI*v))
  if(d<2)for(const edge of [0,1])patch.panel(d?24:40,1,(u,v)=>{
   const p=bottom(u,edge)
   p[0]-=v*s*8*sin(u*tau);p[2]-=v*8*cos(u*tau)
   return p
  },.64)
  patch.panel(d?2:3,d?8:18,(u,v)=>{
   const theta=.67+.63*v+(u-.5)*.14
   return leg(s*128,953-131*v,23,s*sin(theta),0,cos(theta),2.7+sin(PI*u))
  },u=>.72+.35*sin(PI*u))
 }
 const skinPanel=flesh.finish({color:skin.material.color,map:skin.material.map,roughness:.72})
 edge.forEach((i,j)=>skinPanel.geometry.attributes.normal.copyAt(j*(rows+1)+rows,a.normal,i))
 weave(trim.finish().material,'#3b4044',d)
 weave(patch.finish().material,'#837760',d,true)
 parts.finish({roughness:.44,metalness:.18})
}
