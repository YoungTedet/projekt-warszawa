import {designs,loadDesign} from './designs.mjs'
import {createEngine,presets,tops,bottoms,modular} from './engine.mjs'
import {closetItems,collectPieces,originalSlot,originalOutfit} from './closet-catalog.mjs'

const basic=Array.from([...tops,...bottoms],part=>{
 const slot=tops.includes(part)?'top':'bottom'
 return {source:'basic',id:'basic-'+part.id,label:part.label,cut:part.id,slot,levels:[0,1,2,3],
  closure:part.id==='overshirt'?'buttons':['varsity','track','cycling'].includes(part.id)?'zip':undefined}
})
export const pieces=[...closetItems,...basic]
export const models=[...designs,...presets.map(p=>({id:p.recipe.source,name:p.label,text:'Kreator postaci',baseRecipe:p.recipe}))]
export function loadModel(c,read,level=0){
 if(!c.baseRecipe)return loadDesign(c,read,level)
 return standalone(c.baseRecipe,read,level)
}
async function standalone(recipe,read,detail){
 const library=createEngine({load:read,limit:0})
 try{
  const actor=await library.create(recipe,{detail}),release=actor.dispose
  actor.dispose=()=>{release();library.dispose()}
  return actor
 }catch(err){library.dispose();throw err}
}
export const basicActor=(item,read,level)=>standalone({...modular(presets[0].recipe),[item.slot]:item.cut,[item.slot+'Color']:[...tops,...bottoms].find(c=>c.id===item.cut).color},read,level)
export function sourceParts(a,item){
 if(item.source!=='basic')return collectPieces(a,item)
 const list=[]
 a.rig.traverseVisible(m=>{if(m.isSkinnedMesh&&m.material.name!=='Cera'&&m.name.startsWith(item.slot==='top'?'Top_':'Bottom_'))list.push(m)})
 return list
}
export function garmentSlot(a,m){
 if(!a.recipe.source){
  if(m.material?.name==='Cera')return null
  return ({Top:'top',Bottom:'bottom',Shoes:'shoes',Socks:'socks',Frames:'glasses',Lens:'glasses',Earrings:'earrings'})[m.name.split('_')[0]]||null
 }
 return originalSlot(a,m)
}
export function defaultsFor(a){
 const r=a.recipe??a
 return r.source?originalOutfit(r.source):{top:'basic-'+r.top,bottom:'basic-'+r.bottom}
}

