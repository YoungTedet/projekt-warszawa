import * as T from 'three'

const {abs,min,max,sin,cos,PI}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const title='A08_LampasySpodni'
const end=.832

// The tape's cross-section stays in its own UV space. A dark blue saddle,
// two ivory ribbons, thin raised piping and a quiet running stitch.
function woven(detail){
 const w=detail>1?64:128,h=detail>1?64:detail?256:1024
 const data=new Uint8ClampedArray(4*w*h)
 for(let row=0;row<h;row++)for(let col=0;col<w;col++){
  const u=(col+.5)/w,v=(row+.5)/h,x=abs(u-.5)
  if(x>.472||v>.975)continue
  const ivory=x>.092&&x<.368,pipe=x>.414&&x<.444
  const color=ivory?[241,238,226]:pipe?[207,205,192]:[37,43,55]
  const stitch=detail<2&&abs(x-.388)<.008&&cos(v*PI*252)>.12
  const thread=detail<2?3*sin(col*PI*.65)+3*cos(row*PI*.5):0
  const rim=ivory&&abs(x-.23)>.117?-24:0
  const delta=thread+rim+(stitch?87:0)+(x>.45?-10:0)
  const i=4*(row*w+col)
  for(let k=0;k<3;k++)data[i+k]=color[k]+delta
  data[i+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
 map.name='A08 • Kremowa taśma z granatowym środkiem'
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=detail>1?1:4;map.needsUpdate=true
 return map
}

// No extruded vertices. A duplicated section of the actual pant leg keeps
// identical skinning, including where the trousers are pleated or bent.
function panel(source){
 const g=source.geometry,p=g.attributes.position,index=g.index.array
 const ids=new Map(),vertices=[],ix=[],uv=[]
 const cross=new Float32Array(p.count),outer=new Float32Array(p.count)
 for(let i=0;i<p.count;i++){
  const x=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
  // Centre on the outward-facing quarter of the leg, progressively
  // following the thigh towards the pocket instead of each small wrinkle.
  const seam=.043+.023*smooth((y-.247)/.241)-.012*smooth((y-.625)/.214)
  cross[i]=.5+(z-seam)/.051
  outer[i]=x-(.197-.112*y-.128*max(0,y-.56))
 }
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  if(min(cross[a],cross[b],cross[c])>1||max(cross[a],cross[b],cross[c])<0||
     max(outer[a],outer[b],outer[c])<0||min(p.getY(a),p.getY(b),p.getY(c))>end+.01)continue
  // The largest distant triangles span the inner and outer leg. Keep
  // only the outward-facing side of this projection.
  const det=(cross[b]-cross[a])*(p.getY(c)-p.getY(a))-(cross[c]-cross[a])*(p.getY(b)-p.getY(a))
  if(det*(p.getX(a)+p.getX(b)+p.getX(c))>=0)continue
  for(let j=0;j<3;j++){
   const k=index[i+j]
   if(!ids.has(k)){
    ids.set(k,vertices.length);vertices.push(k)
    uv.push(cross[k],.975*p.getY(k)/end)
   }
   ix.push(ids.get(k))
  }
 }
 const result=new T.BufferGeometry()
 for(const name of ['position','normal','skinIndex','skinWeight']){
  const src=g.attributes[name],n=src.itemSize,attr=new T.BufferAttribute(new src.array.constructor(vertices.length*n),n,src.normalized)
  for(let i=0;i<vertices.length;i++)attr.copyAt(i,src,vertices[i])
  result.setAttribute(name,attr)
 }
 result.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 result.setIndex(ix)
 return result
}

export function stripes(actor){
 const {rig,detail}=actor
 const installed=rig.getObjectByName(title)
 if(installed)return installed
 const old=[]
 let pants
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(m.material.name==='Dół • baggy')pants=m
  if(/^Lamówki_/.test(m.name))old.push(m)
 })
 if(!pants)return null
 const geometry=panel(pants),map=woven(detail)
 const material=new T.MeshStandardMaterial({
  name:'Lampasy • krem i atrament',map,roughness:.77,alphaTest:.39,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,depthWrite:false
 })
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.name=title;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true
 mesh.bind(pants.skeleton,pants.bindMatrix)
 mesh.renderOrder=pants.renderOrder+1
 pants.parent.add(mesh)
 for(const m of old)m.visible=false
 const diag=actor.diagnostics
 if(diag){
  diag.draws+=1-old.length
  diag.triangles+=geometry.index.count/3-old.reduce((s,m)=>s+m.geometry.index.count/3,0)
 }
 const release=actor.dispose
 let disposed=false
 actor.dispose=()=>{
  if(disposed)return
  disposed=true
  mesh.removeFromParent();geometry.dispose();map.dispose();material.dispose()
  release()
 }
 return mesh
}
