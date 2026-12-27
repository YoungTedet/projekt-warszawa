import {applyOutfit,outfit} from './wardrobe-panel.mjs'

// A garment owns its seams and hardware. Keep mixed materials split at the mesh
// boundary. Two ornaments have disconnected islands, split below before fitting.
const patterns={
 A03:{top:'Zielona bluza z lampasami',bottom:'Dżinsy z wywinięciem'},
 D16:{top:'Wrzosowa bluza',bottom:'Szerokie spodnie z kantem',head:'Piaskowa czapka'},
 H02:{top:'Grafitowy płaszcz',bottom:'Spódnica w zakładki',head:'Zielona chustka',glasses:'Okrągłe okulary'},
 A01:{top:'Bawełniany T-shirt',bottom:'Luźne jasne dżinsy',outer:'Kurtka w drobną kratkę',glasses:'Brązowe okulary',earrings:'Złote kolczyki'},
 A02:{top:'Mleczna koszulka',bottom:'Szerokie spodnie',outer:'Sweter ze stójką',headphones:'Słuchawki nauszne',earrings:'Jasnozłote koła'},
 A06:{top:'Sweter w romby',bottom:'Spodnie do kostek',accessory:'Aksamitna gumka',necklace:'Satynowy łańcuszek'},
 A07:{top:'Niebieska stójka',bottom:'Swobodne spodnie',glasses:'Okulary w oprawkach',earrings:'Złote kolczyki',waist:'Skórzany pasek'},
 A08:{top:'Krótka koszula z popeliny',bottom:'Szerokie spodnie z lampasem',outer:'Krótka kurtka z lampasem',neck:'Krawat w paski',head:'Bordowa bejsbolówka',glasses:'Jasne oprawki',earrings:'Złote kolczyki'},
 A09:{top:'Krótka bluza z haftem',bottom:'Dżinsy z podwinięciem',glasses:'Okulary w oprawkach',earrings:'Duże złote koła',accessory:'Złoty kolczyk do pępka'},
 A10:{top:'Koszula z popeliny',bottom:'Beżowe spodnie z zakładkami',outer:'Cytrynowy kardigan',neck:'Krawat w skos',waist:'Krawaty przy pasie',head:'Czapka w pepitkę',rings:'Złote obrączki',earrings:'Złote kolczyki'},
 A11:{top:'Granatowy T-shirt z nadrukiem',bottom:'Sprany denim',waist:'Grafitowa taśma'},
 A12:{top:'Czerwona bluza',bottom:'Skaterskie spodnie',head:'Atramentowa czapka'},
 A13:{top:'Koszulka z nadrukiem',bottom:'Szerokie spodnie',waist:'Kasztanowy pasek',head:'Malinowa czapka',accessory:'Pęk kluczy',glasses:'Szylkretowe oprawki',apron:'Zielona zapaska'},
 B03:{top:'Grafitowy top',bottom:'Długie szorty',necklace:'Księżyc na łańcuszku',wrist:'Bransolety'},
 B04:{top:'Top z lamówką',bottom:'Czerwone szorty',waist:'Sznurek do szortów',earrings:'Złote koła'},
 B07:{top:'Granatowa bluza z kapturem',bottom:'Luźne spodnie z kieszeniami',head:'Czapka Miejski Sport',bag:'Plecak kurierski',accessory:'Aluminiowy brelok'},
 B08:{top:'Czarny T-shirt',bottom:'Bojówki moro',glasses:'Grafitowe okulary',headphones:'Słuchawki przewodowe'},
 B09:{top:'Ruda flanela',bottom:'Szerokie spodnie',head:'Grafitowa czapka'},
 B10:{top:'Koszulka koncertowa',bottom:'Szerokie spodnie',waist:'Flanela przy pasie',glasses:'Ciemne okulary',earrings:'Pozłacane koła',necklace:'Złoty łańcuszek'},
 B11:{top:'Koszulka Krzywo',bottom:'Spodnie z szeroką nogawką',glasses:'Dymne szkła',wrist:'Bransoletki z koralików'},
 C02:{top:'Popielaty T-shirt',bottom:'Dżinsy z przeszyciem',outer:'Skórzana kurtka'},
 C03:{top:'Dżinsowa koszula z bicyklem',bottom:'Bojówki z twillu',glasses:'Złociste oprawki'},
 C04:{top:'Piaskowa koszulka henley',bottom:'Bojówki',outer:'Kurtka robocza',head:'Czapka z drelichu',waist:'Pas narzędziowy'},
 C05:{top:'Koszula w kwiaty',bottom:'Proste spodnie',wrist:'Grafitowy zegarek'},
 C06:{top:'Sportowy podkoszulek',bottom:'Krótkie spodenki',glasses:'Dymne okulary',headphones:'Słuchawki douszne',head:'Czapka z siatką'},
 C07:{top:'Bluza treningowa',bottom:'Szorty treningowe',neck:'Jedwabna apaszka',glasses:'Sportowe okulary',wrist:'Sportowy zegarek'},
 C09:{top:'Top ze stójką',bottom:'Luźne spodnie',earrings:'Złote koła',wrist:'Bransolety'},
 D01:{top:'Top z numerem startowym',bottom:'Spodenki do biegania',wrist:'Zegarek Tempo'},
 D09:{top:'Biała koszulka kolarska',bottom:'Kolarki',wrist:'Frotka',necklace:'Naszyjnik'},
 D10:{top:'Koszulka szosowa',bottom:'Kolarki z odblaskiem',head:'Kask Północ',glasses:'Lazurowy wizjer',wrist:'Ciemna frotka'},
 D14:{top:'Koszulka na szlak',bottom:'Dżinsowe szorty',head:'Kask Wisła Trail',glasses:'Okulary Przełaj'},
 D15:{top:'Lniana koszula',bottom:'Szorty z twillu',head:'Kolarska czapka',glasses:'Bursztynowe okulary'},
 G01:{top:'Koszula w kratę',bottom:'Proste spodnie',outer:'Sztruksowa kurtka',neck:'Dzianinowy szal',glasses:'Okrągłe okulary'},
 G02:{top:'Flanela robocza',bottom:'Spodnie robocze',apron:'Karczek i szelki ogrodniczek',waist:'Pas roboczy'},
 G04:{top:'Flanelowa koszula',bottom:'Proste spodnie',outer:'Żakardowy sweter',head:'Filcowy kapelusz'},
 H03:{top:'Bluzka we wzory',bottom:'Plisowana spódnica',outer:'Dzianinowa kamizelka',head:'Chusta w kwiaty'},
 H07:{top:'Żakiet w groszki',bottom:'Spódnica w groszki',necklace:'Perły',glasses:'Herbaciane szkła'},
 H08:{top:'Kwiecista bluzka',bottom:'Spódnica z zakładkami',apron:'Fartuch we wzory',head:'Bordowa chustka'}
}
const footwear={
 A03:'Zielone trampki',D16:'Trampki',H02:'Półbuty z paskiem',
 A01:'Zielone tenisówki',A09:'Wysokie kozaki',A10:'Ciemne półbuty',B04:'Jasne japonki',B08:'Czarne japonki',
 B07:'Czarne buty skate',C04:'Brązowe buty robocze',D09:'Buty szosowe',D10:'Buty szosowe',D14:'Buty MTB',D15:'Buty gravelowe',
 G01:'Półbuty',G02:'Buty robocze',G04:'Półbuty',H03:'Półbuty',H07:'Półbuty',H08:'Półbuty z paskiem'
}
const closures={
 top:{zip:['A03','A07','A09','C07','C09','D10'],buttons:['A08','A10','B09','C03','C04','C05','D15','G01','G02','G04','H07','H02']},
 outer:{zip:['A01','A02','A08','C02','C04'],buttons:['A10','G01','H03']}
}
const partial={'B07-accessory':2,'A07-earrings':3,'A08-earrings':3,'A10-earrings':3,'A10-rings':2}
const disabled=new Set(['A01-glasses','A02-top','A13-apron'])
const shirts=new Set(['A08','A10','B09','C03','C05','D15','G01','G02','G04'])
export const closetItems=Object.entries(patterns).flatMap(([source,parts])=>{
 const row={...parts,shoes:footwear[source]||'Buty sportowe'}
 if(!['A09','B04','B08','H03','H07'].includes(source))row.socks=source==='H08'?'Brązowe skarpetki':'Skarpety'
 return Object.entries(row).map(([slot,label])=>{
  const id=source+'-'+(slot==='top'&&shirts.has(source)?'shirt':slot)
  const item={id,source,slot,label,levels:[0,1,2,3].slice(0,partial[id]??4)}
  const closure=Object.keys(closures[slot]??{}).find(key=>closures[slot][key].includes(source))
  if(closure)item.closure=closure
  if(slot==='shoes'&&(source==='B04'||source==='B08'))item.includesFeet=item.includesSkin=true
  return item
 })
})
export function originalOutfit(id){
 return Object.fromEntries(closetItems.filter(i=>i.source===id&&!disabled.has(i.id)).map(i=>[i.slot,i.id]))
}

// Explicit trim names keep small parts local to their design. Names such as
// Akcesoria_3 can refer to completely different pieces on different rigs.
const groups={
 A03:{top:'Akcesoria_1',bottom:'Akcesoria_2|Kieszenie_jeans',shoes:'Łucja_Guma|Łucja_Buty|Łucja_Sznurówki'},
 D16:{bottom:'Akcesoria_2|Akcesoria_3',head:'Radek_czapka',shoes:'Akcesoria_7'},
 H02:{top:'Akcesoria_1|Akcesoria_2|Guziki_płaszcza',head:'Chusta|Lamówka',glasses:'Oprawki|Okucia'},
 A01:{top:'A01_Wstawka|A01_Bawelna',outer:'A01_Kurtka'},
 A02:{outer:'A02_Zamek',headphones:'A02_Sluchawki',earrings:'A02_Kola'},
 A06:{accessory:'A06_Gumka',necklace:'A06_Lancuszek'},
 A07:{top:'A07_Stojka|A07_Zamek',waist:'A07_Pasek'},
 A08:{outer:'Krój_•_cropzip|Akcesoria_4|Wykończenie_•_ściągacz_i_lamówka_1|Wykończenie_•_ściągacz_i_lamówka_2|A08_Lampasy|A08_Suwak|A08_Haft',
  bottom:'Akcesoria_5|Akcesoria_6|A08_Pas|A08_LampasySpodni',head:'Twarz_i_nakrycie_1|Twarz_i_nakrycie_2',
  top:'A08_Koszula|A08_Kolnierzyk_V|A08_Kolnierzyk_pelny|A08_Guziki_V|A08_Guziki_pelny',neck:'A08_Krawat_V|A08_Krawat_pelny'},
 A09:{top:'Ada_Haft|A09_Stójka|A09_Obszycie|A09_Suwak i nity',bottom:'A09_Nit',accessory:'A09_Kolczyk',shoes:'A09_Kozaki'},
 A10:{outer:'Krój_•_cardigan|A10_Guziki_V',top:'A10_Koszula|A10_Kolnierzyk_V|A10_Kolnierzyk_pelny|A10_Guziki_pelny',
  neck:'A10_Krawat_V|A10_Krawat_pelny',waist:'A10_KrawatPas',head:'Twarz_i_nakrycie_1',rings:'Pierścionki'},
 A11:{waist:'A11_Taśma'},
 A12:{top:'Akcesoria_5',bottom:'Akcesoria_6',head:'A12_Czapka'},
 A13:{top:'Akcesoria_1',bottom:'Akcesoria_3',waist:'A13_Pasek',accessory:'A13_Klucze',glasses:'A13_Oprawki|A13_Szkła',head:'A13_Czapka',apron:'A13_Zapaska'},
 B03:{top:'B03_Ramiączka|B03_Obszycie',necklace:'B03_Księżyc',wrist:'B03_Bransoletki'},
 B04:{top:'B04_Ramiączka',waist:'B04_Sznurówki',earrings:'B04_Koła'},
 B07:{top:'Akcesoria_2|B07_Kaptur',bottom:'Akcesoria_3|B07_Kieszenie',accessory:'B07_Brelok',head:'B07_Czapka',bag:'B07_Plecak',shoes:'Akcesoria_5'},
 B08:{bottom:'B08_Kieszenie',top:'B08_Metka',glasses:'B08_Oprawki|B08_Szkła',headphones:'B08_Słuchawki'},
 B09:{top:'B09_Zapięcie|B09_Kołnierzyk',head:'B09_Czapka'},
 B10:{top:'Akcesoria_3',bottom:'Akcesoria_4',waist:'B10_Flanela|B10_Sprzączka',glasses:'B10_Oprawki|B10_Szkła',earrings:'B10_Kolczyki',necklace:'B10_Łańcuszek'},
 B11:{glasses:'B11_Oprawki|B11_Szkła',wrist:'B11_Bransoletki'},
 C02:{top:'C02_Dzianina|C02_Brzeg',outer:'C02_Kurtka|C02_Obszycie',bottom:'C02_Szwy'},
 C03:{top:'C03_Lamowki|C03_Guziki|C03_Bicykl',bottom:'C03_Kieszenie',glasses:'C03_Oprawki|C03_Szkla'},
 C04:{outer:'C04_Kurtka|C04_Obszycie',top:'C04_Henley|C04_Pliszka',head:'C04_Czapka',bottom:'C04_Kieszenie',waist:'C04_Pas'},
 C05:{top:'C05_Kołnierz|C05_Listwa',wrist:'C05_Zegarek'},
 C06:{top:'C06_Przypinka',head:'C06_Czapka',glasses:'C06_Okulary',headphones:'C06_Sluchawki',shoes:'Akcesoria_4'},
 C07:{top:'C07_Zamek',neck:'C07_Apaszka',glasses:'C07_Wizjer',wrist:'C07_Zegarek',shoes:'Akcesoria_3'},
 C09:{top:'C09_Ramiączka|C09_Ekspres|C09_Obszycie',earrings:'C09_Koła',wrist:'C09_Bransoletki'},
 D01:{bottom:'Akcesoria_2',shoes:'Akcesoria_3',wrist:'D01_Zegarek_Tempo'},
 D09:{top:'Akcesoria_1|D09_Lamówka dekoltu',bottom:'Akcesoria_3',wrist:'D09_Frotka',necklace:'D09_Naszyjnik'},
 D10:{top:'D10_Zamek|D10_Smuga',bottom:'D10_Odblask',glasses:'D10_Wizjer',head:'D10_Kask',wrist:'D10_Gumka'},
 D14:{top:'Akcesoria_2',bottom:'Akcesoria_3',head:'D14_Kask',glasses:'D14_Okulary'},
 D15:{top:'D15_Listwa|D15_Guziki',bottom:'D15_Szorty',head:'D15_Czapka',glasses:'D15_Okulary'},
 G01:{outer:'Krój_•_jacket|Akcesoria_3|Akcesoria_6|Akcesoria_7|Akcesoria_8|Pasmanteria_i_zapięcia_1|Pasmanteria_i_zapięcia_3|Pasmanteria_i_zapięcia_4|Edmund_Klapy|Edmund_Koszula_Mankiety',
  top:'Edmund_Koszula_Cała|Edmund_Koszula_Cała_Detale|Edmund_Koszula_Cała_Guziki|Edmund_Koszula_Rozpięcie|Edmund_Koszula_Rozpięcie_Detale|Edmund_Koszula_Rozpięcie_Guziki',
  bottom:'Akcesoria_4',neck:'Edmund_Szal|Edmund_Frędzle',glasses:'Twarz_i_nakrycie_1|Pasmanteria_i_zapięcia_2|Edmund_Mostek'},
 G02:{waist:'G02_Pas',apron:'G02_Karczek|G02_Szelki|G02_Klamry',top:'G02_Lamowki|G02_Sciagacze'},
 G04:{outer:'G04_Sweter|G04_Sciagacz',top:'G04_Koszula|G04_Kolnierz|G04_Mankiety|G04_Guziki',head:'G04_Kapelusz'},
 H03:{outer:'Krój_•_kamizelka|Pasmanteria_i_zapięcia_1|Pasmanteria_i_zapięcia_2|Pasmanteria_i_zapięcia_3',head:'Twarz_i_nakrycie_2',top:'Akcesoria_2'},
 H07:{top:'H07_Góra • blouse|H07_Klapy kostiumu|H07_Rękawy kostiumu|H07_Satynowa lamówka|H07_Masa perłowa',necklace:'Pearls'},
 H08:{apron:'H08_Fartuch',head:'H08_Chustka'}
}
const byName=Object.fromEntries(Object.entries(groups).map(([id,slots])=>[
 id,new Map(Object.entries(slots).flatMap(([slot,names])=>names.split('|').map(name=>[name,slot])))
]))

export function originalSlot(a,m){
 if(!m?.isMesh)return null
 const id=typeof a==='string'?a:a.recipe.source
 const name=m.name,mat=m.material?.name
 const slot=byName[id]?.get(name)
 if(slot)return slot
 if(id==='A03'&&name.startsWith('Stójka,_wypustki_i_zamek_'))return 'top'
 if(id==='A03'&&name.startsWith('Podwinięcia_•_Łucja'))return 'bottom'
 if(name==='Frames'||name==='Lens')return 'glasses'
 if(name==='Earrings')return 'earrings'
 if(name.startsWith('Obuwie_')||['Japonki','MTB_Buty','Kolarstwo_Buty'].includes(name))return 'shoes'
 if(name.startsWith('Buty_i_skarpety_'))return mat==='Buty'?'shoes':'socks'
 if(name==='Kolarstwo_Skarpety'||name==='D14_Skarpety')return 'socks'
 if(name.startsWith('Przeszycia_nogawek')||name.startsWith('Krój_•_skirt'))return 'bottom'
 if(id==='A02'&&name==='Krój_•_sweatshirt')return mat==='Bawełna • mleko'?'top':'outer'
 if(name.startsWith('Krój_•_'))return mat?.startsWith('Dół •')?'bottom':'top'
 return null
}

// Split two custom, non-morphed details in bind space. Their material, UVs,
// weights and normals must match after skinning. Reindexing each island also
// prevents unused vertices from inflating bounds in a standalone GLB.
function subset(g,indices){
 const result=new g.constructor()
 const vertices=[...new Set(indices)]
 const remap=new Map(vertices.map((i,j)=>[i,j]))
 result.setIndex(indices.map(i=>remap.get(i)))
 for(const [name,attr] of Object.entries(g.attributes)){
  const copy=new attr.constructor(new attr.array.constructor(vertices.length*attr.itemSize),attr.itemSize,attr.normalized)
  vertices.forEach((v,i)=>copy.copyAt(i,attr,v))
  result.setAttribute(name,copy)
 }
 result.computeBoundingBox()
 result.computeBoundingSphere()
 return result
}
const splits={
 D10:{names:['D10_Smuga','D10_Odblask'],island:y=>y>.98?0:1},
 A09:{names:['A09_Suwak i nity','A09_Nit','A09_Kolczyk'],island:y=>y>1?0:y<.862?1:2}
}
const splitMeshes=new WeakSet()
export function splitGarments(a){
 const split=splits[a.recipe.source]
 if(!split)return
 const {names,island}=split,m=a.rig.getObjectByName(names[0])
 if(!m||splitMeshes.has(m))return
 const g=m.geometry,ix=g.index.array,p=g.attributes.position
 const triangles=names.map(()=>[])
 for(let i=0;i<ix.length;i+=3){
  const k=island(p.getY(ix[i]))
  if(k!==island(p.getY(ix[i+1]))||k!==island(p.getY(ix[i+2])))throw Error('Niejednorodny detal '+m.name)
  triangles[k].push(ix[i],ix[i+1],ix[i+2])
 }
 splitMeshes.add(m)
 if(triangles.every((part,k)=>k===0||!part.length))return
 for(const [k,part] of triangles.entries()){
  if(!part.length)continue
  const mesh=k?m.clone(false):m
  mesh.name=names[k]
  mesh.geometry=subset(g,part)
  mesh.boundingBox=mesh.boundingSphere=null
  if(k){m.parent.add(mesh);a.diagnostics.draws++}
 }
 g.dispose()
}

// Intended for a donor rig. Consume the meshes before selecting another piece,
// because layers can exchange geometry and materials on the same SkinnedMesh.
export function collectPieces(a,item){
 const {source,slot}=item
 if(a.recipe.source!==source)throw new Error('Zły model dla '+item.id)
 splitGarments(a)
 const patch={bag:null,board:false,cup:false,coat:false}
 if(slot==='top'||slot==='neck')Object.assign(patch,{jacket:false,cardigan:false,vest:false,sweater:false,overalls:false,apron:false})
 if(slot==='glasses')patch.shades=patch.glasses=true
 if(slot==='apron')patch.apron=true
 if(a.layers)applyOutfit(a,outfit(source,patch))
 const meshes=[]
 a.rig.traverseVisible(m=>{
  if(originalSlot(a,m)===slot)meshes.push(m)
 })
 return meshes
}
