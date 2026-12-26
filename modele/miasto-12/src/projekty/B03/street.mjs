import * as T from 'three'
import {camisole} from '../B04/camisole.mjs'
import {createEngine,bySource} from '../../engine.mjs'
import {surfaceFit} from "../../surface-fit.mjs"
import {garment} from '../A07/gear.mjs'
import {project} from '../D15/cloth.mjs'
import {textiles} from './textiles.mjs'
const busy=new Map()
export async function make(read,detail,source,settings){
 const {id}=source,model=await read(id+(detail?'-daleko':'')+'.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(id))bySource.set(id,source)
 busy.set(id,1+(busy.get(id)||0))
 let actor
 try{
  actor=await engine.create(settings,{detail})
  const map=new Map()
  actor.rig.traverse(m=>{if(m.isSkinnedMesh)map.set(m.material.name,m)})
  const anatomy={id,skin:map.get('Cera'),top:map.get('Góra • '+source.top),bottom:map.get('Dół • '+source.bottom),
   eye:pivot(actor,'LeftEye').y,hip:pivot(actor,'Hips').y,neck:pivot(actor,'Neck').y}
  tailor(actor,anatomy)
  actor.root.name=id+'_'+source.label
  actor.sample(0,'pose','happy',.16)
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{
  const n=busy.get(id)-1
  if(n)busy.set(id,n)
  else {busy.delete(id);if(bySource.get(id)===source)bySource.delete(id)}
 }
}
const {sin,cos,min,max,abs,PI}=Math,tau=2*PI
const clip=t=>min(1,max(0,t)),smooth=t=>clip(t)**2*(3-2*clip(t)),bell=t=>Math.exp(-t*t)
const V=(...a)=>new T.Vector3(...a)
const pivot=(a,k)=>V().setFromMatrixPosition(a.skeleton.boneInverses[a.skeleton.bones.findIndex(b=>b.name===k)].clone().invert()).multiplyScalar(1000)
function tailor(actor,anatomy){
 textiles(actor,anatomy)
 trim(actor,anatomy);jewels(actor,anatomy);tendrils(actor,anatomy)
}
function finish(layer,id,key){
 const m=layer.build()
 m.name=id+'_'+m.name.slice(4)
 delete m.userData.marta
 if(key)m.userData.switch=key
 return m
}
function trim(a,{id,skin,top,bottom,neck,eye,band}){
 const k=eye/1350,d=a.detail,zip=id==='C09',red=id==='B04',count=[32,20,15,12][d]
 const contact=surfaceFit(a,m=>m===skin||m===top,eye*.74,neck+53,124)
 const strap=garment(a,'Ramiączka',zip?'Stójka':'Lamówka','')
 const base=zip?0x20202f:red?0xfffcf4:0x1d1b20
 const touch=(p,dir,h=2.2,r=35)=>{
   const hit=contact(p,dir,r)
   return [...(hit?.point??p).addScaledVector(dir.normalize(),h).toArray(),hit?.weights??'Spine2']
 }
 if(red)camisole(a,{skin,top,neck})
 else for(const s of [-1,1]){
  const ribbon=new T.CatmullRomCurve3([
    [79,-127,108],[79,-113,99],[79,-99,91],[79,-80,83],[80,-61,72],
    [80,-40,62],[80,-20,47],[81,-10,27],[82,-4,5],[84,-3,-16],
    [85,-12,-35],[86,-32,-53],[88,-71,-66],[89,-102,-71]
  ].map(p=>V(...p)))
  const path=(u,v)=>{
   const p=ribbon.getPointAt(u),dy=sin(PI*u),dz=cos(PI*u)
   const x=(p.x-(v-.5)*(zip?25:12))*s*k
   const target=V(x,neck+p.y*k,p.z*k),dir=V(0,dy,dz)
   const hit=touch(target,dir,2,24)
   // Keep the strap continuous across the seams between back and front.
   hit[1]=target.y+.38*(hit[1]-target.y)+2.4*bell((u-.505)/.14)
   hit[2]=target.z+.43*(hit[2]-target.z)
   return hit
  }
  const width=[14,11,7,5][d]
  // Wrap from the front panel to the back under the arms. Preserve the
  // torso weights where the edge follows the underlying skin exactly.
  strap.grid(width,d?4:8,(u,v)=>{
   const th=(u-.5)*2.76,dx=cos(th),dz=sin(th)
   const topEdge=(zip?.784:red?.788:.777)+.021*dz*dz
   const bottomEdge=top.geometry.boundingBox.min.y*1000+.5
   const y=bottomEdge+(eye*topEdge-bottomEdge)*v
   const taper=1-smooth((abs(dz)-.71)/.29)
   const rx=(.069+.014*v+.006*dz*dz)*(red?.977:zip?1.013:1.0)
   const rz=(.051+.015*v+.003*max(0,dz)*v)*(dz>0?1.04:1.0)
   const x=s*eye*dx**.61*rx
   const z=eye*(.028-.003*v+Math.sign(dz)*abs(dz)**.85*rz)
   const q=touch(V(x,y,z),V(s*dx,0,dz),2.6,22)
   const mix=.73-.6*taper
   return [x+(q[0]-x)*mix,y,z+(q[2]-z)*mix,q[3]]
  },(u,v)=>v===0||v===1?(red?0xeedcd9:0x14141c):base)
  strap.grid(count,d>1?2:3,path,(u,v)=>v===0||v===1?(red?0xeedcd9:0x14141c):base)
 }
 if(zip){
  for(const s of [-1,1]){
   const ray=project(skin.geometry,'x',v=>v.y>eye*.799&&v.y<neck+29)
   strap.grid([20,11,8,7][d],[7,4,3,2][d],(u,v)=>{
     const x=s*k*(44+v*48),z=k*(15+(u-.5)*(137-20*v))
     const p=ray(x,neck+45,z,0,-1,0,-4.8)
     return p
   },base)
  }
  strap.grid(count+4,[10,8,6,5][d],(u,v)=>{
   const th=tau*u,dx=sin(th),dz=cos(th)
   const target=V(81*dx*k,neck-107*k,(15+dz*(90+6*dz))*k)
   const high=V(63*dx*k,neck+26*k,(13+dz*56)*k)
   const w=smooth(v/.96),pt=target.lerp(high,w),f=1-smooth((v-.55)/.4)
   pt.y=neck+(-107+133*v)*k
   const dir=V(dx,f*.49,dz)
   const q=touch(pt,dir,4.2,32)
   if(v>.73){q[0]=pt.x;q[1]=pt.y;q[2]=pt.z}
   return q
  },(u,v)=>v===1?0x15141a:base)
  finish(strap,id)
  const ray=project(top.geometry,'y')
  const crest=garment(a,'Ekspres','Stal grafitowa','',{metalness:.3,roughness:.5})
  const tail=project(a.rig.getObjectByName(id+'_Ramiączka').geometry,'y')
  const center=(x,y)=>{
    const over=tail(x,y,250,0,0,-1,-3.7)
    if(y>neck-69*k)return over
    const under=ray(x,y,250,0,0,-1,-3.3)
    return y<neck-106*k||under[2]>over[2]?under:over
  }
  crest.grid(count,d>1?2:4,(u,v)=>center(9*(v-.5),neck+(24-183*u)*k),(u,v)=>v===.5?0x555462:0x16161f)
  crest.thread(5,5,t=>{const p=center(2*t,neck+(17-25*t)*k);p[2]+=4;return p},2.4,0x646270)
  finish(crest,id)
 }else if(!red)finish(strap,id)
 if(id==='B03'){
   const silver=garment(a,'Księżyc','Srebro','',{metalness:.48,roughness:.31})
   const arc=u=>{
    const f=tau*u,dx=sin(f),dz=cos(f)
    const q=touch(V(59*dx*k,neck+(-17-55*dz-23*dz*dz)*k,(19+72*dz+8*dz*dz)*k),V(.4*dx,.51,dz),3)
    // The low base has a flatter neckline than the source.
    if(d)q[2]+=smooth((dz-.08)/.38)*(3.1+3.3*smooth((abs(dx)-.22)/.48))
    return q
   }
   silver.thread(count+4,4,arc,1.42,0xf5ebd8)
   const p=arc(0)
   silver.thread(15,4,t=>[p[0]+sin(tau*t)*6,p[1]-7+cos(tau*t)*7,p[2]+3,p[3]],1.62,0xffefd7)
   finish(silver,id,'necklace')
 }
 if(red){
  const front=project(bottom.geometry),cord=garment(a,'Sznurówki','Bawełna','')
  for(const s of [-1,1]){
   const at=(x,y,z)=>front(x*s,band-y,250,0,0,-1,-z)
   cord.thread(count,4,t=>at(9+7*sin(4*t+s*.43)+7*t,18+(s>0?161:196)*t,6+3*t),t=>2.8-.39*t,0xf8efe2)
   cord.thread(15,4,t=>at(5+35*sin(PI*t),16+10*sin(tau*t)-4*sin(PI*t),7+3*sin(PI*t)),2.68,0xfff6e8)
  }
  finish(cord,id,'drawstring')
 }
}
function jewels(a,{id,eye}){
 const d=a.detail,h=eye/1350
 if(id!=='B04'){
  const b=garment(a,'Bransoletki','Bransolety','',{metalness:.48,roughness:.31})
  for(const side of ['Left','Right']){
   const wrist=pivot(a,side+'Hand'),axis=pivot(a,side+'ForeArm').sub(wrist).normalize()
   const x=V(0,0,1).cross(axis).normalize(),z=axis.clone().cross(x)
   const colors=id==='C09'?[0xf5ce89,0xe9e9ee,0xc79946]:[0x4a3733,0xe6cfb2,0xa18b69]
   for(let j=0;j<(side==='Right'&&id==='B03'?1:3);j++){
    const r=(20.7+j*1.35)*h
    b.thread([24,15,10,8][d],d?3:5,t=>{
     const pt=wrist.clone().addScaledVector(axis,(13+j*6.4+sin(t*tau+j)*1.6)*h)
      .addScaledVector(x,r*sin(tau*t)).addScaledVector(z,r*cos(tau*t))
     return [...pt.toArray(),side+'ForeArm']
    },j===1?1.52:2.5,colors[j],axis)
   }
  }
  finish(b,id,'bracelets')
 }
 if(id!=='B03'){
  const mesh=a.rig.getObjectByName('Earrings')
  if(mesh){
   const g=mesh.geometry,p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=id==='B04'?.49:.66
    p.setXYZ(i,x*k+Math.sign(x)*.077*h*(1-k),y*k+(eye*.001-.029)*(1-k),z*k+.028*(1-k))
   }
   p.needsUpdate=true;g.computeBoundingSphere()
   mesh.material.color.setHex(0xfcd28c);mesh.userData.switch='earrings'
  }else{
   const b=garment(a,'Koła','Złoto','',{metalness:.52,roughness:.32})
   for(const s of [-1,1])b.thread(12,4,t=>[s*(77*h+8*sin(tau*t)),eye-39+12*cos(tau*t),28+6*sin(tau*t)],2.3,0xfcd28c)
   finish(b,id,'earrings')
  }
 }
 if(id==='B04'){
  const g=a.rig.getObjectByName('Hair_mermaid')?.geometry
  if(!g)return
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=smooth((eye*.001-.041-y)/.357)
    const side=Math.sign(x),front=smooth((z-.018)/.071)
    const tuck=bell((y-eye*.001+.036)/.086)*smooth((abs(x)-.067)/.029)
    const drop=eye*.001-y
    const sweep=front*bell((drop+.013)/.042)*smooth((x+.005)/.04)
    const w=smooth((drop+.02)/.107),crest=sin(41*drop+side+16*z)
    p.setXYZ(i,x*(1-.06*u)+side*(.018*u*front-.01*tuck)-.014*sweep+.004*w*crest,
     y+(.196+.213*front+(side<0?.087:-.055))*max(0,drop-.01)*smooth(drop/.06)-.008*sweep,
     z-.014*u-.028*tuck-front*(.033*bell((drop-.231)/.124)+.008*smooth((drop-.296)/.051))+.01*sweep+.007*w*sin(42*drop+23*x))
  }
  // Soft waves after shortening a long hairstyle. Average along each
  // lock only, so the part, ends, silhouette and longitudinal grooves
  // remain distinct. The u-coordinate is constant along a strand.
  const neighbors=Array.from({length:p.count},()=>new Set())
  const ix=g.index.array,uv=g.attributes.uv
  for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){
   const k=ix[i+j],l=ix[i+(j+1)%3]
   if(abs(uv.getX(k)-uv.getX(l))<.0005){
    neighbors[k].add(l);neighbors[l].add(k)
   }
  }
  const buffer=p.clone()
  for(let pass=0;pass<[8,4,2,1][a.detail];pass++){
   buffer.array.set(p.array)
   for(let i=0;i<p.count;i++){
    const pair=neighbors[i]
    if(pair.size!==2)continue
    const [j,k]=pair,q=.355*smooth((eye*.001+.015-p.getY(i))/.069)
    for(const axis of [0,2]){
     const x=buffer.getComponent(i,axis)
     p.setComponent(i,axis,x+q*(buffer.getComponent(j,axis)+buffer.getComponent(k,axis)-2*x))
    }
   }
  }
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),drop=eye*.001-p.getY(i),s=Math.sign(x)
   const f=smooth((z-.024)/.067)*smooth((drop+.02)/.084)
   const phase=drop*(s>0?53:61)+s*.95+12*(z-.11)
   p.setX(i,x+f*(.008*sin(phase)+s*.005))
   p.setZ(i,z+f*(.011*cos(phase)+.015))
   p.setY(i,p.getY(i)-f*(s>0?.037:.011))
  }
  p.needsUpdate=true;g.computeBoundingSphere()
  g.computeVertexNormals()
 }
}
function tendrils(a,{id,eye}){
 if(id==='C09'||a.detail>1)return
 const fibres=id==='B04'?a.rig.getObjectByName('Hair_mermaid')?.material.map:null
 const b=garment(a,'Pasma','Pasma • pasemka','',{roughness:.62,map:fibres}),blonde=id==='B03',k=eye/1350
 const highlights=blonde?[0xc8a271,0xe5c48e,0xd8af77,0xe5c69d]:[0xbe8954,0xd9a96f,0xa6673c,0x966438]
 const n=a.detail?16:27
 const strand=(s,index,points,r,shade=1)=>{
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>V(s*x*k,eye+y*k,z*k)))
  const sides=a.detail?4:blonde?8:12
  const path=Array.from({length:n+1},(_,i)=>{
   const t=i/n,p=curve.getPointAt(t),d=curve.getTangentAt(t)
   const normal=V(.51*s,0,1).cross(d).normalize(),depth=d.clone().cross(normal)
   const tip=1-.977*t**2.5
   return {p,normal,depth,w:r*(blonde?(.53+.47*smooth(t*6)):(.09+.91*smooth(t*5)))*tip}
  })
  b.grid(n,sides,(u,v)=>{
   const {p,normal,depth,w}=path[Math.round(u*n)]
   const pt=p.clone().addScaledVector(normal,w*cos(tau*v)).addScaledVector(depth,w*(blonde?.49:.37)*sin(tau*v))
   const weight=.69*smooth((eye-53-pt.y)/128)
   return [...pt.toArray(),'Head','Spine2',weight,blonde?u:v*.41,blonde?v:u,shade*(blonde?.80+.20*smooth(u*3):(.43+.67*smooth(u*2.9))*(.92+.08*cos(v*tau*5)))]
  },(u,v)=>highlights[(index+Math.round(v*sides)%sides)%4])
 }
 for(const s of [-1,1]){
  const lead=s<0
  if(blonde){
   strand(s,1,[[30,59,114],[60,51,110],[75,26,88],[78,3,73],[69,-17,77],[73,-37,80],[82,-67,78],[73,-94,79]],lead?10:6)
   strand(s,0,[[50,50,98],[77,27,83],[84,3,66],[78,-24,52],[76,-47,59],[82,-62,64],[77,-80,64]],lead?7:4)
   if(lead)strand(s,0,[[24,59,117],[58,49,116],[67,31,104],[69,10,89],[66,-10,86],[78,-30,92],[85,-52,91],[81,-70,86]],2.1,1.08)
   strand(s,1,[[79,8,7],[78,-22,2],[77,-52,9],[87,-74,31],[90,-91,59],[77,-115,75],[74,-133,85],[80,-158,94],[92,lead?-186:-166,105]],lead?8.2:13)
   if(!lead)strand(s,0,[[78,2,11],[81,-30,11],[85,-65,30],[88,-85,63],[76,-114,82],[64,-136,91],[74,-157,101],[72,-171,109]],6.5)
  }else if(!lead){
   // Wind-swept part, a loose loop under the cheek and a tapered
   // highlight. Keep the lower locks weighted to the shoulders.
   strand(s,3,[[-25,74,119],[-14,63,141],[11,62,148],[26,47,146],[41,19,141],[62,0,131]],10)
   strand(s,2,[[-21,76,120],[-8,69,144],[1,67,148],[19,64,151],[32,52,153],[39,24,148],[53,3,140],[76,-14,135],[84,-36,121],[74,-65,120],[82,-84,118]],14)
   strand(s,1,[[-11,74,141],[8,67,140],[25,62,155],[32,35,154],[46,7,152],[69,-11,140],[77,-23,136],[78,-38,129],[69,-63,124]],4.3)
   strand(s,3,[[23,74,122],[46,48,125],[65,36,142],[80,11,132],[76,-14,133],[87,-37,116],[92,-60,99],[81,-96,120],[94,-139,122],[85,-166,122]],12)
   strand(s,2,[[79,33,121],[93,7,111],[86,-35,117],[98,-61,116],[95,-96,138],[108,-124,121],[97,-157,135],[110,-185,137],[93,-225,143]],10)
   strand(s,1,[[78,19,78],[89,-6,111],[91,-37,95],[78,-59,123],[74,-80,127],[88,-109,123],[79,-145,118],[90,-176,127],[72,-198,145]],6)
  }else{
   strand(s,1,[[19,58,136],[51,53,134],[74,28,125],[76,6,117],[68,-20,113],[77,-42,113],[73,-56,112]],6)
   strand(s,2,[[63,40,120],[86,27,110],[85,-4,102],[93,-27,95],[82,-56,93],[84,-76,113],[75,-106,105],[84,-126,104],[74,-146,114]],9)
   strand(s,3,[[72,23,106],[81,-7,122],[72,-34,129],[85,-52,128],[76,-76,126],[83,-99,135],[82,-116,135],[71,-134,135],[79,-153,139]],7)
   strand(s,0,[[88,22,88],[97,-4,83],[87,-32,102],[91,-59,96],[80,-85,112],[86,-107,102],[74,-128,110]],4.1)
  }
 }
 finish(b,id)
}
