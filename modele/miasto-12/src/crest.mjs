import {
 BufferAttribute,BufferGeometry,DataTexture,Float32BufferAttribute,LinearFilter,
 LinearMipmapLinearFilter,MeshStandardMaterial,SkinnedMesh,SRGBColorSpace
} from 'three'
import {pivot} from './sculpt.mjs'
import {physique} from './body.mjs'

const {sin,cos,hypot,min,max,PI,sqrt}=Math
const TAU=2*PI
const clamp=x=>min(1,max(0,x))
const byte=x=>Math.round(min(255,max(0,x)))

// Satynowy ścieg biegnie w poprzek kreski. Jedna próbka przechowuje
// odległość od jej brzegu i kierunek nici. Bez fontów oraz zależności DOM.
function stitch(n){
 const size=n/100,edge=new Float32Array(n*n).fill(-10),thread=new Float32Array(n*n)
 function stroke(path,radius,steps=32,cut=false){
  let x,y,r,distance=0
  for(let i=0;i<=steps;i++){
   const t=i/steps,[a,b]=path(t),width=typeof radius==='number'?radius:radius(t)
   if(i){
    const dx=a-x,dy=b-y,len=hypot(dx,dy)
    const m=max(r,width)+1/size
    const l=max(0,Math.floor((min(x,a)-m)*size)),h=min(n,Math.ceil((max(x,a)+m)*size))
    const top=max(0,Math.floor((min(y,b)-m)*size)),bottom=min(n,Math.ceil((max(y,b)+m)*size))
    for(let j=top;j<bottom;j++)for(let k=l;k<h;k++){
     const px=(k+.5)/size-x,py=(j+.5)/size-y
     const along=len?(px*dx+py*dy)/len:0
     const f=len?clamp(along/len):0
     const d=r+(width-r)*f-hypot(px-f*dx,py-f*dy)
     const u=j*n+k
     if(cut){edge[u]=min(edge[u],-d);continue}
     if(d<=edge[u])continue
     edge[u]=d
     const side=len?(py*dx-px*dy)/len:0
     const phase=(distance+along+.16*side+.09*sin(side*1.7))*TAU
     thread[u]=.72*cos(phase)+.28*sin(2*phase+.3*side)
    }
    distance+=len
   }
   x=a;y=b;r=width
  }
 }
 // Dwa asymetryczne listki i przerwy wzdłuż nerwów.
 const leaf=t=>sin(PI*t)**.68
 stroke(t=>[13+31*t,15+20*t+6*t*(1-t)],t=>9*leaf(t))
 stroke(t=>[48+33*t,36-29*t-7*t*(1-t)],t=>10*leaf(t))
 stroke(t=>[26+17*t,24+12*t+1.6*sin(PI*t)],t=>.12+1.28*t,24,true)
 stroke(t=>[48+20*t,37-19*t-1.6*sin(PI*t)],t=>1.5-1.4*t,24,true)
 // Dwa nurty rzeki z krótszym, załamanym odbiciem.
 const wave=t=>41+3.1*sin(TAU*(1.36*t+.25))
 stroke(t=>[9+82*t,wave(t)],t=>.45+2.7*leaf(t))
 stroke(t=>[19+32*t,49+2.9*sin(TAU*(.56*t+.405))],t=>.45+1.9*leaf(t))
 // Litery rysowane jedną kreską, lekko pochylone i z uniesioną linią pisma.
 const italic=(x,y)=>[x+.17*(80-y),y-.046*(x-50)]
 for(const x of [22,52]){
  stroke(t=>italic(x+9.7*cos(TAU*t),76+10.2*sin(TAU*t)),3.45)
  stroke(t=>italic(x+9.6+2.9*t**6,86-(1-t)*(x===22?20:32)),3.55)
 }
 stroke(t=>italic(77+6*t**5,66+19*t),3.7)
 stroke(()=>italic(77,55),4.4,1)

 const pixels=new Uint8Array(4*n*n),normals=new Uint8Array(4*n*n),height=new Float32Array(n*n)
 for(let i=0;i<n*n;i++){
  const d=edge[i],k=4*i
  const raised=sqrt(clamp(d/2.5))
  const grain=thread[i]
  const shade=d<-.5?1:.79+.195*raised+.076*grain
  pixels[k]=byte(255*shade);pixels[k+1]=byte(241*shade);pixels[k+2]=byte(206*shade)
  pixels[k+3]=byte(255*clamp(.5+d*size))
  height[i]=size*raised*(.77+.095*grain)
 }
 for(let i=0;i<n*n;i++){
  const x=.5*((height[i-1]||0)-(height[i+1]||0)),y=.5*((height[i-n]||0)-(height[i+n]||0))
  const z=127.5/sqrt(1+x*x+y*y),k=i*4
  normals[k]=byte(127.5+z*x);normals[k+1]=byte(127.5-z*y)
  normals[k+2]=byte(127.5+z);normals[k+3]=255
 }
 function texture(data,color){
  const t=new DataTexture(data,n,n)
  t.name=color?'Haft • kremowa nić':'Haft • ścieg'
  if(color)t.colorSpace=SRGBColorSpace
  t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter
  t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true
  return t
 }
 return {map:texture(pixels,true),normalMap:texture(normals,false),users:0}
}

const tiles=new Map()
function silk(detail){
 let tile=tiles.get(detail)
 if(!tile){tile=stitch(detail?192:384);tiles.set(detail,tile)}
 tile.users++
 const mat=new MeshStandardMaterial({name:'Haft • adi',roughness:.65,metalness:0,
  map:tile.map,normalMap:tile.normalMap,alphaTest:.32,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 mat.normalScale.set(.78,-.78)
 function release(){
  mat.removeEventListener('dispose',release)
  if(!--tile.users){
   tile.map.dispose();tile.normalMap.dispose()
   tiles.delete(detail)
  }
 }
 mat.addEventListener('dispose',release)
 return mat
}

// Zachowaj całe trójkąty z przodu bluzy. Ważne szczególnie dla LOD 1,
// gdzie nawet kilkucentymetrowy haft może trafić na jeden duży trójkąt.
// Powielamy wagi i deformacje, żeby ścieg nie przesuwał się względem tkaniny.
export function crest({rig,sk,r,detail=0,underwear}){
 if(underwear||r.source!=='A03'||!r.fabric||r.fabric==='original'||
    r.crest===false||r.crest===0||r.crest==='none')return null
 const jacket=rig.children.find(m=>m.isSkinnedMesh&&m.material.name==='Góra • track'&&m.name.startsWith('Krój'))
 if(!jacket)return null
 const g=jacket.geometry,p=g.attributes.position,ix=g.index.array
 const body=physique(r,sk)
 const neck=body.joint('Neck',pivot(sk,'Neck'))
 const shoulder=body.joint('LeftArm',pivot(sk,'LeftArm'))
 const cx=.41*shoulder.x,cy=neck.y-.165,span=.056,half=span/2
 const indices=[],ids=[],uv=[],remap=new Map()
 function copy(i){
  if(remap.has(i))return remap.get(i)
  const dst=ids.length
  remap.set(i,dst);ids.push(i)
  uv.push(.5+(p.getX(i)-cx)/span,.5-(p.getY(i)-cy)/span)
  return dst
 }
 for(let j=0;j<ix.length;j+=3){
  const a=ix[j],b=ix[j+1],c=ix[j+2]
  const x=p.getX(a),y=p.getY(a),bx=p.getX(b),by=p.getY(b),dx=p.getX(c),dy=p.getY(c)
  if(min(x,bx,dx)>cx+half||max(x,bx,dx)<cx-half||
     min(y,by,dy)>cy+half||max(y,by,dy)<cy-half)continue
  if(p.getZ(a)+p.getZ(b)+p.getZ(c)<.12||(bx-x)*(dy-y)<=(by-y)*(dx-x))continue
  indices.push(copy(a),copy(b),copy(c))
 }
 if(!indices.length)return null
 function subset(attr,offset=false){
  const k=attr.itemSize,values=new attr.array.constructor(ids.length*k)
  for(let i=0;i<ids.length;i++){
   for(let j=0;j<k;j++)values[i*k+j]=attr.array[ids[i]*k+j]
   if(offset)values[i*k+2]+=.00065
  }
  const out=new BufferAttribute(values,k,attr.normalized)
  out.name=attr.name
  return out
 }
 const patch=new BufferGeometry()
 for(const key of ['position','normal','skinIndex','skinWeight'])
  patch.setAttribute(key,subset(g.attributes[key],key==='position'))
 patch.setAttribute('uv',new Float32BufferAttribute(uv,2))
 patch.setIndex(indices)
 patch.morphTargetsRelative=g.morphTargetsRelative
 for(const key of ['position','normal']){
  if(g.morphAttributes[key])patch.morphAttributes[key]=g.morphAttributes[key].map(a=>subset(a,key==='position'&&!g.morphTargetsRelative))
 }
 patch.computeBoundingBox();patch.computeBoundingSphere()
 const emblem=new SkinnedMesh(patch,silk(detail))
 emblem.name='Haft_adi'
 emblem.bind(sk,jacket.bindMatrix)
 if(jacket.morphTargetInfluences){
  emblem.morphTargetInfluences=jacket.morphTargetInfluences
  emblem.morphTargetDictionary=jacket.morphTargetDictionary
 }
 jacket.parent.add(emblem)
 return emblem
}
