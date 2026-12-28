import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createEngine,encode,presets} from './engine.mjs'
const count=presets.length

const $=q=>document.querySelector(q)
const perPage=3,last=Math.ceil(count/perPage)
const grid=$('#grid'),input=$('#page'),status=$('#status'),alert=$('#alert')
const views=['portrait','body']
const swatches=[
 ['#e7ebd8','#9bb9ad'],['#eddfce','#bf9d91'],['#e3eaed','#93aab6'],['#e1e3d0','#afb18c'],
 ['#ede7e3','#b7a3b4'],['#ede0c5','#cfab7b'],['#d7e9e4','#81a5a2'],['#e6e2d9','#9ea9aa']
]
let page=0,mode='portrait',job=null,queue=Promise.resolve(),studio=null
input.max=String(last)
$('#last').textContent=String(last)
const format=n=>String(n)

// A single offscreen WebGL context. Only one actor and one small library of
// recently loaded source files are resident. Cards keep static WebP snapshots.
function makeStudio(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,.01,12)
 const room=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
 const env=pm.fromScene(room,.06)
 pm.dispose();room.dispose()
 scene.environment=env.texture
 scene.environmentIntensity=.39
 function light(x,y,z,color,intensity){
  const sun=new T.DirectionalLight(color,intensity)
  sun.position.set(x,y,z)
  sun.target.position.set(0,1.35,0)
  scene.add(sun,sun.target)
  return sun
 }
 const key=light(-2,3.8,3,0xffe6d5,2.1)
 key.castShadow=true
 key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{top:1.13,bottom:-1.64,left:-1.24,right:1.24,near:.5,far:9})
 key.shadow.normalBias=.0014
 key.shadow.bias=-.00015
 key.shadow.radius=3
 light(1.7,2.7,-2.1,0xffdec0,2.7)
 light(2.4,1.7,2.2,0xd5e9ff,.74)
 scene.add(new T.HemisphereLight(0xfffaf7,0x89767c,.7))
 const ground=new T.Mesh(new T.PlaneGeometry(10,10),new T.ShadowMaterial({opacity:.23}))
 ground.rotation.x=-Math.PI*.5
 ground.position.y=-.003
 ground.receiveShadow=true
 scene.add(ground)
 const engine=createEngine({limit:8})
 function capture(actor,view,width){
  const portrait=view==='portrait'
  const height=Math.round(width*(portrait?9/8:4/3))
  renderer.setSize(width,height,false)
  camera.aspect=width/height
  camera.updateProjectionMatrix()
  const bone=name=>actor.root.getObjectByName(name).getWorldPosition(new T.Vector3())
  const target=bone('LeftEye').lerp(bone('RightEye'),.5)
  const {style,seed}=actor.recipe
  const turn=[-.14,.065,.016,.18,-.045,.11,-.18][seed%7]
  let span
  if(portrait){
   // A little extra headroom for piled-up curls and high buns.
   const extra=style==='bun'?.065:style==='curls'?.032:0
   span=.525*actor.scale+extra
   target.y-=.064*actor.scale-extra*.29
  }else{
   // Keep the floor and camera scale fixed so differences in height are visible.
   target.set(0,1.025,.01)
   span=2.255
  }
  const distance=span/(2*Math.tan(camera.fov*Math.PI/360))
  camera.position.copy(target).add(new T.Vector3(turn,portrait?.022:.056,1).normalize().multiplyScalar(distance))
  camera.lookAt(target)
  ground.visible=!portrait
  renderer.render(scene,camera)
  return new Promise((resolve,reject)=>renderer.domElement.toBlob(
   blob=>blob?resolve(blob):reject(new Error('Brak obrazu WebGL')),'image/webp',.94))
 }
 function dispose(){
  engine.dispose()
  ground.geometry.dispose()
  ground.material.dispose()
  key.shadow.dispose()
  env.dispose()
  renderer.dispose()
 }
 return {engine,scene,capture,dispose}
}

function card(i){
 const {recipe:r,label:name,photo:ref}=presets[i]
 const tile=$('#tile').content.firstElementChild.cloneNode(true)
 const photo=tile.querySelector('.photo'),img=tile.querySelector('img')
 const [from,to]=swatches[(i*5+Math.floor(i/8)*3)%swatches.length]
 tile.style.setProperty('--light',from)
 tile.style.setProperty('--deep',to)
 tile.href='./#'+encode(r)
 tile.title='Zdjęcie '+ref+' · Otwórz w kreatorze'
 tile.setAttribute('aria-label',name+', numer '+(i+1)+', '+r.height+' cm. Otwórz w kreatorze.')
 tile.querySelector('.name').textContent=name
 tile.querySelector('.number').textContent=r.source+'  /  '+ref
 tile.querySelector('.height').textContent=r.height+' cm'
 grid.append(tile)
 return {r,photo,img,urls:{}}
}
function display(item){
 if(item.failed)return
 const url=item.urls[mode]
 if(url)item.img.src=url
 else item.img.removeAttribute('src')
 item.photo.classList.toggle('ready',!!url)
}
function failure(item){
 item.failed=true
 item.photo.classList.add('failed')
 item.photo.textContent='Otwórz w kreatorze ↗'
}
function warn(text){
 $('#alert span').textContent=text
 alert.hidden=false
}
async function renderPage(task){
 const {signal}=task.controller
 if(signal.aborted)return
 try{studio??=makeStudio()}
 catch(e){
  console.error(e)
  for(const item of task.items)failure(item)
  warn('Do podglądu potrzebny jest WebGL 2. Linki do kreatora pozostają dostępne.')
  status.textContent=''
  return
 }
 const {engine,scene,capture}=studio
 const width=Math.min(960,Math.max(320,Math.round(task.items[0].photo.clientWidth*2)))
 let done=0,errors=0
 for(const item of task.items){
  if(signal.aborted)return
  let actor
  try{
   actor=await engine.create(item.r,{signal})
   if(signal.aborted)return
   scene.add(actor.root)
   const mood={A03:'playful',D16:'happy',H02:'natural'}[item.r.source]
   actor.sample(.12,'pose',mood,item.r.source==='D16'?.95:.63)
   for(const view of [mode,mode==='portrait'?'body':'portrait']){
    const blob=await capture(actor,view,width)
    if(signal.aborted)return
    item.urls[view]=URL.createObjectURL(blob)
    if(view===mode)display(item)
   }
  }catch(e){
   if(signal.aborted)return
   console.error(e)
   errors++
   failure(item)
  }finally{actor?.dispose()}
  done++
  status.textContent='Podglądy '+done+' / '+task.items.length
  await new Promise(resolve=>requestAnimationFrame(resolve))
 }
 if(errors)warn('Nie udało się przygotować części podglądów. Możesz otworzyć postacie w kreatorze.')
 status.textContent=''
}
function clear(){
 if(!job)return
 job.controller.abort()
 for(const item of job.items)for(const url of Object.values(item.urls))URL.revokeObjectURL(url)
 job=null
 grid.replaceChildren()
}
function draw(n,view,force=false){
 mode=view
 for(const key of views)$('#'+key).setAttribute('aria-pressed',String(mode===key))
 grid.classList.toggle('body',mode==='body')
 input.value=String(n)
 if(n===page&&job&&!force){
  job.items.forEach(display)
  return
 }
 clear()
 page=n
 alert.hidden=true
 const start=(page-1)*perPage
 document.querySelectorAll('.prev').forEach(button=>button.disabled=page===1)
 document.querySelectorAll('.next').forEach(button=>button.disabled=page===last)
 $('#range').textContent='Wybierz postać, aby zmienić jej proporcje w kreatorze.'
 document.title='Mieszkańcy · '+page+' z '+last+' · Warszawa'
 status.textContent='Podglądy 0 / '+Math.min(count-start,perPage)
 const task={items:Array.from({length:Math.min(count-start,perPage)},(_,k)=>card(start+k)),controller:new AbortController()}
 job=task
 // Wait for the previous actor to release its shared textures before loading
 // another one, even when the user jumps through pages in quick succession.
 queue=queue.then(()=>renderPage(task)).catch(e=>{
  console.error(e)
  if(task!==job)return
  status.textContent=''
  warn('Nie udało się przygotować podglądu.')
 })
}
function go(n,view=mode){
 n=Math.min(last,Math.max(1,Math.trunc(n)||1))
 const url=new URL(location.href)
 url.searchParams.set('p',n)
 if(view==='body')url.searchParams.set('view','body')
 else url.searchParams.delete('view')
 if(page===n)history.replaceState(null,'',url)
 else {history.pushState(null,'',url);window.scrollTo(0,0)}
 draw(n,view)
}
function restore(){
 const params=new URLSearchParams(location.search)
 const n=Math.min(last,Math.max(1,Math.trunc(Number(params.get('p')))||1))
 draw(n,params.get('view')==='body'?'body':'portrait')
}
for(const key of views)$('#'+key).onclick=()=>go(page,key)
document.querySelectorAll('.prev').forEach(button=>button.onclick=()=>go(page-1))
document.querySelectorAll('.next').forEach(button=>button.onclick=()=>go(page+1))

$('.page').onsubmit=e=>{e.preventDefault();go(input.valueAsNumber);input.blur()}
input.onfocus=()=>input.select()
input.onblur=e=>{
 if(!e.relatedTarget?.closest('button')&&input.value&&input.valueAsNumber!==page)go(input.valueAsNumber)
 else input.value=String(page)
}
$('#alert button').onclick=()=>draw(page,mode,true)
addEventListener('keydown',e=>{
 if(e.target===input||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return
 if(e.key==='ArrowLeft'&&page>1)go(page-1)
 if(e.key==='ArrowRight'&&page<last)go(page+1)
})
addEventListener('popstate',restore)
addEventListener('pagehide',()=>{
 clear()
 studio?.dispose()
 studio=null
})
addEventListener('pageshow',e=>{if(e.persisted)restore()})
restore()
