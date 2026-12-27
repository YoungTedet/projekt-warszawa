// Jedna para butów lub skarpet to jeden element. Guziki, kieszenie,
// przeszycia i pozostałe wykończenia należą do właściwej części stroju.
export const items=[
 {id:'g01-jacket',label:'Rdzawa kurtka z jasnym kołnierzem',slot:'top',settings:{topColor:'#cbacaa'}},
 {id:'g01-trousers',label:'Brunatne spodnie z prostą nogawką',slot:'bottom',settings:{bottomColor:'#eeeff5'}},
 {id:'g01-shoes',label:'Brązowe sznurowane półbuty',slot:'shoes',settings:{shoes:'#ffffff'}},
 {id:'g01-socks',label:'Grafitowe skarpety',slot:'accessory'},
 {id:'g01-scarf',label:'Długi szary szal z frędzlami',slot:'accessory'},
 {id:'g01-glasses',label:'Okrągłe okulary w ciemnych oprawkach',slot:'accessory'},
 {id:'g01-curls',label:'Siwe loki',slot:'hair',settings:{style:'source',hairColor:'#ada79e'}},
 {id:'g01-moustache',label:'Gęste siwe wąsy',slot:'hair'},
 {id:'g01-underlayer',label:'Ciemna koszulka w rozpięciu kurtki',slot:'graphic',parent:'g01-jacket'},
 {id:'g01-knit',label:'Prążkowany splot szala',slot:'graphic',parent:'g01-scarf'}
]

export function partOf(mesh){
 if(!mesh?.isMesh)return null
 // „Zarost” to wspólny materiał loków i wąsów. Podobnie mosiądz
 // występuje w guzikach kurtki oraz w mostku i zawiasach okularów.
 switch(mesh.name){
  case 'Twarz_i_nakrycie_2':return 'g01-curls'
  case 'Twarz_i_nakrycie_3':return 'g01-moustache'
  case 'Edmund_Mostek':return 'g01-glasses'
 }
 switch(mesh.material?.name){
  case 'Góra • jacket':case '633425':case '884833':case '723c2a':
  case 'bc935d':case 'bd6446':case '7a402d':return 'g01-jacket'
  case 'Dół • regular':case 'Szew boczny':case 'Stębnówka':case '2a2724':return 'g01-trousers'
  case 'Buty':case 'Guma':case 'Podeszwa':case 'Wypustka':case 'Okucia':case 'Sznurówki':return 'g01-shoes'
  case '201e23':return 'g01-socks'
  case 'Szal • dzianina':case '636870':return 'g01-scarf'
  case '3d2521':case 'adacaa':return 'g01-glasses'
  case 'Włosy':return 'g01-curls'
  default:return null
 }
}

// W LOD0 jeden obiekt mosiężny zawiera też zapięcie kurtki. Wydziel
// trójkąty oprawek według przypisania kości, bez przeliczania pozycji,
// wag ani kolorów. LOD1 nie zawiera tych drobnych elementów.
export function separateHardware(actor){
 const mesh=actor.rig.getObjectByName('Pasmanteria_i_zapięcia_1')
 if(!mesh||mesh.material.name!=='bc935d')return
 const g=mesh.geometry,head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 const onHead=i=>g.attributes.skinIndex.getX(i)===head
 const hinges=[],buttons=[]
 for(let i=0;i<g.index.count;i+=3){
  const tri=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)]
  if(tri.some(onHead)!==tri.every(onHead))throw Error('Niejednoznaczne przypisanie detalu Edmunda')
  const target=onHead(tri[0])?hinges:buttons
  target.push(...tri)
 }
 if(!hinges.length||!buttons.length)return
 function subset(indices){
  const out=new g.constructor()
  const src=[...new Set(indices)],to=new Map(src.map((id,i)=>[id,i]))
  out.setIndex(indices.map(id=>to.get(id)))
  for(const [name,attr] of Object.entries(g.attributes)){
   const data=new attr.array.constructor(src.length*attr.itemSize)
   const part=new attr.constructor(data,attr.itemSize,attr.normalized)
   src.forEach((id,i)=>part.copyAt(i,attr,id))
   out.setAttribute(name,part)
  }
  out.computeBoundingBox()
  out.computeBoundingSphere()
  return out
 }
 const bridge=mesh.clone(false)
 bridge.name='Edmund_Mostek'
 bridge.geometry=subset(hinges)
 mesh.geometry=subset(buttons)
 mesh.parent.add(bridge)
 actor.diagnostics.draws++
 g.dispose()
}
