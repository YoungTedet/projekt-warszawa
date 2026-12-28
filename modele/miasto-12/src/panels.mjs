import * as C from './engine.mjs'
import {makeupKeys,makeupLabels,makeupLooks,colorLayers} from './cosmetics.mjs'
import {cutLabels,outfits,changePiece,patternLabels,trybuna} from './collection.mjs'
import {paintOptions,clothingOptions,drawMotifs,syncSuggestions} from './dressing-room.mjs'
import {createBook} from './lookbook.mjs'
const $=q=>document.querySelector(q)
const labels={
 bust:'Wielkość biustu',bustHeight:'Wysokość biustu',glutes:'Objętość pośladków',gluteHeight:'Wysokość pośladków',
 bodyFat:'Tkanka tłuszczowa',upperMuscle:'Mięśnie góry ciała',legMuscle:'Mięśnie nóg',definition:'Zarys mięśni',
 pupil:'Wielkość źrenic',irisSize:'Wielkość tęczówek',lids:'Otwarcie powiek',stylize:'Stylizacja rysów',browDensity:'Gęstość brwi',width:'Szerokość twarzy',length:'Długość twarzy',jaw:'Szerokość żuchwy',chin:'Długość brody',chinDepth:'Wysunięcie brody',cheeks:'Kości policzkowe',eyes:'Wielkość oczu',tilt:'Nachylenie oczu',spacing:'Rozstaw oczu',brows:'Wysokość brwi',browArch:'Łuk brwi',browWeight:'Grubość brwi',nose:'Wielkość nosa',noseWidth:'Szerokość nosa',noseTip:'Czubek nosa',bridge:'Grzbiet nosa',mouth:'Szerokość ust',lips:'Pełność ust',corners:'Kąciki ust',fitness:'Wysportowanie',age:'Oznaki wieku',height:'Wzrost',build:'Budowa',waist:'Talia',hips:'Biodra',shoulders:'Barki',chest:'Klatka piersiowa',belly:'Brzuch',arms:'Ramiona',legs:'Długość nóg',thighs:'Uda',calves:'Łydki',feet:'Rozmiar stóp',mix:'Udział drugiej twarzy',stubble:'Zarost',
 volume:'Objętość włosów',hairLength:'Długość włosów',parting:'Położenie przedziałka',waviness:'Falowanie',roots:'Cieniowanie u nasady'}
Object.assign(labels,makeupLabels,cutLabels,patternLabels)
export {labels}
export const hairQualities=[
 {id:'auto',label:'Auto'},{id:'low',label:'Niska'},{id:'medium',label:'Średnia'},
 {id:'high',label:'Wysoka'},{id:'ultra',label:'Ultra'}
]
const picker=(list,id)=>list.map((f,i)=>'<option value="'+f.id+'"'+(id===f.id?' selected':'')+'>'+f.label+'</option>').join('')
const people=C.faces.map((f,i)=>({...f,label:String(i+1).padStart(2,'0')+' · '+f.label}))
const format=(k,v)=>k==='weave'||k==='trouserWeave'?(2.5**v).toFixed(2).replace('.',',')+'×':k==='height'?v+' cm':Math.round(100*v)+(k==='mix'||k==='fitness'||makeupKeys.includes(k)?'%':'')
const types=C.figures.map((f,i)=>({...f,label:(f.base==='f'?'K':'M')+String(i%32+1).padStart(2,'0')+' · '+f.label}))
const section=(label,inside,tool='')=>'<section><div class="sub"><h2>'+label+'</h2>'+tool+'</div>'+inside+'</section>'
const row=(a,b)=>'<div class="row">'+a+b+'</div>'
export function panels({get,set,remember,frame,compareHair,isComparing,changeQuality,getQuality}){
 const el=$('article'),nav=$('nav')
 const tabs=['Sylwetka','Twarz','Włosy','Strój','Makijaż']
 let tab=location.hash||new URLSearchParams(location.search).has('postac')?1:0
 nav.innerHTML=tabs.map((name,i)=>'<button role="tab" data-tab="'+i+'">'+name+'</button>').join('')
 nav.onclick=e=>{if(e.target.dataset.tab!=null)open(+e.target.dataset.tab)}
 function open(i,refocus=true){
  if(tab===2&&i!==2)compareHair(false)
  tab=i;draw(false);if(refocus)frame([0,2,1,0,2][tab])
 }
 const val=k=>get()[k]
 const label=k=>val('base')==='m'&&k==='bust'?'Mięśnie piersiowe':val('base')==='m'&&k==='bustHeight'?'Wysokość mięśni piersiowych':labels[k]
 const currentFigure=()=>types.find(f=>['base','height','fitness',...C.bodySliders].every(k=>f[k]===val(k)))?.id||'custom'
 function syncTraining(){
  for(const b of el.querySelectorAll('[data-training]')){
   const o=C.training.find(t=>t.id===b.dataset.training)
   const selected=Object.entries(o.settings).every(([k,v])=>val(k)===v)
   b.classList.toggle('active',selected)
   b.setAttribute('aria-pressed',String(selected))
  }
 }
 const hasBeard=()=>val('beard')!=='none'||val('stubble')>0
 const styles=()=>val('source')?[{id:'source',label:'Ze zdjęcia'},...C.hair]:C.hair
 const hairDefaults=()=>({volume:0,hairLength:0,parting:0,waviness:0,roots:0,hairSeed:val('seed')})
 function hairRanges(style){
  const keys=['volume']
  const cut=C.hair.find(h=>h.id===style)
  if(cut?.stretch)keys.push('hairLength')
  if(cut?.group==='long')keys.push('parting')
  if(cut?.group==='long'&&style!=='bob')keys.push('waviness')
  return ranges(...keys,'roots')
 }
 function hairPanel(ref){
  const style=val('style'),generated=style!=='source'&&style!=='none'
  const quality='<div class="quality" role="group" aria-label="Jakość włosów">'+
   hairQualities.map(q=>'<button data-quality="'+q.id+'">'+q.label+'</button>').join('')+'</div>'
  const adjust='<div class="quality-label">Jakość włosów</div>'+quality+
   '<div class="hair-ranges">'+hairRanges(style)+'</div>'+
   '<div class="hair-actions"><button data-reset="hairSeed">Zmień pasma</button>'+
   '<button data-reset="hairShape" title="Przywróć ustawienia suwaków i ułożenie pasm">Przywróć kształt</button></div>'
  return '<section class="hair"><div class="sub"><h2>Fryzura</h2>'+
   (ref?'<button data-compare title="Porównaj z fryzurą ze zdjęcia bez zmiany zapisu">Pokaż oryginał</button>':'')+'</div>'+
   '<button data-book aria-haspopup="dialog"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="5.5" height="5.5" rx="1"/><rect x="1" y="9.5" width="5.5" height="5.5" rx="1"/><rect x="9.5" y="1" width="5.5" height="5.5" rx="1"/><rect x="9.5" y="9.5" width="5.5" height="5.5" rx="1"/></svg>Katalog fryzur · '+C.hair.filter(c=>c.group).length+'</button>'+
   '<div class="hair-picker"><button data-step="-1" aria-label="Poprzednia fryzura">‹</button>'+
   '<select aria-label="Fryzura" data-k="style">'+picker(styles(),style)+'</select>'+
   '<button data-step="1" aria-label="Następna fryzura">›</button></div>'+
   (generated?adjust:'')+(style==='none'?'':colors('hairColor','Kolor włosów'))+'</section>'
 }
 function syncHair(){
  if(tab!==2)return
  const compare=el.querySelector('[data-compare]'),reset=el.querySelector('[data-reset="hairShape"]')
  if(compare){
   const active=isComparing()
   compare.disabled=val('style')==='source'&&val('hairColor')===C.bySource.get(val('source'))?.shade
   compare.textContent=active?'Wróć do edycji':'Pokaż oryginał'
   compare.setAttribute('aria-pressed',String(active))
  }
  if(reset)reset.disabled=Object.entries(hairDefaults()).every(([k,v])=>val(k)===v)
  for(const b of el.querySelectorAll('[data-quality]'))b.setAttribute('aria-pressed',String(b.dataset.quality===getQuality()))
 }
 function ranges(...keys){return keys.map(k=>{
  const min=['mix','stubble','age','fitness','stylize',...makeupKeys].includes(k)?0:k==='height'?135:-1
  const max=k==='height'?201:1
  return '<label class="range"><span class="line">'+label(k)+'<output data-val="'+k+'">'+format(k,val(k))+'</output></span><input aria-label="'+label(k)+'" type="range" min="'+min+'" max="'+max+'" step="'+(k==='height'?1:.01)+'" value="'+val(k)+'" data-k="'+k+'" '+(k==='mix'&&val('face')===val('second')?'disabled':'')+'></label>'
 }).join('')}
 function select(k,title,items,chosen=val(k)){
  return '<label>'+title+'<select data-k="'+k+'">'+picker(items,chosen)+'</select></label>'
 }
 function chips(k,items){
  return '<div class="chips">'+items.map(o=>'<button data-k="'+k+'" data-option="'+o.id+'" class="'+(o.id===val(k)?'active':'')+'" aria-pressed="'+(o.id===val(k))+'">'+o.label+'</button>').join('')+'</div>'
 }
 function colors(k,title,palette=C.palette[k]||C.palette.fabric){
  return '<div class="colorbar"><span class="label">'+title+'</span><div class="colors">'+palette.map(c=>'<button style="--color:'+c+'" aria-label="'+title+' '+c+'" title="'+c+'" data-k="'+k+'" data-option="'+c+'" class="'+(val(k)===c?'active':'')+'"></button>').join('')+'<input type="color" aria-label="'+title+' · własny kolor" data-k="'+k+'" class="'+(!palette.includes(val(k))?'active':'')+'" value="'+val(k)+'"></div></div>'
 }
 function draw(keep=true){
  const expanded=keep&&el.querySelector('details.capsule')?.open
  const pos=keep?el.scrollTop:0
  nav.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===tab);b.setAttribute('aria-selected',i===tab)})
  const ref=C.bySource.get(val('source'))
  const identity=ref?'<div class="reference">'+ref.label+' · '+ref.id+' / '+ref.photo+'<button data-reset="restore">Przywróć całość</button></div>':''
  const unlock='<button class="modular" data-reset="modular">Przejdź do wymiennych części ↗</button>'
  if(tab===0){
   const list=ref?types.filter(f=>f.base===val('base')):types
   const shortcuts='<div class="chips sports">'+C.training.map(t=>'<button data-training="'+t.id+'">'+t.label+'</button>').join('')+'</div>'
   const view='<div class="angles" role="group" aria-label="Widok sylwetki">'+['Przód','Profil','Tył'].map((name,i)=>'<button data-body-view="'+i+'">'+name+'</button>').join('')+'</div>'
   el.innerHTML=identity+view+section('Sylwetka',select('figure','Proporcje ('+list.length+')',[{id:'custom',label:'Własne proporcje'},...list],currentFigure())+shortcuts,
    '<button data-reset="figure">Przywróć</button>')+
    section('Kształt ciała',ranges('bust','bustHeight','glutes','gluteHeight'))+
    section('Umięśnienie i tkanka tłuszczowa',ranges('fitness','upperMuscle','legMuscle','definition','bodyFat'))+
    section('Proporcje',ranges('height','build','shoulders','arms','chest','waist','belly','hips'))+
    section('Nogi i stopy',ranges('legs','thighs','calves','feet'))+section('Skóra',colors('skin','Karnacja'))+(ref?unlock:'')
   syncTraining()
  }
  if(tab===1)el.innerHTML=identity+
   section('Rysy twarzy',(ref?'':row(select('face','Ustawienie',people),select('head','Model głowy',people))+
    select('second','Domieszaj rysy',people)+ranges('mix'))+ranges('stylize','age'),
    ref?'<a href="obsada.html?brwi" target="_blank" rel="noopener">Brwi ↗</a>':'<a href="twarze.html" target="_blank" rel="noopener">64 portrety ↗</a>')+
   section('Oczy',colors('iris','Kolor tęczówki')+ranges('eyes','irisSize','pupil','lids','spacing','tilt'))+
   section('Brwi',select('brow','Fason',C.brows)+ranges('brows','browArch','browWeight','browDensity')+colors('browColor','Kolor brwi',C.palette.hairColor))+
   section('Nos',ranges('nose','noseWidth','bridge','noseTip'))+
   section('Usta',ranges('mouth','lips','corners'))+
   section('Kontur',ranges('width','length','cheeks','jaw','chin','chinDepth'),'<button data-reset="face">Przywróć rysy</button>')+(ref?unlock:'')
  if(tab===2){
   const beardColor=val('style')==='none'?'<div data-beard-color'+(hasBeard()?'':' hidden')+'>'+colors('hairColor','Kolor zarostu')+'</div>':''
   el.innerHTML=identity+hairPanel(ref)+
    section('Zarost',chips('beard',C.beards)+ranges('stubble')+beardColor)+
    section('Okulary',chips('glasses',C.glasses))+section('Kolczyki',chips('earrings',C.earrings))+(ref?unlock:'')
   syncHair()
  }
  const controls={section,colors,ranges,select,chips,row}
  if(tab===3){
   el.innerHTML=identity+clothingOptions(controls,get(),ref,unlock)
   if(expanded)el.querySelector('details.capsule').open=true
   drawMotifs(el)
  }
  if(tab===4)el.innerHTML=identity+paintOptions(controls,get())
  el.scrollTop=pos
 }
 function sync(){
  if(tab>=3)syncSuggestions(el,get())
  const beardColor=el.querySelector('[data-beard-color]')
  if(beardColor)beardColor.hidden=!hasBeard()
  const o=el.querySelector('[data-k="figure"]')
  if(o){o.value=currentFigure();syncTraining()}
  for(const a of el.querySelectorAll('input[type="range"]')){
   const k=a.dataset.k
   a.value=val(k)
   el.querySelector('[data-val="'+k+'"]').textContent=format(k,val(k))
  }
 }
 function update(k,v,save=true){
  let r=get(),p={...r,[k]:v}
  if(k==='figure'){if(v==='custom')return;Object.assign(p,types.find(f=>f.id===v))}
  if(k==='face')p=C.withFace({...r,head:v,brow:C.defaultBrow(C.faces.findIndex(f=>f.id===v))},v)
  if(k==='second')p=C.withFace(r,r.face,v,r.face===v?0:.5)
  if(k==='mix')p=C.withFace(r,r.face,r.second,v)
  if(k==='top'||k==='bottom')p=changePiece(r,k,v)
  const layer=colorLayers[k]||(k==='shadowStyle'?'shadow':k==='linerStyle'?'liner':null)
  if(layer&&!p[layer])p[layer]=.57
  if(k==='hairColor'&&r.hairColor===r.browColor)p.browColor=v
  if(save)remember()
  set(p)
  if(save)draw();else sync()
 }
 let book
 function catalog(){
  if(tab!==2)open(2)
  book??=createBook(C.hair,id=>{
   if(id!==val('style'))update('style',id)
   else compareHair(false)
   el.querySelector('[data-book]')?.focus({preventScroll:true})
  })
  book(val('style'))
 }
 el.onclick=e=>{
  if(e.target.closest('[data-book]'))return catalog()
  const {look,outfit,seam,training}=e.target.dataset
  if(training){remember();set(C.withTraining(get(),training));sync();return}
  if(outfit==='trybuna'){
   const r=get()
   remember();set({...r,...trybuna.settings,source:'A03',style:r.source?r.style:'source'})
   draw(false);frame(0);return
  }
  if(look||outfit){
   const item=(look?makeupLooks:outfits).find(it=>it.id===(look||outfit))
   remember();set({...(outfit?C.modular(get()):get()),...item.settings});draw(!outfit)
   if(outfit)frame(0)
   return
  }
  if(seam){
   const reset=seam==='top'?{fit:0,hem:0,sleeve:0,shoulderDrop:0,collarHeight:0,cuffGather:0,tension:0}:{legFit:0,legOpening:0,legHem:0,legCut:'original'}
   remember();set({...get(),...reset});draw();return
  }
  const {k,option,reset,quality,compare,step}=e.target.dataset
  if(compare!=null){compareHair(!isComparing());return}
  if(quality){changeQuality(quality);return}
  if(step){
   const list=styles(),i=list.findIndex(s=>s.id===val('style'))
   update('style',list[(i+Number(step)+list.length)%list.length].id)
   return
  }
  if(reset==='hairShape'){
   remember();set({...get(),...hairDefaults()});sync();return
  }
  if(option!=null)update(k,option)
  if(reset==='hairSeed'){update('hairSeed',(val('hairSeed')+137)%2147483648);return}
  if(reset&&val('source')){
   const source=C.presets.find(p=>p.recipe.source===val('source')).recipe
   let next={...get()}
   if(reset==='modular')next=C.modular(get())
   else if(reset==='restore')next=source
   else for(const key of reset==='figure'?['height','fitness',...C.bodySliders]:['stylize','iris','irisSize','pupil','lids','brow','browColor','browDensity',...C.features])next[key]=source[key]
   remember();set(next);draw();return
  }
  if(reset==='figure')update('figure',val('base')+'01')
  if(reset==='face')update('face',val('face'))
 }
 let pending
 el.oninput=e=>{
  const t=e.target
  if(!t.matches('input'))return
  if(pending!==t)remember()
  pending=t;update(t.dataset.k,t.type==='range'?+t.value:t.value,false)
 }
 el.onchange=e=>{
  pending=null
  const t=e.target
  if(t.matches('select'))update(t.dataset.k,t.value)
  if(t.type==='color')draw()
 }
 el.ondblclick=e=>{
  const t=e.target
  if(t.type==='range')update(t.dataset.k,t.dataset.k==='height'?(C.bySource.get(val('source'))?.height||(val('base')==='m'?178:168)):0)
 }
 return {draw,open,sync,syncHair,catalog,tab:()=>tab}
}
export {picker}
