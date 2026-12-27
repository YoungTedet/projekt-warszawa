import {
 BufferAttribute, Color, DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter,
 RepeatWrapping, SRGBColorSpace, TangentSpaceNormalMap
} from 'three'
import {bySource} from './references.mjs'
import {physique} from './body.mjs'
import {pivot} from './sculpt.mjs'

// One repeat covers 125 mm on the garment pattern. All the frequencies below
// close on the tile, including the fibre noise and the two edges of the braid.
// Each entry specifies roughness, relief gain, and the surface function.
const {abs,cos,exp,floor,max,min,PI,round,sin,sqrt}=Math
const TAU=2*PI
const loop=x=>cos(TAU*x)
const bell=x=>exp(-x*x)
const mix=(a,b,t)=>a+(b-a)*t
const unit=x=>x-floor(x)
const wrap=x=>unit(x+.5)-.5
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
const byte=x=>max(0,min(255,round(x)))

// Small periodic value fields for filament slubs, fibre orientation and dye.
function field(cols,rows,seed){
 const a=new Float32Array(cols*rows)
 for(let i=0;i<a.length;i++){
  seed=Math.imul(seed,1664525)+1013904223|0
  a[i]=(seed>>>0)/2147483648-1
 }
 return (u,v)=>{
  const x=unit(u)*cols,y=unit(v)*rows
  const i=floor(x),j=floor(y),r=(i+1)%cols,b=(j+1)%rows
  const tx=smooth(x-i),ty=smooth(y-j)
  return mix(mix(a[j*cols+i],a[j*cols+r],tx),mix(a[b*cols+i],a[b*cols+r],tx),ty)
 }
}
const dye=field(8,7,8329),warp=field(72,8,198),weft=field(6,72,37)
const fleck=field(112,111,1251)
function jersey(u,v){
 // Opposed arcs of a knitted V, compressed where stitches interlock.
 const x=wrap(u),a=v-1.22*abs(x)
 return .53*loop(a)+.21*loop(x*2)-.26*loop(x+.5)
}
function cotton(u,v,t){
 const loop=jersey(39*u+.058*weft(u,v),47*v+.043*warp(u,v))
 const slub=weft(u,v)+.53*weft(u+.27,v+.39)
 const yarn=9*loop+7*slub+5*dye(u,v)
 t.h=.37*loop+.09*slub
 t.value=232+yarn
}
function denim(u,v,t){
 // Three indigo warp runs, one exposed paler weft. Keep some local
 // variation at small screen sizes when the individual threads mip out.
 const a=warp(u,v),b=weft(u,v)
 const d=loop(28*u+23*v+.035*b)
 const seam=smooth((d-.04)*1.14),thread=loop(53*u-41*v)
 const fade=dye(u,v)+.48*warp(u,v+.52)
 t.h=.36*d+.16*thread+.21*a
 t.value=211+28*seam+11*a+9*b+14*fade+5*thread
 t.r=.94+.056*seam;t.b=1.04
}
function twill(u,v,t){
 // Alternating twill direction, with narrow ridges at each chevron.
 const fold=wrap(4*u),p=31*v+8*abs(fold)
 const valley=bell(fold/.036)+bell((abs(fold)-.5)/.036)
 const ridge=loop(p)+.21*loop(2*p)
 const line=loop(48*u-32*v)
 t.h=.59*ridge-.38*valley+.11*line
 t.value=225+20*ridge+6*line-14*valley+6*warp(u,v)
 t.b=.972
}
function cable(u,v,t){
 // Two cords cross with alternating depth. The slant of the smaller
 // stitches follows each cord, including on the underside of a crossing.
 const x=wrap(3*u),y=2*v,phase=TAU*y,bend=.188*sin(phase)
 const a=x-bend,b=x+bend,depth=.34*cos(phase)
 const A=(1+depth)*bell(a/.147),B=(1-depth)*bell(b/.147)
 const dx=A>B?a:b
 const relief=max(A,B)
 const recess=bell((abs(x)-.412)/.034)
 const stitch=jersey(9*dx,17*v+.39*abs(dx))
 const knit=jersey(33*u,22*v)
 const rows=mix(knit,stitch,smooth(relief*2.7))
 const outline=bell((abs(dx)-.176)/.036)*(1-smooth(relief/.65))
 t.h=3.42*relief-.69*recess+.35*rows-.21*outline
 t.value=203+39*relief-33*recess-22*outline+17*rows+5*warp(u,v)
 t.b=.965
}
function rib(u,v,t){
 const x=wrap(13*u+.017*weft(u,v)),rib=loop(x)
 const groove=bell((abs(x)-.47)/.106)
 const stitch=jersey(3*x,32*v+.34*x*x)
 t.h=.98*rib-.48*groove+.17*stitch
 t.value=224+18*rib-22*groove+10*stitch+5*warp(u,v)
}
function mesh(u,v,t){
 // A closed base under staggered eyelets keeps skin and lining hidden.
 const row=20*v,x=wrap(18*u+.5*(round(row)&1)),y=wrap(row)
 const r=sqrt(1.26*x*x+.79*y*y)
 const hole=1-smooth((r-.145)/.147),rim=bell((r-.304)/.057)
 const threads=loop(2*x+3*y)+loop(2*x-3*y)
 t.h=-1.52*hole+.28*rim+.083*threads
 t.value=232-113*hole+17*rim+6*threads
 t.r=.973
}
function linen(u,v,t){
 const a=warp(u,v),b=weft(u,v)
 const x=u*42+.056*b,y=v*40+.064*a
 const X=loop(x),Y=loop(y),over=loop(x*.5)*loop(y*.5)
 const fibre=mix(X,Y,.5+.48*over),slub=a+b
 const pore=max(0,-X)*max(0,-Y)
 t.h=.36*fibre+.28*slub-.59*pore
 t.value=229+11*fibre+17*slub-41*pore+8*dye(u,v)
 t.b=.917;t.g=.974
}
function plaid(u,v,t){
 const X=abs(wrap(u)),Y=abs(wrap(v))
 const weight=x=>1-.40*(1-smooth((x-.133)/.012))-.33*bell((x-.187)/.013)
 const line=x=>.91*bell((x-.398)/.011)+.69*bell((x-.351)/.007)
 const pin=max(line(X),line(Y)),gold=max(bell((X-.042)/.008),bell((Y-.042)/.008))
 const cross=loop(41*u+37*v)
 const shade=mix(weight(X)*weight(Y),1,max(pin,gold))
 t.h=.28*cross+.095*loop(51*u-41*v)+.19*pin+.15*gold
 t.value=248*shade+7*cross+4*weft(u,v)
 t.g=1-.145*gold;t.b=1-.42*gold
}
// Raised wales separated by narrow, dark channels. Curved rows of pile
// follow the rounded crowns, with a much finer weave visible in the troughs.
function corduroy(u,v,t){
 const x=wrap(22*u+.022*dye(u,v)+.013*weft(u,v))
 const side=abs(x),crown=sqrt(max(0,1-(side/.49)**2))
 const channel=smooth((side-.325)/.16),pile=warp(u,v)+.46*loop(69*v+.81*x*x)
 const nap=loop(43*v+.52*crown+.11*pile)
 t.h=1.44*crown-.58*channel+.14*pile+.07*nap
 t.value=197+40*crown-44*channel+10*pile+5*nap+6*dye(u,v)
 t.b=.969
}

// Staggered rows of twisted loops. Each cell has its own leaning pile,
// while the tips overlap those from the neighbouring cells.
const curl=field(48,50,17),twist=field(48,50,904)
function terry(u,v,t){
 const x=48*u+.23*dye(u,v),y=50*v+.17*warp(u,v)
 let pile=0,shine=0
 for(let j=round(y)-1;j<=round(y)+1;j++){
  const column=x-.5*(j&1),i=round(column)
  const lean=curl(i/48,j/50),height=twist(i/48,j/50)
  const b=y-j-.10*height,a=column-i+.23*b*lean
  const d=sqrt((a*3.6)**2+(b*(1.9+.25*height))**2)
  const loop=bell((d-1)/.41)*(.82+.18*lean)
  if(loop>pile){pile=loop;shine=(b+.13*lean)*loop}
 }
 t.h=.90*pile+.34*shine+.22*fleck(u,v)
 t.value=201+45*pile+32*shine+13*weft(u,v)+8*dye(u,v)
 t.g=.986;t.b=.97
}

// Tumbled leather. Perturb a periodic Voronoi field, then lower the
// grain at the boundaries between pebbles. The recesses are less glossy.
const grainX=field(37,44,841),grainY=field(37,44,195)
const hide=field(13,15,440),wrinkle=field(7,28,139)
function leather(u,v,t){
 const grain=hide(u,v),fold=wrinkle(u,v)
 const x=u*37+.45*grain+.15*weft(u,v),y=v*44+.40*fold+.16*warp(u,v)
 let first=4,second=4
 const a=floor(x),b=floor(y)
 for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
  const dx=x-i-.5-.40*grainX(i/37,j/44)
  const dy=y-j-.5-.40*grainY(i/37,j/44)
  const dist=dx*dx+dy*dy
  if(dist<first){second=first;first=dist}
  else if(dist<second)second=dist
 }
 const cut=bell((sqrt(second)-sqrt(first))/.138)
 const crease=bell((fold+.36*grain)/.15)*smooth((dye(u,v)+.42)*1.5)
 const pores=smooth((fleck(u,v)-.39)*2.1)
 t.h=.18*grain+.24*fold-.34*cut-.22*crease-.14*pores
 t.value=226+8*grain+6*fold-19*cut-13*crease-11*pores
 t.matte=.64+.29*cut+.08*grain+.12*pores+.11*crease
 t.b=.971
}

// Warp-knit sportswear. Alternating lapped stitches have a mild satin
// sheen. Fine longitudinal ribs remain visible when the loops mip out.
function tricot(u,v,t){
 const w=warp(u,v),f=weft(u,v)
 const x=48*u+.041*f,y=53*v+.038*w
 const wale=loop(x+.14*sin(TAU*y)),lap=loop(y+.24*sin(TAU*x))
 const shine=loop(12*u+.047*dye(u,v)),cross=loop(x-y)
 t.h=.12*wale+.10*lap+.057*cross+.042*shine+.04*w
 t.value=231+8*wale+6*lap+5*cross+2.6*shine+6*w+4*f
 t.matte=.88-.043*wale-.032*lap-.023*shine+.026*w
}
const fabrics=new Map([
 ['cotton',[.91,.73,cotton]],['denim',[.83,.77,denim]],
 ['twill',[.74,.81,twill]],['cable',[.96,1.22,cable]],
 ['rib',[.88,.96,rib]],['mesh',[.51,.85,mesh]],
 ['linen',[.94,.76,linen]],['plaid',[.81,.67,plaid]],
 ['corduroy',[.89,.94,corduroy]],['terry',[.97,.91,terry]],
 ['leather',[.57,.82,leather,true]],['tricot',[.87,.59,tricot,true]]
])

function texture(name,pixels,n,srgb){
 const map=new DataTexture(pixels,n,n)
 map.name=name
 if(srgb)map.colorSpace=SRGBColorSpace
 map.wrapS=map.wrapT=RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=LinearMipmapLinearFilter
 map.magFilter=LinearFilter
 map.anisotropy=4
 map.needsUpdate=true
 return map
}
// Average reflectance, in the same linear space that Three uses for
// material multiplication. Keep the dye independent of the weave.
const linear=Float32Array.from({length:256},(_,i)=>new Color(i/255,0,0).convertSRGBToLinear().r)
function weave(id){
 const [roughness,gain,sample,gloss]=fabrics.get(id)
 const n=256,mask=n-1,texels=n*n
 const albedo=new Uint8Array(texels*4),normals=new Uint8Array(texels*4)
 const orm=gloss?new Uint8Array(texels*4):null
 const height=new Float32Array(texels),t={},reflectance=new Color(0,0,0)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=(i+.5)/n,v=(j+.5)/n,k=j*n+i,fibre=fleck(u,v)
  t.r=t.g=t.b=1
  sample(u,v,t)
  const value=t.value+8*fibre
  albedo[k*4]=byte(value*t.r)
  albedo[k*4+1]=byte(value*t.g)
  albedo[k*4+2]=byte(value*t.b)
  albedo[k*4+3]=255
  reflectance.r+=linear[albedo[k*4]]
  reflectance.g+=linear[albedo[k*4+1]]
  reflectance.b+=linear[albedo[k*4+2]]
  if(orm){
   orm[k*4]=orm[k*4+3]=255
   orm[k*4+1]=byte(255*t.matte)
  }
  height[k]=t.h+.092*fibre
 }
 // Central differences sample the opposite edge, so the highlight does
 // not jump at tile boundaries. Encode a glTF tangent-space normal map.
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=4*(j*n+i)
  const x=(height[j*n+((i-1)&mask)]-height[j*n+((i+1)&mask)])*.5*gain
  const y=(height[((j-1)&mask)*n+i]-height[((j+1)&mask)*n+i])*.5*gain
  const k0=127.5/sqrt(1+x*x+y*y)
  normals[k]=byte(127.5+x*k0);normals[k+1]=byte(127.5-y*k0)
  normals[k+2]=byte(127.5+k0);normals[k+3]=255
 }
 return {map:texture(id+'-base',albedo,n,true),normal:texture(id+'-normal',normals,n,false),
  orm:orm&&texture(id+'-orm',orm,n,false),roughness,reflectance:reflectance.multiplyScalar(1/texels),users:0}
}

// Materials and geometries are per-actor clones. Texture ownership is
// independent of the source GLB and shared across clothing slots and LODs.
const tiles=new Map(),bound=new WeakMap()
function bind(mat,id){
 if(bound.get(mat)?.id===id)return tiles.get(id)
 bound.get(mat)?.release()
 let tile=tiles.get(id)
 if(!tile){tile=weave(id);tiles.set(id,tile)}
 tile.users++
 mat.map=tile.map
 mat.normalMap=tile.normal
 mat.roughnessMap=mat.metalnessMap=tile.orm
 mat.normalMapType=TangentSpaceNormalMap
 // Without explicit tangents Three derives the bitangent in screen space.
 // Store +Y in the GLB convention so the exporter can keep raw pixel data.
 mat.normalScale.set(1,-1)
 mat.roughness=tile.roughness
 mat.metalness=0
 mat.needsUpdate=true
 function release(){
  mat.removeEventListener('dispose',release)
  bound.delete(mat)
  if(!--tile.users){
   tile.map.dispose();tile.normal.dispose();tile.orm?.dispose()
   tiles.delete(id)
  }
 }
 bound.set(mat,{id,release})
 mat.addEventListener('dispose',release)
 return tile
}

// The original layouts mix angular, projected and half-atlas UVs. Rebuild
// metric panels on the finished pattern, before the rig starts animating.
// Keep the original stitch phase at centre front for different body sizes.
function patternAxes(sk,r){
 const shape=physique(r,sk)
 const joint=name=>shape.joint(name,pivot(sk,name))
 const hip=joint('Hips'),neck=joint('Neck')
 const thigh=joint('LeftUpLeg'),knee=joint('LeftLeg'),foot=joint('LeftFoot')
 const elbow=joint('LeftForeArm')
 const upper=elbow.clone().sub(joint('LeftArm')),lower=joint('LeftHand').sub(elbow)
 const length=upper.length()
 upper.normalize();lower.normalize()
 const side=upper.clone().set(-upper.y,upper.x,0).normalize()
 const front=upper.clone().cross(side)
 const across=side.clone().addScaledVector(lower,-lower.dot(side)).normalize()
 const ahead=lower.clone().cross(across)
 const delta=elbow.clone()
 const sleeve=sk.bones.map(b=>/Arm|Hand/.test(b.name))
 return function coordinates(g,top){
  const {position:p,skinIndex,skinWeight}=g.attributes
  const body=new Float32Array(p.count*4)
  const arm=top?new Float32Array(p.count*4):null
  for(let i=0;i<p.count;i++){
   const k=i*4,x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const sign=x<0?-1:1
   if(top){
    body[k]=x
    body[k+1]=z-.024
    body[k+2]=.10+neck.y-y
    // A continuous frame across the bent elbow keeps ribs parallel
    // to the sleeve. The seam follows the armhole skin weights.
    delta.set(abs(x)-elbow.x,y-elbow.y,z-elbow.z)
    const a=delta.dot(upper),b=delta.dot(lower),f=smooth((a+b+.16)/.32)
    arm[k]=sign*mix(delta.dot(side),delta.dot(across),f)
    arm[k+1]=mix(delta.dot(front),delta.dot(ahead),f)
    arm[k+2]=length+mix(a,b,f)
    for(let j=0;j<4;j++)if(sleeve[skinIndex.getComponent(i,j)])arm[k+3]+=skinWeight.getComponent(i,j)
   }else{
    // At the fly a single panel spans the hips. Below the crotch
    // each leg wraps around its own axis, following the knee and ankle.
    const lo=y>knee.y?knee:foot,hi=y>knee.y?thigh:knee
    const f=max(0,min(1,(y-lo.y)/(hi.y-lo.y)))
    const separate=smooth((hip.y-y-.008)/.16)
    const cx=sign*mix(lo.x,hi.x,f)*separate*smooth(abs(x)/.048)
    body[k]=x-cx
    body[k+1]=z-mix(lo.z,hi.z,f)-.008
    body[k+2]=hip.y+.066-y
    body[k+3]=cx
   }
  }
  return {body,arm}
 }
}

// Duplicate only vertices shared by pattern seams. Copy the original
// attribute storage (including normalized bytes and skinning) exactly.
function panelUV(g,top,coordinates){
 const {body,arm}=coordinates(g,top)
 const ix=g.index.array,count=g.attributes.position.count
 const keys=new Int32Array(count*4),used=new Uint8Array(count),extra=[]
 const uv=new Float32Array(count*8)
 function corner(i,cloth,face,offset){
  const key=i+offset
  if(keys[key])return keys[key]-1
  // Keep the entire original vertex array at the same indices. New
  // seam vertices are appended, including all their morph target deltas.
  const j=used[i]?count+extra.length:i,k=i*4
  if(used[i])extra.push(i)
  used[i]=1;keys[key]=j+1
  const x=cloth[k],z=face*cloth[k+1],v=cloth[k+2]
  // Arc length from the panel centre. Extrapolate at the side seam
  // rather than folding a triangle back over the neighbouring panel.
  const radius=max(.018,sqrt(x*x+z*z))
  const u=x*(1+.56*max(0,1-z/radius)**1.62)
  uv[2*j]=u+(top?0:cloth[k+3])
  uv[2*j+1]=v
  return j
 }
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const sleeve=arm&&(arm[4*a+3]+arm[4*b+3]+arm[4*c+3]>1.5)
  const cloth=sleeve?arm:body
  const face=cloth[4*a+1]+cloth[4*b+1]+cloth[4*c+1]>=0?1:-1
  const offset=(sleeve?2*count:0)+(face<0?count:0)
  ix[i]=corner(a,cloth,face,offset)
  ix[i+1]=corner(b,cloth,face,offset)
  ix[i+2]=corner(c,cloth,face,offset)
 }
 g.index.needsUpdate=true
 g.deleteAttribute('tangent')
 function expand(attr){
  const n=attr.itemSize,a=attr.array
  const values=new a.constructor((count+extra.length)*n)
  values.set(a)
  for(let i=0;i<extra.length;i++)for(let j=0;j<n;j++)values[n*(count+i)+j]=a[n*extra[i]+j]
  const attribute=new BufferAttribute(values,n,attr.normalized).setUsage(attr.usage)
  attribute.name=attr.name
  return attribute
 }
 if(extra.length){
  for(const [name,attr] of Object.entries(g.attributes))if(name!=='uv')g.setAttribute(name,expand(attr))
  for(const [name,attrs] of Object.entries(g.morphAttributes))g.morphAttributes[name]=attrs.map(expand)
 }
 return uv.slice(0,2*(count+extra.length))
}

const mapped=new WeakMap()
function layout(g,top,coordinates,value){
 let uv=mapped.get(g)
 if(!uv){
  uv=panelUV(g,top,coordinates)
  mapped.set(g,uv)
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(uv.length),2))
 }
 const scale=8/2.5**(Number.isFinite(value)?max(-1,min(1,value)):0)
 const target=g.attributes.uv
 for(let i=0;i<uv.length;i++)target.array[i]=uv[i]*scale
 target.needsUpdate=true
}

export function dressFabric({rig,sk,r,underwear}){
 if(underwear||(r.source&&r.source!=='A03')||(!fabrics.has(r.fabric)&&!fabrics.has(r.trouserFabric)))return
 let coordinates
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material
  const top=r.source?mat.name==='Góra • track':mat.name==='Tkanina'&&m.name.startsWith('Top_')
  const bottom=r.source?mat.name==='Dół • baggy':mat.name==='Tkanina'&&m.name.startsWith('Bottom_')
  const id=top?r.fabric:bottom?r.trouserFabric:null
  if(!fabrics.has(id))return
  coordinates??=patternAxes(sk||m.skeleton,r)
  layout(m.geometry,top,coordinates,top?r.weave:r.trouserWeave)
  const tile=bind(mat,id)
  // In the source GLB the garment colour is baked into the diffuse
  // texture. Replacing it must retain the green jacket and indigo jeans.
  if(r.source){
   const ref=bySource.get(r.source)
   const color=top?r.topColor:r.bottomColor
   if(color&&color!=='#ffffff')mat.color.set(color)
   else{
    mat.color.set(top?ref.tc:ref.bc)
    if(top)mat.color.multiply(new Color(.80,.87,.96))
    mat.color.r/=tile.reflectance.r
    mat.color.g/=tile.reflectance.g
    mat.color.b/=tile.reflectance.b
   }
  }
 })
}
