import * as T from 'three'
import {surfaceFit} from './surface-fit.mjs'
const {sin,cos,PI}=Math,tau=2*PI,V=(...a)=>new T.Vector3(...a)
const paths={
 ring:[[0,1151,81],[20,1154,79],[41,1161,69],[58,1173,49],[68,1180,20],[65,1185,-11],[51,1187,-30],[30,1188,-40],[0,1188,-44]],
 crescent:[[0,1139,101],[19,1166,87],[37,1192,73],[55,1217,57],[68,1238,19],[58,1241,-18],[29,1241,-39],[0,1241,-42]]
}
export function fitNecklace(actor,style){
 const l=actor.detail,short=style==='ring',count=[42,27,19,14][l],sides=[6,4,4,3][l]
 const contact=surfaceFit(actor,m=>/^(Cera|Góra • (jersey|tee)|Lamówka dekoltu|7e2320|999893)$/.test(m.material.name),1100,1260,100)
 const vertices=[],indices=[],weight=[],joint=[],shades=[]
 const anchors=[]
 const chest=actor.skeleton.bones.findIndex(b=>b.name==='Spine2')
 const clearance=[2.7,3.85,4,4.4][l]
 for(const sign of [-1,1]){
  const curve=new T.CatmullRomCurve3(paths[style].map(([x,y,z])=>V(sign*x,y,z)))
  const samples=[]
  for(let i=0;i<=count;i++){
   const t=i/count,p=curve.getPointAt(t)
   const top=T.MathUtils.smoothstep(t,.13,.48)
   const dir=V(p.x*.005,(short?.71:.43)+top*1.03,(p.z-12)/74).normalize()
   const found=contact(p,dir,25)
   const q=(found?.point??p).addScaledVector(dir,clearance)
   // The folded rim moves forward as the rider looks up. Span that
   // ridge instead of wrapping the individual facets of the low LODs.
   if(!short&&l){
    const lip=[0,8.2,10.8,10.4][l]*Math.exp(-(((t-.375)/.155)**2))
    q.z+=lip
    q.y+=.45*lip
   }
   samples.push({point:q,limit:q.clone(),weights:found?.weights??[[chest,1]],dir})
  }
  // Relax sudden steps at the raised collar without pulling the chain
  // inside it. The two halves meet at the bail and at the rear clasp.
  for(let k=0;k<12;k++){
   const prev=samples.map(s=>s.point.clone())
   for(let i=1;i<count;i++){
    const {dir,point,limit}=samples[i]
    const move=prev[i-1].lerp(prev[i+1],.5).sub(point)
    point.addScaledVector(move,.63)
    const gap=limit.clone().sub(point).dot(dir)
    if(gap>0)point.addScaledVector(dir,gap)
   }
  }
  anchors.push(samples)
 }
 function tube(samples,thickness,ref){
  const n=samples.length-1
  for(let i=0;i<=n;i++){
   const {point:p,weights}=samples[i]
   const tangent=samples[Math.min(n,i+1)].point.clone().sub(samples[Math.max(0,i-1)].point).normalize()
   const side=ref.clone().cross(tangent).normalize()
   const up=tangent.clone().cross(side)
   for(let j=0;j<sides;j++){
    const a=tau*j/sides,k=vertices.length/3
    const radius=thickness*(1+.07*cos(i*PI))
    const q=p.clone().addScaledVector(side,radius*cos(a)).addScaledVector(up,radius*sin(a))
    vertices.push(q.x*.001,q.y*.001,q.z*.001)
    for(let b=0;b<4;b++){
     joint.push(weights[b]?.[0]??0)
     weight.push(weights[b]?.[1]??0)
    }
    const tone=.9+.1*sin(i*2.7+j*.53)
    shades.push(tone,tone,tone)
    if(i){
     const u=j===sides-1?k-j:k+1
     indices.push(k-sides,u-sides,k,u-sides,u,k)
    }
   }
  }
 }
 for(const samples of anchors)tube(samples,[.96,1.08,1.24,1.48][l],V(0,1,0))
 const pendantStart=vertices.length/3
 const {point:start,weights}=anchors[0][0]
 // Measure the local chest slope all the way down to the lower edge.
 // Keep the pendant rigid, even if it straddles the collar and print.
 let tilt=.32
 const forward=V(0,0,1)
 for(let drop=4;drop<=(short?16:21);drop+=2){
  for(const x of [-5,0,5]){
   const p=start.clone().add(V(x,-drop,0))
   const hit=contact(p,forward,42)
   if(hit)tilt=Math.max(tilt,(hit.point.z+clearance-start.z)/drop)
  }
 }
 const down=V(0,-1,tilt).normalize()
 // A small vertical eye connects the visible pendant to the chain.
 const pendant=(steps,fn,r,axis=V(0,0,1))=>tube(Array.from({length:steps+1},(_,i)=>{
  const [x,y,z]=fn(i/steps)
  return {point:start.clone().add(V(x,0,z)).addScaledVector(down,-y),weights}
 }),r,axis)
 pendant(l?7:13,u=>[1.9*sin(u*tau),-1.6+1.9*cos(u*tau),.6],.78)
 if(short)pendant(l?13:24,u=>[5.65*sin(u*tau),-8.9+5.75*cos(u*tau),.75],1.22)
 else pendant(l?17:34,u=>[9.6*sin((u-.5)*4.29),-13+9.6*cos((u-.5)*4.29),.72],1.59)
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',vertices,3],['skinWeight',weight,4],['color',shades,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));g.setIndex(indices);g.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({name:short?'Łańcuszek • złoto':'Naszyjnik',color:short?0xf4bf71:0xb5ab96,
  metalness:.7,roughness:.27,vertexColors:true,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(g,mat)
 mesh.name=short?'B10_Łańcuszek':'D09_Naszyjnik'
 mesh.userData.pendantStart=pendantStart
 if(short)mesh.userData.marysia='necklace'
 mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
 mesh.bind(actor.skeleton,new T.Matrix4());actor.rig.add(mesh)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=indices.length/3
 return mesh
}

