// Po mikserze animacji. Obroty liczymy w osiach postaci, niezależnie od
// obrotu i skali grupy w scenie. Czas można przewijać w obu kierunkach.
import {createFitting,fittingDuration} from './fitting.mjs'
import {Quaternion, Vector3, Matrix4, Euler} from 'three'

export const expressions = [
  {id:'natural', label:'Naturalnie'},
  {id:'happy', label:'Radość'},
  {id:'playful', label:'Przekora'},
  {id:'surprised', label:'Zaskoczenie'},
  {id:'doubt', label:'Niedowierzanie'},
  {id:'focused', label:'Skupienie'},
  {id:'sad', label:'Smutek'},
  {id:'laugh', label:'Śmiech'},
  {id:'curious', label:'Zaciekawienie'},
  {id:'cross', label:'Irytacja'},
  {id:'delighted', label:'Zachwyt'},
  {id:'worry', label:'Zakłopotanie'}
]

// Górne wartości zostawiają zapas dla mowy, ruchu powiek i policzków.
const moods = {
  natural: {smile:.13, outer:.07, inner:.06, squint:.045},
  happy: {smile:.93, jaw:.105, squint:.64, upper:.13, outer:.23, inner:.11, lid:.09, tilt:-2.7, nod:-1.6},
  playful: {smile:.73, jaw:.03, upper:.14, squint:.45, outer:.35, arch:.37, lid:.065, tilt:4, turn:-3.8, wink:true},
  surprised: {wide:.55, jaw:.73, pucker:.49, inner:.94, outer:.79, nod:-4, tilt:-1},
  doubt: {outer:.49, arch:.45, down:.46, press:.24, squint:.16, tilt:-5, turn:5, nod:2},
  focused: {down:.51, squint:.24, press:.27, stretch:.06, nod:3.3, turn:-1.9},
  laugh: {smile:1, jaw:.88, upper:.36, outer:.33, inner:.24, squint:.76, lid:.27, tilt:6, turn:5, nod:-9},
  curious: {wide:.15, smile:.31, press:.21, outer:.41, arch:.49, down:.26, turn:-5, tilt:8, nod:2, lower:-3},
  cross: {down:.9, upper:.23, press:.16, jaw:.26, frown:.42, squint:.39, tilt:-4, turn:6, nod:6},
  delighted: {smile:.89, stretch:.15, jaw:.63, upper:.31, inner:.42, outer:.43, squint:.42, tilt:-5, turn:-3, nod:-5},
  worry: {inner:.93, outer:.08, down:.17, press:.14, frown:.49, jaw:.28, wide:.25, tilt:-7, turn:4, lower:-4},
  sad: {frown:.58, inner:.68, down:.13, squint:.095, nod:5.2, tilt:2, lower:2}
}

const {sin,cos,PI}=Math, rad=PI/180
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
const mod=(n,d)=>n-Math.floor(n/d)*d
function phaseOf(seed) {
  let n=761
  for (const c of String(seed)) n=(Math.imul(n,31)+c.charCodeAt(0))>>>0
  return ((Math.imul(n,2654435761)>>>0)/4294967296)*PI*2
}

// Wspólne kształty mimiki dla skóry, makijażu, oczu i zębów.
function faceRig(root) {
  const groups=[], seen=new Set()
  root.traverse(o=>{
    const a=o.morphTargetInfluences, dict=o.morphTargetDictionary
    if(!a || !dict || seen.has(a) || !('eyeBlinkLeft' in dict || 'mouthSmile' in dict))return
    seen.add(a)
    const keys=Object.keys(dict).filter(k=>dict[k]<a.length)
    groups.push({a,dict,keys,copy:new Float64Array(a.length)})
  })
  return groups
}

/**
 * Kolejność na każdą klatkę: reset(), mixer.setTime(czasKlipu), update(...).
 * Czas gestów w sekundach, natężenie 0–1. W trybie pose czasKlipu wynosi 0.
 * Po zmianie szkieletu lub zestawu twarzy utwórz nowy obiekt sterujący.
 */
export function createPerformance(root, seed=0,source='',lids=0,trackEyes,clearance=null) {
  const phase=phaseOf(seed), sign=sin(phase)>0?1:-1
  const sideNames=['Left','Right']
  const portrait=source==='A03'||source==='H02'||source==='D16'
  const bones=Object.create(null), rest=new Map(), bind=new Map()
  const snapshots=[], faces=faceRig(root)
  let skeleton=null
  root.traverse(o=>{if(!skeleton&&o.isSkinnedMesh&&o.skeleton?.bones.some(b=>b.name==='Head'))skeleton=o.skeleton})
  if(!skeleton)throw new Error('Brak szkieletu postaci z kością Head')
  skeleton.bones.forEach((b,i)=>{
    const m=skeleton.boneInverses[i].clone().invert()
    bones[b.name]=b
    rest.set(b,new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(m)))
    bind.set(b,new Vector3().setFromMatrixPosition(m))
    snapshots.push([b,new Quaternion()])
  })
  const hipPosition=new Vector3()
  let applied=false
  function reset(){
    if(!applied)return
    bones.Hips.position.copy(hipPosition)
    for(const [b,r] of snapshots)b.quaternion.copy(r)
    for(const {a,copy} of faces)for(let i=0;i<a.length;i++)a[i]=copy[i]
    applied=false
  }

  // Lokalne bufory – odtwarzanie wielu postaci nie współdzieli stanu.
  let qi=0,vi=0
  const qs=[],vs=[],euler=new Euler(),basisMatrix=new Matrix4()
  function Q(){return (qs[qi++] ??= new Quaternion()).identity()}
  function V(x=0,y=0,z=0){return (vs[vi++] ??= new Vector3()).set(x,y,z)}
  const rot=(x,y,z)=>Q().setFromEuler(euler.set(x*rad,y*rad,z*rad,'YXZ'))
  const unit=(x,y,z)=>V(x,y,z).normalize()
  const align=(a,b)=>Q().setFromUnitVectors(a,b)
  const ray=(a,b)=>V().subVectors(bind.get(b),bind.get(a)).normalize()
  function basis(along,across){
    const z=V().crossVectors(along,across).normalize()
    const y=V().crossVectors(z,along)
    return Q().setFromRotationMatrix(basisMatrix.makeBasis(along,y,z))
  }
  function world(b){
    const q=Q()
    while(b&&rest.has(b)){q.premultiply(b.quaternion);b=b.parent}
    return q
  }
  function delta(b){return world(b).multiply(Q().copy(rest.get(b)).invert())}
  function set(b,d,weight=1){
    const local=world(b.parent).invert().multiply(d).multiply(rest.get(b))
    b.quaternion.slerp(local,weight)
  }
  function nudge(b,x,y,z){set(b,rot(x,y,z).multiply(delta(b)))}
  const factors=Object.create(null)
  // Lock secondary motion to integer harmonics of the fitting loop. The
  // final baked frame can then join frame zero without a head/eyelid jump.
  const omega=2*PI/fittingDuration
  function expression(t,m,strength,mode,beat,hello,eyePitch) {
    const fit=mode==='fitting',accentPhase=(fit?4*omega:2.52)*t+phase
    // Krótki ruch zamknięcia, dłuższe rozluźnienie i otwarcie powiek.
    const spacing=fit?fittingDuration/3:3.63+.32*sin(phase)
    const cycle=mod(t-1.09-.49*sin(phase+.3),spacing*(fit?3:2))
    const blink=u=>pulse(u,0,.066,.094,.221)
    const voice=mode==='idle' ? .29*(1-.64*strength*(m===moods.natural?0:1)) : 0
    const joy=hello*(m===moods.natural ? .31 : m===moods.happy ? .07 : 0)
    const focus=mode==='pose' ? .55 : 1
    const scale=strength*(.94+.045*sin(t*(fit?3*omega:1.97)+phase)+.055*beat)
    const amount=k=>(m[k]||0)*scale
    const smile=amount('smile')+.045*(1-strength)+joy
    factors.mouthSmile=smile*(.93+.064*sin(accentPhase))+.035*beat
    if(source==='A03')factors.mouthSmile*=m===moods.natural?.16:m===moods.playful?.41:.52
    factors.mouthFrown=amount('frown')
    factors.mouthPucker=amount('pucker')
    factors.mouthPress=amount('press')
    factors.mouthStretch=amount('stretch')
    factors.mouthUpperUp=amount('upper')
    factors.jawOpen=amount('jaw')*(.94+.08*beat+(m===moods.laugh?.11*sin(t*(fit?28*omega:16)):0))+.017*hello
    factors.browInnerUp=amount('inner')+.047*beat
    // Keep relaxed poses unchanged. The frontalis reacts just ahead of
    // the smile, then eases off. Sample time directly so seeking is stable.
    const amused=portrait&&(m===moods.happy||m===moods.laugh||m===moods.delighted)
    const skeptical=portrait&&(m===moods.doubt||m===moods.curious)
    const playful=portrait&&m===moods.playful
    const accent=.5+.5*sin(accentPhase+.39)
    if(amused)factors.browInnerUp+=scale*(source==='D16'?.10:.046)*accent
    if(playful)factors.browInnerUp+=scale*.09*accent
    if(skeptical)factors.browInnerUp+=scale*(source==='H02'?.19:.09)*(.7+.3*accent)
    for(const sd of sideNames){
      const s=sd==='Left'?1:-1, u=cycle+(s*sign)*.004
      const shut=Math.max(blink(u),fit?blink(u-2*spacing):0,blink(u-spacing+.34),.6*blink(u-spacing-.02))
      const wink=(m.wink&&s===sign)?pulse(mod(t+.23*sin(phase),fit?fittingDuration/2:5.67),1.32,1.43,1.52,1.79)*strength:0
      const closed=Math.max(shut,wink)
      const relaxed=(source==='A03'?.041:source==='H02'?.047:0)*(1-amount('wide'))*(1-amount('lid'))
      const arch=source==='A03'?(.064+amount('arch')*.32)*s:0
      const asym=s*(sign*.057+.043*sin(phase+(fit?omega:.83)*t))
      factors['eyeBlink'+sd]=closed+(.016+relaxed+amount('lid')+.009*sin(phase+(fit?3*omega:2)*t))*(1-closed)
      factors['eyeSquint'+sd]=(1-closed)*(amount('squint')*(1+asym)+joy*.34+.029*beat)
      factors['eyeWide'+sd]=amount('wide')*(1-closed)*(1-asym)
      factors['browOuterUp'+sd]=amount('outer')*(1+asym)+amount('arch')*s*sign+arch+.070*beat*focus+.072*hello
      factors['browDown'+sd]=amount('down')*(1-asym)*(m.arch?1-.83*s*sign:1)
      if(amused){
        const lift=source==='D16'?.21:source==='H02'?.13:.08
        const lead=s*sign
        factors['browOuterUp'+sd]+=scale*lift*(.5+.47*lead+.34*sin(accentPhase+.39+.18*lead))
      }else if(skeptical){
        // Relax the depressor on the raised side. On the other side the
        // inner brow descends, gathering the cheek below the glasses.
        if(s===sign){
          factors['browDown'+sd]*=.24
          factors['browOuterUp'+sd]+=scale*(source==='H02'?.11:.056)*accent
        }else factors['browDown'+sd]*=.76+.13*accent
      }else if(playful&&s!==sign){
        factors['browDown'+sd]+=scale*(.10+.07*accent)
      }
      if(source==='A03'){
        factors['eyeSquint'+sd]*=m===moods.playful?.38:.62
        if(m===moods.happy||m===moods.playful)factors['eyeBlink'+sd]=closed+.043*(1-closed)
        if(m===moods.playful)factors['eyeWide'+sd]=.036*strength*(1-closed)
        if(m===moods.happy)factors.jawOpen=.032*strength
      }
      if(source==='D16'){
        factors['eyeSquint'+sd]*=.79
        if(m===moods.happy){
          factors.mouthUpperUp=.37*strength
          factors.jawOpen=.355*strength
        }
      }
      // Eyelids track the vertical component of gaze, preserving a full
      // blink. Keep a little asymmetry at rest, never at full closure.
      const down=eyePitch*.009-lids*.27+.009*s*sign
      const open=1-closed
      factors['eyeBlink'+sd]=Math.max(closed,factors['eyeBlink'+sd]+down*open)
      factors['eyeWide'+sd]=Math.max(0,factors['eyeWide'+sd]-.91*Math.min(0,down+.025)*open)
      factors['noseSneer'+sd]=.048*smile*(1-asym)
    }
    for(const {a,copy,dict,keys} of faces){
      copy.set(a)
      for(const k of keys){
        const i=dict[k]
        if(k.startsWith('viseme_'))a[i]=voice*copy[i]
        else if(k in factors)a[i]=clamp(factors[k])
      }
    }
  }

  // Rozprostowanie palców przy powitaniu. Dwa układy odniesienia pozwalają
  // zachować długość i naturalny rozstaw paliczków obu szkieletów.
  const waveFingers=[]
  const {RightArm:arm,RightForeArm:fore,RightHand:hand}=bones
  const handAxis=ray(hand,bones.RightHandMiddle1)
  const across=ray(bones.RightHandPinky1,bones.RightHandIndex1)
  const palmToBind=basis(handAxis,across)
  for(const [name,spread,bend] of [
    ['Thumb',[57,30,17],[26,18,16]], ['Index',[9,8,7],[3,7,10]],
    ['Middle',[-2,-2,-2],[4,9,13]], ['Ring',[-10,-9,-8],[6,12,16]],
    ['Pinky',[-21,-20,-19],[9,16,21]]
  ]){
    let prev=rest.get(hand)
    for(let i=0;i<3;i++){
      const b=bones['RightHand'+name+(i+1)], tip=bones['RightHand'+name+(i+2)]
      const a=spread[i]*rad,c=bend[i]*rad
      const target=V(cos(c)*cos(a),cos(c)*sin(a),-sin(c)).applyQuaternion(palmToBind)
      const desired=align(ray(b,tip),target).multiply(rest.get(b))
      waveFingers.push([b,Q().copy(prev).invert().multiply(desired).clone(),i])
      prev=desired
    }
  }
  const bindArm=ray(arm,fore).clone(), bindFore=ray(fore,hand).clone()
  const bindElbow=basis(bindArm,bindFore).invert().clone()
  const bindPalm=palmToBind.clone().invert()
  function wave(t,lift){
    // Bark inicjuje gest, przedramię podąża, nadgarstek dochodzi ostatni.
    const a=t*2*PI*1.18+.23*sin(2*PI*.49*t)+phase
    const sweep=sin(a)*.87+.13*sin(2*a+.41)
    const upper=unit(-.86+.044*sin(a-.53),-.52+.042*cos(a-.26),.23)
    const lower=unit(-.068+.26*sweep,.91,.32+.050*cos(a))
    const palm=unit(-.06+.48*sin(a-.43),.91,.083+.072*cos(a-.22))
    const thumb=unit(1,.012,.22+.10*cos(a-.22))
    const armTarget=basis(upper,lower).multiply(bindElbow)
    const handTarget=basis(palm,thumb).multiply(bindPalm)
    const foreTarget=align(V().copy(bindFore).applyQuaternion(handTarget),lower).multiply(handTarget)
    set(arm,armTarget,smooth(lift*1.24))
    set(fore,foreTarget,smooth((lift-.08)/.91))
    set(hand,handTarget,smooth((lift-.19)/.81))
    for(const [b,q,i] of waveFingers)b.quaternion.slerp(q,smooth((lift-.23-i*.047)/.56))
  }

  function pose(breath){
    // Lekkie opuszczenie jednego barku, obie dłonie obok kieszeni.
    set(bones.Spine,rot(.4*breath,1.4,-3.6))
    set(bones.Spine1,rot(.85*breath,1.8,-1.7))
    set(bones.Spine2,rot(-.8+.51*breath,2.1,1.25))
    for(const sd of sideNames){
      const s=sd==='Left'?1:-1, shoulder=bones[sd+'Shoulder']
      set(shoulder,rot(.3,2,s===1?-2.4:3.6))
      const a=bones[sd+'Arm'],b=bones[sd+'ForeArm'],h=bones[sd+'Hand']
      const u=unit(s*((clearance??.381)+.015*s),-.91,-.127-.026*s)
      const v=unit(s*(clearance===null?.18:.048),-.97,.28+.063*s)
      set(a,align(ray(a,b),u))
      const r=delta(a)
      set(b,align(ray(b,h).applyQuaternion(r),v).multiply(r))
      set(h,basis(unit(s*.016,-1,.106+.036*s),unit(-s*.12,.16,1))
        .multiply(basis(ray(h,bones[sd+'HandMiddle1']),ray(bones[sd+'HandPinky1'],bones[sd+'HandIndex1'])).invert()))
    }
  }

  const fitting=createFitting({bones,bind,sideNames,Q,V,rot,align,delta,ray,set,basis,unit,source,clearance})

  // Gest w przestrzeni tułowia, z neutralną długością każdego segmentu.
  // Palce wskazujące i kciuk mają inny chwyt niż pozostała część dłoni.
  const gestured=new Set(['explain','cheer','question','point'])
  function gesture(mode,t){
    const cycle=sin(3.21*t+phase),beat=sin(4.62*t+phase)
    for(const sd of sideNames){
      const s=sd==='Left'?1:-1
      if(mode==='point'&&s>0||mode==='explain'&&source==='H02'&&s<0)continue
      const a=bones[sd+'Arm'],b=bones[sd+'ForeArm'],h=bones[sd+'Hand']
      const f=mode==='cheer',open=mode==='question',index=mode==='point'
      const up=f ? unit(.65*s,-.69,.32) : open ? unit(.58*s,-.78,.24) : unit(.31*s,-.85,.41)
      const lower=f ? unit(-.48*s+.04*cycle,.88,.25) : open ?
        unit(.42*s,.49+.13*cycle*s,.76) : index ? unit(.09*s,.81+.05*beat,.58) :
        unit(-.38*s,.48+.27*s*cycle,.84)
      const along=f ? unit(-.46*s,.89,.16) : open ? unit(.78*s,.23+.08*cycle,.65) :
        index ? unit(-.03*s,.98,.18) : unit(-.53*s,.51+.14*s*cycle,.67)
      const across=f ? unit(-s*.91,0,.33) : open ? unit(-.48*s,.04,.62) : unit(-s*.21,.89,-.72)
      const influence=.93+.065*sin(t*2.7+.3*s)
      const d=align(ray(a,b),up)
      set(a,d,influence)
      const after=delta(a)
      set(b,align(ray(b,h).applyQuaternion(after),lower).multiply(after),influence)
      const palm=basis(ray(h,bones[sd+'HandMiddle1']),ray(bones[sd+'HandPinky1'],bones[sd+'HandIndex1'])).invert()
      set(h,basis(along,across).multiply(palm),influence)
      for(const [j,key] of ['Index','Middle','Ring','Pinky'].entries()){
        const amount=f?.88:index?(j===0?.025:.82):.12+j*.026
        const base=delta(h)
        for(let i=1;i<=3;i++){
          const joint=bones[sd+'Hand'+key+i]
          const next=bones[sd+'Hand'+key+(i+1)]
          const tip=ray(joint,next).applyQuaternion(base)
          const axis=V().copy(across).normalize()
          const bend=Q().setFromAxisAngle(axis,s*amount*[0,1.04,1.97,2.77][i])
          set(joint,align(tip,tip.clone().applyQuaternion(bend)).multiply(Q().copy(base)))
        }
      }
    }
  }

  function liftTo(dir,lateral){
    const yz=Math.sqrt((1-lateral*lateral)/Math.max(1e-10,1-dir.x*dir.x))
    return align(dir,V(lateral,dir.y*yz,dir.z*yz))
  }
  function strideArms(){
    // W tylnym wymachu szeroka bluza wymaga więcej miejsca na kciuk.
    // Nie zmieniamy ani tempa kroku, ani podparcia stóp. Korekta kierunku
    // zachowuje kąt wymachu w płaszczyźnie pionowej i ułożenie dłoni.
    for(const sd of sideNames){
      const s=sd==='Left'?1:-1, a=bones[sd+'Arm'], b=bones[sd+'ForeArm'], h=bones[sd+'Hand']
      const upper=delta(a), lower=delta(b)
      const u=ray(a,b).applyQuaternion(upper), v=ray(b,h).applyQuaternion(lower)
      const back=smooth((.165-u.z)/.61)
      // Ubrania modułowe mają rękawy wycentrowane na kości.
      // Wymach omija tkaninę ruchem ramienia zamiast odginania siatki.
      const outward=s*(source?.241+.162*back:.463-.023*back)
      const across=s*(-.239+.398*back)
      set(a,liftTo(u,outward).multiply(upper))
      set(b,liftTo(v,across).multiply(lower))
    }
  }

  function update(seconds, expressionId='natural', intensity=1, mode='idle',gaze=null){
    qi=0;vi=0
    const t=Number.isFinite(seconds)?seconds:0, strength=Number.isFinite(intensity)?clamp(intensity):1
    const m=Object.hasOwn(moods,expressionId)?moods[expressionId]:moods.natural
    hipPosition.copy(bones.Hips.position)
    for(const [b,copy] of snapshots)copy.copy(b.quaternion)
    applied=true
    const greeting=mode==='wave', fixed=mode==='pose'||gestured.has(mode), running=mode==='run'
    const lift=greeting?pulse(mod(t+.98,5.1),.1,.94,3.01,3.93):0
    const fit=mode==='fitting',cycle=mod(t,fittingDuration)
    const slow=t*(fit?3*omega:running?3.3:1.75)+phase
    const breath=.78*sin(slow)+.20*sin(slow*2-.5)+.095*cos((fit?2/3:.71)*slow)
    const beat=pulse(mod(t+.24*sin(phase),fit?fittingDuration/2:4.79),1.63,2.02,2.2,2.97)

    const look=fit?pulse(cycle,2.58,3.54,4.78,5.74):0
    if(fit)fitting(t,breath)
    else if(fixed){pose(breath);if(gestured.has(mode))gesture(mode,t)}
    else {
      nudge(bones.Spine1,.18*breath,0,0)
      nudge(bones.Spine2,-.54*breath,lift*2.7,.23*breath+lift*1.6)
      if(running)strideArms()
      if(lift>0){
        nudge(bones.RightShoulder,-1.7*lift,1.6*lift,-4.5*lift)
        wave(t,lift)
      }
    }
    // Szybkie spojrzenie nieznacznie wyprzedza ruch głowy.
    const dart=pulse(mod(t+.38*cos(phase),fit?fittingDuration/2:4.46),.54,.63,1.12,1.26)
    const glance=pulse(mod(t+.25*sin(phase),fit?fittingDuration/2:4.46),2.51,2.60,3.08,3.24)
    const still=fixed ? .4 : greeting ? .55 : 1
    const eyeYaw=look*6+Math.max(-17,Math.min(17,Number(gaze?.x)||0))+still*sign*(2.35*dart-2.95*glance+.33*sin((fit?7*omega:4)*t+phase))
    const eyePitch=look*9+(source==='A03'?.86:0)+Math.max(-11,Math.min(11,Number(gaze?.y)||0))+still*(.91*glance+.35*cos((fit?7*omega:3.83)*t+phase))+(m.lower||0)*strength
    expression(t,m,strength,mode,beat,lift,eyePitch)
    trackEyes?.(eyeYaw,eyePitch,factors)
    const tilt=(m.tilt||0)*strength+.69*breath+1.6*lift
    const pitch=(m.nod||0)*strength+.60*sin((fit?4*omega:2.42)*t+phase)-.55*breath+beat*.93
    const yaw=(m.turn||0)*strength+still*1.9*sin((fit?2*omega:.95)*t+phase)
    if(fixed){
      set(bones.Neck,rot(-.34,1.,-.66))
      set(bones.Head,rot(.81*pitch,-2.6+.82*yaw,-2.3+.95*tilt))
    }else if(!fit){
      nudge(bones.Neck,.25*pitch,.20*yaw,.17*tilt)
      const base=delta(bones.Head)
      if(greeting)base.slerp(rot(-.7,1.,-2),.82*lift)
      set(bones.Head,rot(.75*pitch,.8*yaw,.83*tilt).multiply(base))
    }
    if(fit){
      const turn=sin(cycle*2*PI/fittingDuration-.5)
      set(bones.Neck,rot(4*look,2*turn,1.3*turn))
      set(bones.Head,rot(pitch+22*look,yaw+4*turn+9*look,tilt-1.7*turn))
    }
    const head=delta(bones.Head)
    for(const sd of sideNames){
      const eye=bones[sd+'Eye'],s=sd==='Left'?1:-1
      set(eye,Q().copy(head).multiply(rot(eyePitch,eyeYaw-s*.66,0)))
    }
  }
  return {update,reset}
}
