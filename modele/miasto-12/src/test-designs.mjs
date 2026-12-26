import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Vector3} from 'three'
import {designs,loadDesign,outfit,applyOutfit,readOutfit,bagCuts} from './api.mjs'
import {nodeLoad} from './read.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))

const flag=[true,false],shirts=['white','ink','oxford']
const added={
 A02:{sweater:true,headphones:true,earrings:true,cup:true},
 B08:{shades:true,earbuds:true,camo:true},
 B09:{beanie:true,moustache:true,plaid:true},
 A06:{pattern:true,necklace:true,fringe:true},
 A11:{print:true,belt:true,board:false},
 B11:{print:true,shades:true,bracelets:true},
 B03:{bracelets:true,necklace:true,board:true},
 B04:{drawstring:true,earrings:true,board:false},
 C05:{floral:true,watch:true},
 C06:{cap:true,shades:true,ink:true,earbuds:true},
 C07:{shades:true,scarf:true,watch:true},
 D10:{helmet:true,shades:true,band:true},
 C09:{bracelets:true,earrings:true}
}
const variants={
 ...Object.fromEntries(Object.entries(added).map(([id,defaults])=>
  [id,Object.fromEntries(Object.keys(defaults).map(key=>[key,flag]))])),
 A07:{glasses:flag,belt:flag},
 A13:{cap:flag,shades:flag,print:flag,keys:flag,apron:flag},
 C02:{jacket:flag,moustache:flag},
 A01:{jacket:flag,shades:flag,earrings:flag},
 C04:{cap:flag,jacket:flag,tools:flag},
 B07:{beanie:flag,print:flag,delivery:flag},
 H08:{headscarf:flag,apron:flag},
 G04:{hat:flag,sweater:flag},
 B10:{shades:flag,flannel:flag,necklace:flag,earrings:flag},
 D09:{necklace:flag,scrunchie:flag},
 D15:{cap:flag,shades:flag},
 H07:{glasses:flag,pearls:flag},
 G02:{overalls:flag},
 A09:{glasses:flag,earrings:flag,embroidery:flag,coat:flag},
 C03:{glasses:flag,patch:flag},
 A08:{jacket:flag,shirt:shirts,tie:['wine','navy','black','none']},
 D01:{watch:flag,bib:flag},
 G01:{jacket:flag,shirt:[...shirts,'plaid'],scarf:flag},
 D14:{helmet:flag,shades:flag},
 A10:{hat:flag,sash:flag,rings:flag,cardigan:flag,shirt:shirts,tie:['wine','navy','black','none'],cup:flag},
 A12:{cap:flag,board:flag},
 H03:{headscarf:flag,vest:flag}
}
function check(a){
 a.root.updateMatrixWorld(true)
 let count=0
 a.root.traverseVisible(m=>{
  if(!m.isMesh)return
  const g=m.geometry
  count+=(g.index?.count??g.attributes.position.count)/3
  assert.ok(m.matrixWorld.elements.every(Number.isFinite),m.name)
  if(checked.has(g))return
  checked.add(g)
  const p=g.attributes.position
  assert.ok(p.count>0&&p.array.every(Number.isFinite),m.name)
  if(g.index)assert.ok(g.index.array.every(i=>i<p.count),m.name)
 })
 assert.ok(count>0&&Number.isInteger(count))
 return count
}
// The high-detail denim rig tints normalized bytes. An out-of-range
// highlight used to wrap to solid black. Lower LODs may omit tint data.
function checkDenim(a,level){
 const expected=new Set(['Góra • shirt','Dół • cargo'])
 a.rig.traverse(m=>{
  if(!m.isSkinnedMesh||!expected.delete(m.material.name))return
  const {color}=m.geometry.attributes
  if(!level)assert.ok(color,m.name+' missing garment color')
  if(!color)return
  for(let i=0;i<color.count;i++){
   const tone=[color.getX(i),color.getY(i),color.getZ(i)]
   assert.ok(tone.every(v=>v>.12&&v<=1),m.name+' invalid denim tint at '+i+' on LOD '+level)
  }
 })
 assert.equal(expected.size,0,'Missing denim garment')
}
const checked=new WeakSet()

// Inspect the rendered hierarchy. Layers can hide a mesh, detach it or
// change the material in place. Check each option against its own state.
function checkLayers(a,id,v,initial){
 const visible=new Map()
 a.rig.traverseVisible(m=>{if(m.isMesh)visible.set(m.name,m)})
 const show=(name,on=true)=>assert.equal(visible.has(name),on,id+' LOD '+a.detail+' '+name)
 const texture=(mesh,map)=>assert.equal(visible.get(mesh)?.material.map?.name,map,id+' LOD '+a.detail+' '+mesh)
 if(id==='A02'){
  show('A02_Zamek',v.sweater);show('A02_Sluchawki',v.headphones);show('A02_Kola',v.earrings)
 }else if(id==='B08'){
  show('B08_Oprawki',v.shades);show('B08_Szkła',v.shades);show('B08_Słuchawki',v.earbuds)
  texture('Krój_•_cargo',v.camo?'B08 • leśne moro':'B08 • oliwkowy diagonal')
  show('Japonki')
 }else if(id==='B09'){
  show('B09_Czapka',v.beanie);show('B09_Wąsy',v.moustache)
  texture('Krój_•_shirt',v.plaid?'Oskar • miodowa krata':'Oskar • rdza')
 }else if(id==='A06'){
  show('A06_Grzywka',v.fringe);show('A06_Lancuszek',v.necklace)
  texture('Krój_•_knit',v.pattern?'Hanna • romby':'Hanna • granat')
 }else if(id==='A11'){
  show('A11_Taśma',v.belt)
  texture('Krój_•_tee',v.print?'Irek • GRINDUŚ':'Irek • atrament')
 }else if(id==='B11'){
  show('B11_Oprawki',v.shades);show('B11_Szkła',v.shades);show('B11_Bransoletki',v.bracelets)
  texture('Krój_•_tee',v.print?'Kajtek • KRZYWO':'Kajtek • czerwień')
 }else if(id==='B03'){
  show('B03_Bransoletki',v.bracelets);show('B03_Księżyc',v.necklace)
 }else if(id==='B04'||id==='C09'){
  // On the far rigs the earrings are generated as a single simplified pair.
  const hoops=['Earrings',id+'_Koła'].filter(name=>visible.has(name))
  assert.equal(hoops.length,Number(v.earrings),id+' LOD '+a.detail+' earrings')
  if(id==='B04'){show('B04_Sznurówki',v.drawstring);show('Japonki')}
  else show('C09_Bransoletki',v.bracelets)
 }else if(id==='C05'){
  show('C05_Zegarek',v.watch)
  for(const name of ['Krój_•_hawaii','C05_Kołnierz'])texture(name,v.floral?'Staszek • strelicje':'Staszek • noc')
 }else if(id==='C06'){
  show('C06_Czapka',v.cap);show('C06_Okulary',v.shades);show('C06_Tatuaze',v.ink);show('C06_Sluchawki',v.earbuds)
 }else if(id==='C07'){
  show('C07_Wizjer',v.shades);show('C07_Apaszka',v.scarf);show('C07_Zegarek',v.watch)
 }else if(id==='D10'){
  show('D10_Kask',v.helmet);show('D10_Wizjer',v.shades);show('D10_Gumka',v.band)
 }else if(id==='A07'){
  show('A07_Pasek',v.belt);show('Frames',v.glasses);show('A07_Stojka');show('A07_Zamek')
 }else if(id==='A13'){
  show('A13_Czapka',v.cap);show('A13_Oprawki',v.shades);show('A13_Szkła',v.shades)
  show('A13_Klucze',v.keys&&!v.apron);show('A13_Zapaska',v.apron);show('A13_Pasek',!v.apron)
  assert.equal(visible.get('Krój_•_tee')?.material.map?.name,v.print?'Jonasz • KĘS':'Jonasz • wanilia')
 }else if(id==='C02'){
  show('C02_Kurtka',v.jacket);show('C02_Obszycie',v.jacket);show('C02_Was',v.moustache);show('C02_Dzianina')
 }else if(id==='A01'){
  show('A01_Kurtka',v.jacket);show('A01_Wstawka',v.jacket);show('A01_Bawelna',!v.jacket)
  show('Frames',v.shades);show('Lens',v.shades);show('Earrings',v.earrings)
 }else if(id==='C04'){
  show('C04_Czapka',v.cap);show('C04_Pas',v.tools)
  show('C04_Kurtka',v.jacket);show('C04_Obszycie',v.jacket)
  show('C04_Henley');show('C04_Pliszka');show('Hair_skater')
  // Only a neckline remains under the zipped jacket. Hair outside the
  // cap also has a shortened index, independent of the jacket and belt.
  for(const [name,covered] of [['C04_Henley',v.jacket],['Hair_skater',v.cap]]){
   const size=visible.get(name).geometry.index.count
   if(covered)assert.equal(size,initial.get(name),name)
   else assert.ok(size>initial.get(name),name+' missing full geometry')
  }
 }else if(id==='B07'){
  show('B07_Czapka',v.beanie);show('Hair_twists',!v.beanie);show('B07_Kaptur')
  const map=visible.get('Krój_•_hoodie')?.material.map
  assert.ok(map?.isTexture)
  assert.equal(map.name,v.print?'Witek • BRUK':'Witek • Granat')
  assert.equal(a.delivery?.visible,v.delivery,'B07 delivery on LOD '+a.detail)
 }
}

function checkMotion(a,id,v,initial){
 const point=new Vector3()
 const sample=(t,mode)=>{
  a.sample(t,mode)
  check(a)
  checkLayers(a,id,v,initial)
  if(a.bicycle)assert.equal(a.bicycle.visible,mode==='cycle')
  if('cup' in v)assert.equal(a.cup.visible,v.cup&&mode==='pose')
  if(id==='C09')for(const name of ['C09_Telefon','C09_Słuchawki'])
   assert.equal(a.rig.getObjectByName(name).visible,mode==='pose'&&!a.bag)
  if('board' in v)assert.equal(a.board?.visible,v.board&&mode==='pose',id+' '+mode+' board')
  for(const b of a.skeleton.bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite),b.name)
  a.rig.traverseVisible(m=>{
   if(!m.isSkinnedMesh)return
   const ix=m.geometry.index
   for(let j=0;j<ix.count;j+=Math.max(1,Math.floor(ix.count/9))){
    m.getVertexPosition(ix.getX(j),point).applyMatrix4(m.matrixWorld)
    assert.ok(point.toArray().every(Number.isFinite),m.name+' '+mode)
   }
  })
 }
 const pos=name=>a.rig.getObjectByName(name).getWorldPosition(new Vector3())
 sample(.09,'walk')
 const foot=pos('LeftFoot')
 sample(.41,'walk')
 assert.ok(foot.distanceTo(pos('LeftFoot'))>.02,id+' frozen walk')
 sample(.27,'run')
 if(id==='B07'){
  sample(0,'cycle')
  const bike=a.bicycle,names=['Korba','Przednie_koło','Tylne_koło']
  const rotations=names.map(name=>bike.getObjectByName(name).quaternion.clone())
  const local=name=>bike.worldToLocal(pos(name))
  const sides=[['Left','Pedał_1'],['Right','Pedał_-1']]
  const hands=sides.map(([side])=>local(side+'Hand'))
  for(const t of [.2,.4,.6]){
   sample(t,'cycle')
   names.forEach((name,i)=>assert.ok(bike.getObjectByName(name).quaternion.angleTo(rotations[i])>.5,name))
   for(const [i,[side,pedal]] of sides.entries()){
    assert.ok(local(side+'Hand').distanceTo(hands[i])<.025,side+' drifting grip')
    const offset=local(side+'Foot').sub(local(pedal))
    assert.ok(Math.abs(offset.x)<.03&&offset.y>.05&&offset.y<.15&&Math.abs(offset.z)<.12,side+' foot off pedal')
   }
  }
 }
 sample(.09,'walk')
 assert.ok(foot.distanceTo(pos('LeftFoot'))<1e-5,id+' walk changed after switching actions')
 sample(.34,'pose')
}

let tested=0
for(const c of designs){
 const {id}=c
 const choices=Object.entries(variants[id]).reduce((arr,[k,values])=>arr.flatMap(o=>values.map(v=>({...o,[k]:v}))),[{}])
 const totals=[]
 for(let level=0;level<4;level++){
  const a=await loadDesign(c,nodeLoad,level)
  try{
   const defaults=outfit(id)
   applyOutfit(a,defaults);a.sample(.4,'pose')
   const total=check(a)
   if(added[id])for(const [key,value] of Object.entries(added[id])){
    assert.equal(defaults[key],value,id+' default '+key)
    if(key==='board')assert.equal(a.board?.visible,value,id+' initial board')
   }
   const motion=!!added[id]||['A07','A13','C02','A01','C04','B07'].includes(id)
   const initial=new Map()
   if(motion){
    for(const key of Object.keys(variants[id]))assert.equal(typeof defaults[key],'boolean',id+' '+key)
    if(id==='C04')for(const name of ['C04_Henley','Hair_skater'])
     initial.set(name,a.rig.getObjectByName(name).geometry.index.count)
    checkLayers(a,id,defaults,initial)
   }
   if(id==='C03')checkDenim(a,level)
   assert.ok(!level||total<totals.at(-1),id+' LOD '+level)
   totals.push(total)
   if(id==='A09'){
    applyOutfit(a,outfit(id,{bag:{cut:'satchel',hand:'right'}}))
    a.sample(.34,'pose')
    assert.ok(!a.coat.group.visible&&a.bag.group.visible,'coat and bag compete for the same hand')
    applyOutfit(a,defaults)
   }
   for(const v of choices){
    const value=outfit(id,v)
    const saved=new URLSearchParams({[id]:JSON.stringify(value)})
    assert.deepEqual(readOutfit(id,saved),value)
    for(const key of Object.keys(v))assert.equal(value[key],v[key],id+' '+key)
    applyOutfit(a,value)
    a.sample(.34,'pose')
    check(a)
    if(motion){
     checkLayers(a,id,v,initial)
     checkMotion(a,id,v,initial)
    }
    if(id==='H08'){
     for(const [key,name] of [['headscarf','H08_Chustka'],['apron','H08_Fartuch']])assert.equal(a.rig.getObjectByName(name)?.visible,v[key],name)
    }
    if(id==='G04'){
     for(const [key,name] of [['hat','G04_Kapelusz'],['sweater','G04_Sweter']])assert.equal(!!a.rig.getObjectByName(name)?.parent,v[key],name)
     assert.ok(a.rig.getObjectByName('G04_Koszula'))
    }
    if(id==='B10'){
     const layers=new Set()
     a.rig.traverseVisible(m=>{if(m.userData.marysia)layers.add(m.userData.marysia)})
     for(const key of Object.keys(v))assert.equal(layers.has(key),v[key],key+' LOD '+level)
    }
    if(id==='G02'){
     for(const name of ['G02_Karczek','G02_Szelki','G02_Klamry'])assert.equal(!!a.rig.getObjectByName(name),v.overalls,name)
     for(const name of ['Akcesoria_5','Akcesoria_6','Akcesoria_7'])assert.ok(!a.rig.getObjectByName(name))
    }
    if(id==='H07'){
     assert.equal(a.rig.getObjectByName('Pearls')?.visible,v.pearls)
     assert.equal(a.rig.getObjectByName('Frames')?.visible,v.glasses)
    }
    if(id==='A10'){
     assert.equal(a.cup.visible,v.cup)
     if(a.rings)assert.equal(a.rings.visible,v.rings)
     assert.equal(a.rig.getObjectByName('A10_KrawatPas').visible,v.sash)
    }
    if(id==='A09'){
     assert.equal(a.coat.group.visible,v.coat)
     assert.equal(a.rig.getObjectByName('Ada_Haft')?.visible,v.embroidery)
    }
    if(id==='C03'){
     assert.equal(!!a.rig.getObjectByName('C03_Bicykl'),v.patch)
     for(const name of ['C03_Oprawki','C03_Szkla'])assert.equal(!!a.rig.getObjectByName(name),v.glasses)
    }
    if(id==='A12')assert.equal(a.board.visible,v.board)
    if(id==='H03'){
     let scarf,vest
     a.rig.traverse(m=>{
      if(m.material?.name==='Chusta • kwiaty')scarf=m
      if(m.material?.name==='Kamizelka')vest=m
     })
     assert.equal(scarf?.visible,v.headscarf)
     assert.equal(vest?.visible,v.vest)
    }
    if(id==='D14'){
     assert.equal(!!a.rig.getObjectByName('D14_Kask'),v.helmet)
     assert.equal(!!a.rig.getObjectByName('D14_Okulary'),v.shades)
    }
    if(c.bike){
     const standing=check(a)
     a.sample(.13,'cycle')
     assert.ok(a.bicycle.visible&&check(a)>standing)
     a.sample(.34,'pose')
     assert.ok(!a.bicycle.visible&&check(a)===standing)
    }
    tested++
   }
   for(const {id:cut} of bagCuts){
    applyOutfit(a,outfit(id,{bag:{cut,hand:'left'}}))
    assert.equal(a.bag.settings.cut,cut)
    a.sample(.43,'walk');check(a)
    const old=a.bag.group
    applyOutfit(a,outfit(id,{bag:null}))
    assert.equal(old.parent,null)
   }
   applyOutfit(a,defaults);a.sample(.4,'pose')
   assert.equal(check(a),total)
   if(motion)checkLayers(a,id,defaults,initial)
  }finally{a.dispose()}
 }
 console.log(id,totals)
}
console.log('OK',tested,'wariantów warstw i detalu')

