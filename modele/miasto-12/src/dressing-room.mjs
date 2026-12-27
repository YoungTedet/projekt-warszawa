import {makeupLooks,beautyPalette,eyeLines,shadows} from './cosmetics.mjs'
import {placements,fabrics,outfits,legCuts,trybuna} from './collection.mjs'
import {drawPrint,prints} from './prints.mjs'
import {tops,bottoms} from './wardrobe/index.mjs'

const selected=(r,spec)=>Object.keys(spec).every(k=>r[k]===spec[k])
function suggestions(r,items,kind,palette){
 return '<div class="chips suggestions">'+items.map(({label,id,settings:s})=>{
  const colors=palette.map(k=>s[k])
  const active=selected(r,s)&&(id!=='trybuna'||r.source==='A03')
  const swatch=id==='clean'?'linear-gradient(135deg,#fff 47%,#bd827e 48% 52%,#fff 53%)':
   'linear-gradient(115deg,'+colors.map((c,i)=>c+' '+Math.round(100*i/colors.length)+'% '+Math.round(100*(i+1)/colors.length)+'%').join(',')+')'
  return '<button data-'+kind+'="'+id+'" class="'+(active?'active':'')+'" aria-pressed="'+active+'"><i style="background:'+swatch+'"></i>'+label+'</button>'
 }).join('')+'</div>'
}

export function paintOptions({section,chips,ranges,colors},r){
 const palette=(k,t)=>colors(k,t,beautyPalette[k])
 return section('Makijaż',suggestions(r,makeupLooks,'look',['lipColor','shadowColor','blushColor']))+
  section('Usta',palette('lipColor','Pomadka')+ranges('lipTint','gloss'))+
  section('Powieki',chips('shadowStyle',shadows)+palette('shadowColor','Cienie')+ranges('shadow'))+
  section('Kreska i rzęsy',chips('linerStyle',eyeLines)+palette('linerColor','Eyeliner')+ranges('liner','mascara'))+
  section('Policzki',palette('blushColor','Róż')+ranges('blush','highlight','contour'))+
  section('Cera',ranges('foundation','freckles'))
}

function gallery(r){
 const active=r.print==='original'&&r.top==='street'?'powisle':r.print
 return '<div class="motifs">'+prints.map(p=>'<button data-k="print" data-option="'+p.id+'" aria-pressed="'+(active===p.id)+'" class="'+(active===p.id?'active':'')+'"><canvas aria-hidden="true" width="144" height="144" style="background:'+r.topColor+'"></canvas>'+p.label+'</button>').join('')+'</div>'
}
export function drawMotifs(el){
 for(const canvas of el.querySelectorAll('.motifs canvas')){
  const ctx=canvas.getContext('2d')
  ctx.setTransform(.129,0,0,.129,6,6)
  drawPrint(ctx,canvas.parentElement.dataset.option)
 }
}
export function clothingOptions({section,chips,ranges,colors,select,row},r,ref,unlock){
 const track=r.source==='A03',editable=track||!ref
 const lucja=track||(!ref&&r.frame==='A03'&&r.base==='f')
 const tryOn=lucja?'<div class="tribune">'+suggestions(r,[trybuna],'outfit',['topColor','bottomColor'])+
   (track?'<button data-seat>Usiądź na trybunie</button>':'')+'</div>':''
 const description=ref?'<p class="explain">Pozostałe zestawy korzystają ze wspólnej sylwetki. Do oryginału wrócisz przez Cofnij.</p>':''
 const upper=!editable?'':(track?'':chips('top',tops))+
    ranges('fit','hem','sleeve','shoulderDrop')+(track?ranges('collarHeight','cuffGather','tension'):'')+
    select('fabric','Materiał',fabrics)+(r.fabric==='original'?'':ranges('weave'))+
    (track&&r.fabric!=='original'?select('crest','Haft',[{id:'adi',label:'adi · kremowy'},{id:'none',label:'Bez haftu'}]):'')
 const lower=!editable?'':(track?'':chips('bottom',bottoms))+
    (['bermuda','jorts'].includes(r.bottom)&&!track?'':select('legCut','Krój nogawki',legCuts))+
    ranges('legFit','legOpening','legHem')+select('trouserFabric','Materiał spodni',fabrics)+
    (r.trouserFabric==='original'?'':ranges('trouserWeave'))
 const designs=ref?'':section('Grafika',chips('print',[{id:'original',label:'Oryginalny wzór'},{id:'none',label:'Bez nadruku'}])+
   gallery(r)+(r.print!=='none'&&(r.print!=='original'||r.top==='street')?chips('printPlace',placements)+ranges('printSize'):''))
 const alternatives='<details class="capsule"'+(ref&&!track?' open':'')+'><summary>Inne zestawy · '+outfits.length+'</summary>'+
    description+suggestions(r,outfits,'outfit',['topColor','bottomColor'])+(ref?unlock:'')+'</details>'
 return tryOn+(track?'':alternatives)+
  section(track?'Bluza z lampasami':'Góra',upper+colors('topColor','Kolor góry'),editable?'<button data-seam="top">Przywróć krój</button>':'')+
  designs+section(track?'Jeansy z podwinięciem':'Dół',lower+colors('bottomColor','Kolor dołu'),editable?'<button data-seam="bottom">Przywróć krój</button>':'')+
  section('Obuwie',colors('shoes','Kolor butów'))+(track?alternatives:'')
}
export function syncSuggestions(el,r){
 for(const node of el.querySelectorAll('[data-look],[data-outfit]')){
  const {look,outfit}=node.dataset
  const on=outfit==='trybuna'?r.source==='A03'&&selected(r,trybuna.settings):selected(r,(look?makeupLooks:outfits).find(p=>p.id===(look||outfit)).settings)
  node.classList.toggle('active',on)
  node.setAttribute('aria-pressed',String(on))
 }
}

