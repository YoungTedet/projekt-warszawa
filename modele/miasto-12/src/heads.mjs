import {pivot} from './sculpt.mjs'
import {faces} from './portraits.mjs'
export function headPath(id){
 const i=faces.findIndex(f=>f.id===id)
 if(i===0||i===32)return 'rigs/'+faces[i].family
 return 'rigs/'+faces[i].family+'-'+String.fromCharCode(97+Math.floor(i/26),97+i%26)
}
const smooth=v=>v<0?0:v>1?1:v*v*(3-2*v)
// Preserve the donor mesh topology, colours, mouth lining, eyelashes and all
// expression channels. Match the cranium to its target eye line and collar.
export function graft(rig,donor,sk,origin){
 const src=donor.scene.getObjectByName('Face'),face=src.clone()
 const from=src.getObjectByName('Face_1').skeleton
 if(from.bones.some((b,i)=>b.name!==sk.bones[i].name))throw Error('Niezgodny szkielet głowy')
 const start=pivot(from,'LeftEye').lerp(pivot(from,'RightEye'),.5)
 const neck=pivot(sk,'Neck')
 const targetH=pivot(sk,'HeadTop_End').y-origin.y
 const sy=targetH/(pivot(from,'HeadTop_End').y-start.y),sx=Math.sqrt(sy)
 const toMale=targetH>.101
 const dz=(neck.z-origin.z)-(pivot(from,'Neck').z-start.z)*sx
 rig.getObjectByName('Face').removeFromParent()
 rig.add(face)
 return (X,Y,Z,p)=>{
  const y=(Y-start.y)*sy
  const pad=smooth((-y-.090)/.069)
  const x=(X-start.x)*sx
  const z=(Z-start.z)*sx+dz*pad
  // Smoothly tuck any exposed shoulder slivers behind the collar.
  const taper=1-pad*.37
  const center=neck.z-origin.z+(toMale?.020:.013)
  return p.set(origin.x+x*taper,origin.y+y,origin.z+center+(z-center)*(1-pad*.20))
 }
}
