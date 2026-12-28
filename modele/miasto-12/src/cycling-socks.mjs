import * as T from 'three'
import {pivot} from './sculpt.mjs'

const {sin,cos,min,max,PI,round}=Math
const TAU=2*PI
function knit(l,road){
 const n=[512,256,128,64][l],pixels=new Uint8Array(4*n*n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n
  const rib=v>.88?74:v>.38?108:92
  const course=sin((v*124+u)*TAU)
  const texture=l<2?(.049*cos(TAU*u*rib+.52*course)+.024*course):0
  const piping=v>.967&&v<.976||v>.879&&v<.887
  const panel=v>.55&&v<.87&&Math.abs(u-.5)<.088+.013*cos(v*27)
  const shade=(1+texture)*(piping?.78:panel?.944:1)
  const col=road?[244,245,248]:[234,229,212]
  for(let i=0;i<3;i++)pixels[4*(y*n+x)+i]=Math.min(255,round(col[i]*shade))
  pixels[4*(y*n+x)+3]=255
 }
 const map=new T.DataTexture(pixels,n,n)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true
 return map
}

// Wysokość, środek Z, przesunięcie w bok, promień poprzeczny i podłużny,
// kąt przekroju i udział kości podudzia. Wymiary w mm, przed skalą postaci.
const roadCalf=[
 [50,16,0,31,34,90,.18],[66,16,0,30,34,90,.46],[84,16,-1,28,30,90,.8],
 [105,16,-1,27,30,90,1],[128,16,-1,28,31,90,1],[156,15,-2,31,34,90,1],
 [177,14,-3,34,38,90,1],[197,14,-3,36,39,90,1],[201,14,-3,36,40,90,1],
 [204,14,-3,38,41,90,1],[220,14,-3,39,43,90,1],[222,14,-3,38,42,90,1],[222,14,-3,26,29,90,1]]
const trailCalf=[
 [59,17,0,32,36,90,.13],[80,17,0,34,37,90,.36],[102,16,-1,32,36,90,.78],
 [123,15,-3,32,36,90,.96],[146,14,-5,35,39,90,1],[163,13,-6,39,42,90,1],
 [184,11,-7,42,45,90,1],[208,9,-9,45,49,90,1],[219,8,-9,46,49,90,1],
 [224,8,-9,49,52,90,1],[246,7,-10,50,53,90,1],[248,7,-10,49,52,90,1],[248,7,-10,34,37,90,1]]
const foot=[
 [30,164,-7,0,0,0,0],[28,158,-6,19,10,0,0],[25,146,-3,32,16,0,0],
 [24,128,4,40,20,0,0],[28,103,4,38,24,0,0],[31,84,3,33,26,4,0],
 [34,58,1,29,29,16,0],[33,35,0,29,32,34,.02],[35,22,0,30,37,57,.08]]
export function cyclingSocks(actor,road,shoes){
 const {rig,skeleton:sk,detail:l}=actor
 const pos=[],rgb=[],uv=[],joints=[],weights=[],ix=[]
 const n=[24,12,8,6][l]
 const calf=road?roadCalf:trailCalf
 // Dolny brzeg skóry jest schowany pod mankietem. Wspólna kość
 // zapobiega wychodzeniu łydki przez dzianinę podczas siadania.
 rig.traverse(m=>{
  if(!m.isSkinnedMesh||m.material.name!=='Cera')return
  const {position:p,skinIndex:si,skinWeight:sw}=m.geometry.attributes
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)*1000,limit=calf[10][0]
   if(y>limit+51)continue
   const dir=p.getX(i)>0?1:-1
   const ankle=pivot(sk,(dir>0?'Left':'Right')+'Foot')
   const [,,dx,rx,rz]=calf[8]
   const x0=ankle.x+dir*dx*.001,z0=calf[8][1]*.001
   const x=p.getX(i)-x0,z=p.getZ(i)-z0
   const radius=Math.hypot(x*1000/rx,z*1000/rz)
   const mask=min(1,max(0,(limit+22-y)/22))
   const scale=1-mask*max(0,1-(.81-l*.04)/max(.001,radius))
   p.setX(i,x0+x*scale);p.setZ(i,z0+z*scale)
   if(y<=limit+34){
    si.setXYZW(i,sk.bones.findIndex(b=>b.name===(dir>0?'LeftLeg':'RightLeg')),0,0,0)
    sw.setXYZW(i,1,0,0,0)
   }
  }
  p.needsUpdate=si.needsUpdate=sw.needsUpdate=true
 })
 const rowList=calf.filter((row,i)=>l===0||[0,2,5,9,10,12].includes(i)||l===1&&i===7)
 if(road)rowList.unshift(...foot.filter((row,i)=>!l||i%2===0))
 for(const s of [-1,1]){
  const side=s>0?'Left':'Right'
  const joint=name=>sk.bones.findIndex(b=>b.name===side+name)
  const ankle=pivot(sk,side+'Foot'),f=joint('Foot'),b=joint('Leg')
  let last
  for(const row of rowList){
   const [y,z,x,rx,rz,degrees,t]=row,a=degrees*PI/180
   const sole=degrees<90,top=calf.indexOf(row)>=9,ring=[]
   for(let i=0;i<=n;i++){
    const u=i/n,theta=u*TAU
    const wrinkle=!road&&!l&&y>=105&&!top
    const phase=y*.18+1.24*sin(2*theta+.6*s)+.6*cos(3*theta-y*.02)
    const fold=wrinkle?2.45*sin(phase)+1.4*cos(2*phase):road&&y>155&&!sole?1.45:0
    const dy=wrinkle?3.5*sin(2*theta+y*.014):0
    const c=cos(theta),p=sin(theta)
    ring.push(pos.length/3)
    pos.push(ankle.x+s*(x+(rx+fold)*p)*.001,(y+dy-(rz+fold)*c*cos(a))*.001,(z-(rz+fold)*c*sin(a))*.001)
    const shade=(wrinkle?.925+.03*fold:1)*(row===calf.at(-1)?.75:1)
    rgb.push(shade,shade,shade)
    uv.push(u,sole?.32*(164-z)/148:.32+.68*(y-calf[0][0])/(calf.at(-1)[0]-calf[0][0]))
    joints.push(f,b,0,0);weights.push(1-t,t,0,0)
   }
   if(last)for(let j=0;j<n;j++){
    const [a,b,c,d]=[last[j],last[j+1],ring[j],ring[j+1]]
    if(s===1){if(row!==(l ? foot[2] : foot[1]))ix.push(a,b,c);ix.push(b,d,c)}
    else{if(row!==(l ? foot[2] : foot[1]))ix.push(b,a,c);ix.push(d,b,c)}
   }
   last=ring
  }
 }
 const g=new T.BufferGeometry()
 for(const [k,v,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['skinIndex',joints,4],['skinWeight',weights,4]]){
  const Attr=k==='skinIndex'?T.Uint16BufferAttribute:T.Float32BufferAttribute
  g.setAttribute(k,new Attr(v,size))
 }
 g.setIndex(ix);g.computeVertexNormals()
 const map=knit(l,road)
 const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial({name:'Skarpety • prążek',roughness:.89,map,vertexColors:true,side:T.DoubleSide}))
 m.bind(sk,new T.Matrix4());m.name='Kolarstwo_Skarpety';m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;rig.add(m)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=ix.length/3
 actor.attachments.add({reset(){},update(t,mode){shoes.visible=mode!=='rest'},dispose(){map.dispose()}})
}

