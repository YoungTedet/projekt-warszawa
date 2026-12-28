import * as T from 'three'
import {wool} from './textiles.mjs'
const {abs,sin,hypot,atan2,exp}=Math
const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x))
const bell=(x,y)=>exp(-x*x-y*y)
// Soft, pose-independent shadows in the eye sockets, beside the hairline and
// under the nose. COLOR_0 survives GLB export and the game's Phong material.
export function finish(m,eye,r){
 const mat=m.material,g=m.geometry,a=g.attributes.position
 const id=r.source,senior=id==='H02',man=id==='D16'
 const name=mat.name,skin=name==='Cera'
 if(skin||name==='Rysy'){
  // The animation clips have a fixed number of channels. Couple the cheek
  // pad to the existing upper-lip raise, compression and ipsilateral brow
  // tension. All three are zero at rest, including during idle speech.
  const targets=g.morphAttributes.position,dict=m.morphTargetDictionary
  const raise=targets[dict.mouthUpperUp],press=targets[dict.mouthPress]
  const left=targets[dict.browDownLeft],right=targets[dict.browDownRight]
  const c=g.attributes.color||new T.Float32BufferAttribute(new Float32Array(a.count*3).fill(1),3)
  for(let i=0;i<a.count;i++){
   const x=abs(a.getX(i)-eye.x)*1000,y=(eye.y-a.getY(i))*1000/(man?1.26:1),z=(a.getZ(i)-eye.z)*1000
   if(z< -55||y>114||y< -128||x>99)continue
   const mask=smooth((z+55)/44)*smooth((114-y)/18)
   const cheek=bell((x-40)/19,(y-25)/15)
   const blush=(senior?.21:man?.14:.11)*cheek+.11*bell(x/11,(y-28)/8)
   const lip=bell(x/19,(y-54)/6)
   const shadow=.31*bell((x-29)/21,(y+8)/9)+.26*bell(x/12,(y-35)/4)
    +.20*bell(x/12,(y-65)/5)+.22*smooth((x-45)/26)*smooth((65-y)/37)
    +.33*smooth((-y-(man?6:20))/29)+.14*bell(x/31,(y-96)/8)
   const lucja=id==='A03'
   const socket=lucja?mask*bell((x-32)/22,y/14):0
   const ao=1-mask*shadow*(lucja?.43:1)
   if(lucja){
    // Share cheek lift across face layers. Keep the nose and the medial
    // corners of the eyes still even during a broad smile.
    const delta=g.morphAttributes.position[m.morphTargetDictionary.mouthSmile]
    const lift=mask*(.0049*bell((x-38)/16,(y-23)/13)+.00155*bell((x-34)/13,(y-9)/6))
    delta.setY(i,delta.getY(i)+lift)
    delta.setZ(i,delta.getZ(i)+lift*.61)
   }
   // Soft falloff before the eyelids, nasolabial fold and lips. The
   // positive x side is the actor's left. Keep both face layers aligned.
   if(x>18&&x<70&&y>10&&y<42){
    const side=a.getX(i)>eye.x?1:-1
    const pad=mask*smooth((x-(senior?31:18))/13)*smooth((70-x)/16)*smooth((y-10)/10)*smooth((42-y)/13)
      *bell((x-(man?41:38))/18,(y-(senior?26:23))/15)
    const lift=pad*(man?.008:senior?.006:.0019)*(1+side*(man?.094:-.065))
    raise.setXYZ(i,raise.getX(i)+side*.21*lift,raise.getY(i)+lift,raise.getZ(i)+.51*lift)
    const tight=pad*(senior?.003:.0018)
    press.setY(i,press.getY(i)+tight*.58)
    press.setZ(i,press.getZ(i)+tight)
    const tense=side>0?left:right
    const bunch=pad*(senior?.00138:.00082)
    tense.setY(i,tense.getY(i)+bunch)
    tense.setZ(i,tense.getZ(i)+.45*bunch)
   }
   const warm=mask*(blush+lip*(man?.23:senior?.49:.28))
   c.setXYZ(i,Math.min(1,c.getX(i)*ao*(1+.11*warm)),Math.min(1,c.getY(i)*ao*(1-warm+.27*socket)),Math.min(1,c.getZ(i)*ao*(1-.54*warm+.29*socket)))
  }
  g.setAttribute('color',c);mat.vertexColors=true
  mat.color.multiply(id==='A03'?new T.Color(1,.972,.946):new T.Color(1,.93,.87))
  mat.normalScale?.multiplyScalar(.35)
 }else if(name==='Język'){
  mat.color.setRGB(.067,.009,.012);mat.roughness=.94
  for(let i=0;i<a.count;i++){a.setZ(i,a.getZ(i)-.011);a.setY(i,a.getY(i)-.006)}
 }else if(name==='Usta'){
  mat.color.setRGB(.087,.009,.014);mat.side=T.DoubleSide
  if(man)for(let i=0;i<a.count;i++){
   const k=smooth((a.getZ(i)-eye.z+.009)/.026)
   a.setZ(i,a.getZ(i)-.012*k)
  }
 }else if(name==='Zęby'){
  // Keep the bottom row in shade. The upper incisors follow the skull.
  mat.map=null;mat.color.setRGB(.91,.855,.767);mat.roughness=.94
  const jaw=g.morphAttributes.position[m.morphTargetDictionary.jawOpen]
  const c=new T.Float32BufferAttribute(new Float32Array(a.count*3),3)
  for(let i=0;i<a.count;i++){
   const low=smooth((-jaw.getY(i)-.003)/.008)
   const front=smooth((a.getZ(i)-eye.z+.012)/.021)
   const x=(a.getX(i)-eye.x)*1000
   const k=(.33+.67*front)*(1-.987*low)*(1-.52*smooth((abs(x)-12)/17))
   const n=g.attributes.normal
   const normal=new T.Vector3(x*.024,.16,1).normalize()
   n.setXYZ(i,normal.x,normal.y,normal.z)
   c.setXYZ(i,k,k,k)
   a.setY(i,a.getY(i)-front*((man?.0047:.004)+.010*low))
   a.setZ(i,a.getZ(i)+front*((man?.006:.004)-.016*low))
  }
  g.setAttribute('color',c);mat.vertexColors=true
 }else if(name==='Rzęsy'){
  mat.color.set('#36222c');mat.opacity=man?.44:senior?.55:.98
  if(id==='A03'){
   const c=new T.Float32BufferAttribute(new Float32Array(a.count*4).fill(1),4)
   for(let i=0;i<a.count;i++){
    const d=(eye.y-a.getY(i))*1000
    if(g.attributes.uv.getY(i)>.52)c.setW(i,.33*(1-smooth((d-4.1)/3.2)))
   }
   g.setAttribute('color',c);mat.vertexColors=true
  }
 }else if(name==='Włosy'&&id==='A03'){
  mat.color.multiply(new T.Color(1.07,.971,.892));mat.roughness=.6
  const c=g.attributes.color
  if(c)for(let i=0;i<a.count;i++){
   const x=a.getX(i)*1000,y=(eye.y-a.getY(i))*1000,z=(a.getZ(i)-eye.z)*1000
   const ribbon=.76+.54*bell((y+24+.45*x)/26,0)+.16*bell((y-95-.31*x)/35,0)
   const k=ribbon*(1-.28*smooth((-z-32)/113))*(.96+.044*sin(.29*x+.026*y))
   c.setXYZ(i,Math.min(1,k*c.getX(i)),Math.min(1,k*c.getY(i)),Math.min(1,k*c.getZ(i)))
  }
 }else if(senior&&name==='434141'){
  wool(m,r)
 }else if(name.startsWith('Góra •')){
  mat.normalScale?.multiplyScalar(.52)
  mat.color.multiply(new T.Color(man?.81:.80,man?.82:.87,man?1.02:.96))
  if(senior){
   // Dark plain wool like the reference coat. Leave the lapels and buttons intact.
   wool(m,r)
  }
 }
}

