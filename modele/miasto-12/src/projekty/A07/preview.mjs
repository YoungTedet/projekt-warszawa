import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {shape} from '../../sculpt.mjs'
import {wardrobe} from './wardrobe.mjs'
import {accessories} from './gear.mjs'
const source={id:'A07',label:'Marta',base:'f',group:'Na mieście',age:32,photo:'P01/07',height:172,
 key:'f-probaag',top:'shirt',bottom:'baggy',tc:'#829dc0',bc:'#797c7e',hair:'bun',shade:'#321f1b',extras:'glasses,belt'}
export const settings={
 source:'A07',face:'A07',head:'A07',base:'f',height:172,blend:0,seed:37,
 style:'chignon',hairColor:'#321e18',roots:.18,hairLength:-.06,volume:-.29,waviness:-.56,parting:.13,
 skin:'#f6ddcc',stylize:.16,iris:'#64523c',irisSize:.1,pupil:.19,brow:'silk',browWeight:-.15,browDensity:-.05,brows:.12,
 browColor:'#573a2b',browArch:.28,cheeks:.34,chin:-.31,chinDepth:-.28,jaw:-.46,width:-.16,length:-.06,
 eyes:-.075,lids:-.26,spacing:.06,tilt:.48,nose:-.19,noseWidth:-.24,noseTip:-.03,bridge:.08,
 mouth:.22,lips:.04,corners:.22,lipTint:.27,lipColor:'#984f44',gloss:.15,blush:.086,blushColor:'#d48d7b',
 liner:.18,linerColor:'#5a3730',linerStyle:'kitten',mascara:.08,shadow:.035,freckles:.05,contour:.06,highlight:.095,foundation:.15,
 build:-.19,waist:-.48,bodyFat:-.27,shoulders:-.13,bust:-.04,legs:.31,
 glasses:'square',earrings:'hoop',topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'A07-daleko.glb':'A07.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  wardrobe(actor)
  soften(actor)
  accessories(actor)
  actor.root.name='A07_Marta'
  actor.sample(0,'pose','happy',.16)
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!--uses&&bySource.get(source.id)===source)bySource.delete(source.id)}
}
// Blend the chin into the cheeks and draw the centre of both lips back
// together. The same Jacobian carries the smile, teeth and jaw movement.
function profile(X,Y,Z,p){
 const x=Math.abs(X),y=1.507-Y
 if(y<.022||y>.122||x>.075||Z<.012)return p.set(X,Y,Z)
 const bell=a=>Math.exp(-a*a)
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 const mask=smooth((Z-.036)/.041)*smooth((.075-x)/.019)*smooth((y-.022)/.015)*smooth((.122-y)/.023)
 const chin=mask*bell((y-.083)/.023)*bell(x/.04)
 const lip=mask*bell((y-.053)/.012)*bell(x/.018)
 const arc=mask*bell((y-.076)/.016)*bell((x-.035)/.022)
 // Keep the natural fold below the lip while rounding the chin away
 // from it. Feather sideways into the angle of the jaw, clear of the ear.
 const hollow=mask*bell((y-.0695)/.0075)*bell(x/.024)
 const tip=mask*smooth((y-.073)/.022)*bell(x/.039)
 const edge=mask*smooth((y-.056)/.031)*smooth((Z-.058)/.051)
 const jaw=smooth((Z-.012)/.036)*smooth((.075-x)/.019)*bell((x-.042)/.021)
   *smooth((y-.033)/.040)*smooth((.101-y)/.023)
 return p.set(X*(1-.055*chin-.042*jaw-.035*tip),
   Y+.00135*arc-.00043*lip+.0029*edge+.00115*jaw,
   Z-.0014*chin-.0021*lip+.00142*hollow-.0024*tip)
}
// Soften ambient occlusion around the eyes under the lightly tinted frames.
// The raised exposure needs floating point colours rather than UNORM8.
function soften(actor){
 const bell=x=>Math.exp(-x*x)
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const g=m.geometry,{position:p,color:src}=g.attributes
  if(['Cera','Rysy','Język','Zęby','Usta'].includes(m.material.name)){
   const d=shape(g,profile)
   actor.diagnostics.minDet=Math.min(d.minDet,actor.diagnostics.minDet)
   actor.diagnostics.maxMove=Math.max(d.maxMove,actor.diagnostics.maxMove)
  }
  if(m.material.name==='Rzęsy'){
   const a=new T.Float32BufferAttribute(new Float32Array(p.count*4).fill(1),4)
   for(let i=0;i<p.count;i++)a.setW(i,g.attributes.uv.getY(i)>.52?.24:.74)
   g.setAttribute('color',a);m.material.vertexColors=true;m.material.color.set('#664233')
  }
  if(!src||!['Cera','Rysy'].includes(m.material.name))return
  const dst=new T.Float32BufferAttribute(new Float32Array(3*src.count),3)
  const strength=actor.detail?.32:.41
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i)-1.507
   const front=Math.min(1,Math.max(0,(p.getZ(i)-.06)/.04))
   const zone=front*bell((x-.029)/.031)*bell((y-.002)/.020)
   const pad=front*bell((x-.034)/.033)*bell((y+.015)/.021)
   const k=zone*strength
   const lid=front*bell((x-.032)/.019)*bell((y-.006)/.007)
   const lip=front*bell(x/.019)*bell((y+.052)/.009)
   const bounce=front*(.067*bell(x/.022)*bell((y+.068)/.0058)-.054*bell(x/.019)*bell((y+.084)/.012)
     +.031*bell((x-.037)/.019)*bell((y+.071)/.015))
   dst.setXYZ(i,src.getX(i)+.46*k+.056*pad+.075*lid-.07*lip+bounce,
     src.getY(i)+.67*k+.104*pad+.21*lid+.10*lip+bounce,src.getZ(i)+.60*k+.093*pad+.19*lid+.10*lip+bounce)
  }
  g.setAttribute('color',dst)
 })
}
