import * as T from 'three'
const {abs,sin,cos,min,max,hypot}=Math

// Block-stamp lettering with clipped corners and a hooked ogonek.
const strokes=[
 [-76,13,-63,13,-63,30,-49,13,-33,13,-51,34,-32,56,-48,56,-63,38,-63,56,-76,56],
 [-23,11,15,11,15,21,-10,21,-10,28,12,28,12,37,-10,37,-10,44,16,44,16,54,10,54,6,59,8,61,14,60,15,66,4,68,-2,64,-2,58,1,54,-23,54],
 [37,13,65,13,75,21,75,27,62,27,60,24,44,24,42,26,42,29,66,32,75,39,75,48,66,56,36,56,27,49,27,42,40,42,42,45,59,45,61,43,61,40,36,37,27,30,27,21]
]
function glyph(p,x,y){
 let inside=false
 for(let i=0,k=p.length-2;i<p.length;k=i,i+=2){
  if((p[i+1]>y)!==(p[k+1]>y)&&x<p[i]+(p[k]-p[i])*(y-p[i+1])/(p[k+1]-p[i+1]))inside=!inside
 }
 return inside
}
function stamp(x,y){
 if(y>7){
  const q=x+.076*(y-37)
  if(strokes.some(g=>glyph(g,q,y)))return 2
  return abs(x)>86&&abs(x)<103&&abs(y-34)<2.8?1:0
 }
 const a=x-2,b=y+40
 const r=hypot(a,b)
 if(r>45){
  if((x-44)**2+(y+66)**2<12||(x-51)**2+(y+51)**2<7)return 1
  return 0
 }
 // A bite, two crumbs and a glossy curl of icing.
 if((x-18)**2+(y+79)**2<117||(x-35)**2+(y+67)**2<123||(x-43)**2+(y+51)**2<84)return 0
 if(hypot(a+1,b+1)<12.5)return 0
 if(a<0&&b<0&&r>31&&r<34&&a< -12&&b< -7)return 0
 if((a+16)**2+(b-16)**2<6||(a-13)**2+(b-18)**2<6)return 0
 if(abs(a+3)<11&&abs(b-27+.047*(a+3)**2)<1.9)return 0
 return b>7&&r>38||r<16&&b<0?2:1
}
export function jersey(level,printed){
 const w=(printed?[768,384,192,96]:[256,128,96,64])[level]
 const data=new Uint8Array(w*w*4),base=[237,183,76],navy=[48,64,78],red=[176,36,45],wine=[118,44,38]
 let seed=1209
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w,v=(y+.5)/w,i=4*(y*w+x)
  const a=360*(u-.5),b=360*(v-.5)
  const rib=u<.094&&v<.17
  let c=rib?navy:base
  if(printed&&abs(a)<110&&abs(b)<91){
   const code=stamp(a+.21*sin(.31*b),b+.21*cos(.22*a))
   if(code&&rand()>.014)c=code===1?red:wine
  }
  // The sleeve chart is tall and narrow. Use a softer yarn here so it
  // does not stretch into visible long streaks above the ribbed band.
  const fibre=level>1?0:rib?.061*cos(1164*u):.017*sin(.9*x+1.6*y)
  const grain=(rand()-.5)*.084+fibre+.006*sin(68*v+2*cos(44*u))+.006*cos(96*u-10*v)
  const k=.997+grain*(u<.109&&!rib?.32:1)
  for(let j=0;j<3;j++)data[i+j]=min(255,c[j]*k)
  data[i+3]=255
 }
 const t=new T.DataTexture(data,w,w)
 t.name=printed?'Jonasz • KĘS':'Jonasz • wanilia'
 t.generateMipmaps=true;t.anisotropy=4;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
 return t
}

// Preserve weights on both sides of UV seams. Use a reserved stripe
// at the left of the texture to turn back the collar and both cuffs.
export function chart(g){
 const p=g.attributes.position,ix=g.index.array
 const ids=new Map(),order=[],uv=[],out=[]
 for(let j=0;j<ix.length;j+=3){
  let x=0,y=0,z=0
  for(let k=j;k<j+3;k++){x+=p.getX(ix[k]);y+=p.getY(ix[k]);z+=p.getZ(ix[k])}
  x=abs(x)*1000/3;y*=1000/3;z*=1000/3
  const side=y>1374&&x<139?1:x>193&&y<1320?2:z>67&&x<157&&y<1390?(y<1122?4:3):0
  for(let k=j;k<j+3;k++){
   const i=ix[k],key=i+side*p.count
   if(!ids.has(key)){
    ids.set(key,order.length);order.push(i)
    const X=p.getX(i)*1000,Y=p.getY(i)*1000,Z=p.getZ(i)*1000
    if(side===4)uv.push(.50+X/920,max(.771,min(.988,.883+(1040-Y)/895)))
    else if(side===3)uv.push(max(.109,.5+X/360),.5+(1257-Y)/360)
    else if(side){
     const r=hypot(X,Z-26),y0=1444-37*max(0,(Z-26)/r)**1.55
     const dist=side===1?hypot(r-66,y0-Y):.81*(Y-1171)-.59*(abs(X)-229)
     // Keep the distance axis long. Even a single triangle spanning most
     // of the shoulder should only carry the first 12 mm of ribbing.
     const d=dist-(side===1?12:19)
     uv.push(.046+.000067*X+.000074*Z,.17+.006*(d<35?d:35+89*Math.tanh((d-35)/89)))
    }else uv.push(.52+X/808,.825+(Y-800)/4180)
   }
   out.push(ids.get(key))
  }
 }
 for(const [name,src] of Object.entries(g.attributes)){
  if(name==='uv')continue
  const attr=new T.BufferAttribute(new src.array.constructor(order.length*src.itemSize),src.itemSize,src.normalized)
  order.forEach((v,i)=>attr.copyAt(i,src,v))
  g.setAttribute(name,attr)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(out)
}
