export function createLayers(actor){
 const scarf=actor.rig.getObjectByName('H08_Chustka')
 const apron=actor.rig.getObjectByName('H08_Fartuch')
 const hair=[]
 actor.rig.traverse(m=>{if(m.name.startsWith('Hair_'))hair.push(m)})
 function set({headscarf=scarf.visible,apron:pinny=apron.visible}={}){
  scarf.visible=!!headscarf;apron.visible=!!pinny
  for(const m of hair)m.visible=!scarf.visible
  return {headscarf:scarf.visible,apron:apron.visible}
 }
 return {set,dispose(){set({headscarf:true,apron:true})}}
}
