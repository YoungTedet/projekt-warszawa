// Run from Silnik. The wardrobe files use EXT_meshopt_compression and external WebP.
// Unlike nodeLoad (used for the wearer only), this loader keeps the actual materials.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {editedCloset} from './closet-panel.mjs'
import {nodeLoad} from './read.mjs'
import {wardrobeModels,wardrobeItems,wardrobeSlots,wardrobeRecipe,loadWardrobeModel,
 createCloset,fullWardrobe} from './closet.mjs'

const dir='web/closet/',models=new Map(wardrobeModels.map(m=>[m.id,m]))
const files=new Map(),images=new Set(),decode=spawnSync('dwebp',['-version']).status===0
assert.equal(models.size,wardrobeModels.length)
assert.equal(new Set(wardrobeItems.map(p=>p.id)).size,wardrobeItems.length)
for(const item of wardrobeItems){
 assert(Object.hasOwn(wardrobeSlots,item.slot)&&item.levels.length,item.id)
 assert.deepEqual(item.levels,[0,1,2,3].slice(0,item.levels.length),item.id)
 for(const d of item.levels)files.set('closet/'+item.id+'-'+d+'.glb',{item,d})
}
const garments=files.size
for(const source of models.keys())for(const d of [0,1])files.set('closet/body-'+source+'-'+d+'.glb',{source,d})
assert.deepEqual([...files.keys()].sort(),readdirSync(dir).filter(x=>x.endsWith('.glb')).map(x=>'closet/'+x).sort())

// Each WebP is decoded once during the catalogue sweep. For dressing we need live
// pixels as well, but retaining all the decoded maps together would cost ~350 MiB.
function webp(uri,pixels){
 assert.match(uri,/^[a-f0-9]{24}\.webp$/)
 const b=readFileSync(dir+uri)
 assert.equal(b.toString('ascii',0,4),'RIFF',uri)
 assert.equal(b.readUInt32LE(4)+8,b.length,uri)
 assert.equal(b.toString('ascii',8,12),'WEBP',uri)
 const tag=b.toString('ascii',12,16)
 assert(['VP8 ','VP8X','VP8L'].includes(tag)&&b.readUInt32LE(16)+20<=b.length,uri)
 const [w,h]=tag==='VP8X'?[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]:
  tag==='VP8L'?[(b.readUInt16LE(21)&16383)+1,(b.readUInt32LE(21)>>>14&16383)+1]:
  [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]
 assert(w>0&&h>0&&w*h<=4096*4096,uri)
 let data=null
 if(decode&&(pixels||!images.has(uri))){
  const result=spawnSync('dwebp',['-quiet',dir+uri,'-pam','-o','-'],{maxBuffer:4*w*h+4096})
  assert.equal(result.status,0,uri+' '+(result.stderr||result.error))
  const pam=result.stdout,end=pam.indexOf('ENDHDR\n')
  assert(end>0&&pam.toString('ascii',0,end).includes('WIDTH '+w+'\nHEIGHT '+h+'\nDEPTH 4\n'),uri)
  data=result.stdout.subarray(end+7)
  assert.equal(data.length,w*h*4,uri)
 }
 images.add(uri)
 return new T.DataTexture(pixels?data:null,w,h)
}

const wraps={10497:T.RepeatWrapping,33071:T.ClampToEdgeWrapping,33648:T.MirroredRepeatWrapping}
function loader(pixels){
 return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(({json})=>({
  name:'EXT_texture_webp',
  async loadTexture(i){
   const t=json.textures[i],s=json.samplers[t.sampler],map=webp(json.images[t.extensions.EXT_texture_webp.source].uri,pixels)
   assert(s.wrapS in wraps&&s.wrapT in wraps)
   map.wrapS=wraps[s.wrapS];map.wrapT=wraps[s.wrapT];map.name=t.name||''
   return map
  }
 }))
}
const auditLoader=loader(false),dressLoader=loader(true)
async function load(path,reader=dressLoader){
 assert(files.has(path),'Nieoczekiwany plik lub próba wczytania dawcy '+path)
 const b=readFileSync('web/'+path)
 assert.equal(b.readUInt32LE(8),b.length,path)
 return reader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
}

function geometry(m,name){
 const {index,attributes}=m.geometry
 const {position:p,normal,skinIndex:j,skinWeight:w}=attributes
 assert(m.isSkinnedMesh&&m.skeleton&&p.count>0&&p.itemSize===3&&normal.itemSize===3,name)
 assert(index&&index.count%3===0&&index.array.every(i=>i<p.count),name)
 for(const [key,a] of Object.entries(attributes)){
  assert(a.count===p.count&&a.array.every(Number.isFinite),name+' '+key)
 }
 const n=m.skeleton.bones.length
 assert(w.itemSize===4&&j.itemSize===4&&j.array.every(i=>i>=0&&i<n),name+' stawy')
 for(let i=0;i<w.count;i++){
  const a=w.getX(i),b=w.getY(i),c=w.getZ(i),d=w.getW(i)
  if(Math.min(a,b,c,d)<0||Math.abs(a+b+c+d-1)>.003)assert.fail(name+' wagi '+i+' '+[a,b,c,d])
 }
}

async function audit(){
 let meshes=0
 for(const [file,{source,item,d}] of files){
  const {scene,animations}=await load(file,auditLoader)
  const u=scene.userData
  assert.equal(animations.length,0,file)
  if(item){
   assert.equal(u.piece,item.id,file)
   assert.equal(u.detail,d,file)
   assert.equal(u.recipe.source,item.source==='basic'?'':item.source,file)
  }else assert.equal(u.source,source,file)
  const before=meshes
  scene.traverse(m=>{
   if(!m.isMesh)return
   const name=file+' '+m.name
   geometry(m,name)
   assert(m.geometry.index.count>0,name)
   assert(m.skeleton.boneInverses.every(b=>b.elements.every(Number.isFinite)),name)
   const {map,userData:{texture}}=m.material
   if(item){
    assert(m.userData.partName,name)
    assert.equal(!!map,!!texture,name)
   }
   if(map){
    assert(m.geometry.attributes.uv&&map.colorSpace===T.SRGBColorSpace,name)
    assert(texture.repeat.length===2&&texture.repeat.every(x=>Number.isFinite(x)&&x!==0),name)
    assert([...texture.offset,...texture.center,texture.rotation].every(Number.isFinite),name)
   }
   meshes++
  })
  assert(meshes>before,file)
 }
 assert.deepEqual([...images].sort(),readdirSync(dir).filter(x=>x.endsWith('.webp')).sort())
 console.log('Szafa:',garments,'plików ubrań i dodatków,',files.size-garments,'sylwetek,',meshes,'siatek,',images.size,
  decode?'zdekodowanych map WebP':'map WebP (tylko nagłówki, brak dwebp)')
}
function recipes(){
 assert.equal(fullWardrobe({source:'A02'},{outer:null}).top.id,'A02-top')
 assert.equal(fullWardrobe({source:'A08'},{top:'A06-top'}).neck,null)
 assert.equal(fullWardrobe({source:'A08'},{top:'A06-top',neck:'A10-neck'}).neck.id,'A10-neck')
 assert.equal(fullWardrobe({source:'A08'},{top:'A06-top'},{jacket:false}).outer,null)
 assert.equal(fullWardrobe({source:'B09'},{outer:'B09-shirt'}).top,null)
 assert.equal(fullWardrobe({source:'B04'},{bottom:'D16-bottom'}).waist,null)
 assert.equal(fullWardrobe({source:'B09'},{shoes:'B04-shoes'}).socks,null)

 const input={top:{id:'B09-shirt',closed:[6,5,0,1,6],color:'#BFD025',size:-2},bottom:'D16-bottom',
  outer:{id:'C02-outer',closed:[4],size:5,color:'red'},head:null,unknown:'ignored'}
 const expected={top:{id:'B09-shirt',closed:[1,5,6],color:'#bfd025',size:-1},bottom:{id:'D16-bottom'},
  outer:{id:'C02-outer',closed:[4,5,6],size:1},head:null}
 assert.deepEqual(wardrobeRecipe(input),expected)
 assert.deepEqual(wardrobeRecipe(JSON.parse(JSON.stringify(expected))),expected)
 assert.deepEqual(wardrobeRecipe({outer:{id:'B09-shirt',closed:[]}}),{outer:{id:'B09-shirt',closed:[]}})
 assert.throws(()=>wardrobeRecipe({top:'D16-bottom'}))
 assert.throws(()=>wardrobeRecipe({top:'missing'}))
 for(const id of models.keys()){
  const full=fullWardrobe({source:id},input),url=new URLSearchParams()
  url.set('g'+id,JSON.stringify(full))
  assert.deepEqual(editedCloset(id,new URLSearchParams(url.toString())),full)
  assert.deepEqual(editedCloset(id,new URLSearchParams('g'+id+'=%7B')),{})
 }
 for(const item of wardrobeItems){
  const piece={[item.slot]:{id:item.id}}
  assert.deepEqual(wardrobeRecipe(piece),piece)
 }
}

function meshes(a,slot){
 const list=[]
 a.rig.traverse(m=>{
  if(m.isMesh&&(slot?m.userData.wardrobe===slot:m.userData.wardrobe||m.name.startsWith('Body_')))list.push(m)
 })
 return list
}
function snapshot(a){
 const original=[]
 a.rig.traverse(m=>{if(m.isMesh)original.push([m.uuid,m.visible,m.geometry.index?.count])})
 const tracks=a.clips.flatMap(c=>c.tracks.filter(t=>t.name==='Hips.position').map(t=>t.values.slice()))
 return {original,tracks,recipe:structuredClone(a.recipe)}
}
function restored(c,a,base){
 assert.deepEqual(c.current(a),{})
 assert(!('wardrobe' in a.root.userData))
 assert.equal(meshes(a).length,0)
 assert.deepEqual(snapshot(a),base)
}
function check(c,a,input){
 const patch=wardrobeRecipe(input)
 assert.deepEqual(c.current(a),patch)
 assert.deepEqual(a.root.userData.wardrobe,patch)
 assert.deepEqual(wardrobeRecipe(JSON.parse(JSON.stringify(a.root.userData.wardrobe))),patch)
 for(const [slot,p] of Object.entries(patch)){
  const list=meshes(a,slot)
  if(!p)assert.equal(list.length,0)
  else assert(list.length&&list.every(m=>m.userData.piece===p.id)&&list.some(m=>m.geometry.index.count>0),p.id)
 }
 const parts=meshes(a)
 for(const m of parts){
  assert(m.skeleton===a.skeleton&&m.visible,m.name)
  geometry(m,m.name)
 }
 if('top' in patch||'bottom' in patch)assert(parts.some(m=>m.name.startsWith('Body_')))
 const point=new T.Vector3()
 for(const [t,move] of [[.28,'pose'],[.47,'walk'],[.83,'run']]){
  a.sample(t,move);a.root.updateMatrixWorld(true)
  for(const m of parts){
   assert(m.visible,m.name)
   const ix=m.geometry.index.array
   for(let i=0;i<ix.length;i+=Math.max(1,Math.floor(ix.length/40))){
    m.getVertexPosition(ix[i],point).applyMatrix4(m.matrixWorld)
    assert(point.length()<4,m.name+' '+move)
   }
  }
 }
}
async function wearer(id,d){
 const a=await loadWardrobeModel(models.get(id),nodeLoad,d)
 a.sample(.28,'pose')
 return a
}
function disposed(x){
 let n=0
 x.addEventListener('dispose',()=>n++)
 return ()=>n
}
async function swaps(d){
 const a=await wearer('B09',d),base=snapshot(a),paths=[]
 const c=createCloset({load:path=>{paths.push(path);return load(path)}})
 const first={top:'A13-top',bottom:'D16-bottom'},second={top:'A06-top',bottom:'D16-bottom'}
 const whole=fullWardrobe(a,first)
 assert.equal(whole.top.id,first.top)
 assert.equal(whole.shoes.id,'B09-shoes')
 assert.deepEqual(Object.keys(whole),Object.keys(wardrobeSlots))
 assert(await c.dress(a,first))
 check(c,a,first)
 const top=meshes(a,'top')[0],gone=[top.geometry,top.material].map(disposed)
 assert(!a.rig.getObjectByName('Krój_•_shirt').visible)
 const changed=c.current(a)
 changed.top.id='missing'
 assert(await c.dress(a,first))
 assert.equal(c.current(a).top.id,first.top)
 assert(meshes(a,'top')[0]===top)
 assert(await c.setPiece(a,'top',second.top))
 assert(gone.every(n=>n()===1))
 check(c,a,second)
 assert(await c.dress(a,{top:second.top}))
 check(c,a,{top:second.top})
 assert.deepEqual(paths.sort(),['A13-top-'+d,'D16-bottom-'+d,'A06-top-'+d,'body-B09-'+(d?1:0)].map(k=>'closet/'+k+'.glb').sort())
 assert.equal(c.stats().refs,2)
 assert(await c.dress(a,{}))
 restored(c,a,base)
 assert.equal(c.stats().refs,0)
 assert(await c.dress(a,{rings:'A10-rings',head:null}))
 check(c,a,{rings:'A10-rings',head:null})
 assert.equal(paths.at(-1),'closet/A10-rings-'+Math.min(1,d)+'.glb')
 c.clear(a)
 restored(c,a,base)
 a.dispose();c.dispose()
 assert.deepEqual(c.stats(),{assets:0,refs:0})
}

async function silhouettes(d){
 const a=await wearer('A03',d),b=await wearer('H02',d)
 const c=createCloset({load}),base=snapshot(a)
 const input={top:'A13-top',bottom:'D16-bottom',shoes:'B09-shoes',socks:'B09-socks'}
 await Promise.all([a,b].map(person=>c.dress(person,input)))
 check(c,a,input);check(c,b,input)
 assert.deepEqual(c.stats(),{assets:6,refs:10})
 const left=meshes(a,'top')[0],right=meshes(b,'top')[0]
 assert(left.geometry!==right.geometry&&left.material!==right.material&&left.skeleton!==right.skeleton)
 const source=right.material.map,release=disposed(source)
 assert(source===left.material.map)
 const before=decode?Buffer.from(source.image.data):null
 const dye={id:input.top,color:'#3524de',size:.42}
 assert(await c.setPiece(a,'top',dye))
 check(c,a,{...input,top:dye})
 const painted=meshes(a,'top')[0].material
 let released
 if(decode){
  assert(painted.map!==source&&painted.map.userData.closetDye)
  assert.deepEqual(painted.map.repeat,source.repeat)
  const data=painted.map.image.data
  assert.equal(data.length,before.length)
  let changed=0
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]!==before[i+3])assert.fail('Zmienione krycie tkaniny')
   if(data[i+2]>data[i]+30&&data[i+2]!==before[i+2])changed++
  }
  assert(changed>data.length/40,'Zmiana koloru tkaniny')
  released=disposed(painted.map)
 }else assert.equal(painted.color.getHexString(),'3524de')
 c.clear(a)
 if(released)assert.equal(released(),1)
 restored(c,a,base)
 check(c,b,input)
 assert.equal(release(),0)
 assert.deepEqual(source.image.data,before)
 const shared=JSON.parse(JSON.stringify(fullWardrobe(b,input)))
 assert(await c.dress(a,shared))
 check(c,a,shared)
 assert(await c.dress(a,{top:null,bottom:null,shoes:null,socks:null}))
 check(c,a,{top:null,bottom:null,shoes:null,socks:null})
 a.dispose();b.dispose()
 assert.equal(c.stats().refs,0)
 c.dispose()
 assert.equal(release(),1)
}
// Horizontal cut through the cloth, excluding the movable trim and the layer below.
function opening(list,y){
 let left=-Infinity,right=Infinity
 for(const m of list){
  const p=m.geometry.attributes.position,ix=m.geometry.index.array
  for(let i=0;i<ix.length;i+=3){
   let sign=0
   for(let j=0;j<3;j++){
    const a=ix[i+j],b=ix[i+(j+1)%3]
    if((p.getY(a)>y)===(p.getY(b)>y))continue
    const t=(y-p.getY(a))/(p.getY(b)-p.getY(a))
    if(T.MathUtils.lerp(p.getZ(a),p.getZ(b),t)<.041)continue
    const x=T.MathUtils.lerp(p.getX(a),p.getX(b),t)
    if(sign*x<0)return 0
    sign=x
    if(x<=0)left=Math.max(x,left)
    if(x>=0)right=Math.min(x,right)
   }
  }
 }
 return right-left
}
async function closures(d){
 const a=await wearer('B09',d),c=createCloset({load})
 for(const [id,zip] of [['B09-shirt',false],['C02-outer',true]]){
  for(const closed of [[],[1,2,3,4,5,6],zip?[4]:[1,3,6],...zip?[]:[[1]]]){
   const outfit={top:'A06-top',outer:{id,closed}}
   assert(await c.dress(a,outfit))
   check(c,a,outfit)
   const outer=meshes(a,'outer'),trim=outer.find(m=>m.name.endsWith('_Garderoba'))
   assert(trim&&trim.material.name===(zip?'Suwak i taśma':'Listwy i guziki'),id)
   const list=outer.filter(m=>m!==trim),{max,min}=trim.geometry.boundingBox
   const span=(max.y-min.y)/.942
   for(let k=0;k<6;k++){
    const y=max.y+span*(.034-(zip?.060+.882*k/5:.14+.753*k/5))
    const gap=opening(list,y)
    const shut=zip?k+1>=closed[0]:closed.includes(k+1)
    assert(Number.isFinite(gap)&&(shut?gap<.004:gap>.005),[id,d,closed,k+1,gap].join(' / '))
   }
  }
 }
 a.dispose();c.dispose()
}

async function race(){
 const a=await wearer('B09',1),base=snapshot(a)
 let open,notify,fail=true
 const gate=new Promise(resolve=>open=resolve),started=new Promise(resolve=>notify=resolve)
 const c=createCloset({limit:0,async load(path){
  if(path.includes('/A13-top-')){notify();await gate}
  if(path.includes('/D16-bottom-')&&fail){fail=false;throw Error('Błąd odczytu')}
  return load(path)
 }})
 const slow=c.dress(a,{top:'A13-top'})
 await started
 const next={top:'A06-top'}
 assert(await c.dress(a,next))
 open()
 assert.equal(await slow,false)
 check(c,a,next)
 const old=meshes(a,'top')[0]
 await assert.rejects(c.setPiece(a,'bottom','D16-bottom'),/Błąd odczytu/)
 assert.equal(await c.dress(a,{top:null},{signal:AbortSignal.abort()}),false)
 assert(meshes(a,'top')[0]===old)
 check(c,a,next)
 assert.deepEqual(c.stats(),{assets:2,refs:2})
 assert(await c.setPiece(a,'bottom','D16-bottom'))
 check(c,a,{...next,bottom:'D16-bottom'})
 const [head,shoes]=await Promise.all([c.setPiece(a,'head',null),c.setPiece(a,'shoes','A03-shoes')])
 assert(!head&&shoes)
 check(c,a,{...next,bottom:'D16-bottom',head:null,shoes:'A03-shoes'})
 const pending=c.setPiece(a,'top','A13-top')
 c.clear(a)
 assert.equal(await pending,false)
 restored(c,a,base)
 assert.deepEqual(c.stats(),{assets:0,refs:0})
 c.dispose()
 await assert.rejects(c.dress(a,next))
 a.dispose()
}
recipes()
await audit()
for(const d of [0,1,2,3]){
 await swaps(d)
 await closures(d)
 if(d<2)await silhouettes(d)
}
await race()
console.log('OK: B09 LOD 0–3, A03 i H02 LOD 0–1, 168 przekrojów zapięć, kolor, zapis, przywracanie i współbieżność.')
