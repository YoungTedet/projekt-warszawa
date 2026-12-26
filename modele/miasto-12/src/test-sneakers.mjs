// node src/test-sneakers.mjs — oryginalna Łucja, obie siatki i skrajne rozmiary.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Box3,Ray,Vector3} from 'three'
import {createEngine,modular,recipe} from './engine.mjs'
import {nodeLoad} from './read.mjs'
import {fittingDuration} from './fitting.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const engine=createEngine({load:nodeLoad}),source=recipe({source:'A03'})
const stats={pairs:0,poses:0,checks:0,floor:0,triangles:[]}
const V=()=>new Vector3()
function verify(actor,m){
 const {index,attributes}=m.geometry
 const {position:p,skinIndex:s,skinWeight:w,normal:n}=attributes
 assert.equal(m.skeleton,actor.skeleton)
 assert(m.material.vertexColors)
 for(const attr of Object.values(attributes)){
  assert.equal(attr.count,p.count)
  assert(attr.array.every(Number.isFinite))
 }
 const a=V(),b=V(),c=V()
 for(let i=0;i<index.count;i+=3){
  for(const [k,v] of [a,b,c].entries())v.fromBufferAttribute(p,index.getX(i+k))
  assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-18,m.name+' / trójkąt '+i)
 }
 for(let i=0;i<p.count;i++){
  const side=p.getX(i)>0?'Left':'Right'
  assert(a.fromBufferAttribute(n,i).length()>.99)
  let sum=0
  for(let j=0;j<4;j++){
   const weight=w.getComponent(i,j),joint=actor.skeleton.bones[s.getComponent(i,j)]
   assert(joint&&weight>=0)
   if(weight)assert([side+'Foot',side+'ToeBase'].includes(joint.name))
   sum+=weight
  }
  assert(Math.abs(sum-1)<1e-6)
 }
}

// Obie połówki krawędzi muszą mieć identyczne pozycje i wagi.
// Dzięki temu połączenie z cholewką pozostaje szczelne również w ruchu.
function rim(sole,upper){
 const key=({position:p,skinWeight:w},i)=>[p.getX(i),p.getY(i),p.getZ(i),w.getX(i)].join('/')

 const edges=new Set(),a=upper.geometry.attributes,b=sole.geometry.attributes
 for(let i=0;i<a.position.count;i++)edges.add(key(a,i))
 // Po scaleniu identycznych wierzchołków jedynie rant przy cholewce
 // ma po jednym trójkącie na krawędź. Pozostałe są wspólne.
 const border=new Set(),ix=sole.geometry.index.array
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){
  const u=key(b,ix[i+k]),v=key(b,ix[i+(k+1)%3])
  const segment=u<v?u+'|'+v:v+'|'+u
  if(!border.delete(segment))border.add(segment)
 }
 assert(border.size>0)
 for(const segment of border)for(const vertex of segment.split('|'))
  assert(edges.has(vertex),'Rozłączony szew podeszwy '+vertex)
}

const ray=new Ray(),hit=V()
function crosses(a,b){
 for(let j=0;j<3;j++){
  ray.origin.copy(a[j]);ray.direction.subVectors(a[(j+1)%3],a[j])
  const length=ray.direction.length()
  if(length<1e-8)continue
  ray.direction.divideScalar(length)
  if(ray.intersectTriangle(...b,false,hit)&&hit.distanceTo(ray.origin)<length-1e-7)return true
 }
 return false
}
// Porównujemy trójkąty mankietów ze sznurówkami i cholewką po skinningu.
// Położenie spodni przy kolanie i wyżej nie wpływa na test styku.
function layer(mesh,jeans){
 const {index,attributes:{position:p}}=mesh.geometry
 const points=new Map(),tris=[]
 for(let i=0;i<index.count;i+=3){
  const tri=[i,i+1,i+2].map(j=>index.getX(j))
  if(jeans&&tri.every(j=>p.getY(j)>.17))continue
  const v=tri.map(j=>{
   if(!points.has(j))points.set(j,V())
   return points.get(j)
  })
  tris.push({v,box:new Box3()})
 }
 return ()=>{
  for(const [i,v] of points)mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
  for(const t of tris)t.box.setFromPoints(t.v)
  return tris
 }
}
function cuffs(actor,shoes){
 const pants=[]
 actor.rig.traverse(m=>{
  if(m.isSkinnedMesh&&/^(Dół • baggy|Wywinięcie • denim|Krawędź • indygo|Ścieg • płótno)$/.test(m.material.name))
   pants.push(layer(m,true))
 })
 assert(pants.length>=2)
 const samples=shoes.map(m=>layer(m,false))
 return label=>{
  const grid=new Map()
  function cells({min,max},visit){
   for(let z=Math.floor(min.z*50);z<=max.z*50;z++)
    for(let y=Math.floor(min.y*50);y<=max.y*50;y++)
     for(let x=Math.floor(min.x*50);x<=max.x*50;x++)visit(x+512*(y+512*z))
  }
  for(const sample of samples)for(const t of sample())cells(t.box,k=>{
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(t)
  })
  for(const sample of pants)for(const t of sample())cells(t.box,k=>{
   for(const s of grid.get(k)??[]){
    if(!t.box.intersectsBox(s.box))continue
    assert(!crosses(t.v,s.v)&&!crosses(s.v,t.v),label+' / nogawka '+hit.toArray())
   }
  })
  stats.checks++
 }
}

for(const detail of [0,1]){
 const lengths=[]
 for(const feet of [-1,0,1]){
  const a=await engine.create({...source,feet,legCut:'wide',legHem:0,legOpening:0,legFit:0},{detail})
  const shoes=a.rig.getObjectByName('Obuwie')
  assert(shoes?.userData.sneakers)
  const [sole,upper,laces]=['Guma','Buty','Sznurówki'].map(name=>shoes.children.find(m=>m.material.name===name))
  for(const m of [sole,upper,laces])verify(a,m)
  rim(sole,upper)
  const p=sole.geometry.attributes.position
  lengths.push(new Box3().setFromBufferAttribute(p).getSize(V()).z)
  const c=upper.geometry.attributes.color
  assert(c.array.some((v,i)=>i%3===0&&v>.8&&c.array[i+1]>.8),'Brak jasnej taśmy')
  assert(c.array.some((v,i)=>i%3===0&&c.array[i+1]>.08&&c.array[i+1]>3*v),'Brak zielonej cholewki')
  let released=0
  if(!detail)upper.material.map.addEventListener('dispose',()=>released++)
  if(!feet)stats.triangles.push(shoes.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0))
  const contact=cuffs(a,[upper,laces]),v=V()
  for(const [mode,duration] of [['idle',a.clips[0].duration],['walk',a.clips[1].duration],['run',a.clips[2].duration],['fitting',fittingDuration]]){
   for(let i=0;i<60;i++){
    const t=duration*i/60,label=[detail,feet,mode,t].join(' / ')
    a.sample(t,mode)
    let low=Infinity
    for(let j=0;j<p.count;j++)low=Math.min(low,sole.getVertexPosition(j,v).applyMatrix4(sole.matrixWorld).y*1000)
    assert(low> -2&&(mode==='run'?low<90:low<2),label+' / podłoże '+low)
    stats.floor=Math.min(stats.floor,low)
    if(i%5===0)contact(label)
    stats.poses++
   }
  }
  stats.pairs++
  a.dispose()
  if(!detail)assert.equal(released,1)
 }
 assert(lengths[0]<lengths[1]&&lengths[1]<lengths[2])
}
for(const [r,opts] of [[modular(source),{}],[source,{underwear:true}],[{source:'D16'},{}],[{source:'H02'},{}]]){
 const a=await engine.create(r,opts)
 assert(!a.rig.getObjectByName('Obuwie')?.userData.sneakers)
 a.dispose()
}
assert(stats.triangles[0]>stats.triangles[1])
engine.dispose()
console.log('Sneakersy Łucji',stats)
