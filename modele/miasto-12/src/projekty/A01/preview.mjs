import * as T from 'three'
import {fixedMesh} from '../../details.mjs'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bySource,createEngine} from '../../engine.mjs'
import {shape} from '../../sculpt.mjs'
import {wardrobe} from './wardrobe.mjs'
const source={id:'A01',label:'Iga',base:'f',group:'Na mieście',age:27,photo:'P01/01',height:169,
 key:'f-probaaa',top:'jacket',bottom:'baggy',tc:'#604637',bc:'#a0b9cc',hair:'pony',shade:'#91613b',extras:'shades'}
export const settings={
 source:'A01',face:'A01',head:'A01',base:'f',height:169,blend:0,seed:27,
 style:'pony',hairColor:'#92633d',roots:.21,hairLength:.28,volume:-.23,waviness:-.37,parting:.2,
 skin:'#f5dfcf',stylize:.23,iris:'#62634f',irisSize:.15,pupil:.16,brow:'silk',browWeight:-.29,browDensity:-.12,brows:-.1,
 browColor:'#725640',browArch:.43,cheeks:.23,chin:-.37,chinDepth:-.52,jaw:-.59,width:-.08,length:-.19,
 eyes:-.105,lids:-.41,spacing:.05,tilt:.81,nose:-.20,noseWidth:-.19,noseTip:.015,bridge:.06,
 mouth:.24,lips:-.19,corners:.21,lipTint:.185,lipColor:'#a1645a',gloss:.11,blush:.055,blushColor:'#d48d7b',
 liner:.16,linerColor:'#5a3730',linerStyle:'kitten',mascara:.05,shadow:0,freckles:.08,contour:.03,highlight:.105,foundation:.15,
 build:-.19,waist:-.24,bodyFat:-.23,shoulders:-.08,bust:-.08,legs:.15,
 glasses:'sun',earrings:'hoop',topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
let uses=0
export async function preview(load,detail=0){
 const model=await load(detail?'A01-daleko.glb':'A01.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 uses++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  wardrobe(actor)
  soften(actor)
  jewellery(actor)
  actor.root.name='A01_Iga'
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
 const x=Math.abs(X),y=1.411-Y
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
   Z-.00184*chin-.0038*lip+.00142*hollow-.00425*tip)
}
// Soften the ambient occlusion baked under the old, oversized sunglasses.
// The raised exposure needs floating point colours rather than UNORM8.
function soften(actor){
 const bell=x=>Math.exp(-x*x)
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const g=m.geometry,{position:p,color:src}=g.attributes
  if(m.name==='Hair_pony'){
   for(let i=0;i<p.count;i++){
    const z=p.getZ(i),x=p.getX(i)
    const t=Math.min(1,Math.max(0,(-z-.046)/.056))
    const low=t*t*(3-2*t)
    p.setXYZ(i,x*(1-.12*low),p.getY(i)-.035*low,z-.009*low)
   }
   g.computeVertexNormals();g.computeBoundingSphere()
  }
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
  const strength=actor.detail?.51:1
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i)-1.411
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
function jewellery(actor){
 for(const name of ['Lens','Frames']){
  const m=actor.rig.getObjectByName(name),g=m.geometry,p=g.attributes.position
  const lens=name==='Lens'
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const f=Math.min(1,Math.max(0,(z-.04)/.069))
   p.setXYZ(i,x*(1+.045*f),y+f*(.37*(1.411-y)+.065*(Math.abs(x)-.03)),z-.001*f)
  }
  if(!g.index)g.setIndex(Array.from({length:p.count},(_,i)=>i))
  g.computeVertexNormals();g.computeBoundingSphere()
  m.material.color.set(lens?'#513125':'#472718')
  m.material.roughness=lens?.17:.29;m.material.metalness=lens?.29:.11
  if(lens){m.material.transparent=true;m.material.opacity=.82;m.material.depthWrite=false;m.castShadow=false}
  m.visible=false
 }
 const earrings=actor.rig.getObjectByName('Earrings')
 if(earrings){
  const g=earrings.geometry,{position:p,normal:n}=g.attributes
  const v=new T.Vector3(),w=new T.Vector3()
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).addScaledVector(w.fromBufferAttribute(n,i),.00103)
   p.setXYZ(i,v.x,v.y,v.z)
  }
  earrings.material.color.set('#ffd891');earrings.material.roughness=.24;earrings.material.metalness=.56
  g.computeBoundingSphere()
 }else{
  // The crowd simplifier removes the full torus. Two double-sided bands
  // retain the gold silhouette for this separately selectable accessory.
  const pair=[-1,1].map(s=>new T.RingGeometry(.013,.018,8).rotateY(-s*.75).translate(s*.078,1.368,.026))
  const g=mergeGeometries(pair)
  pair.forEach(p=>p.dispose())
  const m=fixedMesh(g,new T.MeshStandardMaterial({name:'Złoto',side:T.DoubleSide,color:'#ffd891',metalness:.39,roughness:.31}),actor.skeleton)
  m.name='Earrings';m.frustumCulled=false;actor.rig.add(m)
  actor.diagnostics.draws++;actor.diagnostics.triangles+=g.index.count/3
 }
}
