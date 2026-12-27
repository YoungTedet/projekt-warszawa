import {
 BufferGeometry,BufferAttribute,Float32BufferAttribute,SkinnedMesh,MeshStandardMaterial,
 DataTexture,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter
} from 'three'

// Slab serifs, chamfered bowls and alternate widths drawn for the arc.
// Each glyph has a 160 unit cap height. Semicolons separate its counters.
const letters={
 W:[136,'0 0 42 0 42 15 33 15 48 107 61 34 57 15 51 15 51 0 86 0 86 15 79 15 76 34 90 107 104 15 95 15 95 0 136 0 136 15 127 15 101 160 79 160 68 90 56 160 34 160 9 15 0 15'],
 A:[100,'0 160 0 145 9 145 39 0 62 0 91 145 100 145 100 160 58 160 58 145 67 145 62 118 36 118 31 145 41 145 41 160;39 99 59 99 49 40'],
 R:[97,'0 0 71 0 90 18 90 72 75 87 90 145 97 145 97 160 67 160 50 93 34 93 34 145 44 145 44 160 0 160 0 145 10 145 10 15 0 15;34 19 34 74 59 74 66 66 66 26 59 19'],
 S:[91,'19 0 71 0 89 18 89 48 67 48 67 27 60 20 32 20 24 28 24 54 31 61 74 77 91 94 91 141 72 160 18 160 0 142 0 109 23 109 23 132 31 140 60 140 67 132 67 104 61 97 17 81 1 65 1 18'],
 Z:[89,'0 0 89 0 89 18 27 140 68 140 68 117 89 117 89 160 0 160 0 142 62 20 21 20 21 43 0 43'],
 N:[104,'0 0 35 0 72 102 72 15 62 15 62 0 104 0 104 15 95 15 95 160 72 160 32 52 32 145 42 145 42 160 0 160 0 145 9 145 9 15 0 15'],
 K:[105,'0 0 43 0 43 15 34 15 34 71 70 15 60 15 60 0 104 0 104 15 96 15 60 69 96 145 105 145 105 160 61 160 61 145 70 145 44 91 34 105 34 145 43 145 43 160 0 160 0 145 10 145 10 15 0 15'],
 P:[90,'0 0 71 0 90 19 90 78 71 97 34 97 34 145 45 145 45 160 0 160 0 145 10 145 10 15 0 15;34 20 34 77 59 77 66 70 66 27 59 20'],
 I:[45,'0 0 45 0 45 15 34 15 34 145 45 145 45 160 0 160 0 145 11 145 11 15 0 15'],
 E:[89,'0 0 89 0 89 41 68 41 68 19 34 19 34 69 66 69 66 89 34 89 34 141 68 141 68 119 89 119 89 160 0 160 0 145 10 145 10 15 0 15'],
 ' ':[39,'']
}

const {min,max,sqrt,sin,cos,abs,round}=Math
const clamp=x=>max(0,min(1,x))
function wording(text,width,y,height,tracking,arch){
 const sx=width/([...text].reduce((n,c)=>n+letters[c][0],0)+(text.length-1)*tracking)
 const paths=[]
 let left=(1024-width)/2
 for(const c of text){
  const [size,path]=letters[c]
  if(path)for(const ring of path.split(';')){
   const p=ring.split(' ').map(Number)
   const points=[]
   for(let j=0;j<p.length;j+=2){
    const x0=p[j],x1=p[(j+2)%p.length],y0=p[j+1],y1=p[(j+3)%p.length]
    const n=max(1,Math.ceil(abs(x1-x0)*sx/19))
    for(let i=0;i<n;i++){
     const x=left+(x0+(x1-x0)*i/n)*sx
     const v=y+(y0+(y1-y0)*i/n)*height/160+arch*((x-512)/480)**2
     points.push([x,v])
    }
   }
   paths.push(points)
  }
  left+=sx*(size+tracking)
 }
 return paths
}
const city=wording('WARSZAWA',956,28,218,11,139)
const label=wording('NA SKARPIE',357,318,51,19,0)

// Generate a narrow band of signed distances around each embroidered edge.
// Rows are filled using the even-odd rule. Alignment of thread highlights
// follows the closest segment, including the corners of the serifs.
function embroider(data,w,paths,small){
 const h=w/2,k=1024/w
 const radius=small?1.1:3.45+.56*(k-1)
 const pad=radius+3.4+k
 const distance=new Float32Array(w*h).fill(pad*pad)
 const phase=new Float32Array(w*h)
 const crossing=Array.from({length:h},()=>[])
 let low=h,high=0
 for(const path of paths){
  for(let i=0;i<path.length;i++){
   const [x,y]=path[i],[u,v]=path[(i+1)%path.length]
   const dx=u-x,dy=v-y,len2=dx*dx+dy*dy
   if(!len2)continue
   const len=sqrt(len2)
   const l=max(0,Math.floor((min(x,u)-pad)/k)),r=min(w,Math.ceil((max(x,u)+pad)/k))
   const t=max(0,Math.floor((min(y,v)-pad)/k)),b=min(h,Math.ceil((max(y,v)+pad)/k))
   low=min(t,low);high=max(b,high)
   for(let j=t;j<b;j++){
    const py=(j+.5)*k
    if((py>y)!==(py>v))crossing[j].push(x+(py-y)*dx/dy)
    for(let q=l;q<r;q++){
     const px=(q+.5)*k,a=px-x,b=py-y,id=j*w+q
     const t=clamp((a*dx+b*dy)/len2)
     const d=(a-t*dx)**2+(b-t*dy)**2
     if(d<distance[id]){
      distance[id]=d
      phase[id]=(px*dx+py*dy+.21*(a*dy-b*dx))/len
     }
    }
   }
  }
 }
 for(let j=low;j<high;j++){
  const row=crossing[j].sort((a,b)=>a-b)
  let hit=0
  for(let q=0;q<w;q++){
   while(hit<row.length&&row[hit]<(q+.5)*k)hit++
   const id=j*w+q,offset=id*4
   const inside=hit%2===1
   const dist=sqrt(distance[id])
   if(!inside&&dist>=pad-.001)continue
   const d=inside&&small?-dist:dist
   const core=clamp(.5+(radius-d)/k)
   const edge=clamp(.5+(radius+1.55-d)/k)
   const shade=clamp(.5+(radius+3.1-d)/k)
   // Gold satin on cocoa twill, with a dark retaining thread and a
   // finer antique-gold outside line. Keep the inner fabric visible.
   const trim=(1-core)*edge
   const fine=(1-edge)*shade*.86
   const ground=inside&&!small?(1-shade)*.39:0
   const a=core+trim+fine+ground
   if(a<.003)continue
   const strands=k<3?(.074*cos(phase[id]*2.59)+.028*sin(q*8.15+j*39.77))/k:0
   const light=1+strands+.036*sin(q*.027*k+j*.04*k)-.19*min(1,(dist/radius)**2)*(small?0:1)
   const tone=core*light
   data[offset]=min(255,round((245*tone+63*trim+181*fine+41*ground)/a))
   data[offset+1]=min(255,round((208*tone+41*trim+132*fine+30*ground)/a))
   data[offset+2]=min(255,round((139*tone+30*trim+74*fine+26*ground)/a))
   data[offset+3]=round(255*min(1,a))
  }
 }
}
const tiles=new Map()
function acquire(level){
 let tile=tiles.get(level)
 if(!tile){
  const w=[1024,512,256,128][level]
  const data=new Uint8Array(2*w*w)
  embroider(data,w,city,false)
  embroider(data,w,label,true)
  const map=new DataTexture(data,w,w/2)
  map.name='Warszawa • haft na skarpie'
  map.colorSpace=SRGBColorSpace;map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter
  map.anisotropy=4;map.needsUpdate=true
  // A tiny footprint table lets us omit empty sections of the decal.
  const n=min(w,128),mask=new Uint8Array(n*n/2),step=w/n
  for(let i=0;i<w*w/2;i++)if(data[4*i+3]){
   mask[Math.floor(i/(w*step))*n+Math.floor((i%w)/step)]=1
  }
  tile={map,mask,n,refs:0};tiles.set(level,tile)
 }
 tile.refs++
 return tile
}

const top=1.116,height=0.104,width=0.254
function patch(original,{mask,n}){
 const {position:p}=original.attributes,ix=original.index.array
 const ids=[],idx=[],lookup=new Map()
 for(let j=0;j<ix.length;j+=3){
  const a=ix[j],b=ix[j+1],c=ix[j+2]
  if(max(p.getZ(a),p.getZ(b),p.getZ(c))<.075)continue
  if(min(p.getY(a),p.getY(b),p.getY(c))>top||max(p.getY(a),p.getY(b),p.getY(c))<top-height)continue
  if(min(p.getX(a),p.getX(b),p.getX(c))>width/2||max(p.getX(a),p.getX(b),p.getX(c))< -width/2)continue
  const left=max(0,Math.floor(n*(.5+min(p.getX(a),p.getX(b),p.getX(c))/width))-1)
  const right=min(n-1,Math.floor(n*(.5+max(p.getX(a),p.getX(b),p.getX(c))/width))+1)
  const first=max(0,Math.floor(.5*n*(top-max(p.getY(a),p.getY(b),p.getY(c)))/height)-1)
  const last=min(n/2-1,Math.floor(.5*n*(top-min(p.getY(a),p.getY(b),p.getY(c)))/height)+1)
  let used=false
  for(let y=first;y<=last&&!used;y++)for(let x=left;x<=right;x++){
   if(mask[y*n+x]){used=true;break}
  }
  if(!used)continue
  for(const id of [a,b,c]){
   if(!lookup.has(id)){lookup.set(id,ids.length);ids.push(id)}
   idx.push(lookup.get(id))
  }
 }
 if(!idx.length)return
 const g=new BufferGeometry()
 for(const key of ['position','normal','skinIndex','skinWeight']){
  const a=original.attributes[key]
  const attr=new BufferAttribute(new a.array.constructor(ids.length*a.itemSize),a.itemSize,a.normalized)
  for(let i=0;i<ids.length;i++)attr.copyAt(i,a,ids[i])
  g.setAttribute(key,attr)
 }
 const uv=[]
 for(const i of ids)uv.push(.5+p.getX(i)/width,(top-p.getY(i))/height)
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere()
 return g
}

export function mountPrint(actor){
 let body
 actor.rig.traverse(m=>{if(m.isSkinnedMesh&&m.material.name==='Góra • sweatshirt')body=m})
 if(!body)return {set(){},dispose(){}}
 const level=min(3,max(0,actor.detail|0))
 const tile=acquire(level)
 const release=()=>{if(!--tile.refs){tile.map.dispose();tiles.delete(level)}}
 const g=patch(body.geometry,tile)
 if(!g){release();return {set(){},dispose(){}}}
 const mat=new MeshStandardMaterial({
  name:'Złota nić • Warszawa',map:tile.map,roughness:.65,metalness:.065,
  transparent:true,alphaTest:.016,depthWrite:false,polygonOffset:true,
  polygonOffsetFactor:-1,polygonOffsetUnits:-2
 })
 const mesh=new SkinnedMesh(g,mat)
 mesh.name='Ada_Haft'
 mesh.bind(body.skeleton,body.bindMatrix)
 mesh.bindMode=body.bindMode
 mesh.frustumCulled=body.frustumCulled
 // Keep the copied panel exactly coplanar even in motion. Depth bias
 // handles the thread offset without a second fitted version of the garment.
 body.add(mesh)
 const tris=g.index.count/3
 let visible=false,released=false
 function set(on){
  if(released||!!on===visible)return
  mesh.visible=visible=!!on
  if(actor.diagnostics){
   actor.diagnostics.triangles+=(visible?1:-1)*tris
   actor.diagnostics.draws+=visible?1:-1
  }
 }
 function dispose(){
  if(released)return
  set(false);released=true
  mesh.removeFromParent()
  g.dispose();mat.dispose()
  release()
 }
 set(true)
 return {set,dispose}
}
