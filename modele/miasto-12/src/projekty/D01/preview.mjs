import {CanvasTexture,DoubleSide,SRGBColorSpace,Float32BufferAttribute} from 'three'
import {bySource,createEngine,withTraining} from '../../engine.mjs'
import {shape} from '../../sculpt.mjs'
import {sportTop} from './top.mjs'
import {watch} from './watch.mjs'

const source={id:'D01',label:'Sara',group:'Bieganie',photo:'P04/01',base:'f',key:'D01',
 age:29,height:167,top:'bra',bottom:'short',hair:'tail',shade:'#693c22',
 tc:'#f9f7eb',bc:'#232429',extras:'bib',print:'WWA 4473'}

// The existing fictional D01 head stays on its own rig. Use the same
// training and proportion fields as the main studio, in the bind pose.
export const settings={
 ...withTraining({},'bieg'),source:'D01',base:'f',face:'D01',head:'D01',blend:0,
 seed:35,height:source.height,age:.05,style:'source',hairColor:'#835033',
 skin:'#f6d5bd',iris:'#6e4a32',brow:'silk',browColor:'#69412f',stylize:.36,
 topColor:'#ffffff',bottomColor:'#c7c7cf',shoes:'#ffffff',
 legs:.63,waist:-.12,shoulders:.06,bodyFat:-.31,legMuscle:.41,upperMuscle:.08,
 thighs:.14,calves:.13,arms:-.14,definition:.45,fitness:.63
}

function changeAtlas(mat,edge,paint){
 const map=mat.map
 if(!map?.image||typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=edge
 const ctx=canvas.getContext('2d')
 ctx.drawImage(map.image,0,0,edge,edge)
 paint(ctx,edge)
 const tex=new CanvasTexture(canvas)
 tex.colorSpace=SRGBColorSpace;tex.flipY=map.flipY
 tex.wrapS=map.wrapS;tex.wrapT=map.wrapT;tex.anisotropy=4
 tex.name='D01 • '+mat.name
 mat.map=tex
 mat.addEventListener('dispose',()=>tex.dispose())
}

export function drawBib(ctx){
 ctx.save()
 ctx.shadowColor='rgba(12,21,30,.27)';ctx.shadowBlur=6;ctx.shadowOffsetY=3
 ctx.fillStyle='#bec6cc';ctx.fillRect(400,217,224,193)
 ctx.shadowColor='transparent'
 ctx.fillStyle='#fffef9';ctx.fillRect(401,218,222,190)
 ctx.fillStyle='#142943';ctx.fillRect(401,218,222,39)
 for(let i=0;i<5;i++){
  ctx.fillStyle=i===4?'#ec583c':'#28839c'
  ctx.beginPath();ctx.moveTo(407+5*i,257);ctx.lineTo(422+5*i,218)
  ctx.lineTo(425+5*i,218);ctx.lineTo(410+5*i,257);ctx.fill()
 }
 ctx.textAlign='center'
 ctx.font='bold italic 18px Arial,sans-serif';ctx.fillStyle='white'
 ctx.fillText('BIEG NAD WISŁĄ',523,244,152)
 ctx.fillStyle='#131b25';ctx.font='900 88px Arial Black,Arial,sans-serif'
 ctx.fillText('4473',512,331,202)
 ctx.fillStyle='#ec583c';ctx.fillRect(402,344,61,3);ctx.fillRect(561,344,61,3)
 ctx.fillStyle='#142943';ctx.font='bold 14px Arial,sans-serif';ctx.fillText('S A R A',512,350)
 ctx.fillStyle='#057998';ctx.fillRect(401,360,222,48)
 ctx.fillStyle='#00a0aa'
 ctx.beginPath();ctx.moveTo(401,397);ctx.bezierCurveTo(478,369,532,427,623,378)
 ctx.lineTo(623,408);ctx.lineTo(401,408);ctx.fill()
 ctx.font='bold 25px Arial,sans-serif';ctx.fillStyle='white'
 ctx.fillText('WARSZAWA',512,392,190)
 for(const x of [410,614])for(const y of [226,399]){
  ctx.beginPath();ctx.arc(x,y,3.8,0,Math.PI*2);ctx.fillStyle='#1f3146';ctx.fill()
  ctx.beginPath();ctx.arc(x-1,y-1,2.7,0,Math.PI*2);ctx.fillStyle='#d5dad9';ctx.fill()
 }
 ctx.restore()
}

function grain(ctx,dark){
 const swatch=document.createElement('canvas')
 swatch.width=swatch.height=12
 const g=swatch.getContext('2d')
 g.fillStyle=dark?'rgba(246,247,252,.053)':'rgba(33,47,63,.075)'
 for(let y=0;y<12;y+=3)for(let x=0;x<12;x+=4){
  g.fillRect(x+y%2, y,1,1);g.fillRect(x+1+y%2,y+1,1,1)
 }
 ctx.fillStyle=ctx.createPattern(swatch,'repeat')
 ctx.fillRect(0,0,1024,1024)
}

export function drawJersey(ctx,bib=true){
 ctx.fillStyle='#faf9f6';ctx.fillRect(0,0,1024,1024)
 for(const side of [-1,1]){
  ctx.save()
  ctx.translate(512,0);ctx.scale(side,1)
  ctx.fillStyle='#e7eaeb'
  ctx.beginPath();ctx.moveTo(259,199)
  ctx.bezierCurveTo(206,281,242,313,196,448)
  ctx.lineTo(360,448);ctx.bezierCurveTo(324,317,341,277,311,200)
  ctx.closePath();ctx.fill();ctx.clip()
  ctx.fillStyle='#abb8bf'
  for(let j=213;j<=440;j+=5)for(let i=197;i<363;i+=6)ctx.fillRect(i+(j%2)*3,j,1.8,2.4)
  ctx.strokeStyle='#c6ccd1';ctx.lineWidth=7
  ctx.setLineDash([2,2]);ctx.stroke()
  ctx.restore()
 }
 ctx.fillStyle='#e7e8e4';ctx.fillRect(0,411,1024,28)
 ctx.fillStyle='#c4ccd0';ctx.fillRect(0,412,1024,1);ctx.fillRect(0,415,1024,1)
 for(let i=0;i<1024;i+=3){ctx.fillStyle='#f9f8f2';ctx.fillRect(i,416,1,24)}
 grain(ctx,false)
 if(bib)drawBib(ctx)
}

// The tall sock shares the shoe atlas, in its bottom-right corner.
export function drawSockBand(ctx,n=512){
 ctx.fillStyle='#fffcf3';ctx.fillRect(.761*n,.85*n,.239*n,.15*n)
 ctx.fillStyle='#233249';ctx.fillRect(.761*n,.871*n,.239*n,.006*n)
 ctx.fillStyle='#087e7a';ctx.fillRect(.761*n,.881*n,.239*n,.003*n)
}

function trainers(ctx,n){
 const glow=ctx.createLinearGradient(0,80,0,503)
 glow.addColorStop(0,'#85bd19');glow.addColorStop(.55,'#c7ed1a');glow.addColorStop(.88,'#d7fa28');glow.addColorStop(1,'#93b622')
 ctx.fillStyle=glow;ctx.fillRect(0,0,n,n)
 for(let y=0;y<490;y+=6)for(let x=0;x<512;x+=5){
  ctx.fillStyle='#92b438'
  ctx.fillRect(x+y%4,y,2,2)
 }
 for(const side of [-1,1]){
  ctx.save()
  ctx.translate(n/2,0);ctx.scale(side,1)
  ctx.fillStyle='#184552'
  ctx.beginPath();ctx.moveTo(15,102);ctx.lineTo(124,90)
  ctx.bezierCurveTo(170,165,161,226,182,251)
  ctx.lineTo(213,215);ctx.lineTo(229,77);ctx.lineTo(20,65);ctx.fill()
  ctx.fillStyle='#117477';ctx.beginPath();ctx.moveTo(202,200)
  ctx.bezierCurveTo(185,254,127,301,75,334)
  ctx.bezierCurveTo(131,316,189,292,202,200);ctx.fill()
  ctx.strokeStyle='#e7ffd1';ctx.lineWidth=7
  ctx.beginPath();ctx.moveTo(157,201);ctx.quadraticCurveTo(155,252,117,284);ctx.stroke()
  ctx.strokeStyle='#d9ff43';ctx.lineWidth=4
  ctx.beginPath();ctx.moveTo(76,346);ctx.lineTo(143,320);ctx.stroke()
  ctx.fillStyle='#f4ffce';ctx.fillRect(158,132,12,39)
  ctx.restore()
 }
 ctx.strokeStyle='#95bb27';ctx.lineWidth=4
 ctx.beginPath();ctx.moveTo(138,404);ctx.quadraticCurveTo(256,458,374,404);ctx.stroke()
 drawSockBand(ctx,n)
}

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
function lightShorts(ctx){
 const ink=ctx.createLinearGradient(0,0,0,1024)
 ink.addColorStop(0,'#1c1d22')
 ink.addColorStop(.23,'#21232a')
 ink.addColorStop(1,'#2d2e35')
 ctx.fillStyle=ink
 ctx.fillRect(0,0,1024,1024)
 ctx.fillStyle='#353941'
 ctx.beginPath();ctx.moveTo(970,94)
 ctx.bezierCurveTo(942,352,870,756,743,1024)
 ctx.lineTo(1024,1024);ctx.lineTo(1024,94);ctx.fill()
 ctx.strokeStyle='#767d81';ctx.lineWidth=3;ctx.stroke()
 ctx.save();ctx.clip();ctx.fillStyle='#181b22'
 for(let j=112;j<1024;j+=8)for(let i=742;i<1024;i+=8)
  ctx.fillRect(i+((j/8)%2)*4,j,3,4)
 ctx.fillStyle='#ecece9'
 ctx.beginPath();ctx.moveTo(1001,155)
 ctx.bezierCurveTo(986,452,933,832,865,1024)
 ctx.lineTo(887,1024);ctx.bezierCurveTo(960,835,994,452,1001,155);ctx.fill()
 ctx.fillStyle='#eff0ed';ctx.fillRect(969,0,55,1024)
 ctx.fillStyle='#c9d749';ctx.fillRect(984,870,20,63)
 ctx.restore()
 ctx.fillStyle='#191b22';ctx.fillRect(0,0,1024,136)
 for(let i=0;i<1024;i+=5){
  ctx.fillStyle='#24252b';ctx.fillRect(i,0,2,134)
 }
 ctx.fillStyle='#111318'
 for(const y of [26,35,108,117,127])ctx.fillRect(0,y,1024,3)
 ctx.fillStyle='#6b7176';ctx.fillRect(0,972,1024,2)
 ctx.fillStyle='#ecece6';ctx.fillRect(0,991,1024,33)
 grain(ctx,true)
}

function finishShorts(m,far){
 const {material:mat,geometry:g}=m
 mat.side=DoubleSide
 // One displacement for the fabric, bindings and stitching. The ridges
 // fan out towards the open hem; only small gathers remain at the waist.
 shape(g,(x,y,z,p)=>{
  const h=Math.abs(x),side=Math.sign(x),k=smooth((.896-y)/.189)
  const dx=h-.086*k,dz=z-.02-.019*k
  const a=Math.atan2(dz,dx),r=Math.hypot(dx,dz)
  const wave=Math.sin(a*7+3.1*k+.6*side)+.34*Math.sin(a*14-k*5+.9)
  const gather=Math.sin(166*x+39*y)*.0011*smooth((y-.82)/.07)
  const depth=(.003+(far?.004:-.0075)*k+wave*(far?.0015:.0026)*k+gather)*smooth(h/.048)
  const reach=depth/Math.max(.06,r)
  const curve=.006*k*k*smooth((h-.119)/.076)+.0014*wave*k
  const taper=(far?.002:.008)*smooth((.776-y)/.084)*smooth((h-.123)/.077)
  return p.set(x+side*(dx*reach-taper),y+curve,z+dz*reach)
 })
 const {position:p,uv}=g.attributes
 if(mat.name==='Dół • short'){
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
   const base=far?.653:.661
   const edge=base+(far?.023:.031)*smooth((x-.046)/.153)
   const t=Math.max(0,Math.min(1,(.925-y)/(.925-edge)))
   const distance=Math.abs(z-.018-.025*t)
   const side=smooth((x-.027-.048*t)/(.064+.034*t))
   uv.setXY(i,.01+.985*side*(1-Math.min(.91,distance*6.6)),.008+.987*t)
  }
  mat.color.set('#ffffff')
  mat.roughness=.76
  mat.normalScale?.set(.12,.12)
  changeAtlas(mat,1024,lightShorts)
 }else if(mat.name==='16171a'){
  const colors=[]
  for(let i=0;i<p.count;i++)colors.push(...(p.getY(i)<.79?[.032,.039,.051]:[.017,.018,.024]))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  mat.vertexColors=true
  mat.color.set('#ffffff')
 }
}

function dress(actor){
 sportTop(actor)
 // On the source model, the narrow side tapes have their own reduction
 // and sometimes drift outside the shorts. Print them on the new atlas.
 for(const name of ['Szew boczny','Stębnówka']){
  let tape
  actor.rig.traverse(m=>{if(m.material?.name===name)tape=m})
  if(!tape)continue
  actor.diagnostics.triangles-=tape.geometry.index.count/3
  actor.diagnostics.draws--
  tape.removeFromParent()
  tape.geometry.dispose()
  tape.material.dispose()
 }
 const far=actor.detail>0
 // The old distant shorts are 46 mm longer. Move their lining, the two
 // rows of stitching and the adjoining skin as one continuous surface.
 function shorts(x,y,z,p){
  p.set(x,y,z)
  const side=smooth((Math.abs(x)-.046)/.118)
  const edge=far?.59:.635
  const band=smooth((y-.448)/(edge-.448))*smooth((.821-y)/(.821-edge))
  if(band&&Math.abs(x)<.245){
   p.y+=band*((far?.068:.029)+side*.012)
   p.x+=Math.sign(x)*side*.004*band
  }
  return p
 }
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,k=mat.name
  const isShorts=k==='Dół • short'||k==='16171a'
  if(k==='Cera'||isShorts)
   shape(m.geometry,shorts)
  // The simplified waistline spans longer chords. Ease it away from
  // the abdomen to keep the dark waistband continuous in the run cycle.
  if(actor.detail>=2&&k==='Dół • short')shape(m.geometry,(x,y,z,p)=>{
   const seam=smooth((y-.79)/.097)
   return p.set(x*(1+.045*seam),y,z+(z-.018)*.123*seam)
  })
  if(isShorts)finishShorts(m,far)
  if(actor.detail>=2&&k==='Włosy')shape(m.geometry,(x,y,z,p)=>{
   const room=(actor.detail===3?.122:.059)*smooth((y-1.304)/.085)
   return p.set(x*(1+room),y+(y-1.342)*room,z+(z-.025)*room)
  })
  if(k==='Góra • bra'){
   mat.color.setRGB(1.02,1.02,1.04)
   mat.roughness=.72
   changeAtlas(mat,1024,ctx=>drawJersey(ctx))
  }
  if(k==='201e23')mat.color.set('#fffef6')
  if(k==='Buty'){
   mat.color.setRGB(1,1.04,.98)
   mat.roughness=.69
   if(!far)changeAtlas(mat,512,trainers)
  }
  if(k==='Okucia')mat.color.set('#17374a')
  if(k==='Sznurówki')mat.color.set('#34776c')
  if(k==='Wypustka')mat.color.set('#077577')
 })
 watch(actor)
 actor.root.name='D01_Sara'
}

// This temporary registration is private to the fitting window. It adds
// no entry to presets, changes no trio settings, and is released on error.
let users=0
export async function preview(load,detail=0){
 const asset=await load(detail?'D01-daleko.glb':'D01.glb')
 const engine=createEngine({limit:1,load:()=>asset})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 users++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  dress(actor)
  const dispose=actor.dispose
  actor.dispose=()=>{dispose();engine.dispose()}
  return actor
 }catch(error){
  actor?.dispose();engine.dispose();throw error
 }finally{
  if(!--users&&bySource.get(source.id)===source)bySource.delete(source.id)
 }
}
