// Exhaustive wearer × item coverage, not an intersection or visual test.
// node src/test-wardrobe-matrix.mjs [--lod=0|1|2|3]
import assert from 'node:assert/strict'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {Vector3,Box3} from 'three'
import {nodeLoad} from './read.mjs'
import {createCloset,loadWardrobeModel,wardrobeItems,wardrobeModels,wardrobeSlots} from './closet.mjs'

const arg=process.argv.slice(2)
assert(arg.length===0||arg.length===1&&/^--lod=[0-3]$/.test(arg[0]),'Oczekiwano --lod=0, 1, 2 lub 3')
const detail=arg.length?Number(arg[0].slice(6)):2
const slots=Object.keys(wardrobeSlots)
const items=slots.map(k=>wardrobeItems.filter(p=>p.slot===k))
const outfits=Array.from({length:Math.max(...items.map(list=>list.length))},()=>({}))
// Distribute rare accessories and coats across different fits. Every item has
// exactly one turn in its primary slot, including articles owned by the wearer.
items.forEach((list,k)=>list.forEach((p,i)=>{
 const n=(Math.floor(i*outfits.length/list.length)+k*5)%outfits.length
 outfits[n][p.slot]=p.id
}))
assert.deepEqual(outfits.flatMap(r=>Object.values(r)).sort(),wardrobeItems.map(p=>p.id).sort())
assert.equal(new Set(wardrobeItems.map(p=>p.id)).size,wardrobeItems.length)
assert.equal(new Set(wardrobeModels.map(m=>m.id)).size,wardrobeModels.length)
const frames=[[.14,'pose'],[.38,'walk'],[.67,'run']]
const target=wardrobeItems.length*wardrobeModels.length

// Broad anatomical bounds are relative to the wearer's rest height. They
// include footwear with boot shafts, long aprons and hanging earphone cables.
// Each row gives the permitted main joint family, centre Y range and minimum
// diagonal of the garment envelope. A masked inner shirt may show only trim.
const trunk=/^(Spine|Neck|Hips|Arm|ForeArm|Shoulder)/
const rules={
 top:[trunk,.39,.91,.086],outer:[trunk,.39,.91,.12],
 bottom:[/^(Hips|Spine|UpLeg|Leg|Foot)/,.14,.67,.13],
 shoes:[/^(Foot|Toe|Leg)/,-.03,.22,.12],socks:[/^(Foot|Toe|Leg)/,0,.24,.1],
 head:[/^Head/,.74,1.12,.055],glasses:[/^Head/,.7,1.12,.048],
 earrings:[/^Head/,.7,1.09,.025],headphones:[/^Head|^Neck/,.44,1.12,.03],
 waist:[/^(Hips|Spine|UpLeg)/,.25,.71,.014],apron:[/^(Hips|Spine|UpLeg)/,.24,.88,.12],
 bag:[trunk,.4,.95,.1],neck:[trunk,.48,1,.028],necklace:[trunk,.53,1,.025],
 wrist:[/^(Hand|ForeArm)/,.27,.87,.012],rings:[/^Hand/,.24,.82,.004],
 accessory:[/^(Spine|Head|UpLeg|Hips|Hand|Neck)/,.22,1.13,.002]
}
const v=new Vector3()
function inspect(actor,slot,list,height){
 const sk=actor.skeleton,weights=new Float64Array(sk.bones.length),box=new Box3()
 const visible=[]
 let triangles=0
 for(const m of list){
  assert(m.isSkinnedMesh&&m.skeleton===sk,m.name+' obcy szkielet')
  const {attributes:{position:p,skinIndex:j,skinWeight:w},index:ix}=m.geometry
  assert(p.itemSize===3&&j.itemSize===4&&w.itemSize===4&&p.count===j.count&&p.count===w.count,'atrybuty')
  assert(ix&&ix.count%3===0&&ix.array.every(i=>i<p.count),'indeksy')
  for(let i=0;i<p.count;i++){
   box.expandByPoint(v.fromBufferAttribute(p,i))
   let sum=0
   for(let q=0;q<4;q++){
    const bone=j.getComponent(i,q),weight=w.getComponent(i,q)
    if(!sk.bones[bone]?.isBone||weight<0)throw Error('zła kość lub ujemna waga '+m.name)
    sum+=weight;weights[bone]+=weight
   }
   if(!(Math.abs(sum-1)<.003))throw Error('suma wag '+sum)
  }
  if(!ix.count||!m.material.visible||m.material.opacity<=0)continue
  const indices=[],seen=new Uint8Array(p.count)
  for(const i of ix.array)if(!seen[i]){seen[i]=1;indices.push(i)}
  visible.push({m,indices})
  triangles+=ix.count/3
 }
 assert(visible.length,'brak widocznych trójkątów')
 const [family,min,max,size]=rules[slot]
 const bone=sk.bones[weights.indexOf(Math.max(...weights))].name.replace(/^(Left|Right)/,'')
 assert(family.test(bone),'główna kość '+bone)
 const y=box.getCenter(v).y/height,diag=box.getSize(v).length()/height
 assert(y>=min&&y<=max&&diag>=size&&diag<1.17,'środek Y / przekątna względem wzrostu '+y.toFixed(3)+' / '+diag.toFixed(3))
 return {visible,triangles,diag}
}

function motion(part,origin,height){
 const box=new Box3()
 let points=0
 for(const {m,indices} of part.visible){
  assert(m.visible&&m.parent,'ukryta siatka '+m.name)
  for(const i of indices){
   m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).sub(origin)
   if(!(v.lengthSq()<(height*1.12)**2))throw Error(m.name+' nieprawidłowa pozycja '+v.toArray())
   box.expandByPoint(v)
  }
  points+=indices.length
 }
 const diag=box.getSize(v).length()/height
 assert(diag>.0005&&diag<1.35,'rozmiar w ruchu / wzrost '+diag)
 return points
}

async function matrix(batch){
 const closet=createCloset({load:nodeLoad,limit:wardrobeItems.length+1})
 const stats={fits:0,triangles:0,points:0,meshes:0,counts:{},failures:[]}
 for(const model of batch){
  const actor=await loadWardrobeModel(model,nodeLoad,detail)
  assert.equal(actor.detail,detail)
  const sk=actor.skeleton,hips=sk.bones.find(b=>b.name==='Hips')
  const top=sk.bones.findIndex(b=>b.name==='HeadTop_End')
  const height=v.setFromMatrixPosition(sk.boneInverses[top].clone().invert()).y
  assert(height>1&&height<2.4,model.id+' wzrost '+height)
  for(const [step,patch] of outfits.entries()){
   const parts=new Map(),errors=new Map()
   let phase='dress'
   try{
    assert(await closet.dress(actor,patch),'anulowano')
    const actual=closet.current(actor),lists={}
    actor.rig.traverseVisible(m=>{
     if(m.isMesh&&m.userData.piece)(lists[m.userData.piece]??=[]).push(m)
    })
    phase='bind'
    for(const [slot,id] of Object.entries(patch)){
     try{
      const list=lists[id]||[]
      assert(actual[slot]?.id===id&&list.every(m=>m.userData.wardrobe===slot),'niezgodny slot')
      parts.set(id,inspect(actor,slot,list,height))
     }catch(error){errors.set(id,phase+' '+error.message)}
    }
    for(const [time,pose] of frames){
     phase=pose
     actor.sample(time,pose);actor.root.updateMatrixWorld(true)
     const origin=hips.getWorldPosition(new Vector3())
     for(const [id,part] of parts)if(!errors.has(id)){
      try{stats.points+=motion(part,origin,height)}
      catch(error){errors.set(id,phase+' '+error.message)}
     }
    }
   }catch(error){
    for(const id of Object.values(patch))errors.set(id,phase+' '+error.message)
   }
   stats.fits++
   for(const [slot,id] of Object.entries(patch)){
    if(errors.has(id)){stats.failures.push([model.id,step+1,id,errors.get(id)]);continue}
    const part=parts.get(id)
    stats.triangles+=part.triangles
    stats.meshes+=part.visible.length
    stats.counts[slot]=(stats.counts[slot]||0)+1
   }
  }
  actor.dispose()
  assert.equal(closet.stats().refs,0,model.id+' aktywne zasoby')
  parentPort.postMessage({done:model.id,errors:stats.failures.length})
 }
 closet.dispose()
 assert.equal(closet.stats().assets,0)
 return stats
}

if(!isMainThread){
 parentPort.postMessage({stats:await matrix(workerData.map(i=>wardrobeModels[i]))})
}else{
 const start=performance.now(),n=Math.min(4,availableParallelism(),wardrobeModels.length)
 let done=0
 console.log('LOD',detail,wardrobeModels.length,'osób ×',wardrobeItems.length,'elementów =',target,'par,',outfits.length,'przymiarek na osobę')
 const reports=await Promise.all(Array.from({length:n},(_,k)=>new Promise((resolve,reject)=>{
  const batch=wardrobeModels.map((_,i)=>i).filter(i=>i%n===k)
  const worker=new Worker(new URL(import.meta.url),{workerData:batch,argv:arg})
  let report
  worker.on('message',m=>{
   if(m.stats)report=m.stats
   else if(++done%5===0||done===wardrobeModels.length)console.log('Sprawdzono',done,'/',wardrobeModels.length,'osób')
  })
  worker.on('error',reject)
  worker.on('exit',code=>code||!report?reject(Error('worker '+k+' exit '+code)):resolve(report))
 })))
 const sum=key=>reports.reduce((a,b)=>a+b[key],0)
 const failures=reports.flatMap(r=>r.failures)
 let passed=0
 for(const [i,slot] of slots.entries()){
  const tested=reports.reduce((a,b)=>a+(b.counts[slot]||0),0)
  passed+=tested
  console.log(slot,tested+'/'+(wardrobeModels.length*items[i].length))
 }
 for(const row of failures)console.error(...row)
 console.log('LOD',detail,'OK',passed+'/'+target,'błędy',failures.length,'przymiarki',sum('fits'),'siatki',sum('meshes'),
  'trójkąty',sum('triangles'),'pozycje wierzchołków',sum('points'),'czas',((performance.now()-start)/1000).toFixed(1)+' s')
 console.log('Test sprawdza widoczne siatki, szkielet, wymiary i ruch. Nie mierzy przenikania warstw ani prześwitów.')
 assert.equal(sum('fits'),outfits.length*wardrobeModels.length)
 assert.equal(passed+failures.length,target)
 if(failures.length)process.exitCode=1
}
