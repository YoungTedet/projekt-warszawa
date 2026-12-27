import {finishBike} from './bikes.mjs'
import {finishMTB} from './mtb.mjs'
import {AnimationMixer,BufferAttribute,AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack} from 'three'
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js'

// Use the paired clips. Both are sampled from the same clock, including
// after seeking or pausing. Wheels and pedals stay local to the bicycle.
export async function mountBicycle(actor,asset,rider){
 const clip=rider.animations.find(c=>c.name==='Rower')
 const bike=asset.scene,turn=asset.animations.find(c=>c.name==='Rower')
 if(!clip||!turn||Math.abs(clip.duration-turn.duration)>.0001)throw Error('Brak zgodnej animacji roweru')
 const mixer=new AnimationMixer(actor.rig),level=actor.detail
 if(level)await MeshoptSimplifier.ready
 bike.traverse(m=>{
  if(!m.isMesh)return
  m.castShadow=true;m.receiveShadow=true
  if(!level)return
  const g=m.geometry,positions=g.attributes.position
  const rim=/koło/.test(m.name)
  const ratio=rim?[1,.5,.28,.16][level]:[1,.74,.5,.31][level]
  const target=3*Math.max(12,Math.floor(g.index.count*ratio/3))
  if(g.index.count<=target)return
  const [ix]=MeshoptSimplifier.simplify(g.index.array,positions.array,3,target,[0,.005,.012,.024][level],['Permissive'])
  if(ix.length>=36)g.setIndex(new BufferAttribute(ix,1))
 })
 const map=actor.recipe.source==='D14'?finishMTB(bike,level):finishBike(bike,level,actor.recipe.source)
 actor.rig.add(bike)
 bike.visible=false
 // Klip jazdy pomija obojczyki i kciuki. Uzupełniamy je transformacją
 // spoczynkową, żeby poprzedni gest nie odrywał dłoni od kierownicy.
 const tracks=clip.tracks.slice()
 for(const b of actor.skeleton.bones){
  if(!/^(Spine[12]?|(?:Left|Right)(?:Shoulder|Arm|ForeArm|Hand|HandThumb[123]))$/.test(b.name))continue
  const src=rider.scene.getObjectByName(b.name)
  if(!clip.tracks.some(t=>t.name===b.name+'.quaternion'))
   tracks.push(new QuaternionKeyframeTrack(b.name+'.quaternion',[0],src.quaternion.toArray()))
  if(!clip.tracks.some(t=>t.name===b.name+'.position'))
   tracks.push(new VectorKeyframeTrack(b.name+'.position',[0],src.position.toArray()))
 }
 const riding=mixer.clipAction(new AnimationClip(clip.name,clip.duration,tracks)),wheels=mixer.clipAction(turn,bike)
 let active=false,parked=false
 const origin=bike.position.clone(),orientation=bike.quaternion.clone()
 function reset(){
  if(!active)return
  mixer.stopAllAction()
  if(parked){
   bike.position.copy(origin);bike.quaternion.copy(orientation)
   parked=false
  }
  active=false;bike.visible=false
 }
 // This attachment is added before a bag, so it can also inhibit carrying
 // during a ride without deleting the user's wardrobe choice.
 const playback={
  reset,
  update(t,mode){
   if(mode==='rest'){
    active=true;bike.visible=true;parked=true
    wheels.play();mixer.setTime(0)
    bike.rotation.set(0,-2.50,1.19,'YXZ')
    bike.position.set(.597,.010,.190)
    actor.root.updateMatrixWorld(true)
    return
   }
   if(mode!=='cycle')return
   active=true;bike.visible=true
   riding.play();wheels.play()
   mixer.setTime(t%turn.duration)
   actor.root.updateMatrixWorld(true)
  },
  dispose(){
   reset();map?.dispose();mixer.uncacheRoot(bike);mixer.uncacheRoot(actor.rig)
  }
 }
 actor.attachments.add(playback)
 actor.bicycle=bike
}

