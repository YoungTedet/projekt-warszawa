import {racing} from '../C06/racing.mjs'
import {tailor} from '../C06/fabrics.mjs'
import {equipment} from './gear.mjs'
const source={id:'C07',label:'Zofia',base:'f',group:'Bieganie',key:'f-probacg',photo:'P03/07',
 age:27,height:167,top:'track',bottom:'short',hair:'pony',shade:'#432a23',tc:'#ffffff',bc:'#ffffff',extras:'',print:''}
export const settings={
 source:source.id,head:source.id,face:source.id,base:source.base,height:source.height,blend:0,style:'pony',
 age:.085,seed:273,hairColor:'#271b1c',volume:.16,hairLength:-.56,brow:'silk',
 browWeight:.09,browArch:.28,browColor:'#402522',skin:'#f4d0b4',iris:'#573623',irisSize:.12,stylize:.21,
 build:-.08,waist:-.23,arms:-.17,shoulders:-.13,legs:.48,upperMuscle:.08,legMuscle:.39,bodyFat:-.29,
 fitness:.54,definition:.39,thighs:.11,calves:.19,glutes:.05,width:.12,length:-.13,chin:-.17,jaw:-.28,
 cheeks:.32,eyes:.12,tilt:.23,lids:.18,brows:.13,nose:-.11,noseWidth:.03,noseTip:-.06,bridge:-.19,
 mouth:.38,lips:.16,corners:.36,lipTint:.51,lipColor:'#b44545',gloss:.18,liner:.13,mascara:.09,
 blush:.14,blushColor:'#ed8e75',freckles:.05,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export async function preview(read,detail=0){
 return racing(read,detail,source,settings,(a,body)=>{
  tailor(a,body)
  return equipment(a,body)
 })
}
