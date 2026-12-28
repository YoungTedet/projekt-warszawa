import {racing} from './racing.mjs'
import {tailor} from '../C06/fabrics.mjs'
import {equipment} from './gear.mjs'
const source={id:'C06',label:'Maks',base:'m',group:'Bieganie',key:'m-probacf',photo:'P03/06',
 age:31,height:181,top:'tank',bottom:'short',hair:'skater',shade:'#432a23',tc:'#ffffff',bc:'#ffffff',extras:'',print:''}
export const settings={
 source:source.id,head:source.id,face:source.id,base:source.base,height:source.height,blend:0,style:'skater',
 age:.22,seed:639,hairColor:'#483329',volume:-.46,beard:'goatee',stubble:.185,
 brow:'low',browWeight:-.21,browColor:'#443122',skin:'#e3c3a9',iris:'#6a674c',irisSize:.08,stylize:.10,
 build:-.19,waist:-.28,shoulders:-.04,arms:-.14,legs:.24,upperMuscle:.13,legMuscle:.36,bodyFat:-.42,
 fitness:.5,definition:.45,thighs:-.08,calves:.08,width:-.16,length:.24,chin:.23,jaw:-.08,cheeks:-.23,
 eyes:-.075,lids:.27,brows:.12,nose:.19,bridge:.24,noseWidth:-.06,noseTip:.12,corners:.09,lips:-.19,mouth:.22,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export async function preview(read,detail=0){
 return racing(read,detail,source,settings,(a,body)=>{
  tailor(a,body)
  return equipment(a,body)
 })
}
