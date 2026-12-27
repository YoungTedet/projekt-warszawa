// The choice belongs to the viewer, not to the character's saved identity.
// Higher level numbers use simpler geometry. At a fixed distance a preference
// can only make the mesh cheaper than the automatic choice.
export const modelQualities=Object.freeze(['Wysokie','Niskie','Bardzo niskie','Minimalne'])
export function modelDetail(value){
 return Number.isInteger(value)&&value>=0&&value<modelQualities.length?value:0
}
export function localDetail(){
 try{return modelDetail(Number(globalThis.localStorage?.getItem('warszawa.modelDetail')))}
 catch{return 0}
}
export function distanceDetail(distance,previous=0,preference=0){
 if(distance>(previous<0?30:36))return -1
 const level=distance>(previous>=3?22:26)?3:
  distance>(previous>=2?13:16)?2:
  distance>(previous>=1?6:8)?1:0
 return Math.max(modelDetail(preference),level)
}

