import {
 BufferAttribute,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,SkinnedMesh
} from 'three'

// A front-facing print in bind-space metres, centred at (x,y). Paint the
// returned material with a transparent image, flipY=false, a clear margin
// and clamp-to-edge wrapping. Leave UVs outside the image unclamped so a
// single large source triangle can carry even a very small embroidered mark.
export function chestDecal(actor,shirt,{
 name,label,x,y,width,height=width,minZ=.055,color=0xffffff
}){
 if(!shirt?.isSkinnedMesh||!Number.isFinite(x)||!Number.isFinite(y)||
   !(width>0&&height>0))throw Error('Nieprawidłowe położenie haftu')
 const source=shirt.geometry,attrs=source.attributes,p=attrs.position
 const indices=source.index?.array,n=indices?.length??p.count
 const left=x-width/2,right=x+width/2,bottom=y-height/2,top=y+height/2
 const refs=[],ix=[],uv=[],ids=new Map()
 // Test the three remaining separating axes after the rectangle bounds.
 // Keep the entire triangle when it intersects the print. Cutting edges or
 // interpolating bone weights would make the patch shift during a bend.
 function outside(a,b,c){
  const nx=p.getY(a)-p.getY(b),ny=p.getX(b)-p.getX(a)
  const d=nx*(p.getX(a)-x)+ny*(p.getY(a)-y)
  const r=(Math.abs(nx)*width+Math.abs(ny)*height)/2
  if(Math.abs(d)<=r)return false
  const opposite=nx*(p.getX(c)-x)+ny*(p.getY(c)-y)
  return d>r?opposite>r:opposite< -r
 }
 for(let i=0;i<n;i+=3){
  const a=indices?indices[i]:i,b=indices?indices[i+1]:i+1,c=indices?indices[i+2]:i+2
  if(Math.max(p.getZ(a),p.getZ(b),p.getZ(c))<minZ)continue
  if(Math.min(p.getX(a),p.getX(b),p.getX(c))>right||Math.max(p.getX(a),p.getX(b),p.getX(c))<left)continue
  if(Math.min(p.getY(a),p.getY(b),p.getY(c))>top||Math.max(p.getY(a),p.getY(b),p.getY(c))<bottom)continue
  if(outside(a,b,c)||outside(b,c,a)||outside(c,a,b))continue
  for(const id of [a,b,c]){
   if(!ids.has(id)){
    ids.set(id,refs.length);refs.push(id)
    uv.push((p.getX(id)-left)/width,(top-p.getY(id))/height)
   }
   ix.push(ids.get(id))
  }
 }
 if(!ix.length)return null
 const g=new BufferGeometry()
 for(const key of ['position','normal','skinIndex','skinWeight']){
  const a=attrs[key]
  const dst=new BufferAttribute(new a.array.constructor(refs.length*a.itemSize),a.itemSize,a.normalized)
  refs.forEach((v,i)=>dst.copyAt(i,a,v))
  g.setAttribute(key,dst)
 }
 g.setIndex(ix)
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.computeBoundingBox();g.computeBoundingSphere()
 const mat=new MeshStandardMaterial({
  // Reject the average alpha of the last mip to avoid tinting the entire
  // source triangle when the stitch is smaller than a screen pixel.
  name:label||name,color,roughness:.82,transparent:true,alphaTest:.34,
  depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
 })
 const m=new SkinnedMesh(g,mat)
 m.name=name
 m.bind(shirt.skeleton,shirt.bindMatrix)
 m.bindMode=shirt.bindMode
 m.frustumCulled=shirt.frustumCulled
 m.receiveShadow=shirt.receiveShadow
 actor.rig.add(m)
 if(actor.diagnostics){
  actor.diagnostics.draws++
  actor.diagnostics.triangles+=ix.length/3
 }
 return m
}
