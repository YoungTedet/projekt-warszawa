import * as T from 'three'
const {abs,floor,sin,cos,min,max,hypot,PI}=Math,tau=PI*2
const fract=x=>x-floor(x),sq=x=>x*x
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function paint(name,size,h,fn){
 const pixels=new Uint8ClampedArray(size*h*4)
 let noise=824
 for(let j=0;j<h;j++)for(let i=0;i<size;i++){
  const k=4*(i+j*size),tone=fn((i+.5)/size,(j+.5)/h)
  if(!tone)continue
  noise=(Math.imul(noise,1664525)+1013904223)>>>0
  const grain=.905+.155*noise/4294967296+.044*cos(PI*i+.8*sin(PI*j/3))+.028*sin(PI*.5*(i+j%2))
  for(let c=0;c<3;c++)pixels[k+c]=tone[c]*grain
  pixels[k+3]=255
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),size,h)
 map.name=name;map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return map
}
function bind(mat,map){
 mat.color.set('#ffffff')
 mat.normalMap=null;mat.map=map;mat.metalness=0;mat.roughness=.92;mat.vertexColors=false
 mat.needsUpdate=true
 mat.addEventListener('dispose',()=>map.dispose())
}
// Small cherries, ribbed leaves, stems and five-petal flowers share the
// same printed cotton on the sleeves, bodice and skirt.
function cherries(u,v){
 const Y0=v*4+.076*sin(tau*(2*u+v))
 const row=floor(Y0),ax=u*4+.5*(row&1)+.077*cos(tau*v),col=floor(ax)
 const t=cos((col+row)*tau/4),r=sin((2*col+row)*tau/4)
 const scale=1+.074*t+.041*r
 const X=(fract(ax)-.5)*scale,Y=(fract(Y0)-.5)*scale
 const a=t*.76+.33+r*1.12,x=X*cos(a)+Y*sin(a),y=Y*cos(a)-X*sin(a)
 let base=[22,38,33]
 const vine=x+.165*sin(y*5+.42)
 if(abs(vine)<.016)base=[96,129,61]
 for(const s of [-1,1]){
  const h=(x-.17*s)*s+.37*(y+.142*s),k=y+.142*s-.48*h
  const leaf=sq(h/.229)+sq(k/.158)
  if(leaf<1){
   const q=.75+.31*cos(89*(h+.74*abs(k)))+.14*t
   base=abs(k)<.008||leaf>.89?[156,174,88]:[92*q,135*q,67*q]
  }
  const b=x-(.219+r*.024)*s,c=y-(.236+.014*t)*s
  const berry=hypot(b,c),size=.117+.025*s*r
  if(berry<size)base=1.5*b+c<-.085&&berry<size*.77?[245,171,154]:mix([211,50,59],[111,14,39],min(1,(berry/size)**2+.29*b))
  const xx=x-.355*s,yy=y+.004
  if(hypot(xx,yy)<.084+.032*cos(6*Math.atan2(yy,xx)+t))base=hypot(xx,yy)<.035?[183,166,79]:[82,98,142]
 }
 const dx=x-.047,dy=y+.049,dist=hypot(dx,dy)
 if(dist<.076+.03*cos(5*Math.atan2(dy,dx)+t))base=dist<.027?[228,202,122]:t<0?[119,131,160]:[177,185,122]
 return base
}
// Angular woven swallows from the old burgundy pinny, each tilted a little
// differently. A single UV chart covers both the waist tie and front flap.
function pinny(u,v){
 const width=.125+.019*(1-v)
 const edge=width-abs(u-.5)
 const y=.904-v-.027*(abs(u-.5)/.125)**5
 if(v>.067&&(edge<0||y<0))return null
 const maroon=[101,48,66]
 if(v<.067)return v<.007||v>.057?[76,32,49]:[128,60,78]
 if(edge<.004||y<.014)return edge<.001||y<.005?[171,106,108]:[72,33,49]
 const row=floor(4.4*v),U=(u-.5)*12+.53*row,col=floor(U)
 const a=1.12*sin(2.12*row+3.09*col)+.31*row
 const x=fract(U)-.5,z=fract(v*4.4)-.5
 const dx=x*cos(a)-z*sin(a),dy=x*sin(a)+z*cos(a)
 if(abs(dx)>.362||abs(dy)>.345)return maroon
 const l=dy+.26*dx,k=dx-.48*dy
 if(k>-.064&&k<.196&&l>-.09&&l<.14)return k<.063?[189,142,163]:l>.064?[221,176,77]:[173,95,126]
 if(k<-.048&&k>-.182&&l>-.074&&l<.137+.84*k)return [127,140,159]
 if(k>.014&&k<.19&&l<-.07&&l>-.324+.64*abs(k-.07))return abs(k-.076)<.019?[215,172,91]:[142,72,93]
 if(k<-.06&&l<-.052&&abs(k-.69*l+.07)<.027)return [201,161,182]
 if(l>.08&&l<.293&&k<-.02&&abs(k+.36*l)<.024)return [234,202,108]
 return maroon
}
// Unwrap three panels in bind space. Carry each seam vertex's source
// weights and normal across the cut, so sleeves do not split in motion.
function printPanels(blouse,sk){
 const src=blouse.geometry,attrs=src.attributes,p=attrs.position
 const bone=new Set(sk.bones.flatMap((b,i)=>/(ForeArm|Arm|Hand)$/.test(b.name)?[i]:[]))
 const sleeve=new Float32Array(p.count)
 for(let i=0;i<p.count;i++)for(let j=0;j<4;j++)if(bone.has(attrs.skinIndex.getComponent(i,j)))sleeve[i]+=attrs.skinWeight.getComponent(i,j)
 const index=[],copies=new Map(),vertices=[],uv=[]
 const tri=src.index.array
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i],b=tri[i+1],c=tri[i+2]
  const arm=sleeve[a]+sleeve[b]+sleeve[c]>1.35
  const xy=[a,b,c].map(k=>{
   const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
   if(!arm)return [Math.atan2(x*.89,z-.076)/tau,1.35-y]
   // Follow the sloped arm, including the forward bend at the elbow.
   const along=.71*(abs(x)-.157)+.70*(1.226-y)
   const offset=.70*(abs(x)-.157)-.71*(1.226-y)
   const center=.056+.069*along+.88*max(0,along-.212)
   return [Math.atan2(offset,z-center)/tau,.119+along+.63*max(0,z-.088)]
  })
  const seam=max(...xy.map(t=>t[0]))-min(...xy.map(t=>t[0]))>.5
  for(let j=0;j<3;j++){
   const [u,v]=xy[j],wrap=seam&&u<0,key=4*tri[i+j]+(wrap?1:0)+(arm?2:0)
   if(!copies.has(key)){
    copies.set(key,vertices.length);vertices.push(tri[i+j])
    uv.push((u+(wrap?1:0))*(arm?.4:1),v)
   }
   index.push(copies.get(key))
  }
 }
 const dst=new T.BufferGeometry()
 for(const [name,attribute] of Object.entries(attrs)){
  if(name==='uv')continue
  const size=attribute.itemSize,packed=new T.BufferAttribute(new attribute.array.constructor(size*vertices.length),size,attribute.normalized)
  vertices.forEach((v,i)=>{for(let k=0;k<size;k++)packed.setComponent(i,k,attribute.getComponent(v,k))})
  dst.setAttribute(name,packed)
 }
 dst.setIndex(index);dst.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 blouse.geometry=dst;src.dispose()
}
export function floral(actor,blouse,skirt){
 printPanels(blouse,actor.skeleton)
 const res=[384,256,128,64][actor.detail]
 let source=paint('Janina • perkal w wiśnie',res,res,cherries)
 for(const [m,u,v] of [[blouse,5,4.7],[skirt,6,2.2]]){
  const map=m===blouse?source:source.clone()
  map.repeat.set(u,v);map.needsUpdate=true
  bind(m.material,map)
 }
}
export function apron(actor,skirt){
 const g=skirt.geometry.clone(),{position:p,uv}=g.attributes
 const old=g.index.array,ix=[]
 for(let k=0;k<old.length;k+=3){
  const a=old[k],b=old[k+1],c=old[k+2]
  if(min(uv.getY(a),uv.getY(b),uv.getY(c))>.07&&
     (max(uv.getX(a),uv.getX(b),uv.getX(c))<.35||min(uv.getX(a),uv.getX(b),uv.getX(c))>.65))continue
  ix.push(a,b,c)
 }
 g.setIndex(ix)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=uv.getX(i),v=uv.getY(i)
  const front=cos((u-.5)*tau)
  const lift=.009+.0016*cos(u*101+v)+.002*max(0,front)*v
  p.setXYZ(i,x+lift*sin((u-.5)*tau),y+.002*cos(10*u)*v,z+lift*front)
 }
 g.computeBoundingSphere()
 const material=new T.MeshStandardMaterial({name:'Fartuch',side:T.DoubleSide,alphaTest:.47,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const size=[1024,512,256,128][actor.detail]
 const map=paint('Janina • fartuch z jaskółkami',size,size/2,pinny)
 map.wrapT=T.ClampToEdgeWrapping
 bind(material,map)
 const mesh=new T.SkinnedMesh(g,material)
 mesh.name='H08_Fartuch';mesh.bind(actor.skeleton,new T.Matrix4())
 mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;actor.rig.add(mesh)
 actor.diagnostics.draws++;actor.diagnostics.triangles+=ix.length/3
}
