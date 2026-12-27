// node src/test-lods.mjs — rzeczywiste pliki GLB, bez przeglądarki.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Vector3} from 'three'
import {createEngine,modelDetail,distanceDetail,recipe,modular,trybuna,actions} from './engine.mjs'
import {nodeLoad} from './read.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const levels=[0,1,2,3],V=()=>new Vector3()
for(const n of levels)assert.equal(modelDetail(n),n)
for(const n of [-1,4,NaN,null,undefined,Infinity,1.25,true,'2'])assert.equal(modelDetail(n),0)

// Na granicy przedziału obowiązuje jeszcze dokładniejszy wariant.
// Ten sam punkt po przekroczeniu progu i cofnięciu ma zachować nowy LOD.
for(const [near,far,out,back] of [[0,1,8,6],[1,2,16,13],[2,3,26,22],[3,-1,36,30]]){
 const mid=(out+back)/2
 assert.equal(distanceDetail(out,near),near)
 assert.equal(distanceDetail(out+.01,near),far)
 assert.equal(distanceDetail(mid,far),far)
 assert.equal(distanceDetail(back,far),near)
 assert.equal(distanceDetail(mid,near),near)
}
for(const pref of levels){
 assert.equal(distanceDetail(1,0,pref),pref)
 assert.equal(distanceDetail(18,0,pref),Math.max(2,pref))
 assert.equal(distanceDetail(29,0,pref),3)
 assert.equal(distanceDetail(37,3,pref),-1)
}
assert.equal(distanceDetail(1,3),0)
assert.equal(distanceDetail(29,0),3)

const engine=createEngine({load:nodeLoad})
const finite=(array,key)=>assert(array.every(Number.isFinite),key)
let retargeted=0,poses=0
function geometry(a){
 const sk=a.skeleton,meshes=[]
 assert.equal(sk.boneInverses.length,sk.bones.length)
 for(const inverse of sk.boneInverses)finite(inverse.elements,'Macierz wiązania')
 let triangles=0
 a.rig.traverse(m=>{
  if(!m.isMesh)return
  meshes.push(m)
  assert(m.isSkinnedMesh&&m.skeleton===sk,m.name)
  const g=m.geometry,{position:p,normal,skinIndex:s,skinWeight:w}=g.attributes
  assert(p.count&&p.itemSize===3&&normal.itemSize===3&&s.itemSize===4&&w.itemSize===4,m.name)
  assert(g.index?.count>0&&g.index.count%3===0,m.name)
  for(const k of g.index.array)if(!Number.isInteger(k)||k<0||k>=p.count)assert.fail('Indeks '+m.name)
  triangles+=g.index.count/3
  const attr=(key,t)=>{
   assert.equal(t.count,p.count,key)
   finite(t.array,m.name+' / '+key)
  }
  for(const [key,t] of Object.entries(g.attributes))attr(key,t)
  for(const [key,list] of Object.entries(g.morphAttributes)){
   assert.equal(list.length,m.morphTargetInfluences.length,m.name+' / '+key)
   for(const t of list)attr(key,t)
  }
  for(let i=0;i<p.count;i++){
   let total=0
   for(let j=0;j<4;j++){
    const bone=s.getComponent(i,j),weight=w.getComponent(i,j)
    if(!sk.bones[bone]||weight<0||weight>1)assert.fail('Wagi kości '+m.name)
    total+=weight
   }
   if(Math.abs(total-1)>.0002)assert.fail('Suma wag '+m.name+' / '+total)
  }
 })
 assert.equal(a.diagnostics.triangles,triangles)
 assert.equal(a.diagnostics.draws,meshes.length)
 const face=meshes.find(m=>m.material.name==='Cera'&&m.morphTargetDictionary)
 assert(face&&meshes.some(m=>m.material.name==='Tęczówki'))
 if(a.recipe.source==='A03'&&a.recipe.style==='source')assert(meshes.some(m=>m.material.name==='Włosy'))
 if(a.recipe.style==='bixie'){
  const hair=meshes.find(m=>m.name.startsWith('Hair_'))
  assert(hair,'Brak wygenerowanych włosów')
  assert.equal(hair.geometry.index.count/3,a.diagnostics.hairTriangles)
 }
 return {meshes,triangles,face}
}

// Dwa wierzchołki na szwie UV mogą mieć te same współrzędne, lecz
// różne pozostałe atrybuty. Sprawdzamy jeden spójny indeks dla całego
// zestawu atrybutów, w tym dla każdego celu mimiki i jego normalnych.
function faceSubset(original,reduced){
 assert.deepEqual(reduced.morphTargetDictionary,original.morphTargetDictionary)
 const g=original.geometry,h=reduced.geometry
 assert.equal(h.morphTargetsRelative,g.morphTargetsRelative)
 const pairs=[]
 for(const [k,a] of Object.entries(g.attributes))pairs.push([a,h.attributes[k]])
 for(const [k,attrs] of Object.entries(g.morphAttributes))
  for(const [i,t] of attrs.entries())pairs.push([t,h.morphAttributes[k][i]])
 for(const [a,b] of pairs)assert(a.itemSize===b.itemSize&&a.normalized===b.normalized)
 const key=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)].join('/')
 const map=new Map()
 for(let j=0;j<g.attributes.position.count;j++){
  const k=key(g.attributes.position,j)
  if(!map.has(k))map.set(k,[])
  map.get(k).push(j)
 }
 for(let i=0;i<h.attributes.position.count;i++){
  const candidates=map.get(key(h.attributes.position,i))
  assert(candidates?.some(j=>pairs.every(([a,b])=>{
   for(let c=0;c<a.itemSize;c++)if(a.getComponent(j,c)!==b.getComponent(i,c))return false
   return true
  })),'Niespójne przepisanie twarzy LOD1, wierzchołek '+i)
  retargeted++
 }
}

function animation(a,{meshes,face}){
 const point=V(),hand=a.skeleton.getBoneByName('LeftHand')
 const smile=face.morphTargetDictionary.mouthSmile
 assert(Number.isInteger(smile))
 const sampleFace=emotion=>{
  a.sample(.57,'pose',emotion)
  const data=[]
  for(let i=0;i<face.geometry.attributes.position.count;i++)data.push(face.getVertexPosition(i,V()))
  return {data,weight:face.morphTargetInfluences[smile]}
 }
 const neutral=sampleFace('natural'),happy=sampleFace('happy')
 assert(happy.weight>neutral.weight+.1,'Brak sterowania uśmiechem')
 assert(happy.data.some((p,i)=>p.distanceTo(neutral.data[i])>.0003),'Nieruchoma twarz')
 const moves=actions.map(a=>a.id)
 if(a.recipe.source==='A03')moves.push('seated')
 let pose
 for(const mode of moves){
  a.sample(.37,mode,'natural')
  if(mode==='pose')pose=hand.getWorldPosition(V())
  if(mode==='run')assert(hand.getWorldPosition(point).distanceTo(pose)>.02,'Brak ruchu dłoni')
  for(const bone of a.skeleton.bones)finite(bone.matrixWorld.elements,mode+' / '+bone.name)
  for(const m of meshes){
   if(m.morphTargetInfluences)finite(m.morphTargetInfluences,m.name+' / mimika')
   const n=m.geometry.attributes.position.count
   const step=mode==='pose'||mode==='run'||mode==='seated'?1:Math.max(1,Math.floor(n/40))
   for(let i=0;i<n;i+=step){
    m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld)
    if(!(point.lengthSq()<9))assert.fail('Wierzchołek poza sylwetką '+[mode,m.name,i,point.toArray()])
   }
  }
  poses++
 }
}

async function check(label,spec,underwear=false){
 const counts=[],actors=[]
 let ref
 try{
  for(const detail of levels){
   const a=await engine.create(spec,{detail,underwear})
   actors.push(a)
   assert.equal(a.detail,detail)
   assert.equal(a.diagnostics.detail,detail)
   assert.equal(a.underwear,underwear)
   const result=geometry(a)
   if(detail===1)ref=result
   if(detail>=2){
    assert.deepEqual(a.paths,actors[1].paths,'Modele odległe powinny powstawać z LOD1')
    faceSubset(ref.face,result.face)
   }
   animation(a,result)
   counts.push(result.triangles)
  }
  const [n0,n1,n2,n3]=counts
  const drop=n=>Math.round((1-n/n1)*100)+'%'
  console.log(label.padEnd(22),counts.join(' / '),'   spadek L2 i L3 względem L1',drop(n2),drop(n3))
  assert(n0>n1&&n1>n2&&n2>n3&&n3>0,label+' / kolejność LOD')
  assert(n2<.65*n1&&n3<.4*n1,label+' / zbyt mały spadek liczby trójkątów')
 }catch(e){
  e.message=label+' / LOD'+(actors.length-1)+' / '+e.message
  throw e
 }finally{
  for(const a of actors)a.dispose()
 }
 assert.equal(engine.stats().refs,0,'Pozostały odwołania do modeli')
}

try{
 const lucja={...recipe({source:'A03'}),...trybuna.settings}
 await check('A03 Trybuna',lucja)
 await check('A03 Trybuna Bixie',{...lucja,style:'bixie'})
 for(const source of ['D16','H02'])await check(source,recipe({source}))
 for(const source of ['A03','D16','H02']){
  const r=recipe({source})
  await check(source+' modułowa',{...modular(r),top:'street',bottom:'denim'})
  await check(source+' bielizna',r,true)
 }
 console.log('OK • prób ruchu',poses,'• sprawdzonych odwzorowań wierzchołków twarzy',retargeted)
}finally{engine.dispose()}
