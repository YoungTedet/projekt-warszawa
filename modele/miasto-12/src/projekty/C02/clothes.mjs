import * as T from 'three'
import {mixed,metricUV,weave,smooth,bell,ridge} from '../D15/cloth.mjs'
import {details} from './details.mjs'
import {lining} from './layers.mjs'
const {abs,sin,cos,min,max,PI}=Math,tau=PI*2
export const opening=y=>65+16*smooth((1110-y)/175)+3*smooth((y-1330)/168)+3.3*sin(.019*y)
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
 const half=v=>opening(v.y)
 for(let i=0;i<ix.length;i+=3){
  const a=all[ix[i]],b=all[ix[i+1]],c=all[ix[i+2]]
  if(a.z+b.z+c.z<116||[1,-1].some(s=>s*a.x>=half(a)&&s*b.x>=half(b)&&s*c.x>=half(c))){
   out.push(a.i,b.i,c.i);continue
  }
  for(const s of [-1,1]){
   let poly=split([a,b,c],v=>s*v.x)
   poly=split(poly,v=>s*v.x-half(v))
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
 const g=mesh.geometry,p=g.attributes.position
 const c=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
 const shirt=kind==='shirt',pants=kind==='pants'
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,a=abs(x),s=Math.sign(x)
  let X=x,Y=y,Z=z,tone=.93
  if(pants){
   const lat=a-144-(524-y)*.122,leg=smooth((852-y)/212),knee=bell((y-519)/82)
   const shift=12*s
   const wrinkles=7.6*ridge(y-517-.32*lat+shift,17)+5.2*ridge(y-452+.43*lat,17)
    +9.2*ridge(y-153+.63*lat-shift,18)+6.8*ridge(y-112-.37*lat,13)
    +6*ridge(y-219+.33*lat+shift,21)+5.8*ridge(y-775+.4*lat+shift,23)
   const cuff=smooth((249-y)/148)
   X+=s*(-(.048-.075*cuff)*lat*leg+wrinkles*.49*smooth((lat+60)/118))
   Z=16+(z-16)*(1-.04*leg+.104*cuff)+wrinkles*Math.sign(z-16)+18*smooth((185-y)/99)*smooth(z/75)
   Y+=smooth((176-y)/95)*(7*sin(.05*lat+1.6*s)+2.5*sin(.18*z)-22+5*smooth(z/91))
   tone+=.024*wrinkles-.27*smooth((y-782)/130)-.124*smooth((176-y)/95)-.105*knee
   const soil=bell((lat-11)/69)*knee*smooth((z-51)/71)
   tone-=soil*(.16+.12*sin(.11*a+.09*y))
  }else{
   const torso=smooth((258-a)/66),low=smooth((1240-y)/292),hem=smooth((1050-y)/105)
   const folds=(6*ridge(y-1074+s*17-.37*a,18)+7.1*ridge(y-954+.22*a+s*12,18)
    +4*ridge(y-1003-.23*a,18)+4*sin(.046*x-.005*y)+3*sin(.075*x+.007*y))*low*torso
   const slack=(shirt?-.136-.044*hem:-.031-.039*low)*torso
   X=x*(1+slack)+s*folds*.44*smooth((a-35)/124)
   Z=17+(z-17)*(1+slack*1.12)+Math.sign(z-17)*folds
   Y+=hem*torso*((shirt?52:5)+6*sin(x*.023)+s*4)
   const u=(a-355)*.496-(y-1232)*.496+(z-14)*.713
   const sleeve=smooth((a-183)/92),turn=smooth((u-117)/90)
   const upper=.621*(a-355)-.783*(y-1232)
   const mix=smooth((.5*(upper+u)+41)/77)
   const dx=a-355-(.621*upper*(1-mix)+.496*u*mix)
   const dy=y-1232+(.783*upper*(1-mix)+.496*u*mix)
   const dz=z-14-.713*u*mix
   const bunch=4.2*ridge(u-157-.5*dy,14)+5.2*ridge(u-105+.36*dz,13)
    +4.6*ridge(u-25+.63*dz+s*14,12)+4.4*ridge(upper+31-.49*dz,15)+3.6*ridge(upper+104-.33*dy,18)
    +2.6*sin(.117*dx+.022*u+.011*dz)+1.5*sin(.139*dy+.024*upper)
   const k=sleeve*(shirt?-.202+.006*bunch:-.055+.013*bunch+.018*turn)
   const pull=turn*sleeve*(shirt?9:4)
   X+=s*(dx*k-.496*pull)
   Y+=dy*k+.496*pull
   Z+=dz*k-.713*pull
   tone+=.013*folds+.023*bunch*sleeve-.12*smooth((u-163)/54)*sleeve
   if(!shirt){
    tone-=.25*bell((abs(x)-78)/46)*bell((y-1456)/65)*smooth(z/77)
    tone+=.08*sin(x*.016+.013*y+1.4*sin(z*.014))+.045*cos(x*.053+y*.029)
    tone+=.17*bell((a-204)/37)*bell((y-1435)/120)+.15*turn*sleeve
   }
  }
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  c.setXYZ(i,tone,tone,tone)
 }
 g.setAttribute('color',c);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 const mat=mesh.material
 mat.vertexColors=true
 weave(mat,pants?'#2d3747':shirt?'#918b82':'#46362e',d,!shirt)
 // Repeating pebbled grain with scuffed high spots on the leather,
 // a fine rib knit and muted double stripes across the underlayer.
 const {data,width}=mat.map.image
 let seed=202
 for(let i=0;i<data.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const x=(i/4%width)/width*tau,y=Math.floor(i/(4*width))/width*tau
  const dye=11*sin(3*x+2*sin(4*y))+8*cos(9*y+sin(7*x))+7*sin(17*x+12*y)
  const grain=seed/4294967296-.5
  const rib=sin(84*x+.53*cos(9*y))
  const k=pants?data[i]+14*grain:shirt?215+17*rib+48*grain+dye*.35:
   208+dye+72*grain+23*sin(49*x+5*sin(25*y))*sin(43*y+3*sin(38*x))
  const val=min(255,max(0,k)),stripe=shirt&&cos(y*2)>.93
  data[i]=min(255,val*(stripe?1.17:1));data[i+1]=val*(stripe?.985:1);data[i+2]=val*(stripe?.865:1)
 }
 mat.roughness=pants?.88:shirt?.91:.536
 if(d<2){mat.bumpMap=mat.map;mat.bumpScale=shirt?.000052:.000125}
 if(shirt){
  const uv=new T.Float32BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   const sleeve=smooth((abs(x)-.19)/.142)
   uv.setXY(i,x/.308+sin(y*14)*.007,(y-.94+.005*sin(35*x)-.22*sleeve*(abs(x)-.24))/.238)
  }
  g.setAttribute('uv',uv)
 }
}
export function dress(actor){
 const old=[]
 let jacket,pants,skin
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(/^Akcesoria_|^Wykończenie_|^Przeszycia_nogawek/.test(m.name)||m.material.name==='Zarost')old.push(m)
  if(m.material.name==='Cera')skin=m
  if(m.material.name==='Góra • leather')jacket=m
  if(m.material.name==='Dół • jeans')pants=m
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
 const shirt=jacket.clone(false)
 shirt.name='C02_Dzianina';shirt.geometry=jacket.geometry.clone()
 shirt.material=new T.MeshStandardMaterial({name:'Koszulka • popiel'})
 shirt.bind(actor.skeleton,jacket.bindMatrix)
 jacket.name='C02_Kurtka';jacket.parent.add(shirt)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=shirt.geometry.index.count/3
 for(const [m,kind] of [[jacket,'jacket'],[shirt,'shirt'],[pants,'pants']])shape(m,kind,actor.detail)
 details(actor,jacket,shirt,pants,skin,opening)
 actor.diagnostics.triangles+=cut(jacket.geometry)
 for(const m of [jacket,pants])metricUV(m.geometry)
 lining(actor)
}
