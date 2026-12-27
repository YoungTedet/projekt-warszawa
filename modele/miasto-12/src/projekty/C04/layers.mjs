import {BufferGeometry,BufferAttribute} from 'three'
import {wearCap} from './pilot.mjs'
import {fitTools} from './tools.mjs'
const active=new WeakMap(),linings=new WeakMap()
// Only retain the parts of the shirt that are visible through the V-neck
// of the work jacket. The full index is reused when the jacket comes off.
function underlay(actor,name){
 const mesh=actor.rig.getObjectByName(name)
 const g=mesh.geometry,full=g.index,p=g.attributes.position
 const keep=[]
 const exposed=i=>{
  const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
  return y>1.19&&x<.129&&z>.032
 }
 for(let i=0;i<full.count;i+=3){
  const a=full.array[i],b=full.array[i+1],c=full.array[i+2]
  if(exposed(a)||exposed(b)||exposed(c))keep.push(a,b,c)
 }
 const original=new BufferGeometry()
 const used=[...new Set(keep)],lookup=new Map(used.map((k,i)=>[k,i]))
 for(const [key,a] of Object.entries(g.attributes)){
  const attr=new BufferAttribute(new a.array.constructor(used.length*a.itemSize),a.itemSize,a.normalized)
  used.forEach((v,i)=>attr.copyAt(i,a,v))
  original.setAttribute(key,attr)
 }
 original.setIndex(keep.map(i=>lookup.get(i)))
 const whole=mesh.geometry
 function set(on){
  const target=on?original:whole
  if(mesh.geometry===target)return
  actor.diagnostics.triangles+=(target.index.count-mesh.geometry.index.count)/3
  mesh.geometry=target
 }
 set(true)
 return {set,dispose(){if(mesh.geometry===whole)original.dispose();else whole.dispose()}}
}
export function lining(actor){
 if(linings.has(actor))return linings.get(actor)
 const parts=['C04_Henley','C04_Pliszka'].map(name=>underlay(actor,name))
 actor.attachments.add({reset(){},update(){},dispose(){for(const p of parts)p.dispose();linings.delete(actor)}})
 linings.set(actor,parts)
 return parts
}
export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 const groups={cap:['C04_Czapka'],jacket:['C04_Kurtka','C04_Obszycie'],tools:['C04_Pas']}
 for(const k in groups)groups[k]=groups[k].map(n=>actor.rig.getObjectByName(n)).filter(Boolean)
 const parents=new Map(Object.values(groups).flat().map(m=>[m,m.parent]))
 const shirts=lining(actor)
 let closed=false
 function set(next={}){
  if(closed)return
  for(const [k,list] of Object.entries(groups)){
   if(typeof next[k]!=='boolean')continue
   if(k==='jacket'){for(const p of shirts)p.set(next[k]);fitTools(actor,next[k])}
   for(const m of list){
    if(!!m.parent===next[k])continue
    if(k==='cap')wearCap(actor,next[k])
    if(next[k]){parents.get(m).add(m);m.updateMatrixWorld(true)}
    else m.removeFromParent()
    actor.diagnostics.draws+=next[k]?1:-1
    actor.diagnostics.triangles+=(next[k]?1:-1)*m.geometry.index.count/3
   }
  }
 }
 function dispose(){
  if(closed)return
  set({cap:true,jacket:true,tools:true});actor.attachments.delete(lifetime)
  closed=true;active.delete(actor)
 }
 const lifetime={reset(){},update(){},dispose},api={set,dispose}
 actor.attachments.add(lifetime)
 active.set(actor,api)
 return api
}
