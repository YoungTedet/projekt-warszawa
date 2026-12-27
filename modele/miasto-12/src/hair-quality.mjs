// The recipe describes the person. The renderer or the local player chooses the budget.
const levels={
 low:{cap:44,density:.39,sections:5,width:128,filter:1,roughness:.66,physical:false,motion:0},
 medium:{cap:76,density:.68,sections:6,width:256,filter:2,roughness:.61,physical:false,motion:1},
 high:{cap:112,density:1,sections:8,width:512,filter:4,roughness:.56,physical:true,motion:2},
 ultra:{cap:148,density:1.26,sections:11,width:1024,filter:8,roughness:.53,physical:true,motion:2}
}
export const hairQualities=Object.freeze(['auto',...Object.keys(levels)])
export function resolveHairQuality(value,detail=0){
 return Object.hasOwn(levels,value)?value:detail>0?'low':'high'
}
export function hairBudget(value,detail=0){
 const quality=resolveHairQuality(value,detail)
 return {...levels[quality],quality}
}
export function streetHairQuality(value,detail){
 // In the city the chosen tier is an upper bound. Far actors never use portrait meshes.
 if(!detail)return resolveHairQuality(value,0)
 return value==='ultra'?'medium':'low'
}
export function localHairQuality(){
 try{
  const v=globalThis.localStorage?.getItem('warszawa.hairQuality')
  if(hairQualities.includes(v))return v
 }catch{}
 return 'auto'
}

