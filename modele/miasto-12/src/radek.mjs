// D16, in the bind coordinates of m-photoby. All buffers belong to the clone.
import * as T from 'three'
import {pivot} from './sculpt.mjs'

const V=T.Vector3, tau=2*Math.PI
const {sin,cos,sqrt,abs,max,min}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>max(0,min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const joint=i=>[[i,1]]
function blend(...influences){
 const table=new Map()
 for(const [bone,w] of influences)for(const [id,item] of bone)
  if(item*w>0)table.set(id,(table.get(id)||0)+item*w)
 const best=[...table].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const total=best.reduce((sum,o)=>sum+o[1],0)
 return best.map(([id,n])=>[id,n/total])
}

class Cloth{
 p=[];j=[];w=[];c=[];uv=[];f=[]
 point(v,skin,shade=1,u=0,t=0){
  const n=this.p.length/3
  this.p.push(v.x,v.y,v.z)
  this.uv.push(u,t)
  this.c.push(shade,shade,shade)
  for(let k=0;k<4;k++){
   this.j.push(skin[k]?.[0]??0)
   this.w.push(skin[k]?.[1]??0)
  }
  return n
 }
 strip(a,b,loop=true,flip=false){
  if(flip)[a,b]=[b,a]
  for(let i=0;i<a.length-(loop?0:1);i++){
   const k=(i+1)%a.length
   this.f.push(a[i],a[k],b[i],b[i],a[k],b[k])
  }
 }
 finish({rig,parts,sk},name,material){
  const g=new T.BufferGeometry()
  for(const [key,arr,n] of [['position',this.p,3],['skinWeight',this.w,4],['uv',this.uv,2],['color',this.c,3]])
   g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.j,4))
  g.setIndex(this.f)
  g.computeVertexNormals()
  material.vertexColors=true
  material.side=T.DoubleSide
  const mesh=new T.SkinnedMesh(g,material)
  mesh.name=name
  mesh.bind(sk,new T.Matrix4())
  parts.push(mesh);rig.add(mesh)
 }
}
function remove(ctx,accept){
 for(let i=ctx.parts.length-1;i>=0;i--){
  const m=ctx.parts[i]
  if(!accept(m))continue
  m.removeFromParent()
  ctx.parts.splice(i,1)
  m.geometry.dispose();m.material.dispose()
 }
}

// A six-panel cotton cap. The lower piping and visor share their line of
// attachment on the crown. The visor curls down slightly near both temples.
function cap(ctx){
 const {detail:low,sk,origin}=ctx
 const geo=new Cloth(),head=joint(sk.bones.findIndex(b=>b.name==='Head'))
 const n=low?18:42,half=low?3:8
 const xyz=(x,y,z)=>new V(origin.x+x*.001,origin.y+(y-1683)*.001,origin.z+(z-127)*.001)
 const level=a=>1701+29*cos(a)+3*cos(2*a)
 const scale=low?1.034:1
 function crown(a,t,extra=0){
  const h=mix(level(a),1817.5,t)
  const p=(1-t*t)**.36
  const crinkle=(1.03*sin(11*a+.5)+.72*cos(14*a-8*t)+1.35*sin(5*a+11*t)+.92*cos(15*t+3*a))*sin(t*Math.PI)
  const r=p*(scale+(extra+crinkle)/90)
  return xyz(85.7*r*sin(a),h,48+114.5*r*cos(a))
 }
 const ring=(fn,count=n)=>Array.from({length:count},(_,i)=>fn(i*tau/count,i))
 let last,foot
 for(const [t,extra,dye] of (low?[[0,0,.81],[.14,.6,1],[.51,0,1],[.81,0,.95],[.962,0,1]]:
  [[0,-1.7,.50],[.015,.15,.91],[.042,.4,1],[.070,.25,.90],[.081,-.25,.68],[.094,.25,1],
   [.19,.4,.96],[.35,.35,1],[.54,0,.97],[.71,0,1],[.84,0,.96],[.924,0,1],[.977,0,.99],[.997,0,.86]])){
  const row=ring((a,i)=>geo.point(crown(a,t,extra),head,dye*(i%(n/6)===0?.85:1)))
  if(last)geo.strip(last,row)
  else foot=row
  last=row
 }
 const peak=geo.point(crown(0,1),head,.85)
 for(let i=0;i<n;i++)geo.f.push(last[i],last[(i+1)%n],peak)
 // Fold the cloth back against the hairline, and turn under the lower edge.
 const inner=ring(a=>geo.point(crown(a,.018,-11),head,.41))
 geo.strip(inner,foot)
 // The low crown tapers into six small double-stitched ridges.
 if(!low)for(let k=0;k<6;k++){
  const a=k*tau/6
  let prev
  for(const u of [-1,0,1]){
   const line=[.075,.18,.35,.54,.71,.84,.924,.977,.997].map(t=>{
    const da=u*.018/(1-t*t)**.34
    return geo.point(crown(a+da,t,u===0?1.25:.38),head,u===0?1.09:.70)
   })
   if(prev)geo.strip(prev,line,false,true)
   prev=line
  }
 }
 let row
 for(const [radius,y,v] of [[7.4,1816,.53],[7.2,1819,1],[4,1821,1.08]]){
  const next=ring(a=>geo.point(xyz(radius*sin(a),y,48+radius*cos(a)),head,v),low?6:14)
  if(row)geo.strip(row,next)
  row=next
 }
 const stud=geo.point(xyz(0,1821.6,48),head,1.05)
 for(let i=0;i<row.length;i++)geo.f.push(row[i],row[(i+1)%row.length],stud)
 // Embroidered ventilation holes, set above the side seams.
 if(!low)for(const sign of [-1,1])for(const a of [1.50,2.52]){
  const t=.28,angle=a*sign
  const disc=(r,shade,off)=>ring(v=>geo.point(crown(angle+cos(v)*r/114,t+sin(v)*r/120,off),head,shade),10)
  const rim=disc(4.7,.80,.6),lip=disc(3,1.18,1.3),centre=disc(2.4,.11,.73)
  geo.strip(rim,lip);geo.strip(lip,centre)
  const pt=geo.point(crown(angle,t,.66),head,.028)
  for(let i=0;i<10;i++)geo.f.push(centre[i],centre[(i+1)%10],pt)
 }
 const root=Array.from({length:2*half+1},(_,i)=>foot[(i-half+n)%n])
 const visor=(i,t,dy=0)=>{
  const u=(i-half)/half,a=u*half*tau/n
  const lip=crown(a,0)
  const span=sin(u*1.25)/sin(1.25)
  const end=xyz(88*span,1738-21*span*span,136+100*sqrt(max(.02,1-.96*span*span)))
  lip.lerp(end,t)
  lip.y+=.001*(dy+.85*sin(Math.PI*t)*(1-.67*span*span))
  lip.x+=.0023*sin(Math.PI*t)*span
  return lip
 }
 // Pair the upper and lower margins by arc length. Their common vertices
 // form a rounded rolled edge even at the ends, without a triangulated fan.
 const profile=low?[[.18,1,.91],[.7,1,1],[.98,.8,1],[1,.15,.84]]:
  [[.028,.2,.62],[.057,1,.90],[.14,1.2,.97],[.39,1.25,1],[.62,1.3,.99],
   [.76,1.25,.99],[.775,1,.64],[.79,1.24,1],[.87,1.25,1],[.885,1,.62],[.90,1.15,1],[.97,1,1],[.99,.64,.97],[1,-.1,.81]]
 const top=[root],bottom=[]
 const visorRow=(t,y,shade)=>root.map((_,i)=>geo.point(visor(i,t,y),head,shade))
 for(const [t,h,k] of profile)top.push(visorRow(t,h,k))
 for(const [t] of [[0],...profile])bottom.push(visorRow(t,t===1?-2.8:t>.979?-3.2:-3.6,t<.05?.43:t>.979?.72:.61))
 for(let i=1;i<top.length;i++){
  geo.strip(top[i-1],top[i],false,true)
  geo.strip(bottom[i-1],bottom[i],false)
 }
 geo.strip(bottom[0],root,false,true)
 geo.strip(top.at(-1),bottom.at(-1),false,true)
 for(const i of [0,root.length-1])geo.strip(top.map(r=>r[i]),bottom.map(r=>r[i]),false,i===0)
 const mat=new T.MeshStandardMaterial({color:'#d4bd9f',roughness:.91})
 mat.name='Bawełna • piasek'
 geo.finish(ctx,'Radek_czapka',mat)
}

// Measured cranium sections of D16 in mm, sampled from temple to nape.
// The outer ear is deliberately excluded. Following the cut line around the
// pinna, rather than crossing it with long strands, keeps the ear visible.
const arc=[30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180]
const skull=[
 [1595,90,78,70,61,57,55,56,58,60,61,62,62,62,63,63,63],
 [1620,101,90,82,74,68,64,62,62,62,61,62,62,63,63,63,64],
 [1640,108,97,88,80,75,73,67,66,67,67,68,69,71,72,74,75],
 [1655,110,101,90,82,77,76,71,70,72,74,75,78,81,84,85,86],
 [1675,109,99,90,83,78,77,76,75,76,78,81,85,89,92,94,95],
 [1695,108,97,89,82,78,76,75,76,76,79,83,88,93,96,98,99],
 [1710,106,95,87,81,78,75,74,74,75,78,82,88,94,97,98,99],
 [1730,101,91,85,79,75,72,70,70,72,75,80,86,90,94,95,96],
 [1745,96,87,81,76,72,69,66,66,69,73,77,81,85,88,89,90]
]
function radius(a,h){
 const j=clamp((a-arc[0])/150)*(arc.length-1)
 const k=min(arc.length-2,Math.floor(j)),at=row=>mix(row[k+1],row[k+2],j-k)
 let i=1
 while(i<skull.length-1&&skull[i][0]<h)i++
 const lo=skull[i-1],hi=skull[i]
 return mix(at(lo),at(hi),clamp((h-lo[0])/(hi[0]-lo[0])))
}
function croppedHair(ctx){
 const {detail:low,origin,sk}=ctx
 const geo=new Cloth(),head=joint(sk.bones.findIndex(b=>b.name==='Head'))
 const contour=low?[[36,1724],[53,1703],[61,1699],[69,1652],[75,1656],[79,1687],[91,1690],[99,1676],[99,1648],[106,1626],[128,1609],[150,1599],[180,1598]]:
  [[33,1729],[40,1719],[50,1706],[56,1705],[60,1701],[62,1690],[65,1675],[67,1657],[69,1650],[74,1651],[76,1663],[77,1679],[79,1686],[84,1689],[91,1688],[97,1683],[100,1675],[101,1661],[99,1648],[99,1639],[104,1629],[115,1620],[122,1611],[137,1603],[159,1598],[180,1597]]
 const guides=[]
 for(let i=1;i<contour.length;i++){
  const [a,y]=contour[i-1],[b,z]=contour[i]
  const steps=low?1:Math.max(1,Math.ceil(Math.hypot((b-a)*1.3,z-y)/5.8))
  for(let k=0;k<steps;k++)guides.push([mix(a,b,k/steps),mix(y,z,k/steps)])
 }
 guides.push(contour.at(-1))
 for(const sign of [-1,1]){
  let old
  for(const t of low?[0,.23,.7,1]:[0,.05,.135,.29,.50,.74,.92,1]){
   const row=guides.map(([angle,y],i)=>{
    const phase=i*2.7+.3*sign,noise=sin(phase)+.36*cos(i*4.9)
    const fade=sin(Math.PI*(angle-33)/147)
    const swing=5*Math.exp(-(((angle-64)/19)**2))+7*fade
    const a=angle-swing*t+.24*sin(phase)*fade
    const theta=a*tau/360
    const brim=1701+29*cos(theta)+3*cos(2*theta)
    const h=mix(y+1.4*noise*fade,max(y+8,brim+17),t)
    const depth=low?5.7:4.7
    const fill=depth+(.65*noise+.35*cos(3.83*i+4*t))*fade
    const r=radius(a,h)+mix(-2.2,fill,smooth(t/.23))-2.3*smooth((t-.75)/.25)
    const point=new V(origin.x+.001*sign*r*sin(theta),origin.y+.001*(h-1683),origin.z+.001*(r*cos(theta)-85))
    const color=(.84+.18*sin(phase)+.16*cos(i*1.1+t*2))*mix(1.38,.68,t)
    return geo.point(point,head,color)
   })
   if(old)geo.strip(old,row,false,sign<0)
   old=row
  }
 }
 const mat=new T.MeshStandardMaterial({color:'#34251d',roughness:.79})
 mat.name='Włosy'
 geo.finish(ctx,'Radek_strzyżenie',mat)
}

// Cut away the old turned-over hems before sewing. Each clipped edge remembers
// its exact position and four strongest joint contributions on the cut plane.
function trim(m,bands){
 const g=m.geometry,ix=g.index.array
 const {position:p,skinIndex:j,skinWeight:w,uv,color}=g.attributes
 const read=i=>{
  const v=new V().fromBufferAttribute(p,i),skin=[]
  for(let k=0;k<4;k++)if(w.getComponent(i,k)>0)skin.push([j.getComponent(i,k),w.getComponent(i,k)])
  const band=bands[v.x<-.28?0:v.x>.28?2:1]
  return {v,skin,band,d:band.dist(v),s:color?.getX(i)??1,u:uv.getX(i),t:uv.getY(i)}
 }
 const vertices=Array.from({length:p.count},(_,i)=>read(i))
 const cloth=new Cloth(),cuts=new Map()
 const add=a=>a.index??=cloth.point(a.v,a.skin,a.s*(.73+.27*clamp(a.d/.012)),a.u,a.t)
 for(let i=0;i<ix.length;i+=3){
  const poly=[],ends=[]
  for(let k=0;k<3;k++){
   const j=ix[i+k],l=ix[i+(k+1)%3]
   const a=vertices[j],b=vertices[l]
   if(a.d>=0)poly.push(add(a))
   if((a.d<0)===(b.d<0))continue
   const key=min(j,l)*p.count+max(j,l)
   let x=cuts.get(key)
   if(!x){
    const t=a.d/(a.d-b.d)
    x={v:a.v.clone().lerp(b.v,t),d:0,band:a.band,skin:blend([a.skin,1-t],[b.skin,t]),
     s:mix(a.s,b.s,t),u:mix(a.u,b.u,t),t:mix(a.t,b.t,t)}
    cuts.set(key,x)
   }
   poly.push(add(x));ends.push(x)
  }
  for(let k=2;k<poly.length;k++)cloth.f.push(poly[0],poly[k-1],poly[k])
  if(ends.length===2)ends[0].band.edges.push(ends)
 }
 return {cloth,vertices,ix}
}

// Stitch irregular cut edges to a regular knit ring without leaving T-junctions.
function knit(geo,band,count,stations){
 const turn=v=>band.angle(v)/tau*count
 let previous
 for(const [t,value] of stations){
  const row=Array.from({length:count},(_,i)=>{
   const a=i*tau/count,rib=i%2===0&&count>32
   const [v,skin]=band.make(a,t,rib)
   return geo.point(v,skin,value*(rib?.93:1),.16+sin(a)*.11,.22+t*.09+.06*cos(a))
  })
  if(previous)geo.strip(previous,row)
  else for(const pair of band.edges){
   let [a,b]=pair
   let x=turn(a.v),y=turn(b.v)
   y-=count*Math.round((y-x)/count)
   if(y<x){[x,y]=[y,x];[a,b]=[b,a]}
   let j=Math.round(x)
   const end=Math.round(y),idx=k=>row[(k+count)%count]
   while(j<end&&j+.5<(x+y)*.5){
    geo.f.push(a.index,idx(j+1),idx(j));j++
   }
   geo.f.push(a.index,b.index,idx(j))
   while(j<end){geo.f.push(b.index,idx(j+1),idx(j));j++}
  }
  previous=row
 }
}

function collar(sk){
 const neck=sk.bones.findIndex(b=>b.name==='Neck')
 const back=sk.bones.findIndex(b=>b.name==='Spine2')
 const plane=z=>1.539-.58*max(0,z-.018)+.05*max(0,.018-z)
 return {
  edges:[],dist:v=>plane(v.z)-v.y,
  angle:v=>Math.atan2(v.x/.096,(v.z-.018)/.082),
  make(a,t,rib){
   const u=sin(a),z=cos(a),front=max(z,0),rear=max(-z,0)
   const fold=max(0,(t-1)*2),rise=min(1,t)
   // Upper edge sits against the throat. The inner return extends under the skin.
   const radial=(rib?.00027:0)+.0017*sin(3*a+.8)*(1-rise)
   const x0=.090-.010*front+.002*rear,z0=.078-.004*rear
   const x=mix(x0,.064,rise)+radial-.029*fold
   const depth=mix(z0,.061,rise)+radial-.026*fold
   const y0=plane(.018+z0*z)+.003
   const y=mix(y0,1.558-.040*front**1.45-.001*rear,rise)+.0032*sin(Math.PI*rise)-.011*fold
   const neckWeight=.42+.22*rise-.09*front
   return [new V(x*u,y,.018+depth*z),[[neck,neckWeight],[back,1-neckWeight]]]
  }
 }
}
function cuff(sk,side){
 const key=side>0?'Left':'Right'
 const hand=key+'Hand',fore=key+'ForeArm'
 const wrist=pivot(sk,hand),dir=wrist.clone().sub(pivot(sk,fore)).normalize()
 const u=new V(0,1,0).cross(dir).normalize(),v=u.clone().cross(dir)
 const id=name=>sk.bones.findIndex(b=>b.name===name)
 const fi=id(fore),hi=id(hand)
 return {
  edges:[],dist:p=>-dir.dot(p.clone().sub(wrist))-.054,
  angle:p=>Math.atan2(u.dot(p.clone().sub(wrist)),v.dot(p.clone().sub(wrist))),
  make(a,t,rib){
   const fold=max(0,(t-1)*2),rise=min(1,t)
   const radius=.0414-.0076*rise-.019*fold+.00065*cos(3*a+t)+(rib?.00027:0)
   const loc=wrist.clone().addScaledVector(dir,-.047+.044*rise-.008*fold)
   loc.addScaledVector(u,radius*sin(a)).addScaledVector(v,radius*cos(a)*1.02)
   const amount=.048+.30*rise**2-.09*fold
   return [loc,[[fi,1-amount],[hi,amount]]]
  }
 }
}

// Cast each sample onto the actual shirt triangles. The small patch follows
// the shirt's UVs, folds and rig instead of moving as a rigid box.
function pocket({cloth,vertices,ix},low){
 const tris=[]
 for(let i=0;i<ix.length;i+=3){
  const a=vertices[ix[i]],b=vertices[ix[i+1]],c=vertices[ix[i+2]]
  if(max(a.v.x,b.v.x,c.v.x)<.030||min(a.v.x,b.v.x,c.v.x)>.15||
     max(a.v.y,b.v.y,c.v.y)<1.238||min(a.v.y,b.v.y,c.v.y)>1.405||
     min(a.v.z,b.v.z,c.v.z)<.024)continue
  const p=b.v.clone().sub(a.v),q=c.v.clone().sub(a.v)
  const det=p.x*q.y-q.x*p.y
  if(abs(det)>1e-10)tris.push({a,b,c,p,q,det})
 }
 function sample(x,y){
  let z=-1,skin
  for(const {a,b,c,p,q,det} of tris){
   const dx=x-a.v.x,dy=y-a.v.y
   const u=(dx*q.y-dy*q.x)/det,v=(dy*p.x-dx*p.y)/det
   if(u<-.00001||v<-.00001||u+v>1.00001)continue
   const val=a.v.z+p.z*u+q.z*v
   if(val>z){z=val;skin=blend([a.skin,1-u-v],[b.skin,u],[c.skin,v])}
  }
  if(!skin)throw Error('D16: brak powierzchni pod kieszenią')
  return {z,skin}
 }
 const points=low?[0,.05,.33,.66,.95,1]:[0,.021,.040,.057,.18,.33,.5,.67,.82,.943,.960,.979,1]
 // A folded opening and the smaller pen compartment behind it.
 function patch(levels,start,width,height,base){
  let previous
  const left=[],right=[]
  for(const [t,c,offset] of levels){
   const row=points.map(u=>{
    const d=min(u,1-u),hem=clamp((.08-t)/.08)
    const x=start+width*u+.0045*hem*hem*(1-2*u)-.004*t
    const y=base+height*t+.004*u-.0025*sin(Math.PI*u)*t+.0024*hem*hem*max(0,1-d*9)
    const {z,skin}=sample(x,y)
    const h=offset+.0019*sin(Math.PI*u)+.0012*sin(7*u+3*t)*sin(Math.PI*u)
    const factor=d<.015?.66:d<.034?.97:d<.05?.77:1
    return cloth.point(new V(x,y,z+h),skin,c*factor,.44+x,.35+1.35-y)
   })
   if(previous)cloth.strip(previous,row,false)
   previous=row
   left.push(row[0]);right.push(row.at(-1))
  }
  // Turn the two side seams under the shirt, leaving the top open.
  for(const seam of [left,right]){
   const inner=seam.map(index=>{
    const v=new V().fromArray(cloth.p,index*3)
    const {z,skin}=sample(v.x,v.y)
    v.z=z-.0015
    return cloth.point(v,skin,.42,.44+v.x,1.70-v.y)
   })
   cloth.strip(seam,inner,false,seam===left)
  }
 }
 if(!low)patch([[0,.62,.0017],[.52,.88,.002],[.60,.69,.0025],[.68,.90,.0025],[.97,.94,.003],[1,.55,.0027]],.079,.057,.035,1.344)
 patch(low?[[0,.61,.004],[.1,.96,.006],[.45,1,.006],[.82,.81,.006],[.95,1,.007],[1,.56,.006]]:
  [[0,.61,.0011],[.019,.94,.002],[.036,.72,.0023],[.057,1,.0026],[.26,1,.0036],[.5,.99,.0038],[.72,.99,.0038],
   [.802,.77,.004],[.82,1,.0044],[.851,.76,.0045],[.87,.98,.0046],[.966,1,.0056],[.988,.84,.0056],[1,.54,.0048]],
  .036,.105,.108,1.251)
}

function sweatshirt(ctx){
 const {parts,detail:low,sk}=ctx
 const m=parts.find(m=>m.material.name==='Góra • sweatshirt')
 if(!m)return
 const neck=collar(sk),left=cuff(sk,1),right=cuff(sk,-1)
 // Ease the seam where the oversized, dropped shoulder meets the neck.
 const p=m.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const x=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
  if(x>.078&&x<.231&&y>1.414){
   const fall=.010*smooth((x-.078)/.058)*smooth((.231-x)/.062)
   p.setY(i,y-fall*smooth((y-1.414)/.101)*smooth((.115-abs(z-.015))/.039))
  }
 }
 const data=trim(m,[right,neck,left]),cloth=data.cloth
 const stations=low?[[0,.78],[.95,.96],[1.5,.38]]:
  [[0,.76],[.082,1.04],[.15,.78],[.215,.99],[.86,.99],[.971,1.04],[1,.87],[1.12,.52],[1.5,.34]]
 knit(cloth,neck,low?22:96,stations)
 for(const sleeve of [left,right])knit(cloth,sleeve,low?14:52,stations)
 pocket(data,low)
 const material=m.material.clone()
 material.normalScale?.multiplyScalar(.50)
 remove(ctx,x=>x===m||x.name.startsWith('Akcesoria_')&&['4a5075','666ea1','565d87','bc935d'].includes(x.material.name))
 cloth.finish(ctx,m.name,material)
}

export function tailorRadek(ctx){
 const {r,underwear}=ctx
 if(r.source!=='D16')return
 if(r.style==='source'){
  remove(ctx,m=>m.name.startsWith('Twarz_i_nakrycie')&&['c2a883','6c5e49'].includes(m.material.name))
  remove(ctx,m=>m.material.name==='Włosy')
  croppedHair(ctx)
  cap(ctx)
 }
 if(!underwear)sweatshirt(ctx)
}
