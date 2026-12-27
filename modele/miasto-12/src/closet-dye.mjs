import {Color,DataTexture,SRGBColorSpace} from 'three'

const {min,max,abs,round,floor}=Math
const byte=x=>max(0,min(255,round(x)))
const tone=(r,g,b)=>.26*r+.61*g+.13*b
const fade=(lo,hi,x)=>{
 const u=min(1,max(0,(x-lo)/(hi-lo)))
 return 1-u*u*(3-2*u)
}
const encoded=x=>byte(255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055))
const linear=Float32Array.from({length:256},(_,i)=>i<11?i/3294.6:((i/255+.055)/1.055)**2.4)
const rgb=c=>[encoded(c.r),encoded(c.g),encoded(c.b)]

// Find a dominant yarn rather than averaging the background, lettering
// and contrasting checks together. Sample enough pixels to include small
// repeats, ignoring cut-outs and any explicitly reserved atlas regions.
function pigment(data,keep){
 const bins=new Uint32Array(4096),n=data.length/4
 const stride=max(1,floor(n/24000))
 let mode=0
 for(let i=0;i<n;i+=stride){
  const k=i*4
  if(data[k+3]<60||keep?.(i))continue
  const key=(data[k]>>4)*256+(data[k+1]>>4)*16+(data[k+2]>>4)
  if(++bins[key]>bins[mode])mode=key
 }
 const x=(mode>>8)*16+8,y=((mode>>4)&15)*16+8,z=(mode&15)*16+8
 let r=0,g=0,b=0,w=0
 for(let i=0;i<n;i+=stride){
  const k=i*4
  if(data[k+3]<60||keep?.(i))continue
  const dist=max(abs(data[k]-x),abs(data[k+1]-y),abs(data[k+2]-z))
  const a=fade(12,42,dist)
  r+=a*data[k];g+=a*data[k+1];b+=a*data[k+2];w+=a
 }
 return w?[r/w,g/w,b/w]:[x,y,z]
}

function recolour(data,base,to,keep){
 const src=tone(...base),dst=tone(...to)
 for(let k=0;k<data.length;k+=4){
  if(!data[k+3]||keep?.(k/4))continue
  const r=data[k],g=data[k+1],b=data[k+2]
  const dr=r-base[0],dg=g-base[1],db=b-base[2],d=tone(dr,dg,db)
  const chroma=max(dr,dg,db)-min(dr,dg,db)
  // Preserve ink, contrast panels and stitches. A very dark fabric can
  // become light because the new dye replaces the ground instead of
  // multiplying an already dark albedo by another dark colour.
  const blend=fade(23,78,chroma)*fade(26,88,abs(d))
  // Avoid black-on-black or ivory-on-ivory lettering. Only a distinct
  // neutral ink whose value would collide with the dye needs a keyline.
  const conflict=abs(src+d-dst)
  const ink=(1-fade(38,72,max(abs(d),.72*chroma)))*fade(42,72,max(r,g,b)-min(r,g,b))
  const dark=dst>181||(dst>=74&&src+d<dst)
  const outline=ink*fade(32,56,conflict)*(dst+(dark?-77:77)-src-d)
  for(let j=0;j<3;j++){
   const lift=d*max(.48,min(1.7,(to[j]+48)/(base[j]+48)))
   const accent=data[k+j]+outline
   const dyed=to[j]+lift+.23*(data[k+j]-base[j]-d)
   data[k+j]=byte(accent+(dyed-accent)*blend)
  }
 }
}

// A glTF map may be an ImageBitmap, a canvas or an engine DataTexture.
// Always use fresh RGBA storage. Texture.clone() would share Source.
function pixels(tex,colour){
 const img=tex?.image
 if(!img?.width||!img.height)return null
 const {width:w,height:h}=img
 let input=img.data
 if(!input&&typeof document!=='undefined'){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  try{ctx.drawImage(img,0,0);input=ctx.getImageData(0,0,w,h).data}
  catch{return null}
  finally{canvas.width=canvas.height=0}
 }
 if(!input||input.BYTES_PER_ELEMENT!==1||input.length!==w*h*4)return null
 const data=new Uint8Array(input)
 const tables=colour.toArray().map(c=>Uint8Array.from(linear,(v,i)=>encoded(c*(tex.colorSpace===SRGBColorSpace?v:i/255))))
 for(let k=0;k<data.length;k+=4){
  data[k]=tables[0][data[k]];data[k+1]=tables[1][data[k+1]];data[k+2]=tables[2][data[k+2]]
 }
 return data
}
function dyedTexture(source,data){
 const {width,height}=source.image
 const tex=new DataTexture(data,width,height)
 tex.name=(source.name||'Tkanina')+' • barwiona'
 tex.userData.closetDye=true
 for(const key of ['wrapS','wrapT','flipY','magFilter','minFilter','anisotropy','rotation',
  'generateMipmaps','channel','matrixAutoUpdate','premultiplyAlpha'])tex[key]=source[key]
 for(const key of ['matrix','repeat','offset','center'])tex[key].copy(source[key])
 tex.colorSpace=SRGBColorSpace;tex.needsUpdate=true
 return tex
}
function useMap(mat,entry){
 ++entry.refs
 mat.map=entry.map;mat.color.set(0xffffff)
 mat.needsUpdate=true
 function release(){
  mat.removeEventListener('dispose',release)
  if(--entry.refs===0)entry.map.dispose()
 }
 mat.addEventListener('dispose',release)
}

function swatch(attr,c){
 const d=new Uint8Array(attr.count*4)
 for(let i=0;i<attr.count;i++){
  const k=4*i
  d[k]=encoded(attr.getX(i)*c.r)
  d[k+1]=encoded(attr.getY(i)*c.g)
  d[k+2]=encoded(attr.getZ(i)*c.b)
  d[k+3]=255
 }
 return d
}
function dyeVertices(m,target,mask){
 const {material:mat,geometry:g}=m,c=g.attributes.color
 const data=swatch(c,mat.color)
 const base=pigment(data,mask)
 recolour(data,base,target,mask)
 for(let i=0;i<c.count;i++){
  const k=i*4
  c.setXYZ(i,linear[data[k]],linear[data[k+1]],linear[data[k+2]])
 }
 mat.color.set(0xffffff);c.needsUpdate=true
}

function dyeFabric(m,item,target,created){
 const {material:mat,geometry:g}=m,c=mat.vertexColors&&g.attributes.color
 const source=mat.map
 const shoes=item.slot==='shoes'
 if(c){
  const dye=pigment(swatch(c,new Color(0xffffff)))
  // Dyed vertices under a nearly neutral weave, such as the suede upper
  // of the green sneakers. Keep the original fibre map and ivory tapes.
  if(!source||max(...dye)-min(...dye)>35||max(...dye)<128){
   const p=g.attributes.position
   const skate=shoes&&['A10','A12','B10'].includes(item.source)&&/^Buty_i_skarpety/.test(m.name)
   const mask=skate?i=>p.getY(i)<(item.source==='A10'?.018:.025):undefined
   dyeVertices(m,target,mask)
   return
  }
 }
 if(!source){mat.color.setRGB(...target.map(k=>linear[k]));return}
 const key=source.uuid+' '+mat.color.getHexString()
 const cached=created.get(key)
 if(cached){useMap(mat,cached);return}
 const data=pixels(source,mat.color)
 if(!data){mat.color.setRGB(...target.map(k=>linear[k]));return}
 const {width:w,height:h}=source.image
 // The street shoe atlas packs the rubber welt along both edges on
 // distant levels, and a stocking island along the last rows.
 const atlas=shoes&&mat.name==='Buty'
 const low=atlas&&w===160&&h===192
 const keep=atlas?i=>(low&&abs(2*((i%w)+.5)/w-1)>=.75)||i>=w*h*.968:undefined
 const ground=pigment(data,keep)
 recolour(data,ground,target,keep)
 const entry={map:dyedTexture(source,data),refs:0}
 created.set(key,entry)
 useMap(mat,entry)
}

// The flip-flop model has a separate indexed island for every stitched
// panel. Both halves follow the same order: sole, instep, optional toes
// and nail beds, plug and the two branches of the strap. No colour
// threshold is needed to tell brown rubber from a dark complexion.
function sandal(m,target,actor){
 const g=m.geometry,c=g.attributes.color,ix=g.index?.array
 if(!c||!ix)return
 const links=Int32Array.from({length:c.count},(_,i)=>i)
 function root(i){
  while(i!==links[i]){links[i]=links[links[i]];i=links[i]}
  return i
 }
 for(let i=0;i<ix.length;i+=3){
  const first=root(ix[i])
  links[root(ix[i+1])]=first;links[root(ix[i+2])]=first
 }
 const groups=new Map()
 for(let i=0;i<c.count;i++){
  const k=root(i)
  if(!groups.has(k))groups.set(k,[])
  groups.get(k).push(i)
 }
 const parts=[...groups.values()],n=parts.length/2
 if(![5,10,15].includes(n))return
 const skin=new Color(actor.recipe.skin).multiply(new Color(actor.recipe.base==='m'?0xc9a798:0xc89377))
 const strap=target&&new Color().setRGB(...target.map(k=>linear[k]))
 for(const start of [0,n]){
  const body=parts[start+1],plug=parts[start+n-3]
  let peak=0
  for(const i of body)peak=max(peak,c.getX(i))
  for(const i of body){
   const f=c.getX(i)/max(.001,peak)
   c.setXYZ(i,skin.r*f,skin.g*f,skin.b*f)
  }
  for(let j=2;j<n-3;j+=n===15?2:1)
   for(const i of parts[start+j])c.setXYZ(i,skin.r,skin.g,skin.b)
  if(!strap)continue
  const base=c.getX(plug[0])+.5*c.getY(plug[0])
  for(let j=n-3;j<n;j++)for(const i of parts[start+j]){
   const f=(c.getX(i)+.5*c.getY(i))/max(base,.001)
   if(f<.61||f>1.3)continue
   c.setXYZ(i,min(1,strap.r*f),min(1,strap.g*f),min(1,strap.b*f))
  }
 }
 c.needsUpdate=true
}

function keepDetail(m,item){
 const name=m.userData.partName||m.name,mat=m.material.name
 // The binding is also the side panel of the crop top. Keeping it
 // black leaves two ragged patches across an otherwise recoloured front.
 if(item.slot==='accessory'||name==='B03_Ramiączka'||name==='C02_Brzeg')return false
 if(/Garderoba$|Haft|Bicykl|Naszyw|Metka|Przypinka|Lampasy|Suwak|_Nit|Zapięcie|Sprzączka|_Szkła|^Lens$|Smuga|Odblask|Pasma|Frędzle/i.test(name))return true
 if(/guzik|suwak|ekspres|zamek|haft|masa perłowa|lamówka|pasmanteria|stębnówka|ramiączka i nadruk|logo/i.test(mat))return true
 if(item.slot==='shoes')return !(/^(Buty|Kozaki)/.test(mat)||/^(MTB_Buty|Kolarstwo_Buty|A09_Kozaki)/.test(name))
 if(item.slot==='outer'&&item.source==='G01'&&/Akcesoria_8|Mankiety/.test(name))return true
 if(item.slot==='top'&&item.source==='A13'&&name==='Akcesoria_1')return true
 return false
}

// Meshes, materials and attributes have been cloned by the wardrobe.
// Base textures are borrowed even when multiple wearers use the same print.
export function dyePiece(meshes,item,color,actor){
 const target=color?rgb(new Color(color)):null
 const created=new Map(),painted=new Set()
 for(const m of meshes){
  if(item.slot==='shoes'&&(m.userData.partName||m.name)==='Japonki'){
   sandal(m,target,actor)
   continue
  }
  if(!target||keepDetail(m,item)||painted.has(m.material))continue
  dyeFabric(m,item,target,created)
  painted.add(m.material)
 }
 return meshes
}
