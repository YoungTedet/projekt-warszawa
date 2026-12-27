import {legLine} from "./leg-line.mjs"
import {make} from '../B03/street.mjs'
const source={id:'B04',label:'Ola',base:'f',group:'Deska',age:23,photo:'P02/04',height:166,key:'f-probabd',
 top:'bra',bottom:'jorts',tc:'#fffcf4',bc:'#d24132',hair:'long',shade:'#ad784d',extras:'board'}
export const settings={
 source:'B04',base:'f',head:'B04',face:'B04',blend:0,height:source.height,seed:204,age:.05,
 style:'mermaid',hairColor:'#b77e45',hairLength:-.76,volume:.1,waviness:.09,parting:-.51,roots:.39,
 skin:'#e8bb98',iris:'#69523a',irisSize:.18,pupil:.18,brow:'silk',browWeight:.09,browDensity:.04,brows:.008,browColor:'#563424',
 browArch:.49,cheeks:.20,chin:-.21,chinDepth:-.16,jaw:-.41,width:-.12,length:.06,eyes:-.084,lids:-.19,spacing:.035,tilt:.43,
 nose:-.12,noseWidth:-.17,noseTip:.045,bridge:.05,mouth:-.075,lips:.52,corners:-.24,lipTint:.57,lipColor:'#973d58',gloss:.26,
 blush:.034,blushColor:'#d8756a',liner:.10,linerStyle:'kitten',linerColor:'#5a3226',mascara:.05,shadow:0,shadowColor:'#874734',
 freckles:.04,contour:.112,highlight:.11,stylize:.23,earrings:'hoop',
 build:-.19,waist:-.49,bodyFat:-.21,bust:.02,legs:.29,shoulders:-.13,fitness:.18,arms:-.21,definition:.13,hips:.12,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export const preview=(read,detail=0)=>make(read,detail,source,settings).then(legLine)
