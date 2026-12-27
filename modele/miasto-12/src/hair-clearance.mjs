import {physique} from './body.mjs'
import {makeCurves} from './curves.mjs'
import {BufferAttribute,Vector3} from 'three'
import {shape,pivot} from './sculpt.mjs'
import {fabrics} from './collection.mjs'
import {jacket} from './patterns.mjs'

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const {abs,max,PI}=Math

// Decimation removed both sides of the parting, especially at the back.
// Reuse the temple mesh, its hair atlas and Head weighting. Profile in mm
// above / behind the eyes, measured on the low-detail A03 scalp.
function fillParting(g,eye){
 const profile=[
  [51,28],[60,31],[75,25],[87,16],[98,1],[107,-19],[112,-42],
  [112,-63],[110,-85],[104,-105],[94,-124],[78,-141],[59,-152],
  [39,-159],[20,-163]
 ]
 const columns=[-63,-42,-21,-10,-4,0,4,10,21,37,52]
 const n=g.attributes.position.count,rows=profile.length,w=columns.length
 const faces=Array.from(g.index.array)
 for(const [name,attr] of Object.entries(g.attributes)){
  if(name==='normal')continue
  const data=new attr.array.constructor((n+w*rows)*attr.itemSize)
  data.set(attr.array)
  g.setAttribute(name,new BufferAttribute(data,attr.itemSize,attr.normalized))
 }
 const {position,uv,color,skinIndex,skinWeight}=g.attributes
 for(let i=0;i<rows;i++){
  const [y,z]=profile[i],v=i/(rows-1)
  const part=-3+2*Math.sin(v*PI)
  for(let j=0;j<w;j++){
   const k=n+i*w+j,x=columns[j],t=x/52
   const groove=(1-smooth(abs(x)/10))*(1-smooth((v-.52)/.36))
   const f=1-.254*t*t-.046*groove
   position.setXYZ(k,eye.x+(part+x)*.001,eye.y+(15+(y-15)*f)*.001,eye.z+(-66+(z+66)*f)*.001)
   uv.setXY(k,(.5+.45*x/(x<0?63:52))/9,.12+.71*v-.07*abs(t))
   const c=.29+.13*abs(t)+.05*v-.13*groove
   color.setXYZ(k,c,c,c)
   skinIndex.setXYZW(k,skinIndex.getX(0),0,0,0)
   skinWeight.setXYZW(k,1,0,0,0)
   if(i&&j)faces.push(k-w-1,k-w,k,k-w-1,k,k-1)
  }
 }
 g.setIndex(faces)
 g.deleteAttribute('normal')
 g.computeVertexNormals()
}

// The front ribbons inherit the chest field when the body is assembled.
// Below the highest projection they should hang under their own weight,
// not trace the inward curve of the chest all the way to the waistband.
// Measure one profile in bind space for both sides, including the vertical
// shift due to stature, proportions and the height of the bust.
function fall(r,sk,neck){
 if(!(r.bust>0))return null
 const body=physique(r,sk),curves=makeCurves(r,sk)
 const profile=[],p=new Vector3(),d=new Vector3()
 let peak=0
 for(let i=0;i<=44;i++){
  const y=neck.y-.009*i
  body(.073,y,.165,p)
  curves(.073,y,.165,d.set(0,0,0))
  peak=max(peak,d.z)
  profile.push([neck.y-p.y,.90*(peak-d.z)])
 }
 // A compact smoothing kernel keeps adjacent strips on a common arc.
 const offsets=profile.map(([h])=>{
  let value=0,sum=0
  for(const [y,z] of profile){
   const w=max(0,1-((h-y)/.036)**2)**2
   value+=w*z
   sum+=w
  }
  return value/sum
 })
 return h=>{
  if(h<=profile[0][0])return 0
  for(let i=1;i<profile.length;i++)if(h<profile[i][0]){
   const y=profile[i-1][0],t=(h-y)/(profile[i][0]-y)
   return offsets[i-1]+t*(offsets[i]-offsets[i-1])
  }
  return offsets.at(-1)
 }
}

// Allow for the wider back and sleeves below the nape, in bind space.
// Use a continuous field rather than moving individual crossing vertices:
// neighbouring ribbons must travel together, including across UV seams.
export function hairClearance({rig,sk,r,detail,underwear,origin}){
 if(r.source!=='A03'||r.style!=='source')return
 if(detail){
  const locks=rig.getObjectByName('Fale_przy_skroniach')
  if(locks)fillParting(locks.geometry,origin)
 }
 const neck=pivot(sk,'Neck'),carry=fall(r,sk,neck)
 const {fit=0,sleeve=0,hem=0,shoulderDrop=0,collarHeight=0,cuffGather=0,tension=0}=r
 const {bust=0,bustHeight=0,shoulders=0,build=0,upperMuscle=0,bodyFat=0,definition=0}=r
 const tailored=(r.fabric&&r.fabric!=='original')||[fit,sleeve,hem,shoulderDrop,collarHeight,cuffGather,tension].some(Boolean)
 // A change in physique also needs clearance in the unedited tracksuit.
 // Ease in the corrections so the original, neutral preset stays intact.
 const variation=abs(build)+abs(shoulders)+abs(upperMuscle)+abs(bodyFat)+abs(bust)
 const amount=underwear?0:tailored?1:smooth(variation/.5)
 if(!amount&&!carry)return
 const thickness=fabrics.find(f=>f.id===(r.fabric==='original'?'tricot':r.fabric))?.thickness??.0018
 const back=max(0,fit)*(jacket.chest-jacket.waist)/(2*PI)
 const arm=max(0,sleeve)*(jacket.sleeve-jacket.cuff)/(2*PI)
 const training=Math.min(1,abs(upperMuscle)+abs(bodyFat)+abs(definition))
 const narrow=smooth((-.5*(shoulders+build)-.065)/.23)
 const broad=smooth((.5*(build+bodyFat)-.30)/.49)
 const upper=max(0,.45*shoulders+.55*upperMuscle)
 function clear(x,y,z,out){
  out.set(x,y,z)
  const h=neck.y-y
  if(h<-.070)return out
  const side=abs(x-origin.x),rear=smooth((neck.z+.035-z)/.050)
  if(carry){
   const lateral=.015*bust*smooth((h-.040)/.123)*smooth((side-.071)/.037)
   out.z+=(carry(h)+lateral)*smooth((z-neck.z-.045)/.064)
  }
  if(!amount)return out
  const frontZ=out.z
  const tips=smooth((h-.043)/.150)
  const shoulder=smooth((h+.070)/.069)*(1-smooth((h-.08)/.094))
  const outer=smooth((side-.070)/.055)
  const ease=(.003+thickness+.83*back)*tips
  const tuck=(.004+arm)*outer*tips
  const bridge=detail?smooth((h+.03)/.120)*(1-smooth((h-.245)/.093))*(1-smooth((side-.075)/.045)):0
  const front=(1-rear)*outer*tips*(x<origin.x?1:.4)
  out.x-=Math.sign(x-origin.x)*(rear*tuck+front*(.008+arm))
  out.z-=rear*(ease+(.004+.36*arm)*outer*tips+shoulder*((detail?.011:.005)+thickness+.005*outer)+.013*bridge)
  // A wider upper back and a fuller waist can meet the ends at different
  // heights. Lift the roots clear of the shoulder separately from the tips.
  out.z-=training*rear*(.007*tips+.004*shoulder+.004*outer*tips)
  out.y+=training*rear*outer*shoulder*.005
  out.y+=rear*shoulder*outer*(detail?.013:.005)
  out.x-=Math.sign(x-origin.x)*front*training*.006
  out.y+=front*.012
  out.z-=front*.005
  // The sleeve comes inwards in a seated pose on narrow frames.
  const inside=narrow*(1-rear)*tips*smooth((-x-.036)/.038)
  out.x+=inside*.005
  out.z+=inside*.004
  const loose=broad*tips*(1-rear)*smooth((side-.117)/.060)
  out.x-=Math.sign(x-origin.x)*loose*.021
  out.y+=loose*.008
  // As the sleeve rises during a gesture it approaches the longer tips.
  out.x-=max(0,bust)*tips*(1-rear)*smooth((x-.023)/.050)*(.015+.005*smooth(-bustHeight))
  if(detail){
   const bridgeArm=training*rear*shoulder*outer
   out.z-=bridgeArm*.008
   out.y+=bridgeArm*.005
   // Some long LOD1 triangles span the entire shoulder. Offset their
   // lower anchors so the interpolated edge also clears the upper back.
   const anchor=smooth((h-.008)/.113)*(1-smooth((h-.26)/.095))*smooth((side-.052)/.044)
   out.z-=upper*rear*anchor*(tailored?.013:.024)
  }
  // The longest central strands reach the broadest part of the back.
  out.z-=broad*rear*smooth((h-.197)/.118)*(1-smooth((side-.028)/.065))*.006
  if(amount<1){
   out.x=x+(out.x-x)*amount
   out.y=y+(out.y-y)*amount
   out.z=frontZ+(out.z-frontZ)*amount
  }
  return out
 }
 rig.traverse(m=>{
  if(m.isSkinnedMesh&&m.material.name==='Włosy'&&m.name.startsWith('Luźne_fale'))shape(m.geometry,clear)
 })
}
