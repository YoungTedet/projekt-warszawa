// Length and bend origin are part of the cut. The hair engine handles the
// scalp, collar, texture, skinning, live controls and detail budget.
export const longCuts=[
 {id:'frenchbob',label:'French bob z grzywką',stretch:.24,bob:true},
 {id:'italian',label:'Włoski bob',stretch:.26,bob:true},
 {id:'micro',label:'Mikrobob',stretch:.19,bob:true},
 {id:'angled',label:'Bob asymetryczny',stretch:.23,bob:true},
 {id:'beveled',label:'Lob podwinięty',stretch:.29,bob:true},
 {id:'curve',label:'Grzywka w łuk',stretch:.32},
 {id:'bixie',label:'Bixie',stretch:.21,bob:true},
 {id:'butterfly',label:'Butterfly cut',stretch:.33},
 {id:'glass',label:'Glass hair · proste',stretch:.29},
 {id:'flip',label:'Wywinięte do obojczyków',stretch:.30},
 {id:'blowout',label:'Blowout lat 90.',stretch:.32},
 {id:'wolf',label:'Wolf cut',stretch:.32},
 {id:'curlshag',label:'Shag z lokami',stretch:.30},
 {id:'hime',label:'Hime cut',stretch:.31},
 {id:'hollywood',label:'Fale Hollywood',stretch:.31},
 {id:'mermaid',label:'Syrenie fale',stretch:.27}
]

// Hand-shaped silhouettes in mm about the eye midpoint. For each cut:
// part x, crown rise, width at ear, back length, hem width, graduation,
// then the front fall [drop, x, z, half width, depth, cut angle].
const patterns={
 frenchbob:[-3,3,95,96,87,7,[[38,85,1,18,11],[68,83,4,21,11],[87,78,6,19,7],[92,74,7,17,2,2]]],
 italian:[-26,15,104,121,99,15,[[41,93,3,22,15],[76,99,12,25,17],[99,90,16,24,13],[112,73,17,17,7],[108,62,12,5,2]]],
 micro:[3,0,89,61,83,2,[[31,81,1,15,9],[51,82,0,17,8],[57,82,0,17,2,-1]]],
 angled:[-24,4,95,70,80,4,[[36,83,1,18,10],[79,81,11,18,10],[120,73,22,14,7,8],[156,62,28,2,1]]],
 beveled:[0,6,99,152,94,12,[[44,88,5,21,12],[89,95,17,24,15],[124,90,23,26,13],[141,76,23,20,8],[146,61,18,10,2,1]]],
 curve:[-4,5,95,260,103,34,[[43,84,5,21,11],[87,91,16,24,12],[131,99,22,26,14],[178,91,30,31,12],[214,73,49,22,9],[223,52,55,4,2]]],
 bixie:[-29,9,90,72,61,25,[[26,79,0,12,9],[47,73,-1,8,7],[72,66,2,1,1]]],
 butterfly:[-6,13,101,354,105,73,[[48,91,7,21,14],[86,100,16,26,13],[126,91,21,26,12],[166,87,28,28,13],[214,109,45,24,12],[263,96,61,23,10],[312,65,68,17,7],[325,43,61,2,1]]],
 glass:[0,0,89,402,97,5,[[45,84,6,24,14],[92,84,16,28,15],[152,86,22,34,17],[209,86,38,36,16],[269,84,57,37,16],[330,82,62,38,13],[365,81,63,37,10],[379,81,63,35,3,7]]],
 flip:[-18,6,94,183,123,8,[[37,84,4,19,10],[71,82,10,20,11],[111,80,19,22,13],[145,89,23,20,11],[163,109,20,15,8,3],[151,134,18,4,2,6]]],
 blowout:[-18,21,109,273,107,48,[[42,98,8,25,15],[86,107,18,31,18],[125,89,25,30,17],[162,85,36,32,16],[192,105,48,31,17],[218,102,57,26,12],[235,78,58,14,8],[229,59,48,3,2]]],
 wolf:[-9,15,99,248,81,68,[[42,86,2,17,11],[75,96,12,20,10],[107,84,20,21,12],[148,89,28,18,9],[182,81,38,13,7],[209,92,44,2,1]]],
 curlshag:[-14,17,106,223,105,37,[[41,93,9,23,15],[76,103,18,26,16],[111,94,22,27,15],[141,103,32,25,13],[165,91,42,18,10],[178,77,46,6,4]]],
 hime:[0,1,91,375,107,3,[[35,80,4,14,10],[70,80,8,16,9],[89,80,12,17,7],[92,80,12,17,2]]],
 hollywood:[-36,10,97,307,98,32,[[34,92,5,20,13],[69,82,13,27,16],[112,105,21,29,14],[155,85,31,29,16],[199,109,45,31,16],[244,83,57,22,11],[273,91,63,17,8],[279,112,58,4,2]]],
 mermaid:[-8,8,104,437,119,51,[[36,87,7,22,13],[71,100,18,24,14],[106,89,21,25,15],[144,98,24,26,14],[185,85,36,27,13],[224,101,49,25,12],[267,86,61,25,11],[309,100,65,25,10],[351,82,69,21,10],[389,96,69,17,8],[408,81,61,3,2]]]
}
const {sin,cos,PI,max,min}=Math
const mix=(x,y,t)=>x+(y-x)*t

// Fringe guides follow the convex forehead. Even the shortest bob retains
// a solid lower edge, broken up only by the thinner tips over it.
function fringe(style,panel,strand){
 const preset={
  curlshag:[32,45,2,11],
  frenchbob:[21,47,5,9],micro:[39,43,0,6],hime:[22,57,1,1],
  curve:[28,55,13,9],wolf:[31,52,6,17]
 }[style]
 if(!preset)return
 const [height,span,bend,tips]=preset
 panel([[0,94,-35,27,0,0,5,5],[0,85,-2,39,0,0,9,8],
  [0,65,23,span-3,-1,0,9,10],[0,mix(height,61,.38),36,span,0,0,7,14],
  [0,height,36,span,style==='micro'?-4:0,0,2,15]],
  {steps:20,cols:32,ridges:6,ends:style==='hime'?0:2,arc:.51,shade:1.04})
 for(let i=-7;i<=7;i++){
  const u=i/7,x=u*span,y=height-bend*u*u
  const exit=y-tips*(.51+.36*cos(3.6*i))-(style==='micro'?4*u:0)
  const dx=style==='wolf'?9*sin(2*i+1):style==='micro'?5:2*u
  strand([[x*.52,76,10-8*u*u],[x*.87,61,29-10*u*u],[x,mix(54,y,.6),41-13*u*u],
   [x+dx*.6,y+1,38-14*u*u],[x+dx,exit,35-14*u*u]],style==='hime'?4:6.4,2.2,16,1.04,'front',-.12*u)
 }
}

export function drawLong({style,cap,panel,strand,quality,random,beginSide,amount,base}){
 const [part,rise,wide,length,hem,graduation,fall]=patterns[style]
 const short=length<125,long=length>210,straight=style==='glass'||style==='hime'
 const curly=style==='curlshag',sea=style==='mermaid',bouffant=style==='blowout'
 const fine=quality==='high'||quality==='ultra'
 const jitter=Array.from({length:19},()=>random()-.5)
 const nape=short?-175:-187
 const rear=[[0,93,-65,39,0,0,8,7],[0,93+rise*.6,-111,65,0,0,16,19],
  [0,66,-150,wide-10,0,0,17,26],[0,20,-170,wide,0,0,19,28],
  [0,-19,-176,wide+5,0,0,19,28]]
 if(short)rear.push([0,-length*.69,nape,wide+6,0,0,16,26])
 else{
  rear.push([0,-64,nape,wide+5,0,0,17,18],[0,-108,-201,wide+9,0,0,17,12])
  if(long){
   const count=sea?7:3
   for(let i=1;i<=count;i++){
    const t=i/(count+1),y=mix(108,length,t)
    const bend=sea?8*sin(t*PI*4):style==='hollywood'?11*sin(t*PI*2):0
    rear.push([bend,-y,-211-6*sin(t*PI),mix(wide+9,hem,t)+(sea?5*cos(t*PI*5):0),0,0,16,10])
   }
  }
 }
 rear.push([0,-length,short?-156:-207,hem+1,0,0,straight?2:4,short?20:9])
 panel(rear,{back:true,steps:short?27:long?48:32,cols:46,ridges:straight?5:8,shade:.9,ends:graduation*.48,arc:.26})
 fringe(style,panel,strand)
 for(const s of [-1,1]){
  beginSide(s)
  const seed=jitter[s<0?0:1],root=part*s
  const mirror=pts=>pts.map(([x,y,z])=>[x*s,y,z])
  const front=(pts,w,d,n=26,c=1)=>strand(mirror(pts),w,d,n,c,'front',-.21*s)
  const rearLock=(pts,w,d,n=27,c=.93)=>strand(mirror(pts),w,d,n,c,'back',.28*s)
  const near=style==='hollywood'&&s<0
  const lift=rise*(near?.34:1)
  const width=wide+(near?-10:0)+seed*2
  const shoulder=[[root*.62,78,-52,0,3,-32,4,0],[root*.52+20,99+lift*.43,-51,0,6,-57,10,5],
   [54,89+lift*.64,-58,0,8,-68,14,16],[77+lift*.3,58,-65,2,7,-73,14,17],
   [width-6,21,-71,1,7,-75,15,15],[width,-17,-76,1,4,-80,16,13]]
  if(short){
   const h=style==='angled'?(s>0?96:62):length-5
   shoulder.push([width+1,-h*.7,-81,1,4,-79,14,13],
    [hem,-h,-80,1,style==='angled'?18:0,-76,4,9])
  }else{
   shoulder.push([width,-57,-84,2,6,-82,15,11],[width+4,-90,-110,1,15,-74,15,7],
    [width+10,-108,-165,3,8,-33,13,5],[width+11,-130,-191,9,0,-13,13,3])
   if(long)shoulder.push([width+8,-length*.67,-209,14,0,-6,12,2],
    [hem+3,-length*.84,-214,13,0,-3,9,2])
   shoulder.push([hem,-length+min(graduation*.7,17),-205,straight?11:3,0,-1,2])
  }
  panel(shoulder,{s,steps:short?28:40,cols:28,ridges:5,arc:.2,shade:.99,ends:short?4:6})
  const bow=near?1:lift
  const main=[[root*.75,53,-9,0,4,-7,4],[root*.76+7,65+bow*.68,12,1,9,-16,11],
   [34,66+bow,22+bow*.42,3,12,-20,13],[56,54+bow*.6,14,9,10,-26,14],
   [72,30,5,12,6,-27,13],[width-14,-4,1,16,2,-24,13]]
  for(const [drop,x,z,w,d,angle=0] of fall){
   const t=drop/fall.at(-1)[0]
   const shortened=style==='angled'&&s<0?.46:near?.25:1
   const inset=near?min(1,drop/154):0
   main.push([(near?77+9*inset:x)+seed*t*3,-drop*shortened,(near?2-inset*63:z),
    w*(1-inset*.43),angle,-16*(1-min(1,drop/113))-2,d])
  }
  panel(main,{s,steps:short?28:sea?63:long?46:37,cols:30,ridges:straight?3:5,shade:1.05,ends:straight?1:4,arc:.21})

  // Concentrate the facial framing on the high side of a deep part.
  const bias=near?0:1
  const crown=[[root*.67,57,-4],[root*.77+17,65+bow,31],[43,51+bow*.58,35],[62,29+bow*.17,23]]
  const tuck=[[71,8,11],[79,-13,-6],[78,-36,-27],[68,-55,-35]]
  if(style==='bixie'||style==='angled'||style==='italian'||style==='hollywood'){
   if(s>0){
    front([[root,74,-4],[root+10,79+bow*.38,22],[12,64+bow,39],[37,49+bow*.83,39],
     [59,32+bow*.71,27],[72,16,16],[81,-14,9],[82,-38,3],[69,-56,6]],13,7,35,1.09)
   }else front([...crown,...tuck],11,6)
  }
  if(style==='bixie'||style==='wolf'){
   for(let i=0;i<5;i++){
    const z=8-i*22,h=18+12*i
    front([[root,86,-21],[48,94,-25-i*4],[83,62,z-16],[96,20,z-9],
      [104,-h*.65,z-5],[114+5*sin(i),-h,z]],12,7,29,1+.03*i)
   }
   if(s>0&&style==='bixie')front([[root,60,15],[-9,55,33],[18,37,39],[43,25,30],[61,12,23],[74,-4,13]],10,5,30)
   if(style==='wolf')for(let i=0;i<3;i++)front([...crown,[72,9,20],[72+i*7,-30,19],[91+i*7,-72,21],[106+i*7,-88-i*16,20]],10,5,28)
  }
  if(style==='butterfly'||bouffant||style==='curve'){
   // Rounded curtain fringe, feathered in two or three different lengths.
   const wing=style==='butterfly',count=wing?3:2
   for(let i=0;i<count;i++){
    const y=wing?67+i*62:bouffant?88+i*78:78+i*54
    const outward=wing?24:bouffant?18:6
    front([[root,59,9],[root+19,61+bow+i*4,34],[49,47+bow+i*6,39],
     [66,22,32],[68,-y*.41,25],[74,-y*.8,22+i*12],[87+outward,-y,22+i*13],
     [98+outward,-y+18,18+i*9]],16+i*2,8,37,1.06)
   }
  }
  if(style==='hime'){
   // A broad long layer behind the blunt jaw-length sidelocks.
   panel([[86,24,-19,10,2,-24,9],[94,-36,-10,20,1,-24,14],
    [95,-79,4,26,0,-10,15],[94,-122,15,28,0,-8,15],[93,-195,38,32,0,-5,15],
    [89,-263,59,33,0,-3,15],[84,-315,61,33,0,-2,12],[82,-345,64,31,0,-1,3]],{s,steps:38,cols:20,ridges:3})
  }
  if(curly||sea){
   for(let i=0;i<(curly?6:3);i++){
    const pts=[[root+i,82,0],[54,74,8]]
    const end=curly?120+12*i:379+10*i
    const steps=curly?26:25
    for(let j=0;j<=steps;j++){
     const t=j/steps,y=mix(51,-end,t),a=t*PI*(curly?6:5)+i*.81+seed
     const x=72+7*i+11*min(1,t*3)+(curly?12:9)*sin(a)
     const z=curly?19-5*i+11*cos(a)+max(0,-y-69)*.13:22-6*i+6*cos(a)+min(48,max(0,-y-118)*.29)
     pts.push([x,y,z])
    }
    front(pts,curly?10:12,curly?7:6,curly?54:51,.98+.04*(i%3))
   }
   if(curly)for(let i=0;i<3;i++){
    const x=i*18
    front([[x,79,-5],[x+4,62,28],[x+12,44,43],[x+5,32,47],[x-3,36,39],[x+3,45,33],[x+11,34,33],[x+6,21+i*3,40]],8,5,31)
   }
  }
  if(bias&&['flip','beveled','glass','hollywood','mermaid','italian','angled'].includes(style)){
   const tail=main.slice(6).map(([x,y,z,w])=>[x-.58*w,y,z+12])
   front([...crown,[69,-3,21],...tail],straight?7:11,5,long?49:31,1.05)
  }
  // Body waves terminate at staggered heights. An unbroken hem is retained
  // on the two straight cuts and the cropped, precision-cut bobs.
  if(curly||sea||style==='hollywood')for(let i=0;i<3;i++){
   const x=12+i*25,off=jitter[2+i+(s>0?3:0)]*5
   const end=length-(i*.13+.11)*graduation+off
   const pts=[[x*.25,93,-92],[x*.68,79,-131],[x,46,-166+i*4],[x,1,-180+i*5]]
   const count=sea?11:curly?9:6
   for(let j=1;j<=count;j++){
    const t=j/count,y=-t*end
    const amplitude=sea?11:curly?10:12
    pts.push([mix(x,x*hem/96,t)+amplitude*sin(t*PI*(sea?5:curly?6:2)+i*.8),y,
     -178-35*min(1,-y/168)+5*i])
   }
   rearLock(pts,22,5,sea?47:38,.96+.03*i)
  }
  if(quality!=='low'){
   const edge=main.map(([x,y,z,w])=>[x+w*.66,y,z+5])
   front(edge,5.5,3.3,short?24:long?43:32,1.09)
   if(curly||sea)rearLock(shoulder.map(([x,y,z])=>[x+4,y,z-2]),8,6,35,1.05)
  }
  if(fine){
   for(let i=0;i<(quality==='ultra'?4:2);i++){
    const f=i%2===0?.73:-.72,d=jitter[10+i+(s>0?5:0)]*5
    const line=main.map(([x,y,z,w,,dz,thick])=>[x+w*f+d*.6,y,z+f*dz+thick*.72+i*.26])
    front(line,1.35+.3*i,.91,short?23:long?46:30,1.11)
   }
  }
 }
}
