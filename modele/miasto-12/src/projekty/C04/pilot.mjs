import * as T from 'three'
import {form,smooth,color,weave} from '../D15/cloth.mjs'
const {abs,sin,cos,min,max,PI}=Math,tau=2*PI
const fitted=new WeakMap()
const rim=a=>1619+22*cos(a)-20*max(0,-cos(a))
function cap(actor){
 const hat=form(actor,'C04_Czapka','Drelich • hangar')
 const d=actor.detail,n=[12,7,5,4][d],m=[12,6,4,3][d]
 function crown(a,v,h=0){
  const u=v*PI*.5,c=cos(u)**.68,s=sin(u),f=cos(a)
  const tuck=sin(v*PI)**1.35*(2*cos(6*a)+1.2*sin(11*a+3*v))+
   sin(v*PI)*max(0,1-f)*(2.2*sin(5*a+11*v)+1.5*cos(17*v-.9))
  const y=rim(a)
  return [sin(a)*c*(92+h+tuck),y+(1730-y)*s+s*(h+tuck),51+c*f*(116+h+tuck)+7*f*(1-v)]
 }
 for(let k=0;k<6;k++){
  const at=(u,v)=>tau*(k-.5+u)/6
  hat.panel(n,m,(u,v)=>crown(at(u,v),v),(u,v)=>.82+.21*sin(PI*u)**.39+.05*v,(u,v)=>[u*.53,v*.66])
  if(d<2)for(const dir of [-1,1])hat.panel(1,m,(u,v)=>crown(at(0,v)+dir*(.018+.009*u),v,.82),dir<0?.65:1.39)
 }
 hat.panel(n*6,2,(u,v)=>crown(tau*u,0,1.1).map((a,i)=>i===1?a-2+6*v:a),(_,v)=>v===.5?.92:.67)
 hat.panel(n*6,1,(u,v)=>crown(tau*u,0,1-18*v).map((a,i)=>i===1?a-2:a),.44)
 const peak=(u,v,h=0)=>{
  const t=2*u-1,q=1-t*t
  const y=1641-15*t*t+v*(1-28*t*t)+1.8*sin(PI*v)+h
  return [t*(84+2*sin(PI*v)-5*v),y,85+80*q+v*(22+23*q+31*Math.sqrt(max(0,q)))]
 }
 hat.panel(n*2,d?3:6,peak,(u,v)=>.93+.37*v,(u,v)=>[u*.46,v*.26])
 hat.panel(n*2,1,(u,v)=>peak(u,1,-v*2.7),.67)
 hat.panel(n*2,2,(u,v)=>peak(u,v,-2.7),.5)
 for(const edge of [0,1])hat.panel(3,1,(u,v)=>peak(edge,u,-v*2.7),.55)
 if(!d)for(let k=0;k<5;k++)hat.panel(n*2,1,(u,v)=>peak(u,.94-k*.066+v*.012,.63),1.74)

 hat.panel(d?8:16,2,(u,v)=>[6*cos(tau*u)*(1-.68*v),1729+4*v,51+6*sin(tau*u)*(1-.68*v)],.86)
 // Embroidered piston and wings, following the curvature of the front panel.
 const badge=(x,y,h)=>crown(x/87,Math.asin((y+43)/89)*2/PI,h)
 const round=(r,z,tint)=>hat.panel(n*2,d?2:5,(u,v)=>badge(r*v*cos(tau*u),r*v*sin(tau*u),z),color(tint))
 round(27,1.9,'#292e37');round(25.2,2.7,'#e1d8be')
 for(const s of [-1,1])for(let i=0;i<3;i++)hat.panel(3,1,(u,v)=>badge(s*(3+u*(18-4*i)),1+u*6+v*1.7-3*i,4.2),color('#4b5155'))
 for(const s of [-1,1])hat.panel(2,2,(u,v)=>badge(s*(u*11+3*v-1.6),s*(u*13-2.8*v+1.4),5.2),color('#9a2c20'))
 round(6,5.9,'#aa412b');round(2.7,6.6,'#efe0bd')
 if(d<2)for(let k=0;k<14;k++)hat.panel(1,1,(u,v)=>{
  const a=-.81+(k+u*.44)*.12
  return badge(20*sin(a),20*cos(a)+2*v,3.8)
 },color('#706759'))
 const mHat=hat.finish(),p=mHat.geometry.attributes.color,c=color('#586073')
 for(let i=0;i<p.count;i++)if(p.getX(i)===p.getY(i))p.setXYZ(i,p.getX(i)*c.r,p.getY(i)*c.g,p.getZ(i)*c.b)
 weave(mHat.material,'#ffffff',d,true)
}

export function headwear(actor,skin){
 cap(actor)
 const m=actor.rig.getObjectByName('Hair_skater')
 const free=m.geometry,under=free.clone(),p=free.attributes.position,q=under.attributes.position,visible=new Uint8Array(p.count)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000-51
  const a=Math.atan2(x/95,z/119),r=Math.hypot(x/95,z/119)
  const base=rim(a),underRim=smooth((base-y+35)/50)
  const back=smooth((-z+12)/45),low=smooth((1609-y)/94)
  const lift=low*(14+10*back+4*sin(14*a)),h=y+lift
  const keep=min(1,(.974+.036*sin(PI*low))/max(.05,r))
  const k=min(keep,(.825+.151*underRim)/max(.05,r))
  const wave=low*(3.4*sin(y*.11+5*a)+2*cos(13*a))
  p.setXYZ(i,(x*keep+wave)*.001,h*.001,(51+z*keep+wave)*.001)
  q.setXYZ(i,(x*k+wave)*.001,(min(base+13,h)+underRim*2)*.001,(51+z*k+wave)*.001)
  visible[i]=y<base+9
 }
 const idx=free.index.array,out=[]
 for(let i=0;i<idx.length;i+=3)if(visible[idx[i]]||visible[idx[i+1]]||visible[idx[i+2]])out.push(idx[i],idx[i+1],idx[i+2])
 under.setIndex(out)
 for(const g of [free,under]){g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()}
 const {position:b,color:c}=skin.geometry.attributes
 skin.material.color.multiply(new T.Color(.89,.976,1.05))
 actor.rig.traverse(m=>{
  if(m.material?.name==='Rysy')m.material.color.copy(skin.material.color)
 })
 for(let i=0;i<b.count;i++){
  const x=abs(b.getX(i))*1000,y=b.getY(i)*1000,z=b.getZ(i)*1000
  if(x>88||z<55||y<1476||y>1576)continue
  const grain=.31+.014*sin(3.75*x+1.23*y)+.012*cos(4.37*y-.62*x)
  const beard=smooth((y-1476)/24)*smooth((z-54)/34)*max(smooth((1522-y)/18),smooth((1525+.6*(x-26)-y)/21)*smooth((x-20)/13))
  const lip=smooth((31-x)/11)*smooth((8-abs(y-1548+.013*x*x))/5)*smooth((z-124)/25)
  const t=grain*max(beard,lip*.66)
  c.setXYZ(i,c.getX(i)*(1-t),c.getY(i)*(1-t*.93),c.getZ(i)*(1-t*.79))
 }
 const off=c.array.slice()
 for(let i=0;i<b.count;i++){
  const light=1-.42*smooth((b.getY(i)*1000-1597)/48)
  c.setXYZ(i,c.getX(i)*light,c.getY(i)*light,c.getZ(i)*light)
 }
 fitted.set(actor,{m,free,under,c,off,on:c.array.slice()})
 actor.attachments.add({reset(){},update(){},dispose(){
  if(m.geometry!==free)free.dispose()
  if(m.geometry!==under)under.dispose()
  fitted.delete(actor)
 }})
 wearCap(actor,true)
}
export function wearCap(actor,enabled){
 const {m,free,under,c,off,on}=fitted.get(actor)
 const target=enabled?under:free
 if(m.geometry===target)return
 actor.diagnostics.triangles+=(target.index.count-m.geometry.index.count)/3
 actor.diagnostics.hairTriangles=target.index.count/3
 m.geometry=target;m.boundingBox=m.boundingSphere=null
 c.array.set(enabled?on:off);c.needsUpdate=true
}
