import * as T from 'three'
import {shape} from '../../sculpt.mjs'

const {abs,sin,cos,min,max,PI,exp}=Math
const TAU=2*PI,smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x),bell=x=>exp(-x*x)
const ink='#263132',rust='#aa3d2c',cream='#e3e1da'
function texture(mat,paint,n=1024){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d')
 ctx.scale(n/1024,n/1024)
 paint(ctx)
 const map=new T.CanvasTexture(canvas)
 map.flipY=false;map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=4;map.name='D14 • '+mat.name
 mat.map=map;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>map.dispose())
}
function path(ctx,points,color,w=2,fill=false){
 ctx.beginPath()
 for(const [x,y] of points)ctx.lineTo(x,y)
 ctx.lineWidth=w
 if(fill){ctx.closePath();ctx.fillStyle=color;ctx.fill()}
 else {ctx.strokeStyle=color;ctx.stroke()}
}
function ring(ctx,x,y,r,w,c){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()
}
function random(){
 let i=471
 return ()=>((i=(1664525*i+1013904223)>>>0)/4294967296)
}
function grain(ctx,denim=false){
 const tile=document.createElement('canvas')
 tile.width=tile.height=96
 const s=tile.getContext('2d'),rand=random()
 for(let i=0;i<96;i++){
  if(denim){
   s.fillStyle='rgba(15,27,42,'+rand()*.125+')'
   s.fillRect(i,0,1,96)
  }
  for(let j=0;j<96;j+=denim?1:2){
   const bright=denim?(i+2*j)%5<2:(i+j/2)%4===0
   s.fillStyle=bright?'rgba(246,242,217,'+(denim?.29:.12)*rand()+')':'rgba(44,40,41,'+(denim?.17:.062)*rand()+')'
   s.fillRect(i,j,1,denim?1:2)
  }
 }
 ctx.fillStyle=ctx.createPattern(tile,'repeat')
 ctx.fillRect(0,0,1024,1024)
}

export function printTee(ctx){
 ctx.fillStyle=cream;ctx.fillRect(0,0,1024,1024)
 ctx.save()
 ctx.translate(431,567);ctx.rotate(-PI/2);ctx.scale(.93,1.12)
 ctx.fillStyle=rust;ctx.font='italic 900 48px Arial Black,Arial,sans-serif'
 ctx.fillText('NA PRZEŁAJ',0,0,329)
 ctx.font='bold 11px Arial,sans-serif';ctx.fillStyle=ink
 ctx.fillText('D Ę T K A   /   K L U B   R O W E R O W Y',3,17,306)
 ctx.restore()
 ctx.save();ctx.translate(543,481);ctx.rotate(-.16)
 for(let i=0;i<6;i++)path(ctx,[[-90,54+i*9],[75-i*6,54+i*9]],i%2?rust:ink,3)
 path(ctx,[[-77,57],[-2,-32],[8,-13],[45,-59],[87,57]],ink,0,true)
 path(ctx,[[-68,51],[-2,-24],[9,-4],[44,-47],[64,9],[45,-12],[49,8],[39,-5],[36,6],[9,27],[2,11]],cream,0,true)
 for(let i=0;i<9;i++){
  const h=21+14*sin(i*.78),x=11+8*i
  for(let j=0;j<3;j++)path(ctx,[[x-7,41+j*6],[x,39+j*6-h*.62],[x+7,41+j*6]],cream,0,true)
 }
 ctx.restore()
 // Original two-ink illustration: a flying bicycle wheel above a ridge.
 ctx.save();ctx.translate(549,344);ctx.rotate(-.22)
 for(const [r,w,c] of [[61,8,ink],[54,2,rust],[49,2,ink],[13,3,ink],[7,4,rust]])ring(ctx,0,0,r,w,c)
 for(let i=0;i<24;i++){
  const t=i*TAU/24
  path(ctx,[[12*cos(t+.64),12*sin(t+.64)],[48*cos(t),48*sin(t)]],ink,1.35)
  path(ctx,[[63*cos(t),63*sin(t)],[66*cos(t+.046),66*sin(t+.046)]],ink,4)
 }
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const y=-21+i*10,a=s*(88-6*i)
  path(ctx,[[s*51,y],[a,y-18],[a-5*s,y-8],[s*59,y+4]],rust,0,true)
 }
 ctx.restore()
 ctx.fillStyle=rust;ctx.font='bold italic 22px Arial,sans-serif';ctx.fillText('DĘTKA',485,258)
 ctx.fillStyle=ink;ctx.font='bold 11px Arial,sans-serif';ctx.fillText('—  04  /  14  —',493,277)
 const rand=random()
 for(let j=0;j<5200;j++){
  ctx.fillStyle=j%3?'#e1dfd974':'#ebe8e3b2'
  ctx.fillRect(384+rand()*266,214+rand()*366,.55+rand()*1.3,1+rand()*1.15)
 }
 grain(ctx)
}

function denim(ctx){
 const dye=ctx.createLinearGradient(0,0,0,474)
 for(const [t,col] of [[0,'#3d5365'],[.27,'#415b6e'],[.65,'#638091'],[.85,'#526e81'],[.95,'#4d677b'],[1,'#3a526a']])dye.addColorStop(t,col)
 ctx.fillStyle=dye;ctx.fillRect(0,0,1024,1024)
 for(const s of [-1,1]){
  const wear=ctx.createRadialGradient(512+s*127,291,8,512+s*127,291,109)
  wear.addColorStop(0,'#e6e2ce39');wear.addColorStop(1,'#e6e2ce00')
  ctx.fillStyle=wear;ctx.fillRect(0,0,1024,495)
  const x=512+120*s
  for(let i=0;i<7;i++){
   ctx.beginPath()
   const y=171+i*10+12*s+8*sin(i*.88)
   ctx.moveTo(x-(71-i*2)*s,y);ctx.quadraticCurveTo(x-s*12,y+5+i*2,x+(58-5*i)*s,y-27-9*cos(i))
   ctx.lineWidth=i%2?3:2;ctx.strokeStyle=i%2?'#183a5415':'#dfdcc72e';ctx.stroke()
  }
  for(const c of ['#1a3745','#dbbb82']){
   ctx.strokeStyle=c;ctx.lineWidth=c==='#1a3745'?4:1.9;ctx.setLineDash(c==='#1a3745'?[]:[4,3])
   ctx.beginPath();ctx.moveTo(512+s*95,92);ctx.quadraticCurveTo(512+s*108,147,512+s*156,161);ctx.stroke()
  }
 }
 ctx.setLineDash([])
 for(const y of [424,429]){
  path(ctx,[[0,y+1],[1024,y+1]],'#142a4059',2)
  ctx.setLineDash([3.2,1.9])
  path(ctx,[[0,y],[1024,y]],'#c5a274b4',1.2)
  ctx.setLineDash([])
 }
 const rand=random()
 for(let i=0;i<1650;i++){
  const x=260+rand()*504,y=442+rand()*9+2.6*sin(.135*x)
  path(ctx,[[x,y],[x+rand()*4-2,y+rand()*10]],i%5?'#f6efd780':'#17293689',.55+rand())
 }
 grain(ctx,true)
}

// Draw on the right arm and the right leg islands of D14's original skin UV.
// The blackwork is in the albedo, so it follows all skinning and expressions.
function tattoos(ctx){
 ctx.save()
 ctx.scale(1024/840,1024/840)
 ctx.globalCompositeOperation='multiply'
 ctx.globalAlpha=.73
 ctx.lineJoin=ctx.lineCap='round'
 function star(x,y,r,turn){
  const pts=Array.from({length:10},(_,i)=>{
   const a=turn+PI*i/5,d=(i%2?.43:1)*r
   return [x+d*cos(a),y+d*sin(a)]
  })
  path(ctx,pts,ink,1,true)
 }
 function leaf(x,y,angle,l,w){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle)
  path(ctx,[[0,0],[.28*l,-w*.74],[.7*l,-w],[l,0],[.5*l,.5*w]],ink,.9)
  path(ctx,[[0,0],[.58*l,w],[.84*l,.53*w],[l,0],[.59*l,.1*w]],ink,1,true)
  ctx.restore()
 }
 function flower(x,y,r){
  ctx.save();ctx.translate(x,y);ctx.scale(r/10,r/10)
  for(let i=0;i<6;i++){
   ctx.rotate(PI/3)
   ctx.beginPath();ctx.moveTo(-2,3)
   ctx.bezierCurveTo(-7,8,-2,11,0,9);ctx.bezierCurveTo(3,10,6,9,2,3)
   ctx.strokeStyle=ink;ctx.lineWidth=1.25;ctx.stroke()
   path(ctx,[[-1.8,3],[0,7],[1.6,3]],ink,1,true)
  }
  ring(ctx,0,0,2.4,1.3,ink);ring(ctx,0,0,.8,1.1,rust)
  ctx.restore()
 }
 path(ctx,[[24,140],[39,146],[52,143],[62,131],[78,127],[95,133]],ink,1.25)
 leaf(37,145,-2.36,17,4.4);leaf(41,145,2.65,19,4.7)
 leaf(52,143,-2.18,19,5.25);leaf(52,144,2.25,18,4.7)
 leaf(69,129,-.65,14,4);leaf(74,128,.94,14,4.7)
 flower(63,147,12)
 star(30,124,5,.25);star(84,150,6.6,-.97);star(94,147,2.4,.05)
 ring(ctx,114,139,8.5,1.6,ink)
 star(114,139,7.8,0)
 for(let i=0;i<18;i++){
  const a=i*PI/9
  path(ctx,[[114+10*cos(a),139+10*sin(a)],[114+13*cos(a),139+13*sin(a)]],ink,.85)
 }
 // Small wing and star, just under the frayed hem.
 for(let i=0;i<4;i++){
  const x=189+i*4
  path(ctx,[[208,573+i*1.6],[x,569+i*2],[x-8+i,561+i*2.7],[x+5,565+i*2],[211,569+2*i]],ink,.5,true)
 }
 star(215,572,6.9,-1.7)
 ctx.restore()
}

// A ridge and the narrower shadowed crease just below it. Distances are
// in bind metres, so the trim and the panels bend together on the bike.
const ridge=(d,w)=>bell(d/w)-.76*bell((d+1.23*w)/(.76*w))
function cotton(x,y,z){
 const u=abs(x),side=Math.sign(x)
 const front=smooth((z+.064)/.162)
 const bias=y+.166*x-.011*sin(20*x+.6)
 const stack=(.012*ridge(bias-1.026,.018)+.014*ridge(bias-1.094,.022))*bell((x+.046)/.21)
 const gather=.009*ridge(y-.31*u-1.107-.014*side,.019)*smooth((u+.014)/.133)
 const tension=.009*ridge(u+.34*(1.281-y)-.137-.007*side,.019)*bell((y-1.31)/.147)
 const back=.008*ridge(y+.21*x-1.126,.028)+.006*sin(61*x+7*y)*bell((y-1.17)/.235)
 return (stack+gather+tension)*front+back*(1-front)+.005*sin(65*x+12*y)*bell((y-1.051)/.165)
}
function tee(x,y,z,p){
 const u=abs(x),side=Math.sign(x)
 const neck=smooth((y-1.465)/.084)*smooth((.17-u)/.078)
 const body=smooth((.255-u)/.09),hem=body*smooth((1.24-y)/.235)
 const waist=smooth((1.388-y)/.354)*body
 const wave=sin(26*x)+.51*sin(47*x+.6)
 const tuck=bell((x+.128)/.098)*smooth((z+.141)/.194)
 const drop=smooth((u-.086)/.222)*smooth((y-1.345)/.078)
 const sleeve=smooth((u-.217)/.112)*smooth((y-1.185)/.078)
 const seam=sleeve*(.003*ridge(u+.37*(y-1.3)-.324,.016)+.004*ridge(y+.43*u-1.51,.021))
 const cloth=body*cotton(x,y,z)
 const flank=side*(cloth*.43+.0022*sin(88*y+6*z+side)*waist)*smooth((u-.092)/.073)
 return p.set(x*(1-.094*neck-.094*waist-.019*drop)+flank+side*sleeve*(seam+.006),
  y+hem*(.009+.021*tuck+.005*wave)-.012*drop-.009*neck+sleeve*(.005-.003*sin(22*z+side)),
  z+cloth*smooth((abs(z-.021)-.014)/.104)*Math.sign(z-.021)
   +seam*Math.sign(z-.018)*smooth(abs(z-.018)/.045)
   -(.092*waist-.055*sleeve+.122*neck)*(z-.03))
}
function crease(x,y,z){
 const u=abs(x),s=Math.sign(x)
 const front=smooth((z+.023)/.124)
 const drag=y-.377*u+.012*s+.006*sin(39*u+s)
 const hip=(.008*ridge(drag-.808,.017)+.006*ridge(drag-.857,.019))*bell((u-.103)/.095)
 const ease=.0068*ridge(y+.287*u-.822-.016*s,.016)*bell((u-.151)/.076)
 const knee=.0042*ridge(y+.129*s*u-.696+.007*sin(38*x),.012)
 const seat=.007*ridge(y-.21*u-.855+.011*s,.021)+.004*ridge(y+.27*u-.819,.019)
 return front*(hip+ease)+(1-front)*seat+knee
}
function jorts(x,y,z,p){
 const u=abs(x),leg=smooth((.956-y)/.197),side=Math.sign(x)
 const edge=smooth((.819-y)/.148)
 const wave=.5*sin(68*x+4*z)+.35*cos(118*z+12*x)+.2*sin(266*x)
 const fold=crease(x,y,z)
 const rise=.024*bell(u/.078)*bell((y-.878)/.113)
 const axis=.126-.052*(y-.66)
 const dx=u-axis,dz=z-.039
 const taper=.012*bell((u-.031)/.042)*smooth(u/.029)-.007*smooth((u-.135)/.08)
 const opening=leg*(taper-(.081-.053*edge)*dx*smooth(u/.04))
 const hip=.043*(1-leg)*smooth((1.036-y)/.122)
 const ripple=(fold+.002*sin(59*u+31*y+side)*bell((y-.791)/.15))*(1-.43*edge)
 return p.set(x*(1-hip)+side*(opening+ripple*dx*3.4*smooth(u/.07)),
  y+rise+edge*(.041+.004*wave+.006*smooth((u-.129)/.091)+.36*(.658-y)+.003*side),
  z+dz*(-.119*leg+.066*edge-.87*hip+ripple*8.6)+.007*bell((u-.05)/.085)*bell((y-.913)/.095)*smooth((z-.018)/.064))
}
// Highlight the worn tops of denim creases and darken folded fabric using
// the same field as the displacement. No light direction is baked in.
function wash(g,shirt){
 const {position:p,color:c}=g.attributes
 if(!c)return
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const f=shirt?cotton(x,y,z)*smooth((.25-abs(x))/.1):crease(x,y,z)
  const v=1+max(-.19,min(.13,f*(shirt?10.3:19)))
  c.setXYZ(i,min(1,c.getX(i)*v),min(1,c.getY(i)*v),min(1,c.getZ(i)*v))
 }
 c.needsUpdate=true
}

// Loose cotton threads belong to the hem itself. Copy its skin weights,
// normals and color so the fragments move with the cuffs in a pedal stroke.
function fray(g){
 const {position:p,uv}=g.attributes
 const rand=random(),ix=Array.from(g.index.array),points=[],source=[]
 function vertex(i,x,y,z){
  points.push(x,y,z);source.push(i)
 }
 for(let i=0;i<p.count;i++){
  if(p.getY(i)>.73||uv.getY(i)*1024<447.8)continue
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=Math.sign(x)
  const a=Math.atan2(x-.128*s,z-.039)
  const dx=sin(a),dz=cos(a),tuft=.5+.5*sin(a*7+s)
  if(rand()>.36+.43*tuft)continue
  const l=.003+.005*rand()+.005*tuft**3
  const w=.00052+.00048*rand(),curl=.0032*(2*rand()-1)
  const root=p.count+source.length
  for(const [t,d] of [[0,-1],[0,1],[.57,-.62],[.57,.62],[1,0]]){
   const r=.0015+t*.0015,b=d*w+t*t*curl
   vertex(i,x+dx*r+dz*b,y+.001-t*l,z+dz*r-dx*b)
  }
  for(const k of [0,1,2,2,1,3,2,3,4])ix.push(root+k)
 }
 if(!source.length)return
 for(const [name,a] of Object.entries(g.attributes)){
  const n=a.itemSize,packed=new T.BufferAttribute(new a.array.constructor((a.count+source.length)*n),n,a.normalized)
  packed.array.set(a.array)
  if(name==='position')packed.array.set(points,p.count*3)
  else for(let j=0;j<source.length;j++)packed.copyAt(a.count+j,a,source[j])
  g.setAttribute(name,packed)
 }
 g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere()
 return source.length/5*3
}
export function dress(actor){
 const old=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,k=mat.name,g=m.geometry
  if(k==='Cera'&&mat.map?.image){
   const skin=mat.map.image
   texture(mat,ctx=>{
    ctx.drawImage(skin,0,0,1024,1024)
    tattoos(ctx)
   },actor.detail>1?1024:2048)
  }
  if(k==='Góra • tee'||k==='888887'){
   if(k==='Góra • tee')wash(g,true)
   shape(g,tee);mat.side=T.DoubleSide
   // The distant meshes replace round cuffs with long chords. Only allow
   // extra room where those chords would otherwise go through the skin.
   if(actor.detail>=2)shape(g,(x,y,z,p)=>{
    const u=abs(x),side=Math.sign(x)
    const arm=actor.detail===3?smooth((u-.223)/.078)*smooth((y-1.22)/.06):0
    const expand=arm*.08*(.76*(u-.198)+.65*(y-1.466))
    const neck=smooth((y-1.455)/.11)*smooth((.146-u)/.053)
    return p.set(x+side*expand*.76+.045*neck*x,y+.65*expand+.008*neck,
     z+arm*(.012+.24*(z-.021))+.045*neck*(z-.03))
   })
   if(k==='Góra • tee'){
    mat.color.set('#ffffff');mat.roughness=.87
    texture(mat,printTee,actor.detail>1?512:1024)
   }else{
    mat.color.set('#e5e3dd');mat.roughness=.95
    mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-1
   }
  }
  if(['Dół • shorts','375263','Szew boczny','Stębnówka'].includes(k)){
   if(k==='Dół • shorts')wash(g,false)
   shape(g,jorts);mat.side=T.DoubleSide
   if(actor.detail>=2)shape(g,(x,y,z,p)=>{
    const edge=smooth((.78-y)/.084)
    return p.set(x+(x-.126*Math.sign(x))*.046*edge,y,z+.077*(z-.034)*edge)
   })
   if(k==='375263'&&actor.detail===0)actor.diagnostics.triangles+=fray(g)||0
   if(k==='Dół • shorts'){
    mat.color.set('#ffffff');mat.roughness=.83
    texture(mat,denim,actor.detail>1?512:1024)
   }else mat.color.set(k==='375263'?'#d7d4be':k==='Szew boczny'?'#536f81':'#c3ab82')
  }
  if(k==='Zarost')old.push(m)
  if(k==='bfbeb8'||k==='b7b7b1'||k==='f2f1e9')old.push(m)
  if(k==='373b3a')old.push(m)
 })
 for(const m of old){
  m.removeFromParent();m.geometry.dispose();m.material.dispose()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
 }
 socks(actor)
}

// Both socks share a rib-knit material and bend gently at the ankle.
function socks(actor){
 const sk=actor.skeleton,level=actor.detail,cols=[44,20,12,8][level]
 const geometry=new T.BufferGeometry(),pos=[],jc=[],jw=[],colors=[],ix=[]
 // y, center x, center z, half width, half depth, foot weight, brightness.
 const rings=[
  [50,204,16,37,38,.78,.85],[80,204,16,39,40,.69,.97],
  [110,203,14,39.7,41,.54,1],[147,202,10,40.5,46,.3,.97],
  [170,201,8,42,49,.16,.99],[174,201,8,43.5,50,.15,1],
  [181,200,7,43,49.5,.1,.94],[207,200,6,44.5,50,.065,.99],
  [225,199,5,45,50,.054,.98],[231,199,5,46,51.2,.049,.89],
  [235,199,5,46.8,51.5,.048,1],[251,198,5,47,51.6,.04,.99],
  [253,198,5,46,50.4,.04,.93],[252,198,5,37,39,.04,.81]
 ]
 const levels=[null,[0,1,2,3,7,9,10,11,13],[0,2,7,11,13],[0,2,11,13]]
 const rows=level?levels[level].map(i=>rings[i]):rings
 for(const s of [-1,1]){
  const side=s===1?'Left':'Right'
  const leg=sk.bones.findIndex(b=>b.name===side+'Leg'),foot=sk.bones.findIndex(b=>b.name===side+'Foot')
  for(let j=0;j<rows.length;j++){
   const [y,x,z,rx,rz,f,c]=rows[j]
   for(let i=0;i<cols;i++){
    const a=TAU*i/cols,k=pos.length/3,fold=bell((y-171)/36)
    const dy=fold*2.7*sin(a*2+s)+1.2*sin(a+.7)
    const w=fold*(.8*cos(3*a)+.5*sin(4*a))+.49*(!level&&i%2===0?1:0)*smooth((y-100)/80)
    pos.push((x*s+(rx+w)*sin(a))*.001,(y+dy)*.001,(z+(rz+w)*cos(a))*.001)
    jc.push(leg,foot,0,0);jw.push(1-f,f,0,0)
    const v=c*(!level&&i%2===0?.97:1)
    colors.push(v,v,v*.985)
    if(j){
     const next=i===cols-1?k+1-cols:k+1
     ix.push(k-cols,next-cols,k,k,next-cols,next)
    }
   }
  }
 }
 for(const [key,a,n] of [['position',pos,3],['color',colors,3],['skinWeight',jw,4]])geometry.setAttribute(key,new T.Float32BufferAttribute(a,n))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(jc,4))
 geometry.setIndex(ix);geometry.computeVertexNormals();geometry.computeBoundingSphere()
 const mat=new T.MeshStandardMaterial({name:'Skarpetki • prążek',color:'#f5f4ed',vertexColors:true,roughness:.92,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(geometry,mat)
 mesh.name='D14_Skarpety';mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false
 mesh.bind(sk,new T.Matrix4())
 actor.rig.add(mesh)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=ix.length/3
}
