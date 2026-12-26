import {Vector3} from 'three'

export const upCuts=[
 {id:'chignon',label:'Niski kok'},
 {id:'ballerina',label:'Kok baletnicy'},
 {id:'spacebuns',label:'Kosmiczne koczki'},
 {id:'crown',label:'Korona z warkocza'},
 {id:'messy',label:'Luźny kok'},
 {id:'y2k',label:'Kolczasty kok Y2K'},
 {id:'twist',label:'Francuski banan'},
 {id:'bubble',label:'Kucyk bąbelkowy',stretch:.30},
 {id:'fountain',label:'Kucyk fontanna',stretch:.29},
 {id:'twintails',label:'Dwa kucyki',stretch:.32},
 {id:'plaits',label:'Dwa warkocze',stretch:.34},
 {id:'boxer',label:'Warkocze bokserskie',stretch:.30},
 {id:'halfup',label:'Półupięcie',stretch:.30},
 {id:'bantu',label:'Węzły Bantu'},
 {id:'puffs',label:'Puszyste kitki'},
 {id:'locs',label:'Bob z locs'}
]

const {PI,sin,cos,sqrt,abs}=Math,tau=2*PI
const v=(x,y,z)=>new Vector3(x,y,z)
const up=v(0,1,0),right=v(1,0,0),back=v(0,0,-1),center=v(0,5,-69)
const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const sides=[-1,1]
const wrap=a=>Math.atan2(sin(a),cos(a))

export function drawUp({style,cap,panel,strand,quality,random,beginSide,amount,base}){
 // Układ względem oczu, w milimetrach. Parametry prowadnic losujemy przed
 // opcjonalnymi pasemkami. Włączenie detali nie przesuwa splotów na drugiej stronie.
 const noise=Array.from({length:64},()=>random()*2-1)
 const fine=quality==='high'||quality==='ultra',ornaments=[]
 const volume=1+.13*amount
 const gap=base==='m'?14:0
 const offset=(p,x,y,z)=>p.clone().add(v(x,y,z))
 const radial=p=>p.clone().sub(center).normalize()
 const temple=(s,drop=0)=>{
  const d=4*noise[s<0?0:1]
  const points=[cap(s*.77,.23,-4),cap(s*.84,.12,3),v(s*61,32,14),
   v(s*(68+d),12,18),v(s*66,-13,15),v(s*60,-39,18),v(s*68,-55-drop,17)]
  strand(points,5.3,3.8,23,1.08,'front',-.3*s)
  ornaments.push(()=>strand(points.map((p,i)=>offset(p,s*6*sin(i*.88),i*1.6,2)),1.6,1.1,23,1.13,'front'))
 }

 // Trzy przeplatające się części przesuwają się po wspólnej prowadnicy.
 // Zmiana znaku składowej normalnej daje naprzemienne przejścia nad i pod spodem.
 function weave(guide,turns,width,axis,side=1,fade=.48){
  const n=Math.ceil(turns*10)
  const spine=path(n,guide)
  const guides=spine.map((p,i)=>{
   const tangent=spine[Math.min(i+1,n)].clone().sub(spine[Math.max(0,i-1)]).normalize()
   const across=axis(p,i/n).clone()
   across.addScaledVector(tangent,-across.dot(tangent)).normalize()
   const normal=tangent.clone().cross(across).normalize()
   return {p,across,normal}
  })
  for(let k=0;k<3;k++){
   const points=guides.map(({p,across,normal},i)=>{
    const t=i/n,a=tau*(turns*t*side+k/3)
    const r=width*volume*(1-fade*t*t)
    return p.clone().addScaledVector(across,r*1.12*sin(a)).addScaledVector(normal,r*.52*sin(2*a))
   })
   const steps=Math.ceil(16*turns)
   strand(points,width,.84*width,steps,.97+.075*k,'round')
   ornaments.push(()=>strand(points.map((p,i)=>p.clone().addScaledVector(guides[i].normal,
    .72*width*sin(2*tau*(turns*i/n*side+k/3)))),width*.19,width*.13,steps,1.17))
  }
 }

 // Włosy owijają się wokół nasady. Wewnętrzny zwój domyka przerwę między
 // warstwami, kolejne łuki zachodzą na siebie i chowają końce wewnątrz koka.
 function coil(root,axis,radius,height,phase=0,stacks=3){
  const n=axis.clone().normalize(),u=n.clone().cross(abs(n.y)>.9?right:up).normalize()
  const w=n.clone().cross(u)
  function at(a,r,h){
   return root.clone().addScaledVector(n,h*height*volume)
    .addScaledVector(u,r*radius*volume*cos(a)).addScaledVector(w,r*radius*volume*sin(a))
  }
  // Szeroka nasada przechodzi przez powierzchnię czepka. Zostaje
  // połączona z głową także przy małej objętości i na niskim LOD.
  strand([at(0,0,-.52),at(0,0,-.15),at(0,0,.24),at(0,0,.68)],
   radius*.81,radius*.75,14,.89)
  for(let i=0;i<stacks;i++){
   const layer=i/stacks,turn=phase+2.4*i
   const points=path(19,t=>{
    const a=turn+tau*1.34*t
    const radius=(.42+.36*sin(PI*layer))*(.79+.21*sin(PI*t))+.05*cos(a*3+turn)
    return at(a,radius,layer+.43*(t-.35)+.083*sin(a+turn))
   })
   strand(points,radius*.48,radius*.41,34,.91+.11*i/stacks)
  }
  strand(path(16,t=>at(phase+tau*t,.25*sin(PI*t),.04+.92*t)),radius*.61,radius*.52,22,1.03)
  const rim=path(22,t=>at(phase+tau*1.43*t,.86*(1-.82*t*t),.28+.67*t+.13*sin(t*tau)))
  strand(rim,radius*.25,radius*.2,34,1.14)
  ornaments.push(()=>strand(path(22,t=>at(phase+tau*1.43*t,.91*(1-.82*t*t),.4+.62*t+.14*sin(t*tau))),1.45,1.1,34,1.06))
 }

 // Uniesiona obręcz z włosów zastępuje widoczną gumkę.
 function band(x,y,z,r,tilt=0){
  strand(path(18,t=>{
   const a=tau*1.2*t
   return [x+r*cos(a),y+5*(t-.5)+tilt*sin(a),z+r*.86*sin(a)]
  }),3.6,3.4,26,.64)
 }
 function tailEnd(x,y,z,s,r){
  band(x,y,z,r*.82)
  for(let j=-1;j<=1;j++){
   strand([[x+j*r*.46,y+7,z],[x+j*r*.45,y-12,z-2],
    [x+j*r*.85+3*s,y-27,z+3],[x+j*r+8*s,y-45+7*abs(j),z+8]],
    .57*r,.49*r,12,1.12-.07*j,'back')
  }
 }
 if(style==='chignon'){
  const p=cap(PI,.26,4)
  // Poziomy wałek skręcony do środka z obu stron potylicy.
  for(const s of sides){
   const points=path(21,t=>{
    const a=1.12+tau*1.42*t,r=19+6*sin(PI*t)
    return offset(p,s*(59-66*t),r*sin(a)-6,cos(a)*r-11)
   })
   strand(points,19,17,40,.98+.04*s)
   strand([cap(s*1.15,.29,-4),cap(s*1.72,.23,5),cap(s*2.15,.19,7),
    offset(p,s*54,-18,-9),offset(p,s*27,-27,-25),offset(p,-s*5,-3,-43),offset(p,-s*22,12,-16)],12,6,29,1.17,'back')
  }
  coil(offset(p,0,-3,-18),back,20,20,.9,2)
 }
 if(style==='ballerina'){
  const p=cap(0,.82,-16)
  coil(p,v(.015,1,-.28),38,51,noise[0],4)
  weave(t=>offset(p,33*cos(tau*t),13+5*sin(tau*t),30*sin(tau*t)),5,4.2,()=>up,1,.08)
 }
 if(style==='spacebuns'||style==='puffs'){
  for(const s of sides){
   beginSide?.(s)
   const puff=style==='puffs',p=cap(1.69*s,puff?.48:.625,-10)
   const n=v(s*.74,puff?.63:.94,-.15).normalize()
   if(!puff){
    coil(p,n,32,45,1.5*s)
    temple(s,4)
    continue
   }
   const hub=p.clone().addScaledVector(n,38)
   coil(p,n,44,66,2*s,4)
   // Krótkie skręty rozmieszczamy równomiernie wokół rdzenia kitki.
   for(let i=0;i<30;i++){
    const y=1-2*(i+.5)/30,r=sqrt(1-y*y),a=2.39996*i
    const d=v(r*cos(a),y,r*sin(a)),u=d.clone().cross(up).normalize(),w=u.clone().cross(d)
    const points=path(11,t=>{
     const angle=t*8+a
     return hub.clone().addScaledVector(d,volume*(30+18*sin(PI*t)+noise[i+2]*4))
      .addScaledVector(u,9*cos(angle)).addScaledVector(w,9*sin(angle))
    })
    strand(points,10,8,15,1+.1*noise[i+32])
    if(i%3===0)ornaments.push(()=>strand(points.map(q=>q.clone().addScaledVector(d,7)),3,2.4,15,1.09))
   }
  }
 }
 if(style==='messy'||style==='y2k'){
  const spikes=style==='y2k'
  const p=cap(spikes?PI:-.65,spikes?.73:.89,-7)
  const n=spikes?v(.12,.55,-.84):v(-.22,.96,-.24)
  coil(p,n,spikes?28:37,spikes?35:42,noise[2])
  const hub=p.clone().addScaledVector(n,26)
  if(spikes){
   for(let i=0;i<14;i++){
    const a=(i/13-.5)*3.75+.16*noise[i],x=sin(a),y=cos(a),length=61+20*noise[i+1]
    strand([p,offset(hub,x*17,y*12,-6),offset(hub,31*x,29*y,-17),
     offset(hub,x*(length*.7),y*(length*.76),-18),offset(hub,x*length,y*length,-10+19*noise[30+i])],
     6+1.6*noise[33+i],3.7,16,.91+.12*noise[i])
   }
   for(const s of sides)temple(s,-21)
  }else{
   for(let i=0;i<7;i++){
    const a=tau*i/7,b=47+noise[i]*12
    strand(path(12,t=>{
     const angle=a+.88*t
     return offset(hub,cos(angle)*b*sin(PI*t),15*sin(t*tau)+noise[i+8]*8,sin(angle)*b*sin(PI*t))
    }),9,6,22,1+.16*noise[30+i])
   }
   for(const s of sides){
    temple(s,9*s)
    strand([cap(2.05*s,.44,-5),cap(2.22*s,.25,7),cap(2.35*s,.15,9),[64*s,-39,-154],[54*s,-62,-167]],3.8,2.8,16,1.05)
   }
  }
 }
 if(style==='twist'){
  panel([[-12,-46,-140,8,0,0,5],[-10,-31,-164,20,-7,0,13],
   [1,11,-178,36,-8,0,22],[10,56,-165,37,-12,0,26],
   [14,84,-145,27,-10,0,21],[14,96,-125,11,-6,0,6]],
   {steps:32,cols:32,ridges:4,shade:.97,arc:.57})
  for(let i=0;i<6;i++){
   const h=i*15
   strand([cap(-1.6,.15+i*.073,-2),cap(-2.2,.18+i*.068,4),
    [-51,-19+h,-163+h*.27],[-23,-24+h,-185+h*.17],[13,-16+h,-194+h*.23],
    [29,6+h,-179+h*.28],[21,16+h,-152+h*.22]],15,7,26,1+.04*i,'back',.23)
  }
  strand([[8,-38,-154],[29,-18,-171],[45,29,-175],[43,73,-159],[24,96,-129],[7,84,-132]],12,9,21,1.12)
 }
 if(style==='crown'){
  const loop=t=>{
   const a=wrap((t*1.22-.61)*tau)
   return cap(a,.32+.1*cos(2*a)+.035*sin(3*a),2)
  }
  weave(loop,9,11.3,p=>radial(p).cross(v(-p.z-69,0,p.x)).normalize(),1,.12)
  for(const s of sides)temple(s,-11)
 }
 if(style==='bantu'){
  const knots=[[0,.81,.97],[-.48,.24,.89],[.49,.24,.9],[-1.28,.31,.91],[1.28,.31,.89],
   [-1.97,.59,1],[1.97,.59,1],[-2.15,.24,.83],[2.15,.24,.85],[PI,.24,.89],[PI,.53,.9]]
  for(const [i,[a,t,f]] of knots.entries()){
   const p=cap(a,t,-7)
   coil(p,radial(p),16*f,30*f+4*noise[i],i*2.37,2)
  }
 }
 if(style==='bubble'){
  const beads=[[0,37,-159,15],[0,14,-196,12],[8,-59,-222,13],
   [19,-139,-239-gap,11],[22,-210,-242-gap,9],[13,-273,-233-gap,7]]
  for(let i=0;i<beads.length-1;i++){
   const [x,y,z,r]=beads[i],[u,h,d,b]=beads[i+1],size=[23,37,35,30,24][i]
   const keys=[0,.18,.46,.74,1].map(t=>{
    const w=r+(b-r)*t+(size-r)*sin(PI*t)
    return [x+(u-x)*t,y+(h-y)*t,z+(d-z)*t,w,0,0,w*.88]
   })
   panel(keys,{back:true,steps:16,cols:24,ridges:4,shade:1.04,arc:.38})
   if(i)band(x,y,z,r+1,i===1?6:1)
  }
  tailEnd(13,-273,-233-gap,1,10)
 }
 if(style==='fountain'){
  const p=cap(0,.9,-6)
  strand([offset(p,0,-15,0),offset(p,0,20,-15),[0,135,-145],[0,129,-174]],22,17,17,.86)
  band(0,115,-121,17,5)
  for(let i=0;i<11;i++){
   const a=i/5-1,dx=7*noise[i],x=42*a
   const h=161-27*abs(a)+8*noise[i+13]
   strand([p,[x*.26,121,-131],[x*.65,h,-158],[x+10,h-17,-197],
    [1.32*x+22,78,-224],[1.47*x+31,7,-232+dx],[1.38*x+22,-68,-231+dx],
    [x+12,-128,-236-gap],[x*.7-10,-159+21*noise[i+24],-249-gap]],
    16,13,35,.98+.14*noise[i+1],'back',a*.7)
  }
 }
 if(style==='twintails'){
  for(const s of sides){
   beginSide?.(s)
   const p=cap(1.92*s,.54,-9)
   for(let i=0;i<6;i++){
    const a=i/5-.5,b=8*noise[i+10]
    const lock=[p,[s*78,70,-137],[s*(114+24*a),80+b,-157],
     [s*(129+37*a),45,-193+b],[s*(135+37*a),-15,-216+b],
     [s*(124+48*a),-86,-224+b],[s*(92+44*a),-158,-239-gap+b],
     [s*(93+34*a),-208,-241-gap],[s*(130+25*a),-249+b*2,-249-gap]]
    strand(lock,17,11,40,1+.13*noise[i],'back',s*.34)
   }
   temple(s,-17)
  }
 }
 if(style==='plaits'||style==='boxer'){
  for(const s of sides){
   beginSide?.(s)
   const tight=style==='boxer'
   if(tight){
    // Warkocz holenderski wychodzi przy czole, przechodzi przez ciemię
    // i zwęża się przy karku. Oś poprzeczna pozostaje po tej samej stronie.
    weave(t=>{
     const a=1.01+1.51*t
     return cap(s*a,.075+.61*sin(PI*t)+.112*t,5)
    },5,9,()=>right,s,.1)
   }
   const p=cap(s*(tight?2.52:2.17),tight?.19:.22,-4)
   const x=tight?34:73,h=tight?196:293,w=tight?8.5:13.9
   const endX=s*(x+(tight?-10:11))
   const guide=t=>{
    const blend=1-(1-t)**5
    return v(p.x+(endX-p.x)*blend+s*10*sin(PI*t*1.67),p.y+(-h-p.y)*t,
     p.z+(-220-gap-p.z)*blend-12*sin(PI*t))
   }
   weave(guide,tight?4.5:5.7,w,()=>right,s,.69)
   const q=guide(1)
   tailEnd(q.x,-h+16,q.z,s,w*.81)
  }
 }
 if(style==='halfup'){
  const p=cap(PI,.76,-9)
  coil(p,v(-.1,.63,-.77),29,33,.52)
  panel([[0,53,-132,38,0,0,12,8],[0,18,-164,65,0,0,18,19],
   [0,-19,-185,78,0,0,21,20],[0,-72,-226,84,0,0,17,9],
   [4,-142,-244-gap,91,0,0,20,9],[0,-216,-249-gap,96,0,0,14,7],
   [-3,-280,-245-gap,89,0,0,9,4],[5,-329,-235-gap,77,0,0,3,6]],
   {steps:40,cols:42,back:true,arc:.31,ridges:7,ends:35})
  for(const s of sides){
   temple(s,3)
   for(let i=0;i<5;i++){
    const a=i*13
    strand([cap(s*(1.72+i*.24),.32,-3),[s*(77-.62*a),9,-118-a],
     [s*(90-a),-30,-161-a*.84],[s*(91-a),-75,-219-a*.41],
     [s*(96-a),-142,-250-gap-a*.29],[s*(80-a),-218,-264-gap],
     [s*(87-a),-291,-252-gap],[s*(67-a),-339+noise[i]*17,-236-gap]],
     17,10,35,.93+.17*noise[i],'back')
   }
  }
 }
 if(style==='locs'){
  // Wspólna warstwa od potylicy do karku wypełnia przerwy między
  // skrętami. Prowadnice opadają stale w dół i zawijają się pod spód.
  panel([[0,79,-105,38,0,0,9,10],[0,51,-143,64,0,0,14,23],
   [0,15,-161,78,0,0,15,34],[0,-25,-165,80,0,0,14,34],
   [0,-51,-162,73,0,0,7,30]],{back:true,steps:21,cols:32,ridges:8,shade:.8})
  for(const s of sides){
   beginSide?.(s)
   panel([[35,83,-69,0,0,-33,8,2],[67,54,-75,0,0,-53,13,9],
    [81,13,-74,1,0,-66,12,16],[83,-24,-71,1,0,-62,12,14],
    [78,-51,-75,2,0,-55,6,9]],{s,steps:20,cols:24,ridges:5,shade:.83})
   for(let i=0;i<19;i++){
    const t=i/18,a=.87+t*2.22,phase=noise[i+23]
    const end=-64-6*noise[i]+7*t
    const front=t<.18
    const x=s*96*sin(a),z=109*cos(a)
    const ring=(y,r,turn)=>[x*r+s*turn,y,-73+z*r+2*phase]
    const pts=[cap(s*a,.82,-11),cap(s*a,.66,1),
     ring(64,.73,1),ring(38,.92,1),ring(9,1,2*phase),
     ring(-21,1.015,3*phase),ring(end+12,1,phase),ring(end,.94,-2)]
    if(front){
     pts[2]=[s*50,70,2];pts[3]=[s*70,42,12];pts[4]=[s*77,10,8]
     pts[5]=[s*(77+4*phase),-12,7];pts[6]=[s*74,end+10,9];pts[7]=[s*70,end-6,9]
     for(let k=2;k<8;k++){pts[k][0]+=s*i*4.8;pts[k][2]-=i*7}
    }
    strand(pts,9.3,8.2,32,1+.12*noise[43+i])
    if(i%2===0)ornaments.push(()=>strand(pts.map((q,j)=>offset(q.isVector3?q:v(...q),s*3*sin(j),1,-3)),2.3,2,27,1.15))
   }
  }
 }

 if(fine)for(const draw of ornaments)draw()
}
