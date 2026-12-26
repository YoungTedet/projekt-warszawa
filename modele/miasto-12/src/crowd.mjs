import {crowdBody} from './crowd-body.mjs'
import {cutTraits,layerFit,wardrobeRecipe,wardrobeItems,createCloset} from './closet.mjs'
import {createEngine} from './engine.mjs'

export {crowdBody}
const words=s=>s.split(' ')
const names={
 f:words('Anna Emilia Amelia Ewa Dorota Marcelina Pola Inga Paula Ada Lidia Monika Laura Julia Karolina Lena Katarzyna Olga Malwina Eliza Weronika Agata Klara Jagna Patrycja Milena Martyna Sara Nina Iwona Maja Joanna Róża Natalia Barbara Alicja Ania Daria Anita Wanda Agnieszka Sandra Magda Kamila'),
 m:words('Adam Paweł Jakub Wiktor Marcin Emil Igor Szymon Robert Piotr Dawid Mateusz Gabriel Cezary Michał Adrian Kacper Łukasz Jan Antoni Rafał Franciszek Przemek Michał Norbert Aleksander Artur Kamil Damian Filip Miłosz Maksymilian Sławek Daniel Michał Tobiasz Eryk Krzysztof Konrad Dariusz Leon Borys Maciej Marek'),
 sf:words('Danuta Zuzanna Irena Alicja Teresa Krystyna Celina Barbara Helena Jadwiga Ewa Lidia'),
 sm:words('Wiesław Jerzy Marek Andrzej Adam Tadeusz Bronisław Jan Stefan Roman Józef Wojciech')
}
// Each look groups compatible cuts. The palette has light and dark options,
// a single colour accent and leather. One prominent print per outfit.
const swatches=words('f3eadd/202e44/7c283d/644331 eadac8/353731/757e57/673d28 dfe8ed/262935/346a91/3f3028 f5efe0/373436/af502e/613b27 f0e6dd/35333c/31594b/502e23 e8e4de/212633/535888/453438 f4e7df/303c46/b3777d/432f28 e5d6be/37342b/246365/493329 f3ebdb/394751/93472b/6e4430')
const collection=new Map(wardrobeItems.map(p=>[p.id,p]))
const prints=new Set(words('A06-top A11-top A13-top B07-top B09-shirt B10-top B11-top C05-shirt D01-top D10-top D14-top G01-shirt G02-shirt G04-shirt H07-top H08-top H03-top basic-knit basic-nordic basic-overshirt basic-street G04-outer A01-outer'))
const patternedBottoms=new Set(['H07-bottom','B08-bottom'])
const narrowHem=new Set(['A07-top','A03-top','C07-top','basic-track'])
const wideLeg=new Set(['B09-bottom','D16-bottom','A12-bottom','B10-bottom','B07-bottom','basic-jorts'])
const shoes=words('A01-shoes A03-shoes B11-shoes B10-shoes A12-shoes C06-shoes D16-shoes')
const leather=words('H07-shoes H08-shoes H03-shoes A10-shoes G01-shoes G04-shoes B09-shoes')
const coats=words('G01-outer C02-outer A01-outer A10-outer')
const activities={
 klasyka:'Klasyka',miasto:'Na miasto',biuro:'Do biura',weekend:'Po godzinach',trening:'Trening',
 lato:'Letni spacer',pracownia:'Do pracy',ulica:'Streetwear',warstwy:'Warstwy'
}
function selectLook(a,pick){
 const late=a.age>=.60,young=a.age<.20,f=a.base==='f'
 const options=late?'klasyka klasyka klasyka miasto weekend trening':
  young?'miasto biuro ulica ulica warstwy weekend trening pracownia lato':
  'miasto miasto biuro biuro weekend pracownia warstwy trening klasyka miasto weekend'
 const style=pick(words(options))
 const optionsFor=(m,w)=>words(f?w:m)
 const neutral=optionsFor('G01-bottom C05-bottom G04-bottom basic-chino basic-denim',
  late?'G01-bottom A06-bottom basic-chino H03-bottom H08-bottom basic-denim':
   'G01-bottom A06-bottom basic-chino A01-bottom C02-bottom basic-denim')
 const classic=optionsFor('G01-shirt G04-shirt C04-top D16-top D15-shirt basic-nordic',late?'H07-top H03-top H08-top A01-top basic-nordic basic-knit':'A10-shirt A01-top C02-top A07-top basic-knit')
 const city=optionsFor('C02-top C04-top D16-top C03-shirt D15-shirt B09-shirt','A01-top A10-shirt A07-top C02-top A06-top A03-top')
 const denim=words('A01-bottom basic-chino C02-bottom basic-denim G01-bottom G04-bottom')
 const sport=words('D01-shoes C06-shoes C07-shoes A03-shoes')
 const poplin=optionsFor('D15-shirt C03-shirt C04-top G04-shirt','C03-shirt D15-shirt A01-top C02-top')
 switch(style){
  case 'klasyka':return [style,classic,neutral,leather,words('G01-outer A10-outer H03-outer')]
  case 'biuro':return [style,poplin,neutral,leather,words('G01-outer A10-outer C02-outer')]
  case 'trening':return [style,late?words('C07-top A03-top D16-top basic-track'):optionsFor('C06-top C07-top C02-top basic-track basic-tee','D01-top C07-top A03-top basic-track basic-tee'),late?['basic-jogger']:optionsFor('D15-bottom basic-bermuda basic-jogger','C07-bottom D01-bottom basic-bermuda basic-jogger'),sport,[]]
  case 'pracownia':return [style,words('B09-shirt C04-top G01-shirt C02-top A01-top'),words('C03-bottom G02-bottom C04-bottom basic-cargo basic-denim'),words('C04-shoes G02-shoes C03-shoes'),words('G01-outer C04-outer')]
  case 'lato':return [style,optionsFor('C05-shirt C06-top A11-top B08-top A01-top','B04-top B03-top C05-shirt A01-top C09-top'),words('B03-bottom B04-bottom D15-bottom D14-bottom basic-jorts'),words('B04-shoes B08-shoes A03-shoes D16-shoes'),[]]
  case 'ulica':return [style,words('A11-top A12-top A13-top B07-top B10-top B11-top basic-street basic-varsity basic-tee'),words('A12-bottom D16-bottom B08-bottom A01-bottom basic-cargo basic-jorts'),shoes,[]]
  case 'warstwy':return [style,words('A01-top C02-top B08-top basic-tee'),denim,shoes,words('B09-shirt C03-shirt D15-shirt G01-shirt G04-shirt A01-outer C02-outer')]
  case 'weekend':return [style,late?classic:city,late?neutral:denim,late?leather:shoes,late?['G01-outer','A10-outer']:coats]
  default:return [style,late?classic:city,neutral,late?leather:[...shoes,...leather],coats]
 }
}

// A different variant changes only clothes. The stream is independent of
// the body generator and does not rely on the current render order or LOD.
export function crowdOutfit(body,variant=0){
 let state=(body.seed^Math.imul(variant+1,0x93d765dd))>>>0
 const rnd=()=>{
  state=(state+0x9e3779b9)>>>0
  let x=state
  x=Math.imul(x^(x>>>16),0x21f0aaad)
  x=Math.imul(x^(x>>>15),0x735a2d97)
  return ((x^(x>>>15))>>>0)/4294967296
 }
 const pick=a=>a[Math.floor(rnd()*a.length)]
 const [style,tops,bottoms,footwear,jackets]=selectLook(body,pick)
 const [pale,dark,accent,hide]=pick(swatches).split('/').map(k=>'#'+k)
 const late=body.age>=.60,formal=style==='biuro',sport=style==='trening'
 const top=pick(tops),cut=cutTraits(top)
 // Long wide legs exaggerate a cinched waist. Keep one patterned item,
 // pair dress shoes with formal looks and reserve technical shoes for sport.
 const options=bottoms.filter(id=>!(narrowHem.has(top)&&wideLeg.has(id))&&
  !(prints.has(top)&&patternedBottoms.has(id))&&
  !(body.base==='m'&&id==='B04-bottom'))
 const bottom=pick(options),shoe=pick(footwear.filter(id=>body.base==='f'||!['H08-shoes','H07-shoes','H03-shoes','A10-shoes'].includes(id)))
 const printed=prints.has(top)||patternedBottoms.has(bottom),relaxed=pick([0,0,.5])
 const size=cut.bulk===4||top==='D16-top'?-.5:late||cut.bulk>=3||cut.cut==='strap'||cut.cut==='shirt'||jackets.length?0:relaxed
 const outfit={
  top:{id:top,size,color:prints.has(top)?undefined:formal?pale:pick([pale,accent,accent,dark])},
  bottom:{id:bottom,color:pick([dark,dark,undefined,'#696457']),size:wideLeg.has(bottom)||['A01-bottom','C04-bottom','G02-bottom'].includes(bottom)?-.5:0},
  shoes:{id:shoe,color:leather.includes(shoe)?pick([hide,dark]):pick([undefined,pale,dark])},
  socks:collection.get(shoe).includesFeet?null:{id:pick(words('A03-socks D16-socks A01-socks')),color:sport?pale:dark}
 }
 if(outfit.top.color&&outfit.top.color===outfit.bottom.color)outfit.top.color=pale
 if(top==='B03-top')outfit.top.color=dark
 if(body.base==='f'&&bottom==='C04-bottom'&&top==='C04-top')outfit.bottom.size=-1
 const choices=jackets.filter(id=>!(late&&['C04-outer','C02-outer'].includes(id))&&
  !(body.base==='m'&&['A10-outer','H03-outer'].includes(id))&&!(body.base==='f'&&body.shoulders>.35&&cut.bulk>=2)&&
  cut.bulk<=1&&cut.sleeve<=cutTraits(id).sleeve&&
  !(id==='G01-outer'&&top==='A01-top')&&!(id==='D15-shirt'&&top==='basic-tee')&&
  !(id==='A01-outer'&&cut.sleeve>1)).filter(id=>!printed||!prints.has(id)).filter(id=>layerFit(outfit.top,{id,size}).compatible)
 if(choices.length&&(style==='warstwy'||rnd()<(formal?.46:.31))){
  const id=pick(choices)
  const closed=collection.get(id).closure?(style==='warstwy'?pick([[],[],[1]]):pick([[],[3,4,5,6],undefined])):undefined
  // A closed zip is graded from the hem. A single high button
  // on a layered look only applies to shirts.
  const buttons=style==='warstwy'&&collection.get(id).closure==='zip'?[4,5,6]:closed
  const tailored=['A01-outer','C02-outer'].includes(id)||body.base==='f'&&['A10-outer','C03-shirt','G01-outer'].includes(id)
  if(tailored)outfit.top.size=-.5
  outfit.outer={id,size:tailored?-.5:size,color:prints.has(id)?undefined:outfit.top.color===accent?dark:accent,closed:buttons}
 }else if(cut.cut==='shirt'&&collection.get(top).closure){
  const relaxed=rnd()<.41
  if(top==='D15-shirt')outfit.top.closed=[2,3,4,5,6]
  else if(relaxed&&!formal&&top!=='A10-shirt')outfit.top.closed=[2,3,4,5,6]
 }
 if(!sport&&rnd()<(late?.6:.18)){
  const frames=late||formal?words('A07-glasses C03-glasses G01-glasses'):words('A07-glasses C03-glasses A01-glasses G01-glasses H07-glasses')
  outfit.glasses={id:pick(frames),size:-.5}
 }
 if(!outfit.outer&&cut.sleeve<2&&!late&&rnd()<.32)outfit.wrist=sport?'D01-wrist':pick(words('B03-wrist C05-wrist C07-wrist'))
 if(body.base==='f'&&!sport&&rnd()<.22)outfit.earrings=pick(words('A01-earrings A07-earrings A08-earrings B04-earrings'))
 return {style,text:activities[style],outfit:wardrobeRecipe(outfit)}
}

export function crowdProfile(index,variant=0){
 const body=crowdBody(index),id='M'+String(index+1).padStart(3,'0')
 const list=names[(body.age>=.6?'s':'')+body.base]
 const name=list[(Math.floor(index/2)*13+index%2*9)%list.length]
 return {id,name,body,...crowdOutfit(body,variant)}
}
export function generateResidents(count=200){
 if(!Number.isSafeInteger(count)||count<0)throw RangeError('Nieprawidłowa liczba mieszkańców')
 return Array.from({length:count},(_,i)=>crowdProfile(i))
}
export function createPopulation(options={}){
 const engine=createEngine(options),closet=createCloset(options)
 return {closet,
  async create(profile,{detail=0,changes={},signal}={}){
   const actor=await engine.create({...profile.body,source:'',frame:'base',top:'tee',bottom:'denim'},{detail,signal,separates:true})
   actor.catalogOutfit=profile.outfit
   try{
    if(!await closet.dress(actor,changes,{signal}))throw new DOMException('Anulowano','AbortError')
    actor.sample(0,'pose')
    return actor
   }catch(error){actor.dispose();throw error}
  },
  dispose(){closet.dispose();engine.dispose()}
 }
}

