import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {fixedMesh} from './details.mjs'
import {moustache} from './moustache.mjs'
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>(t=clamp(t),t*t*(3-2*t))

// Znajdź dolną krawędź ucha na aktualnej głowie. Kolczyk nie korzysta
// ze stałego rozstawu uszu ani z pozycji czaszki bazowej.
export function jewels(r,skin,eye,sk,detail){
 const pos=skin.geometry.attributes.position
 const metals=[],stones=[],n=detail?8:16
 for(const sign of [-1,1]){
  const p=new T.Vector3(),v=new T.Vector3()
  let best=-Infinity
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).sub(eye).multiplyScalar(1000)
   if(v.z< -103||v.z> -47||v.y> -8||v.y< -54)continue
   const score=v.x*sign-.045*(v.y+35)**2-.013*(v.z+76)**2
   if(score>best){best=score;p.fromBufferAttribute(pos,i)}
  }
  if(best===-Infinity)continue
  p.x+=sign*.0008;p.z+=.002
  const place=(a,g,x=0,y=0,z=0)=>a.push(g.translate(p.x+sign*x,p.y+y,p.z+z))
  place(metals,new T.SphereGeometry(.0036,n,n/2))
  if(r.earrings==='hoop'){
   place(metals,new T.TorusGeometry(.0164,.00135,detail?4:8,detail?14:32).rotateY(-sign*.75).rotateZ(sign*.14),.0025,-.016,0)
  }else if(r.earrings==='pearl'){
   place(stones,new T.SphereGeometry(.0057,n,n/2),.001,-.0005,.0029)
  }else{
   place(metals,new T.TorusGeometry(.005,.00089,detail?4:7,n).scale(1,1.52,1),.001,-.008,.001)
   place(stones,new T.SphereGeometry(.0055,n,n/2).scale(1,1.8,1),.001,-.021,.001)
   place(metals,new T.TorusGeometry(.00565,.00085,5,n).scale(1,1.8,1),.001,-.021,.001)
  }
 }
 const group=new T.Group()
 for(const a of [metals,stones]){
  if(!a.length)continue
  const g=mergeGeometries(a)
  const metal=a===metals
  const mat=new T.MeshStandardMaterial({name:metal?'Złoto':'Ozdoba',metalness:metal?.75:.11,
    roughness:metal?.28:.19,color:metal?'#edb75d':r.earrings==='drop'?'#139c9a':'#ffe6ce'})
  const o=fixedMesh(g,mat,sk);o.name=metal?'Earrings':'Gem';group.add(o)
  a.forEach(x=>x.dispose())
 }
 return group
}

// Krawędź dolnej wargi rozpoznajemy po różnicy ruchu przy otwarciu
// żuchwy. Uzasadnia to niezależność od długości nosa i kształtu brody.
export function beard(r,skin,eye){
 const src=skin.geometry,attr=src.attributes,idx=src.index
 const jaw=src.morphAttributes.position[skin.morphTargetDictionary.jawOpen]
 const p=attr.position,n=p.count
 let mouth=Infinity
 for(let i=0;i<n;i++){
  const y=(eye.y-p.getY(i))*1000
  if(Math.abs(p.getX(i))<.008&&p.getZ(i)>eye.z+.012&&jaw.getY(i)<-.013&&y>40)mouth=Math.min(mouth,y)
 }
 if(mouth>80)mouth=r.base==='m'?66:55
 if(r.source==='D16'&&r.beard==='chevron'){
  const model=moustache(r,skin,eye,mouth)
  if(model)return model
 }
 const lift=new Float32Array(n),ao=new Float32Array(n)
 const gloss=new Float32Array(n),mask=new Float32Array(n)
 const span=mouth/60,full=r.beard==='full',goatee=r.beard==='goatee'
 const width=1+.14*r.mouth
 for(let i=0;i<n;i++){
  const x=Math.abs(p.getX(i)-eye.x)*1000,y=(eye.y-p.getY(i))*1000/span,z=(p.getZ(i)-eye.z)*1000
  if(y<8||y>116||z< -75)continue
  const normal=attr.normal
  const depth=smooth((z+65)/16)
  const u=x/width
  const w=Math.min(1,u/31)
  const wave=.5+.3*Math.sin(u*1.67-y*.29)+.2*Math.sin(u*.72+y*.3)
  const mid=r.source==='D16'?49.8+9*w*w:49.3+11*w*w-1.6*Math.sin(w*4.2)
  const upper=((r.source==='D16'?4.42:5.8)+.6*wave)*(1-.9*w**4)*(.57+.43*smooth(u/6))
  const line=smooth(.6+(upper-Math.abs(y-mid))/3)*smooth((33-u)/6)
    *smooth((z-4)/9)*smooth((normal.getZ(i)+.08)*3)
  const cheek=68-32*smooth((x-25)/43)-23*smooth((-z-16)/33)
  const crest=62+14*(1-smooth((u-16)/14))-3*(1-smooth(x/10))
  const maskJaw=smooth((y-crest+wave*1.8)/6.7)*smooth((111-y)/9)
  const side=smooth((y-cheek+wave*1.3)/6.1)*smooth((u-26)/7)*smooth((108-y)/9)
  const chin=depth*(full?Math.max(maskJaw,side):goatee?maskJaw*smooth((25-u)/7)*smooth((z+11)/11):0)
  const k=Math.max(line,chin)
  if(k<=0)continue
  const bottom=smooth((y-70)/22)
  mask[i]=k
  lift[i]=k*(line>chin?4.8:2.6+bottom*(full?7:4))*(.91+.19*wave)
  ao[i]=k*bottom
  gloss[i]=(.58+.43*wave)*(1-.38*bottom)
 }
 const lookup=new Map(),vertices=[],triangles=[],colors=[]
 const get=i=>{
  if(lookup.has(i))return lookup.get(i)
  const j=vertices.length
  vertices.push(i);lookup.set(i,j)
  const tone=gloss[i]||.55
  colors.push(tone,tone,tone,mask[i])
  return j
 }
 for(let i=0;i<idx.count;i+=3){
  const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
  if(Math.max(mask[a],mask[b],mask[c])>.05)triangles.push(get(a),get(b),get(c))
 }
 if(!triangles.length)return null
 const g=new T.BufferGeometry()
 const subset=a=>{
  const arr=new a.array.constructor(vertices.length*a.itemSize)
  for(const [j,i] of vertices.entries())for(let c=0;c<a.itemSize;c++)arr[j*a.itemSize+c]=a.array[i*a.itemSize+c]
  return new T.BufferAttribute(arr,a.itemSize,a.normalized)
 }
 for(const key of ['position','skinIndex','skinWeight','normal'])g.setAttribute(key,subset(attr[key]))
 const q=g.attributes.position
 for(const [j,i] of vertices.entries()){
  const d=.00037+lift[i]*.001
  q.setXYZ(j,p.getX(i)+d*attr.normal.getX(i),p.getY(i)+d*attr.normal.getY(i)-.006*ao[i],p.getZ(i)+d*attr.normal.getZ(i))
 }
 g.setIndex(triangles);g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 g.morphAttributes.position=src.morphAttributes.position.map(subset)
 g.morphTargetsRelative=true
 const mat=new T.MeshStandardMaterial({name:'Zarost',color:new T.Color(r.hairColor).multiplyScalar(.78),roughness:.82,vertexColors:true,alphaTest:.23})
 const mesh=new T.SkinnedMesh(g,mat)
 mesh.name='Beard';mesh.bind(skin.skeleton,new T.Matrix4())
 mesh.morphTargetDictionary={...skin.morphTargetDictionary}
 return mesh
}
