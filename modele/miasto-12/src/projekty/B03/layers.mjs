const active=new WeakMap()
export function switches(actor,keys){
 if(active.has(actor))return active.get(actor)
 const groups=Object.fromEntries(keys.map(k=>[k,[]]))
 const state=Object.fromEntries(keys.map(k=>[k,true]))
 actor.rig.traverse(m=>{
  if(m.isSkinnedMesh&&groups[m.userData.switch])groups[m.userData.switch].push({m,parent:m.parent})
 })
 let closed=false
 function set(next={}){
  if(closed)return
  for(const key of keys){
   const on=next[key]
   if(typeof on!=='boolean'||state[key]===on)continue
   state[key]=on
   for(const {m,parent} of groups[key]){
    if(on){parent.add(m);m.updateMatrixWorld(true)}
    else m.removeFromParent()
    const delta=on?1:-1
    actor.diagnostics.draws+=delta
    actor.diagnostics.triangles+=delta*m.geometry.index.count/3
   }
  }
  return {...state}
 }
 function dispose(){
  if(closed)return
  set(Object.fromEntries(keys.map(k=>[k,true])))
  closed=true;active.delete(actor);actor.attachments.delete(entry)
 }
 const entry={reset(){},update(){},dispose},api={set,dispose}
 active.set(actor,api);actor.attachments.add(entry)
 return api
}
export const createLayers=a=>switches(a,['bracelets','necklace'])
