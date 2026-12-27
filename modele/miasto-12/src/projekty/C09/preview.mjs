import {legLine} from "../B04/leg-line.mjs"
import {make} from '../B03/street.mjs'
const source={id:'C09',label:'Majka',base:'f',group:'Sport',age:24,photo:'P03/09',height:172,key:'f-probaci',
 top:'croptank',bottom:'baggy',tc:'#23202a',bc:'#363942',hair:'bun',shade:'#69513b',extras:'earrings',print:'SLALOM'}
export const settings={
 source:'C09',base:'f',head:'C09',face:'C09',blend:0,height:source.height,seed:309,age:.06,
 style:'chignon',hairColor:'#73543e',hairLength:-.16,volume:-.56,waviness:-.57,parting:.10,roots:.22,
 skin:'#f4d0b8',iris:'#66869a',irisSize:.07,pupil:.18,brow:'silk',browWeight:.035,browDensity:.11,brows:.07,browColor:'#553b30',
 browArch:.25,cheeks:.18,chin:-.18,chinDepth:-.37,jaw:-.24,width:-.21,length:.10,eyes:.003,lids:-.13,spacing:.14,tilt:.49,
 nose:-.18,noseWidth:-.25,noseTip:.12,bridge:-.04,mouth:.16,lips:.18,corners:.14,lipTint:.19,lipColor:'#ac5c5b',gloss:.21,
 blush:.11,blushColor:'#d07b68',liner:.14,linerStyle:'tight',linerColor:'#452722',mascara:.093,shadow:.079,shadowColor:'#8a6056',
 freckles:.046,contour:.16,highlight:.115,stylize:.23,earrings:'hoop',
 build:-.18,waist:-.5,bodyFat:-.4,bust:-.04,legs:.32,shoulders:-.05,fitness:.65,arms:.12,definition:.53,upperMuscle:.4,legMuscle:.41,hips:.07,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export const preview=(read,detail=0)=>make(read,detail,source,settings).then(legLine).then(finish)
import {finish} from '../B03/finish.mjs'
