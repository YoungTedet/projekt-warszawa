// The bounding rectangles use pixel coordinates in the two source atlases.
// The separate ankle mesh ends where the sock printed on the shoe begins.
export const items=[
 {id:'d01-top',label:'Biały top biegowy',slot:'top',settings:{topColor:'#ffffff'}},
 {id:'d01-shorts',label:'Czarne szorty biegowe',slot:'bottom',settings:{bottomColor:'#c7c7cf'}},
 {id:'d01-shoes',label:'Limonkowe buty biegowe',slot:'shoes',settings:{shoes:'#ffffff'}},
 {id:'d01-ankles',label:'Białe skarpetki przy kostkach',slot:'accessory'},
 {id:'d01-watch',label:'Zegarek biegowy Tempo',slot:'accessory'},
 {id:'d01-pony',label:'Kasztanowy kucyk',slot:'hair',settings:{style:'source',hairColor:'#835033'}},
 {id:'d01-bib',label:'Numer startowy WWA 4473',slot:'graphic',parent:'d01-top',
  renderer:'drawBib',atlasSize:1024,rect:[400,217,224,193]},
 {id:'d01-band',label:'Wysoki ściągacz z granatowym paskiem',slot:'graphic',parent:'d01-shoes',
  renderer:'drawSockBand',atlasSize:512,rect:[389,435,123,77]}
]

export function partOf(mesh){
 if(!mesh?.isMesh)return null
 switch(mesh.material?.name){
  case 'Góra • bra':case '9f9e96':return 'd01-top'
  case 'Dół • short':case '16171a':case 'Szew boczny':case 'Stębnówka':return 'd01-shorts'
  case 'Guma':case 'Podeszwa':case 'Wypustka':case 'Buty':case 'Okucia':
  case 'Sznurówki':case 'f3f0e2':return 'd01-shoes'
  case '201e23':return 'd01-ankles'
  case 'Zegarek • Tempo':return 'd01-watch'
  case 'Włosy':return 'd01-pony'
  default:return null
 }
}
