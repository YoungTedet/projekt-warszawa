import {modelDetail} from './quality.mjs'
export * from './quality.mjs'
import {lodReady,reduceActor} from './lod.mjs'
import {garmentField} from './ease.mjs'
import {createSeatPose} from './seated.mjs'
import {hairClearance} from './hair-clearance.mjs'
import {fitTrack} from './track.mjs'
import {crest} from './crest.mjs'
import {trousers} from './trousers.mjs'
import {sneakers} from './sneakers.mjs'
import {drape} from './drape.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {castKeys,attachSourceHair} from './attach-source-hair.mjs'
import {recipe,actions,bySource} from './recipe.mjs'
import {shape,faceField,pivot} from './sculpt.mjs'
import {physique,fitJoints,fitClips} from './body.mjs'
import {headPath,graft} from './heads.mjs'
import {beard,jewels} from './adornments.mjs'
import {templeLocks} from './framing.mjs'
import {smile} from './smile.mjs'
import {tailorCoat} from './coat.mjs'
import {tailorRadek} from './radek.mjs'
import {kerchief,readingFrames} from './kerchief.mjs'
import {fitEyes} from './eyes.mjs'
import {applyMakeup} from './makeup.mjs'
import {tailor} from './tailoring.mjs'
import {dressFabric} from './fabric.mjs'
import {applyPrint} from './print-layer.mjs'
export {makeupLooks,normalizeMakeup} from './cosmetics.mjs'
export {outfits,trybuna,fabrics,legCuts,placements,printsList,normalizeCut,normalizePattern,changePiece} from './collection.mjs'
import {finish} from './portrait-finish.mjs'
import {portraitLight} from './textiles.mjs'
import {styleBrows} from './brows.mjs'
import {createPerformance} from './performance.mjs'
import {createHair} from './hair.mjs'
import {moveTips} from './hair-motion.mjs'
import {resolveHairQuality} from './hair-quality.mjs'
export {hairQualities,resolveHairQuality} from './hair-quality.mjs'
import {stubble,eyewear,patina,browShape} from './details.mjs'
export * from './recipe.mjs'
function release(root,textures=false){
 const all=new Set()
 root.traverse(m=>{
  if(!m.isMesh)return
  all.add(m.geometry);all.add(m.material)
  if(m.skeleton)all.add(m.skeleton)
  if(textures)for(const obj of Object.values(m.material))if(obj?.isTexture)all.add(obj)
 })
 for(const x of all){
  if(x.isTexture)x.image?.close?.()
  x.dispose()
 }
}
// Draw the face and the upper neck only. The undersuit supplies everything
// below it, including fingers and feet, in the same bind space.
function trimBody(geometry,cut){
 const a=geometry.attributes.position,ix=geometry.index.array,kept=[]
 for(let i=0;i<ix.length;i+=3){
  if(Math.max(a.getY(ix[i]),a.getY(ix[i+1]),a.getY(ix[i+2]))>=cut)kept.push(ix[i],ix[i+1],ix[i+2])
 }
 geometry.setIndex(kept)
}
function movement(clips){
 const idle=clips[0],walk=clips.find(c=>c.name==='Spacer')||clips[1]
 let run=clips.find(c=>c.name==='Bieg')
 if(!run){
  // The cycling clip belongs to a different rig attachment, never use it on foot.
  run=walk.clone();run.name='Szybki marsz'
  for(const t of run.tracks)t.scale(.67)
  run.resetDuration()
 }
 return [idle,walk,run]
}
const eyeOrigin=sk=>pivot(sk,'LeftEye').lerp(pivot(sk,'RightEye'),.5)
const actionIDs=new Set(actions.map(x=>x.id))
const hairFields=new Set(['style','hairColor','volume','hairLength','parting','waviness','roots','hairSeed'])
function releaseHair(mesh){
 // The actor still owns the skeleton. The material tracks shared texture users.
 mesh.geometry.dispose()
 mesh.material.dispose()
}
// A library owns the textures. Each actor has its own skinned geometry, joints,
// actions and materials. Keep source assets pinned while a character uses them.
export function createEngine({baseURL='./',load,limit=12,hairQuality='auto'}={}){
 const store=new Map(),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const source=load||(path=>loader.loadAsync(baseURL.replace(/\/?$/,'/')+path))
 let closed=false
 function sweep(){
  for(const [key,e] of store){
   if(!closed&&store.size<=limit)break
   if(e.value&&!e.refs){release(e.value.scene,true);store.delete(key)}
  }
 }
 function acquire(path){
  let e=store.get(path)
  if(!e){
   e={refs:0}
   e.promise=Promise.resolve().then(()=>source(path)).then(v=>e.value=v,err=>{store.delete(path);throw err})
  }
  store.delete(path);store.set(path,e);e.refs++
  return e
 }
 async function create(settings={},opts={}){
  if(closed)throw Error('Zamknięta biblioteka')
  // Assemble and dress the distant rig before reducing its triangles.
  const level=modelDetail(opts.detail)
  if(level>1){
   await lodReady
   if(closed||opts.signal?.aborted)throw new DOMException('Anulowano','AbortError')
  }
  const r=recipe(settings),detail=level?1:0,suffix=(detail?'-low':'')+'.glb'
  const photo=bySource.get(r.source),underwear=opts.underwear===true
  if(underwear&&!photo)throw Error('Podgląd bielizny jest dostępny dla postaci ze zdjęć')
  const separates=!photo&&opts.separates===true
  const keys=photo&&castKeys(photo)
  const paths=['rigs/'+(keys?.main||r.base)+suffix]
  if(underwear)paths.push('wardrobe/'+photo.key.replace('-photo','-body')+suffix)
  else if(!photo&&!separates)for(const cut of [r.top,r.bottom])paths.push('wardrobe/'+r.base+'-'+cut+suffix)
  const donorPath=!photo&&headPath(r.head)+suffix!==paths[0]
  if(donorPath)paths.push(headPath(r.head)+suffix)
  // Keep the body slot stable. Only the original hairstyle of A03 needs
  // a separate cache entry, shared by dressed and underwear variants.
  const sourceHair=keys?.hair&&r.style==='source'
  if(sourceHair)paths.push('rigs/'+keys.hair+suffix)
  const list=paths.map(acquire)
  let disposed=false
  const root=new T.Group();root.name='Osoba';root.userData.character=r
  function remove(){
   if(disposed)return
   disposed=true;root.removeFromParent()
   release(root)
   for(const e of list)e.refs--
   sweep()
  }
  try{
   const values=await Promise.allSettled(list.map(e=>e.promise))
   for(const x of values)if(x.status==='rejected')throw x.reason
   if(closed||opts.signal?.aborted)throw new DOMException('Anulowano','AbortError')
   const [main,upper,lower]=values.map(x=>x.value),donor=donorPath?values.at(-1).value:null
   const rig=clone(main.scene)
   if(sourceHair)attachSourceHair(rig,values.at(-1).value.scene)
   root.add(rig)
   let sk
   const discard=[]
   rig.traverse(m=>{
    if(!m.isSkinnedMesh)return
    const name=m.material.name
    if(name==='Cera')sk=m.skeleton
    const headgear=m.name.startsWith('Twarz_i_nakrycie')
    const keepHair=name==='Włosy'||headgear
    if(r.source==='H02'&&(headgear||name==='bc935d'||name==='adacaa'))discard.push(m)
    else if(r.source==='D16'&&name==='Zarost')discard.push(m)
    else if(underwear&&!m.morphTargetDictionary&&!keepHair)discard.push(m)
    else if(photo&&r.style!=='source'&&keepHair&&name!=='Zarost')discard.push(m)
    else if(photo&&r.beard!=='none'&&name==='Zarost')discard.push(m)
   })
   for(const m of discard)m.removeFromParent()
   if(!sk)throw Error('Brak szkieletu bazowego')
   const align=donor?graft(rig,donor,sk,eyeOrigin(sk)):null
   let skin,trackEyes
   const parts=[]
   rig.traverse(m=>{
    if(!m.isSkinnedMesh)return
    m.geometry=m.geometry.clone()
    m.material=m.material.clone()
    m.skeleton=sk
    if(m.material.name==='Cera')skin=m
    parts.push(m)
   })
   if(!skin||sk.bones.length!==69)throw Error('Niezgodna baza postaci')
   const origin=eyeOrigin(sk),body=physique(r,sk,separates),face=faceField(r,origin)
   const garment=underwear?body:garmentField(r,sk,body)
   // Cztery głowy mają już ciemną teksturę. Suwak karnacji ma pracować
   // w porównywalnym zakresie na wszystkich głowach.
   const warm=!photo&&['D03','B07','B11','D07'].includes(r.head)
   const complexion=new T.Color(r.skin)
   if(warm)complexion.multiply(new T.Color(4.76,6.45,7.9))
   if(r.source==='H02'&&!underwear)tailorCoat({parts,origin,r,sk,detail})
   if(r.source==='D16')tailorRadek({rig,parts,sk,r,detail,origin,underwear})
   const diagnostics={minDet:1,maxMove:0,triangles:0,draws:0,detail:level}
   function change(geo,fn){
    const v=shape(geo,fn)
    diagnostics.minDet=Math.min(diagnostics.minDet,v.minDet)
    diagnostics.maxMove=Math.max(diagnostics.maxMove,v.maxMove)
   }
   for(const m of parts){
    const arch=r.source==='D16'&&m.material.name==='Zęby'
    if(arch)smile(m,origin,detail)
    const mat=m.material,name=mat.name,geo=m.geometry
    if(align&&m.parent.name==='Face')shape(geo,align)
    if(underwear&&name==='Cera')trimBody(geo,pivot(sk,'Neck').y+.006)
    if(photo){
     if(name.startsWith('Góra •'))mat.color.multiply(new T.Color(r.topColor))
     if(/^(Dół|Spódnica) •/.test(name))mat.color.multiply(new T.Color(r.bottomColor))
     if((name==='Włosy'||name==='Zarost')&&r.hairColor!==photo.shade){
      const base=new T.Color(photo.shade).addScalar(.035)
      const tint=new T.Color(r.hairColor).addScalar(.035)
      for(const c of ['r','g','b'])mat.color[c]*=tint[c]/base[c]
     }
    }
    change(geo,photo&&/^(Krój_|Akcesoria_|Podwinięcia_|Przeszycia_|Stójka|Guziki_)/.test(m.name)?garment:body)
    if(name==='Brwi')browShape(geo,origin,r)
    if(name==='Cera'||name==='Rysy'){
     if(r.stubble>0)stubble(geo,origin,r)
     if(r.age>0)patina(geo,origin,r)
     mat.vertexColors=!!geo.attributes.color
    }
    if(['Cera','Rysy','Tęczówki','Język','Zęby','Usta','Brwi','Rzęsy'].includes(name))change(geo,face)
    if(name==='Cera'||name==='Rysy'){
     mat.color.multiply(complexion).multiplyScalar(1.09)
     mat.roughness=.72
     if(mat.normalScale)mat.normalScale.multiplyScalar(1-.59*r.stylize)

    }else if(name==='Usta')mat.color.multiply(new T.Color(r.skin)).multiplyScalar(1.22)
    else if(name==='Brwi')mat.color.set(r.browColor).lerp(new T.Color('#392622'),.52).multiplyScalar(1-.48*r.browWeight)
    else if(name==='Tęczówki')trackEyes=fitEyes(m,r)
    else if(['Buty','Skóra • mleczna biel','Nosek • zamsz leśny','Wypustka'].includes(name)){
     mat.color.multiply(new T.Color(r.shoes))
    }
    if(photo&&!arch)finish(m,origin,r)
    if(r.source==='A03'&&name==='Włosy'&&r.style==='source')templeLocks(m,origin,sk,detail)
   }
   if(r.source==='H02'){
    if(r.style==='source')kerchief(rig,sk,origin,r,detail)
    if(r.glasses==='round')readingFrames(rig,sk,origin,r,detail)
   }
   styleBrows(parts.find(m=>m.material.name==='Brwi'),skin,origin,r,detail)
   const bases=sk.bones.map(b=>b.name)
   const layers=underwear?[[upper,'Body']]:photo||separates?[]:[[upper,'Top',r.topColor],[lower,'Bottom',r.bottomColor]]
   for(const [asset,type,tint]of layers){
    let idx=0
    asset.scene.traverse(m=>{
     if(!m.isSkinnedMesh)return
     if(!m.skeleton.bones.every((b,i)=>b.name===bases[i]))throw Error('Niezgodny układ kości')
     const mat=m.material.name==='Cera'?skin.material.clone():m.material.clone()
     if(mat.name==='Cera')mat.vertexColors=!!m.geometry.attributes.color
     if(mat.name==='Tkanina')mat.color.set(tint)
     // Dyed trims follow the chosen textile, including light colourways.
     // Keep the contrasting taped hems and piping on the ringer tee.
     if(type==='Top'&&['Ściągacz','Podszycie','Szew'].includes(mat.name)){
      const shade=mat.name==='Podszycie'?.51:mat.name==='Szew'?.65:r.top==='street'?.96:.74
      mat.color.set(tint).multiplyScalar(shade)
     }
     const mesh=new T.SkinnedMesh(m.geometry.clone(),mat);mesh.name=type+'_'+idx++
     mesh.bind(sk,new T.Matrix4());rig.add(mesh)
     change(mesh.geometry,mat.name==='Cera'?body:garment)
     if(mat.name==='Cera')change(mesh.geometry,face)
    })
    if(!idx)throw Error('Brak części '+type)
   }
   // Paint only after cloning the untinted skin for the arms and legs.
   for(const m of parts)applyMakeup(m,origin,r,detail)
   const outfit={rig,sk,r,detail,origin,underwear}
   let updateDenim,updateJacket
   if(r.source==='A03'&&!underwear){
    updateJacket=fitTrack(outfit)
    updateDenim=trousers(outfit)
    dressFabric(outfit);sneakers(outfit);crest(outfit)
   }
   if(r.source==='A03')hairClearance(outfit)
   if(!separates&&(!photo||underwear)){
    tailor(outfit)
    if(!underwear){
     drape(outfit);updateDenim=trousers(outfit);dressFabric(outfit)
     applyPrint(outfit)
    }
   }
   function generateHair(spec,quality){
    const h=createHair({hairQuality:quality,coat:!underwear&&spec.top==='varsity'&&spec.source==='H02',
     base:spec.base,style:spec.style,color:spec.hairColor,seed:spec.hairSeed,volume:spec.volume,
     hairLength:spec.hairLength,parting:spec.parting,waviness:spec.waviness,roots:spec.roots,
     detail,skin:skin.geometry,skeleton:sk})
    try{
     shape(h.geometry,body)
     h.frustumCulled=false
     if(photo)portraitLight(h.material)
     return h
    }catch(error){releaseHair(h);throw error}
   }
   let haircut
   if(r.style!=='none'&&r.style!=='source'){
    haircut=generateHair(r,level>1?'low':opts.hairQuality??hairQuality)
    rig.add(haircut)
    diagnostics.hairQuality=haircut.userData.hairQuality
    diagnostics.hairTriangles=haircut.geometry.index.count/3
   }
   if(r.glasses!=='none'&&!(r.source==='H02'&&r.glasses==='round'))rig.add(eyewear(r,origin,sk,detail))
   if(r.earrings!=='none')rig.add(jewels(r,skin,origin,sk,detail))
   if(r.beard!=='none'){const facial=beard(r,skin,origin);if(facial)rig.add(facial)}
   if(level>1){
    reduceActor(rig,level,r.source)
    if(haircut)diagnostics.hairTriangles=haircut.parent?haircut.geometry.index.count/3:0
   }
   fitJoints(sk,body)
   // Powiększenie całego układu, z osprzętem, włosami i gałkami oczu.
   const head=sk.bones.find(b=>b.name==='Head')
   const enlargement=1+.088*r.stylize
   head.scale.setScalar(enlargement)
   rig.traverse(m=>{
    if(!m.isMesh)return
    m.frustumCulled=false;m.castShadow=!m.material.transparent;m.receiveShadow=true
    diagnostics.triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3;diagnostics.draws++
    if(photo&&m!==haircut)portraitLight(m.material)
    if(m!==haircut&&m.material.map)m.material.map.anisotropy=4
   })
   const scalp=pivot(sk,'HeadTop_End').y,baseY=pivot(sk,'Head').y
   const scale=(r.height/100)/(baseY+(scalp-baseY)*enlargement)
   rig.scale.setScalar(scale)
   // Room for the upper arm depends on the torso, not the initial model's sleeves.
   const clearance=separates?.223+.074*Math.max(0,r.build,r.hips,r.arms,r.waist)+.018*Math.max(0,-r.shoulders):null
   const mixer=new T.AnimationMixer(rig),performance=createPerformance(rig,r.seed,r.source,r.lids,trackEyes,clearance),clips=fitClips(movement(main.animations),sk,body,rig)
   const seat=r.source==='A03'?createSeatPose(sk):null
   let current=null,lastMode='pose',clock=0
   const attachments=new Set()
   function sample(t=0,mode='pose',emotion='natural',intensity=1,gaze=null){
    if(disposed)return
    if(!Number.isFinite(t))throw Error('Niewłaściwy czas')
    const seated=mode==='seated'&&seat
    const resting=mode==='rest'&&actor.bicycle&&['D09','D10'].includes(r.source)
    const cycling=mode==='cycle'&&actor.bicycle
    if(!actionIDs.has(mode)&&!seated&&!cycling&&!resting)throw Error('Nieznany ruch')
    if(attachments.size)for(const entry of [...attachments].reverse())entry.reset()
    seat?.reset();performance.reset()
    const clip=clips[mode==='walk'?1:mode==='run'?2:0]
    if(clip!==current){mixer.stopAllAction();mixer.clipAction(clip).play();current=clip}
    mixer.setTime(seated||resting||cycling||mode==='pose'||mode==='fitting'?0:t%clip.duration)
    performance.update(t,emotion,intensity,seated||resting||cycling?'pose':mode,gaze)
    if(seated)seat.apply()
    updateDenim?.();updateJacket?.()
    moveTips(haircut,t,mode,clip.duration)
    clock=t;lastMode=mode;root.updateMatrixWorld(true)
    for(const entry of attachments)entry.update(t,mode)
    return root
   }
   // API clients may have edited the public recipe in place. Compare with
   // the actual installed values, retaining a snapshot only for generated hair.
   const installed=haircut&&{...r}
   // Settings are a full recipe. Omitted render options keep the current
   // preview. A false result lets the caller rebuild through the normal path.
   function tryRestyle(settings,options={}){
    if(level>1||disposed||closed||!haircut||haircut.parent!==rig||!haircut.material.isMeshStandardMaterial||
       options.signal?.aborted||(options.detail??detail)!==detail||(options.underwear??underwear)!==underwear)return false
    let next
    try{next=recipe(settings)}catch{return false}
    if(next.style==='none'||next.style==='source')return false
    const quality=resolveHairQuality(options.hairQuality??diagnostics.hairQuality,detail)
    let changed=quality!==diagnostics.hairQuality
    for(const key of Object.keys(installed)){
     if(next[key]===installed[key])continue
     if(!hairFields.has(key))return false
     changed=true
    }
    if(!changed)return true
    if(next.hairColor!==installed.hairColor&&(next.beard!=='none'||next.stubble>0||parts.some(m=>m.material.name==='Zarost')))return false
    // Build first, sharing the measured scalp. Give the new ends the current
    // motion phase even when the preview is paused between animation samples.
    let replacement
    try{
     replacement=generateHair(next,quality)
     moveTips(replacement,clock,lastMode,current.duration)
    }catch{
     if(replacement)releaseHair(replacement)
     return false
    }
    const previous=haircut,index=rig.children.indexOf(previous)
    rig.remove(previous)
    rig.add(replacement)
    // Keep accessory order and the order of baked weight tracks unchanged.
    rig.children.splice(index,0,rig.children.pop())
    haircut=replacement
    haircut.updateMatrixWorld(true)
    const triangles=haircut.geometry.index.count/3
    diagnostics.triangles+=triangles-diagnostics.hairTriangles
    diagnostics.hairTriangles=triangles
    diagnostics.hairQuality=haircut.userData.hairQuality
    Object.assign(installed,next)
    actor.recipe=root.userData.character=next
    releaseHair(previous)
    return true
   }
   function dispose(){
    if(disposed)return
    for(const entry of [...attachments].reverse()){entry.reset();entry.dispose?.()}
    attachments.clear()
    seat?.reset();performance.reset();mixer.stopAllAction();mixer.uncacheRoot(rig);remove()
   }
   sample(0)
   const actor={root,rig,attachments,skeleton:sk,clips,recipe:r,detail:level,underwear,diagnostics,paths,scale,sample,tryRestyle,dispose,
    eye:(baseY+(origin.y-baseY)*enlargement)*scale,advance:(dt,mode=lastMode,emotion,intensity)=>sample(clock+dt,mode,emotion,intensity)}
   return actor
  }catch(e){remove();throw e}
 }
 return {create,dispose(){closed=true;sweep()},stats(){return {assets:store.size,refs:[...store.values()].reduce((s,a)=>s+a.refs,0)}}}
}

