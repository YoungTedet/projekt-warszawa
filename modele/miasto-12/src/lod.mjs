import {BufferAttribute,BufferGeometry} from 'three'
import {pivot} from './sculpt.mjs'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {MeshoptSimplifier as simplify} from 'three/addons/libs/meshopt_simplifier.module.js'

// Three ships the WASM decoder and simplifier as separate modules.
// Only the two distant levels wait for the latter.
export const lodReady=simplify.ready

// Minimum triangle count and relative importance in the actor-wide budget.
// Keep mobile features (eyes, lips, moustache) even at the last level.
function priority(m,tiny){
 const name=m.name,mat=m.material.name
 if(/^(Zęby|Sznurówki|Okucia|Nikiel|Wypustka)$/.test(mat)||/^(Haft_|Print_)/.test(name))return null
 if(/^Akcesoria_/.test(name)&&mat!=='434141')return null
 if(tiny&&/^(Guziki_płaszcza|Lamówka|Body_3|Earrings|Stójka.*_1$)/.test(name))return null
 if(mat==='Cera'){
  if(m.morphTargetDictionary)return [tiny?238:470,1.22]
  return [tiny?112:230,name==='Body_0'?1.16:.75]
 }
 if(mat==='Tęczówki')return [tiny?65:92,.30]
 if(mat==='Usta')return [55,.24]
 if(mat==='Brwi'||mat==='Zarost')return [tiny?24:48,.31]
 if(mat==='Oprawki')return [tiny?60:96,.29]
 if(name.startsWith('Fale_przy'))return [tiny?72:120,.59]
 if(name.startsWith('Luźne_fale'))return [tiny?337:468,.88]
 if(mat==='Włosy'||name.startsWith('Hair_'))return [tiny?54:114,.88]
 if(name==='Chusta')return [tiny?68:128,.67]
 if(name==='Radek_czapka')return [tiny?132:188,.74]
 if(/^(Krój|Top_0|Bottom_0|Body_1)/.test(name))return [tiny?116:210,1.47]
 if(name.startsWith('Stójka'))return [tiny?26:44,.28]
 if(mat==='201e23')return [tiny?15:32,.33]
 if(/^(Guma|Buty|Podeszwa)$/.test(mat))return [tiny?42:74,.62]
 return [tiny?24:42,.39]
}

// Compare joint influence, not the numerical order of the four palette
// indices. Project a sparse weight vector on the six bits of the bone ID.
// Every retained vertex still gets the unmodified original attributes.
function features(g){
 const {position,normal,uv,skinIndex,skinWeight}=g.attributes
 const stride=11,data=new Float32Array(position.count*stride)
 for(let i=0;i<position.count;i++){
  const k=i*stride
  if(normal){data[k]=normal.getX(i);data[k+1]=normal.getY(i);data[k+2]=normal.getZ(i)}
  if(uv){data[k+3]=uv.getX(i);data[k+4]=uv.getY(i)}
  if(skinWeight)for(let j=0;j<4;j++){
   const w=skinWeight.getComponent(i,j)
   if(!w)continue
   const bone=skinIndex.getComponent(i,j)*37
   for(let c=0;c<6;c++)if((bone>>c)&1)data[k+5+c]+=w
  }
 }
 return data
}

const flags=['Permissive','RegularizeLight']
const weights=[.021,.021,.021,.006,.006,.043,.043,.043,.043,.043,.043]
// Do not move eyelids, nostrils or the edges of a smiling mouth. They must
// still meet the eyes, lips and facial hair animated by separate meshes.
function faceIndices(m,goal,tiny){
 const g=m.geometry,p=g.attributes.position
 const eye=pivot(m.skeleton,'LeftEye').lerp(pivot(m.skeleton,'RightEye'),.5)
 const lock=new Uint8Array(p.count)
 let locked=0
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)-eye.y,z=p.getZ(i)-eye.z
  if(y>-.092&&y<.036&&z>-.034&&Math.abs(p.getX(i)-eye.x)<.06){lock[i]=1;locked++}
 }
 const cost=[.023,.023,.023,.12,.12,.022,.022,.022,.022,.022,.022]
 // In the dressed source meshes the skin includes both hands. Leave
 // roughly sixty triangles per hand even on the densest facial pattern.
 const reserve=locked*2+(g.index.count>5000?120:0)
 const target=Math.min(g.index.count,Math.max(reserve,goal+(tiny?248:70))*3)
 return simplify.simplifyWithAttributes(g.index.array,p.array,3,features(g),cost.length,cost,lock,
  target,.042,['RegularizeLight'])[0]
}

// radek.mjs appends a separate six-by-six pocket with a folded seam
// on each side. Its backing is a complete panel. Check the island is
// still independent before discarding it on the two distant levels.
function withoutPocket(g){
 const ix=g.index.array,first=g.attributes.position.count-6*(6+2)
 const split=ix.length-3*2*5*(5+2)
 if(first<=0||split<=0)return ix
 for(let i=0;i<ix.length;i++)if((i>=split)!==(ix[i]>=first))return ix
 return ix.subarray(0,split)
}

function indices(m,goal,tiny,source){
 const g=m.geometry
 const ix=m.name==='Krój_•_sweatshirt'?withoutPocket(g):g.index.array
 const p=g.attributes.position.array
 const count=goal*3
 if(count>=ix.length)return ix
 if(m.material.name==='Cera'&&m.morphTargetDictionary)return faceIndices(m,goal,tiny)
 // Preserve skin weights under the chain. Clustering this panel with
 // sleeve vertices lets the upper arms pull the neckline across it.
 if(!tiny&&source==='A06'&&m.material.name==='Góra • knit'){
  const lock=new Uint8Array(g.attributes.position.count)
  for(let i=0;i<lock.length;i++){
   if(Math.abs(p[3*i])<.10&&p[3*i+1]>1.19&&p[3*i+1]<1.355&&p[3*i+2]>.048)lock[i]=1
  }
  return simplify.simplifyWithAttributes(ix,p,3,features(g),weights.length,weights,lock,count,.034,flags)[0]
 }
 // Independent sleeve and trouser panels must still touch. Cluster only
 // very close stitches first, then collapse edges with a tighter error.
 if(/^(Top_|Bottom_)/.test(m.name)&&m.material.name!=='Cera'){
  const first=Math.max(count,Math.floor(ix.length*(tiny?.35:.53)/3)*3)
  const [clusters]=simplify.simplifySloppy(ix,p,3,null,first,.012)
  const source=clusters.length>=count?clusters:ix
  const [panels]=simplify.simplify(source,p,3,count,.025,flags)
  return panels.length?panels:ix
 }
 if(m.name==='Krój_•_coat')return simplify.simplify(ix,p,3,count,.039,['RegularizeLight'])[0]
 // Preserve wide ribbons and the peak of Radek's cap. Their independent
 // atlas islands must not be welded across the central parting or brim.
 if(tiny&&m.name.startsWith('Luźne_fale')){
  // Keep the bends at the temples. Otherwise an edge can run straight
  // from the parting to the shoulder and carry a flat strip over the eye.
  const eye=pivot(m.skeleton,'LeftEye').lerp(pivot(m.skeleton,'RightEye'),.5)
  const lock=new Uint8Array(g.attributes.position.count)
  for(let i=0;i<lock.length;i++){
   const y=p[3*i+1]-eye.y
   if(y>0&&y<.054&&p[3*i+2]>eye.z+.012&&Math.abs(p[3*i]-eye.x)<.085)lock[i]=1
  }
  return simplify.simplifyWithAttributes(ix,p,3,new Float32Array(0),0,[],lock,count,.055,['RegularizeLight'])[0]
 }
 if(m.name.startsWith('Luźne_fale')||m.name==='Radek_czapka')
  return simplify.simplify(ix,p,3,count,.055,['RegularizeLight'])[0]
 const featuresAt=features(g)
 const reduce=pos=>simplify.simplifyWithAttributes(ix,pos,3,featuresAt,weights.length,weights,null,count,.066,flags)[0]
 let out=reduce(p)
 // Closely spaced seams and duplicated edges on the old meshes sometimes
 // block legal collapses. Quantize the decision positions only. Neither the
 // stored positions nor the normal and skin data are rounded.
 if(out.length>count*1.10&&m.name!=='Krój_•_baggy'){
  const grid=tiny?.009:.005
  const alternate=reduce(p.map(x=>Math.round(x/grid)*grid))
  if(alternate.length>=count*.75&&alternate.length<out.length)out=alternate
 }
 if(out.length>count*1.16){
  const [clusters]=simplify.simplifySloppy(ix,p,3,null,count,.075)
  if(clusters.length>=count*.51&&clusters.length<out.length)out=clusters
 }
 return out.length?out:ix
}

function compact(g,ix){
 if(ix===g.index.array)return
 const [remap,n]=simplify.compactMesh(ix)
 const original=new Uint32Array(n)
 for(let i=0;i<remap.length;i++)if(remap[i]<n)original[remap[i]]=i
 function subset(a){
  const k=a.itemSize,bytes=new a.array.constructor(n*k)
  const stride=a.isInterleavedBufferAttribute?a.data.stride:k,offset=a.offset||0
  for(let i=0;i<n;i++){
   const src=original[i]*stride+offset
   for(let j=0;j<k;j++)bytes[i*k+j]=a.array[src+j]
  }
  const attr=new BufferAttribute(bytes,k,a.normalized)
  attr.name=a.name
  return attr
 }
 for(const [name,a] of Object.entries(g.attributes))g.setAttribute(name,subset(a))
 // Keep morph slots in place. Animation and cloth controllers hold direct
 // references to the influence arrays on the SkinnedMesh.
 for(const name in g.morphAttributes)g.morphAttributes[name]=g.morphAttributes[name].map(subset)
 g.setIndex(new BufferAttribute(ix,1))
 g.computeBoundingBox();g.computeBoundingSphere()
}

// Only simplify surfaces left after fitting. Lock open contours where
// collars, armholes, shoe uppers and waistbands meet the visible skin.
export function reduceExposedBody(g,detail){
 const ix=g.index.array
 if(!ix.length)return
 if(detail<2){
  if(g.attributes.position.count*2>ix.length)compact(g,ix.slice())
  return
 }
 const target=Math.max(36,Math.round(ix.length/3*(detail===2?.52:.255)))
 if(target*3>=ix.length)return
 const p=g.attributes.position
 const [small]=simplify.simplifyWithAttributes(ix,p.array,3,features(g),weights.length,weights,
  null,target*3,detail===2?.015:.024,['LockBorder','RegularizeLight'])
 if(small.length)compact(g,small)
}

// A former underside vertex can end up on a large front-facing triangle.
// Weight normals by the new triangle areas, including each bent sleeve.
function clothNormals(g){
 const pos=g.attributes.position
 g.computeVertexNormals()
 if(!g.morphAttributes.normal?.length)return
 const tmp=new BufferGeometry()
 tmp.setIndex(g.index)
 const bent=pos.clone(),base=g.attributes.normal.array
 tmp.setAttribute('position',bent)
 for(const [k,target] of g.morphAttributes.normal.entries()){
  const delta=g.morphAttributes.position[k].array
  for(let i=0;i<delta.length;i++)bent.array[i]=delta[i]+(g.morphTargetsRelative?pos.array[i]:0)
  tmp.computeVertexNormals()
  const n=tmp.attributes.normal.array
  for(let i=0;i<n.length;i++)target.array[i]=n[i]-(g.morphTargetsRelative?base[i]:0)
 }
 tmp.dispose()
}

// After assembly every mesh owns its geometry. A material may still be
// shared, for example between the two parts of the original hairstyle.
export function reduceActor(rig,detail,source){
 if(detail<2)return rig
 if(!simplify.supported)throw Error('Uproszczenie modelu wymaga WebAssembly')
 const tiny=detail>=3,meshes=[],parts=[],drop=[]
 let initial=0,floor=0,total=0
 rig.traverse(m=>{if(m.isSkinnedMesh&&m.geometry.index)meshes.push(m)})
 for(const m of meshes){
  const n=m.geometry.index.count/3
  initial+=n
  const rank=priority(m,tiny)
  if(!rank){drop.push(m);continue}
  const min=Math.min(n,rank[0]),weight=(n-min)*rank[1]
  parts.push({m,n,min,weight})
  floor+=min
  total+=weight
 }
 const body=parts.some(({m})=>m.name==='Body_0')
 const cap=tiny?(body?2390:1820):(body?5180:4200)
 const target=Math.min(cap,Math.round(initial*(tiny?.202:.445)))
 const scale=Math.max(0,target-floor)/Math.max(1,total)
 for(const {m,n,min,weight} of parts){
  const goal=Math.min(n,min+Math.round(weight*scale))
  compact(m.geometry,indices(m,goal,tiny,source))
  if(/^(Krój_|Top_|Bottom_|Podwinięcia)/.test(m.name)&&m.material.name!=='Cera')clothNormals(m.geometry)
 }
 // The left and right socks share the same atlas and skeleton.
 const socks=parts.filter(({m})=>m.material.name==='201e23').map(o=>o.m)
 if(socks.length===2){
  const [a,b]=socks
  const pair=mergeGeometries([a.geometry,b.geometry])
  if(pair){a.geometry.dispose();a.geometry=pair;drop.push(b)}
 }
 const materials=new Set(parts.map(o=>o.m).filter(m=>!drop.includes(m)).map(m=>m.material))
 for(const m of drop){
  m.removeFromParent()
  m.geometry.dispose()
  if(!materials.has(m.material)){materials.add(m.material);m.material.dispose()}
 }
 return rig
}
