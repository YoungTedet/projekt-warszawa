import {designs,loadDesign} from './designs.mjs'
import {nodeLoad} from './read.mjs'
import {Vector3,Ray,Matrix4} from 'three'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const v=()=>new Vector3()

// Only the front section of the chain is exposed. Transform all vertices
// back into chest space after skinning, including the cycling posture.
// Probe against actual animated faces rather than a static neck radius.
function torso(a){
 const all=[]
 a.rig.traverseVisible(m=>{
  if(!m.isSkinnedMesh||!/^(Cera|Góra • (jersey|tee|bra|knit)|Lamówka dekoltu|7e2320|999893)$/.test(m.material.name))return
  const p=m.geometry.attributes.position,ix=m.geometry.index.array,faces=[]
  for(let i=0;i<ix.length;i+=3){
   const f=[ix[i],ix[i+1],ix[i+2]]
   if(f.every(j=>p.getY(j)<1.07)||f.every(j=>p.getY(j)>(a.recipe.source==='A06'?1.36:1.25))||f.every(j=>p.getX(j)>.093)||f.every(j=>p.getX(j)<-.093))continue
   faces.push(f)
  }
  all.push({m,faces})
 })
 return all
}
let samples=0
const chains={A06:'A06_Lancuszek',B03:'B03_Księżyc',B10:'B10_Łańcuszek',D09:'D09_Naszyjnik'}
for(const id of Object.keys(chains))for(let l=0;l<4;l++){
 const a=await loadDesign(designs.find(c=>c.id===id),nodeLoad,l)
 const chain=a.rig.getObjectByName(chains[id])
 const {position:p,skinWeight:w}=chain.geometry.attributes
 const pendant=chain.userData.pendantStart
 const hasPendant=id==='B10'||id==='D09'
 if(hasPendant)assert.ok(pendant>0&&pendant<p.count,chain.name)
 for(let i=0;i<w.count;i++)assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5)
 const meshes=torso(a)
 let tested=0,worst=Infinity
 const bone=a.skeleton.getBoneByName('Spine2'),bind=a.skeleton.boneInverses[a.skeleton.bones.indexOf(bone)].clone().invert()
 for (const mode of ['pose','walk','run','wave','fitting',...(id==='D09'?['cycle','rest']:[])]){
 let min=hasPendant?[1,1,1]:[1,1],where=[]
 for(const t of [0,.2,.39,.61,.78,1.3,1.7,2.4,3.8,5.6,7.33,9.28]){
  samples++
  a.sample(t,mode);a.root.updateMatrixWorld(true)
  const mat=new Matrix4().copy(bone.matrixWorld).invert().premultiply(bind)
  const vertex=(m,j)=>m.getVertexPosition(j,v()).applyMatrix4(m.matrixWorld).applyMatrix4(mat)
  const faces=[]
  for(const {m,faces:tris} of meshes){
   const vs=[]
   for(const f of tris)faces.push(f.map(j=>vs[j]??=vertex(m,j)))
  }
  const hit=v(),ray=new Ray(v(),new Vector3(0,0,-1))
  for(let i=0;i<p.count;i++){
   const q=vertex(chain,i)
   if(Math.abs(q.x)>.064||q.z<.032)continue
   ray.origin.copy(q);ray.origin.z+=.021
   const part=hasPendant&&i>=pendant?0:(hasPendant?1:0)+(Math.abs(q.x)<.039?0:1)
   for(const [a,b,c] of faces){
    if(q.x>Math.max(a.x,b.x,c.x)||q.x<Math.min(a.x,b.x,c.x)||q.y<Math.min(a.y,b.y,c.y)||q.y>Math.max(a.y,b.y,c.y))continue
    if(!ray.intersectTriangle(a,b,c,false,hit))continue
    tested++
    const d=q.z-hit.z
    if(d<min[part]){min[part]=d;where[part]=[i,...q.toArray().map(x=>Math.round(x*1000))].join(':')}
   }
  }
 }
 for(const [part,d] of min.entries()){
  assert.ok(d>=0,id+' LOD '+l+' '+mode+' intersects at '+where[part]+' by '+(-d*1000).toFixed(2)+' mm')
  assert.ok(d<1,id+' LOD '+l+' '+mode+' missing garment projection '+part)
  worst=Math.min(worst,d)
 }
 }
 assert.ok(tested>0&&Number.isFinite(worst))
 console.log(id,'LOD',l,'minimum clearance (mm)',(worst*1000).toFixed(2))
 a.dispose()
}

console.log('Necklace checks:',samples,'poses')
