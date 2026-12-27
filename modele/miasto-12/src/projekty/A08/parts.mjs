// One entry for each separable garment and each painted layer.
// A left/right pair is a single wearable. Trims stay attached to their panel.
export const items=[
 {id:'tamara-kurtka',label:'Krótka kurtka na suwak',slot:'top'},
 {id:'tamara-spodnie',label:'Szerokie spodnie z jasną lamówką',slot:'bottom'},
 {id:'tamara-buty',label:'Kremowe sneakersy',slot:'shoes'},
 {id:'tamara-skarpety',label:'Grafitowe skarpety',slot:'accessory'},
 {id:'tamara-czapka',label:'Bordowa czapka z daszkiem',slot:'accessory'},
 {id:'tamara-torba',label:'Torba w kolorze gorzkiej czekolady',slot:'accessory'},
 {id:'tamara-oprawki',label:'Jasne prostokątne oprawki',slot:'accessory',settings:{glasses:'square'}},
 {id:'tamara-kucyk',label:'Kasztanowy kucyk',slot:'hair'},
 {id:'tamara-warkocze',label:'Dwa luźne warkocze',slot:'hair'},
 {id:'tamara-krata-gora',label:'Oliwkowa kratka na kurtce',slot:'graphic',parent:'tamara-kurtka'},
 {id:'tamara-krata-dol',label:'Oliwkowa kratka na spodniach',slot:'graphic',parent:'tamara-spodnie'},
 {id:'tamara-kolnierzyk',label:'Jasny kołnierzyk pod kurtką',slot:'graphic',parent:'tamara-kurtka'},
 {id:'tamara-krawat',label:'Bordowy krawat w ukośne paski',slot:'graphic',parent:'tamara-kurtka'}
]
const byMaterial=new Map([
 ['tamara-kurtka',['Góra • cropzip','4d4e47','5f6158','b7b2aa','Wyłogi kurtki']],
 ['tamara-spodnie',['Dół • baggy','51544e','ede9de','Taśma • kość słoniowa','Wypustka • szałwia']],
 ['tamara-buty',['Guma','Podeszwa','Wypustka','Buty','Okucia','Sznurówki']],
 ['tamara-skarpety',['201e23']],
 ['tamara-czapka',['602133','35121c']],
 ['tamara-torba',['a18a69','655642','bc935d']],
 ['tamara-oprawki',['Oprawki']],
 ['tamara-kucyk',['Włosy']],
 ['tamara-warkocze',['Warkocze']]
].flatMap(([id,names])=>names.map(name=>[name,id])))
export function partOf(mesh){return byMaterial.get(mesh.material?.name)??null}
