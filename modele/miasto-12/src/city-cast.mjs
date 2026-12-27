import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {wardrobeModels,loadWardrobeModel} from './closet.mjs'
import {outfit,applyOutfit} from './wardrobe-panel.mjs'
import {createPopulation,generateResidents} from './crowd.mjs'

// A lazy source of fully assembled actors. The caller owns the scene,
// animation clock and visibility budget, including any far-field batching.
export function createCityCast({baseURL='./',load,residents=generateResidents(200),...options}={}){
 const byId=new Map(),people=[]
 for(const [profiles,generated] of [[wardrobeModels,false],[residents,true]]){
  for(const p of profiles){
   if(!p.id||byId.has(p.id))throw Error('Niepoprawne lub powtórzone ID postaci '+p.id)
   byId.set(p.id,{p,generated})
   people.push(Object.freeze({id:p.id,name:p.name,generated,bike:!generated&&!!p.bike,style:p.text}))
  }
 }
 Object.freeze(people)
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const read=load??(path=>loader.loadAsync(baseURL.replace(/\/?$/,'/')+path))
 const pool=createPopulation({...options,load:read})
 let closed=false
 async function create(id,{detail=0,signal,changes={},layers}={}){
  const entry=byId.get(id)
  if(!entry)throw RangeError('Nieznany identyfikator postaci '+id)
  if(!Number.isInteger(detail)||detail<0||detail>3)throw RangeError('Poziom detalu musi być w zakresie 0–3')
  const check=()=>{
   if(closed||signal?.aborted)throw new DOMException('Anulowano ładowanie postaci','AbortError')
  }
  check()
  const {p,generated}=entry
  const a=generated?await pool.create(p,{detail,signal,changes}):await loadWardrobeModel(p,read,detail)
  try{
   check()
   applyOutfit(a,outfit(id,layers))
   if(!generated&&Object.keys(changes).length)await pool.closet.dress(a,changes,{signal})
   check()
   a.root.userData.castId=id
   a.sample(0,'pose')
   return a
  }catch(e){a.dispose();throw e}
 }
 function dispose(){if(!closed){closed=true;pool.dispose()}}
 return {people,create,closet:pool.closet,dispose}
}
