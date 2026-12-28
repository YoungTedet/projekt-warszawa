import {Vector3} from 'three'
import {pivot} from './sculpt.mjs'
import {physique} from './body.mjs'

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>Math.exp(-x*x)
const blend=(a,b,t)=>a+(b-a)*t
// Luz na wysokości żeber, dodatkowa szerokość rękawa, korekta długości
// oraz swoboda materiału na piersi. Odległości w metrach, przed skalą postaci.
const cuts={
 street:[.036,.69,.047,.012],
 tee:[.015,.34,.016,.005],
 overshirt:[.018,.28,.009,.009],
 cycling:[.003,.15,0,.002],
 track:[.012,.21,0,.006],
 varsity:[.015,.28,0,.007],
 knit:[.011,.23,0,.006],
 nordic:[.013,.23,0,.006]
}

export function tailor({rig,sk,r,underwear}){
 if(underwear||r.source||!cuts[r.top])return
 const {fit=0,hem=0,sleeve=0,top}=r
 const [ease,room,lift,depth]=cuts[top]
 const street=top==='street',short=street||top==='tee'||top==='cycling'
 const slim=top==='cycling',female=r.base==='f'
 // Wydłużany dół musi mieć zapas na unoszące się w biegu udo.
 const drop=hem*(slim?.025:(short||hem<0)?.051:.021)
 const allowance=(top==='tee'||top==='knit'?.006:0)+.003*fit+(street?0:.014*Math.abs(hem))+(short?0:.015*Math.max(0,hem))
 // W tej fazie skóra i tkanina są już ukształtowane, kości jeszcze nie.
 const body=physique(r,sk)
 const joint=name=>body.joint(name,pivot(sk,name))
 const hip=joint('Hips'),neck=joint('Neck')
 const shoulder=joint('LeftArm'),elbow=joint('LeftForeArm'),wrist=joint('LeftHand')
 const upper=elbow.clone().sub(shoulder),lower=wrist.clone().sub(elbow)
 const L=upper.length(),F=lower.length()
 upper.normalize();lower.normalize()
 const lateral=new Vector3(-upper.y,upper.x,0).normalize()
 const cross=upper.clone().cross(lateral)
 const foreSide=lateral.clone().addScaledVector(lower,-lower.dot(lateral)).normalize()
 const foreFront=lower.clone().cross(foreSide)
 const armBones=sk.bones.map(b=>/Arm|Hand/.test(b.name))
 const handBones=sk.bones.map(b=>/Hand/.test(b.name))
 const senior=r.frame==='H02'&&female
 const delta=new Vector3(),p=new Vector3()
 // Źródłowa siatka została ściśnięta bardziej od strony pachy
 // według fit_motion w wardrobe/collars.py. Odwracamy iteracyjnie
 // krzywą przesunięcia, żeby skóra odzyskała swój przekrój.
 const initial=street?.033:top==='tee'?.017:.012
 const extra=street?.043:.037
 const restore=(u,side,arm)=>{
  const amount=arm*smooth((u+.015)/.115)*(1-smooth((u-.24)/.165))
  let shift=0
  for(let k=0;k<8;k++)shift=amount*(initial+extra*smooth((.048-side+shift)/.128))
  return shift
 }

 rig.traverse(m=>{
  if(!m.isSkinnedMesh||!m.name.startsWith('Top_'))return
  const g=m.geometry,{position,skinWeight,skinIndex}=g.attributes
  const skin=m.material.name==='Cera'
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i)
   let weight=0,handWeight=0
   for(let j=0;j<4;j++){
    const bone=skinIndex.getComponent(i,j),w=skinWeight.getComponent(i,j)
    if(armBones[bone])weight+=w
    if(handBones[bone])handWeight+=w
   }
   const arm=smooth((weight-.14)/.74)
   body.extendArm(p,arm)
   const sign=Math.sign(p.x),x=Math.abs(p.x),y=p.y,z=p.z
   p.x=x
   delta.subVectors(p,elbow)
   const a=delta.dot(upper),b=delta.dot(lower),u=a+L
   const h=(y-hip.y)/(neck.y-hip.y)
   const hand=smooth((b/F-.70)/.25)
   if(skin){
    if(handWeight>=.5||b>=.99*F){
     position.setXYZ(i,sign*p.x,y,z)
     continue
    }
    const shift=restore(u,delta.dot(lateral),smooth((weight-.20)/.64))
    // Jednakowa oś skóry w każdej górze. Niewielki zapas zanika przed nadgarstkiem.
    const offset=.008*(1-smooth((b/F-.09)/.85))
    p.addScaledVector(lateral,-shift+offset)
    const width=(senior?.185:female?.006:.066)*(1-hand)
    const radial=delta.subVectors(p,elbow)
    const oval=(senior?.043:female?0:.077)*bell((b/F-.36)/.27)
    p.addScaledVector(foreSide,(width+oval)*(radial.dot(foreSide)-offset))
    p.addScaledVector(foreFront,width*radial.dot(foreFront))
   }else{
    // Wspólny zwis dla korpusu, nadruku, lamówek, guzików i podszycia.
    const trunk=1-arm
    const hemMask=1-smooth((h+.03)/.40)
    const reach=trunk*smooth((1.02-h)/.20)
    const waist=bell((h-.42)/.24)
    const flank=smooth((x-.036)/.122)
    const flare=street?-.008*hemMask:0
    const loose=fit*(slim?.009:.019)*(.38+.62*waist)*(1-smooth((h-.46)/.26))
    p.x+=reach*flank*(ease*waist+flare+loose)
    p.y+=trunk*hemMask*(lift-drop)
    if(!short)p.x+=reach*flank*hemMask*Math.max(0,drop)*.38
    const out=Math.tanh((z-.018)/.072)
    p.z+=reach*out*((depth+fit*.011)*waist+allowance*hemMask)
    // Koszulka opada prosto po żebrach. Przejście od linii biustu
    // do bioder nie powinno zwężać boku ani wybrzuszać nadruku.
    if(street){
     const outer=reach*flank*(1-smooth((h-.46)/.17))
     const edge=(female?.192:.216)+.015*fit
     const edgeWeight=outer*smooth((x-.095)/.068)*(1-smooth((Math.abs(z-.024)-.034)/.116))
     p.x=blend(p.x,edge+.012*(x-edge),edgeWeight*.80)
     p.z-=reach*.015*smooth((z-.10)/.06)*bell((h-.39)/.27)
     p.y-=.009*flank*trunk*bell((h-.84)/.12)
    }
    // Wykrój pachy zostawia miejsce na rękaw bez odginania łokcia.
    const inset=street?.017:.007
    p.x-=inset*trunk*smooth((x-.095)/.061)*bell((h-.582)/.185)*(1-smooth((Math.abs(z-.022)-.030)/.087))
    const collar=trunk*smooth((h-.84)/.107)*(1-smooth((x-.072)/.049))*smooth((z-.016)/.059)
    if(short&&!slim)p.y-=collar*(street?.012:.006)
    // Przekroje wokół osi kości. W swetrach i bluzach wolny rękaw
    // przechodzi płynnie w ściągacz, a w koszulkach kończy się szeroko.
    const shoulderMask=smooth((u+.030)/.16)
    const fall=short?1:1-smooth((b/F-.53)/.41)
    const mask=arm*shoulderMask*fall
    if(mask>0){
     const mix=short?0:smooth((a+b+.10)/.20)
     const slide=restore(u,delta.dot(lateral),smooth((weight-.20)/.64))
     p.addScaledVector(lateral,-slide)
     delta.subVectors(p,elbow)
     const side=blend(delta.dot(lateral),delta.dot(foreSide),mix)
     const front=blend(delta.dot(cross),delta.dot(foreFront),mix)
     const wide=room+sleeve*(street?.32:.21)
     const inner=1-smooth((side+.064)/.123)
     const space=street?.047+.009*Math.max(0,fit):.016+.005*Math.max(0,fit)
     const ease=street?.001:.002
     // Odprężenie wewnętrznego szwu przy mankiecie zachowuje
     // otwarty wylot rękawa, również kiedy łokieć jest zgięty.
     const seam=space*inner*(street?1-.57*smooth((a+.105)/.103):1)
     const broad=mask*(ease+seam+side*(street?.035:.07)*wide+Math.max(0,side)*sleeve*.125)
     const thick=mask*front*((street?-.113+.10*sleeve:wide*.10)+(senior&&short?.13:0))
     p.addScaledVector(lateral,broad*(1-mix)).addScaledVector(foreSide,broad*mix)
     p.addScaledVector(cross,thick*(1-mix)).addScaledVector(foreFront,thick*mix)
     if(street){
      // Równy mankiet prostopadły do ramienia, bez rozkloszowania.
      const end=smooth((a+.105)/.111)
      p.addScaledVector(upper,arm*end*(-.029+.43*front-.09*side))
     }
    }
   }
   position.setXYZ(i,sign*p.x,p.y,p.z)
  }
  position.needsUpdate=true
  if(!skin)g.computeVertexNormals()
  g.computeBoundingBox();g.computeBoundingSphere()
 })
}
