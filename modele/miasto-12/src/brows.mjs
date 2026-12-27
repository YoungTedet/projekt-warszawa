import {browMaterial} from './filaments.mjs'
import * as T from 'three'
// start, span, inner and outer heights, arc, peak, width, taper, notch.
const styles=[
 ['native','Oryginalne'],
 ['line','Proste',10,40,13,12,1,.65,5,.55],
 ['fine','Cienki łuk',12,40,13,10,6,.6,3,.65],
 ['silk','Miękkie',9,42,12,11,4,.55,6,.72],
 ['thick','Gęste',8,44,12,11,2,.61,9,.31],
 ['angle','Kanciaste',10,43,12,11,6,.69,6.6,.53],
 ['lift','Uniesione',13,39,12,17,3,.72,5.6,.63],
 ['short','Krótkie',12,33,12,12,3,.65,6,.52],
 ['long','Wydłużone',8,47,14,9,3,.62,5.2,.72],
 ['cut','Z nacięciem',9,43,12,11,3,.71,7,.38,.77],
 ['low','Niskie',9,42,10,11,2,.66,6.5,.57],
 ['round','Półokrągłe',11,40,11,9,7,.5,4.7,.58],
 ['bold','Wyraziste',7,45,11,13,4,.69,8.5,.58],
 ['wing','Jaskółki',12,41,12,14,6,.74,4.4,.75],
 ['slant','Skośne',9,43,10,15,2,.73,7,.62],
 ['taper','Zwężane',7,46,15,10,3,.56,7,.85],
 ['none','Bez brwi']
]
export const brows=styles.map(([id,label])=>({id,label}))
export const defaultBrow=i=>!i||i===32?'native':styles[(i*7)%15+1][0]
const smooth=v=>v<0?0:v>1?1:v*v*(3-2*v)
// Reproject the strip onto the final skin, not the bind-pose forehead.
// Copy barycentric facial blend shapes so an arched brow follows a blink.
export function styleBrows(mesh,skin,eye,r,detail){
 if(!mesh||r.brow==='native')return
 if(r.brow==='none'){mesh.visible=false;mesh.material.transparent=true;mesh.material.opacity=0;mesh.material.depthWrite=false;return}
 const [id,,start,span,h0,h1,arch,peak,thickness,taper,slit]=styles.find(v=>v[0]===r.brow)
 const geo=skin.geometry,a=geo.attributes.position,idx=geo.index
 const tris=[]
 for(let i=0;i<idx.count;i+=3){
  const u=idx.getX(i),v=idx.getX(i+1),w=idx.getX(i+2)
  if(a.getY(u)<eye.y-.022||a.getY(u)>eye.y+.061||a.getZ(u)<eye.z-.055)continue
  const x=a.getX(u),y=a.getY(u),dx=a.getX(v)-x,dy=a.getY(v)-y,ex=a.getX(w)-x,ey=a.getY(w)-y
  const d=dx*ey-dy*ex
  if(Math.abs(d)>1e-12)tris.push({u,v,w,x,y,dx,dy,ex,ey,d})
 }
 const pos=[],uv=[],rgb=[],weight=[],bone=[],indices=[]
 const targets=geo.morphAttributes.position.map(()=>[])
 const cols=detail?17:42,rows=detail?3:6
 const male=r.base==='m',mul=male?1.06:1
 const head=skin.skeleton.bones.findIndex(b=>b.name==='Head')
 function point(x,y,bump,light){
  let z=-Infinity,hit
  for(const t of tris){
   const b=((x-t.x)*t.ey-(y-t.y)*t.ex)/t.d
   if(b<-.00001||b>1.00001)continue
   const c=(t.dx*(y-t.y)-t.dy*(x-t.x))/t.d
   if(c<-.00001||b+c>1.00001)continue
   const k=1-b-c
   const d=a.getZ(t.u)*k+a.getZ(t.v)*b+a.getZ(t.w)*c
   if(d>z){z=d;hit=[t.u,t.v,t.w,k,b,c]}
  }
  if(!hit){
   let best=Infinity,at=0
   for(const t of tris){
    const dist=(t.x-x)**2+(t.y-y)**2
    if(dist<best){best=dist;at=t.u}
   }
   hit=[at,at,at,1,0,0];z=a.getZ(at)
  }
  const [u,v,w,k,b,c]=hit
  pos.push(x,y,z+bump);rgb.push(light,light,light)
  weight.push(1,0,0,0);bone.push(head,0,0,0)
  geo.morphAttributes.position.forEach((m,i)=>{
   for(let j=0;j<3;j++)targets[i].push(m.getComponent(u,j)*k+m.getComponent(v,j)*b+m.getComponent(w,j)*c)
  })
 }
 for(const s of [-1,1]){
  const offset=pos.length/3
  for(let i=0;i<=cols;i++){
   const t=i/cols,u=t<peak?t/peak:(1-t)/(1-peak)
   const curve=Math.sin(u*Math.PI*.5)
   const arc=['angle','bold','wing'].includes(id)?.68*u+.32*curve:curve
   const browLift=1.05+1.4*r.stylize+.78*r.eyes+.46*s*Math.sin(r.seed+1)
   const h=h0*(1-t)+h1*t+arch*arc+3.4*r.brows+2.7*r.browArch*(2*t-1)
     +browLift-(male?.85:0)-1.9*smooth((t-.72)/.28)+.63*Math.sin(t*4.4)
     +Math.max(0,thickness-6)*.21
   const width=thickness*1.52*(1+.38*r.browWeight+.105*r.browDensity)
     *(1-taper*.6*t*t)*(.95+.05*smooth(t/.12))*(1-.83*smooth((t-.65)/.36))
   for(let j=0;j<=rows;j++){
    const v=j/rows-.5,lift=1-4*v*v
    const x=(start-1.6+(span+3.8)*t+2*r.spacing+v*(.65+1.6*t))*mul
    point(eye.x+s*x*.001,eye.y+.001*(h+width*v),.00065+.00016*lift+(detail?.00054:0),.91+.09*lift)
    uv.push(t,(j/rows+(s>0?1:0))*.5)
    if(i&&j&&!(slit&&s===1&&Math.abs(t-slit)<(detail?.05:.028))){
     const n=offset+i*(rows+1)+j
     if(s>0)indices.push(n-rows-2,n-1,n,n-rows-2,n,n-rows-1)
     else indices.push(n-rows-2,n,n-1,n-rows-2,n-rows-1,n)
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['color',rgb,3],['skinWeight',weight,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bone,4))
 g.setIndex(indices);g.computeVertexNormals()
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.morphTargetsRelative=true
 g.morphAttributes.position=targets.map(arr=>new T.Float32BufferAttribute(arr,3))
 mesh.material.dispose();mesh.geometry.dispose()
 mesh.geometry=g
 mesh.material=browMaterial(r)
}
