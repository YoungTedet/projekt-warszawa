import {bySource,createEngine} from '../../engine.mjs'
import {clothes} from './clothes.mjs'
import {head} from './head.mjs'
import {createLayers} from './layers.mjs'
const source={id:'A13',label:'Jonasz',group:'Miasto',base:'m',key:'m-probaam',age:25,height:182,
 photo:'P01/13',top:'tee',bottom:'wide',hair:'short',shade:'#704021',tc:'#f1ca64',bc:'#352b2e',
 extras:'cap:red,shades,moustache',print:'KĘS'}
export const settings={
 source:'A13',base:'m',head:'A13',face:'A13',blend:0,seed:113,height:182,
 style:'skater',volume:.08,hairColor:'#6d472b',hairLength:.2,beard:'none',brow:'taper',brows:-.22,
 browWeight:.07,browArch:-.26,browDensity:.09,browColor:'#634432',glasses:'none',
 skin:'#f6ddcb',iris:'#6f7351',irisSize:.02,pupil:.1,stylize:.019,age:.05,
 build:-.28,chest:-.22,shoulders:-.17,arms:-.33,waist:-.24,belly:-.18,bodyFat:-.19,legs:.24,
 definition:.24,fitness:.24,upperMuscle:-.16,legMuscle:-.05,thighs:-.09,
 width:-.21,length:.26,chin:.27,chinDepth:.12,jaw:-.14,cheeks:.06,eyes:.035,lids:.33,tilt:-.13,
 nose:.29,noseWidth:-.13,noseTip:-.06,bridge:.17,mouth:.22,corners:.09,lips:.12,
 stubble:.16,freckles:.12,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'A13-daleko.glb':'A13.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  clothes(actor)
  head(actor)
  createLayers(actor)
  actor.sample(0,'pose')
  actor.root.name='A13_Jonasz'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){actor?.dispose();engine.dispose();throw error}
 finally{if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)}
}
