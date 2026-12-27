import {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute} from 'three'
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js'
import {BufferAttribute,DataTexture,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter} from 'three'
const {round}=Math,simplify=MeshoptSimplifier
// Seam positions coincide between four separate material slots. Collapsing
// each slot in isolation leaves gaps along the feather edge. Index the whole
// shoe at once, keeping a wedge per material and per upper UV island.
function shell(parts){
 const source=[],remap=new Map(),vertices=[],features=[],ix=[]
 const joints=new Map()
 for(const [part,m] of parts.entries()){
  const {geometry:g}=m,{position:p,normal:n,uv,skinWeight,skinIndex}=g.attributes
  const indices=new Uint32Array(p.count)
  for(let i=0;i<p.count;i++){
   const snap=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>round(x*1e5))
   const pos=snap.join(',')
   if(!joints.has(pos))joints.set(pos,{g,i})
   const key=part+'|'+pos+(part===3?'|'+round(uv.getX(i)*1e4)+','+round(uv.getY(i)*1e4):'')
   if(!remap.has(key)){
    remap.set(key,source.length)
    source.push({i,part,bind:joints.get(pos)})
    vertices.push(...snap.map(x=>x*1e-5))
    // The leg and toe weights are independent. Their sum complements the
    // foot weight, protecting both bending regions as the mesh collapses.
    let leg=0,toe=0
    for(let k=4*i;k<4*i+4;k++){
     const name=m.skeleton.bones[skinIndex.array[k]].name
     if(name.endsWith('Leg'))leg=skinWeight.array[k]
     else if(name.endsWith('ToeBase'))toe=skinWeight.array[k]
    }
    features.push(part,leg,toe,n.getX(i),n.getY(i),n.getZ(i),uv.getX(i),uv.getY(i))
   }
   indices[i]=remap.get(key)
  }
  for(const i of g.index.array)ix.push(indices[i])
 }
 const [out]=simplify.simplifyWithAttributes(new Uint32Array(ix),new Float32Array(vertices),3,
  new Float32Array(features),8,[.12,0.22,0.22,.0003,.0003,.0003,.0009,.0009],null,3*1880,.00235,[])
 const records=parts.map(()=>({idx:[],refs:[],map:new Map()}))
 for(let i=0;i<out.length;i+=3){
  const k=source[out[i]].part,rec=records[k]
  for(let j=i;j<i+3;j++){
   const id=out[j],entry=source[id]
   if(entry.part!==k)return
   if(!rec.map.has(id)){rec.map.set(id,rec.refs.length);rec.refs.push(entry)}
   rec.idx.push(rec.map.get(id))
  }
 }
 if(records.some(r=>!r.idx.length))return
 const replacements=records.map((r,i)=>remesh(parts[i].geometry,r))
 for(const [i,m] of parts.entries()){
  m.geometry.dispose()
  m.geometry=replacements[i]
 }
}

function remesh(g,{idx,refs}){
 const result=new BufferGeometry()
 for(const [key,a] of Object.entries(g.attributes)){
  const attr=new BufferAttribute(new a.array.constructor(refs.length*a.itemSize),a.itemSize,a.normalized)
  const shared=key==='position'||key==='skinIndex'||key==='skinWeight'
  for(const [n,v] of refs.entries()){
   const bind=shared&&v.bind
   attr.copyAt(n,bind?bind.g.attributes[key]:a,bind?bind.i:v.i)
  }
  result.setAttribute(key,attr)
 }
 result.setIndex(idx);result.computeBoundingBox();result.computeBoundingSphere()
 return result
}

function sock(m){
 const {geometry:g}=m
 const [out]=simplify.simplify(g.index.array,g.attributes.position.array,3,118*3,0.017,[])
 const ids=new Map(),refs=[],idx=[]
 for(const i of out){
  if(!ids.has(i)){ids.set(i,refs.length);refs.push({i})}
  idx.push(ids.get(i))
 }
 if(idx.length){
  m.geometry=remesh(g,{idx,refs})
  m.geometry.computeVertexNormals()
  g.dispose()
 }
}

// A fixed-size tile per finish, shared by repeated actors. The atlas uses
// bind-space millimetres, so the shoe cap and stitches follow the toe joint.
const tiles=new Map()
function finish(mat,key,w,h,pixel){
 let tile=tiles.get(key)
 if(!tile){
  const data=new Uint8Array(w*h*4)
  let seed=2179
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4
   const c=pixel((x+.5)/w,(y+.5)/h,random()-.5)
   for(let j=0;j<3;j++)data[i+j]=max(0,min(255,round(c[j])))
   data[i+3]=255
  }
  const map=new DataTexture(data,w,h)
  map.name='Obuwie • '+key
  map.colorSpace=SRGBColorSpace;map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter
  map.anisotropy=4;map.needsUpdate=true
  tile={map,refs:0};tiles.set(key,tile)
 }
 tile.refs++
 mat.map=tile.map;mat.color.set(0xffffff)
 mat.addEventListener('dispose',()=>{
  if(!--tile.refs){tile.map.dispose();tiles.delete(key)}
 })
 mat.needsUpdate=true
}


const {abs,min,max,cos,sin,PI,exp,sign}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>exp(-x*x)
const installed=new WeakSet()

function shape(m,skate){
 const g=m.geometry,{position:p}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const side=sign(x),axis=skate?189:163
  const toe=smooth((z-60)/106)
  const cut=1-smooth((y-80)/32)
  if(skate){
   // Slim the toe box and soften the tall tongue, leaving the outsole
   // and the contact with the skateboard in their original bind plane.
   const top=smooth((y-32)/24)*cut
   p.setX(i,(x-(x-side*axis)*.059*toe*top)/1000)
   p.setY(i,(y-top*(4.1*bell((z-94)/54)+1.2*toe))/1000)
  }else{
   const width=.105*smooth((z+2)/90)+.045*toe
   p.setX(i,(x-(x-side*axis)*width*cut)/1000)
   p.setZ(i,(z+12*toe*cut)/1000)
   // Add a small stacked forepart to the sole without lifting the heel.
   const lift=5.8*smooth((y-5)/10)*toe
   const instep=6*bell((z-85)/38)*smooth((y-42)/31)
   p.setY(i,(y+(lift-instep)*cut)/1000)
  }
 }
 p.needsUpdate=true
 g.computeBoundingBox();g.computeBoundingSphere()
}
function floors(m){
 const p=m.geometry.attributes.position
 const result=[Infinity,Infinity]
 for(const i of m.geometry.index.array){
  const k=+(p.getX(i)>0)
  result[k]=min(result[k],p.getY(i))
 }
 return result
}
function seat(m,original){
 const p=m.geometry.attributes.position
 const now=floors(m)
 for(let i=0;i<p.count;i++){
  const k=+(p.getX(i)>0),d=p.getY(i)-now[k]
  p.setY(i,p.getY(i)+(original[k]-now[k])*max(0,1-d/.005))
 }
 p.needsUpdate=true
 m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere()
}

function upper(m,skate){
 const mat=m.material,{position:p,uv,color}=m.geometry.attributes
 for(let i=0;i<p.count;i++){
  const z=1000*p.getZ(i),y=1000*p.getY(i)
  const x=abs(1000*p.getX(i))-(skate?189:163)+(skate?3:6)*smooth((z-120)/59)
  const sock=skate?uv.getX(i)>.77&&uv.getY(i)>.84:uv.getY(i)<.30
  const side=smooth((abs(x)-(skate?33:24))/14)
  const u=x+side*sign(x)*.34*max(0,62-y)
  uv.setXY(i,.5+u/182,sock?.989:(z+68)/285)
  const shade=.55+.45*color.getX(i)
  color.setXYZ(i,shade,shade,shade)
 }
 uv.needsUpdate=color.needsUpdate=true
 mat.roughness=skate?.79:.28
 mat.metalness=skate?0:.045
 finish(mat,skate?'Trampki • płótno':'A10 • polerowana skóra',384,640,(u,v,n)=>{
  const x=182*(u-.5),a=abs(x),z=v*285-68
  if(v>.968)return [36,33,38]
  if(skate){
   const weave=2.2*sin(x*3+z*2.7)+1.7*cos(x*3-z*3)+n*7
   const seam=z-141+(.014*a*a)
   const quarter=z-47-.38*a
   const inset=a-21-.0034*(z-103)**2
   const stitches=(bell((seam-2)/.63)+bell((seam-5)/.62)+bell((quarter+2)/.7))*smooth((cos(x*1.52)+.62)*3)
   const grain=weave+4*bell(x/33)+4*smooth(seam/6)-7*bell(seam/1.1)-9*bell(inset/1.55)
    -7*bell(quarter/1.2)+43*stitches+24*bell((inset-2)/.76)*bell((z-113)/28)*smooth((sin(z*1.4)+.48)*4)
   return [18+grain,21+grain,29+grain]
  }
  // The apron curves into the sides before the saddle, with a second
  // burnished lip and individual small saddle stitches above the welt.
  const q=(z-115)/51,w=x/26
  const edge=(Math.hypot(w,max(q,0))-1)*30
  const t=26*Math.atan2(w,max(q,0))+sign(w)*max(0,115-z)
  const fade=smooth((z-68)/21)
  const stitch=bell((edge+1.6)/.81)*smooth((cos(t*1.49)+.35)*5)*fade
  const shine=bell((x+10)/12)*bell((z-149)/24)+.58*bell((x-21)/6)*bell((z-145)/23)
  const raised=bell((edge-1.6)/1.12)*fade
  const lift=1-.27*smooth(-edge/5)*fade-.48*bell(edge/1.2)*fade+.4*raised
   +.28*shine-.24*smooth((a-34)/12)+.047*n
  return [77*lift+118*stitch,28*lift+95*stitch,36*lift+79*stitch]
 })
}

// Sample the finished upper in the bind pose. Hardware follows its surface
// and inherits the same barycentric mix of ankle, foot and toe weights.
function saddle(upper,metal,band,axis=163){
 const {index,attributes:{position:p,skinIndex:si,skinWeight:sw}}=upper.geometry
 const ix=index.array
 function add(dst,x,z,h){
  x/=1000;z/=1000
  let hit,y=-Infinity
  for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2]
   const x0=p.getX(a),z0=p.getZ(a)
   const dx=p.getX(b)-x0,dz=p.getZ(b)-z0,ex=p.getX(c)-x0,ez=p.getZ(c)-z0
   const d=dx*ez-ex*dz
   if(abs(d)<1e-11)continue
   const u=((x-x0)*ez-(z-z0)*ex)/d,v=((z-z0)*dx-(x-x0)*dz)/d
   if(u<0||v<0||u+v>1)continue
   const py=(1-u-v)*p.getY(a)+u*p.getY(b)+v*p.getY(c)
   if(py<=y)continue
   y=py;hit=[[a,1-u-v],[b,u],[c,v]]
  }
  if(!hit)throw Error('Mokasyny • poza cholewką')
  const bones=new Map()
  for(const [v,k] of hit)for(let i=v*4;i<v*4+4;i++){
   const j=si.array[i]
   if(sw.array[i])bones.set(j,(bones.get(j)||0)+sw.array[i]*k)
  }
  const weights=[...bones].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const sum=weights.reduce((s,w)=>s+w[1],0)
  for(let j=0;j<4;j++){
   dst.b.push(weights[j]?.[0]??0)
   dst.w.push((weights[j]?.[1]??0)/sum)
  }
  dst.p.push(x,y+h/1000,z)
 }
 function build(m,brass){
  const data={p:[],b:[],w:[],i:[]}
  for(const side of [-1,1]){
   const grid=(nx,ny,fn,wrap=false)=>{
    const start=data.p.length/3
    for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
     const [x,z,h]=fn(i/nx,j/ny)
     add(data,side*(axis+x),z,h)
     if(!i||!j)continue
     const a=start+i*(ny+1)+j,b=a-ny-1
     if((side>0)!==wrap)data.i.push(a,b,b-1,a,b-1,a-1)
     else data.i.push(a,b-1,b,a,a-1,b-1)
    }
   }
   if(brass){
    for(const dir of [-1,1])grid(10,5,(u,v)=>{
     const t=u*2*PI,f=v*2*PI,r=1.6*cos(f)
     return [dir*15+(8+r)*cos(t),106+(6+r)*sin(t),3.7+1.55*sin(f)]
    })
    grid(5,5,(u,v)=>[20*u-10,106+2*cos(v*2*PI),4.6+1.5*sin(v*2*PI)+1.8*sin(u*PI)],true)
   }else grid(12,5,(u,v)=>[56*u-28,94+24*v+3*sin(u*PI),1.25+.8*sin(PI*v)])
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(data.p,3))
  g.setAttribute('skinIndex',new Uint16BufferAttribute(data.b,4))
  g.setAttribute('skinWeight',new Float32BufferAttribute(data.w,4))
  g.setIndex(data.i)
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()
  m.geometry.dispose();m.geometry=g
  const mat=m.material
  mat.map=null;mat.vertexColors=false;mat.side=2
  mat.color.set(brass?'#dca95e':'#381721')
  mat.metalness=brass?.71:0;mat.roughness=brass?.29:.35
  mat.needsUpdate=true
 }
 build(metal,true);build(band,false)
}

// Millimetres in the rig's neutral pose. The different lasts have their own
// heel pitches and sole lengths; all upper panels use the same local chart.
const finishes={
 A02:{axis:152,tip:178,sock:'#e7d6c1',bottom:'#b28251',welt:'#d3c7b1',eye:'#b6aba0',cord:'#f9f1e7',rough:.71,
   kind:'court',upper:[234,223,202],inlay:[91,49,33],edge:[241,233,218],height:[42,20,2]},
 B09:{axis:186,tip:206,sock:'#291d19',bottom:'#2d2119',welt:'#c08d5b',eye:'#b69465',cord:'#3b261e',rough:.56,
   kind:'leather',upper:[107,59,39],edge:[60,42,30],height:[32,24,10]},
 A06:{axis:176,tip:191,sock:'#dfd1b9',bottom:'#211613',welt:'#4b3023',eye:'#d7aa69',cord:'#402019',rough:.31,
   kind:'loafer',upper:[87,43,30],edge:[45,29,25],height:[37,15,2]},
 A11:{axis:181,tip:197,sock:'#232224',bottom:'#191a1b',welt:'#353538',eye:'#666765',cord:'#29292c',rough:.73,
   kind:'court',upper:[33,34,36],inlay:[54,56,57],edge:[36,35,34],height:[30,23,9]},
 B11:{axis:201,tip:214,sock:'#201e22',bottom:'#18161a',welt:'#353339',eye:'#544d4d',cord:'#2b2627',rough:.79,
   kind:'skate',upper:[30,29,33],inlay:[96,40,44],edge:[39,36,39],height:[34,25,10]},
 B03:{axis:161,tip:176,sock:'#201e24',bottom:'#9a633c',welt:'#d6c6ab',eye:'#a3957e',cord:'#f5ead6',rough:.84,
   kind:'skate',upper:[231,219,196],inlay:[158,130,100],edge:[242,232,210],height:[46,20,2]},
 B04:{axis:154,tip:170,sock:'#f2eee3',bottom:'#ae7537',welt:'#e6b24e',eye:'#c59746',cord:'#fffae8',rough:.75,
   kind:'court',upper:[245,238,216],inlay:[243,176,35],edge:[247,238,216],height:[45,19,2]},
 C05:{axis:197,tip:228,sock:'#252631',bottom:'#18181b',welt:'#a39580',eye:'#6c6561',cord:'#28262a',rough:.43,
   kind:'leather',upper:[39,37,42],edge:[57,53,52],height:[34,24,10]},
 C06:{axis:201,tip:218,sock:'#f2f1e9',bottom:'#414656',welt:'#c7d0d6',eye:'#dbdedf',cord:'#f8f6f0',rough:.73,
   kind:'run',upper:[240,241,238],inlay:[152,172,189],edge:[245,243,235],height:[39,29,11]},
 C07:{axis:170,tip:186,sock:'#f5f4ed',bottom:'#9fa548',welt:'#dae76b',eye:'#e0e57a',cord:'#f9f8dd',rough:.72,
   kind:'run',upper:[238,241,193],inlay:[195,218,49],edge:[250,250,233],height:[51,26,2]},
 C09:{axis:160,tip:176,sock:'#242228',bottom:'#8d2126',welt:'#db2932',eye:'#cf2431',cord:'#ec343e',rough:.67,
   kind:'court',upper:[217,35,42],inlay:[159,25,38],edge:[222,42,49],height:[44,19,2]},
 A07:{axis:170,tip:225,sock:'#312d2c',bottom:'#181413',welt:'#382d23',eye:'#887158',cord:'#372824',rough:.39,point:true},
 A13:{axis:187,tip:208,sock:'#e7e1d4',bottom:'#20191a',welt:'#392e26',eye:'#8b7352',cord:'#272120',rough:.38},
 C02:{axis:196,tip:209,sock:'#2e2925',bottom:'#191715',welt:'#3e2e25',eye:'#997348',cord:'#302523',rough:.48},
 A01:{axis:154,tip:178,sock:'#eeeae1',bottom:'#987456',welt:'#ded3b9',eye:'#9d9474',cord:'#fffaf1',rough:.78},
 B07:{axis:191,tip:208,sock:'#e7e5df',bottom:'#89654a',welt:'#292823',eye:'#4c4a4b',cord:'#f4ece0',rough:.84},
 C04:{axis:190,tip:213,sock:'#493d34',bottom:'#261f1b',welt:'#644731',eye:'#b69263',cord:'#493026',rough:.9}
}
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
for(const s of Object.values(finishes))if(s.kind){
 s.cuff=rgb(s.sock);s.lace=rgb(s.cord);s.stripe=rgb(s.welt)
}
function weltHeight(id,z){
 const {height,tip}=finishes[id]
 if(height){
  const [rear,front,rise]=height
  return front+(rear-front)*smooth((.68*tip-z)/(.68*tip+46))+rise*smooth((z/tip-.68)/.32)
 }
 return id==='C02'?17+8*smooth((z-139)/69):id==='A13'?25+9*smooth((z-144)/62):id==='A01'||id==='A07'?18+26*smooth((130-z)/193)+2.5*smooth((z-151)/28):
  23+7*smooth((110-z)/185)+10*smooth((z-137)/75)
}
const dash=t=>smooth((cos(1.38*t)+.47)*3.9)
const shade=(c,k)=>[c[0]+k,c[1]+k,c[2]+k]
const tint=(c,d,t)=>[c[0]+(d[0]-c[0])*t,c[1]+(d[1]-c[1])*t,c[2]+(d[2]-c[2])*t]
function suede(id,u,v,n){
 const s=finishes[id]
 if(v>.968&&s.kind)return shade(s.cuff,8*n+4*cos(155*u))
 if(v>.968&&id==='A07')return [49,45,43]
 if(v>.968&&id==='C02')return [48,42,38]
 if(v>.968)return id==='C04'?[73,61,52]:[232,230,221]
 // Arc coordinates wrap from the instep down either side. Use this chart
 // for sole-adjacent diagonal inserts as well as across the toe box.
 const dx=174*(u-.5),a=abs(dx),z=v*(s.tip+79)-60
 const l=z/s.tip,nap=13*n+1.6*cos(1.2*dx+.39*z)+1.4*sin(2.6*z-1.6*dx)
 const placket=a-20-.0033*(z-.543*s.tip)**2
 const laces=smooth((l-.283)/.14)*smooth((.77-l)/.088)
 const tongue=laces*(4*bell((placket-3)/1.84)-13*bell(placket/1.49)
   +23*bell((placket-3.8)/.68)*dash(z)-15*bell(dx/15))
 const cap=z-.808*s.tip+.0061*a*a,heel=z-.167*s.tip+.18*(a-49)
 if(s.kind==='loafer'){
  const toe=max(0,z-121),lip=(Math.hypot(dx/30,toe/53)-1)*30
  const along=31*Math.atan2(a,toe)+max(0,121-z),cut=smooth((z-61)/27)
  const thread=bell((lip+2)/.75)*dash(along)*cut
  const shine=20*bell((dx+12)/13)*bell((z-156)/30)+9*bell((a-29)/7)*cut
  const raised=cut*(25*bell((lip-1.6)/1.14)-38*bell(lip/1.26)-10*smooth(-lip/8))
  const strap=(1-smooth((a-27)/14))*smooth((13-abs(z-107))/2)
  const dye=tint(s.upper,[64,32,25],strap)
  return shade(dye,nap*.42+shine+raised+91*thread-16*smooth((a-36)/27)-12*bell((z-121)/2)*strap)
 }
 if(s.kind==='leather'){
  const inset=z-.67*s.tip-.44*(a-34),fold=sin(.96*z+.005*a*a)*bell((l-.68)/.058)
  const piped=bell(inset/1.4)+bell(heel/1.55)
  const thread=dash(a)*(bell((inset-2.8)/.68)+bell((inset-5.3)/.67)+bell((heel+3)/.76))
  const polish=14*bell((dx+12)/18)*bell((l-.84)/.12)+7*smooth((l-.87)/.1)
  return shade(s.upper,nap*.48+.85*tongue+polish+3*fold-12*piped+36*thread-9*smooth((a-37)/26))
 }
 if(s.kind){
  // The toe reinforcement, heel counter and eyestay follow the same arcs
  // on the separate upper and the single, mirrored distant mesh.
  const running=s.kind==='run',skate=s.kind==='skate'
  const field=smooth((a-22)/7)*smooth((80-a)/8),accent=s.inlay
  const line=z-.43*s.tip+(a-47)*(skate?.69:.36)
  const edge=running?abs(line-15*sin(.085*a+.8))-9-3*cos(.12*a):
    skate?abs(line+3*cos(a*.13))-4.6:abs(line)-9.8
  const patch=field*smooth(.98-edge)
  const panel=smooth((cap+1)/2.5),counter=smooth((1-heel)/3)
  const mesh=(1-panel)*(1-counter)
  const perforation=bell((l-.74)/.081)*smooth((26-a)/6)*smooth((cos(1.13*z)+cos(1.13*dx)-1.12)*2.5)
  const weave=cos(2.1*dx+2.55*z)+sin(2.78*z-2.1*dx)
  const holes=running?mesh*(weave*4.6-22*smooth((cos(dx*2.15)+cos(2*z)-.89)*2)):skate?2.36*weave:-29*perforation
  const ridges=bell(cap/1.21)+bell(heel/1.52)+field*bell((edge-1.5)/1.25)
  const thread=dash(a)*(bell((cap-2.7)/.74)+bell((cap-5.6)/.74)+bell((heel+2.7)/.69)+field*bell((edge+2)/.78))
  const grain=nap*(running?.49:skate?1.12:.66)+tongue-19*ridges+(s.upper[0]<96?29:-19)*thread
    -8*smooth((a-44)/21)+holes+(skate?-16:-9)*panel+6*bell((cap-1.3)/1.14)
  const overlay=max(patch,counter*(skate?.52:.83),running?.22*panel:0)
  return shade(tint(s.upper,accent,overlay),grain)
 }
 if(id==='A07'){
  // Small overlapping scales with a broken, dark rhombus along the vamp.
  const row=Math.floor(z/6),col=Math.floor(dx/6.4+.5*(row&1))
  const sx=dx/6.4+.5*(row&1)-col-.5,sy=z/6-row-.5
  const ridge=max(abs(sx)*2,abs(sy-.62*sx*sx)*1.79)
  const grain=sin(row*45+col*8.01)+cos(row*2+col*89)
  const d=abs(1.09*sin(z*.087)+.16*sin(z*.49)+sx*.2)+abs(dx/26+.22*cos(z*.14))
  const k=154+grain*21+12*n-48*bell((ridge-1)/.14)+27*bell((ridge-.76)/.15)
    -82*smooth((.94-d)/.45)-65*bell((d-1.42)/.17)-38*smooth((a-35)/17)
  return [k+6,k-4,k-16]
 }
 if(id==='A13'){
  const q=max(z-146,0),d=Math.hypot(a*.8,q*.66)-32.8
  const t=42*Math.atan2(a,q)+max(0,146-z)
  const seam=smooth((z-95)/19)*(15*bell((d+1)/1.62)-20*bell((d-1.2)/1.1)
     +59*bell((d+3.1)/.77)*dash(t))
  const grain=.44*nap+seam+.67*tongue+9*bell((dx+12)/19)*bell((z-176)/21)
   +2*sin(z*1.1+.05*dx)*bell((z-141)/14)-6*smooth((a-36)/22)
  return [45+grain,35+grain,33+grain]
 }
 if(id==='C02'){
  const welt=bell((heel+2.7)/.8)*dash(a)
  const stitch=dash(a)*(bell((cap-2.8)/.8)+bell((cap-5.8)/.78))
  const wear=smooth((z-146)/55)
  const grain=.82*nap+tongue+7*wear-17*bell(cap/1.45)-9*bell(heel/1.65)
     +44*(stitch+welt)-8*smooth((a-44)/17)+3*sin(.82*z+.0009*dx*dx)*bell((z-148)/9)
  return [68+grain,44+grain,32+grain]
 }
 if(id==='A01'){
  const spoke=z+.53*(a-44),edge=min(abs(spoke-64)-6.75,abs(spoke-87)-6.15)
  const crest=min(1,smooth((a-21)/5.8))*smooth((78-a)/4)
  const insert=crest*smooth(.87-edge)
  const stitch=crest*bell((edge+2)/.62)*dash(1.06*a)
  const piping=(bell((cap-2.7)/.71)+bell((cap-5.7)/.67))*dash(1.09*a)+bell((heel+2.7)/.72)*dash(a)
  const f=nap+tongue+5*bell((z-157)/18)-12*bell(cap/1.9)-11*bell(heel/1.17)
    +44*piping-15*bell((edge-1.5)/1.24)*crest-8*smooth(-heel/6)
  const cream=239+nap*.49-45*stitch
  const toe=smooth((cap-1)/5)
  return [(31+f+10*toe)*(1-insert)+cream*insert,(79+f+7*toe)*(1-insert)+(cream-2)*insert,
    (57+f+6*toe)*(1-insert)+(cream-12)*insert]
 }
 if(id==='C04'){
  // A burnished raised apron with two parallel rows of heavy saddle stitching.
  const corner=max(0,z-145),d=Math.hypot(a*.81,corner*.73)-34
  const along=46*Math.atan2(a,corner)+max(0,145-z)
  const mask=smooth((z-81)/42),wear=smooth((z-175)/31)*(.65+.2*cos(dx*.34+z*.07)+n*.34)
  const cord=dash(along)*mask*(bell((d-2.3)/.86)+bell((d+2.6)/.82))
  const seam=z-71-.67*(a-40)
  const light=nap*1.29+tongue+4.4*cos(dx*.18+sin(z*.15))+2.7*sin(dx*.71-z*.38)
   +mask*(19*bell((d+1.2)/1.7)-29*bell(d/.98)-9*smooth(d/6))
   +48*cord-21*bell(seam/2)+23*bell((seam-3.7)/.85)*dash(a)+21*wear
   -19*smooth((a-51)/24)+7*bell((l-.78)/.037)
  return [108+light,78+light,58+light]
 }
 const weave=2.7*cos(2.3*dx+2.9*z)+2.1*sin(3.2*z-dx*2.7)
 const curve=z+.61*a-96-3*cos(a*.078)
 const patch=bell(curve/1.82)+bell((curve+12)/1.61)
 const thread=31*dash(a)*(bell((cap-2.7)/.75)+bell((cap-5.6)/.62)+bell((heel-2.8)/.72))
 const punched=bell((a-11)/8)*smooth((sin(1.1*z)+cos(1.1*a)-1.22)*6)*bell((z-157)/12)
 const f=nap*.54+tongue*.46+thread+weave+9*smooth(cap/6)-8*bell(cap/1.8)-7*bell(heel/1.23)
   +41*smooth((a-28)/6)*patch-12*punched
 return [23+f,23+f,26+f]
}
function midsole(id,u,v,n){
 const s=finishes[id],z=u*(s.tip+79)-60,y=v*(s.kind?54:50),top=weltHeight(id,z)
 const rib=sin(1.78*z+.085*y),h=y-top
 if(s.kind==='loafer'||s.kind==='leather'){
  const edge=bell((h+2.3)/.74)*dash(z)
  return shade(s.edge,5*n+1.5*rib+38*edge-13*bell((h+5.1)/1.06)+3*sin(y*2.29))
 }
 if(s.kind){
  const groove=bell((h+3.8)/.85),tip=smooth((z/s.tip-.73)/.23)
  const tread=smooth((-h-8)/5)*smooth((cos(.35*z+.19*y)-.49)*3.1)
  const running=s.kind==='run',wave=h+9+4.5*sin(.036*z+.17)
  const line=running?max(groove*.55,smooth((2.3-abs(wave))/1.27)):groove
  const shadeEdge=running?-16*bell((wave+3)/1.41)-14*tread:-9*groove+4*rib*tip
  return shade(tint(s.edge,s.stripe,line),shadeEdge+9*n+2*cos(2.6*y)-7*smooth((-h-9)/7))
 }
 if(id==='A13'||id==='A07'||id==='C02'){
  const k=25+2*rib+6*n-11*bell((h+4)/1.2)+10*bell((h+1)/1.05)+7*smooth((28-z)/12)
  return [k+8,k+2,k]
 }
 if(id==='C04'){
  const tread=smooth((cos(.53*z+.18*y)-.54)*4)*smooth((-h-6)/5)
  const k=.95-.39*tread+.18*n+.09*bell((h+4)/1.14)-.4*bell((h+1.68)/.65)
  return [59*k,47*k,37*k]
 }
 const stripe=bell((h+3.1)/.83)
 const k=.98-.17*stripe+.047*n+.02*sin(y*3)+.038*rib*smooth((z-134)/28)-.09*smooth((-h-9)/7)
 if(id==='B07')return [(234-134*stripe)*k,(229-140*stripe)*k,(218-142*stripe)*k]
 return [240*k,235*k,220*k]
}
// The old transverse leather stripe crossed the new seam. Keep just the
// perimeter island on either foot, including the front part of the welt.
function perimeter(trim,tip){
 const g=trim.geometry,p=g.attributes.position,ix=g.index.array
 const keep=new Uint8Array(p.count)
 for(let i=0;i<p.count;i++)keep[i]=+(p.getZ(i)<tip*.00053||p.getZ(i)>tip*.00094)
 let changed
 do{
  changed=false
  for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2],sum=keep[a]+keep[b]+keep[c]
   if(sum&&sum<3){keep[a]=keep[b]=keep[c]=1;changed=true}
  }
 }while(changed)
 const remaining=Array.from(ix).filter(i=>keep[i])
 if(remaining.length)g.setIndex(remaining)
}
// Mirror the distant UVs about the tongue. The narrow end of the chart
// wraps under the shoe, so the sole edge stays crisp even at 60 triangles.
function distant(id,u,v,n){
 const s=finishes[id]
 if(v>.968)return suede(id,.5,v,n)
 if(u>=.75)return midsole(id,v,s.kind?max(0,(weltHeight(id,v*(s.tip+79)-60)-5-36*(u-.75))/54):.32,n)
 const upper=.5+u*.622,dx=174*(upper-.5),l=((finishes[id].tip+79)*v-60)/finishes[id].tip
 const tone=suede(id,upper,v,n)
 if(s.kind==='loafer'){
  const link=min(abs(Math.hypot(dx-15,l*s.tip-106)-7.2),Math.hypot(max(0,dx-10),l*s.tip-106))
  return tint(tone,[216,172,105],smooth((2.7-link)/1.6))
 }
 if(id!=='A07'&&dx<18&&l>.397&&l<.715){
  const row=cos(98*l+.079*dx)
  if(s.kind)return tint(tone,s.lace,smooth((row+.26)*2))
  if(row>-.062)return id==='A13'||id==='C02'?[44,33,30]:id==='C04'?[75,49,32]:[212,211,198]
 }
 return tone
}
function underside(main){
 // A triangle spanning the centre of the outsole must not borrow the
 // tongue's texels. Mirror only that side of its UV seam, keeping joints.
 const g=main.geometry,{uv}=g.attributes,ix=g.index.array
 const refs=Array.from({length:uv.count},(_,i)=>({i})),idx=Array.from(ix),mirrored=new Map()
 for(let i=0;i<ix.length;i+=3){
  const a=uv.getX(ix[i]),b=uv.getX(ix[i+1]),c=uv.getX(ix[i+2])
  if(max(a,b,c)-min(a,b,c)<.53)continue
  const side=a+b+c>1.5
  for(let j=i;j<i+3;j++){
   const k=ix[j]
   if((uv.getX(k)>.5)===side)continue
   if(!mirrored.has(k)){mirrored.set(k,refs.length);refs.push({i:k})}
   idx[j]=mirrored.get(k)
  }
 }
 if(!mirrored.size)return
 main.geometry=remesh(g,{refs,idx})
 const out=main.geometry.attributes.uv
 for(const [k,i] of mirrored)out.setX(i,1-uv.getX(k))
 g.dispose()
}
// Taper all material boundaries together. Keep the metatarsal contact
// patch and the ankle fixed while extending the very front of the last.
function pointed(m){
 const g=m.geometry,{position:p}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1e3,y=p.getY(i)*1e3,z=p.getZ(i)*1e3
  const end=smooth((z-95)/107),k=1-smooth((y-81)/48)
  const axis=sign(x)*(173-10*end)
  p.setXYZ(i,(x+(axis-x)*(.12*smooth((z-29)/86)+.713*end)*k)*.001,
   (y-7*smooth((y-19)/43)*smooth((z-59)/61)*k+3*end)*.001,(z+30*end*k)*.001)
 }
 p.needsUpdate=true
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
}
function knit(m,id){
 // The old tube is a separate gaiter, wider than both the calf and the
 // knit in the shoe atlas. Taper around the slanted shin, including cuffs.
 const g=m.geometry,{position:p}=g.attributes
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)*1e3,x=p.getX(i)*1e3,z=p.getZ(i)*1e3,side=sign(x)
  let dx,dz,k,shiftX,shiftZ
  if(id==='C07'){
   const t=smooth((y-86)/154)
   dx=165-13*t;dz=19+9*t
   k=.73-.05*t;shiftX=1+4*t;shiftZ=-3-14*t
  }else{
   const loafer=id==='A06'
   dx=loafer?174:153;dz=loafer?27:21
   k=loafer?.76:.74;shiftX=loafer?3:6;shiftZ=loafer?-6:-5
  }
  p.setX(i,side*(dx+shiftX+(abs(x)-dx)*k)*.001)
  p.setZ(i,(dz+shiftZ+(z-dz)*k)*.001)
 }
 p.needsUpdate=true
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
}
function finishPair(actor,id,socks,byName){
 const style=finishes[id]
 const {Buty:main,Guma:rubber,Podeszwa:sole,Wypustka:trim,Okucia:eye,Sznurówki:laces}=byName
 for(const m of socks){
  const mat=m.material
  mat.color.set(style.sock)
  if(style.kind){
   if(id==='C07'||id==='B03'||id==='A06')knit(m,id)
   // Older rigs bake the sock's old tint into vertex colours. C07 also
   // carries two independent narrow ribbed cuffs per leg.
   mat.vertexColors=false;mat.roughness=.9
   if(mat.name==='bfbeb8')mat.color.set('#d4d7b1')
   if(mat.name==='b7b7b1')mat.color.set('#c2cd71')
   mat.needsUpdate=true
  }
 }
 if(style.point){
  for(const m of [main,rubber,trim,sole])if(m)pointed(m)
  for(const m of [eye,laces])if(m)m.visible=false
 }
 if(!actor.detail){
  const floor=floors(rubber)
  if(simplify.supported){
   shell([rubber,sole,trim,main])
   for(const m of socks)if(m.geometry.index.count>3*118)sock(m)
   seat(rubber,floor)
  }
  perimeter(trim,style.tip)
  for(const [m,col,rough] of [[rubber,style.bottom,.85],[trim,style.welt,.79],[eye,style.eye,.41],[laces,style.cord,.84]]){
   const mat=m.material
   mat.color.set(col);mat.map=null;mat.roughness=rough;mat.vertexColors=false;mat.needsUpdate=true
  }
  eye.material.metalness=.45
  if(style.kind==='loafer'){
   saddle(main,eye,laces,style.axis)
   eye.material.color.set(style.eye);laces.material.color.set(style.cord)
  }
  const {position:p,uv}=sole.geometry.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)*1000+60)/(style.tip+79),p.getY(i)*1000/(style.kind?54:50))
  uv.needsUpdate=true
  finish(sole.material,id+' • otok',384,80,(u,v,n)=>midsole(id,u,v,n))
  sole.material.roughness=.77
 }
 const {position:p,uv,color}=main.geometry.attributes
 const mat=main.material,low=actor.detail>0
 const tints=low?null:new Float32BufferAttribute(new Float32Array(p.count*3),3)
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)*1000,z=p.getZ(i)*1000
  const x=abs(p.getX(i))*1000-style.axis-7*bell((z-.58*style.tip)/67)
  const hem=weltHeight(id,z)
  const sock=id==='A06'?uv.getX(i)>.83&&uv.getY(i)<.30:
   id==='A07'||id==='C02'?uv.getY(i)<.30:uv.getX(i)>.77&&uv.getY(i)>.84
  // B03 wears ankle socks. Shorten only the knit island, avoiding the
  // eyestay, heel and the foot's contact points even at the lowest LOD.
  if(sock&&id==='B03'&&y>101){
   const t=(y-101)/112
   p.setXYZ(i,sign(p.getX(i))*(158+(abs(p.getX(i))*1e3-158+7*t)*(1-.18*t))*.001,
    (101+30*t)*.001,(16+(z-16)*(1-.16*t))*.001)
  }
  const u=sock&&style.kind?.5+min(.48,max(-.48,x/134)):
   low?.5+.5*sign(x)*min(.996,Math.atan2(abs(x),y-hem)/(2*PI/3)):.5+Math.atan2(x,max(.01,y-hem+1.8))*.297
  const v=sock?.985:max(0,(z+60)/(style.tip+79))
  uv.setXY(i,u,v)
  if(!low){
   const k=color?.getX(i)??1,b=.71+.29*k
   tints.setXYZ(i,b,b,b)
  }
 }
 if(tints)main.geometry.setAttribute('color',tints)
 if(id==='B03'){
  p.needsUpdate=true
  main.geometry.computeBoundingBox();main.geometry.computeBoundingSphere()
 }
 uv.needsUpdate=true;mat.vertexColors=!low;mat.roughness=style.rough
 if(low){
  underside(main)
  finish(mat,id+' • sylwetka',160,192,(u,v,n)=>distant(id,abs(2*u-1),v,n))
 }
 else finish(mat,id+' • cholewka',288,512,(u,v,n)=>suede(id,u,v,n))
}

export async function streetShoes(actor){
 const id=actor.recipe.source
 if((!finishes[id]&&id!=='A10'&&id!=='A12'&&id!=='B10')||installed.has(actor))return
 const skate=id!=='A10',parts=[],socks=[],byName={}
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh||!/^(Obuwie_|Buty_i_skarpety_)/.test(m.name))return
  const key=m.material.name
  if(key==='201e23'||(finishes[id]?.kind&&m.name.startsWith('Buty_i_skarpety_')&&key!=='Buty'))socks.push(m)
  else byName[key]=m
  parts.push(m)
 })
 const {Buty:main,Guma:rubber,Podeszwa:sole,Wypustka:trim,Okucia:eye,Sznurówki:laces}=byName
 if(!main)return
 if(!actor.detail)await MeshoptSimplifier.ready
 const count=()=>parts.reduce((s,m)=>s+(m.visible?m.geometry.index.count/3:0),0)
 const before=count()
 if(finishes[id]){
  finishPair(actor,id,socks,byName)
  actor.diagnostics.triangles+=count()-before
  installed.add(actor)
  return
 }
 for(const m of socks)m.material.color.set(skate?'#282835':'#34232b')
 if(actor.detail){
  shape(main,skate)
  const p=main.geometry.attributes.position
  const c=new Float32BufferAttribute(new Float32Array(p.count*3),3)
  main.geometry.setAttribute("color",c)
  const mat=main.material
  mat.map=null;mat.vertexColors=true;mat.color.set(0xffffff)
  for(let i=0;i<p.count;i++){
   const y=1000*p.getY(i),z=p.getZ(i)*1000
   const bottom=skate?26+8*smooth((z-151)/51):18
   const tone=skate?(y<bottom?[.84,.81,.76]:[.008,.01,.016]):(y<bottom?[.011,.008,.01]:[.063,.014,.021])
   c.setXYZ(i,...tone)
  }
  c.needsUpdate=mat.needsUpdate=true
 }else{
  const floor=floors(rubber)
  for(const m of [rubber,sole,trim,main,eye,laces])shape(m,skate)
  if(MeshoptSimplifier.supported){
   shell([rubber,sole,trim,main])
   for(const m of socks)sock(m)
   seat(rubber,floor)
  }
  // The source welt includes an independent ribbon across the toe.
  // Keep the perimeter only. The new apron and cap use their own stitching.
  const g=trim.geometry,p=g.attributes.position
  const keep=new Set()
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i)
   if(z<(skate?.14:.112)||z>(skate?.178:.148))keep.add(i)
  }
  const ix=g.index.array
  if(MeshoptSimplifier.supported){
   let prev
   do{
    prev=keep.size
    for(let j=0;j<ix.length;j+=3){
     const a=ix[j],b=ix[j+1],c=ix[j+2]
     if(keep.has(a)||keep.has(b)||keep.has(c))keep.add(a).add(b).add(c)
    }
   }while(keep.size>prev)
   g.setIndex(Array.from(ix).filter(i=>keep.has(i)))
  }
  upper(main,skate)
  rubber.material.color.set(skate?'#92775c':'#201c20')
  trim.material.color.set(skate?'#e7e5df':'#261921')
  sole.material.color.set(skate?'#f6f2e7':'#292428')
  sole.material.roughness=.78
  if(skate){
   eye.material.color.set('#454758')
   eye.material.metalness=.42
   laces.material.color.set('#282832')
   const {position:p,uv}=sole.geometry.attributes
   for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)+.055)/.265,p.getY(i)/.044)
   uv.needsUpdate=true
   finish(sole.material,'Trampki • wulkanizowana guma',512,96,(u,v,n)=>{
    const y=v*44,z=265*u-55
    const stripe=bell((y-21-9*smooth((z-144)/60)-6*smooth((28-z)/64))/.69)
    const k=1-.28*stripe+.024*sin(y*3)+.04*n+.034*sin(z*3)*smooth((z-140)/22)
    return [243*k,239*k,230*k]
   })
  }else saddle(main,eye,laces)
 }
 actor.diagnostics.triangles+=count()-before
 installed.add(actor)
}
