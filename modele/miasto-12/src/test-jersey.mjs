import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Ray,Triangle,Vector3} from 'three'
import {designs,loadDesign} from './designs.mjs'
import {nodeLoad} from './read.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const actor=await loadDesign(designs.find(c=>c.id==='A13'),nodeLoad,0)
try{
 const tee=actor.rig.getObjectByName('Krój_•_tee')
 assert.ok(tee?.isSkinnedMesh,'Missing A13 shirt')
 const {index,attributes:{position}}=tee.geometry
 const points=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i).multiplyScalar(1000))

 // Locate the front panel once in bind space (mm). Barycentric coordinates
 // track the same fabric even when walking turns the chest away from us.
 function probe(x,y){
  const ray=new Ray(new Vector3(x,y,300),new Vector3(0,0,-1)),hit=new Vector3()
  let z=0,weights
  for(let i=0;i<index.count;i+=3){
   const ia=index.getX(i),ib=index.getX(i+1),ic=index.getX(i+2)
   const a=points[ia],b=points[ib],c=points[ic]
   if(y<Math.min(a.y,b.y,c.y)||y>Math.max(a.y,b.y,c.y))continue
   if(!ray.intersectTriangle(a,b,c,false,hit)||hit.z<=z)continue
   const w=Triangle.getBarycoord(hit,a,b,c,new Vector3())
   weights=[[ia,w.x],[ib,w.y],[ic,w.z]]
   z=hit.z
  }
  assert.ok(weights,'Missing shirt at '+x+', '+y+' mm')
  return ()=>weights.reduce((p,[i,w])=>p.addScaledVector(tee.getVertexPosition(i,new Vector3()),w*1000),new Vector3())
 }
 const rows=[]
 for(let y=1060;y<=1360;y+=5)rows.push([-20,0,20].map(x=>probe(x,y)))
 // Smooth LOD0 knit peaks at 0.32 / 1.78 / 1.02 mm across this motion.
 // Allow 0.18–0.52 mm for small fitting changes. The longer chord must
 // accommodate the chest curve without letting a broad dome slip through.
 const limits=[.5,2.3,1.4],spans=['vertical ±10','vertical ±40','horizontal ±20']
 for(const mode of ['pose','walk']){
  const peak=[0,0,0]
  for(const t of [0,.17,.34,.51,.68,.85,1.02,1.3,2.1]){
   actor.sample(t,mode)
   actor.root.updateMatrixWorld(true)
   const panel=rows.map(row=>row.map(read=>read()))
   for(let i=8;i<panel.length-8;i++){
    const [left,mid,right]=panel[i]
    const normal=right.clone().sub(left).cross(panel[i+2][1].clone().sub(panel[i-2][1])).normalize()
    assert.ok(normal.z>.5,'Collapsed or reversed jersey panel')
    const rise=(a,b)=>mid.clone().sub(a.clone().lerp(b,.5)).dot(normal)
    const heights=[rise(panel[i-2][1],panel[i+2][1]),rise(panel[i-8][1],panel[i+8][1]),rise(left,right)]
    heights.forEach((value,k)=>{
     assert.ok(value<=limits[k],`A13 ${mode} t=${t} y=${1060+5*i} ${spans[k]} mm bulge ${value.toFixed(3)} > ${limits[k]} mm`)
     peak[k]=Math.max(peak[k],value)
    })
   }
  }
  console.log('A13 LOD 0',mode,'peak mm [vertical ±10, vertical ±40, horizontal ±20]',peak.map(n=>n.toFixed(3)))
 }
}finally{actor.dispose()}
