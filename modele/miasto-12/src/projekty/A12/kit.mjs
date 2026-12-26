import * as T from 'three'
import {shape} from '../../sculpt.mjs'
import {drawSweatshirt} from './print.mjs'
const {abs,sin,cos,min,max,exp,PI}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=t=>exp(-t*t),ridge=(d,w)=>bell(d/w)-.7*bell((d+1.23*w)/(.76*w))

export function fabric(mat,paint,n){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d')
 ctx.scale(n/1024,n/1024)
 paint(ctx)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;tex.name='A12 • '+mat.name
 mat.color.set('#ffffff');mat.map=tex;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>tex.dispose())
}
function grain(ctx,denim){
 let state=892
 const rand=()=>((state=(state*1664525+1013904223)>>>0)/4294967296)
 const tile=document.createElement('canvas')
 tile.width=tile.height=100
 const s=tile.getContext('2d')
 for(let x=0;x<100;x++){
  if(denim){
   s.fillStyle='rgba(9,12,41,'+.118*rand()+')';s.fillRect(x,0,1,100)
  }
  for(let y=0;y<100;y++){
   const glow=denim?(x+2*y)%5<2:(x+3*y)%4===0
   s.fillStyle=glow?'rgba(234,232,224,'+rand()*(denim?.22:.1)+')':'rgba(34,30,27,'+rand()*(denim?.19:.084)+')'
   s.fillRect(x,y,1,1)
  }
 }
 ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,1024,1024)
}

// The source jeans use the same planar UVs front and back. Split only
// the shared edge and preserve all rig attributes on the copied vertices.
function charts(g){
 const {position:p}=g.attributes,ix=g.index.array
 const used=[],ids=[],remap=new Int32Array(2*p.count).fill(-1)
 for(let i=0;i<ix.length;i+=3){
  const back=p.getZ(ix[i])+p.getZ(ix[i+1])+p.getZ(ix[i+2])<.062
  for(let j=i;j<i+3;j++){
   const k=ix[j]+(back?p.count:0)
   if(remap[k]===-1){remap[k]=used.length;used.push(k)}
   ids.push(remap[k])
  }
 }
 for(const [name,a] of Object.entries(g.attributes)){
  const attr=new T.BufferAttribute(new a.array.constructor(used.length*a.itemSize),a.itemSize,a.normalized)
  for(let i=0;i<used.length;i++){
   const k=used[i]%p.count
   attr.copyAt(i,a,k)
   if(name==='uv')attr.setX(i,(a.getX(k)+(used[i]>=p.count?1:0))*.5)
  }
  g.setAttribute(name,attr)
 }
 g.setIndex(ids)
}
function jeans(ctx){
 let seed=2104
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
 const dye=ctx.createLinearGradient(0,0,0,950)
 for(const [t,col] of [[0,'#2e3658'],[.32,'#404f7e'],[.57,'#38497a'],[.81,'#36416d'],[.96,'#3d4c77'],[1,'#303a5e']])dye.addColorStop(t,col)
 function seam(fn){
  ctx.save()
  for(const [color,w] of [['#17213b82',4.2],['#858ca064',2.4],['#a8a3988a',1.15]]){
   ctx.strokeStyle=color;ctx.lineWidth=w
   ctx.setLineDash(w>2?[]:[3.5,2.1]);ctx.beginPath();fn();ctx.stroke()
  }
  ctx.restore()
 }
 for(let side=0;side<2;side++){
  ctx.save();ctx.scale(.5,1);ctx.translate(side*1024,0)
  ctx.beginPath();ctx.rect(0,0,1024,1024);ctx.clip()
  ctx.fillStyle=dye;ctx.fillRect(0,0,1024,1024)
  for(const s of [-1,1]){
   const x=512+126*s
   for(const [y,rx,ry,c] of [[311,84,211,'#c7cce919'],[475,77,73,'#c4cce516'],[752,63,176,'#acb8d90e']]){
    ctx.save();ctx.translate(x+s*(y-330)*.089,y);ctx.scale(rx,ry)
    const wear=ctx.createRadialGradient(0,0,.03,0,0,1)
    wear.addColorStop(0,c);wear.addColorStop(1,'#bac3e500')
    ctx.fillStyle=wear;ctx.fillRect(-1,-1,2,2);ctx.restore()
   }
   for(let i=0;i<36;i++){
    const y=i<13?145+i*7:i<24?422+(i-13)*9:769+(i-24)*9
    const a=20+rand()*65+(y-145)*.078,b=66+rand()*59
    ctx.strokeStyle=i%2?'#17244916':'#d0d5ea0f';ctx.lineWidth=1+rand()*3
    ctx.beginPath();ctx.moveTo(512+s*a,y)
    ctx.quadraticCurveTo(512+s*(a+.59*b),y+rand()*33,512+s*(a+b),y-13+19*rand());ctx.stroke()
   }
   if(!side)for(const d of [0,4])seam(()=>{
    ctx.moveTo(512+s*(54+d),109)
    ctx.bezierCurveTo(512+s*(70+d),163,512+s*115,189-d,512+s*169,195-d)
   })
   else for(const d of [0,7])seam(()=>{
    ctx.moveTo(512+s*(45+d),124+d);ctx.lineTo(512+s*(142-d),135+d)
    ctx.lineTo(512+s*(141-d),209-d);ctx.lineTo(512+s*87,233-d)
    ctx.lineTo(512+s*(41+d),205-d);ctx.closePath()
   })
  }
  seam(()=>{ctx.moveTo(512,39);ctx.lineTo(512,242)})
  if(!side)for(const d of [0,6])seam(()=>{
   ctx.moveTo(542+d,60);ctx.lineTo(542+d,182)
   ctx.quadraticCurveTo(541+d,213,512,225+d)
  })
  ctx.setLineDash([3.5,2]);ctx.lineWidth=1.35;ctx.strokeStyle='#938e8569'
  for(const y of [919,925]){ctx.beginPath();ctx.moveTo(120,y);ctx.lineTo(904,y);ctx.stroke()}
  grain(ctx,true)
  ctx.restore()
 }
}
function fleece(x,y,z,p){
 const u=abs(x),side=Math.sign(x)
 const torso=smooth((.254-u)/.068),belt=smooth((1.06-y)/.181)*torso
 const hem=smooth((.924-y)/.07),bias=y+.135*x-.012*cos(24*x)
 const gather=.004*ridge(bias-.927,.038)+.006*ridge(bias-.99,.032)+.0045*ridge(bias-.967-.28*x,.021)+.0018*sin(46*x+7*y)*belt
 const d=.65*(u-.164)-.76*(y-1.312),w=.76*(u-.164)+.65*(y-1.312)
 const sleeve=smooth((u-.189)/.085),wrist=sleeve*smooth((z-.098)/.078)
 const elbow=sleeve*bell((d-.259)/.077)
 const neck=smooth((y-1.304)/.084)*smooth((.145-u)/.063)
 const volume=torso*(.044*smooth((1.365-y)/.22)-.005*hem)+.017*elbow-.146*neck
 const fold=sleeve*(.006*ridge(d-.22+.27*w,.025)+.006*ridge(z-.119-.29*w,.026))
 return p.set(x*(1+volume)+side*(gather*.47*torso*smooth(u/.15)+fold+wrist*.003),
 y+belt*(-.006-.098*x+.005*sin(21*x))-.009*sleeve+.7*fold+neck*(.083*(z-.03)-.002),
 z+(z-.021)*volume+torso*gather*Math.sign(z-.021)*smooth(abs(z-.021)/.089)+.51*fold)
}
function baggy(x,y,z,p){
 const u=abs(x),s=Math.sign(x),leg=smooth((.87-y)/.167)
 const axis=.184-.108*y,dx=u-axis,dz=z-.037*smooth((y-.214)/.299)
 const fore=smooth((dz+.044)/.095)
 // A wide, nearly straight pattern. Ease from the knee down and keep
 // the broad thigh pockets independent of the two lower legs.
 const knee=bell((y-.476)/.15)
 const cuff=smooth((.157-y)/.084)
 const cut=.018*bell((y-.248)/.129)-.086*knee-.116*cuff+.082*smooth((.606-y)/.186)
 const hip=(.009*bell((y-.865)/.103)-.023*bell((y-.671)/.166))*smooth((u-.071)/.129)
 // Lower the fork and allow a broad, continuous panel to hang from the fly.
 const seat=bell((y-.805)/.169)
 const drop=seat*(.073*bell(u/.132)+.017*bell(u/.057))
 const inseam=.29*x*bell(u/.06)*bell((y-.666)/.127)
 const diagonal=y+.44*s*dx+.085*dz
 const fall=.018*ridge(diagonal-.142-.009*s,.026)*smooth((y-.052)/.054)
  +.016*ridge(y-.218-.43*s*dx+.19*dz-.011*s,.029)*(.66+.34*fore)
  +.013*ridge(y-.329+.53*dx-.029*s,.034)*bell((dx+.034)/.083)
  +.009*ridge(y-.101-.19*dx+.09*dz+.007*s,.019)*fore
 const crease=.009*ridge(y-.488-.42*dx+.03*s,.044)
  +.007*ridge(y-.721+.34*dx+.017*s,.027)*fore
  +.005*sin(62*dx+5*y+s)*bell((y-.555)/.271)
 const ripple=fall+crease
 const out=leg*(dx*(cut+ripple*5.7)+.004*bell((y-.4)/.12))*smooth(u/.047)
 // The front sits on the laces. The two sides break lower over the sole.
 const shoe=smooth((.157-y)/.08)
 const toe=smooth((z-.031)/.058)*bell(dx/.072)
 return p.set(x+s*(hip+out)-inseam,y-drop+shoe*(-.011+.039*toe+.005*sin(39*x+20*z+s))
  +leg*.008*sin(19*x+9*z)*bell((y-.209)/.137),
  z+leg*dz*(.48*cut+8.8*ripple-.058*knee)+shoe*(.012+.019*toe)
   +seat*fore*(.013+.011*bell(u/.049))+.004*fore*bell((y-.66)/.13)*sin(77*x+6*y))
}

// Replace the thin folded strip at the neck with a rounded rib edge.
// Follow the original neckline and carry the original weights over to it.
function collar(g,level){
 const p=g.attributes.position
 const n=level?28:56,m=level?3:5
 const groups=Array.from({length:n},()=>[])
 const vertex=i=>new T.Vector3().fromBufferAttribute(p,i)
 for(let i=0;i<p.count;i++){
  if(p.getY(i)<1.32)continue
  const a=Math.atan2(p.getX(i),p.getZ(i)-.023)
  groups[Math.round(n*(1+a/(2*PI)))%n].push(i)
 }
 const radius=i=>Math.hypot(p.getX(i),p.getZ(i)-.023)
 const ring=groups.filter(row=>row.length).map(row=>row.sort((a,b)=>radius(b)-radius(a))[0])
 if(ring.length<12)return 0
 const points=ring.map((i,j)=>{
  const center=vertex(i).multiplyScalar(.56)
  return center.addScaledVector(vertex(ring[(j+1)%ring.length]),.22)
   .addScaledVector(vertex(ring[(j+ring.length-1)%ring.length]),.22)
 })
 const rib=new T.TubeGeometry(new T.CatmullRomCurve3(points,true),n,.0032,m,true)
 const q=rib.attributes.position
 const nearest=Array.from({length:q.count},(_,i)=>{
  const pt=new T.Vector3().fromBufferAttribute(q,i)
  let pick=0,best=Infinity
  for(let j=0;j<points.length;j++){
   const d=pt.distanceToSquared(points[j])
   if(d<best){best=d;pick=j}
  }
  return ring[pick]
 })
 const indices=[],old=g.index.array
 for(let i=0;i<old.length;i+=3)if(p.getY(old[i])<1.32)indices.push(old[i],old[i+1],old[i+2])
 for(const i of rib.index.array)indices.push(p.count+i)
 for(const [name,a] of Object.entries(g.attributes)){
  const attr=new T.BufferAttribute(new a.array.constructor((p.count+q.count)*a.itemSize),a.itemSize,a.normalized)
  attr.array.set(a.array)
  for(let j=0;j<q.count;j++){
   if(name==='position'||name==='normal')attr.copyAt(p.count+j,rib.attributes[name],j)
   else attr.copyAt(p.count+j,a,nearest[j])
   if(name==='color')attr.setXYZ(p.count+j,1,1,1)
  }
  g.setAttribute(name,attr)
 }
 g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere()
 rib.dispose()
 return (indices.length-old.length)/3
}
export function dress(actor){
 const old=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const k=m.material.name
  const mat=m.material,g=m.geometry
  if(k==='Góra • sweatshirt'||k==='812120'){
   const {position:p,color:c}=g.attributes
   if(c)for(let i=0;i<p.count;i++){
    const x=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
    if(x<.32||y>1.17)continue
    const offset=.47*(x-.426)-.42*(y-1.028)+.77*(z-.172)
    const depth=smooth((offset+.042)/.014)
    const base=1-.27*depth-.11*bell((offset+.031)/.005)
    c.setXYZ(i,c.getX(i)*base,c.getY(i)*base,c.getZ(i)*base)
   }
   shape(g,fleece);mat.side=T.DoubleSide;mat.roughness=.91
   if(actor.detail>=2)shape(g,(x,y,z,p)=>{
    const s=Math.sign(x),u=abs(x),arm=smooth((u-.328)/.055)*smooth((1.13-y)/.08)
    const r=(u-.419)*.52-(y-1.014)*.39+(z-.178)*.76
    const neck=smooth((y-1.324)/.066)*smooth((.152-u)/.063)
    const cuff=actor.detail===3?.35:.19
    return p.set(x+s*arm*(u-.419-.52*r)*cuff+x*.072*neck,
     y+arm*((y-1.014+.39*r)*cuff+.005)+neck*.006,
     z+arm*((z-.178-.76*r)*cuff+.011)+.076*neck*(z-.022))
   })
   if(k==='812120')actor.diagnostics.triangles+=collar(g,actor.detail)
   mat.color.set(k==='812120'?'#942924':'#b63229')
   if(k==='Góra • sweatshirt')fabric(mat,ctx=>drawSweatshirt(ctx,g),[2048,1024,512,512][actor.detail])
  }
  // The simplified side seam is an open zigzag detached from both legs.
  if(actor.detail&&k==='414a6e')old.push(m)
  if(['Dół • baggy','373e5c','Szew boczny','Stębnówka'].includes(k)){
   shape(g,baggy);mat.side=T.DoubleSide;mat.roughness=.88
   mat.color.set(k==='Stębnówka'?'#666d81':k==='Dół • baggy'?'#43547d':'#303e5a')
   if(k==='Dół • baggy'){charts(g);fabric(mat,jeans,[2048,1024,512,512][actor.detail])}
  }
  if(['Guma','Podeszwa','Wypustka','Buty','Okucia','Sznurówki'].includes(k)){
   if(k!=='Buty'||!actor.detail)mat.map=null
   mat.color.set(k==='Guma'?'#958b7d':k==='Podeszwa'||k==='Wypustka'?'#e7e2d6':k==='Sznurówki'?'#282834':actor.detail?'#dbdae0':'#151822')
  }
  if(/^Akcesoria_[1-4]$/.test(m.name)&&['be8b59','adacaa','ebdfc9','31323b'].includes(k))old.push(m)
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
}
