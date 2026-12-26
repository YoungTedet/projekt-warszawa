import * as T from 'three'

const {abs,min,max,sign,sin,cos,PI,round}=Math
const tau=2*PI,clamp=x=>max(0,min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mid=(a,b,t)=>a+(b-a)*t
const front=.032
const weights=(a,b,t)=>{
 const pairs=new Map()
 for(const [bone,w] of a)if(w>0)pairs.set(bone,(1-t)*w)
 for(const [bone,w] of b)if(w>0)pairs.set(bone,(pairs.get(bone)||0)+t*w)
 const best=[...pairs].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const sum=best.reduce((s,p)=>s+p[1],0)
 return best.map(([id,w])=>[id,w/sum])
}
const blend=(a,b,t)=>({x:mid(a.x,b.x,t),y:mid(a.y,b.y,t),z:mid(a.z,b.z,t),skin:weights(a.skin,b.skin,t)})
function points(g){
 const {position:p,skinIndex:si,skinWeight:sw}=g.attributes
 return Array.from({length:p.count},(_,i)=>({x:p.getX(i),y:p.getY(i),z:p.getZ(i),i,
  skin:Array.from({length:4},(_,j)=>[si.getComponent(i,j),sw.getComponent(i,j)])}))
}
const indices=g=>g.index?.array||Uint32Array.from({length:g.attributes.position.count},(_,i)=>i)

// Scan the two front edges at constant height. Some donors are solid,
// others already have an opening or a cut-out V. Use the actual indexed
// triangles rather than the bounding box (discarded vertices may remain).
function panelRows(p,ix,low,high){
 const count=max(8,Math.ceil((high-low)/.012)),rows=Array.from({length:count},()=>[])
 const bin=y=>max(0,min(count-1,Math.floor(count*(y-low)/(high-low))))
 for(let j=0;j<ix.length;j+=3){
  const tri=[p[ix[j]],p[ix[j+1]],p[ix[j+2]]]
  if(tri.every(v=>v.z<front)||tri.every(v=>v.x>.16)||tri.every(v=>v.x<-.16))continue
  const y=tri.map(v=>v.y),end=bin(max(...y))
  for(let k=bin(min(...y));k<=end;k++)rows[k].push(tri)
 }
 return (s,y)=>{
  let best=Infinity,found
  for(const tri of rows[bin(y)]){
   for(let j=0;j<3;j++){
    const a=tri[j],b=tri[(j+1)%3]
    if(y<min(a.y,b.y)-1e-8||y>max(a.y,b.y)+1e-8||abs(a.y-b.y)<1e-9)continue
    const t=clamp((y-a.y)/(b.y-a.y)),x=s*mid(a.x,b.x,t),z=mid(a.z,b.z,t)
    if(x<-.00001||x>.14||z<front)continue
    if(x>best+1e-6||found&&abs(best-x)<1e-6&&found.z>z)continue
    found={a,b,t,z};best=x
   }
  }
  return found?blend(found.a,found.b,found.t):null
 }
}
function selectBody(meshes){
 let result,score=-1
 for(const m of meshes){
  const g=m.geometry
  if(!m.isSkinnedMesh||!g?.attributes.skinWeight)continue
  const p=g.attributes.position
  let lo=Infinity,hi=-Infinity,x=0
  for(const i of indices(g)){
   const a=abs(p.getX(i)),y=p.getY(i)
   x=max(x,a)
   if(a>.107||p.getZ(i)<front)continue
   lo=min(lo,y);hi=max(hi,y)
  }
  const main=/^(Góra •|Tkanina$|Dzianina • kakao|Kamizelka$|Koszulka • piasek$|Koszula • (popelina|flanela|Edmund)$)/.test(m.material.name)
  const value=hi-lo+min(.3,x)+(main?.6:0)
  if(hi-lo>.14&&value>score){score=value;result={m,lo,hi}}
 }
 return result
}

// Bisect the indexed front into two independently hinged panels. A vertex
// on the seam has a copy for each side, even when it began on the centre
// line. Every new vertex remembers its parents for all UV and morph channels.
function split(g){
 const p=points(g),ix=indices(g),sides=[[],[]],pointsByEdge=new Map()
 function cross(a,b){
  if(abs(p[a].x)<1e-7)return a
  if(abs(p[b].x)<1e-7)return b
  const id=min(a,b)+':'+max(a,b)
  if(!pointsByEdge.has(id)){
   const t=p[a].x/(p[a].x-p[b].x)
   pointsByEdge.set(id,p.length);p.push({...blend(p[a],p[b],t),a,b,t,x:0})
  }
  return pointsByEdge.get(id)
 }
 for(let j=0;j<ix.length;j+=3){
  const f=[ix[j],ix[j+1],ix[j+2]],q=f.map(i=>p[i])
  const x=q.map(v=>v.x)
  if(min(...x)>=-1e-7||max(...x)<=1e-7||q[0].z+q[1].z+q[2].z<3*front){
   sides[+(x[0]+x[1]+x[2]>0)].push(...f);continue
  }
  for(const s of [-1,1]){
   const polygon=[]
   for(let k=0;k<3;k++){
    const a=f[k],b=f[(k+1)%3]
    if(s*p[a].x>=-1e-7)polygon.push(a)
    if(s*p[a].x>1e-7&&s*p[b].x< -1e-7||s*p[a].x< -1e-7&&s*p[b].x>1e-7)
     polygon.push(cross(a,b))
   }
   for(let k=2;k<polygon.length;k++)sides[+(s>0)].push(polygon[0],polygon[k-1],polygon[k])
  }
 }
 return {p,sides}
}
function fit(a,main,style,closed,slot,continuations){
 const {m}=main,g=m.geometry,{p,sides}=split(g)
 let {lo,hi}=main
 const zip=style==='zip',outer=slot==='outer'
 // A dipped hem, a tall stand or an open armhole can extend beyond the
 // actual centre front. Use the centre seam itself where one exists.
 let start=Infinity,end=-Infinity
 for(const ix of sides)for(const i of ix){
  const v=p[i]
  if(abs(v.x)>.012||v.z<.049)continue
  start=min(start,v.y);end=max(end,v.y)
 }
 if(end-start>(hi-lo)*.49){
  if(start<lo+(hi-lo)*.24)lo=max(lo,start)
  if(zip&&end>hi-(hi-lo)*.27)hi=min(hi,end)
 }
 const span=hi-lo
 const ids=[...new Set(closed.filter(i=>Number.isInteger(i)&&i>=1&&i<=6))].sort((x,y)=>x-y)
 const first=hi-span*(zip?.060:.14),last=lo+span*(zip?.058:.107),step=(first-last)/5
 const button=k=>first-(k-1)*step
 const depth=clamp((span-.22)/.23)
 const spread=(outer?.089:.073)*(.7+.30*depth)
 function width(y){
  const t=(first-y)/step+1
  const free=spread*(.64+.59*clamp((hi-y)/span))
  if(!ids.length)return free
  let delta=Infinity
  if(zip){
   if(ids[0]===1)return 0
   delta=ids[0]-t
  }else{
   if(ids[0]===1&&t<=1||ids.at(-1)===6&&t>=6)return 0
   if(ids.includes(Math.floor(t))&&ids.includes(Math.ceil(t)))return 0
   for(const k of ids)delta=min(delta,abs(k-t))
  }
  return free*smooth((delta-.125)/(zip?2.54:2.17))
 }
 const table=[]
 const num=128
 // Some cut-and-sew designs carry a transverse band in a separate
 // material. Its edges are part of the opening too, not a decal.
 const combined=p.slice(),triangles=sides.flat()
 for(const extra of continuations.values()){
  const offset=combined.length
  for(const v of extra.p)combined.push(v)
  for(const side of extra.sides)for(const i of side)triangles.push(i+offset)
 }
 const before=panelRows(combined,triangles,lo,hi)
 for(let i=0;i<=num;i++){
  const y=lo+span*i/num
  table.push([-1,1].map(s=>before(s,y)))
 }
 // Fill only missing samples near the sloping hem or the neckline.
 for(let j=0;j<2;j++){
  const k=table.findIndex(row=>row[j])
  if(k===-1)return null
  for(let i=0;i<k;i++)table[i][j]=table[k][j]
  for(let i=k+1;i<=num;i++)table[i][j]??=table[i-1][j]
 }
 function profile(s,y){
  const row=clamp((y-lo)/span)*num,k=min(num-1,Math.floor(row)),t=row-k
  const i=+(s>0),a=table[k][i],b=table[k+1][i]
  return {x:min(.126,max(0,s*mid(a.x,b.x,t))),z:mid(a.z,b.z,t)}
 }
 function warp(v,s,weld=false){
  if(v.z<front-.016||abs(v.x)>.246)return v
  const edge=profile(s,v.y)
  const lateral=max(0,abs(v.x)-edge.x)
  const fade=smooth((v.z-front+.017)/.029)*smooth((.237-abs(v.x))/(.237-edge.x))
  const opening=width(v.y)
  const dist=opening-edge.x
  const cut=v.x*s+dist*fade
  // Roll the facing into the curve of the chest and ease the displaced
  // cloth out towards the side seam. Leave the sleeve and back intact.
  const roll=dist*fade*(.135+1.53*abs(v.x)+.76*dist)
  const hem=clamp((hi-v.y)/span)
  const drape=opening*fade*smooth(hem)*.062
  const moved={...v,x:s*max(0,cut),y:v.y+drape,z:v.z-roll+
    .0042*sin(81*lateral)*fade*clamp(opening/.047)}
  // Older coats have independently skinned front edges. Blend only the
  // joined strip to a common depth and bone mix, or the two sides pull
  // apart as the arms and hips swing in opposite directions.
  if(weld&&opening<.017&&lateral<.027&&edge.x>.0002){
   const b=profile(-s,v.y)
   const z=b.z+b.x*(.135+.77*b.x)
   const k=smooth(1-opening/.017)*smooth(1-lateral/.027)*fade
   moved.z=mid(moved.z,z+(moved.z-edge.z-.135*edge.x-.77*edge.x*edge.x),k*.5)
   const row=clamp((v.y-lo)/span)*num,i=min(num-1,Math.floor(row))
   const skin=side=>weights(table[i][side].skin,table[i+1][side].skin,row-i)
   moved.skin=weights(v.skin,weights(skin(0),skin(1),.5),k)
   moved.joined=true
  }
  return moved
 }
 return {a,main,p,sides,lo,hi,profile,warp,button,zip,ids,width}
}

// Subdivide long edges along the opening of a distant model. Both incident
// triangles use the same midpoint. This avoids T-junctions by the buttons.
function refine(model){
 const {a,p,sides,profile}=model,limit=[.016,.021,.027,.031][a.detail]||.019
 for(const [k,ix] of sides.entries()){
  const out=[],cache=new Map(),s=k?1:-1
  const seam=v=>v.z>front&&abs(v.x)<profile(s,v.y).x+.017
  function triangle(i,j,l,level){
   const f=[i,j,l]
   if(level<6)for(let q=0;q<3;q++){
    const a=f[q],b=f[(q+1)%3],c=f[(q+2)%3]
    if(abs(p[a].y-p[b].y)<limit||!seam(p[a])||!seam(p[b]))continue
    const key=min(a,b)+':'+max(a,b)
    if(!cache.has(key)){
     cache.set(key,p.length);p.push({...blend(p[a],p[b],.5),a,b,t:.5})
    }
    const mid=cache.get(key)
    triangle(a,mid,c,level+1);triangle(mid,b,c,level+1)
    return
   }
   out.push(i,j,l)
  }
  for(let i=0;i<ix.length;i+=3)triangle(ix[i],ix[i+1],ix[i+2],0)
  sides[k]=out
 }
}
// Some donors paint their original opening into the front atlas. With a
// physical cut this leaves the new fasteners suspended over transparent
// texels. Pull the opaque cloth up to each cut edge in the donor's UVs.
function opaqueFront(u,s,centre,start,end){
 const distance=(u-centre)*s
 if(distance<-.016||distance>=end)return u
 return centre+s*mid(start,end,max(0,distance)/end)
}
const facings={
 A01(u,v,s){
  // Original asymmetric opening, excluding its painted zipper.
  const y=1.36-.645*v
  const trim=.051+.013*smooth((y-1.11)/.11)-.014*smooth((y-1.224)/.084)
   +.029*smooth((.998-y)/.23)+.006*sin(y*13)+.003*s
  return opaqueFront(u,s,.17,(trim+.016)*.5,.087)
 },
 A07(u,v,s){
  const y=1.44-.645*v
  const trim=.046*smooth((y-1.144)/.174)+.013*smooth((y-1.316)/.046)
  return opaqueFront(u,s,.243,.985*(trim+.012*smooth((y-1.09)/.066)),.109)
 },
 H03(u,v,s){
  // Leave the vest's alpha-cut sleeve openings and hem intact.
  const trim=max(0,.402*(.9+.512*v-1.11)+.004)
  return opaqueFront(u,s,.25,trim/1.024,.133)
 }
}
function remesh(mesh,model,weld=true,facing=null){
 const g=mesh.geometry,{p,sides,warp}=model
 const out=[],idx=[],map=new Map()
 const side=facing?[]:null
 for(const [k,ix] of sides.entries()){
  for(const i of ix){
   const v=p[i]
   const key=i+(!k&&abs(v.x)<1e-7&&v.z>front-.016?p.length:0)
   if(!map.has(key)){
    map.set(key,out.length)
    const s=abs(v.x)<1e-7?(k?1:-1):sign(v.x)
    if(side)side.push(s)
    out.push({...warp(v,s,weld),i})
   }
   idx.push(map.get(key))
  }
 }
 const count=g.attributes.position.count
 function expand(src,name){
  const n=src.itemSize,attr=new T.BufferAttribute(new src.array.constructor(out.length*n),n,src.normalized)
  const interp=[]
  if(!['position','skinWeight','skinIndex'].includes(name)){
   for(let i=count;i<p.length;i++){
    const {a,b,t}=p[i]
    interp[i]=Array.from({length:n},(_,k)=>mid(a<count?src.getComponent(a,k):interp[a][k],
     b<count?src.getComponent(b,k):interp[b][k],t))
   }
  }
  for(let j=0;j<out.length;j++){
   const v=out[j]
   if(name==='position'){attr.setXYZ(j,v.x,v.y,v.z);continue}
   if(v.i<count&&!(v.joined&&(name==='skinIndex'||name==='skinWeight'))){attr.copyAt(j,src,v.i);continue}
   for(let k=0;k<n;k++){
    const val=name==='skinIndex'?v.skin[k]?.[0]??0:name==='skinWeight'?v.skin[k]?.[1]??0:interp[v.i][k]
    attr.setComponent(j,k,val)
   }
  }
  return attr
 }
 for(const [name,src] of Object.entries(g.attributes))g.setAttribute(name,expand(src,name))
 if(facing&&g.attributes.uv){
  const uv=g.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setX(j,facing(uv.getX(j),uv.getY(j),side[j]))
 }
 for(const [key,attrs] of Object.entries(g.morphAttributes))g.morphAttributes[key]=attrs.map(src=>expand(src,'morph'))
 g.setIndex(idx)
 // UV islands may meet in the middle of an otherwise smooth surface.
 // Reuse the donor normals off the fold, including the entire sleeve.
 if(g.attributes.normal){
  const saved=g.attributes.normal.clone()
  g.computeVertexNormals()
  const n=g.attributes.normal,v=new T.Vector3(),w=new T.Vector3()
  for(let i=0;i<n.count;i++){
   const pt=out[i]
   const fade=smooth((pt.z-front+.009)/.044)*smooth((.205-abs(pt.x))/.113)
   v.fromBufferAttribute(saved,i).lerp(w.fromBufferAttribute(n,i),fade*.77).normalize()
   n.setXYZ(i,v.x,v.y,v.z)
  }
 }
 g.computeBoundingSphere();g.computeBoundingBox();mesh.boundingBox=mesh.boundingSphere=null
 return {out,idx}
}

// Older designs put cuffs, buttons, facing, and patch pockets in the same
// draw call. Classify connected pieces, not the entire material by name.
function finishings(m,model){
 const g=m.geometry
 if(!g?.attributes.skinWeight||!m.isSkinnedMesh)return true
 const p=points(g),ix=indices(g),parent=Int32Array.from(p,(_,i)=>i)
 function root(i){
  while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
  return i
 }
 for(let j=0;j<ix.length;j+=3){
  const a=root(ix[j])
  parent[root(ix[j+1])]=a;parent[root(ix[j+2])]=a
 }
 const groups=new Map()
 for(const i of ix){
  const k=root(i)
  if(!groups.has(k))groups.set(k,new Set())
  groups.get(k).add(i)
 }
 const drop=new Set()
 for(const [id,vs] of groups){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,near=0
  for(const i of vs){
   const v=p[i]
   x0=min(x0,v.x);x1=max(x1,v.x);y0=min(y0,v.y);y1=max(y1,v.y);z0=min(z0,v.z)
   if(abs(v.x)<model.profile(sign(v.x)||1,v.y).x+.026)near++
  }
  if(x0>.23||x1<-.23||y1<model.lo-.055||y0>model.hi+.07)continue
  const crossing=x0<.001&&x1>-.001
  const skinny=x1-x0<.036
  const central=crossing&&max(abs(x1),abs(x0))<.099&&abs(x0+x1)<.056
  const hardware=/guzik|suwak|ekspres|zapięci|pliszka|masa perłowa|pasmanteria/i.test(m.name+' '+m.material.name)
  const strip=near/vs.size>.78||near/vs.size>.35&&skinny
  const remnant=/B09_(Zapięcie|Kołnierzyk)/.test(m.name)&&max(abs(x1),abs(x0))<.084
  if(z0>.006&&(central||strip||remnant||hardware&&max(abs(x1),abs(x0))<.084)){
   drop.add(id);continue
  }
 }
 if(drop.size){
  const keep=[]
  for(let i=0;i<ix.length;i+=3)if(!drop.has(root(ix[i])))keep.push(ix[i],ix[i+1],ix[i+2])
  if(!keep.length)return false
  g.setIndex(keep)
 }
 // Split broad embroideries and horizontal bands too. A single spanning
 // triangle in a trim would otherwise close the opening on distant rigs.
 remesh(m,{...model,...split(g)},false)
 return true
}

const palette={
 A01:0x735145,A02:0x342222,A03:0x245345,H02:0x434047,A07:0x7491a8,A08:0x5b5949,A09:0x634030,A10:0xc2b441,
 B07:0x202c40,B09:0x693923,C02:0x3c2c26,C03:0x546979,C04:0x363933,
 C05:0x273342,C07:0xe5d6c3,C09:0x1d212a,D10:0x483a37,D15:0x8c8275,
 G01:0x804630,G02:0x7d4742,G04:0x373439,H03:0x64645b,H07:0x27334e
}
function hardware(model,surface,source,slot){
 const {a,zip,ids,main:{m},lo,hi,button}=model
 const d=a.detail||0
 const p=[],col=[],joint=[],weight=[],ix=[],uv=[]
 const chart=panelRows(surface.out,surface.idx,lo,hi)
 const lookup=new Map(),modelWidth=model.width
 function edge(s,y){
  const key=s*round(y*1e6)
  if(lookup.has(key))return lookup.get(key)
  let hit=chart(s,y)
  if(!hit){
   for(let i=1;i<20&&!hit;i++){
    const step=(y<(lo+hi)*.5?1:-1)*i*.002
    hit=chart(s,y+step)||chart(s,y-step)
   }
  }
  if(!hit){
   let best=Infinity
   for(const v of surface.out){
    if(s*v.x<0||v.z<front)continue
    const err=abs(v.y-y)+.26*abs(v.x)
    if(err<best){best=err;hit=v}
   }
  }
  if(modelWidth(y)<.005&&hit){
   const other=chart(-s,y)
   if(other){
    const t=.5*smooth(1-modelWidth(y)/.005)
    const seam=mid(hit.x,other.x,.5)
    hit={...hit,x:mid(hit.x,seam,2*t),z:mid(hit.z,other.z,t),skin:weights(hit.skin,other.skin,t)}
   }
  }
  lookup.set(key,hit)
  return hit
 }
 function panel(n,r,fn,tint){
  const start=p.length/3
  for(let i=0;i<=n;i++)for(let j=0;j<=r;j++){
   const u=i/n,v=j/r,q=fn(u,v)
   p.push(q.x,q.y,q.z);uv.push(u,v)
   const c=typeof tint==='function'?tint(u,v):tint
   col.push(c.r,c.g,c.b)
   for(let k=0;k<4;k++){
    joint.push(q.skin[k]?.[0]??0)
    weight.push(q.skin[k]?.[1]??0)
   }
   if(i&&j){
    const l=start+i*(r+1)+j,b=l-r-1
    ix.push(l,b-1,b,l,l-1,b-1)
   }
  }
 }
 const top=hi-(hi-lo)*.034,base=lo+(hi-lo)*.024
 const n=[60,37,23,17][d],buttonN=[14,10,7,5][d]
 const tint=new T.Color(palette[source]||0x625246)
 if(slot==='top'&&['A08','A10','C04'].includes(source))tint.set(0xd0c2ae)
 if(slot==='top'&&source==='G01')tint.set(0x57312a)
 if(m.material.color&&m.material.color.getHex()!==0xffffff&&m.material.color.getHex()!==0x000000)tint.lerp(m.material.color,.48)
 const pearl=new T.Color(['B09','G02','C05','H03'].includes(source)?0x543a2b:0xe2d6c4)
 const metal=new T.Color(['C04','C02','G01'].includes(source)?0xbb945e:0xc1beb8)
 const shadow=tint.clone().multiplyScalar(.41),thread=tint.clone().multiplyScalar(1.64)
 const lip=(s,y,x,z)=>{
  const e=edge(s,y)
  return {x:e.x+s*x,y:e.y,z:e.z+z-x*min(.7,abs(e.x)*4.2),skin:e.skin}
 }
 for(const s of [-1,1]){
  const side=s<0
  const w=zip?.009:.013
  // One side laps the other by two millimetres. Offset the two flaps
  // independently so that a fully fastened opening does not z-fight.
  panel(n,d>1?1:d?2:4,(u,v)=>{
   const y=mid(base,top,u)
   return lip(s,y,w*v-(side?.0024:.001),.002+(side?.001:0)+.0012*sin(PI*v))
  },(u,v)=>v===0?shadow:v===1?thread:tint)
  if(d<2){
   panel(n,1,(u,v)=>lip(s,mid(base,top,u),-.0013,.0036-.006*v),shadow)
   for(let i=0;i<(d?36:78);i++){
    const steps=d?36:78
    panel(1,1,(u,v)=>lip(s,mid(base,top,(i+.62*u)/steps),w*.69+v*.00094,.0044+(side?.001:0)),thread)
   }
  }
  if(zip){
   const teeth=[96,48,20,12][d]
   if(d<2)panel(n,1,(u,v)=>lip(s,mid(base,top,u),v*.002,.0042),shadow)
   for(let j=0;j<teeth;j++)panel(1,1,(u,v)=>{
    const y=mid(base,top,(j+.63*u+(side?.21:0))/teeth)
    return lip(s,y,.0028*v,.0049)
   },metal.clone().multiplyScalar(.69))
  }
 }
 if(zip){
  const y=ids.length?min(top-.007,button(ids[0])):base+.024
  const q=lip(-1,y,ids.length?0:.004,.006)
  panel(buttonN,2,(u,v)=>({...q,x:q.x+.005*v*cos(tau*u),y:q.y+.007*v*sin(tau*u),z:q.z+.003*(1-v)}),metal)
  panel(d?7:13,1,(u,v)=>({...q,x:q.x+(.0027+.00155*v)*sin(tau*u),y:q.y-.011+(.009+.0015*v)*cos(tau*u),z:q.z+.0041-.002*cos(tau*u)}),metal)
 }else for(let k=1;k<=6;k++){
  const y=button(k),closed=ids.includes(k)
  const q=lip(-1,y,closed?0:.0058,.0058),r=slot==='outer'?.0071:.0057
  panel(buttonN,d>1?1:d?2:4,(u,v)=>({...q,x:q.x+r*v*cos(tau*u),y:q.y+r*v*sin(tau*u),
    z:q.z+.0019*(1-v*v)+.0011*sin(v*PI)}),(u,v)=>v===1?pearl.clone().multiplyScalar(.46):pearl)
  if(d<2)for(const s of [-1,1])panel(1,1,(u,v)=>({...q,x:q.x+s*.00151+(u-.5)*.00166,y:q.y+(v-.5)*.00164,z:q.z+.00282}),shadow)
  if(!closed)panel(1,1,(u,v)=>lip(1,y+.0105*(u-.5),.004+.0016*v,.00437),shadow)
 }
 const g=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',p,3],['color',col,3],['skinWeight',weight,4],['uv',uv,2]]){
  g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4))
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 const mat=new T.MeshStandardMaterial({name:zip?'Suwak i taśma':'Listwy i guziki',vertexColors:true,
  side:T.DoubleSide,roughness:zip?.58:.76,metalness:zip?.14:.03})
 const mesh=new T.SkinnedMesh(g,mat)
 mesh.name=source+(zip?'_Suwak':'_Guziki')+'_Garderoba'
 mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true
 mesh.bind(a.skeleton,m.bindMatrix||new T.Matrix4())
 return mesh
}

// The caller owns detached, already fitted clones. No references to the
// source mesh, texture or skeleton are retained beyond the returned outfit.
export function fastenShirt(actor,meshes,config){
 const {style,closed=[],source,slot}=config
 if(style!=='buttons'&&style!=='zip')return
 const main=selectBody(meshes)
 if(!main)return
 const bands=new Map()
 for(const m of meshes)if(m!==main.m&&m.material?.name==='Peleton')bands.set(m,split(m.geometry))
 const model=fit(actor,main,style,closed,slot,bands)
 if(!model)return
 refine(model)
 const surface=remesh(main.m,model,true,facings[source])
 for(const [m,band] of bands){
  const piece={...model,...band}
  refine(piece)
  const {out,idx}=remesh(m,piece)
  const offset=surface.out.length
  for(const v of out)surface.out.push(v)
  for(const i of idx)surface.idx.push(i+offset)
 }
 for(let i=meshes.length-1;i>=0;i--){
  const m=meshes[i]
  if(m===main.m||bands.has(m)||finishings(m,model))continue
  meshes.splice(i,1)
  m.geometry.dispose()
  if(!meshes.some(q=>q.material===m.material))m.material.dispose()
 }
 meshes.push(hardware(model,surface,source,slot))
}

