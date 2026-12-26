import {form,line,color,oval,smooth} from '../C06/racing.mjs'
const {abs,sin,cos,max,PI}=Math
export function shield(a,cycling){
 const d=a.detail,m=form(a,a.recipe.source+'_Wizjer',cycling?'Wizjer • lazur':'Wizjer • stal')
 const center=cycling?1461:1477
 const pewter=color(cycling?'#cdd7dc':'#6a5a51'),black=color('#31272c')
 const path=(u,v,h=0)=>{
  const t=u*2-1,w=abs(t)
  const nose=smooth((.255-w)/.196)
  const x=t*(cycling?76:69)*(1-.088*(1-v))
  const y=center+(cycling?-24:-17)+8*w**3+(cycling?20:14)*nose
   +v*((cycling?48:32)-(cycling?20:14)*nose-6*w**3)+4*w
  return [x,y,139-11*w*w-18*w**5+1.6*v+2.7*sin(v*PI)+h]
 }
 const glass=(u,v)=>{
  const t=2*u-1,w=abs(t),beam=sin(14*u-.5*v)
  const base=cycling?color('#46395a').lerp(color('#67b9d1'),.58+.42*beam):color('#4b423f').lerp(color('#909b9e'),.54+.43*beam)
  const k=.74+.25*sin(PI*v)+.19*beam-.14*abs(t)
  return base.multiplyScalar(k).lerp(color('#ecece5'),(.07+.34*smooth((v-.59)/.32))*smooth((beam+.37)/1.08))
 }
 const N=[44,26,18,12][d]
 m.panel(N,[11,6,4,3][d],path,glass)
 for(const side of [0,1])m.panel(N,1,(u,v)=>path(u,side+(.037+.018*side)*(v-.5),1.25),side?pewter:(cycling?pewter:black))
 for(const s of [-1,1]){
  const wing=path(s>0?1:0,.83)
  const side=[[s*78,center+14,105],[s*79,center+7,70],[s*74,center+5,44],[s*71,center-4,23],[s*67,center-16,13]]
  line(m,[wing,...side],u=>4.8-2.6*u,pewter,d?5:12,d?4:6)
  if(d<2){
   line(m,[wing,side[0],side[1]],2.6,black,4)
   m.panel(9,1,(u,v)=>path(.5+s*(.187+.177*u),.76-.12*u+.012*v,1.3),color('#e2e8ec'))
   oval(m,[s*72,center+13,115],[2,1.3,3],color('#e1e3da'),8)
  }
 }
 return m.finish({metalness:.43,roughness:.19})
}
