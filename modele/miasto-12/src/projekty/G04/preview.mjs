import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {pivot} from '../../sculpt.mjs'
import {form,mixed,project,metricUV,weave,sat,smooth,bell,ridge,color} from '../D15/cloth.mjs'
import {fabric,garmentUV} from './knit.mjs'
import {portrait} from './portrait.mjs'
import {prepareLining} from './layers.mjs'
const source={id:'G04',label:'Roch',group:'Miasto',base:'m',key:'m-probagd',age:77,height:166,
 photo:'P05/01',top:'knit',bottom:'regular',hair:'long',shade:'#aaa39c',tc:'#655f59',bc:'#554b3c',
 extras:'beard,bucket:sand',print:'Zygzak'}
export const settings={
 source:'G04',base:'m',head:'G04',face:'G04',blend:0,seed:704,height:166,age:.987,
 style:'shag',hairColor:'#655649',hairLength:.38,volume:-.23,roots:.31,beard:'none',
 brow:'bold',browArch:.27,browWeight:.36,browDensity:.45,browColor:'#928b81',glasses:'none',
 skin:'#deccbd',iris:'#656f56',stylize:.009,build:-.17,shoulders:-.24,legs:.04,arms:-.14,
 waist:-.18,belly:.25,bodyFat:-.19,definition:.09,fitness:.05,upperMuscle:-.15,legMuscle:-.14,thighs:-.16,
 width:.14,length:.24,chin:.27,chinDepth:.26,jaw:.37,cheeks:-.36,eyes:-.19,brows:-.82,lids:.35,
 nose:.46,noseWidth:.25,noseTip:.32,bridge:.33,mouth:.22,corners:-.23,lips:-.27,stubble:.16,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'G04-daleko.glb':'G04.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})

  dress(actor)
  prepareLining(actor)
  portrait(actor)
  actor.sample(0)
  actor.root.name='G04_Roch'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}

const {abs,sin,cos,min,max,exp,PI}=Math,tau=PI*2
function cut(g,base,k){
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
 const half=v=>(v.y-base)*k
 for(let i=0;i<ix.length;i+=3){
  const a=all[ix[i]],b=all[ix[i+1]],c=all[ix[i+2]]
  if(a.z+b.z+c.z<116||[1,-1].some(s=>s*a.x>=half(a)&&s*b.x>=half(b)&&s*c.x>=half(c))){
   out.push(a.i,b.i,c.i);continue
  }
  for(const s of [-1,1]){
   let poly=split([a,b,c],v=>s*v.x)
   poly=split(poly,v=>s*v.x-(v.y-base)*k)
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
function shape(mesh,kind,d){
 const g=mesh.geometry,{position:p}=g.attributes
 const col=new Float32Array(p.count*3)
 const shirt=kind==='shirt',knit=kind==='knit'
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,s=Math.sign(x),a=abs(x)
  let X=x,Y=y,Z=z,tone=.97
  if(knit||shirt){
   const torso=smooth((274-a)/71),low=smooth((1142-y)/202)
   const slack=(4.5*sin(x*.047-y*.005)+3.6*sin(.073*x+y*.006))*bell((y-1029)/146)
   const folds=6*ridge(y-1081+s*8-.36*a,18)+5.7*ridge(y-979+.16*a+s*12,18)+5*ridge(y-950-.24*a,17)
   const ripple=(slack+folds)*smooth((1312-y)/171)*torso*(shirt?.64:1)
   const taper=torso*(shirt?-.071-.022*low+.063*smooth((1000-y)/91):-.024-.058*low)
   X=x*(1+taper)+s*ripple*.65*smooth((a-35)/124)
   Z=26+(z-26)*(1+taper*1.14)+Math.sign(z-26)*ripple
   if(shirt)Z+=Math.sign(z-26)*torso*smooth((1014-y)/102)*13
   Y+=smooth((1019-y)/131)*torso*((shirt?31:2)+7*sin(x*.028)+s*6)
   const axial=(a-338)*.511-(y-1155)*.484+(z-21)*.710
   const sleeve=smooth((a-204)/89),turn=smooth((axial-100)/119)
   const bunch=6.7*ridge(axial-91+.31*(y-1152),13)+6*ridge(axial-16+.21*(z-21)+s*9,13)
    +6.8*ridge(axial+27-.39*(z-21),16)+5*ridge(axial+69-.31*(y-1170),18)
   const k=sleeve*(shirt?-.097+.013*bunch:.057+.022*bunch+.082*turn)
   const pull=turn*sleeve*(knit?37:11)
   X+=s*((a-338-.511*axial)*k-.511*pull)
   Y+=(y-1155+.484*axial)*k+.484*pull
   Z+=(z-21-.710*axial)*k-.710*pull
   tone+=ripple*.014+.022*bunch*sleeve-.12*smooth((axial-140)/54)*sleeve
  }else{
   const center=147+(498-y)*.06,lat=a-center
   const fold=7*ridge(y-495-s*16+.29*lat,17)+4*ridge(y-443-.35*lat+7*s,19)
    +6.2*ridge(y-136+.41*lat-12*s,14)+4*ridge(y-174-.31*lat,19)
    +4*ridge(y-762+.47*a+14*s,17)+5*ridge(y-710-.21*a,22)
   const taper=smooth((889-y)/233)
   X=x+s*(-.128*lat*taper+fold*.36*smooth((lat+60)/118))
   Z=24+(z-24)*(1-.123*taper)+fold*Math.sign(z-24)
   tone+=.032*fold-.21*smooth((y-810)/119)
  }
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  col.fill(sat(tone),3*i,3*i+3)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 mesh.material.side=T.DoubleSide;mesh.material.vertexColors=true
}
function dress(actor){
 const rig=actor.rig,d=actor.detail,old=[]
 let knit,body,pants
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(/^(Akcesoria_|Przeszycia_nogawek_|Pasmanteria_i_zapięcia_)/.test(m.name))old.push(m)
  if(m.material.name==='Góra • knit')knit=m
  if(m.material.name==='Dół • regular')pants=m
  if(m.material.name==='Cera')body=m
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
 const shirt=knit.clone(false)
 shirt.name='G04_Koszula';shirt.geometry=knit.geometry.clone()
 shirt.material=new T.MeshStandardMaterial({name:'Koszula • flanela',vertexColors:true,side:T.DoubleSide,roughness:.89})
 shirt.bind(actor.skeleton,knit.bindMatrix)
 knit.parent.add(shirt)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=shirt.geometry.index.count/3
 knit.name='G04_Sweter'
 const sweaterMap=fabric(d,true),shirtMap=fabric(d,false)
 for(const [m,kind,map] of [[knit,'knit',sweaterMap],[shirt,'shirt',shirtMap],[pants,'pants',null]]){
  shape(m,kind,d)
  const mat=m.material
  if(map){
   mat.color.set('#ffffff');mat.map=map;mat.roughness=.91
   mat.addEventListener('dispose',()=>map.dispose())
  }else{
   metricUV(m.geometry);weave(mat,'#605342',d)
  }
 }
 finish(actor,knit,shirt,body,shirtMap)
 actor.diagnostics.triangles+=cut(knit.geometry,1219,.437)+cut(shirt.geometry,1308,.49)
 garmentUV(knit,true);garmentUV(shirt,false)
}
function finish(actor,knit,shirt,body,shirtMap){
 const d=actor.detail
 const trim=form(actor,'G04_Sciagacz','Wełna • ściągacz')
 const edge=form(actor,'G04_Kolnierz','Koszula • kołnierzyk i listwa')
 const cuffs=form(actor,'G04_Mankiety','Koszula • wywinięte mankiety')
 const studs=form(actor,'G04_Guziki','Guziki • orzech')
 const skin=form(actor,'G04_Szyja','Skóra • szyja')
 const frontal=m=>{
  const probe=project(m.geometry,'y',p=>abs(p.x)<189&&p.z>39)
  return (x,y,h=0)=>probe(x,y,0,0,0,1,h)
 }
 const front=frontal(shirt),outside=frontal(knit)
 const bone=k=>actor.skeleton.bones.findIndex(b=>b.name===k)
 const neck=bone('Neck'),spine=bone('Spine2')
 const {position:p,uv,normal,skinIndex,skinWeight}=body.geometry.attributes,ix=body.geometry.index.array
 const border=new Set()
 for(let j=0;j<ix.length;j+=3)for(let k=0;k<3;k++){
  const i=ix[j+k],l=ix[j+(k+1)%3]
  if(min(p.getY(i),p.getY(l))>1.4||max(p.getY(i),p.getY(l))<1.28)continue
  const pair=min(i,l)*p.count+max(i,l)
  if(border.has(pair))border.delete(pair)
  else border.add(pair)
 }
 const rim=[...new Set([...border].flatMap(k=>[Math.floor(k/p.count),k%p.count]))]
  .filter(i=>abs(p.getX(i))<.082&&p.getZ(i)>.03&&p.getY(i)>1.28&&p.getY(i)<1.385)
  .sort((i,j)=>p.getX(i)-p.getX(j))
 if(rim.length>1){
  const n=d?4:8,at=u=>rim[Math.round(u*(rim.length-1))]
  skin.panel(rim.length-1,n,(u,v)=>{
   const i=at(u),t=1-v
   const a={skin:Array.from({length:4},(_,j)=>[skinIndex.getComponent(i,j),skinWeight.getComponent(i,j)])}
   return [p.getX(i)*1000*(1+t*.18),p.getY(i)*1000*v+1283*t,p.getZ(i)*1000+23*t**1.25,
    mixed([[a,v],[{skin:[[spine,1]]},t]])]
  },(u,v)=>.62+.38*v,(u,v)=>[uv.getX(at(u)),uv.getY(at(u))-.011*(1-v)])
  const m=skin.finish({color:body.material.color,map:body.material.map,roughness:.72})
  rim.forEach((i,j)=>m.geometry.attributes.normal.copyAt(j*(n+1)+n,normal,i))
 }
 const button=([x,y,z,bind],r=5.1)=>{
  studs.panel([14,8,6,5][d],d?1:3,(u,v)=>{
   const q=r*(1-v)
   return [x+q*cos(tau*u),y+q*sin(tau*u),z+1.6+1.4*sin(PI*v),bind]
  },(u,v)=>color(v===0?'#332b24':v>.5?'#69533e':'#c6ad7c'))
 }
 const hem=(u,v)=>front(29*(u-.5),916+395*v,4+1.3*sin(PI*u))
 edge.panel(d?2:5,[29,16,10,7][d],hem,u=>.72+.28*sin(PI*u),(u,v)=>[.41+.101*u,.32+1.22*v])
 for(const y of [942,1012,1082,1152,1222,1292])button(front(0,y,5.6))
 for(const s of [-1,1]){
  const lapel=(u,v)=>{
   const y=1305+94*v,x=s*((y-1308)*.49+23*u-1.6)
   return front(x,y,3.8+1.34*sin(u*PI))
  }
  edge.panel(d?2:5,d?6:11,lapel,u=>.74+.34*sin(PI*u),(u,v)=>[.16+.073*u,.43+.38*v])
  const rib=(u,v)=>{
   const y=1213+v*187,x=s*((y-1219)*.437-3.1+22*u)
   return outside(x,y,3.4+3.1*sin(PI*u))
  }
  trim.panel(d?3:12,[21,12,8,6][d],rib,u=>.81+.22*sin(PI*u)+.09*cos(25*u),(u,v)=>[u*.13,v*.97])
  if(d<2)trim.panel(1,d?12:21,(u,v)=>{
   const p=rib(0,v);p[2]-=u*24;return p
  },.48)
  const stand=(u,v)=>{
   const a=.62+v*(PI-.62),q=smooth((a-.6)/1.01)
   return [s*(75+14*u)*sin(a),1410+46*q-34*u,7+(95-34*q+14*u)*cos(a),[[neck,.49],[spine,.51]]]
  }
  edge.panel(d?2:4,[16,10,6,4][d],stand,u=>.7+.3*sin(PI*u),(u,v)=>[u*.11,v*.97])
  const wing=(u,v)=>{
   const q=front(s*(43+33*u+(14+16*u)*v),1406+36*u-(94-38*u)*v,3.6+5.1*sin(PI*v))
   const root=stand(0,.27*u),t=smooth(1-2*v)
   for(let i=0;i<3;i++)q[i]+=(root[i]-q[i])*t
   q[3]=mixed([[{skin:root[3]},t],[{skin:q[3]},1-t]])
   return q
  }
  edge.panel(d?3:6,d?5:10,wing,u=>.82+.24*sin(PI*u),(u,v)=>[u*.154,v*.28])
  const limb=s<0?'Right':'Left',arm=bone(limb+'ForeArm'),hand=bone(limb+'Hand')
  const end=pivot(actor.skeleton,limb+'Hand').multiplyScalar(1000)
  const axis=end.clone().sub(pivot(actor.skeleton,limb+'ForeArm').multiplyScalar(1000)).normalize()
  const out=new T.Vector3(-s*axis.y,s*axis.x,0).normalize(),toward=axis.clone().cross(out).multiplyScalar(s)
  const rolled=(u,v,offset=0)=>{
   const a=tau*u,t=-68+54*v+3.1*sin(2*a)+2.5*sin(5*a+2*v)
   const r=51+4.4*sin(PI*v)**.47+2*sin(3*a+1.4*v)+offset
   const point=end.clone().addScaledVector(axis,t).addScaledVector(out,r*cos(a)).addScaledVector(toward,r*sin(a))
   const w=.23*smooth(v)
   return [...point.toArray(),[[arm,1-w],[hand,w]]]
  }
  const n=[34,18,12,9][d]
  cuffs.panel(n,d?4:10,rolled,(u,v)=>.75+.39*sin(PI*v)**.48,(u,v)=>[u,v*.168])
  for(const v of [0,1])cuffs.panel(n,1,(u,t)=>rolled(u,v,-23*t),.55,(u,t)=>[u,v*.16+.03*t])
 }
 weave(trim.finish().material,'#424348',d)
 edge.finish({map:shirtMap});cuffs.finish({map:shirtMap})
 studs.finish({metalness:.18,roughness:.56})
}
