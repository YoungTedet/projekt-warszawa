import {bySource,createEngine} from '../../engine.mjs'
import {dress} from './kit.mjs'
import {headwear} from './cap.mjs'

const source={id:'A12',label:'Grzesiek',group:'Skate',base:'m',key:'m-probal',age:24,height:177,
 photo:'P01/12',top:'sweatshirt',bottom:'baggy',hair:'short',shade:'#36251f',tc:'#cb3533',bc:'#566291',
 extras:'moustache,cap',print:'Trzepak Crew'}

export const settings={
 source:'A12',base:'m',head:'A12',face:'A12',blend:0,seed:123,height:177,age:.28,
 style:'curls',volume:-.62,hairColor:'#362620',beard:'none',brow:'low',browWeight:.16,browColor:'#34241f',glasses:'none',
 skin:'#fceedf',iris:'#584833',stylize:.05,build:-.16,shoulders:-.08,legs:.19,arms:-.14,
 waist:-.24,bodyFat:-.16,definition:.12,fitness:.18,upperMuscle:-.09,legMuscle:-.04,thighs:-.08,
 width:-.15,length:.46,chin:.33,chinDepth:.24,jaw:.34,cheeks:-.07,eyes:-.21,brows:-.26,lids:.39,tilt:-.065,
 nose:.19,noseWidth:.18,noseTip:.06,bridge:.34,mouth:.15,corners:-.035,lips:-.13,stubble:.53,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
// Neutralize the baked flush without losing skin detail or lip color.
function complexion(actor){
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh||!['Cera','Rysy'].includes(m.material.name))return
  const {color:c,position:p}=m.geometry.attributes
  if(!c)return
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
   if(y<1.46||y>1.59||z<.066||x>.09)continue
   const t=Math.exp(-(((x-.041)/.027)**2+((y-1.519)/.026)**2))
   c.setXYZ(i,c.getX(i)*(1-.18*t),Math.min(1,c.getY(i)*(1+.14*t)),Math.min(1,c.getZ(i)*(1+.09*t)))
  }
 })
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'A12-daleko.glb':'A12.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  complexion(actor)
  dress(actor)
  headwear(actor)
  actor.sample(0)
  actor.root.name='A12_Grzesiek'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
