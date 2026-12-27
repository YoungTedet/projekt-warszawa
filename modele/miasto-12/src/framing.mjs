import * as T from 'three'
import {shape} from './sculpt.mjs'
const soft=x=>x<0?0:x>1?1:x*x*(3-2*x)
const {PI,sin,cos}=Math

// W uproszczonych pasmach Łucji kilka krawędzi biegnie od skroni aż
// pod łopatkę. Zaginamy tylko ich wolny brzeg na wysokości barku.
function shoulderEdges(g,eye){
 const p=g.attributes.position,ix=g.index.array
 const x=i=>Math.abs(p.getX(i)-eye.x)*1000
 const y=i=>(eye.y-p.getY(i))*1000
 const z=i=>(eye.z-p.getZ(i))*1000
 const extra=[],faces=Array.from(ix)
 for(let i=0;i<ix.length;i+=3){
  const [a,c,b]=[ix[i],ix[i+1],ix[i+2]].sort((u,v)=>y(u)-y(v))
  if(x(a)<75||y(a)<65||y(a)>135||z(a)<60||y(c)<135||y(c)>190||y(b)<235||z(b)<155)continue
  const t=(y(c)-y(a))/(y(b)-y(a))
  if(z(c)-T.MathUtils.lerp(z(a),z(b),t)<20)continue
  // Nowy punkt pozostaje wewnątrz trójkąta, na poziomie c. Dostaje
  // jego wagi kości i normalną, a współrzędne atlasu z krawędzi a–b.
  const n=p.count+extra.length
  extra.push({a,b,c,t,n})
  for(let j=i;j<i+3;j++){
   faces.push(ix[j]===a?n:ix[j])
   if(ix[j]===b)faces[j]=n
  }
 }
 if(!extra.length)return
 for(const [name,attr] of Object.entries(g.attributes)){
  const {array,itemSize:s}=attr,data=new array.constructor((p.count+extra.length)*s)
  data.set(array)
  for(const {a,b,c,t,n} of extra)for(let k=0;k<s;k++){
   const edge=T.MathUtils.lerp(array[a*s+k],array[b*s+k],t)
   const shoulder=array[c*s+k]
   data[n*s+k]=name==='position'?T.MathUtils.lerp(edge,shoulder,.64):name==='uv'?edge:shoulder
  }
  g.setAttribute(name,new T.BufferAttribute(data,s,attr.normalized))
 }
 g.setIndex(faces)
}

// Prześwit na zamach rękawów i dolny brzeg bluzy w pozie wiązania.
// Odległości w mm względem oczu. Powyżej nasady szyi nic nie przesuwamy.
function fitLocks(g,eye,detail){
 if(detail)shoulderEdges(g,eye)
 shape(g,(x,y,z,p)=>{
  p.set(x,y,z)
  const down=(eye.y-y)*1000
  if(down<135)return p
  const dx=(x-eye.x)*1000,side=Math.abs(dx)
  const outer=soft((side-101)/55)*soft((down-140)/100)*soft((440-down)/65)
  const back=soft(((eye.z-z)*1000-65)/70)
  const tip=soft((down-418)/58)*soft((48-side)/36)
  // W LOD1 długie krawędzie łączą głowę bezpośrednio z plecami.
  // Przy pochyleniu głowy dolne końce utrzymują je za stójką.
  const margin=detail?12*soft((side-22)/83)*soft((down-165)/120)*soft((445-down)/115):0
  p.x-=.001*Math.sign(dx)*outer*(10+3*back)
  p.z-=.001*(5*outer+back*(5*outer+11*tip+margin))
  return p
 })
}

// Use the original atlas to frame the face with a few curved locks.
// Dimensions are in head-local mm. Each section narrows toward its temple.
export function templeLocks(mesh,eye,sk,detail){
 fitLocks(mesh.geometry,eye,detail)
 const positions=[],indices=[],uv=[],colors=[],bones=[],weights=[]
 const bone=sk.bones.findIndex(b=>b.name==='Head')
 const N=detail?13:32,M=detail?2:5
 for(const s of [-1,1]){
  const offset=s<0?0:4
  const path=new T.CatmullRomCurve3([
   [-3,51,16], [6,57+offset,26], [20,58+offset,30], [36,47+offset,31], [49,30+offset,28],
   [58,12,23],[59,-8,19],[58+s*3,-23,18],[61+s*2,-44,15],[62+4*s,-60,18],[56+s*7,-83,17]
  ].map(([x,y,z])=>new T.Vector3((x*s-3)*.001,y*.001,z*.001).add(eye)))
  for(const [w,d,tile,shift] of [[14,0,0,0],[8,1.3,2,.22],[4,1.8,3,-.37],[1.8,1.9,4,-.48]]){
   for(let i=0;i<=N;i++){
    const t=i/N,point=path.getPoint(t),tan=path.getTangent(t)
    const radial=new T.Vector3(s*(.19+.45*t),.4*(1-t),1).normalize()
    const width=new T.Vector3().crossVectors(radial,tan).normalize().multiplyScalar(s)
    const normal=new T.Vector3().crossVectors(tan,width).normalize().multiplyScalar(s)
    const taper=soft((1.02-t)/.52)*(.16+.84*soft(t/.165))
    const phase=t*PI*2
    for(let j=0;j<=M;j++){
     const v=j/M-.5
     const edge=w*v+shift*(19+3*cos(phase*1.77))
     const p=point.clone().addScaledVector(width,.001*taper*edge)
     p.addScaledVector(normal,.001*(d+5*(.25-v*v))*taper)
     positions.push(p.x,p.y,p.z)
     const c=(.22+.39*soft((t-.05)/.43))*(.95+.13*sin(phase*2))*(1-.38*v*v)
     colors.push(c,c,c)
     uv.push((tile+.5+.92*v)/9,.025+t*.91)
     bones.push(bone,0,0,0);weights.push(1,0,0,0)
     if(j&&i){
      const a=positions.length/3-1,b=a-M-1
      if(s>0)indices.push(b-1,a-1,a,b-1,a,b)
      else indices.push(b-1,a,a-1,b-1,b,a)
     }
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',positions,3],['color',colors,3],['skinWeight',weights,4],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));g.setIndex(indices);g.computeVertexNormals()
 const locks=new T.SkinnedMesh(g,mesh.material)
 locks.name='Fale_przy_skroniach';locks.bind(sk,new T.Matrix4())
 mesh.parent.add(locks)
}

