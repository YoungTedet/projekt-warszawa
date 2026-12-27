import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Vector3} from 'three'
import {designs,loadDesign} from './designs.mjs'
import {testIntersection} from './wardrobe/garment-test.mjs'
import {nodeLoad} from './read.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))

// Only hands, never the forearm underneath the cuff. Screen out points
// reaching beyond the wrist by the dominant joint in the unposed rig.
function probe(a){
 const parts={left:[],right:[],cloth:[]},points=[]
 a.root.traverseVisible(m=>{
  if(!m.isSkinnedMesh)return
  const skin=m.material.name==='Cera'
  const layer=/^(Spódnica|Dzianina • kakao|Bawełna • mleko|Dół • (cargo|ankle|regular|wide|short|bike|jorts)|Góra • (blouse|knit|tee|leather|shirt|tank|hawaii|track|croptank|bra|jersey)|Dół • (baggy|jeans)|Skóra • kasztan|Stal • pęk|Fartuch|Koszula • flanela|Flanela|Pas • roboczy|Karczek •)/.test(m.material.name)
  if(!skin&&!layer)return
  const g=m.geometry,{position,skinWeight,skinIndex}=g.attributes,idx=g.index.array
  const vertices=new Map()
  function vertex(i){
   if(!vertices.has(i)){
    const pos=new Vector3()
    vertices.set(i,pos)
    points.push({m,i,pos})
   }
   return vertices.get(i)
  }
  function part(i){
   if(!skin)return 'cloth'
   let k=0
   for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j
   const bone=m.skeleton.bones[skinIndex.getComponent(i,k)].name
   return bone.startsWith('LeftHand')?'left':bone.startsWith('RightHand')?'right':null
  }
  for(let i=0;i<idx.length;i+=3){
   const key=part(idx[i])
   if(!key||key!==part(idx[i+1])||key!==part(idx[i+2]))continue
   parts[key].push({a:vertex(idx[i]),b:vertex(idx[i+1]),c:vertex(idx[i+2])})
  }
 })
 const {left,right,cloth}=parts
 assert.ok(left.length&&right.length&&cloth.length)
 return ()=>{
  for(const {m,i,pos} of points)m.getVertexPosition(i,pos)
  return [testIntersection(left,right),testIntersection(left,cloth),testIntersection(right,cloth)]
 }
}
// Probe the indexed, skinned shoe after pose and motion corrections.
function floorProbe(actor){
 const soles=[],point=new Vector3()
 actor.rig.traverseVisible(mesh=>{
  if(mesh.isSkinnedMesh&&['Guma','Podeszwa','Buty','Szosa • mikrofibra'].includes(mesh.material.name))
   soles.push([mesh,new Set(mesh.geometry.index.array)])
 })
 assert.ok(soles.length)
 return ()=>{
  let y=Infinity
  for(const [mesh,used] of soles)for(const i of used){
   mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
   y=Math.min(y,point.y)
  }
  return y
 }
}
let count=0,misses=0,steps=0
for(const c of designs.filter(c=>['A02','B08','B09','G02','H07','H08','G04','B10','A07','A13','C02','A06','A11','B11','B03','B04','C05','C06','C07','D10','C09'].includes(c.id)))for(let detail=0;detail<=3;detail++){
 const a=await loadDesign(c,nodeLoad,detail)
 try{
  const check=probe(a),ground=['A02','B08','B09','H08','G04','B10','A07','A13','C02','A06','A11','B11','B03','B04','C05','C06','C07','D10','C09'].includes(c.id)&&floorProbe(a)
  for(const [act,n,time] of [['pose',8,6],['walk',20,a.clips[1].duration],['run',12,a.clips[2].duration]]){
   for(let i=0;i<n;i++){
    a.sample(i*time/n,act)
    if(ground){
     const y=ground()
     assert.ok(Number.isFinite(y)&&y>=-.002&&(act==='run'||y<=.0025),[c.id,detail,act,i,y].join(' '))
     steps++
    }
    const result=check()
    count++
    if(result.some(q=>q[0]>0)){
     misses++
     if(misses<32)console.log(c.id,detail,act,i,...result)
    }
   }
  }
 }finally{a.dispose()}
}
console.log('Kolizje dłoni w próbkach',misses,'/',count)
console.log('Próbki kontaktu butów z podłożem',steps)
assert.equal(steps,3040)
assert.equal(count,3360)
assert.equal(misses,0)

