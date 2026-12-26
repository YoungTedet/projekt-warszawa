import {Ray,Vector3,Triangle} from 'three'

// Sample only the bind-pose triangles in a strip of the garment. Coordinates
// are in millimetres. Interpolate the actual joint influences at the contact,
// so a seam or strap can follow cloth without ray casts during playback.
export function surfaceFit(actor,accept,yMin,yMax,xMax){
 const faces=[]
 actor.rig.traverseVisible(mesh=>{
  if(!mesh.isSkinnedMesh||!accept(mesh))return
  const {geometry:g}=mesh,{position:p}=g.attributes,ix=g.index.array
  const points=[]
  const vertex=i=>points[i]??=new Vector3().fromBufferAttribute(p,i).multiplyScalar(1000)
  for(let i=0;i<ix.length;i+=3){
   const a=vertex(ix[i]),b=vertex(ix[i+1]),c=vertex(ix[i+2])
   if(Math.min(a.y,b.y,c.y)>yMax||Math.max(a.y,b.y,c.y)<yMin||
      Math.min(a.x,b.x,c.x)>xMax||Math.max(a.x,b.x,c.x)<-xMax)continue
   faces.push({a,b,c,g,i})
  }
 })
 const hit=new Vector3(),ray=new Ray()
 return (target,outward,reach=50)=>{
  const normal=outward.clone().normalize()
  ray.origin.copy(target).addScaledVector(normal,reach)
  ray.direction.copy(normal).negate()
  let nearest=2*reach,face
  const point=target.clone()
  for(const f of faces){
   if(!ray.intersectTriangle(f.a,f.b,f.c,false,hit))continue
   const d=ray.origin.distanceTo(hit)
   if(d<nearest){nearest=d;face=f;point.copy(hit)}
  }
  if(!face)return null
  const {a,b,c,g,i}=face,attr=g.attributes
  const bary=Triangle.getBarycoord(point,a,b,c,new Vector3()).toArray()
  const weights=new Map()
  for(let k=0;k<3;k++){
   const j=g.index.array[i+k]
   for(let h=0;h<4;h++){
    const bone=attr.skinIndex.getComponent(j,h),w=attr.skinWeight.getComponent(j,h)*bary[k]
    if(w>0)weights.set(bone,(weights.get(bone)||0)+w)
   }
  }
  return {point,normal,weights:normalizeWeights(weights)}
 }
}

export function normalizeWeights(weights){
 const joints=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const total=joints.reduce((sum,e)=>sum+e[1],0)
 return joints.map(([i,w])=>[i,w/total])
}

