import {T,pivot} from './racing.mjs'
const {abs,min,max,sin,cos,PI}=Math

// All three prints share a transparent atlas. Draw in local millimetres
// with tapered strokes so the smallest marks survive at medium detail.
function makeInk(d){
 const n=[768,384,192,128][d],pixels=new Uint8Array(4*n*n)
 const at=(x,y,k=1)=>{
  if(x<=0||x>=n-1||y<=0||y>=n-1)return
  const i=4*(y*n+x)
  // The thigh motif has aged to a steely wash, with lighter feather tips.
  const faded=x>n*.722
  pixels[i]=faded?78:47;pixels[i+1]=faded?76:39;pixels[i+2]=faded?81:41
  pixels[i+3]=max(pixels[i+3],k*(faded?151:218))
 }
 const scale=n/420
 function stroke(x,y,X,Y,r,k=1){
  const count=Math.ceil(Math.hypot(X-x,Y-y)*scale*1.6)+1
  const s=max(r*scale,.67)
  for(let i=0;i<=count;i++){
   const cx=(x+(X-x)*i/count)*scale,cy=(y+(Y-y)*i/count)*scale
   for(let j=Math.floor(cx-s);j<=cx+s;j++)for(let l=Math.floor(cy-s);l<=cy+s;l++){
    const q=Math.hypot(j-cx,l-cy)
    if(q<s)at(j,l,k*min(1,2*(s-q)))
   }
  }
 }
 const ring=(x,y,w,r,k=1)=>{
  for(let i=0;i<60;i++){
   const a=i*PI/30,b=(i+1)*PI/30
   stroke(x+w*cos(a),y+w*sin(a),x+w*cos(b),y+w*sin(b),r,k)
  }
 }
 // The patch nearest the shoulder. A heart, three arrow flights and a dial.
 for(let i=0;i<=74;i++){
  const t=PI*i/74
  const y=115-(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))*1.76
  stroke(122-27*sin(t)**3,y,122+27*sin(t)**3,y,1.3,.96)
 }
 for(let i=-1;i<=1;i++){
  const x=70+i*11
  stroke(x,152+i*3,x+4,209+i*3,1.6)
  stroke(x,150+i*3,x-5,158+i*3,1.5)
  stroke(x,150+i*3,x+5,158+i*3,1.5)
 }
 for(const r of [17,21,24])ring(127,202,r,1)
 for(let i=0;i<16;i++){
  const a=i*PI/8,r=i%4===0?32:26
  stroke(127+8*cos(a),202+8*sin(a),127+r*cos(a),202+r*sin(a),1.2)
 }
 for(let i=0;i<4;i++){
  const x=58+i*12
  stroke(x,71,x+6,53,1.6);stroke(x+6,53,x+10,71,1.6);stroke(x+2,66,x+8,66,1)
 }
 ring(50,103,7,1.8);stroke(36,126,60,126,1.2);stroke(60,126,51,112,1.2)
 for(let i=0;i<3;i++)stroke(95+i*11,45,95+i*10,52,1.2)
 // Two bands and a small sun above the wrist.
 for(const j of [219,225,249])stroke(191,j,289,j,j===219?2:1.2)
 for(const i of [19,26,32])ring(236,120,i,1.5,.9)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  stroke(236+31*cos(a),120+31*sin(a),236+46*cos(a),120+46*sin(a),1.3)
 }
 for(let i=0;i<3;i++)stroke(222+i*5,172,211+i*5,191,1.45)
 // Graphic bird in flight on the left thigh.
 for(let i=0;i<8;i++){
  const x=332+7*i,y=105-i*4
  stroke(325,132+i*2,x,y,1.6)
  stroke(x,y,x+11,y-19,1.8)
  stroke(x+11,y-19,337+i*5,123,1.23)
  const dx=330+i*6
  stroke(dx,116,dx+8,137,2.1,.83)
  stroke(dx+8,137,dx+4,161-abs(i-2)*3,1.87,.76)
  stroke(dx+4,161-abs(i-2)*3,dx-1,168-abs(i-2)*3,1.26,.74)
 }
 ring(332,116,7,2);stroke(324,119,309,127,2);stroke(309,127,332,127,2)
 const map=new T.DataTexture(pixels,n,n)
 map.name='Maks • serce, tarcza i skrzydło'
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true
 return map
}
export function ink(a,skin){
 const g=skin.geometry,p=g.attributes.position,src=g.index.array
 const ids=[],idx=[],uv=[],point=i=>new T.Vector3().fromBufferAttribute(p,i).multiplyScalar(1000)
 const bone=name=>pivot(a.skeleton,'Left'+name).multiplyScalar(1000)
 function transfer(start,end,width,x0,y0,select){
  const along=end.clone().sub(start).normalize(),out=new T.Vector3(.36,0,1)
  out.addScaledVector(along,-out.dot(along)).normalize()
  const across=out.clone().cross(along)
  const map=new Map(),vertices=Array.from({length:p.count},(_,i)=>{
   const q=point(i)
   const keep=select(q)
   q.sub(start)
   const x=x0+q.dot(across)*width,y=y0+q.dot(along)
   return {x,y,keep:keep&&q.dot(out)>0}
  })
  for(let k=0;k<src.length;k+=3){
   const f=[src[k],src[k+1],src[k+2]]
   if(!f.some(i=>vertices[i].keep))continue
   for(const i of f){
    if(!map.has(i)){
     const q=vertices[i];map.set(i,ids.length);ids.push(i)
     uv.push(q.x/420,q.y/420)
    }
    idx.push(map.get(i))
   }
  }
 }
 transfer(bone('Arm'),bone('ForeArm'),1.24,89,43,q=>q.x>151&&q.x<373&&q.y>1227)
 transfer(bone('ForeArm'),bone('Hand'),1,239,28,q=>q.x>333&&q.y<1243&&q.y>1105&&q.z>31)
 transfer(bone('UpLeg'),bone('Leg'),.77,368,-95,q=>q.x>37&&q.x<232&&q.y<835&&q.y>658)
 const geom=new T.BufferGeometry()
 for(const key of ['position','skinIndex','skinWeight','normal']){
  const src=g.attributes[key],dst=new T.BufferAttribute(new src.array.constructor(ids.length*src.itemSize),src.itemSize,src.normalized)
  ids.forEach((v,i)=>dst.copyAt(i,src,v));geom.setAttribute(key,dst)
 }
 geom.setIndex(idx);geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const map=makeInk(a.detail),mat=new T.MeshStandardMaterial({name:'Tusz • trzy motywy',map,roughness:.78,transparent:true,opacity:.85,
  depthWrite:false,alphaTest:.16,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 mat.addEventListener('dispose',()=>map.dispose())
 const mesh=new T.SkinnedMesh(geom,mat);mesh.bind(a.skeleton,skin.bindMatrix);mesh.name='C06_Tatuaze';mesh.frustumCulled=false
 a.rig.add(mesh);a.diagnostics.draws++;a.diagnostics.triangles+=idx.length/3
 return mesh
}
