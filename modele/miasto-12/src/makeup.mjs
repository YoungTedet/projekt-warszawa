import {Color,Float32BufferAttribute,DataTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'

const {abs,min,max,exp}=Math
const clamp=x=>x>0?min(1,x):0
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const bell=(x,y)=>exp(-x*x-y*y)
const blend=(a,b,w)=>a+(b-a)*w
const settings=['lipTint','gloss','shadow','blush','liner','mascara','highlight','contour','freckles','foundation']

// The three heads (including the decimated meshes) share a facial UV island.
// Millitexture coordinates: v runs across the face, u down towards the chin.
// Paint the two lip surfaces continuously through the inner roll at the seam.
// The actual 'Usta' material lines the mouth cavity and must remain dark.
const mid=516.8
function vermilion(x,y){
 if(x>=26||y<890||y>927)return 0
 const t=x/25
 const bow=895.8-2.12*bell((x-5.3)/3.7,0)+11.6*t*t
 const lower=924.6-12.5*t*t
 return smooth((y-bow+1.6)/3.1)*smooth((lower-y+1.6)/3.2)*smooth((26-x)/3.6)
}

// Upper edge of the eye aperture. Fade out at the tear duct, taper the
// outer flick and keep it separate from the crease on the graphic variant.
function lashLine(x){
 const t=(x-35)*.074
 return 834.58+2.55*t*t+1.14*t
}
function stroke(x,y,style,feather){
 if(x<21||x>60||y<819||y>843)return 0
 const graphic=style==='graphic',tight=style==='tight',kitten=style==='kitten'
 const start=smooth((x-22)/7),width=(tight?.9:kitten?1.27:graphic?2.45:1.75)*(.56+.58*smooth((x-25)/15))
 const edge=lashLine(x)
 let mask=start*smooth((44-x)/3)*smooth((width+feather-abs(y-edge+.19))/feather)
 if(!tight&&x>37){
  const t=(x-38)/(graphic?20:kitten?11:16)
  const line=836.2-t*(graphic?11:kitten?4.7:7.8)
  const h=(graphic?3.9:kitten?1.5:2.55)*(1-t)
  const wing=smooth((x-37)/5)*smooth((1-t)*5)*smooth((h+feather-abs(y-line))/feather)
  mask=max(mask,wing)
 }
 if(graphic){
  const arc=824.6+.018*(x-39)**2
  mask=max(mask,.87*smooth((x-28)/6)*smooth((55-x)/6)*smooth((1+feather-abs(y-arc))/feather))
 }
 return mask
}

// Small ORM patch in the same UV chart, transported by the skin's original
// morph targets. Linear data, no baked reflections. White border for all
// off-face vertices, including body meshes sharing the material. The blue
// channel stays white so the base material's metalness is unchanged.
const maps=new Map()
function detailMap(mat,r,p,detail){
 // Imported skins already have a roughness atlas. The lips' detail layer
 // accepts an ORM texture, while the base keeps the original response.
 const occlusion=!mat.aoMap&&mat.name==='Cera'&&(p.freckles||p.liner||p.mascara)
 const gloss=!mat.metalnessMap&&!mat.roughnessMap&&(p.gloss||p.highlight)
 if(!occlusion&&!gloss)return
 const seed=(r.seed|0)+23
 const key=[detail,p.freckles,p.freckles?seed:0,p.gloss,p.highlight,p.liner,p.mascara,r.linerStyle].join('/')
 let item=maps.get(key)
 if(!item){
  const size=detail?128:384,span=164,scale=size/span
  const pixels=new Uint8Array(size*size*4).fill(255)
  const ink=.66*p.liner+.22*p.mascara
  for(let j=1;j<size-1;j++){
   const x=abs((j+.5)/scale-82)
   if(x>65)continue
   for(let i=1;i<size-1;i++){
    const y=790+(i+.5)/scale,k=4*(i+size*j)
    if(ink&&y>818&&y<844)pixels[k]=255*(1-ink*stroke(x,y,r.linerStyle,detail?1.3:.56))
    let shine=0
    if(p.gloss&&y>=890&&x<26)shine=.71*p.gloss*vermilion(x,y)*(.79+.21*bell(x/14,(y-919)/4))
    if(p.highlight&&y>823&&y<887){
     shine+=p.highlight*(.41*bell((x-47)/14,(y-853+.29*(x-47))/4.3)
      +.29*bell(x/4,(y-852)/13)+.37*bell(x/5,(y-873)/4)+.32*bell((x-23)/4,(y-839)/3))
    }
    if(shine)pixels[k+1]=255*(1-min(.75,shine))
   }
  }
  if(p.freckles){
   // Scatter small, variably pigmented flecks through a soft band over the
   // bridge and cheekbones. A stable sequence avoids popping on slider drag.
   let state=seed
   const rand=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296
   for(let f=0;f<163;f++){
    const x=(rand()-.5)*122,y=852+7*abs(x)/55+(rand()+rand()-1)*17
    const radius=(.59+rand()**2*1.07)*scale
    const strength=(.36+.56*rand())*smooth((p.freckles*1.44-rand())/.42)
      *smooth((61-abs(x))/11)*smooth((y-844)/6)*smooth((y-853+abs(x)*.5)/6)
    const u=(y-790)*scale-.5,v=(x+82)*scale-.5
    for(let i=Math.floor(u-radius);i<=u+radius;i++)for(let j=Math.floor(v-radius);j<=v+radius;j++){
     const w=smooth((1-((u-i)**2+(v-j)**2)/(radius*radius))/.89)
     pixels[4*(i+size*j)]*=1-strength*w
    }
   }
  }
  const map=new DataTexture(pixels,size,size)
  map.name='Makijaż · połysk i pigment'
  map.repeat.set(1000/span,1000/span)
  map.offset.set(-790/span,(82-mid)/span)
  map.generateMipmaps=true
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.needsUpdate=true
  item={map,count:0}
  maps.set(key,item)
 }
 item.count++
 if(occlusion)mat.aoMap=item.map
 if(gloss)mat.metalnessMap=mat.roughnessMap=item.map
 function release(){
  mat.removeEventListener('dispose',release)
  if(!--item.count){item.map.dispose();maps.delete(key)}
 }
 mat.addEventListener('dispose',release)
}

// Preserve the underlying skin atlas and its natural lip texture. Values
// are linear multipliers, never a global change to the shared source map.
function pigment(hex,defaults){
 const c=new Color(hex||defaults)
 return [clamp(c.r*1.35+.016),clamp(c.g*2.15+.01),clamp(c.b*2.48+.012)]
}
export function applyMakeup(m,origin,r,detail){
 const mat=m.material,name=mat.name
 if(name!=='Cera'&&name!=='Rysy'&&name!=='Rzęsy')return
 if(!settings.some(k=>r[k]>0))return
 const p={}
 for(const k of settings)p[k]=clamp(r[k])
 const g=m.geometry,{uv,position}=g.attributes
 if(name==='Rzęsy'){
  if(!p.mascara)return
  mat.color.lerp(new Color('#130f15'),p.mascara)
  mat.opacity=blend(mat.opacity,1,p.mascara)
  const alpha=g.attributes.color
  if(alpha?.itemSize===4){
   for(let i=0;i<alpha.count;i++)alpha.setW(i,blend(alpha.getW(i),.83,p.mascara*.69))
   alpha.needsUpdate=true
  }
  return
 }
 if(!uv||!position)return
 if(name==='Rysy'&&!p.lipTint&&!p.gloss)return
 detailMap(mat,r,p,detail)
 const lips=pigment(r.lipColor,'#bb4355'),liner=pigment(r.linerColor,'#23151d')
 const blush=pigment(r.blushColor,'#e98277'),shadow=pigment(r.shadowColor,'#8a576e')
 const c=g.attributes.color||new Float32BufferAttribute(new Float32Array(position.count*3).fill(1),3)
 const soft=r.shadowStyle==='soft'||!r.shadowStyle,smoke=r.shadowStyle==='smoky'
 const halo=r.shadowStyle==='halo',sunset=r.shadowStyle==='sunset'
 for(let i=0;i<position.count;i++){
  const y=uv.getX(i)*1000,x=abs(uv.getY(i)*1000-mid)
  if(y<782||y>951||x>82||position.getZ(i)<origin.z-.063)continue
  const mask=smooth((82-x)/19)*smooth((y-782)/26)*smooth((951-y)/19)
  const lip=vermilion(x,y)
  const cheek=bell((x-47)/17,(y-862+.37*(x-46))/11)
  const high=bell((x-48)/15,(y-853+.30*(x-48))/5.3)
  const foundation=p.foundation*.46*mask*(1-lip)*(1-.78*bell((x-35)/17,(y-836)/13))
  const blushWeight=.67*p.blush*mask*(cheek+.19*bell(x/11,(y-872)/8))
  const shape=p.contour*mask*(.46*bell((x-57)/16,(y-877+.63*(x-47))/9.5)
   +.31*bell((x-9)/4.3,(y-858)/15)+.25*bell((x-54)/18,(y-816)/19)
   +.34*bell((x-42)/22,(y-921+.6*(x-41))/12))
  const gleam=p.highlight*mask*(.28*high+.18*bell(x/4,(y-858)/13)+.21*bell(x/5,(y-872)/4)
   +.18*bell((x-22)/4,(y-838)/3)+.15*bell((x-5)/6,(y-892)/2.8))
  const lipWeight=lip*p.lipTint*.965
  const gloss=lip*p.gloss*(.085+.30*bell(x/13,(y-919)/2.1)+.14*bell((x-5)/5,(y-897)/1.7))
  const edge=lashLine(x)
  const lid=bell((x-36)/(soft?15:18),(y-edge+4)/(smoke?9:6.4))
    *smooth((x-16)/8)*smooth((edge-y+4)/4)*smooth((y-813)/9)
  const outer=bell((x-45)/11,(y-830+.31*(x-45))/7)
  const lower=bell((x-40)/10,(y-843+.22*(x-40))/3.5)
  const centre=bell((x-34)/6,(y-831)/5)
  const shadowWeight=p.shadow*min(.94,(soft?.54:.77)*lid+(smoke?.44:.29)*outer+(smoke?.45:.1)*lower)
  const ink=stroke(x,y,r.linerStyle,detail?1.8:1)
  const line=min(.96,p.liner*.93*ink+p.mascara*.54*stroke(x,y,'tight',detail?2:1))
  const vals=[c.getX(i),c.getY(i),c.getZ(i)]
  for(let k=0;k<3;k++){
   let col=blend(vals[k],k===0?.99:.96,foundation)
   col*=1-shape*(k===0?.72:1)
   col*=blend(1,blush[k],blushWeight)
   col+=gleam*(k===2?.84:1)
   let hue=shadow[k]
   if(halo)hue=blend(hue,k===2?.96:1,centre*.91)
   if(sunset)hue=blend(hue,k===0?1:k===1?.49:.16,smooth((48-x)/24))
   if(smoke)hue*=.69
   col*=blend(1,hue,shadowWeight)
   col*=blend(1,liner[k],line)
   col=blend(col,lips[k]*(y>914?1:.92),lipWeight)
   col+=gloss*(k===0?.72:1)
   vals[k]=clamp(col)
  }
  c.setXYZ(i,...vals)
 }
 c.needsUpdate=true
 g.setAttribute('color',c)
 mat.vertexColors=true
}
