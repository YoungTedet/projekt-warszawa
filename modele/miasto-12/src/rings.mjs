import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Bind the entire set to the existing skeleton, with one material and one draw.
// Local +Z follows each proximal phalanx, even on a mirrored hand.
export function addRings(actor){
 if(actor.detail>1)return
 const {skeleton,rig,detail}=actor
 const pieces=[]
 let skin
 rig.traverse(m=>{if(m.isSkinnedMesh&&m.material.name==='Cera')skin=m.geometry.attributes})
 // Finger bones run off-centre in the sculpt. Fit the band to a slice
 // through the skin, ignoring vertices whose strongest influence is a neighbour.
 function fit(origin,axis,length,joint,r){
  if(!skin)return r
  const p=new T.Vector3(),points=[],bounds=new T.Box3()
  for(let i=0;i<skin.position.count;i++){
   if(skin.skinIndex.getX(i)!==joint)continue
   p.fromBufferAttribute(skin.position,i).sub(origin)
   const d=p.dot(axis)
   if(Math.abs(d)>.29*length)continue
   p.addScaledVector(axis,-d)
   if(p.lengthSq()>.0004)continue
   bounds.expandByPoint(p);points.push(p.clone())
  }
  if(points.length<6)return r
  const offset=bounds.getCenter(p)
  origin.add(offset)
  const radii=points.map(v=>v.distanceTo(offset)).sort((a,b)=>a-b)
  return T.MathUtils.clamp(radii[Math.floor(.75*radii.length)]+.00028,.0068,r)
 }
 for(const [name,radius,width,t,style] of [
  ['RightHandIndex',.0097,.0025,.54,1],['RightHandMiddle',.0093,.0018,.49,2],
  ['RightHandRing',.0087,.0023,.57,1],['LeftHandIndex',.0093,.0019,.55,0],
  ['LeftHandRing',.0088,.0023,.53,2]
 ]){
  const bone=skeleton.getBoneByName(name+'1')
  const joint=skeleton.bones.indexOf(bone)
  if(joint<0)continue
  const rest=b=>new T.Vector3().applyMatrix4(skeleton.boneInverses[skeleton.bones.indexOf(b)].clone().invert())
  const start=rest(bone),end=rest(skeleton.getBoneByName(name+'2'))
  const length=end.distanceTo(start),axis=end.clone().sub(start).normalize(),origin=start.lerp(end,t)
  const fitted=fit(origin,axis,length,joint,radius)
  const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis)
  function band(size,thickness,offset,squash){
   const geom=new T.TorusGeometry(size,thickness,detail?3:6,detail?7:14)
   geom.scale(1,1,squash).translate(0,0,offset).applyQuaternion(turn).translate(...origin)
   const n=geom.attributes.position.count,idx=new Uint16Array(n*4),w=new Float32Array(n*4)
   for(let v=0;v<n;v++){idx[4*v]=joint;w[4*v]=1}
   geom.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
   geom.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4))
   pieces.push(geom)
  }
  band(fitted,width*.83,0,style===1?1.88:1.28)
  if(style===2&&!detail)band(fitted,.0011,.0044,1.12)
 }
 if(!pieces.length)return
 const geometry=mergeGeometries(pieces)
 for(const p of pieces)p.dispose()
 const mesh=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial({name:'Złoto • obrączki',color:'#f7bf5c',roughness:.26,metalness:.78}))
 mesh.name='Pierścionki';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
 mesh.bind(skeleton,new T.Matrix4());rig.add(mesh)
 actor.rings=mesh;actor.diagnostics.triangles+=geometry.index.count/3;actor.diagnostics.draws++
}

