// Jednostki konstrukcji to milimetry wokół środka linii oczu.
// Pasma mają zamknięty przekrój, a nie płaskie karty z przezroczystością.
import * as T from 'three'
import {hairBudget} from './hair-quality.mjs'
import {cascade} from './cascade.mjs'
import {shortWaves} from './short-waves.mjs'
import {bendTips} from './hair-motion.mjs'

import {shortCuts,drawShort} from './hair-short.mjs'
import {longCuts,drawLong} from './hair-long.mjs'
import {upCuts,drawUp} from './hair-up.mjs'

const basics = [
  {id:'cascade',label:'Jedwabne fale'},
  {id:'waves',label:'Luźne fale'}, {id:'bob',label:'Bob do brody'},
  {id:'bun',label:'Wysoki kok'}, {id:'pony',label:'Kucyk'},
  {id:'curls',label:'Sprężyste loki'}, {id:'quiff',label:'Zaczes'},
  {id:'fade',label:'Fale z cieniowaniem'}, {id:'crop',label:'Krótka grzywka'}, {id:'braid',label:'Warkocz'},
  {id:'pixie',label:'Asymetryczne pixie'}, {id:'shag',label:'Cieniowane do ramion'}
]
const stretches={cascade:.36,waves:.34,bob:.42,shag:.39,pony:.38,braid:.31}
const family=id=>['crop','quiff','pixie','fade','curls'].includes(id)?'short':
  ['bun','pony','braid'].includes(id)?'up':'long'
export const hairStyles=[
  ...basics.map(c=>({...c,group:family(c.id),stretch:stretches[c.id]||0,bob:c.id==='bob',clip:c.id==='fade'})),
  ...shortCuts.map(c=>({...c,group:'short'})),
  ...longCuts.map(c=>({...c,group:'long'})),
  ...upCuts.map(c=>({...c,group:'up'}))
]
const cuts=new Map(hairStyles.map(c=>[c.id,c]))
const draw=new Map()
for(const [list,fn] of [[shortCuts,drawShort],[longCuts,drawLong],[upCuts,drawUp]]){
  for(const cut of list)draw.set(cut.id,fn)
}
const {sin,cos,PI,abs,pow,hypot,sqrt,min,max,atan2,asin}=Math
const TAU=2*PI
const V=(x,y,z)=>new T.Vector3(x,y,z)
const up=V(0,1,0), pole=V(0,5,-69)
const clamp=t=>max(0,min(1,t))
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const mix=(a,b,t)=>a+(b-a)*t
const ga=x=>Math.exp(-x*x)
const dir=(a,h)=>V(sin(a)*cos(h),sin(h),cos(a)*cos(h))
const surfaces=new WeakMap()

// Siatka promieni mierzonych na rzeczywistym kształcie czaszki. Każdy punkt
// próbki trafia do pobliskich kierunków, a nieciągłości przy uszach są łagodzone.
function skull(skin,origin,scale){
  const n=80,m=42,dh=2.8/m
  const p=skin.getAttribute('position')
  const old=surfaces.get(skin)
  if(old?.version===p.version && old.p===p)return old.lookup
  const size=n*(m+1),weight=new Float32Array(size),radius=new Float32Array(size)
  const v=V(),samples=[]
  let peak=0,lateral=0,occiput=0
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).sub(origin).multiplyScalar(1000).divide(scale).sub(pole)
    if(v.y<-92||v.z<-145||abs(v.x)>92)continue
    const l=v.length()
    if(l<35||l>130)continue
    const a=Math.atan2(v.x,v.z)*n/TAU,h=(Math.asin(v.y/l)+1.2)/dh
    if(v.y>0){
      peak=max(peak,v.y)
      lateral=max(lateral,abs(v.x))
      occiput=max(occiput,-v.z)
    }
    const ac=Math.round(a),hc=Math.round(h)
    if(v.y>-64)samples.push([a,h,l])
    for(let b=max(0,hc-3);b<=min(m,hc+3);b++){
      for(let j=ac-3;j<=ac+3;j++){
        const w=Math.exp(-.60*((j-a)**2+(b-h)**2))
        const k=b*n+(j+n)%n
        weight[k]+=w
        radius[k]+=w*l
      }
    }
  }
  for(let y=0;y<=m;y++)for(let x=0;x<n;x++){
    const i=y*n+x,d=dir(TAU*x/n,dh*y-1.2)
    const r=1/hypot(d.x/lateral,d.y/peak,d.z/(d.z>0?96:occiput))
    radius[i]=weight[i]>.0001?mix(r,radius[i]/weight[i],smooth(weight[i]*180)):r
  }
  function lookup(a,h){
    const u=(a/TAU+2)%1*n,v=clamp((h+1.2)/2.8)*(m-.001)
    const i=Math.floor(u),j=Math.floor(v),a0=j*n+i,a1=j*n+(i+1)%n
    const r=mix(mix(radius[a0],radius[a1],u-i),mix(radius[a0+n],radius[a1+n],u-i),v-j)
    return mix(r,peak,smooth((h-1.18)/.37))
  }
  // Gładka interpolacja bez zaciągania brakujących próbek przy biegunie.
  // Pojedyncze wyższe wierzchołki podnoszą też sąsiedztwo z malejącą wagą.
  const pad=new Float32Array(size)
  for(const [a,h,l] of samples){
    const err=l-lookup(a*TAU/n,h*dh-1.2)
    if(err<.4)continue
    for(let b=max(0,Math.round(h)-4);b<=min(m,Math.round(h)+4);b++){
      for(let j=Math.round(a)-4;j<=Math.round(a)+4;j++){
        const k=b*n+(j+n)%n
        pad[k]=max(pad[k],err*Math.exp(-.18*((j-a)**2+(b-h)**2)))
      }
    }
  }
  for(let i=0;i<size;i++)radius[i]+=pad[i]
  for(let pass=0;pass<4;pass++){
    const prev=radius.slice()
    for(let b=1;b<m;b++)for(let j=0;j<n;j++){
      const i=b*n+j
      radius[i]=.36*prev[i]+.16*(prev[i-n]+prev[i+n]+prev[b*n+(j+1)%n]+prev[b*n+(j-1+n)%n])
    }
  }
  lookup.peak=peak
  lookup.lateral=lateral
  lookup.occiput=occiput
  surfaces.set(skin,{version:p.version,p,lookup})
  return lookup
}

// Jeden kafel w dwóch kopiach pozwala na dowolny początek pasma w obrębie UV 0–1.
// Kierunek V biegnie od nasady do końcówki. Łuki szerszych pasemek prowadzą
// węższe włókna, by nie krzyżowały się ani nie dawały wzoru prostej kraty.
const tiles=new Map()
function fibres(W){
  const H=W/4,data=new Uint8Array(W*H*4)
  let state=48271
  function noise(n){
    const row=Float32Array.from({length:n},()=>((state=Math.imul(state,16807)>>>0)/2147483648)-1)
    return t=>{
      const u=n*(t-Math.floor(t)),i=Math.floor(u)
      return mix(row[i],row[(i+1)%n],smooth(u-i))
    }
  }
  const lock=noise(16),tuft=noise(42),fine=noise(113),thread=noise(237),warm=noise(19)
  for(let y=0;y<H;y++)for(let x=0;x<W/2;x++){
    const u=x*2/W,v=y/(H-1)
    const p=u+.004*sin(3.7*v+u*TAU*5)+.003*cos(8*v-u*TAU*3)
    const f=p+.0016*sin(8*v+TAU*p*9)
    const broad=lock(p),small=tuft(f)
    // Reserve the bottom fifth of the same tile for clipped fibres.
    const grain=(state=Math.imul(state,16807)>>>0)/4294967296
    const tone=v<.19 ? 165+88*grain+7*warm(p) :
      211+19*broad+19*small+min(24,W/22)*fine(f)+min(19,W/36)*thread(f+.001*sin(v*13))
      +6*sin(v*8+TAU*p*6)-11*ga((small+.93)/.22)
    const amber=4*warm(p)+.095*(211-tone)
    for(const i of [4*(y*W+x),4*(y*W+x+W/2)]){
      data[i]=min(255,tone+amber)
      data[i+1]=min(255,tone)
      data[i+2]=min(255,tone-amber)
      data[i+3]=255
    }
  }
  return data
}
function material(style,budget){
  const {quality,width,physical}=budget
  let tile=tiles.get(quality)
  if(!tile){
    tile={users:0,pixels:fibres(width)}
    tiles.set(quality,tile)
  }
  if(!tile.map){
    const map=tile.map=new T.DataTexture(tile.pixels,width,width/4,T.RGBAFormat,T.UnsignedByteType)
    map.name='Hair_Fibres_'+quality
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.anisotropy=budget.filter
    map.flipY=false
    map.needsUpdate=true
  }
  const pulled=cuts.get(style).group!=='long'&&style!=='curls'
  const props={vertexColors:true,map:tile.map,roughness:budget.roughness+(pulled?.05:0),metalness:0}
  const mat=!physical?new T.MeshStandardMaterial(props):new T.MeshPhysicalMaterial({
    ...props,anisotropy:pulled ? .28 : .36,anisotropyRotation:0,specularIntensity:pulled ? .38 : .51
  })
  mat.name='Hair • '+style
  // Silnik zwalnia materiały per postać. Tekstura pozostaje do ostatniego
  // użytkownika, a jej niezmienne bajty można ponownie wykorzystać po pauzie.
  tile.users++
  function release(){
    mat.removeEventListener('dispose',release)
    if(--tile.users===0){tile.map.dispose();tile.map=null}
  }
  mat.addEventListener('dispose',release)
  return mat
}

export function createHair({base='f',style,color='#a46536',seed=1,volume=0,detail=0,skin,skeleton,
  hairLength=0,parting=0,waviness=0,roots=0,hairQuality,coat=false}){
  if(!cuts.has(style))style=base==='m'?'quiff':'waves'
  const joint=name=>skeleton.bones.findIndex(b=>b.name===name)
  const at=name=>V().setFromMatrixPosition(skeleton.boneInverses[joint(name)].clone().invert())
  const head=joint('Head'),neck=joint('Neck'),torso=joint('Spine2')
  const origin=at('LeftEye').lerp(at('RightEye'),.5)
  const scale=base==='m'?V(1.084,1.097,1.106):V(1,1,1)
  const R=skull(skin,origin,scale)
  const budget=hairBudget(hairQuality,detail)
  const {quality,density}=budget
  const cut=cuts.get(style),custom=draw.get(style)
  const far=quality==='low',silk=style==='cascade'||(custom&&cut.group==='long')
  const clipped=!!cut.clip
  let state=(Number(seed)|0)^0x3f8156a3
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)|0)>>>0)/4294967296
  const amount=2*clamp((volume+1)*.5)-1
  const extra=1+.22*amount
  const pos=[],rgb=[],js=[],ws=[],indices=[],uv=[],seams=[]
  const loose=silk||style==='waves'||style==='shag'
  const tied=cut.group==='up'
  const short=cut.group==='short'&&style!=='curls'
  const split=({bob:-.29,quiff:-.58,pixie:-.69,waves:-.14,crop:.22})[style]??-.076
  const hue=new T.Color(color)
  const lum=max(hue.r,hue.g,hue.b),bright=smooth((lum-.12)/.58)
  const gold=bright*smooth((hue.r-hue.b-.02)/.33)
  const jitter=rnd()*TAU
  const quiff=style==='quiff',crop=style==='crop',pixie=style==='pixie',curly=style==='curls'
  const lift=cut.lift??(curly?17:tied?12:short?10:8.5)
  const stretch=cut.stretch||0
  // Only free lengths move. The cap remains fitted to the measured skull.
  // Change the part by transporting the crown, not by stretching the entire face.
  function dress(d){
    if(!stretch)return
    if((loose||style==='bob') && parting){
      const swing=32*parting*smooth((d.y-12)/53)*smooth((d.z+116)/106)
      d.x+=swing*ga((d.x-split*58)/52)
      d.y-=.13*swing*Math.tanh(d.x/32)
    }
    const root=cut.bob?18:58
    const fall=max(0,-d.y-root)
    if(!fall)return
    const before=d.y
    d.y-=hairLength*stretch*fall*smooth(fall/74)
    const front=smooth((d.z+45)/39)
    const shift=(style==='cascade'?.52:0)+waviness*(silk?.96:1)
    if(loose){
      const weight=smooth(fall/85),side=Math.tanh(d.x/47)
      const phase=fall*.032+side*1.25+.44*sin(jitter+side)
      const ripple=shift*weight
      d.x+=ripple*(side*8.6*sin(phase)+2.5*cos(phase*.66))
      d.z+=ripple*(front*4.5-3.1)*cos(phase+.6*side)
      // Keep tips on the same side of the chest when the length changes.
      const curvature=y=>37*smooth((-y-145)/147)
      d.z+=front*(curvature(d.y)-curvature(before))
    }
    if(coat){
      const away=smooth((-d.y-91)/107)
      d.z+=away*((1-front)*-27+front*(19+32*smooth((-d.y-203)/132)))
    }
  }
  function vertex(d,brightness,u,t){
    brightness*=1-.76*roots*smooth((d.y+38)/115)
    if(silk){
      brightness*=.75+.28*smooth((80-d.y)/139)
      d.x*=1+amount*.068*smooth((75-d.y)/110)
    }
    // Miękkie przejście od skroni, przez kark, do pasm leżących na bluzie.
    const s=.92*smooth((-d.y-65)/148)
    const w=(1-s)*.62*smooth((-d.y-27)/109)
    const light=max(.12,brightness)*(1.3-.42*bright)
    pos.push(origin.x+d.x*.001*scale.x,origin.y+d.y*.001*scale.y,origin.z+d.z*.001*scale.z)
    const a=.0025*light**2
    const warm=gold*(1-.59*smooth((brightness-.47)/.84))
    rgb.push(min(1,hue.r*light+a),min(1,hue.g*light*(1-.21*warm)+a*.87),min(1,hue.b*light*(1-.43*warm)+a*.8))
    js.push(head,neck,torso,0);ws.push(1-w-s,w,s,0)
    uv.push(u,.217+.783*t)
  }
  // Linia czoła to jeden brzeg połączony z resztą fryzury. Najniższy
  // pierścień jest schowany w skórze, drugi zaokrągla brzeg przy skroni.
  function hairline(a){
    const x=abs(a),front=1-smooth((x-.48)/.54)
    const temple=.016*sin(4*a+jitter)*front-.035*ga((a-split-(silk?.36*parting:0))*6.7)
    const fringe=crop ? -.173*ga((a+.16)*1.39)-.05*ga((a+.43)*8)+.035*ga((a-.02)*8)
      : pixie ? -.09*ga((a-.47)*2.1) : quiff ? .03 : 0
    const fine=(.010*sin(19*a+.2*jitter)+.009*cos(30*a-.5*jitter)+.013*sin(9*a))*(short||tied?1:.45)
    const shape=tied?.035*ga((x-.54)*6)-.010*ga((x-.12)*9):0
    return .503+front*(temple+fringe+shape)+fine-.20*smooth((x-.56)/.42)
      -.29*smooth((x-1.02)/.28)+.087*ga((x-1.55)*5.1)
      -(short ? .119:.04)*ga((x-1.244)*11)-.90*smooth((x-1.70)/.99)
  }
  const pitch=V(1,0,0)
  function cap(a,t,offset=0){
    const b=mix(hairline(a),PI/2,t),fade=cos(t*PI*.5)
    const turn=(quiff ? .48:crop ? .26:pixie?-.58:tied ? .17:.11)*sin(PI*t)
    const twist=turn+.083*sin(3*a+.57)*sin(PI*t)
    const d=dir(a+twist,b).applyAxisAngle(pitch,-(tied ? .55:.13)*t*t)
    const phi=atan2(d.x,d.z),h=asin(clamp((d.y+1)/2)*2-1)
    const front=smooth((d.z+.16)/.65),rise=smooth(t/.32)
    const flank=ga((a-split)*11)*fade
    const blend=.74+.25*rise
    const waves=.47*cos(9*a+1.6*t+jitter)+.26*sin(15*a-.7*t)+.21*cos(5*a+3*t)
    const part=tied||style==='buzz'?0:flank*(silk?.9:clipped?.35:1.8)
    let body=lift*extra*(blend+.07*front+.18*fade*waves)
    if(quiff)body+=extra*(22*ga((d.x-.06)/.51)*ga((d.z-.51)/.49)+6*front*d.x)
    if(pixie)body+=extra*12*ga((d.x-.36)/.64)*ga((d.z-.62)/.51)
    if(crop)body+=extra*(4*ga((d.x+.19)/.75)+4.8*ga((d.x+.37)/.31)*ga((d.y-.48)/.25))*front
    if(short&&style!=='buzz')body+=extra*fade*(1.15*cos(10*a+.8*t)+.85*cos(6*a+2.7*t))
    if(clipped)body*=1-.88*smooth((abs(a)-.65)/.55)*(1-smooth((d.y-.19)/.56))
    if(tied)body+=extra*fade*(1.55*sin(11*a+.6*t)+.89*cos(21*a-.7*t)) 
    const edge=short||silk||tied
    const base=clipped?2.45:silk||tied?2.8:3.6
    const depth=base+body*smooth(t/(short ? .28:.33))+offset-part-
      (edge?1.3:0)*smooth((.13-t)/.11)-
      (edge?7:12)*smooth(((edge?.052:.027)-t)/(edge?.052:.027))
    d.multiplyScalar(R(phi,h)+depth).add(pole)
    if(d.y< -54)d.y=-54+(d.y+54)*.35
    return d
  }
  const cols=budget.cap,rows=cols/4,row=cols+1,top=rows*row
  for(let k=0;k<rows;k++){
    seams.push([k*row,k*row+cols])
    for(let j=0;j<=cols;j++){
      const u=j/cols,t=k===0?0:k===1 ? .021:.045+.955*(k-2)/(rows-2)
      const a=TAU*(u-.5),i=k*row+j
      const root=(tied?.55:.45)+(tied?.32:.42)*smooth(t/.35)
      const ridges=.074*cos(9*a+1.6*t+jitter)+.058*sin(15*a-.7*t)+.052*cos(5*a+3*t)
      const ink=(style==='buzz'?0:tied||clipped ? .05:.21)*ga((a-split-(silk?.36*parting:0))*14)
      const spec=(clipped?.07:.22)*ga((t-.53-.073*cos(4*a))/.157)
      const point=cap(a,t)
      const close=short?smooth((abs(a)-.72)/.65)*(1-smooth((point.y-5)/68)):0
      const taper=clipped?close:.27*close
      const shaved=clipped
      const light=mix(root+spec*(1-taper)+ridges-ink+taper*.32,.84,smooth((t-.71)/.29))*(loose||style==='bob' ? .69 : 1)
      vertex(point,light+(silk?.32*(1-smooth(t/.37)):0),u,t)
      if(shaved)uv[uv.length-1]=.022+.14*t
      // A softly graduated hairline instead of a hard rim just above the skin.
      if(short||tied||silk){
        const edge=1-smooth((t-.012)/.085)
        const glow=(short||tied)?(.186*edge+.224*taper**1.33+(style==='buzz'?.063:0))*
          (.81+.10*cos(a*7)**2+.09*cos(a*17+t*6)):.079*edge
        const n=rgb.length
        rgb[n-3]+=glow;rgb[n-2]+=.64*glow;rgb[n-1]+=.43*glow
      }
      if(j===cols)continue
      if(k<rows-1)indices.push(i,i+1,i+row,i+1,i+1+row,i+row)
      else indices.push(i,i+1,top+j)
    }
  }
  for(let j=0;j<cols;j++)vertex(cap(0,1),.84,(j+.5)/cols,1)
  seams.push(Array.from({length:cols},(_,i)=>top+i))

  function fit(d){
    dress(d)
    if(silk){
      // The top edge of the collar moves up at foot strike. Reserve a
      // curved pocket at the nape even for the fullest cross sections.
      d.z-=10*smooth((-d.z-103)/44)*ga(d.x/67)*ga((d.y+82)/46)
      const forward=smooth((d.z+38)/32)
      const shoulder=smooth((-d.y-60)/66)
      const back=smooth((-d.z-125)/53)
      // The guide surfaces bend around the stand collar, leaving the body at the shoulders.
      const upper=smooth((-d.z-3)/47)*smooth((d.z+187)/61)
      const limit=-85-20*smooth((abs(d.x)-92)/43)-13*smooth((-d.z-72)/94)
      d.y+=.9*upper*max(0,limit-d.y)
      const pad=(base==='m'?22:0)+(coat?16:0)
      const boundary=192+pad+19*smooth((-d.y-134)/76)-13*smooth((-d.y-265)/113)
      const diff=d.z+boundary
      d.z-=back*shoulder*.45*(diff+hypot(diff,9))
      const outside=smooth((abs(d.x)-77)/41)
      d.z-=back*outside*10*smooth((-d.y-215)/71)
      const apron=7+43*smooth((-d.y-156)/125)+6*smooth((-d.y-320)/80)
      const overlap=apron-d.z
      d.z+=forward*shoulder*.46*(overlap+hypot(overlap,8))
      // Bring the heavier side in over the chest. Keeping an uneven
      // taper also makes the part legible from a distance.
      const taper=style==='cascade'?smooth((-d.y-75)/155)*forward:0
      const side=smooth((d.x+48)/67)
      d.x+=taper*((1-side)*11-4+side*(8+.22*(88-d.x)))
      d.y+=taper*side*15
      const pull=.39*max(0,abs(d.x)-83)+3
      d.x-=Math.sign(d.x)*forward*pull*smooth((-d.y-147)/108)
      return
    }
    // Krawędź kołnierza i skos ramienia przy skręcie szyi.
    if(d.y<-45 && (style==='bob'||loose)){
      const crossShoulder=smooth((-d.z-4)/53)*smooth((d.z+191)/40)
      const limit=-61-22*smooth((abs(d.x)-95)/45)
      d.y+=.91*crossShoulder*max(0,limit-d.y)
      if(loose){
        const back=smooth((-d.z-137)/50)*smooth((-d.y-80)/75)
        const avoid=(base==='m'?234:214)+7*smooth((-d.y-190)/45)
        // Gładka granica utrzymuje grubość obu stron pasma na karku.
        const delta=avoid+d.z
        d.z-=back*.5*(delta+hypot(delta,10))
        // Dopasowanie do obwiedni barków i klatki w obu bazach.
        const lay=smooth((-d.y-57)/68)
        const inset=33-(base==='m'?8:13)*smooth((-d.y-163)/113)
        const side=smooth((d.z+36)/26)
        d.z+=lay*((base==='m'?17:22)*smooth((-d.z-133)/63)-inset*side)
        d.z+=(9*smooth((-d.y-194)/66)+16*ga((d.y+302)/64))*side
        d.z+=side*(base==='m'?8*ga((d.y+295)/76)+6*ga((d.y+163)/44):6*ga((d.y+179)/45))
        // Przy biegu przedramię podnosi rękaw na zewnętrznej stronie pasma.
        if(base==='f'){
          const outerBack=smooth((-d.z-132)/58)*smooth((abs(d.x)-54)/42)
          d.z-=18*outerBack*smooth((-d.y-246)/72)
        }
        const outer=smooth((-d.y-135)/100)*side
        const wrist=base==='m'?11*ga((d.y+338)/45):0
        d.x-=Math.sign(d.x)*outer*(6+wrist+.58*max(0,abs(d.x)-82))
      }
    }
    if(style==='curls'&&d.y< -39)d.y=-39+(d.y+39)*.40
    if(d.y>-34&&d.y<42&&d.z> -8&&abs(d.x)>37){
      const free=ga((d.y-8)/19)*smooth((d.z+8)/16)*smooth((abs(d.x)-37)/13)*smooth((42-d.y)/10)
      d.x+=Math.sign(d.x)*free*(4+smooth((abs(d.x)-40)/23)*3)
      if((style==='pixie'||style==='shag')&&d.y>0){
        d.y+=smooth((d.z-8)/13)*max(0,29-d.y)*smooth((64-abs(d.x))/11)*smooth((d.y+24)/34)
      }
    }
  }

  // Zwarta, zamknięta płaszczyzna włosów. Każda przekrojowa prowadnica
  // opisuje środek, wektor połówki szerokości, grubość i wygięcie pasma.
  // Prowadnice wytyczają skrajne krawędzie, zamiast tworzyć osobne rurki.
  function panel(keys,{s=1,back=false,shade=1,steps=32,cols=28,ridges=3,ends=0,arc=.2}={}){
    const curve=f=>new T.CatmullRomCurve3(keys.map(f),false,'catmullrom',.45)
    const hub=curve(p=>V(p[0],p[1],p[2])),width=curve(p=>V(p[3],p[4],p[5]))
    const depth=curve(p=>V(p[6],p[7]||0,0))
    const n=max(6,Math.ceil(steps*density)),count=2*max(4,Math.ceil(cols*density/2))
    const base=pos.length/3,step=count+1,phase=rnd()
    const flip=(s<0)!==back
    const tri=(a,b,c)=>flip?indices.push(a,c,b):indices.push(a,b,c)
    for(let i=0;i<=n;i++){
      const t=i/n,c=hub.getPoint(t),w=width.getPoint(t)
      const normal=hub.getTangent(t).cross(w).normalize().multiplyScalar(back?-1:1)
      const size=depth.getPoint(t),thick=size.x*(1+.16*amount)
      const start=pos.length/3
      seams.push([start,start+count])
      for(let j=0;j<=count;j++){
        const a=TAU*j/count,u=-cos(a),v=sin(a)
        const f=PI*ridges*(u+.04*sin(t*6+phase))+.64*sin(3.2*u+phase*TAU)
        const flute=(silk?.57:1)*(cos(f)+.38*cos(1.7*f-.61*t))
        const margin=1-.18*u*u
        const belly=thick*v*(1+.081*flute)-size.y*u*u
        const d=c.clone().addScaledVector(w,u).addScaledVector(normal,belly)
        d.x*=s
        if(ends)d.y+=ends*smooth((t-.75)/.25)*(.71*u*u+.18*sin(f*.71)+.11*sin(f*.42))
        const adapt=smooth((d.y+12)/80)
        d.x*=1+adapt*(R.lateral/70-1)*.81
        d.y*=1+adapt*(R.peak/93-1)*.96
        d.z-=adapt*smooth((-d.z-60)/80)*(R.occiput-84)*.8
        fit(d)
        const gloss=.56*ga((t-arc+.019*u)/.081)+.21*ga((t-.51+.032*u)/.085)
        const paint=.37+.48*smooth(t/.22)+gloss-.17*smooth((t-.79)/.21)+(silk?.19*(1-smooth(t/.18)):0)
        const light=shade*paint*margin*(.92+.113*flute+.074*cos(1.2*f+t))*(v<0 ? .69:1)
        vertex(d,light,.5*(phase+j/count),t)
        if(i<n&&j<count){
          const l=start+j
          tri(l,l+step,l+1)
          tri(l+1,l+step,l+step+1)
        }
      }
    }
    for(const end of [0,1]){
      const disk=pos.length/3,start=base+end*n*step
      for(let j=0;j<count;j++){
        const src=start+j,a=TAU*j/count
        pos.push(pos[src*3],pos[src*3+1],pos[src*3+2])
        rgb.push(rgb[src*3],rgb[src*3+1],rgb[src*3+2])
        for(let l=0;l<4;l++){js.push(js[src*4+l]);ws.push(ws[src*4+l])}
        uv.push(.5*phase+.05+.035*cos(a),.28+.65*end+.035*sin(a))
      }
      // Domknięcie między odpowiadającymi sobie brzegami zaokrąglonego
      // przekroju. Wachlarz poprowadzony od rogu przecinałby falisty brzeg.
      for(let j=0;j<count/2;j++){
        const a=disk+j,b=a+1,c=disk+count-j-1,d=c+1
        if(b<c)end?tri(a,c,b):tri(a,b,c)
        if(j)end?tri(a,d,c):tri(a,c,d)
      }
    }
  }

  // Układ przenoszony wzdłuż pasma zapobiega skręceniom przy czubku.
  function strand(nodes,width,depth,steps=17,shade=1,fall='round',tilt=0){
    const path=new T.CatmullRomCurve3(nodes.map(p=>p.isVector3?p:V(...p)),false,'centripetal')
    const lod=far?.39:.85*density
    const n=max(far?5:7,Math.round(steps*lod))
    const count=max(5,budget.sections-(width>12?0:width>6?1:2)),row=count+1
    const phase=rnd(),angle=phase*TAU
    let across
    const first=pos.length/3,pts=path.getPoints(n)
    const tone=shade*(.888+.224*rnd()),width0=width*extra,thick=depth*extra
    for(let i=0;i<=n;i++){
      const c=pts[i],t=i/n
      const tangent=pts[min(n,i+1)].clone().sub(pts[max(0,i-1)]).normalize()
      let normal=c.clone().sub(pole).normalize()
      if(fall==='front'||fall==='back')normal.lerp(V(.002*c.x,0,fall==='front'?1:-1),smooth((67-c.y)/102)).normalize()
      const wanted=tangent.clone().cross(normal)
      if(!across){
        if(wanted.lengthSq()<.0001)wanted.crossVectors(tangent,abs(tangent.y)>.9?V(0,0,1):up)
        across=wanted.normalize()
      }else{
        across.addScaledVector(tangent,-across.dot(tangent)).normalize()
        if(wanted.lengthSq()>.03)across.lerp(wanted.normalize().multiplyScalar(wanted.dot(across)<0?-1:1),.34).normalize()
      }
      const u=across.clone().applyAxisAngle(tangent,tilt+.12*sin(7*t+angle))
      const face=u.clone().cross(tangent).normalize()
      const wave=1+.061*sin(t*9+angle)+.024*cos(t*16-angle)
      const size=(.32+.68*smooth(t/.18))*(1-.952*pow(t,style==='bob'?6.5:3.85+.65*cos(angle)))
      const light=tone*(.58+.52*smooth(t/.36)-.075*t*t+.052*sin(11*t+angle))
      seams.push([first+i*row,first+i*row+count])
      for(let j=0;j<=count;j++){
        const a=TAU*(j/count-.25)
        const contour=1+.073*cos(4*a+sin(t*3))+.032*sin(3*a+angle)
        const d=c.clone().addScaledVector(u,size*width0*cos(a)*contour*wave).addScaledVector(face,size*thick*sin(a)*contour/wave)
        fit(d)
        const strandTone=.76+.31*abs(sin(a))+.093*cos(4*a+.75*sin(t*5+angle))
        vertex(d,light*strandTone,.5*(phase+j/count),t)
        if(i<n&&j<count){
          const l=first+i*row+j,r=l+1
          indices.push(l,l+row,r,r,l+row,r+row)
        }
      }
    }
    // Osobne UV dla denek. Nie uśredniamy ich normalnych z bokiem pukla.
    for(const end of [0,1]){
      const disk=pos.length/3,start=first+end*n*row
      for(let j=0;j<count;j++){
        const src=start+j,a=TAU*j/count
        pos.push(pos[src*3],pos[src*3+1],pos[src*3+2])
        rgb.push(rgb[src*3],rgb[src*3+1],rgb[src*3+2])
        for(let l=0;l<4;l++){js.push(js[src*4+l]);ws.push(ws[src*4+l])}
        uv.push(.5*phase+.05+.035*cos(a),.28+.65*end+.035*sin(a))
      }
      for(let j=1;j<count-1;j++){
        if(end)indices.push(disk,disk+j+1,disk+j)
        else indices.push(disk,disk+j,disk+j+1)
      }
    }
  }

  const sides=[-1,1]
  if(pixie){
    panel([[-43,74,-43,3,6,-26,4],[-33,98,-16,11,9,-40,9,8],
      [-9,95,5,18,14,-33,12,8],[21,78,18,19,19,-29,11,12],
      [44,59,15,16,19,-24,10,9],[61,40,6,10,13,-16,6,5],
      [72,25,-13,4,5,-6,2,1],[73,21,-24,1,1,-1,.6]],{steps:32,cols:36,ridges:4,arc:.4})
  }

  if(style==='fade')shortWaves({strand,panel,cap,quality,random:rnd})
  if(custom||silk){
    const sequence=state
    // Independent side streams prevent decorative strands from moving the opposite side.
    const build=custom||cascade
    build({style,cap,panel,strand,quality,random:rnd,amount,base,
      beginSide:s=>{state=(sequence^(s<0?701:937))|0}})
  }
  else if(loose||style==='bob'){
    const bob=style==='bob',shag=style==='shag'
    // Szerokie pasmo na plecach zawija się na brzegach pod boczne partie.
    const rear=[[0,94,-74,33,0,0,6,2],[0,98,-110,58,0,0,12,17],
      [0,72,-149,77,0,0,14,24],[0,29,-169,88,0,0,16,27],
      [0,-19,-176,93,0,0,17,25],[0,-65,bob?-183:-197,100,0,0,17,18]]
    if(bob)rear.push([0,-84,-180,93,0,0,12,14],[0,-97,-171,87,0,0,4,16])
    else{
      rear.push([0,-115,-218,112,0,0,19,11])
      if(shag)rear.push([3,-173,-231,113,0,0,13,9],[2,-218,-237,104,0,0,3,9])
      else rear.push([2,-178,-236,118,0,0,18,14],[1,-240,-240,119,0,0,15,9],
        [0,-307,-233,111,0,0,11,12],[4,-362,-230,90,0,0,2,7])
    }
    panel(rear,{back:true,steps:bob?28:40,cols:52,ridges:6,shade:.98,ends:bob?12:shag?22:47,arc:.29})
    for(const s of sides){
      const b=s*split*58
      const outer=[[b,99,-46,0,10,-54,5],[s*b*.5+22,105,-47,0,9,-59,10,9],
        [54,92,-51,0,12,-66,12,15],[75,68,-60,2,9,-69,14,19],
        [85,31,-68,4,4,-68,13,17],[89,-8,-79,1,0,-68,12,12]]
      if(bob)outer.push([92,-43,-85,0,0,-78,14,10],[89,-79,-90,1,0,-80,5,8])
      else {
        outer.push([93,-39,-119,0,4,-47,11,10],[100,-65,-171,2,-2,-29,10,6],
          [107,-117,-216,12,1,-10,11,3])
        if(shag)outer.push([117,-189,-232,5,2,-4,2])
        else outer.push([110,-182,-230,16,0,-8,11],[105,-253,-237,14,0,-4,8],[92,-323,-228,3,0,-2,2])
      }
      panel(outer,{s,steps:bob?27:34,cols:30,ridges:5,shade:1.04,arc:.21})
      const main=[[b,58,14,0,7,-10,3],[b+15,75+4*s,19,1,11,-18,9],
        [37,72+6*s,16,6,9,-21,12],[61,49+6*s,7,10,7,-24,11],
        [75,13,0,14,3,-23,10],[79,-27,-3,17,0,-20,10],[80,-60,0,17,0,-16,9]]
      if(bob)main.push([78,-89,-1,15,0,-15,8],[67,-103+7*s,-4,8,0,-8,2])
      else{
        main.push([94,-108,16,20,0,-9,10],[91,-151,32,23,0,-6,9])
        if(shag)main.push([95,-181,38,19,-6,-5,6],[89,-211+7*s,43,8,-8,-1,1.7])
        else main.push([96,-209,49,26,0,-3,10],[100,-254,63,22,0,-4,8],
          [70,-303+13*s,78,17,0,-3,6],[58,-337+18*s,86,10,1,-2,3.8],[63,-358+18*s,91,4,2,-1,1.4])
      }
      panel(main,{s,steps:bob?30:42,cols:28,ridges:3,shade:1.09,ends:shag?13:8,arc:bob ? .29:shag ? .23:.17})
      if(!bob){
        panel([[b+3,72,1,1,8,-11,3],[40,84,-1,2,12,-16,7],
          [70,62,-8,2,8,-18,8],[87,25,-14,5,2,-18,7],[95,-9,-20,7,1,-14,7],
          [101,-38,-24,9,2,-9,6],[113,-58,-31,6,1,-5,4],[119,-67,-36,1.5,0,-2,1.3]],
          {s,steps:24,cols:18,ridges:2,shade:1.04,arc:.28})
      }
      if(shag){
        panel([[b,92,-30,4,6,-18,4],[12,92,5,12,4,-12,8],[23,72,21,22,3,-11,8,5],
          [30,49,28,23,2,-9,6,4],[38,35,28,18,-2,-7,4,3],[48,30,24,7,-2,-2,1.6]],
          {s,steps:19,cols:18,ridges:2,arc:.47})
      }
    }
  }

  if(style==='bun'){
    const n=Math.ceil(60*density),m=Math.ceil(21*density),start=pos.length/3
    for(let i=0;i<=m;i++){
      const t=i/m,h=-1.54+3.08*t
      seams.push([start+i*(n+1),start+i*(n+1)+n])
      for(let j=0;j<=n;j++){
        const a=TAU*j/n,p=a+1.25*t,hump=cos(7*a+.6*sin(3*a))
        const size=extra*(1+cos(h)*(.046*hump+.029*cos(4*a)))
        const point=V(44*size*sin(p)*cos(h),44*size*sin(h),42*size*cos(p)*cos(h))
        point.applyAxisAngle(pitch,-.62).add(V(0,R.peak+7,-129))
        vertex(point,.56+.42*smooth(t/.49)+.11*hump+.21*ga((t-.6)/.13),j/n,.01+.98*t)
        if(i<m&&j<n){
          const l=start+i*(n+1)+j
          indices.push(l,l+1,l+n+1,l+1,l+n+2,l+n+1)
        }
      }
    }
    for(const end of [0,1]){
      const poleIndex=pos.length/3,ring=start+end*m*(n+1)
      const point=V(0,(2*end-1)*44*extra,0).applyAxisAngle(pitch,-.62).add(V(0,R.peak+7,-129))
      for(let j=0;j<n;j++){
        vertex(point,end?1:.56,(j+.5)/n,end?1:0)
        if(end)indices.push(ring+j,ring+j+1,poleIndex+j)
        else indices.push(ring+j+1,ring+j,poleIndex+j)
      }
      seams.push(Array.from({length:n},(_,i)=>poleIndex+i))
    }
  }
  if(style==='pony'){
    for(let i=0;i<3;i++){
      const ring=[]
      for(let j=0;j<=12;j++){
        const a=j*TAU/12
        ring.push([24*sin(a),60+18*cos(a)+2*i,-176+8*cos(a)-4*i])
      }
      strand(ring,4.6,4.3,18,.53)
    }
    panel([[0,42,-126,11,0,0,8],[0,65,-168,18,0,0,15],[0,65,-210,34,0,0,28],
      [2,17,-247,43,0,0,32],[17,-78,-253,48,1,0,28],[35,-163,-268,46,3,0,22],
      [28,-218,-265,39,2,0,18],[9,-270,-253,25,4,0,12],[2,-311,-242,9,-3,0,3]],
      {back:true,steps:45,cols:42,shade:1.03,ridges:5,ends:28,arc:.39})
  }
  if(style==='braid'){
    for(let i=0;i<3;i++){
      const pts=[]
      for(let j=0;j<=40;j++){
        const t=j/40,a=TAU*i/3+9*PI*t
        pts.push([19*sin(a)*(1-.88*t*t)+17*t,-28-349*t,-143-94*smooth(t/.255)-21*t+8*sin(2*a)*(1-.86*t*t)])
      }
      strand(pts,18,16,56,1.12,'back')
    }
    panel([[15,-345,-252,7,0,0,4],[16,-370,-249,9,0,0,6],[17,-388,-239,13,0,0,5],
      [13,-410,-233,5,-2,0,1.6]],{back:true,steps:13,cols:18,ridges:2,ends:8,arc:.52})
  }
  if(style==='curls'){
    for(let i=0;i<8;i++){
      const a=-.91+i*.26,sw=sin(3.75*i)
      const lock=[]
      for(let j=0;j<=8;j++){
        const t=j/8
        lock.push(cap(a+.115*cos(i+6*t),.31*(1-t)+.014*sw,-4+14*extra*sin(3.05*t)))
      }
      strand(lock,8+sw,6.7,14,.98+.11*sw)
    }
    // Warstwa przy potylicy i skroniach podtrzymuje wyraziste spirale.
    for(const s of sides)for(let i=0;i<7;i++){
      const anchor=s*(1.14+i*.275),v=.22+.095*sin(i*3.4)
      const lock=[]
      for(let j=0;j<=8;j++){
        const f=j/8
        lock.push(cap(anchor+s*(.15*cos(6*f-.8)),.66*(1-f)+v*.56,13*sin(PI*f)-2))
      }
      strand(lock,12.7,7.8,12,.94)
    }
    for(let i=0;i<56;i++){
      const a=i>=47?PI+(i%3-1)*.43:(i*2.39996)%TAU-PI
      const t=i>=47 ? .18+.3*Math.floor((i-47)/3):(i+.5)/47
      const start=cap(a>PI?a-TAU:a,t*.77+.063,-6)
      const axis=V(cos(a),0,-sin(a)),out=start.clone().sub(pole).normalize(),down=axis.clone().cross(out).normalize()
      const pts=[]
      for(let j=0;j<=12;j++){
        const u=j/12,phi=(9.85+1.18*cos(i))*u+i,r=(11.7+3.4*sin(i))*extra
        pts.push(start.clone().addScaledVector(axis,r*sin(phi)).addScaledVector(out,r*(1.25+.88*cos(phi))*smooth(u/.17))
          .addScaledVector(down,(abs(a)<.89?17:32)*u).addScaledVector(out,-5*smooth((u-.84)/.16)))
      }
      strand(pts,10+1.6*cos(i),8.6+.7*sin(i),18,1.045)
      if(!far&&i%12===1){
        const frizz=pts.map((p,j)=>p.clone().addScaledVector(out,6.8*sin(j*.26)).addScaledVector(axis,3*cos(i+j*.3)))
        strand(frizz,2.9,2.2,18,1.16)
      }
    }
  }

  // Drobne kosmyki wychodzą spod głównego łuku. Również końcówki są
  // prowadzone po danej skroni, niezależnie od szerokości głowy i jej profilu.
  if((short||tied)&&style!=='buzz'){
    function wisp(a,span,drop,width,bend=0){
      const lock=[cap(a-.51*span,.18,-4),cap(a-.26*span,.118,-2.8),cap(a+.04*span,.066,-1.16)]
      for(let j=0;j<=5;j++){
        const f=j/5,phi=a+span*(.21+.79*f)+bend*sin(PI*f)
        const h=hairline(phi)+.035-(drop+.035)*f
        const rise=2.82-2.39*smooth(f)+.36*sin(PI*f)
        lock.push(dir(phi,h).multiplyScalar(R(phi,h)+rise).add(pole))
      }
      strand(lock,width*.86,.35*width+.23,16,.86)
    }
    const sign=seed%2===0?-1:1
    for(const s of sides){
      const bias=s===sign?1:.74
      wisp(s*.86,s*.215,.076*bias,2.7,.012*s)
      wisp(s*1.065,s*.14,.12*bias,2.8,-.012*s)
      if(!far){
        wisp(s*1.16,s*.12,.152*bias,1.52,-.023*s)
        if(s===sign)wisp(s*.69,s*.16,.052*bias,1.9,.008*s)
      }
    }
    if(crop){
      wisp(-.26,-.245,.089,4.2,-.01)
      wisp(.14,-.138,.073,3.8,.008)
      wisp(.62,-.116,.061,2.85,.012)
      if(!far){
        wisp(-.17,-.206,.071,2.36)
        wisp(.28,-.189,.048,2.31)
      }
    }
    if(quiff||tied){
      const x=quiff?-.64:-.55*sign
      wisp(x,.17,.043,2.26,.01)
      if(!far){
        wisp(x-.025,.119,.071,1.54,.01)
        if(quiff)wisp(x+.22,.15,.035,1.75,-.013)
      }
    }
    if(tied){
      wisp(1.09, .088,.247,2.65,-.033)
      wisp(-1.07,-.12,.195,2.45,.026)
    }
  }

  // Swept wisps turn away from the face. Work after the main silhouette so
  // extra fibres on higher presets never consume another guide's seed.
  if((tied||short&&!clipped)&&!far&&style!=='buzz'){
    const amount=quality==='ultra'?14:quality==='high'?10:5
    for(const s of sides)for(let k=0;k<amount;k++){
      const side=k%2===1,theta=s*((side?1.05:0)+(side?1.91:.96)*(k+rnd())/amount)
      const pts=[]
      const length=(tied?.58:.26)*(.76+.3*rnd())
      const turn=tied?.165:.24
      for(let j=0;j<=8;j++){
        const f=j/8
        const a=theta+s*(turn*f+.045*sin(PI*f))
        const rise=.025+f*length
        pts.push(cap(a,rise,-2+3.33*sin(PI*f)))
      }
      strand(pts,1.58+2.35*rnd(),1.19,13,.83+.27*rnd())
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(js,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(ws,4))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normal=geo.attributes.normal,avg=V(),tmp=V()
  for(const seam of seams){
    avg.set(0,0,0)
    for(const i of seam)avg.add(tmp.fromBufferAttribute(normal,i))
    avg.normalize()
    for(const i of seam)normal.setXYZ(i,avg.x,avg.y,avg.z)
  }
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  if(stretch)bendTips(geo,origin,cut,budget.motion)
  const mat=material(style,budget)
  const mesh=new T.SkinnedMesh(geo,mat)
  mesh.userData.hairQuality=quality
  mesh.name='Hair_'+style
  mesh.bind(skeleton,new T.Matrix4())
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
