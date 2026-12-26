import {tailor} from './diamond.mjs'
import {bySource,createEngine} from '../../engine.mjs'

const source={id:'A06',label:'Hanna',base:'f',group:'Na mieście',age:36,photo:'P01/06',height:169,
 key:'f-probaaf',top:'knit',bottom:'ankle',tc:'#253053',bc:'#262f42',hair:'bob',shade:'#a0573c',extras:''}
export const settings={
 source:'A06',face:'A06',head:'A06',base:'f',height:169,age:.14,seed:68,blend:0,
 style:'pony',hairColor:'#a05937',roots:.26,hairLength:-.04,volume:.16,waviness:-.14,parting:.1,
 skin:'#f6d2bc',stylize:.27,iris:'#698172',irisSize:.07,pupil:.19,brow:'silk',browWeight:-.08,browDensity:-.05,brows:.12,
 browColor:'#83472a',browArch:.18,cheeks:.24,chin:-.17,chinDepth:-.12,jaw:-.31,width:-.13,length:.12,
 eyes:-.075,lids:.10,spacing:.05,tilt:.32,nose:-.09,noseWidth:-.15,noseTip:-.05,bridge:.08,
 mouth:.18,lips:.12,corners:.22,lipTint:.34,lipColor:'#a34c3b',gloss:.12,blush:.1,blushColor:'#d48d7b',
 liner:.16,linerColor:'#5a3730',linerStyle:'kitten',mascara:.08,shadow:.035,freckles:.12,highlight:.075,
 build:-.17,waist:-.28,bodyFat:-.15,shoulders:-.13,bust:-.04,legs:.19,
 earrings:'stud',topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'A06-daleko.glb':'A06.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  tailor(actor)
  actor.root.name='A06_Hanna'
  actor.sample(0,'pose','happy',.33)
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)}
}


