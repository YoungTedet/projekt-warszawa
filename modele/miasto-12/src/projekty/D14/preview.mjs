import {bySource,createEngine} from '../../engine.mjs'
import {fitGear} from './gear.mjs'
import {dress} from './kit.mjs'

const source={id:'D14',label:'Rysiek',group:'Rower',base:'m',key:'m-probadn',age:38,height:181,
 photo:'P04/14',top:'tee',bottom:'shorts',hair:'short',shade:'#482e21',tc:'#d6d5d3',bc:'#57819b',
 extras:'helmet:blue,moustache,bike:mtb,ink,sock:white',print:'DĘTKA'}

export const settings={
 source:'D14',base:'m',head:'D14',face:'D14',blend:0,seed:41,height:181,age:.43,
 style:'crew',volume:-.25,hairColor:'#483226',beard:'none',brow:'low',browWeight:-.24,browColor:'#503427',glasses:'none',
 skin:'#ffe8d1',iris:'#6e7548',stylize:.28,build:-.06,shoulders:-.08,legs:.22,arms:-.14,
 waist:-.20,bodyFat:-.15,definition:.22,fitness:.38,upperMuscle:.12,legMuscle:.39,calves:.21,thighs:.13,
 width:-.21,length:.19,chin:.1,jaw:-.17,cheeks:.13,eyes:-.12,brows:.12,lids:.08,
 nose:.13,noseTip:.09,bridge:.17,mouth:.28,corners:.34,lips:-.16,stubble:.29,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
function laughter(actor){
 const faces=[],seen=new Set(),moustache=actor.rig.getObjectByName('D14_Was')
 actor.rig.traverse(m=>{
  const d=m.morphTargetDictionary,w=m.morphTargetInfluences
  if(d?.mouthSmile===undefined||d.jawOpen===undefined||seen.has(w))return
  seen.add(w);faces.push({d,w})
 })
 actor.attachments.add({
  reset(){moustache.morphTargetInfluences[0]=0},
  update(){
   let smile=0
   for(const {d,w} of faces){
    const r=Math.max(0,Math.min(1,(w[d.mouthSmile]-.22)/.43))
    const joy=r*r*(3-2*r)
    smile=Math.min(1,w[d.mouthSmile]+.32*joy)
    w[d.mouthSmile]=smile
    w[d.jawOpen]=Math.max(w[d.jawOpen],.22*joy)
    w[d.mouthUpperUp]=Math.max(w[d.mouthUpperUp],.17*joy)
    w[d.mouthStretch]=Math.max(w[d.mouthStretch],.07*joy)
    for(const side of ['Left','Right']){
     const eye=d['eyeBlink'+side],cheek=d['eyeSquint'+side]
     w[eye]+=.17*joy*(1-w[eye])
     w[cheek]=Math.max(w[cheek],.74*joy*(1-w[eye]))
    }
   }
   moustache.morphTargetInfluences[0]=smile
  }
 })
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'D14-daleko.glb':'D14.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  dress(actor)
  fitGear(actor)
  laughter(actor)
  actor.sample(0)
  actor.root.name='D14_Rysiek'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
