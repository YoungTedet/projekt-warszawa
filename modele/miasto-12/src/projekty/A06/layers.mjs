export function createLayers(actor){
 const state={pattern:true,necklace:true,fringe:true}
 return {set(delta={}){
  for(const key in state)if(typeof delta[key]==='boolean')state[key]=delta[key]
  actor.rig.traverse(m=>{
   if(m.name==='A06_Grzywka')m.visible=state.fringe
   if(m.name==='A06_Lancuszek')m.visible=state.necklace
   if(m.name==='Krój_•_knit'&&m.userData.dyes)m.material.map=m.userData.dyes[+state.pattern]
  })
  return {...state}
 },dispose(){}}
}

