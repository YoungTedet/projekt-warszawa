import * as T from 'three'
import {fittingDuration} from './fitting.mjs'
import {actions} from './recipe.mjs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Sample secondary animation after the mixer. All skinned primitives with
// expressions receive weight tracks, not only the first primitive of the face.
export function bake(actor,mode,mood='natural',fps=24){
 const idx=mode==='walk'?1:mode==='run'?2:0
 const duration=mode==='fitting'?fittingDuration:mode==='wave'?5.1:mode==='pose'?3:actor.clips[idx].duration
 const count=Math.ceil(duration*fps)
 const streams=[]
 const add=(node,property,kind,width)=>streams.push({node,property,kind,width,values:[]})
 for(const bone of actor.skeleton.bones){
  add(bone,'quaternion',T.QuaternionKeyframeTrack,4)
  if(bone.name==='Hips')add(bone,'position',T.VectorKeyframeTrack,3)
 }
 actor.rig.traverse(m=>{if(m.morphTargetInfluences?.length)add(m,'morphTargetInfluences',T.NumberKeyframeTrack,m.morphTargetInfluences.length)})
 const times=[]
 for(let i=0;i<=count;i++){
  const t=duration*i/count
  times.push(t);actor.sample(i===count?0:t,mode,mood)
  for(const s of streams){
   const value=s.node[s.property],v=s.values
   if(value.toArray)value.toArray(v,v.length)
   else v.push(...value)
  }
 }
 const tracks=streams.map(({node,property,kind,width,values})=>{
  if(property==='quaternion')for(let j=4;j<values.length;j+=4){
   let dot=0
   for(let k=0;k<4;k++)dot+=values[j+k]*values[j+k-4]
   if(dot<0)for(let k=0;k<4;k++)values[j+k]*=-1
  }
  const track=new kind(node.name+'.'+property,times,values)
  if(track.getValueSize()!==width||!track.validate())throw Error('Nieprawidłowa ścieżka '+node.name)
  track.optimize()
  return track
 })
 return new T.AnimationClip(mode,duration,tracks)
}
export async function exportCharacter(engine,settings,{detail=0,mood='natural',hairQuality,includeSeated=false}={}){
 const a=await engine.create(settings,{detail,hairQuality})
 try{
  const clips=actions.map(({id})=>bake(a,id,mood))
  if(includeSeated&&a.recipe.source==='A03')clips.push(bake(a,'seated',mood))
  a.sample(0,'pose',mood)
  const scene=new T.Scene();scene.add(a.root);scene.updateMatrixWorld(true)
  return await new GLTFExporter().parseAsync(scene,{binary:true,animations:clips,trs:true,onlyVisible:false})
 }finally{a.dispose()}
}
export async function verifyExport(buffer){
 const {scene,animations}=await new GLTFLoader().parseAsync(buffer,'')
 const mixer=new T.AnimationMixer(scene)
 let meshes=0
 const release=new Set()
 scene.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(m.skeleton.bones.length!==69)throw Error('Błąd szkieletu GLB')
  meshes++;release.add(m.material);release.add(m.geometry);release.add(m.skeleton)
  for(const v of Object.values(m.material))if(v?.isTexture)release.add(v)
 })
 const expected=actions.map(a=>a.id)
 if(animations.at(-1)?.name==='seated')expected.push('seated')
 if(!meshes||animations.length!==expected.length||animations.some((a,i)=>a.name!==expected[i]))throw Error('Brak części GLB')
 for(const clip of animations){
  mixer.stopAllAction();mixer.clipAction(clip).play()
  mixer.setTime(clip.duration*.38);scene.updateMatrixWorld(true)
  const box=new T.Box3().setFromObject(scene,true)
  const h=box.max.y-box.min.y
  if(!(h>(clip.name==='seated'?.76:1)&&h<2.6))throw Error('Rozmiar po imporcie GLB '+h)
 }
 mixer.stopAllAction();mixer.uncacheRoot(scene)
 for(const x of release){x.image?.close?.();x.dispose()}
 return meshes+' części · '+animations.length+' animacji · '+(buffer.byteLength/1e6).toFixed(1)+' MB'
}
