export const shortCuts=[
 {id:'buzz',label:'Buzz cut',lift:4,clip:true},
 {id:'crew',label:'Crew cut',lift:8,clip:true},
 {id:'taper',label:'Teksturowana grzywka',lift:12,clip:true},
 {id:'french',label:'French crop',lift:9,clip:true},
 {id:'ivy',label:'Ivy League',lift:9,clip:true},
 {id:'mullet',label:'Modern mullet',lift:10,clip:true},
 {id:'fauxhawk',label:'Faux hawk',lift:8,clip:true},
 {id:'caesar',label:'Cezar',lift:6,clip:false},
 {id:'curtains',label:'Przedziałek lat 90.',lift:13,clip:false},
 {id:'skater',label:'Skater flow',lift:14,clip:false},
 {id:'pomp',label:'Pompadour',lift:15,clip:true},
 {id:'slick',label:'Slick back',lift:7,clip:false},
 {id:'mod',label:'Mod bowl',lift:16,clip:false},
 {id:'hightop',label:'High top fade',lift:17,clip:true},
 {id:'afro',label:'Okrągłe afro',lift:26,clip:false},
 {id:'twists',label:'Krótkie skręty',lift:11,clip:true}
]

// Prowadnice w milimetrach od środka oczu. Przy skroniach i nad czołem
// punkty prowadzimy po zmierzonym obrysie głowy, osobno dla każdego modelu.
export function drawShort({style,cap,panel,strand,quality,random,amount=0,base}){
 const {sin,cos,abs,PI,max,min}=Math
 const jitter=n=>(2*random()-1)*n
 const top=cap(0,1).y,volume=1+.18*amount
 const ring=a=>Math.atan2(sin(a),cos(a))
 const sample=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n))
 const sides=[-1,1]
 const details=[]
 function lock(path,width,depth,steps=17,shade=1,tilt=0){
  strand(path,width,depth,steps,shade,'round',tilt)
  details.push({path,width,depth,steps,shade,tilt})
 }
 // Przeczesane warstwy o spiętych nasadach i różnej długości końcówek.
 function comb(a,start,end,turn,w,rise,drop=0,bend=0){
  const swing=jitter(.032),phase=jitter(.62)
  const path=sample(10,t=>{
   const arc=sin(PI*t),curl=bend*sin(2*PI*t+phase)
   const angle=ring(a-(1-t)*turn+arc*(curl+swing))
   const h=start+(end-start)*t
   const lift=rise*volume*arc-3*(1-t)**3-(drop?0:6)*t**4
   const p=cap(angle,h,lift)
   if(drop){
    p.y-=drop*t**3
    p.z+=drop*.36*t**3
    p.x+=.18*drop*sin(3*a)*t**3
   }
   return p
  })
  lock(path,w,.44*w,17,.98+jitter(.096),jitter(.17))
 }

 if(style==='buzz'){
  // Dużo krótkich włókien blisko skóry, bez grzywki ani wypukłego grzebienia.
  for(let i=0;i<46;i++){
   const a=ring(2.4*i),t=.19+.68*((i+.5)/46)
   const path=sample(4,x=>cap(ring(a+.042*x),t+.091*x,.51*sin(PI*x)-1.21))
   lock(path,2.4,.74,7,.9+jitter(.16))
  }
 }else if(style==='crew'){
  // Krótka szczotka. Czoło odsłonięte, najdłuższe pasma przy linii czoła.
  for(let row=0;row<3;row++)for(let i=-5;i<=5;i++){
   const a=i*.16+jitter(.051),h=.051+row*.157+jitter(.023)
   const height=(14-4*row)*(1-.42*abs(a))+jitter(2)
   const p=sample(6,t=>{
    const v=cap(a+.18*t,h+.29*t,2*sin(PI*t)-4)
    v.y+=height*t*volume-6*t**4
    v.z+=t*(7-row*3)
    v.x-=4*t
    return v
   })
   lock(p,8.6-row,3.8,10,1+jitter(.1))
  }
 }else if(['taper','french','caesar'].includes(style)){
  const caesar=style==='caesar',rough=style==='taper'
  for(let i=-5;i<=5;i++){
   const a=i*.183
   comb(a,.85+jitter(.03),.17,rough?.28+jitter(.17):.08,11,rough?9:3,0,rough?.085:.023)
  }
  if(rough){
   for(let i=-5;i<=5;i++){
    const a=.152*i+jitter(.039),length=19+9*cos(1.7*i)+jitter(3)
    comb(a,.52+jitter(.07),.054,.16+jitter(.26),10+jitter(2),9+jitter(3),length,.092)
   }
  }else{
   // Równy brzeg spoczywa na zamkniętym pasie. Kilka pukli łamie gładką linię cięcia.
   const y=caesar?45:35,w=caesar?51:56
   panel([[0,86,-42,33,0,0,5,5],[0,86,-8,50,0,0,8,10],
    [0,70,14,w,0,0,8,14],[0,56,21,w,0,0,4,22],
    [0,y,caesar?23:25,w,-1,0,2.2,29]],
    {steps:18,cols:32,ridges:6,shade:.96,ends:caesar?4:2,arc:.31})
   for(let i=-4;i<=4;i++)comb(i*.145,.44,.066,caesar?-.034:.14,
    caesar?6.6:8,caesar?7:10,(caesar?14:23)-.21*i*i+jitter(2.1))
  }
 }else if(style==='ivy'){
  // Boczne rozdzielenie. Większa partia biegnie poprzecznie do skroni.
  for(let i=0;i<9;i++){
   const t=i/8
   const p=sample(12,u=>{
    const arch=sin(PI*u)
    return cap(-.64+u*(1.74+.44*t),.056+.54*t+(.11+.13*t)*arch+.04*u,
     (5+3*(1-t))*arch*volume-5*(1-u)**3-6*u**4)
   })
   lock(p,8.4,5,20,1+jitter(.08),-.23)
  }
  for(let i=0;i<6;i++)comb(-1.04-.18*i,.28+.094*i,.12+.065*i,-.41,7,3)
 }else if(style==='mullet'||style==='skater'){
  const long=style==='mullet'
  // Dłuższy tył odchyla się od kołnierza. Mullet zostawia odsłonięte uszy.
  if(!long)for(let i=-4;i<=4;i++)comb(.24*i,.74,.19,.54,14,7,0,.065)
  const pad=base==='m'?8:0
  // Pełna warstwa pod falami. Wygięcie brzegów zawija ją za uszami,
  // a krawędź kończy się wyżej przy skroniach niż na środku karku.
  const length=long?137:78
  panel([[0,91,-73,36,0,0,7,5],[0,88,-112,62,0,0,12,16],
   [1,62,-149,76,0,0,14,30],[2,22,-165,84,0,0,17,36],
   [0,-17,-172,87,0,0,17,37],[-2,-44,-180,86,0,0,16,34],
   [-1,-length*.78,-187-pad,81,1,0,12,31],
   [3,-length,-191-pad,72,3,1,3,27]],
   {back:true,steps:32,cols:46,ridges:6,ends:long?35:22,shade:.93,arc:.32})
  for(const s of sides){
   panel([[49,72,-97,4,0,-18,5],[68,47,-109,6,6,-29,9],
    [78,8,-116,6,9,-30,10],[84,-29,-126,5,8,-34,11],
    [87,-length*.66,-148-pad,7,6,-20,9],[76,-length*.86,-171-pad,3,0,-5,2]],
    {s,steps:21,cols:18,ridges:3,shade:.95})
  }
  for(let i=-5;i<=5;i++){
   const x=i*.19,a=ring(PI-1.11*x)
   const end=-length+36*x*x+9*sin(i*2.7)+jitter(7)
   const p=sample(13,t=>{
    const v=cap(a,.87-.68*t,12*sin(PI*t)-3)
    const f=max(0,(t-.44)/.56)
    v.x+=(x*(72-15*x*x)-v.x)*f+7*f*sin(12*t+i*.72)
    v.y+=(end-v.y)*f*f
    v.z+=(-202-pad+29*x*x-v.z)*f+5*f*cos(11*t+i*.79)
    return v
   })
   lock(p,15+jitter(2),9.2,27,.95+jitter(.08))
  }
  for(const s of sides){
   for(let i=0;i<5;i++){
    const t=i/4
    if(long)comb(s*(.19+.184*i),.73,.086,s*.18,12,8,8+jitter(4),.065)
    else{
     const p=[cap(s*.35,.41+.38*t,-4),cap(s*.78,.41+.34*t,11),
      cap(s*1.16,.33+.17*t,14),cap(s*1.49,.18,12),
      [s*87,-12-9*t,-87],[s*95,-32-16*t,-113],[s*(88+9*t),-38-27*t,-146]]
     lock(p,13,7.4,23,1+jitter(.12),s*.32)
    }
   }
   if(!long)comb(s*.94,.63,.1,s*.69,13,12,16,.061)
  }
 }else if(style==='fauxhawk'){
  // Wąski grzebień zbiega się pośrodku i stopniowo opada na kark.
  panel([[0,64,5,14,0,0,4],[0,88,11,21,0,0,7],
   [1,110,-18,18,0,0,9],[0,122,-63,16,0,0,9],
   [0,104,-116,15,0,0,9],[0,64,-155,10,0,0,4]],
   {steps:32,cols:18,arc:.34,shade:.95})
  for(let i=0;i<17;i++){
   const z=i/16,front=z<.5
   for(const s of sides){
    const p=sample(8,t=>{
     const h=front?.14+1.7*z:1-1.19*(z-.5)
     const a=front?s*.65:s*(PI-.48)
     const v=cap(a,h,-5)
     const centre=cap(front?0:PI,h)
     v.lerp(centre,t)
     v.y+=t*volume*(12+24*sin(PI*(.19+.78*z)))*(.9+.12*cos(i*3+s))
     v.x+=t*(s*3.1+4*sin(11*z));v.z+=t*8
     return v
    })
    lock(p,12,7,13,.98+jitter(.13),.29*s)
   }
  }
 }else if(style==='curtains'){
  // Dwie miękkie połówki przedziałka biegną prosto od linii czoła.
  for(const s of sides){
   panel([[-2,54,18,0,6,-10,5],[13,66+2*s,23,1,11,-16,11],
    [33,69+2*s,20,4,13,-23,14],[51,54+3*s,15,8,11,-21,14],
    [60,33,12,9,7,-18,10],[61,18,12,8,3,-11,6],
    [53,11+3*s,7,2,1,-2,1]],{s,steps:23,cols:26,ridges:4,arc:.37})
   panel([[1,84,-20,0,13,-36,8],[29,99,-35,1,15,-52,11,5],
    [58,82,-52,5,10,-61,14,10],[74,47,-58,7,5,-64,14,14],
    [83,17,-64,4,4,-59,11,12],[82,-12,-77,4,4,-37,7,5],
    [74,-28,-98,1,2,-9,2]],{s,steps:23,cols:28,ridges:4,arc:.33})
   lock([[0,55,22],[12*s,62,31],[29*s,58,33],[46*s,44,28],
    [54*s,27,24],[53*s,15+2*s,17]],5.8,3.8,18,1.08,s*.13)
  }
  for(const s of sides)for(let i=0;i<7;i++){
   const f=i/6,drop=jitter(3)+3*s
   const p=[cap(s*.06,.066+.69*f,-5),cap(s*.25,.27+.55*f,8),
    cap(s*.56,.31+.4*f,14),cap(s*.83,.23+.24*f,16),
    [s*(58+22*f),39-18*f,14-78*f],[s*(58+28*f),14-39*f+drop,13-80*f],
    [s*(49+32*f),15-51*f+drop,5-89*f]]
   lock(p,12+jitter(1.5),7.4,24,1+jitter(.08),s*.17)
  }
 }else if(style==='slick'||style==='pomp'){
  const pomp=style==='pomp'
  // Od razu od linii czoła do tyłu. W pompadour wywinięcie
  // nad czołem wysuwa się przed najbliższy punkt grzywki.
  for(let i=-6;i<=6;i++){
   const x=i/6,a=x*.97,m=1-x*x
   const p=[cap(a,.047,-3),cap(a,.224,3),
    cap(a,.39,(pomp?25:3)*m),cap(a,.56,(pomp?24:4)*m),
    [x*57,top-23*x*x+(pomp?15:1)*m,-66],
    [x*55,top-24*x*x-3,-108],cap(ring(PI-a),.68,2),cap(ring(PI-a),.42,-5)]
   if(pomp){
    p[2].z+=12*m;p[2].y+=11*m
    p[3].z+=9*m;p[3].y+=11*m
   }
   lock(p,8.8,pomp?7:4,27,1+jitter(.08),.09*x)
  }
  for(const s of sides)for(let i=0;i<5;i++){
   const f=i/4
   const x=s*(.87+.04*f)
   const start=cap(x,.12+.38*f,-5)
   const middle=cap(s*1.52,.17+.36*f,1)
   const back=cap(s*2.35,.39+.26*f,-6)
   const p=sample(9,t=>{
    const a=sin(PI*t)
    const v=start.clone().lerp(back,t)
    v.x=(1-a)*v.x+a*middle.x
    v.y+=3*a
    return v
   })
   lock(p,6.7,3.1,16,.95)
  }
 }else if(style==='mod'){
  // Okrągły obrys ponad uchem i ciężka, równo cięta grzywka.
  const row=(y,z,w,d,b)=>[0,y,z,w,0,0,d,b]
  panel([row(88,-84,45,7,6),row(102,-47,63,12,18),
   row(91,-4,73,14,24),row(61,24,75,11,34),row(33,31,68,3,33)],
   {steps:29,cols:44,ridges:7,ends:3,arc:.56})
  for(const s of sides){
   panel([[14,96,-72,0,3,-41,6],[52,92,-69,0,5,-58,14,9],
    [79,66,-69,0,6,-74,15,14],[86,27,-72,0,12,-79,12,18],
    [85,-7,-76,0,27,-76,4,22]],{s,steps:24,cols:30,ridges:5,arc:.43})
  }
  for(let i=-6;i<=6;i++)comb(i*.133,.74,.071,.038,9,7,24-6*(i/6)**2)
 }else if(style==='hightop'){
  // Płaska góra z lekko zaokrąglonymi narożnikami.
  const height=130+8*amount
  panel([[0,42,-72,55,0,0,60],[0,70,-72,66,0,0,82],
   [0,height-17,-72,65,0,0,79],[0,height-5,-72,62,0,0,76],
   [0,height,-72,52,0,0,61],[0,height+2,-72,18,0,0,25]],
   {back:true,steps:24,cols:64,ridges:14,shade:.87,arc:.49})
  for(let i=0;i<28;i++){
   const a=2*PI*i/28,x=sin(a),z=cos(a)
   const v=cap(ring(a),.31+.16*abs(a/PI-1),-5)
   const y=top+17+jitter(2)
   lock([v,[x*63,y-42,-72+z*79],[x*65,y-15,-72+z*78],
    [x*60,y-4,-72+z*72],[x*43,y,-72+z*54]],9,5,13,.92)
  }
 }else if(style==='afro'||style==='twists'){
  const afro=style==='afro'
  const count=afro?98:81
  // Kolejne skręty wyrastają z rozłożonych spiralnie miejsc na głowie.
  // Z tyłu linia włosów schodzi niżej. Osobne rzędy pokrywają
  // szerszą powierzchnię między potylicą a karkiem.
  for(let i=0;i<count+(afro?46:17);i++){
   const rear=i-count,r=(i+.5)/count
   const a=rear<0?ring(i*2.399963):ring(PI-1.11+2.22*((rear*.61803)%1))
   const h=rear<0?1-Math.sqrt(1-r)*(afro?.90:.72)-(!afro&&abs(a)<.89?.21:0)
    :.15+(rear/(afro?46:17))*.55
   const start=cap(a,h,-4)
   const normal=start.clone().set(start.x,start.y-5,start.z+69).normalize()
   const side=start.clone().set(cos(a),0,-sin(a))
   const down=side.clone().cross(normal).normalize()
   const phase=random()*2*PI,radius=afro?6+jitter(1):2.6+jitter(.7)
   const length=(afro?19+jitter(4):27+jitter(6))*volume
   const p=sample(14,t=>{
    const u=phase+(afro?8.7:14.8)*t
    const lift=afro?length*sin(PI*t):length*t*(1.6-.89*t)
    return start.clone().addScaledVector(normal,lift).addScaledVector(side,radius*cos(u)+6*t)
     .addScaledVector(down,radius*sin(u)+(afro?18:27)*t)
   })
   strand(p,afro?14:8,afro?10:6.4,afro?14:17,1+jitter(.14))
   details.push({path:p,width:afro?14:7,depth:afro?10:6,steps:16,tilt:0,shade:1})
  }
 }

 // Płytkie pasemka nad uszami łagodzą granicę między dłuższą górą
 // a przystrzyżonymi bokami. Nie zasłaniają dolnej części cieniowania.
 if(['crew','ivy','taper','caesar','french','mullet','curtains','skater','fauxhawk'].includes(style)){
  for(const s of sides)for(let i=0;i<6;i++){
   const t=i/5,a=s*(.88+.23*i)
   lock(sample(8,u=>cap(a+s*.31*(u-.5),.52+.22*t-.35*u,3.4*sin(PI*u)-3.4)),
    7.3,2.1,13,.93+jitter(.08))
  }
 }

 // Dodatkowe włókna są wyprowadzane z gotowych prowadnic. Brak
 // losowań przed tym etapem zależnych od wybranego poziomu jakości.
 if(quality==='low'||style==='buzz')return
 const stride=quality==='ultra'?1:quality==='high'?2:4
 for(let i=0;i<details.length;i+=stride){
  const {path,width,depth,steps,shade,tilt}=details[i]
  const p=path.map(c=>c.isVector3?c:cap(0,.3).set(...c))
  const fine=p.map((v,j)=>{
   const t=j/(p.length-1)
   const normal=v.clone().set(v.x,v.y-5,v.z+69).normalize()
   const tangent=p[min(j+1,p.length-1)].clone().sub(p[max(j-1,0)]).normalize()
   const side=tangent.clone().cross(normal).normalize()
   const arch=sin(PI*t)
   return v.clone().addScaledVector(normal,depth*.79*arch)
    .addScaledVector(side,.36*width*arch*cos(3*t+i))
  })
  strand(fine,1.63,1.04,steps,shade*1.07,'round',tilt)
 }
}
