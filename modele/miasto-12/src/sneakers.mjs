import * as T from 'three'
import {physique} from './body.mjs'
import {pivot} from './sculpt.mjs'

// Kopyto Łucji, mm w pozycji spoczynkowej. Przekroje od pięty do palców.
// Z, półszerokość podeszwy, wysokość cholewki, uniesienie bieżnika, przesunięcie osi X.
const last=[
 [-51,0,62,5,0],[-48,19,72,3,0],[-42,30,79,1.8,0],[-32,38,83,1.3,0],
 [-14,43,80,1.3,0],[8,44,79,1.3,1],[32,43,84,1.5,2],[50,44,88,2.1,3],
 [64,46,82,2,4],[81,49,70,1.4,6],[103,51,59,1.3,7],[124,51,51,1.3,7],
 [141,49,48,1.6,6],[156,45,46,3,4],[169,39,45,5.5,2],[180,30,43,9,0],
 [186,19,40,12,-2],[189,0,36,14,-3]
]
const {sin,cos,abs,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const V=(x,y,z)=>new T.Vector3(x,y,z)
const range=(n,lo=0,hi=1)=>Array.from({length:n+1},(_,i)=>mix(lo,hi,i/n))
const shade=(c,amount)=>c.clone().multiplyScalar(amount)
function section(z) {
 let k=1
 while(k<last.length-1&&last[k][0]<z)k++
 const a=last[k-1],b=last[k],u=(z-a[0])/(b[0]-a[0])
 return [1,2,3,4].map(i=>mix(a[i],b[i],u))
}
function seam(z){return 18-3*smooth((z+17)/150)}
// Przód i zapiętek zawijają się do środka. W tym samym układzie leżą
// nakładki i wszystkie oczka, również po zmianie rozmiaru buta.
function upper(z,u,rise=0){
 const [w,h,y,x]=section(z),angle=abs(u)*PI/2,s=sin(angle),c=cos(angle)
 const rear=smooth((-z-32)/19),toe=smooth((z-149)/40)
 const arch=c**.76
 return V(x+Math.sign(u)*s*(w*.96+rise*(1-rear-toe)),
  mix(y+seam(z),h,arch)+rise*c,z+(4*rear-12*toe)*arch+rise*(toe-rear)*s)
}

// Płaty, sznurki i ranty trafiają do trzech materiałów na parę.
// Obie strony mają własne kości, a wierzchołki na spodzie nie dziedziczą
// obrotu piszczeli. Podeszwa ugina się dopiero na wysokości śródstopia.
function batch(sk,deform){
 const positions=[],indices=[],colors=[],bones=[],weights=[],uv=[]
 const ankle=pivot(sk,'LeftFoot').x
 const joint=name=>sk.bones.findIndex(b=>b.name===name)
 const ids=['Left','Right'].map(s=>[joint(s+'Foot'),joint(s+'ToeBase'),0,0])
 function patch(rows,cols,fn,color,flip=false,closed=false){
  const n=cols.length,points=[]
  for(const z of rows)for(const u of cols){
   const p=fn(z,u)
   const c=typeof color==='function'?color(z,u):color
   points.push([p,c])
  }
  for(const side of [1,-1]){
   const id=[],ix=ids[side===1?0:1]
   const point=V()
   for(const [p,c] of points){
    // Na nosku i pięcie obie krawędzie przekroju schodzą się
    // w jedną linię. Zespól je bez trójkątów o zerowym polu.
    const i=id.length,other=i+n-1-2*(i%n)
    if((i<n||i>=points.length-n)&&other<i&&p.equals(points[other][0])){
     id.push(id[other]);continue
    }
    id.push(positions.length/3)
    deform(side*(ankle+p.x*.001),p.y*.001,p.z*.001,point)
    const t=smooth((p.z-48)/58)
    positions.push(point.x,point.y,point.z)
    bones.push(...ix);weights.push(1-t,t,0,0)
    colors.push(c.r,c.g,c.b)
    uv.push((p.x+.41*p.z)/51,(p.z-.83*p.y)/51)
   }
   for(let j=1;j<rows.length;j++)for(let i=0;i<n-(closed?0:1);i++){
    const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n
    const a=id[p],b=id[q],c=id[p+n],d=id[q+n]
    // Przy osi symetrii zaokrąglonego końca połącz środek
    // z bokiem przekroju, żeby trójkąt nie wpadał do wnętrza.
    const tip=n>2&&(
     j===1&&i>=Math.floor(n/2)&&id[0]===id[n-1]||
     j===rows.length-1&&i<Math.floor(n/2)&&id.at(-n)===id.at(-1))
    if(tip){
     if(flip===(side>0))indices.push(a,d,c,a,b,d)
     else indices.push(a,c,d,a,d,b)
    }else if(flip===(side>0)){
     if(a!==b)indices.push(a,b,c)
     if(c!==d)indices.push(b,d,c)
    }else{
     if(a!==b)indices.push(a,c,b)
     if(c!==d)indices.push(b,c,d)
    }
   }
  }
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',positions,3],['color',colors,3],['uv',uv,2],['skinWeight',weights,4]]){
   g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
  g.setIndex(indices);g.computeVertexNormals()
  return g
 }
 return {patch,build}
}

function rubber({patch},low){
 const cream=new T.Color('#fff3cf'),gum=new T.Color('#946235')
 const zList=cuts(low).map(row=>station(row,1))
 const bands=low?[[0,.91],[4,.982],[5,.999],[18,1],[21,.96]]
  :[[0,.91],[1,.96],[4,.98],[5,1],[7,1],[8,.996],[9,1],[17,1],[19,1],[21,.96]]
 const colors=low?[gum,gum,cream,cream,new T.Color('#d7ba82')]:
  [shade(gum,.67),gum,gum,shade(cream,.83),cream,shade(cream,.70),cream,cream,shade(cream,.89),new T.Color('#d7ba82')]
 for(const s of [-1,1]){
  patch(zList,[...bands.keys()],(z,i)=>{
   const [w,,y,x]=section(z),[v,f]=bands[i]
   return V(x+s*w*f,y+v*seam(z)/21,z)
  },(_,i)=>colors[i],s>0)
 }
 patch(zList,[-1,1],(z,s)=>{
  const [w,,y,x]=section(z)
  return V(x+s*w*.91,y,z)
 },shade(gum,.72),true)
}

const toe=u=>146-20*u*u, heel=u=>-23+22*u*u
const station=(row,u)=>typeof row==='function'?row(u):row
function cuts(low){
 // Linie cięcia stanowią część powierzchni. Na niskim LOD nic nie
 // wystaje spod nakładek przy czubku ani podczas zginania stopy.
 return [-51,-48,-42,-32,heel,u=>heel(u)+1.4,12,32,50,64,81,103,119,
  u=>toe(u)-1,toe,...(low?[]:[u=>toe(u)+.7,u=>toe(u)+1.6,u=>toe(u)+2.4]),151,158,169,180,186,189]
}

// Zieleń weluru, zamszowy nosek i zapiętek, osobno naszywane pasy.
function panels({patch},low,dye){
 const velvet=new T.Color('#027849').multiply(dye),forest=new T.Color('#056746').multiply(dye)
 const dark=new T.Color('#004533').multiply(dye),ivory=new T.Color('#fffdf3')

 const across=range(low?8:16,-1,1)
 const rows=cuts(low)
 patch(rows,across,(row,u)=>upper(station(row,u),u),(row,u)=>{
  const z=station(row,u),d=z-toe(u)
  if(d>=0)return !low&&d>.1&&d<2?shade(velvet,1.45):forest
  if(z<=heel(u))return dark
  const center=1-smooth(abs(u)*3)
  const collar=1-smooth((z-27)/30)
  return shade(velvet,1-.6*center*collar-.24*smooth((abs(u)-.83)/.17))
 })
 // Para taśm złączona łukiem i krótsza wypustka po stronie palców.
 const edges=low?[-1,1]:[-1,-.82,.82,1]
 const tape=(_,v)=>abs(v)===1&&!low?shade(ivory,.76):ivory
 const rise=low?2.45:1.55
 for(const s of [-1,1]){
  for(let i=0;i<3;i++){
   patch(range(low?3:6),edges,(t,v)=>{
    const z=5+25*i+(i===2?34:42)*t+v*(8-1.6*t)
    return upper(z,s*mix(.998,i===2?.606:.54,t),rise)
   },tape,s<0)
  }
  patch(range(low?5:12,0,PI),edges,(a,v)=>{
   const rad=12.5-6.4*v
   return upper(59.5+rad*(.89*sin(a)-cos(a)),s*(.54-rad*sin(a)/96),rise)
  },tape,s<0)
  patch(range(low?4:10,53,134),range(low?1:3,.205,.425),(z,u)=>upper(z,s*u,2.2),forest,s<0)
 }
 if(!low){
  patch(range(3,56,69),[-.093,.093],(z,u)=>upper(z,u,2.7),new T.Color('#dfc371'))
 }
}

// Płaskie tasiemki układają się na języku w wypukłe łuki.
// Na skrzyżowaniu jeden koniec przechodzi zawsze pod drugim.
function lacing({patch},low){
 const cotton=new T.Color('#fffdf7'),metal=new T.Color('#cabb9a'),edge=shade(cotton,.72)
 function cord(points,width,height){
  const frames=points.map((p,i)=>{
   const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize()
   const across=V(0,1,0).cross(tangent).normalize()
   return [p,across,tangent.cross(across)]
  })
  const n=low?3:6
  patch(frames,range(n-1,0,2*PI*(1-1/n)),([p,a,b],angle)=>
   p.clone().addScaledVector(a,width*cos(angle)).addScaledVector(b,height*sin(angle)),
   (_,angle)=>sin(angle)<-.25?edge:cotton,true,true)
 }
 const eye=(i,s)=>[70+11.6*i,s*(.317-.013*i)]
 for(const s of [-1,1]){
  for(let i=0;i<5;i++){
   const [z,u]=eye(i,s),[zz,uu]=eye(i+1,-s)
   cord(range(low?3:8).map(t=>upper(mix(z,zz,t),mix(u,uu,t),3.7+(s>0?4.7:1.55)*sin(t*PI))),3.2,1.4)
  }
  if(!low)for(let i=0;i<=5;i++){
   const [z,u]=eye(i,s)
   patch([2.4,4.1],range(7,0,PI*1.75),(radius,a)=>upper(z+cos(a)*radius,u+sin(a)*radius/65,3.35),metal,false,true)
  }
  const knot=t=>upper(86+8*sin(t)+3*cos(t),s*(.026+.198*(1-cos(t))),9.8+1.9*cos(t))
  cord(range(low?9:15,0,2*PI).map(knot),2.6,1.38)
  cord(range(low?3:9).map(t=>upper(87+28*t,s*(.04+.38*t+.04*sin(t*5)),11-6*t)),2.32,1.42)
 }
 cord(range(low?3:7,-.252,.252).map(u=>upper(128,u,3.8)),3.2,1.32)
 cord(range(low?2:6,-.095,.095).map(u=>upper(88,u,11+1.3*cos(15*u))),3.75,2.3)
}

// Delikatne włosie na zamszu. Powtarzalny, bezszwowy wzór bez
// odwołań do zewnętrznych plików lub atlasu starego obuwia.
let tile,owners=0
function suede(){
 const n=128,bytes=new Uint8Array(4*n*n)
 let seed=341
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const i=4*(y*n+x),u=2*PI*x/n,v=2*PI*y/n
  const grain=225+48*seed/4294967296+6*sin(3*u+cos(4*v))+2*sin(39*u+23*v)
  bytes[i]=bytes[i+1]=bytes[i+2]=Math.min(255,grain)
  bytes[i+3]=255
 }
 const map=new T.DataTexture(bytes,n,n)
 map.name='Welur • włókna';map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}

export function sneakers({rig,sk,r,detail}){
 if(r.source!=='A03')return
 const shoes=rig.getObjectByName('Obuwie')
 if(!shoes?.children.length||shoes.userData.sneakers)return
 const low=detail===1,deform=physique(r,sk)
 // Nazwa Guma jest używana przez fitClips do ustalania kontaktu z podłożem.
 const parts=[['Guma',rubber,.74],['Buty',panels,.93],['Sznurówki',lacing,.78]]
 for(const [name,make,roughness] of parts){
  const data=batch(sk,deform)
  make(data,low,new T.Color(r.shoes))
  const mat=new T.MeshStandardMaterial({name,roughness,vertexColors:true,side:T.DoubleSide})
  if(name==='Buty'&&!low){
   mat.map=tile??=suede()
   owners++
   function release(){
    mat.removeEventListener('dispose',release)
    if(--owners===0){tile.dispose();tile=null}
   }
   mat.addEventListener('dispose',release)
  }
  const m=new T.SkinnedMesh(data.build(),mat)
  m.name='Łucja_'+name
  m.bind(sk,new T.Matrix4())
  shoes.add(m)
 }
 for(const m of shoes.children.slice(0,-parts.length)){
  m.removeFromParent();m.geometry.dispose();m.material.dispose()
 }
 // Skarpety w GLB mają rozmiar poprzedniej cholewki i sztywne
 // wiązanie do piszczeli. Schowaj dolny brzeg wewnątrz zapiętka.
 const axis=V()
 for(const m of rig.getObjectByName('Buty_i_skarpety')?.children||[]){
  if(m.material?.name!=='201e23')continue
  const {position:p}=m.geometry.attributes
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(y>=.099)continue
   const k=.30*(1-smooth((y-.069)/.030))
   deform(Math.sign(x)*.152,y,.015,axis)
   p.setXYZ(i,mix(x,axis.x,k),y,mix(z,axis.z,k))
  }
  p.needsUpdate=true
  m.geometry.computeVertexNormals()
 }
 shoes.userData.sneakers=true
}
