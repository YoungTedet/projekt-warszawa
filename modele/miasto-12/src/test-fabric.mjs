// node src/test-fabric.mjs — bez przeglądarki, na prawdziwych siatkach GLB.
// nodeLoad pomija oryginalne obrazy. Nowe mapy sprawdzamy piksel po pikselu.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Color,Vector3,NoColorSpace,RepeatWrapping,SRGBColorSpace} from 'three'
import {createEngine,modular,presets,tops,bottoms,fabrics,recipe,encode,decode} from './engine.mjs'
import {dressFabric} from './fabric.mjs'
import {nodeLoad} from './read.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const engine=createEngine({load:nodeLoad,limit:8})
const lucja=presets.find(p=>p.recipe.source==='A03').recipe
const sports=recipe({...lucja,fabric:'tricot',trouserFabric:'denim'})
const collection=fabrics.map(t=>t.id).filter(id=>id!=='original')
const seen=new Set(),ratios=[]
const track='Góra • track',jeans='Dół • baggy'
let count=0,maxStretch=0
function meshes(a,match){
 const found=[]
 a.rig.traverse(m=>{if(m.isSkinnedMesh&&match(m))found.push(m)})
 return found
}
const clothes=a=>meshes(a,m=>a.recipe.source?
 m.material.name===track||m.material.name===jeans:m.material.name==='Tkanina')
const upper=m=>m.material.name===track||m.name.startsWith('Top_')
const look=(a,p)=>dressFabric({rig:a.rig,sk:a.skeleton,r:{...a.recipe,...p}})

function texture(map,srgb){
 assert.ok(map?.isDataTexture)
 assert.equal(map.colorSpace,srgb?SRGBColorSpace:NoColorSpace)
 assert.ok(map.wrapS===RepeatWrapping&&map.wrapT===RepeatWrapping)
 assert.ok(map.generateMipmaps&&!map.flipY)
 const {width:w,height:h,data}=map.image
 assert.equal(w,h)
 assert.ok(w>=256&&data.length===w*h*4)
 // Skok na granicy kafli porównujemy z typową różnicą między
 // sąsiednimi wierszami/kolumnami tej samej przędzy.
 let x=0,y=0,left=0,top=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=4*(i+w*j)
  assert.equal(data[k+3],255)
  for(let n=0;n<3;n++){
   const dx=Math.abs(data[k+n]-data[k+n+(i? -4:4*(w-1))])
   const dy=Math.abs(data[k+n]-data[k+n+(j? -4*w:4*w*(h-1))])
   if(i)x+=dx
   else left+=dx
   if(j)y+=dy
   else top+=dy
  }
 }
 assert.ok(x>0&&y>0,map.name)
 assert.ok(left*(w-1)<3*x&&top*(h-1)<3*y,'Szew tekstury '+map.name)
}

function material(m,id){
 assert.equal(m.map?.name,id+'-base')
 assert.equal(m.normalMap?.name,id+'-normal')
 assert.ok(m.roughness>0&&m.roughness<=1&&!m.metalness)
 if(seen.has(id))return
 seen.add(id)
 texture(m.map,true)
 texture(m.normalMap,false)
 const normals=m.normalMap.image.data
 for(let i=0;i<normals.length;i+=4){
  const n=Math.hypot(normals[i]-127.5,normals[i+1]-127.5,normals[i+2]-127.5)
  assert.ok(Math.abs(n-127.5)<1&&normals[i+2]>127,id)
 }
 if(id==='tricot'||id==='leather'){
  assert.equal(m.roughnessMap?.name,id+'-orm')
  assert.ok(m.roughnessMap===m.metalnessMap)
  texture(m.roughnessMap,false)
  const {data}=m.roughnessMap.image
  let sum=0
  for(let i=0;i<data.length;i+=4){
   assert.equal(data[i+2],0)
   sum+=data[i+1]
  }
  const roughness=m.roughness*sum*4/data.length/255
  assert.ok(id==='tricot'?roughness>.69&&roughness<.81:roughness>.28&&roughness<.57,id+' '+roughness)
 }
}

// Mierzymy powierzchnię, aby wąskie trójkąty obramowania nie ważyły
// więcej niż środek rękawa czy nogawki. Jeden kafel ma 125 × 125 mm.
function metric(m,scale){
 const g=m.geometry,{uv,position:p,skinIndex,skinWeight}=g.attributes,ix=g.index.array
 for(const a of [uv,skinIndex,skinWeight])assert.equal(a.count,p.count)
 assert.ok(uv.array.every(Number.isFinite))
 assert.ok(ix.every(i=>i<p.count))
 const a=new Vector3(),b=new Vector3(),c=new Vector3()
 let total=0,pattern=0,distorted=0
 const span=.125*2.5**scale
 for(let n=0;n<ix.length;n+=3){
  const i=ix[n],j=ix[n+1],k=ix[n+2]
  a.fromBufferAttribute(p,i)
  b.fromBufferAttribute(p,j).sub(a)
  c.fromBufferAttribute(p,k).sub(a)
  const surface=b.cross(c).length()
  const x=uv.getX(i),y=uv.getY(i)
  const tile=Math.abs((uv.getX(j)-x)*(uv.getY(k)-y)-(uv.getX(k)-x)*(uv.getY(j)-y))*span*span
  total+=surface
  pattern+=tile
  if(tile<surface*.25||tile>surface*2.5)distorted+=surface
 }
 const ratio=pattern/total
 assert.ok(ratio>.78&&ratio<1.22,m.name+' skala '+ratio)
 assert.ok(distorted/total<.12,m.name+' odkształcenia '+distorted/total)
 ratios.push(ratio)
 maxStretch=Math.max(maxStretch,distorted/total)
}

function scales(a){
 const parts=clothes(a).map(m=>({m,base:m.geometry.attributes.uv.array.slice(),map:m.material.map}))
 for(const [weave,trouserWeave] of [[1,0],[0,-1],[-1,1],[.37,-.69],[0,0]]){
  look(a,{weave,trouserWeave})
  for(const {m,base,map} of parts){
   assert.ok(m.material.map===map)
   const size=2.5**(upper(m)?weave:trouserWeave)
   const current=m.geometry.attributes.uv.array
   assert.equal(current.length,base.length)
   for(let i=0;i<base.length;i++)assert.ok(Math.abs(current[i]*size-base[i])<2e-6)
  }
 }
}
function average(m){
 const {data}=m.map.image
 const v=new Color(),sum=new Color(0,0,0)
 for(let i=0;i<data.length;i+=4)sum.add(v.setRGB(data[i]/255,data[i+1]/255,data[i+2]/255,SRGBColorSpace))
 return sum.multiplyScalar(4/data.length).multiply(m.color)
}

// Każdy narożnik trójkąta pozostaje w miejscu również po podziale UV.
// Przeszycia, buty, pasek, podwinięcia i zamek nie przejmują nowego wzoru.
async function source(detail){
 // Use the very same cut for this UV-only comparison. fitTrack varies the
 // panel geometry with textile thickness and stiffness before mapping.
 const original=await engine.create(lucja,{detail})
 const {fitTrack}=await import('./track.mjs')
 fitTrack({rig:original.rig,sk:original.skeleton,r:sports,detail})
 const a=await engine.create(sports,{detail})
 try{
  const prev=new Map(meshes(original,()=>true).map(m=>[m.name,m]))
  const next=clothes(a)
  assert.ok(next.some(upper)&&next.some(m=>!upper(m)))
  for(const m of meshes(a,()=>true)){
   if(m.name==='Haft_adi'||m.material.name==='Lampas • kość słoniowa')continue
   const old=prev.get(m.name)
   if(!next.includes(m)){
    assert.equal(m.material.map,old.material.map)
    assert.deepEqual(m.geometry.attributes.uv?.array,old.geometry.attributes.uv?.array)
    continue
   }
   const top=upper(m)
   assert.ok(!old.material.map)
   material(m.material,top?'tricot':'denim')
   metric(m,0)
   const expected=new Color(top?'#0b3d30':'#28405f').multiply(old.material.color)
   const actual=average(m.material)
   for(const c of ['r','g','b'])assert.ok(Math.abs(actual[c]-expected[c])<.006,m.material.name)
   const g=m.geometry,before=old.geometry
   assert.equal(g.index.count,before.index.count)
   for(const key of ['position','normal','skinIndex','skinWeight','color']){
    const p=g.attributes[key],q=before.attributes[key]
    if(!q)continue
    assert.equal(p.normalized,q.normalized)
    for(let i=0;i<g.index.count;i++){
     const u=g.index.array[i],v=before.index.array[i]
     for(let k=0;k<p.itemSize;k++)assert.equal(p.getComponent(u,k),q.getComponent(v,k))
    }
   }
  }
  scales(a)
  const p=new Vector3()
  for(const t of [0,2.95,5.6,9.9]){
   a.sample(t,'fitting')
   for(const m of next)for(let i=0;i<m.geometry.attributes.position.count;i++){
    m.getVertexPosition(i,p)
    assert.ok(Number.isFinite(p.x+p.y+p.z))
   }
  }
 }finally{original.dispose();a.dispose()}
}

async function seamCopies(){
 const a=await engine.create(lucja,{detail:1})
 try{
  const top=clothes(a).find(upper)
  const bottom=clothes(a).find(m=>!upper(m))
  const g=top.geometry,p=g.attributes.position
  const ix=g.index.array.slice(),pantsUV=bottom.geometry.attributes.uv
  // Sztuczny cel o unikalnych wartościach ułatwia wykrycie przesunięć
  // w buforach przy podziale na korpus, rękawy, przód i tył.
  const delta=p.clone()
  delta.name='Fałdy'
  for(let i=0;i<delta.count;i++)delta.setXYZ(i,i,-i,0)
  g.morphAttributes.position=[delta]
  look(a,{fabric:'tricot',topColor:'#693517',weave:.45})
  const [copy]=g.morphAttributes.position
  assert.equal(top.material.color.getHexString(),'693517')
  assert.ok(copy.count>p.count)
  assert.equal(copy.count,g.attributes.position.count)
  assert.equal(copy.name,delta.name)
  assert.deepEqual(g.attributes.position.array.subarray(0,p.array.length),p.array)
  for(let i=0;i<ix.length;i++)assert.equal(copy.getX(g.index.array[i]),ix[i])
  assert.ok(bottom.geometry.attributes.uv===pantsUV&&!bottom.material.map)
 }finally{a.dispose()}
}

async function sharedTiles(){
 const a=await engine.create(sports,{detail:0})
 const b=await engine.create({...modular(lucja),top:'overshirt',bottom:'denim',
  fabric:'tricot',trouserFabric:'tricot',weave:1,trouserWeave:-1},{detail:1})
 const x=clothes(a).find(upper).material
 const maps=[x.map,x.normalMap,x.roughnessMap]
 let disposed=0
 try{
  const pair=clothes(b)
  for(const m of pair){
   for(const key of ['map','normalMap','roughnessMap'])assert.ok(m.material[key]===x[key])
   metric(m,upper(m)?1:-1)
  }
  for(const map of maps)map.addEventListener('dispose',()=>disposed++)
  a.dispose()
  assert.equal(disposed,0)
 }finally{a.dispose();b.dispose()}
 assert.equal(disposed,maps.length)
}

try{
 const sample=decode(encode({...sports,weave:.63,trouserWeave:-.44}))
 assert.equal(sample.weave,.63)
 assert.equal(sample.trouserWeave,-.44)
 assert.equal(sample.source,'A03')
 for(const detail of [0,1])for(const {recipe:sourceLook} of presets){
  const base=modular(sourceLook)
  for(const [i,{id:top}] of tops.entries()){
   const bottom=bottoms[i%bottoms.length].id
   const fabric=collection[i],trouserFabric=collection[(i+tops.length)%collection.length]
   const a=await engine.create({...base,top,bottom,fabric,trouserFabric},{detail})
   try{
    const pair=clothes(a)
    assert.ok(pair.some(upper)&&pair.some(m=>!upper(m)))
    for(const m of pair){
     material(m.material,upper(m)?fabric:trouserFabric)
     metric(m,0)
    }
    scales(a)
    count++
   }finally{a.dispose()}
  }
 }
 assert.deepEqual(seen,new Set(collection))
 for(const detail of [0,1])await source(detail)
 await seamCopies()
 await sharedTiles()
 assert.equal(engine.stats().refs,0)
}finally{engine.dispose()}
assert.deepEqual(engine.stats(),{assets:0,refs:0})
console.log({modular:count,source:'A03 · LOD 0/1',fabrics:seen.size,panels:ratios.length,
 minDensity:Math.min(...ratios).toFixed(3),maxDensity:Math.max(...ratios).toFixed(3),maxDistortion:maxStretch.toFixed(3)})
