import {Group, MeshPhongMaterial, Vector3} from 'three'
import {createEngine,distanceDetail,modelDetail} from './engine.mjs'
import {streetHairQuality,localHairQuality} from './hair-quality.mjs'

// W v38 oświetlenie ulicy, dwie mapy cieni i światło podziemi są częścią
// shaderów Phong i Lambert. Nie dodajemy do miasta nowych świateł.
// Każda instancja zachowuje atlas, barwy skóry, włosów i własne morph targets.
export function cityMaterials(actor) {
 const table=new Map()
 actor.rig.traverse(mesh=>{
  if(!mesh.isMesh)return
  const old=mesh.material
  if(!old.isMeshStandardMaterial)return
  if(table.has(old)){mesh.material=table.get(old);return}
  const name=old.name, hair=name==='Włosy'||name.startsWith('Hair'), skin=name==='Cera'||name==='Rysy'
  const eyes=name==='Tęczówki'||name==='Soczewki',metal=name==='Oprawki'||name==='Okucia'
  const m=new MeshPhongMaterial()
  for(const key of ['name','side','vertexColors','map','aoMap','normalMap','alphaMap','alphaTest',
                    'transparent','opacity','depthWrite','depthTest','flatShading','emissiveMap','emissiveIntensity',
                    'polygonOffset','polygonOffsetFactor','polygonOffsetUnits','forceSinglePass']){
   if(old[key]!==undefined)m[key]=old[key]
  }
  m.color.copy(old.color)
  m.emissive.copy(old.emissive)
  m.normalScale.copy(old.normalScale)
  m.shininess=eyes?185:metal?58:hair?23:skin?18:9
  m.specular.setScalar(eyes ? .077 : metal ? .054 : hair ? .013 : skin ? .009 : .004)
  if(old.map?.name==='tricot-base'){m.shininess=32;m.specular.setScalar(.018)}
  // Miękkie odbicie nieba pod brwiami i w cieniu włosów. Nie modyfikuj
  // współdzielonych ShaderChunk ani materiałów innych przechodniów.
  if(name==='Tęczówki'&&old.map){
   m.onBeforeCompile=old.onBeforeCompile
   m.customProgramCacheKey=old.customProgramCacheKey
  }
  if(hair||skin){
   const code=hair
    ? 'reflectedLight.indirectDiffuse *= 1.035 + .59 * edge;'
    : 'reflectedLight.indirectDiffuse *= vec3(1.09,1.046,1.018) + .13 * edge;'
   m.customProgramCacheKey=()=>hair?'visitor-hair':'visitor-skin'
   m.onBeforeCompile=shader=>{
    const token='#include <lights_fragment_end>'
    shader.fragmentShader=shader.fragmentShader.replace(token,token+
      '\n{ float edge = pow(1. - clamp(dot(normalize(vViewPosition),normal),0.,1.),3.); '+code+' }\n')
   }
  }
  // Proceduralne włosy liczą właścicieli swojej tekstury. Należy zwolnić
  // poprzedni materiał dopiero wraz z kopią miejską.
  m.addEventListener('dispose',()=>old.dispose())
  table.set(old,m)
  mesh.material=m
 })
}

/**
 * Jedna postać w metrach, przodem lokalnie w kierunku +Z.
 * Wywołaj update(dt, camera) raz przed renderowaniem, dt w sekundach.
 * Pierwszą klatkę można przygotować przez await visitor.ready.
 * Przekazany z zewnątrz engine pozostaje własnością wywołującego.
 * Przy zamykaniu sceny wywołaj dispose(), również w trakcie ładowania.
 */
export function createVisitor({scene,settings,position,yaw=0,baseURL='../',engine,
                              detail=0,hairQuality=localHairQuality(),lighting=cityMaterials,onState=()=>{}}) {
 const preference=modelDetail(detail)
 const library=engine??createEngine({baseURL,limit:0})
 const root=new Group()
 root.name='Postać z kreatora'
 root.position.copy(position)
 root.rotation.y=yaw
 scene.add(root)
 const cameraPosition=new Vector3()
 let actor=null,pending=null,request=null,closed=false,clock=0,elapsed=0,retry=0
 let desired=-1,ready=Promise.resolve()
 function sample(){
  // Powitanie przy pierwszym spotkaniu. Przy zmianie siatki zachowujemy fazę.
  const hello=clock<4.2
  actor.sample(4.09+clock,hello?'wave':'idle',hello?'happy':'natural',hello ? .54 : .8)
  elapsed=0
 }
 function switchTo(detail){
  if(closed)return
  desired=detail
  request?.abort()
  request=null
  pending=null
  retry=0
  if(detail===-1){
   actor?.dispose()
   actor=null
   onState('away')
   return
  }
  if(actor?.detail===detail){onState('ready',actor);return}
  const ctrl=request=new AbortController()
  pending=detail
  if(!actor)onState('loading')
  ready=library.create(settings,{detail,hairQuality:streetHairQuality(hairQuality,detail),signal:ctrl.signal}).then(next=>{
   if(closed||ctrl.signal.aborted){next.dispose();return}
   const previous=actor
   try{
    lighting(next)
    root.add(next.root)
    actor=next
    sample()
   }catch(e){actor=previous;next.dispose();throw e}
   previous?.dispose()
   onState('ready',actor)
  }).catch(error=>{
   if(closed||ctrl.signal.aborted)return
   retry=5
   onState('error',error)
  }).finally(()=>{
   if(request===ctrl){request=null;pending=null}
  })
 }
 function update(dt,camera){
  if(closed)return
  camera.getWorldPosition(cameraPosition)
  const d=cameraPosition.distanceTo(root.position)
  // Histereza zapobiega przeładowywaniu na granicy dwóch odległości.
  const target=distanceDetail(d,desired,preference)
  const step=Math.max(0,Math.min(.1,dt))
  retry=Math.max(0,retry-step)
  if(target!==desired||(!retry&&pending===null&&target>=0&&actor?.detail!==target))switchTo(target)
  if(!actor)return
  clock+=step
  elapsed+=step
  if(actor.detail===0||elapsed>=1/(d>26?8:d>16?12:24))sample()
 }
 function dispose(){
  if(closed)return
  closed=true
  request?.abort()
  actor?.dispose()
  actor=null
  root.removeFromParent()
  if(!engine)library.dispose()
 }
 switchTo(preference)
 return {root,update,dispose,get ready(){return ready},get actor(){return actor}}
}
