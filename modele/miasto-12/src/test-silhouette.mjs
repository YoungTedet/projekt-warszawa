import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createCityCast} from '../web/warszawa.js'
import {nodeLoad} from './read.mjs'

// Median of five cross-sections, in millimetres. Measure the same pose
// on every LOD. Sleeve weight distinguishes the waist from the forearms.
const bands={shoulder:.76,waist:.30}
const keys=Object.keys(bands)
const cuts=Object.values(bands).flatMap(h=>[-.024,-.012,0,.012,.024].map(d=>h+d))
const median=arr=>arr.slice().sort((a,b)=>a-b)[Math.floor(arr.length/2)]
const groups=['core','total']
const rounded=x=>Math.round(x*1000)
function sample(actor){
 actor.sample(1.75,'pose')
 actor.root.updateMatrixWorld(true)
 const joint=name=>actor.skeleton.getBoneByName(name).getWorldPosition(new Vector3())
 const start=joint('Hips').y,span=joint('Neck').y-start
 const ys=cuts.map(h=>start+h*span)
 const arm=actor.skeleton.bones.map(b=>/Arm|Hand/.test(b.name)?1:0)
 const rows=ys.map(()=>Object.fromEntries(groups.map(k=>[k,[Infinity,-Infinity]])))
 const point=new Vector3()
 function mark(r,x,k){
  if(x<r[k][0])r[k][0]=x
  if(x>r[k][1])r[k][1]=x
 }
 actor.rig.traverseVisible(m=>{
  if(!m.isSkinnedMesh||!m.geometry.index?.count)return
  const kind=m.name.startsWith('Body_')?'skin':m.userData.wardrobe
  if(!['skin','top','bottom','outer'].includes(kind))return
  const {position:p,skinIndex:si,skinWeight:sw}=m.geometry.attributes,ix=m.geometry.index.array
  const vertices=[]
  for(let i=0;i<p.count;i++){
   m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld)
   let w=0
   for(let j=0;j<4;j++)w+=sw.getComponent(i,j)*arm[si.getComponent(i,j)]
   vertices.push([point.x,point.y,w])
  }
  // Sample triangle edges rather than vertex bounds. Interpolate the arm
  // weights at the actual crossing, preserving long triangles on coarse LODs.
  for(let t=0;t<ix.length;t+=3)for(let k=0;k<3;k++){
   let l=vertices[ix[t+k]],h=vertices[ix[t+(k+1)%3]]
   if(l[1]>h[1])[l,h]=[h,l]
   if(l[1]>=ys[4]||h[1]<ys[ys.length-5])continue
   for(let i=0;i<ys.length;i++){
    const y=ys[i]
    if(l[1]>y||h[1]<=y)continue
    const f=(y-l[1])/(h[1]-l[1]),x=l[0]+(h[0]-l[0])*f,w=l[2]+(h[2]-l[2])*f
    const row=rows[i]
    mark(row,x,'total')
    if(w<.45)mark(row,x,'core')
   }
  }
 })
 return Object.fromEntries(keys.map((name,i)=>[name,Object.fromEntries(groups.map(k=>[k,median(rows.slice(5*i,5*i+5).map(r=>rounded(Math.max(0,r[k][1]-r[k][0]))))]))]))
}
// These limits apply to these specific fitted outfits only. Keep both
// bounds to catch a missing or collapsed layer as well as a too-wide one.
const cases=[
 ['M150','waist','core',220,275],
 ['M098','waist','core',255,315],
 ['M023','shoulder','total',380,425],
 ['M111','shoulder','total',380,425],
 ['M199','shoulder','total',380,425]
]
const cast=createCityCast({load:nodeLoad})
try{
 for(const detail of [0,1,2,3]){
  const widths=[]
  for(const [id,band,group,min,max] of cases){
   const actor=await cast.create(id,{detail})
   try{
    const width=sample(actor)[band][group]
    assert(width>=min&&width<=max,id+' LOD '+detail+' '+band+': '+width+' mm')
    widths.push(id+' '+width)
   }finally{actor.dispose()}
  }
  console.log('LOD',detail,'waist / shoulders (mm)',widths.join(', '))
 }
}finally{cast.dispose()}
