import {clothes} from './clothes.mjs'
import {portrait} from './portrait.mjs'
import {racing} from '../C06/racing.mjs'
const source={id:'A02',label:'Kinga',base:'f',group:'Na mieście',age:29,height:169,photo:'P01/02',
 key:'f-probaab',top:'sweatshirt',bottom:'wide',tc:'#372321',bc:'#302227',hair:'long',shade:'#b59364',extras:''}
export const settings={
 source:'A02',head:'A02',face:'A02',base:'f',height:169,age:.094,blend:0,seed:201,
 style:'cascade',volume:.055,hairLength:-.098,parting:.058,waviness:.16,roots:.81,hairColor:'#bd9c72',
 brow:'silk',browWeight:-.14,browDensity:.14,brows:.12,browArch:.28,browColor:'#69412f',
 skin:'#f6d5bd',iris:'#6e8274',irisSize:.08,pupil:.19,stylize:.093,freckles:.063,
 width:-.13,length:.16,chin:.042,chinDepth:-.05,jaw:-.31,cheeks:.25,eyes:.046,lids:-.08,tilt:.25,
 nose:.026,noseWidth:-.22,noseTip:-.06,bridge:.08,mouth:.22,lips:.26,corners:.22,
 lipTint:.38,lipColor:'#a85855',gloss:.22,liner:.27,linerStyle:'kitten',linerColor:'#5c3830',
 mascara:.18,shadow:.09,blush:.11,blushColor:'#dc8973',highlight:.11,contour:.084,
 build:-.17,bust:-.05,bodyFat:-.15,waist:-.32,legs:.24,shoulders:-.13,arms:-.14,thighs:-.08,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export async function preview(read,detail=0){
 return racing(read,detail,source,settings,(a,body)=>{
  const {sweater,fit}=clothes(a,body)
  const {hairFit,...extras}=portrait(a)
  return {groups:{sweater,...extras},fit(state){fit(state);hairFit(state.headphones)}}
 })
}
