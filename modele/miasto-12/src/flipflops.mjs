import {pivot} from './sculpt.mjs'
import {form,smooth,bell,color} from './projekty/D15/cloth.mjs'
const {sin,cos,PI,abs,sign}=Math
const tau=2*PI,pow=(t,p)=>sign(t)*abs(t)**p

// Last in millimetres. The upper edge of each section follows the instep
// while the underside rolls from Achilles to heel, arch and forefoot.
export function flipflops(a,{scale=1,strap=0x291e1a,sole=0x362922,edge=0xc79055,nails=0xe6a28e}={}){
 const d=a.detail,part=form(a,'Japonki','Guma'),remove=[]
 let skin
 a.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(m.material.name==='Cera'){
   // The old shoes baked a dark sock shadow into the leg vertices.
   // Fade it out where the sandal exposes the ankle.
   const {position:p,color:c}=m.geometry.attributes
   const warm=[.92,.88,.86]
   if(c)for(let i=0;i<c.count;i++){
    const t=smooth((.249-p.getY(i))/.069)
    if(t)for(let j=0;j<3;j++){
     const v=c.getComponent(i,j)
     c.setComponent(i,j,v+(warm[j]-v)*t)
    }
   }
   if(c)c.needsUpdate=true
   skin=m.material.color.clone().multiply(color(scale>1?0xc9a798:0xc89377))
  }
  if(/^(Obuwie_|Buty_i_skarpety_)/.test(m.name))remove.push(m)
 })
 const oldMaterials=new Set()
 for(const m of remove){
  m.removeFromParent()
  a.diagnostics.draws--
  a.diagnostics.triangles-=(m.geometry.index?.count??m.geometry.attributes.position.count)/3
  m.geometry.dispose()
  oldMaterials.add(m.material)
 }
 for(const m of oldMaterials)m.dispose()
 const n=[36,20,14,10][d],sections=[16,10,8,6][d]
 const roll=z=>4*smooth((z-104)/52)
 for(const s of [-1,1]){
  const side=s===1?'Left':'Right',k=scale
  const joint=name=>a.skeleton.bones.findIndex(b=>b.name===side+name)
  const ankle=pivot(a.skeleton,side+'Foot').multiplyScalar(1000)
  const foot=joint('Foot'),toe=joint('ToeBase'),leg=joint('Leg')
  const pos=(x,y,z)=>{
   const up=smooth((y-53)/50),bend=smooth((z-55)/53)
   return [ankle.x+s*k*(x+.066*z),k*y,ankle.z+k*z,[[foot,(1-up)*(1-bend)],[toe,bend*(1-up)],[leg,up]]]
  }
  // Slim rolled rim, pinched through the medial arch, wider at the ball.
  const profile=d===0?[[0,0],[.94,0],[.99,1],[1,3],[1,6],[1,8],[.98,11],[.93,12],[0,12]]:
   d===1?[[0,0],[.97,0],[1,5],[.98,11],[0,12]]:[[0,0],[1,0],[1,11],[0,12]]
  part.panel(n,profile.length-1,(u,v)=>{
   const [r,h]=profile[Math.round(v*(profile.length-1))]
   const t=tau*u,z=56+105*r*pow(cos(t),.83)
   const w=34+10*smooth((z-5)/66)-5*bell((z-25)/27)
   const x=r*w*pow(sin(t),.76)+5*bell((z-35)/38)-3*smooth((z-111)/45)
   const end=z-.23*x*smooth((z-108)/39)
   return pos(x,h+roll(end),end)
  },(u,v)=>color(d===0&&v===.5||d===1&&v===.5?edge:sole).multiplyScalar(.73+.28*v))
  // rx, centre x, bottom y/z, top y/z. End of shin is inside the leg.
  const rings=[
   [17,1,k>1?169:124,-24,k>1?169:124,19],
   [21.6,2,91,-32,91,29],[21.5,2,69,-34,74,34],
   [22,2,37,-39,65,47],[23,2,19,-34,54,60],
   [25,3,12,-21,48,72],[26,4,11,0,42,82],
   [27,5,12,24,39,92],[31,4,12,51,37,100],
   [35,2,11,73,35,107],[37,1,11,96,32,111],
   [32,0,14,113,28,114],[26,0,20,117,21,117]]
  if(d>1)rings.splice(11,2,[34,-1,13,121,31,123],[27,-5,15,139,28,139],[13,-13,20,149,22,149],[0,-14,21,150,21,150])
  const indices=d===0?rings.map((_,i)=>i):d===1?[0,1,2,3,5,7,9,10,12]:d===2?[0,1,3,5,7,9,11,12,14]:[0,2,4,6,9,11,14]
  part.panel(sections,indices.length-1,(u,v)=>{
   const [r,x,yl,zl,yh,zh]=rings[indices[Math.round(v*(indices.length-1))]]
   const t=tau*u,alpha=.5+.5*pow(cos(t),.87),z=zl+alpha*(zh-zl)
   const arch=7*bell((z-32)/29)*(1-sin(t))*(1-alpha)
   return pos(x+r*sin(t),yl+(yh-yl)*alpha+arch,z)
  },(u,v)=>skin.clone().multiplyScalar((1+v*(.105*cos(tau*u)-.24))))
  // Individual toes on near rigs. Lacquer sits on the nail bed only.
  if(d<2){
   const oval=(x,y,z,rx,ry,rz,shade,n,m)=>part.panel(n,m,(u,v)=>{
    const t=tau*u,b=PI*v,r=sin(b)
    return pos(x+rx*r*cos(t),y+ry*r*sin(t),z-rz*cos(b))
   },shade)
   for(const [x,w,tip,h] of [[-24,10.4,152,10.6],[-5.8,7.5,149,8.4],[8.5,6.6,143,7.5],[21,6,136,6.7],[31.6,5.1,126,6.1]]){
    const len=(tip-100)/2,y=13+h+roll(tip)*.78
    oval(x,y,tip-len,w,h,len,skin,d?5:9,d?3:6)
    if(!d)oval(x,y+h*.79,tip-w*.89,w*.68,1.34,w*.59,color(nails),7,3)
   }
  }
  const ends=d===0?10:d===1?6:4,steps=d===0?12:d===1?7:4
  // Y strap and toe plug share the same flex weights as the sole.
  part.panel(ends,1,(u,v)=>pos(-13+2.35*sin(tau*u),12+26*v,124+2.5*cos(tau*u)),color(strap))
  for(const branch of [-1,1]){
   part.panel(steps,d===0?8:4,(u,v)=>{
    const t=tau*v,ang=u*PI*.52
    const x=-13+(branch*32+16)*sin(ang)
    const z=124-89*u+6*sin(PI*u)
    const y=36+12*sin(PI*u)-25*u**3+roll(z)
    const w=6.2*pow(cos(t),.66),h=2.2*pow(sin(t),.72)
    return pos(x+branch*(w*cos(ang)+h*sin(ang)),y+h*cos(ang)-w*sin(ang),z+w*.47)
   },(u,v)=>color(!d&&u===1/12?edge:strap).multiplyScalar(.94+.1*sin(tau*v)))
  }
 }
 part.finish({roughness:.73})
}

