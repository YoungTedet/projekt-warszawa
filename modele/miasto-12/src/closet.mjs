import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {models,pieces,defaultsFor,garmentSlot} from './closet-sources.mjs'
import {appliedLayers} from './wardrobe-panel.mjs'
import {splitGarments} from './closet-catalog.mjs'
import {lodReady} from './lod.mjs'
import {layerFit,cutTraits} from './closet-rules.mjs'
export {layerFit,cutTraits} from './closet-rules.mjs'
import {fitPiece} from './closet-fit.mjs'
import {fastenShirt} from './closet-fasteners.mjs'
import {fitLayers} from './closet-coverage.mjs'
import {dyePiece} from './closet-dye.mjs'
import {wearBeanie} from './projekty/B09/head.mjs'
import {refitSoles} from './body.mjs'

export {pieces as wardrobeItems,models as wardrobeModels,loadModel as loadWardrobeModel} from './closet-sources.mjs'
export const wardrobeSlots=Object.freeze({
 top:'Góra',outer:'Na wierzch',bottom:'Dół',shoes:'Buty',socks:'Skarpety',head:'Na głowę',neck:'Przy szyi',
 waist:'W pasie',apron:'Fartuchy i szelki',bag:'Plecaki',glasses:'Okulary',headphones:'Słuchawki',
 necklace:'Naszyjniki',earrings:'Kolczyki',wrist:'Na rękę',rings:'Pierścionki',accessory:'Drobne dodatki'
})
const items=new Map(pieces.map(p=>[p.id,p]))
export function fitsSlot(piece,slot){
 return piece.slot===slot||slot==='outer'&&piece.slot==='top'&&!!piece.closure
}
const buttons=[1,2,3,4,5,6]
export function wardrobeRecipe(input={}){
 const data={}
 for(const slot of Object.keys(wardrobeSlots)){
  if(!input||!Object.hasOwn(input,slot))continue
  const p=input[slot]
  if(p===null){data[slot]=null;continue}
  const item=items.get(typeof p==='string'?p:p?.id)
  if(!item||!fitsSlot(item,slot))throw Error('Nieznane ubranie w kategorii „'+wardrobeSlots[slot]+'”')
  const out={id:item.id}
  if(Number.isFinite(p.size)&&p.size)out.size=T.MathUtils.clamp(p.size,-1,1)
  if(typeof p.color==='string'&&/^#[a-f0-9]{6}$/i.test(p.color))out.color=p.color.toLowerCase()
  if(item.closure&&Array.isArray(p.closed)){
   const active=buttons.filter(n=>p.closed.includes(n))
   out.closed=item.closure==='zip'?buttons.filter(n=>n>=active[0]):active
  }
  data[slot]=out
 }
 return data
}
const toggles={
 outer:['jacket','cardigan','vest','sweater'],head:['beanie','helmet','cap','hat','headscarf'],
 glasses:['glasses','shades'],earrings:['earrings'],neck:['scarf','tie'],necklace:['necklace','pearls'],
 wrist:['watch','bracelets','band','scrunchie'],headphones:['earbuds','headphones'],
 rings:['rings'],waist:['belt','tools','sash','drawstring','flannel'],apron:['overalls','apron'],
 bag:['delivery'],accessory:['keys']
}
// Preserve the wearer's layer switches when fitting or copying an outfit.
// Hide donor-specific trim when its supporting garment is removed. An
// explicit selection in the accessory slot always takes precedence.
export function wardrobePlan(actor,overrides={},layers=appliedLayers.get(actor)){
 if(actor.catalogOutfit){
  const actual=wardrobeRecipe({...actor.catalogOutfit,...overrides})
  if(actual.top&&actual.top.id===actual.outer?.id)actual.top=null
  if(items.get(actual.shoes?.id)?.includesFeet&&!Object.hasOwn(overrides,'socks'))actual.socks=null
  const full=Object.fromEntries(Object.keys(wardrobeSlots).map(k=>[k,actual[k]??null]))
  return {actual,full,removed:[],fit:layerFit(full.top,full.outer)}
 }
 const id=(actor.recipe??actor).source,base=defaultsFor(actor)
 for(const [slot,keys] of Object.entries(toggles)){
  if(!layers)break
  for(const key of keys)if(key in layers){
   if(!layers[key]||layers[key]==='none')delete base[slot]
   else if(!base[slot])base[slot]=pieces.find(p=>p.source===id&&p.slot===slot)?.id
  }
 }
 if(id==='A02'&&!base.outer)base.top='A02-top'
 const actual=wardrobeRecipe(overrides),removed=[]
 function omit(slot){
  if(base[slot]&&!(slot in actual)){actual[slot]=null;removed.push(slot)}
 }
 if('top' in actual||'outer' in actual){
  for(const slot of ['top','outer'])if(!(slot in actual)&&base[slot])actual[slot]={id:base[slot]}
  if(!('top' in actual)&&id==='A02'&&actual.outer?.id!==base.outer)actual.top={id:'A02-top'}
  if(actual.top&&actual.top.id===actual.outer?.id){
   actual.top=null;removed.push('top')
  }
  if(actual.top?.id!==base.top){
   omit('neck');omit('necklace')
   if(id==='G02')omit('apron')
  }
 }
 if('bottom' in actual&&actual.bottom?.id!==base.bottom){
  omit('waist');omit('apron')
  if(id==='A13')omit('accessory')
 }
 if(items.get(actual.shoes?.id)?.includesFeet)omit('socks')
 const full=wardrobeRecipe({...Object.fromEntries(Object.keys(wardrobeSlots).map(k=>[k,base[k]??null])),...actual})
 return {actual,full,removed,fit:layerFit(full.top,full.outer)}
}
export function fullWardrobe(actor,overrides={},layers){
 return wardrobePlan(actor,overrides,layers).full
}

function releaseAsset(gltf){
 const trash=new Set()
 gltf.scene.traverse(m=>{
  if(!m.isMesh)return
  trash.add(m.geometry);trash.add(m.material);if(m.skeleton)trash.add(m.skeleton)
  for(const tex of Object.values(m.material))if(tex?.isTexture)trash.add(tex)
 })
 for(const x of trash){if(x.isTexture)x.image?.close?.();x.dispose()}
}
function materialFor(m){
 const mat=m.material.clone(),u=mat.userData
 if(u.dye)mat.color.fromArray(u.dye)
 if(u.texture&&mat.map){
  // Parametry wczytuje się tylko z pliku danego materiału, barwienie tworzy prywatną mapę.
  const tex=mat.map,t=u.texture
  tex.flipY=t.flipY;tex.offset.fromArray(t.offset);tex.repeat.fromArray(t.repeat);tex.center.fromArray(t.center)
  tex.rotation=t.rotation;tex.anisotropy=4
 }
 for(const k of ['depthWrite','polygonOffset','polygonOffsetFactor','polygonOffsetUnits'])if(u[k]!=null)mat[k]=u[k]
 return mat
}
function free(parts){
 for(const m of parts){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
}
function tailor(actor,asset,slot,value,fit,look){
 const item=items.get(value.id),list=[],recipe=asset.scene.userData.recipe
 const size=slot==='top'?fit.innerSize:value.size||0
 try{
  asset.scene.traverse(m=>{
   if(!m.isSkinnedMesh)return
   const clone=new T.SkinnedMesh(m.geometry.clone(),materialFor(m))
   list.push(clone)
   clone.name=m.userData.partName||m.name;clone.renderOrder=m.material.userData.drawOrder||0
   clone.castShadow=!clone.material.transparent;clone.frustumCulled=false;clone.receiveShadow=true
   fitPiece(clone,m.skeleton,actor,{
    slot,size,layered:!!fit.allowance,allowance:fit.allowance,sourceRecipe:recipe,sourceGroup:asset.scene,
    // Large sleeve heads on the poplin shirt and lined leather jacket
    // need a lower cap when graded down to the fitted size.
    capDrop:item.id==='A10-shirt'?.026:item.id==='C02-outer'?.015:0,
    untuck:item.id==='A10-shirt'&&!!actor.catalogOutfit,
    hemDrop:item.id==='A07-top'&&look.bottom?.id==='basic-denim'?.027:0
   })
  })
  if(!list.length)throw Error('Niekompletna siatka '+item.label)
  if(value.closed)fastenShirt(actor,list,{style:item.closure,closed:value.closed,source:item.source,slot})
  dyePiece(list,item,value.color||null,actor)
  for(const m of list){
   m.userData.wardrobe=slot;m.userData.piece=item.id
   m.name='Szafa_'+slot+'_'+m.name
  }
  return list
 }catch(e){free(list);throw e}
}

// One cache per game. Assets are immutable once loaded. Each actor has a
// separate set of vertices and materials, driven by its existing skeleton.
export function createCloset({baseURL='./',load,limit=28}={}){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const read=load??(path=>loader.loadAsync(baseURL.replace(/\/?$/,'/')+path))
 const cache=new Map(),actors=new WeakMap()
 let closed=false
 function sweep(){
  for(const [path,e] of cache){
   if(!closed&&cache.size<=limit)break
   if(!e.refs&&e.asset){cache.delete(path);releaseAsset(e.asset)}
  }
 }
 function acquire(path){
  let entry=cache.get(path)
  if(entry)cache.delete(path)
  else{
   entry={refs:0}
   entry.ready=Promise.resolve().then(()=>read('closet/'+path+'.glb')).then(g=>entry.asset=g,err=>{
    if(cache.get(path)===entry)cache.delete(path)
    throw err
   })
  }
  entry.refs++;cache.set(path,entry);return entry
 }
 function stateFor(a){
  let s=actors.get(a)
  if(s)return s
  splitGarments(a)
  s={version:0,patch:{},garments:[],entries:[],hidden:new Map(),mask:null,key:''}
  function restore(){
   if(s.beanie!=null){wearBeanie(a,s.beanie);s.beanie=null}
   if(s.mask)s.mask.head.geometry.setIndex(s.mask.saved)
   for(const [m,v] of s.hidden)m.visible=v
   if(s.tracks)s.tracks.forEach(([arr,old])=>arr.set(old))
   free(s.garments)
   s.entries.forEach(e=>e.refs--)
   s.hidden.clear();s.garments=[];s.entries=[];s.tracks=null;s.mask=null;s.key=''
   delete a.root.userData.wardrobe
  }
  s.restore=restore
  s.hook={reset(){},update(){
   for(const m of s.hidden.keys())m.visible=false
  },dispose(){s.version++;s.dead=true;restore();sweep()}}
  a.attachments.add(s.hook);actors.set(a,s)
  return s
 }
 function clear(a){
  if(a.catalogOutfit)return dress(a,{})
  const s=actors.get(a)
  if(!s)return
  s.version++;s.restore();s.patch={};s.pending=null;sweep()
 }
 // Input describes overrides relative to the person's source outfit.
 // Empty object restores it. Explicit null removes one item, keeping underwear.
 async function dress(a,input={},options={}){
  if(closed)throw Error('Biblioteka ubrań jest zamknięta')
  const patch=wardrobeRecipe(input),slots=Object.keys(patch)
  if(!slots.length&&!a.catalogOutfit){clear(a);return true}
  const state=stateFor(a),rev=++state.version,key=JSON.stringify(patch)
  if(state.dead)return false
  if(state.key===key&&!options.force){state.pending=null;return true}
  const {actual,fit}=wardrobePlan(a,patch)
  const replace=new Set(Object.keys(actual)),prepared=[],owned=[],lists={}
  const changeBody=['top','outer','bottom','shoes','socks'].some(k=>replace.has(k))
  const id=a.recipe.source||(a.recipe.base==='m'?'D16':'A03')
  if(!models.some(m=>m.id===id))throw Error('Brak bazy dla '+id)
  const jobs=Object.entries(actual).filter(([,v])=>v).map(([slot,v])=>{
   const levels=items.get(v.id).levels
   return [slot,v.id+'-'+(levels.includes(a.detail)?a.detail:levels.at(-1))]
  })
  if(changeBody)jobs.push(['body','body-'+id+'-'+(a.detail?1:0)])
  state.pending=patch
  let keep=false
  try{
   for(const [,path] of jobs)prepared.push(acquire(path))
   const results=await Promise.allSettled(prepared.map(e=>e.ready))
   if(changeBody)await lodReady
   if(rev!==state.version||closed||options.signal?.aborted)return false
   for(const r of results)if(r.status==='rejected')throw r.reason
   const originals=new Map()
   a.rig.traverse(m=>{
    if(m.isMesh&&!state.garments.includes(m))originals.set(m,garmentSlot(a,m))
   })
   let body
   for(const [i,[slot]] of jobs.entries()){
    if(slot==='body'){body=results[i].value;continue}
    const list=tailor(a,results[i].value,slot,actual[slot],fit,actual)
    lists[slot]=list;owned.push(...list)
   }
   const opaque=actual.top&&!items.get(actual.top.id).closure&&cutTraits(actual.top.id).sleeve>0
   const mask=fitLayers(a,originals,replace,lists,body,owned,state.hidden,opaque)
   state.restore()
   state.garments=owned;state.entries=prepared;state.key=key;state.patch=patch
   keep=true
   if(mask){
    state.mask={...mask,saved:mask.head.geometry.index}
    mask.head.geometry.setIndex(mask.index)
   }
   if(a.recipe.source==='B09'&&'head' in actual){
    const prototype=a.rig.getObjectByName('B09_Czapka')
    state.beanie=!!prototype?.visible
    wearBeanie(a,!!actual.head)
   }
   for(const [m,slot] of originals){
    if(replace.has(slot)||mask&&m!==mask.head&&m.material.name==='Cera'){
     state.hidden.set(m,m.visible);m.visible=false
    }
   }
   for(const m of owned){a.rig.add(m);m.updateMatrixWorld(true)}
   if('shoes' in actual){
    state.tracks=a.clips.map(c=>c.tracks.find(t=>t.name==='Hips.position')?.values).filter(Boolean).map(arr=>[arr,arr.slice()])
    refitSoles({skeleton:a.skeleton,clips:a.clips,rig:{traverse:fn=>{for(const m of owned)if(m.userData.wardrobe==='shoes'||m.name.startsWith('Body_'))fn(m)}}})
   }
   a.root.userData.wardrobe=structuredClone(patch)
   return true
  }finally{
   if(state.version===rev)state.pending=null
   if(!keep){free(owned);prepared.forEach(e=>e.refs--)}
   sweep()
  }
 }
 return {dress,clear,current:a=>structuredClone(actors.get(a)?.patch??{}),
  setPiece:(a,slot,part)=>dress(a,{...actors.get(a)?.pending??actors.get(a)?.patch,[slot]:part}),
  stats:()=>({assets:cache.size,refs:[...cache.values()].reduce((s,e)=>s+e.refs,0)}),
  dispose(){closed=true;sweep()}}
}

