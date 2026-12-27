/** Extract only the joined edge and its original shading from the finished rig. */
import {nodeLoad} from '../../src/read.mjs'
import {pivot} from '../../src/sculpt.mjs'

const filename=process.argv[2]
const {scene}=await nodeLoad('rigs/'+filename)
let m
scene.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='Cera')m=o})
const neck=pivot(m.skeleton,'Neck'),cut=neck.y+.006
const {position,normal,color,skinIndex,skinWeight,uv}=m.geometry.attributes
const f=m.geometry.index.array
const edges=new Map()
const vertex=i=>[position.getX(i),position.getY(i),position.getZ(i)]
const id=i=>vertex(i).map(x=>x.toFixed(6)).join(',')
const read=(attr,i)=>Array.from({length:attr.itemSize},(_,c)=>attr.getComponent(i,c))
for(let n=0;n<f.length;n+=3){
 const a=f[n],b=f[n+1],c=f[n+2]
 if(Math.max(position.getY(a),position.getY(b),position.getY(c))<cut)continue
 for(const [i,j] of [[a,b],[b,c],[c,a]]){
  if(Math.min(position.getY(i),position.getY(j))>=cut)continue
  const p=id(i),q=id(j)
  if(!edges.delete(q+'|'+p))edges.set(p+'|'+q,[i,j])
 }
}
const point=i=>[...vertex(i),...read(normal,i),...read(uv,i),...read(skinIndex,i),...read(skinWeight,i),...(color?read(color,i).slice(0,3):[1,1,1])]
process.stdout.write(JSON.stringify([...edges.values()].map(([a,b])=>[point(a),point(b)])))
