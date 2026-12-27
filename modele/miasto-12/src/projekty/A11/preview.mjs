import {make} from '../A11/model.mjs'
const source={id:'A11',label:'Irek',group:'Miasto',base:'m',key:'m-probaak',age:21,height:176,
 photo:'P01/11',top:'tee',bottom:'baggy',hair:'bob',shade:'#916c43',tc:'#202d49',bc:'#95b8cb',extras:'board',print:'GRINDUŚ'}
export const settings={
 source:'A11',base:'m',head:'A11',face:'A11',blend:0,seed:111,height:176,
 style:'curtains',volume:.08,hairColor:'#a27a4d',roots:.28,beard:'none',brow:'taper',brows:-.1,
 browWeight:-.15,browArch:-.07,browDensity:.05,browColor:'#815334',glasses:'none',
 skin:'#fff1df',iris:'#748681',irisSize:.1,pupil:.04,stylize:.15,age:0,
 build:-.28,chest:-.14,shoulders:-.13,arms:-.18,waist:-.23,bodyFat:-.15,legs:-.03,
 definition:.24,fitness:.2,upperMuscle:-.15,legMuscle:.12,thighs:-.05,
 width:-.19,length:.13,chin:.27,chinDepth:.12,jaw:.13,cheeks:.12,eyes:-.06,lids:.23,tilt:.1,
 nose:.12,noseWidth:-.23,noseTip:-.14,bridge:.17,mouth:.24,corners:.09,lips:.12,
 stubble:.05,freckles:.16,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export function preview(read,detail=0){
 return make(source,settings,read,detail,dress)
}
import {form,color,smooth,project,bell,ridge} from '../D15/cloth.mjs'
import {tee,trousers} from './textile.mjs'
import {grind} from './ink.mjs'
import {createLayers} from './layers.mjs'

function accessories(a,pants){
 const d=a.detail,tape=form(a,'A11_Taśma','Taśma • grafit')
 const brass=color('#7d807c'),ink=color('#171e24'),edge=color('#2b3338')
 const probe=project(pants.geometry,'y',p=>Math.abs(p.x)<130&&p.z>35)
 const point=(u,t,h=0)=>{
  const x=43+u*28-15*t+6*Math.sin(5.3*t),y=855-185*t+2.7*u
  const p=probe(x,y,295,0,0,-1)
  p[2]=Math.max(131,p[2])+9+14*Math.sin(t*2.6)+h+3.1*u*Math.sin(6*t)
  return p
 }
 tape.panel(d?1:4,d?6:14,point,ink)
 for(const u of [.11,.89])tape.panel(1,d?6:14,(s,t)=>point(u+s*.04,t,.78),edge)
 tape.panel(1,1,(u,t)=>point(-.04+1.08*u,.943+.058*t,2),brass)
 for(let i=0;i<3;i++)tape.panel(1,1,(u,t)=>point(.22+u*.58,.784+.046*i+.016*t,1.4),i===2?brass:edge)
 tape.finish({roughness:.74})
}
function ease(m){
 // Pull a little jersey up at one pocket and carry the diagonal fold
 // into the front. Keep the existing print and seam vertices together.
 const g=m.geometry,{position:p,color:c}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const low=smooth((1035-y)/211),front=smooth((z+17)/102)
  const pinch=bell((x-151)/78)*low
  const cloth=(4.8*ridge(y-814-.39*x,23)+4.2*ridge(y-862-.31*x,28)+
    2.7*Math.sin(.056*x+.008*y))*smooth((1128-y)/174)*front
  p.setXYZ(i,.001*(x-5.7*pinch),.001*(y+25*pinch-6.1*low*front),.001*(z+cloth))
  const k=c.getX(i)*(1+.017*cloth-.041*pinch)
  c.setXYZ(i,k,k,k)
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
}
function dress(a,parts,eye){
 ease(tee(a,parts,false,grind))
 trousers(a,parts,'baggy','#8fb6c9')
 accessories(a,parts['Dół • baggy'])
 const g=parts['Hair • curtains'].geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i)-eye.z,x=p.getX(i),y=p.getY(i)-eye.y
  const down=smooth((.07-y)/.10),back=smooth((-z-.05)/.07)
  const flow=.011*down*Math.sin(74*y+24*z+12*x)
  const curl=.0045*down*Math.sin(82*z-27*y+15*x)
  p.setXYZ(i,x*(1.008-.031*down)+.0045*smooth(y/.08)+.48*flow+curl,
    eye.y+.865*y-down*(.007+.041*back)+.61*curl,eye.z+.977*z+flow)
 }
 g.computeVertexNormals();g.computeBoundingSphere()
 createLayers(a)
}
