import {DataTexture,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter} from 'three'

// One cut of lettering in a 100-unit em. The wider A, W and K keep the
// three lines on the chest optically aligned without using a system font.
const type={
 T:[94,'M0 0 L94 0 94 25 62 25 62 100 32 100 32 25 0 25'],
 R:[101,'M0 0 L60 0 Q98 0 98 34 Q98 56 77 63 L102 100 66 100 46 68 30 68 30 100 0 100 M30 23 L30 46 55 46 Q68 46 68 34 Q68 23 55 23'],
 Z:[96,'M2 0 L96 0 96 20 44 76 96 76 96 100 0 100 0 80 51 24 2 24'],
 E:[89,'M0 0 L89 0 89 23 30 23 30 39 82 39 75 60 30 60 30 77 89 77 89 100 0 100'],
 P:[96,'M0 0 L57 0 Q96 0 96 36 Q96 72 56 72 L30 72 30 100 0 100 M30 23 L30 49 51 49 Q66 49 66 36 Q66 23 51 23'],
 A:[114,'M0 100 L39 0 75 0 114 100 81 100 75 83 38 83 32 100 M45 62 L68 62 56 27'],
 K:[105,'M0 0 L30 0 30 41 66 0 104 0 64 43 106 100 68 100 43 64 30 77 30 100 0 100'],
 C:[103,'M103 39 L72 39 Q68 24 53 24 Q31 24 31 50 Q31 76 53 76 Q68 76 72 61 L103 61 Q98 101 52 101 Q0 101 0 50 Q0 -1 52 -1 Q98 -1 103 39'],
 W:[145,'M0 0 L32 0 46 60 61 0 85 0 100 60 114 0 145 0 117 100 87 100 73 47 58 100 28 100']
}

// Flatten quadratic arcs once. The same outlines work on canvas and in
// the offline DataTexture rasterizer used for the underside of the deck.
function contours(path){
 const tokens=path.match(/[MLQ]|-?\d+/g)
 let op,ring
 const rings=[]
 for(let i=0;i<tokens.length;){
  if(/[MLQ]/.test(tokens[i]))op=tokens[i++]
  const x=+tokens[i++],y=+tokens[i++]
  if(op==='M'){ring=[];rings.push(ring);op='L'}
  if(op==='Q'){
   const [u,v]=ring.at(-1),a=+tokens[i++],b=+tokens[i++]
   for(let j=1;j<=12;j++){
    const t=j/12,s=1-t
    ring.push([s*s*u+2*s*t*x+t*t*a,s*s*v+2*s*t*y+t*t*b])
   }
  }else ring.push([x,y])
 }
 return rings
}
for(const glyph of Object.values(type))glyph[1]=contours(glyph[1])
function word(text,x,y,w,h,space=7){
 const scale=w/([...text].reduce((n,c)=>n+type[c][0],0)+(text.length-1)*space)
 const faces=[]
 for(const c of text){
  const [size,rings]=type[c]
  faces.push(rings.map(ring=>ring.map(([a,b])=>[x+a*scale,y+b*h/100])))
  x+=(size+space)*scale
 }
 return faces
}
const bar=(x,y,w,h)=>[[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]]
const chest=[
 bar(24,22,976,88),
 ...word('TRZE',24,129,976,240,4),
 ...word('P',24,386,315,249),
 ...word('A',301,386,367,249),
 ...word('K',680,386,316,249),
 ...word('CREW',24,651,976,242,4),
 bar(24,912,976,90)
]
function ink(ctx,atlas){
 ctx.save()
 for(const [color,y0] of [['#8a241e',5],['#fff5eb',0]]){
  ctx.fillStyle=color
  ctx.beginPath()
  for(const face of chest)for(const ring of face){
   for(let j=0;j<ring.length;j++){
    const [x,y]=ring[j],[a,b]=ring[(j+1)%ring.length]
    // Straight edges on the printed panel need intermediate UV samples
    // wherever the chest curves or the triangle density changes.
    const n=atlas?Math.ceil(Math.hypot(a-x,b-y)/9):1
    for(let i=0;i<n;i++){
     const u=x+(a-x)*i/n,v=y+(b-y)*i/n+y0
     const [px,py]=atlas?atlas(u,v):[u,v]
     if(i||j)ctx.lineTo(px,py)
     else ctx.moveTo(px,py)
    }
   }
   ctx.closePath()
  }
  ctx.fill('evenodd')
 }
 ctx.restore()
}
export function drawFront(ctx){
 ink(ctx)
}

// Place the print in millimetres on the finished sweatshirt. The front UV
// island tapers across the clavicle. Projecting each contour backwards into
// its own triangles preserves the rectangular artwork at every mesh detail.
function placement(g){
 const rows=new Map()
 if(g){
  const {position:p,uv}=g.attributes,ix=g.index.array
  const vertices=Array.from({length:p.count},(_,i)=>({
   x:1000*p.getX(i),y:1000*p.getY(i),z:1000*p.getZ(i),
   u:1024*uv.getX(i),v:1024*uv.getY(i)
  }))
  for(let i=0;i<ix.length;i+=3){
   const a=vertices[ix[i]],b=vertices[ix[i+1]],c=vertices[ix[i+2]]
   if(Math.max(a.z,b.z,c.z)<82)continue
   const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x)
   if(x1< -135||x0>135)continue
   const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y
   const d=dx*ey-dy*ex
   if(Math.abs(d)<1e-8)continue
   const lo=Math.floor(Math.min(a.y,b.y,c.y)/8),hi=Math.floor(Math.max(a.y,b.y,c.y)/8)
   const tri={a,b,c,x0,x1,dx,dy,ex,ey,d}
   for(let j=lo;j<=hi;j++){
    if(!rows.has(j))rows.set(j,[])
    rows.get(j).push(tri)
   }
  }
 }
 return (s,t)=>{
  const x=(s-512)*.26,y=1267-t*.215
  let front=60,result
  for(const {a,b,c,x0,x1,dx,dy,ex,ey,d} of rows.get(Math.floor(y/8))||[]){
   if(x<x0||x>x1)continue
   const u=((x-a.x)*ey-(y-a.y)*ex)/d,v=((y-a.y)*dx-(x-a.x)*dy)/d
   if(u< -1e-5||v< -1e-5||u+v>1.00001)continue
   const z=a.z+u*(b.z-a.z)+v*(c.z-a.z)
   if(z<=front)continue
   front=z
   result=[a.u+u*(b.u-a.u)+v*(c.u-a.u),a.v+u*(b.v-a.v)+v*(c.v-a.v)]
  }
  if(result)return result
  const v=262+t*.242
  return [512+x*(1.053+.26*Math.exp(-Math.max(0,v-264)/40)),v]
 }
}

// Two staggered columns of interlocking loops, plus uneven yarn thickness.
// One small seamless tile covers the sleeves, chest and water-based ink.
function cotton(ctx){
 const tile=document.createElement('canvas')
 tile.width=tile.height=192
 const c=tile.getContext('2d')
 const img=c.createImageData(192,192),pixels=img.data
 let state=1047
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)-.5
 for(let y=0;y<192;y++){
  const course=rand()*.015
  for(let x=0;x<192;x++){
   const loop=Math.abs(x%6-3)/3
   const v=(y+loop*2.35+rand()*.43)*Math.PI/4
   const w=.033*Math.sin(v)+.02*Math.cos(v*2)+course+.067*rand()
   const i=(192*y+x)*4
   pixels[i]=w>0?255:46
   pixels[i+1]=w>0?220:22
   pixels[i+2]=w>0?196:20
   pixels[i+3]=Math.round(255*Math.abs(w))
  }
 }
 c.putImageData(img,0,0)
 ctx.save()
 ctx.scale(.56,.56)
 ctx.fillStyle=ctx.createPattern(tile,'repeat')
 ctx.fillRect(0,0,1830,1830)
 ctx.restore()
}
export function drawSweatshirt(ctx,g){
 ctx.save()
 ctx.fillStyle='#b23129';ctx.fillRect(0,0,1024,1024)
 for(let x=0;x<1024;x++){
  const v=75+66*(.5+.5*Math.cos((x-512)*Math.PI/512))**1.95
  ctx.fillStyle=x%4<2?'#98261f':'#a32e25'
  ctx.fillRect(x,0,1.2,v+17)
  ctx.fillRect(x,699,1.2,36)
  ctx.fillStyle='#e872574e';ctx.fillRect(x,v+16,1.2,1.8)
  ctx.fillStyle='#621c196e';ctx.fillRect(x,v+18,1.2,1.3)
 }
 ink(ctx,placement(g))
 if(typeof document!=='undefined')cotton(ctx)
 ctx.restore()
}
// A continuous embroidered pen line, drawn for a 65 by 15 mm patch.
export function drawCap(ctx){
 ctx.save()
 ctx.scale(1,1024/236)
 ctx.lineJoin=ctx.lineCap='round'
 const signature=()=>{
  ctx.beginPath()
  ctx.moveTo(39,70)
  ctx.bezierCurveTo(120,29,258,37,342,17)
  ctx.moveTo(205,37)
  ctx.quadraticCurveTo(127,136,104,197)
  ctx.moveTo(150,160)
  ctx.quadraticCurveTo(208,136,253,86)
  ctx.lineTo(211,162)
  ctx.quadraticCurveTo(268,76,314,83)
  ctx.lineTo(297,114)
  ctx.lineTo(412,78)
  ctx.lineTo(323,161)
  ctx.quadraticCurveTo(417,122,410,158)
  ctx.quadraticCurveTo(406,199,342,207)
  ctx.quadraticCurveTo(368,164,481,130)
  ctx.bezierCurveTo(562,99,494,51,449,124)
  ctx.quadraticCurveTo(413,191,553,122)
  ctx.lineTo(587,74)
  ctx.lineTo(519,219)
  ctx.quadraticCurveTo(601,51,637,91)
  ctx.bezierCurveTo(674,136,558,177,580,139)
  ctx.quadraticCurveTo(596,121,665,132)
  ctx.moveTo(763,87)
  ctx.bezierCurveTo(686,67,619,207,723,136)
  ctx.lineTo(770,87)
  ctx.quadraticCurveTo(699,218,821,116)
  ctx.lineTo(894,19)
  ctx.lineTo(802,162)
  ctx.lineTo(957,66)
  ctx.moveTo(861,126)
  ctx.quadraticCurveTo(911,179,987,127)
  ctx.moveTo(605,202)
  ctx.quadraticCurveTo(741,177,932,183)
  ctx.stroke()
 }
 ctx.save();ctx.translate(3,5);ctx.strokeStyle='#10152e';ctx.lineWidth=19;signature();ctx.restore()
 ctx.strokeStyle='#ffefd6';ctx.lineWidth=17;signature()
 ctx.restore()
}

// Scan rows in design coordinates and store row zero at the bottom of the
// board, as required by the mesh UV convention. No font or DOM dependency.
export function deckMap(level=0){
 if(level>=3)return null
 const w=[2048,1024,512][level]??2048,h=w/4,s=4096/w
 const data=new Uint8Array(w*h*4)
 const red=[186,46,36],ink=[24,37,65],ivory=[255,240,214],gold=[245,157,87]
 const paint=(face,color,dx=0,dy=0)=>{
  const edges=[]
  for(const ring of face){
   const pts=ring.map(([x,y])=>[(x+(512-y)*.17+dx)/s,(y+dy)/s])
   for(let j=0;j<pts.length;j++){
    const a=pts[j],b=pts[(j+1)%pts.length]
    if(a[1]!==b[1])edges.push([a,b])
   }
  }
  const hits=[]
  for(let y=0;y<h;y++){
   hits.length=0
   for(const [[a,b],[c,d]] of edges){
    if((b>y+.5)===(d>y+.5))continue
    hits.push(a+(c-a)*(y+.5-b)/(d-b))
   }
   hits.sort((a,b)=>a-b)
   for(let k=0;k<hits.length;k+=2){
    const l=Math.max(0,Math.round(hits[k])),r=Math.min(w,Math.round(hits[k+1]))
    let p=((h-y-1)*w+l)*4
    for(let i=l;i<r;i++){data[p++]=color[0];data[p++]=color[1];data[p++]=color[2];data[p++]=255}
   }
  }
 }
 paint(bar(-128,0,4352,1024),red)
 for(const y of [64,948])paint(bar(-128,y,4352,12),gold)
 for(const [x,dir] of [[225,1],[3871,-1]]){
  paint(bar(x-600*dir,0,610*dir,1024),ink)
  for(const j of [0,1,2])paint(bar(x+dir*(35+66*j),0,dir*(42-8*j),1024),ivory)
  paint(bar(x+dir*235,0,12*dir,1024),gold)
 }
 const title=[...word('TRZEPAK',605,223,2886,578,6),
  bar(605,122,2594,59),bar(3233,122,88,59),bar(3355,122,136,59),
  bar(605,843,136,59),bar(775,843,88,59),bar(897,843,2594,59)]
 for(const face of title)paint(face,ink,40,31)
 for(const face of title)paint(face,ivory)
 let seed=12771
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<h;y++){
  const grain=3*(random()-.5)
  for(let x=0;x<w;x++){
   const k=4*(y*w+x)
   const shift=grain+10*(random()-.5)-20*Math.pow(2*y/h-1,8)
   for(let c=k;c<k+3;c++)data[c]=Math.max(0,Math.min(255,Math.round(data[c]+shift)))
  }
 }
 const map=new DataTexture(data,w,h)
 map.name='Trzepak • sitodruk pod deską'
 map.colorSpace=SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter
 map.anisotropy=4;map.needsUpdate=true
 return map
}
