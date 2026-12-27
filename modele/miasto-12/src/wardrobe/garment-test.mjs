// Test geometrii po skinningu. Oba CLI używają tych samych warstw,
// progów i testów odcinek–trójkąt, również w krótkiej próbie przymiarki.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parseArgs} from 'node:util'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Vector3,Ray} from 'three'
import {fittingDuration} from '../fitting.mjs'
import {createEngine,tops} from '../engine.mjs'

const motion=[['pose',0],['walk',.13],['walk',.39],['walk',.66],['walk',.89],['run',.11],['run',.26],['run',.43],['run',.62],['wave',1.22]]
const fitting=[0,.87,1.63,2.95,3.54,4.36,5.6,6.45,7.36,9.9]
const raised=[2.8,2.95,3.54,4.36,5.6,5.9]

function options(jobs,looks){
 const string={type:'string'},flag={type:'boolean'}
 const selector=looks?'person':'base'
 const {values:v,positionals}=parseArgs({
  allowPositionals:!looks,
  options:{help:flag,quick:flag,fitting:flag,dense:flag,top:string,lod:string,[selector]:string,...(looks?{look:string}:{})}
 })
 const list=key=>[...new Set(jobs.map(j=>j[key]))]
 const ids=tops.map(t=>t.id)
 if(v.help){
  console.log([
   looks?'node src/wardrobe/test-looks.mjs':'node src/wardrobe/intersections.mjs [tee overshirt ...]',
   'Bez opcji sprawdza pozę, chód, bieg i machanie. Filtry przyjmują też listę ID po przecinku.',
   '  --fitting  10 próbek całego cyklu przymiarki',
   '  --dense    przymiarka co 0,2 s od początku do końca',
   '  --quick    6 próbek podnoszenia i opuszczania ręki w przymiarce ('+raised.join(', ')+' s)',
   '  --'+selector+' '+list('person').join(','),
   ...(looks?['  --look '+list('id').join(',')]:[]),
   '  --top '+ids.join(','),'  --lod 0,1'
  ].join('\n'))
  return null
 }
 function select(key,allowed){
  if(v[key]===undefined)return allowed
  const choice=v[key].split(',').map(s=>s.trim())
  for(const s of choice)assert(allowed.includes(s),'--'+key+' powinno zawierać tylko '+allowed.join(','))
  return choice
 }
 for(const job of positionals)assert(ids.includes(job),'Nieznana góra '+job)
 const lods=select('lod',['0','1'])
 const persons=select(selector,list('person')),cuts=select('top',ids),looksIDs=select('look',list('id'))
 const selected=jobs.filter(j=>persons.includes(j.person)&&cuts.includes(j.settings.top)&&looksIDs.includes(j.id)
  &&(!positionals.length||positionals.includes(j.id)))
 assert(selected.length,'Brak zestawów dla wybranych filtrów')
 return {jobs:selected,details:[0,1].filter(i=>lods.includes(String(i))),
  shots:v.dense?Array.from({length:Math.round(fittingDuration*5)},(_,i)=>['fitting',i/5]):v.quick||v.fitting?(v.quick?raised:fitting).map(t=>['fitting',t]):motion}
}

const ray=new Ray(),hit=new Vector3()
function crossEdge(p,q,tri){
 ray.origin.copy(p)
 ray.direction.subVectors(q,p)
 const len=ray.direction.length()
 if(len<1e-8)return false
 ray.direction.divideScalar(len)
 if(!ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))return false
 // Wspólne krawędzie szwów mogą się stykać. Pomijamy wyłącznie
 // trafienia do jednego mikrometra od końca odcinka.
 const distance=hit.distanceTo(p)
 return distance<len-1e-6&&distance>1e-6
}
function triplet(tri,other){
 return crossEdge(tri.a,tri.b,other)||crossEdge(tri.b,tri.c,other)||crossEdge(tri.c,tri.a,other)
}

// Siatka XY ogranicza liczbę par w szerokich poziomych pasach. Trójkąt
// trafia do wszystkich komórek swojego prostokąta. Każda para jest badana
// tylko raz, w pierwszej wspólnej komórce. Pełny test XYZ pozostaje ścisły.
const cell=v=>Math.floor(42*v)
function updateBounds(group){
 for(const t of group){
  const {a,b,c}=t
  t.lx=Math.min(a.x,b.x,c.x);t.hx=Math.max(a.x,b.x,c.x)
  t.ly=Math.min(a.y,b.y,c.y);t.hy=Math.max(a.y,b.y,c.y)
  t.lz=Math.min(a.z,b.z,c.z);t.hz=Math.max(a.z,b.z,c.z)
  t.left=cell(t.lx);t.right=cell(t.hx);t.low=cell(t.ly);t.high=cell(t.hy)
 }
}
function grid(group){
 const rows=new Map()
 for(const t of group){
  for(let i=t.low;i<=t.high;i++){
   let row=rows.get(i)
   if(!row){row=new Map();rows.set(i,row)}
   for(let j=t.left;j<=t.right;j++){
    const bucket=row.get(j)
    if(bucket)bucket.push(t)
    else row.set(j,[t])
   }
  }
 }
 return rows
}
function test(rows,ys){
 let count=0,x0=0,y0=0,z0=0
 for(const y of ys){
  for(let i=y.low;i<=y.high;i++){
   const row=rows.get(i)
   if(!row)continue
   for(let j=y.left;j<=y.right;j++){
    const bucket=row.get(j)
    if(!bucket)continue
    for(const x of bucket){
     if((i!==y.low&&i!==x.low)||(j!==y.left&&j!==x.left))continue
     if(x.lx>y.hx||x.hx<y.lx||x.ly>y.hy||x.hy<y.ly||x.lz>y.hz||x.hz<y.lz)continue
     if(triplet(x,y)||triplet(y,x)){
      count++
      x0+=hit.x;y0+=hit.y;z0+=hit.z
     }
    }
   }
  }
 }
 return count?[count,[x0/count,y0/count,z0/count].map(x=>x.toFixed(3)).join('/')]:[0]
}

export function testIntersection(a,b){
 updateBounds(a);updateBounds(b)
 return test(grid(a),b)
}

export function garmentDetector(actor){
 const groups=[[],[],[],[]],meshes=[]
 const arms=actor.skeleton.bones.map(({name})=>name.includes('Arm')||name.includes('Hand'))
 // Indeksy i wagi nie zmieniają się w trakcie animacji. Zachowujemy
 // referencje do wierzchołków i aktualizujemy ich położenie po sample().
 actor.root.traverse(m=>{
  if(!m.isSkinnedMesh||!/^(Top|Bottom)_/.test(m.name))return
  const bottom=m.name.startsWith('Bottom'),skin=m.material.name==='Cera'
  if(bottom&&skin)return
  const g=m.geometry,{position,skinWeight,skinIndex}=g.attributes,idx=g.index.array
  const vertices=Array.from({length:position.count},()=>new Vector3())
  meshes.push({m,vertices})
  const arm=new Float64Array(position.count)
  if(!bottom&&!skin)for(let i=0;i<position.count;i++){
   for(let j=0;j<4;j++)if(arms[skinIndex.getComponent(i,j)])arm[i]+=skinWeight.getComponent(i,j)
  }
  for(let i=0;i<idx.length;i+=3){
   const ia=idx[i],ib=idx[i+1],ic=idx[i+2]
   const weight=(arm[ia]+arm[ib]+arm[ic])/3
   // W środkowej strefie pachy ramię i tułów należą do jednego szwu.
   const target=bottom?1:skin?2:weight<.24?0:weight>.78?3:-1
   if(target===-1)continue
   groups[target].push({a:vertices[ia],b:vertices[ib],c:vertices[ic],
    lx:0,hx:0,ly:0,hy:0,lz:0,hz:0,left:0,right:0,low:0,high:0})
  }
 })
 assert(groups.every(g=>g.length),'Brak jednej z warstw garderoby')
 const [body,pants,hands,sleeves]=groups
 return ()=>{
  for(const {m,vertices} of meshes){
   for(let i=0;i<vertices.length;i++)m.getVertexPosition(i,vertices[i])
  }
  for(const g of groups)updateBounds(g)
  const torso=grid(body)
  return [test(torso,pants),test(torso,hands),test(grid(pants),hands),test(torso,sleeves)]
 }
}

export async function testGarments(jobs,{looks=false}={}){
 const run=options(jobs,looks)
 if(!run)return
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 globalThis.self=globalThis
 globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
 const engine=createEngine({limit:8,load:async name=>{
  const b=fs.readFileSync(new URL('../../web/'+name,import.meta.url))
  return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 }})
 let total=0,bad=0
 try{
  for(const detail of run.details)for(const {person,id,settings} of run.jobs){
   const actor=await engine.create({...settings,style:'none'},{detail})
   try{
    const detect=garmentDetector(actor)
    for(const [act,t]of run.shots){
     actor.sample(t,act)
     const [waist,handsAbove,handsBelow,elbows]=detect()
     total++
     if(waist[0]||handsAbove[0]||handsBelow[0]||elbows[0]){
      bad++
      console.log(detail,person,id,act,t,'waist',...waist,'hands',...handsAbove,...handsBelow,'sleeve',...elbows)
     }
    }
   }finally{actor.dispose()}
  }
 }finally{engine.dispose()}
 console.log('Próbki z przecięciami',bad,'/',total)
 assert(total>0)
 assert.equal(bad,0)
}
