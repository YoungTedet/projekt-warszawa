import {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,Vector3,Color} from 'three'

const {PI,sin,cos,abs,min,max,atan2,asin,acos}=Math,rad=PI/180
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x))
const pulse=x=>Math.exp(-x*x)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=(x,n)=>max(0,min(x,n-1))
// Radial measurements of Iga's bind mesh around (0, 1416, 33) mm.
// Elevation by 10 degrees, then azimuth from forehead to nape.
// The ear itself is excluded so that the hair can pass behind it.
const sections=[
 [110,109,106,100,95,89,85,81,79,77,76,75,74,73,72,72,72,72,72],
 [113,111,105,101,96,89,84,80,78,76,72,70,69,69,69,69,69,69,69],
 [108,103,101,95,90,84,78,75,72,69,68,67,68,70,71,72,73,73,73],
 [103,98,95,94,90,83,77,73,70,68,68,68,70,72,74,76,77,77,77],
 [101,99,94,92,87,81,74,70,68,67,67,69,71,74,76,78,79,79,79],
 [100,98,95,90,85,78,72,70,69,68,69,70,72,75,77,79,80,81,81],
 [101,100,97,92,85,78,73,71,70,70,70,71,73,77,80,82,83,84,84],
 [102,101,98,93,88,82,77,74,73,72,73,74,76,80,83,84,87,88,88],
 [104,102,100,96,92,86,82,79,77,76,77,78,81,83,86,88,89,90,91],
 [104,103,102,99,95,91,87,84,82,81,81,83,84,86,89,91,92,92,92],
 [103,103,102,100,98,95,91,88,87,86,86,86,88,89,91,92,92,92,93],
 [101,101,100,99,97,96,94,92,91,90,90,90,90,91,92,92,92,92,92],
 [98,97,97,97,96,95,94,93,93,92,92,92,92,92,92,92,92,92,92],
 [95,95,95,95,94,94,94,94,93,93,93,93,93,93,92,92,92,92,92],
 Array(19).fill(93)
]
function cubic(a,b,c,d,t){
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
function curve(row,x){
 const i=Math.floor(x)
 return cubic(row[max(0,i-1)],row[i],row[min(18,i+1)],row[min(18,i+2)],x-i)
}
function radius(x,y,z){
 const u=abs(atan2(x,z))/(10*rad),v=clamp(5+asin(max(-1,min(1,y)))/(10*rad),sections.length)
 const i=Math.floor(v),row=j=>curve(sections[clamp(j,sections.length)],u)
 return cubic(row(i-1),row(i),row(i+1),row(i+2),v-i)
}

const hairline=[28.6,29.3,30.2,29.5,27.2,22.7,17.2,8.2,3.6,5.6,3,-3,-14,-25,-34,-40,-43,-44,-44]
// All guides meet at the elastic. The polar axis points back and slightly
// up. This also keeps the fibre coordinates continuous over the crown.
const lift=.32,back=Math.sqrt(1-lift*lift)
function sweep(a,t,lod,wisp=false,down=0){
 const u=abs(a)
 const tilt=curve(hairline,min(18,u/(10*rad)))*rad+
  (.006*sin(4*a)+.0035*sin(11*a)-.009*pulse((a+.18)*10)+.0023*cos(32*a))*(1-smooth(u/1.45))
 const X=sin(a)*cos(tilt),Y=sin(tilt),Z=cos(a)*cos(tilt)
 // Sweep up over the ear before turning back, keeping both temple
 // edges in the same order as they leave the hairline.
 const rise=.091*sin(a)*pulse((u-1.39)/.33)
 const angle=mix(atan2(X,back*Y+lift*Z),a,.67*smooth(t/.7))+sin(PI*t)*(.043*sin(2*a+.2)-rise)
 const arc=acos(lift*Y-back*Z)*(1-t)
 const x=sin(angle)*sin(arc),y=back*cos(angle)*sin(arc)+lift*cos(arc),z=lift*cos(angle)*sin(arc)-back*cos(arc)
 const waves=.47*cos(11*a+.6*t)+.26*sin(23*a+2*t)+.19*sin(33*a-3*t)
 const fade=smooth(t/.22)*(1-smooth((t-.72)/.28))
 const plump=pulse((PI-u)/.86)
 let depth=1.5+5.5*smooth(t/(lod<2?.23:.18))+waves*fade*1.14+2.7*plump*smooth(t/.14)
 depth+=12*smooth((t-.69)/.29)+[0,.62,2.4,4.4][lod]
 if(wisp)depth+=.39-.84*smooth(-t/.022)-1.5*smooth((t-.015)/.052)
 else depth-=[3.5,3.5,4.3,6.3][lod]*(1-smooth((t+.013)/.021))
 const r=radius(x,y,z)+depth
 const temple=2.7*pulse((u-1.29)/.17)*(1-smooth(t/.13))
 return new Vector3(x*r,1416+y*r-temple-down,33+z*r).multiplyScalar(.001)
}

// The generator builds the elastic and the animated fall separately.
// Keep their exact indices, skin weights and both relative morph targets.
// Connected components work with the meshopt-reordered crowd variants too.
function tailFaces(g){
 const {position:p}=g.attributes,idx=g.index.array
 const parent=Uint32Array.from({length:p.count},(_,i)=>i)
 function find(i){
  while(parent[i]!==i)i=parent[i]=parent[parent[i]]
  return i
 }
 for(let i=0;i<idx.length;i+=3){
  parent[find(idx[i])]=find(idx[i+1])
  parent[find(idx[i+1])]=find(idx[i+2])
 }
 const far=new Float32Array(p.count).fill(Infinity),near=new Float32Array(p.count).fill(-Infinity)
 for(let i=0;i<p.count;i++){
  const k=find(i),z=p.getZ(i)
  far[k]=min(far[k],z);near[k]=max(near[k],z)
 }
 const faces=[]
 for(let i=0;i<idx.length;i+=3){
  const k=find(idx[i])
  if(far[k]<-.14||near[k]<-.059)faces.push(idx[i],idx[i+1],idx[i+2])
 }
 return faces
}

export function finishPonytail(actor){
 const mesh=actor.rig.getObjectByName('Hair_pony')
 if(!mesh||mesh.userData.swept)return
 const old=mesh.geometry,lod=actor.detail
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 const g=new BufferGeometry(),idx=[],values={position:[],color:[],skinIndex:[],skinWeight:[],uv:[]}
 const ink=new Color('#94653e')
 const [cols,rows]=[[128,23],[52,11],[28,6],[17,4]][lod]
 const normal=new Vector3()
 function point(a,t,fibre=0,down=0){
  const v=sweep(a,t,lod,!!fibre,down)
  const k=values.position.length/3
  const shade=.68+.26*smooth(t/.25)+.14*pulse((t-.34-.05*sin(3*a))/.1)
   +(.076*sin(7*a+.75*t)+.06*cos(12*a+2*t)+.062*sin(22*a-t))*(1-smooth((t-.74)/.26))
  const edge=(fibre?.091:.28)*(1-smooth((t+.003)/(.020+.005*cos(23*a)+.002*sin(34*a))))
  const lum=fibre||shade
  values.position.push(v.x,v.y,v.z)
  values.skinIndex.push(head,0,0,0);values.skinWeight.push(1,0,0,0)
  values.color.push(lum*ink.r+edge,lum*ink.g+.68*edge,lum*ink.b+.43*edge)
  values.uv.push(1+a/PI+.006*sin(7*a+4*t)*sin(2*PI*t),.23+.76*max(0,t))
  return k
 }
 for(let r=0;r<=rows;r++){
  // Retain a close first ring on the simplified caps. A uniform grid
  // takes a chord through the forehead on the two lowest settings.
  const t=r===0?-.014:r===1?[.003,.021,.091,.192][lod]:
    lod===0?.014+.986*(r-2)/(rows-2):lod===1?.021+.979*(r-1)/(rows-1):r/rows
  for(let j=0;j<=cols;j++){
   const k=point(PI*(2*j/cols-1),t)
   if(r<rows&&j<cols){
    idx.push(k,k+1,k+cols+1)
    if(r+1<rows)idx.push(k+1,k+cols+2,k+cols+1)
   }
  }
 }
 if(!lod){
  // Fine, tapered short hairs run from the temples back into the comb.
  let seed=459
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const s of [-1,1])for(let i=0;i<101;i++){
   const temple=i>=75
   const root=temple?1.17+.19*rnd():1.28*(i+rnd())/75
   const start=-.004-(temple?.038:.017)*rnd()
   const bend=(temple?.052:.034)*(.5+rnd())
   const thick=.0029+.0036*rnd(),shade=.57+.39*rnd()
   const drop=temple?2+7.5*rnd()**2:0
   for(let j=0;j<=5;j++){
    const f=j/5,t=mix(start,.073,f)
    const a=s*(root+bend*sin(f*2.35)-.016*f*f)
    const w=thick*(.05+.95*sin(PI*f))
    const down=drop*(1-smooth(f/.7))
    const k=point(a-w,t,shade,down)
    point(a+w,t,shade,down)
    if(j<5)idx.push(k,k+1,k+2,k+1,k+3,k+2)
   }
  }
 }
 const count=values.position.length/3
 const lookup=new Map()
 for(const i of tailFaces(old)){
  if(!lookup.has(i)){
   lookup.set(i,values.position.length/3)
   for(const [key,data] of Object.entries(values)){
    const attr=old.attributes[key]
    for(let n=0;n<attr.itemSize;n++)data.push(attr.getComponent(i,n))
   }
  }
  idx.push(lookup.get(i))
 }
 for(const [key,data] of Object.entries(values)){
  const Attribute=key==='skinIndex'?Uint16BufferAttribute:Float32BufferAttribute
  g.setAttribute(key,new Attribute(data,old.attributes[key].itemSize))
 }
 g.setIndex(idx)
 g.computeVertexNormals()
 const n=g.attributes.normal
 for(let r=0;r<=rows;r++){
  const i=r*(cols+1)
  normal.fromBufferAttribute(n,i).add(new Vector3().fromBufferAttribute(n,i+cols)).normalize()
  n.setXYZ(i,normal.x,normal.y,normal.z);n.setXYZ(i+cols,normal.x,normal.y,normal.z)
 }
 for(let j=0;j<=cols;j++)n.setXYZ(rows*(cols+1)+j,0,lift,-back)
 for(const [i,k] of lookup){
  normal.fromBufferAttribute(old.attributes.normal,i)
  n.setXYZ(k,normal.x,normal.y,normal.z)
 }
 if(old.morphAttributes.position){
  g.morphTargetsRelative=true
  g.morphAttributes.position=old.morphAttributes.position.map(attr=>{
   const out=new Float32BufferAttribute(new Float32Array((count+lookup.size)*3),3)
   out.name=attr.name
   for(const [i,k] of lookup)out.setXYZ(k,attr.getX(i),attr.getY(i),attr.getZ(i))
   return out
  })
 }
 g.computeBoundingSphere();g.computeBoundingBox()
 mesh.geometry=g
 mesh.material.roughness=.68
 if(mesh.material.isMeshPhysicalMaterial)mesh.material.specularIntensity=.29
 actor.diagnostics.triangles+=(g.index.count-old.index.count)/3
 actor.diagnostics.hairTriangles=g.index.count/3
 old.dispose()
 mesh.userData.swept=true
}
