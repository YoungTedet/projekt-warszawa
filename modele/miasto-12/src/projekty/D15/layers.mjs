import {moveGear} from './gear.mjs'
const active=new WeakMap()

export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 const cap=actor.rig.getObjectByName('D15_Czapka'),shades=actor.rig.getObjectByName('D15_Okulary')
 if(!cap||!shades)throw Error('D15: brakuje czapki lub okularów')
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
  toggle(cap,next.cap)
  toggle(shades,next.shades)
  moveGear(actor,!!cap.parent)
 }
 function dispose(){
  if(closed)return
  set({cap:true,shades:true})
  actor.attachments?.delete(lifetime)
  closed=true
  active.delete(actor)
 }
 const lifetime={reset(){},update(){},dispose},api={set,dispose}
 actor.attachments?.add(lifetime)
 active.set(actor,api)
 return api
}
