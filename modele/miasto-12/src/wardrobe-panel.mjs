import {bagRecipe,bagCuts,bagMaterials,attachBag} from './bags.mjs'
const shirts={white:'Biała',oxford:'Błękitny prążek',ink:'Atrament'}
const shirtColors={white:'#fdfbf4',oxford:'#b8d5ee',ink:'#222736',plaid:'#883d30'}
const fields={
 headphones:['Słuchawki nauszne',true],camo:['Wzór moro',true],plaid:['Krata',true],
 pattern:['Kolorowe romby',true],fringe:['Grzywka',true],bracelets:['Bransoletki',true],drawstring:['Sznurek',true],
 floral:['Kwiatowy wzór',true],ink:['Tatuaże',true],earbuds:['Słuchawki',true],band:['Opaska',true],
 belt:['Pasek',true],moustache:['Wąsy',true],keys:['Klucze',true],
 tools:['Pas narzędziowy',true],beanie:['Czapka',true],print:['Nadruk',true],delivery:['Plecak kurierski',true],
 apron:['Fartuch',true],sweater:['Sweter',true],flannel:['Flanela przy pasie',true],
 necklace:['Naszyjnik',true],scrunchie:['Frotka',true],
 pearls:['Perły',true],overalls:['Karczek i szelki',true],
 glasses:['Okulary',true],earrings:['Kolczyki',true],embroidery:['Haft „Warszawa”',true],patch:['Haft z bicyklem',true],coat:['Płaszcz w dłoni',true],
 jacket:['Kurtka',true],shirt:['Koszula',shirts],tie:['Krawat',{wine:'Bordo',navy:'Granat',black:'Czarny',none:'Bez'}],
 scarf:['Szal',true],bib:['Numer startowy',true],watch:['Zegarek',true],
 helmet:['Kask',true],shades:['Okulary',true],
 hat:['Czapka w kratę',true],cardigan:['Kardigan',true],rings:['Pierścionki',true],sash:['Krawaty przy pasie',true],cup:['Kawa w pozie',true],cap:['Czapka z daszkiem',true],board:['Deska w pozie',true],
 vest:['Kamizelka',true],headscarf:['Chustka',true]
}
const models={
 A03:{},D16:{},H02:{},
 A02:{sweater:true,headphones:true,earrings:true,cup:true},
 B08:{shades:true,earbuds:true,camo:true},
 B09:{beanie:true,moustache:true,plaid:true},
 A06:{pattern:true,necklace:true,fringe:true},
 A11:{print:true,belt:true,board:false},
 B11:{print:true,shades:true,bracelets:true},
 B03:{bracelets:true,necklace:true,board:true},
 B04:{drawstring:true,earrings:true,board:false},
 C05:{floral:true,watch:true},
 C06:{cap:true,shades:true,ink:true,earbuds:true},
 C07:{shades:true,scarf:true,watch:true},
 D10:{helmet:true,shades:true,band:true},
 C09:{bracelets:true,earrings:true},
 A07:{glasses:true,belt:true},
 A13:{apron:false,cap:true,shades:true,print:true,keys:true},
 C02:{jacket:true,moustache:true},
 A01:{jacket:true,shades:false,earrings:true},
 C04:{cap:true,jacket:true,tools:true},
 B07:{beanie:true,print:true,delivery:true},
 H08:{headscarf:true,apron:true},
 G04:{hat:true,sweater:true},
 B10:{shades:true,flannel:true,necklace:true,earrings:true},
 D09:{necklace:true,scrunchie:true},
 D15:{cap:true,shades:true},
 H07:{glasses:true,pearls:true},
 G02:{overalls:true},
 A09:{glasses:true,earrings:true,embroidery:true,coat:true},
 C03:{glasses:true,patch:true},
 A08:{jacket:true,shirt:'white',tie:'wine'},
 G01:{jacket:true,shirt:'plaid',scarf:true},
 D01:{bib:true,watch:true},
 D14:{helmet:true,shades:true},
 A10:{hat:true,sash:true,rings:true,cardigan:true,shirt:'white',tie:'wine',cup:true},
 A12:{cap:true,board:true},
 H03:{vest:true,headscarf:true}
}
const bags={none:'Bez torby',...Object.fromEntries(bagCuts.map(c=>[c.id,c.label]))}
const palettes=['#412931','#1c191a','#85412f','#b27d4a','#d9c7aa','#455f51','#33456b','#872638']
export function outfit(id,patch={}){
 const data={}
 for(const [key,value] of Object.entries(models[id]??{})){
  const v=patch?.[key]
  const valid=typeof value==='boolean'?typeof v==='boolean':typeof v==='string'&&
   (Object.hasOwn(fields[key][1],v)||(id==='G01'&&key==='shirt'&&v==='plaid'))
  data[key]=valid?v:value
 }
 const next=patch?.bag===undefined&&id==='A02'?{cut:'crescent',hand:'left',size:.73,drop:.176,material:'spots',color:'#f8dbc1'}:
  patch?.bag===undefined&&id==='A01'?{cut:'satchel',hand:'left',size:.78,drop:.142,color:'#693b2c'}:patch?.bag===undefined&&id==='A10'?{cut:'satchel',hand:'left'}:patch?.bag
 data.bag=next===null||next?.cut==='none'||(!next&&id!=='A08')?null:bagRecipe(next)
 return data
}
export function readOutfit(id,query){
 try{return outfit(id,JSON.parse(query.get(id)))}catch{return outfit(id)}
}
export const appliedLayers=new WeakMap()
export function applyOutfit(a,value){
 const {bag,...layers}=value
 if(a.delivery)a.delivery.visible=layers.delivery!==false
 if(a.coat)a.coat.enabled=layers.coat&&bag?.hand!=='right'
 if(a.monogram)a.monogram.set(layers.embroidery)
 if(a.board)a.board.userData.enabled=layers.board
 if(a.rings)a.rings.visible=layers.rings
 if(a.cup)a.cup.userData.enabled=layers.cup&&bag?.hand!=='right'
 a.layers?.set(layers)
 appliedLayers.set(a,layers)
 if(JSON.stringify(a.bag?.settings??null)!==JSON.stringify(bag))a.bag=attachBag(a,bag)
}
function node(parent,tag,text,cls){
 const el=document.createElement(tag);parent.append(el)
 if(cls)el.className=cls
 if(text)el.textContent=text
 return el
}
export function wardrobePanel(parent,id,value,change,focusBag){
 parent.replaceChildren()
 const update=delta=>change(outfit(id,{...value,...delta}))
 const top=node(parent,'div',null,'rack-head')
 node(top,'h2','Warstwy')
 node(top,'button','Przywróć').onclick=()=>change(outfit(id))
 const row=(title,opts,active,apply,swatches)=>{
  const panel=node(parent,'div',null,'rack-choices')
  node(panel,'div',title,'rack-label')
  const box=node(panel,'div',null,'rack-picks')
  for(const [key,label] of Object.entries(opts)){
   const b=node(box,'button')
   if(swatches)node(b,'i').style.background=swatches[key]
   b.append(label);b.setAttribute('aria-pressed',String(key===active))
   b.onclick=()=>apply(key)
  }
 }
 for(const key in models[id]){
  if((key==='cup'||key==='coat')&&value.bag?.hand==='right')continue
  if(id==='A13'&&key==='keys'&&value.apron)continue
  const [label,choices]=id==='A02'&&key==='cup'?['Filiżanka i spodek w pozie',true]:id==='A13'&&key==='apron'?['Fartuch baristy',true]:id==='G04'&&key==='hat'?['Kapelusz',true]:fields[key]
  if(choices===true){
   const b=node(parent,'button',label,'rack-switch')
   b.setAttribute('role','switch');b.setAttribute('aria-checked',String(value[key]))
   node(b,'i');b.onclick=()=>update({[key]:!value[key]})
  }else{
   const opts=key==='shirt'&&id==='G01'?{plaid:'Krata',...shirts}:choices
   row(label,opts,value[key],v=>update({[key]:v}),key==='shirt'?shirtColors:null)
  }
 }
 const b=value.bag
 const heading=node(parent,'div',null,'rack-head accessory')
 node(heading,'h2','Torebka')
 if(b)node(heading,'button','Zbliżenie').onclick=focusBag
 const cut=node(parent,'select')
 cut.setAttribute('aria-label','Fason torebki')
 for(const [id,title] of Object.entries(bags))cut.add(new Option(title,id))
 cut.value=b?.cut||'none'
 cut.onchange=()=>update({bag:cut.value==='none'?null:bagRecipe({cut:cut.value,hand:b?.hand})})
 if(!b)return
 const patchBag=delta=>update({bag:{...b,...delta}})
 row('Materiał',bagMaterials,b.material,material=>patchBag({material}))
 const color=node(parent,'div',null,'rack-color')
 for(const [i,tint] of palettes.entries()){
  const button=node(color,'button')
  button.title=['Śliwka','Czerń','Rudy','Karmel','Len','Las','Granat','Wiśnia'][i]
  button.setAttribute('aria-label',button.title)
  button.style.setProperty('--swatch',tint)
  button.setAttribute('aria-pressed',String(tint===b.color))
  button.onclick=()=>patchBag({color:tint})
 }
 function slider(key,title,start,end,factor,unit){
  const label=node(parent,'label',title,'rack-range'),out=node(label,'output'),input=node(label,'input')
  input.type='range';input.min=start;input.max=end;input.value=Math.round(b[key]*factor)
  const show=()=>{out.value=input.value+unit}
  show()
  input.oninput=()=>{
   show()
   b[key]=+input.value/factor
   change(outfit(id,value),true)
  }

 }
 slider('size','Rozmiar',68,118,100,' %')
 slider('drop','Wysokość uchwytów',92,218,1000,' mm')
 row('Dłoń',{right:'Prawa',left:'Lewa'},b.hand,hand=>patchBag({hand}))
}

