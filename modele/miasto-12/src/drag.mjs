import * as T from 'three'
import {labels} from './panels.mjs'
const v=()=>new T.Vector3()
export function installDrag(canvas,camera,controls,actor,ui,read,write,remember){
 const button=document.querySelector('#edit'),tip=document.querySelector('#region')
 const picker=new T.Raycaster(),uv=new T.Vector2()
 let active=false,drag=null,last=0
 function hit(e){
  const a=actor()
  if(!a)return
  const box=canvas.getBoundingClientRect()
  uv.set((e.clientX-box.left)*2/box.width-1,1-(e.clientY-box.top)*2/box.height)
  picker.setFromCamera(uv,camera)
  const meshes=[]
  a.root.traverse(m=>{
   if(!m.isSkinnedMesh||!m.visible||m.name.startsWith('Hair_')||['Frames','Lens'].includes(m.name))return
   if(m.morphTargetDictionary||ui.tab()!==1)meshes.push(m)
  })
  const hit=picker.intersectObjects(meshes,false)[0]
  if(!hit)return
  const p=hit.point
  const left=a.rig.getObjectByName('LeftEye').getWorldPosition(v()),right=a.rig.getObjectByName('RightEye').getWorldPosition(v())
  const dir=left.clone().sub(right).normalize()
  const origin=left.lerp(right,.5),d=p.clone().sub(origin).divideScalar(a.scale)
  const x=d.dot(dir),w=Math.abs(x)
  const y=d.y/(a.recipe.base==='m'?1.18:1)
  const ratio=a.root.worldToLocal(p.clone()).y/(a.recipe.height*.01)
  let pair,face=false
  if(hit.object.morphTargetDictionary&&y>-.12){
   face=true
   if(y>.026)pair=['width','length']
   else if(y>.009)pair=['browArch','brows']
   else if(w>.014&&y>-.014)pair=['spacing','eyes']
   else if(w<.016&&y>-.045)pair=['noseWidth','nose']
   else if(w>.029&&y>-.05)pair=['cheeks','width']
   else if(w<.029&&y>-.069)pair=['mouth','lips']
   else pair=['jaw','chin']
  }else if(ratio>.75)pair=[w>.21?'arms':'shoulders','chest']
  else if(ratio>.61)pair=[w>.18?'arms':'waist','belly']
  else if(ratio>.49)pair=['hips','legs']
  else if(ratio>.29)pair=['thighs','legs']
  else if(ratio>.10)pair=['calves','legs']
  else pair=['feet','height']
  return {pair,face,sign:uv.x<0?-1:1}
 }
 function hint(info){
  tip.textContent=info?'↔ '+labels[info.pair[0]]+'　↕ '+labels[info.pair[1]]:active?'Przeciągnij wybrany fragment postaci':''
 }
 function toggle(on){
  active=on;canvas.style.cursor=on?'crosshair':'grab'
  button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on))
  controls.enabled=!on;drag=null;hint()
 }
 button.onclick=()=>toggle(!active)
 addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
 canvas.addEventListener('pointerdown',e=>{
  if(!active)return
  const info=hit(e);if(!info)return
  if(info.face!== (ui.tab()===1))ui.open(info.face?1:0,false)
  hint(info);remember();drag={...info,x:e.clientX,y:e.clientY,r:read()}
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(!active)return
  if(!drag){if(performance.now()-last>85){hint(hit(e));last=performance.now()}return}
  const [kx,ky]=drag.pair,dy=drag.y-e.clientY
  const px=(e.clientX-drag.x)*drag.sign,py=dy*(ky==='chin'||ky==='length'?-1:1)
  write({...drag.r,[kx]:drag.r[kx]+px/92,[ky]:drag.r[ky]+py*(ky==='height'?.22:1/103)})
  ui.sync()
 })
 for(const key of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(key,()=>{drag=null;if(active)hint()})
 canvas.addEventListener('pointerleave',()=>{if(!drag&&active)hint()})
}
