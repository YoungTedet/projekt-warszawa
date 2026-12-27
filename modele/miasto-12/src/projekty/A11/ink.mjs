import {map} from './textile.mjs'
const {abs,min,max,sin,cos,hypot}=Math

// Coordinates are in millimetres on the pattern, with the origin at
// print centre. The artwork also works during a Node-only GLB export.
export function ink(level,printed,label,span,palette,draw){
 const n=(printed?[1024,512,256,128]:[256,128,64,32])[level]
 const pixels=new Uint8Array(4*n*n),mask=new Uint8Array(n*n)
 const fx=n/span[0],fy=n/span[1]
 function line(points,width,c=1){
  for(let i=2;i<points.length;i+=2){
   const X=points[i-2],Y=points[i-1],dx=points[i]-X,dy=points[i+1]-Y
   const x0=max(0,Math.floor((X+min(dx,0)-width)*fx+n/2))
   const x1=min(n,Math.ceil((X+max(dx,0)+width)*fx+n/2))
   const y0=max(0,Math.floor((Y+min(dy,0)-width)*fy+n/2))
   const y1=min(n,Math.ceil((Y+max(dy,0)+width)*fy+n/2))
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const u=(x+.5-n/2)/fx-X,v=(y+.5-n/2)/fy-Y
    const t=max(0,min(1,(u*dx+v*dy)/(dx*dx+dy*dy||1)))
    if((u-t*dx)**2+(v-t*dy)**2<=.25*width*width)mask[y*n+x]=c
   }
  }
 }
 function paint(x0,y0,x1,y1,fn){
  const first=max(0,Math.floor(y0*fy+n/2)),last=min(n,Math.ceil(y1*fy+n/2))
  for(let y=first;y<last;y++)for(let x=max(0,Math.floor(x0*fx+n/2));x<min(n,x1*fx+n/2);x++)
   mask[n*y+x]=fn((x+.5-n/2)/fx,(y+.5-n/2)/fy)
 }
 if(printed)draw(line,paint)
 let seed=8504
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,u=x/n,v=y/n
  const patina=.026*sin(27*u+cos(14*v))+.018*cos(72*v+1.7*sin(51*u))
  const skip=mask[i]&&rand()<.012
  const tone=palette[skip?0:mask[i]]
  const k=.95+rand()*.10+patina+(level>1?0:.029*sin(.92*x+1.56*y))
  for(let j=0;j<3;j++)pixels[i*4+j]=min(255,tone[j]*k)
  pixels[i*4+3]=255
 }
 return map(pixels,n,label)
}
const caps={
 G:[[15,4,12,1,5,1,1,5,1,15,5,19,14,19,15,17,15,11,9,11]],
 R:[[1,19,1,1,12,1,15,4,15,9,12,11,2,11],[8,11,15,19]],
 I:[[2,1,2,19]],
 N:[[1,19,1,1,15,19,15,1]],
 D:[[1,19,1,1,10,1,15,6,15,14,10,19,1,19]],
 U:[[1,1,1,15,5,19,11,19,15,15,15,1]],
 Ś:[[15,2,5,1,1,4,1,8,4,10,12,10,15,12,15,16,12,19,1,18],[7,-3,11,-7]]
}
function draw(line,paint){
 const glyphs=[]
 let offset=-136
 for(const glyph of 'GRINDUŚ'){
  for(const path of caps[glyph])glyphs.push(path.map((v,i)=>i%2===0?
   offset+2.25*v+.46*(10-path[i+1]):2.06*v-39))
  offset+=glyph==='I'?16:42.5
 }
 for(const path of glyphs)line(path,5.75,1)
 // A wave becoming a board rail above two rows of checkerboard.
 const row=(x,k)=>13+k+4.4*sin(.024*x-.37)+2*sin(.053*x+.4)
 paint(-136,1,135,49,(x,y)=>{
  const v=y-row(x,0),t=abs(x)/137
  if(v>=0&&v<5.4)return 2
  if(v>=7&&v<10)return 1
  if(v>=12&&v<23&&t<.96&&((Math.floor((x+120)/5.5)+Math.floor((v-12)/5.5))&1))return 2
  return 0
 })
 line([-136,6,-110,4,-95,7],2.3,1)
 line([109,48,124,48],2.2,1)
}
export function grind(level,print){
 return ink(level,print,print?'Irek • GRINDUŚ':'Irek • atrament',[515,622],
  [[34,52,77],[226,221,202],[192,158,115]],draw)
}
