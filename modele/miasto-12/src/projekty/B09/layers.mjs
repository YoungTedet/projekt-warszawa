import {layers} from '../A11/textile.mjs'
import {wearBeanie} from './head.mjs'

const cache=new WeakMap()
export function createLayers(actor){
 if(cache.has(actor))return cache.get(actor)
 const controls=layers(actor,'plaid',{beanie:['B09_Czapka'],moustache:['B09_Wąsy']})
 let closed=false
 const api={
  set(next={}){
   if(closed)return
   const state=controls.set(next)
   if(typeof next.beanie==='boolean')wearBeanie(actor,state.beanie)
   return state
  },
  dispose(){
   if(closed)return
   closed=true
   wearBeanie(actor,true)
   controls.dispose()
   cache.delete(actor)
  }
 }
 cache.set(actor,api)
 return api
}
