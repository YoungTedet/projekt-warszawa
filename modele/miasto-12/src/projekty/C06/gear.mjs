import {form,line,color,oval,project,profile,smooth,weave} from './racing.mjs'
import {ink} from './ink.mjs'
const {abs,sin,cos,min,max,PI,sign}=Math,tau=2*PI
const edge=x=>1688+23*cos(x)-19*max(0,-cos(x))

function cap(a){
 const d=a.detail,m=form(a,'C06_Czapka','Siatka • Nurt')
 const blue=color('#214db3'),navy=color('#1b2f6d'),thread=color('#fcf2ce')
 const shell=(angle,t,h=0)=>{
  const u=t*PI*.5,c=cos(u)**.65,s=sin(u),f=cos(angle)
  const tuck=sin(t*PI)*(2.2*sin(6*angle+1.25)+cos(11*angle+7*t))
  const y=edge(angle)
  return [sin(angle)*c*(95+h+tuck),y+(1805-y)*s+s*(h+tuck),50+c*f*(116+h+tuck)+8*f*(1-t)]
 }
 const n=[12,7,5,4][d],rows=[12,8,5,4][d]
 for(let j=0;j<6;j++){
  const angle=u=>(j+u-1)*tau/6
  m.panel(n,rows,(u,v)=>shell(angle(u),v),(u,v)=>blue.clone().multiplyScalar((j<2?1:.75)+.13*sin(PI*u)-.08*sin(4*PI*v)),
   (u,v)=>[(j<2?.04:.58)+u*.36,v*.67])
  if(d<2)m.panel(2,rows,(u,v)=>shell(angle(u*.023),v,1.1),(u,v)=>u===.5?blue:navy)
 }
 m.panel(n*6,2,(u,v)=>shell(tau*u,0,1.2).map((a,i)=>i===1?a-2+6*v:a),navy)
 m.panel(n*6,1,(u,v)=>shell(tau*u,0,1-18*v).map((a,i)=>i===1?a-2:a),navy)
 const peak=(u,v,h=0)=>{
  const t=2*u-1,q=1-t*t
  return [t*(88+3*sin(PI*v)-5*v),1711-18*t*t-v*(7+8*t*t)+1.2*sin(PI*v)+h,89+79*q+v*(22+26*q+30*Math.sqrt(max(0,q)))]
 }
 m.panel(n*2,d?3:6,peak,blue)
 m.panel(n*2,1,(u,v)=>peak(u,1,-v*3),navy)
 m.panel(n*2,3,(u,v)=>peak(u,v,-3),navy)
 for(const i of [0,1])m.panel(3,1,(u,v)=>peak(i,u,-v*3),navy)
 if(!d)for(let k=0;k<4;k++)m.panel(22,1,(u,v)=>peak(u,.947-.066*k+.009*v,.4),color('#6085dc'))
 oval(m,[0,1804,50],[6,3.8,6],blue,d?6:14)
 // A comet over a hand-lettered name, embroidered along the panel.
 const stitch=(x,y)=>shell(x/92,Math.asin((y+43)/94)*2/PI,1.85)
 const letters=[
 [[0,0],[0,16],[9,0],[9,16]],[[0,16],[0,3],[2,0],[7,0],[9,3],[9,16]],
 [[0,0],[0,16],[8,16],[10,14],[10,10],[8,8],[0,8],[4,8],[10,0]],
 [[0,16],[10,16],[5,16],[5,0]]]
 for(let j=0;j<letters.length;j++){
  const pts=letters[j].map(([x,y])=>stitch(-27+14*j+x+.22*y,y-5+j*1.3))
  line(m,pts,d?.97:1.04,thread,pts.length-1,d?3:4)
 }
 if(d<2){
  m.panel(18,1,(u,v)=>stitch(73*u-35,-9+5*sin(5*u)+1.75*v),thread)
  m.panel(10,1,(u,v)=>stitch(29+v*5*(1+sin(2*PI*u)**2)*cos(PI*2*u),23+v*6*sin(tau*u)),thread)
  m.panel(12,1,(u,v)=>stitch(-26+50*u,15+8*sin(1.7*u)+v*1.42),thread)
 }
 const mesh=m.finish();weave(mesh.material,'#ffffff',d)
 const map=mesh.material.map,{width:w,data}=map.image
 map.name='C06 • diagonal i otwory'
 for(let i=0;i<w*w;i++){
  const x=i%w/w,y=Math.floor(i/w)/w
  if(x>.5&&cos(x*tau*89)+cos(y*tau*54)>.86)for(let k=0;k<3;k++)data[i*4+k]*=.37
 }
 return mesh
}
function shades(a){
 const d=a.detail,m=form(a,'C06_Okulary','Szkła • dym')
 const dark=color('#221d21'),brown=color('#563527')
 const n=[44,26,16,12][d],soft=t=>sign(t)*abs(t)**.56
 for(const s of [-1,1]){
  const at=(u,t=1,z=0)=>{
   const y=soft(sin(tau*u))*t,x=39.1+29*soft(cos(tau*u))*t*(1+.05*y)+2*y
   return [s*x,1677+23*y+.037*x,178-16*(x/70)**2-1.6*y+1.7*(1-t*t)+z]
  }
  m.panel(n,d?3:7,(u,v)=>at(u,v),(u,v)=>{
   const y=sin(tau*u)*v
   return color('#17171d').lerp(color('#60606b'),.175+.27*smooth((y-.17)/.54)+.08*cos(4*PI*u))
  })
  m.panel(n,d?4:6,(u,v)=>at(u,1+.093*cos(tau*v),2.7*sin(tau*v)),(u,v)=>sin(45*u+v)>.77?brown:dark)
  line(m,[[s*67,1693,164],[s*75,1693,141],[s*78,1686,86],[s*78,1677,57],[s*78,1660,33]],u=>4.8-2.6*u,dark,d?5:12,d?4:6)
  if(d<2){
   oval(m,[s*69,1694,165],[2.6,1.08,1.7],color('#d4c6a9'),8)
   m.panel(7,1,(u,v)=>at(.192+.168*u,.82+.042*v,.61),color('#8c92a1'))
  }
 }
 line(m,[[-11,1687,178],[-6,1691,179],[0,1693,180],[6,1691,179],[11,1687,178]],3.06,dark,d?4:9)
 return m.finish({metalness:.27,roughness:.22})
}
function earbuds(a){
 const m=form(a,'C06_Sluchawki','Słuchawki • porcelana'),milk=color('#f5f4ed'),n=a.detail?7:13
 for(const s of [-1,1]){
  oval(m,[s*80,1655,66],[9,9,10],milk,n)
  line(m,[[s*85,1658,65],[s*86,1651,68],[s*84,1637,75]],3.5,milk,a.detail?2:5,a.detail?4:8)
  oval(m,[s*89,1658,66],[1.3,1.8,3.6],color('#353940'),a.detail?5:9)
 }
 return m.finish({roughness:.32})
}
function signet(a,top){
 const m=form(a,'C06_Przypinka','Nurt • techniczna siatka')
 const front=project(top.geometry,'y',v=>v.z>28&&abs(v.x)<160)
 for(let i=0;i<3;i++)m.panel(a.detail?5:10,1,(u,v)=>front(70+u*(41-i*7),1398-5.3*i+4*sin(5*u)+2.4*v,0,0,0,1,1.5),
  color(i===2?'#7b87a0':'#9ba9c4'))
 m.finish({roughness:.78})
}
export function equipment(a,{skin,top}){
 const beard=a.rig.getObjectByName('Beard')
 if(beard){
  const g=beard.geometry,{position:p,color:c}=g.attributes
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),chin=smooth((1.604-y)/.024)
   const w=.76+.12*sin(1028*x+873*y)
   p.setXYZ(i,x*(1-.12*chin),y+chin*.004,z-.0032*chin)
   if(c?.itemSize===4)c.setW(i,c.getW(i)*(1-.42*chin)*w)
  }
  beard.material.color.set('#624733')
  beard.material.transparent=true;beard.material.depthWrite=false;beard.material.alphaTest=.09
  beard.material.opacity=.94;beard.castShadow=false
 }
 const hair=a.rig.getObjectByName('Hair_skater')
 const p=hair.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const below=smooth((1.699-y)/.118)
  p.setXYZ(i,x*(1-.15*below),y+below*(.047+.008*sin(125*x)),z+.016*below)
 }
 const setCap=profile(hair,(x,y,z)=>{
  const t=smooth((y-edge(Math.atan2(x/95,(z-50)/116))+28)/48)
  const ear=smooth((z+15)/62)*smooth((1695-y)/48)
  return [x*(1-.234*t-.147*ear),y-23*t,50+(z-50)*(1-.19*t-.08*ear)]
 })
 signet(a,top)
 return {groups:{cap:[cap(a)],shades:[shades(a)],earbuds:[earbuds(a)],ink:[ink(a,skin)]},fit({cap}){setCap(cap)}}
}
