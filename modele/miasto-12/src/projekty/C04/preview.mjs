import {bySource,createEngine} from '../../engine.mjs'
import {dress} from './clothes.mjs'
import {face} from './face.mjs'

const source={id:'C04',label:'Tomasz',group:'Miasto',base:'m',key:'m-probacd',age:31,height:174,
 photo:'P03/04',top:'jacket',bottom:'cargo',hair:'short',shade:'#302119',tc:'#343931',bc:'#d3cbb6',
 extras:'cap:blue',print:'Warsztat'}
export const settings={
 source:'C04',base:'m',head:'C04',face:'C04',blend:0,seed:304,height:174,age:.26,
 style:'skater',volume:-.38,hairColor:'#33211b',beard:'none',brow:'thick',browArch:.045,browWeight:-.15,
 browDensity:.26,browColor:'#493829',glasses:'none',skin:'#e6cec0',iris:'#725439',irisSize:.08,pupil:.05,
 stylize:.014,build:-.28,shoulders:-.24,legs:.05,arms:-.56,waist:-.19,chest:-.14,bodyFat:-.19,definition:.17,
 fitness:.18,upperMuscle:-.16,legMuscle:-.04,thighs:-.15,width:-.04,length:.045,chin:.08,chinDepth:.06,
 jaw:.12,cheeks:.24,eyes:.084,brows:-.17,lids:.54,nose:-.11,noseTip:-.15,bridge:.04,
 mouth:.065,corners:.17,lips:.12,stubble:.13,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'C04-daleko.glb':'C04.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})

  const expression=face(actor)
  dress(actor)
  actor.attachments.add(expression)
  actor.sample(0)
  actor.root.name='C04_Tomasz'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
