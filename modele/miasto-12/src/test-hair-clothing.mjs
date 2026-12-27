// node src/test-hair-clothing.mjs — regresja Łucji, oba LOD, wszystkie ruchy.
// node src/test-hair-clothing.mjs --help — raporty dla wybranych ustawień.
// Długość linii przecięć w mm mierzy rozległość styku powierzchni.
// Nie określa głębokości przenikania ani widoczności włosów spod ubrania.
import assert from 'node:assert/strict'
import {fittingDuration} from './fitting.mjs'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {Vector3,Box3,Triangle} from 'three'
import {bodySliders,createEngine,trybuna,presets,actions,hairQualities,resolveHairQuality} from './engine.mjs'
import {hairStyles} from './hair.mjs'
import {nodeLoad} from './read.mjs'
import {pivot} from './sculpt.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const regression=process.argv.length===2
const defaults={styles:'source,cascade',people:'A03',lod:'0,1',quality:'auto',moves:'all',samples:'12',times:'',params:'{}'}
const options={trybuna:{type:'boolean'},strict:{type:'boolean'},verbose:{type:'boolean'},json:{type:'boolean'},help:{type:'boolean'}}
for(const [key,value] of Object.entries(defaults))options[key]={type:'string',default:value}
const {values:args}=parseArgs({options})
const cast=['A03','D16','H02']
const cuts=['source',...hairStyles.map(h=>h.id)]
const motions=actions.map(a=>a.id)
if(args.trybuna)motions.push('seated')
if(args.help){
 console.log([
  'node src/test-hair-clothing.mjs',
  'Bez opcji sprawdza Łucję (source i cascade), oba LOD, po 12 próbek każdego ruchu.',
  'Wykryte przecięcie kończy test błędem. Z opcjami dodaj --strict, by przerwać w razie przecięć.',
  'Listy oddzielaj przecinkami lub wybierz all.',
  '  --people '+cast.join(','),
  '  --styles '+cuts.join(','),
  '  --lod 0,1',
  '  --quality '+hairQualities.join(',')+' (source korzysta tylko z LOD)',
  '  --moves '+motions.join(','),
  '  --samples 12  lub  --times 0.1,0.25,1.1  w sekundach',
  '  --params \'{"hairLength":1,"parting":-0.7,"volume":0,"waviness":1,"roots":0,"hairSeed":7}\'',
  '  --verbose każda próbka, --json dane dla skryptów',
  'XYZ w mm względem środka oczu w pozie wiązania, +X lewa strona postaci, +Y w górę, +Z do przodu.',
  'Strefy ubrań są przybliżone. W --json pole layers zawiera dokładne nazwy siatek.'
 ].join('\n'))
 process.exit(0)
}
function select(key,allowed){
 const values=args[key]==='all'?allowed.filter(v=>v!=='auto'):[...new Set(args[key].split(',').map(s=>s.trim()))]
 for(const v of values)assert(allowed.includes(v),'--'+key+' powinno zawierać tylko '+allowed.join(','))
 return values
}
const people=select('people',cast),styles=select('styles',cuts)
const lods=select('lod',['0','1']).map(Number),qualities=select('quality',hairQualities)
const moves=select('moves',motions),samples=Number(args.samples)
assert(Number.isSafeInteger(samples)&&samples>0,'--samples dodatnia liczba całkowita')
const times=args.times?args.times.split(',').map(t=>t.trim()?Number(t):NaN):null
if(times)for(const t of times)assert(Number.isFinite(t)&&t>=0,'--times sekundy >= 0')
const params=JSON.parse(args.params)
assert(params&&typeof params==='object'&&!Array.isArray(params),'--params wymaga obiektu JSON')
for(const [k,v] of Object.entries(params)){
 assert([...bodySliders,'fitness','volume','parting','hairLength','waviness','roots','hairSeed'].includes(k),'Nieznany parametr '+k)
 assert(Number.isFinite(v)&&(k==='hairSeed'?Number.isInteger(v)&&v>=0&&v<=2147483647:Math.abs(v)<=1),'Wartość '+k)
}

const V=()=>new Vector3()
const a0=V(),a1=V(),b0=V(),b1=V(),mid=V(),axis=V(),bary=V(),local=V()
const round=n=>+n.toFixed(2)
const xyz=p=>p.toArray().map(Math.round)

// Tniemy każdy trójkąt płaszczyzną drugiego. Wspólny fragment obu odcinków
// daje długość przecięcia niezależnie od podziału powierzchni na trójkąty.
// Samo dotknięcie oraz współpłaszczyznowe powierzchnie pomijamy.
function cut({a,b,c},plane,p,q){
 const {n,d}=plane,x=n.dot(a)-d,y=n.dot(b)-d,z=n.dot(c)-d
 if((x>=0&&y>=0&&z>=0)||(x<=0&&y<=0&&z<=0))return false
 if((x<0)===(y<0)){
  p.lerpVectors(c,a,z/(z-x));q.lerpVectors(c,b,z/(z-y))
 }else if((y<0)===(z<0)){
  p.lerpVectors(a,b,x/(x-y));q.lerpVectors(a,c,x/(x-z))
 }else{
  p.lerpVectors(b,c,y/(y-z));q.lerpVectors(b,a,y/(y-x))
 }
 return true
}
function intersection(h,c){
 if(!h.box.intersectsBox(c.box)||!cut(h,c,a0,a1)||!cut(c,h,b0,b1))return 0
 axis.subVectors(a1,a0)
 const length=axis.length()
 if(length<1e-9)return 0
 axis.divideScalar(length)
 const start=axis.dot(a0),u=axis.dot(b0)-start,v=axis.dot(b1)-start
 const lo=Math.max(0,Math.min(u,v)),hi=Math.min(length,Math.max(u,v))
 if(hi-lo<1e-9)return 0
 mid.copy(a0).addScaledVector(axis,(lo+hi)*.5)
 return (hi-lo)*1000
}

function part(mesh,eye,neck,arm){
 const g=mesh.geometry,position=g.attributes.position
 const pos=Array.from({length:position.count},V)
 const bind=pos.map((_,i)=>V().fromBufferAttribute(position,i).sub(eye).multiplyScalar(1000))
 const triangles=[],ix=g.index?.array,n=ix?.length??position.count
 for(let i=0;i<n;i+=3){
  const ia=ix?.[i]??i,ib=ix?.[i+1]??i+1,ic=ix?.[i+2]??i+2
  const rest=bind[ia].clone().add(bind[ib]).add(bind[ic]).divideScalar(3)
  // Stójka i wypustki mogą być częścią tej samej siatki co bluza.
  // Nazwa strefy jest orientacyjna, raport zawiera też nazwy siatek stroju.
  const x=Math.abs(rest.x)
  const zone=x>arm?'rękaw':rest.y>neck-55?(x<arm*.67?'kołnierz':'bark'):'tułów'
  triangles.push({a:pos[ia],b:pos[ib],c:pos[ic],ra:bind[ia],rb:bind[ib],rc:bind[ic],zone,
    box:new Box3(),n:V(),d:0,last:null,name:mesh.name})
 }
 return {triangles,pose(bounds){
  for(let i=0;i<pos.length;i++){
   mesh.getVertexPosition(i,pos[i]).applyMatrix4(mesh.matrixWorld)
   if(!Number.isFinite(pos[i].x+pos[i].y+pos[i].z))assert.fail(mesh.name+' / pozycja '+i)
   bounds?.expandByPoint(pos[i])
  }
  for(const t of triangles){
   t.box.min.copy(t.a).min(t.b).min(t.c)
   t.box.max.copy(t.a).max(t.b).max(t.c)
   Triangle.getNormal(t.a,t.b,t.c,t.n)
   t.d=t.n.dot(t.a)
   t.last=null
  }
 }}
}

// Siatka przestrzenna ogranicza liczbę par. Każda para liczona raz,
// także gdy trójkąty obejmują po kilka komórek o boku 16 mm.
function cells(t,visit){
 const {min,max}=t.box,size=.016
 const x1=Math.floor(max.x/size),y1=Math.floor(max.y/size),z1=Math.floor(max.z/size)
 for(let z=Math.floor(min.z/size);z<=z1;z++)
  for(let y=Math.floor(min.y/size);y<=y1;y++)
   for(let x=Math.floor(min.x/size);x<=x1;x++)visit(x+1024*(y+1024*z))
}

function detector(actor){
 const sk=actor.skeleton,eye=pivot(sk,'LeftEye').lerp(pivot(sk,'RightEye'),.5)
 const neck=(pivot(sk,'Neck').y-eye.y)*1000,arm=Math.abs(pivot(sk,'LeftArm').x-eye.x)*1000
 const hair=[],cloth=[]
 actor.root.traverseVisible(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material.name
  if(mat==='Włosy'||m.name.startsWith('Hair_'))hair.push(part(m,eye,neck,arm))
  else if(mat.startsWith('Góra •')||/^(Stójka|Akcesoria_|Guziki_płaszcza)/.test(m.name))cloth.push(part(m,eye,neck,arm))
 })
 assert(cloth.some(layer=>layer.triangles.length),'Brak ubrania')
 if(!hair.some(layer=>layer.triangles.length)){
  assert(actor.recipe.source==='H02'&&actor.recipe.style==='source','Brak włosów')
  return null
 }
 return (move,time)=>{
  actor.sample(time,move,'natural')
  const bounds=new Box3(),grid=new Map(),zones={}
  let pairs=0,mm=0
  for(const h of hair)h.pose(bounds)
  for(const layer of cloth){
   layer.pose()
   for(const c of layer.triangles){
    if(!bounds.intersectsBox(c.box))continue
    cells(c,k=>{
     const list=grid.get(k)
     if(list)list.push(c)
     else grid.set(k,[c])
    })
   }
  }
  for(const layer of hair)for(const h of layer.triangles)cells(h,k=>{
   const list=grid.get(k)
   if(!list)return
   for(const c of list){
    if(c.last===h)continue
    c.last=h
    const length=intersection(h,c)
    if(!length)continue
    pairs++;mm+=length
    // Wracamy do współrzędnych wejściowych włosów, by można było
    // odszukać kolidujący pukiel także po skręcie tułowia.
    Triangle.getBarycoord(mid,h.a,h.b,h.c,bary)
    local.copy(h.ra).multiplyScalar(bary.x).addScaledVector(h.rb,bary.y).addScaledVector(h.rc,bary.z)
    const key=c.zone+'/'+(local.z< -65?'tył':'przód')+'/'+(local.x<0?'−X':'+X')
    const z=zones[key]??={mm:0,center:V(),bounds:new Box3(),layers:{}}
    z.mm+=length;z.center.addScaledVector(local,length);z.bounds.expandByPoint(local)
    z.layers[c.name]=(z.layers[c.name]??0)+length
   }
  })
  const hits=Object.entries(zones).sort((a,b)=>b[1].mm-a[1].mm).map(([zone,z])=>({
   zone,mm:round(z.mm),xyz:xyz(z.center.divideScalar(z.mm)),min:xyz(z.bounds.min),max:xyz(z.bounds.max),
   layers:Object.fromEntries(Object.entries(z.layers).map(([k,v])=>[k,round(v)]))
  }))
  return {move,time:+time.toFixed(5),mm:round(mm),pairs,hits}
 }
}

const start=performance.now(),engine=createEngine({limit:2,load:nodeLoad}),results=[]
function report(actor,quality){
 const {source,style}=actor.recipe,detail=actor.detail
 const info={source,detail,style,quality}
 const detect=detector(actor),label=[source,'LOD'+detail,style,quality].filter(Boolean).join(' ')
 if(!detect){
  if(!args.json)console.log(label,'brak siatki włosów, pomijam chustę')
  results.push({...info,skipped:true})
  return
 }
 for(const move of moves){
  const duration=move==='fitting'?fittingDuration:actor.clips[move==='walk'?1:move==='run'?2:0].duration
  const stamps=times??Array.from({length:samples},(_,i)=>duration*i/samples)
  const frames=stamps.map(t=>detect(move,t))
  const count=frames.filter(f=>f.pairs>0).length
  const mean=round(frames.reduce((s,f)=>s+f.mm,0)/frames.length)
  const peak=frames.reduce((a,b)=>a.mm>b.mm||a.mm===b.mm&&a.pairs>=b.pairs?a:b)
  results.push({...info,move,count,total:frames.length,mean,peak,...(args.verbose?{frames}:{})})
  if(args.json||(regression||args.strict)&&!count)continue
  console.log(label,move,count+'/'+frames.length,'średnio',mean,'mm, maks.',peak.mm,'mm'+(count?' w '+peak.time+' s':''))
  for(const f of args.verbose?frames:[peak])if(args.verbose||f.pairs){
   console.log(' ',f.time+'s',f.mm+'mm',f.hits.map(z=>z.zone+' '+z.mm+'mm @['+z.xyz+']').join(' | '))
  }
 }
}

try{
 for(const source of people)for(const detail of lods)for(const style of styles){
  const r=presets.find(p=>p.recipe.source===source)?.recipe
  if(args.trybuna)assert.equal(source,'A03')
  assert(r,'Brak presetu '+source)
  // Fryzura ze zdjęcia pochodzi z GLB. Dla niej nie powtarzamy prób
  // przy każdej jakości generatora. Auto zależy od LOD całej postaci.
  const checked=new Set()
  for(const hairQuality of style==='source'?['auto']:qualities){
   const quality=style==='source'?null:resolveHairQuality(hairQuality,detail)
   if(checked.has(quality))continue
   checked.add(quality)
   const actor=await engine.create({...r,...(args.trybuna?trybuna.settings:{}),...params,style},{detail,hairQuality})
   try{
    assert.equal(actor.recipe.source,source)
    assert.equal(actor.recipe.style,style)
    if(quality)assert.equal(actor.diagnostics.hairQuality,quality)
    report(actor,quality)
   }finally{actor.dispose()}
   assert.equal(engine.stats().refs,0)
  }
 }
}finally{engine.dispose()}
const seconds=round((performance.now()-start)/1000)
const total=results.reduce((n,r)=>n+(r.total??0),0),count=results.reduce((n,r)=>n+(r.count??0),0)
if(args.json)console.log(JSON.stringify({params,results,total,count,seconds}))
else{
 if(!regression)console.log('XYZ względem oczu w mm. Wynik to suma długości linii przecięć.')
 console.log('Próbki z przecięciami',count+'/'+total,'w',seconds,'s.')
}
if(args.strict)assert.equal(count,0,"Wykryto przecięcia fryzury ze strojem")
if(regression){
 assert.equal(total,styles.length*lods.length*moves.length*samples,'Brak próbek')
 assert.equal(count,0,'Włosy Łucji przecinają ubranie')
}
