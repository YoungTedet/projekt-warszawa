import * as T from 'three'

// Hand-drawn athletic capitals on a 16 × 20 grid. Even–odd contours
// retain the counters and let the piping follow each angular corner.
const alphabet={
 B:['0 0 13 0 16 3 16 8 14 10 16 12 16 17 13 20 0 20 0 17 2 17 2 3 0 3','6 4 11 4 12 5 12 7 11 8 6 8','6 12 11 12 12 13 12 15 11 16 6 16'],
 R:['0 0 13 0 16 3 16 10 13 13 12 13 15 17 16 17 16 20 11 20 7 13 6 13 6 17 7 17 7 20 0 20 0 17 2 17 2 3 0 3','6 4 11 4 12 5 12 8 11 9 6 9'],
 U:['0 0 7 0 7 3 6 3 6 15 7 16 9 16 10 15 10 3 9 3 9 0 16 0 16 3 14.5 3 14.5 17 11.5 20 4.5 20 1.5 17 1.5 3 0 3'],
 K:['0 0 7 0 7 3 6 3 6 8.5 10 3 9 3 9 0 16 0 16 3 15 3 10 10 15 17 16 17 16 20 9 20 9 17 10 17 6 11.5 6 17 7 17 7 20 0 20 0 17 2 17 2 3 0 3'],
 M:['0 0 5 0 8 8 11 0 16 0 16 20 12 20 12 8 8 17 4 8 4 20 0 20'],
 I:['0 0 16 0 16 4 11 4 11 16 16 16 16 20 0 20 0 16 5 16 5 4 0 4'],
 E:['0 0 16 0 16 4 5 4 5 8 14 8 14 12 5 12 5 16 16 16 16 20 0 20'],
 J:['3 0 16 0 16 4 14 4 14 17 11 20 3 20 0 17 0 12 5 12 5 15 6 16 8 16 9 15 9 4 3 4'],
 S:['3 0 13 0 16 3 16 6 11 6 11 4 5 4 5 8 13 8 16 11 16 17 13 20 3 20 0 17 0 14 5 14 5 16 11 16 11 12 3 12 0 9 0 3'],
 P:['0 0 13 0 16 3 16 10 13 13 6 13 6 17 8 17 8 20 0 20 0 17 2 17 2 3 0 3','6 4 11 4 12 5 12 8 11 9 6 9'],
 O:['3 0 13 0 16 3 16 17 13 20 3 20 0 17 0 3','5 4 11 4 11 16 5 16'],
 T:['0 0 16 0 16 7 12 7 12 4 10 4 10 16 12 16 12 20 4 20 4 16 6 16 6 4 4 4 4 7 0 7']
}
for(const [id,paths] of Object.entries(alphabet)){
 alphabet[id]=paths.flatMap(str=>{
  const p=str.split(' ').map(Number),edges=[]
  for(let i=0;i<p.length;i+=2){
   const x=p[i],y=p[i+1],dx=p[(i+2)%p.length]-x,dy=p[(i+3)%p.length]-y
   edges.push([x,y,dx,dy,1/(dx*dx+dy*dy)])
  }
  return edges
 })
}
const sat=t=>Math.max(0,Math.min(1,t))
function glyph(ch,x,y){
 let d=99,inside=false
 for(const [a,b,dx,dy,inv] of alphabet[ch]){
  const X=x-a,Y=y-b,u=sat((X*dx+Y*dy)*inv)
  if((Y>0)!==(Y>dy)&&X<dx*Y/dy)inside=!inside
  d=Math.min(d,(X-u*dx)**2+(Y-u*dy)**2)
 }
 return Math.sqrt(d)*(inside?1:-1)
}
function word(text,u,v,arc){
 const k=u*text.length,i=Math.floor(k)
 if(i<0||i>=text.length)return [-4,0]
 const t=arc*(2*u-1),x=8+(k-i-.5)*(arc?19:18)
 const y=v*20-1.6*t*t
 return [glyph(text[i],x,y),i]
}
const navy=[31,43,65],yellow=[244,186,55],cream=[255,248,216],ice=[216,225,222],steel=[80,118,157]
export function pattern(level,kind){
 const hat=kind==='hat',logo=kind==='logo'
 const w=(hat?[1024,512,256,128]:logo?[1024,512,256,128]:[256,128,64,32])[level]
 const h=hat?w/2:w,data=new Uint8Array(4*w*h)
 let seed=762
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w,v=(y+.5)/h,k=4*(y*w+x)
  const rib=hat?Math.cos(2*Math.PI*138*u+.52*Math.sin(2*Math.PI*68*v)):Math.sin((x+y)*Math.PI*.51)
  const marle=Math.sin(49*u+2*Math.cos(21*v))+.8*Math.cos(34*v+Math.sin(42*u))+.45*Math.sin(118*u-41*v)
  let gain=1+.019*marle+rand()*.097+(level>1?0:hat?.063:.028)*rib
  let base=hat?yellow:navy,ink=base,a=0
  if(hat&&u>.32&&u<.68&&v>.25&&v<.87){
   const row=v>.56
   const [d]=word(row?'SPORT':'MIEJSKI',(u-.5)/(row?.297:.314)+.5,(v-(row?.585:.335))/(row?.228:.202),0)
   a=sat(.5+d*(level?1:1.75)+rand()*.26)
   ink=cream
  }
  if(logo&&v>.22&&v<.65){
   const t=(u-.5)/.792+.5
   const [d,id]=word('BRUK',t,(v-.278-.115*(2*t-1)**2)/.217,1)
   const aa=[5,3,1.85,1][level]
   const edge=sat(.5+(d+.63)*aa)
   const fill=sat(.5+(d-.31)*aa)
   const thread=level?0:.082*Math.sin((x-y)*2.1)
   ink=[0,1,2].map(j=>{
    const satin=(id===0||id===3?steel:ice)[j]*(1+thread)
    const outline=ice[j]*(1-.84*sat(.5+(d+.23)*aa))
    return outline*(1-fill)+satin*fill
   })
   a=edge
  }
  for(let j=0;j<3;j++)data[k+j]=Math.min(255,(base[j]*(1-a)+ink[j]*a)*gain+.5)
  data[k+3]=255
 }
 const map=new T.DataTexture(data,w,h)
 map.name='Witek • '+({logo:'BRUK',hat:'Miejski Sport',plain:'Granat'})[kind]
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return map
}
