const active=new WeakMap()
export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 const groups={glasses:['C03_Oprawki','C03_Szkla'],patch:['C03_Bicykl']}
 for(const k in groups)groups[k]=groups[k].map(n=>actor.rig.getObjectByName(n)).filter(Boolean)
 let closed=false
 function set(next={}){
  if(closed)return
  for(const [k,list] of Object.entries(groups)){
   if(typeof next[k]!=='boolean')continue
   for(const m of list){
    if(!!m.parent===next[k])continue
    if(next[k]){actor.rig.add(m);m.updateMatrixWorld(true)}
    else m.removeFromParent()
    actor.diagnostics.draws+=next[k]?1:-1
    actor.diagnostics.triangles+=(next[k]?1:-1)*m.geometry.index.count/3
   }
  }
 }
 function dispose(){
  if(closed)return
  set({glasses:true,patch:true});actor.attachments.delete(lifetime)
  closed=true;active.delete(actor)
 }
 const lifetime={reset(){},update(){},dispose},api={set,dispose}
 actor.attachments.add(lifetime)
 active.set(actor,api)
 return api
}
