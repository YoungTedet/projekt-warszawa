import {racing} from '../C06/racing.mjs'
import {tailor} from '../C06/fabrics.mjs'
import {equipment} from './gear.mjs'
const source={id:'D10',label:'Ala',base:'f',group:'Rower',key:'f-probadj',photo:'P04/10',
 age:29,height:166,top:'jersey',bottom:'bike',hair:'braid',shade:'#432a23',tc:'#ffffff',bc:'#ffffff',extras:'bike:road,sock:white',print:''}
export const settings={
 source:source.id,head:source.id,face:source.id,base:source.base,height:source.height,blend:0,style:'braid',
 age:.11,seed:736,hairColor:'#422920',hairLength:-.46,volume:-.45,brow:'silk',
 browWeight:.04,browArch:.07,browColor:'#4a3022',skin:'#eec5a6',iris:'#647970',irisSize:.09,stylize:.13,
 bodyFat:-.22,definition:.44,legMuscle:.47,upperMuscle:.19,glutes:.14,waist:-.09,bust:.01,width:-.08,
 length:.1,chin:.14,jaw:.1,cheeks:.23,eyes:.04,tilt:.13,lids:.32,brows:-.02,nose:.08,
 noseWidth:-.08,noseTip:.09,bridge:.22,mouth:.08,lips:.23,corners:.18,lipTint:.28,lipColor:'#b67760',
 gloss:.13,liner:.08,mascara:.08,blush:.055,blushColor:'#e28263',freckles:.18,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export async function preview(read,detail=0){
 return racing(read,detail,source,settings,(a,body)=>{
  tailor(a,body)
  return equipment(a,body)
 })
}
