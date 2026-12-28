// node src/test-crest.mjs — rzeczywiste siatki A03 i kontrola animacji bez WebGL.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Vector3,SRGBColorSpace} from 'three'
import {nodeLoad} from './read.mjs'
import {createEngine} from './engine.mjs'
import {crest} from './crest.mjs'
import {bake} from './export.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const engine=createEngine({load:nodeLoad})
const spec={source:'A03',fabric:'tricot',trouserFabric:'denim'}
const patch=(a,r={})=>crest({rig:a.rig,sk:a.skeleton,detail:a.detail,r:{...a.recipe,...r}})
const locate=a=>a.rig.getObjectByName('Haft_adi')
const base=a=>a.rig.getObjectByName('Krój_•_track')

function coverage(m){
 const {material,geometry}=m
 assert.equal(material.map.colorSpace,SRGBColorSpace)
 assert.ok(material.normalMap.isDataTexture)
 const {data,width:n}=material.map.image
 const {uv}=geometry.attributes,ix=geometry.index.array
 function inside(u,v){
  for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2]
   const x=uv.getX(a),y=uv.getY(a)
   const dx=uv.getX(b)-x,dy=uv.getY(b)-y,ex=uv.getX(c)-x,ey=uv.getY(c)-y
   const det=dx*ey-dy*ex
   const f=((u-x)*ey-(v-y)*ex)/det,h=(dx*(v-y)-dy*(u-x))/det
   if(f>=0&&h>=0&&f+h<=1)return true
  }
  return false
 }
 let pixels=0,lo=n,hi=0
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  if(data[4*(y*n+x)+3]<128)continue
  assert.ok(inside((x+.5)/n,(y+.5)/n),'Haft poza siatką')
  pixels++
  lo=Math.min(lo,x);hi=Math.max(hi,x)
 }
 const span=(hi-lo)*56/n
 assert.ok(span>40&&span<50&&pixels>n*n*.18)
 assert.ok(lo>1&&hi<n-2)
 return span.toFixed(1)
}

function movement(a,m){
 const coat=base(a),p=coat.geometry.attributes.position
 const c=m.geometry.attributes.position,uv=m.geometry.attributes.uv
 assert.ok(m.skeleton===coat.skeleton)
 assert.equal(m.morphTargetInfluences,coat.morphTargetInfluences)
 const ids=[]
 for(let i=0;i<c.count;i++){
  const cx=c.getX(i)-.056*(uv.getX(i)-.5)
  assert.ok(cx>.035&&cx<.09)
  for(let j=0;j<p.count;j++){
   if(p.getX(j)!==c.getX(i)||p.getY(j)!==c.getY(i))continue
   if(Math.abs(p.getZ(j)+.00065-c.getZ(i))<1e-6){ids.push(j);break}
  }
 }
 assert.equal(ids.length,c.count)
 const from=new Vector3(),to=new Vector3()
 let gap=0
 for(const action of ['fitting','walk','run','wave'])for(let j=0;j<20;j++){
  a.sample(j*.54,action)
  for(let i=0;i<c.count;i++){
   coat.getVertexPosition(ids[i],from)
   m.getVertexPosition(i,to)
   const distance=from.distanceTo(to)
   assert.ok(distance>.00035&&distance<.0007,action+' '+distance)
   gap=Math.max(gap,distance)
  }
 }
 if(m.morphTargetInfluences?.length){
  const clip=bake(a,'fitting','natural',4)
  const target=name=>clip.tracks.find(t=>t.name===name+'.morphTargetInfluences')
  assert.deepEqual(target(m.name).values,target(coat.name).values)
 }
 return (gap*1000).toFixed(3)
}

try{
 for(const detail of [0,1]){
  const a=await engine.create(spec,{detail})
  const b=await engine.create({...spec,fabric:'original'},{detail})
  try{
   assert.ok(!locate(b))
   for(const changed of [{source:'D16'},{source:'H02'},{source:''},{fabric:'original'},{crest:false}]){
    assert.equal(patch(b,{fabric:'tricot',crest:true,...changed}),null)
   }
   const m=locate(a)
   assert.ok(m?.isSkinnedMesh)
   // Sztuczna fałda sprawdza przeniesienie ruchu również przy stałym kroju.
   const coat=base(b),g=coat.geometry
   const delta=g.attributes.position.clone()
   delta.name='Fałda kontrolna'
   for(let i=0;i<delta.count;i++)delta.setXYZ(i,0,0,.005*Math.sin(i*.18))
   g.morphAttributes.position=[delta]
   g.morphAttributes.normal=[]
   g.morphTargetsRelative=true
   coat.updateMorphTargets()
   coat.morphTargetInfluences[0]=.8
   const second=patch(b,{fabric:'tricot',crest:true})
   assert.ok(second.material.map===m.material.map&&second.material.normalMap===m.material.normalMap)
   assert.equal(coverage(m),coverage(second))
   assert.equal(movement(a,m),movement(b,second))
   let disposed=0
   for(const map of [m.material.map,m.material.normalMap])map.addEventListener('dispose',()=>disposed++)
   console.log({detail,triangles:m.geometry.index.count/3,widthMM:coverage(m),gapMM:movement(a,m)})
   a.dispose()
   assert.equal(disposed,0)
   b.dispose()
   assert.equal(disposed,2)
  }finally{a.dispose();b.dispose()}
 }
}finally{engine.dispose()}
assert.deepEqual(engine.stats(),{assets:0,refs:0})
