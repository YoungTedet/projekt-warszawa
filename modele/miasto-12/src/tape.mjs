import {DataTexture,MeshStandardMaterial,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter,
 BufferAttribute,BufferGeometry,Float32BufferAttribute} from 'three'

// Woven contrast tape. The transparent margins stop the clamped texture
// from repeating on the inside of a sleeve or at the edge of a cuff.
let shared,users=0
function tapeMaterial(){
 if(!shared){
  const w=128,h=256,data=new Uint8Array(4*w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=4*(y*w+x)
   const d=Math.abs((x+.5)/w-.5)*68
   const c=237+Math.round(6*Math.cos(x*1.72)+5*Math.sin(y*2.15+.14*x))
   data.set([c,c-3,c-12,(d<2.1||d>6.2&&d<14.5)&&y>2&&y<h-3?255:0],k)
  }
  shared=new DataTexture(data,w,h)
  shared.name='Lampas • satyna';shared.colorSpace=SRGBColorSpace;shared.anisotropy=4
  shared.magFilter=LinearFilter;shared.minFilter=LinearMipmapLinearFilter
  shared.generateMipmaps=true;shared.needsUpdate=true
 }
 users++
 const m=new MeshStandardMaterial({name:'Lampas • kość słoniowa',map:shared,alphaTest:.39,roughness:.71,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 m.addEventListener('dispose',()=>{if(--users===0){shared.dispose();shared=null}})
 return m
}

// Copy the actual outer triangles, never stretch a separate strip between
// samples. UVs, not the vertex positions, define the edges of the tape.
export function sleeveTape(panel,tape,coords){
 const g=panel.geometry,ix=g.index.array
 const ids=[],indices=[],uv=[],remap=new Map()
 function add(i){
  if(!remap.has(i)){
   remap.set(i,ids.length);ids.push(i)
   uv.push(.5+coords[3*i]/.068,coords[3*i+1])
  }
  return remap.get(i)
 }
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const u=coords[3*a],v=coords[3*b],w=coords[3*c]
  if(Math.min(u,v,w)>.017||Math.max(u,v,w)<-.017)continue
  if(coords[3*a+2]+coords[3*b+2]+coords[3*c+2]<.032)continue
  const p=coords[3*a+1],q=coords[3*b+1],r=coords[3*c+1]
  if(Math.max(p,q,r)<0||Math.min(p,q,r)>1)continue
  indices.push(add(a),add(b),add(c))
 }
 if(!ids.length)return
 const patch=new BufferGeometry()
 function subset(attr){
  const n=attr.itemSize,bytes=new attr.array.constructor(ids.length*n)
  for(let i=0;i<ids.length;i++)for(let j=0;j<n;j++)bytes[i*n+j]=attr.array[ids[i]*n+j]
  const sub=new BufferAttribute(bytes,n,attr.normalized);sub.name=attr.name
  return sub
 }
 for(const k of ['position','normal','skinIndex','skinWeight'])patch.setAttribute(k,subset(g.attributes[k]))
 const {position,normal}=patch.attributes
 for(let i=0;i<position.count*3;i++)position.array[i]+=.00048*normal.array[i]
 patch.setIndex(indices);patch.setAttribute('uv',new Float32BufferAttribute(uv,2))
 patch.morphTargetsRelative=true
 for(const k of ['position','normal'])if(g.morphAttributes[k])patch.morphAttributes[k]=g.morphAttributes[k].map(subset)
 tape.geometry.dispose();tape.material.dispose()
 tape.geometry=patch;tape.material=tapeMaterial()
 tape.morphTargetInfluences=panel.morphTargetInfluences;tape.morphTargetDictionary=panel.morphTargetDictionary
 patch.computeBoundingSphere();patch.computeBoundingBox()
}

