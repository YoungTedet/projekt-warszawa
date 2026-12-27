import * as T from 'three'
import {mixed,metricUV,weave,smooth,bell,ridge} from '../D15/cloth.mjs'
import {headwear} from './pilot.mjs'
import {details} from './details.mjs'
import {toolbelt} from './tools.mjs'
import {lining} from './layers.mjs'
const {abs,sin,cos,min,max,PI}=Math,tau=PI*2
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
 const g=mesh.geometry,p=g.attributes.position
 const c=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
 const shirt=kind==='shirt',pants=kind==='pants'
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,a=abs(x),s=Math.sign(x)
  let X=x,Y=y,Z=z,tone=.93
  if(pants){
   const lat=a-137-(517-y)*.122,leg=smooth((852-y)/212),knee=bell((y-519)/82)
   const shift=12*s
   const wrinkles=7.6*ridge(y-517-.32*lat+shift,17)+5.2*ridge(y-452+.43*lat,17)
    +9.2*ridge(y-153+.63*lat-shift,18)+6.8*ridge(y-112-.37*lat,13)
    +6*ridge(y-219+.33*lat+shift,21)+5.8*ridge(y-775+.4*lat+shift,23)
   const cuff=smooth((249-y)/148)
   X+=s*(-(.127+.079*cuff)*lat*leg+wrinkles*.49*smooth((lat+60)/118))
   Z=16+(z-16)*(1-.105*leg-.093*cuff)+wrinkles*Math.sign(z-16)+18*smooth((185-y)/99)*smooth(z/75)
   Y+=smooth((176-y)/95)*(7*sin(.05*lat+1.6*s)+2.5*sin(.18*z)-24+14*smooth(z/91))
   tone+=.024*wrinkles-.27*smooth((y-782)/130)-.124*smooth((176-y)/95)-.105*knee
   const soil=bell((lat-11)/69)*knee*smooth((z-51)/71)
   tone-=soil*(.16+.12*sin(.11*a+.09*y))
  }else{
   const torso=smooth((258-a)/66),low=smooth((1163-y)/275),hem=smooth((1020-y)/126)
   const folds=(6*ridge(y-1074+s*17-.37*a,18)+7.1*ridge(y-954+.22*a+s*12,18)
    +4*ridge(y-1003-.23*a,18)+4*sin(.046*x-.005*y)+3*sin(.075*x+.007*y))*low*torso
   const slack=(shirt?-.141+.008*hem:-.026-.033*low)*torso
   X=x*(1+slack)+s*folds*.44*smooth((a-35)/124)
   Z=17+(z-17)*(1+slack*1.12)+Math.sign(z-17)*folds
   Y+=hem*torso*((shirt?38:9)+6*sin(x*.023)+s*4)
   const u=(a-328)*.496-(y-1182)*.496+(z-19)*.713
   const sleeve=smooth((a-183)/92),turn=smooth((u-117)/90)
   const upper=.621*(a-328)-.783*(y-1182)
   const mix=smooth((.5*(upper+u)+41)/77)
   const dx=a-328-(.621*upper*(1-mix)+.496*u*mix)
   const dy=y-1182+(.783*upper*(1-mix)+.496*u*mix)
   const dz=z-19-.713*u*mix
   const bunch=4.2*ridge(u-157-.5*dy,14)+5.2*ridge(u-105+.36*dz,13)
    +4.6*ridge(u-25+.63*dz+s*14,12)+4.4*ridge(upper+31-.49*dz,15)+3.6*ridge(upper+104-.33*dy,18)
    +2.6*sin(.117*dx+.022*u+.011*dz)+1.5*sin(.139*dy+.024*upper)
   const k=sleeve*(shirt?-.238+.006*bunch:-.06+.013*bunch+.021*turn)
   const pull=turn*sleeve*(shirt?9:4)
   X+=s*(dx*k-.496*pull)
   Y+=dy*k+.496*pull
   Z+=dz*k-.713*pull
   tone+=.019*folds+.037*bunch*sleeve-.12*smooth((u-163)/54)*sleeve
   if(!shirt){
    tone-=.25*bell((abs(x)-78)/46)*bell((y-1392)/65)*smooth(z/77)
    tone+=.08*sin(x*.016+.013*y+1.4*sin(z*.014))+.045*cos(x*.053+y*.029)
    tone+=.17*bell((a-204)/37)*bell((y-1361)/120)+.15*turn*sleeve
   }
  }
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  c.setXYZ(i,tone,tone,tone)
 }
 g.setAttribute('color',c);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 const mat=mesh.material
 mat.vertexColors=true
 weave(mat,pants?'#d8d1bd':shirt?'#d3c5a6':'#393e3a',d,!shirt)
 if(!pants&&!shirt){
  // Faded waxed cotton. Scuffed flecks break up the twill near the folds.
  const {data,width}=mat.map.image
  let seed=910
  for(let i=0;i<data.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const x=(i/4%width)/width*tau,y=Math.floor(i/(4*width))/width*tau
   const dye=11*sin(3*x+2*sin(4*y))+8*cos(9*y+sin(7*x))+7*sin(17*x+12*y)
   const k=min(255,max(0,data[i]+dye+59*(seed/4294967296-.55)))
   data[i]=data[i+1]=data[i+2]=k
  }
  mat.roughness=.74
  if(d<2){mat.bumpMap=mat.map;mat.bumpScale=.000095}
 }
}
export function dress(actor){
 const old=[]
 let jacket,pants,skin
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(/^Akcesoria_|^Wykończenie_|^Przeszycia_nogawek/.test(m.name)||m.material.name==='Zarost')old.push(m)
  if(m.material.name==='Cera')skin=m
  if(m.material.name==='Góra • jacket')jacket=m
  if(m.material.name==='Dół • cargo')pants=m
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
 const shirt=jacket.clone(false)
 shirt.name='C04_Henley';shirt.geometry=jacket.geometry.clone()
 shirt.material=new T.MeshStandardMaterial({name:'Koszulka • piasek'})
 shirt.bind(actor.skeleton,jacket.bindMatrix)
 jacket.name='C04_Kurtka';jacket.parent.add(shirt)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=shirt.geometry.index.count/3
 for(const [m,kind] of [[jacket,'jacket'],[shirt,'shirt'],[pants,'pants']])shape(m,kind,actor.detail)
 headwear(actor,skin)
 details(actor,jacket,shirt,pants,skin)
 toolbelt(actor,jacket,shirt)
 actor.diagnostics.triangles+=cut(jacket.geometry,1260,.365)+cut(shirt.geometry,1370,.412)
 for(const m of [jacket,shirt,pants])metricUV(m.geometry)
 lining(actor)
}
