import {form,line,color,smooth,project,profile,wrist,oval} from '../C06/racing.mjs'
import {shield} from '../C07/shield.mjs'
const {abs,PI,sin,cos,min,max}=Math,tau=2*PI

function helmet(a){
 const d=a.detail,m=form(a,'D10_Kask','Kask • Północ')
 const ice=color('#b9c0bd'),rim=color('#394045'),voidc=color('#15161c')
 const n=[52,32,20,14][d],k=[16,10,7,5][d]
 // Cover the occiput and extend only the rear of the shell into a shallow tail.
 const shell=(angle,t,h=0)=>{
  const u=t*PI*.5,c=cos(u)**.77,f=cos(angle),rear=smooth(-f)
  const base=1474+24*f-24*rear+9*Math.sin(angle)**4
  const ridge=.98+(.021*cos(8*angle)+.014*cos(16*angle))*sin(PI*t)
  return [sin(angle)*c*(98+h)*ridge,base+(1608-base+h)*sin(u),30+c*f*(124+18*rear+h)*ridge]
 }
 m.panel(n,k,(u,v)=>shell(tau*u,v),(u,v)=>ice.clone().multiplyScalar(.85+.16*Math.sin(PI*v)+.065*cos(8*tau*u)))
 m.panel(n,1,(u,v)=>shell(tau*u,0,1-22*v),rim)
 m.panel(n,2,(u,v)=>shell(tau*u,.055*v-.042,-2+.8*v),voidc)
 for(const s of [-1,1]){
  const vent=(angle,start,span,width)=>{
   m.panel(d?6:11,d?2:4,(u,v)=>{
    const phase=sin(PI*u)**.52
    return shell(s*(angle+(v-.5)*phase*width+.048*sin(PI*u)),start+span*u,1.9)
   },(u,v)=>v===0||v===1?rim:voidc)
  }
  vent(.27,.1,.76,.101);vent(1.97,.09,.59,.22)
  if(d<2){vent(1.42,.51,.39,.099);vent(2.72,.1,.63,.24)}
  for(const a0 of [.69,1.12]){
   m.panel(d?6:12,3,(u,v)=>shell(s*(a0+.316*u),.062+.052*u+.074*v*sin(PI*u)**.43,2.1),
    (u,v)=>v===0?rim:voidc)
  }
  const tape=(points,width)=>{
   m.panel(points.length-1,2,(u,v)=>{
    const [x,y,z]=points[Math.round(u*(points.length-1))]
    return [s*(x+.72*sin(PI*v)),y,z+(v-.5)*width]
   },v=>voidc)
  }
  tape([[82,1499,81],[77,1454,73],[71,1419,64],[62,1401,62]],12)
  tape([[81,1465,-18],[76,1436,15],[62,1401,62]],12)
  line(m,[[s*62,1402,62],[s*48,1375,72],[s*25,1358,87],[0,1354,91]],5.8,voidc,d?4:9,d?4:6)
  oval(m,[s*63,1400,62],[5,7,10],rim,d?6:10)
 }
 oval(m,[15,1357,90],[13,7,7],rim,d?6:10)
 return m.finish({roughness:.36,metalness:.14})
}
function emblem(a,shirt,pants){
 const mesh=form(a,'D10_Smuga','Termotransfer • Łuk')
 const front=project(shirt.geometry,'y',p=>p.z>35&&abs(p.x)<151)
 const projectXY=(x,y)=>front(x,y,5,0,0,1,2.64)
 const d=a.detail,white=color('#f4f4f1')
 // Two interrupted orbits and a tiny three-line signature.
 for(const s of [-1,1]){
  mesh.panel([32,19,12,8][d],d>1?2:5,(u,v)=>{
   const angle=(u-.5)*PI
   const x=s*(7+(81+v*(s===1?9:32))*cos(angle))
   const y=1167+(17+11*v)*sin(angle)+3*s*cos(angle)-s*3*u*v
   return projectXY(x,y)
  },white)
 }
 if(d<3){
  for(let i=0;i<3;i++)mesh.panel(4,1,(u,v)=>projectXY(61+u*(37-8*i)+5*i,1221-4*i+1.91*v),white)
  for(const [x,y,z,w] of [[55,1225,55,1215],[55,1215,60,1215],[52,1218,57,1221]]){
   mesh.panel(1,1,(u,v)=>projectXY(x+(z-x)*u+1.5*v,y+(w-y)*u+1.3*v),white)
  }
  const thigh=project(pants.geometry,'y',p=>p.x< -75&&p.z>35)
  // Reflective strokes move with the thigh above the bonded gripper.
  for(let i=0;i<6;i++)mesh.panel(3,1,(u,v)=>thigh(-142-3*i+u*(11-i*.8)+2*v,637+i*5+5*u+1.9*v,
    28,0,0,1,1.9),color('#c5beb0'))
  if(d<2)for(const s of [-1,1]){
   const outer=project(pants.geometry,'y',p=>p.x*s>91)
   mesh.panel(2,18,(u,v)=>outer(s*101,603+241*v,49+13*sin(PI*v)+3.3*u,s,0,0,1.3),
    u=>color(u===.5?'#695e55':'#362e2a'))
   const knee=project(pants.geometry,'y',p=>p.x*s>32&&p.y<715)
   const edge=d?614:627
   mesh.panel(d?14:28,2,(u,v)=>{
    const theta=tau*u,ox=s*sin(theta),oz=cos(theta)
    return knee(s*111,edge+2*v+2*ox,47,ox,0,oz,1.12)
   },(u,v)=>color(v===.5?'#615b55':'#3e3836'))
  }
 }
 mesh.finish({roughness:.58})
}
export function equipment(a,{top,pants}){
 emblem(a,top,pants)
 const visor=shield(a,true)
 const setVisor=profile(visor,(x,y,z)=>{
  const side=smooth((133-z)/95)
  return [x*(1.105+.17*side),y+56-26*side,168+(z-139)*1.17-.08*(y-1461)]
 })
 const braid=a.rig.getObjectByName('Hair_braid')
 const g=braid.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const tail=smooth((-z-.056)/.072)*smooth((1.48-y)/.098)
  const curl=smooth((1.42-y)/.31)
  p.setXYZ(i,x+tail*(.058*curl+.009*sin(13*curl)),y+tail*(.037*curl),z+tail*(.011*sin(8*curl)))
 }
 const setHair=profile(braid,(x,y,z)=>{
  const tuck=smooth((y-1431)/73)*smooth((z+124)/85)
  return [x*(1-.175*tuck),y-23*tuck,29+(z-29)*(1-.166*tuck)]
 })
 return {groups:{helmet:[helmet(a)],shades:[visor],band:[wrist(a,'Right','D10_Gumka')]},
  fit({helmet}){setHair(helmet);setVisor(helmet)}}
}
