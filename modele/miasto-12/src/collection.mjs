import {denim} from './patterns.mjs'
import {prints} from './prints.mjs'
import {tops,bottoms} from './wardrobe/index.mjs'

// Thickness in metres, stiffness and relief in [0,1]. Geometry and shader
// share the same textile selection. No garment-specific meshes per textile.
export const fabrics=[
 ['original','Oryginalny materiał',0,0,0],
 ['cotton','Bawełna',.0012,.39,.45],
 ['denim','Denim',.002,.86,.54],
 ['twill','Diagonal',.0015,.7,.39],
 ['cable','Warkocz',.005,.56,.94],
 ['rib','Ściągacz',.003,.24,.68],
 ['mesh','Siatka sportowa',.0008,.17,.21],
 ['linen','Len',.001,.66,.88],
 ['plaid','Flanela w kratę',.0023,.46,.53],
 ['tricot','Dzianina dresowa',.0018,.36,.33],
 ['corduroy','Sztruks',.0036,.65,.88],
 ['terry','Frotte',.0031,.28,.76],
 ['leather','Skóra',.0021,.82,.22]
].map(([id,label,thickness,stiffness,relief])=>({id,label,thickness,stiffness,relief}))
export const legCuts=[['original','Bazowe'],['taper','Zwężane'],['straight','Proste'],['wide','Szerokie']].map(([id,label])=>({id,label}))
export const patternLabels={weave:'Skala splotu',trouserWeave:'Skala splotu spodni',collarHeight:'Wysokość stójki',cuffGather:'Marszczenie mankietów',tension:'Napięcie materiału'}
export const placements=[{id:'front',label:'Z przodu'},{id:'chest',label:'Na piersi'},{id:'back',label:'Na plecach'}]
export const printsList=[{id:'original',label:'Firmowy'},{id:'none',label:'Bez nadruku'},...prints]
export const cutLabels={fit:'Luz w talii',hem:'Długość góry',sleeve:'Szerokość rękawa',shoulderDrop:'Opuszczenie ramion',legFit:'Luz na udach',legOpening:'Rozkloszowanie nogawki',legHem:'Długość nogawki',printSize:'Rozmiar nadruku'}
const choose=(arr,id)=>arr.find(x=>x.id===id)?.id??arr[0].id
export function normalizeCut(p={}){
 const q={fabric:choose(fabrics,p.fabric),trouserFabric:choose(fabrics,p.trouserFabric),print:choose(printsList,p.print),printPlace:choose(placements,p.printPlace)}
 for(const k of Object.keys(cutLabels))q[k]=Number.isFinite(p[k])?Math.round(Math.max(-1,Math.min(1,p[k]))*100)/100:0
 return q
}
// Keep additional fields separate so old links keep their original field order.
export function normalizePattern(p={}){
 const q={legCut:choose(legCuts,p.legCut)}
 for(const k of Object.keys(patternLabels))q[k]=Number.isFinite(p[k])?Math.round(Math.max(-1,Math.min(1,p[k]))*100)/100:0
 return q
}
const look=(id,label,top,topColor,bottom,bottomColor,fabric,trouserFabric,print,cut={})=>({
 id,label,settings:{top,topColor,bottom,bottomColor,...normalizeCut({fabric,trouserFabric,print,...cut}),...normalizePattern(cut)}
})
// The trouser draft is graded from its two hem edges, with extra
// circumference for the turned-up wide cut. The source rig holds the face.
export const trybuna={id:'trybuna',label:'Na trybunach',settings:{
 ...normalizeCut({fabric:'tricot',trouserFabric:'denim',fit:.68,hem:-.27,sleeve:.63,
     shoulderDrop:.65,legOpening:(denim.hem-.31)/.12}),
 ...normalizePattern({legCut:'wide',collarHeight:-.26,cuffGather:.56,tension:-.29}),
 top:'track',bottom:'denim',topColor:'#0e5139',bottomColor:'#334f71',shoes:'#ffffff',crest:'adi'
}}
export const outfits=[
 look('powisle','Bulwary','street','#b1323c','denim','#273f5e','cotton','denim','powisle',{shoulderDrop:.55,legOpening:.23}),
 look('szuter','Leśny szuter','street','#e5e2d9','jorts','#5480a1','cotton','denim','offroad',{fit:.36,hem:-.25,sleeve:.19,shoulderDrop:.83,legFit:.43,legHem:-.31}),
 look('kawa','Kawa i rower','overshirt','#23352e','bermuda','#9e8860','linen','twill','kawa',{fit:.5,printPlace:'chest',legOpening:.39,legHem:-.61}),
 look('serwis','Warsztat','knit','#8a8dc3','chino','#978966','rib','twill','none',{fit:.57,sleeve:.58,shoulderDrop:.63,legFit:.68,legOpening:.59}),
 look('peleton','Peleton','cycling','#6a3545','bermuda','#24232c','mesh','mesh','peloton',{fit:-.35,sleeve:-.47,printSize:-.23,legFit:-.58,legOpening:-.66}),
 look('adi','Zielony tor','track','#174437','denim','#416387','original','denim','adi',{printPlace:'chest',printSize:-.18,legOpening:.42}),
 look('most','Pod mostem','tee','#e6decf','cargo','#303038','cotton','twill','deska',{fit:.88,sleeve:.6,shoulderDrop:.45,legFit:.67,legOpening:.68}),
 look('noc','Nocna linia','varsity','#192e48','jogger','#222836','twill','rib','tramwaj',{printPlace:'back',sleeve:.37,legOpening:-.63}),
 look('fala','Nad Wisłą','tee','#273f79','chino','#ccc0a5','linen','linen','wisla',{hem:-.63,legOpening:.76,legHem:-.37}),
 look('kwiaty','Mazowsze','knit','#2d4439','chino','#5a323c','cable','twill','kwiaty',{fit:.34,sleeve:.34,legFit:.43,legOpening:.43}),
 look('krata','Działka','overshirt','#86353e','cargo','#282e43','plaid','denim','none',{hem:.21,legFit:.23}),
 look('swoz','Szybki kurs','track','#433869','jogger','#373252','mesh','original','swoz',{printPlace:'chest',legFit:.48}),
 look('nord','Praga zimą','nordic','#677076','denim','#272c3e','original','denim','original',{sleeve:.49,fit:.51,legOpening:-.21})
]
export function changePiece(r,kind,id){
 const top=kind==='top',item=(top?tops:bottoms).find(o=>o.id===id)
 if(!item)return r
 const reset=top?{fit:0,sleeve:0,hem:0,shoulderDrop:0,weave:0,collarHeight:0,cuffGather:0,tension:0,fabric:'original',print:'original',printPlace:'front',printSize:0}:{legFit:0,legOpening:0,legHem:0,trouserWeave:0,legCut:'original',trouserFabric:'original'}
 return {...r,...reset,[kind]:id,[kind+'Color']:item.color}
}

