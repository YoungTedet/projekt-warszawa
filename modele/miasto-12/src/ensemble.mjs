import * as T from 'three'
import {localHairQuality} from './hair-quality.mjs'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createEngine,presets,recipe,encode,brows} from './engine.mjs'
const $=q=>document.querySelector(q),params=new URLSearchParams(location.search),brow=params.has('brwi')
const w=1920,h=1080,engine=createEngine({limit:8,hairQuality:localHairQuality()}),out=$('output')
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(w,h,false);renderer.toneMapping=T.ACESFilmicToneMapping
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,15)
renderer.shadowMap.enabled=!brow;renderer.shadowMap.type=T.PCFShadowMap
scene.background=new T.Color('#ffffff')
const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pm.fromScene(room,.05)
scene.environment=env.texture;scene.environmentIntensity=.28;room.dispose();pm.dispose()
for(const [x,y,z,c,i] of [[-2.45,3.2,4,0xffeade,2.85],[2,2.7,-2,0xffe3c2,4.2],[2,1,2,0xd4e7ff,.83]]){
 const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)
 if(x<0){
  l.castShadow=true;l.shadow.mapSize.set(2048,2048)
  l.shadow.normalBias=.0015;l.shadow.bias=-.00014;l.shadow.radius=4
  l.shadow.intensity=.72
  Object.assign(l.shadow.camera,{top:1.55,bottom:-1.55,left:-1.5,right:1.5,near:1,far:10})
 }
}
scene.add(new T.HemisphereLight(0xfffaf7,0xb7abb6,.48))

const cast=['D16','H02','A03']
const index=new Map(presets.map(({recipe:r})=>[r.source,
 !brow&&params.get('fryzura')==='cascade'&&r.source==='A03'?recipe({...r,style:'cascade'}):r]))
const poses=[
 [690,288,.28,-.091,'happy','wave',-2,4],
 [1237,340,-.31,.12,'doubt','explain',-9,6],
 [920,454,-.11,-.085,'playful','pose',-3,-2]
]
$('#lineup').textContent=brow?'':cast.map(id=>id+' '+presets.find(x=>x.recipe.source===id).label).join(' · ')
function focus(a){
 const joint=n=>a.root.getObjectByName(n).getWorldPosition(new T.Vector3())
 return joint('LeftEye').lerp(joint('RightEye'),.5)
}
const links=[]
async function run(){
 const canvas=renderer.domElement
 let actors=[]
 const count=brow?16:cast.length
 if(brow){renderer.setScissorTest(true);scene.background.set('#eff3f2')}
 for(let i=0;i<count;i++){
  out.value='Przygotowuję portrety · '+(i+1)+' / '+count
  const [x,y,yaw,roll,mood,gesture,gx,gy]=poses[i%poses.length]
  const p=brow?recipe({...index.get(['A03','D16','H02','A03'][Math.floor(i/4)]),brow:brows[(i+1)%16].id}):index.get(cast[i])
  const a=await engine.create(p)
  if(brow)a.sample(0,'pose','natural',.35)
  else a.sample(0.35+.015*i,gesture,mood,1,{x:gx,y:gy})
  scene.add(a.root);a.root.rotation.set(0,brow?0:yaw,brow?0:roll,'ZXY')
  const eye=focus(a)
  if(brow){
   const cx=i%4*480,cy=Math.floor(i/4)*270
   renderer.setViewport(cx,810-cy,478,268);renderer.setScissor(cx,810-cy,478,268)
   const z=a.scale*(p.base==='m'?.095:.088)
   Object.assign(camera,{top:z*9/16,bottom:-z*9/16,left:-z,right:z})
   camera.updateProjectionMatrix();camera.position.copy(eye).add(new T.Vector3(0,.01,4));renderer.render(scene,camera)
   links.push({x:cx+240,y:cy+135,p})
   a.dispose()
  }else{
   const scale=1360
   a.root.position.set((x-w/2)/scale,(h/2-y)/scale,i*.48).sub(eye)
   links.push({x,y,p})
   actors.push(a)
  }
 }
 if(!brow){
  const z=w/2720
  Object.assign(camera,{top:z*9/16,bottom:-z*9/16,left:-z,right:z})
  camera.updateProjectionMatrix();camera.position.set(0,0,9);renderer.render(scene,camera)
 }
 $('main').replaceChildren(canvas)
 canvas.onclick=e=>{
  const x=e.offsetX*w/canvas.clientWidth,y=e.offsetY*h/canvas.clientHeight
  const d=o=>(x-o.x)**2+(y-o.y)**2
  const item=links.slice().sort((a,b)=>d(a)-d(b))[0]
  location.href='./#'+encode(item.p)
 }
 for(const a of actors)a.dispose()
 engine.dispose();env.dispose();renderer.dispose()
}
$('#brow').onclick=()=>location.search='?brwi';$('#group').onclick=()=>location.search='?grupa'
$(brow?'#brow':'#group').classList.add('active')
run().catch(e=>{out.textContent=e.message;console.error(e)})
