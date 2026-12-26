import * as T from 'three'
const {abs,floor,sin,cos,min,max,hypot,PI}=Math
const fract=x=>x-floor(x),sq=x=>x*x
function paint(name,size,h,fn){
 const pixels=new Uint8ClampedArray(size*h*4)
 let noise=824
 // These two yarns repeat every 3 rows and 4 columns.
 const weft=[1,cos(.4*Math.sqrt(3)),cos(.4*Math.sqrt(3))],warp=[0,1,0,-1]
 for(let j=0;j<h;j++)for(let i=0;i<size;i++){
  const k=4*(i+j*size),tone=fn((i+.5)/size,(j+.5)/h)
  if(!tone)continue
  noise=(Math.imul(noise,1664525)+1013904223)>>>0
  const grain=.905+.155*noise/4294967296+(i&1?-.044:.044)*weft[j%3]+.028*warp[(i+(j&1))&3]
  for(let c=0;c<3;c++)pixels[k+c]=tone[c]*grain
  pixels[k+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),size,h)
 map.name=name;map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return map
}
function bind(mat,map){
 mat.color.set('#ffffff')
 mat.normalMap=null;mat.map=map;mat.metalness=0;mat.roughness=.92;mat.vertexColors=false
 mat.needsUpdate=true
 mat.addEventListener('dispose',()=>map.dispose())
}
const tau=2*PI
const clip=t=>min(1,max(0,t)),smooth=t=>clip(t)**2*(3-2*clip(t)),bell=t=>Math.exp(-t*t)
const letters={B:[30,17,17,30,17,17,30],U:[17,17,17,17,17,17,14],L:[16,16,16,16,16,16,31],A:[14,17,17,31,17,17,17],M:[17,27,21,21,17,17,17],S:[15,16,16,14,1,1,30],O:[14,17,17,17,17,17,14]}
function type(word,u,v){
 if(u<0||v<0||v>=1||u>=1)return false
 const x=u*(6*word.length-1)
 return (letters[word[floor(x/6)]]?.[floor((1-v)*7)]||0)&(16>>floor(x%6))
}
function cloth(actor,id,top){
 const tee=id==='C09',red=id==='B04',size=[768,512,256,128][actor.detail]
 const height=top?size/2:tee?size*1.5:size
 const tex=paint(id+(top?' • splot elastyczny':' • diagonala'),size,height,(u,v)=>{
  if(top){
   const f=u-.5
   if(tee&&type('SLALOM',(u-.553)/.086,(v-.447)/.04))return [218,78,88]
   if(tee&&hypot((u-.595)/.021,(v-.516)/.012)<1&&abs(u-.595+v-.516)>.003)return [194,55,64]
   const panel=.12*bell((f-.162-.027*cos(v*5))/.005)+.105*bell((v-.045)/.004)
   const light=1+.036*sin(tau*107*u)-panel-(v<.043?.11:0)
   return (red?[255,251,245]:tee?[31,31,47]:[29,26,34]).map(n=>n*light)
  }
  const f=u-.5
  let c=red?[213,56,39]:tee?[57,61,72]:[35,37,42],light=.996
  const waist=tee?.95:.924
  if(v>waist)light+=.065*cos(530*u)-.062-.19*bell((v-waist-.004)/.005)
  if(tee&&hypot((u-.5)/.009,(v-.975)/.008)<1)return [25,23,25]
  if(red){
   const d=abs(f-.183+.10*smooth((v-.52)/.48))
   if(d<.021||abs(d-.028)<.0025)c=[255,207,75]
   if(abs(d-.017)<.0017)light*=.79
  }else if(!tee){
   const x=(u-.621)/.090,y=(v-.172)/.109,r=hypot(x,y)
   if(abs(r-.92)<.042||abs(r-.82)<.022||
      (r<.69&&abs(y+.33*sin(4*x)+.035)<.125)||
      (r<.61&&abs(y+.33*sin(4*x)+.29)<.034))return [191,191,185]
   if(type('BULABUM',(u-.58)/.204,(v-.525-.07*cos(9*(u-.74)))/.077))return [155,154,158]
   if(v>.56&&v<.811&&abs(f-.365)<.049){
     const x=abs(f-.365)
     light+=v>.797||x>.043||v<.578?.50:.12
   }
  }
  const edge=tee?.021:.033,side=f-.253+.026*sq(1-v)
  const stitch=min(abs(side),abs(side-.008),abs(v-edge),abs(v-edge-.012),abs(v-waist))
  light+=.044*sin(136*f+v*5)-.27*bell(side/.005)+.31*bell(stitch/.002)*(.72+.28*sin(490*(v+u)))
  if(tee)light-=.32*bell((f-.064-.024*v)/.013)*smooth(v/.83)*smooth((.95-v)/.035)
  return [c[0]*light,c[1]*light,c[2]*light]
 })
 tex.wrapT=T.ClampToEdgeWrapping
 return tex
}
function repairSeam(g){
 // A longitudinal UV cut runs on the back of each leg.
 const ix=g.index.array,uv=g.attributes.uv,vertices=new Map()
 for(let i=0;i<ix.length;i+=3){
  const u=uv.getX(ix[i]),v=uv.getX(ix[i+1]),w=uv.getX(ix[i+2])
  if(max(u,v,w)-min(u,v,w)<.50)continue
  for(let j=i;j<i+3;j++)if(uv.getX(ix[j])<.5){
   if(!vertices.has(ix[j]))vertices.set(ix[j],uv.count+vertices.size)
   ix[j]=vertices.get(ix[j])
  }
 }
 if(!vertices.size)return
 for(const [name,attr] of Object.entries(g.attributes)){
  const s=attr.itemSize,data=new attr.array.constructor((attr.count+vertices.size)*s)
  data.set(attr.array)
  for(const [i,j] of vertices){
   data.set(data.subarray(i*s,i*s+s),j*s)
   if(name==='uv')data[j*s]++
  }
  g.setAttribute(name,new T.BufferAttribute(data,s,attr.normalized))
 }
}
export function textiles(actor,a){
 const {id,top,bottom,skin}=a,h=a.eye*.001,short=id!=='C09'
 for(const mesh of [skin,top,bottom]){
  const g=mesh.geometry,{position:p,uv,normal:n}=g.attributes
  const leg=mesh===bottom,body=mesh===skin
  let lo=2,hi=0
  for(let i=0;i<p.count;i++){
   lo=min(lo,p.getY(i));hi=max(hi,p.getY(i))
  }
  if(leg)a.band=(hi-.026*h)*1000
  for(let i=0;i<p.count;i++){
   let x=p.getX(i)/h,y=p.getY(i)/h,z=p.getZ(i)/h
   const ax=abs(x),s=x<0?-1:1,bodyRange=1-smooth((ax-.09)/.026)
   let Y=y
   if(body&&id==='B04'&&ax>.264){
    const c=g.attributes.color
    if(c){
     const t=smooth((ax-.269)/.043)
     for(let j=0;j<3;j++){
      const prev=c.getComponent(i,j)
      c.setComponent(i,j,prev+t*(.92-prev)*.79)
     }
    }
   }
   const belly=smooth((y-.58)/.086)*(1-smooth((y-.69)/.094))*bodyRange
   if(!short){
    x*=1+.117*belly+.032*smooth((y-.72)/.058)*smooth((.829-y)/.046)*bodyRange
    z+=.002*belly
   }
   if(leg||ax<.118&&y>.56&&y<.91)Y+=(leg?1:bodyRange)*((short?-.026:-.013)*smooth((y-.564)/.092)*(1-smooth((y-.661)/.05))+(short?.018:.007)*smooth((y-.662)/.05)*(1-smooth((y-.718)/.061)))
   if(leg){
    const t=(y*h-lo)/(hi-lo),dc=.081*smooth((.642-y)/.193),o=.018+.009*bell((y-.33)/.1)
    const phi=Math.atan2(ax-dc,z-o)
    const phase=phi*11+s*(4*t+sin(phi*3+t*12)*.39)
    const ripple=.00185*sin(phase)+.0013*cos(phi*5+5*t+s)
    const f=short?.945*smooth((.50-y)/.184):.35*smooth((.49-y)/.188)
    const radius=.0665+.002*bell((y-.283)/.017)+ripple
    x+=s*((dc+sin(phi)*radius-ax)*f+sin(phi)*ripple*(1-f))
    z+=(o+cos(phi)*(radius+.001)-z)*f+cos(phi)*ripple*(1-f)
    if(!short)z-=.004*bell((abs(phi)-.53)/.071)*smooth((y-.14)/.34)*smooth((.639-y)/.04)
    const center=1-smooth((ax-.013)/.034)
    const shift=.009*center*smooth((t-.404)/.213)*(1-smooth((t-.648)/.22))
    Y-=shift
    if(!short&&actor.detail){
     Y-=.015*smooth((Y-.585)/.064)
     x*=1+.044*smooth((Y-.58)/.055)
    }
    const u=.5+phi/tau
    uv.setXY(i,u,t)
   }else if(!body||ax<.119&&y>.59&&y<.91){
    const front=smooth((z-.012)/.049),lift=smooth((y-.752)/.101)*(1-smooth((y-.855)/.055))
    if(short)Y-=front*lift*(.017+.036*bell(ax/.033))*bodyRange
    if(body){
     if(id==='B04'){
      const covered=smooth((Y-.731)/.017)*smooth((.807-Y)/.028)
      z-=.010*front*covered
      x*=1-.052*covered
     }
     const belly=bell(ax/.006)*bell((y-.681)/.005)*front
     z-=.004*belly
     x*=1-.066*smooth((ax-.043)/.021)*smooth((Y-.725)/.01)*smooth((.787-Y)/.014)
     z-=.004*smooth((ax-.042)/.02)*smooth((Y-.727)/.01)*smooth((.798-Y)/.012)*front
    }else{
     const edge=smooth((y-.78)/.05)
     z+=edge*.004*Math.sign(z-.012)
     Y-=.007*smooth((y-.875)/.027)
     z+=.005*smooth((y-.842)/.035)*front
     if(!short&&actor.detail)Y+=.049*clip((.78-Y)/.114)
     if(id==='B04'){
      // Narrow rib below the bust, preserving the top of the panel and straps.
      const band=clip((.775-Y)/.061)
      Y+=.021*band
      x*=1+.017*bell((Y-.77)/.045)
      z+=front*(.003*band+.006*bell((Y-.767)/.029)+.0014*sin(473*x)*band*smooth((ax-.012)/.021))
     }
     x*=1+.047*bell((y-.748)/.033)
     uv.setXY(i,.5+Math.atan2(x,z-.023)/tau,(Y-.714)/.222)
    }
   }
   p.setXYZ(i,x*h,Y*h,z*h)
  }
  p.needsUpdate=true
  if(!body){
   const old=n.clone()
   g.computeVertexNormals()
   for(let i=0;i<n.count;i++)if(n.getX(i)**2+n.getY(i)**2+n.getZ(i)**2<.001)n.copyAt(i,old,i)
   uv.needsUpdate=true;repairSeam(g)
   bind(mesh.material,cloth(actor,id,!leg))
   mesh.material.side=T.DoubleSide
  }
  g.computeBoundingSphere();g.computeBoundingBox()
 }
}
