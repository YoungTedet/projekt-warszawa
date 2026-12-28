import {BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,MeshStandardMaterial,SkinnedMesh,SRGBColorSpace,Uint16BufferAttribute} from 'three'
import {pivot} from '../../sculpt.mjs'

function dial(){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256)
 ctx.translate(128,128)
 ctx.fillStyle='#c8fd1e';ctx.beginPath();ctx.arc(0,0,115,0,2*Math.PI);ctx.fill()
 ctx.strokeStyle='#21313b';ctx.lineWidth=7
 ctx.beginPath();ctx.arc(0,0,96,Math.PI*.67,Math.PI*2.35);ctx.stroke()
 ctx.strokeStyle='#086f67';ctx.lineWidth=9
 ctx.beginPath();ctx.arc(0,0,96,Math.PI*.67,Math.PI*1.72);ctx.stroke()
 ctx.fillStyle='#152032';ctx.textAlign='center'
 ctx.font='bold 59px Arial,sans-serif';ctx.fillText('4:38',0,18,162)
 ctx.font='bold 20px Arial,sans-serif';ctx.fillText('MIN / KM',0,47)
 ctx.beginPath();ctx.moveTo(-26,-43);ctx.lineTo(-9,-43);ctx.lineTo(-4,-56)
 ctx.lineTo(3,-34);ctx.lineTo(8,-43);ctx.lineTo(26,-43)
 ctx.lineWidth=4;ctx.stroke()
 const map=new CanvasTexture(canvas)
 map.colorSpace=SRGBColorSpace
 map.flipY=false;map.name='D01 • Tempo'
 return map
}

// Build the watch in the hand's anatomical frame so the dial stays on the
// back of the left wrist, even where the distant rig has a different reach.
export function watch(actor){
 if(actor.detail>=2)return
 const sk=actor.skeleton
 const root=pivot(sk,'LeftHand'),axis=pivot(sk,'LeftForeArm').sub(root).normalize()
 const normal=axis.clone().cross(pivot(sk,'LeftHandPinky1').sub(pivot(sk,'LeftHandIndex1'))).normalize()
 if(normal.x<0)normal.negate()
 const across=normal.clone().cross(axis).normalize()
 const arm=sk.bones.findIndex(b=>b.name==='LeftForeArm')
 const hand=sk.bones.findIndex(b=>b.name==='LeftHand')
 const position=[],color=[],uv=[],skinIndex=[],skinWeight=[],indices=[]
 const n=actor.detail?14:28
 const ink=new Color('#1c222b'),edge=new Color('#495565'),bezel=new Color('#121923'),accent=new Color('#b5e825')
 const map=dial()
 function vertex(x,y,z,c,u=.01,v=.01){
  const k=position.length/3
  const p=root.clone().addScaledVector(axis,(x+29)*.001).addScaledVector(across,(y-1)*.001).addScaledVector(normal,z*.001)
  position.push(p.x,p.y,p.z)
  color.push(c.r,c.g,c.b)
  uv.push(u,v);skinIndex.push(arm,hand,0,0)
  skinWeight.push(.96,.04,0,0)
  return k
 }
 function ring(fn){
  return Array.from({length:n},(_,i)=>fn(Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n),i))
 }
 function join(a,b){
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   indices.push(a[i],a[j],b[i],b[i],a[j],b[j])
  }
 }
 let prev
 for(const [x,r,c] of [[-11,0,ink],[-11,2,edge],[-9,2,ink],[9,2,ink],[11,2,edge],[11,0,ink]]){
  const loop=ring((a,b)=>vertex(x,a*(19.8+r+.06*x),b*(17.9+r+.064*x),c))
  if(prev)join(prev,loop)
  prev=loop
 }
 prev=null
 for(const [z,r,c] of [[13,16,ink],[17,19,ink],[22,19,edge],[24,18,bezel],[24,16,bezel],[24,15,accent]]){
  const loop=ring((a,b)=>vertex(a*r,b*r,z,c))
  if(prev)join(prev,loop)
  prev=loop
 }
 const face=map?new Color('#ffffff'):accent
 const center=vertex(0,0,24,face,.5,.5)
 const rim=ring((a,b)=>vertex(a*15,b*15,24,face,.5+b*.435,.5-a*.435))
 for(let i=0;i<n;i++)indices.push(center,rim[i],rim[(i+1)%n])
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(position,3))
 g.setAttribute('color',new Float32BufferAttribute(color,3))
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setAttribute('skinWeight',new Float32BufferAttribute(skinWeight,4))
 g.setAttribute('skinIndex',new Uint16BufferAttribute(skinIndex,4))
 g.setIndex(indices);g.computeVertexNormals()
 const mat=new MeshStandardMaterial({name:'Zegarek • Tempo',roughness:.43,vertexColors:true,side:DoubleSide,map})
 if(map)mat.addEventListener('dispose',()=>map.dispose())
 const mesh=new SkinnedMesh(g,mat)
 mesh.name='D01_Zegarek_Tempo'
 let body
 actor.rig.traverse(m=>{if(m.material?.name==='Cera')body=m})
 mesh.bind(sk,body.bindMatrix)
 mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
 body.parent.add(mesh)
 actor.diagnostics.draws++
 actor.diagnostics.triangles+=indices.length/3
}
