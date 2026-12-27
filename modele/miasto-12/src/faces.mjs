import * as T from 'three'
import {createEngine,faces,recipe,encode} from './engine.mjs'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const engine=createEngine()
const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.01,6)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setSize(474,474)
renderer.toneMapping=T.ACESFilmicToneMapping
const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
scene.environment=pm.fromScene(room,.05).texture;scene.environmentIntensity=.48;room.dispose();pm.dispose()
for(const [x,y,z,c,i] of [[-2,4,4,0xffe6d3,1.8],[3,2,-2,0xffddb5,2.1],[2,1,2,0xd4e7ff,.63]]){
 const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)
}
scene.add(new T.HemisphereLight(0xfffaf7,0xb7abb6,.79))
const board=document.querySelector('main'),status=document.querySelector('output')
const pages=['01 – 16','17 – 32','33 – 48','49 – 64','Mieszanie']
const page=Math.max(0,Math.min(4,parseInt(new URLSearchParams(location.search).get('p'),10)||0))
for(const [i,text] of pages.entries()){
 const a=document.createElement('a');a.textContent=text;a.href='?p='+i
 if(page===i)a.className='active'
 document.querySelector('nav').append(a)
}
async function run(){
 const css=['#526b66','#606476','#796257','#575e6b']
 for(let i=0;i<16;i++){
  const pair=[[0,2],[6,3],[36,37],[33,38]][Math.floor(i/4)]
  const idx=page===4?pair[0]:page*16+i
  const f=faces[idx],other=page===4?faces[pair[1]]:f,mix=i%4/3
  const r=recipe({base:f.family,face:f.id,second:other.id,mix,style:f.family==='f'?'bun':'crop',hairColor:'#654331',top:'tee',topColor:'#29403e'})
  const a=await engine.create(r);a.sample(0,'pose','natural',0)
  scene.add(a.root);a.root.updateMatrixWorld(true)
  const target=a.root.getObjectByName('LeftEye').getWorldPosition(new T.Vector3()).lerp(a.root.getObjectByName('RightEye').getWorldPosition(new T.Vector3()),.5)
  target.y-=.012
  camera.position.copy(target).add(new T.Vector3(.058,.012,f.family==='f'?.662:.718))
  camera.lookAt(target);renderer.render(scene,camera)
  const tile=document.createElement('a'),img=document.createElement('img'),label=document.createElement('span')
  img.src=renderer.domElement.toDataURL('image/webp',.94);img.alt=f.label
  tile.style.setProperty('--bg',css[Math.floor(i/4)]);tile.href='./#'+encode(r)
  label.textContent=page===4?(i%4===0?f.label:i%4===3?other.label:Math.round(100*(1-mix))+' / '+Math.round(100*mix)):String(idx+1).padStart(2,'0')+'   '+f.label
  tile.append(img,label);board.appendChild(tile);a.dispose()
  status.textContent=(i+1)+' / 16'
  await new Promise(resolve=>requestAnimationFrame(resolve))
 }
 engine.dispose();renderer.dispose()
}
run().catch(e=>{status.textContent=e.message;console.error(e)})
