import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {modelDetail,modelQualities,localDetail} from './quality.mjs'
import {generateResidents,createPopulation} from './crowd.mjs'
import {wardrobeModels as original,loadWardrobeModel as loadDesign} from './closet.mjs'
import {createClosetPanel,editedCloset} from './closet-panel.mjs'
import {outfit,readOutfit,wardrobePanel,applyOutfit} from './wardrobe-panel.mjs'
const $=q=>document.querySelector(q),area=$('#photo'),labels=$('#names'),notice=$('#notice2')
const query=new URLSearchParams(location.search)
const residents=generateResidents(),cast=[...original,...residents]
const perPage=5,pages=Math.ceil(residents.length/perPage)
const pageId=n=>'mieszkancy-'+(n+1)
const batches=Object.fromEntries(Array.from({length:pages},(_,i)=>[pageId(i),residents.slice(perPage*i,perPage*(i+1)).map(c=>c.id)]))
const batchOf=id=>Object.keys(batches).findIndex(k=>id===k||batches[k].includes(id))
const groups={...batches,miasto:['A02','B08','B09'],dziesiatka:['A06','A11','B11','B03','B04','C05','C06','C07','D10','C09'],kawiarnia:['A07','A13','C02'],ulica:['A01','C04','B07'],nowi:['H08','G04','B10'],rowery:['D09','D15'],sasiedzi:['H07','G02'],duet:['A10','A12'],denim:['A09','C03']}
const together=()=>shown==='grupa'||Object.hasOwn(groups,shown)
const selected=i=>shown==='grupa'?i<original.length:(groups[shown]?.includes(cast[i].id)??(cast[i].id===shown))
let shown=Object.hasOwn(groups,query.get('postac'))||cast.some(c=>c.id===query.get('postac'))?query.get('postac'):'grupa'
let level=query.has('detal')?modelDetail(+query.get('detal')):localDetail()
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,mode='front',angle=0,zoom=1
const rack=$('#rack'),toggle=$('#toggleRack'),narrow=matchMedia('(max-width:680px)')
let rackOpen=!narrow.matches
const move=$('#move')
const rideOption=move.querySelector('[value=cycle]')
const restOption=move.querySelector('[value=rest]')
const canRide=()=>shown==='rowery'||cast.some(c=>c.id===shown&&c.bike)
const hasJewelry=()=>['A06','B03','B10','D09','H07'].includes(shown)
const rides=()=>canRide()&&move.value==='cycle'
const rests=()=>['D09','D10'].includes(shown)&&move.value==='rest'
const sampleTime=i=>rides()?time+(cast[i].id==='D14'?i*.26:1.04):time+i*.26
if(canRide()&&query.get('ruch')==='cycle')move.value='cycle'
if(['D09','D10'].includes(shown)&&query.get('ruch')==='rest')move.value='rest'
if(query.get('widok')==='buty'&&!together()){mode='shoes';angle=1.1}
if(query.get('widok')==='portret')mode='detail'
if(query.get('widok')==='bizuteria'&&hasJewelry())mode='jewelry'
const person=$('#person'),group=$('#group')
for(const c of [...original].sort((a,b)=>a.name.localeCompare(b.name,'pl')))person.add(new Option(c.name,c.id))
const section=document.createElement('optgroup')
section.label='Mieszkańcy'
for(const c of residents)section.append(new Option(c.id+' · '+c.name,c.id))
person.append(section)
const pageMenu=$('#batch')
for(const [id,ids] of Object.entries(batches))pageMenu.add(new Option(ids[0].slice(1)+'–'+ids.at(-1).slice(1),id))
pageMenu.onchange=()=>choose(pageMenu.value)
for(const button of document.querySelectorAll('[data-step]'))button.onclick=()=>{
 const page=(batchOf(shown)+pages+Number(button.dataset.step))%pages
 choose(pageId(page))
}
for(const [id,ids] of Object.entries(groups)){
 if(id==='miasto'||batches[id])continue
 group.add(new Option(ids.map(id=>cast.find(c=>c.id===id).name).join(', '),id))
}
for(const menu of [person,group])menu.onchange=()=>choose(menu.value)
const edits=Object.fromEntries(cast.map(c=>[c.id,readOutfit(c.id,query)]))
const custom=Object.fromEntries(cast.map(c=>[c.id,editedCloset(c.id,query)]))
const population=createPopulation(),closet=population.closet,panel=createClosetPanel()
const say=text=>{const el=$('#closet-note');if(el)el.textContent=text}
let attempt=0
async function changeWear(next){
 const id=shown,i=cast.findIndex(c=>c.id===id),actor=actors[i],ticket=++attempt
 const old=custom[id]
 custom[id]=next;refreshPanel();say('Dopasowuję…')
 try{
  if(actor){
   if(!await closet.dress(actor,next))return
   if(ticket!==attempt||shown!==id)return
   refreshPanel();layout()
  }else load()
  updateAddress()
 }catch(e){
  if(ticket!==attempt||shown!==id)return
  custom[id]=old;refreshPanel();say('Nie udało się dopasować. '+e.message)
 }
}
function refreshPanel(){
 const page=batchOf(shown)
 $('#residents').hidden=page<0
 $('#residents [data-step="0"]').hidden=together()
 person.options[0].textContent=page<0?'Postacie · 38':'Wybierz osobę'
 pageMenu.value=pageId(Math.max(0,page))
 group.hidden=page>=0
 person.value=together()?'':shown
 group.value=Object.hasOwn(groups,shown)&&shown!=='miasto'?shown:''
 toggle.hidden=together()
 rideOption.hidden=!canRide()
 restOption.hidden=!['D09','D10'].includes(shown)
 if(restOption.hidden&&move.value==='rest')move.value='pose'
 $('[data-angle=shoes]').hidden=toggle.hidden
 $('[data-angle=jewelry]').hidden=!hasJewelry()
 if(rideOption.hidden&&move.value==='cycle')move.value='pose'
 toggle.setAttribute('aria-pressed',String(rackOpen))
 rack.hidden=toggle.hidden||!rackOpen
 if(rack.hidden)return
 panel(rack,shown,custom[shown],changeWear,section=>wardrobePanel(section,shown,edits[shown],(value,slider)=>{
  edits[shown]=value
  const actor=actors[cast.findIndex(c=>c.id===shown)]
  if(actor){
   if(!slider&&!actor.catalogOutfit)closet.clear(actor)
   applyOutfit(actor,value)
   if(!slider&&(actor.catalogOutfit||Object.keys(custom[shown]).length))closet.dress(actor,custom[shown]).then(()=>layout()).catch(e=>{notice.value=e.message})
  }
  if(value.bag&&(rides()||rests())||actor?.cup&&actor.cup.visible!==actor.cup.userData.enabled||actor?.board&&actor.board.visible!==value.board)move.value='pose'
  if(!value.bag&&mode==='bag'){mode='front';angle=0}
  if(!slider)refreshPanel()
  updateAddress();layout()
 },()=>{
  if(rides()||rests()){move.value='pose';updateAddress()}
  mode='bag';angle=edits[shown].bag.hand==='right'?1.01:-1.01;zoom=1
  if(narrow.matches){rackOpen=false;refreshPanel()}
  layout()
 }),refreshPanel,say,edits[shown],cast.find(c=>c.id===shown)?.outfit)
}
toggle.onclick=()=>{rackOpen=!rackOpen;refreshPanel();layout()}
narrow.onchange=()=>{rackOpen=!narrow.matches;refreshPanel()}
refreshPanel()
let actors=[],time=0,last=0,dirty=true,serial=0
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
const canvas=renderer.domElement
area.prepend(canvas)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,18)
const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pm.fromScene(room,.06)
scene.environment=env.texture;scene.environmentIntensity=.37;room.dispose();pm.dispose()
for(const [x,y,z,c,i] of [[-2.6,4.7,3.8,0xffeee0,2.38],[1.9,3,-2.3,0xffe6c6,3],[2.5,1.9,2.5,0xd4e7ff,.72]]){
 const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);l.target.position.y=1
 scene.add(l,l.target)
 if(x<0){
  l.castShadow=true;l.shadow.mapSize.set(2048,2048)
  Object.assign(l.shadow.camera,{top:2.1,bottom:-2.1,left:-2.6,right:2.6,near:.5,far:12})
  l.shadow.normalBias=.0014;l.shadow.bias=-.00015;l.shadow.intensity=.7
 }
}
scene.add(new T.HemisphereLight(0xfffaf7,0x89767c,.7))
const ground=new T.Mesh(new T.PlaneGeometry(16,16),new T.ShadowMaterial({opacity:.2}))
ground.rotation.x=-Math.PI*.5;ground.position.y=-.003;ground.receiveShadow=true;scene.add(ground)
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
function discard(items){for(const a of items)if(a){a.root.removeFromParent();a.dispose()}}
// Acquire exactly the rigs requested by the current view. An in-flight
// request can finish after a second selection. Only release what it owns.
async function load(){
 const req=++serial,next=[],fresh=[],detail=level
 notice.value='Przygotowuję przymiarkę…'
 try{
  for(const [i,c] of cast.entries()){
   if(!selected(i))continue
   if(actors[i]?.detail===detail){next[i]=actors[i];continue}
   const model=c.body?await population.create(c,{detail,changes:custom[c.id]}):await loadDesign(c,path=>loader.loadAsync(path),detail)
   fresh.push(model)
   if(serial!==req){discard(fresh);return}
   next[i]=model
  }
  for(const [i,a] of next.entries())if(a&&fresh.includes(a)){
   const id=cast[i].id
   applyOutfit(a,edits[id])
   let current
   do{
    current=custom[id]
    await closet.dress(a,current)
    if(serial!==req){discard(fresh);return}
   }while(custom[id]!==current)
  }
 }catch(e){discard(fresh);if(serial===req)notice.value='Nie udało się złożyć postaci. '+e.message;return}
 discard(actors.filter((a,i)=>a!==next[i]));actors=next
 for(const a of fresh)scene.add(a.root)
 notice.value='';layout()
}
// The full gallery can span several rows. Share the scene, camera and
// light rig across scissor rectangles, keeping portraits cropped per row.
let gallery=[]
function layout(){
 const w=area.clientWidth,total=area.clientHeight
 if(!w||!total)return
 renderer.setSize(w,total,false)
 const visible=cast.map((c,i)=>i).filter(selected)
 const count=visible.length,portrait=mode==='detail'
 const foot=mode==='shoes',neck=mode==='jewelry'
 let rows=count===perPage&&batchOf(shown)>=0&&w<total*1.35?2:1
 if(count>=8){
  let best=0
  for(let n=1;n<=Math.min(count,8);n++){
   const height=total/n
   const score=Math.min(height,w/Math.ceil(count/n)*(portrait?1.16:2.39))*(1-.017*n)
   if(score>best){rows=n;best=score}
  }
 }
 const columns=Math.ceil(count/rows),h=total/rows
 gallery=Array.from({length:rows},()=>[])
 const fit=neck?.4:foot?.59:mode==='bag'?.63:portrait?.71:shown==='D01'?1.69:rests()?1.59:rides()?2.10:shown==='grupa'?1.09:count>=8?.87:count===perPage?.82:1.04
 const span=Math.max(batchOf(shown)>=0&&together()&&!portrait?2.36:0,neck?.43:foot?.46:mode==='bag'?.72:portrait?.8:rests()?1.94:rides()?2.32:count>=8?2.36:2.12,columns*fit*h/w)/zoom
 const vw=span*w/h,step=Math.min(vw/columns,portrait?.68:rides()?2.04:['miasto','dziesiatka','kawiarnia','ulica','nowi'].includes(shown)?.89:1.13)
 const eye=count===1?actors[visible[0]]?.eye||1.56:1.55
 const y=foot?.14:portrait?eye-.137:(batchOf(shown)>=0&&together()?.915:rides()?.98:.93)-Math.min(.11,span*16/h)
 if(rests()&&!portrait&&!foot){
  const focus=new T.Vector3(mode==='front'?Math.min(.36,vw*.149):0,.285,.15)
  camera.position.copy(focus).add(new T.Vector3(0,7,5.3));camera.lookAt(focus)
 }else{camera.position.set(0,y+.34,7);camera.lookAt(0,y,0)}
 Object.assign(camera,{top:span/2,bottom:-span/2,left:-vw/2,right:vw/2});camera.updateProjectionMatrix()
 labels.replaceChildren()
 let sum=0
 for(let i=0;i<actors.length;i++){
  const a=actors[i],j=visible.indexOf(i),c=cast[i]
  if(!a)continue
  a.root.visible=j!==-1
  if(j===-1)continue
  const row=Math.floor(j/columns)
  gallery[row].push(a)
  const width=Math.min(columns,count-row*columns)
  const x=(j%columns-(width-1)/2)*step
  a.root.position.set(x+(!portrait&&c.id==='A12'&&edits.A12.board&&move.value==='pose'&&shown!=='grupa'?.098:0),portrait?eye-a.eye:0,0)
  a.sample(sampleTime(i),move.value)
  const button=document.createElement('button')
  button.textContent=c.name
  const e=edits[c.id]
  const small=document.createElement('small')
  small.textContent=c.id==='A02'&&!e.sweater?'Biała bluzka':c.id==='B08'&&!e.camo?'Czerń i oliwka':c.id==='B09'&&!e.plaid?'Ruda flanela':c.id==='A13'&&e.apron?'KĘS · barista':c.id==='C02'&&!e.jacket?'Szara dzianina':c.id==='A01'&&!e.jacket?'Biel i jasny denim':
   c.id==='C04'?(e.jacket?'Kurtka robocza':'Koszulka z guzikami')+(e.tools?' · pas narzędziowy':''):
   c.id==='B07'?(rides()?'LOTNA · BMX':e.delivery?'Kurier · Pęd':'Bluza i luźny denim'):
   c.id==='G04'&&!e.sweater?'Koszula w kratę':c.id==='H08'&&!e.apron?'Kwiecista sukienka':c.id==='B10'&&!e.flannel?'Zawsze do świtu':c.id==='G02'&&!e.overalls?'Flanela i spodnie robocze':c.id==='H07'&&!e.pearls?'Granat w groszki':rests()?'Przerwa po trasie':rides()?({D10:'LOTNA · szosa',D09:'LOTNA · szosa',D15:'GLINA · gravel',D14:'S‑WROTKI · MTB'})[c.id]:c.id==='D01'&&!e.bib?'Trening biegowy':e.jacket===false||e.cardigan===false?'Koszula · '+({white:'biała',ink:'atrament',plaid:'krata',oxford:'prążki'})[e.shirt]:c.id==='G01'&&!e.scarf?'Rdzawa kurtka':c.text
  if(c.body)small.textContent=c.text
  if(Object.keys(custom[c.id]).length)small.textContent='Własny zestaw'
  button.append(small)
  button.style.cssText='position:absolute;bottom:'+Math.round((rows-1-row)*h+(rows>1?1:12))+'px;left:'+(50+100*x/vw)+'%;transform:translateX(-50%)'
  button.onclick=()=>choose(c.id)
  const slot=step*w/vw
  if(count>=5&&(slot<130||h<420)||count>=8&&slot<187)small.hidden=true
  if(count>=5)Object.assign(button.style,{padding:'1px',fontSize:slot<91?'11px':'13px'})
  if(zoom<=1&&!portrait&&!neck&&mode!=='bag'&&!foot&&(count<8||slot>=54&&h>147))labels.append(button)
  a.root.traverseVisible(m=>{if(m.isMesh)sum+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3})
 }
 for(const b of document.querySelectorAll('[data-show]'))b.setAttribute('aria-pressed',String(b.dataset.show===shown||b.dataset.show===pageId(0)&&batchOf(shown)>=0))
 for(const b of document.querySelectorAll('[data-angle]'))b.setAttribute('aria-pressed',String(b.dataset.angle===mode))
 $('#count').textContent=sum?sum.toLocaleString('pl-PL')+' trójkątów':''
 dirty=true
}
function updateAddress(){
 const url=new URL(location.href)
 if(shown==='grupa')url.searchParams.delete('postac')
 else url.searchParams.set('postac',shown)
 url.searchParams.set('detal',level)
 if(rides()||rests())url.searchParams.set('ruch',move.value)
 else url.searchParams.delete('ruch')
 if(mode==='shoes')url.searchParams.set('widok','buty')
 else if(mode==='jewelry')url.searchParams.set('widok','bizuteria')
 else if(mode==='detail')url.searchParams.set('widok','portret')
 else url.searchParams.delete('widok')
 for(const c of cast){
  if(Object.keys(custom[c.id]).length)url.searchParams.set('g'+c.id,JSON.stringify(custom[c.id]))
  else url.searchParams.delete('g'+c.id)
  const value=JSON.stringify(edits[c.id])
  if(value===JSON.stringify(outfit(c.id)))url.searchParams.delete(c.id)
  else url.searchParams.set(c.id,value)
 }
 history.replaceState(null,'',url)
}
function choose(id){shown=id;zoom=1;if(id==='rowery'){move.value='cycle';time=0}if(mode==='bag'||mode==='shoes'&&together()||mode==='jewelry'&&!hasJewelry()){mode='front';angle=0}refreshPanel();updateAddress();layout();load()}
for(const b of document.querySelectorAll('[data-show]'))b.onclick=()=>choose(b.dataset.show)
for(const b of document.querySelectorAll('[data-angle]'))b.onclick=()=>{
 mode=b.dataset.angle;zoom=1
 if(mode!=='spin')angle=mode==='back'?Math.PI:mode==='side'?Math.PI/2:mode==='shoes'?1.1:0
 else{paused=false;syncPause()}
 updateAddress();layout()
}
const select=$('#detail')
for(const [id,label] of modelQualities.entries())select.add(new Option(label,String(id)))
select.value=String(level);select.onchange=()=>{level=+select.value;updateAddress();load()}
function syncPause(){
 $('#pause').textContent=paused?'▶':'Ⅱ'
 $('#pause').setAttribute('aria-label',paused?'Wznów ruch':'Wstrzymaj ruch')
}
syncPause()
$('#pause').onclick=()=>{paused=!paused;syncPause()}
move.onchange=()=>{
 time=0;paused=false;syncPause()
 if((rides()||rests())&&mode==='bag'){mode='front';angle=0}
 updateAddress();layout()
}
let drag
canvas.onpointerdown=e=>{drag=[e.clientX,angle];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
 if(!drag)return
 if(mode!=='detail'&&mode!=='free'&&mode!=='shoes'&&mode!=='bag'&&mode!=='jewelry'){mode='free';layout()}
 angle=drag[1]+(e.clientX-drag[0])*.012;dirty=true
}
canvas.onlostpointercapture=()=>{drag=null}
canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-.001*e.deltaY),.72,together()?1.09:1.45);layout()}
const observer=new ResizeObserver(layout);observer.observe(area)
renderer.setAnimationLoop(now=>{
 if(document.hidden&&!dirty)return
 const dt=Math.max(0,Math.min(.066,(now-last)/1000))
 if(!dirty&&(paused||dt<1/31))return
 last=now
 if(!paused){time+=dt;if(mode==='spin')angle+=dt*.62}
 let heads=0
 const center=new T.Vector3()
 for(const [i,a] of actors.entries())if(a?.root.visible){
  const c=cast[i]
  a.root.rotation.y=angle+(mode==='front'?(shown==='grupa'?(c.id==='D01'?1.09:Math.sin(i*1.6)*.18):shown==='sasiedzi'?(c.id==='H07'?.083:-.18):shown==='denim'?(c.id==='A09'?-.04:-.08):shown==='duet'?(c.id==='A10'?-.035:.05):rides()?(['D09','D10'].includes(c.id)?.82:c.id==='D15'?.57:-1.03):i===0?.28:i===1?.26:0):0)
  a.sample(sampleTime(i),move.value)
  if(mode==='jewelry'){
   const q=a.skeleton.getBoneByName('Neck').getWorldPosition(new T.Vector3())
   q.add(new T.Vector3(0,c.id==='D09'?-.065:-.035,.059).applyQuaternion(a.root.quaternion))
   center.add(q);heads++
  }else if(mode==='shoes'||(rides()||rests())&&mode==='detail'){
   const q=a.skeleton.getBoneByName(mode==='shoes'?(a.recipe.source==='A09'?'LeftFoot':'RightFoot'):'Head').getWorldPosition(new T.Vector3())
   if(mode==='shoes')q.add(new T.Vector3(.012,a.recipe.source==='A09'?.105:.002,.062).applyQuaternion(a.root.quaternion))
   else q.y-=.08
   center.add(q);heads++
  }else if(mode==='bag'&&a.bag){
   const q=a.root.localToWorld(a.bag.group.position.clone())
   q.y-=a.bag.dims.drop+a.bag.dims.height*.22
   camera.position.copy(q).add(new T.Vector3(0,1.3,7));camera.lookAt(q)
  }
 }
 if(heads){
  center.divideScalar(heads)
  camera.position.copy(center).add(new T.Vector3(0,mode==='shoes'?2.17:mode==='jewelry'?(rides()?-.24:1.55):rests()?3.3:.32,7));camera.lookAt(center)
 }
 if(gallery.length<2)renderer.render(scene,camera)
 else{
  const w=area.clientWidth,h=area.clientHeight
  renderer.setScissorTest(true)
  for(const [row,members] of gallery.entries()){
   if(!members.length)continue
   const lo=Math.round(h*(1-(row+1)/gallery.length)),hi=Math.round(h*(1-row/gallery.length))
   for(const a of actors)if(a)a.root.visible=members.includes(a)
   renderer.setScissor(0,lo,w,hi-lo);renderer.setViewport(0,lo,w,hi-lo)
   renderer.render(scene,camera)
  }
  for(const row of gallery)for(const a of row)a.root.visible=true
  renderer.setScissorTest(false);renderer.setViewport(0,0,w,h)
 }
 dirty=false
})
addEventListener('pagehide',e=>{
 if(e.persisted)return
 ++serial;observer.disconnect();renderer.setAnimationLoop(null)
 discard(actors);population.dispose();env.dispose();ground.geometry.dispose();ground.material.dispose();renderer.dispose()
})
load()

