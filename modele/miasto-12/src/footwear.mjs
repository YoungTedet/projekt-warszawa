import {
 BufferAttribute,BufferGeometry,DataTexture,SRGBColorSpace,
 LinearFilter,LinearMipmapLinearFilter
} from 'three'
import {MeshoptSimplifier as simplify} from 'three/addons/libs/meshopt_simplifier.module.js'

const {min,max,abs,cos,sin,exp,round,sign}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>exp(-x*x)
const palettes={
 H08:{toe:142,axis:182,trim:0x49322a,rubber:0x272324,lace:0x402c27,brass:0x97644c,leather:[79,45,34]},
 G04:{toe:150,axis:177,trim:0x513f38,rubber:0x231e1a,lace:0x493b32,brass:0x897053,leather:[110,78,56]},
 H07:{toe:145,axis:184,trim:0x493436,rubber:0x1e1a1e,lace:0x432628,brass:0xb4a070,leather:[50,36,43]},
 G02:{toe:155,axis:175,trim:0x493833,rubber:0x211c1b,lace:0x2a201b,brass:0x938569,leather:[79,56,43]},
 C03:{toe:163,axis:191,trim:0x73503e,rubber:0x201c1a,lace:0x372c23,brass:0xa38852,leather:[103,67,47]},
 A08:{toe:153,axis:160,trim:0x633f37,rubber:0x221b1d,lace:0x301b20,brass:0xbd8b52,leather:[77,42,45]},
 G01:{toe:148,axis:186,trim:0x805038,rubber:0x292225,lace:0x38231c,brass:0xa98659,leather:[110,71,49]},
 D01:{trim:0x167676,rubber:0x223135,lace:0x267469,brass:0x1d4954}
}
const installed=new WeakSet()

// Seam positions coincide between four separate material slots. Collapsing
// each slot in isolation leaves gaps along the feather edge. Index the whole
// shoe at once, keeping a wedge per material and per upper UV island.
function shell(parts){
 const source=[],remap=new Map(),vertices=[],features=[],ix=[]
 const joints=new Map()
 for(const [part,m] of parts.entries()){
  const {geometry:g}=m,{position:p,normal:n,uv,skinWeight,skinIndex}=g.attributes
  const indices=new Uint32Array(p.count)
  for(let i=0;i<p.count;i++){
   const snap=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>round(x*1e5))
   const pos=snap.join(',')
   if(!joints.has(pos))joints.set(pos,{g,i})
   const key=part+'|'+pos+(part===3?'|'+round(uv.getX(i)*1e4)+','+round(uv.getY(i)*1e4):'')
   if(!remap.has(key)){
    remap.set(key,source.length)
    source.push({i,part,bind:joints.get(pos)})
    vertices.push(...snap.map(x=>x*1e-5))
    // The leg and toe weights are independent. Their sum complements the
    // foot weight, protecting both bending regions as the mesh collapses.
    let leg=0,toe=0
    for(let k=4*i;k<4*i+4;k++){
     const name=m.skeleton.bones[skinIndex.array[k]].name
     if(name.endsWith('Leg'))leg=skinWeight.array[k]
     else if(name.endsWith('ToeBase'))toe=skinWeight.array[k]
    }
    features.push(part,leg,toe,n.getX(i),n.getY(i),n.getZ(i),uv.getX(i),uv.getY(i))
   }
   indices[i]=remap.get(key)
  }
  for(const i of g.index.array)ix.push(indices[i])
 }
 const [out]=simplify.simplifyWithAttributes(new Uint32Array(ix),new Float32Array(vertices),3,
  new Float32Array(features),8,[.12,0.22,0.22,.0003,.0003,.0003,.0009,.0009],null,3*1880,.00235,[])
 const records=parts.map(()=>({idx:[],refs:[],map:new Map()}))
 for(let i=0;i<out.length;i+=3){
  const k=source[out[i]].part,rec=records[k]
  for(let j=i;j<i+3;j++){
   const id=out[j],entry=source[id]
   if(entry.part!==k)return
   if(!rec.map.has(id)){rec.map.set(id,rec.refs.length);rec.refs.push(entry)}
   rec.idx.push(rec.map.get(id))
  }
 }
 if(records.some(r=>!r.idx.length))return
 const replacements=records.map((r,i)=>remesh(parts[i].geometry,r))
 for(const [i,m] of parts.entries()){
  m.geometry.dispose()
  m.geometry=replacements[i]
 }
}

function remesh(g,{idx,refs}){
 const result=new BufferGeometry()
 for(const [key,a] of Object.entries(g.attributes)){
  const attr=new BufferAttribute(new a.array.constructor(refs.length*a.itemSize),a.itemSize,a.normalized)
  const shared=key==='position'||key==='skinIndex'||key==='skinWeight'
  for(const [n,v] of refs.entries()){
   const bind=shared&&v.bind
   attr.copyAt(n,bind?bind.g.attributes[key]:a,bind?bind.i:v.i)
  }
  result.setAttribute(key,attr)
 }
 result.setIndex(idx);result.computeBoundingBox();result.computeBoundingSphere()
 return result
}

function sock(m){
 const {geometry:g}=m
 const [out]=simplify.simplify(g.index.array,g.attributes.position.array,3,118*3,0.017,[])
 const ids=new Map(),refs=[],idx=[]
 for(const i of out){
  if(!ids.has(i)){ids.set(i,refs.length);refs.push({i})}
  idx.push(ids.get(i))
 }
 if(idx.length){
  m.geometry=remesh(g,{idx,refs})
  m.geometry.computeVertexNormals()
  g.dispose()
 }
}

// A fixed-size tile per finish, shared by repeated actors. The atlas uses
// bind-space millimetres, so the shoe cap and stitches follow the toe joint.
const tiles=new Map()
function finish(mat,key,w,h,pixel){
 let tile=tiles.get(key)
 if(!tile){
  const data=new Uint8Array(w*h*4)
  let seed=2179
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4
   const c=pixel((x+.5)/w,(y+.5)/h,random()-.5)
   for(let j=0;j<3;j++)data[i+j]=max(0,min(255,round(c[j])))
   data[i+3]=255
  }
  const map=new DataTexture(data,w,h)
  map.name='Obuwie • '+key
  map.colorSpace=SRGBColorSpace;map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter
  map.anisotropy=4;map.needsUpdate=true
  tile={map,refs:0};tiles.set(key,tile)
 }
 tile.refs++
 mat.map=tile.map;mat.color.set(0xffffff)
 mat.addEventListener('dispose',()=>{
  if(!--tile.refs){tile.map.dispose();tiles.delete(key)}
 })
 mat.needsUpdate=true
}
function upper(m,id,palette){
 const {material:mat,geometry:g}=m
 const {position:p,uv,normal:n,color:c}=g.attributes
 const dress=id==='A08'||id==='H07'
 const sport=id==='D01'
 for(let i=0;i<p.count;i++){
  const x=abs(p.getX(i))*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const a=abs(x-(palette.axis??162))
  const side=smooth((a-14)/27)
  const shade=1-.28*bell((z-94)/31)*bell(a/22)-.1*side
   -.16*smooth((26-y)/12)+.056*max(0,n.getY(i))
  if(c){
   // Retain baked occlusion. Normalized byte attributes wrap above white.
   const tone=min(1,shade*(.50+.50*c.getX(i)))
   c.setXYZ(i,tone,tone,tone)
  }
  if(sport)continue
  const lateral=x-palette.axis+(dress?4:3)*smooth((z-83)/80)
  const u=lateral+sign(lateral)*side*.37*max(0,66-y)
  // A separate stocking island shares the leather slot in both base rigs.
  // Use its original atlas bounds so no stitch can creep onto the shin.
  const stocking=id==='H07'?uv.getY(i)<.30:dress?uv.getX(i)>.77&&uv.getY(i)>.84:uv.getY(i)<.30
  uv.setXY(i,.5+u/178,stocking?.993:(z+73)/296)
 }
 if(c){c.needsUpdate=true;mat.vertexColors=true}
 if(sport)return
 uv.needsUpdate=true
 mat.roughness=dress?.36:.52
 finish(mat,id+' · licowa',384,640,(u,v,grain)=>{
  const x=(u-.5)*178,z=v*296-73,a=abs(x)
  if(v>.975){
   const rib=4*cos(x*2.9)+grain*6
   return [41+rib,36+rib,38+rib]
  }
  const seam=z-palette.toe+(dress?.023:.010)*a*a
  const vamp=a-19-.005*(z-88)**2
  const quarter=z-19-.44*a+.0052*a*a
  const wear=id==='G02'?(.14*bell((z-153)/16)*(.5+grain)+.055*bell((z-71)/15)*cos(.94*z+.43*x)):0
  const crease=sin(z*1.41+4*sin(.078*x))*bell((z-132)/9)
  const sole=smooth((a-47)/25)
  const burnish=(dress?.19:.25)*smooth((z-153)/52)+.15*smooth((-z-16)/40)
  const gloss=(dress?.23:.14)*bell((x+4)/23)*bell((z-158)/34)
  let k=1+gloss-burnish-.19*sole+.035*crease+.04*grain+wear
  k-=.27*bell(seam/.86)-.15*bell((seam-1.6)/.83)
  k-=.35*bell(vamp/.84)*bell((z-93)/40)+.27*bell(quarter/.89)
  k-=.13*smooth(-vamp/4)*bell((z-96)/43)
  const row=bell((seam+2.25)/.57)*smooth((sin(1.50*x)+.7)*3)
  const tongue=bell((vamp-2.1)/.61)*smooth((cos(z*1.4)+.48)*3)*bell((z-88)/36)
  const heel=bell((quarter+2.2)/.71)*smooth((cos(1.46*x)+.54)*3)
  const stitch=(row+heel+tongue)*(dress?.37:.55)
  const perforation=dress?0:bell((seam-4.3)/1.07)*bell(sin(.65*x)/.52)
  const pores=grain*8+1.7*sin(x*3.1+cos(z*3.7))
  return palette.leather.map((base,j)=>base*(k-.55*perforation)+[105,86,68][j]*stitch+pores)
 })
}
function sole(m,id){
 const {material:mat,geometry:g}=m
 const {position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)+.079)/.310,p.getY(i)/.064)
 uv.needsUpdate=true
 mat.roughness=.74
 const sport=id==='D01'
 finish(mat,id+' · podeszwa',448,96,(u,v,grain)=>{
  const z=u*310-79,y=v*64
  const base=sport?[237,235,222]:id==='H07'?[35,27,31]:id==='G02'?[44,37,35]:id==='A08'?[42,27,30]:[62,42,31]
  const sole=sin(z*2.85+.22*y)
  const ridge=.048*sole+.034*cos(y*3.5)
  let effect=1+ridge+.036*grain
  if(sport){
   const notch=bell((y-18-8*smooth((64-z)/78)-.013*max(0,z-133)**2)/.9)
   effect-=.19*notch+.11*smooth((sin(z*.42-.14*y)-.7)*4)
   if(z<31&&y>35-.28*z)return [23,72,78].map(c=>c*effect)
  }
  return base.map(c=>c*effect)
 })
}

export async function footwear(actor){
 const id=actor.recipe.source,palette=palettes[id]
 if(!palette||installed.has(actor))return
 const shoe=[],socks=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(/^Obuwie_/.test(m.name)||m.material.name==='Buty')shoe.push(m)
  if(/^Buty_i_skarpety/.test(m.name)&&m.material.name==='201e23')socks.push(m)
 })
 const pick=name=>shoe.find(m=>m.material.name===name)
 if(!pick('Buty'))return
 if(id!=='D01')for(const s of socks)s.material.color.set('#322b30')
 if(actor.detail>0){
  const mat=pick('Buty').material
  if(id==='H08')mat.color.set('#502e25')
  if(id==='G04')mat.color.set('#6b4937')
  if(id==='G02')mat.color.set('#62493c')
  if(id==='H07')mat.color.set('#3d2833')
  if(id==='A08')mat.color.set('#50282f')
  if(id==='C03')mat.color.set('#915f43')
  if(id==='G01')mat.color.setRGB(1.39,1.26,1.18)
  installed.add(actor)
  return
 }
 const shellParts=['Guma','Podeszwa','Wypustka','Buty'].map(pick)
 if(!shellParts.every(Boolean))return
 await simplify.ready
 const count=()=>[...shoe,...socks].reduce((sum,m)=>sum+m.geometry.index.count/3,0)
 const before=count()
 if(simplify.supported){
  shell(shellParts)
  for(const s of socks)sock(s)
 }
 upper(pick('Buty'),id==='H08'?'H07':id==='G04'?'G02':id,palette)
 sole(pick('Podeszwa'),id)
 for(const [name,key,rough,metal] of [['Guma','rubber',.88,0],['Wypustka','trim',.55,0],['Pasek','lace',.26,.08],['Sznurówki','lace',.79,0],['Okucia','brass',.33,.68]]){
  const m=pick(name)
  if(!m)continue
  m.material.color.set(palette[key])
  m.material.roughness=rough;m.material.metalness=metal
 }
 actor.diagnostics.triangles+=count()-before
 installed.add(actor)
}
