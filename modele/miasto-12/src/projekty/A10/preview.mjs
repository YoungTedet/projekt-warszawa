import {addWaves} from '../../auburn.mjs'
import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'

export const descriptor={id:'A10',base:'f',key:'f-photoaj',label:'Olga',age:26,photo:'P01/10',group:'Na mieście',
 height:172,top:'cardigan',bottom:'wide',tc:'#f1d984',bc:'#c0ac90',hair:'long',shade:'#653322',extras:'hat'}
export const settings={source:'A10',face:'A10',head:'A10',base:'f',blend:0,seed:10,height:172,stylize:.37,style:'source',
 hairColor:descriptor.shade,brow:'silk',browColor:'#53352a',skin:'#fff0df',iris:'#6a432f',build:-.13,bodyFat:-.17,shoulders:-.08,bust:-.10,
 hips:.018,legs:.36,waist:-.22,eyes:-.16,lids:-.08,jaw:-.31,width:-.32,length:.27,tilt:.16,brows:.12,cheeks:.12,
 lipTint:.31,lipColor:'#99513e',blush:.23,blushColor:'#b4664e',lips:.20,corners:.04,
 topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'}
export async function preview(load,detail=0){
 const model=await load(detail?'A10-daleko.glb':'A10.glb')
 const engine=createEngine({load:async()=>model})
 const prior=bySource.get('A10')
 if(!prior)bySource.set('A10',descriptor)
 let actor
 try{
  actor=await engine.create(settings,{detail})
  tailor(actor)
  actor.sample(0,'pose')
  return {...actor,dispose(){actor.dispose();engine.dispose()}}
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!prior)bySource.delete('A10')}
}
const {sin,cos,abs,hypot,exp,min,max,PI,atan2}=Math,tau=2*PI
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
const sq=x=>x*x,fract=x=>x-Math.floor(x)
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function paint(mat,name,w,h,pixel,u=1,v=1){
 const bytes=new Uint8ClampedArray(w*h*4)
 let seed=547
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(x+y*w),rgb=pixel((x+.5)/w,(y+.5)/h)
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const grain=.954+.093*seed/4294967296+.028*sin(PI*.5*(x+y%2))
  for(let k=0;k<3;k++)bytes[i+k]=rgb[k]*grain
  bytes[i+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
 map.name=name;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(u,v)
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 mat.map=map;mat.normalMap=null;mat.vertexColors=false;mat.color.set(0xffffff);mat.roughness=.91
 mat.addEventListener('dispose',()=>map.dispose());mat.needsUpdate=true
}
function knit(u,v){
 const a=u-.5,b=v*2
 const braid=(shift,t)=>{
  const cord=a-.128*sin(tau*b+shift),lift=cos(tau*b+shift)
  return [exp(-sq(cord/.091)),.29*cos(21*cord)+.106*lift+.079*cos(51*cord+tau*18*v),lift]
 }
 const A=braid(0),B=braid(PI),[under,over]=A[2]>0?[B,A]:[A,B]
 const pore=exp(-sq((abs(a)-.286)/.017)-sq((v*10-Math.round(v*10))/.22))
 const loop=.066*cos(tau*16*u)+.083*sin(tau*20*v-4*abs(fract(u*16)-.5))
 const shade=.964+loop*(1-.74*max(A[0],B[0]))-.33*pore+under[0]*(under[1]-.12)*(1-over[0])+over[0]*(over[1]-.07)
 return [243*shade,210*shade,96*shade]
}
function checks(u,v){
 const bar=i=>{const x=abs(fract(i)-.5);return x<.219?.85:x<.298?.31:x>.448?.52:.05}
 const a=bar(40*u),b=bar(13*v)
 const weight=(a+b)*.56+.083*cos(tau*(153*u-51*v))+.038*cos(72*tau*v)
 const x=(u-.497)*21.6,y=(v-.595)*5.95
 const f=x-.49*y
 const curl=hypot(f*1.28,y),mark=hypot(.83*x+.075,(y-.71-.16*x)*2.65)
 const stitch=abs(curl-.81)<.108+.067*smooth(-f*4)||abs(mark-.72)<.089
 if(stitch)return [239,235,215]
 const seam=abs(fract(u*6+.5)-.5)
 const tint=seam<.017||abs(v-.373)<.008?.61:seam<.03?1.12:1
 return mix([222,195,150],[29,19,16],min(1.05,max(0,weight))).map(c=>c*tint)
}
function cap(actor,m,head){
 const pos=[],uv=[],si=[],sw=[],ix=[],colors=[]
 const count=(a,b,c,d)=>[a,b,c,d][actor.detail]
 function grid(nx,ny,fn){
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const k=pos.length/3,[x,y,z,u,v,shade]=fn(i/nx,j/ny)
   pos.push(x,y+.017*x,z)
   uv.push(u,v);si.push(head,0,0,0);sw.push(1,0,0,0)
   colors.push(shade,shade,shade)
   if(i&&j){const q=k-nx-2;ix.push(q,q+1,k,q,k,k-1)}
  }
 }
 grid(count(60,30,18,14),count(13,7,5,4),(u,t)=>{
  const a=tau*(u-.5),f=cos(a),s=sin(a)
  const r=cos(1.566*t)**.52*(1-.012*cos(6*a)+.014*sin(a*3+9*t))
  const y=1.383+.085*sin(1.566*t)-.006*smooth(-f)*r
  return [.092*s*r,y,.033+.113*f*r-.002*t,u,.352+.646*t,.91+.045*sin(a*6)]
 })
 grid(count(34,20,12,8),count(9,4,3,2),(u,t)=>{
  const a=u*2-1,w=Math.sqrt(max(0,1-a*a))
  const x=.085*a,z=.07+.059*w+t*(.002+.081*w)
  const y=1.383+.002*w-.021*t*w-.023*t*a*a*w+.002*sin(PI*t)*w-.007*a*a
  return [x,y,z,.139+.326*u,.008+.29*t,t>.95?.49:.88]
 })
 grid(count(34,20,12,8),1,(u,t)=>{
  const a=u*2-1,w=Math.sqrt(max(0,1-a*a))
  const y=1.383-.019*w-.023*a*a*w-.007*a*a
  return [.085*a,y-.003*t,.072+.140*w,.139+.326*u,.298,.61]
 })
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3],['skinWeight',sw,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(ix);g.computeVertexNormals()
 actor.diagnostics.triangles+=(ix.length-m.geometry.index.count)/3;m.geometry.dispose();m.geometry=g
 paint(m.material,'Olga • pepitka i haft',768,256,checks)
 m.material.vertexColors=true;m.material.side=T.DoubleSide
}
// Angular UV from the front crease to the side and back of each leg.
// Folding around the inseam preserves the welded stock rig and weights.
function chino(u,v){
 const y=.025+.85*v,du=abs(u-.5)
 // The canvas grain is already woven into paint(). Two regular lattices
 // here would alias into a check pattern on the curved thighs.
 let s=.976+.009*sin(25*u+6*sin(14*v)+.42*cos(38*v))+.006*sin(83*v+15*cos(10*u))
 const stitch=fract(161*v)<.66
 if(du<.0033)s*=.57
 else if(du<.008)s*=1.09
 else if(du<.011&&stitch)s*=1.33
 if(u<.19&&y>.55){
  const w=smooth((y-.55)/.039)
  s*=1-w*.47*exp(-sq(u/.009))+w*.13*exp(-sq((u-.016)/.009))
  const hook=abs(u-.053*smooth((y-.628)/.043))
  if(y>.628&&hook<.004)s*=stitch?.65:.85
  if(hook<.0019&&y>.628)s*=.83
 }
 if(y>.605&&y<.83&&u<.44){
  const pocket=abs(u-.299-(.799-y)*.91)
  if(pocket<.008)s*=.52+.47*(pocket/.008)
  else if(pocket<.014&&stitch)s*=1.28
 }
 const hem=abs(y-.058)
 if(hem<.0026)s*=hem<.0012?.74:1.13
 return [154*s,130*s,98*s]
}
function trouserCut(g,mat,lod){
 const {position:p,uv}=g.attributes,shades=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x),side=Math.sign(x)
  const dz=z-.012-.029*smooth((y-.254)/.162)+.012*smooth((y-.62)/.12)
  const face=smooth((dz-.014)/.07),front=Math.tanh(18*dz)
  const edge=smooth((a-.035)/.108)
  const hip=smooth((y-.485)/.19)*(1-smooth((y-.752)/.125))
  const crease=exp(-sq((y-.674)/.184))*exp(-sq(a/.080))
  const flare=.010*smooth((.783-y)/.31)+.003*hip
  // Floating cloth from the waistband to the thighs rather than a second
  // skin. Lower the centre seam and take some volume out of the saddle.
  const inseam=exp(-sq((y-.661)/.19))*exp(-sq(a/.032))
  // Keep the outside seam almost straight. On the inner contour move
  // fabric away from the adjacent knee, tapering to zero at the saddle.
  const release=smooth((.656-y)/.071)
  const inner=1-smooth((a-.037)/.139)
  const space=release*inner*(.022+.006*exp(-sq((y-.523)/.11)))
  const width=flare*edge+space-.008*smooth((a-.117)/.072)*exp(-sq((y-.61)/.098))
  const fold=a-.082-.049*smooth((.753-y)/.314)+.006*sin(13*y+side)
  const leg=smooth((.845-y)/.072)*smooth((y-.056)/.195)
  const pleat=leg*(.008*exp(-sq((fold+.017)/.020))-.010*exp(-sq(fold/.015))
     +.005*exp(-sq((fold-.032)/.022))-.004*exp(-sq((fold-.051)/.014)))
  const t=y-.624-.22*(a-.058)+.013*side
  const drape=.009*(exp(-sq(t/.024))-exp(-sq((t+.026)/.021)))*exp(-sq((a-.074)/.080))
  // Deliberately unequal stacks on the two ankles. The side seam receives
  // almost no disturbance. All sharp bends are confined to the front.
  const q=y+.251*(a-.149)*side-.10*dz-.032*side
  const buckle=exp(-sq((a-.144-.42*(y-.147))/.042)-sq((q-.140)/.063))
  const d=.022*exp(-sq((q-.148)/.028))-.023*exp(-sq((q-.191)/.030))
        +.014*exp(-sq((q-.102+.41*(a-.15)*side)/.021))-.013*exp(-sq((q-.082)/.016))
        -.028*buckle
  const ankle=smooth((.33-y)/.221),hem=smooth((.091-y)/.048)
  const cuff=(.009+.004*side)*ankle*cos(49*a+2.6*sin(14*y)+side)
  const frontFolds=face*(pleat+drape+.013*inseam-.007*hip)
  const knee=exp(-sq((y-.433)/.114))
  const sideFall=.0034*sin(11*y+43*dz+side)*edge
  const sx=x+side*(width+sideFall+edge*(.005*ankle*cos(42*y+side+10*dz)-.005*hem))
  const sag=ankle*(.008*sin(32*x+17*z+2.6*side)+.005*cos(39*z-22*y+side))
  const sy=y-.109*crease-.010*hip+sag+.014*buckle*face+.004*hem
  const sz=z+front*(.006*edge+.004*ankle+(d+cuff)*(.29+.61*face)-.010*knee-.009*inner*release)+frontFolds
  p.setXYZ(i,sx,sy,sz)
  const u=atan2(a,dz)/PI
  uv.setXY(i,.001+.998*u,(y-.025)/.85)
  const ao=1+face*(pleat*9+drape*11+d*6-buckle*.075)-.07*hip*(1-edge)-.15*inner*release
  shades.push(ao,ao,ao)
 }
 paint(mat,'Olga • gabardyna i stębnówka',lod?256:512,lod?512:1024,chino)
 g.setAttribute('color',new T.Float32BufferAttribute(shades,3));mat.vertexColors=true
 g.computeVertexNormals();g.computeBoundingSphere()
}
function tailor(actor){
 const old=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head'),neck=actor.skeleton.bones.findIndex(b=>b.name==='Neck')
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const g=m.geometry,mat=m.material,{position:p,skinIndex:si,skinWeight:sw,uv}=g.attributes
  if(/^Akcesoria_|^Wykończenie_|^Przeszycia_nogawek/.test(m.name)||mat.name==='111013'){old.push(m);return}
  if(mat.name==='Góra • cardigan'){
   const shades=[]
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x)
    const sleeve=smooth((a-.162)/.065),body=1-sleeve
    const front=smooth((z-.032)/.047)
    const lower=body*smooth((.982-y)/.193)
    const hem=lower*(-.004+.052*smooth((x+.08)/.21)*front+.007*sin(14*x+8*z))
    const folds=.0037*sin(y*134+29*z+17*x)+.0023*cos(z*83+y*92)
    const neck=smooth((y-1.182)/.061)*(1-front)*(1-smooth((a-.061)/.047))
    const cuff=smooth((.881-y)/.044)*sleeve
    const intensity=1-.135*cuff-.062*lower-.08*exp(-sq((y-.866-.20*x)/.019))*body-.081*smooth((.824-y)/.038)*body
    shades.push(intensity,intensity,intensity)
    const xx=x*(1+.049*body+.132*lower-.18*neck)+sleeve*Math.sign(x)*folds
    const zz=z+body*front*lower*(.008*sin(41*y-17*x)+.005*cos(99*y-23*x))+folds*(sleeve+body*front*smooth((1.12-y)/.17))+.006*lower-.019*lower*(1-front)-neck*z*.24
    p.setXYZ(i,xx,y+hem+folds*sleeve-.024*neck,zz)
    uv.setXY(i,15*(x+.43*z+.002*sin(y*31)),10*(y-.15*z)+sleeve*(a-.12)*4)
   }
   paint(mat,'Olga • miękkie warkocze',256,256,knit)
   g.setAttribute('color',new T.Float32BufferAttribute(shades,3));mat.vertexColors=true
   g.computeVertexNormals();g.computeBoundingSphere()
  }else if(mat.name==='Dół • wide'){
   trouserCut(g,mat,actor.detail)
  }else if(mat.name==='Kapelusz'){
   cap(actor,m,head)
  }else if(mat.name==='Włosy'){
   if(m.name!=='Pasma')old.push(m)
   else hair(actor,m,head,neck)
  }else if(mat.name==='Buty')mat.color.set('#6c4352')
 })
 for(const m of old){actor.diagnostics.triangles-=m.geometry.index.count/3;actor.diagnostics.draws--;m.removeFromParent();m.geometry.dispose();m.material.dispose()}
}
function hair(actor,m,head,neck){
 const pos=[],uv=[],si=[],sw=[],ix=[],colors=[]
 const [nx,ny]=[[88,39],[39,19],[24,14],[18,10]][actor.detail]
 const chest=actor.skeleton.bones.findIndex(b=>b.name==='Spine2')
 function strand(x,y,z,u,v,shade){
  const blend=smooth((1.315-y)/.115),tip=.68*smooth((1.254-y)/.115)
  pos.push(x,y,z);uv.push(u,v);colors.push(shade,shade,shade)
  si.push(head,neck,chest,0);sw.push(1-blend,blend-tip,tip,0)
 }
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const t=j/ny,u=i/nx
  const y=1.46-.31*t
  const crown=Math.sqrt(max(.00014,1-sq(max(0,(y-1.361)/.103))))
  const part=1.03*smooth((1.421-y)/.077)
  const a=part+(tau-2*part)*u,side=sin(a),f=cos(a)
  const low=smooth((1.319-y)/.132),tips=smooth((1.228-y)/.106)
  const front=smooth((f-.07)/.36)
  const wave=sin(a*16+t*9+1.3*sin(13*t))+.34*cos(a*33+12*t)
  const dy=low*(.013*cos(a*13)+.015*front+.006*sin(a*22))+.034*low*(1-front)*smooth((f+.4)/.37)
  const x=side*crown*(.082+low*.035+.004*wave)+low*.009*sin(18*t+2*a)
  const z=.035+f*crown*(.102+low*.048+.003*wave)+low*(.029*front+.008*cos(4*a+26*t))
  const k=pos.length/3,shade=.86+.156*wave+.069*sin(43*a)-.1*tips
  strand(x,y+dy,z,u*4,t,shade)
  if(i&&j){const q=k-nx-2;ix.push(q,k,q+1,q,k-1,k)}
 }
 addWaves({level:actor.detail,nx,ny,pos,ix,strand})
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3],['skinWeight',sw,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(ix);g.computeVertexNormals()
 actor.diagnostics.triangles+=(ix.length-m.geometry.index.count)/3;m.geometry.dispose();m.geometry=g
 paint(m.material,'Olga • kasztanowe fale',192,192,(u,v)=>{
  const f=.89+.09*cos(28*tau*u+sin(11*v))+.09*cos(5*tau*u+.82*sin(13*v))+.055*sin(67*tau*u)+.118*v
  return [98*f,41*f,26*f]
 })
 m.material.vertexColors=true;m.material.roughness=.65;m.material.side=T.DoubleSide
}
