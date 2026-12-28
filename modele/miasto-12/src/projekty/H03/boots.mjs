import * as T from 'three'
const {sin,cos,min,max,abs,PI}=Math,tau=2*PI
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const frac=x=>x-Math.floor(x)
const spow=(x,a)=>Math.sign(x)*abs(x)**a
// Width, heel, toe, heel height, toe height, vertical UV (all lengths mm).
// The welt is wider than the toe box. The oval cuff folds over the ankle.
const rows=[
 [47,-32,185,0,0,.005],[49,-35,188,3,3,.037],[49,-35,188,25,11,.111],
 [49,-35,188,29,15,.15],[45,-31,182,30,16,.174],
 [45,-31,180,43,33,.264],[44,-31,165,51,43,.33],
 [42,-30,129,60,54,.421],[41,-29,103,71,65,.48],
 [41,-28,86,87,81,.586],[40,-27,70,102,100,.675],
 [41,-28,68,109,107,.72],[45,-29,68,111,109,.741],
 [45,-29,68,123,122,.80],[41,-28,65,125,124,.82],
 [38,-25,59,126,126,.843],[37,-24,57,145,145,.96],
 [28,-18,46,145,145,.985],[22,-12,39,132,132,.999]
]
let image
function leather(){
 if(!image){
  const n=256,buf=new Uint8ClampedArray(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=4*(i+n*j),u=(i+.5)/n,v=(j+.5)/n,x=abs(u-.5)
   const w=.954+.093*frac(137.11*sin(i*13.21+j*63.76))
   let color,grain=w
   if(v<.111){
    color=[34,30,34];grain*=.93+.092*cos(tau*64*u)+.05*cos(tau*21*v)
   }else if(v<.165){
    color=abs(v-.137)<.0038&&frac(u*68)<.67?[199,156,99]:[99,65,46]
    grain*=.85+.22*cos(tau*20*(v-.134))
   }else if(v<.72){
    color=[67,49,47]
    const seam=abs(x-.182-.045*sin(tau*v))
    const fold=sin(77*v+1.6*cos(tau*5*u))*.053
    grain*=.92+fold+.11*cos(tau*4*u)+.09*sin(62*u)*sin(21*v)
    if(seam<.005)grain*=.53
    if(abs(seam-.01)<.0025&&frac(v*46)<.61)grain*=1.83
    const strap=v-.505+.064*x
    if(abs(strap)<.065){
     color=[52,38,38]
     if(abs(abs(strap)-.043)<.005)color=[123,91,60]
     const buckle=max(abs((u-.656)/.038),abs(strap/.058))
     if(buckle<1.08&&(buckle>.75||abs(u-.656)<.004))color=[204,162,94]
    }
   }else if(v<.84){
    color=[61,46,45];grain*=.79+.293*cos(54*(v-.779))
   }else{
    color=[47,41,43];grain*=v>.96?.55:.9+.19*cos(tau*62*u)
   }
   for(let c=0;c<3;c++)buf[k+c]=color[c]*grain
   buf[k+3]=255
  }
  image=new Uint8Array(buf.buffer)
 }
 const t=new T.DataTexture(image,256,256);t.name='Halina • ścieg, skóra i sprzączka'
 t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.anisotropy=4
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
export function boots(actor){
 const old=[]
 actor.rig.traverse(m=>{if(m.isSkinnedMesh&&/^(Buty_i_skarpety|Obuwie)_/.test(m.name))old.push(m)})
 const pair=old.find(m=>m.material.name==='Buty')
 if(!pair)return
 const l=actor.detail,n=[20,12,9,7][l],bands=[
  rows.map((_,i)=>i),[0,2,3,5,6,8,10,12,14,16,18],
  [0,3,5,8,10,14,16,18],[0,3,6,9,14,16,18]
 ][l],pos=[],uv=[],joints=[],weights=[],indices=[]
 for(const side of [-1,1]){
  const [leg,foot,toe]=['Leg','Foot','ToeBase'].map(s=>actor.skeleton.bones.findIndex(b=>b.name===(side>0?'Left':'Right')+s))
  const start=pos.length/3
  const tri=(a,b,c)=>side>0?indices.push(a,b,c):indices.push(c,b,a)
  for(let j=0;j<bands.length;j++){
   const [rx,back,front,high,low,v]=rows[bands[j]]
   for(let i=0;i<=n;i++){
    const u=i/n,a=tau*(u-.5),f=(spow(cos(a),.777)+1)*.5
    const z=back+(front-back)*f
    const y=high+(low-high)*f+(bands[j]<5?5*smooth((z-149)/39):0)
    const toeBox=smooth((90-y)/54),bias=toeBox*(.74+.23*f)
    const x=178+3*toeBox+spow(sin(a),.803)*(rx*(1+bias*.08))
    const heel=smooth((y-53)/104)*(1-smooth((z-62)/51))
    const curl=smooth((z-88)/82)*(1-heel)
    const index=pos.length/3
    pos.push(side*x*.001,y*.001,z*.001);uv.push(u,v)
    joints.push(leg,foot,toe,0);weights.push(heel,1-heel-curl,curl,0)
    if(i&&j){
     const a=index-n-2
     tri(a,a+1,index);tri(a,index,index-1)
    }
   }
  }
  for(let i=1;i<n-1;i++)tri(start,start+i+1,start+i)
 }
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['skinWeight',weights,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 g.setIndex(indices);g.computeVertexNormals()
 const normal=g.attributes.normal
 for(let i=0;i<normal.count;i+=n+1){
  const a=new T.Vector3().fromBufferAttribute(normal,i),b=new T.Vector3().fromBufferAttribute(normal,i+n)
  a.add(b).normalize();normal.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i+n,a.x,a.y,a.z)
 }
 for(const m of old){
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose()
  if(m!==pair){actor.diagnostics.draws--;m.removeFromParent();m.material.dispose()}
 }
 actor.diagnostics.triangles+=indices.length/3
 pair.geometry=g
 const mat=pair.material,map=leather()
 mat.color.set(0xffffff);mat.map=map;mat.normalMap=null;mat.vertexColors=false
 mat.roughness=.58;mat.metalness=.025;mat.side=T.DoubleSide;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>map.dispose())
}
