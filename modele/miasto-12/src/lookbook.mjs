// The ids also define the cells of the preview atlas. Keep old saved ids stable.
export const trends='butterfly curtains frenchbob mullet italian fade curve slick bixie hightop beveled taper micro skater wolf mod flip ivy blowout french shag crew pixie twists hollywood twist angled glass curls messy chignon'.split(' ')
const priority=new Map(trends.map((id,i)=>[id,i]))
const mid=c=>c.group==='long'&&(c.bob||['shag','flip','wolf','curlshag'].includes(c.id))
const groups=[
 ['all','Wszystkie',()=>true],
 ['new','Na czasie',c=>priority.has(c.id)],
 ['short','Krótkie',c=>c.group==='short'||c.id==='bixie'],
 ['mid','Do ramion',mid],
 ['long','Długie',c=>c.group==='long'&&!mid(c)],
 ['up','Upięcia',c=>c.group==='up'],
 ['texture','Loki i sploty',c=>/^(braid|plaits|crown|boxer|curls|curlshag|puffs|bantu|twists|afro|locs|hightop|mermaid|bubble)$/.test(c.id)]
]
const aliases={taper:'taper fade',twists:'twisty',angled:'asymetryczny bob',micro:'micro bob',beveled:'beveled lob bob',frenchbob:'francuski bob',curtains:'curtains heartthrob',ballerina:'upięcie',chignon:'chignon',crown:'korona',puffs:'afro',hime:'jellyfish',messy:'messy bun',bixie:'pixie',curve:'curve bangs',afro:'afro',flip:'lob',twist:'twist',ivy:'zaczes'}
const fold=s=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export const bookOrder=styles=>styles.filter(c=>c.group).sort((a,b)=>(priority.get(a.id)??100)-(priority.get(b.id)??100))
export function createBook(styles,choose){
 const list=bookOrder(styles)
 const dialog=document.createElement('dialog')
 dialog.className='book'
 dialog.setAttribute('aria-labelledby','book-title')
 dialog.innerHTML='<div class="book-top"><h1 id="book-title">Katalog fryzur</h1><span class="book-count" aria-live="polite"></span>'+
 '<input type="search" aria-label="Szukaj fryzury" placeholder="Szukaj fryzury…"><button class="book-x" aria-label="Zamknij katalog" autofocus>×</button></div>'+
 '<div class="book-filters" role="group" aria-label="Filtry fryzur"></div><div class="book-grid"></div>'
 document.body.append(dialog)
 const search=dialog.querySelector('input'),grid=dialog.querySelector('.book-grid')
 const filters=dialog.querySelector('.book-filters'),count=dialog.querySelector('.book-count')
 const empty=document.createElement('p')
 empty.textContent='Brak fryzur. Spróbuj innej nazwy lub zmień filtr.'
 const buttons=list.map((cut,i)=>{
  const button=document.createElement('button')
  button.type='button'
  const img=document.createElement('span'),name=document.createElement('span')
  img.className='book-img'
  img.style.backgroundPosition=(i%6*20)+'% '+(Math.floor(i/6)*100/9)+'%'
  const number=document.createElement('small')
  number.textContent=String(i+1).padStart(2,'0')
  number.setAttribute('aria-hidden','true')
  name.append(number,cut.label)
  button.append(img,name)
  button.onclick=()=>{dialog.close();choose(cut.id)}
  return {button,cut,terms:fold([number.textContent,cut.label,cut.id,aliases[cut.id]||''].join(' '))}
 })
 function show(index){
  const words=fold(search.value.trim()).split(/\s+/)
  const entries=buttons.filter(b=>groups[index][2](b.cut)&&words.every(w=>b.terms.includes(w)))
  count.textContent=entries.length+' / '+list.length
  Array.from(filters.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
  grid.replaceChildren(...(entries.length?entries.map(e=>e.button):[empty]))
  grid.scrollTop=0
 }
 let active=0
 groups.forEach(([,label],i)=>{
  const b=document.createElement('button')
  b.textContent=label;b.onclick=()=>show(active=i);filters.append(b)
 })
 search.oninput=()=>show(active)
 dialog.querySelector('.book-x').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
 })
 return style=>{
  for(const {button,cut} of buttons)button.setAttribute('aria-pressed',String(style===cut.id))
  show(active)
  dialog.showModal()
  grid.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
}
