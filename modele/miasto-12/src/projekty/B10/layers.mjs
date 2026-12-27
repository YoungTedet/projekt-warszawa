const mounted=new WeakMap()
export function createLayers(actor){
 if(mounted.has(actor))return mounted.get(actor)
 const groups={shades:[],necklace:[],earrings:[],flannel:[]}
 actor.rig.traverse(m=>{
  if(m.isSkinnedMesh&&groups[m.userData.marysia])groups[m.userData.marysia].push(m)
 })
 const enabled={shades:true,necklace:true,earrings:true,flannel:true}
 let closed=false
 function set(next={}){
  if(closed)return
  for(const key of Object.keys(groups)){
   const active=next[key]
   if(typeof active!=='boolean'||enabled[key]===active)continue
   for(const mesh of groups[key]){
    if(active){actor.rig.add(mesh);mesh.updateMatrixWorld(true)}
    else mesh.removeFromParent()
    const delta=active?1:-1
    actor.diagnostics.draws+=delta
    actor.diagnostics.triangles+=delta*mesh.geometry.index.count/3
   }
   enabled[key]=active
  }
  return {...enabled}
 }
 function dispose(){
  if(closed)return
  set({shades:true,necklace:true,earrings:true,flannel:true})
  closed=true
  actor.attachments.delete(entry)
  mounted.delete(actor)
 }
 const entry={reset(){},update(){},dispose},layers={set,dispose}
 actor.attachments.add(entry)
 mounted.set(actor,layers)
 return layers
}
