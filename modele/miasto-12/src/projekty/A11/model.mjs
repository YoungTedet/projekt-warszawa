import {bySource,createEngine} from '../../engine.mjs'
import {pivot} from '../../sculpt.mjs'
import {bell,smooth} from '../D15/cloth.mjs'
const uses=new Map()

// Each photo rig carries its own head, armature and proportions. A fresh
// engine owns the instance; switching layers does not clone the skeleton.
export async function make(source,settings,load,detail,dress){
 const id=source.id,model=await load(id+(detail?'-daleko.glb':'.glb'))
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(id))bySource.set(id,source)
 uses.set(id,1+(uses.get(id)||0))
 let actor
 try{
  actor=await engine.create(settings,{detail})
  const parts={},old=[]
  actor.rig.traverse(m=>{
   if(!m.isSkinnedMesh)return
   if(m.name.startsWith('Akcesoria'))old.push(m)
   else parts[m.material.name]=m
  })
  for(const m of old){
   m.removeFromParent();m.geometry.dispose();m.material.dispose()
   actor.diagnostics.draws--;actor.diagnostics.triangles-=m.geometry.index.count/3
  }
  const eye=pivot(actor.skeleton,'LeftEye')
  const {position:p,color:c}=parts.Cera.geometry.attributes
  if(c)for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i))*1000,y=(p.getY(i)-eye.y)*1000,z=(p.getZ(i)-eye.z)*1000
   const light=(id==='B11'?.28:id==='C05'?.49:.54)*bell((x-eye.x*1000)/23)*bell((y+1)/18)*smooth((z+46)/42)
   for(let j=0;j<3;j++){
    const t=c.getComponent(i,j)
    c.setComponent(i,j,t+(1-t)*light)
   }
  }
  if(parts['Rzęsy']){
   const m=parts['Rzęsy'];m.material.transparent=true;m.material.opacity=id==='C05'?.26:.48
   m.material.depthWrite=false;m.castShadow=false
  }
  if(parts['Zęby'])parts['Zęby'].material.color.set('#ccbdac')
  dress(actor,parts,eye)
  actor.sample(0,'pose')
  actor.root.name=id+'_'+source.label
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){actor?.dispose();engine.dispose();throw error}
 finally{
  const left=uses.get(id)-1
  if(left)uses.set(id,left)
  else {uses.delete(id);if(bySource.get(id)===source)bySource.delete(id)}
 }
}
