import {Vector3} from 'three'
import {Przyziemie} from '../../miasto-src/src/people/przyziemie.js'
import {decode,encode,recipe,localDetail,modelDetail} from './engine.mjs'
import {createVisitor} from './game.mjs'

// Współrzędne v38. Controls.yaw to kąt kamery w radianach, ze znakiem
// odwrotnym do parametru URL. Pochylenie głowy gracza nie skraca dystansu.
export function sidewalk(mover,yaw,collision){
 const x=mover.x-2.6*Math.sin(yaw),z=mover.z-2.6*Math.cos(yaw)
 const p=collision.findFree(x,z,.38,2.05,mover.y)
 const position=new Vector3(p.x,collision.floor(p.x,p.z,mover.y),p.z)
 return {position,yaw:Math.atan2(mover.x-p.x,mover.z-p.z)}
}

function navigation(){
 const box=document.createElement('div')
 box.id='kreator-miasto'
 box.style.cssText='position:fixed;right:14px;bottom:40px;z-index:5;display:grid;justify-items:end;gap:7px;max-width:min(300px,66vw);font:500 14px/1.35 "Helvetica Neue",Helvetica,Arial,sans-serif'
 const link=document.createElement('a')
 link.textContent='← Wróć do kreatora'
 link.style.cssText='padding:9px 14px;border-radius:4px;background:#12377e;color:white;font-weight:600;text-decoration:none;box-shadow:0 2px 6px #09153133'
 link.title='Naciśnij Esc, aby uwolnić kursor'
 const message=document.createElement('span')
 message.setAttribute('role','status')
 message.style.cssText='background:#f7f5f0f2;color:#1d2430;padding:7px 12px;border-radius:4px'
 box.append(message,link)
 document.body.append(box)
 return {box,link,status(text=''){message.hidden=!text;message.textContent=text}}
}

// Zostaw przejście dla pieszych. Posty należą do symulacji i nie przechowują
// referencji do modeli. Zapamiętujemy tylko nasze wpisy na czas wizyty.
function reserve(walkers,p){
 const records=[]
 walkers.post(p.x,p.z,.48)
 for(const bucket of walkers.posts.values()){
  const entry=bucket.at(-1)
  if(entry&&entry[0]===p.x&&entry[1]===p.z&&entry[2]===.48)records.push([bucket,entry])
 }
 return ()=>{
  for(const [bucket,entry] of records){
   const i=bucket.indexOf(entry)
   if(i>=0)bucket.splice(i,1)
  }
 }
}

/**
 * Punkt integracji v38, aktywowany tylko przez ?kreator=1#KOD.
 * Wywołanie następuje po goTo, przed pierwszą klatką. Po przygotowaniu
 * symulacji przekaż jej walkers do reserve. Zacienienie pod butami pochodzi
 * z tej samej warstwy, co cienie kontaktowe miejskich przechodniów.
 */
export function cityPreview({scene,camera,controls,mover,collision,engine}){
 const at=sidewalk(mover,controls.yaw,collision),ui=navigation()
 const contacts=new Przyziemie(scene,1)
 const p={...at.position,ang:Math.PI*.5-at.yaw}
 let visitor,feet,release,disposed=false
 function state(key,value){
  ui.box.dataset.state=key
  if(key==='away')feet=null
  if(key==='ready'){
   const v=new Vector3()
   feet={root:value.root,feet:['LeftFoot','RightFoot'].map(name=>value.skeleton.getBoneByName(name))}
   feet.ankle=feet.feet[0].getWorldPosition(v).y-p.y
   ui.box.dataset.detail=String(value.detail)
  }else if(key==='error'){
   console.warn('Postać z kreatora',value)
   ui.status('Nie udało się wczytać postaci. Ponawiam próbę…')
   return
  }
  ui.status(key==='loading'?'Wczytuję postać…':'')
 }
 function restore(){
  visitor?.dispose()
  visitor=null
  feet=null
  contacts.reset()
  const chosen=new URLSearchParams(location.search).get('detal')
  const detail=chosen===null?localDetail():modelDetail(+chosen)
  const returnTo=detail?'../?detal='+detail:'../'
  ui.link.href=returnTo
  let settings
  try{
   const code=location.hash.slice(1)
   settings=code?decode(code):recipe()
   ui.link.href=returnTo+'#'+encode(settings)
  }catch{
   ui.box.dataset.state='invalid'
   ui.status('Nieprawidłowy kod postaci. Wybierz postać w kreatorze.')
   return
  }
  visitor=createVisitor({scene,settings,detail,...at,engine,baseURL:'../',onState:state})
 }
 function update(dt){
  visitor?.update(dt,camera)
  contacts.reset()
  if(!visitor?.actor||!feet)return
  contacts.actor(feet,p,false)
  contacts.flush()
 }
 function leave(event){if(!event.persisted)dispose()}
 function dispose(){
  if(disposed)return
  disposed=true
  removeEventListener('pagehide',leave)
  removeEventListener('hashchange',restore)
  release?.()
  visitor?.dispose()
  visitor=null
  feet=null
  contacts.mesh.removeFromParent()
  contacts.mesh.geometry.dispose()
  contacts.mesh.material.dispose()
  ui.box.remove()
 }
 addEventListener('pagehide',leave)
 addEventListener('hashchange',restore)
 restore()
 return {update,dispose,reserve(walkers){if(!disposed)release??=reserve(walkers,at.position)},
         get visitor(){return visitor}}
}
