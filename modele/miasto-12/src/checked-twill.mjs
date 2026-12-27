import * as T from 'three'
const {abs,sin,cos,PI,exp,sign,hypot}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>exp(-x*x)
const TAU=2*PI

// Eight checks per repeat. Warm and cool yarns alternate in a 2/2 twill.
// The plain yarn shadow and ridges use the same height as the bump texture.
export function checkedTwill(){
 const n=512,data=new Uint8Array(4*n*n),relief=new Uint8Array(n*n)
 const line=x=>abs(x-Math.round(x))
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const u=j/n,v=i/n,k=i*n+j
  const x=8*u+.006*sin(6*PI*v),y=8*v+.007*sin(TAU*2*u)
  const a=bell(line(x)/.048),b=bell(line(y)/.043)
  const d=bell(line(x-.089)/.05)+bell(line(y-.083)/.054)
  const w=(Math.floor(j/4)+Math.floor(i/4))%4<2
  const light=(w?cos((j+.5)*PI/2):cos((i+.5)*PI/2))
  const fuzz=sin(i*65.123+j*93.1)*12+4*cos(TAU*(u*27+v*39))
  const c=(w?4:-4)+light*7+fuzz+43*a+32*b-13*d+6*cos(8*TAU*(u+v))+
    6*sin(8*TAU*u)+4*sin(8*TAU*v)
  data.set([104+c+5*a,102+c+2*b,86+c+6*b,255],4*k)
  relief[k]=116+42*light+fuzz+9*a+11*b
 }
 function finish(data,format){
  const m=new T.DataTexture(data,n,n,format)
  m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8;m.generateMipmaps=true
  m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.needsUpdate=true
  return m
 }
 const map=finish(data,T.RGBAFormat)
 map.colorSpace=T.SRGBColorSpace;map.name='Dwunitkowa krata • oliwka'
 return {map,bumpMap:finish(relief,T.RedFormat)}
}

// Select a pattern piece per triangle, duplicate UVs only at seams.
// A single planar projection would stretch the warp along both side seams.
function layPanel(m,sk,coat){
 const g=m.geometry,old=g.attributes,p=old.position
 const indices=[],ids=new Map(),vertices=[],uv=[],panels=[]
 for(let i=0;i<p.count;i++){
  const name=sk.bones[old.skinIndex.getX(i)].name
  panels.push(coat?(/Arm|Hand/.test(name)?1:0):2)
 }
 const period=.086
 const tri=g.index.array
 for(let k=0;k<tri.length;k+=3){
  const a=tri[k],b=tri[k+1],c=tri[k+2],x0=(p.getX(a)+p.getX(b)+p.getX(c))/3
  const central=coat?panels[a]+panels[b]+panels[c]<2:false
  const side=sign(x0)||1,flip=(p.getZ(a)+p.getZ(b)+p.getZ(c))<.09
  const panel=central?0:coat?1:2
  for(const i of [a,b,c]){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=x*side
   let angle,v=y,checks
   if(!panel){
    // Split at centre back. The two fronts meet at the zip.
    angle=Math.atan2(x,(z-.035)*1.23)
    checks=76
    v+=.003*sin(24*x+3*y)
   }else if(panel===1){
    const t=.674*(u-.119)-.739*(y-1.10)
    const r=.739*(u-.119)+.674*(y-1.10)
    const d=z-.015-.79*Math.max(0,t-.192)
    angle=Math.atan2(d,r)
    checks=40
    v=t+.34*Math.max(0,t-.186)+.22*smooth((t-.155)/.062)*d
   }else{
    const axis=.082+.106*(.73-y)
    const crotch=smooth((y-.623)/.127)
    angle=Math.atan2(u-axis*(1-crotch),(z-.025)*1.12)
    checks=56
   }
   const wrap=panel===1?(angle<0&&flip===false):(angle<0)
   let turn=angle/TAU
   if(panel===1){
    // seam along inner sleeve, select branch using the face normal of the panel
    if(flip&&angle>PI/2)turn--
    if(wrap&&angle< -PI/2)turn++
   }else if(flip&&wrap)turn++
   const id=i*100+10*panel+Number(side>0)*4+Math.round(turn-angle/TAU)
   if(!ids.has(id)){
    ids.set(id,vertices.length);vertices.push(i)
    uv.push(turn*checks/8,v/period)
   }
   indices.push(ids.get(id))
  }
 }
 for(const [name,attr] of Object.entries(old)){
  if(name==='uv')continue
  const n=attr.itemSize,arr=new attr.array.constructor(vertices.length*n)
  for(let i=0;i<vertices.length;i++)for(let j=0;j<n;j++)arr[i*n+j]=attr.array[vertices[i]*n+j]
  g.setAttribute(name,new T.BufferAttribute(arr,n,attr.normalized))
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
}

export function tailoredChecks(actor){
 const fabric=checkedTwill()
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const name=m.material.name
  const jacket=name==='Góra • cropzip',pants=name==='Dół • baggy'
  const upper=jacket||['4d4e47','5f6158','b7b2aa','Wyłogi kurtki'].includes(name)||/^A08_(Suwak|Lampasy|Haft)/.test(m.name)
  const lower=pants||name==='51544e'||/^Lamówki_|^A08_Pas/.test(m.name)
  const skin=name==='Cera'
  if(!upper&&!lower&&!skin)return
  const g=m.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),u=abs(x),y=p.getY(i),z=p.getZ(i),s=sign(x)
   if(skin){
    // Allow the lower hem to rise on the side of the bent arm.
    if(u<.16&&y>.815&&y<.972)p.setY(i,y+.056*smooth((y-.84)/.068))
    continue
   }
   if(upper){
    const body=1-smooth((u-.121)/.058),end=body*(1-smooth((y-.906)/.117))
    const fold=end*(.0042*sin(x*137+y*16+z*13)+.0023*cos(211*x-13*y))
    const sleeve=smooth((u-.125)/.067)
    const t=.674*(u-.119)-.739*(y-1.10)
    const elbow=(bell((t-.201)/.062)+.8*bell((t-.318)/.049))*sleeve
    const crush=elbow*(.005*sin(128*t+25*z+2*s)+.003*cos(194*t-19*z))
    const rib=bell((y-.905)/.021)*body
    const rise=(.021+.012*smooth((x+.08)/.19))*end
    p.setXYZ(i,x*(1-.055*end-.054*rib)+s*(fold+crush*.71),
      y+rise+crush*.55+.002*sin(x*55+z*9)*end,
      z+(z-.037)*(-.079*end-.06*rib)+fold+crush*.86)
   }else{
    const ankle=bell((y-.14)/.085),knee=bell((y-.401)/.077)
    const d=(.007*ankle+.003*knee)*sin(89*y+17*z-20*u+.8*s)
    const soft=smooth((.824-y)/.116)*smooth((y-.084)/.162)
    const pleat=soft*(.005*sin(u*102+5*y+1.5*sin(10*y))+.004*sin(54*u-2*y))
    p.setXYZ(i,x+s*d,y-.021*bell((y-.088)/.086),z+d+pleat*smooth((z-.04)/.057))
   }
  }
  p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere()
  if(!skin)g.computeVertexNormals()
  if(!jacket&&!pants)return
  if(pants)m.material.side=T.DoubleSide
  layPanel(m,actor.skeleton,jacket)
  Object.assign(m.material,{map:fabric.map,bumpMap:actor.detail?null:fabric.bumpMap,bumpScale:.00012,roughness:.89,needsUpdate:true})
 })
 const dispose=actor.dispose
 actor.dispose=()=>{dispose();fabric.map.dispose();fabric.bumpMap.dispose()}
}

