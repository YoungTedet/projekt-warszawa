import {map} from '../A11/textile.mjs'
const {abs,sin,cos,min,max,PI}=Math,tau=2*PI
const palettes=[
 [[57,78,112],[110,141,176],[158,181,202]],
 [[84,91,103],[152,155,122],[220,191,125]],
 [[83,92,126],[140,150,178],[201,202,202]],
 [[135,68,78],[210,125,124],[245,188,153]],
 [[134,108,76],[196,171,110],[242,207,151]]
]
// A seamless 40 cm print. Each painted leaf curves away from its own
// midrib. Opposing pinnae are offset and taper toward the leading tip.
export function bouquet(level,print){
 const n=(print?[1024,512,256,128]:[256,128,64,32])[level]
 const pixels=new Uint8Array(4*n*n)
 let seed=505
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<n*n;i++){
  const p=.947+.068*rnd()
  pixels.set([24*p,31*p,53*p,255],4*i)
 }
 function brush(x,y,a,l,w,bend,tones){
  const c=cos(a),s=sin(a),k=n/400,steps=Math.ceil(l*k*1.6)
  for(let i=0;i<steps;i++){
   const t=i/steps,h=w*(.06+sin(PI*t**.82)**.72)*(.96+.08*sin(41*t))
   const centre=bend*t*t,broad=.55+.28*sin(PI*t)+.18*cos(9*t)
   for(let j=-Math.ceil(h*k);j<=Math.ceil(h*k);j++){
    const u=j/(h*k),b=centre+u*h
    const px=Math.floor((x+c*t*l-s*b)*k+n)%n,py=Math.floor((y+s*t*l+c*b)*k+n)%n
    const index=4*(py*n+px)
    const glint=abs(u)<.10?.94:u<0?.59:.31
    const fade=max(.08,min(1,h*k+1-abs(j)))
    const raw=tones[glint>.8?2:glint>.5?1:0]
    for(let d=0;d<3;d++)pixels[index+d]=min(255,pixels[index+d]*(1-fade)+fade*raw[d]*(broad+.17*(1-abs(u))))
   }
  }
 }
 function palm(x,y,a,size,key){
  const r=palettes[key],c=cos(a),s=sin(a),bend=(rnd()-.5)*size*.38
  brush(x,y,a,size,1.15,bend,r)
  for(const sign of [-1,1])for(let i=0;i<9;i++){
   const t=.1+.083*i+.024*sign
   const x0=x+c*size*t-s*bend*t*t,y0=y+s*size*t+c*bend*t*t
   const angle=a+sign*(1.22-.61*t+.22*rnd())+bend*t*.021
   const len=size*(.35+.086*sin(PI*t)-.18*t*t)*(.77+.35*rnd())
   brush(x0,y0,angle,len,1.8+1.6*rnd(),-sign*len*.29,r)
  }
  brush(x+c*.78*size-s*bend*.62,y+s*.78*size+c*bend*.62,a+bend/size,size*.33,2.4,bend*.13,r)
 }
 function bloom(x,y,angle,size){
  for(let i=0;i<10;i++){
   const a=angle-.89+.2*i
   const l=size*(.78+.22*cos(a-angle))*(.67+.53*rnd())
   brush(x,y,a,l,3.8+rnd()*2,(i-4.5)*1.8,palettes[i%4===0?4:3])
  }
  for(let i=-1;i<=1;i++)brush(x,y,angle+.29*i,size*.58,2.2,i*2.7,palettes[4])
 }
 if(print){
  const cluster=[]
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const x=(i+.28+.46*(j%2)+.32*rnd())*100,y=(j+.4+.26*rnd())*100
   const a=-1.24+(i+j)%3*.72+1.15*(rnd()-.25)
   cluster.push([x,y,a])
   palm(x-12,y+16,a+2.35,55+19*rnd(),0)
   palm(x+11,y-7,a-2.40,58+14*rnd(),(i+j)%2?1:2)
  }
  for(const [x,y,a] of cluster){
   palm(x,y,a-.38,51+19*rnd(),rnd()>.29?2:1)
   if(rnd()>.34)bloom(x-3,y+1,a-1.42,31+rnd()*14)
   else palm(x+11,y,a-1.32,41+14*rnd(),4)
  }
 }
 for(let i=0;i<n*n;i++){
  const k=.95+.10*rnd()+(level<2?.039*sin(1.59*(i%n)+.85*Math.floor(i/n)):0)
  for(let j=0;j<3;j++)pixels[4*i+j]=min(255,pixels[4*i+j]*k)
 }
 return map(pixels,n,print?'Staszek • strelicje':'Staszek • noc')
}
