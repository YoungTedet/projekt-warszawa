// node src/test-curves.mjs — pomiary w metrach, przed skalowaniem do wzrostu.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Vector3} from 'three'
import {createEngine,recipe,modular,encode,decode} from './engine.mjs'
import {nodeLoad} from './read.mjs'
import {pivot} from './sculpt.mjs'
import {makeCurves} from './curves.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const engine=createEngine({load:nodeLoad})
const keys=['bust','bustHeight','glutes','gluteHeight']
const values=s=>Object.fromEntries(keys.map(k=>[k,s]))
const V=()=>new Vector3()
let minDet=1,checks=0,worst=0

function validate(actor){
 minDet=Math.min(minDet,actor.diagnostics.minDet)
 assert(actor.diagnostics.minDet>.035,'Załamanie pola odkształcenia')
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {position,normal}=m.geometry.attributes
  assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite),m.name)
 })
}

// Punkty po obu stronach szwu mają odrębne indeksy. Znajdujemy je
// przed zmianą sylwetki, sprawdzamy w przestrzeni świata po skinningu.
function seams(raw){
 const map=new Map(),pairs=[]
 raw.forEach(({geometry},j)=>{
  const p=geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const k=[p.getX(i),p.getY(i),p.getZ(i)].join('/')
   const hit=map.get(k)
   if(hit&&hit[0]!==j)pairs.push([...hit,j,i])
   else map.set(k,[j,i])
  }
 })
 assert(pairs.length>0)
 return pairs
}

async function body(r,detail){
 const opts={detail,underwear:true}
 const neutral=await engine.create(r,opts),raw=[]
 const {scene}=await nodeLoad(neutral.paths[1])
 scene.traverse(m=>{if(m.isSkinnedMesh)raw.push(m)})
 const pairs=seams(raw)
 const layers=a=>raw.map((_,j)=>a.rig.getObjectByName('Body_'+j))
 const base=layers(neutral)
 const sk=raw[0].skeleton,hip=pivot(sk,'Hips'),neck=pivot(sk,'Neck')
 const H=neck.y-hip.y,none=makeCurves(r,sk)
 const p=V(),q=V(),a=V(),b=V(),report=[]
 for(const s of [-1,1]){
  const spec={...r,...values(s)}
  const actor=await engine.create(spec,opts),parts=layers(actor)
  validate(actor)
  const field=makeCurves(spec,sk)
  const peak=[0,0,0,0]
  raw.forEach(({geometry,material},j)=>{
   const {position,skinWeight,skinIndex}=geometry.attributes
   const ref=base[j].geometry.attributes.position,now=parts[j].geometry.attributes.position
   assert.equal(position.count,now.count)
   for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i),h=(y-hip.y)/H
    p.fromBufferAttribute(ref,i)
    assert.equal(none(x,y,z,p),p)
    assert(p.equals(q.fromBufferAttribute(ref,i)))
    assert.equal(field(x,y,z,p),p)
    assert(p.distanceTo(a.fromBufferAttribute(now,i))<1e-6,'Rozbieżność geometrii i pola')
    p.sub(q)
    if(h<-.41||h>.89||Math.abs(x)>.21||(h>=.115&&h<=.4)||
       (h>.4?z<=neck.z:z>=hip.z))
     assert(p.length()<1e-7,'Przesunięcie poza strefą zmian '+[x,y,z,h,material.name,p.length()])
    if(material.name==='Ściągacz'&&h>0&&h<.5)assert(p.length()<.0001,'Zmiana ściągacza '+[h,p.length()])
    if(p.lengthSq()===0)continue
    for(let k=0;k<4;k++){
     if(skinWeight.getComponent(i,k)<.5)continue
     const name=sk.bones[skinIndex.getComponent(i,k)].name
     assert(!/Hand|ForeArm/.test(name),'Przesunięcie ręki')
     if(name.endsWith('Arm'))assert(p.length()<.002,'Przesunięcie ramienia')
    }
    const idx=h>.4?0:2
    peak[idx]=Math.max(peak[idx],p.z*s*(idx===0?1:-1))
    peak[idx+1]=Math.max(peak[idx+1],p.y*s)
   }
  })
  const lower=s<0?[.008,.015,.008,.015]:[r.base==='f'?.035:.024,.015,.025,.015]
  assert(peak.every((v,i)=>v>lower[i]&&v<.05),'Zakres suwaków '+peak)
  report.push(peak.map(v=>(v*1000*s).toFixed(1)).join('/'))
  const moves=['pose','walk','run','fitting']
  if(r.source==='A03')moves.push('seated')
  for(const move of moves){
   actor.sample(.37,move)
   for(const [j,i,k,l] of pairs){
    parts[j].getVertexPosition(i,a).applyMatrix4(parts[j].matrixWorld)
    parts[k].getVertexPosition(l,b).applyMatrix4(parts[k].matrixWorld)
    worst=Math.max(worst,a.distanceTo(b))
    checks++
    assert(worst<.0001,'Rozłączony szew '+[r.source,move,worst])
   }
  }
  actor.dispose()
 }
 neutral.dispose()
 console.log(r.source,'LOD'+detail,'mm',...report)
}

async function clothed(r,detail,wardrobe){
 const spec=wardrobe?{...modular(r),top:'tee',bottom:'denim'}:r
 const ref=await engine.create(spec,{detail})
 const actor=await engine.create({...spec,...values(1)},{detail})
 validate(actor)
 const hip=pivot(ref.skeleton,'Hips'),neck=pivot(ref.skeleton,'Neck')
 const H=neck.y-hip.y
 let chest=0,seat=0,belt=0
 ref.rig.traverse(m=>{
  const top=wardrobe?m.name==='Top_0':m.material?.name.startsWith('Góra •')
  const bottom=wardrobe?m.name==='Bottom_0':/^(Dół •|Spódnica •)/.test(m.material?.name)
  if(!m.isSkinnedMesh||(!top&&!bottom)||!wardrobe&&!m.name.startsWith('Krój_'))return
  const p=m.geometry.attributes.position
  const q=actor.rig.getObjectByName(m.name).geometry.attributes.position
  // Obszycia mogą być przeliczane ponownie po zmianie obwodu.
  // Dlatego porównujemy profil oraz punkty pasa, a nie indeksy.
  function profile(positions){
   let depth=-Infinity
   for(let i=0;i<positions.count;i++){
    const h=(positions.getY(i)-hip.y)/H
    if(Math.abs(positions.getX(i))>.14)continue
    if(top&&h>.5&&h<.78)depth=Math.max(depth,positions.getZ(i))
    if(bottom&&h>-.28&&h<.08)depth=Math.max(depth,-positions.getZ(i))
   }
   return depth
  }
  if(top)chest=profile(q)-profile(p)
  if(bottom){
   seat=profile(q)-profile(p)
   const a=V(),b=V()
   for(let i=0;i<p.count;i++){
    const h=(p.getY(i)-hip.y)/H
    if(h<=.119||p.getZ(i)>=0)continue
    belt++
    a.fromBufferAttribute(p,i)
    let d=Infinity
    for(let k=0;k<q.count;k++)d=Math.min(d,a.distanceTo(b.fromBufferAttribute(q,k)))
    assert(d<.0005,'Przesunięcie pasa '+[r.source,wardrobe,h,d])
   }
  }
 })
 const skirt=!wardrobe&&r.source==='H02'
 assert(chest>.015&&seat>(skirt?.005:.012),'Brak reakcji odzieży '+[r.source,wardrobe,chest,seat])
 if(!skirt)assert(belt>0)
 actor.dispose()
 ref.dispose()
}

try{
 console.log('Klatka / wysokość / pośladki / wysokość, zakresy −1 oraz +1')
 for(const source of ['A03','H02','D16']){
  const r=recipe({source,style:'none'})
  for(const key of keys){
   assert.equal(r[key],0)
   const restored=decode(encode({...r,[key]:.73}))
   for(const k of keys)assert.equal(restored[k],k===key?.73:0)
  }
  for(const detail of [0,1]){
   await body(r,detail)
   for(const wardrobe of [false,true])await clothed(r,detail,wardrobe)
  }
 }
 console.log('Sprawdzono',checks,'par na szwach, maksymalna różnica',(worst*1000).toFixed(5),'mm, min det',minDet.toFixed(3))
}finally{
 engine.dispose()
}
