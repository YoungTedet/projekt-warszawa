export function createLayers(actor){
 const garment=[],scarf=[],hair=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(m.material.name==='Kamizelka'||m.name.startsWith('Pasmanteria_i_zapięcia'))garment.push(m)
  if(m.name.startsWith('Twarz_i_nakrycie'))scarf.push(m)
  if(m.name==='Pasma'){
   const p=m.geometry.attributes.position,uncovered=p.clone()
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const back=Math.max(0,Math.min(1,(.116-z)/.1)),high=Math.max(0,Math.min(1,(y-1.42)/.121))
    const fluff=high*.0028*Math.sin(136*x+246*z)
    const fringe=Math.max(0,Math.min(1,(z-.047)/.069))
    const tuft=fringe*high*Math.max(0,Math.min(1,(1.62-y)/.033))
    uncovered.setXYZ(i,x*(1+.29*high+.094*back-.22*tuft),y+.021*high+fluff-.014*tuft,z-.027*back+fluff+.041*high*fringe-.038*tuft)
   }
   hair.push({geometry:m.geometry,p,uncovered})
  }
 })
 let dressed=true,covered=true
 function set({vest=dressed,headscarf=covered}={}){
  for(const m of garment)m.visible=!!vest
  for(const m of scarf)m.visible=!!headscarf
  if(covered!==!!headscarf)for(const {geometry,p,uncovered} of hair){
   geometry.setAttribute('position',headscarf?p:uncovered)
   geometry.computeVertexNormals();geometry.computeBoundingSphere()
  }
  dressed=!!vest;covered=!!headscarf
 }
 return {set,dispose(){set({vest:true,headscarf:true})}}
}
