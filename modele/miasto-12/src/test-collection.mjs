// node src/test-collection.mjs — bez przeglądarki i bez zapisywania plików.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {RepeatWrapping,SRGBColorSpace,NoColorSpace} from 'three'
import {createEngine,presets,recipe,modular,encode,decode,changePiece,makeupLooks,
 fabrics,placements,printsList,outfits,normalizeMakeup,normalizeCut} from './engine.mjs'
import {prints,drawPrint} from './prints.mjs'
import {nodeLoad} from './read.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const engine=createEngine({load:nodeLoad,limit:8})
const clean=normalizeMakeup(),original=normalizeCut()
const intense={...makeupLooks.find(m=>m.id==='evening').settings,freckles:1,highlight:1,gloss:1,mascara:1,liner:1}
const graphics=new Set(prints.map(p=>p.id))
const zones=new Set(placements.map(p=>p.id))
assert.deepEqual(presets.map(p=>p.recipe.source).sort(),['A03','D16','H02'])
assert.equal(graphics.size,10)
assert.deepEqual(zones,new Set(['front','chest','back']))
assert.deepEqual(printsList.map(p=>p.id),['original','none',...graphics])

function roundtrip(value){
 const r=recipe(value),key=encode(r),copy=decode(key)
 assert.deepEqual(copy,JSON.parse(JSON.stringify(r)))
 assert.equal(encode(copy),key)
 return copy
}
function fields(r,expected){
 for(const [k,v] of Object.entries(expected))assert.equal(r[k],v,k)
}
for(const {recipe:source} of presets){
 const base=modular(roundtrip(source))
 assert.equal(base.frame,source.source)
 for(const {settings} of outfits)for(const look of makeupLooks){
  const r=roundtrip({...base,...settings,...look.settings})
  fields(r,{...settings,...look.settings,frame:source.source})
 }
 const r=roundtrip({...base,...intense,...outfits[1].settings,hairSeed:314})
 // Długości dawnych linków. Kolejność pól jest częścią formatu.
 assert.deepEqual(Object.keys(r).slice(68,97),[
  'lipTint','gloss','shadow','liner','mascara','blush','highlight','contour','freckles','foundation',
  'lipColor','shadowColor','linerColor','blushColor','linerStyle','shadowStyle',
  'fabric','trouserFabric','print','printPlace','fit','hem','sleeve','shoulderDrop',
  'legFit','legOpening','legHem','printSize','frame'
 ])
 for(const n of [63,67,68,84,96,97,103,104]){
  const hash=Buffer.from(JSON.stringify(Object.values(r).slice(0,n))).toString('base64url')
  const recovered=decode(hash)
  fields(recovered,{hairSeed:n>=68?314:r.seed,...(n>=84?intense:clean),
   ...(n>=96?normalizeCut(r):original),head:r.head,frame:source.source})
  roundtrip(recovered)
 }
 const shirt=changePiece(r,'top','tee'),pants=changePiece(r,'bottom','chino')
 fields(shirt,{...intense,top:'tee',fabric:'original',print:'original',printSize:0,
  shoulderDrop:0,bottom:r.bottom,trouserFabric:r.trouserFabric,legFit:r.legFit})
 fields(pants,{...intense,bottom:'chino',trouserFabric:'original',legFit:0,
  top:r.top,print:r.print,fabric:r.fabric,shoulderDrop:r.shoulderDrop})
}
fields(roundtrip({print:'?',printPlace:'?',fabric:'?',trouserFabric:'?',linerStyle:'?',shadowStyle:'?',lipColor:'red'}),
 {...clean,...original})
fields(roundtrip({lipTint:2,gloss:-1,blush:.267,lipColor:'#AB0123',fit:-5,printSize:7}),
 {lipTint:1,gloss:0,blush:.27,lipColor:'#ab0123',fit:-1,printSize:1})
assert.throws(()=>decode('!'))

// Node nie rasteruje SVG. Zapisujemy ścieżki i wywołania rysowania,
// aby wyłapać również pustą lub powtórzoną ilustrację, poza testami UV.
function vectors(){
 const prior=globalThis.Path2D,seen=new Set()
 try{
  globalThis.Path2D=class{constructor(path){assert.ok(path&&!/NaN|Infinity|undefined/.test(path));this.path=path}}
  for(const id of graphics){
   const paths=[]
   let depth=0
   const ctx={save(){depth++},restore(){assert.ok(--depth>=0)},measureText:s=>({width:s.length*96}),
    translate(){},rotate(){},scale(){},transform(){},setLineDash(){},fillText(){},strokeText(){},
    fill(p){paths.push(p.path)},stroke(p){paths.push(p.path)}}
   assert.equal(drawPrint(ctx,id),true)
   assert.equal(depth,0,id)
   assert.ok(paths.length>2,id)
   seen.add(JSON.stringify(paths))
  }
  assert.equal(seen.size,graphics.size)
  assert.equal(drawPrint(null,'?'),false)
 }finally{
  if(prior===undefined)delete globalThis.Path2D
  else globalThis.Path2D=prior
 }
}
vectors()

// Dwie wersje modelu mogą jednocześnie korzystać z jednej tekstury.
// Materiały i geometrie stroju należą wyłącznie do konkretnej wersji.
const disposals=new WeakMap()
let released=0,models=0,printed=0
const combinations=new Set()
function watch(resource){
 if(!disposals.has(resource)){
  disposals.set(resource,0)
  resource.addEventListener('dispose',()=>disposals.set(resource,disposals.get(resource)+1))
 }
 assert.equal(disposals.get(resource),0,resource.name)
}
function release(current,next){
 if(!current)return
 current.actor.dispose()
 current.actor.dispose()
 for(const x of current.owned){
  const retained=next?.owned.has(x)
  if(retained)assert.ok(x.isTexture,x.name)
  else released++
  assert.equal(disposals.get(x),retained?0:1,'Zwalnianie '+x.name)
 }
 if(next)for(const x of next.owned)assert.equal(disposals.get(x),0,x.name)
}
function verifyFabric(meshes,prefix,id,owned){
 const cloth=meshes.filter(m=>m.name.startsWith(prefix)&&m.material.name==='Tkanina')
 assert.ok(cloth.length,prefix+' '+id)
 for(const {geometry:g,material:m} of cloth){
  if(id==='original'){
   assert.ok(!m.map&&!m.normalMap)
   continue
  }
  assert.equal(m.map?.name,id+'-base')
  assert.equal(m.normalMap?.name,id+'-normal')
  assert.equal(m.map.colorSpace,SRGBColorSpace)
  assert.equal(m.normalMap.colorSpace,NoColorSpace)
  assert.ok(m.roughness>0&&m.roughness<=1&&m.metalness===0)
  assert.ok(g.attributes.uv.array.every(Number.isFinite))
  for(const tex of [m.map,m.normalMap]){
   assert.ok(tex.isDataTexture)
   assert.ok(tex.wrapS===RepeatWrapping&&tex.wrapT===RepeatWrapping)
   const {data,width,height}=tex.image
   assert.equal(data.length,width*height*4)
   assert.ok(data.some((v,i)=>i%4===0&&v!==data[0]))
   owned.add(tex)
  }
 }
 return cloth[0].material
}
function verifyPrint(meshes,actor,owned){
 const r=actor.recipe
 const id=r.print==='original'?(r.top==='street'?'powisle':'none'):r.print
 const layers=meshes.filter(m=>m.name.startsWith('Print_'))
 assert.equal(layers.length,id==='none'?0:1,r.top+' '+id)
 if(r.top==='street'||r.print!=='original')assert.ok(!meshes.some(m=>m.material.name==='Sitodruk'))
 if(!layers.length)return
 const [layer]=layers,{material:m,geometry:g}=layer
 assert.equal(layer.userData.print,id)
 assert.ok(layer.skeleton===actor.skeleton)
 assert.ok(m.polygonOffset&&m.alphaTest>0)
 assert.equal(m.map.name,'Nadruk_'+id)
 assert.equal(m.map.colorSpace,SRGBColorSpace)
 assert.equal(m.map.flipY,false)
 if(m.map.userData.deferred)assert.equal(m.map.image.data[3],0)
 else assert.ok(m.map.image.width>1)
 owned.add(m.map)
 const {position:p,uv,skinWeight:w,skinIndex:b}=g.attributes
 const sign=r.printPlace==='back'?-1:1
 let left=0,right=0
 for(let i=0;i<p.count;i++){
  if(uv.getX(i)<uv.getX(left))left=i
  if(uv.getX(i)>uv.getX(right))right=i
  assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.01)
 }
 assert.ok(b.array.every(i=>i<actor.skeleton.bones.length))
 assert.ok(g.index.count>0&&g.index.count%3===0&&g.index.array.every(i=>i<p.count))
 assert.ok(uv.getX(left)<=.1&&uv.getX(right)>=.9)
 const span=sign*(p.getX(right)-p.getX(left))/(uv.getX(right)-uv.getX(left))
 const cx=p.getX(left)-sign*span*(uv.getX(left)-.5)
 const cy=p.getY(left)+span*(uv.getY(left)-.5)
 assert.ok(span>0&&span<.42)
 if(r.printPlace==='chest')assert.ok(span<.16&&cx>.06&&cx<.09)
 else assert.ok(span>.16&&Math.abs(cx)<1e-5)
 for(let i=0;i<p.count;i++){
  assert.ok(Math.abs(p.getX(i)-cx-sign*span*(uv.getX(i)-.5))<1e-5)
  assert.ok(Math.abs(p.getY(i)-cy+span*(uv.getY(i)-.5))<1e-5)
 }
 printed++
 combinations.add(id+'/'+r.printPlace+'/'+actor.detail)
}
async function inspect(input,detail,underwear=false){
 const r=roundtrip(input),key=encode(r)
 const actor=await engine.create(r,{detail,underwear})
 const meshes=[],owned=new Set(),skinLayers=new Set()
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  meshes.push(m)
  if(/^(Top|Bottom|Body|Print)_/.test(m.name)){
   owned.add(m.geometry)
   owned.add(m.material)
   if(m.material.name==='Cera'){
    skinLayers.add(m.name.split('_')[0])
    // nodeLoad pomija oryginalne tekstury. Mapa tu oznacza wyciek
    // materiału twarzy przez klonowanie podczas ubierania postaci.
    for(const key of ['aoMap','roughnessMap','metalnessMap'])
     assert.ok(!m.material[key],'Mapa twarzy na kończynach '+[r.frame,detail,m.name,key].join('/'))
   }
  }
 })
 if(underwear)assert.ok(skinLayers.has('Body'))
 if(!r.source&&r.top==='tee'&&r.bottom==='bermuda')assert.ok(skinLayers.has('Top')&&skinLayers.has('Bottom'))
 const face=meshes.find(m=>m.material.name==='Cera'&&!/^(Top|Bottom|Body)_/.test(m.name))
 const pigment=face.material.aoMap,colors=face.geometry.attributes.color?.array
 if(r.freckles||r.liner||r.mascara){
  assert.ok(pigment?.isDataTexture)
  assert.ok(face.material.vertexColors&&colors.every(Number.isFinite))
  const {data,width,height}=pigment.image
  assert.equal(width,detail?128:384)
  assert.equal(height,width)
  assert.ok(data.some((v,i)=>i%4===0&&v<255))
  if(r.gloss||r.highlight){
   assert.ok(pigment===face.material.roughnessMap&&pigment===face.material.metalnessMap)
   assert.ok(data.some((v,i)=>i%4===1&&v<255))
  }
  owned.add(pigment)
 }else assert.ok(!pigment)
 let shirt
 if(!r.source){
  shirt=verifyFabric(meshes,'Top_',r.fabric,owned)
  const bottom=verifyFabric(meshes,'Bottom_',r.trouserFabric,owned)
  if(r.fabric===r.trouserFabric&&r.fabric!=='original')assert.ok(shirt.map===bottom.map)
  verifyPrint(meshes,actor,owned)
 }else assert.ok(!meshes.some(m=>m.userData.print))
 for(const x of owned)watch(x)
 actor.sample(.37,'walk')
 assert.equal(encode(actor.root.userData.character),key)
 models++
 return {actor,owned,pigment,colors,shirt}
}

try{
 for(const detail of [0,1])for(const [person,{recipe:source}] of presets.entries()){
  const base=modular(source)
  let current
  async function change(r,underwear=false){
   const next=await inspect(r,detail,underwear)
   release(current,next)
   current=next
   return next
  }
  try{
   const bare=await change(source)
   const made=await change({...source,...intense})
   assert.ok(made.colors.some((v,i)=>Math.abs(v-(bare.colors?.[i]??1))>.01))
   await change({...source,...intense},true)
   const top={...base,...intense,top:'tee',bottom:'bermuda',fabric:'cotton',trouserFabric:'cotton'}
   const first=await change({...top,print:'powisle'})
   const next=await change({...top,top:'street',print:'original'})
   assert.ok(first.shirt.map===next.shirt.map&&first.shirt.normalMap===next.shirt.normalMap)
   assert.ok(first.pigment===next.pigment)
   await change({...top,...clean,top:'street',print:'none'})
   for(const [i,{settings}] of outfits.entries()){
    await change({...base,...settings,...makeupLooks[i%makeupLooks.length].settings})
   }
   // Każdy motyw we wszystkich trzech położeniach przy obu LOD.
   for(const [i,{id}] of prints.entries()){
    const printPlace=placements[(person+i)%3].id
    const printSize=[-1,0,1][(person+detail+2*i)%3]
    await change({...base,...intense,top:'tee',print:id,printPlace,printSize,
     fabric:fabrics[i%fabrics.length].id,trouserFabric:fabrics[(i+2)%fabrics.length].id})
   }
   const reset=await change(source)
   assert.deepEqual(reset.colors,bare.colors)
  }finally{release(current)}
  assert.equal(engine.stats().refs,0)
  console.log(source.source,'LOD',detail,'OK')
 }
}finally{engine.dispose()}
assert.deepEqual(engine.stats(),{assets:0,refs:0})
for(const id of graphics)for(const place of zones)for(const lod of [0,1])assert.ok(combinations.has(id+'/'+place+'/'+lod))
console.log({models,printed,released,graphics:graphics.size,placements:zones.size,fabrics:fabrics.length-1,makeup:makeupLooks.length})
