// Orthographic depth test in the rig's local metres. The two sides of one
// projection provide front and back depths simultaneously. A 1 mm sample
// counts only when the nearest visible mesh is torso skin AND a shirt projects
// onto that pixel. Sleeves, hands and an open collar are not expected coverage.
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from 'three'
import {nodeLoad} from './read.mjs'
import {pivot} from './sculpt.mjs'
import {createCloset,loadWardrobeModel,wardrobeModels} from './closet.mjs'

const args=process.argv.slice(2)
if(args.includes('--help')){
 console.log(`Run from Silnik: node src/test-coverage.mjs [--wide] [--compare] [--max=1500]
  --actors=B09,B08          Use different models (default B09).
  --tops=A13-top,A06-top    Select items; --wide instead tests 11 close-neck tops.
  --risk                    Measure all wearers, pick extreme builds, test --wide
                            without outerwear and rank leaks. --actors or --tops
                            override the selection for reproducing a case.
  --sizes=-1,0,1            Optional top sizes for --risk (default 0).
  --bottom=D16-bottom       Default: D16-bottom for A13-top, original for others.
  --no-outer                Remove original outer garment (normally retained).
  --lod=0,1,2,3             Select one or more levels.
  --frames=pose:0.3,walk:0.8   Apply animation before skinning.
  --json                    Print machine-readable results.
  --compare                 Include B09 pre-fix measurements when available.
  --hotspots                Print repeated offending bind-space triangles in mm.
  --max=1500                Exit nonzero above this combined limit in mm².
Counts measure exposed torso and upper-shoulder skin over a projected garment
on both sides (front + back). Percent = exposed / projected whole shirt area.
This does not test the silhouette, neck, sleeve ends, opacity or bare hands.`)
 process.exit(0)
}
// Same camera and pose, before the shoulder/torso coverage changes.
const before={
 'A13-top':[1117,17562,44527,56903],'A06-top':[0,852,31136,45909],
 'A11-top':[0,231,1933,10344],'A12-top':[0,1272,15402,18126],
 'B07-top':[0,1,6097,14288],'B08-top':[67,427,19648,16197],
 'B10-top':[0,1515,20372,13863],'B11-top':[0,2515,14294,10000],
 'C02-top':[1440,19066,68682,54363],'D14-top':[0,5815,11854,31327],
 'D16-top':[0,2487,7978,31760]
}
const compare=args.includes('--compare'),hotspots=args.includes('--hotspots')
const option=(key,fallback)=>args.find(x=>x.startsWith('--'+key+'='))?.split('=')[1]??fallback
const risk=args.includes('--risk'),json=args.includes('--json')
const actors=risk?option('actors','').split(',').filter(Boolean):option('actors','B09').split(',')
const sizes=risk?option('sizes','0').split(',').map(Number):[0]
assert(sizes.every(x=>Number.isFinite(x)&&Math.abs(x)<=1),'Invalid top size')
const broad=Object.keys(before).slice(2)
const tops=option('tops',['A13-top','A06-top',...(risk||args.includes('--wide')?broad:[])].join(',')).split(',')
const levels=option('lod','0,1,2,3').split(',').map(Number)
const frames=option('frames','pose:0.3').split(',').map(x=>x.split(':'))
const limit=Number(option('max','Infinity'))
assert(levels.every(i=>Number.isInteger(i)&&i>=0&&i<4),'Invalid level')
assert(frames.every(([mode,t])=>mode&&Number.isFinite(Number(t))),'Invalid frame')
assert(limit>=0,'Invalid area threshold')
const closet=createCloset({load:nodeLoad})
const results=[]

// Measure the actual shaped skin, not slider values or the default garment.
// Always use the same LOD 0 population for comparisons between detail levels.
async function riskProfiles(){
 const all=[]
 for(const model of wardrobeModels){
  const a=await loadWardrobeModel(model,nodeLoad,0)
  try{
   assert(await closet.dress(a,{top:null,outer:null,bottom:null}))
   const hip=pivot(a.skeleton,'Hips'),trunk=pivot(a.skeleton,'Neck').y-hip.y
   const span=pivot(a.skeleton,'LeftArm').x-pivot(a.skeleton,'RightArm').x
   const body=a.rig.getObjectByName('Body_0')
   assert.equal(body.material.name,'Cera')
   const p=body.geometry.attributes.position
   // Restrict both depth measurements to the torso. Positive Z faces front.
   function depth(low,high){
    let front=-Infinity,back=Infinity
    for(let i=0;i<p.count;i++){
     const h=(p.getY(i)-hip.y)/trunk
     if(h<=low||h>=high||Math.abs(p.getX(i))>span*.35)continue
     front=Math.max(front,p.getZ(i));back=Math.min(back,p.getZ(i))
    }
    assert(front>back,model.id+' missing torso band')
    return front-back
   }
   const chest=depth(.51,.75),belly=depth(.19,.37)
   all.push({id:model.id,base:a.recipe.base,span,chest,belly,trunk,reasons:[]})
  }finally{a.dispose()}
 }
 // Include relative proportions to avoid repeatedly selecting only the
 // shortest and tallest people. A wearer qualifying twice is tested once.
 const pick=(label,value,group=all)=>{
  const winner=group.reduce((a,b)=>value(b)>value(a)?b:a)
  winner.reasons.push(label)
 }
 pick('narrow shoulders',p=>-p.span)
 pick('broad shoulders',p=>p.span)
 pick('narrow shoulders/trunk',p=>-p.span/p.trunk)
 pick('broad shoulders/trunk',p=>p.span/p.trunk)
 pick('deep chest',p=>p.chest)
 pick('deep bust',p=>p.chest,all.filter(p=>p.base==='f'))
 pick('bust/waist',p=>p.chest/p.belly,all.filter(p=>p.base==='f'))
 pick('chest/waist',p=>p.chest/p.belly,all.filter(p=>p.base==='m'))
 pick('deep belly',p=>p.belly)
 pick('belly/chest',p=>p.belly/p.chest)
 return all.filter(p=>p.reasons.length).map(({id,span,chest,belly,trunk,reasons})=>({
  id,shoulders:Math.round(span*1000),chest:Math.round(chest*1000),
  belly:Math.round(belly*1000),trunk:Math.round(trunk*1000),reasons
 }))
}

const profiles=risk&&!actors.length?await riskProfiles():[]
if(profiles.length){
 actors.push(...profiles.map(p=>p.id))
 if(!json){
  console.log('Selected',actors.length,'of',wardrobeModels.length,'| shoulders chest belly trunk (mm)')
  for(const p of profiles)console.log(p.id,p.shoulders,p.chest,p.belly,p.trunk,'|',p.reasons.join(', '))
 }
}

function raster(a){
 const hip=pivot(a.skeleton,'Hips').y,neck=pivot(a.skeleton,'Neck').y
 const L=neck-hip,S=Math.abs(pivot(a.skeleton,'LeftArm').x)
 const W=1080,H=1040,yMin=hip-.22*L
 const near=new Float32Array(W*H).fill(-Infinity),far=new Float32Array(W*H).fill(Infinity)
 const front=new Uint8Array(W*H),back=new Uint8Array(W*H),top=new Uint8Array(W*H)
 const inv=new Matrix4().copy(a.rig.matrixWorld).invert(),v=new Vector3()
 const hand=a.skeleton.bones.map(b=>Number(/Hand|ForeArm/.test(b.name)))
 const main=hotspots?new Int32Array(W*H):null,reverse=hotspots?new Int32Array(W*H):null
 let hasBody=false,skinGeometry
 a.rig.traverseVisible(m=>{
  if(!m.isSkinnedMesh||!m.geometry.index?.count)return
  const body=m.name.startsWith('Body_')&&m.material.name==='Cera'
  const shirt=m.userData.wardrobe==='top'||m.userData.wardrobe==='outer'
  hasBody||=body
  if(body)skinGeometry=m.geometry
  const transform=new Matrix4().multiplyMatrices(inv,m.matrixWorld)
  const {position:p,skinIndex:si,skinWeight:sw}=m.geometry.attributes
  const ix=m.geometry.index.array,screen=[]
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i)
   let region=0
   if(body){
    // Use bind-pose coordinates for the region so the patches follow the pose.
    const y=(v.y-hip)/L,x=Math.abs(v.x)/S
    let distal=0
    for(let k=0;k<4;k++)distal+=hand[si.getComponent(i,k)]*sw.getComponent(i,k)
    if(distal<.20){
     if(y>.20&&y<.755&&x<.82)region=1
     if(y>.61&&y<1.005&&x>.54&&x<1.48)region=2
    }
   }
   m.applyBoneTransform(i,v).applyMatrix4(transform)
   screen.push([W/2+1000*v.x,1000*(v.y-yMin),v.z,region])
  }
  for(let i=0;i<ix.length;i+=3){
   const [x0,y0,z0,b0]=screen[ix[i]],[x1,y1,z1,b1]=screen[ix[i+1]],[x2,y2,z2,b2]=screen[ix[i+2]]
   const minX=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),maxX=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)))
   const minY=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),maxY=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)))
   const dx1=x1-x0,dy1=y1-y0,dx2=x2-x0,dy2=y2-y0,det=dx1*dy2-dx2*dy1
   if(Math.abs(det)<.00001||minX>maxX||minY>maxY)continue
   const region=b0===b1||b0===b2?b0:b1===b2?b1:0
   for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    const u=((x-x0)*dy2-(y-y0)*dx2)/det,v=(dx1*(y-y0)-dy1*(x-x0))/det
    if(u<0||v<0||u+v>1)continue
    const z=z0+u*(z1-z0)+v*(z2-z0),j=y*W+x
    if(z>near[j]){near[j]=z;front[j]=region;if(main&&region)main[j]=i}
    if(z<far[j]){far[j]=z;back[j]=region;if(reverse&&region)reverse[j]=i}
    if(shirt)top[j]=1
   }
  }
 })
 assert(hasBody,'Missing fitted skin')
 const f=[0,0,0],b=[0,0,0]
 for(let i=0;i<top.length;i++)if(top[i]){f[front[i]]++;b[back[i]]++}
 const area=f[0]+f[1]+f[2]
 assert(area>10000,'Missing upper garment')
 if(hotspots){
  const g=skinGeometry,p=g.attributes.position,sw=g.attributes.skinWeight,si=g.attributes.skinIndex
  const arm=a.skeleton.bones.map(b=>Number(/Arm|Hand/.test(b.name)))
  const read=i=>{
   let w=0
   for(let j=0;j<4;j++)w+=sw.getComponent(i,j)*arm[si.getComponent(i,j)]
   return [i,Math.round(p.getX(i)*1e3),Math.round(p.getY(i)*1e3),Math.round(p.getZ(i)*1e3),Math.round(w*100)].join(',')
  }
  for(const [name,face,triangle] of [['front',front,main],['back',back,reverse]]){
   const counts=new Map()
   for(let i=0;i<face.length;i++)if(top[i]&&face[i])counts.set(triangle[i],(counts.get(triangle[i])??0)+1)
   for(const [i,n] of [...counts].sort((a,b)=>b[1]-a[1]).slice(0,4)){
    console.error(name,n+'mm² [vertex,x,y,z,%arm]',...[0,1,2].map(j=>read(g.index.getX(i+j))))
   }
  }
 }
 return {chest:f[1],frontShoulders:f[2],back:b[1],rearShoulders:b[2],skin:f[1]+f[2]+b[1]+b[2],shirt:2*area}
}

const heading='model top bottom '+(risk?'size ':'')+'lod frame | chest frontShoulders back rearShoulders | total mm² | %shirt'+(compare?' | baseline | delta mm²':'')
function printSample(r){
 console.log(r.id,r.top,r.bottom,...(risk?[r.size]:[]),r.d,r.mode+':'+r.t,'|',r.chest,r.frontShoulders,r.back,r.rearShoulders,'|',r.skin,'|',(100*r.skin/r.shirt).toFixed(3),...(compare?['|',r.prior??'-','|',r.delta??'-']:[]))
}
if(!json&&!risk)console.log(heading)
for(const id of actors)for(const d of levels){
 const model=wardrobeModels.find(c=>c.id===id)
 assert(model,'Unknown actor '+id)
 const a=await loadWardrobeModel(model,nodeLoad,d)
 try{
  for(const top of tops)for(const size of sizes){
   const bottom=option('bottom',top==='A13-top'?'D16-bottom':'original')
   const patch={top:size?{id:top,size}:top}
   if(bottom!=='original')patch.bottom=bottom
   if(risk||args.includes('--no-outer'))patch.outer=null
   assert(await closet.dress(a,patch))
   for(const [mode,t] of frames){
    a.sample(Number(t),mode)
    a.root.updateMatrixWorld(true)
    const r=raster(a)
    const prior=compare&&!size&&id==='B09'&&mode==='pose'&&Number(t)===.3&&
      bottom===(top==='A13-top'?'D16-bottom':'original')?before[top]?.[d]:undefined
    const delta=prior==null?undefined:r.skin-prior
    results.push({id,top,bottom,...(risk?{size}:{}),d,mode,t:Number(t),...r,prior,delta})
    if(!json&&(!risk||hotspots))printSample({...results.at(-1),t})
   }
  }
 }finally{a.dispose()}
}
closet.dispose()
if(risk){
 // Rank distinct outfits by their worst frame/LOD, so one bad neckline
 // cannot crowd out every other finding just by sampling more frames.
 const worst=new Map()
 for(const r of results){
  const key=[r.id,r.top,r.bottom,r.size].join('/')
  if(!worst.has(key)||worst.get(key).skin<r.skin)worst.set(key,r)
 }
 const ranking=[...worst.values()].sort((a,b)=>b.skin-a.skin)
 const summary=levels.map(d=>{
  const rows=results.filter(r=>r.d===d)
  const sum=k=>rows.reduce((n,r)=>n+r[k],0)
  return {d,count:rows.length,skin:sum('skin'),torso:sum('chest')+sum('back'),
   shoulders:sum('frontShoulders')+sum('rearShoulders'),worst:rows.reduce((n,r)=>Math.max(n,r.skin),0)}
 })
 if(json)console.log(JSON.stringify({profiles,summary,ranking,results}))
 else{
  console.log(results.length,'samples |',ranking.length,'outfits | no outerwear')
  for(const s of summary)console.log('LOD'+s.d,s.count,'samples |',s.skin,'mm² | torso',s.torso,'shoulders',s.shoulders,'max',s.worst)
  console.log('Worst per outfit, ranked by mm²\n'+heading)
  ranking.slice(0,10).forEach(printSample)
 }
}else if(json)console.log(JSON.stringify(results))
if(compare&&!json){
 const matching=results.filter(r=>r.prior!=null)
 for(const d of levels){
  const subset=matching.filter(r=>r.d===d)
  if(!subset.length)continue
  const sum=k=>subset.reduce((acc,r)=>acc+r[k],0)
  console.log('LOD'+d,subset.length+' matched','|',sum('skin'),'mm² | baseline',sum('prior'),'| delta',sum('delta'))
 }
}
const failed=results.filter(r=>r.skin>limit)
if(failed.length){console.error(failed.length+' samples above '+limit+' mm²');process.exitCode=1}
