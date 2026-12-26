import {T,form,project,metricUV,weave,color,smooth,ridge,bell} from './racing.mjs'
const {abs,sin,cos,min,max,sign,PI}=Math,tau=2*PI

function knit(m,d,id,top){
 const c=top?({C06:'#dce5fc',C07:'#f6e8d2',D10:'#50423f'})[id]:id==='D10'?'#47433f':'#252432'
 const mat=m.material
 weave(mat,c,d)
 mat.map.name=id+' • '+(top?'panel':'spodenki')
 mat.roughness=top&&id==='C07'?.59:top&&id==='D10'?.73:.847
 mat.vertexColors=true
 const {width:n,data}=mat.map.image
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,u=x/n*tau,v=y/n*tau
  const mesh=top&&id==='C06',fine=d?0:(2*sin(145*u+2*sin(45*v))+4*sin(127*v))
  const grid=mesh?cos(65*v)+cos(65*u+1.6*cos(32*v)):0
  const threads=.38*(data[i]-212)+fine+2.6*cos(23*v+11*u)
  const ripstop=top&&id==='C07'&&!d?2.36*(cos(64*u)+cos(64*v)):0
  const k=min(255,max(0,227+threads+ripstop-(grid>1.21?(grid-1.21)*117:0)))
  data[i]=data[i+1]=data[i+2]=k
 }
 if(!d){mat.bumpMap=mat.map;mat.bumpScale=.000046}
}
function shape(m,id,top,d,skin){
 const g=m.geometry,p=g.attributes.position
 const c=new T.Float32BufferAttribute(new Float32Array(3*p.count),3)
 const male=id==='C06',road=id==='D10'
 const shoulder=male&&top?project(skin.geometry,'x',v=>v.y>1300&&v.y<1557&&abs(v.x)>39):null
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const a=abs(x),s=sign(x),front=smooth((z+35)/100)
  let X=x,Y=y,Z=z,t=.999
  if(top){
   const h=y-(male?969:890),near=smooth((210-a)/44)
   const f=bell((h-101)/112)*near
   const gather=5.8*ridge(h-40+.18*x,14)+7.4*ridge(h-110-.44*a+s*22,17)+4*ridge(h-93+.18*x+z*.09,12)
   const hem=near*smooth((152-h)/140)
   const crinkle=gather*f+f*(3.3*sin(.07*x+.017*h)+1.2*sin(.131*x-.031*h))
   const fold=road?.44*crinkle:crinkle
   X+=s*fold*.5*smooth((a-29)/90)
   Z+=sign(z-9)*fold
   Y+=hem*((road?5:12)+5*sin(x*.02)+4*sin(.047*x+.01*z))
   t+=.025*fold-.17*hem*(1-.5*front)
   if(road){
    const lower=smooth((88-h)/96)
    X*=1-.072*lower-.043*bell((h-127)/96)
    Z=15+(Z-15)*(1-.041*lower)
    const cuff=smooth((a-152)/76)*smooth((1290-y)/92)
    const binding=bell((y+.56*(a-216)-1155)/15)*smooth((a-142)/32)
    t-=.145*cuff+.13*binding
    const elastic=smooth((h+7)/16)*smooth((50-h)/17)
    t-=.11*elastic+.1*bell((h-39)/4)
    Z-=sign(z-9)*1.44*elastic
    const l=bell((a-85)/28)*bell((h-150)/160)
    t+=.074*l-.13*bell((a-131)/22)
   }else if(male){
    const waist=bell((h-213)/115)
    X*=1+.193*waist+.054*hem
    Z+=sign(z-6)*(15*waist+6.5*hem)
    const side=smooth((a-81)/69)
    t-=.13*side
    // Drop the hem just past the waistband. Remove the exaggerated
    // symmetric scallop and retain one gathered side on the left hip.
    const trim=smooth((1127-y)/117)
    const angle=Math.atan2(x,z)
    Y+=trim*(-21+12*side-7*front+5*sin(3*angle+.4)-5*sin(6*angle)-5*sin(x*.023))
    t-=.086*bell((y-(d?968:990))/7)
    X+=s*3*ridge(h-34,8)*side
    const strap=smooth((y-1390)/95)*smooth((a-43)/65)
    X-=s*6.2*strap
    Y-=strap*3
    Z+=sign(z-10)*5*strap
    if(Y>1440&&abs(Z)<85&&a>54){
     const q=shoulder(X,1360,Z,0,1,0,0),delta=Y-q[1]
     if(delta>=-12&&delta<26){
      Y+=(3.6-delta)*smooth((Y-1440)/43)*smooth((85-abs(Z))/28)
     }
    }
   }else{
    const waist=near*bell((h-145)/142)
    X*=1+.121*waist-.104*hem
    Z+=sign(z-14)*(9*waist-4*hem)
    Y-=14*hem
    const sleeve=smooth((a-145)/72),elbow=(a-281)*.54-(y-1087)*.68+(z-17)*.54
    const fore=smooth((elbow+8)/80),wrist=smooth((elbow-106)/87)
    const k=fore*elbow,j=(1-fore)*elbow
    const dx=a-281-.56*k-.70*j,dy=y-1087+.58*k+.8*j,dz=z-17-.72*k
    const creases=5.6*ridge(elbow-18+.36*dz,13)+7*ridge(elbow+30-.43*dz,18)
     +4.7*ridge(elbow-113+.57*dy,14)+6*ridge(elbow-136-.34*dx,13)+3.6*sin(.1*dy+.044*elbow)
    const turnup=bell((elbow-139)/19),band=bell((elbow-171)/28)
    const scale=sleeve*(.015*creases-.093-.27*wrist+.099*turnup)
    const shorten=(s>0?21:8)*wrist
    X+=s*(dx*scale-.49*shorten)
    Y+=dy*scale+.54*shorten
    Z+=dz*scale-.7*shorten
    t+=sleeve*(.024*creases-.045*fore-.123*band-.14*bell((elbow-151)/6))
    // Let the shell blouse softly over the elasticated waist.
    const border=d?858:893,edge=Y-border
    const blousing=5.9*ridge(edge-43-.086*x,13)+3.6*ridge(edge-66+.18*x,10)
      +3.7*ridge(edge-88-.23*a,16)+2.4*sin(.143*x+.011*y)*bell((edge-31)/22)
    X+=near*blousing*Math.tanh(x/73)
    Z+=near*blousing*Math.tanh((z-19)/43)
    t+=near*(.029*blousing-.146*bell((edge-19)/4)+.065*bell((edge-27)/3))
   }
  }else if(road){
   // Cut the thigh gripper slightly above mid-thigh; retain the overlap with the skin.
   const band=smooth((759-y)/229),lat=a-112
   Y+=band*(61+3*sin(.023*lat)+s)
   X+=s*lat*(d===3?.036:.009)*band
   Z=52+(z-52)*(1+(d===3?.036:.014)*band)
   const seam=abs(lat-17-.22*(y-524))
   const cuffY=Y-(d?571:584)-.046*lat
   const grip=smooth((46-cuffY)/7)
   t+=.037*sin(.043*a-.011*y)-.19*bell(seam/2.4)-.11*grip-.13*bell((cuffY-43)/2.8)
     +.055*bell((cuffY-47)/2.1)-.087*bell((cuffY-7)/3)
   t-=.125*bell((y-838+s*9-.17*lat)/8)*front
  }else{
   const h=y-(male?773:662),low=smooth((165-h)/158)
   const lat=a-(male?115:104),axis=male?24:35
   const side=smooth((lat+11)/95)
   const wave=3.8*ridge(h-86-.44*lat+s*11,12)+4.5*ridge(h-111+.32*lat,16)
    +1.8*sin(.071*lat+s*1.3+.017*h)
   const fit=male?.159:.068
   X+=s*low*(-fit*max(-24,lat)+wave*.59)
   Z=axis+(z-axis)*(1-fit*low*.84)+sign(z-axis)*wave
   Y+=low*((male?20:3)+(male?21:11)*side+4*sin(.043*lat+.018*z)+s*4)
   t+=.035*wave-.15*bell((h-7)/5)-.12*side
  }
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  c.setXYZ(i,t,t,t)
 }
 g.setAttribute('color',c);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 metricUV(g);knit(m,d,id,top)
}
function zipper(a,m,id){
 const road=id==='D10',d=a.detail
 const trim=form(a,id+'_Zamek','Zamek i lamówki')
 const front=project(m.geometry,'y',p=>p.z>25&&abs(p.x)<125)
 const base=road?(d?917:900):(d?873:904),top=road?1300:1326
 const shade=color(road?'#433635':'#e5d7c3'),light=color(road?'#675752':'#fff9ef')
 const zip=(u,v,h=0)=>front((u-.5)*(road?12:19),base+(top-base)*v,2,0,0,1,2.4+h+1.35*sin(PI*u))
 trim.panel(d>1?4:8,[44,28,17,10][d],zip,(u,v)=>abs(u-.5)<.065?light:shade.clone().multiplyScalar(.69+.26*cos(4*PI*u)))
 if(!d)for(let i=0;i<94;i++)trim.panel(1,1,(u,v)=>zip(.36+.28*u,(i+.62*v)/94,1.3),light)
 trim.panel(4,4,(u,v)=>zip(.14+.72*u,.93+.05*v,3.8+1.2*sin(PI*u)),color(road?'#625450':'#c3b9a2'))
 if(!road&&d<3){
  // Two angled welt pockets, with a folded lip hiding the zip tape.
  for(const s of [-1,1]){
   const opening=(u,v,h=0)=>front(s*(63+54*v+9*u+3*sin(PI*v)),
    base+113-76*v+5*u,0,0,0,1,2.1+h+1.25*sin(PI*u))
   trim.panel(4,d?8:15,opening,u=>color(u===0?'#ab9b88':u===1?'#d2c2ad':'#f9ebd8'))
   if(!d){
    for(let i=0;i<16;i++)trim.panel(1,1,(u,v)=>opening(.67+.1*u,(i+.62*v)/16,.65),color('#bfad99'))
    trim.panel(2,2,(u,v)=>opening(.08+.41*u,.043+.162*v,1.52),color('#9e9689'))
   }
  }
  for(const s of [-1,1])trim.panel(2,d?11:22,(u,v)=>{
   const x=s*(9+118*v)
   return front(x,base+8+3*u+3*sin(.048*x),0,0,0,1,1.64)
  },u=>color(u===.5?'#d0bea5':'#f7ead8'))
 }
 if(road){
  const bone=a.skeleton.bones.findIndex(b=>b.name==='Neck'),torso=a.skeleton.bones.findIndex(b=>b.name==='Spine2')
  trim.panel([56,32,20,12][d],d?3:7,(u,v)=>{
   const theta=tau*u
   return [(55+16*(1-v))*sin(theta),1315-20*cos(theta)+28*v,8+(60+14*(1-v))*cos(theta),[[bone,.51],[torso,.49]]]
  },(u,v)=>color(v>.91?'#796961':'#483b37'))
 }
 for(const s of [-1,1]){
  const path=(u,v)=>front(s*((road?72:100)+v*(road?41:20)+2.4*u+9*sin(6*v)),base+16+345*v,0,0,0,1,1.7)
  if(d<2)trim.panel(2,22,path,u=>color(road?(u===.5?'#806a5f':'#392f2a'):(u===.5?'#fff9ee':'#dacbb7')))
 }
 trim.finish({roughness:.72})
}
export function tailor(a,{skin,top,pants}){
 const id=a.recipe.source
 shape(top,id,true,a.detail,skin)
 shape(pants,id,false,a.detail)
 if(id==='D10'){
  // The donor's skin stops just under the original gripper. Extend that
  // overlap together with the hem and taper only the concealed edge.
  const g=skin.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(y<.468||y>.598||abs(x)>.212)continue
   const t=smooth((y-.468)/.074),near=smooth((y-.522)/.043)
   const f=1-[.102,.154,.163,.18][a.detail]*near,c=sign(x)*.111
   p.setXYZ(i,c+(x-c)*f,y+.048*t,.052+(z-.052)*f)
  }
 }
 if(id!=='C06')zipper(a,top,id)
}
