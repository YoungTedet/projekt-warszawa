import {bySource,createEngine} from '../../engine.mjs'
import {dress} from './clothes.mjs'
import {face} from './face.mjs'

const source={id:'C02',label:'Dominik',group:'Miasto',base:'m',key:'m-probacb',age:38,height:182,
 photo:'P03/02',top:'leather',bottom:'jeans',hair:'short',shade:'#261c19',tc:'#372b25',bc:'#414952',
 extras:'',print:''}
export const settings={
 source:'C02',base:'m',head:'C02',face:'C02',blend:0,seed:332,height:182,age:.16,
 style:'curls',volume:-.23,hairColor:'#33211b',beard:'none',brow:'silk',browArch:.025,browWeight:.64,
 browDensity:.14,browColor:'#412d26',glasses:'none',skin:'#e7cebe',iris:'#55392c',irisSize:.22,pupil:.24,
 stylize:.014,build:-.135,shoulders:-.13,legs:.07,arms:-.36,waist:-.17,chest:-.09,bodyFat:-.09,
 definition:.24,fitness:.22,upperMuscle:-.05,legMuscle:.05,thighs:-.08,width:-.155,length:-.045,
 chin:-.11,chinDepth:.11,jaw:.15,cheeks:.22,eyes:.084,brows:.042,lids:.25,tilt:.21,
 nose:-.16,noseWidth:-.1,noseTip:-.035,bridge:.14,mouth:.43,corners:.14,lips:-.66,stubble:0,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'C02-daleko.glb':'C02.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})

  face(actor)
  dress(actor)
  actor.sample(0)
  actor.root.name='C02_Dominik'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
