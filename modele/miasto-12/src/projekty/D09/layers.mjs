const active=new WeakMap()
export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 const necklace=actor.rig.getObjectByName('D09_Naszyjnik'),scrunchie=actor.rig.getObjectByName('D09_Frotka')
 if(!necklace||!scrunchie)throw Error('Brak dodatków Poli')
 let disposed=false
 function toggle(mesh,on){
  if(typeof on!=='boolean'||!!mesh.parent===on)return
  if(on){actor.rig.add(mesh);mesh.updateMatrixWorld(true)}
  else mesh.removeFromParent()
  actor.diagnostics.draws+=on?1:-1
  actor.diagnostics.triangles+=(on?1:-1)*mesh.geometry.index.count/3
 }
 function set(next={}){
  if(disposed)return
  toggle(necklace,next.necklace)
  toggle(scrunchie,next.scrunchie)
  return {necklace:!!necklace.parent,scrunchie:!!scrunchie.parent}
 }
 function dispose(){
  if(disposed)return
  set({necklace:true,scrunchie:true})
  actor.attachments.delete(lifetime)
  disposed=true
  active.delete(actor)
 }
 const lifetime={reset(){},update(){},dispose},api={set,dispose}
 actor.attachments.add(lifetime)
 active.set(actor,api)
 return api
}
