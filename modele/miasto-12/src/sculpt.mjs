import * as T from 'three'
export {faceField} from './field.mjs'
export function pivot(skeleton,name){
 const i=skeleton.bones.findIndex(b=>b.name===name)
 return new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[i].clone().invert())
}
const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),temp=new T.Vector3()
const grad=new T.Matrix3(),norm=new T.Matrix3()
export function shape(geo,field){
 const pos=geo.attributes.position,n=geo.attributes.normal,morph=geo.morphAttributes.position||[]
 let minDet=1,maxMove=0
 const eps=.00004
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  field(x,y,z,p)
  if(x===p.x&&y===p.y&&z===p.z)continue
  field(x+eps,y,z,a).sub(p).divideScalar(eps)
  field(x,y+eps,z,b).sub(p).divideScalar(eps)
  field(x,y,z+eps,c).sub(p).divideScalar(eps)
  grad.set(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z)
  const det=grad.determinant()
  if(!(det>.035))throw Error('Zbyt duże odkształcenie '+[i,x,y,z,det])
  minDet=Math.min(det,minDet);maxMove=Math.max(maxMove,Math.hypot(p.x-x,p.y-y,p.z-z))
  pos.setXYZ(i,p.x,p.y,p.z)
  if(n){
   norm.copy(grad).invert().transpose()
   temp.fromBufferAttribute(n,i).applyMatrix3(norm).normalize()
   n.setXYZ(i,temp.x,temp.y,temp.z)
  }
  for(const m of morph){
   if(m.getX(i)||m.getY(i)||m.getZ(i)){
    temp.fromBufferAttribute(m,i).applyMatrix3(grad)
    m.setXYZ(i,temp.x,temp.y,temp.z)
   }
  }
 }
 pos.needsUpdate=true
 if(n)n.needsUpdate=true
 geo.computeBoundingBox();geo.computeBoundingSphere()
 return {minDet,maxMove}
}
