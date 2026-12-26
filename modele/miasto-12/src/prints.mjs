// Oryginalne motywy drukowane w układzie 1024 × 1024.
// Rysujemy w bieżącym przekształceniu, bez czyszczenia tkaniny pod nadrukiem.
export const prints=[
 {id:'powisle',label:'Powiśle o zmierzchu'},
 {id:'peloton',label:'Warszawski peleton'},
 {id:'adi',label:'aDi · Krzywe pasy'},
 {id:'swoz',label:'S-WÓZ'},
 {id:'kawa',label:'Kawa i szosa'},
 {id:'offroad',label:'OFFROAD'},
 {id:'kwiaty',label:'Kwiaty z Mazowsza'},
 {id:'tramwaj',label:'Nocna linia'},
 {id:'deska',label:'Deska i gołąb'},
 {id:'wisla',label:'Fala na Wiśle'}
]

const ink='#14243a',paper='#fff1ca',red='#f04438',sun='#ffb632',sky='#72d3ca'
const leaf='#12664f',pink='#fc76a1',blue='#2357ac',plum='#4c2047'
export function drawPrint(ctx,id){
 if(!prints.some(item=>item.id===id))return false
 function vector(d,fill,edge,width=12){
  const p=new Path2D(d)
  if(fill){ctx.fillStyle=fill;ctx.fill(p,'evenodd')}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(p)}
 }
 const line=(d,c=ink,w=12)=>vector(d,null,c,w)
 function disc(x,y,r,color,border,w){
  vector('M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0Z',color,border,w)
 }
 function local(x,y,a,s,draw){
  ctx.save()
  try{ctx.translate(x,y);ctx.rotate(a);ctx.scale(s,s);draw()}finally{ctx.restore()}
 }
 function title(text,x,y,w,h,fill=paper,edge=null,slant=0){
  ctx.save()
  try{
   ctx.font='900 160px "Arial Black","Helvetica Neue",Arial,sans-serif'
   ctx.textAlign='center';ctx.textBaseline='alphabetic'
   const metric=ctx.measureText(text)
   const top=metric.actualBoundingBoxAscent||119,base=metric.actualBoundingBoxDescent||0
   ctx.translate(x,y)
   ctx.transform(1,0,slant,1,0,0)
   ctx.scale(w/metric.width,h/(top+base))
   if(edge){
    ctx.lineWidth=21;ctx.strokeStyle=edge
    ctx.strokeText(text,0,(top-base)/2)
   }
   ctx.fillStyle=fill
   ctx.fillText(text,0,(top-base)/2)
  }finally{ctx.restore()}
 }
 const star=(x,y,r,c=paper)=>local(x,y,0,r/50,()=>vector('M0 -50Q6 -8 42 0Q6 6 0 50Q-5 7 -42 0Q-5 -6 0 -50Z',c))
 const sticker=(d,fill=ink)=>{vector(d,fill,paper,34);line(d,ink,13)}
 function wheel(x,y,r,border=ink){
  disc(x,y,r,paper,border,25)
  for(let i=0;i<8;i++)local(x,y,i*Math.PI/8,r/100,()=>line('M0 -94V94',border,3))
  disc(x,y,r*.18,border)
 }
 function water(y,w,c){
  const n=7
  for(let i=0;i<n;i++){
   const x=512-w/2+i*w/n
   line('M'+x+' '+y+'q'+w/(n*4)+' -24 '+w/(2*n)+' 0t'+w/(2*n)+' 0',c,16)
  }
 }

 ctx.save()
 try{
  ctx.lineJoin='round';ctx.lineCap='round'
  if(id==='powisle'){
   // Most, iglica i odbicie słońca na drugim brzegu.
   sticker('M85 735V463A427 375 0 0 1 939 463V735L512 939Z')
   disc(536,403,248,sun)
   for(let j=0;j<7;j++){
    const y=309+j*34
    line('M249 '+y+'H821',j<2?ink:red,5+j*3)
   }
   vector('M94 584V404H143V462H179V395H233V428H262V374H290V294L326 252V424H350V383H391V471H550V404H610V359H631V283H646L654 183L662 283H677V359H695V424H741V306H787V460H818V403H885V497H930V584Z',ink)
   for(const [x,y] of [[307,309],[651,303],[764,329],[205,417],[843,426]]){
    for(let i=0;i<4;i++)line('M'+x+' '+(y+19*i)+'h8',sun,6)
   }
   for(const x of [348,677]){
    for(let j=0;j<5;j++)for(const side of [-1,1]){
     line('M'+x+' '+(344+25*j)+'L'+(x+side*(154-28*j))+' 539',paper,5)
    }
    line('M'+(x-18)+' 575L'+x+' 330L'+(x+18)+' 575',paper,14)
   }
   line('M119 544H905',paper,18)
   water(599,752,sky);water(646,647,sky)
   star(241,266,36);star(802,233,27)
   title('POWIŚLE',512,748,855,154,paper,ink,-.09)
   title('WARSZAWA',512,856,220,28,sun)
  }
  if(id==='peloton'){
   // Sylwetka kolarza pochylonego nad kierownicą typu baranek.
   disc(512,512,425,paper,ink,18)
   disc(512,512,396,sun,red,9)
   for(let i=0;i<4;i++)line('M138 '+(405+i*43)+'h'+(294-21*i),[red,paper,leaf,ink][i],26)
   wheel(287,629,165);wheel(738,629,165)
   const frame='M287 629L397 418L487 629H287M487 629L665 433L397 418M738 629L656 404'
   line(frame,ink,36);line(frame,red,20)
   line('M373 402H443M644 404H717C771 404 762 474 717 472',ink,24)
   disc(487,629,41,red,ink,10)
   line('M487 629L543 679H591',ink,14)
   line('M412 387L475 501L402 617L434 644',ink,46)
   line('M398 366L533 443L548 653',ink,72)
   line('M526 487L548 638',paper,39)
   line('M532 493L538 539',red,40)
   line('M543 659L602 673',ink,28)
   vector('M343 376Q342 256 531 195Q598 172 635 245L564 348L479 350L439 394Z',leaf,ink,17)
   line('M423 263L472 341',paper,35)
   line('M453 241L503 326',red,19)
   line('M572 267L597 356L695 408',ink,57)
   line('M584 310L601 350L685 397',paper,30)
   disc(672,238,64,paper,ink,17)
   vector('M596 237C598 130 720 148 758 216L792 236H664L642 257Z',red,ink,15)
   line('M681 248H741L723 271H690Z',ink,14)
   title('PELETON',512,827,560,92,ink,paper,-.13)
  }
  if(id==='adi'){
   // Wstążki zawracają jak na węźle drogowym, litery kreślone ręcznie.
   local(512,510,-.09,1,()=>{
    const stripes=['M-334 -126C-250 -364 -53 -25 47 -231S317 -246 329 -166',
     'M-332 -18C-218 -240 -19 78 124 -132Q219 -266 340 -70']
    for(const d of stripes)line(d,paper,100)
    for(const d of stripes)line(d,ink,79)
    line(stripes[0],red,54);line(stripes[1],sun,54)
    const letters='M-173 74V42H-90V303H-173V276C-269 366 -383 280 -378 168C-374 52 -266 -9 -173 74ZM-174 169A57 62 0 1 0 -288 169A57 62 0 1 0 -174 169ZM-44 -15H69C289 -15 278 304 71 304H-44ZM46 66V224H65C160 224 166 66 66 66ZM264 61H352V304H264Z'
    vector(letters,ink,paper,36);vector(letters,ink)
    disc(308,-10,46,red,paper,14)
    star(175,-322,39,sky)
   })
  }
  if(id==='swoz'){
   // Wózek zakupowy na szosowych kołach. Uchwyt przechodzi w kierownicę.
   local(512,511,-.105,1,()=>{
    for(const [y,x,c] of [[-176,-451,sky],[-92,-397,sun],[-8,-438,red]]){
     line('M'+x+' '+y+'h231',paper,49)
     line('M'+x+' '+y+'h231',c,27)
    }
    wheel(-150,198,130);wheel(229,198,130)
    const tubing='M-367 -322H-258L-150 197H230L324 -136Q390 -259 429 -163Q448 -113 392 -105'
    line(tubing,paper,53);line(tubing,ink,31)
    sticker('M-283 -228L356 -228L253 85H-177Z',red)
    title('S-WÓZ',38,-84,505,163,paper,ink,-.14)
    line('M-128 36H213',ink,12)
    star(223,-326,67,sun);star(128,-281,35)
   })
  }
  if(id==='kawa'){
   disc(512,512,428,plum,paper,25)
   disc(512,512,401,sun,plum,8)
   vector('M117 521L293 333L424 467L653 239L908 524V602H118Z',red)
   vector('M527 369L653 239L757 356L685 327L656 365L629 322Z',paper)
   line('M702 481C927 389 908 702 671 668',plum,86)
   line('M702 481C927 389 908 702 671 668',paper,44)
   vector('M219 433H743L710 650Q688 759 483 769Q255 768 242 644Z',paper,plum,18)
   vector('M215 434C215 343 751 343 751 434C751 523 215 524 215 434Z',plum)
   line('M307 740H710',plum,26)
   // Para łączy się z zakrętem szosy na filiżance.
   const bend='M466 707C760 611 231 602 494 494Q555 460 482 414C342 317 566 275 471 184'
   line(bend,plum,68)
   ctx.setLineDash([17,32]);line(bend,paper,8);ctx.setLineDash([])
   title('KAWA I SZOSA',512,806,658,82,paper,plum,-.09)
   star(329,271,53);star(401,196,24,red)
  }
  if(id==='offroad'){
   sticker('M509 70L887 244L933 662L508 960L91 662L137 244Z',leaf)
   disc(609,376,193,red)
   for(let i=0;i<5;i++)line('M421 '+(368+26*i)+'H803',leaf,8)
   vector('M112 572L304 282L405 423L509 211L681 466L751 353L916 586Z',paper,ink,14)
   vector('M181 543L303 362L312 414L351 396L401 472L487 339L514 372L545 329L687 502L759 417L876 578Z',blue)
   for(const [x,y,s] of [[207,555,1.3],[290,549,.93],[803,555,1.16],[733,568,.76]]){
    local(x,y,0,s,()=>vector('M0 -162L-43 -91H-22L-63 -40H-38L-73 6H73L38 -40H63L22 -91H43Z',leaf,ink,8))
   }
   sticker('M70 565L963 529L922 693L98 730Z',sun)
   local(512,630,-.042,1,()=>title('OFFROAD',0,0,770,109,ink,null,-.14))
   for(let i=0;i<4;i++)for(const s of [-1,1]){
    const x=512+11*s,y=760+i*37
    line('M'+x+' '+y+'l'+s*(99-i*10)+' -27',paper,15)
   }
  }
  if(id==='kwiaty'){
   // Symetryczna wycinanka. Płatki, języczki i krople tworzą osobne warstwy.
   function flower(x,y,r,color,n=8){
    local(x,y,0,r/100,()=>{
     for(let i=0;i<n;i++)local(0,0,i*2*Math.PI/n,1,()=>{
      vector('M0 0C-12 -22 -59 -92 -20 -99Q0 -115 20 -99C59 -92 12 -22 0 0Z',color,paper,6)
      vector('M0 -19Q-22 -62 0 -86Q22 -62 0 -19Z',plum)
      disc(0,-69,5,paper)
     })
     disc(0,0,35,sun,paper,7);disc(0,0,17,plum);disc(0,0,7,paper)
    })
   }
   for(const s of [-1,1]){
    ctx.save()
    ctx.translate(512,512);ctx.scale(s,1)
    const vines='M0 404Q-8 221 -239 161Q-422 122 -324 -33M-4 309Q-44 97 -189 -75Q-258 -163 -193 -275M-10 76Q-120 -11 -53 -187'
    line(vines,paper,34);line(vines,leaf,19)
    for(const [x,y,a,z] of [[-67,270,-1.23,.97],[-123,144,-.65,.94],[-261,180,-2.14,.77],[-229,-112,-.96,.97],[-91,-78,-.31,.78],[-301,126,-.67,.66],[-39,381,-1.22,.93]]){
     local(x,y,a,z,()=>{
      vector('M0 0Q-106 -72 0 -170Q97 -86 0 0Z',leaf,paper,7)
      vector('M0 -17Q-50 -86 0 -142Q28 -86 0 -17Z',sky)
      line('M0 -7L0 -90',ink,5)
     })
    }
    ctx.restore()
    flower(512+s*286,327,86,blue,7)
    flower(512+s*331,516,91,pink,6)
    flower(512+s*189,655,72,red,8)
    flower(512+s*204,197,47,sun,6)
   }
   flower(512,273,171,red,10)
   flower(512,563,117,blue)
   flower(512,812,70,pink,6)
  }
  if(id==='tramwaj'){
   sticker('M153 875V410A359 326 0 0 1 871 410V875L512 947Z',blue)
   vector('M658 151C549 144 519 283 617 318Q707 352 746 262C645 290 618 199 658 151Z',paper)
   for(const [x,y,r] of [[289,251,36],[384,171,19],[786,339,25],[476,293,25]])star(x,y,r)
   line('M99 235L909 170M458 390L351 303L481 206L654 288L564 386',paper,15)
   line('M419 765L104 932M630 765L946 932',ink,36)
   line('M419 765L104 932M630 765L946 932',paper,12)
   vector('M238 751L254 410Q257 342 338 330L722 330Q783 331 792 419L803 748L672 814H362Z',red,ink,23)
   vector('M275 443H772L787 630H258Z',ink,sun,17)
   line('M518 445V622',sun,13)
   line('M315 584L445 477M365 585L451 514M574 586L712 473',sky,21)
   title('NOCNA  24',519,389,368,54,paper,ink)
   for(const x of [324,713])disc(x,708,42,paper,ink,14)
   line('M426 694H607M426 722H607',ink,10)
   title('WARSZAWA',512,859,359,54,paper,ink)
  }
  if(id==='deska'){
   // Gołąb w locie, gumowe kółka i okruszek bułki.
   local(512,512,-.17,1,()=>{
    line('M-421 100H-265M-363 146H-193M-433 192H-302',paper,26)
    for(const x of [-216,223])disc(x,319,66,sun,ink,20)
    const deck='M-422 186Q-375 270 -299 274H282Q385 268 428 165'
    line(deck,paper,84);line(deck,ink,63);line(deck,red,34)
    line('M-48 109L-89 191L-16 216M103 106L104 188L184 214',ink,42)
    line('M-48 109L-89 191L-16 216M103 106L104 188L184 214',sun,21)
    sticker('M-351 -148L-159 -114Q-17 -131 30 -236C89 -407 318 -373 307 -186C309 21 207 159 56 153Q-80 155 -174 48L-370 40L-265 -16L-409 -56L-288 -75Z',sky)
    vector('M289 -239L411 -163L282 -142Z',sun,ink,13)
    disc(216,-237,42,paper,ink,13);disc(221,-239,18,ink)
    line('M95 -84Q163 -1 256 -52',leaf,42)
    vector('M39 59Q-103 119 -245 -111L-313 -379Q-222 -348 -171 -238L-183 -353Q-68 -318 -59 -167L-26 -252Q65 -193 42 -94Q120 28 39 59Z',paper,ink,16)
    line('M-178 -172L-131 -65M-89 -133L-42 -26',blue,25)
    star(396,-62,43,sun);star(364,52,22,paper)
   })
  }
  if(id==='wisla'){
   disc(512,504,419,blue,paper,25)
   disc(570,407,227,sun)
   line('M203 314Q273 319 295 363Q321 318 380 323M318 241Q364 231 388 273Q408 231 451 235',paper,17)
   vector('M93 533Q228 750 343 529C464 281 801 253 926 538Q812 466 710 492Q615 538 633 623Q672 736 866 694Q789 890 514 924Q149 903 93 533Z',sky,ink,16)
   vector('M299 601C434 466 438 310 698 342Q866 366 927 549Q866 483 804 531Q856 448 740 467Q693 487 716 563Q632 537 659 462C489 430 458 637 299 601Z',paper,ink,9)
   line('M425 593Q491 500 579 477M459 605Q523 536 568 524',blue,10)
   for(const [x,y,r] of [[698,606,13],[792,563,20],[755,594,8],[884,572,8]])disc(x,y,r,paper)
   vector('M154 683Q283 797 476 603Q559 529 595 534Q474 718 840 734Q682 998 357 873Z',blue)
   for(let i=0;i<3;i++)line('M161 '+(611+26*i)+'q118 142 267 -3',ink,10)
   for(const [x,y,r] of [[814,288,19],[755,236,10],[572,289,11],[875,370,15],[523,338,19]])disc(x,y,r,paper)
   title('WISŁA',512,758,725,156,paper,ink,-.13)
  }
  return true
 }finally{ctx.restore()}
}
