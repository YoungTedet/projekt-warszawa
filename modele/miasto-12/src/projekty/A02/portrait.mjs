import {T,form,oval,smooth,bell,color} from '../C06/racing.mjs'
const {cos,sin,abs,sign,PI}=Math
const tau=2*PI
function hair(a){
 const m=a.rig.getObjectByName('Hair_cascade')
 const g=m.geometry,{position:p,color:c}=g.attributes
 const col=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
 const fitted=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1e3,y=p.getY(i)*1e3,z=p.getZ(i)*1e3
  const drape=smooth((1380-y)/234),face=smooth((z-57)/57),s=sign(x)
  const wave=drape*(8*sin(.038*y+.034*x+.021*z)+4*cos(.023*y-.013*z))
  // A shorter lock turns over the right shoulder. Spread the opposite
  // side across the clavicle so the two ends do not hang in parallel.
  const tip=face*smooth((1228-y)/143)
  const cheek=face*bell((y-1331)/64)
  const free=face*bell((y-1216)/88)
  const X=x+wave*.67+3*s*face*drape-6*s*cheek
   +tip*(s<0?-31:6)+free*(.29*(x-76*s)+(s<0?-7:4)+.43*(z-161))
  const Y=y+drape*(4*sin(x*.049)-8*s)+3*sin(y*.02)*face
   +tip*(s<0?39:2)+free*.42*(z-154)
  const Z=z+face*drape*(17+wave)-7*drape*smooth((-z-37)/35)
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  const t=bell((Y-1420)/62)*bell((Z-29)/52)
  const band=bell((Z-29)/27)*smooth((Y-1430)/76)
  fitted.set([(X-s*(13*t+9*band*smooth((abs(X)-40)/35)))*.001,(Y-5*band)*.001,Z*.001],i*3)
  const lift=smooth((1500-Y)/241)
  const balayage=lift*(.062+.084*cos(.168*x+.047*z+.008*y))
  col.setXYZ(i,c.getX(i)*.85+balayage,c.getY(i)*.91+balayage*.88+.023*lift,c.getZ(i)*.98+balayage*.71+.026*lift)
 }
 g.setAttribute('color',col)
 const loose=p.array.slice()
 let current
 const fit=on=>{
  if(on===current)return
  current=on;p.copyArray(on?fitted:loose);p.needsUpdate=true
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 }
 fit(true)
 return fit
}
function headphones(a){
 const d=a.detail,h=form(a,'A02_Sluchawki','Słuchawki • porcelana')
 const china=color('#f7f4ed'),seat=color('#beb6a9'),shade=color('#8d8377'),metal=color('#dad6cc')
 const n=[42,25,15,10][d],m=[10,6,4,3][d]
 // An elliptical head spring and two telescoping yokes. Their seals sit
 // slightly inside the hair so that the ear cups never float off the head.
 h.panel(n,m,(u,v)=>{
  const t=(u-.5)*PI*.979,b=tau*v,r=4.4*cos(b)
  return [sin(t)*(110+r),1429+cos(t)*(133+r),29+12.6*sin(b)]
 },(u,v)=>cos(tau*v)<-.39?seat:china)
 for(const s of [-1,1]){
  const center=108
  const pad=(off,r,tint,n)=>oval(h,[s*(center+off),1418,32],r,tint,n)
  pad(-7,[15,45,38],seat,[22,13,8,6][d])
  pad(7,[13,43,37],china,[24,14,9,7][d])
  if(d<3){
   h.panel([26,14,8][d],d?2:4,(u,v)=>{
    const t=tau*u
    return [s*(111+4*v),1418+42*cos(t),32+36*sin(t)]
   },metal)
   for(const z of [-1,1])h.panel(d?5:12,d?3:6,(u,v)=>{
    const t=u*1.52,r=3.1*cos(tau*v)
    return [s*(108+5*u+r),1419+(43+r)*cos(t),31+z*(38+3*sin(tau*v))*sin(t)]
   },metal)
   if(!d){
    pad(17,[4.1,28,21],metal,18)
    pad(18,[3.5,26,19],china,18)
    for(let i=-1;i<=1;i++)oval(h,[s*129.5,1413+i*5,31],[.67,1.1,1.1],shade,6)
   }
  }
 }
 return h.finish({roughness:.48,metalness:.1})
}
function hoops(a){
 const e=form(a,'A02_Kola','Kolczyki • jasne złoto')
 for(const s of [-1,1]){
  e.panel([28,18,11,8][a.detail],a.detail?3:6,(u,v)=>{
   const t=tau*u,r=1.51*cos(tau*v),q=(24+r)*sin(t)
   return [s*(74+q*.53+1.53*sin(tau*v)),1385+(23+r)*cos(t),67+.85*q]
  },color('#e9c98b'))
 }
 return e.finish({metalness:.61,roughness:.31})
}
function complexion(a){
 a.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {geometry:g,material:mat}=m
  const {position:p,color:c}=g.attributes
  if(!c||!['Cera','Rysy'].includes(mat.name))return
  const out=new T.Float32BufferAttribute(new Float32Array(c.count*3),3)
  for(let i=0;i<c.count;i++){
   const x=abs(p.getX(i)*1e3),y=p.getY(i)*1e3,z=p.getZ(i)*1e3
   const mask=smooth((z-61)/41)
   const lid=mask*bell((x-29)/27)*bell((y-1435)/15)
   const lip=mask*bell(x/19)*bell((y-1383)/7.4)
   const bounce=mask*(.046*bell((x-33)/23)*bell((y-1415)/24)-.051*bell((y-1366)/6.7)*bell(x/17))
   out.setXYZ(i,c.getX(i)+.14*lid+bounce-.025*lip,c.getY(i)+.22*lid+bounce+.042*lip,c.getZ(i)+.21*lid+bounce+.041*lip)
  }
  g.setAttribute('color',out)
 })
}
export function portrait(a){
 complexion(a)
 return {headphones:[headphones(a)],earrings:[hoops(a)],hairFit:hair(a)}
}

