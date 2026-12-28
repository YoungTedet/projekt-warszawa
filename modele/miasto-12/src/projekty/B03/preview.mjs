import {make} from './street.mjs'
const source={id:'B03',label:'Ulka',base:'f',group:'Deska',age:24,photo:'P02/03',height:170,key:'f-probabc',
 top:'bra',bottom:'jorts',tc:'#211d25',bc:'#24272c',hair:'tail',shade:'#bc935d',extras:'board',print:'BULA'}
export const settings={
 source:'B03',base:'f',head:'B03',face:'B03',blend:0,height:source.height,seed:203,age:.04,
 style:'pony',hairColor:'#ddbc81',roots:.33,hairLength:-.25,volume:-.4,waviness:.27,parting:.2,
 skin:'#f6d7bf',iris:'#6e837c',irisSize:.084,pupil:.19,brow:'silk',browWeight:-.10,browDensity:-.08,brows:-.11,browColor:'#96673e',browArch:.11,
 cheeks:.29,chin:-.28,chinDepth:-.13,jaw:-.32,width:.10,length:-.116,eyes:-.09,lids:-.21,spacing:.10,tilt:.28,
 nose:-.24,noseWidth:-.09,noseTip:.15,bridge:-.17,mouth:.29,lips:.12,corners:.23,lipTint:.12,lipColor:'#a96a5e',gloss:.056,
 blush:.093,blushColor:'#d37558',liner:.035,mascara:0,shadow:.0,freckles:.26,contour:.04,highlight:.075,stylize:.25,
 build:-.19,waist:-.28,bodyFat:-.19,bust:-.14,legs:.34,fitness:.43,upperMuscle:.13,arms:-.04,definition:.34,legMuscle:.25,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export const preview=(read,detail=0)=>make(read,detail,source,settings).then(finish)
import {finish} from './finish.mjs'
