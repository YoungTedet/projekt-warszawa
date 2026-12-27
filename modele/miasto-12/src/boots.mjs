import * as T from 'three'

const {sin,cos,PI,abs,max,min}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>Math.exp(-x*x)

// A pointed last, a bevelled welt and a separately stacked heel. The high
// shaft follows the shin, with a soft transition above the ankle.
export function tallBoots(actor){
 const {rig,skeleton:sk,detail:l,diagnostics:stats}=actor,old=[]
 rig.traverse(m=>{if(m.isSkinnedMesh&&/^(Obuwie_|Buty_i_skarpety_)/.test(m.name))old.push(m)})
 for(const m of old){
  stats.triangles-=(m.geometry.index?.count||m.geometry.attributes.position.count)/3
  stats.draws--;m.removeFromParent();m.geometry.dispose();m.material.dispose()
 }
 const pos=[],col=[],uv=[],si=[],sw=[],ix=[],N=[32,16,10,8][l]
 const grain=new T.Color('#806652'),edge=new T.Color('#342720'),heel=new T.Color('#453029')
 const tone=new T.Color(),cap=new T.Color('#ad9276')
 for(const s of [-1,1]){
  const joint=n=>sk.bones.findIndex(b=>b.name===(s>0?'Left':'Right')+n)
  const foot=joint('Foot'),toe=joint('ToeBase'),shin=joint('Leg')
  const rows=s>0?[
   [106,43,20,47],[114,45,21,49],[120,44,21,47],[136,46,22,47],
   [160,46,22,48],[210,48,25,51],[266,51,28,54],[302,55,31,56],
   [341,55,35,57],[348,56,35,58],[352,55,35,58],[352,52,35,54],[330,49,35,52]
  ]:[[111,41,20,45],[128,44,22,47],[132,42,22,45],[132,38,22,40]]
  const upper=[[9,40,78,114],[14,42,78,115],[21,41,74,112],[28,41,64,100],
   [34,41,52,88],[41,41,43,78],[52,41,36,68],[64,39,29,60],[76,38,21,50],
   [88,40,20,48],[95,43,20,48],[101,41,20,46],...rows]
  const bottom=[[1,43,78,116],[4,44,78,117],[8,44,78,117],[10,43,78,116],[12,41,78,115]]
  const stack=[[0,27,-4,30],[4,28,-4,30],[7,28,-4,30],[33,31,-3,34],[42,32,-3,35]]
  function loft(table,part){
   const boot=part==='upper',block=part==='heel'
   const keep=table.filter((_,k)=>!l||k===0||k===table.length-1||k%[1,2,3,5][l]===0||
    (boot&&[2,6,9,table.length-3].includes(k)))
   const first=pos.length/3
   for(const [j,[h,w,z0,d]] of keep.entries())for(let i=0;i<=N;i++){
    const a=2*PI*i/N,b=sin(a),f=cos(a),n=pos.length/3
    const front=max(f,0),point=smooth((80-h)/49)*(block?0:1)
    const shaft=smooth((h-58)/45)
    const x0=151-28*smooth((h-68)/292)+6*front*point
    const flare=1+.09*sin(a*2+h/11)*bell((h-107)/29)*shaft
    const ankle=1.65*sin(h*.24+3.1*f+2*s)*bell((h-111)/29)
    const width=w*flare*(1-.66*point*front**2.5-.14*point*max(0,-f))
    const x=s*x0+Math.sign(b)*abs(b)**(block?.58:.93)*width
    const z=z0+d*Math.sign(f)*abs(f)**(block?.55:1)+ankle
    const arch=34*(1-smooth((z+2)/104))*smooth((70-h)/38)
    const lift=4.8*smooth((z-151)/39)
    const y=h+(block?0:arch+lift)+3*shaft*smooth((h-235)/87)*sin(a+s)
    pos.push(x*.001,y*.001,z*.001)
    const nt=.94*smooth((z-66)/95)*(1-shaft),ns=smooth((h-58)/52)
    si.push(foot,shin,toe,0);sw.push(1-nt-ns,ns,nt,0)
    const seam=bell(f/.064)*shaft,welt=h>346&&s>0
    const light=boot?(.92+.047*sin(4*a+h*.012)+.034*sin(6*a-h*.019)+ankle*.05-.26*seam-.25*bell((h-11)/6)):
      block?.82+.21*sin(h*.7):.72+.35*bell((h-8)/2)
    tone.copy(boot?welt?cap:grain:block?heel:edge).multiplyScalar(light)
    col.push(...tone);uv.push(i/N*4,(y+z*.27)/90)
    if(i&&j){const q=n-N-2;ix.push(q,q+1,n,q,n,n-1)}
   }
   if(!boot){
    const last=pos.length/3-(N+1)
    // Follow the curved arch with transverse strips across the outsole.
    for(let i=0;i<N/2;i++){
     for(const [row,flip] of [[first,true],[last,false]]){
      const a=row+i,b=row+N-i,c=a+1,d=b-1
      if(i)flip?ix.push(a,b,c):ix.push(a,c,b)
      if(i<N/2-1)flip?ix.push(c,b,d):ix.push(c,d,b)
     }
    }
   }
  }
  loft(upper,'upper');loft(bottom,'sole');loft(stack,'heel')
 }
 const g=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',pos,3],['color',col,3],['uv',uv,2],['skinWeight',sw,4]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(ix);g.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({name:'Kozaki • taupe',roughness:.71,side:T.DoubleSide,vertexColors:true})
 if(l<2){
  const n=96,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
   const k=Math.round(229+11*sin(i*1.93)+8*sin(i*17.178)+6*cos(i*.157))
   data.set([k,k,k,255],i*4)
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
  mat.map=map;mat.bumpMap=map;mat.bumpScale=.00023;mat.addEventListener('dispose',()=>map.dispose())
 }
 const m=new T.SkinnedMesh(g,mat)
 m.name='A09_Kozaki';m.frustumCulled=false;m.receiveShadow=m.castShadow=true
 m.bind(sk,new T.Matrix4());rig.add(m)
 stats.triangles+=ix.length/3;stats.draws++
}

