// Izolowana przymiarka. Bazy z Detal/web, bez dołączania do katalogu.
import {bySource,createEngine,modelDetail} from '../../engine.mjs'
import {separateHardware} from './parts.mjs'
import {wool} from '../../textiles.mjs'
import {shape} from '../../sculpt.mjs'
import {lodReady,reduceActor} from '../../lod.mjs'
import {Float32BufferAttribute,Uint16BufferAttribute,BufferGeometry,DoubleSide,Color} from 'three'

const ref={id:'G01',label:'Edmund',base:'m',key:'m-photobz',shade:'#ada79e',age:72,height:175}
export const settings={
 source:'G01',head:'G01',face:'G01',blend:0,seed:52,height:175,age:.55,stylize:.34,
 style:'source',hairColor:ref.shade,brow:'native',browColor:'#777065',
 glasses:'none',beard:'none',skin:'#ffffff',iris:'#877760',
 build:.06,shoulders:-.13,arms:.12,waist:.16,belly:.18,chest:-.06,
 legs:.07,thighs:-.12,calves:-.09,bodyFat:.08,
 topColor:'#cbacaa',bottomColor:'#eeeff5',shoes:'#ffffff',crest:'none'
}
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const {abs,sign,cos,sin,PI,min,max,sqrt}=Math
const bell=x=>Math.exp(-x*x)
const clamp=x=>max(0,min(1,x))
function sleeve(x,y,z){
 const a=abs(x)
 // Parameter along the upper arm and forearm relative to the elbow.
 const u=(a-.369)*.683-(y-1.224)*.732+(z-.021)*.046
 const v=(a-.369)*.508-(y-1.224)*.477+(z-.021)*.717
 const mix=smooth((u+v+.094)/.188)
 const t=(1-mix)*u+mix*v
 const dx=a-.369-(1-mix)*u*.683-mix*v*.508
 const dy=y-1.224+(1-mix)*u*.732+mix*v*.477
 const dz=z-.021-(1-mix)*u*.046-mix*v*.717
 const angle=Math.atan2((dx+dy)*.7,dz),zeta=t+.012*sin(2*angle+.4)+.007*cos(angle-.5)
 const elbow=bell((t+.005)/.104)
 const roll=.007*bell((zeta+.058)/.019)-.005*bell((zeta+.033)/.016)
   +.006*bell((zeta-.001)/.020)-.004*bell((zeta-.031)/.014)+.005*bell((zeta-.056)/.022)
 const drape=.005*bell((zeta+.154)/.037)-.003*bell((zeta+.114)/.021)
 const gather=.002*bell((zeta-.135)/.039)-.003*bell((zeta-.175)/.019)
 const cuff=smooth((t-.111)/.083)
 const fold=(.76*roll*elbow+gather+drape)*(.64+.26*sin(angle-.8))
 const strength=smooth((a-.179)/.088)*smooth((y-1.005)/.102)
 const width=(-.0015+.001*bell((t+.125)/.11)+fold-.005*cuff)*strength/.064
 const shade=1+strength*(min(0,fold)*36-.12*cuff-.23*bell((t-.182)/.005))
 return {dx,dy,dz,width,shade,t}
}
function coat(x,y,z,p){
 const mask=smooth((.31-abs(x))/.099)*smooth((1.28-y)/.31)
 const wide=smooth((abs(x)-.038)/.164)
 p.set(x,y,z)
 p.x+=sign(x)*mask*wide*.003
 p.z+=mask*.008*smooth((z-.045)/.108)
 p.y-=mask*.035
 const a=abs(x),side=sign(x)
 const arm=sleeve(x,y,z)
 p.x+=side*arm.dx*arm.width
 p.y+=arm.dy*arm.width
 p.z+=arm.dz*arm.width
 const front=smooth((abs(z)-.024)/.076),outer=smooth((a-.044)/.1)
 const edge=smooth((.284-a)/.085)
 const sideY=y-.46*a+.014*sin(37*a+side)
 const under=.008*bell((sideY-1.134)/.031)-.005*bell((sideY-1.177)/.024)
 const hem=y-.017*sin(x*31+.4)-.012*cos(x*14)
 const tuck=.008*bell((hem-.984)/.034)-.004*bell((hem-1.022)/.026)
 const pleat=.005*sin(a*79+9*y+side)*bell((y-.961)/.125)
 p.z+=sign(z)*edge*front*outer*(under+tuck+pleat)
 p.x+=side*mask*outer*edge*(tuck+under)*.53
 return p
}
function scarf(x,y,z,p){
 const front=smooth((z-.013)/.086)
 const end=smooth((1.45-y)/.41)*front
 p.set(x,y,z)
 // Zawinięcie wychodzi przed stójkę, obie poły schodzą pośrodku.
 const wrap=smooth((y-1.30)/.108)
 const flap=front*smooth((1.49-y)/.113)
 p.x+=end*(.036-.10*x)-flap*.22*x+wrap*.078*x
 p.z+=front*(.022*wrap+.010)-end*.020
 p.y+=front*wrap*.023
 p.y-=end*.059
 const neck=wrap*smooth((y-1.42)/.089)
 p.z+=neck*(.045*smooth((.014-z)/.08)-.012*front)
 p.x-=neck*.145*x
 return p
}
// Project panels and stitches onto the finished coat. Inherit the joint
// weights at the same barycentric position, including the yoke at the armhole.
function coatSurface(mesh){
 const g=mesh.geometry,ix=g.index.array
 const {position:p,skinIndex:joints,skinWeight:weights}=g.attributes
 const tris=[]
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const x=p.getX(a),y=p.getY(a),u=p.getX(b)-x,v=p.getY(b)-y,l=p.getX(c)-x,m=p.getY(c)-y
  const det=u*m-v*l
  if(abs(det)<1e-10||abs(x)>.31||y<.85)continue
  tris.push({a,b,c,x,y,u,v,l,m,det,x0:x+min(0,u,l),x1:x+max(0,u,l),y0:y+min(0,v,m),y1:y+max(0,v,m)})
 }
 return (x,y,back=false)=>{
  let z=-Infinity,hit
  const side=back?-1:1
  for(const t of tris){
   if(x<t.x0||x>t.x1||y<t.y0||y>t.y1)continue
   const b=((x-t.x)*t.m-(y-t.y)*t.l)/t.det,c=((y-t.y)*t.u-(x-t.x)*t.v)/t.det
   if(b<0||c<0||b+c>1)continue
   const k=side*((1-b-c)*p.getZ(t.a)+b*p.getZ(t.b)+c*p.getZ(t.c))
   if(k>z){z=k;hit=[[t.a,1-b-c],[t.b,b],[t.c,c]]}
  }
  if(!hit)throw Error('Punkt poza wykrojem G01 '+[x,y])
  const w=new Map()
  for(const [id,f] of hit)for(let k=0;k<4;k++){
   const j=joints.getComponent(id,k)
   w.set(j,(w.get(j)??0)+weights.getComponent(id,k)*f)
  }
  const bones=Array.from(w).sort((a,b)=>b[1]-a[1]).slice(0,4)
  const total=bones.reduce((v,b)=>v+b[1],0)
  while(bones.length<4)bones.push([0,0])
  return {z:z*side,j:bones.map(b=>b[0]),w:bones.map(b=>b[1]/total)}
 }
}

function tailorDetails(actor){
 const rig=actor.rig,surface=coatSurface(rig.getObjectByName('Krój_•_jacket'))
 const low=actor.detail>0
 function panel(mesh,metal=false){
  const positions=[],indices=[],joints=[],weights=[],color=[],uv=[]
  const dye=new Color()
  function grid(n,m,fn,back=false){
   const start=positions.length/3
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const [x,y,d,base,gain=1]=fn(i/n,j/m)
    const point=surface(x,y,back)
    // Distant armholes are spanned by larger triangles during a bend.
    const extra=low&&!back?.008*smooth((abs(x)-.096)/.055):0
    positions.push(x,y,point.z+(back?-d:d+extra))
    joints.push(...point.j);weights.push(...point.w)
    uv.push(x*14,y*14)
    dye.set(base).multiplyScalar(gain)
    color.push(dye.r,dye.g,dye.b)
    if(i&&j){
     const d=start+j*(n+1)+i,b=d-n-1,c=d-1,a=b-1
     if(back)indices.push(a,d,b,a,c,d)
     else indices.push(a,b,d,a,d,c)
    }
   }
  }
  function finish(){
   const g=new BufferGeometry()
   for(const [key,data,width] of [['position',positions,3],['color',color,3],['uv',uv,2],['skinWeight',weights,4]])
    g.setAttribute(key,new Float32BufferAttribute(data,width))
   g.setAttribute('skinIndex',new Uint16BufferAttribute(joints,4))
   g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
   mesh.geometry.dispose()
   mesh.geometry=g
   const mat=mesh.material
   mat.side=DoubleSide;mat.vertexColors=true;mat.map=null;mat.color.set('#ffffff')
   mat.metalness=metal?.52:0;mat.roughness=metal?.42:.91;mat.needsUpdate=true
  }
  return {grid,finish}
 }
 const collar=panel(rig.getObjectByName('Edmund_Klapy'))
 const body=panel(rig.getObjectByName('Akcesoria_6'))
 const flap=panel(rig.getObjectByName('Akcesoria_7'))
 const brass=panel(rig.getObjectByName('Akcesoria_8'),true)
 const leather=0x72392d,thread=0xa46349,shadow=0x50251c
 for(const s of [-1,1]){
  // Stitch the cotton canvas to a ribbed navy facing along each open edge.
  const facing=(u,v)=>{
   const y=.909+v*.54
   const opening=.05+.01*smooth((1.08-y)/.183)+.028*smooth((y-1.355)/.105)
   const x=s*(opening-.002+u*(.017+.007*smooth((y-1.29)/.151)))
   const rise=.003+.003*sin(u*PI)+.002*bell((u-.61)/.12)
   return [x,y,rise]
  }
  body.grid(low?4:9,low?23:72,(u,v)=>[...facing(u,v),u<.44?0x192638:u<.55?0x301c19:leather,.8+.17*sin(PI*u)+.07*sin(212*v)])
  if(!low)body.grid(1,115,(u,v)=>{
   const [x,y,d]=facing(.79+.069*u,v)
   return [x,y,d+.0011,thread,.78+.22*cos(v*PI*115)]
  })
  // Under the shawl, fold ochre facings back onto the shoulder.
  const roll=(u,v)=>{
   const width=.012+.018*sin(v*PI*.91)**.65
   const x=s*(.115-.016*v-.008*v**4)+width*u
   const y=1.413+.070*v+.005*u*u*(1-v)-.008*s*u
   const d=.004+.007*(1-u*u)+.005*sin(v*PI)+.002*bell((s*u+.46)/.20)
   return [x,y,d]
  }
  collar.grid(low?5:12,low?7:18,(u,v)=>{
   const t=2*u-1
   return [...roll(t,v),0xa98558,.69+.26*(1-t*t)+.18*sin(v*PI)-.12*bell((s*t+.28)/.13)]
  })
  if(!low)collar.grid(1,28,(u,v)=>{
   const [x,y,z]=roll(s*(.868+.041*u),.054+v*.897)
   return [x,y,z+.0015,0xd2ad76,.77+.23*cos(v*PI*28)]
  })
  const cx=s*.113
  // Box pleat, folded pocket hem and radiused corners.
  const path=(u,v)=>{
   const edge=1-abs(u)
   const round=(1-smooth(v/.17))*.009
   const x=cx+u*(.043-round),y=1.162+.122*v-.004*u*s+.009*(1-v)*u**6
   const seam=smooth(edge/.21)*smooth(v/.13)
   const pleat=.003*bell(u/.28)-.002*bell((abs(u)-.265)/.08)
   return [x,y,.003+.005*seam+.003*(1-u*u)+seam*pleat]
  }
  body.grid(low?6:20,low?5:14,(a,v)=>{
   const u=2*a-1,shine=.74+.25*smooth((1-abs(u))/.19)*smooth(v/.13)
   return [...path(u,v),0x763825,shine*(1-.37*smooth((v-.67)/.17)-.18*bell((abs(u)-.28)/.09))]
  })
  // Visible topstitching follows the rounded lower corners.
  if(!low){
   for(const edge of [-1,1])body.grid(1,28,(a,t)=>{
    const [x,y,z]=path(edge*(.894+.027*a),.046+t*.866)
    return [x,y,z+.0017,thread,.78+.22*cos(t*PI*28)]
   })
   body.grid(24,1,(t,v)=>{
    const [x,y,z]=path((2*t-1)*.92,.043+.013*v)
    return [x,y,z+.0018,thread,.77+.23*sin(t*PI*24)]
   })
  }
  // The flap has its own roll at the hinge and a softly pointed centre.
  const lid=(u,v)=>{
   const x=cx+u*(.045-.005*(1-smooth(v/.43)))
   const y=1.251+.040*v+.009*u*u*(1-v)-.004*u*s
   const d=.006+.010*smooth((1-abs(u))/.22)+.003*(1-u*u)+.003*sin(v*PI)-.009*smooth((v-.76)/.24)*smooth((1-abs(u))/.22)
   return [x,y,d]
  }
  flap.grid(low?6:16,low?4:8,(a,v)=>{
   const u=2*a-1
   return [...lid(u,v),leather,.8+.35*sin(v*PI)-.11*u*u]
  })
  if(!low)flap.grid(24,1,(t,v)=>{
   const [x,y,z]=lid((t*2-1)*.94,.085+.039*v)
   return [x,y,z+.0014,thread,.8+.2*sin(t*PI*24)]
  })
  const cy=1.268
  brass.grid(low?8:16,low?3:6,(u,v)=>{
   const angle=-2*PI*u,r=.0073*(.035+.965*v)
   return [cx+cos(angle)*r,cy+sin(angle)*r,.0235+.0045*sqrt(1-v*v),
     v>.79?0x8c5a30:0xc39857,.78+.22*cos(v*PI*3)]
  })
  // Welt openings at the hips and the curved shoulder yoke.
  body.grid(low?4:9,low?7:19,(u,v)=>{
   const x=s*(.112+v*.044)+.020*(u-.5),y=.977+.128*v-.007*s*(u-.5)
   return [x,y,.004+.004*sin(u*PI),u<.14||u>.86?shadow:leather,.88+.17*sin(u*PI)]
  })
  const line=(u,v)=>[cx+.046*(2*u-1),1.345-.014*s*(2*u-1)+.0045*v,.0018+.0012*sin(PI*v),v>.72?thread:leather]
  flap.grid(low?9:30,low?2:4,line)
 }
 flap.grid(low?22:64,low?2:4,(u,v)=>{
  const w=2*u-1
  return [.165*w,1.321+.031*w*w+.009*v,.0027+.002*sin(v*PI),v>.7?thread:leather]
 },true)
 collar.finish();body.finish();flap.finish();brass.finish()
}
// W starej siatce na brzegu fryzury biegł gruby, gładki wałek.
// Cofnij go pod pasma. Sprężynki nad skroniami zostają na powierzchni.
function softenHair(g){
 const {position:p}=g.attributes,ix=g.index.array
 const parent=Array.from({length:p.count},(_,i)=>i)
 const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]))
 for(let i=0;i<ix.length;i+=3){
  parent[root(ix[i])]=root(ix[i+1])
  parent[root(ix[i+1])]=root(ix[i+2])
 }
 const groups=new Map()
 for(let i=0;i<p.count;i++){
  const id=root(i)
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(i)
 }
 const shade=new Float32Array(p.count*3)
 for(const points of groups.values()){
  const x=points.map(i=>p.getX(i)),y=points.map(i=>p.getY(i))
  const wide=Math.max(...x)-Math.min(...x)>.15
  const rim=wide&&Math.max(...y)-Math.min(...y)<.19
  for(const i of points){
   const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
   const depth=rim?.83:wide?.99:.901
   p.setXYZ(i,X*depth,1.644+(Y-1.644)*depth,.05+(Z-.05)*depth)
   const light=(wide?.85:1)*(.93+.12*Math.sin(X*246+Y*185+Z*119))*(.70+.30*smooth((Y-1.57)/.15))
   shade.set([light*.90,light,light*1.1],i*3)
  }
 }
 g.setAttribute('color',new Float32BufferAttribute(shade,3))
 g.computeBoundingBox();g.computeBoundingSphere()
}
function lining(mesh){
 const g=mesh.geometry,{position:p,color:c}=g.attributes
 const col=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),z=p.getZ(i),x=abs(p.getX(i))
  // Ciemna warstwa w rozpięciu, węższa przy końcu kurtki.
  const inside=smooth((.049+.046*smooth((y-1.11)/.34)-x)/.019)*smooth((z-.04)/.05)
  const {shade}=sleeve(x,y,z)
  const shoulder=smooth((y-1.36)/.086)*smooth((.25-x)/.07)
  const armhole=bell((x-.20-.33*(y-1.38))/.020)*bell((y-1.305)/.078)
  const flap=bell((x-.122)/.058)*bell((y-1.247)/.087)*smooth((z-.085)/.04)
  const hem=bell((y-.867)/.013)
  const ao=shade*(1-.15*shoulder-.19*armhole-.21*flap-.17*hem)
  for(let k=0;k<3;k++)col[3*i+k]=(c?.getComponent(i,k)??1)*ao*(1-inside*[.965,.74,.57][k])
 }
 g.setAttribute('color',new Float32BufferAttribute(col,3))
 mesh.material.vertexColors=true
}
// Narrower round frames. Preserve the temple tips where they meet the ear.
function frames(x,y,z,p){
 const side=sign(x),a=abs(x)
 const f=smooth((z-.103)/.032)
 const temple=smooth((a-.057)/.013)
 const dx=a-.034,dy=y-1.636,r=Math.hypot(dx,dy)
 const t=smooth((r-.01)/.010)*(1-smooth((r-.034)/.017))*(1-temple)
 const radial=.10+.24*t*(r-.029)/max(r,.015)
 p.set(x-side*f*(.002+dx*radial)*smooth(a/.012),y-f*dy*radial,z-f*.005)
 return p
}
// Continuous backing for the moustache and broad, curling locks over the cap.
// UVs follow the strand along its length so that the original fibres run with it.
function hairLayer(m){
 const positions=[],indices=[],uv=[],colors=[],joints=[],weights=[]
 const bone=m.skeleton.bones.findIndex(b=>b.name==='Head')
 function strip(n,h,fn){
  const start=positions.length/3
  for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
   const [x,y,z,u,v,shade]=fn(i/n,j/h,i,j)
   positions.push(x,y,z);uv.push(u,v);colors.push(shade*.94,shade,shade*1.07)
   joints.push(bone,0,0,0);weights.push(1,0,0,0)
   if(i&&j){
    const d=start+j*(n+1)+i,a=d-n-2
    indices.push(a,a+1,d,a,d,d-1)
   }
  }
 }
 function finish(){
  const g=new BufferGeometry()
  for(const [key,data,width] of [['position',positions,3],['color',colors,3],['uv',uv,2],['skinWeight',weights,4]])
   g.setAttribute(key,new Float32BufferAttribute(data,width))
  g.setAttribute('skinIndex',new Uint16BufferAttribute(joints,4))
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  m.geometry.dispose();m.geometry=g
  m.material.vertexColors=true;m.material.side=DoubleSide;m.material.needsUpdate=true
 }
 return {strip,finish}
}
function whiskers(m,low){
 const {strip,finish}=hairLayer(m)
 const path=(u,v,lift=0)=>{
  const a=abs(u),w=smooth(a/.17),end=smooth((a-.81)/.19)
  const root=1.5825-.013*a**1.87-.002*bell(u/.088)
  const fall=(.024+.006*w+.002*sin(6*a))*sqrt(1-.925*a**5)
  const x=.044*u+.006*(1-v)*u+.003*Math.tanh(u*7)*sin(PI*v)
  const y=root-fall*(1-v)+(.0008*cos(u*51)+.0005*sin(u*91))*(1-v)**2
  const z=.157-.027*a*a+(.013*sin(PI*v)+.0025*(1-v))*(1-end)-.009*v**4
   +.001*sin(42*u+v*1.5)-.011*end+lift
  const tone=(.99-.29*v**4-.28*end-.1*bell(u/.06))*(.96+.054*cos(57*u+.65*v))
  return [x,y,z,.49+.47*u,1-v,tone]
 }
 strip(low?16:56,low?5:12,(u,v)=>path(u*2-1,v))
 if(!low)for(let i=0;i<42;i++){
  const t=(i+.65)/42*1.85-.93
  const length=.05+.06*cos(22*i)+.01*sin(4*i)
  strip(2,5,(u,v)=>{
   const a=t+.022*(u-.5)*(.08+v)+.014*(1-v)**2*sin(i*7)
   const p=path(a,.73*v,.0004+.0007*sin(u*PI))
   p[1]-=length*.027*(1-v)**3
   p[2]-=.001*(1-v)**4
   p[5]*=.88+.16*sin(u*PI)+.086*cos(4*i)
   return p
  })
 }
 finish()
}
function ringlets(m){
 const {strip,finish}=hairLayer(m)
 const random=i=>.5+.5*sin(i*18.343+sin(i*2.39)*25.117)
 let id=0
 for(const [row,count] of [22,23,21,17,13,7].entries()){
  for(let i=0;i<count;i++){
   id++
   const r=random(id),h=random(id+22)
   const base=2*PI*((i+.45*(row%2)+.18*h)/count-.5)
   const hairline=-.62+1.12*smooth((cos(base)-.095)/.728)+.09*sin(7*base+.3)
   const lat=hairline+(1.46-hairline)*(row/5.5+.051*r)
   const bend=(.75+.39*h)*(base>0?-1:1)
   const size=(.081+.067*r)*(1-.13*row/6)
   const phase=2*PI*random(id+49)
   const radius=.07+.019*h
   const shade=(.50+.32*random(id+31))*(.73+.27*smooth((lat+.4)/1.3))
   strip(5,12,(u,v)=>{
    const angle=phase+bend*v*5.61
    const cross=2*PI*u
    const f=sin(PI*v)
    const w=radius*(.29+.79*f**.7)*(1-.29*v)*cos(cross)
    const longitude=base+((size+w)*cos(angle)+.011*v)/max(.4,cos(lat))
    const latitude=lat+((size+w)*sin(angle)-.116*v)
    const n=.116+(.009+.005*h)*f-.008*(1-f)+.006*sin(cross)*f-.0025*v
    const x=(n-.017)*sin(longitude)*cos(latitude)
    const y=1.649+(n+.002)*sin(latitude)
    const z=.046+(n+.005)*cos(longitude)*cos(latitude)
    return [x,y,z,.21*u+.1*r,v,shade*(.69+.38*f)*(.91+.14*sin(cross))]
   })
  }
 }
 finish()
}
function fit(actor){
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,g=m.geometry,id=mat.name
  if(id==='Góra • jacket'){
   shape(g,coat)
   lining(m)
   mat.roughness=.92
  }else if(id==='Dół • regular'||m.name==='Akcesoria_4'||m.name.startsWith('Przeszycia_nogawek')){
   // Straight fall with a single break over each shoe.
   shape(g,(x,y,z,p)=>{
    const leg=smooth((.881-y)/.255)
    const axis=.180-.097*y
    const breakY=y+.009*sin(25*x)+.024*z
    const fold=.004*bell((breakY-.169)/.020)-.003*bell((breakY-.181)/.012)
    const flare=smooth((.30-y)/.164)
    return p.set(x-leg*(x-sign(x)*axis)*(.14-.11*flare-fold/.09),
     y-.016*flare-.009*smooth((y-.09)/.035)*flare,
     z-leg*(z-.014)*(.09-.08*flare-fold/.09))
   })
  }else if(id==='Szal • dzianina'||id==='636870'){
   shape(g,scarf)
   m.name=id==='636870'?'Edmund_Frędzle':'Edmund_Szal'
   if(id==='636870')mat.color.set('#737876')
   else{
    wool(m,{topColor:'#ffffff'})
    mat.color.set('#a6aaa6')
   }
   mat.roughness=.98
  }else if(id==='7a402d'){
   m.name='Edmund_Klapy'
  }else if(id==='bc935d'&&m.name.startsWith('Pasmanteria_')){
   shape(g,(x,y,z,p)=>y>1.55?frames(x,y,z,p):coat(x,y,z,p))

  }else if(['633425','bd6446'].includes(id)){
   shape(g,coat)
   mat.color.multiplyScalar(.57)
  }else if(id==='adacaa'){
   shape(g,frames)
  }else if(id==='3d2521'){
   shape(g,frames)
   mat.color.set('#392620')
   mat.roughness=.36
  }else if(m.name==='Twarz_i_nakrycie_3'){
   whiskers(m,actor.detail>0)
  }else if(m.name==='Kosmyki'){
   ringlets(m)
   // The original flyaway cards have a perforated alpha mask. Rolled
   // locks use the same opaque fibre texture as the hair underneath.
   mat.map=actor.rig.getObjectByName('Twarz_i_nakrycie_2').material.map
   mat.alphaTest=0;mat.roughness=.83
   mat.color.set('#ffffff')
  }else if(m.name==='Twarz_i_nakrycie_2'||id==='Włosy'){
   shape(g,(x,y,z,p)=>p.set(x*(1+.064*smooth((y-1.56)/.09)),y+.009*smooth((y-1.68)/.085),z))
   if(id==='Zarost'){softenHair(g);mat.vertexColors=true}
   mat.color.multiplyScalar(.87)
  }
 })
}
export async function preview(load,detail=0){
 const level=modelDetail(detail),far=level>0
 const engine=createEngine({limit:0,load:()=>load(far?'G01-daleko.glb':'G01.glb')})
 let actor
 try{
  // Rozwiązanie klucza źródła odbywa się przed pierwszym await dla L0/L1.
  // Wpis próbny znika jeszcze przed odczytem któregokolwiek pliku.
  const saved=bySource.get(ref.id)
  let pending
  bySource.set(ref.id,ref)
  try{pending=engine.create(settings,{detail:+far})}
  finally{if(saved)bySource.set(ref.id,saved);else bySource.delete(ref.id)}
  actor=await pending
  fit(actor)
  tailorDetails(actor)
  separateHardware(actor)
  if(level>1){
   await lodReady
   reduceActor(actor.rig,level)
   actor.detail=actor.diagnostics.detail=level
  }
  actor.diagnostics.triangles=actor.diagnostics.draws=0
  actor.rig.traverse(m=>{
   if(!m.isMesh)return
   actor.diagnostics.triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3
   actor.diagnostics.draws++
  })
  actor.sample(0,'pose')
  const dispose=actor.dispose
  actor.dispose=()=>{dispose();engine.dispose()}
  return actor
 }catch(e){actor?.dispose();engine.dispose();throw e}
}
