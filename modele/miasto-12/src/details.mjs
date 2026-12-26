import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const sat=v=>Math.max(0,Math.min(1,v))
function colorize(geo,fn){
 const a=geo.attributes.position,arr=new Float32Array(a.count*3)
 const clr=new T.Color()
 for(let i=0;i<a.count;i++){
  fn(i,clr.setRGB(1,1,1),a.getX(i),a.getY(i),a.getZ(i))
  clr.toArray(arr,i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(arr,3))
}
export function stubble(geo,eye,r){
 const tint=new T.Color(r.hairColor).lerp(new T.Color('#342a28'),.5)
 colorize(geo,(i,c,X,Y,Z)=>{
  const x=Math.abs(X)*1000,y=(eye.y-Y)*1000/(r.base==='m'?1.2:1),z=(Z-eye.z)*1000
  const side=sat((x-19)/16)*sat((y-69+x*.41)/11)*sat((z+49)/22)
  const jaw=sat((y-65+x*.16)/10)*sat((z+31)/20)
  const moustache=sat(1-Math.abs(y-44)/8)*sat((27-x)/8)*sat((z-5)/10)
  const patch=sat(1-Math.abs(y-67)/5)*sat((12-x)/6)*sat((z-7)/7)
  const grain=.55+.05*Math.sin(x*5.7+y*9.1+z*2.7)
  c.lerp(tint,r.stubble*grain*Math.max(jaw,side,moustache,patch)*sat((114-y)/18))
 })
}
export function fixedMesh(g,m,sk){
 const n=g.attributes.position.count,idx=new Uint16Array(n*4),weights=new Float32Array(n*4)
 const k=sk.bones.findIndex(b=>b.name==='Head')
 for(let i=0;i<n;i++){idx[i*4]=k;weights[i*4]=1}
 g.setAttribute('skinIndex',new T.BufferAttribute(idx,4))
 g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
 const mesh=new T.SkinnedMesh(g,m);mesh.bind(sk,new T.Matrix4());mesh.name='Frames';return mesh
}
export function eyewear(r,origin,sk,detail){
 const group=new T.Group(),parts=[],lenses=[]
 const sun=r.glasses==='sun',square=r.glasses!=='round'
 const n=detail?20:52
 const path=(points,r,closed=false)=>{
  const curve=new T.CatmullRomCurve3(points,closed)
  parts.push(new T.TubeGeometry(curve,points.length,r*.001,detail?4:7,closed))
 }
 const v=(x,y,z)=>new T.Vector3(x*.001,y*.001,z*.001).add(origin)
 const depth=(r.base==='m'?36:34)+Math.max(0,4*r.bridge,3*r.nose)
 for(const s of [-1,1]){
  const points=[],power=square?.56:1
  const term=x=>Math.sign(x)*Math.pow(Math.abs(x),power)
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,x=32+term(Math.cos(a))*(square?25:22)
   const y=term(Math.sin(a))*(sun?21:square?17:21)
   points.push(v(s*x,y,depth-.0012*x*x+.06*y))
  }
  path(points,sun?2.54:square?1.83:1.26,true)
  const x0=square?57:54
  path([v(s*x0,4,depth-3.6),v(s*63,5,depth-7),v(s*72,5,-11),v(s*75,6,-52),v(s*74,4,-78),v(s*71,-10,-92)],sun?2.1:1.55)
  if(sun){
   const b=new T.BufferGeometry()
   const p=[],t=[]
   for(let j=0;j<n;j++)p.push(...v(s*32,0,depth-1).toArray(),...points[j].toArray(),...points[(j+1)%n].toArray())
   b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.computeVertexNormals();lenses.push(b)
  }
 }
 path([v(-11,5,depth),v(-7,8,depth+1),v(0,9,depth+3),v(7,8,depth+1),v(11,5,depth)],sun?2.1:1.36)
 const frame=fixedMesh(mergeGeometries(parts),new T.MeshStandardMaterial({color:square?0x2d1f24:0xa16f3c,metalness:square?.12:.61,roughness:.31}),sk)
 frame.material.name='Oprawki';group.add(frame)
 if(sun){
  const panes=fixedMesh(mergeGeometries(lenses),new T.MeshStandardMaterial({color:0x142331,side:T.DoubleSide,roughness:.18,metalness:.33}),sk)
  panes.name='Lens';panes.material.name='Soczewki';group.add(panes)
 }
 for(const p of [...parts,...lenses])p.dispose()
 return group
}


// Soft tissue and creases are painted in the undeformed face space.
// The same features travel with skin, expressions and the mouth lining.
export function patina(geo,eye,r){
 if(!r.age)return
 const g=x=>Math.exp(-x*x),shade=new T.Color()
 const a=geo.attributes.position,cols=geo.attributes.color
 const attr=cols||new T.Float32BufferAttribute(new Float32Array(a.count*3).fill(1),3)
 for(let i=0;i<a.count;i++){
  const x=Math.abs(a.getX(i)-eye.x)*1000,y=(eye.y-a.getY(i))*1000/(r.base==='m'?1.19:1),z=(a.getZ(i)-eye.z)*1000
  if(z<-20||y>102||y< -60)continue
  const circles=g((x-30)/16)*g((y-10)/6)
  const fold=g((x-17-.43*(y-36))/2.1)*g((y-51)/15)
  const smile=g((x-23+.05*(y-59))/3)*g((y-62)/8)
  const crow=g((x-47)/7)*(g((y-3-(x-44)*.48)/1.4)+g((y-2)/1.7))
  const line=g(x/44)*(g((y+32-.002*x*x)/1.7)+g((y+39-.002*x*x)/1.4))
  const patch=g((x-40)/18)*g((y-22)/18)
  const age=r.age*sat((z+20)/23)
  const k=age*(.28*circles+.26*fold+.21*smile+.24*crow+.12*line+.09*patch)
  shade.fromBufferAttribute(attr,i).multiply(new T.Color(1-k*.84,1-k,1-k*1.12))
  attr.setXYZ(i,shade.r,shade.g,shade.b)
 }
 geo.setAttribute('color',attr)
}
export function browShape(geo,eye,r){
 const v=geo.attributes.position
 if(!r.browWeight)return
 for(let i=0;i<v.count;i++){
  const x=Math.abs(v.getX(i)-eye.x)*1000
  const y=(v.getY(i)-eye.y)*1000
  const center=(r.base==='m'?8:13)-.005*(x-32)**2
  v.setY(i,eye.y+.001*(y+(y-center)*.44*r.browWeight))
 }
 v.needsUpdate=true
}
