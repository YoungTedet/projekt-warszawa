import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {pivot} from '../../sculpt.mjs'
import {drawPlaid,drawNavy,shirtUV} from './fabric.mjs'
import {moustache} from '../../moustache.mjs'
const source={id:'G02',label:'Zenon',group:'Miasto',base:'m',key:'m-probagb',age:78,height:169,
 photo:'P05/01',top:'shirt',bottom:'regular',hair:'none',shade:'#b9aa99',tc:'#963835',bc:'#223752',
 extras:'overall',print:''}

export const settings={
 source:'G02',base:'m',head:'G02',face:'G02',blend:0,seed:702,height:169,age:.97,
 style:'none',hairColor:'#ada18d',beard:'none',brow:'taper',browWeight:.05,browColor:'#837561',glasses:'none',
 skin:'#f6e5d1',iris:'#6e583c',stylize:.015,build:-.36,shoulders:-.24,legs:.08,arms:-.25,
 waist:-.24,chest:-.16,belly:.21,bodyFat:-.19,definition:-.09,fitness:-.19,upperMuscle:-.16,legMuscle:-.18,thighs:-.21,
 width:-.09,length:.19,chin:.1,chinDepth:.04,jaw:.02,cheeks:-.28,eyes:-.19,brows:-.16,lids:.38,
 nose:.26,noseTip:.29,bridge:.28,mouth:.22,corners:.31,lips:-.33,stubble:.22,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'G02-daleko.glb':'G02.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  dress(actor)
  actor.sample(0)
  actor.root.name='G02_Zenon'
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
const sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
const bell=t=>exp(-t*t),ridge=(d,w)=>bell(d/w)-.74*bell((d+1.4*w)/(.76*w))
const color=s=>new T.Color(s)
function fabric(mat,n,draw){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d')
 ctx.scale(n/1024,n/1024)
 draw(ctx)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;tex.name='G02 • '+mat.name
 mat.color.set('#ffffff');mat.map=tex;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>tex.dispose())
}
function mixed(weighted){
 const map=new Map()
 for(const [v,a] of weighted)for(const [id,w] of v.skin)if(w>0)map.set(id,(map.get(id)||0)+a*w)
 const best=[...map].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const sum=best.reduce((n,k)=>n+k[1],0)
 return best.map(([id,w])=>[id,w/sum])
}
function form(actor,name,label){
 const p=[],col=[],ix=[],uv=[],si=[],sw=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 function panel(n,m,fn,tint,map=(u,v)=>[u,v]){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=p.length/3,u=i/n,v=j/m,[x,y,z,skin=[[head,1]]]=fn(u,v)
   p.push(x*.001,y*.001,z*.001)
   for(let h=0;h<4;h++){si.push(skin[h]?.[0]||0);sw.push(skin[h]?.[1]||0)}
   const c=typeof tint==='function'?tint(u,v):tint
   if(typeof c==='number')col.push(c,c,c)
   else col.push(c.r,c.g,c.b)
   uv.push(...map(u,v))
   if(i<n&&j<m){
    const l=k+m+1
    ix.push(k,l,k+1,l,l+1,k+1)
   }
  }
 }
 function finish(opts={}){
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',p,3],['color',col,3],['uv',uv,2],['skinWeight',sw,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const mat=new T.MeshStandardMaterial({name:label,side:T.DoubleSide,roughness:.89,vertexColors:true,...opts})
  const m=new T.SkinnedMesh(g,mat)
  m.name=name;m.frustumCulled=false;m.castShadow=!mat.transparent;m.receiveShadow=true
  m.bind(actor.skeleton,new T.Matrix4())
  actor.rig.add(m)
  actor.diagnostics.draws++
  actor.diagnostics.triangles+=ix.length/3
  return m
 }
 return {panel,finish}
}

function cloth(mat,draw,d,detail=false){
 fabric(mat,detail?(d?256:512):[1024,512,256,256][d],draw)
 if(mat.map)mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping
}
// Dominant-plane UV charts bound stretch to sqrt(3), even across bent
// sleeves, without needing triplanar shaders or additional draw calls.
function metricUV(g){
 const p=g.attributes.position,ix=g.index.array
 const ids=new Int32Array(3*p.count).fill(-1),order=[],uv=[],out=[]
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(let j=0;j<ix.length;j+=3){
  a.fromBufferAttribute(p,ix[j])
  b.fromBufferAttribute(p,ix[j+1]).sub(a)
  c.fromBufferAttribute(p,ix[j+2]).sub(a)
  const n=b.cross(c),ax=abs(n.x),ay=abs(n.y),az=abs(n.z)
  const chart=az>=ax&&az>=ay?0:ax>=ay?1:2
  for(let k=j;k<j+3;k++){
   const i=ix[k],key=i+chart*p.count
   if(ids[key]===-1){
    const u=chart===1?p.getZ(i):p.getX(i)
    const v=chart===2?p.getZ(i):p.getY(i)
    ids[key]=order.length;order.push(i)
    uv.push(.5+u/.4,.5-v/.4)
   }
   out.push(ids[key])
  }
 }
 for(const [name,src] of Object.entries(g.attributes)){
  if(name==='uv')continue
  const attr=new T.BufferAttribute(new src.array.constructor(order.length*src.itemSize),src.itemSize,src.normalized)
  for(let i=0;i<order.length;i++)attr.copyAt(i,src,order[i])
  g.setAttribute(name,attr)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(out)
}
// Use a narrow band of candidate faces for each ray in bind space. On the
// front, back and shoulders this keeps the strap stitched to the moving armhole.
function project(g,axis='y',filter=()=>true){
 const {position:p,skinIndex,skinWeight}=g.attributes,ix=g.index.array
 const pts=Array.from({length:p.count},(_,i)=>{
  const v=new T.Vector3().fromBufferAttribute(p,i).multiplyScalar(1000)
  v.skin=Array.from({length:4},(_,j)=>[skinIndex.getComponent(i,j),skinWeight.getComponent(i,j)])
  return v
 })
 const bins=new Map(),unit=16
 for(let i=0;i<ix.length;i+=3){
  const a=pts[ix[i]],b=pts[ix[i+1]],c=pts[ix[i+2]]
  if(!filter(a)&&!filter(b)&&!filter(c))continue
  const lo=Math.floor(min(a[axis],b[axis],c[axis])/unit)
  const hi=Math.floor(max(a[axis],b[axis],c[axis])/unit)
  for(let j=lo;j<=hi;j++){
   if(!bins.has(j))bins.set(j,[])
   bins.get(j).push([a,b,c])
  }
 }
 const ray=new T.Ray(),hit=new T.Vector3(),w=new T.Vector3()
 return (x,y,z,dx,dy,dz,h=0)=>{
  ray.origin.set(x,y,z);ray.direction.set(dx,dy,dz).normalize()
  const bin=bins.get(Math.floor(ray.origin[axis]/unit))||[]
  let best=Infinity,skin
  for(const [a,b,c] of bin){
   if(!ray.intersectTriangle(a,b,c,false,hit))continue
   const d=hit.distanceTo(ray.origin)
   if(d>=best||!T.Triangle.getBarycoord(hit,a,b,c,w))continue
   best=d
   skin=mixed([[a,w.x],[b,w.y],[c,w.z]])
  }
  if(!skin){
   let score=Infinity
   for(const a of pts){
    if(!filter(a))continue
    const dist=ray.distanceSqToPoint(a)
    if(dist>=score)continue
    score=dist;skin=a.skin
    best=a.clone().sub(ray.origin).dot(ray.direction)
   }
  }
  return [...ray.at(best+h,hit).toArray(),skin]
 }
}
// Soft compression ridges in the plane bisecting the elbow. The inner
// sleeve bunches where the joint closes, the outer edge stays under tension.
function elbowFrame(sk,side){
 const joint=side<0?'Right':'Left'
 const at=k=>pivot(sk,joint+k).multiplyScalar(1000)
 const o=at('ForeArm'),upper=o.clone().sub(at('Arm')).normalize(),lower=at('Hand').sub(o).normalize()
 const axis=upper.clone().add(lower).normalize()
 const outward=new T.Vector3(-side*axis.y,side*axis.x,0).normalize()
 const facing=axis.clone().cross(outward).multiplyScalar(side)
 const point=new T.Vector3()
 return (x,y,z,d)=>{
  point.set(x,y,z).sub(o)
  const t=point.dot(axis)
  const scale=smooth((t+165)/80)*smooth((150-t)/64)
  if(!scale)return null
  const w=point.dot(outward),h=point.dot(facing)-.375*(Math.hypot(t,35)-25)
  const r=Math.hypot(w,h),u=w/r,v=h/r
  if(!(r>15&&r<83))return null
  const asym=side*3.2+u*(8*v+3.1*side)
  const face=.55+.45*v,inside=smooth(.6+v*.49)
  const crease=
    (4.9+1.6*face)*ridge(t+50+15*u+asym,15)*
      (.71+.29*u)+
    (5.7+2.1*face)*ridge(t+15-11*u+asym+6*v,11.8)+
    (5.1+2.3*face)*ridge(t-19+18*u+asym-4*v,12.5)*
      (.84-.16*u)+
    5.3*ridge(t-53+9*u+asym-9*v,15)+
    3.8*ridge(t-104-18*u+asym,17)+
    3.6*ridge(t+103-18*u-8*v,22)
  const amount=scale*(.48+.52*inside)*(1-.24*smooth((u-.35)/.64))*[1,.61,.43,.32][d]
  const fullness=scale*(3.3+1.3*u+1.6*face)
  const shift=fullness+amount*9*Math.tanh(crease/9)
  point.copy(outward).multiplyScalar(u).addScaledVector(facing,v)
   .addScaledVector(axis,-.35*v*Math.tanh(t/44)).multiplyScalar(shift)
  return [point.x,point.y,point.z,amount*(.029*crease-.068)]
 }
}
function tailor(mesh,shirt,d){
 const g=mesh.geometry,{position:p,color:c}=g.attributes
 const arms=shirt&&[-1,1].map(s=>elbowFrame(mesh.skeleton,s))
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,a=abs(x),s=Math.sign(x)
  let X=x,Y=y,Z=z,tone=.95
  if(shirt){
   const torso=smooth((243-a)/47),tuck=smooth((1092-y)/125)*torso
   const side=smooth((a-30)/135)
   const pleat=(4*ridge(y-1100+s*9-.39*a,18)+5*ridge(y-1055+.24*a+s*5,14)
    +5*ridge(y-1032-.21*a-s*11,14))*side
   const drape=(2.7*sin(x*.081-y*.014)+2.4*sin(.043*x+y*.006))*bell((y-1060)/87)
   const tuckIn=smooth((984-y)/85)*torso*(d===3?.24:.051)
   X=x*(1-.299*tuck-.036*torso-tuckIn)+s*pleat*side*torso*.52
   Z=29+(z-29)*(1-.371*tuck-.048*torso-tuckIn)+torso*(drape+pleat)*Math.sign(z-29)
   const cinch=torso*smooth((z+31)/84)*smooth((1150-y)/101)*smooth((y-963)/81)
   X*=1-.042*cinch
   Z-=.053*(Z-29)*cinch
   Y+=smooth((990-y)/120)*torso*(d===3?42:19)
   const r=(a-447)*.51-(y-1050)*.49+(z-177)*.707,sleeve=smooth((a-217)/101)
   const bend=4.2*ridge(r+79-.31*(y-1100),13)+5.2*ridge(r+130+.37*(z-87),15)
    +4*ridge(r+176-.21*(y-1140)+s*8,15)+3.6*ridge(r+208+.22*(z-67),14)
   const b=sleeve*(.008*bend+.11*bell((r+50)/41)-.046)*smooth((1310-y)/126)
   const cuff=sleeve*smooth((r+75)/58)*14
   X+=s*((a-447-.51*r)*b-.51*cuff)
   Y+=(y-1050+.49*r)*b+.49*cuff
   Z+=(z-177-.707*r)*b-.707*cuff
   tone+=.015*(pleat+drape)*torso+.014*bend*sleeve-.18*tuck
   if(a>196){
    const fold=arms[+(x>0)](x,y,z,d)
    if(fold){X+=fold[0];Y+=fold[1];Z+=fold[2];tone+=fold[3]}
   }
   if(a>315&&r>-75){
    // Taper the original flannel under the turnback in the wrist frame.
    // Use identical hand weights on the last ring of both fabrics.
    const limb=s<0?'Right':'Left'
    const end=pivot(mesh.skeleton,limb+'Hand').multiplyScalar(1000)
    const axis=end.clone().sub(pivot(mesh.skeleton,limb+'ForeArm').multiplyScalar(1000)).normalize()
    const v=new T.Vector3(X,Y,Z).sub(end),depth=v.dot(axis)
    const radial=v.clone().addScaledVector(axis,-depth)
    const reach=smooth((depth+77)/40)
    const radius=26+4*sat((-depth-16)/23)
    v.addScaledVector(radial,reach*min(0,radius/radial.length()-1)).add(end)
    X=v.x;Y=v.y;Z=v.z
    if(depth>-45){
     const hand=mesh.skeleton.bones.findIndex(b=>b.name===limb+'Hand')
     const forearm=mesh.skeleton.bones.findIndex(b=>b.name===limb+'ForeArm')
     const t=.31*sat((depth+36)/34)**1.55+.04
     g.attributes.skinIndex.setXYZW(i,hand,forearm,0,0)
     g.attributes.skinWeight.setXYZW(i,t,1-t,0,0)
    }
   }
  }else{
   const waist=smooth((879-y)/-99)
   const cx=111+(880-y)*.089,lat=a-cx
   const fold=6*ridge(y-509-s*11+.36*lat,17)+4*ridge(y-464-.4*lat+7*s,18)
    +4.6*ridge(y-147+.24*lat-12*s,13)+3*ridge(y-199-.34*lat,19)
    +4*ridge(y-789+.37*a+14*s,17)+4*ridge(y-734-.2*a,22)
   const taper=smooth((835-y)/130)
   X=x*(1+.078*waist)+s*(-.093*lat*taper+fold*.38*smooth((lat+60)/118))
   Z=34+(z-34)*(1+.137*waist-.041*taper)+fold*Math.sign(z-34)
   tone+=.023*fold
  }
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  if(c){const k=sat((.38+.6*c.getX(i))*tone);c.setXYZ(i,k,k,k)}
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 mesh.material.side=T.DoubleSide;mesh.material.roughness=shirt?.91:.84
 mesh.material.color.set(shirt?'#86382f':'#15253d')
}
// Open the V on the front panel while keeping the original skin weights.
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
 const half=v=>(v.y-1311)*.393
 // Turn the high, formerly closed shirt edge in beneath the collar stand.
 // The second plane follows the oblique climb towards the shoulder.
 const seat=v=>36.4+.98*(v.y-1385)-max(0,49-v.z)*1.09
 for(let i=0;i<ix.length;i+=3){
  const a=all[ix[i]],b=all[ix[i+1]],c=all[ix[i+2]]
  if(a.z+b.z+c.z<109||[1,-1].some(s=>[a,b,c].every(v=>s*v.x>=max(half(v),seat(v))))){
   out.push(a.i,b.i,c.i);continue
  }
  for(const s of [-1,1]){
   const open=split(split([a,b,c],v=>s*v.x),v=>s*v.x-half(v))
   const poly=split(open,v=>s*v.x-seat(v))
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

function overalls(actor,shirt,pants){
 const d=actor.detail
 const bib=form(actor,'G02_Karczek','Karczek • kombinezon roboczy')
 const straps=form(actor,'G02_Szelki','Szelki • wzmocnienia')
 const buckles=form(actor,'G02_Klamry','Klamry • oksydowane')
 const belt=form(actor,'G02_Pas','Pas • roboczy')
 const torso=project(shirt,'y',p=>abs(p.x)<235&&p.y>862&&p.y<1301)
 const waist=project(pants,'y',p=>p.y>843)
 const shoulder=project(shirt,'x',p=>p.y>1080&&abs(p.x)<187)
 const px=(a,y)=>[0,y,28,sin(a),0,cos(a)]
 const column=(a,y,h=0)=>{
  const t=torso(...px(a,max(1052,y)),h),w=1-smooth((y-978)/74)
  if(!w)return t
  const p=waist(...px(a,min(y,975)),h)
  p[1]=y
  return [p[0]*w+t[0]*(1-w),y,p[2]*w+t[2]*(1-w),mixed([[{skin:p[3]},w],[{skin:t[3]},1-w]])]
 }
 const N=[80,44,28,20][d],rows=[15,9,6,5][d]
 // The bib tucks behind a shallow rolled waistband and shares its exact
 // arc and body weights. Both ends of the band return into the trousers.
 const frontArc=a=>smooth((1.83-abs(a))/.9)
 const level=a=>950-8*cos(a)+1.4*sin(4*a+.7)+frontArc(a)*(2.2*sin(4.2*a-.47)-1.4*sin(7*a))
 const band=(u,v,h=0)=>{
  const a=u===1?-PI:(u-.5)*tau
  const fold=sin(PI*v)**.38
  const ripple=frontArc(a)*(.85*sin(7*a-2*v)+.55*sin(11*a+1.7*v))
  return column(a,level(a)+36*v,h+1.7+(4.4+ripple)*fold+v*1.35)
 }
 belt.panel(N,d?4:7,band,(u,v)=>(.64+.47*sin(PI*v)**.42)*(1-.13*frontArc((u-.5)*tau)),(u,v)=>[u*2,v])
 if(d<2)for(const edge of [0,1]){
  belt.panel(N,1,(u,v)=>band(u,edge,-v*(edge?4.8:2.9)),.46,(u,v)=>[2*u,.16+.15*v])
 }
 for(const a of [-.88,.88,-2.36,2.36]){
  belt.panel(d?1:3,d?2:6,(u,v)=>band(.5+(a+(u-.5)*.117)/tau,v,.9+1.4*sin(v*PI)),
   (u,v)=>.85+.22*sin(PI*u),(u,v)=>[u*.039,v])
 }
 const top=a=>{
  const front=smooth((1.33-abs(a))/.52),back=smooth((abs(a)-1.77)/.81)
  return 1032+front*(173+16*abs(sin(a)))+back*155+3*sin(7*a+.3)
 }
 const gathered=(a,y)=>{
  const front=frontArc(a)
  if(!front)return 0
  const shift=sin(3.2*a-.66)
  return front*smooth((y-978)/26)*(
   3.9*ridge(y-1002-6*shift+6*sin(6.7*a),12.8)+
   2.9*ridge(y-1036+11*shift-16*a,15)*(.72+.28*sin(4*a))+
   2.3*ridge(y-1070-17*sin(2.6*a),18)*smooth((abs(a)-.24)/.54))
 }
 const shell=(a,y,h=0)=>{
  const fold=3*ridge(y-1045-12*sin(a*2.7),15)+2.4*ridge(y-1114+18*sin(a*1.9),14)
  const fit=smooth((y-975)/56)
  return column(a,y,h+1.05+fit*(7.45+fold+[0,1.3,4,8][d])+gathered(a,y))
 }
 const shape=(u,v,h=0)=>{
  const a=u===1?-PI:(u-.5)*tau
  const low=level(a)+10
  return shell(a,low+(top(a)-low)*v,h)
 }
 bib.panel(N,rows,shape,(u,v)=>{
  const a=(u-.5)*tau,y=(level(a)+10)*(1-v)+top(a)*v
  const shade=.92+.06*sin(22*v+4*u)-.12*bell((v-.67)/.063)*bell((u-.5)/.105)
  return shade-.13*frontArc(a)*smooth((1102-y)/108)+.021*gathered(a,y)
 },
  (u,v)=>[u*2.75,.65*v])
 straps.panel(N,2,(u,v)=>{
  const a=u===1?-PI:(u-.5)*tau
  return shell(a,top(a)-13+13*v,1.3+1.1*sin(PI*v))
 },(u,v)=>v===0?.55:v===1?.92:1.13,(u,v)=>[v,u*3.2])
 if(d<2)straps.panel(N,1,(u,v)=>shape(u,1,1.3-(9.5+2*d)*v),.49,(u,v)=>[.18+.1*v,u*3.2])
 // Front patch pocket. The bellow has a central tuck, and a separate
 // slightly arched flap with two dull press studs.
 const pucker=(u,v)=>
  .88*ridge(v-.49+.31*(u-.5)+.058*sin(6*u),.112)+
  .77*ridge(v-.78-.17*(u-.5)+.043*sin(9*u),.106)+
  .57*ridge(u-.39-.082*v,.096)
 const pocket=(u,v,flap=false)=>{
  const edge=abs(u*2-1),a=(u-.5)*(flap?1.128:1.076)
  const pull=sin(PI*u)*sin(2.6*PI*u-1.6*v)
  const y=(flap?1181-3*sin(PI*u)-v*(50-10*edge**4):1163-(119-12*edge**4)*v)+3.6*pull+3*(u-.5)
  const h=flap?6+15*v+3*sin(PI*u)+3.1*pull*v:
   3+sin(PI*v)**.36*sin(PI*u)**.45*(9+3.45*pucker(u,v))
  return shell(a,y,h)
 }
 const n=[14,9,5,4][d]
 for(const flap of [false,true])straps.panel(n,flap?Math.ceil(n/3):n,(u,v)=>pocket(u,v,flap),
  (u,v)=>flap?.96+.17*sin(PI*v):(.79+.22*sin(PI*u)+.106*pucker(u,v))*(1-.43*bell((v-.29)/.086)))
 function stud([x,y,z,skin],r=4.2,h=2,s=0){
  buckles.panel([12,8,6,5][d],d?1:2,(u,v)=>{
   const q=r*(1-v)
   return [x+q*cos(u*tau),y+q*sin(u*tau),z-q*s*sin(u*tau)+h+1.22*sin(v*PI),skin]
  },(u,v)=>color(v?'#99927e':'#564f42'))
 }
 for(const s of [-1,1]){
  const strap=(u,v,h=0)=>{
   const a=-.287+3.99*v
   const x=s*(116+(u-.5)*37-53*smooth((v-.58)/.42)+5*sin(v*PI))
   const rise=[1.8,2.5,3.8,5][d]+12*smooth((.255-v)/.22)+13*smooth((v-.73)/.26)
   return shoulder(x,1240,7,0,sin(a),cos(a),h+rise+.49*sin(u*PI))
  }
  const steps=[43,25,17,13][d]
  straps.panel(d?2:5,steps,strap,(u,v)=>.82+.31*sin(u*PI))
  if(d<2)for(const edge of [0,1])straps.panel(1,steps,(u,v)=>strap(edge,v,-u*(3.25+d)),.53,
   (u,v)=>[.21+u*.14,v])
  // Steel adjuster and fabric return loop, projected onto the strap.
  for(const [x0,x1,y0,y1] of [[-.057,1.057,.072,.081],[-.057,1.057,.107,.116],
    [-.057,.035,.079,.109],[.965,1.057,.079,.109],[.02,.98,.091,.098]]){
   buckles.panel(d?1:3,2,(u,v)=>strap(x0+(x1-x0)*u,y0+(y1-y0)*v,2.7+sin(v*PI)*.92),
    (u,v)=>color(v===.5?'#bbb5a2':'#66665e'))
  }
  straps.panel(3,d?2:4,(u,v)=>strap(u,.078+.025*v,2+1.8*sin(PI*v)),.87)
  stud(strap(.5,.019),5.6,1.7)
  stud(pocket(s<0?.125:.875,.70,true),3.7,1.8,.22)
 }
 const waistband=belt.finish({color:'#16263d'})
 const shellMesh=bib.finish({color:'#15253d'})
 const hardware=straps.finish({color:'#172944'})
 buckles.finish({roughness:.37,metalness:.44})
 cloth(waistband.material,ctx=>{
  drawNavy(ctx)
  ctx.globalAlpha=.6
  ctx.fillStyle='#192132'
  for(const y of [114,851]){
   ctx.fillRect(0,y,1024,27)
   ctx.fillStyle='#7d8391'
   for(let x=0;x<1024;x+=12)ctx.fillRect(x,y+24,8,13)
   ctx.fillStyle='#192132'
  }
 },d,true)
 cloth(shellMesh.material,drawNavy,d)
 cloth(hardware.material,ctx=>{
  drawNavy(ctx)
  ctx.strokeStyle='#0a1424';ctx.lineWidth=28;ctx.strokeRect(13,13,998,998)
  ctx.strokeStyle='#758197';ctx.globalAlpha=.72;ctx.lineWidth=7;ctx.setLineDash([15,10])
  ctx.strokeRect(39,39,946,946)
  ctx.strokeStyle='#8391a7';ctx.globalAlpha=.36;ctx.strokeRect(68,68,888,888)
 },d,true)
}
function dress(actor){
 let skin,shirt,pants
 const old=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(/^(Akcesoria_|Pasmanteria_i_zapięcia_|Przeszycia_nogawek_)/.test(m.name))old.push(m)
  if(m.material.name==='Cera')skin=m
  if(m.material.name==='Góra • shirt')shirt=m
  if(m.material.name==='Dół • regular')pants=m
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
 tailor(shirt,true,actor.detail);tailor(pants,false,actor.detail)
 overalls(actor,shirt.geometry,pants.geometry)
 details(actor,shirt.geometry)
 actor.diagnostics.triangles+=cut(shirt.geometry)
 shirtUV(shirt);metricUV(pants.geometry)
 cloth(shirt.material,drawPlaid,actor.detail)
 cloth(pants.material,drawNavy,actor.detail)
 character(actor,skin)
}
function details(actor,g){
 const d=actor.detail
 const edge=form(actor,'G02_Lamowki','Flanela • listwa i kołnierzyk')
 const odds=form(actor,'G02_Sciagacze','Podkoszulek • mankiety i guziki')
 const torso=project(g,'y',v=>abs(v.x)<190&&v.z>10)
 const neckline=project(g,'y',v=>v.y>1300&&abs(v.x)<195)
 const front=(x,y,h=0)=>torso(x,y,0,0,0,1,h)
 const n=[14,9,7,5][d]
 function button([x,y,z,skin],r=5){
  odds.panel(n,d?1:2,(u,v)=>[x+r*cos(tau*u)*(1-v),y+r*sin(tau*u)*(1-v),z+.85+sin(v*PI)*.92,skin],
   (u,v)=>color(v?'#c9ae84':'#866e50'))
  if(!d)for(const s of [-1,1]){
   odds.panel(4,1,(u,v)=>[x+1.3*s+v*.78*cos(u*tau),y+v*.78*sin(u*tau),z+1.89,skin],color('#44372d'))
  }
 }
 const placket=(u,v)=>{
  const y=973+341*v
  return front((u-.5)*27,y,1.9+.75*sin(PI*u))
 }
 edge.panel(d?2:4,[32,17,10,7][d],placket,u=>.67+.34*sin(PI*u),(u,v)=>[u*.07,v*.86])
 for(const y of [1010,1084,1158,1232,1306])button(front(0,y,3.8))
 const bone=n=>actor.skeleton.bones.findIndex(b=>b.name===n)
 const neck=bone('Neck'),spine=bone('Spine2')
 const tee=(u,v,h=0)=>{
  const x=(u-.5)*116,y=1299+v*(75+.005*x*x),z=101-17*v-4*sin(PI*v)-.0039*x*x
  return [x,y,z+h,[[neck,.31*v],[spine,1-.31*v]]]
 }
 odds.panel(d?4:9,3,tee,(u,v)=>color('#d3c8ad').multiplyScalar(.69+.19*v))
 odds.panel(d?4:10,2,(u,v)=>tee(u,.924+.076*v,1.7),color('#e1d4b8'))
 for(const s of [-1,1]){
  const hem=(u,v)=>{
   const y=1310+79*v-7*u*smooth((v-.79)/.2)
   const join=smooth((v-.79)/.21)
   return front(s*((y-1311)*.393-1+24*u+.52*join),y,3+1.6*sin(PI*u)-1.7*smooth((v-.59)/.34)+.65*join)
  }
  edge.panel(d?2:4,d?5:10,hem,u=>.74+.28*sin(PI*u),(u,v)=>[u*.06,v*.215])
  if(s<0)button(hem(.57,.53),4.6)
  const stand=(u,v)=>{
   const a=.39+v*(PI-.39),q=smooth((a-.34)/1.32),back=smooth((a-1.6)/1.33)
   const y=1396+57*q-7*back-5*bell(v/.115)
   const dx=s*sin(a),dz=cos(a),h=1.65+sin(PI*u)*2.1
   const at=neckline(0,y-27,14,dx,0,dz,h)
   const x0=dx*72,z0=14+(76-16*back+10*bell(v/.155))*dz
   const inset=max(0,abs(at[0])-92)
   at[0]-=s*inset
   const w=.39+.18*q-.12*back
   const root={skin:[[neck,w],[spine,1-w]]},base={skin:at[3]}
   const corner=bell(v/.062)*(1-u)
   return [x0*(1-u)+at[0]*u+s*corner*2.7,y-(27-.47*inset)*u-2*corner,z0*(1-u)+at[2]*u-3.1*corner,mixed([[root,1-u],[base,u]])]
  }
  edge.panel(d?2:4,[18,11,7,5][d],stand,u=>.68+.26*sin(PI*u),(u,v)=>[u*.083,v*.52])
  if(d>=2)edge.panel(1,7,(u,v)=>{
   const [x,y,z,weights]=stand(1,v)
   return [x*(1-.46*u),y-23*u,z*(1-.27*u),weights]
  },.52,(u,v)=>[u*.07,v*.52])
  const lapel=(u,v)=>{
   const x=s*(30+36*u+(29-8*u)*v)
   const y=1388+33*u-(69-13*u)*v
   const roll=smooth(1-v*2.16)
   const a=front(x,y,(d?2.45:1.55)+3.6*sin(v*PI)+1.2*sin(PI*u))
   const at=stand(0,.249*u)
   for(let i=0;i<3;i++)a[i]+=(at[i]-a[i])*roll
   a[2]+=2.6*bell((v-.19)/.19)
   a[3]=mixed([[{skin:a[3]},1-roll],[{skin:at[3]},roll]])
   return a
  }
  edge.panel(d?3:6,d?5:10,lapel,(u,v)=>.73+.25*sin(PI*u)+.07*sin(PI*v),(u,v)=>[u*.108,v*.183+.03*u])
  if(d<2)edge.panel(d?3:6,1,(u,v)=>{
   const p=lapel(u,1)
   p[2]-=v*(d?4:3.3)
   return p
  },.48,(u,v)=>[u*.108,.183+.03*u-.012*v])
  const limb=s<0?'Right':'Left'
  const hand=limb+'Hand',forearm=limb+'ForeArm'
  const end=pivot(actor.skeleton,hand).multiplyScalar(1000)
  const dir=end.clone().sub(pivot(actor.skeleton,forearm).multiplyScalar(1000)).normalize()
  const a=new T.Vector3(0,1,0).cross(dir).normalize(),b=dir.clone().cross(a)
  const cuff=(u,v)=>{
   const theta=v*tau
   const dist=-2-34*u+1.28*sin(theta*2)
   const r=(d>1?32:30)+u*4+1.3*sin(PI*u)**.55+.71*sin(3*theta+.47)
   const xyz=end.clone().addScaledVector(dir,dist).addScaledVector(a,r*cos(theta)).addScaledVector(b,r*sin(theta)-.75)
   const t=.31*(1-u)**1.55+.04
   return [...xyz.toArray(),[[bone(hand),t],[bone(forearm),1-t]]]
  }
  odds.panel(d?4:7,[21,14,10,8][d],cuff,(u,v)=>color('#554b41').multiplyScalar(.63+.45*sin(PI*u)**.5+.07*sin(58*v)))
  odds.panel(1,[21,14,10,8][d],(u,v)=>{
   const [x,y,z,skin]=cuff(0,v)
   return [...new T.Vector3(x,y,z).lerp(end,.39*u).toArray(),skin]
  },color('#433931'))
  odds.panel(1,[21,14,10,8][d],(u,v)=>{
   const [x,y,z,skin]=cuff(1,v)
   const centre=end.clone().addScaledVector(dir,-36)
   return [...new T.Vector3(x,y,z).lerp(centre,.36*u).toArray(),skin]
  },color('#453e37'))
 }
 const trim=edge.finish({color:'#792e25'})
 cloth(trim.material,drawPlaid,d)
 odds.finish()
}
// A graded base for the short, brushed-back hair. The upper 6% of the
// atlas contains the narrow free fibres sampled by the lifted strips.
function silverTexture(d){
 const w=[768,384,192,128][d],h=w/2
 const data=new Uint8Array(w*h*4)
 let seed=1209
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
 const noise=Float32Array.from({length:4096},()=>rand()-.5)
 function stripe(x){
  const k=Math.floor(x),u=x-k
  return noise[k&4095]*(1-u)+noise[(k+1)&4095]*u
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),u=(x+.5)/w,v=((y+.5)/h-.073)/.927
  if(v<0){
   const f=sat(1-abs(v+.037)*37)
   data[i]=251;data[i+1]=250;data[i+2]=243
   data[i+3]=Math.round(216*f*smooth(u*6)*smooth((1-u)*7))
   continue
  }
  const swept=v+.26*u-.066*sin(6.7*u+v*1.38)+.009*sin(18*u+v*9)
  const flow=swept+.006*sin(21*swept-31*u)
  const fine=stripe(441*flow+.41*sin(42*u+v*38))
  const lock=stripe(61*flow+1.1*sin(7*u+3*v))
  const fly=stripe(239*(v+.38*u-.06*sin(8*u+v)))
  const hairline=u-.014-.059*bell((v-.59)/.23)-.045*lock-.056*fine
  const root=smooth(hairline/.15)
  const top=smooth((1-v-.012+.061*lock+.055*fly)/.221)
  const base=smooth((v-.015+.036*lock+.049*fine)/.158)
  const strand=.38*lock+.51*fine+.26*fly+.085*(rand()-.5)
  const a=sat(root*top*base*(.91+.13*lock)+strand*.29)
    *smooth(u*64)*smooth(v*42)*smooth((1-v)*42)
  const c=max(92,min(253,171+40*v+99*strand))
  data[i]=c+2;data[i+1]=c-1;data[i+2]=c-7;data[i+3]=Math.round(255*a)
 }
 const map=new T.DataTexture(data,w,h)
 map.name='Zenon • siwe kosmyki'
 map.generateMipmaps=true;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
function silver(actor,skin){
 const d=actor.detail
 const probe=project(skin.geometry,'y',v=>v.y>1450&&abs(v.x)<98)
 const hair=form(actor,'G02_Siwizna','Siwizna • skronie i potylica')
 const root=color('#857d72'),tips=color('#ebe9e2')
 const sample=(s,u,v,lift=0)=>{
  const crown=smooth((v-.5)/.52),front=1-u
  const a=1.023+u*(PI-1.023)+front*(.436*crown+.065*bell((v-.42)/.24)-.051*sin(8*v+.34*s))
  const low=1522-53*smooth((a-1.67)/.79)+29*bell((a-1.53)/.31)-3*bell((a-1.08)/.12)
  const high=1634+4*front+3*sin(5*a)-6*bell((a-1.25)/.29)
  const y=low+(high-low)*v
  const dep=sin(PI*v)**.44*smooth(u*13)
  const h=[.71,1.58,2.4,4.05][d]+dep*(2.27+.79*sin(24*u+2*v)+.48*sin(43*u+7*v))+lift
  return probe(0,y,35,s*sin(a),0,cos(a),h)
 }
 let seed=37
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
 for(const s of [-1,1]){
  hair.panel([27,15,11,9][d],[12,8,7,6][d],(u,v)=>sample(s,u,v),
   (u,v)=>.73+.16*v+.09*rand(),(u,v)=>[u,.073+.927*v])
  const count=[152,42,11,0][d]
  for(let i=0;i<count;i++){
   const x=.01+rand()**2*.91,y=.105+rand()*.846,len=.068+.126*rand()
   const width=.0038+.007*rand(),drop=.038+.116*rand()
   const tilt=.018+.035*rand(),tint=root.clone().lerp(tips,.15+.84*rand())
   hair.panel(d?3:5,1,(u,v)=>{
    const a=min(1,x+len*u)
    const b=sat(y-drop*u+tilt*sin(PI*u)+(v-.5)*width*(.23+.77*sin(PI*u)))
    return sample(s,a,b,-.19+1.06*sin(PI*u))
   },u=>tint.clone().multiplyScalar(.82+.18*u),(u,v)=>[u,.021+.032*v])
  }
 }
 const map=silverTexture(d)
 const m=hair.finish({roughness:.83,transparent:true,opacity:.99,alphaTest:.022,
  depthWrite:false,forceSinglePass:true,map})
 m.material.addEventListener('dispose',()=>map.dispose())
}
function character(actor,skin){
 silver(actor,skin)
 const d=actor.detail
 const eye=pivot(actor.skeleton,'LeftEye').add(pivot(actor.skeleton,'RightEye')).multiplyScalar(.5)
 const model=moustache(settings,skin,eye,76)
 if(model){
  const g=model.geometry,p=g.attributes.position
  // Keep the whiskers close to the upper lip and let the smile drive them.
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),t=abs(x)/.033
   p.setY(i,p.getY(i)+.0045*t*t+.00032*sin(2800*x))
   p.setZ(i,p.getZ(i)-.0012*(1-t*t))
  }
  g.computeVertexNormals()
  if(d>=2){
   const keep=[],last=p.count-1
   const rows=[0,1,5,9,13,17,21,23,24],sides=[0,3,6]
   const id=(r,j)=>r===0?0:r===24?last:(r-1)*7+1+j
   if(last===162){
    for(let i=1;i<rows.length;i++)for(let j=1;j<sides.length;j++){
     const a=id(rows[i-1],sides[j-1]),b=id(rows[i],sides[j-1])
     const c=id(rows[i-1],sides[j]),e=id(rows[i],sides[j])
     if(a!==c)keep.push(a,b,c)
     if(b!==e)keep.push(c,b,e)
    }
    g.setIndex(keep)
   }
  }
  model.material.color.set('#aa9c88')
  model.name='Beard';model.frustumCulled=false;model.castShadow=true;model.receiveShadow=true
  actor.rig.add(model);actor.diagnostics.draws++;actor.diagnostics.triangles+=g.index.count/3
  const morph={reset(){},update(){
   for(let i=0;i<model.morphTargetInfluences.length;i++)model.morphTargetInfluences[i]=skin.morphTargetInfluences[i]||0
  }}
  actor.attachments.add(morph)
 }
 const {position:p,color:c}=skin.geometry.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,a=abs(x),y=p.getY(i)*1000-1544,z=p.getZ(i)*1000
  if(a<82&&y>-116&&y<96&&z>75){
   const crease=bell((a-24+.41*(y+51))/2.7)*bell((y+54)/19)
   const frown=bell((a-3-.088*y)/1.9)*bell((y-18)/13)
   const eyelid=bell((y+12-.017*(a-29)**2)/3.3)*bell((a-30)/18)
   const cheek=bell((y+36)/13)*bell((a-41)/19)
   const fold=bell((a-34+.12*(y+78))/2.6)*bell((y+84)/18)
   const fade=smooth((z-75)/41),k=fade*(.21*crease+.2*frown+.22*eyelid+.21*fold)
   c.setXYZ(i,c.getX(i)*(1-k*.87),c.getY(i)*(1-k-.05*cheek),c.getZ(i)*(1-k*1.04-.04*cheek))
  }
 }
 const mat=skin.material,previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  previous.call(mat,shader,renderer)
  shader.vertexShader='varying vec3 zenonPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nzenonPoint=position;')
  shader.fragmentShader='varying vec3 zenonPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  {
   vec3 mm=zenonPoint*1000.;
   float x=mm.x,y=mm.y-1544.,a=abs(x);
   float vis=smoothstep(78.,123.,mm.z)*smoothstep(-117.,-84.,y)*(1.-smoothstep(65.,88.,y));
   float r=sin(x*.39+y*.12)*.43+sin(x*.82)*.23;
   float fore=y-.0031*x*x+1.54*sin(.123*x)+r;
   float lines=0.;
   for(int i=0;i<4;i++){
    float F=fore-27.-float(i)*7.+.62*cos(x*.21+float(i));
    lines+=(.26*exp(-F*F)-.087*exp(-(F-1.33)*(F-1.33)))*exp(-x*x/1550.);
   }
   float b=a-47.,t=y+.45*r;
   for(int i=0;i<4;i++){
    float F=t-.8+float(i)*2.8+(.3*float(i)-.32)*b;
    lines+=.26*exp(-F*F*1.54-(b-5.)*(b-5.)*.015);
   }
   float eye=a-30.,low=t+16.-.018*eye*eye;
   lines+=(.29*exp(-low*low*.57)+.16*exp(-(low+4.)*(low+4.)))*exp(-eye*eye*.004);
   float cheek=a-23.+.37*(y+46.)+.001*(y+42.)*(y+42.)+r;
   lines+=.33*exp(-cheek*cheek*.57-(y+53.)*(y+53.)*.0025);
   float spots=smoothstep(.71,.96,sin(x*.227+y*.34)*sin(y*.57-x*.21))*.13;
   float hand=smoothstep(380.,450.,a);
   diffuseColor.rgb*=1.-lines*vis-spots*(vis*.63+hand);
  }`)
 }
 mat.customProgramCacheKey=()=>key+'-zenon-01'
 mat.needsUpdate=true
}
