export function createLayers(actor){
 const owned=[]
 actor.rig.traverse(m=>{
  const slot=m.name==='Frames'||m.name==='Lens'?'glasses':m.name==='Earrings'||m.name==='Gem'?'earrings':null
  if(slot)owned.push({m,slot,visible:m.visible})
 })
 let state={glasses:true,earrings:true},disposed=false
 function set(patch={}){
  if(disposed)return
  const {glasses,earrings}={...state,...patch}
  if(typeof glasses!=='boolean'||typeof earrings!=='boolean')throw Error('Nieznany wariant dodatków Ady')
  state={glasses,earrings}
  for(const {m,slot} of owned)m.visible=state[slot]
  return {...state}
 }
 set()
 return {set,dispose(){
  if(disposed)return
  disposed=true
  for(const {m,visible} of owned)m.visible=visible
 }}
}
