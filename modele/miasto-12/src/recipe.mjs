import {normalizeMakeup} from './cosmetics.mjs'
import {normalizeCut,normalizePattern} from './collection.mjs'
import {references,bySource} from './references.mjs'
export {references,bySource}
import {brows,defaultBrow} from './brows.mjs'
export {brows,defaultBrow}
import {anatomySliders} from './figures.mjs'
export {figures,anatomySliders,training,withTraining} from './figures.mjs'
import {faces,features,interpolate,withFace} from './portraits.mjs'
import {tops,bottoms} from './wardrobe/index.mjs'
import {hairStyles} from './hair.mjs'
import {expressions} from './performance.mjs'
export {faces,features,interpolate,withFace}
export const hair=[...hairStyles,{id:'none',label:'Bez włosów'}]
export const glasses=[{id:'none',label:'Bez okularów'},{id:'round',label:'Okrągłe'},{id:'square',label:'Prostokątne'},{id:'sun',label:'Przeciwsłoneczne'}]
export const beards=[{id:'none',label:'Gładko'},{id:'chevron',label:'Wąsy'},{id:'goatee',label:'Bródka'},{id:'full',label:'Pełna broda'}]
export const earrings=[{id:'none',label:'Bez kolczyków'},{id:'pearl',label:'Perły'},{id:'hoop',label:'Złote koła'},{id:'drop',label:'Turkusy'}]
export const actions=[{id:'pose',label:'Poza'},{id:'idle',label:'Rozmowa'},{id:'wave',label:'Powitanie'},{id:'walk',label:'Spacer'},{id:'run',label:'Bieg'},{id:'explain',label:'Opowieść'},{id:'cheer',label:'Doping'},{id:'question',label:'Pytanie'},{id:'point',label:'Pomysł'},{id:'fitting',label:'Przymiarka'}]
export {tops,bottoms,expressions}
export const palette={
 skin:['#ffeddf','#f3d9c3','#edbe98','#d29a74','#b77e59','#8f5d40','#633629','#472924'],
 hairColor:['#221b19','#4c322c','#80452c','#bd6134','#cea272','#e5c992','#aba498','#d8d6ca','#86304f','#25404f'],
 iris:['#87afa5','#79a2ca','#92845c','#8d6650','#51362d','#899976'],
 fabric:['#f4e9d8','#e7b655','#e16b45','#a73c47','#712c51','#8e8cb6','#5b7c9f','#153f36','#899565','#4d2922','#353c52','#222329']
}
const clamp=(v,d,min=-1,max=1)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d
const item=(v,arr,d)=>arr.find(x=>x.id===v)?.id||d
const color=(v,d)=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v)?v.toLowerCase():d
const basicBody=['build','waist','hips','shoulders','legs','thighs','calves','arms','chest','belly','feet']
export const bodySliders=[...basicBody,...anatomySliders]
const shapeSliders=[...basicBody,...features,'volume']
const hairSliders=['hairLength','parting','waviness','roots']
export const sliders=[...shapeSliders,...hairSliders]
const original=['build','waist','hips','shoulders','jaw','nose','mouth','brows','cheeks','eyes','volume']
const initial=new Map()
export function recipe(p={}){
 if(!p||typeof p!=='object'||Array.isArray(p)||(p.v!==undefined&&p.v!==1))throw new Error('Nieobsługiwana wersja postaci')
 if(initial.has(p.source))p={...initial.get(p.source),...p}
 const source=bySource.get(p.source),base=source?.base||(p.base==='m'?'m':'f'),female=base==='f'
 const r={v:1,base,seed:clamp(p.seed,47,0,2147483647)|0,
  face:item(p.face,faces,female?'A03':'B05'),blend:clamp(p.blend,1,0,1),
  height:Math.round(clamp(p.height,female?168:178,135,201)),
  skin:color(p.skin,'#ffeddf'),iris:color(p.iris,female?'#87afa5':'#8d6650'),
  style:item(p.style,hair,female?'waves':'quiff'),hairColor:color(p.hairColor,female?'#cea272':'#4c322c'),
  glasses:item(p.glasses,glasses,'none'),stubble:clamp(p.stubble,0,0,1),
  top:item(p.top,tops,female?'varsity':'tee'),bottom:item(p.bottom,bottoms,'denim')}
 for(const [k,list] of [['top',tops],['bottom',bottoms]])r[k+'Color']=color(p[k+'Color'],list.find(o=>o.id===r[k]).color)
 r.shoes=color(p.shoes,'#f4e9d8')
 for(const k of original)r[k]=0
 r.second=item(p.second,faces,r.face)
 r.mix=r.second===r.face?0:Math.round(clamp(p.mix,0,0,1)*100)/100
 const defaults=interpolate(r.face,r.second,r.mix,r.blend)
 for(const k of [...original,'chin','tilt','spacing',...shapeSliders])r[k]=Math.round(clamp(p[k],defaults[k]??0,k==='age'?0:-1)*100)/100
 r.fitness=Math.round(clamp(p.fitness,0,0,1)*100)/100
 r.head=item(p.head,faces,r.face)
 r.brow=item(p.brow,brows,defaultBrow(faces.findIndex(f=>f.id===r.head)))
 r.browColor=color(p.browColor,r.hairColor)
 r.beard=item(p.beard,beards,'none')
 r.earrings=item(p.earrings,earrings,'none')
 r.browDensity=Math.round(clamp(p.browDensity,0)*100)/100
 r.stylize=Math.round(clamp(p.stylize,r.head==='A03'?.32:.74,0,1)*100)/100
 r.source=source?.id||''
 r.irisSize=Math.round(clamp(p.irisSize,0)*100)/100
 r.lids=Math.round(clamp(p.lids,0)*100)/100
 r.pupil=Math.round(clamp(p.pupil,0)*100)/100
 // Linki zapisują wartości według kolejności pól. Nowe dopisujemy na końcu.
 for(const k of hairSliders)r[k]=Math.round(clamp(p[k],0)*100)/100
 r.hairSeed=clamp(p.hairSeed,r.seed,0,2147483647)|0
 Object.assign(r,normalizeMakeup(p),normalizeCut(p))
 // The anatomy belongs to the figure, including after a head swap.
 r.frame=source?.id??(bySource.has(p.frame)?p.frame:(!p.frame&&bySource.has(r.head)?r.head:'base'))
 Object.assign(r,normalizePattern(p))
 r.crest=p.crest===false||p.crest==='none'||p.crest===0?'none':'adi'
 for(const k of anatomySliders)r[k]=Math.round(clamp(p[k],0)*100)/100||0
 if(source&&p.style==='source')r.style='source'
 return r
}

// Only the photographed cast is enrolled. The modular look remains available
// for explicit changes and for restoring older, user-saved designs.
const fallback={long:'waves',short:'crop',tail:'pony',bald:'none',plain:'crop'}
const cut={shirt:'overshirt',leather:'varsity',cycle:'cycling',jersey:'cycling',sweatshirt:'street',hoodie:'street',cardigan:'knit',coat:'varsity',jacket:'varsity',blouse:'overshirt',polo:'tee',cropzip:'track',thermal:'cycling'}
const pants={wide:'cargo',baggy:'denim',regular:'chino',short:'bermuda',bike:'bermuda',shorts:'bermuda',legging:'jogger',ankle:'chino'}
const browStyles={A03:'native',D16:'angle',H02:'round'}
const irisStyles={A03:'#56716b',D16:'#674638',H02:'#75796d'}
const refinements={
 A03:{eyes:-.12,lids:-.08,irisSize:-.02,brow:'silk',browWeight:-.21,browColor:'#ac7956',brows:-.16,browArch:-.29,lips:.02,corners:-.22,stylize:.35,cheeks:.10,mouth:.07,tilt:.14,noseTip:-.33,noseWidth:-.14,jaw:.08,chinDepth:.11,bridge:.14},
 D16:{build:-.19,waist:.16,shoulders:-.23,arms:-.25,eyes:.15,tilt:.29,jaw:.28,width:.21,cheeks:.39,noseWidth:.29,bridge:-.38,length:-.36,chin:-.38,mouth:.43,beard:'chevron',brow:'taper',browWeight:.35,stylize:.8},
 H02:{waist:.48,build:.13,hips:-.16,belly:.21,shoulders:-.17,eyes:.08,glasses:'round',cheeks:.48,chin:-.44,age:.77,nose:.08,bridge:-.35,stylize:.67,browWeight:-.07,mouth:.16}
}
export const presets=references.map((o,i)=>{
 const f=o.base==='f',senior=o.age>=60
 const face=faces.some(x=>x.id===o.id)?o.id:(f?'H01':'G02')
 const data={base:o.base,source:o.id,seed:i+1,face,head:face,blend:0,height:o.height,
  style:'source',hairColor:o.shade,skin:'#ffffff',iris:irisStyles[o.id]||(senior?'#8f9283':'#81583c'),
  brow:browStyles[o.id]||(senior?(f?'fine':'line'):f?'silk':'taper'),
  browColor:senior?'#786353':o.shade,age:Math.min(.86,Math.max(0,(o.age-46)/50)),
  stylize:o.id==='A03'?.32:.74,top:cut[o.top]||o.top,bottom:pants[o.bottom]||o.bottom,
  topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'}
 initial.set(o.id,{...data,...refinements[o.id]})
 return {label:o.label,photo:o.photo,recipe:recipe({source:o.id})}
})
export function modular(r){
 const o=bySource.get(r.source)
 if(!o)return recipe(r)
 const glasses=/shades|visor/.test(o.extras)?'sun':o.extras.includes('round')?'round':o.extras.includes('glasses')?'square':'none'
 const beard=o.extras.includes('moustache')?'chevron':o.extras.includes('beard')?'full':'none'
 return recipe({...r,source:'',style:r.style==='source'?(o.id==='H02'?'bun':fallback[o.hair]||o.hair):r.style,
  glasses,beard,topColor:o.tc,bottomColor:o.bc,shoes:'#ded7c9',
  skin:['D03','B07','B11','D07'].includes(r.head)?'#8f5d40':r.skin})
}
export function encode(p){return btoa(JSON.stringify(Object.values(recipe(p)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')}
export function decode(s){
 if(typeof s!=='string'||s.length>2500||!/^[a-zA-Z0-9_-]+$/.test(s))throw Error('Nieprawidłowy zapis')
 const vals=JSON.parse(atob(s.replaceAll('-','+').replaceAll('_','/'))),keys=Object.keys(recipe())
 if(!Array.isArray(vals)||![keys.length,104,103,97,96,84,68,67,63,62,60,59,55,28,33,51].includes(vals.length)||vals[0]!==1)throw Error('Niezgodny numer wersji')
 return recipe(Object.fromEntries(keys.slice(0,vals.length).map((k,i)=>[k,vals[i]])))
}

