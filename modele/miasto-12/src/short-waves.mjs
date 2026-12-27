// Każda fala zaczyna i kończy się przy powierzchni głowy. Współrzędne
// prowadnic to azymut i położenie między linią włosów (0) a czubkiem (1).
export function shortWaves({strand,cap,quality,random}){
 const {sin,cos,PI}=Math
 const fine=quality==='high'||quality==='ultra'
 const jitter=amount=>amount*(2*random()-1)
 const guides=[]
 function wave(a,start,end,turn,width,rise,drop=0){
  const phase=jitter(.65),bend=(turn<0?1:-1)*(.065+jitter(.027))
  const height=rise+jitter(.85),shade=.99+jitter(.105),tilt=jitter(.24)
  const points=[]
  for(let i=0;i<=10;i++){
   const t=i/10,arch=sin(PI*t)
   const angle=a-turn*(1-t)+bend*sin(2*PI*t+phase)*arch
   const h=start+(end-start)*t-.024*arch*sin(PI*t+phase)
   const lift=height*arch*(1+.23*sin(2*PI*t+phase))-3*(1-t)**4-(drop?2:8)*t**3
   const p=cap(angle,h,lift)
   // Kilka krótszych kosmyków zawija się na czole. Nie przedłużamy
   // samego czepka, którego ostatni pierścień jest schowany w skórze.
   if(drop){
    p.y-=drop*t**4
    p.z+=drop*.33*t**3
    p.x-=drop*.39*t**5
   }
   points.push(p)
  }
  const depth=width*.41
  strand(points,width,depth,17,shade,'round',tilt)
  guides.push({points,width,depth,tilt,shade})
 }

 // Potylica i łagodne przejście od skroni do dłuższych fal nad uchem.
 for(const s of [-1,1]){
  for(let i=0;i<5;i++){
   const a=s*(1.15+.407*i+jitter(.038)),back=i/4
   wave(a,.71+.17*back+jitter(.045),.23+.28*back+jitter(.044),
    .07+s*.40,10+2*back,1.9+1.3*back)
  }
 }
 // Wir przesunięty za środek głowy. Każda prowadnica przechodzi
 // z tylnej połowy na przód bez skręcania się wokół bieguna.
 for(const x of [-.49,-.16,.19,.49]){
  const path=[]
  for(let i=0;i<=10;i++){
   const t=i/10,arc=sin(PI*t)
   const side=x+.14*t-.085*arc
   const along=.46*t-.21
   const a=Math.atan2(side,along)
   path.push(cap(a,1-Math.hypot(side*.46,along),5.5*arc-1))
  }
  strand(path,11,5.6,15,1+jitter(.09),'round',-.16)
 }
 // Dwie zachodzące na siebie warstwy. Nierówne końce i zróżnicowana
 // krzywizna rozbijają regularny rytm pasm widocznych od czoła.
 for(let i=0;i<7;i++){
  const a=-1.05+i*.349+jitter(.045)
  wave(a,.84+jitter(.046),.26+.066*cos(3.1*i)+jitter(.025),.49+jitter(.14),
   13+jitter(1.7),7.2+1.7*cos(i*2.7))
 }
 for(const [a,end,turn,width,rise,drop] of [
  [-1.02,.08,-.32,8,2,0],[-.77,.049,-.27,10,4,0],
  [-.46,.046,.16,10,6,5],[-.13,.061,.41,14,9,3],
  [.15,.049,.52,15,10,7],[.32,.07,.45,13,8,3],
  [.58,.075,.49,12,6,0],[.81,.06,.51,10,5,0],[1,.09,.43,8,4,0]
 ])wave(a+jitter(.025),.55+jitter(.075),end,turn,width,rise,drop)

 // Pasemka leżą na tej samej krzywej co główny pukiel. Dokładniejsze
 // poziomy dodają włókna na końcu, więc podstawowy kształt jest stały.
 if(quality==='low')return
 function detail(guide,side,size){
  const {points,width,depth,tilt,shade}=guide
  const path=points.map((c,i)=>{
   const t=i/10,arch=sin(PI*t)
   const tangent=points[Math.min(i+1,10)].clone().sub(points[Math.max(0,i-1)]).normalize()
   const radial=c.clone().set(c.x,c.y-5,c.z+69).normalize()
   const across=tangent.clone().cross(radial).normalize().applyAxisAngle(tangent,tilt)
   const normal=across.clone().cross(tangent).normalize()
   return c.clone().addScaledVector(across,width*(side+.12*sin(5*t))*arch)
    .addScaledVector(normal,depth*(.86-.48*side*side)*arch)
  })
  strand(path,size,size*.71,16,shade*(1.07+jitter(.085)),'round',tilt)
 }
 // Nad uszami włosy docięte są bliżej skóry. Mniejsze łuki
 // biegną w kierunku potylicy i wtapiają się w obrys głowy.
 for(const s of [-1,1])for(let i=0;i<6;i++){
  const a=s*(1.12+.223*i+jitter(.02))
  const end=.12+.027*i+jitter(.021)
  const path=[]
  for(let j=0;j<=7;j++){
   const t=j/7
   path.push(cap(a-.27*s*(1-t),end+.35*(1-t),1.92*sin(PI*t)-3.36))
  }
  strand(path,7.7+jitter(.8),2.18,10,.89+jitter(.13))
 }
 for(let i=10;i<guides.length;i+=2)detail(guides[i],.42,2.2)
 if(fine){
  for(let i=1;i<guides.length;i+=2)detail(guides[i],-.34,1.9)
  for(let i=17;i<guides.length;i++)detail(guides[i],.08,1.27)
 }
 if(quality==='ultra'){
  for(const g of guides)detail(g,-.68,1.08)
  for(let i=10;i<guides.length;i++)detail(guides[i],.74,.94)
 }
}
