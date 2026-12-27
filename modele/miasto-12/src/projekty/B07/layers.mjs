export const shirtMaps=new WeakMap()
const active=new WeakMap()
export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 const cap=actor.rig.getObjectByName('B07_Czapka')
 let hair,tee
 actor.rig.traverse(m=>{
  if(m.userData.witekHair)hair=m
  if(m.userData.witekShirt)tee=m
 })
 if(!cap||!hair||!tee)throw Error('B07: niekompletna stylizacja')
 const maps=shirtMaps.get(tee)
 let closed=false
 const state={beanie:true,print:true}
 function toggle(mesh,on){
  if(!!mesh.parent===on)return
  if(on){actor.rig.add(mesh);mesh.updateMatrixWorld(true)}
  else mesh.removeFromParent()
  actor.diagnostics.draws+=on?1:-1
  actor.diagnostics.triangles+=(on?1:-1)*mesh.geometry.index.count/3
 }
 function set(next={}){
  if(closed)return
  if(typeof next.beanie==='boolean'){
   state.beanie=next.beanie
   toggle(hair,!next.beanie)
   toggle(cap,next.beanie)
  }
  if(typeof next.print==='boolean'){
   state.print=next.print
   tee.material.map=next.print?maps.logo:maps.plain
  }
  return {...state}
 }
 function dispose(){
  if(closed)return
  toggle(hair,true);toggle(cap,true)
  closed=true
  actor.attachments.delete(entry)
  active.delete(actor)
 }
 const entry={reset(){},update(){},dispose},layers={set,dispose}
 actor.attachments.add(entry)
 active.set(actor,layers)
 set(state)
 return layers
}
