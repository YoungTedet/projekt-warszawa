import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {pivot} from '../../sculpt.mjs'
import {drawEmblem} from './emblem.mjs'
import {chestDecal} from './decal.mjs'
const source={id:'C03',label:'Kamil',group:'Miasto',base:'m',key:'m-probacc',age:46,height:182,
 photo:'P03/03',top:'shirt',bottom:'cargo',hair:'none',shade:'#251d18',tc:'#243e62',bc:'#545443',
 extras:'glasses,beard',print:'Bicykl'}

export const settings={
 source:'C03',base:'m',head:'C03',face:'C03',blend:0,seed:303,height:182,age:.56,
 style:'none',hairColor:'#42332f',beard:'none',brow:'low',browWeight:.38,browColor:'#372521',glasses:'none',
 skin:'#f3dece',iris:'#6e583c',stylize:.02,build:.21,shoulders:.34,legs:.04,arms:.16,
 waist:-.12,bodyFat:-.12,definition:.38,fitness:.37,upperMuscle:.31,legMuscle:.15,thighs:-.18,
 width:.19,length:.16,chin:.23,chinDepth:.33,jaw:.64,cheeks:-.25,eyes:-.15,brows:-.28,lids:.32,
 nose:.15,noseTip:.1,bridge:.38,mouth:.16,corners:-.15,lips:-.03,stubble:.68,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'C03-daleko.glb':'C03.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  dress(actor)
  glasses(actor)
  actor.sample(0)
  actor.root.name='C03_Kamil'
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
const {abs,sin,cos,min,max,exp,PI}=Math,tau=PI*2
const sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
const bell=t=>exp(-t*t),ridge=(d,w)=>bell(d/w)-.74*bell((d+1.4*w)/(.76*w))
const color=s=>new T.Color(s)
function fabric(mat,n,draw){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d')
 ctx.scale(n/1024,n/1024)
 draw(ctx)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;tex.name='C03 • '+mat.name
 mat.color.set('#ffffff');mat.map=tex;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>tex.dispose())
}
function mixed(weighted){
 const map=new Map()
 for(const [v,a] of weighted)for(const [id,w] of v.skin)if(w>0)map.set(id,(map.get(id)||0)+a*w)
 const best=[...map].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const sum=best.reduce((n,k)=>n+k[1],0)
 return best.map(([id,w])=>[id,w/sum])
}
function form(actor,name,label){
 const p=[],col=[],ix=[],uv=[],si=[],sw=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 function panel(n,m,fn,tint,map=(u,v)=>[u,v]){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=p.length/3,u=i/n,v=j/m,[x,y,z,skin=[[head,1]]]=fn(u,v)
   p.push(x*.001,y*.001,z*.001)
   for(let h=0;h<4;h++){si.push(skin[h]?.[0]||0);sw.push(skin[h]?.[1]||0)}
   const c=typeof tint==='function'?tint(u,v):tint
   if(typeof c==='number')col.push(c,c,c)
   else col.push(c.r,c.g,c.b)
   uv.push(...map(u,v))
   if(i<n&&j<m){
    const l=k+m+1
    ix.push(k,l,k+1,l,l+1,k+1)
   }
  }
 }
 function finish(opts={}){
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',p,3],['color',col,3],['uv',uv,2],['skinWeight',sw,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const mat=new T.MeshStandardMaterial({name:label,side:T.DoubleSide,roughness:.89,vertexColors:true,...opts})
  const m=new T.SkinnedMesh(g,mat)
  m.name=name;m.frustumCulled=false;m.castShadow=!mat.transparent;m.receiveShadow=true
  m.bind(actor.skeleton,new T.Matrix4())
  actor.rig.add(m)
  actor.diagnostics.draws++
  actor.diagnostics.triangles+=ix.length/3
  return m
 }
 return {panel,finish}
}
function glasses(actor){
 const d=actor.detail,frame=form(actor,'C03_Oprawki','Oprawki • szampańskie złoto')
 const lens=form(actor,'C03_Szkla','Szkła • kryształ')
 const gold=color('#e6bb76'),dark=color('#422d27')
 function wire(points,w,tint,closed=false){
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
  const n=closed?points.length:points.length-1
  const path=line.getSpacedPoints(n),f=line.computeFrenetFrames(n,closed)
  frame.panel(n,[6,4,3,3][d],(u,v)=>{
   const i=Math.round(u*n),r=path[i].clone().addScaledVector(f.normals[i],cos(tau*v)*w).addScaledVector(f.binormals[i],sin(tau*v)*w)
   return r.toArray()
  },tint)
 }
 const q=x=>Math.sign(x)*abs(x)**.72,N=[36,20,14,10][d]
 for(const s of [-1,1]){
  const edge=a=>{
   const y=q(sin(a)),x=34.9+26.2*q(cos(a))*(1+.082*y)+1.4*y
   return [s*x,1617.7+17.7*y+.025*(x-34),166.5-9.2*(x/63)**2+.95*y]
  }
  wire(Array.from({length:N},(_,i)=>edge(i*tau/N)),d>1?1.38:.97,gold,true)
  lens.panel(N,1,(u,v)=>v?edge(u*tau):[s*35,1618,165],1)
  wire([[s*62,1627,157],[s*68,1627,151],[s*74,1627,128],[s*78,1626,92]],1.37,gold)
  wire([[s*77.6,1626,96],[s*80,1626,65],[s*80,1624,41],[s*77,1612,27],[s*75,1599,25]],1.92,dark)
  if(d<2){
   wire([[s*8.6,1618,166.3],[s*11.3,1617,158],[s*12.7,1610,155]],1.24,gold)
   wire([[s*63,1627,157.5],[s*67,1627,152]],2,gold)
  }
 }
 wire([[-10.5,1627,166],[-6,1630,167.3],[0,1631,167.4],[6,1630,167.3],[10.5,1627,166]],1.13,gold)
 wire([[-14,1632,166.9],[0,1634,167],[14,1632,166.9]],.92,gold)
 frame.finish({roughness:.26,metalness:.48})
 lens.finish({color:'#b0bdbe',roughness:.13,transparent:true,opacity:.085,depthWrite:false,forceSinglePass:true})
}
// Sample the deformed cloth in its bind pose. Trims and embroidery inherit
// skin weights from the same three vertices as the cloth they are sewn onto.
function surfaces(g,side=0){
 const {position:p,skinIndex:si,skinWeight:sw}=g.attributes,ix=g.index.array
 const ca=cos(.66),sa=sin(.66)
 const pts=Array.from({length:p.count},(_,i)=>({
  x:(side?p.getZ(i)*ca-p.getX(i)*side*sa:p.getX(i))*1000,y:p.getY(i)*1000,
  z:(side?p.getX(i)*side*ca+p.getZ(i)*sa:p.getZ(i))*1000,
  skin:Array.from({length:4},(_,j)=>[si.getComponent(i,j),sw.getComponent(i,j)])}))
 const tris=[]
 for(let i=0;i<ix.length;i+=3){
  const a=pts[ix[i]],b=pts[ix[i+1]],c=pts[ix[i+2]]
  if(side?max(a.y,b.y,c.y)<540||min(a.y,b.y,c.y)>963||max(a.z,b.z,c.z)<108:
   max(a.z,b.z,c.z)<25||min(a.x,b.x,c.x)>289||max(a.x,b.x,c.x)<-289)continue
  const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,det=dx*ey-dy*ex
  if(abs(det)<.001)continue
  tris.push({a,b,c,dx,dy,ex,ey,det,x0:min(a.x,b.x,c.x),x1:max(a.x,b.x,c.x),y0:min(a.y,b.y,c.y),y1:max(a.y,b.y,c.y)})
 }
 return (x,y,h=0)=>{
  let z=-Infinity,skin=null
  for(const t of tris){
   if(x<t.x0||x>t.x1||y<t.y0||y>t.y1)continue
   const {a,b,c,dx,dy,ex,ey,det}=t
   const u=((x-a.x)*ey-(y-a.y)*ex)/det,v=(dx*(y-a.y)-dy*(x-a.x))/det,w=1-u-v
   if(min(u,v,w)<-.000001)continue
   const d=a.z*w+b.z*u+c.z*v
   if(d<=z)continue
   z=d;skin=mixed([[a,w],[b,u],[c,v]])
  }
  if(!skin){
   let best=Infinity
   for(const a of pts){
    const dist=(x-a.x)**2+(y-a.y)**2
    if(a.z<(side?106:45)||dist>=best)continue
    best=dist;skin=a.skin;z=a.z
   }
  }
  return side?[side*((z+h)*ca-x*sa),y,x*ca+(z+h)*sa,skin]:[x,y,z+h,skin]
 }
}
// Cut two V openings into the actual front. The top and bottom V only
// affect the front panel. Uncut vertices, texture coordinates and skin survive.
function cut(g){
 const {position:p,skinIndex:si,skinWeight:sw}=g.attributes,ix=g.index.array
 const made=[],out=[],all=Array.from({length:p.count},(_,i)=>({i,x:p.getX(i)*1000,y:p.getY(i)*1000,z:p.getZ(i)*1000}))
 function skin(v){return v.skin??=Array.from({length:4},(_,j)=>[si.getComponent(v.i,j),sw.getComponent(v.i,j)])}
 const split=(poly,distance)=>{
  const keep=[]
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],A=distance(a),B=distance(b)
   if(A>=0)keep.push(a)
   if(A*B>=0)continue
   const t=A/(A-B)
   skin(a);skin(b)
   const v={i:p.count+made.length,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,
    skin:mixed([[a,1-t],[b,t]]),a:a.i,b:b.i,t}
   keep.push(v);made.push(v)
  }
  return keep
 }
 const half=v=>max((v.y-1366)*.345,(1023-v.y)*.343)
 for(let i=0;i<ix.length;i+=3){
  const a=all[ix[i]],b=all[ix[i+1]],c=all[ix[i+2]]
  if(a.z+b.z+c.z<116||[1,-1].some(s=>s*a.x>=half(a)&&s*b.x>=half(b)&&s*c.x>=half(c))){
   out.push(a.i,b.i,c.i);continue
  }
  for(const s of [-1,1]){
   let poly=split([a,b,c],v=>s*v.x)
   poly=split(poly,v=>s*v.x-(v.y-1366)*.345)
   poly=split(poly,v=>s*v.x-(1023-v.y)*.343)
   for(let j=2;j<poly.length;j++)out.push(poly[0].i,poly[j-1].i,poly[j].i)
  }
 }
 for(const [k,a] of Object.entries(g.attributes)){
  const attr=new T.BufferAttribute(new a.array.constructor((p.count+made.length)*a.itemSize),a.itemSize,a.normalized)
  attr.array.set(a.array)
  for(const v of made)for(let j=0;j<a.itemSize;j++){
   const val=k==='skinIndex'?v.skin[j]?.[0]||0:k==='skinWeight'?v.skin[j]?.[1]||0:
    attr.getComponent(v.a,j)*(1-v.t)+attr.getComponent(v.b,j)*v.t
   attr.setComponent(v.i,j,val)
  }
  g.setAttribute(k,attr)
 }
 g.setIndex(out)
 return (out.length-ix.length)/3
}
// Dominant-plane UV charts bound stretch to sqrt(3), even across bent
// sleeves, without needing triplanar shaders or additional draw calls.
function metricUV(g){
 const p=g.attributes.position,ix=g.index.array
 const ids=new Int32Array(3*p.count).fill(-1),order=[],uv=[],out=[]
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(let j=0;j<ix.length;j+=3){
  a.fromBufferAttribute(p,ix[j])
  b.fromBufferAttribute(p,ix[j+1]).sub(a)
  c.fromBufferAttribute(p,ix[j+2]).sub(a)
  const n=b.cross(c),ax=abs(n.x),ay=abs(n.y),az=abs(n.z)
  const chart=az>=ax&&az>=ay?0:ax>=ay?1:2
  for(let k=j;k<j+3;k++){
   const i=ix[k],key=i+chart*p.count
   if(ids[key]===-1){
    const u=chart===1?p.getZ(i):p.getX(i)
    const v=chart===2?p.getZ(i):p.getY(i)
    ids[key]=order.length;order.push(i)
    uv.push(.5+u/.49,.5-v/.49)
   }
   out.push(ids[key])
  }
 }
 for(const [name,src] of Object.entries(g.attributes)){
  if(name==='uv')continue
  const attr=new T.BufferAttribute(new src.array.constructor(order.length*src.itemSize),src.itemSize,src.normalized)
  for(let i=0;i<order.length;i++)attr.copyAt(i,src,order[i])
  g.setAttribute(name,attr)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(out)
}
function wash(ctx,denim){
 let s=4891
 const rand=()=>((s=(s*1664525+1013904223)>>>0)/4294967296)
 const tile=document.createElement('canvas')
 tile.width=tile.height=256
 const q=tile.getContext('2d'),im=q.createImageData(256,256),data=im.data
 const base=denim?[44,65,101]:[84,81,62]
 for(let x=0;x<256;x++){
  const stripe=(rand()-.5)*(denim?6:3)
  for(let y=0;y<256;y++){
   const k=4*(y*256+x),weft=denim?(x+y)%4===0:(x+y)%2===0
   const spot=(rand()-.5)*(denim?33:15)+stripe+(weft?1:-.38)*rand()*(denim?47:14)
   for(let c=0;c<3;c++)data[k+c]=base[c]+spot
   data[k+3]=255
  }
 }
 q.putImageData(im,0,0)
 ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,1024,1024)
 // Small-scale, low contrast variations of washed dye.
 for(const n of [77,173,256]){
  const sub=q.createImageData(n,n)
  for(let i=0;i<n*n;i++){
   const g=rand()<.49?0:255
   sub.data.set([g,g,g,rand()*(denim?7:3)],4*i)
  }
  q.putImageData(sub,0,0)
  ctx.drawImage(tile,0,0,n,n,0,0,1024,1024)
 }
}
function tailor(m,d,denim){
 const g=m.geometry,mat=m.material,{position:p,color:c}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,s=Math.sign(x),a=abs(x)
  let X=x,Y=y,Z=z,tone=1
  if(denim){
   const torso=smooth((270-a)/63),lower=smooth((1245-y)/221),hem=smooth((1015-y)/116)
   const front=smooth((z-30)/90),side=smooth((a-45)/146),mid=smooth((y-916)/94)
   const wave=(6.3*ridge(y-1079-.22*a-.0016*a*a+9*s,20)+7.1*ridge(y-985-.48*a+18*s,16)
    +4*ridge(y-1113+.31*a-11*s,14))*side
   const drop=4.5*sin(a*.067+.012*y+s*2.7)+2.5*sin(.123*a-y*.02)
   const wrinkles=wave*mid+drop*lower
   Y+=torso*hem*(51*side**1.5-(d?32:4)+4*sin(.041*x))
   X+=s*torso*lower*side*(3+wrinkles*.49-7*hem)
   Z+=torso*(lower*(-8*front+wrinkles*(front-.39*smooth((20-z)/85)))+bell((y-1315)/78)*front*(4+10*bell((a-99)/72)))
   const r=(a-(d?500:479))*.51-(y-1077)*.48+(z-193)*.716
   const cuff=smooth((a-330)/81)*smooth((r+195)/135)
   const flare=bell((r+69)/40),sleeve=smooth((a-238)/105)*smooth((1238-y)/65)
   const fold=6.2*ridge(r+101+.35*(z-131)+s*6,12)+5.2*ridge(r+149-.28*(z-110),17)
    +5*ridge(r+72-.35*(y-1090),10)+4.2*ridge(r+206-.23*(y-1181)+s*12,18)
   const radial=(.095*flare+.016*fold)*sleeve
   X+=s*((a-(d?500:479)-r*.51)*radial-7*cuff)
   Y+=(y-1077+r*.48)*radial+6*cuff
   Z+=(z-193-r*.716)*radial-10*cuff
   tone=1+.016*wrinkles+.021*fold*sleeve-.18*bell((r+43)/9)*cuff-.15*smooth((y-1340)/111)*front*torso
  }else{
   const thigh=smooth((y-485)/99)*smooth((921-y)/140)
   const center=108+(933-y)*.114+(d?6:0),lat=a-center
   const front=smooth((z-36)/95),rear=smooth((22-z)/67)
   const fold=(7*ridge(y-868+.4*a+6*s,14)+5*ridge(y-824+.32*a-7*s,13)+4*ridge(y-786-.18*a,13))*thigh
    +7*ridge(y-512+.32*lat+14*s,19)+5*ridge(y-453-.49*lat+14*s,17)+4*ridge(y-172+.34*lat+7*s,13)
   const taper=smooth((888-y)/147)
   X+=s*(smooth((lat+52)/125)*(fold*.58-thigh*11)-taper*(.126+.018*thigh)*lat)
   Z+=(front-.45*rear)*(fold-thigh*5+2.6*sin(.08*a+sin(y*.013)))-taper*.12*(z-21)
   tone=1+.017*fold-.21*smooth((y-836)/105)
  }
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  if(c){
   const v=sat((.4+.55*c.getX(i))*tone)
   c.setXYZ(i,v,v,v)
  }
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 mat.side=T.DoubleSide;mat.roughness=denim?.82:.91
 mat.color.set(denim?'#354e73':'#5c5945')
 fabric(mat,[1024,512,256,256][d],ctx=>wash(ctx,denim))
 if(mat.map)mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping
}
// No separate lip cap: vary the pigment and grain of the actual animated
// cheek and jaw. The clipped vertex mask is also used on distant models.
function shadeBeard(skin){
 const {position:p,color:c}=skin.geometry.attributes
 if(!c)return
 for(let i=0;i<p.count;i++){
  const x=abs(p.getX(i))*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  if(y<1482||y>1602||x>84||z<58)continue
  const side=smooth((x-19)/16)*smooth((1544+.72*(x-26)+18*smooth((103-z)/24)-y)/19)
  const chin=smooth((1536-y+6*bell(x/10))/13)
  const soul=bell(x/8)*bell((y-1536)/4.3)
  const lip=smooth((33-x)/8)*smooth((10.4-abs(y-1562+.014*x*x))/7)*smooth((z-130)/10)
  const density=max(.82*chin,.76*side,soul)*smooth((y-1480)/22)*smooth((z-59)/28)
  const grain=.77+.13*sin(3.76*x+y*1.14)+.1*sin(z*5.42-y*2.71)
  const k=max(density*grain,lip*(.77+.22*grain))
  c.setXYZ(i,c.getX(i)*(1-k*.92),c.getY(i)*(1-k*.84),c.getZ(i)*(1-k*.78))
 }
}
function dress(actor){
 const old=[]
 let shirt,pants,skin
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(/^Akcesoria_|^Wykończenie_|^Przeszycia_nogawek/.test(m.name)||m.material.name==='Zarost')old.push(m)
  if(m.material.name==='Cera')skin=m
  if(m.material.name==='Góra • shirt')shirt=m
  if(m.material.name==='Dół • cargo')pants=m
 })
 for(const m of old){
  m.removeFromParent()
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
 tailor(shirt,actor.detail,true);tailor(pants,actor.detail,false)
 const front=surfaces(shirt.geometry)
 actor.diagnostics.triangles+=cut(shirt.geometry)
 detailing(actor,front,pants.geometry,skin,shirt)
 metricUV(shirt.geometry);metricUV(pants.geometry)
 shadeBeard(skin)
}
function edging(ctx,denim){
 wash(ctx,denim)
 // Twin needle lines, abraded piping and occlusion at fold edges.
 const colors=denim?['#152842','#8495b1','#c4c1ae']:['#39362a','#8e8a68','#bdb58d']
 function line(x,w,tone,dash=0){
  ctx.strokeStyle=colors[tone];ctx.lineWidth=w
  ctx.setLineDash(dash?[dash,4]:[])
  ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1024);ctx.stroke()
 }
 for(const s of [-1,1]){
  const edge=s<0?1024:0
  ctx.globalAlpha=.82;line(edge+s*14,28,0)
  ctx.globalAlpha=.68;line(edge+s*36,13,1)
  ctx.globalAlpha=.81;line(edge+s*63,12,0)
  line(edge+s*71,10,2,8)
  ctx.globalAlpha=.45;line(edge+s*90,14,1)
  if(denim){
   // Short uneven, abraded cross threads where the seam rolls over.
   let seed=13579
   const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
   for(let y=2;y<1024;y+=3+rand()*9){
    ctx.globalAlpha=.27+rand()*.45
    ctx.fillStyle=colors[rand()<.53?1:0]
    ctx.fillRect(edge+s*(rand()*28),y,s*(56+rand()*123),rand()*6+.6)
   }
   ctx.globalAlpha=.78;line(edge+s*167,17,0)
   ctx.globalAlpha=.86;line(edge+s*175,13,2,7)
  }
 }
 ctx.globalAlpha=1
}
function badge(actor,shirt){
 const m=chestDecal(actor,shirt,{name:'C03_Bicykl',label:'Haft • bicykl',x:.104,y:1.278,width:.029,height:.029,color:'#941220'})
 if(m)fabric(m.material,actor.detail?128:256,drawEmblem)
}
// Match every boundary vertex of the source neck to the opening. The last
// row shares positions, skin, normals and UVs with the animated skin.
function throat(actor,skin){
 const neck=form(actor,'C03_Dekolt','Szyja • dekolt')
 const g=skin.geometry,ix=g.index.array
 const {position:p,normal,uv,skinIndex:si,skinWeight:sw}=g.attributes
 const border=new Set()
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){
  const a=ix[i+k],b=ix[i+(k+1)%3]
  if(min(p.getY(a),p.getY(b))>1.45||max(p.getY(a),p.getY(b))<1.39)continue
  const key=min(a,b)*p.count+max(a,b)
  if(border.has(key))border.delete(key)
  else border.add(key)
 }
 const edge=[...new Set([...border].flatMap(k=>[Math.floor(k/p.count),k%p.count]))]
  .filter(i=>abs(p.getX(i))<.045&&p.getZ(i)>.062&&p.getY(i)>1.405&&p.getY(i)<1.449)
  .sort((a,b)=>p.getX(a)-p.getX(b))
 if(edge.length<2)return
 const N=edge.length-1,rows=actor.detail>1?3:6
 const at=u=>edge[Math.round(u*N)]
 const spine={skin:[[actor.skeleton.bones.findIndex(b=>b.name==='Spine2'),1]]}
 neck.panel(N,rows,(u,v)=>{
  const i=at(u),t=1-v
  const x=p.getX(i)*1000*(1+t*.3),y=p.getY(i)*1000*v+1350*t
  const z=p.getZ(i)*1000+(48-.004*x*x)*t**1.48
  const bind={skin:Array.from({length:4},(_,j)=>[si.getComponent(i,j),sw.getComponent(i,j)])}
  return [x,y,z,mixed([[bind,v],[spine,t]])]
 },(u,v)=>1-(1-v)*(.49+.12*abs(2*u-1)),(u,v)=>[uv.getX(at(u)),uv.getY(at(u))-.027*(1-v)])
 const added=neck.finish({map:skin.material.map,color:skin.material.color,roughness:.72})
 const ns=added.geometry.attributes.normal
 for(let i=0;i<=N;i++)ns.copyAt(i*(rows+1)+rows,normal,edge[i])
}
function detailing(actor,front,pants,skin,shirt){
 const d=actor.detail,coarse=d>=2
 const fabricEdge=form(actor,'C03_Lamowki','Denim • listwa i kołnierzyk')
 const buttons=form(actor,'C03_Guziki','Guziki • masa perłowa')
 const cargo=form(actor,'C03_Kieszenie','Kieszenie • twill')
 const bone=n=>actor.skeleton.bones.findIndex(b=>b.name===n)
 const button=([x,y,z,skin],r=5.45)=>{
  const n=[16,10,7,5][d]
  buttons.panel(n,coarse?1:3,(u,v)=>{
   const rr=r*(1-v)
   return [x+rr*cos(u*tau),y+rr*sin(u*tau),z+1.7+1.2*sin(PI*v)+.55*v,skin]
  },(u,v)=>color(v===0?'#ab9b78':v<.5?'#fff5dd':'#e6d9bb'))
  if(!d)for(const a of [-1,1])for(const b of [-1,1]){
   buttons.panel(4,1,(u,v)=>[x+1.19*a+v*.78*cos(u*tau),y+1.19*b+v*.78*sin(u*tau),z+3.41,skin],color('#554b3c'))
  }
 }
 throat(actor,skin)
 function tab(s,y,spread=0,u=.5){
  const gap=max(0,(y-1366)*.345,(1023-y)*.343),x=s*(gap-1.6+spread*u)
  return front(x,y,3.8+1.25*sin(PI*u))
 }
 const band=(n,fn,fade=.93,v0=0,v1=1)=>{
  const a=coarse?2:5
  fabricEdge.panel(a,n,fn,(u,v)=>fade*(.75+.32*sin(u*PI)),(u,v)=>[u,v0+(v1-v0)*v])
 }
 // Left side overlaps its opposite. Unfastened tails turn away toward
 // the hips, with a second placket and an undone button by the neck.
 for(const s of [-1,1]){
  band([14,8,4,3][d],(u,v)=>tab(s,893+130*v,27,u),.96,0,.37)
  band([9,5,4,3][d],(u,v)=>tab(s,1357+108*v,26,u),.96,.79,1)
 }
 band([32,19,10,7][d],(u,v)=>front(30*(u-.5),1010+356*v,4+1.25*sin(PI*u)),1)
 for(const y of [1029,1111,1193,1275,1357])button(front(0,y,5.6))
 button(tab(-1,1413,26),4.8)
 // Collar wings roll out from the raised stand. Each tip has a tiny
 // button and a worn line on its turned edge.
 for(const s of [-1,1]){
  const stand=(u,v)=>{
   const a=.39+v*(PI-.39)
   const q=smooth((a-.34)/1.32),back=smooth((a-1.6)/1.33)
   const y=1453+55*q-7*back+18-32*u
   const radius=77+10*u+2.6*sin(PI*u)
   const w=.48+.2*q-.15*back
   return [s*radius*sin(a),y,20+(87-25*back+10*u)*cos(a),[[bone('Neck'),w],[bone('Spine2'),1-w]]]
  }
  fabricEdge.panel([5,3,2,1][d],[18,11,7,5][d],stand,u=>.75+.29*sin(PI*u))
  const point=(u,v)=>{
   const x=s*(33+36*u+(29+16*u)*v-8*u*v)
   const y=1453+38*u-(77-26*u)*v+5*sin(PI*u)*(1-v)
   const a=front(x,y,5.2)
   a[2]=max(a[2],92-abs(x)*.25+8*v)+7*(1-v)+7*sin(v*PI)
   const at=stand(0,.27*u)
   for(let i=0;i<3;i++)a[i]+=(at[i]-a[i])*smooth(1-v*2.35)
   a[3]=mixed([[{skin:a[3]},v],[{skin:at[3]},1-v]])
   return a
  }
  band([8,5,3,2][d],point,1.08)
  button(point(.17,.8),4.32)
  {
   // A folded cuff follows the wrist but is mostly attached to the forearm.
   const limb=s<0?'Right':'Left'
   const hand=limb+'Hand',forearm=limb+'ForeArm'
   const end=pivot(actor.skeleton,hand).multiplyScalar(1000)
   const dir=end.clone().sub(pivot(actor.skeleton,forearm).multiplyScalar(1000)).normalize()
   const a=new T.Vector3(0,1,0).cross(dir).normalize(),b=dir.clone().cross(a)
   const cuff=(u,v)=>{
    const theta=v*tau
    const dist=(d===3?-6-55*u:-10-43*u)+1.3*sin(theta*2)
    const r=(d===3?46:d?42:38)+u*5+2.6*sin(PI*u)**.38+1.5*sin(3*theta+.47)
    const xyz=end.clone().addScaledVector(dir,dist).addScaledVector(a,r*cos(theta)).addScaledVector(b,r*sin(theta)-1.4)
    const t=.28*(1-u)**1.4+.033
    return [...xyz.toArray(),[[bone(hand),t],[bone(forearm),1-t]]]
   }
   fabricEdge.panel([6,3,2,1][d],[20,12,8,7][d],cuff,u=>.75+.51*sin(PI*u)**.48)
   if(d<2){
    fabricEdge.panel(1,d?12:20,(u,v)=>{
     const [x,y,z,skin]=cuff(0,v)
     const centre=end.clone().addScaledVector(dir,-10)
     return [...new T.Vector3(x,y,z).lerp(centre,.23*u).toArray(),skin]
    },.46)
    fabricEdge.panel(2,d?6:14,(u,v)=>{
     const x=88+135*v
     return front(s*x,1460-34*v+8*u-11*v*v,2.5+.7*sin(PI*u))
    },.98,(u,v)=>[u,.51*v])
    fabricEdge.panel(2,d?7:16,(u,v)=>{
     const x=217-33*v+3*sin(PI*v)+11*(u-.5)
     return front(s*x,1419-112*v,2.9+sin(PI*u))
    },1.03,(u,v)=>[u,.53*v])
    if(!d)fabricEdge.panel(2,18,(u,v)=>{
     const x=52+125*v,y=895+68*smooth(v*.94)+4*sin(.041*s*x)
     return front(s*x,y+6*u,3+.6*sin(PI*u))
    },.95,(u,v)=>[u,.37*v])
   }
  }
  const side=surfaces(pants,s)
  // Opening under each hand, measured on the posed cargo shell. Work in a
  // rotated projection to follow the curve around the hip, including the
  // portions not visible from the front. Weight only to the garment.
  const hip=(u,v)=>{
   const z=-102+126*v
   const high=smooth((z+23)/54),low=smooth((-z-74)/40)
   const lip=883+s*5+(d?2:0)+.165*(z+49)+32*high-4*low
   const t=sin(PI*v)**.44
   const q=(u-.66)*(12+6*t)
   const h=2.2+t*(1.9+5.6*bell((u-.56)/.24))+.65*sin(17*v)
   return side(z-q*(.2+.49*high),lip+q,h)
  }
  cargo.panel([8,5,3,2][d],[20,12,8,6][d],hip,(u,v)=>{
   const h=1.04+.21*bell((u-.55)/.2)-.76*smooth((u-.62)/.18)-.21*bell(u/.14)
   return h*(1-.18*bell((v-.055)/.033)-.17*bell((v-.947)/.031))
  },(u,v)=>[u*.176,.64*v+.026])
  if(d<2)for(const edge of [.041,.96]){
   cargo.panel(4,1,(u,v)=>{
    const [x,y,z,skin]=hip(u,edge+.022*(v-.5))
    return [x+s*.91,y,z+.7,skin]
   },(u,v)=>v?.69:1.55,(u,v)=>[.24+.15*u,.25+v*.03])
  }
  for(const flap of [false,true]){
   const n=[14,8,4,3][d]
   cargo.panel(n,flap?max(2,n/2|0):n,(u,v)=>{
    const a=abs(2*u-1),y=(flap?788-(47-10*a*a)*v:779-(163-12*a**5)*v)+7*u+3*s
    const z=-50+119*(u-.5)-.044*(790-y)+2.8*sin(PI*v)
    const bellow=11+4*sin(14*u+.7*v)+5*ridge(u-.5,.085)
    const h=flap?5+18*sin(v*1.67)+.8*sin(PI*u):2+sin(PI*v)**.39*sin(PI*u)**.37*bellow
    return side(z,y,h)
   },(u,v)=>(flap?1.14:1.04)*(.73+.32*sin(PI*u)**.35)*(flap?.88+.28*sin(PI*v):
    1-.34*bell((v-.24)/.052)-.23*bell((u-.4)/.052)+.19*bell((u-.53)/.06)),
    (u,v)=>[u,flap?.71+.29*v:.68*v])
  }
 }
 const edgingMat=fabricEdge.finish({color:'#3b5376'}).material
 fabric(edgingMat,d?512:1024,ctx=>edging(ctx,true))
 buttons.finish({roughness:.36})
 const mat=cargo.finish({color:'#655f47'}).material
 fabric(mat,d?256:512,ctx=>{edging(ctx,false)
  for(const y of [678,753,987]){
   ctx.fillStyle='#383628';ctx.fillRect(0,y,1024,9)
   ctx.fillStyle='#999071';ctx.fillRect(0,y+10,1024,6)
   ctx.fillStyle='#c2b992'
   for(let x=14;x<1010;x+=27)ctx.fillRect(x,y+15,16,2)
  }
  ctx.fillStyle='#302e2366';ctx.fillRect(439,72,29,603)
  ctx.fillStyle='#9b927766';ctx.fillRect(465,72,19,603)
  ctx.fillStyle='#302e2366';ctx.fillRect(605,72,18,603)
  ctx.fillStyle='#43412e'
  for(const x of [173,851]){
   ctx.beginPath();ctx.roundRect(x,878,15,62,7);ctx.fill()
   ctx.fillStyle='#8c8566';ctx.beginPath();ctx.arc(x,914,18,0,tau);ctx.fill()
   ctx.fillStyle='#43412e';ctx.beginPath();ctx.arc(x,914,9,0,tau);ctx.fill()
  }
 })
 badge(actor,shirt)
}
