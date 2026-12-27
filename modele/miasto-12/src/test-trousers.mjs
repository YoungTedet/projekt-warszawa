// node src/test-trousers.mjs
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Box3,Vector3,Ray} from 'three'
import {presets,modular,createEngine,trybuna,training} from './engine.mjs'
import {nodeLoad} from './read.mjs'
import {pivot} from './sculpt.mjs'
import {bake} from './export.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const engine=createEngine({load:nodeLoad})
const lucja=presets.find(p=>p.recipe.source==='A03').recipe
const stats={models:0,poses:0,triangles:0,clips:0,legChecks:0,waistChecks:0,foldChecks:0}
const abs=Math.abs
const point=new Vector3()
function garment(a){
 let cloth,cuff,socks,pockets
 const layers=[]
 a.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const name=m.material.name
  if(name==='Dół • baggy'||m.name.startsWith('Bottom_')&&name==='Tkanina')cloth=m
  if(name==='Wywinięcie • denim')cuff=m
  if(name==='Kieszenie • jeans')pockets=m
  if(m.name.startsWith('Socks_')||name==='201e23')socks=m
  if(m.name.startsWith('Bottom_')||/^(Dół • baggy|Wywinięcie • denim|Krawędź • indygo|Ścieg • płótno|Szew boczny|Stębnówka|18283c)$/.test(name))layers.push(m)
 })
 return {cloth,cuff,socks,layers,pockets}
}
function verify(a,ms){
 for(const m of ms){
  const g=m.geometry,{position:p,skinIndex,skinWeight,normal}=g.attributes
  assert.equal(m.skeleton,a.skeleton)
  assert.ok(g.index.array.every(i=>i<p.count))
  for(const attr of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()]){
   assert.equal(attr.count,p.count)
   assert.ok(attr.array.every(Number.isFinite))
  }
  for(let i=0;i<p.count;i++){
   let total=0
   for(let j=0;j<4;j++){
    assert.ok(skinIndex.getComponent(i,j)<a.skeleton.bones.length)
    total+=skinWeight.getComponent(i,j)
   }
   assert.ok(abs(total-1)<.01)
   if(m.material.name==='Wywinięcie • denim')assert.ok(point.fromBufferAttribute(normal,i).length()>.99)
  }
  stats.triangles+=g.index.count/3
 }
}
function section(mesh,y,depth=.008){
 const p=mesh.geometry.attributes.position
 let lo=Infinity,hi=-Infinity
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)
  if(x<=0||abs(y-p.getY(i))>depth)continue
  lo=Math.min(lo,x);hi=Math.max(hi,x)
 }
 assert.ok(hi>lo)
 return Math.round((hi-lo)*1000)
}

// Compare two sets of triangles after skinning. Region membership is based
// on bind-space positions, allowing the same probe to run seated or standing.
function collisionProbe(a,meshes,zone='legs'){
 const waist=zone==='waist',self=zone==='fold'
 const hip=pivot(a.skeleton,'LeftUpLeg').y
 const tris=[[],[]],pts=[]
 for(const m of meshes){
  const g=m.geometry,p=g.attributes.position,ix=g.index.array
  const vv=Array.from({length:p.count},()=>new Vector3())
  pts.push([m,vv])
  for(let j=0;j<ix.length;j+=3){
   const ia=ix[j],ib=ix[j+1],ic=ix[j+2]
   let positive
   if(self){
    if(Math.max(p.getY(ia),p.getY(ib),p.getY(ic))<.20||Math.min(p.getY(ia),p.getY(ib),p.getY(ic))>hip-.16)continue
    positive=false
   }else if(waist){
    if(Math.max(p.getY(ia),p.getY(ib),p.getY(ic))<hip-.16||Math.min(p.getY(ia),p.getY(ib),p.getY(ic))>hip+.24)continue
    positive=/^(Góra • track|07271e|093327|051f18|0c4434|b7af92)$/.test(m.material.name)
   }else{
    // Exclude the permanently sewn crotch, a single panel.
    if(Math.max(p.getY(ia),p.getY(ib),p.getY(ic))>hip-.13)continue
    positive=p.getX(ia)>0
    if((p.getX(ib)>0)!==positive||(p.getX(ic)>0)!==positive)continue
   }
   tris[+positive].push([vv[ia],vv[ib],vv[ic]])
  }
 }
 if(self){
  tris[1]=tris[0]
  tris[0].forEach((triangle,i)=>triangle.id=i)
 }
 assert.ok(tris[0].length&&tris[1].length)
 const ray=new Ray(),hit=new Vector3()
 function intersects(u,v){
  for(let j=0;j<3;j++){
   ray.origin.copy(u[j])
   ray.direction.subVectors(u[(j+1)%3],u[j])
   const length=ray.direction.length()
   if(length<1e-6)continue
   ray.direction.divideScalar(length)
   if(ray.intersectTriangle(v[0],v[1],v[2],false,hit)){
    const d=hit.distanceTo(ray.origin)
    if(d>1e-6&&d<length-1e-6)return true
   }
  }
  return false
 }
 return ()=>{
  if(self)stats.foldChecks++;else if(waist)stats.waistChecks++;else stats.legChecks++
  for(const [m,vv]of pts)for(let i=0;i<vv.length;i++)m.getVertexPosition(i,vv[i]).applyMatrix4(m.matrixWorld)
  let right=-Infinity,left=Infinity
  for(const t of tris[0])right=Math.max(right,t[0].x,t[1].x,t[2].x)
  for(const t of tris[1])left=Math.min(left,t[0].x,t[1].x,t[2].x)
  if(right<left)return false
  const bins=new Map()
  for(let side=0;side<2;side++)for(const t of tris[side]){
   const [a,b,c]=t
   const l=Math.min(a.x,b.x,c.x),r=Math.max(a.x,b.x,c.x)
   if(l>right||r<left)continue
   const bottom=Math.floor(Math.min(a.y,b.y,c.y)*40),top=Math.floor(Math.max(a.y,b.y,c.y)*40)
   const z0=Math.floor(Math.min(a.z,b.z,c.z)*40),z1=Math.floor(Math.max(a.z,b.z,c.z)*40)
   for(let y=bottom;y<=top;y++)for(let z=z0;z<=z1;z++){
    const id=y*200+z,bucket=bins.get(id)
    if(side===0){if(bucket)bucket.push(t);else bins.set(id,[t]);continue}
    if(bucket)for(const u of bucket){
     if(self&&u.id>=t.id)continue
     if(Math.min(u[0].x,u[1].x,u[2].x)>r||Math.max(u[0].x,u[1].x,u[2].x)<l)continue
     // Neighbours share edges even where the fabric UVs split vertices.
     if(self&&u.some(p=>p.equals(a)||p.equals(b)||p.equals(c)))continue
     if(intersects(t,u)||intersects(u,t))return hit.toArray().map(x=>Math.round(x*1000)).join(' / ')
    }
   }
  }
  return false
 }
}
function waistProbe(a,layers,pockets){
 const tops=[]
 a.rig.traverse(m=>{
  if(m.isSkinnedMesh&&/^(Góra • track|07271e|093327|051f18|0c4434|b7af92)$/.test(m.material.name))tops.push(m)
 })
 return collisionProbe(a,[...tops,...layers,...(pockets?[pockets]:[])],'waist')
}
function checkFolds(a,cloth,id,detail){
 const probe=collisionProbe(a,[cloth],'fold')
 for(const [mode,t] of [['seated',0],['run',.12],['run',.24],['run',.50]]){
  a.sample(t,mode)
  assert.equal(probe(),false,'Zawinięcie nogawki '+[id,detail,mode,t].join(' / '))
 }
}
const cuts=['taper','original','straight','wide']
const sit='seated'
const frames=[['pose',0],...['walk','run','fitting'].flatMap(mode=>Array.from({length:10},(_,i)=>[mode,i*(mode==='fitting'?1.08:mode==='run'?.073:.11)]))]
frames.push([sit,0],[sit,2])
for(const detail of [0,1]){
 const widths=[]
 for(const legCut of cuts){
  const a=await engine.create({...lucja,...trybuna.settings,style:'none',legCut},{detail})
  const {cloth,cuff,layers,pockets}=garment(a)
  assert.ok(cloth&&cuff)
  verify(a,layers)
  assert.equal(!!pockets,!detail)
  if(pockets){
   verify(a,[pockets])
   const tex=pockets.material.map
   assert.ok(tex.isDataTexture&&tex.image.data.some((v,i)=>i%4===3&&v>0))
  }
  // The simplified hem should not have a solid disc crossing the ankle.
  const cp=cuff.geometry.attributes.position,ix=cuff.geometry.index.array
  for(let j=0;j<ix.length;j+=3)for(let k=0;k<3;k++){
   const x=ix[j+k],y=ix[j+(k+1)%3]
   assert.ok(Math.hypot(cp.getX(x)-cp.getX(y),cp.getZ(x)-cp.getZ(y))<.103)
  }
  assert.ok(cloth.morphTargetDictionary?.Denim_RightLeg!==undefined)
  const width=section(cuff,.12,.033)
  widths.push(width)
  if(legCut==='wide'){
   checkFolds(a,cloth,'trybuna',detail)
   for(const side of [-1,1]){
    let lo=Infinity,hi=-Infinity
    for(let i=0;i<cp.count;i++){
     if(cp.getX(i)*side<.195)continue
     lo=Math.min(lo,cp.getY(i));hi=Math.max(hi,cp.getY(i))
    }
    assert.ok(hi-lo>.053&&hi-lo<.074,'Szerokość wywinięcia '+[detail,side,hi-lo])
   }
   const probe=collisionProbe(a,[cloth,cuff])
   const waist=waistProbe(a,layers,pockets)
   let l=0,r=0,difference=0
   for(const [mode,t] of frames){
    a.sample(t,mode);stats.poses++
    if(pockets)assert.deepEqual(pockets.morphTargetInfluences,cloth.morphTargetInfluences)
    const [wl,wr]=cloth.morphTargetInfluences
    assert.ok(wl>=0&&wl<=1&&wr>=0&&wr<=1)
    l=Math.max(l,wl);r=Math.max(r,wr)
    difference=Math.max(difference,abs(wl-wr))
    const hit=probe()
    assert.equal(hit,false,'Przecięcie nogawek '+[detail,mode,t,hit])
    assert.equal(waist(),false,'Przecięcie pasa i bluzy '+[detail,mode,t])
    if(mode===sit)assert.ok(wl>.75&&wr>.75)
   }
   assert.ok(l>.94&&r>.94&&difference>.49)
   a.sample(0,'pose');assert.deepEqual(cloth.morphTargetInfluences,[0,0])
   const clip=bake(a,'run')
   const track=clip.tracks.find(track=>track.name===cloth.name+'.morphTargetInfluences')
   assert.ok(track&&track.getValueSize()===2&&track.times.length>5)
   stats.clips++
  }
  a.dispose();stats.models++
 }
 for(let i=1;i<widths.length;i++)assert.ok(widths[i]-widths[i-1]>5,'Brak różnic między krojami '+widths)
 console.log('Szerokości wywinięcia w mm, LOD',detail,cuts.join(' / '),widths.join(' / '))
}
// Press the same photo outfit into the new anatomical extremes. Sample the
// full cycle, including the point where both knees flex into the seated pose.
for(const detail of [0,1])for(const {id,settings} of [
 ...training,...[-1,1].map(glutes=>({id:'glutes '+glutes,settings:{glutes}}))
]){
 const a=await engine.create({...lucja,...trybuna.settings,...settings,style:'none'},{detail})
 try{
  for(const [key,value] of Object.entries(settings))assert.equal(a.recipe[key],value)
  const {cloth,cuff,layers,pockets}=garment(a)
  verify(a,layers)
  checkFolds(a,cloth,id,detail)
  const probe=collisionProbe(a,[cloth,cuff]),waist=waistProbe(a,layers,pockets)
  for(const [mode,t] of frames){
   a.sample(t,mode);stats.poses++
   const label=[id,detail,mode,t].join(' / ')
   assert.equal(probe(),false,'Przecięcie nogawek '+label)
   assert.equal(waist(),false,'Przecięcie pasa i bluzy '+label)
  }
 }finally{a.dispose();stats.models++}
}
for(const detail of [0,1])for(const base of [lucja,...presets.map(p=>modular(p.recipe))]){
 const label=base.source||base.frame
 const hems=[]
 for(const sign of [-1,1]){
  const a=await engine.create({...base,style:'none',bottom:'denim',legCut:'wide',
    legFit:sign,legOpening:sign,legHem:sign,trouserFabric:'denim'},{detail})
  const {cloth,cuff,socks,layers}=garment(a)
  verify(a,layers)
  // The conservative Three.js bounding box includes both knee morph
  // ranges. Measure the actual hem in the bind pose instead.
  const bounds=m=>new Box3().setFromBufferAttribute(m.geometry.attributes.position)
  const hem=Math.min(...layers.map(m=>bounds(m).min.y))
  assert.ok(bounds(socks).max.y>hem+.014,'Odkryta kostka '+label)
  assert.ok(hem>.044,'Nogawka za nisko '+label)
  hems.push(hem)
  const probe=collisionProbe(a,[cloth,...(cuff?[cuff]:[])])
  for(const mode of ['pose','walk','run','fitting']){
   a.sample(.34,mode);stats.poses++
   assert.equal(probe(),false,'Przecięcie nogawek '+[label,detail,sign,mode])
   for(const m of [cloth,cuff,socks])if(m)for(let i=0;i<m.geometry.attributes.position.count;i+=8){
    m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld)
    assert.ok(Number.isFinite(point.x+point.y+point.z)&&point.y>-.005)
   }
  }
  a.dispose();stats.models++
 }
 assert.ok(hems[0]-hems[1]>.061,'Zakres długości '+label+' '+hems)
}
// Compare the deformations themselves. A fabric swap must change the fold
// profile, including what happens in motion, even on a textureless renderer.
{
 const actors=[]
 try{
  for(const trouserFabric of ['original','denim','mesh']){
   const actor=await engine.create({...lucja,style:'none',legCut:'wide',trouserFabric},{detail:0})
   actors.push(actor);stats.models++
  }
  const [original,denim,mesh]=actors.map(garment)
  const map=denim.pockets.material.map
  assert.equal(original.pockets.material.map,map)
  assert.equal(mesh.pockets,undefined)
  let disposed=0
  map.addEventListener('dispose',()=>disposed++)
  const stiff=denim.cloth.geometry,soft=mesh.cloth.geometry
  function difference(x,y){
   // UV panel splits duplicate vertices, so compare matching corners.
   assert.equal(stiff.index.count,soft.index.count)
   let d=0
   for(let i=0;i<stiff.index.count;i++)for(let k=0;k<3;k++){
    const u=stiff.index.array[i],v=soft.index.array[i]
    d=Math.max(d,abs(x.getComponent(u,k)-y.getComponent(v,k)))
   }
   return d
  }
  assert.ok(difference(stiff.attributes.position,soft.attributes.position)>.001)
  for(let j=0;j<2;j++)assert.ok(difference(stiff.morphAttributes.position[j],soft.morphAttributes.position[j])>.001)
  actors[0].dispose()
  assert.equal(disposed,0)
  actors[1].dispose()
  assert.equal(disposed,1)
 }finally{for(const actor of actors)actor.dispose()}
}
assert.equal(engine.stats().refs,0)
engine.dispose()
console.log('Kontrola spodni',stats)
