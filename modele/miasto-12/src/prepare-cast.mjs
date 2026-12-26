import fs from 'node:fs'
import {nodeLoad} from './read.mjs'
import {pivot} from './sculpt.mjs'
import {castKeys} from './attach-source-hair.mjs'
import assert from 'node:assert/strict'
import {brotliCompressSync,brotliDecompressSync,constants} from 'node:zlib'

// Run from Silnik. Use --from-local to rebuild runtime assets solely from
// the six archived web/rigs/*-photo*.glb files and existing reference keys.
// With no flag, also seed missing originals from the parent catalog.
async function prepareOriginals(){
 const sources=new Map(fs.readFileSync('../Katalog.csv','utf8').trim().split(/\r?\n/).slice(1).map(l=>{const [id,label,age,group,photo]=l.split(';');return [id,{label,group,photo}]}))
 const refs=[]
 let order=0
 for(const line of fs.readFileSync('../src/list.txt','utf8').trim().split(/\r?\n/)){
  if(!line.trim())continue
  const [id,label,sex,top,tc,bottom,bc,style,pattern,extras,shoe,print]=line.split(/\s+/)
  const i=order++
  if(!['A03','D16','H02'].includes(id))continue
  const base=sex[0],key=base+'-photo'+String.fromCharCode(97+Math.floor(i/26),97+i%26)
  if(label!==sources.get(id).label)throw Error(id)
  for(const far of [false,true])for(const ext of ['.glb','.glb.br']){
   const src='../web/'+id+(far?'-daleko':'')+ext,path='web/rigs/'+key+(far?'-low':'')+ext
   if(!fs.existsSync(path))fs.copyFileSync(src,path,fs.constants.COPYFILE_EXCL|fs.constants.COPYFILE_FICLONE)
   else assert(fs.readFileSync(src).equals(fs.readFileSync(path)), 'Niezgodny oryginał '+path)
  }
  const asset=await nodeLoad('rigs/'+key+'.glb')
  let sk
  asset.scene.traverse(m=>sk??=m.skeleton)
  const [hair,shade]=style.split(':')
  refs.push({id,...sources.get(id),base,key,age:Number(sex.slice(1)),height:Math.round(100*pivot(sk,'HeadTop_End').y),top,tc:'#'+tc,bottom,bc:'#'+bc,hair,shade:'#'+shade,extras,print})
 }
 if(refs.length!==3||new Set(refs.map(o=>o.id)).size!==3)throw Error('Niekompletna obsada')
 const path='src/references.mjs'
 if(fs.existsSync(path))assert.deepEqual((await import('./references.mjs')).references,refs)
 else fs.writeFileSync(path,'// Identyfikatory zgodne z Katalog.csv. Każdy model zachowuje swoją siatkę i strój.\nexport const references=[\n'+refs.map(o=>JSON.stringify(o)).join(',\n')+'\n]\nexport const bySource=new Map(references.map(o=>[o.id,o]))\n')
 return refs
}

// Copy existing Meshopt payloads, sparse morphs and WebP data losslessly.
const meshopt='EXT_meshopt_compression'
const align=n=>(n+3)&~3
const compress=b=>brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:5}})

function unpack(b){
  assert.equal(b.toString('ascii',0,4),'glTF')
  assert.equal(b.readUInt32LE(4),2)
  assert.equal(b.readUInt32LE(8),b.length)
  const n=b.readUInt32LE(12)
  assert.equal(b.toString('ascii',16,20),'JSON')
  assert.equal(b.readUInt32LE(24+n),0x004e4942)
  return [JSON.parse(b.toString('utf8',20,20+n)),b.subarray(28+n)]
}
function pack(d,bin){
  const json=Buffer.from(JSON.stringify(d)),n=align(json.length)
  const out=Buffer.alloc(28+n+bin.length,32)
  out.write('glTF')
  out.writeUInt32LE(2,4)
  out.writeUInt32LE(out.length,8)
  out.writeUInt32LE(n,12)
  out.write('JSON',16)
  json.copy(out,20)
  out.writeUInt32LE(bin.length,20+n)
  out.writeUInt32LE(0x004e4942,24+n)
  bin.copy(out,28+n)
  return out
}

// Keep entries in original order. Make dangling references hard errors.
function compact(d,key,keep){
  const ids=new Map()
  d[key]=d[key].filter((x,i)=>{
    if(!keep(x,i))return false
    ids.set(i,ids.size)
    return true
  })
  return i=>{
    assert(ids.has(i),key+' '+i)
    return ids.get(i)
  }
}
function remap(d,key,refs){
  const keep=new Set(refs.map(([o,k])=>o[k]))
  const lookup=compact(d,key,(_,i)=>keep.has(i))
  for(const [o,k] of refs)o[k]=lookup(o[k])
}
function textureRefs(o,out){
  for(const [k,v] of Object.entries(o)){
    if(typeof v!=='object'||!v)continue
    if(k.endsWith('Texture'))out.push([v,'index'])
    else textureRefs(v,out)
  }
}

function splitRig(b,id,kind){
  assert(['D16','A03','H02'].includes(id))
  assert(['core','source','hair'].includes(kind))
  const [d,bin]=unpack(b)
  assert.equal(d.nodes[0].name.slice(0,3),id)
  assert.deepEqual(d.extensionsUsed.slice().sort(),[meshopt,'EXT_texture_webp'])
  assert.equal(d.buffers.length,2)
  assert.equal(d.skins.length,1)
  assert(d.buffers[1].extensions[meshopt].fallback)
  assert.equal(d.buffers[0].byteLength,bin.length)
  const hairOnly=kind==='hair'
  if(hairOnly)delete d.animations
  const retained=new Set()
  const mesh=compact(d,'meshes',(m,i)=>{
    // D16 always substitutes procedural hair and hat (tailorRadek). H02
    // replaces the old kerchief, glasses and fasteners in engine + tailorCoat.
    const obsolete=id==='D16'&&['Pasma','Kosmyki','Twarz i nakrycie'].includes(m.name) ||
      id==='H02'&&['Twarz i nakrycie','Pasmanteria i zapięcia'].includes(m.name)
    if(obsolete)return false
    const hair=m.primitives.every(p=>d.materials[p.material].name==='Włosy')
    const keep=hairOnly?hair:kind==='source'||!hair
    if(keep)retained.add(i)
    return keep
  })
  assert(d.meshes.length,'Brak danych '+id+' / '+kind)
  if(hairOnly)assert.equal(d.meshes.length,1)
  const skipped=new Set()
  const node=compact(d,'nodes',(n,i)=>{
    if(n.mesh==null)return true
    if(!retained.has(n.mesh)){assert(!n.children);skipped.add(i);return false}
    n.mesh=mesh(n.mesh)
    assert.equal(d.meshes[n.mesh].name,n.name)
    return true
  })
  for(const s of d.scenes)s.nodes=s.nodes.filter(i=>!skipped.has(i)).map(node)
  for(const n of d.nodes)if(n.children)n.children=n.children.map(node)
  const access=[],mats=[],textures=[],images=[],views=[]
  for(const s of d.skins){
    s.joints=s.joints.map(node)
    if(s.skeleton!=null)s.skeleton=node(s.skeleton)
    access.push([s,'inverseBindMatrices'])
  }
  for(const a of d.animations||[]){
    for(const c of a.channels)c.target.node=node(c.target.node)
    for(const s of a.samplers)access.push([s,'input'],[s,'output'])
  }
  for(const m of d.meshes)for(const p of m.primitives){
    mats.push([p,'material'])
    access.push([p,'indices'])
    for(const o of [p.attributes,...(p.targets||[])])for(const k of Object.keys(o))access.push([o,k])
  }
  remap(d,'materials',mats)
  for(const m of d.materials)textureRefs(m,textures)
  remap(d,'textures',textures)
  for(const t of d.textures){
    if(t.source!=null)images.push([t,'source'])
    if(t.extensions?.EXT_texture_webp)images.push([t.extensions.EXT_texture_webp,'source'])
  }
  remap(d,'images',images)
  for(const im of d.images)views.push([im,'bufferView'])
  remap(d,'accessors',access)
  for(const a of d.accessors){
    if(a.bufferView!=null)views.push([a,'bufferView'])
    if(a.sparse)views.push([a.sparse.indices,'bufferView'],[a.sparse.values,'bufferView'])
  }
  remap(d,'bufferViews',views)
  let length=0,virtual=0
  const out=Buffer.alloc(bin.length)
  for(const view of d.bufferViews){
    const payload=view.extensions?.[meshopt]||view
    assert.equal(payload.buffer,0)
    const start=payload.byteOffset||0,end=start+payload.byteLength
    assert(end<=bin.length)
    assert.equal(bin.copy(out,length,start,end),payload.byteLength)
    payload.byteOffset=length
    length+=align(payload.byteLength)
    if(payload!==view){
      assert.equal(view.buffer,1)
      view.byteOffset=virtual
      virtual+=align(view.byteLength)
    }
  }
  d.buffers[0].byteLength=length
  d.buffers[1].byteLength=virtual
  return pack(d,out.subarray(0,length))
}

const args=process.argv.slice(2)
assert(args.length===0||args.length===1&&args[0]==='--from-local')
const refs=args.length?(await import('./references.mjs')).references:await prepareOriginals()
assert.deepEqual(refs.map(o=>o.id).sort(),['A03','D16','H02'])
for(const ref of refs){
  const {main,hair}=castKeys(ref)
  const files=hair?[[main,'core'],[hair,'hair']]:[[main,'source']]
  for(const suffix of ['.glb','-low.glb']){
    const b=fs.readFileSync('web/rigs/'+ref.key+suffix)
    for(const [name,kind] of files){
      assert.match(name,/^[fm]-(cast|hair)[a-z]{2}$/)
      const path='web/rigs/'+name+suffix
      const packed=splitRig(b,ref.id,kind),br=compress(packed)
      assert(brotliDecompressSync(br).equals(packed))
      fs.writeFileSync(path,packed)
      fs.writeFileSync(path+'.br',br)
      console.log(path,packed.length,br.length)
    }
  }
}
