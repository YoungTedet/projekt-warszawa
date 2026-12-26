import {make} from '../A11/model.mjs'
import {assign,drape,settle} from '../A11/textile.mjs'
import {metricUV,weave,smooth,bell,ridge} from '../D15/cloth.mjs'
import {shirtUV} from '../G02/fabric.mjs'
import {flannel} from './fabric.mjs'
import {head} from './head.mjs'
import {gathered,tailored} from './finishing.mjs'
import {createLayers} from './layers.mjs'

const source={id:'B09',label:'Oskar',group:'Miasto',base:'m',key:'m-probabi',age:26,height:181,
 photo:'P02/09',top:'shirt',bottom:'wide',hair:'short',shade:'#443026',tc:'#843d26',bc:'#2f2929',
 extras:'beanie:black,moustache'}
export const settings={
 source:'B09',base:'m',head:'B09',face:'B09',blend:0,seed:209,height:181,age:.065,
 style:'mullet',hairColor:'#402e25',volume:-.23,hairLength:-.16,roots:.17,beard:'none',
 brow:'thick',browWeight:-.15,browDensity:.09,browArch:-.27,browColor:'#533829',brows:-.18,
 skin:'#f1e7de',iris:'#655744',irisSize:.032,pupil:.085,stylize:.035,glasses:'none',
 build:-.17,shoulders:-.035,arms:-.14,waist:-.14,belly:-.07,bodyFat:-.15,
 definition:.29,fitness:.31,upperMuscle:.09,legMuscle:.055,thighs:-.08,
 width:-.165,length:.26,chin:.22,chinDepth:.12,jaw:.11,cheeks:-.08,eyes:-.22,lids:.32,tilt:.1,
 nose:.21,noseWidth:-.23,noseTip:-.06,bridge:.24,mouth:.22,corners:.09,lips:.12,
 stubble:.19,freckles:.15,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'
}
export function preview(read,detail=0){
 return make(source,settings,read,detail,dress)
}
const {sin,cos,abs,min,max,sign}=Math
function denim(a,m){
 drape(m,(x,y,z)=>{
  const w=abs(x),s=sign(x),lat=w-194+.124*y,leg=smooth((773-y)/163)
  const ankle=smooth((325-y)/209),turn=smooth((173-y)/99)
  const crease=leg*(5*ridge(y-523-.24*lat-18*s,25)+6.7*ridge(y-451+.36*lat+9*s,25)+
   8*ridge(y-166+.29*lat-.15*z-8*s,19)+7.1*ridge(y-126-.23*lat-7*s,16)+1.4*sin(.047*x+.011*y))
  const fork=bell((y-788)/186)*bell(x/118)
  const dart=smooth((w-52)/143)*bell((y-767)/147)
  const tuck=smooth((y-775)/112)*(a.detail>1?.21:.137)
  const X=x+s*(leg*(-lat*(.06+.097*ankle+.063*turn)+.7*crease*Math.tanh(lat/48))-21*dart)
  const Y=y-66*fork+turn*(16*smooth((z+33)/114)-19+3.1*sin(.04*x))+.21*crease
  const Z=20+(z-20)*(1-.056*leg-.061*ankle-tuck)+(crease-14*dart)*Math.tanh((z-20)/54)
  return [X*(1-.67*tuck),Y,Z,.965+.017*crease-.125*fork-.08*tuck]
 })
 metricUV(m.geometry);weave(m.material,'#302828',a.detail,true)
 m.material.normalMap=null;m.material.map.name='Oskar • czarny denim'
}
function shirt(a,m){
 const d=a.detail
 drape(m,(x,y,z)=>{
  const w=abs(x),s=sign(x),u=Math.atan2(x/177,(z-25)/131)
  const torso=smooth((253-w)/75),low=smooth((1329-y)/171)*torso
  const front=smooth((z-41)/58),bottom=smooth((1019-y)/167)*torso
  const fold=3.1*sin(8*u+.006*y)+2.4*sin(14*u-.004*y)+1.5*cos(24*u+.012*y)+
   4.7*ridge(y-954-.23*x,22)+4*ridge(y-992+.18*x,24)
  const amplitude=fold*(.4+.6*smooth((y-789)/125))*(.45+.55*smooth((w-45)/117))
  const radius=186+6*bottom+amplitude
  const rx=radius*sin(u),rz=25+(137+5*bottom+amplitude)*cos(u)
  const cuff=smooth((w-314)/117)*smooth((z-83)/89)
  const elbow=smooth((w-222)/74)*smooth((1278-y)/95)
  const crush=elbow*(5*ridge(y-1114+.3*z-.15*(w-344),14)+
   5.3*ridge(y-1155-.26*z+.31*(w-323),16)+5.7*ridge(y-1112+.37*z,16)+3*sin(.07*y+.04*z))
  const X=x+.85*low*(rx-x)+s*(3*elbow+crush*.71)
  const Y=y+bottom*((d?-42:7)+20*smooth((w-99)/74)+2.4*sin(6*u)+3.3*sin(3*u))
   +.31*crush+3*cuff
  const plane=158-.00143*max(0,y-1160)**2-.00156*X*X
  const chest=smooth((y-1100)/105)*smooth((1362-y)/56)*smooth((170-w)/55)*front
  const torsoZ=z+.87*low*(rz-z)
  const Z=torsoZ+chest*(plane-torsoZ)+.49*crush
  return [X,Y,Z,.975+.011*amplitude*low+.017*crush-.06*cuff]
 })
 settle(a,m,842)
 gathered(a,m)
 shirtUV(m)
 // Keep the relaxed shoulder and arm charts separate all the way to
 // the yoke. Seventeen checks per turn place a dark check at the placket.
 const {uv,skinIndex,skinWeight,position:p}=m.geometry.attributes
 const ix=m.geometry.index.array,tile=17*.4/(6*.163*2*Math.PI)
 const arm=m.skeleton.bones.map(b=>/Arm|Hand/.test(b.name))
 const sleeve=new Uint8Array(uv.count)
 for(let j=0;j<ix.length;j+=3){
  let w=0
  for(let n=j;n<j+3;n++)for(let k=0;k<4;k++){
   if(arm[skinIndex.getComponent(ix[n],k)])w+=skinWeight.getComponent(ix[n],k)
  }
  if(w>1.42)sleeve[ix[j]]=sleeve[ix[j+1]]=sleeve[ix[j+2]]=1
 }
 for(let i=0;i<uv.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const k=sleeve[i]?0:smooth((z+.025)/.083)*smooth((y-1.11)/.19)
  let u=uv.getX(i)-.5,v=uv.getY(i)
  u+=(x*(2.5+6*x*x)-u)*k
  v+=((1.49-y-.41*x*x)/.4-v)*k
  uv.setXY(i,7/12+tile*u,tile*v-.074)
 }
 // Rounded shoulder into the sleeve. Do not pack the checks into the
 // tiny stitch triangles surrounding the neckline, even in the far rig.
 for(let sweep=0;sweep<6;sweep++)for(let j=0;j<ix.length;j++){
  const a=ix[j],b=ix[j%3===2?j-2:j+1]
  if(p.getY(a)<1.17||p.getZ(a)<-.075)continue
  const dx=uv.getX(b)-uv.getX(a),dy=uv.getY(b)-uv.getY(a)
  const maxLength=3.45*Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b))
  const length=Math.hypot(dx,dy)
  if(length<=maxLength)continue
  const k=.48*(1-maxLength/length)
  uv.setXY(a,uv.getX(a)+dx*k,uv.getY(a)+dy*k)
  uv.setXY(b,uv.getX(b)-dx*k,uv.getY(b)-dy*k)
 }
 assign(a,[m,tailored(a,m)],flannel(d,true),flannel(d,false))
}
function dress(a,parts,eye){
 head(a,parts,eye)
 denim(a,parts['Dół • wide'])
 shirt(a,parts['Góra • shirt'])
 createLayers(a)
}
