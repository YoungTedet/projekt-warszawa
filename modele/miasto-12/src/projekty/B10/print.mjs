import * as T from 'three'
const {sin,cos,PI,max,min,round,abs,hypot}=Math
const TAU=2*PI
const rnd=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
// The same little scanline canvas feeds WebGL, headless builds and exports.
// All lettering is drawn from outlines so no installed font is required.
function screen(n,fill){
 const pixels=new Uint8ClampedArray(4*n*n)
 const f=n/1024
 function dot(x,y,c){
  const k=4*(y*n+x)
  pixels[k]=c>>>16;pixels[k+1]=(c>>8)&255;pixels[k+2]=c&255;pixels[k+3]=255
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)dot(x,y,fill)
 function poly(c,coords){
  const p=coords.map(x=>x*f)
  let lo=n,hi=0
  for(let i=1;i<p.length;i+=2){lo=min(lo,p[i]);hi=max(hi,p[i])}
  for(let y=max(0,round(lo));y<min(n,round(hi));y++){
   const cuts=[]
   for(let j=0;j<p.length;j+=2){
    const k=(j+2)%p.length
    if((p[j+1]>y+.5)===(p[k+1]>y+.5))continue
    cuts.push(p[j]+(p[k]-p[j])*(y+.5-p[j+1])/(p[k+1]-p[j+1]))
   }
   cuts.sort((a,b)=>a-b)
   for(let i=0;i<cuts.length;i+=2)for(let x=max(0,round(cuts[i]));x<min(n,round(cuts[i+1]));x++)dot(x,y,c)
  }
 }
 function ellipse(c,x,y,rx,ry=rx){
  const a=[]
  for(let j=0;j<28;j++)a.push(x+rx*cos(TAU*j/28),y+ry*sin(TAU*j/28))
  poly(c,a)
 }
 function line(c,x,y,dx,dy,w,w2=w){
  const s=hypot(dx-x,dy-y)
  if(!s)return
  const p=(dy-y)/s,q=(x-dx)/s
  poly(c,[x+p*w,y+q*w,x-p*w,y-q*w,dx-p*w2,dy-q*w2,dx+p*w2,dy+q*w2])
 }
 function rect(c,x,y,w,h){poly(c,[x,y,x+w,y,x+w,y+h,x,y+h])}
 return {poly,ellipse,line,rect,pixels}
}
function finish(bytes,n,name){
 let map
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d')
  const film=ctx.createImageData(n,n)
  film.data.set(bytes);ctx.putImageData(film,0,0)
  map=new T.CanvasTexture(canvas)
 }else map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n)
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=6
 map.name=name;map.needsUpdate=true
 return map
}
const face={
 Z:[[11,0,93,0,93,20,46,76,93,76,93,100,6,100,6,80,54,23,11,23]],
 A:[[0,100,30,0,72,0,102,100,71,100,66,79,34,79,28,100],[40,58,50,21,60,58]],
 W:[[0,0,26,0,36,64,46,0,73,0,83,64,94,0,120,0,101,100,70,100,59,46,49,100,19,100]],
 S:[[91,31,63,31,63,23,57,19,36,19,30,23,30,32,79,44,92,55,92,86,75,100,20,100,4,87,4,68,31,68,31,77,39,81,59,81,66,76,66,67,18,56,4,44,4,14,20,0,76,0,91,13]],
 E:[[7,0,86,0,86,22,35,22,35,39,80,39,80,60,35,60,35,78,87,78,87,100,7,100]],
 D:[[6,0,70,0,92,19,92,81,70,100,6,100],[36,22,55,22,63,30,63,70,55,78,36,78]],
 O:[[3,17,21,0,79,0,96,17,96,83,79,100,21,100,3,83],[32,29,39,22,60,22,67,29,67,71,60,78,39,78,32,71]],
 I:[[5,0,43,0,43,100,5,100]],
 T:[[0,0,94,0,94,25,62,25,62,100,32,100,32,25,0,25]],
 U:[[6,0,35,0,35,71,42,78,58,78,65,71,65,0,94,0,94,83,76,100,24,100,6,83]],
 ' ':[[0,0,42,0]]
}
function word(draw,text,y,width,height,ink,base){
 const glyphs=[...text].map(c=>face[c==='Ś'?'S':c])
 const widths=glyphs.map(paths=>max(...paths[0].filter((x,i)=>!(i%2)))+9)
 const step=width/widths.reduce((x,k)=>x+k)
 let left=512-width/2
 glyphs.forEach((g,i)=>{
  if(text[i]==='Ś')draw.poly(ink,[left+38*step,y-6,left+58*step,y-20,left+84*step,y-20,left+62*step,y-6])
  g.forEach((path,j)=>draw.poly(j?base:ink,path.map((v,k)=>k%2?y+v*height/100:left+v*step+(50-path[k+1])*.109)))
  left+=widths[i]*step
 })
}
// Bespoke cursive heading, Nad Wisłą, with an extended brush underline.
function script({line,ellipse},ink){
 const strokes=[
  [0,5,10,1,16,5,14,14,3,42],[15,3,22,9,24,37,35,7,42,1,48,2],
  [28,39,36,34,41,23,47,19,54,20,46,34,41,36,39,31,48,20,55,19,49,34,54,36,62,32,69,21,75,20,67,33,61,34,61,27,73,20,79,17,87,4,87,1,82,3,73,22,70,33,74,36,87,29],
  [99,6,109,1,114,4,112,13,105,34,107,39,119,26,130,6,120,36,125,38,144,14,146,3,142,4,141,12,148,19],
  [154,19,146,33,149,37,166,26,173,18,174,31,169,36,161,33,177,30,188,10,194,3,197,6,190,18,184,30,184,36,194,32,201,23,210,19,215,22,204,34,198,34,197,30,205,20,217,18,211,34,218,35,228,29],
  [181,24,194,18],[213,35,207,42,210,46,217,44],[22,45,91,41,158,43,180,48]
 ]
 for(const path of strokes)for(let i=0;i<path.length-2;i+=2){
  const x=260+path[i]*2.22,y=35+path[i+1]*1.7,u=260+path[i+2]*2.22,v=35+path[i+3]*1.7
  const w=v>y+3?5.4:3.1
  line(ink,x,y,u,v,w);ellipse(ink,x,y,w)
 }
 ellipse(ink,611,55,5)
}
export function poster(level){
 const n=[1024,512,256,128][level],rand=rnd(10210)
 const base=0xac312e,ink=0x291e20,cream=0xffead1,gold=0xdba963
 const draw=screen(n,base),{poly,rect,line,ellipse,pixels}=draw
 script(draw,0x431d21)
 const L=86,R=938,top=142,bottom=638
 rect(ink,L,top,R-L,bottom-top)
 // Evening sun and the suspension bridge. Two rows of dancing silhouettes
 // are cut from the same warm spot colours, like a faded concert handbill.
 ellipse(0xc4884b,603,333,158)
 ellipse(0xf3cb8b,603,316,132)
 for(let j=0;j<22;j++)rect(0xca8951,464,289+6*j,278,1+j*.052)
 let x=L
 while(x<R){
  const w=min(R-x,10+rand()*42),h=47+rand()*102
  rect(0x92603e,x,490-h,w,140+h)
  for(let j=0;j<7;j++)rect(gold,x+3,496-h+j*12,max(1,w*.26),3)
  x+=w
 }
 for(const s of [-1,1]){
  const X=363+s*40
  line(ink,X,476,374,207,9,6)
  line(gold,X,474,374,206,5,3)
  for(let j=0;j<9;j++)line(cream,X+s*(38+23*j),446-j*2,374,235+j*11,1.3,1.3)
 }
 line(ink,L,456,R,397,9);line(gold,L,451,R,394,4)
 for(let i=0;i<62;i++){
  const x=104+rand()*815,y=162+rand()*181
  if(hypot(x-600,y-320)<162)continue
  const r=rand()**3*10+1
  line(gold,x-r,y,x+r,y,r*.2);line(cream,x,y-r,x,y+r,r*.16)
 }
 function fan(x,y,r,c,light,s){
  ellipse(c,x,y,r*.86,r)
  ellipse(c,x-r*.6,y-r*.42,r*.45,r*.69)
  const shoulder=y+r*1.63
  poly(c,[x-r*.55,y,x+r*.6,y,x+r*.63,y+r,x+r*1.61,shoulder,x+1.94*r,bottom,x-1.82*r,bottom,x-r*1.58,shoulder,x-.5*r,y+r])
  line(light,x+s*.7*r,y-r*.6,x+s*.35*r,y-r*.9,r*.11)
  line(light,x+s*.62*r,y+r,x+s*1.58*r,shoulder,r*.08,r*.13)
  if(x<205||x>811)return
  const elbow=x+s*r*2.15,fist=elbow+s*r*.68
  line(c,x+s*1.18*r,shoulder,elbow,y-.37*r,r*.46,r*.32)
  line(c,elbow,y-.2*r,fist,y-r*2.4,r*.34,r*.19)
  ellipse(c,fist,y-r*2.6,.29*r,.4*r)
  for(let j=-1;j<3;j++)line(c,fist+j*r*.12,y-r*2.6,fist+r*j*.22,y-r*(3.52-.26*abs(j)),r*.065,r*.038)
 }
 for(let i=0;i<14;i++)fan(133+i*58,429+34*rand(),17+9*rand(),0x553532,gold,i%2?1:-1)
 for(let i=0;i<8;i++)fan(159+i*100,455+74*rand(),26+14*rand(),i%3?gold:cream,0x995431,i%2?-1:1)
 for(let i=0;i<5;i++)fan(191+i*154,558+rand()*31,32+20*rand(),ink,gold,i%2?-1:1)
 for(const x of [L,R-3])rect(0xd0a578,x,top,3,bottom-top)
 for(const y of [top,bottom])rect(gold,L,y,R-L,3)
 line(cream,214,674,414,674,1.7);line(cream,616,674,816,674,1.7)
 for(let j=-2;j<=2;j++){
  const x=514+j*32
  poly(cream,[x-9,674,x,667,x+9,674,x,681])
 }
 for(const [text,y,width] of [['ZAWSZE',704,717],['DO ŚWITU',829,792]]){
  word(draw,text,y+5,width,96,0x661e22,base)
  word(draw,text,y,width,96,cream,base)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=4*(x+y*n),xx=x/n,yy=y/n
  const screen=yy>.139&&yy<.625&&xx>.083&&xx<.918
  const grain=1+(rand()-.5)*(screen?.29:.089)+(level<2?.026*sin(x*PI*.5+y*PI):0)
  const wear=rand()<(.017+.018*sin(79*xx+37*yy))&&!level
  const distress=screen&&sin(221*xx+12*yy+sin(103*yy))>.996
  for(let j=0;j<3;j++){
   const tint=[172,49,46][j]
   const clean=pixels[k+j]
   pixels[k+j]=grain*(clean+(tint-clean)*(wear?.73:distress?.28:0))
  }
 }
 return finish(pixels,n,'Marysia • Zawsze do świtu')
}


export function plaid(level){
 const n=[512,256,128,64][level],rand=rnd(10211)
 const pixels=new Uint8ClampedArray(n*n*4)
 const yarn=u=>{
  const d=abs(u-round(u))
  if(d<.057)return [32,34,44]
  if(d<.07)return [160,115,74]
  if(d<.166)return [44,41,53]
  if(d<.211)return [74,35,43]
  if(abs(d-.263)<.014)return [44,32,41]
  if(abs(d-.372)<.011)return [198,96,63]
  return [169,43,41]
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+y*n)
  const a=yarn(3*x/n+.008*sin(12*PI*y/n)),b=yarn(3*y/n+.009*sin(18*PI*x/n))
  const t=level>1?.5:(x+3*y)%4<2?.31:.69
  const grain=1+.22*(rand()-.5)+.028*cos(55*x/n+8*y/n)
  for(let k=0;k<3;k++)pixels[i+k]=(a[k]*t+b[k]*(1-t))*grain
  pixels[i+3]=255
 }
 const map=finish(pixels,n,'Marysia • flanela')
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}

