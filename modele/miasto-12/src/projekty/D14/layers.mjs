import {moveShades,underHelmet} from './gear.mjs'
const active=new WeakMap()

export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 const helmet=actor.rig.getObjectByName('D14_Kask'),shades=actor.rig.getObjectByName('D14_Okulary')
 if(!helmet||!shades)throw Error('D14: brakuje kasku lub okularów')
 let closed=false
 function toggle(mesh,on){
  if(typeof on!=='boolean'||!!mesh.parent===on)return
  if(on){actor.rig.add(mesh);mesh.updateMatrixWorld(true)}
  else mesh.removeFromParent()
  actor.diagnostics.draws+=on?1:-1
  actor.diagnostics.triangles+=(on?1:-1)*mesh.geometry.index.count/3
 }
 function set(next={}){
  if(closed)return
  toggle(helmet,next.helmet)
  toggle(shades,next.shades)
  underHelmet(actor,!!helmet.parent)
  moveShades(shades,!!helmet.parent)
 }
 function dispose(){
  if(closed)return
  set({helmet:true,shades:true})
  actor.attachments?.delete(lifetime)
  closed=true
  active.delete(actor)
 }
 const lifetime={reset(){},update(){},dispose},api={set,dispose}
 actor.attachments?.add(lifetime)
 active.set(actor,api)
 return api
}
