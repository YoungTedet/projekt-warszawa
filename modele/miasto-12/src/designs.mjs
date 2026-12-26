import {preview as castA02} from './projekty/A02/preview.mjs'
import {createLayers as layersA02} from './projekty/A02/layers.mjs'
import {preview as castB08} from './projekty/B08/preview.mjs'
import {createLayers as layersB08} from './projekty/B08/layers.mjs'
import {preview as castB09} from './projekty/B09/preview.mjs'
import {createLayers as layersB09} from './projekty/B09/layers.mjs'
import {preview as castA06} from './projekty/A06/preview.mjs'
import {createLayers as layersA06} from './projekty/A06/layers.mjs'
import {preview as castA11} from './projekty/A11/preview.mjs'
import {createLayers as layersA11} from './projekty/A11/layers.mjs'
import {preview as castB11} from './projekty/B11/preview.mjs'
import {createLayers as layersB11} from './projekty/B11/layers.mjs'
import {preview as castB03} from './projekty/B03/preview.mjs'
import {createLayers as layersB03} from './projekty/B03/layers.mjs'
import {preview as castB04} from './projekty/B04/preview.mjs'
import {createLayers as layersB04} from './projekty/B04/layers.mjs'
import {preview as castC05} from './projekty/C05/preview.mjs'
import {createLayers as layersC05} from './projekty/C05/layers.mjs'
import {preview as castC06} from './projekty/C06/preview.mjs'
import {createLayers as layersC06} from './projekty/C06/layers.mjs'
import {preview as castC07} from './projekty/C07/preview.mjs'
import {createLayers as layersC07} from './projekty/C07/layers.mjs'
import {preview as castD10} from './projekty/D10/preview.mjs'
import {createLayers as layersD10} from './projekty/D10/layers.mjs'
import {preview as castC09} from './projekty/C09/preview.mjs'
import {createLayers as layersC09} from './projekty/C09/layers.mjs'
import {mountCeramics} from './ceramics.mjs'
import {withApron} from './waist-apron.mjs'
import {preview as marta} from './projekty/A07/preview.mjs'
import {createLayers as denimShirtLayers} from './projekty/A07/layers.mjs'
import {preview as jonasz} from './projekty/A13/preview.mjs'
import {createLayers as dinerLayers} from './projekty/A13/layers.mjs'
import {preview as dominik} from './projekty/C02/preview.mjs'
import {createLayers as leatherLayers} from './projekty/C02/layers.mjs'
import {preview as witek} from './projekty/B07/preview.mjs'
import {createLayers as courierLayers} from './projekty/B07/layers.mjs'
import {finishPonytail} from './projekty/A01/hair.mjs'
import {preview as iga} from './projekty/A01/preview.mjs'
import {createLayers as plaidLayers} from './projekty/A01/layers.mjs'
import {preview as tomasz} from './projekty/C04/preview.mjs'
import {createLayers as utilityLayers} from './projekty/C04/layers.mjs'
import {preview as janina} from './projekty/H08/preview.mjs'
import {preview as roch} from './projekty/G04/preview.mjs'
import {preview as marysia} from './projekty/B10/preview.mjs'
import {createLayers as apronLayers} from './projekty/H08/layers.mjs'
import {createLayers as jacquardLayers} from './projekty/G04/layers.mjs'
import {createLayers as concertLayers} from './projekty/B10/layers.mjs'
import {preview as pola} from './projekty/D09/preview.mjs'
import {preview as kaj} from './projekty/D15/preview.mjs'
import {createLayers as roadLayers} from './projekty/D09/layers.mjs'
import {createLayers as gravelLayers} from './projekty/D15/layers.mjs'
import {finishStefania,finishZenon} from './neighbours.mjs'
import {preview as stefania,settings as dots} from './projekty/H07/preview.mjs'
import {preview as zenon,settings as flannel} from './projekty/G02/preview.mjs'
import {createLayers as dressLayers} from './projekty/H07/layers.mjs'
import {createLayers as workLayers} from './projekty/G02/layers.mjs'
import {mountDelivery} from './delivery.mjs'
import {refitSoles} from './body.mjs'
import {streetShoes} from './street-shoes.mjs'
import {preview as olga,settings as london} from './projekty/A10/preview.mjs'
import {preview as grzesiek} from './projekty/A12/preview.mjs'
import {createLayers as knitLayers} from './projekty/A10/layers.mjs'
import {createLayers as skateLayers} from './projekty/A12/layers.mjs'
import {deckMap} from './projekty/A12/print.mjs'
import {mountBoard} from './skateboard.mjs'
import {preview as ada} from './projekty/A09/preview.mjs'
import {preview as kamil,settings as denim} from './projekty/C03/preview.mjs'
import {createLayers as cityDenim} from './projekty/C03/layers.mjs'
import {createLayers as cropped} from './projekty/A09/layers.mjs'
import {mountPrint} from './projekty/A09/print.mjs'
import {mountCoat} from './carried-coat.mjs'
import {tallBoots} from './boots.mjs'
import {addRings} from './rings.mjs'
import {mountCup} from './coffee.mjs'
import {outfit} from './wardrobe-panel.mjs'
import {preview as tamara,settings as city} from './projekty/A08/preview.mjs'
import {preview as sara,settings as track} from './projekty/D01/preview.mjs'
import {preview as edmund,settings as park} from './projekty/G01/preview.mjs'
import {athlete} from './projekty/D01/athlete.mjs'
import {ageZenon} from './projekty/G02/age.mjs'
import {ageEdmund} from './projekty/G01/age.mjs'
import {createLayers as trackLayers} from './projekty/D01/layers.mjs'
import {createLayers as parkLayers} from './projekty/G01/layers.mjs'
import {createLayers as cityLayers} from './projekty/A08/layers.mjs'
import {preview as halina} from './projekty/H03/preview.mjs'
import {createLayers as folkLayers} from './projekty/H03/layers.mjs'
import {preview as rysiek} from './projekty/D14/preview.mjs'
import {createLayers as bikeLayers} from './projekty/D14/layers.mjs'
import {flipflops} from './flipflops.mjs'
import {footwear} from './footwear.mjs'
import {trailShoes} from './trail-shoes.mjs'
import {mountBicycle} from './bicycle.mjs'
import {attachBag} from './bags.mjs'
import {makeLook} from './looks.mjs'
import {stripes} from './projekty/A08/stripes.mjs'
import {tailoredChecks} from './checked-twill.mjs'

// Art direction for these trials is kept out of the three released presets.
Object.assign(dots,{
 jaw:.11,cheeks:.43,width:.19,length:.14,chin:.06,eyes:-.13,
 lipTint:.87,lipColor:'#bd2543',corners:-.09,lids:-.21
})
Object.assign(flannel,{
 width:.055,shoulders:-.33,eyes:-.17,lids:.21,cheeks:-.36,iris:'#574b36',
 noseWidth:.22,chinDepth:-.05,brows:-.32,corners:.35,stubble:.125
})
Object.assign(denim,{
 build:.09,shoulders:.16,arms:.03,chest:-.09,upperMuscle:.12,definition:.22,fitness:.24,
 jaw:.44,chin:.2,cheeks:-.18,eyes:-.1,tilt:.11,brows:-.36,lids:.42
})
Object.assign(london,{
 build:-.24,waist:-.32,shoulders:-.14,arms:-.12,jaw:-.59,chin:.1,cheeks:.25,width:-.34,length:.24,
 eyes:-.08,brows:-.10,browWeight:.12,browColor:'#452419',browArch:.17,tilt:.24,iris:'#704225',lids:-.14,
 lipTint:.51,lipColor:'#a5473d',gloss:.29,lips:.32,mouth:.22,noseTip:-.24,skin:'#f3d9c0',
 blush:.23,liner:.56,linerStyle:'kitten',mascara:.48,contour:.32,shadow:.17,shadowColor:'#784031',earrings:'hoop'
})
Object.assign(city,{
 height:174,build:-.47,waist:-.68,belly:-.21,hips:-.18,legs:.48,feet:-.23,
 chest:-.28,bust:-.3,shoulders:-.24,arms:-.22,thighs:-.18,bodyFat:-.36,
 width:-.31,jaw:-.46,chin:.27,chinDepth:.12,cheeks:.25,length:.28,
 eyes:-.14,irisSize:.04,lids:-.15,tilt:.4,spacing:.09,iris:'#714832',
 nose:-.15,noseWidth:-.24,noseTip:-.24,bridge:.24,stylize:.37,skin:'#f9e1d1',
 brow:'wing',brows:-.21,browArch:-.22,browWeight:.14,browColor:'#533427',
 mouth:.23,lips:.46,corners:-.21,lipTint:.62,lipColor:'#a13c49',gloss:.29,
 contour:.36,blush:.23,shadow:.18,liner:.56,linerStyle:'kitten',mascara:.5,earrings:'hoop'
})
Object.assign(track,{
 style:'pony',hairColor:'#7c4328',hairLength:.35,volume:.12,
 width:.26,jaw:.23,length:-.25,chin:-.17,cheeks:.54,spacing:.1,tilt:.13,
 iris:'#718879',irisSize:.12,lids:-.07,mouth:.3,lips:.19,corners:.21,
 nose:-.24,noseWidth:.25,noseTip:.19,bridge:-.25,brow:'low',browWeight:-.23,
 blush:.25,freckles:.61,lipTint:.23,lipColor:'#c76e63'
})
Object.assign(park,{
 build:-.28,shoulders:-.52,arms:-.36,chest:-.22,waist:.05,belly:.18,bodyFat:-.08,topColor:'#c7b7b0',
 jaw:.26,width:.3,age:.83,nose:.49,bridge:.29,noseWidth:.47,noseTip:-.18,
 cheeks:.38,chin:.18,brows:.15,lids:-.24,mouth:.23,iris:'#67614f'
})
export const designs=[
 {id:'A08',make:tamara,key:'f-probaah',name:'Tamara',text:'Oliwkowa krata i lampasy',mood:'curious',strength:.34},
 {id:'D01',make:sara,key:'f-probabi',name:'Sara',text:'Bieg uliczny · 4473',mood:'happy',strength:.86},
 {id:'G01',make:edmund,key:'m-probaca',name:'Edmund',text:'Rdzawa kurtka i wełniany szal',mood:'happy',strength:.21},
 {id:'D14',make:rysiek,key:'m-probadn',bike:'m-mtb',name:'Rysiek',text:'Szlak MTB · Dętka',mood:'happy',strength:.74},
 {id:'H03',make:halina,key:'f-probahc',name:'Halina',text:'Dzianina i plisy',mood:'happy',strength:.25},
 {id:'A10',make:olga,key:'f-probaj',name:'Olga',text:'Cytrynowa dzianina',mood:'curious',strength:.26},
 {id:'A12',make:grzesiek,key:'m-probal',name:'Grzesiek',text:'Trzepak Crew',mood:'natural',strength:.41},
 {id:'A09',make:ada,key:'f-probaai',name:'Ada',text:'Czekolada i piaskowy denim',mood:'curious',strength:.17},
 {id:'C03',make:kamil,key:'m-probacc',name:'Kamil',text:'Denim i oliwkowe bojówki',mood:'natural',strength:.27},
 {id:'H07',make:stefania,key:'f-probahg',name:'Stefania',text:'Granat w groszki i perły',mood:'natural',strength:.56},
 {id:'G02',make:zenon,key:'m-probagb',name:'Zenon',text:'Flanela i ogrodniczki',mood:'happy',strength:.42},
 {id:'D09',make:pola,key:'f-probadi',bike:'f-probadi-bike',name:'Pola',text:'Szosa · biel i grafit',mood:'happy',strength:.8},
 {id:'D15',make:kaj,key:'m-probado',bike:'m-probado-bike',name:'Kaj',text:'Gravel · na szlaku',mood:'happy',strength:.62},
 {id:'H08',make:janina,key:'f-probahh',name:'Janina',text:'Fartuch i kwiecista bluzka',mood:'happy',strength:.31},
 {id:'G04',make:roch,key:'m-probagd',name:'Roch',text:'Wełniany żakard i krata',mood:'focused',strength:.68},
 {id:'B10',make:marysia,key:'f-probabj',name:'Marysia',text:'Koszulka koncertowa i flanela',mood:'curious',strength:.21},
 {id:'A01',make:iga,key:'f-probaaa',name:'Iga',text:'Brązowa krata i jasny denim',mood:'happy',strength:.24},
 {id:'C04',make:tomasz,key:'m-probacd',name:'Tomasz',text:'Serwis · pas narzędziowy',mood:'happy',strength:.48},
 {id:'B07',make:witek,key:'m-probabh',bike:'m-probabh-bike',name:'Witek',text:'Kurier · Miejski Sport',mood:'happy',strength:.68},
 {id:'A07',make:marta,key:'f-probaag',name:'Marta',text:'Błękit i sprany denim',mood:'happy',strength:.18},
 {id:'A13',make:jonasz,key:'m-probaam',name:'Jonasz',text:'KĘS · koszulka z lamówką',mood:'natural',strength:.27},
 {id:'C02',make:dominik,key:'m-probacb',name:'Dominik',text:'Skóra i szary prążek',mood:'happy',strength:.72},
 {id:'A06',make:castA06,key:'f-probaaf',name:'Hanna',text:'Kolorowe romby i granat',mood:'happy',strength:0.33},
 {id:'A11',make:castA11,key:'m-probaak',name:'Irek',text:'Granat i sprany denim',mood:'natural',strength:0.28},
 {id:'B11',make:castB11,key:'m-probabk',name:'Kajtek',text:'Krzywo · czerwień',mood:'focused',strength:0.36},
 {id:'B03',make:castB03,key:'f-probabc',name:'Ulka',text:'Grafit · skatepark',mood:'happy',strength:0.44},
 {id:'B04',make:castB04,key:'f-probabd',name:'Ola',text:'Czerwone szorty z lamówką',mood:'natural',strength:0.18},
 {id:'C05',make:castC05,key:'m-probace',name:'Staszek',text:'Koszula w kwiaty',mood:'happy',strength:.89},
 {id:'C06',make:castC06,key:'m-probacf',name:'Maks',text:'Trening nad Wisłą',mood:'natural',strength:.4},
 {id:'C07',make:castC07,key:'f-probacg',name:'Zofia',text:'Rozgrzewka · krem i czerń',mood:'happy',strength:.76},
 {id:'D10',make:castD10,key:'f-probadj',bike:'f-probadj-bike',name:'Ala',text:'Szosa · mokka',mood:'happy',strength:0.35},
 {id:'C09',make:castC09,key:'f-probaci',name:'Majka',text:'Antracyt i czerwień',mood:'curious',strength:0.31},
 {id:'A02',make:castA02,key:'f-probaab',name:'Kinga',text:'Kakao · dwie warstwy',mood:'happy',strength:0.26},
 {id:'B08',make:castB08,key:'m-probabp',name:'Paweł',text:'Czerń i moro',mood:'focused',strength:0.29},
 {id:'B09',make:castB09,key:'m-probabi',name:'Oskar',text:'Ruda flanela',mood:'natural',strength:0.34}
]
export async function design(c,load,detail=0){
 let ride
 const a=await c.make(async name=>{
  const data=await load(name)
  if(c.bike)ride=data
  return data
 },detail)
 try{
 if(c.id==='A01')finishPonytail(a)
 if(c.id==='A08'){tailoredChecks(a);stripes(a)}
 if(c.id==='D01')athlete(a)
 if(c.id==='B04'||c.id==='B08'){
  flipflops(a,c.id==='B04'?{strap:0xf5ebd6,edge:0xf3b548,sole:0x493127,nails:0xd6745f}:{scale:1.115,strap:0x141418,edge:0x555351,sole:0x252327,nails:0xbb8b75})
  refitSoles(a)
 }else await footwear(a)
 if(['A02','B09','A10','A12','B10','A01','C04','B07','A07','A13','C02','A06','A11','B11','B03','C05','C06','C07','C09'].includes(c.id))await streetShoes(a)
 if(['A12','B03','A11','B04'].includes(c.id)){mountBoard(a,deckMap(detail));a.board.userData.enabled=outfit(c.id).board}
 if(c.id==='A02')mountCeramics(a)
 if(c.id==='A10'){mountCup(a);addRings(a)}
 if(!c.bike)a.attachments.add(makeLook(a))
 if(c.id==='A09'){
  tallBoots(a);mountCoat(a)
  a.monogram=mountPrint(a)
  a.attachments.add({reset(){},update(){},dispose(){a.monogram.dispose()}})
 }
 if(c.id==='G01')ageEdmund(a)
 if(c.id==='G02'){finishZenon(a);ageZenon(a)}
 if(c.id==='H07')finishStefania(a)
 if(c.bike){
  if(c.id!=='B07')trailShoes(a)
  else a.delivery=mountDelivery(a)
  if(c.id==='D10')refitSoles(a)
  await mountBicycle(a,await load(c.bike+'.glb'),ride)
  a.attachments.add(makeLook(a))
 }
 let layers=({A02:layersA02,B08:layersB08,B09:layersB09,A06:layersA06,A11:layersA11,B11:layersB11,B03:layersB03,B04:layersB04,C05:layersC05,C06:layersC06,C07:layersC07,D10:layersD10,C09:layersC09,A07:denimShirtLayers,A13:dinerLayers,C02:leatherLayers,B07:courierLayers,A01:plaidLayers,C04:utilityLayers,H08:apronLayers,G04:jacquardLayers,B10:concertLayers,D09:roadLayers,D15:gravelLayers,H07:dressLayers,G02:workLayers,A09:cropped,C03:cityDenim,A10:knitLayers,A12:skateLayers,A08:cityLayers,G01:parkLayers,D01:trackLayers,D14:bikeLayers,H03:folkLayers})[c.id](a)
 if(c.id==='A13')layers=withApron(a,layers)
 if(layers){
  a.layers=layers
  const release=a.dispose
  a.dispose=()=>{layers.dispose();release()}
 }
 a.bag=attachBag(a,outfit(c.id).bag)
 const sample=a.sample
 a.sample=(t,mode,mood=c.mood,strength=c.strength,gaze)=>sample(t,mode,mood,strength,gaze??(mode==='pose'?({A02:{x:5.1,y:.3},B08:{x:2,y:.6},B09:{x:-2,y:1.3},B04:{x:-6.2,y:.8},A06:{x:4,y:1.8},A07:{x:4,y:-3},A13:{x:-3,y:-1},C02:{x:-2,y:0},A01:{x:-5,y:-1.6},C04:{x:4,y:-3.3},G04:{x:-1,y:-7.9},H08:{x:1.9,y:-3.5},A10:{x:-7,y:-2},G02:{x:.5,y:-1.6},H07:{x:4,y:-4}})[c.id]:undefined))
 return a
 }catch(e){a.dispose();throw e}
}

// The public viewer and the offline checks use the same path selection.
export function loadDesign(c,read,level=0){
 const model='rigs/'+c.key+(level?'-low':'')+'.glb'
 return design(c,name=>read(c.bike&&name===c.bike+'.glb'?'rigs/'+name:model),level)
}

