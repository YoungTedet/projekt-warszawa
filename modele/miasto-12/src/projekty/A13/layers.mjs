import {wearCap} from './head.mjs'
import {shirts} from './clothes.mjs'

const active=new WeakMap()
export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 const groups={cap:['A13_Czapka'],shades:['A13_Szkła','A13_Oprawki'],keys:['A13_Klucze']}
 const state={cap:true,shades:true,print:true,keys:true}
 for(const k in groups)groups[k]=groups[k].map(name=>actor.rig.getObjectByName(name))
 const {m,logo,plain}=shirts.get(actor)
 let closed=false
 function set(next={}){
  if(closed)return
  for(const [key,on] of Object.entries(next)){
   if(typeof on!=='boolean'||!Object.hasOwn(state,key)||on===state[key])continue
   state[key]=on
   if(key==='print'){
    m.material.map=on?logo:plain
    continue
   }
   if(key==='cap')wearCap(actor,on)
   for(const mesh of groups[key]){
    if(on){actor.rig.add(mesh);mesh.updateMatrixWorld(true)}
    else mesh.removeFromParent()
    actor.diagnostics.draws+=on?1:-1
    actor.diagnostics.triangles+=(on?1:-1)*mesh.geometry.index.count/3
   }
  }
  return {...state}
 }
 function dispose(){
  if(closed)return
  set({cap:true,shades:true,print:true,keys:true})
  actor.attachments.delete(entry);active.delete(actor);closed=true
 }
 const entry={dispose,reset(){},update(){}},api={set,dispose}
 active.set(actor,api);actor.attachments.add(entry)
 return api
}
