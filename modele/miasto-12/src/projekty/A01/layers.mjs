export function createLayers(actor){
 const groups={shades:['Lens','Frames'],jacket:['A01_Kurtka','A01_Wstawka','A01_Bawelna'],earrings:['Earrings']}
 const state={shades:false,jacket:true,earrings:true},parts=[]
 for(const [key,names] of Object.entries(groups))for(const name of names){
  const m=actor.rig.getObjectByName(name)
  if(m)parts.push({m,key,visible:m.visible})
 }
 let disposed=false
 function set(patch={}){
  if(disposed)return
  for(const key of Object.keys(state))if(typeof patch[key]==='boolean')state[key]=patch[key]
  for(const {m,key} of parts)m.visible=m.name==='A01_Bawelna'?!state[key]:state[key]
  return {...state}
 }
 set()
 return {set,dispose(){
  if(disposed)return
  disposed=true
  for(const {m,visible} of parts)m.visible=visible
 }}
}
