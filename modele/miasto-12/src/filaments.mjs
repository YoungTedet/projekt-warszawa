import * as T from 'three'

// Dwa niezależne układy włosków. Półprzezroczyste końce i miękki podkład
// zostają w tej samej teksturze po wyeksportowaniu postaci do GLB.
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
let data,texture,users=0
function draw(){
 const w=384,h=96
 const rgba=new Uint8Array(w*h*8)
 let seed=4147
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let side=0;side<2;side++){
  const alpha=new Float32Array(w*h),colour=new Float32Array(w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w,v=(y/h-.5)*2
   alpha[y*w+x]=.74*smooth((u-.027)/.23)*smooth((.995-u)/.15)*smooth((.73-Math.abs(v+.025))/.38)
   colour[y*w+x]=.84
  }
  for(let i=0;i<395;i++){
   const t=.015+.95*rand(),root=Math.pow(rand(),1.42),lift=1-smooth(t/.35)
   const start=(root-.5)*(.92+.34*rand())-lift*.20
   const end=start*.51+.20+.42*lift+.37*(rand()-.5)
   const len=.033+(.09+.08*rand())*(1-.79*lift)
   const width=.48+rand()*.78,shade=.42+.52*rand()
   const gain=(.43+rand()*.5)*(.43+.57*smooth(t/.17))
   const steps=Math.ceil(w*len+Math.abs(end-start)*h)
   for(let j=0;j<=steps;j++){
    const u=j/steps,v=1-u
    const px=w*(t+len*(.58*u+.42*u*u))
    const py=h*(.5+.5*(v*start+u*end+.43*u*v))
    const r=width*(1-.68*u)
    for(let y=Math.floor(py)-1;y<=py+1;y++)for(let x=Math.floor(px)-1;x<=px+1;x++){
     if(x<0||y<0||x>=w||y>=h)continue
     const a=.48*gain*clamp(r+.5-Math.hypot(x-px,y-py))*(1-u*u)
     const k=y*w+x
     alpha[k]+=(1-alpha[k])*a
     colour[k]+=(shade-colour[k])*a
    }
   }
  }
  for(let k=0;k<w*h;k++){
   const p=(side*w*h+k)*4
   rgba[p]=rgba[p+1]=rgba[p+2]=Math.round(255*colour[k])
   const u=k%w/w
   rgba[p+3]=Math.round(254*alpha[k]*smooth(u/.04)*smooth((1-u)/.067))
  }
 }
 return rgba
}
export function browMaterial(r){
 if(!texture){
  data??=draw()
  texture=new T.DataTexture(data,384,192)
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true;texture.needsUpdate=true
  texture.name='Brow_Fibres'
 }
 users++
 const tint=new T.Color(r.browColor)
 const gray=Math.max(tint.r,tint.g,tint.b)-Math.min(tint.r,tint.g,tint.b)<.08
 tint.multiplyScalar(gray?.57:.47).lerp(new T.Color('#291c18'),.24)
 const mat=new T.MeshStandardMaterial({name:'Brwi',vertexColors:true,map:texture,roughness:.96,
   color:tint,transparent:true,opacity:.945+.055*Math.max(0,r.browDensity)+.37*Math.min(0,r.browDensity),
   alphaTest:.022,depthWrite:false,side:T.FrontSide})
 mat.addEventListener('dispose',()=>{if(--users===0){texture.dispose();texture=null}})
 return mat
}
