import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import * as C from './engine.mjs'
import {exportCharacter,verifyExport} from './export.mjs'
import {panels,picker,hairQualities} from './panels.mjs'
import {fittingDuration} from './fitting.mjs'
import {stadiumBench} from './bench.mjs'
import {fitSeat} from './seated.mjs'
import {installDrag} from './drag.mjs'

const $=q=>document.querySelector(q)
const stage=$('#stage'),notice=$('#notice'),scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.014,50)
const engine=C.createEngine({limit:10})
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}
catch(e){notice.textContent='Do podglądu potrzebny jest WebGL 2.';throw e}
stage.append(renderer.domElement)
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
const environment=pm.fromScene(room,.06)
scene.environment=environment.texture;scene.environmentIntensity=.38
room.dispose();pm.dispose()
function light(x,y,z,c,str){
 const l=new T.DirectionalLight(c,str);l.position.set(x,y,z);l.target.position.set(0,1.35,0)
 scene.add(l,l.target);return l
}
const main=light(-2,3.8,3,0xffe6d5,2.1);main.castShadow=true;main.shadow.mapSize.set(1536,1536)
Object.assign(main.shadow.camera,{top:1.04,bottom:-1.6,left:-1.32,right:1.32,near:.5,far:9})
main.shadow.normalBias=.0014;main.shadow.bias=-.00015;main.shadow.radius=3
light(1.7,2.7,-2.1,0xffdec0,2.7);light(2.4,1.7,2.2,0xd5e9ff,.74)
scene.add(new T.HemisphereLight(0xfffaf7,0x89767c,.7))
const ground=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.21}))
ground.rotation.x=-Math.PI*.5;ground.position.y=-.003;ground.receiveShadow=true;scene.add(ground)
const spot=new T.Mesh(new T.PlaneGeometry(1.24,.74),new T.ShaderMaterial({
 transparent:true,depthWrite:false,vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.11,.18,.16,.42*exp(-dot(p,p)*27.));}'}))
spot.rotation.x=-Math.PI*.5;spot.position.y=-.002;scene.add(spot)
const controls=new OrbitControls(camera,renderer.domElement)
controls.minDistance=.26;controls.maxDistance=12;controls.enableDamping=true;controls.maxPolarAngle=2.3
const query=new URLSearchParams(location.search)
const chosen=C.presets.find(p=>p.recipe.source===query.get('postac'))
const style=query.get('fryzura')
let detail=query.has('detal')?C.modelDetail(+query.get('detal')):C.localDetail(),mode='pose',mood='natural',paused=false,clock=0,angle=location.hash||chosen?2:0
const automatic=()=>angle===0?'fitting':'pose'
let manual=false,rate=1,bodyView=null
mode=automatic()
let underwear=false,bench=null,seatedActor=null,wasSeated=false
const qualityKey='warszawa.hairQuality'
function storedQuality(){
 try{
  const saved=localStorage.getItem(qualityKey)
  if(hairQualities.some(q=>q.id===saved))return saved
 }catch{}
 return 'auto'
}
let hairQuality=storedQuality(),comparing=false
function changeQuality(value){
 if(!hairQualities.some(q=>q.id===value)||value===hairQuality&&!comparing)return
 hairQuality=value
 try{localStorage.setItem(qualityKey,value)}catch{}
 comparing=false
 renderPreview()
}
addEventListener('storage',e=>{
 if(e.key!==qualityKey&&e.key!==null)return
 const next=storedQuality()
 if(next===hairQuality)return
 hairQuality=next
 if(!comparing&&settings.style!=='source'&&settings.style!=='none')renderPreview()
 else ui.syncHair()
})
const first=C.presets.find(p=>p.recipe.source==='A03').recipe
let actor=null,settings=first,index=0,ticket=0,request=0,signal,writing=false
let timeout,prepared=false,dirty=true
const undo=[]
function status(text,delay=0){
 clearTimeout(timeout);notice.textContent=text
 if(delay)timeout=setTimeout(()=>{notice.textContent=''},delay)
}
function remember(){
 const code=C.encode(settings)
 if(undo.at(-1)!==code)undo.push(code)
 if(undo.length>48)undo.shift()
 $('#undo').disabled=false
}
function frame(i=angle){
 if(angle!==i){
  angle=i
  if(!manual){
   mode=automatic()
   $('#action').value=mode
  }
  paint()
 }
 document.querySelectorAll('[data-camera]').forEach((b,j)=>b.classList.toggle('active',i===j))
 if(!actor)return
 const h=settings.height/100
 const target=new T.Vector3(0,[h*.51,actor.eye-.134,actor.eye-.019][i],i===0?0:.05)
 const seated=mode==='seated'
 if(seated){
  if(i===0)target.set(0,.68*actor.scale,.129*actor.scale)
  else{
   actor.skeleton.getBoneByName('LeftEye').getWorldPosition(target)
   target.x=0;target.y-=i===1?.134:.019
  }
 }
 const tight=stage.clientWidth<500
 const span=[seated?1.70*actor.scale:h*(tight?1.4:1.36),.708,.428][i]*Math.max(1,[.58,.81,.76][i]/camera.aspect)
 const distance=span/(2*Math.tan(camera.fov*Math.PI/360))
 const direction=bodyView!==null&&i===0&&!seated?new T.Vector3(Math.sin(bodyView),.018,Math.cos(bodyView)):
  seated&&i===0?new T.Vector3(1.81,1.23,1.481):new T.Vector3([.22,.19,.04][i],i===0?.077:.018,1)
 camera.position.copy(target).add(direction.normalize().multiplyScalar(distance))
 controls.target.copy(target);controls.update();dirty=true
}
new ResizeObserver(()=>{
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();frame()
}).observe(stage)
controls.addEventListener('change',()=>dirty=true)
document.querySelectorAll('[data-camera]').forEach((b,i)=>b.onclick=()=>frame(i))
$('#spin').onclick=()=>{$('#spin').classList.toggle('active',controls.autoRotate=!controls.autoRotate)}
const playback=$('#playback'),seek=$('#seek'),timer=$('#elapsed')
seek.max=fittingDuration
function hold(value){
 paused=value
 const label=paused?'Wznów ruch':'Zatrzymaj ruch'
 for(const b of [$('#pause'),$('#play')]){
  b.textContent=paused?'▶':'Ⅱ';b.title=label;b.setAttribute('aria-label',label)
 }
}
$('#play').onclick=$('#pause').onclick=()=>hold(!paused)
hold(false)
seek.oninput=()=>{hold(true);clock=seek.valueAsNumber;paint()}
$('#speed').onclick=e=>{
 rate=rate===1?.5:1
 e.currentTarget.textContent=rate===1?'1×':'0,5×'
 e.currentTarget.setAttribute('aria-pressed',String(rate!==1))
}
function scrub(){
 const visible=mode==='fitting'
 if(playback.hidden===visible)playback.hidden=!visible
 if(!visible)return
 const seconds=paused&&clock===fittingDuration?clock:clock%fittingDuration
 if(Math.abs(seek.valueAsNumber-seconds)>.005)seek.value=seconds
 const label=seconds.toFixed(1).replace('.',',')+' s'
 if(timer.textContent!==label)timer.textContent=label
}
const cityURL='./miasto/?x=229.4&z=67.7&yaw=252&pitch=-15&pora=day&sasiedzi=0&kreator=1'
fetch('miasto/',{method:'HEAD'}).then(r=>$('#city').hidden=!r.ok).catch(()=>$('#city').hidden=true)
function paint(){
 scrub()
 if(!actor)return
 if(mode==='seated'&&actor.recipe.source!=='A03')return
 actor.sample(clock,mode,mood)
 if(mode==='seated'&&seatedActor!==actor){
  if(!bench){bench=stadiumBench();scene.add(bench)}
  fitSeat(bench,actor);bench.visible=true;spot.visible=false;seatedActor=actor
 }else if(mode!=='seated'&&seatedActor){
  bench.visible=false;spot.visible=true;seatedActor=null
 }
 if(wasSeated!==(mode==='seated')){
  wasSeated=mode==='seated'
  frame()
 }
 dirty=true
}
function set(r){
 settings=C.recipe(r)
 const available=settings.source==='A03'&&!underwear
 const chair=$('#action option[value="seated"]')
 if(chair)chair.hidden=chair.disabled=!available
 if(!available&&mode==='seated'){manual=false;mode=automatic();$('#action').value=mode}
 comparing=false
 if(!settings.source)underwear=false
 $('#underwear').disabled=!settings.source
 $('#underwear').title=settings.source?'Pokaż sylwetkę w bieliźnie':'Wybierz Łucję, Radka lub Władkę z listy postaci'
 const code=C.encode(settings)
 index=C.presets.findIndex(p=>p.recipe.source===settings.source)
 $('#dressed').setAttribute('aria-pressed',String(!underwear))
 $('#underwear').setAttribute('aria-pressed',String(underwear))
 $('#export').title=underwear?'Eksport zawiera pełny strój':'Eksportuj postać z animacjami'
 $('#export').textContent=underwear?'GLB ze strojem ↓':'Pobierz GLB ↓'
 $('#action').querySelector('[value="run"]').textContent=settings.source&&!/run/.test(C.bySource.get(settings.source).extras)&&settings.source!=='A03'?'Szybki marsz':'Bieg'
 $('#cast').value=String(index)
 $('#city').href=cityURL+'&detal='+detail+'#'+code
 $('#save').title='Zapisz ustawienia · '+JSON.stringify(settings).length+' B'
 if(location.hash!=='#'+code)history.replaceState(null,'','#'+code)
 renderPreview()
}
function compareHair(on){
 if(comparing===on||!settings.source)return
 comparing=on
 renderPreview()
}
function renderPreview(){
 // Porównanie dotyczy tylko podglądu. Link, cofanie i eksport korzystają z settings.
 const shown=comparing?{...settings,style:'source',hairColor:C.bySource.get(settings.source).shade}:settings
 ui.syncHair()
 if(request)cancelAnimationFrame(request)
 const id=++ticket
 signal?.abort();signal=new AbortController()
 $('#export').disabled=true
 request=requestAnimationFrame(async()=>{
  request=0
  try{
   const options={detail,underwear,hairQuality,signal:signal.signal}
   let resize=false
   if(!actor?.tryRestyle(shown,options)){
    const next=await engine.create(shown,options)
    if(id!==ticket){next.dispose();return}
    resize=!actor||Math.abs(next.eye-actor.eye)>.003
    actor?.dispose();actor=next;scene.add(actor.root)
   }
   paint();syncSeat()
   if(resize)frame()
   $('#numbers').textContent=comparing?'Oryginalna fryzura · Zapis i eksport zachowają Twoje zmiany':actor.diagnostics.triangles.toLocaleString('pl')+' trójkątów　·　'+settings.height+' cm　·　'+JSON.stringify(settings).length+' B ustawień'
   if(!writing)status('')
   $('#export').disabled=writing
   if(!prepared&&location.search.includes('test=1')){prepared=true;await downloadGLB(true)}
  }catch(e){if(e.name!=='AbortError'&&id===ticket){console.error(e);if(underwear){underwear=false;set(settings);status('Nie można otworzyć bielizny. Przywracam strój.',3500)}else status('Nie udało się złożyć postaci. '+e.message)}}
 })
}
const ui=panels({get:()=>settings,set,remember,frame,compareHair,isComparing:()=>comparing,
 changeQuality,getQuality:()=>hairQuality})
installDrag(renderer.domElement,camera,controls,()=>actor,ui,()=>settings,set,remember)
function replace(r,save=true){if(save)remember();set(r);ui.draw(false)}
$('#cast').innerHTML=picker(C.presets.map((o,i)=>({id:String(i),label:o.recipe.source+' · '+o.label})).concat({id:'-1',label:'Własna'}),'0')
$('#cast').querySelector('[value="-1"]').disabled=true
$('#cast').onchange=e=>replace(C.presets[+e.target.value].recipe)
const step=d=>replace(C.presets[((index<0?0:index)+d+C.presets.length)%C.presets.length].recipe)
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1)
function outfit(value){
 if(underwear===value)return
 underwear=value
 if(underwear)ui.open(0,angle!==0)
 set(settings)
}
$('#dressed').onclick=()=>outfit(false)
$('#underwear').onclick=()=>outfit(true)
document.querySelector('nav').addEventListener('click',e=>{if(e.target.dataset.tab==='3'){outfit(false);syncSeat()}})
$('#undo').disabled=true
$('#undo').onclick=()=>{if(undo.length)replace(C.decode(undo.pop()),false);$('#undo').disabled=!undo.length}
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='z'&&undo.length){e.preventDefault();$('#undo').click()}})
$('#action').innerHTML=picker([...C.actions,{id:'seated',label:'Na trybunie'}],mode);$('#mood').innerHTML=picker(C.expressions,mood)
function chooseMove(value){
 mode=value;manual=mode!=='fitting';clock=0
 $('#action').value=mode
 if(mode==='seated')frame(0)
 paint();syncSeat()
}
function syncSeat(){
 const button=$('[data-seat]')
 if(!button)return
 const active=mode==='seated'
 button.textContent=active?'Wstań':'Usiądź na trybunie'
 button.setAttribute('aria-pressed',String(active))
}
$('#action').onchange=e=>chooseMove(e.target.value)
$('article').addEventListener('click',e=>{
 if(e.target.dataset.bodyView!=null){
  bodyView=Number(e.target.dataset.bodyView)*Math.PI/2
  controls.autoRotate=false;$('#spin').classList.remove('active')
  chooseMove('pose');frame(0)
 }
 if(e.target.closest('[data-seat]'))chooseMove(mode==='seated'?'fitting':'seated')
})
$('#mood').onchange=e=>{mood=e.target.value;paint()}
$('#lod').innerHTML=picker(C.modelQualities.map((label,i)=>({label,id:String(i)})),String(detail))
$('#lod').onchange=e=>{
 detail=C.modelDetail(+e.target.value)
 try{localStorage.setItem('warszawa.modelDetail',String(detail))}catch{}
 const url=new URL(location.href)
 url.searchParams.set('detal',String(detail));history.replaceState(null,'',url)
 set(settings)
}
function save(data,ext,r=settings){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type:ext==='glb'?'model/gltf-binary':'application/json'}))
 a.download='Warszawa-'+(r.source||r.head)+'-'+r.seed+'.'+ext
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#open').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>32768)throw Error('Plik jest za duży')
  const obj=JSON.parse(await file.text())
  if(obj?.v!==1||!obj.face||!obj.base)throw Error('Wybierz zapis z kreatora')
  replace(C.recipe(obj))
 }catch(err){status('Nie można odczytać ustawień. '+err.message,5000)}
 e.target.value=''
}
$('#save').onclick=()=>{compareHair(false);save(JSON.stringify(settings),'json')}
$('#city').addEventListener('click',()=>compareHair(false))
async function downloadGLB(test=false){
 if(writing)return
 compareHair(false)
 writing=true;$('#export').disabled=true;status('Eksportuję animacje…')
 try{
  const snapshot=settings
  const data=await exportCharacter(engine,snapshot,{detail,mood,hairQuality,includeSeated:mode==='seated'})
  if(test)status('GLB OK · '+await verifyExport(data))
  else{save(data,'glb',snapshot);status('Gotowe · '+(data.byteLength/1e6).toFixed(1)+' MB',3500)}
 }catch(e){console.error(e);status('Błąd GLB. '+e.message)}
 finally{writing=false;$('#export').disabled=false}
}
$('#export').onclick=()=>downloadGLB(false)
let last=0
function animate(now){
 const dt=Math.max(0,Math.min(.066,(now-last)/1000))
 if(dt<.016)return
 last=now;controls.update(dt)
 if(!paused&&actor){clock+=dt*(mode==='fitting'?rate:1);paint()}
 if(dirty){renderer.render(scene,camera);dirty=false}
}
renderer.setAnimationLoop(animate)
function restore(){
 let r
 try{if(location.hash)r=C.decode(location.hash.slice(1))}catch(e){status(e.message,3500)}
 const base=chosen?.recipe??first
 const preset=query.get('zestaw')==='trybuna'&&base.source==='A03'?C.trybuna:C.outfits.find(x=>x.id===query.get('zestaw'))
 const look=C.makeupLooks.find(x=>x.id===query.get('makijaz'))
 if(!r&&(look||preset)){
  set({...(preset&&preset!==C.trybuna?C.modular(base):base),...preset?.settings,...look?.settings,...(C.hair.some(x=>x.id===style)?{style}:{})})
  ui.open(look?4:3)
 }else if(!r&&(style==='source'||C.hair.some(h=>h.id===style))){
  set({...base,style})
  ui.open(2)
 }else{
  replace(r??base,false)
  if(look||preset)ui.open(look?4:3)
  else if(style)ui.open(2)
 }
}
const startFresh=!location.hash
restore();addEventListener('hashchange',restore)
if(query.has('sylwetka')){
 const profile=C.training.find(o=>o.id===query.get('sylwetka'))
 if(profile&&startFresh)set(C.withTraining(settings,profile.id))
 ui.open(0)
 chooseMove('pose')
 if(query.has('bielizna')&&settings.source)outfit(true)
}
if(query.get('poza')==='trybuna'&&settings.source==='A03')chooseMove('seated')
if(query.has('katalog')){
 ui.catalog()
 const clean=new URL(location.href)
 clean.searchParams.delete('katalog')
 history.replaceState(null,'',clean)
}
addEventListener('pagehide',e=>{
 if(e.persisted)return
 renderer.setAnimationLoop(null);controls.dispose();environment.dispose()
 bench?.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
 actor?.dispose();engine.dispose();renderer.dispose()
})
