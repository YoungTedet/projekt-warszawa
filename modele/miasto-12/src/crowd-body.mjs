import {faces,interpolate} from './portraits.mjs'
import {figures} from './figures.mjs'
import {makeupLooks,makeupKeys} from './cosmetics.mjs'

// A person's identity is addressable directly. Picking a different outfit
// or rendering in a different order never advances a shared random stream.
function random(seed){
 let x=seed
 return ()=>{
  x=(x+0x6d2b79f5)|0
  let t=Math.imul(x^(x>>>15),1|x)
  t^=t+Math.imul(t^(t>>>7),61|t)
  return ((t^(t>>>14))>>>0)/4294967296
 }
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
const round=x=>Math.round(x*100)/100||0
const mix=(a,b,t)=>a+(b-a)*t
const swatches=values=>values.split(' ').map(value=>'#'+value)
function tint(a,b,t){
 const part=(s,i)=>parseInt(s.slice(i,i+2),16)
 return '#'+[1,3,5].map(i=>Math.round(mix(part(a,i),part(b,i),t)).toString(16).padStart(2,'0')).join('')
}
// The skin atlas already carries a warm blush, especially around the lids.
// These are material multipliers under warm studio and outdoor lights.
const skin=swatches('fffaf6 fdf6f4 faf4ef fcf3ed fbf1e8 faeee9 f5e9dd f5e4d8 f2ded1 ead0bb e1bfa9 d6b8a2 c79e8a b38d76 a27b68 886451')
const irises=swatches('485854 5b6d72 596467 59655b 535d50 646347 736143 73563f 624837 5f4636 553b30 583d33')
const hair=swatches('211d1e 291f1d 362321 402e29 47322b 583f34 634333 765240 7f5a3d 8b673f a26946 b48a5c c9ab77 d0b182 e3cc9c 995535 703829')
const silver=swatches('9b948b b8b6ae b3a798 c9c3b9 d7d3c5')
const fashion=swatches('703845 65444d 383139 985441 694753 a87d6e')
const naturalBrows=swatches('352722 48332c 573d30')
const looks=Object.fromEntries(makeupLooks.map(({id,settings})=>[id,settings]))
const palettes=['peach','peach','rose','rose','coffee','coffee','classic','evening','lilac','lagoon']
const profiles={}
for(const base of ['f','m']){
 const portraits=faces.filter(f=>f.family===base)
 profiles[base]={
  adults:portraits.filter(f=>f.values.age<.6),older:portraits.filter(f=>f.values.age>=.6),
  builds:figures.filter(f=>f.base===base)
 }
}
const cuts={
 f:('cascade bob pony chignon waves curlshag italian flip braid bun pixie angled messy butterfly '+
    'frenchbob hollywood beveled curve halfup bixie twist blowout ballerina bob halfup cascade '+
    'curls braid waves micro wolf crown beveled italian bubble curlshag twist hime '+
    'mermaid plaits boxer angled spacebuns locs frenchbob bantu messy').split(' '),
 m:('quiff taper crew ivy fade french crop curls ivy crop slick buzz mod caesar quiff '+
    'taper crop curls skater ivy slick french twists afro crew taper none').split(' ')
}
const mature={
 f:'chignon frenchbob pixie bun italian angled bixie bob twist curlshag beveled'.split(' '),
 m:'crew ivy taper caesar slick crop none buzz quiff'.split(' ')
}
const playful=new Set(['spacebuns','plaits','bubble','skater'])
const brows={
 f:'silk silk fine wing line round long angle taper lift'.split(' '),
 m:'line thick taper taper angle low bold silk short slant long'.split(' ')
}

// Channels in a figure are correlated. Combine two silhouettes first and
// keep any subsequent local variation small, especially at joints.
function body(builds,n,age,rnd){
 const main=builds[(n*13+3)%builds.length]
 const accent=builds[Math.floor(rnd()*builds.length)]
 const weight=.52+.26*rnd(),shape={}
 for(const [key,value] of Object.entries(main)){
  if(typeof value!=='number'||key==='height')continue
  const spread=key==='feet'?.052:.10
  const shift=key==='belly'||key==='waist'?.12*age:key==='definition'?-.09*age:0
  const v=weight*value+.16*accent[key]+(rnd()+rnd()-1)*spread+shift
  // Soften the tails without compressing the central range or moving
  // the shoulders across the wardrobe's clearance threshold.
  const soft=Math.sign(v)*(Math.min(.36,Math.abs(v))+.43*Math.max(0,Math.abs(v)-.36))
  shape[key]=round(key==='fitness'?clamp(v,0,.79):soft)
 }
 const mean=builds[0].height
 shape.height=Math.round(mean+.76*(main.height-mean)+.14*(accent.height-mean)+(rnd()+rnd()-1)*5-2*age)
 return shape
}

// Twenty of the 200 adults use mature head meshes. The age slider blends
// expression lines, skin and profile separately from the original mesh.
export function crowdBody(index){
 if(!Number.isSafeInteger(index)||index<0)throw new RangeError('Indeks postaci musi być nieujemną liczbą całkowitą')
 const n=Math.floor(index/2)
 const female=(index&1)===(random(n+891)()<.5?1:0)
 const base=female?'f':'m',pool=profiles[base]
 const rank=(37*n+(female?12:43))%100
 const seed=Math.imul(index+1,0x1e35a7bd)&0x7fffffff
 const rnd=random(seed),pick=items=>items[Math.floor(rnd()*items.length)]
 const between=(a,b)=>round(mix(a,b,rnd()))
 const matureAge=rank>=90
 const age=round(rank<32?rnd()*.045:rank<90?.045+(rank-32+rnd())*.009:.60+.027*(rank-90+rnd()))
 const family=matureAge?pool.older:pool.adults
 const head=family[(rank*3+(female?1:2))%family.length].id
 const second=pick(pool.adults.filter(f=>f.id!==head)).id
 const mixValue=between(.17,.43),blend=between(.39,.68)
 const face=interpolate(head,second,mixValue,blend)
 for(const key in face)face[key]=round(clamp(face[key]+(rnd()+rnd()-1)*.095,-.61,.61))
 face.corners=round(.67*face.corners+(female?.08:.01))
 face.eyes=round(.76*face.eyes-.035)
 face.brows=round(.72*face.brows-.055)
 face.browArch=round(face.browArch*.77)
 face.mouth=round(face.mouth*.83)
 const cut=cuts[base][(rank*7+3)%cuts[base].length]
 const classic=matureAge||age>=.34&&playful.has(cut)
 const haircut=classic?mature[base][(rank*7+3)%mature[base].length]:cut
 const donorTint=['D03','B07','B11','D07'].includes(head)
 // The 200-person cast uses 180 light swatches. Preserve the twelve
 // naturally deeper source textures, then spread eight other tones across
 // the second permutation. One draw either way keeps all other traits stable.
 const deeper=donorTint||(female&&(rank*29+17)%100<8)
 const tone=deeper?between(11.25,14.95):7.5*rnd()**1.35
 const pigment=tint(skin[Math.floor(tone)],skin[Math.ceil(tone)],tone%1)
 const warm=['C06','D11','C05','D02b','D16'].includes(head)
 const complexion=warm?tint(pigment,'#f0f4f4',.55):pigment
 const natural=tint(pick(hair),pick(hair),rnd()*.24)
 const grey=pick(silver)
 const greyRatio=clamp((age-.3)*1.78+(rnd()-.5)*.49,0,1)
 const dyed=!matureAge&&rnd()<(female?.13:.045)
 const shade=dyed?pick(fashion):tint(natural,grey,greyRatio)
 const browColor=tint(tint(natural,pick(naturalBrows),.49),grey,.47*greyRatio)
 const facialHair=!female&&rnd()<.29?pick(['chevron','goatee','full','full']):'none'
 const brightness=parseInt(shade.slice(1,3),16)
 // In direct light the thick spiral highlights overpower light hair.
 const style=haircut==='curls'&&brightness>125?(female?'waves':age>.3?'fade':'french'):haircut
 // Beard and scalp share a pigment. Give dark beard fibres some reflected
 // light instead of flattening them into one black patch.
 const dark=clamp((121-brightness)/80,0,1)
 const shadowOnly=facialHair==='goatee'&&dark>.29
 const beard=shadowOnly?'none':facialHair
 const hairColor=beard==='none'?shade:tint(shade,'#826958',Math.min(.52,.18+dark*.4))
 const makeup={}
 if(female&&rnd()<.63){
  const look=looks[pick(palettes.slice(0,matureAge?7:palettes.length))]
  const intensity=between(.38,.67)
  Object.assign(makeup,look)
  for(const key of makeupKeys)makeup[key]=round(look[key]*intensity)
  makeup.mascara=round(.67*makeup.mascara)
  makeup.liner=round(.55*makeup.liner)
  makeup.blush=round(.55*makeup.blush)
  makeup.shadow=round(.46*makeup.shadow)
  makeup.shadowColor=tint(makeup.shadowColor,'#98969c',.48)
  makeup.contour=round(.56*makeup.contour)
 }
 if(warm||deeper){
  // Selective red attenuation on the eyelid UV island only. A light
  // grey-green multiplier leaves the cooler channels near unity.
  makeup.shadowStyle='soft'
  makeup.shadowColor='#779da7'
  makeup.shadow=warm?.25:.17
  makeup.highlight=Math.max(.16,makeup.highlight||0)
 }
 if(rnd()<.17)makeup.freckles=between(.15,.43)
 return {
  base,frame:'base',seed,...body(pool.builds,n+(female?0:9),age,random(seed^0x738dd)),...face,
  face:head,head,second,mix:mixValue,blend,age,stylize:between(.29,.55),
  skin:complexion,iris:tint(tint(pick(irises),pick(irises),rnd()*.28),'#5a4438',deeper?.55:.09),
  irisSize:between(-.05,.11),lids:between(-.085,.09),pupil:between(-.05,.10),
  brow:pick(brows[base]),browDensity:between(-.22,.19),browColor,
  style,hairColor,hairSeed:Math.floor(rnd()*2147483647),
  volume:style==='curls'||style==='afro'?between(-.82,-.63):between(-.32,.08),
  hairLength:between(-.24,.11),parting:between(-.53,.52),waviness:between(-.24,.28),
  roots:dyed?between(.26,.64):between(-.13,.32),
  beard,stubble:shadowOnly?.34:!female&&rnd()<.52?between(.09,beard==='none'?.36:.18):0,...makeup
 }
}
