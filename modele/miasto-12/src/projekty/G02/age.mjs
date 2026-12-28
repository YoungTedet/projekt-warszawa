import {DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,SRGBColorSpace,Vector3} from 'three'
import {styleBrows} from '../../brows.mjs'

const done=new WeakSet()
const sq=x=>x*x
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const clamp=x=>Math.min(1,Math.max(0,x))

// The original albedo already includes a warm complexion, dark eye sockets
// and a remnant of dark hair at the crown. Balance it in linear colour,
// retaining the variation from the age mask and the existing expression rig.
function balance(mesh,eye){
 const {position:p,color:c}=mesh.geometry.attributes,mat=mesh.material
 if(!c)return
 const {r,g,b}=mat.color
 const rr=Math.min(1,r*.97),gg=Math.min(1,g*1.60),bb=Math.min(1,b*2.16)
 mat.color.setRGB(rr,gg,bb)
 for(let i=0;i<p.count;i++){
  const a=Math.abs(p.getX(i))*1000,y=(p.getY(i)-eye.y)*1000,z=(p.getZ(i)-eye.z)*1000
  const forward=smooth((z+46)/35)
  const socket=Math.exp(-sq((a-30)/22)-sq((y+4)/17))*forward
  const crown=smooth((y-39)/52)
  const temple=smooth((a-36)/27)*smooth((y+93)/64)*smooth((58-y)/41)*forward
  const jaw=smooth((a-14)/27)*smooth((-y-46)/28)*smooth((y+118)/31)*forward
  const face=forward*smooth((y+112)/45)*(1-crown)
  // Reserve headroom on the material for regional lifts. The resulting
  // COLOR_0 channels stay in the standard 0–1 range on GLB export.
  const red=.775+.193*crown-.065*socket+.045*temple+.055*jaw
  const green=1.054+.37*crown+.62*socket+.062*face+.043*temple+.08*jaw
  const blue=1.44+.51*crown+.75*socket+.085*face+.086*temple+.14*jaw
  c.setXYZ(i,clamp(c.getX(i)*r*red/rr),clamp(c.getY(i)*g*green/gg),clamp(c.getZ(i)*b*blue/bb))
 }
 c.needsUpdate=true
}

// Separate pigment from shading before the existing fine lines are applied.
// The reserve of luminance is greatest at the old hair boundary, where the
// source atlas is dark. Lips, irises, eyebrows and moustache are separate.
const pigment=`
#include <color_fragment>
{
 vec3 p=zenonPoint*1000.;
 float y=p.y-1544.,a=abs(p.x);
 float face=smoothstep(70.,112.,p.z)*smoothstep(-117.,-91.,y);
 vec2 region=vec2((a-30.)/23.,(y+4.)/17.);
 float lid=face*exp(-dot(region,region));
 float crown=smoothstep(42.,86.,y);
 float jaw=face*smoothstep(19.,44.,a)*smoothstep(42.,79.,-y);
 vec3 ink=diffuseColor.rgb;
 float value=dot(ink,vec3(.2126,.7152,.0722));
 vec3 neutral=value*vec3(1.38,.925,.716);
 float warm=smoothstep(.018,.126,ink.r-ink.g);
 float strength=.10*face+lid*.55+jaw*.12+.14*crown;
 ink=mix(ink,neutral,strength*warm);
 float spot=(1.-smoothstep(.078,.238,value))*(.45*lid+.42*crown+.16*jaw);
 ink+=vec3(.064,.046,.032)*spot;
 // Lift the baked lash shadow before drawing the fine lid creases.
 vec2 socket=vec2((a-30.)/19.,(y+3.)/12.);
 float shade=face*exp(-dot(socket,socket))*(1.-smoothstep(.085,.295,value));
 ink+=vec3(.135,.091,.062)*shade;
 diffuseColor.rgb=ink;
}
`

function lashRoots(g){
 const p=g.attributes.position,ix=g.index.array
 // The four lash cards are grids of paired triangles. Removing their diagonals
 // gives distances along and across each strip, independent of vertex order.
 const adj=Array.from({length:p.count},()=>new Set())
 for(let i=0;i<ix.length;i+=6){
  const pair=ix.subarray(i,i+6)
  const corner=[...pair].filter(j=>pair.indexOf(j)===pair.lastIndexOf(j))
  if(corner.length!==2)return []
  for(const a of corner)for(const b of pair)if(!corner.includes(b)){
   adj[a].add(b)
   adj[b].add(a)
  }
 }
 function distances(first){
  const dist=new Map([[first,0]])
  for(const [a,d] of dist)for(const b of adj[a])if(!dist.has(b))dist.set(b,d+1)
  return dist
 }
 const roots=[]
 for(let i=0;i<p.count;i++){
  if(roots[i]!==undefined)continue
  const corners=[...distances(i).keys()].filter(j=>adj[j].size===2)
  if(corners.length!==4)continue
  corners.sort((a,b)=>Math.abs(p.getX(a))-Math.abs(p.getX(b)))
  const nearer=(a,b)=>p.getZ(a)<p.getZ(b)?a:b
  const first=nearer(corners[0],corners[1]),last=nearer(corners[2],corners[3])
  const left=distances(first),right=distances(last),span=left.get(last)
  const edge=[]
  for(const [id,d] of left)if(d+right.get(id)===span)edge[d]=id
  for(const [id,d] of left)roots[id]=edge[(span+d-right.get(id))/2]
 }
 return roots
}

function trimLashes(mesh){
 const g=mesh.geometry,mat=mesh.material,roots=lashRoots(g)
 for(const p of [g.attributes.position,...g.morphAttributes.position]){
  roots.forEach((root,i)=>{
   if(root===undefined||i===root)return
   for(let j=0;j<3;j++)p.setComponent(i,j,.57*p.getComponent(root,j)+.43*p.getComponent(i,j))
  })
  p.needsUpdate=true
 }
 g.computeVertexNormals()
 mat.color.set('#8e7866')
 mat.opacity=.48
 mat.transparent=true
 mat.depthWrite=false
 mat.needsUpdate=true
 mesh.castShadow=false
}

// Taper the hairs, using warm shadow at the roots and cooler silver ends.
// A single small atlas serves both brows. The lip uses one horizontal strip.
const maps=new Map()
function fibres(mat,brow){
 let entry=maps.get(brow)
 if(!entry){
  const w=brow?320:448,h=brow?88:64,rows=brow?2:1
  const pixels=new Uint8Array(w*h*rows*4)
  let seed=brow?211:712
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let row=0;row<rows;row++){
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*((row*h+y)*w+x),u=x/w,v=y/h
    const base=brow?103:124
    const centre=.48+.025*Math.sin(u*19+row)
    const edge=smooth((u-.03)/.14)*smooth((.99-u)/.15)
    const mask=smooth((.31-Math.abs(v-centre))/.21)
    const gap=brow?1:.27+.73*smooth(Math.abs(u-.5)*24)
    pixels.set([base+7,base,base-10,Math.round(119*edge*mask*gap)],i)
   }
   for(let i=0;i<(brow?360:630);i++){
    const u=brow?.025+rand()*.84:.065+rand()*.87
    const tilt=smooth((.44-u)/.4),side=u<.5?-1:1
    const x=w*u,y=h*(brow?.12+.47*rand():.55+.36*rand())
    const dx=brow?(.026+.13*rand())*(1-.79*tilt):side*(.015+.044*rand())*(.53+Math.abs(u-.5))
    const dy=brow?.04+.38*tilt+.35*(rand()-.5)-.08*u:-.19-rand()*.55
    const grey=rand()<.37?72+rand()*55:123+rand()*88
    const bend=(brow?.084:.046)*(rand()-.26)
    const width=.59+rand()*.84
    const steps=Math.ceil(w*Math.abs(dx)+h*Math.abs(dy))+1
    for(let k=0;k<=steps;k++){
     const t=k/steps,arc=4*t*(1-t)
     const X=x+w*(dx*t+(brow?-.01:bend)*arc)
     const Y=y+h*(dy*t+(brow?bend:.009)*arc)
     const r=width*(1-.76*t)
     const shade=grey*(.72+.29*smooth(t*2.7))
     const fade=smooth((w-X)/(w*.044))*smooth(X/(w*.044))*smooth((h-Y)/7)*smooth(Y/7)
     for(let yy=Math.floor(Y)-1;yy<=Y+2;yy++)for(let xx=Math.floor(X)-1;xx<=X+2;xx++){
      if(xx<0||xx>=w||yy<0||yy>=h)continue
      const a=.74*fade*smooth(r+.68-Math.hypot(X-xx,Y-yy))
      const q=4*((row*h+yy)*w+xx)
      for(let j=0;j<4;j++){
       const goal=j===3?253:shade+(j===0?6:j===1?1:-8)
       pixels[q+j]=Math.round(pixels[q+j]*(1-a)+goal*a)
      }
     }
    }
   }
  }
  const map=new DataTexture(pixels,w,h*rows)
  map.name=brow?'Zenon • brwi z siwizną':'Zenon • przystrzyżony wąs'
  map.colorSpace=SRGBColorSpace
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.anisotropy=4
  map.generateMipmaps=true
  map.needsUpdate=true
  maps.set(brow,entry={map,refs:0})
 }
 entry.refs++
 function dispose(){
  mat.removeEventListener('dispose',dispose)
  if(!--entry.refs){
   entry.map.dispose()
   maps.delete(brow)
  }
 }
 mat.addEventListener('dispose',dispose)
 mat.map=entry.map
 mat.color.set('#ffffff')
 mat.transparent=true
 mat.opacity=.97
 mat.alphaTest=.024
 mat.depthWrite=false
 mat.roughness=.99
 mat.needsUpdate=true
}

function brows(actor,mesh,skin,eye){
 if(actor.detail<2){
  // Sample the final forehead and keep the original facial controls.
  const centre=new Vector3(0,eye.y,eye.z)
  styleBrows(mesh,skin,centre,{...actor.recipe,brow:'thick',browWeight:.47,
   browDensity:.42,brows:.12,browArch:-.54},actor.detail)
 }
 const p=mesh.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)
  p.setY(i,p.getY(i)+.00042*Math.sin(470*x)+.00026*Math.sin(973*x))
  p.setZ(i,p.getZ(i)+.00035)
 }
 p.needsUpdate=true
 mesh.geometry.computeVertexNormals()
 if(actor.detail<2)fibres(mesh.material,true)
 else mesh.material.color.set('#9d9587')
 mesh.castShadow=false
}

function whiskers(mesh,detail){
 const g=mesh.geometry,{position:p,color:c}=g.attributes
 // Each cross section in moustache.mjs is a half roll. Reduce its depth and
 // envelope, but retain the anchored ends and all original smile targets.
 const sides=p.count===717?13:7,half=p.getX(p.count-1)
 const uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),t=x/half
  const mid=i===0||i===p.count-1
  const v=mid?.5:((i-1)%sides)/(sides-1)
  const depth=Math.sqrt(Math.max(0,1-t*t))*Math.sin(v*Math.PI)
  const centre=mid?i:i-(i-1)%sides+(sides-1)/2
  const grain=.13*Math.sin(653*x+v*1.1)+.09*Math.sin(1261*x)
  p.setY(i,.87*p.getY(i)+.13*p.getY(centre)+.00069*t*t+.00034*grain)
  p.setZ(i,p.getZ(i)-.00182*depth+.00019)
  uv[2*i]=.5+.5*t
  uv[2*i+1]=v
  const tone=clamp(.86+.12*v+grain*.42)
  c.setXYZ(i,tone,tone,tone)
 }
 p.needsUpdate=c.needsUpdate=true
 g.computeVertexNormals()
 if(detail<2){
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  fibres(mesh.material,false)
  mesh.material.forceSinglePass=true
 }else mesh.material.color.set('#8c8374')
 mesh.castShadow=false
}

export function ageZenon(actor){
 if(actor.recipe.source!=='G02'||done.has(actor))return
 const sk=actor.skeleton
 const j=sk.bones.findIndex(b=>b.name==='LeftEye')
 const eye=new Vector3().setFromMatrixPosition(sk.boneInverses[j].clone().invert())
 let forehead,brow
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material
  if(mat.name==='Brwi')brow=m
  if(mat.name==='Rzęsy')trimLashes(m)
  if(mat.name==='Zarost'&&m.name==='Beard')whiskers(m,actor.detail)
  if(mat.name!=='Cera'&&mat.name!=='Rysy')return
  balance(m,eye)
  if(mat.name!=='Cera')return
  forehead=m
  const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.onBeforeCompile=(shader,renderer)=>{
   previous.call(mat,shader,renderer)
   if(shader.fragmentShader.includes('varying vec3 zenonPoint;'))
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',pigment)
  }
  mat.customProgramCacheKey=()=>key+'-balanced-03'
  mat.needsUpdate=true
 })
 if(forehead&&brow)brows(actor,brow,forehead,eye)
 done.add(actor)
}
