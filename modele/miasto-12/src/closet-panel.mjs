import {wardrobeSlots,wardrobeItems,wardrobeModels,fitsSlot,wardrobeRecipe,wardrobePlan} from './closet.mjs'
import {originalOutfit} from './closet-catalog.mjs'

const names=new Map(wardrobeModels.map(p=>[p.id,p.name]))
const pieces=new Map(wardrobeItems.map(p=>[p.id,p]))
const labels={top:'Góra',outer:'Warstwa wierzchnia',bottom:'Dół',shoes:'Obuwie'}
const palette=['#f7f1e4','#d4a638','#bf4731','#83223f','#785992','#425378','#3d8074','#1d422f','#532e24','#202329']
const all=[1,2,3,4,5,6]
const node=(parent,tag,label,cls)=>{
 const n=document.createElement(tag);parent.append(n)
 if(label)n.textContent=label
 if(cls)n.className=cls
 return n
}
function button(parent,label,click,pressed,title){
 const b=node(parent,'button',label)
 b.onclick=click
 if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed))
 if(title){b.title=title;b.setAttribute('aria-label',title)}
 return b
}
function select(parent,label,options,value,change){
 const s=node(parent,'select')
 s.setAttribute('aria-label',label)
 for(const [k,v] of options)s.add(new Option(v,k))
 s.value=value;s.onchange=()=>change(s.value)
 return s
}
const itemLabel=p=>p.label+' · '+(names.get(p.source)||'Kreator')
const code='warszawa.szafa.1'
let stash=null
if(typeof window!=='undefined')try{const value=localStorage.getItem(code);if(value)stash=wardrobeRecipe(JSON.parse(value))}catch{}
export function editedCloset(id,query){
 try{return wardrobeRecipe(JSON.parse(query.get('g'+id)))}catch{return {}}
}
export function createClosetPanel(){
 let slot='top',page='wear',filter='',owner=''
 return (rack,id,patch,onChange,regular,redraw,summary,layers,catalogOutfit)=>{
  const changed=Object.keys(patch).length,base=catalogOutfit?{top:catalogOutfit.top.id}:originalOutfit(id)
  const {full,removed,fit}=wardrobePlan({source:id,catalogOutfit},patch,layers)
  if(owner!==id){owner=id;filter='';rack.scrollTop=0}
  const pos=rack.scrollTop
  rack.replaceChildren()
  const nav=node(rack,'div',null,'closet-tabs')
  for(const [key,text] of [['wear','Szafa'],['extras','Detale i torba']])
   button(nav,text,()=>{page=key;rack.scrollTop=0;redraw()},page===key)
  const section=node(rack,'div',null,'closet')
  if(page==='extras'){
   if(changed&&!catalogOutfit)node(section,'p','Detale dotyczą oryginalnego stroju. Własne ubrania mają pierwszeństwo.','closet-help')
   regular(section)
   rack.scrollTop=pos;return
  }
  const header=node(section,'div',null,'rack-head')
  node(header,'h2','Garderoba')
  const reset=button(header,'Przywróć strój',()=>{filter='';onChange({})})
  reset.disabled=!changed
  const row=node(section,'div',null,'closet-quick')
  for(const k of Object.keys(labels)){
   const b=button(row,wardrobeSlots[k],()=>{slot=k;filter='';redraw()},slot===k)
   if(k in patch)b.classList.add('changed')
  }
  const other=Object.keys(wardrobeSlots).filter(k=>!(k in labels))
  const extra=select(section,'Pozostałe kategorie',[['','Dodatki i pozostałe kategorie'],...other.map(k=>[k,wardrobeSlots[k]+(k in patch?' •':'')])],other.includes(slot)?slot:'',k=>{slot=k||'top';filter='';redraw()})
  extra.className='other-slots'
  const options=wardrobeItems.filter(p=>fitsSlot(p,slot))
  const current=full[slot]
  const piece=pieces.get(current?.id)
  const change=value=>{
   const next={...patch}
   if(value===undefined)delete next[slot]
   else next[slot]=value
   if(slot==='top'&&value&&value.id===full.outer?.id)next.outer=null
   if(slot==='outer'&&value&&value.id===full.top?.id)next.top={id:'basic-tee'}
   onChange(wardrobeRecipe(next))
  }
  const update=value=>change({...current,...value})
  const line=node(section,'div',null,'closet-line')
  node(line,'strong',labels[slot]||wardrobeSlots[slot])
  if(slot in patch)button(line,'Cofnij zmianę',()=>change(undefined))
  else node(line,'span',options.length+' do wyboru')
  const ownerIds=Array.from(new Set(options.map(p=>p.source))).sort((a,b)=>(names.get(a)||'Kreator').localeCompare(names.get(b)||'Kreator','pl'))
  if(options.length>12){
   const f=select(section,'Pokaż ubrania wybranej osoby',[['','Cała kolekcja'],...ownerIds.map(key=>[key,names.get(key)||'Kreator'])],filter,key=>{filter=key;redraw()})
   f.className='source-filter'
  }
  const shown=filter?options.filter(p=>p.source===filter):options
  const list=filter&&!shown.includes(piece)?[['?','Wybierz element…']]:[]
  const pick=select(section,'Element garderoby',[...list,...shown.map(p=>[p.id,itemLabel(p)]),['-',slot==='top'||slot==='bottom'?'Zdejmij · bielizna':'Zdejmij']],filter&&!shown.includes(piece)?'?':current?.id||'-',v=>{if(v!=='?'){filter='';change(v==='-'?null:{id:v})}})
  if(list.length)pick.options[0].disabled=true
  pick.className='piece-picker'
  if(filter){
   const row=node(section,'div',null,'rack-picks')
   for(const p of shown)button(row,p.label,()=>{filter='';change({id:p.id})},p===piece)
  }
  if(piece){
   const desc=node(section,'div',null,'closet-origin')
   node(desc,'span',names.get(piece.source)||'Kolekcja kreatora')
   button(desc,'Zdejmij',()=>change(null))
   node(section,'div','Rozmiar','rack-label')
   const sizes=node(section,'div',null,'rack-picks closet-sizes')
   for(const [i,t] of ['XS','S','M','L','XL'].entries()){
    const n=(i-2)/2
    button(sizes,t,()=>update({size:n}),(current.size||0)===n)
   }
   const head=node(section,'div',null,'closet-line')
   node(head,'strong','Kolor')
   button(head,'Oryginalny',()=>update({color:null}),!current.color)
   const colors=node(section,'div',null,'closet-palette')
   for(const hex of palette){
    const swatch=button(colors,'',()=>update({color:hex}),current.color===hex,'Kolor '+hex)
    swatch.style.backgroundColor=hex
   }
   const custom=node(colors,'input')
   custom.type='color';custom.value=current.color||'#7462a3';custom.title='Dowolny kolor'
   custom.setAttribute('aria-label','Dowolny kolor');custom.onchange=()=>update({color:custom.value})
   if(piece.closure){
    const isZip=piece.closure==='zip',closed=current.closed??all
    node(section,'div',isZip?'Położenie suwaka':'Zapięcie','rack-label')
    const bar=node(section,'div',null,'rack-picks')
    const set=values=>update({closed:values})
    button(bar,'Rozepnij',()=>set([]),!closed.length)
    if(!isZip)button(bar,'Jeden guzik',()=>set([1]),closed.length===1&&closed[0]===1)
    button(bar,'Zapnij',()=>set(all),closed.length===6)
    if(isZip){
     const label=node(section,'label','Od dołu','rack-range')
     const amount=node(label,'output',Math.round(100*closed.length/6)+'%')
     const slider=node(label,'input');slider.type='range';slider.min=0;slider.max=6;slider.value=closed.length
     slider.oninput=()=>{amount.value=Math.round(slider.value/6*100)+'%'}
     slider.onchange=()=>set(all.slice(6-slider.value))
    }else{
     const buttons=node(section,'div',null,'rack-picks closet-sizes fasteners')
     for(const n of all)button(buttons,n+'',()=>set(closed.includes(n)?closed.filter(x=>x!==n):[...closed,n]),closed.includes(n),'Guzik '+n+' od góry')
     node(section,'div','Wybierz guziki od kołnierza do dołu.','closet-help')
    }
   }
   if(piece.closure&&slot==='top'){
    const act=node(section,'div',null,'rack-picks')
    button(act,'Załóż na wierzch',()=>{
     const top=base.top&&base.top!==current.id?{id:base.top}:{id:'basic-tee'}
     slot='outer';filter='';onChange({...patch,top,outer:{...current,closed:[]}})
    })
   }
  }
  if(fit.adjusted&&(slot==='top'||slot==='outer'))node(section,'p',fit.compatible?'Dopasowano luz między warstwami.':'Warstwy są ciasne. Lepszy efekt da cieńsza góra lub większe okrycie.','closet-help')
  if(removed.length)node(section,'p','Po zmianie ubrania ukryto '+removed.map(k=>wardrobeSlots[k].toLowerCase()).join(', ')+'. Możesz ponownie wybrać te elementy.','closet-help')
  const tray=node(section,'div',null,'closet-save')
  node(tray,'div','Cały zestaw','rack-label')
  const actions=node(tray,'div',null,'rack-picks')
  button(actions,'Zapamiętaj',()=>{
   stash=full
   try{localStorage.setItem(code,JSON.stringify(stash))}catch{}
   redraw();summary('Zestaw gotowy do założenia na inną postać.')
  })
  button(actions,'Załóż zapisany',()=>{filter='';onChange(stash)}).disabled=!stash
  const log=node(tray,'div',null,'closet-help');log.setAttribute('role','status');log.id='closet-note'
  log.textContent=changed?'Zmienione kategorie · '+changed:'Oryginalny strój'
  rack.scrollTop=pos
 }
}

