import * as T from 'three'
import {form,metricUV,weave,color,smooth,bell,project} from '../D15/cloth.mjs'
import {garmentUV} from '../G04/knit.mjs'
const {abs,sin,cos,min,max,PI,round,floor}=Math,tau=2*PI
const midnight=[28,29,53], ochre=[243,148,21], rose=[185,21,71], peridot=[53,150,73], violet=[152,67,175], azure=[67,141,203]
function jacquard(d,plain){
 const n=[1024,512,256,128][d],pixels=new Uint8Array(4*n*n)
 // Large scattered intarsia lozenges with overstitched contrasting checks.
 const motif=[[.30,.273,.093,.149,rose],[.477,.275,.04,.074,azure],[.697,.297,.093,.157,ochre],
 [.534,.491,.092,.146,peridot],[.365,.565,.071,.121,ochre],[.685,.55,.051,.104,rose],
 [.403,.399,.034,.054,[189,188,198]],[.595,.378,.037,.060,violet],[.26,.49,.032,.069,[245,75,27]],
 [.462,.682,.036,.055,rose],[.238,.712,.077,.105,azure],[.639,.701,.054,.093,azure]]
 let seed=2980
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,k=4*(y*n+x)
  const col=round(194*u),row=round(183*v)
  let rgb=midnight,thread=false
  if(!plain&&v>.174&&v<.925){
   for(const [a,b,w,h,c] of motif){
    if(abs(col/194-a)/w+abs(row/183-b)/h<1){rgb=c;break}
   }
   for(const s of [-1,1]){
    const i=9.47*(v-.46)+s*(u-.5)*15
    if(abs(i-round(i))<.021&&abs(u-.48)<.31&&v<.71&&v>.24&&(round(i)+10)%3===0)thread=true
   }
  }
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const p=1+(d<2?.132:.04)*cos(tau*(183*v-.9*abs(194*u-col)))+.056*sin(73*u+3*cos(v*21))+.23*(seed/4294967296-.5)
  for(let i=0;i<3;i++)pixels[k+i]=min(255,p*rgb[i]+(thread?[55,39,22][i]:0))
  pixels[k+3]=255
 }
 const map=new T.DataTexture(pixels,n,n)
 map.name=plain?'Hanna • granat':'Hanna • romby'
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}
function fringe(a){
 const d=a.detail,h=form(a,'A06_Grzywka','Grzywka • miedź'),base=color('#562514'),honey=color('#a95427')
 const count=[21,16,11,8][d],width=2.4/count
 const wave=(u,v)=>{
  const t=(u-.5)*2
  const phi=t*1.04-.054*(1-v)+.043*sin(PI*v)
  const angle=v*1.02+.22
  const y=1514+13*t*t+104*(sin(angle)-.218)
  return [82*sin(phi)*cos(angle-.22)*(1-.24*v),y-.5*v-10*v**4-1.6*(1-v),54+cos(phi)*(111*cos(angle-.23)+6*sin(v*PI))-18*v**3]
 }
 for(let i=0;i<count;i++){
  const mul=1+.2*sin(i*7.7)
  const edge=(u,v)=>{
   const w=(i+.5)/count+(u-.5)*width*(.65+.08*sin(PI*v))
   let [x,y,z]=wave(w,v)
   const ridge=sin(PI*u)
   const fringe=(4.1*sin(i*8.46)-4.1*ridge+2.4*u+2.7*sin(i*.7))*(1-v)**3
   return [x+v*1.2*sin(7*i),y+fringe,z+ridge*3.4-5.8*(1-v)**6]
  }
  h.panel(d?2:5,d>1?4:9,edge,(u,v)=>base.clone().lerp(honey,.23+.24*sin(u*PI)+.14*sin(v*PI)).multiplyScalar(mul*(.56+.50*sin(PI*(.03+.9*v))+.14*cos(u*21))))
 }
 for(const s of [-1,1])h.panel(d?2:4,d?8:17,(u,v)=>{
  const t=v*1.48
  return [s*(68+12*sin(2*t)+4*sin(t*4+s)+8*(u-.5)*(1-v)),1558-(123+13*s)*v,95+17*sin(t*4.6-.7)+(u-.5)*10*(1-v)]
 },(u,v)=>base.clone().lerp(honey,.52*sin(PI*u)+.1))
 h.finish({roughness:.72})
 const tie=form(a,'A06_Gumka','Aksamit • granat')
 tie.panel(d>1?12:24,d?6:14,(u,v)=>{
  const t=u*tau,r=16+6*sin(PI*v)+1.8*cos(9*t+2*v)
  return [r*cos(t),1555+7*v+r*sin(t),-49-33*v+3*sin(t)]
 },(u,v)=>color('#221933').multiplyScalar(.78+.18*cos(9*u*tau+2*v)))
 tie.finish({roughness:.94})
}
function chain(a,g){
 const n=[84,60,40,28][a.detail],sides=a.detail?4:6
 const piece=form(a,'A06_Lancuszek','Łańcuszek • satynowe złoto'),gold=color('#efbc68')
 const ray=project(g,'y',q=>q.y>1175&&abs(q.x)<170)
 const nodes=[]
 for(let i=0;i<=n;i++){
  const theta=i*tau/n,s=sin(theta),c=cos(theta)
  const y=1346-86*max(0,c)**2.4-13*max(0,-c)
  const [x,b,z,w]=ray(258*s,y,26+258*c,-s,0,-c,-2.8)
  const gap=[0,1.35,1.8,2.4][a.detail]*smooth((c-.01)/.38)
  nodes.push({x,y:b,z:z+gap,w,s,c})
 }
 piece.panel(n,sides,(u,v)=>{
  const {x,y,z,w,s,c}=nodes[round(n*u)],r=1.42+.3*cos(u*tau*32)
  return [x+s*r*cos(tau*v),y+r*sin(tau*v),z+c*r*cos(tau*v),w]
 },(u,v)=>gold.clone().multiplyScalar(.82+.21*cos(tau*n*u/3)))
 piece.finish({roughness:.31,metalness:.61})
}
export function tailor(a){
 let top
 a.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,g=m.geometry,p=g.attributes.position
  if(mat.name==='Góra • knit'){
   top=m
   const sk=a.skeleton.bones.map(b=>/Arm|Hand/.test(b.name))
   const {skinIndex:ix,skinWeight:wt}=g.attributes
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    let w=0
    for(let j=0;j<4;j++)if(sk[ix.getComponent(i,j)])w+=wt.getComponent(i,j)
    const core=1-smooth(w/.8),front=smooth((z-.018)/.078)
    const bias=bell((y-.923)/.063)
    const tuck=core*(.041*smooth((1.012-y)/.191)+.007*bias*sin(35*x+42*z))
    const fold=.004*bias*sin(87*y+15*x)+.002*bell((y-1.10)/.12)*sin(21*x+23*y)
    p.setXYZ(i,x*(1+core*(.064*bell((y-1.075)/.14)-.073*smooth((.90-y)/.05))),y+tuck-.014*core*smooth((y-1.305)/.051),
     z+core*(front*(fold-.024*bell((y-1.048)/.193))-.007*bias))
   }
   g.computeVertexNormals();garmentUV(m,true)
   const maps=m.userData.dyes=[jacquard(a.detail,true),jacquard(a.detail,false)]
   mat.color.set('#ffffff');mat.map=maps[1];mat.vertexColors=false;mat.roughness=.96;mat.side=T.DoubleSide;mat.needsUpdate=true
   mat.addEventListener('dispose',()=>maps.forEach(t=>t.dispose()))
  }else if(mat.name==='Dół • ankle'){
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const t=bell((y-.426)/.067)
    const calf=smooth((.88-y)/.17)
    const axis=Math.sign(x)*(.165-.080*y/.88)
    p.setXYZ(i,x-.218*calf*(x-axis),y+.006*smooth((.283-y)/.082),z-.17*calf*(z-.025)+.0036*t*sin(108*y+17*x))
   }
   g.computeVertexNormals();metricUV(g);weave(mat,'#242943',a.detail,true);mat.vertexColors=false
  }else if(mat.name==='Rzęsy'){
   mat.opacity=.48;mat.transparent=true;mat.depthWrite=false
  }
 })
 fringe(a)
 chain(a,top.geometry)
}

