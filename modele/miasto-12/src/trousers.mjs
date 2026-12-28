import * as T from 'three'
import {physique} from './body.mjs'
import {pivot} from './sculpt.mjs'
import {fabrics} from './collection.mjs'

const {abs,min,max,sin,hypot,exp}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>max(0,min(1,x))
const bell=x=>exp(-x*x)
// Additional ease at the rolled hem, knee, thigh. The folded edge is already
// part of the photographed rig, including a separate layer of reverse denim.
const cuts={
 original:[0,0,0],
 taper:[-.10,-.075,.07],
 straight:[.18,.035,.038],
 wide:[.405,.15,.142]
}
const jeans=/^(Dół • baggy|Wywinięcie • denim|Krawędź • indygo|Ścieg • płótno|Szew boczny|Stębnówka|18283c)$/
const cuff=/^(Wywinięcie|Krawędź|Ścieg) •/
const ridge=x=>bell(x)-.59*bell((x+.99)*1.48)
const names=['LeftLeg','RightLeg']
const swatches=new Map(fabrics.map(o=>[o.id,o]))
function hinge(sk,name){
 const b=sk.getBoneByName(name)
 const bind=sk.boneInverses[sk.bones.indexOf(b.parent)].clone()
   .multiply(sk.boneInverses[sk.bones.indexOf(b)].clone().invert())
 const rest=new T.Quaternion().setFromRotationMatrix(bind).normalize()
 return ()=>smooth((b.quaternion.angleTo(rest)-.055)/1.62)
}

// Blend the posed normals along with the offsets. Using the original indices
// keeps the UVs, native leg weights and every separately stitched trim intact.
function bends(m,delta){
 const g=m.geometry,{position:p,normal:n}=g.attributes
 const pos=[],norm=[],bent=p.clone()
 for(let i=0;i<p.count;i++){
  const j=3*i
  bent.setXYZ(i,p.getX(i)+delta[j],p.getY(i)+delta[j+1],p.getZ(i)+delta[j+2])
 }
 const tmp=new T.BufferGeometry()
 tmp.setAttribute('position',bent);tmp.setIndex(g.index);tmp.computeVertexNormals()
 const bn=tmp.attributes.normal
 for(let k=0;k<2;k++){
  const x=new T.Float32BufferAttribute(new Float32Array(delta.length),3)
  const v=new T.Float32BufferAttribute(new Float32Array(delta.length),3)
  x.name=v.name='Denim_'+names[k]
  for(let i=0;i<p.count;i++){
   // The fly is shared by both legs. Cross-fade there so lifting just
   // one thigh cannot pull an abrupt ridge down the centre seam.
   const w=smooth(.5+(k?-1:1)*p.getX(i)/.066)
   if(!w)continue
   const j=3*i
   x.setXYZ(i,w*delta[j],w*delta[j+1],w*delta[j+2])
   v.setXYZ(i,w*(bn.getX(i)-n.getX(i)),w*(bn.getY(i)-n.getY(i)),w*(bn.getZ(i)-n.getZ(i)))
  }
  pos.push(x);norm.push(v)
 }
 g.morphTargetsRelative=true
 g.morphAttributes.position=pos;g.morphAttributes.normal=norm
 m.updateMorphTargets()
 return m.morphTargetInfluences
}

// One mirrored panel per face, abutting at u=.5. Fine topstitching uses a
// shared mask instead of generating hundreds of individual pieces of thread.
let seams,users=0
function pocketMap(){
 const width=512,height=256,data=new Uint8Array(width*height*4)
 const edge=[21,36,55],fold=[47,69,92],fibre=[100,120,139],thread=[148,136,113]
 function stroke(points,radius,colour,step=0){
  let length=0
  for(let i=1;i<points.length;i++){
   const [sx,sy]=points[i-1],[tx,ty]=points[i],x=tx-sx,y=ty-sy,d=hypot(x,y)
   for(let v=Math.floor(min(sy,ty)-radius);v<=max(sy,ty)+radius;v++){
    for(let u=Math.floor(min(sx,tx)-radius);u<=max(sx,tx)+radius;u++){
     const t=d?clamp(((u-sx)*x+(v-sy)*y)/(d*d)):0
     if(step&&(length+d*t)%step>step*.62)continue
     if((u-sx-x*t)**2+(v-sy-y*t)**2>radius*radius)continue
     const k=4*(width*v+u)
     data[k]=colour[0];data[k+1]=colour[1];data[k+2]=colour[2];data[k+3]=255
    }
   }
   length+=d
  }
 }
 const opening=[[111,9],[116,34],[125,57],[139,77],[156,92],[177,102],[198,109],[223,113]]
 const rear=[[292,59],[442,46],[446,169],[372,206],[298,179],[292,59]]
 const top=[[293,71],[443,58]]
 for(const path of [opening,rear,top]){
  stroke(path,4,edge);stroke(path,2.4,fold)
  stroke(path,1.05,thread,7)
 }
 stroke(opening.map(([x,y])=>[x-6,y+5]),.91,fibre,7)
 stroke([[299,67],[305,173],[371,198],[439,164],[435,57]],.90,fibre,7)
 stroke([[298,104],[336,112],[369,131],[404,105],[440,93]],1.15,fibre,7)
 // A pressed fly seam continues from the waistband to the crotch. Use
 // indigo thread here rather than the contrasting pocket topstitch.
 stroke([[3,8],[3,156],[5,178],[10,189]],2.2,fold)
 stroke([[7,8],[7,154],[9,176]],.94,fibre,6)
 for(const p of [[114,22],[217,113],[298,63],[436,51]]){
  stroke([p,p],4,edge);stroke([p,p],2.96,[176,117,73]);stroke([p,p],1.4,[225,187,115])
 }
 const t=new T.DataTexture(data,width,height)
 t.name='Denim • kieszenie';t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true
 return t
}

// Project the pocket seams onto the actual hip panel. Copy only its visible
// triangles, preserving skin weights and both knee morphs even when seated.
function pockets(cloth,hip){
 const src=cloth.geometry,{position:p,normal:n}=src.attributes,ix=src.index.array
 const g=new T.BufferGeometry(),indices=[],ids=[],uv=[],seen=new Map()
 let radius=.075
 for(let i=0;i<p.count;i++)if(abs(p.getY(i)-hip.y)<.022)radius=max(radius,abs(p.getX(i)))
 const height=hip.y+.067
 function corner(i,back){
  const key=i+back*p.count
  let j=seen.get(key)
  if(j===undefined){
   j=ids.length;seen.set(key,j);ids.push(i)
   uv.push(.5*(back+clamp(abs(p.getX(i))/radius)),clamp((height-p.getY(i))/.20))
  }
  indices.push(j)
 }
 for(let j=0;j<ix.length;j+=3){
  const a=ix[j],b=ix[j+1],c=ix[j+2]
  if(min(p.getY(a),p.getY(b),p.getY(c))>height||max(p.getY(a),p.getY(b),p.getY(c))<height-.20)continue
  const back=+(p.getZ(a)+p.getZ(b)+p.getZ(c)<3*hip.z)
  corner(a,back);corner(b,back);corner(c,back)
 }
 function copied(attribute){
  const {itemSize:size,array}=attribute
  const buffer=new array.constructor(ids.length*size)
  for(let i=0;i<ids.length;i++)for(let j=0;j<size;j++)buffer[i*size+j]=array[ids[i]*size+j]
  const attr=new T.BufferAttribute(buffer,size,attribute.normalized);attr.name=attribute.name
  return attr
 }
 for(const name of ['position','normal','skinIndex','skinWeight','color'])if(src.attributes[name])g.setAttribute(name,copied(src.attributes[name]))
 const dst=g.attributes.position
 for(let j=0;j<ids.length;j++){
  const i=ids[j],d=.00077
  dst.setXYZ(j,p.getX(i)+d*n.getX(i),p.getY(i)+d*n.getY(i),p.getZ(i)+d*n.getZ(i))
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
 g.morphTargetsRelative=true
 for(const k of ['position','normal'])g.morphAttributes[k]=src.morphAttributes[k].map(copied)
 const mat=new T.MeshStandardMaterial({map:seams??=pocketMap(),vertexColors:!!g.attributes.color,roughness:.82,alphaTest:.32})
 mat.name='Kieszenie • jeans';users++
 function release(){
  mat.removeEventListener('dispose',release)
  if(!--users){seams.dispose();seams=null}
 }
 mat.addEventListener('dispose',release)
 const m=new T.SkinnedMesh(g,mat);m.name='Kieszenie_jeans'
 m.bind(cloth.skeleton,cloth.bindMatrix);cloth.parent.add(m)
 return m.morphTargetInfluences
}

// Simplification leaves a triangle fan across each low-detail ankle. Its
// vertices lie on the bottom UV row. Keep the vertical wall and the actual
// turned edge, removing only the horizontal cap that cuts through the foot.
function openCuff(g){
 const {uv,position:p}=g.attributes,ix=g.index.array,kept=[]
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  if(max(uv.getY(a),uv.getY(b),uv.getY(c))<.012&&max(p.getY(a),p.getY(b),p.getY(c))<.101)continue
  kept.push(a,b,c)
 }
 if(kept.length===ix.length)return
 // Avoid unreferenced vertices with invalid normals in the exported GLB.
 const remap=new Map()
 for(const i of kept)if(!remap.has(i))remap.set(i,remap.size)
 for(const [name,attr]of Object.entries(g.attributes)){
  const {itemSize:size,array}=attr
  const values=new array.constructor(remap.size*size)
  for(const [i,j]of remap)for(let k=0;k<size;k++)values[size*j+k]=array[size*i+k]
  g.setAttribute(name,new T.BufferAttribute(values,size,attr.normalized))
 }
 g.setIndex(kept.map(i=>remap.get(i)))
}

function transferWeights(src,output,i,corners,factors){
 const weights=new Map()
 for(let c=0;c<corners.length;c++)for(let j=0;j<4;j++){
  const joint=src.skinIndex.getComponent(corners[c],j)
  const w=src.skinWeight.getComponent(corners[c],j)*factors[c]
  if(w)weights.set(joint,(weights.get(joint)||0)+w)
 }
 const joints=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const sum=joints.reduce((v,o)=>v+o[1],0)
 for(let j=0;j<4;j++){
  output.skinIndex.setComponent(i,j,joints[j]?.[0]??0)
  output.skinWeight.setComponent(i,j,(joints[j]?.[1]??0)/sum)
 }
}

// A raised side seam is denser than its supporting panel. Locate the
// outermost cloth triangle in each seam vertex's YZ cross-section once,
// then transfer its deformation. No raycasting at playback time.
function fitSeams(panel,bend,threads,hip){
 const g=panel.geometry,q=g.attributes.position,ix=g.index.array
 const bins=new Map(),index=y=>Math.floor(y*64)
 for(let j=0;j<ix.length;j+=3){
  const a=ix[j],b=ix[j+1],c=ix[j+2]
  const y=q.getY(a),z=q.getZ(a),Y=q.getY(b),Z=q.getZ(b),v=q.getY(c),w=q.getZ(c)
  if(max(z,Z,w)<-.01||min(z,Z,w)>.10)continue
  const side=Math.sign(q.getX(a))
  if(side*q.getX(b)<0||side*q.getX(c)<0)continue
  const d=(Y-y)*(w-z)-(v-y)*(Z-z)
  if(abs(d)<1e-10)continue
  const tri={a,b,c,y,z,uy:(w-z)/d,uz:(y-v)/d,vy:(z-Z)/d,vz:(Y-y)/d}
  for(let k=index(min(y,Y,v));k<=index(max(y,Y,v));k++){
   if(!bins.has(side*k))bins.set(side*k,[])
   bins.get(side*k).push(tri)
  }
 }
 for(const [m,delta] of threads){
  const out=m.geometry.attributes,p=out.position
  const height=m.material.name==='Stębnówka'?.00195:.00129
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.sign(x)
   if(y<.151||y>hip+.006)continue
   let best=0,t,l,r
   for(const a of bins.get(side*index(y))||[]){
    const u=(y-a.y)*a.uy+(z-a.z)*a.uz,v=(y-a.y)*a.vy+(z-a.z)*a.vz
    if(u<0||v<0||u+v>1)continue
    const d=side*(q.getX(a.a)*(1-u-v)+q.getX(a.b)*u+q.getX(a.c)*v)
    if(d>best){best=d;t=a;l=u;r=v}
   }
   if(!t||abs(best-abs(x))>.018)continue
   const relief=.00044*Math.tanh((abs(x)-best-height)*930)
   p.setX(i,side*(best+height+relief))
   transferWeights(g.attributes,out,i,[t.a,t.b,t.c],[1-l-r,l,r])
   for(let j=0;j<3;j++)
    delta[3*i+j]=bend[3*t.a+j]*(1-l-r)+bend[3*t.b+j]*l+bend[3*t.c+j]*r
  }
  out.skinWeight.needsUpdate=out.skinIndex.needsUpdate=true
 }
}

// Some low-detail edges run straight from the mobile thigh to the top of
// the waistband. Split them in the tuck so flexing the thigh cannot pull a
// triangle through the jacket. New vertices share edges and skin weights.
function waistRow(g,y){
 const {position:p}=g.attributes,ix=g.index.array
 const edges=new Map(),add=[],tri=[]
 function cross(a,b){
  if(a>b)return cross(b,a)
  const key=a*p.count+b
  if(!edges.has(key)){
   edges.set(key,p.count+add.length)
   add.push([a,b,(y-p.getY(a))/(p.getY(b)-p.getY(a))])
  }
  return edges.get(key)
 }
 for(let i=0;i<ix.length;i+=3){
  let a=ix[i],b=ix[i+1],c=ix[i+2]
  const x=p.getY(a)>y,u=p.getY(b)>y,v=p.getY(c)>y
  if(x===u&&x===v){tri.push(a,b,c);continue}
  if(x===u)[a,b,c]=[c,a,b]
  else if(x===v)[a,b,c]=[b,c,a]
  const d=cross(a,b),e=cross(a,c)
  tri.push(a,d,e,d,b,c,c,e,d)
 }
 for(const [name,attr]of Object.entries(g.attributes)){
  const {itemSize:size,array}=attr
  const values=new array.constructor((p.count+add.length)*size)
  values.set(array)
  if(name!=='skinIndex'&&name!=='skinWeight')add.forEach(([a,b,t],i)=>{
   for(let j=0;j<size;j++)values[size*(p.count+i)+j]=mix(array[a*size+j],array[b*size+j],t)
  })
  g.setAttribute(name,new T.BufferAttribute(values,size,attr.normalized))
 }
 add.forEach(([a,b,t],i)=>{
  transferWeights(g.attributes,g.attributes,p.count+i,[a,b],[1-t,t])
 })
 g.setIndex(tri)
}

export function trousers({rig,sk,r,detail,underwear}){
 const source=r.source==='A03'
 if(underwear||(!source&&(r.source||!['denim','cargo','chino','jogger'].includes(r.bottom))))return
 const {legCut='original',legFit=0,legOpening=0,legHem=0}=r
 if(!source&&legCut==='original'&&!legHem)return
 const body=physique(r,sk)
 const [hip,knee,foot]=['LeftUpLeg','LeftLeg','LeftFoot'].map(n=>body.joint(n,pivot(sk,n)))
 const L=knee.y-foot.y,U=hip.y-knee.y
 const [hem,kneeEase,thighEase]=cuts[legCut]||cuts.original
 const animated=[],angle=names.map(n=>hinge(sk,n))
 const long=max(0,legHem),rolled=max(0,-legHem)
 const looseness=legCut==='wide'?1:legCut==='taper'?.43:.71
 // A stiff, heavy cloth bridges the knee in broader ridges. Softer weaves
 // buckle into closer folds. Original A03 already wears denim.
 const material=source&&r.trouserFabric==='original'?'denim':r.trouserFabric
 const denim=source&&material==='denim'
 const fullness=source?clamp(max(1.6*(r.bodyFat||0),.82*(r.legMuscle||0)+.59*(r.thighs||0))):0
 const {build=0,legMuscle=0,belly=0,waist=0,bodyFat=0}=r
 const mass=max(0,build),lean=min(0,build),muscle=max(0,legMuscle)
 // In flexion a pronounced abdomen bears down farther along the thigh,
 // whereas a broad waist needs the extra clearance closer to the hip.
 const abdomen=source?clamp(max(.62*belly+.75*mass,.78*waist+.70*build)):0
 const projection=source?max(max(0,belly)**3,mass*max(0,bodyFat)):0
 const compression=detail?.543+.163*muscle+.055*min(0,legMuscle)+.16*mass+.067*lean
   :.65+.062*muscle+.10*mass
 const {stiffness,thickness}=swatches.get(material)||swatches.get('denim')
 const breadth=.68+.33*stiffness+18*thickness
 const wrinkle=(detail?.58:1)*(.51+.49*looseness)*(1-.31*(r.tension||0))*(.61+.39*stiffness+27*thickness)
 const pleat=x=>ridge(x/breadth)
 const stride=source?.087+.005*max(0,r.feet||0)+.006*max(0,-r.legs||0):r.base==='m'?.112:.094
 const magnitude=source?1:.74
 const threads=[]
 let found=false,panel,panelDelta
 function finish(m,delta){
  const g=m.geometry
  g.attributes.position.needsUpdate=true
  g.computeVertexNormals()
  if(delta)animated.push(bends(m,delta))
  g.computeBoundingSphere();g.computeBoundingBox()
 }
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,name=mat.name
  if(source?!jeans.test(name):!m.name.startsWith('Bottom_')||name==='Cera')return
  found=true
  const cloth=name==='Dół • baggy',flipped=cuff.test(name)
  const g=m.geometry
  if(detail&&name==='Wywinięcie • denim')openCuff(g)
  if(detail&&cloth)waistRow(g,hip.y+.034)
  const {position:p,color,skinWeight,skinIndex}=g.attributes
  const active=source?!flipped:legCut!=='original'&&name!=='Ściągacz'&&g.boundingBox.max.y>knee.y-.20
  const delta=active?new Float32Array(3*p.count):null
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=x<0?-1:1,a=abs(x)
   const f=(y-foot.y)/L,u=(y-knee.y)/U
   if(!source&&u>.99)continue
   // Cylindrical coordinates follow the deformed bones, with the fabric
   // hanging slightly behind the calf. Leave room inside the stride.
   const ax=mix(mix(foot.x,knee.x,clamp(f)),hip.x,clamp(u))
   const az=mix(mix(foot.z,knee.z,clamp(f)),hip.z,clamp(u))
   const dx=a-ax,dz=z-az
   const size=max(.045,hypot(dx,dz))
   const outer=dx/size,front=dz/size
   const turn=1-smooth((f-.17)/.15)
   const end=1-smooth((f-.22)/.8)
   const top=smooth((u+.04)/.52)*(1-smooth((u-.56)/.42))
   const rise=1-smooth((u-.58)/.4)
   // The hand and the jacket stay clear of the pocket area even on a
   // wide cut. The upper and lower ease controls are independent.
   const thigh=thighEase+legFit*(source?.155:0)
   const lower=hem+legOpening*(source?.254:0)
   const space=magnitude*mix(mix(kneeEase,lower,end),thigh,smooth((u+.03)/.49))*rise
   const easeX=max(-.145,space),easeZ=max(-.15,space*.68)
   const inner=smooth((a-.018)/.072)
   const cap=source?smooth((f-.12)/.51):.33
   const easeInside=1-(.34+.42*cap)*smooth(-outer/.86)
   const sideBias=side*.16
   const wave=sin(outer*2.7+.61*front+sideBias)
   // Splayed folds collect above the cuff. Peaks run at different angles
   // from the front to the side and die on the reinforced outseam.
   const edge=1-.77*smooth((outer-.74)/.24)
   const footFold=(
       .010*pleat((f-.257-.065*outer-.019*front-side*.014)/.062)
      +.008*pleat((f-.379+.094*outer-.037*front+side*.027)/.058)
      +.004*pleat((f-.517-.085*outer+side*.028)/.080)
    )*smooth((f-.165)/.092)*(1+.47*long-.46*rolled)
   const kneecap=bell((f-.983)/.243)
   const diagonal=(.0055*pleat((u+.097-.092*outer+side*.02)/.059)
     +.004*pleat((u-.121+.05*outer-.017*side)/.061))*(1-.66*max(front,0))
   const crease=wrinkle*(footFold+diagonal+.0022*top*wave)*edge
   const ripple=wrinkle*(.0028*sin(3.2*outer+1.23*front+sideBias)
      +.002*sin(6.7*front+2.35*outer+sideBias))*turn
   const expand=dx*easeX+(crease+ripple)*outer
   // Extend the reverse and both attached trims together, flaring only
   // the double thickness at the lip. Keep the lower contact at the shoe.
   const rim=denim&&flipped?smooth((y-.104)/.023):0
   const welt=rim*(.0038+.0009*wave)
   const width=inner*expand*(expand<0?easeInside:1)+welt*max(0,outer)
   const depth=dz*easeZ+(crease+ripple)*front+welt*front
   // At the toe box the cuff swings up instead of passing through the
   // laces. Surplus length is absorbed by the folds above the ankle.
   const instep=smooth((front-.15)/.7)
   const follow=1-smooth((f-.165)/.63)
   const lift=source?.071:.057
   const extra=(source?0:.007*legHem)+rolled*lift-long*(.030-.021*instep)
   const roll=source?(.004*wave+.004*front+.002*side*outer+rolled*.003)*turn:0
   const dy=extra*follow+roll+rim*(.0085+.0015*wave+.001*side*outer)
   // The rolled edge rests on the trainer. Transfer weight smoothly from
   // shin to foot on all seven panels, easing off if the cuff is rolled up.
   if(source&&y<.179&&sk.bones[skinIndex.getY(i)].name.endsWith('Foot')){
    const carry=.82*smooth((.179-y)/.072)*(1-.92*rolled)
    const w=skinWeight.getX(i)*carry
    skinWeight.setXY(i,skinWeight.getX(i)-w,skinWeight.getY(i)+w)
   }
   const drift=dy*(knee.x-foot.x)/L
   // The reference A-pose brings both legs towards the middle by 7.8%
   // of hip-to-hem distance. Turn surplus width into a soft inner fold.
   const raw=a+width+drift,d=stride*(hip.y-y-dy)+.003-raw
   const allowance=.5*(d+hypot(d,.0038))*smooth(a/.003)*(1-smooth((u-.60)/.20))
   // The coarse inner thigh has a single long edge into the crotch.
   // Reserve a little extra ease here to keep the panel from doubling back.
   const inseam=source&&detail?.0024*bell((y-hip.y+.16)/.041)*smooth((.045-a)/.021)*smooth(a/.006):0
   const tuck=source?smooth((y-hip.y+.105)/.138):0
   p.setXYZ(i,side*(raw+allowance+inseam)*(1-.115*tuck),y+dy,
      z+depth+dy*(knee.z-foot.z)/L-.25*tuck*max(z-hip.z,0))
   // The outseam resists compression. Short branching creases fan out
   // behind it into the bend. The lower LOD has fewer rows to bend.
   const gathers=denim&&u>-.68&&u<.38?wrinkle*(detail?.35:1)
     *smooth((outer+.18)/.95)*(1-smooth((front+.18)/.55))*(
       -.007*bell((u+.014-.044*front-.02*side)/.044)
       +.008*pleat((u+.10-.125*front+.012*side)/.047)
       +.006*pleat((u+.225-.155*front-.02*side)/.052)
       +.004*pleat((u+.37-.112*front+.018*side)/.064)
       +.006*pleat((u-.09+.08*front)/.047)):0
   if(cloth&&color){
    // Dye wears first on the knee, raised folds and the outside seam.
    const facing=clamp(.5+.56*front)
    let fade=(.105*top+.128*kneecap)*facing
    const rub=.061*bell((outer-.974)/.116)*rise
    let base=1-.157*rise+rub+crease*11
    if(denim){
     // Broad wash follows cloth coordinates, independent of the weave's
     // tiled UVs. Seam edges and raised creases retain a paler trace.
     const wash=.064*sin(17.23*y+11*x+2.6*front)*sin(5.4*outer+15.2*y+.43*side)
       +.033*sin(33.7*y+1.23*front+80*x)
     fade+=(.065*top+.12*kneecap+.081*bell((f-.50)/.25))*facing
       +.084*bell((front-.16)/.18)*smooth((outer-.68)/.31)*rise
     base+=(wash-.044)*rise+gathers*5.5-.084*bell((u+.09)/.16)*smooth(-front/.8)
    }
    color.setXYZ(i,min(1,color.getX(i)*(base+fade*1.52)),
      min(1,color.getY(i)*(base+fade)),min(1,color.getZ(i)*(base+.67*fade)))
   }else if(denim&&name==='Wywinięcie • denim'&&color){
    const join=smooth((outer-.74)/.2)*bell((front-.15+.10*rim)/.099)
    const tone=.95+.043*wave+.035*rim-.50*join
    color.setXYZ(i,min(1,tone*color.getX(i)),min(1,tone*color.getY(i)),min(1,tone*color.getZ(i)))
   }
   if(!active)continue
   // Deep flexion pulls material over the kneecap and gathers a pair
   // of oblique ridges behind the knee. The shoe and the cuff stay put.
   const pull=bell((u+.028)/.175)
   const inside=source?1-.42*smooth((-outer-.5)/.5):1
   const fold=inside*wrinkle*edge*(1-smooth((front+.33)/1.2))*(
     .010*pleat((u-.121+.107*outer-.023*side)/.052)
     +.009*pleat((u+.156-.083*outer+.022*side)/.060)
     +.005*pleat((u+.315+.069*outer-.034*side)/.061)
     +.004*(1-stiffness)*pleat((u+.023+.018*side)/.047))
   const back=smooth((.11-front)/.72)
   const dart=.0057*top*pleat((u-.637-.072*outer)/.051)*max(0,front)*wrinkle
   const radial=fold+dart+gathers-.77*diagonal*edge*wrinkle
   const j=i*3
   delta[j]=inner*side*(outer*radial+.0022*pull*outer)
   const lap=source?bell((y-hip.y+.080)/.069)*smooth((z-hip.z)/.078):0
   // A fuller thigh meets the jacket sooner when folded over the pelvis.
   // Compress the front of the lap only. The seated support is untouched.
   const press=fullness*.015*smooth((z-hip.z-.077)/.057)*bell((y-hip.y+.137)/.078)
   // When the knee folds, the rear of the thigh and calf share the
   // available depth. Leave the kneecap and outside silhouette alone.
   // The long triangles of the simplified mesh need a narrower mask.
   const pressure=compression+(detail?.145*lean*smooth((outer-.23)/.51):0)
   const pinch=source&&dz<-.006?pressure*(-dz-.006)*bell((u+.065)/.43)
     *(detail?smooth((-front+.045)/.95):smooth((-front+.20)/1.07)):0
   const hipEase=abdomen*smooth((z-hip.z-.034)/.067)*bell((y-hip.y+.136)/.116)
   const thighEaseFront=projection*smooth((z-hip.z-.060)/.055)*bell((y-hip.y+.212)/.132)
   // Redirect surplus length beside the inner knee on the fine mesh.
   // On the coarse mesh, ease the long inner seam into the lap instead.
   const across=abs(p.getX(i))
   const slide=source&&!detail?.006*smooth((z-.002)/.021)*smooth((.092-across)/.041)*bell((u+.085)/.081):0
   if(detail&&abdomen)delta[j]-=.008*side*smooth((.065-across)/.041)*bell((y-hip.y+.16)/.042)
     *bell((z-.04)/.045)*smooth(a/.009)*smooth(abdomen/.62)
   delta[j+1]=.0046*pull-.2*fold-.18*gathers-.014*lap-slide-.027*hipEase
   delta[j+2]=front*radial+pull*(.015*max(0,front)+.020*back)-.025*lap-press+pinch-.050*hipEase-.042*thighEaseFront
  }
  if(cloth){
   panel=m;panelDelta=delta
   mat.color.multiply(new T.Color(1.09,1.055,1.03))
   mat.roughness=.86
   if(color)color.needsUpdate=true
  }else if(name==='Wywinięcie • denim'){
   mat.color.multiply(new T.Color(1.29,1.23,1.19))
   mat.roughness=.91
   if(denim&&color)color.needsUpdate=true
  }else if(name==='Szew boczny')mat.color.multiplyScalar(denim?1.84:1.56)
  if(source&&(name==='Szew boczny'||name==='Stębnówka'))threads.push([m,delta])
  else finish(m,delta)
 })
 if(!found)return
 if(panel&&threads.length)fitSeams(panel,panelDelta,threads,hip.y)
 for(const [m,delta] of threads)finish(m,delta)
 if(panel&&!detail&&(!r.trouserFabric||['original','denim'].includes(r.trouserFabric)))animated.push(pockets(panel,hip))
 if(rolled>0)rig.traverse(m=>{
  if(!m.isSkinnedMesh||!(m.name.startsWith('Socks_')||source&&m.material.name==='201e23'))return
  const g=m.geometry,p=g.attributes.position
  g.computeBoundingBox()
  const hi=g.boundingBox.max.y
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)
   const span=min(.034,hi-.099)
   if(y<=hi-span)continue
   // Preserve the ankle-to-shoe contact and keep the original continuous
   // knit cuff under even the shortest rolled hem. No extra draw call.
   const dy=rolled*.078*smooth((y-hi+span)/span)
   const x=p.getX(i),z=p.getZ(i)
   p.setXYZ(i,x+Math.sign(x)*dy*(knee.x-foot.x)/L,y+dy,z+dy*(knee.z-foot.z)/L)
  }
  p.needsUpdate=true
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 })
 if(!animated.length)return
 return ()=>{
  const left=angle[0](),right=angle[1]()
  for(const w of animated){w[0]=left;w[1]=right}
 }
}
