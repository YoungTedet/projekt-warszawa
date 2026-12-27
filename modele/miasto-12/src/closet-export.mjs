// Eksport offline. Jedna sztuka, jeden szkielet w pozie bazowej, bez modelu dawcy.
// Mapy tworzone przez Canvas i DataTexture wymagają pełnej ścieżki przeglądarkowej.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {MeshoptEncoder as encoder} from './vendor/meshopt_encoder.js'
import {pieces,models,loadModel,sourceParts,basicActor} from './closet-sources.mjs'
import {bodySliders} from './recipe.mjs'
const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const read=path=>gltf.loadAsync(path)
const opts=new URLSearchParams(location.search)
const report=document.querySelector('pre')
const put=async(name,body)=>{
 const response=await fetch('/'+name,{method:'POST',body})
 if(!response.ok)throw Error('Zapis '+name+' '+response.status)
 return response.text()
}
const images=new WeakMap()
async function mapFile(tex){
 const src=tex.image
 if(images.has(src))return images.get(src)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=src.width;canvas.height=src.height
 if(src.data){
  if(src.data.length!==4*src.width*src.height)throw Error('Brak kanału alfa '+tex.name)
  const raw=new Uint8ClampedArray(src.data)
  ctx.putImageData(new ImageData(raw,src.width,src.height),0,0)
 }else ctx.drawImage(src,0,0)
 const file=await put('map',await new Promise(r=>canvas.toBlob(r,'image/png')))
 images.set(src,file)
 return file
}
function array(n,stride,fn){
 const out=[]
 for(let i=0;i<n;i++)for(let j=0;j<stride;j++)out.push(fn(i,j))
 return out
}
const prefix='EXT_meshopt_compression',webp='EXT_texture_webp'
async function bake(a,item){
 const meshes=sourceParts(a,item)
 if(!meshes.length)throw Error('Brak '+item.id)
 const sk=a.skeleton,recipe=Object.fromEntries(['source','base','skin','height',...bodySliders].map(k=>[k,a.recipe[k]]))
 const json={asset:{version:'2.0',generator:'Warszawa · garderoba 12'},scene:0,scenes:[{nodes:[0],extras:{piece:item.id,recipe,detail:a.detail}}],
  nodes:[{name:'Rig',children:[]}],materials:[],meshes:[],skins:[],accessors:[],bufferViews:[],buffers:[],extensionsRequired:[prefix],extensionsUsed:[prefix]}
 const chunks=[]
 let size=0,vsize=0
 function acc(data,dim,type,kind,normalized=false,min,max){
  const n=data.length/dim,stride=dim*data.BYTES_PER_ELEMENT,bytes=new Uint8Array(data.buffer)
  const id=json.bufferViews.length
  const view={buffer:0,byteOffset:size,byteLength:bytes.length}
  let out=bytes
  if(bytes.length>90&&(kind==='TRIANGLES'||stride%4===0)){
   const mode=kind==='TRIANGLES'?kind:'ATTRIBUTES'
   out=encoder.encodeGltfBuffer(bytes,n,stride,mode,0)
   view.extensions={[prefix]:{buffer:0,byteOffset:size,byteLength:out.length,byteStride:stride,count:n,mode}}
   view.buffer=1;view.byteOffset=vsize;vsize+=(bytes.length+3)&~3
  }
  json.bufferViews.push(view)
  chunks.push(out,new Uint8Array((-out.length)&3));size+=(out.length+3)&~3
  json.accessors.push({bufferView:id,count:n,componentType:type,type:dim===16?'MAT4':dim===1?'SCALAR':'VEC'+dim,normalized:normalized||undefined,min,max})
  return id
 }
 const joints=[]
 const xforms=sk.boneInverses.map(m=>m.clone().invert())
 for(const [i,b] of sk.bones.entries()){
  const parent=sk.bones.indexOf(b.parent),local=xforms[i].clone()
  if(parent>=0)local.premultiply(sk.boneInverses[parent])
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3()
  local.decompose(p,q,s)
  joints.push(i+1)
  json.nodes.push({name:b.name,translation:p.toArray(),rotation:q.normalize().toArray(),scale:s.toArray()})
 }
 sk.bones.forEach((b,i)=>{const parent=json.nodes[sk.bones.indexOf(b.parent)+1];(parent.children??=[]).push(i+1)})
 json.skins.push({joints,inverseBindMatrices:acc(new Float32Array(sk.boneInverses.flatMap(m=>m.toArray())),16,5126)})
 async function texture(tex){
  if(!json.images){json.images=[];json.samplers=[];json.textures=[];json.extensionsUsed.push(webp);json.extensionsRequired.push(webp)}
  const index=json.images.length
  json.images.push({uri:await mapFile(tex)})
  const wrap=k=>k===T.RepeatWrapping?10497:k===T.MirroredRepeatWrapping?33648:33071
  json.samplers.push({wrapS:wrap(tex.wrapS),wrapT:wrap(tex.wrapT)})
  json.textures.push({sampler:index,extensions:{[webp]:{source:index}}})
  return {index}
 }
 for(const m of meshes){
  const mat=m.material,g=m.geometry,attr=g.attributes,p=attr.position
  if(!m.isSkinnedMesh||!attr.skinIndex||!attr.skinWeight)throw Error('Brak rig '+item.id+' '+m.name)
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  const pos=new Float32Array(array(p.count,3,(i,k)=>{
   const x=Math.fround(Math.round(p.getComponent(i,k)*50000)/50000)
   if(!Number.isFinite(x))throw Error('Niepoprawne współrzędne '+m.name)
   lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);return x
  }))
  const A={POSITION:acc(pos,3,5126,null,false,lo,hi)}
  if(attr.normal){
   const f=new T.Vector3(),normals=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){
    f.fromBufferAttribute(attr.normal,i)
    if(!f.lengthSq())f.set(0,1,0)
    f.normalize().toArray(normals,3*i)
   }
   A.NORMAL=acc(normals,3,5126)
  }
  if(attr.uv)A.TEXCOORD_0=acc(new Float32Array(array(p.count,2,(i,k)=>attr.uv.getComponent(i,k))),2,5126)
  if(mat.vertexColors&&attr.color)A.COLOR_0=acc(new Uint8Array(array(p.count,4,(i,k)=>k>=attr.color.itemSize?255:Math.round(255*Math.min(1,Math.max(0,attr.color.getComponent(i,k)))))),4,5121,null,true)
  const weights=new Uint16Array(p.count*4)
  for(let i=0;i<p.count;i++){
   let total=0,best=0,sum=0
   for(let k=0;k<4;k++)total+=Math.max(0,attr.skinWeight.getComponent(i,k))
   for(let k=0;k<4;k++){
    const t=Math.round(65535*Math.max(0,attr.skinWeight.getComponent(i,k))/(total||1))
    weights[4*i+k]=t;sum+=t;if(t>weights[4*i+best])best=k
   }
   weights[4*i+best]+=65535-sum
  }
  A.JOINTS_0=acc(new Uint8Array(array(p.count,4,(i,k)=>attr.skinIndex.getComponent(i,k))),4,5121)
  A.WEIGHTS_0=acc(weights,4,5123,null,true)
  const ix=new Uint16Array(g.index?.array??Array.from({length:p.count},(_,i)=>i))
  if(p.count>65535||!ix.length)throw Error('Rozmiar siatki '+m.name)
  const pbr={baseColorFactor:[...mat.color.toArray().map(c=>Math.min(1,c)),mat.opacity],metallicFactor:mat.metalness??0,roughnessFactor:mat.roughness??.82}
  const out={name:mat.name,pbrMetallicRoughness:pbr,doubleSided:mat.side===T.DoubleSide,alphaMode:mat.transparent?'BLEND':mat.alphaTest?'MASK':'OPAQUE',
   alphaCutoff:mat.alphaTest||undefined,extras:{dye:mat.color.toArray(),drawOrder:m.renderOrder,depthWrite:mat.depthWrite,polygonOffset:mat.polygonOffset,polygonOffsetFactor:mat.polygonOffsetFactor,polygonOffsetUnits:mat.polygonOffsetUnits}}
  if(mat.map&&attr.uv){
   pbr.baseColorTexture=await texture(mat.map)
   out.extras.texture={flipY:mat.map.flipY,repeat:mat.map.repeat.toArray(),offset:mat.map.offset.toArray(),rotation:mat.map.rotation,center:mat.map.center.toArray()}
  }
  if(mat.normalMap&&attr.uv)out.normalTexture={...await texture(mat.normalMap),scale:mat.normalScale.x}
  const material=json.materials.push(out)-1
  const mesh=json.meshes.push({primitives:[{attributes:A,indices:acc(ix,1,5123,'TRIANGLES'),material}]})-1
  json.nodes[0].children.push(json.nodes.length)
  json.nodes.push({mesh,skin:0,name:m.name,extras:{partName:m.name}})
 }
 json.buffers=[{byteLength:size},{byteLength:vsize,extensions:{[prefix]:{fallback:true}}}]
 const body=new TextEncoder().encode(JSON.stringify(json)),pad=new Uint8Array((-body.length)&3).fill(32)
 const len=body.length+pad.length
 const file=new Blob([new Uint32Array([0x46546c67,2,28+len+size,len,0x4e4f534a]),body,pad,new Uint32Array([size,0x004e4942]),...chunks])
 return put(item.id+'-'+a.detail+'.glb',file)
}
async function run(){
 await encoder.ready
 const start=performance.now(),ids=opts.get('only')?.split(','),errors=[]
 let done=0
 for(const detail of (opts.get('lod')?.split(',').map(Number)??[0,1,2,3])){
  const all=pieces.filter(i=>i.levels.includes(detail)&&(!ids||ids.includes(i.source)||ids.includes(i.id)))
  for(const c of [...models,...all.filter(i=>i.source==='basic')]){
   const batch=all.filter(i=>c.source==='basic'?i===c:i.source===c.id)
   if(!batch.length)continue
   let actor
   try{
    actor=await (c.source==='basic'?basicActor(c,read,detail):loadModel(c,read,detail))
    for(const item of batch){
     try{await bake(actor,item);done++}catch(e){errors.push([item.id,detail,String(e),e.stack].join(' '))}
     report.textContent=done+' · '+item.id+' · '+detail+'\n'+errors.join('\n')
    }
   }catch(e){errors.push(c.id+' '+detail+' '+String(e)+' '+e.stack)}finally{actor?.dispose()}
  }
 }
 report.textContent='Gotowe '+done+' · '+Math.round((performance.now()-start)/1000)+' s · błędy '+errors.length+'\n'+errors.join('\n')
}
run().catch(e=>{report.textContent=e+' '+e.stack})

