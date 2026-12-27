// The D16 moustache is a rolled surface rooted in the upper lip. Every
// sample uses the same barycentric weights for the rig and all expressions.
import * as T from 'three'

const {abs,min,max,sin,cos,sqrt,PI}=Math
function upperLip(geometry,eye){
 const p=geometry.attributes.position,index=geometry.index.array,faces=[]
 // Keep just the triangles close to the nose and the upper lip. Positions
 // are relative to the eyes and measured in millimetres for the pattern.
 const xyz=i=>[(p.getX(i)-eye.x)*1000,(eye.y-p.getY(i))*1000,(p.getZ(i)-eye.z)*1000]
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  if(abs(p.getX(a)-eye.x)>.069||abs(eye.y-p.getY(a)-.060)>.051||p.getZ(a)<eye.z-.008)continue
  const [x,y,z]=xyz(a),[x1,y1,z1]=xyz(b),[x2,y2,z2]=xyz(c)
  const ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,det=ux*vy-vx*uy
  if(abs(det)<1e-7)continue
  faces.push({a,b,c,x,y,z,z1,z2,ux,uy,vx,vy,det,lo:min(x,x1,x2),hi:max(x,x1,x2)})
 }
 return (x,y)=>{
  let best=-Infinity,weights
  for(const f of faces){
   if(x<f.lo||x>f.hi)continue
   const dx=x-f.x,dy=y-f.y
   const u=(dx*f.vy-dy*f.vx)/f.det,v=(f.ux*dy-f.uy*dx)/f.det,w=1-u-v
   if(min(w,u,v)<-1e-6)continue
   const z=f.z*w+f.z1*u+f.z2*v
   if(z<=best)continue
   best=z
   weights=[[f.a,w],[f.b,u],[f.c,v]]
  }
  return weights&&{z:best,weights}
 }
}

export function moustache(r,skin,eye,mouth){
 const src=skin.geometry,{skinWeight,skinIndex,position}=src.attributes
 const sample=upperLip(src,eye),low=position.count<4000
 const segments=low?24:56,sides=low?7:13
 const positions=[],indices=[],colours=[],joints=[],boneWeights=[],anchors=[],rows=[]
 const half=31.8*(1+.14*r.mouth)
 const height=mouth/69.8
 function point(x,y,z,weights,shade){
  const i=anchors.length
  anchors.push(weights)
  positions.push(eye.x+x*.001,eye.y-y*.001,eye.z+z*.001)
  colours.push(shade,shade,shade)
  const bones=new Map()
  for(const [id,bary] of weights)for(let k=0;k<4;k++){
   const j=skinIndex.getComponent(id,k),w=bary*skinWeight.getComponent(id,k)
   if(w>0)bones.set(j,(bones.get(j)||0)+w)
  }
  const rank=[...bones].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const sum=rank.reduce((s,x)=>s+x[1],0)
  for(let k=0;k<4;k++){
   joints.push(rank[k]?.[0]??0)
   boneWeights.push((rank[k]?.[1]??0)/sum)
  }
  return i
 }
 let prior
 for(let i=0;i<=segments;i++){
  const t=sin((i/segments-.5)*PI),u=abs(t),x=half*t
  // The valley narrows at the philtrum. The upper and lower curves
  // meet in a rounded taper just beyond each corner of the mouth.
  const part=Math.exp(-((u/.106)**2)),taper=sqrt(max(0,1-u*u))
  const centre=(58.8+9.85*u**2.23-.45*sin(PI*u)+.72*part+.12*t)*height
  const radius=(4.43-1.77*part)*taper*(1+.11*u-.12*u*u)
  const middle=sample(x,centre)
  if(!middle)return null
  const row=[]
  const tip=i===0||i===segments
  for(let k=0;k<(tip?1:sides);k++){
   const angle=(k/(sides-1)-.5)*3.49
   const v=sin(angle),round=cos(angle)
   const y=centre-radius*v
   const root=sample(x,y)||middle
   // The outer fibres move together. Their roots stay on the original
   // surface, including during visemes and the asymmetry of a wide smile.
   const q=max(0,round)*.54
   const weights=[...root.weights.map(([a,b])=>[a,b*(1-q)]),...middle.weights.map(([a,b])=>[a,b*q])]
   const grain=low?0:cos(40*u+3.1*v+.38*sin(11*u))*sin(PI*u)**.45
   const roll=round*(4.6-.81*part+.20*grain)*taper
   const z=root.z+roll+(tip?.02:.24*taper)
   const shade=(.71+.47*max(0,round)+.27*v+.32*grain)*(1-.16*part)
   row.push(point(x,y,z,weights,shade))
  }
  if(prior)for(let k=0;k<sides-1;k++){
   if(prior.length===1)indices.push(prior[0],row[k],row[k+1])
   else if(tip)indices.push(prior[k],row[0],prior[k+1])
   else indices.push(prior[k],row[k],prior[k+1],row[k],row[k+1],prior[k+1])
  }
  rows.push(row)
  prior=row
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(boneWeights,4))
 g.setIndex(indices)
 g.computeVertexNormals()
 // Soften the displacement along each tuft. In particular, the source
 // smile lifts one corner of a single cheek triangle very abruptly.
 const neighbours=rows.map((row,i)=>{
  const x=positions[row[0]*3]
  const band=rows.map(other=>{
   const dx=(x-positions[other[0]*3])/.0048
   return [other,Math.exp(-.5*dx*dx)]
  }).filter(([,w])=>w>.01)
  const total=band.reduce((s,[,w])=>s+w,0)
  return band.map(([other,w])=>[other,w/total])
 })
 g.morphAttributes.position=src.morphAttributes.position.map((attr,key)=>{
  const delta=new Float32Array(anchors.length*3)
  for(let i=0;i<anchors.length;i++)for(const [id,w] of anchors[i]){
   delta[i*3]+=w*attr.getX(id)
   delta[i*3+1]+=w*attr.getY(id)
   delta[i*3+2]+=w*attr.getZ(id)
  }
  const smile=key===skin.morphTargetDictionary.mouthSmile
  const soft=delta.slice()
  for(let i=0;i<rows.length;i++){
   const row=rows[i]
   for(let axis=0;axis<3;axis++){
    let centre=0
    for(const [other,w] of neighbours[i]){
     const id=other[(other.length-1)/2]
     centre+=delta[id*3+axis]*w
    }
    const influence=smile||low?.73:.46
    for(const id of row){
     const idx=id*3+axis
     soft[idx]=delta[idx]*(1-influence)+centre*influence
     if(smile&&axis===1)soft[idx]*=.83
    }
   }
  }
  const a=new T.BufferAttribute(soft,3)
  a.name=attr.name
  return a
 })
 g.morphTargetsRelative=true
 const mat=new T.MeshStandardMaterial({name:'Zarost',color:new T.Color(r.hairColor).multiplyScalar(1.05),roughness:.80,vertexColors:true,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(g,mat)
 mesh.name='Beard'
 mesh.bind(skin.skeleton,new T.Matrix4())
 mesh.morphTargetDictionary={...skin.morphTargetDictionary}
 return mesh
}
