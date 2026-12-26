import * as T from 'three'
import {fixedMesh} from './details.mjs'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// All measurements are millimetres in eye space. A single ring runs all
// the way from forehead to jaw. Carry the folds round the back of the head
// so the front binding and the nape work in a three-quarter view as well.
const {sin,cos,abs,pow,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.min(1,Math.max(0,x))
const ramp=x=>(x=clamp(x),x*x*(3-2*x))
export function kerchief(rig,sk,eye,r,detail){
 const v=(x,y,z)=>new T.Vector3(x*.001,y*.001,z*.001).add(eye)
 const attach=(geometry,material,name)=>{
  const m=fixedMesh(geometry,new T.MeshStandardMaterial({name,...material}),sk)
  m.name=name;rig.add(m)
 }
 const N=detail?36:116,M=detail?15:41
 const pos=[],tint=[],index=[]
 const emerald=new T.Color('#006958')
 function surface(cols,rows,sample,closed=false){
  const start=pos.length/3,step=cols+(closed?0:1)
  for(let j=0;j<=rows;j++)for(let i=0;i<step;i++){
   const [point,s]=sample(i/cols,j/rows)
   pos.push(...point.toArray());tint.push(emerald.r*s,emerald.g*s,emerald.b*s)
   if(j&&(closed||i)){
    const z=start+j*step+i,w=!i?z+cols-1:z-1
    index.push(w-step,w,z,z,z-step,w-step)
   }
  }
 }
 const contour=(t,k)=>{
  const a=2*PI*t,c=cos(a),s=sin(a),bottom=ramp(-c)
  const d=pow(sin(Math.min(1,k/.46)*PI*.5),.78),back=ramp((k-.47)/.53),wrap=Math.sqrt(Math.max(.00005,1-back*back))
  const fold=sin(5*a+3*k)+.5*sin(9*a-2*k)+.31*cos(15*a-5*k)
  const x0=70*s*(1-.18*bottom)+2*sin(2*a)
  const y0=84*c-28+2*sin(3*a)-3*bottom+2*cos(4*a)
  const z0=10+23*c*c+5*c-9*bottom+3*s+3*sin(a*3)
  // Soft, turned hem along the face opening and a bias fold above it.
  const roll=3.5*sin(Math.min(1,k*15)*PI)+1.4*cos(66*k+1.3*s)*Math.exp(-4*k)
  const ripple=(1+3*sin(PI*k))*fold+roll
  const x=mix(x0,(93+3*bottom)*s,d)*wrap+s*ripple*wrap
  const y=(mix(y0,138*c-19-10*bottom,d)+27)*wrap-27+c*ripple*wrap
  const z=mix(z0,-89+7*bottom,k/.47)+(k<.47?11*sin(PI*k/.47):0)-back*5+5*sin(4*a+k)*k*wrap+(1-d)*roll
  const shade=(.89+.065*fold+roll*.026+.042*cos(24*a+2*k)+.035*sin(60*k-9*a))*(.84+.16*ramp(k*14))
  return [v(x,y,z),shade]
 }
 surface(N,M,contour,true)
 // Give the cloth a narrow inner fold so it stays opaque at low viewing angles.
 surface(N,5,(t,s)=>{
  const [p]=contour(t,0)
  return [p.add(new T.Vector3(-.007*s*sin(2*PI*t),-.007*s*cos(2*PI*t),-.029*s)),.70-.31*s]
 },true)
 const piping=[]
 for(const k of [0,.068]){
  const row=Array.from({length:N},(_,i)=>contour(i/N,k)[0])
  piping.push(new T.TubeGeometry(new T.CatmullRomCurve3(row,true),N,k?.00078:.00195,detail?4:6,true))
 }
 // A diagonal crossover, two folded scarf ends and a twisted knot.
 for(const side of [-1,1]){
  const a0=side<0?.855:.145
  surface(detail?6:14,detail?9:25,(s,t)=>{
   const a=(s-.5)*.032
   const [p]=contour(mix(a0,.5,t)+a,.01)
   const z=4+3*sin(PI*s)+3*sin(PI*t)+ramp((t-.72)*4)*11
   return [p.add(new T.Vector3(.001*side*1.6*sin(s*PI),.001*(s-.5)*8,.001*z)),.69+.41*sin(PI*s)]
  })
  surface(detail?6:13,detail?10:21,(s,t)=>{
   const length=side===1?58:65,u=s-.5
   const line=t*(length-13*abs(u+.12))
   const x=side*(4+line*.62+u*(18+15*t)+4*sin(t*4.6))
   const y=-111-line+5*sin(PI*s)
   const z=49+line*1.35+3*cos(s*3*PI+t*3)+8*sin(t*PI)
   return [v(x,y,z),.94+.18*cos(s*3*PI+t*3)-.12*t]
  })
 }
 surface(detail?14:32,detail?7:14,(s,t)=>{
  const a=2*PI*s,b=PI*t,wrinkle=cos(4*a+2*b)
  return [v((18+1.6*wrinkle)*cos(a)*sin(b)+5*cos(b),-113+11*cos(b),43+(14+wrinkle)*sin(a)*sin(b)),.92+.19*wrinkle]
 },true)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setIndex(index);g.computeVertexNormals()
 attach(g,{vertexColors:true,side:T.DoubleSide,roughness:.91},'Chusta')
 attach(mergeGeometries(piping),{color:0x094737,roughness:.89},'Lamówka')
 for(const o of piping)o.dispose()
}
export function readingFrames(rig,sk,eye,r,detail){
 const v=(x,y,z)=>new T.Vector3(x*.001,y*.001,z*.001).add(eye)
 const parts=[],studs=[],n=detail?22:64
 const depth=35+Math.max(0,4*r.bridge,3*r.nose)
 const lens=(s,a)=>{
  const x=32+26.6*cos(a)+2.5*sin(a),y=1.6+22.1*sin(a)+1.8*cos(a)
  return v(s*x,y,depth-.00185*x*x+.063*y)
 }
 const pipe=(pts,radius,closed=false)=>parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),closed?n:12,radius*.001,detail?5:9,closed))
 for(const s of [-1,1]){
  pipe(Array.from({length:n},(_,i)=>lens(s,2*PI*i/n)),2.55,true)
  pipe([lens(s,.12),v(s*63,8,depth-9),v(s*67,8,14),v(s*66,6,-30)],2.3)
  if(!detail)for(const y of [6,9])studs.push(new T.SphereGeometry(.0011,9,6).translate(...v(s*61,y,depth-6.7).toArray()))
 }
 pipe([v(-7,6,depth),v(-4,8,depth+1),v(0,9,depth+2),v(4,8,depth+1),v(7,6,depth)],1.9)
 for(const [items,color,name]of [[parts,0x632d28,'Oprawki'],[studs,0xd4a265,'Okucia']]){
  if(!items.length)continue
  const m=fixedMesh(mergeGeometries(items),new T.MeshStandardMaterial({name,color,metalness:items===studs?.64:.05,roughness:.31}),sk)
  m.name=name;rig.add(m)
  items.forEach(g=>g.dispose())
 }
}

