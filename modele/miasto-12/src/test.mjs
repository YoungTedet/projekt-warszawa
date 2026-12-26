// node src/test.mjs --quick                 trzy osoby, oba LOD, wszystkie ruchy
// node src/test.mjs --full                  gęstsza kontrola ruchów i mimiki tej samej trójki
// node src/test.mjs --underwear             ten sam pełny test w bieliźnie
// node src/test.mjs --quick --underwear     skrócony test w bieliźnie
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {Box3,Vector3} from 'three'
import {createEngine,actions,expressions,recipe,presets,encode,decode,faces,tops,bottoms,modular,bySource} from './engine.mjs'
import {nodeLoad} from './read.mjs'
import {fittingDuration} from './fitting.mjs'
import {bake} from './export.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const args=new Set(process.argv.slice(2))
for(const arg of args)assert(['--quick','--full','--underwear'].includes(arg),'Nieznana opcja '+arg)
const quick=args.has('--quick'),underwear=args.has('--underwear')
assert(!(quick&&args.has('--full')),'Wybierz --quick lub --full')
const photos={A03:'P01/03',D16:'P04/16',H02:'P05/02'}
const cast=Object.keys(photos)
const start=performance.now(),limit=2
for(const key of ['pose','fitting','idle','wave','walk','run','explain','cheer','question','point']){
 assert(actions.some(a=>a.id===key),'Brak ruchu '+key)
}
const stats={mode:quick?'quick':'full',underwear,people:0,loaded:0,poses:0,baked:0,failed:0,
 triangles:[[Infinity,0],[Infinity,0]],minDet:1,maxBytes:0,peakRssMiB:0,actions:actions.map(a=>a.id)}
const checkFinite=(values,where)=>{
 for(let i=0;i<values.length;i++)if(!Number.isFinite(values[i]))assert.fail(where+' ['+i+'] = '+values[i])
}

// Utrwalamy kolejność poprzedniego zapisu, aby zmiana kolejności pól w obu
// funkcjach jednocześnie nie ukryła uszkodzenia istniejących linków.
const legacyKeys=`v base seed face blend height skin iris style hairColor glasses stubble top bottom topColor bottomColor shoes
 build waist hips shoulders jaw nose mouth brows cheeks eyes volume second mix chin tilt spacing
 legs thighs calves arms chest belly feet width browArch noseWidth noseTip lips corners length bridge browWeight chinDepth age
 fitness head brow browColor beard earrings browDensity stylize`.split(/\s+/)
assert.equal(legacyKeys.length,59)
const v63Keys=[...legacyKeys,'source','irisSize','lids','pupil']
const v67Keys=[...v63Keys,'hairLength','parting','waviness','roots']
const rows=existsSync('../src/list.txt')?readFileSync('../src/list.txt','utf8').trim().split(/\r?\n/)
 : null
const catalog=new Map([['A03',{name:'Łucja',base:'f',slot:'ac'}],['D16',{name:'Radek',base:'m',slot:'by'}],['H02',{name:'Władka',base:'f',slot:'cr'}]])
for(const id of cast){
 if(!rows)break
 const i=rows.findIndex(line=>line.startsWith(id+' '))
 assert(i>=0,'Brak wpisu '+id)
 const [,name,sex]=rows[i].split(/\s+/)
 const slot=String.fromCharCode(97+Math.floor(i/26),97+i%26)
 catalog.set(id,{name,base:sex[0],slot})
}
assert.deepEqual(presets.map(p=>p.recipe.source).sort(),cast)
assert.deepEqual([...bySource.keys()].sort(),cast)
const headIDs=new Set(faces.map(f=>f.id))
for(const {label,photo,recipe:r} of presets){
 const id=r.source,entry=catalog.get(id)
 assert(entry,'Nieznana postać '+id)
 assert.equal(label,entry.name,id)
 assert.equal(photo,photos[id],id)
 assert.equal(bySource.get(id)?.key,entry.base+'-photo'+entry.slot,id)
 assert(r.height>=135&&r.height<=201,id+' / wzrost')
 assert.equal(r.base,entry.base,id)
 for(const key of ['head','face','second'])assert(headIDs.has(r[key]),id+' / '+key)
 for(const [key,items] of [['top',tops],['bottom',bottoms]])assert(items.some(item=>item.id===r[key]),id+' / '+key)
 for(const [key,value] of Object.entries(r))if(typeof value==='number')assert(Number.isFinite(value),id+' / '+key)
 assert.deepEqual(Object.keys(r).slice(0,68),[...v67Keys,'hairSeed'],id)
 assert.equal(Object.keys(r).length,112,id+' / pola stroju, makijażu i sylwetki')
 assert.deepEqual(decode(Buffer.from(JSON.stringify(Object.values(r).slice(0,68))).toString('base64url')),r,id+' / zapis 68')
 assert.deepEqual(recipe(r),r,id)
 assert.deepEqual(recipe({source:id}),r,id+' / start')
 const code=encode(r)
 assert.match(code,/^[A-Za-z0-9_-]+$/)
 // JSON zapisuje obie postaci zera jako 0.
 assert.deepEqual(decode(code),JSON.parse(JSON.stringify(r)),id)
 const saved={...r,style:'waves',seed:86,pupil:.37}
 const v63=decode(Buffer.from(JSON.stringify(v63Keys.map(k=>saved[k]))).toString('base64url'))
 assert.deepEqual(v63,{...saved,hairLength:0,parting:0,waviness:0,roots:0,hairSeed:86},id+' / link 63')
 const styled={...v63,hairLength:.28,parting:-.22,waviness:.71,roots:-.43}
 const v67=decode(Buffer.from(JSON.stringify(v67Keys.map(k=>styled[k]))).toString('base64url'))
 assert.deepEqual(v67,styled,id+' / link bez hairSeed')
 assert.deepEqual(decode(encode({...styled,hairSeed:0})),{...styled,hairSeed:0},id+' / nowe pasma')
 // Dawne linki zawierały fryzurę modułową, bez nowej opcji source.
 const v60=[...legacyKeys,'source'].map(k=>r[k])
 const restored=decode(Buffer.from(JSON.stringify(v60)).toString('base64url'))
 assert.equal(restored.source,id);assert.equal(restored.eyes,r.eyes)
 assert.equal(restored.irisSize,r.irisSize);assert.equal(restored.lids,r.lids)
 const old=modular(r)
 const legacy=legacyKeys.map(k=>old[k])
 const previous=decode(Buffer.from(JSON.stringify(legacy)).toString('base64url'))
 assert.deepEqual(previous,{...JSON.parse(JSON.stringify(old)),irisSize:0,lids:0,pupil:0},id+' / link 59')
 stats.maxBytes=Math.max(stats.maxBytes,Buffer.byteLength(JSON.stringify(r)))
}
assert.throws(()=>decode('bad'))
assert.throws(()=>recipe({v:2}))
assert.equal(recipe({height:Infinity}).height,168)

const engine=createEngine({limit,load:nodeLoad})
const point=new Vector3()
const findFace=meshes=>meshes.find(m=>m.material.name==='Cera'&&m.morphTargetDictionary)
function verifyPaths(a,r,detail,show){
 const suffix=(detail?'-low':'')+'.glb',slot=catalog.get(r.source).slot
 const expected=['rigs/'+r.base+'-cast'+slot+suffix]
 if(show)expected.push('wardrobe/'+r.base+'-body'+slot+suffix)
 if(r.source==='A03'&&r.style==='source')expected.push('rigs/f-hair'+slot+suffix)
 assert.equal(a.underwear,show)
 assert.equal(a.clips[0].name,r.source+'_Spotkanie','Niezgodność zawartości GLB z adresem')
 assert.equal(a.clips[1].name,'Spacer')
 assert(['Bieg','Szybki marsz'].includes(a.clips[2].name),'Brak biegu lub szybkiego marszu')
 assert.deepEqual(a.paths,expected)
 assert.equal(!!a.root.getObjectByName('Body_0'),show)
 for(const path of a.paths){
  assert.match(path,/^(?:[\w-]+\/)+[\w-]+\.glb$/)
  assert.equal(path.endsWith('-low.glb'),!!detail,path)
  assert(existsSync('web/'+path),path)
 }
 assert.deepEqual(a.recipe,r)
 assert.deepEqual(a.root.userData.character,r)
 assert.equal(a.detail,detail)
}

function geometry(a){
 const meshes=[],names=new Set()
 const sk=a.skeleton
 assert.equal(sk.bones.length,69)
 assert.equal(new Set(sk.bones.map(b=>b.name)).size,69)
 for(const mat of sk.boneInverses)checkFinite(mat.elements,'Macierz wiązania')
 let triangles=0
 a.root.traverse(m=>{
  if(!m.isMesh)return
  names.add(m.name)
  const g=m.geometry,{position,skinIndex,skinWeight}=g.attributes
  assert(position?.count>0,m.name)
  assert(m.isSkinnedMesh&&m.skeleton===sk,'Szkielet '+m.name)
  assert.equal(skinIndex.count,position.count,m.name)
  assert.equal(skinWeight.count,position.count,m.name)
  for(const [name,attr] of Object.entries(g.attributes))checkFinite(attr.array,m.name+' / '+name)
  for(const group of Object.values(g.morphAttributes))for(const attr of group){
   assert.equal(attr.count,position.count,m.name)
   checkFinite(attr.array,m.name+' / mimika')
  }
  if(g.index)for(const i of g.index.array)if(i>=position.count)assert.fail('Indeks poza siatką '+m.name)
  for(let i=0;i<skinIndex.count;i++){
   for(let j=0;j<4;j++)if(!sk.bones[skinIndex.getComponent(i,j)])assert.fail('Indeks kości '+m.name)
  }
  checkFinite(m.material.color.toArray(),m.name+' / kolor')
  triangles+=(g.index?.count??position.count)/3
  meshes.push(m)
 })
 assert.equal(triangles,a.diagnostics.triangles)
 assert.equal(meshes.length,a.diagnostics.draws)
 const customFrames=a.recipe.source==='H02'&&a.recipe.glasses==='round'
 for(const [key,name] of [['beard','Beard'],['earrings','Earrings'],['glasses',customFrames?'Oprawki':'Frames']]){
  if(a.recipe[key]!=='none')assert(names.has(name),name)
 }
 if(customFrames)assert(!names.has('Frames'),'Zdublowane okulary')
 if(a.recipe.source==='H02'&&a.recipe.style==='source')assert(names.has('Chusta'),'Brak chusty')
 if(!['none','source'].includes(a.recipe.style))assert(names.has('Hair_'+a.recipe.style),'Fryzura '+a.recipe.style)
 return meshes
}

function verifyPose(a,meshes,mode,t,mood,all=false){
 a.sample(t,mode,mood)
 stats.poses++
 const box=new Box3()
 let foot=Infinity
 for(const b of a.skeleton.bones)checkFinite(b.matrixWorld.elements,b.name)
 for(const m of meshes){
  checkFinite(m.matrixWorld.elements,m.name)
  if(m.morphTargetInfluences)checkFinite(m.morphTargetInfluences,m.name+' / mimika')
  const count=m.geometry.attributes.position.count
  const step=all?1:Math.max(1,Math.floor(count/32))
  for(let i=0;i<count;i+=step){
   m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld)
   if(!Number.isFinite(point.x+point.y+point.z))assert.fail(mode+' / '+m.name+' / wierzchołek '+i)
   box.expandByPoint(point)
   if(all&&point.y<foot&&(!underwear||m.name.startsWith('Body_'))){
    const {skinIndex,skinWeight}=m.geometry.attributes
    for(let j=0;j<4;j++){
     const joint=a.skeleton.bones[skinIndex.getComponent(i,j)]
     if(skinWeight.getComponent(i,j)>0&&/Foot|Toe/.test(joint.name))foot=point.y
    }
   }
  }
 }
 const {min,max}=box
 assert(min.y>-.24&&max.y<2.75&&max.y>1.17&&min.y<.34&&min.x> -1.65&&max.x<1.65&&max.z<1.4&&min.z> -1.4,
        mode+' / '+t+' s / '+JSON.stringify(box))
 if(all)assert(Math.abs(foot)<.045,'Podparcie stóp '+foot)
}

function face(a,meshes){
 const skin=findFace(meshes)
 assert(skin?.morphTargetDictionary,'Brak mimiki twarzy')
 const weight=k=>skin.morphTargetInfluences[skin.morphTargetDictionary[k]]
 const bone=name=>a.skeleton.getBoneByName(name)
 const t=.39
 verifyPose(a,meshes,'pose',t,'natural',true)
 const l=bone('LeftEye').getWorldPosition(new Vector3())
 const r=bone('RightEye').getWorldPosition(new Vector3())
 assert(l.distanceTo(r)>.035&&l.distanceTo(r)<.11,'Rozstaw oczu')
 assert(Math.abs((l.y+r.y)/2-a.eye)<.055,'Wysokość spojrzenia')
 assert(Math.abs(bone('HeadTop_End').getWorldPosition(point).y-a.recipe.height/100)<.056,'Wzrost')
 const optical=meshes.find(m=>m.material.name==='Tęczówki')
 assert(optical?.material.map?.isDataTexture,'Brak materiału oczu')
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'}
 optical.material.onBeforeCompile(shader)
 const shadow=shader.uniforms.lidEdges.value
 const baseShadow=shadow.clone()
 const neutral=weight('eyeBlinkLeft')
 a.sample(t,'pose','natural',1,{x:10,y:11})
 assert(weight('eyeBlinkLeft')>neutral,'Powiekę trzeba opuścić przy patrzeniu w dół')
 assert(shadow.z>baseShadow.z&&shader.uniforms.gazeOffset.value.x>0,'Cień powieki')
 a.sample(t,'pose','natural',1,{y:-11})
 assert(weight('eyeBlinkLeft')<neutral,'Powiekę trzeba unieść przy patrzeniu w górę')
 a.sample(t,'pose','natural')
 assert(shadow.equals(baseShadow),'Cień powieki nie wrócił')
 const smile=weight('mouthSmile'),jaw=weight('jawOpen')
 const initial=bone('LeftEye').quaternion.clone()
 const blink=['eyeBlinkLeft','eyeBlinkRight']
 for(const key of blink)assert(Number.isFinite(weight(key)),key)
 if(!quick){
  let closed=0,open=1
  for(let n=0;n<45;n++){
   a.sample(n/24,'idle','natural')
   const lids=blink.map(weight)
   closed=Math.max(closed,Math.min(...lids))
   open=Math.min(open,Math.max(...lids))
  }
  assert(closed>.8&&open<.15,'Mruganie powiek')
 }
 for(const {id} of expressions){
  verifyPose(a,meshes,'pose',t,id)
  if(id==='happy')assert(weight('mouthSmile')>smile+.25,'Uśmiech')
  if(id==='surprised')assert(weight('jawOpen')>jaw+.25,'Otwarcie ust')
 }
 a.sample(t,'pose','natural',1,{x:14,y:-6})
 assert(initial.angleTo(bone('LeftEye').quaternion)>.09,'Sterowanie spojrzeniem')
 a.sample(t,'pose','natural')
 assert(initial.angleTo(bone('LeftEye').quaternion)<.001,'Przywrócenie spojrzenia')
 assert(Math.abs(weight('mouthSmile')-smile)<1e-6,'Przywrócenie mimiki')
}

function clipData(clip){
 assert(clip.duration>0&&Number.isFinite(clip.duration)&&clip.validate(),clip.name)
 for(const track of clip.tracks){
  checkFinite(track.times,track.name)
  checkFinite(track.values,track.name)
 }
 assert(clip.tracks.some(t=>t.name==='Hips.position'),clip.name+' / biodra')
}
function animations(a,meshes){
 assert.equal(a.clips.length,3)
 for(const clip of a.clips)clipData(clip)
 for(const {id} of actions){
  const key=id==='walk'?1:id==='run'?2:0
  const duration=id==='fitting'?fittingDuration:a.clips[key].duration
  const joints=['LeftFoot','RightHand','Head'].map(name=>a.skeleton.getBoneByName(name))
  verifyPose(a,meshes,id,.13*duration,'natural')
  const initial=joints.map(b=>b.matrixWorld.clone())
  verifyPose(a,meshes,id,.43*duration,'natural')
  assert(joints.some((b,i)=>!b.matrixWorld.equals(initial[i])),'Brak ruchu '+id)
  if(!quick){
   const frames=Math.max(expressions.length,Math.ceil(duration*8))
   for(let i=0;i<frames;i++)verifyPose(a,meshes,id,duration*i/frames,expressions[i%expressions.length].id)
   // Powrót do zapamiętanej klatki po skoku w czasie, bez akumulacji obrotów.
   verifyPose(a,meshes,id,.13*duration,'natural')
   for(const [i,b] of joints.entries())for(let j=0;j<16;j++){
    assert(Math.abs(initial[i].elements[j]-b.matrixWorld.elements[j])<1e-5,id+' / przewijanie '+b.name)
   }
  }
  const out=bake(a,id,'happy',quick?6:12)
  clipData(out)
  const faceTrack=findFace(meshes).name+'.morphTargetInfluences'
  assert(out.tracks.some(t=>t.name===faceTrack),id+' / brak animacji twarzy')
  for(const track of out.tracks){
   const dot=track.name.lastIndexOf('.')
   const node=a.rig.getObjectByName(track.name.slice(0,dot))
   const field=node?.[track.name.slice(dot+1)]
   assert(field,id+' / brak celu '+track.name)
   assert.equal(track.getValueSize(),Array.isArray(field)?field.length:field.toArray().length,track.name)
  }
  stats.baked++
 }
}

async function check(r,detail){
 const a=await engine.create(r,{detail,underwear})
 try{
  verifyPaths(a,r,detail,underwear)
  const {minDet,maxMove,triangles}=a.diagnostics
  assert(minDet>.035&&Number.isFinite(minDet)&&Number.isFinite(maxMove))
  assert(triangles>4000&&triangles<180000,'Liczba trójkątów '+triangles)
  const range=stats.triangles[detail]
  range[0]=Math.min(range[0],triangles)
  range[1]=Math.max(range[1],triangles)
  stats.minDet=Math.min(stats.minDet,minDet)
  const meshes=geometry(a)
  face(a,meshes)
  animations(a,meshes)
  stats.loaded++
  return triangles
 }finally{a.dispose()}
}

try{
 // Sekwencyjnie, bez przechowywania postaci i wypieczonych animacji.
 for(const {recipe:r} of presets){
  const before=structuredClone(r)
  let high
  for(const detail of [0,1]){
   try{
    const n=await check(r,detail)
    if(!detail)high=n
    else if(high)assert(n<high,'LOD nie zmniejsza liczby trójkątów')
    assert.deepEqual(r,before,'Zmiana danych postaci')
    if(underwear){
     const dressed=await engine.create(r,{detail})
     try{verifyPaths(dressed,before,detail,false)}finally{dressed.dispose()}
    }
   }catch(error){
    console.error('BŁĄD',r.source,'LOD',detail,error.message)
    stats.failed++
   }
   assert.equal(engine.stats().refs,0,'Pozostałe referencje '+r.source)
   assert(engine.stats().assets<=limit,'Przekroczony limit pamięci podręcznej')
   stats.peakRssMiB=Math.max(stats.peakRssMiB,Math.ceil(process.memoryUsage.rss()/1048576))
  }
  stats.people++
  console.log(r.source,stats.people+'/'+presets.length,'błędy',stats.failed)
 }
 // The source hair must stay independent of the shared body and release
 // cleanly when another actor still holds the same high or low detail rig.
 for(const detail of [0,1]){
  const original=presets.find(p=>p.recipe.source==='A03').recipe
  const bodyOnly=recipe({...original,style:'none'})
  const a=await engine.create(bodyOnly,{detail,underwear})
  try{
   verifyPaths(a,bodyOnly,detail,underwear)
   const b=await engine.create(original,{detail,underwear})
   try{
    assert.equal(a.paths[0],b.paths[0])
    assert.equal(engine.stats().refs,a.paths.length+b.paths.length)
    const hasHair=x=>{let found=false;x.rig.traverse(m=>{if(m.material?.name==='Włosy')found=true});return found}
    assert(!hasHair(a)&&hasHair(b),'Włosy przedostały się do współdzielonego modelu')
   }finally{b.dispose()}
   assert.equal(engine.stats().refs,a.paths.length)
   a.sample(.3,'wave','happy')
  }finally{a.dispose()}
  assert.equal(engine.stats().refs,0)
 }
 const controller=new AbortController()
 controller.abort()
 await assert.rejects(engine.create(presets[0].recipe,{signal:controller.signal,underwear}),{name:'AbortError'})
 assert.equal(engine.stats().refs,0)
}finally{
 engine.dispose()
 assert.deepEqual(engine.stats(),{assets:0,refs:0})
}
console.log(JSON.stringify({...stats,seconds:+((performance.now()-start)/1000).toFixed(2)}))
assert.equal(stats.failed,0)
assert.equal(stats.loaded,presets.length*2)
assert.equal(stats.baked,stats.loaded*actions.length)
