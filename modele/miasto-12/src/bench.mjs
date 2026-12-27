import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

// Jeden fotel z trybuny P01/03. Współrzędne w metrach, podłoga Y=0,
// osoba patrzy w stronę +Z. Profil dla pozy sitting z biodrami na Y=0,573.
function shell(back,trim){
 const g=new T.BoxGeometry(2,2,2,12,12,4)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),v=p.getY(i)
  const d=p.getZ(i)
  // Oparcie ma większy łuk u góry niż przy zawiasie.
  const radius=back&&v>0?.69:.23
  const side=Math.abs(x)-1+radius,end=Math.abs(v)-1+radius
  if(side>0&&end>0){
   const f=Math.max(side,end)/Math.hypot(side,end)-1
   x+=Math.sign(x)*side*f;v+=Math.sign(v)*end*f
  }
  const bevel=1-.027*d*d
  x*=(trim?.243:.232)*bevel
  v*=bevel
  const curve=(x/.235)**2
  if(back){
   const y=.732+v*(trim?.263:.253)
   const z=-.146-.375*(y-.482)+.023*curve+(trim?-.048+.016*d:-.018+.018*d)
   p.setXYZ(i,x,y,z)
  }else{
   const z=.059-v*(trim?.226:.219)
   const y=.468+.014*curve+.005*v*v+(trim?-.067+.015*d:-.027+.027*d)
   p.setXYZ(i,x,y,z)
  }
 }
 g.deleteAttribute('normal');g.deleteAttribute('uv')
 const plate=mergeVertices(g)
 plate.computeVertexNormals()
 return plate
}

export function stadiumBench(){
 const bench=new T.Group()
 bench.name='Fotel stadionowy'
 function part(name,items,color,roughness,metalness=0){
  const g=mergeGeometries(items.map(geo=>{
   geo.deleteAttribute('uv')
   return geo.index?geo.toNonIndexed():geo
  }))
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({name,color,roughness,metalness}))
  if(name==='Jasne siedzisko i oparcie'){
   // Soft contact darkening on the cushions only while the seat is occupied.
   const p=g.attributes.position,colours=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const radial=(x/.171)**2
    const d=y>.5?radial+((y-.703)/.238)**2:radial+((z-.024)/.174)**2
    const shade=1-.76*Math.exp(-d*d)
    colours.fill(shade,3*i,3*i+3)
   }
   g.setAttribute('color',new T.BufferAttribute(colours,3))
   mesh.material.vertexColors=true
  }
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
  bench.add(mesh)
 }
 const box=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
 const disc=(x,y,z,r,d)=>new T.CylinderGeometry(r,r,d,20).rotateZ(Math.PI/2).translate(x,y,z)
 const frame=[box(0,.357,.026,.478,.056,.076)],caps=[]
 for(const s of [-1,1]){
  const x=s*.175
  frame.push(box(x,.009,.025,.093,.018,.235),box(x,.176,.025,.044,.329,.065),
   box(x,.372,.042,.034,.054,.343),box(s*.212,.392,-.096,.045,.086,.164),
   new T.BoxGeometry(.036,.168,.042).rotateX(-.356).translate(.211*s,.465,-.174),
   disc(s*.232,.436,-.134,.051,.041))
  caps.push(disc(s*.254,.436,-.134,.019,.006))
  for(const z of [-.061,.112])caps.push(new T.CylinderGeometry(.008,.009,.007,6).translate(x,.021,z))
 }
 part('Jasne siedzisko i oparcie',[shell(false,false),shell(true,false)],0xe8e8da,.58)
 part('Grafitowy korpus',[shell(false,true),shell(true,true)],0x292d2d,.56)
 part('Stelaż',frame,0x151918,.48,.32)
 part('Okucia',caps,0x606465,.37,.63)
 return bench
}
