import {pivot} from '../../sculpt.mjs'
import {project} from '../D15/cloth.mjs'
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const gaussian=t=>Math.exp(-t*t)

// Move the outside seam gradually from hip to thigh, leaving the full
// hem width at the ankle. Keep the two inseams on their own leg bones.
export function legLine(actor){
 const shorts=actor.recipe.source==='B04'
 const g=actor.rig.getObjectByName(shorts?'Krój_•_jorts':'Krój_•_baggy').geometry
 const p=g.attributes.position,h=pivot(actor.skeleton,'LeftEye').y
 const outside=shorts?.018:.034
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ax=Math.abs(x),t=y/h
  const side=smooth((ax-.009)/.161)
  const curve=shorts?1:1+.105*gaussian((t-.491)/.045)-.122*gaussian((t-.402)/.045)
  const thigh=curve*smooth((.578-t)/.132)*smooth((t-.203)/.199)
  const calf=shorts?0:.017*smooth((.388-t)/.165)*smooth((t-.053)/.134)
  const narrow=(outside*thigh+calf)*side
  const inside=1-smooth((ax-.013)/.074)
  const drop=smooth((t-.366)/.105)*smooth((.607-t)/.093)
  const overlap=smooth((.528-t)/.055)*smooth((t-.378)/.066)
  const core=1-.655*inside*overlap
  const dx=Math.sign(x)*Math.max(0,ax-narrow)*core
  const dy=y-(shorts?.043:.034)*drop*inside
  // Lower detail rigs have fewer segments at the waist and need a small
  // radial allowance before the straight profile meets the hem of the top.
  const ease=!shorts&&actor.detail ? .051*smooth((t-.595)/.048):0
  p.setXYZ(i,dx*(1+ease),dy,z+ease*(z-.03))
 }
 p.needsUpdate=true
 const normal=g.attributes.normal,original=normal.clone()
 g.computeVertexNormals()
 for(let i=0;i<p.count;i++)if(normal.getX(i)**2+normal.getY(i)**2+normal.getZ(i)**2<1e-8)normal.copyAt(i,original,i)
 g.computeBoundingSphere();g.computeBoundingBox()
 if(shorts){
  // The drawstring is a separate switchable mesh. Move its long ends with
  // the new front seam, preserving the existing knot and the edge normals.
  const cord=actor.rig.getObjectByName('B04_Sznurówki').geometry
  const q=cord.attributes.position
  const front=project(g)
  for(let i=0;i<q.count;i++){
   const x=q.getX(i),y=q.getY(i),z=q.getZ(i)
   const fit=smooth((.78-y)/.104)
   if(!fit)continue
   const target=front(1000*x,1000*y,250,0,0,-1,-10)[2]*.001
   q.setZ(i,z+fit*(target-z)*.83)
  }
  q.needsUpdate=true;cord.computeBoundingSphere();cord.computeBoundingBox()
 }
 return actor
}
