import {underCap} from './cap.mjs'
const active=new WeakMap()
export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 const cap=actor.rig.getObjectByName('A12_Czapka')
 let closed=false
 function set(next={}){
  if(closed||typeof next.cap!=='boolean'||!!cap.parent===next.cap)return
  if(next.cap){actor.rig.add(cap);cap.updateMatrixWorld(true)}
  else cap.removeFromParent()
  actor.diagnostics.draws+=next.cap?1:-1
  actor.diagnostics.triangles+=(next.cap?1:-1)*cap.geometry.index.count/3
  underCap(actor,next.cap)
 }
 function dispose(){
  if(closed)return
  set({cap:true});actor.attachments.delete(lifetime)
  closed=true;active.delete(actor)
 }
 const lifetime={reset(){},update(){},dispose},api={set,dispose}
 actor.attachments.add(lifetime)
 active.set(actor,api)
 return api
}
