import {BufferGeometry,DoubleSide,Float32BufferAttribute,Uint16BufferAttribute,Ray,Triangle,Vector3} from 'three'
import {shape} from '../../sculpt.mjs'

// Cross sections of Sara's torso in bind space, in mm. Each row describes
// a pair of panels. Their side seam only splits at the bottom of the armhole.
const rows=[
 [982,[0,24,46,61,73,82,88,90],[103,101,96,88,76,61,44,26],[-27,-30,-28,-23,-15,-4,10,26]],
 [1000,[0,25,48,64,76,86,92,94],[107,105,99,89,77,62,47,26],[-31,-34,-32,-28,-22,-9,7,26]],
 [1030,[0,27,51,70,83,94,100,103],[115,113,112,101,89,75,56,25],[-39,-42,-44,-38,-34,-22,-1,25]],
 [1050,[0,30,55,73,91,100,107,110],[114,114,125,126,116,100,73,25],[-43,-47,-52,-48,-43,-35,-16,25]],
 [1067,[0,30,57,79,95,105,110,113],[115,117,131,133,121,98,70,25],[-47,-49,-58,-55,-46,-40,-20,25]],
 [1090,[0,30,57,79,94,103,109,114],[114,118,129,126,114,91,66,25],[-53,-56,-64,-62,-54,-40,-18,25]],
 [1102,[0,30,57,78,92,100,104,108],[111,115,123,118,109,97,85,72],[-55,-57,-65,-63,-56,-51,-43,-32]],
 [1120,[0,27,53,72,85,92,98,102],[105,108,111,108,104,99,93,82],[-56,-59,-67,-67,-63,-59,-55,-50]],
 [1140,[0,22,44,63,78,89,96,100],[96,98,98,94,93,91,87,82],[-55,-58,-64,-66,-63,-61,-58,-55]]
]
function sample(arr,u){
 const i=Math.floor(u),t=u-i
 if(!t)return arr[i]
 const a=arr[i-1]??arr[0],b=arr[i],c=arr[i+1],d=arr[i+2]??c
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}

function samples(mesh){
 const {position,skinWeight,skinIndex}=mesh.geometry.attributes
 return Array.from({length:position.count},(_,i)=>{
  const p=new Vector3().fromBufferAttribute(position,i).multiplyScalar(1000)
  p.bones=[]
  for(let k=0;k<4;k++){
   const w=skinWeight.getComponent(i,k)
   if(w>0)p.bones.push([skinIndex.getComponent(i,k),w])
  }
  return p
 })
}

// Project the straps onto actual shoulders. Interpolating the same skinning
// weights as the body at each hit keeps them attached in a running pose.
function surface(skin){
 const pts=samples(skin),idx=skin.geometry.index.array,tris=[]
 for(let i=0;i<idx.length;i+=3){
  const tri=[pts[idx[i]],pts[idx[i+1]],pts[idx[i+2]]]
  if(tri.some(a=>a.y>=1070&&a.y<=1270&&Math.abs(a.x)<150))tris.push(tri)
 }
 return (x,y,z,angle,offset)=>{
  const dir=new Vector3(0,Math.sin(angle),Math.cos(angle))
  const org=new Vector3(x,y,z).addScaledVector(dir,180)
  const ray=new Ray(org,dir.clone().negate()),p=new Vector3(),q=new Vector3()
  let hit,dist=157
  for(const tri of tris){
   if(!ray.intersectTriangle(...tri,false,p))continue
   const gap=p.distanceTo(org)
   if(gap<dist){dist=gap;hit=tri;q.copy(p)}
  }
  if(!hit)return null
  const w=Triangle.getBarycoord(q,...hit,p).toArray(),bones=new Map()
  hit.forEach((v,i)=>{for(const [id,b] of v.bones)bones.set(id,(bones.get(id)||0)+w[i]*b)})
  q.bones=[...bones].sort((a,b)=>b[1]-a[1]).slice(0,4)
  return q.addScaledVector(dir,offset)
 }
}

export function sportTop(actor){
 let skin,top,trim
 actor.rig.traverse(m=>{
  if(m.material?.name==='Góra • bra')top=m
  if(m.material?.name==='Cera')skin=m
  if(m.material?.name==='9f9e96')trim=m
 })
 if(!top||!skin)throw Error('D01: missing top or body')
 if(trim){
  actor.diagnostics.draws--
  actor.diagnostics.triangles-=trim.geometry.index.count/3
  trim.removeFromParent()
  trim.geometry.dispose()
  trim.material.dispose()
 }
 const original=samples(top),project=surface(skin)
 const position=[],color=[],uv=[],skinIndex=[],skinWeight=[],indices=[]
 const detail=actor.detail,steps=[3,2,1,1][detail],arcs=[20,13,9,7][detail]
 const padding=[0,1.3,3,5][detail]
 const shared=new Map()
 function add(p,u,shade=1,key){
  if(key&&shared.has(key))return shared.get(key)
  const index=position.length/3
  if(key)shared.set(key,index)
  const {x,y,z}=p
  if(!p.bones){
   let d=Infinity
   for(const a of original){
    const dd=a.distanceToSquared(p)
    if(dd<d){d=dd;p.bones=a.bones}
   }
  }
  const total=p.bones.reduce((sum,b)=>sum+b[1],0)
  for(let i=0;i<4;i++){
   const [id,w]=p.bones[i]||[0,0]
   skinIndex.push(id)
   skinWeight.push(w/total)
  }
  position.push(x*.001,y*.001,z*.001)
  color.push(shade,shade,shade)
  // Give the paper a constant width, independent of the side shaping.
  const paper=Math.max(0,Math.min(1,(.195-Math.abs(u-.5))/.075))
  uv.push(u+paper*(.5+.00165*x-u),.41-(y-994)*.00136)
  return index
 }
 function connect(a,b,normal){
  for(let j=1;j<b.length;j++){
   const x=a[j-1],y=a[j],z=b[j-1],w=b[j]
   if(normal>0)indices.push(x,y,z,y,w,z)
   else indices.push(x,z,y,y,z,w)
  }
 }
 for(const sign of [-1,1]){
  const width=(col,front)=>.5+sign*(front?.04*col:.28+.03*(7-col))
  const strap=(j,step)=>{
   const u=j/(4*steps),x=sign*(60+36*u),t=step/arcs,angle=.19+(Math.PI-.88)*t
   const p=project(x,1150,4,angle,4.2+padding*.7)||
    new Vector3(x,1150+(81-12*u)*Math.sin(angle),4+(Math.cos(angle)>0?80:63)*Math.cos(angle))
   const col=3+4*u
   return add(p,width(col,true)*(1-t)+width(col,false)*t,u===0||u===1?.78:1)
  }
  const ends=[]
  for(const facing of [1,-1]){
   const front=facing===1
   let prev
   for(let i=0;i<rows.length;i++){
    const [y,xs,zf,zb]=rows[i],curr=[]
    for(let j=0;j<=7*steps;j++){
     const u=j/steps,x=sign*sample(xs,u),z=sample(front?zf:zb,u)
     const key=!j&&front?'c'+i:u===7&&i<=5?sign+'s'+i:null
     const drape=.55*Math.sin(.12*x+.038*y)*Math.min(1,Math.abs(x)/70)
     const fold=y<1050?.94*Math.sin(.19*x+.046*y)+drape:drape
     const ease=padding*(i>3?1-Math.max(0,u-4)/4:1)
     const hem=i===5?Math.max(0,u-5)*1.5:0
     const p=new Vector3(x*(1+ease*.006+fold*.004),y+(i?drape:0)-hem,z+(z-22)*(ease*.012+fold*.009))
     if(!front&&i>=7){
      const skin=project(x,y,4,Math.PI,4.6+padding)
      if(skin){p.z=Math.min(skin.z,p.z);p.bones=skin.bones}
     }
     curr.push(add(p,width(u,front),!i?.86:u===7&&i>=5?.82:1,key))
    }
    if(prev)connect(prev,curr,sign*facing)
    prev=curr
   }
   if(!front){
    const bridge=[]
    for(let j=0;j<=7*steps;j++){
     const u=j/steps,x=sign*sample([0,21,42,61,75,86,94,98],u)
     const p=project(x,1160,4,Math.PI,5+padding)||new Vector3(x,1160,-62-padding)
     bridge.push(add(p,width(u,false),u===7?.86:1))
    }
    connect(prev,bridge,sign*facing)
    prev=bridge
   }
   const curr=[]
   for(let j=0;j<3*steps;j++){
    const u=j/(3*steps),x=sign*60*u,y=front?1150+13*u*u:1176+12*u*u
    const p=project(x,y,4,front?0:Math.PI,4.5+padding*.7)||
     new Vector3(x,y,front?92-11*u:-48-8*u)
    curr.push(add(p,width(j/steps,front),.86,j||!front?null:'neck'))
   }
   const end=Array.from({length:4*steps+1},(_,j)=>strap(j,front?0:arcs))
   ends.push(end)
   connect(prev,curr.concat(end),sign*facing)
  }
  let prev=ends[0]
  for(let i=1;i<=arcs;i++){
   const curr=i===arcs?ends[1]:Array.from({length:4*steps+1},(_,j)=>strap(j,i))
   connect(prev,curr,sign)
   prev=curr
  }
 }
 const g=new BufferGeometry()
 // Soft piping follows each open edge of the garment, including the neck,
 // armholes and the elastic band. Each bead inherits its parent's weights.
 if(detail<2){
  const edges=new Map(),normal=[]
  const xyz=i=>new Vector3().fromArray(position,3*i)
  for(let i=0;i<position.length/3;i++)normal.push(new Vector3())
  for(let i=0;i<indices.length;i+=3){
   const [a,b,c]=indices.slice(i,i+3)
   const n=Triangle.getNormal(xyz(a),xyz(b),xyz(c),new Vector3())
   for(const [u,v] of [[a,b],[b,c],[c,a]]){
    normal[u].add(n)
    if(!edges.delete(v+'_'+u))edges.set(u+'_'+v,[u,v])
   }
  }
  const border=new Map()
  for(const [a,b] of edges.values()){
   if(position[3*a]===0&&position[3*b]===0)continue
   const dir=xyz(b).sub(xyz(a)).normalize()
   for(const k of [a,b]){
    if(!border.has(k))border.set(k,new Vector3())
    border.get(k).add(dir)
   }
  }
  const rings=new Map(),sides=detail?3:6
  for(const [k,tangent] of border){
   const p=xyz(k),n=normal[k].normalize()
   const outward=tangent.cross(n).normalize(),ring=[]
   for(let j=0;j<sides;j++){
    const theta=Math.PI*2*j/sides
    const a=1.8*Math.sin(theta),b=1.75*Math.cos(theta)+.4
    const point=p.clone().addScaledVector(outward,a*.001).addScaledVector(n,b*.001)
    ring.push(position.length/3)
    position.push(...point.toArray())
    skinIndex.push(...skinIndex.slice(k*4,k*4+4))
    skinWeight.push(...skinWeight.slice(k*4,k*4+4))
    color.push(1,1,1)
    uv.push(.51,.035)
   }
   rings.set(k,ring)
  }
  for(const [a,b] of edges.values()){
   if(position[3*a]===0&&position[3*b]===0)continue
   const u=rings.get(a),v=rings.get(b)
   for(let j=0;j<sides;j++){
    const k=(j+1)%sides
    indices.push(u[j],u[k],v[j],v[j],u[k],v[k])
   }
  }
 }
 g.setAttribute('position',new Float32BufferAttribute(position,3))
 g.setAttribute('color',new Float32BufferAttribute(color,3))
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setAttribute('skinWeight',new Float32BufferAttribute(skinWeight,4))
 g.setAttribute('skinIndex',new Uint16BufferAttribute(skinIndex,4))
 g.setIndex(indices)
 g.computeVertexNormals()
 const normals=g.attributes.normal
 for(let i=0;i<normals.count;i++){
  if(position[3*i]===0&&position[3*i+2]<0)normals.setX(i,0)
 }
 g.normalizeNormals()
 g.computeBoundingSphere()
 actor.diagnostics.triangles+=(indices.length-top.geometry.index.count)/3
 top.geometry.dispose()
 top.geometry=g
 top.material.vertexColors=true
 top.material.side=DoubleSide
 top.material.normalMap=null
 // The coarse source has a much wider chest than the near one. Only
 // compress points inside the covered region, with a soft transition.
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 shape(skin.geometry,(x,y,z,p)=>{
  const mask=smooth((y-.974)/.026)*smooth((1.158-y)/.052)*
   smooth((.145-Math.abs(x))/.032)
  const fit=mask*(detail===0?.077:.162)
  return p.set(x*(1-fit*.77),y,z-(z-.018)*fit)
 })
}
