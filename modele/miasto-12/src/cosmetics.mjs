export const makeupLabels={
 lipTint:'Krycie pomadki',gloss:'Połysk ust',shadow:'Nasycenie cienia',liner:'Wyrazistość kreski',
 mascara:'Tusz do rzęs',blush:'Intensywność różu',highlight:'Rozświetlacz',contour:'Konturowanie',
 freckles:'Piegi',foundation:'Wyrównanie kolorytu'
}
export const makeupColors={lipColor:'#b74d56',shadowColor:'#824f44',linerColor:'#34201e',blushColor:'#d46e62'}
export const eyeLines=[{id:'tight',label:'Przy rzęsach'},{id:'kitten',label:'Krótka jaskółka'},{id:'wing',label:'Kocie oko'},{id:'graphic',label:'Graficzna'}]
export const shadows=[{id:'soft',label:'Roztarty'},{id:'smoky',label:'Smoky eye'},{id:'halo',label:'Jasny środek'},{id:'sunset',label:'Gradient'}]
export const makeupKeys=Object.keys(makeupLabels)
export const colorLayers={lipColor:'lipTint',shadowColor:'shadow',linerColor:'liner',blushColor:'blush'}
export const beautyPalette={
 lipColor:['#be806f','#a75546','#a8445a','#be2957','#d24c39','#be151e','#8d202a','#76314e','#50283a'],
 shadowColor:['#bd9472','#b9753e','#784031','#b35864','#703a76','#413357','#1f5371','#407467','#2a2631'],
 linerColor:['#130f14','#362322','#7f5235','#81143f','#4c2947','#28387c','#093c43','#186451','#dfc59a'],
 blushColor:['#ed9a76','#ff8073','#c44e39','#c87168','#c84862','#dd5788','#be3869','#9b354c','#874137']
}
export function normalizeMakeup(p={}){
 const data={}
 for(const k of makeupKeys)data[k]=Number.isFinite(p[k])?Math.round(100*Math.min(1,Math.max(0,p[k])))/100:0
 for(const [k,v] of Object.entries(makeupColors))data[k]=typeof p[k]==='string'&&/^#[a-fA-F0-9]{6}$/.test(p[k])?p[k].toLowerCase():v
 data.linerStyle=eyeLines.find(x=>x.id===p.linerStyle)?.id||'tight'
 data.shadowStyle=shadows.find(x=>x.id===p.shadowStyle)?.id||'soft'
 return data
}
const look=(id,label,p)=>({id,label,settings:normalizeMakeup(p)})
export const makeupLooks=[
 look('clean','Bez makijażu',{}),
 look('peach','Brzoskwinia',{lipTint:.34,gloss:.48,lipColor:'#ce7159',shadow:.18,shadowColor:'#b9753e',mascara:.35,blush:.4,blushColor:'#ed8862',freckles:.34,highlight:.38}),
 look('rose','Pudrowy róż',{lipTint:.54,gloss:.24,lipColor:'#bf4965',blush:.49,blushColor:'#dd5788',shadow:.34,shadowColor:'#aa5a78',shadowStyle:'halo',mascara:.5,foundation:.32,liner:.32,linerStyle:'kitten',highlight:.32}),
 look('classic','Czerwona szminka',{lipTint:.89,gloss:.26,lipColor:'#be151e',shadow:.26,liner:.74,linerColor:'#130f14',linerStyle:'wing',mascara:.68,contour:.37,blush:.21,foundation:.31}),
 look('coffee','Kawa z mlekiem',{lipTint:.59,gloss:.12,lipColor:'#a75546',shadow:.57,shadowColor:'#784031',shadowStyle:'sunset',liner:.55,linerStyle:'kitten',mascara:.49,blush:.23,blushColor:'#b75544',contour:.55,highlight:.31,freckles:.17}),
 look('evening','Wieczorowy',{lipTint:.72,gloss:.37,lipColor:'#8d2037',shadow:.77,shadowColor:'#493246',shadowStyle:'smoky',liner:.87,linerStyle:'wing',mascara:.93,foundation:.4,blush:.34,blushColor:'#9b354c',contour:.5,highlight:.66}),
 look('lilac','Bzy',{lipTint:.52,gloss:.66,lipColor:'#ac4360',shadow:.79,shadowColor:'#763e96',shadowStyle:'halo',liner:.68,linerStyle:'graphic',linerColor:'#352252',mascara:.62,blush:.3,highlight:.73}),
 look('lagoon','Turkus',{lipTint:.43,gloss:.72,lipColor:'#be806f',shadow:.77,shadowColor:'#118380',shadowStyle:'sunset',liner:.91,linerStyle:'graphic',linerColor:'#073449',mascara:.78,contour:.36,highlight:.44,blush:.32})
]

