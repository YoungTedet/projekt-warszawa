import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'

const olive='#74705b'
export const descriptor={id:'A08',base:'f',key:'f-photoah',label:'Tamara',age:25,photo:'P01/08',group:'Na mieście',
 height:170,top:'cropzip',bottom:'baggy',tc:olive,bc:olive,hair:'tail',shade:'#493525',extras:'cap:wine,tote',print:'aDI'}
export const settings={source:'A08',face:'A08',head:'A08',blend:0,base:'f',seed:8,height:170,style:'source',
 hairColor:descriptor.shade,brow:'silk',browColor:'#634735',top:'track',bottom:'denim',topColor:'#ffffff',bottomColor:'#ffffff',
 skin:'#fff5e8',iris:'#765333',shoes:'#ffffff',glasses:'square',stylize:.49,
 build:-.17,shoulders:-.08,waist:-.28,hips:.02,legs:.34,arms:-.07,thighs:-.08}

export async function preview(load,detail=0){
 const model=await load(detail?'A08-daleko.glb':'A08.glb')
 const engine=createEngine({load:async()=>model})
 // Local-only adapter. No edits to the roster, recipe presets or model files.
 const prior=bySource.get('A08')
 if(!prior)bySource.set('A08',descriptor)
 let actor
 try{
  actor=await engine.create(settings,{detail})
  const textures=tailor(actor)
  let triangles=0,draws=0
  actor.rig.traverse(m=>{
   if(!m.isMesh)return
   triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3;draws++
  })
  Object.assign(actor.diagnostics,{triangles,draws})
  actor.sample(0,'pose')
  return {...actor,dispose(){actor.dispose();engine.dispose();textures.forEach(t=>t.dispose())}}
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!prior)bySource.delete('A08')}
}
const {abs,min,max,sin,cos,exp,PI}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// Graphic layers share the wearable's UV space. The caller owns the returned texture.
export function renderGraphic(id){
 if(id==='tamara-krata-gora'||id==='tamara-krata-dol')return plaid('check')
 if(id==='tamara-kolnierzyk')return plaid('collar')
 if(id==='tamara-krawat')return plaid('tie')
 throw Error('Nieznana grafika A08 '+id)
}
function plaid(layer='all'){
 const n=1024,rgba=new Uint8Array(4*n*n)
 const line=t=>abs(t-Math.round(t))
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const x=(j+.5)/n-.5,y=(i+.5)/n+.65,u=abs(x)
  const k=4*(i*n+j)
  const warp=line(x*116+.07),weft=line(y*121)
  const check=warp<.061?23:weft<.055?15:warp<.17?-12:weft<.16?-5:0
  const grain=5.1*sin((i+j)*PI*.702)+3.6*sin(.75*i)*sin(.83*j)
  const v=check+grain+3*sin(23*x+4*y)
  let r=100+v,g=98+v,b=77+v,piece='check'
  // The shirt panel lies inside a short V opening. Vertical knot and
  // diagonal stripe directions reverse at the knot, as on a tied tie.
  const neck=y-1.072
  if(layer!=='check'&&neck>0&&neck<.114&&u<neck*.66){
   piece='collar'
   const seam=u>neck*.66-.006
   const collar=neck>.054+abs(u-.041)*.81
   const knot=neck>.068
   const width=knot?.009+.29*(neck-.068):.015-.093*neck
   const silk=line(94*(y+(knot?-.47:.47)*x))
   if(seam){r=57;g=57;b=44}
   else if(u<width&&neck<.090){
    piece='tie'
    const t=silk<.14?95:silk<.21?-28:0
    const light=18*cos(x*240)
    r=92+t+light;g=38+t+light;b=62+t+light
   }else if(collar){r=246;g=244;b=238}
   else {r=207;g=209;b=216}
  }
  if(layer==='all'||piece===layer){
   rgba[k]=r;rgba[k+1]=g;rgba[k+2]=b;rgba[k+3]=255
  }
 }
 const map=new T.DataTexture(rgba,n,n)
 map.name='A08 • Oliwkowa kratka i jedwab'
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true;map.anisotropy=4
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}
function locks(actor){
 const sk=actor.skeleton,head=sk.bones.findIndex(b=>b.name==='Head')
 const neck=sk.bones.findIndex(b=>b.name==='Neck'),spine=sk.bones.findIndex(b=>b.name==='Spine2')
 const p=[],ix=[],si=[],sw=[],colors=[],lod=!!actor.detail
 // Elliptical sections change width along each lock. The transported frame
 // preserves the highlight across bends while hair transitions to the chest.
 function ribbon(path,steps,radial,radius,tint,flat=.78){
  const start=p.length/3,curve=new T.CatmullRomCurve3(path),axis=new T.Vector3(1,0,0)
  for(let i=0;i<=steps;i++){
   const t=i/steps,v=curve.getPoint(t),tangent=curve.getTangent(t)
   const z=new T.Vector3().crossVectors(tangent,axis).normalize()
   axis.crossVectors(z,tangent).normalize()
   const r=.001*radius(t)
   const a=smooth((v.y-1.173)/.07),b=smooth((1.17-v.y)/.074)
   for(let j=0;j<radial;j++){
    const angle=j*2*PI/radial
    const q=v.clone().addScaledVector(axis,r*cos(angle)).addScaledVector(z,flat*r*sin(angle))
    p.push(q.x,q.y,q.z);si.push(head,neck,spine,0);sw.push(a,1-a-b,b,0)
    const light=tint*(.85+.22*sin(angle*2)+.18*sin(angle*3+.4)+.11*t)
    colors.push(light,light*(.91+.10*t),light*(.77+.11*t))
    const l=start+i*radial+j,h=start+i*radial+(j+1)%radial
    if(i<steps)ix.push(l,l+radial,h,h,l+radial,h+radial)
   }
  }
 }
 for(const s of [-1,1]){
  const path=a=>a.map(([x,y,z])=>new T.Vector3(.001*s*x,.001*y,.001*z))
  const lock=(a,r,tint,thin=false)=>ribbon(path(a),lod?8:thin?16:17,lod?4:thin?5:8,
   t=>r*(.8+.23*sin(t*PI))*(1-.98*smooth((t-.53)/.47))*(.22+.78*smooth(t/.12)),tint,thin?.83:.79)
  // Two fans sweep from the nape into low pigtails, instead of a horizontal
  // cut across the back. The two sides leave the cap at different angles.
  const count=lod?10:17
  for(let n=0;n<=count;n++){
   const t=n/count,a=.94+2.25*t,q=sin(4.5*n+s),w=cos(1.81*n)
   lock([[66*sin(a),1344,35+81*cos(a)],
    [74*sin(a-.12*t),1310+11*cos(a)+2*q,34+88*cos(a-.11*t)],
    [78*sin(a-.40*t)+q*2,1274-12*t+5*q,34+83*cos(a-.40*t)+w],
    [74*sin(a-.69*t)+3*w,1252-18*t+4*w,33+76*cos(a-.89*t)],
    [76+7*w,1236-8*t+q*4,51-22*t],[75+6*w,1208+5*s,74+6*q],
    [71+6*w,1181+8*w,90+9*q]],lod?13:10,.47+.22*q*q)
  }
  // Wispy face-framing strands escape from the edge of the cap.
  for(let n=0;n<(lod?5:9);n++){
   const t=n/(lod?5:9),q=sin(3.21*n+2*s),w=cos(n*3.93)
   const x=57+10*t
   lock([[x-8,1340,82-31*t],[x+2,1311,77-22*t],
    [x+10+2*q,1286,67-15*t],[x+8+q,1255+6*w,69-16*t],
    [x+6+4*q,1223+12*t,79-8*t+3*w],[x+8+4*w,1190+9*q,94-11*t+4*q],
    [x+7+8*w,1163+18*q,107+6*w]],n%2?1.6:6.7,.66+.35*w*w,n%2!==0)
  }
  const endY=s>0?1111:1094,endX=s>0?81:94
  // A three-strand plait alternates over and under. Its last loops tighten
  // irregularly as the plait tapers toward the band.
  const guide=new T.CatmullRomCurve3(path([[57,1276,23],[74,1231,58],
    [74+3*s,1197,88],[71+6*s,1166,102],[76+3*s,1138,118],
    [endX,endY,137]]))
  for(let n=0;n<3;n++){
   const ribbonPath=[],litPath=[]
   for(let j=0;j<=36;j++){
    const t=j/36,v=guide.getPoint(t),a=2*PI*(n/3+t*(1.17+.28*t)+.06*s+.028*sin(3*PI*t))
    const spread=smooth(t/.27)*(1-.55*smooth(t))*(1-.72*smooth((t-.89)/.11))
    v.x+=s*.014*spread*sin(a)
    v.z+=.0065*spread*sin(2*a)
    ribbonPath.push(v);litPath.push(v.clone().add(new T.Vector3(.0016*s,.001,.0068*spread)))
   }
   ribbon(ribbonPath,lod?24:48,lod?5:9,t=>9.6*(.45+.55*smooth(t/.12))*(1-.49*t)*(1-.39*smooth((t-.88)/.12)),.64+.16*n,.84)
   if(!lod)ribbon(litPath,36,4,t=>.84*(1-.66*t),1.41)
  }
  for(let n=0;n<(lod?7:20);n++){
   const q=sin(n*4.11+s),w=cos(n*1.73+s),x=endX+4*w
   lock([[x,endY+5,136+q],[x+4*w,endY-18,140+5*q],
    [x+9+9*w,endY-39+10*s,143+6*q],[x+25+12*w,endY-48+14*s+6*q,147+7*q],
    [x+37+14*w,endY-42+12*s+9*q,145+9*q]],n%3===0?4.7:1.55,.69+.42*w*w,n%3!==0)
  }
  for(let n=0;n<2;n++)ribbon(path([[endX,endY+4-n*3,137],[endX,endY-n*3,138]]),
   2,lod?8:12,()=>8.1,n?.15:.27,.86)
 }
 const g=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',p,3],['skinWeight',sw,4],['color',colors,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(ix);g.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({name:'Warkocze',color:'#674532',roughness:.65,vertexColors:true,side:T.DoubleSide})
 const m=new T.SkinnedMesh(g,mat);m.name='A08_Warkocze';m.bind(sk,new T.Matrix4())
 m.frustumCulled=false;m.castShadow=true;actor.rig.add(m)
}
// Imported assemblies share a material but not a vertex buffer island.
function islands(g){
 const owner=Int32Array.from({length:g.attributes.position.count},(_,i)=>i),ix=g.index.array
 function root(i){while(i!==owner[i])i=owner[i]=owner[owner[i]];return i}
 for(let i=0;i<ix.length;i+=3){
  const a=root(ix[i])
  owner[root(ix[i+1])]=a;owner[root(ix[i+2])]=a
 }
 return owner.map((_,i)=>root(i))
}
function retain(g,id,include){
 const ix=g.index.array,kept=[]
 for(let i=0;i<ix.length;i+=3)if(include(id[ix[i]]))kept.push(ix[i],ix[i+1],ix[i+2])
 g.setIndex(kept)
}
function hairline(g){
 const id=islands(g),p=g.attributes.position,tail=new Set()
 for(let i=0;i<p.count;i++)if(p.getZ(i)<-.057||p.getY(i)<1.213)tail.add(id[i])
 retain(g,id,k=>!tail.has(k))
}
function embroidery(){
 const side=128,data=new Uint8Array(side*side*4)
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const i=4*(y*side+x),v=Math.round(224+13*sin(PI*(x+y)/4)+9*cos(PI*x*.5)*sin(PI*y*.5)+8*cos(PI*x/16)*sin(PI*y/32))
  data[i]=data[i+1]=data[i+2]=v;data[i+3]=255
 }
 const map=new T.DataTexture(data,side,side)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}
// Six separately shaded panels over an oval sweatband. Units here are mm.
// The visor and crown share the same curved root, including the upturned ends.
function cap(actor,m,canvas){
 const trim=m.material.name==='35121c',lod=!!actor.detail
 const pos=[],col=[],ix=[],uv=[],si=[],sw=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 const V=(...xyz)=>new T.Vector3(...xyz)
 function vertex(p,c,u,v,shade=1){
  pos.push(.001*p.x,.001*p.y,.001*p.z)
  col.push(shade*c.r,shade*c.g,shade*c.b)
  uv.push(u,v);si.push(head,0,0,0);sw.push(1,0,0,0)
 }
 function patch(n,k,fn,hex,pitchX=1,pitchY=1){
  const c=new T.Color(hex)
  for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
   const a=pos.length/3,b=a+k+1,u=i/n,v=j/k
   const [point,s=1]=fn(u,v)
   vertex(point,c,pitchX*u,pitchY*v,s)
   if(i<n&&j<k)ix.push(a,b,a+1,b,b+1,a+1)
  }
 }
 function thread(f,n,r,c){
  const curve=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>f(i/n)))
  const geom=new T.TubeGeometry(curve,n,r,lod?4:6)
  const {position:p}=geom.attributes,color=new T.Color(c),base=pos.length/3
  for(let i=0;i<p.count;i++)vertex(V().fromBufferAttribute(p,i),color,i*.042,0)
  for(let i of geom.index.array)ix.push(base+i)
  geom.dispose()
 }
 function dome(a,t,offset=0){
  const arc=1.5705*t,s=sin(arc),q=cos(arc)**.73
  const forward=cos(a),seam=cos(6*a),rise=1320+18*max(0,forward)+10*max(0,-forward)
  const gather=(.013*sin(11*a-3*t)+.010*cos(18*a+2*t))*sin(PI*t)
  const radius=q*(1-.009*seam+gather)+.004*sin(2*arc)
  return V((81*radius+offset*cos(arc))*sin(a),
    rise+(1411-rise)*s+offset*s,
    37-6*s+(101*radius+offset*cos(arc))*forward)
 }
 function brim(u,v,offset=0){
  const edge=2*u-1,root=dome(edge*1.26,0),e=edge*edge
  const z=63*(1-e)**.58
  return V(root.x*(1+v*.14*(1-e)),root.y+7-(8+17*e-2.8*sin(PI*v))*v*(1-.70*e*e),
   root.z-3.1+v*(z+6)).add(V(0,offset,0))
 }
 const round=lod?32:72,steps=lod?8:16
 if(!trim){
  for(let i=0;i<6;i++)patch(lod?6:14,steps,(u,v)=>[
    dome((i+u)*PI/3,v),.91+.135*Math.pow(sin(PI*u),.6)+.02*sin(i*8)+.22*Math.pow(cos(PI*u),8)
   ],i===0||i===5?'#893e59':'#81354d',2.4,3.8)
  for(const [h,c] of [[0,'#90425d'],[-3.1,'#44192d']])patch(round/2,lod?4:9,
   (u,v)=>[brim(u,v,h),.87+.12*v],c,5.1,2.1)
  patch(round/2,1,(u,v)=>[brim(u,1,-3.1+v*3.1)],'#55192f')
  patch(round,1,(u,v)=>[dome(u*2*PI,0,-6*(1-v))],'#341626')
  patch(round,2,(u,v)=>[dome(u*2*PI,.038*v,.52)],'#641e39',11,.2)
  // Matching fabric-covered crown stud.
  patch(lod?8:16,6,(u,v)=>[V(6*sin(2*PI*u)*sin(PI*v),1411-3.6*cos(PI*v),31+6*cos(2*PI*u)*sin(PI*v))],'#581932')
 }else{
  for(let i=0;i<6;i++){
   const a=i*PI/3
   thread(t=>dome(a,t,.15),steps,.69,'#48162b')
   if(!lod)for(const d of [-1,1])thread(t=>dome(a+d*.026,t*.85,.35),steps,.29,'#a85e70')
   // Small metal-lined eyelets on each gore.
   const middle=a+PI/6
   const eye=(u,v)=>dome(middle+.054*v*sin(2*PI*u),.51+.020*v*cos(2*PI*u),.65)
   patch(lod?6:12,1,(u,v)=>[eye(u,.68*v)],'#21101c')
   thread(t=>eye(t,.88),lod?7:13,.65,'#ad6571')
  }
  thread(t=>dome(2*PI*t,.051,.45),round,.38,'#b76e7a')
  thread(t=>dome(2*PI*t,0,0),round,.72,'#3c1629')
  for(const d of lod?[.9]:[.75,.84,.93])thread(t=>brim(.015+t*.97,d,.18),round/2,.35,'#c07380')
  // Embroidered ribbon sweeps across the side panels.
  for(const s of [-1,1])for(const d of [0,.084]){
   patch(lod?14:32,2,(u,v)=>{
    const a=s*(.38+2.49*u),height=.07+d+.26*sin(PI*u)**1.25
    return [dome(a,height+v*(.015+.043*sin(PI*u)),1.0)]
   },'#351e2c',7,.3)
  }
  const glyph=[[-15,33],[-9,16],[0,30],[7,16],[15,33]]
  function point(x,y,h){return dome((x+(y-23)*.145)/102,y/126,h)}
  for(const [h,r,c] of [[1.1,2.28,'#4e172b'],[2.2,1.66,'#ffecbf']]){
   for(let j=0;j<4;j++)thread(t=>{
    const [x,y]=glyph[j],[u,v]=glyph[j+1]
    return point(x*(1-t)+u*t,y*(1-t)+v*t,h)
   },5,r,c)
  }
  thread(t=>point(t*25-14,10+2*t,1.6),7,.78,'#d7a260')
 }
 const g=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',pos,3],['skinWeight',sw,4],['uv',uv,2],['color',col,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(ix);g.computeVertexNormals()
 m.geometry.dispose();m.geometry=g
 Object.assign(m.material,{side:T.DoubleSide,roughness:.82,vertexColors:true,map:canvas})
 m.material.color.set('#ffffff');m.material.needsUpdate=true
}
// Sample the jacket in bind space. Carry its skin weights onto the raised
// lapels and silk, preserving their alignment in the fitting animation.
function neckline(actor,top,map){
 const g=top.geometry,{position:p,skinIndex,skinWeight}=g.attributes,ix=g.index.array
 const tris=[],pos=[],uv=[],si=[],sw=[],tri=[]
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  if(max(p.getY(a),p.getY(b),p.getY(c))<1.068||max(p.getZ(a),p.getZ(b),p.getZ(c))<.035)continue
  const x=p.getX(a),y=p.getY(a),u=p.getX(b)-x,v=p.getY(b)-y,s=p.getX(c)-x,t=p.getY(c)-y
  const d=u*t-v*s
  if(abs(d)>1e-10)tris.push({a,b,c,x,y,ux:t/d,uy:-s/d,vx:-v/d,vy:u/d})
 }
 function add(x,y,z,tx,ty,flap=false){
  if(flap){
   const w=smooth((y-1.144)/.049)
   si.push(actor.skeleton.bones.findIndex(b=>b.name==='Neck'),actor.skeleton.bones.findIndex(b=>b.name==='Spine2'),0,0)
   sw.push(w,1-w,0,0);pos.push(x,y,z);uv.push(.5+tx,ty-.65);return
  }
  let face,depth=0,l,r
  for(const a of tris){
   const u=(x-a.x)*a.ux+(y-a.y)*a.uy,v=(x-a.x)*a.vx+(y-a.y)*a.vy
   if(u<0||v<0||u+v>1)continue
   const h=p.getZ(a.a)*(1-u-v)+p.getZ(a.b)*u+p.getZ(a.c)*v
   if(h>depth){depth=h;face=a;l=u;r=v}
  }
  const weights=new Map()
  if(face){
   for(const [k,f] of [[face.a,1-l-r],[face.b,l],[face.c,r]])for(let j=0;j<4;j++){
    const b=skinIndex.getComponent(k,j)
    weights.set(b,(weights.get(b)||0)+f*skinWeight.getComponent(k,j))
   }
  }else{
   depth=.079
   weights.set(actor.skeleton.bones.findIndex(b=>b.name==='Neck'),1)
  }
  const best=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const total=best.reduce((n,a)=>n+a[1],0)
  for(let i=0;i<4;i++){si.push(best[i]?.[0]??0);sw.push((best[i]?.[1]??0)/total)}
  pos.push(x,y,depth+z);uv.push(.5+tx,ty-.65)
 }
 function panel(fn){
  const n=actor.detail?9:18,h=actor.detail?6:12
  for(let i=0;i<=n;i++)for(let j=0;j<=h;j++){
   const k=pos.length/3
   add(...fn(i/n,j*2/h-1))
   if(i<n&&j<h)tri.push(k,k+1,k+h+1,k+1,k+h+2,k+h+1)
  }
 }
 panel((t,u)=>{
  const y=1.073+.092*t,x=u*(.001+.060*t)
  return [x,y,.0019+.0015*(1-u*u),x,y]
 })
 // The collar tips cant forward and the knot rises above the blade.
 for(const side of [-1,1])panel((t,u)=>{
  const x=side*(.04-.009*t)+u*(.001+.021*t),y=1.127+.039*t
  return [x,y,.005+.004*(1-t)+.003*cos(u*1.6),x,y]
 })
 for(const knot of [false,true])panel((t,u)=>{
  const y=knot?1.14+.021*t:1.074+.067*t
  const half=knot?.009+.006*t:min(.002+.05*t,.015-.006*t)
  const puff=(1-u*u)*(knot?.010:.004)
  return [u*half,y,(knot?.008:.005)+puff,u*half*.86,y]
 })
 // Shirt stand, two turned down points, and the outer rim of the open jacket.
 panel((t,u)=>{
  const a=u*PI,q=cos(a)
  return [(.064-.007*t)*sin(a),1.145+t*(.047-.014*q),.011+(.083-.021*t)*q,.031+.003*t,1.173,true]
 })
 for(const side of [-1,1]){
  panel((t,u)=>{
   const v=(u+1)*.5
   const x=(.037+u*.002)*(1-t)+(.002+.059*v)*t
   const y=1.135+t*(.041+.015*v)
   const z=.104*(1-t)+(.080-.041*v*v)*t+.007*sin(t*PI)+.004*(1-u*u)
   return [side*x,y,z,.030+.005*t,1.173,true]
  })
  panel((t,u)=>{
   const v=(u+1)*.5
   const x=.033+.030*t+.022*v*t
   const y=1.114+.077*t-.011*v*t
   const z=.105-.076*t*t+.023*v*t+.008*sin(PI*t)
   return [side*x,y,z,side*(.183+x),y,true]
  })
 }
 const out=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',pos,3],['skinWeight',sw,4],['uv',uv,2]])
  out.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 out.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));out.setIndex(tri);out.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({name:'Wyłogi kurtki',map,roughness:.65,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(out,mat)
 mesh.name='A08_Wylogi';mesh.bind(actor.skeleton,new T.Matrix4())
 mesh.frustumCulled=false;mesh.castShadow=true;actor.rig.add(mesh)
}
// Place appliqué in the garment bind pose. Duplicate only nearby triangles,
// keeping the same joint weights, so stitching follows jacket and trousers.
function decorate(actor,source,name,label,project,paint,w,h){
 const data=new Uint8Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const color=paint((x+.5)/w,(y+.5)/h)
  if(color)data.set([...color,255],4*(y*w+x))
 }
 const texture=new T.DataTexture(data,w,h)
 texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;texture.needsUpdate=true
 const g=source.geometry,{position:p,normal,skinIndex,skinWeight}=g.attributes
 const at=Array.from({length:p.count},(_,i)=>project(p.getX(i),p.getY(i),p.getZ(i)))
 const ix=[],pos=[],norm=[],uv=[],si=[],sw=[],ids=new Map()
 const a=g.index.array
 for(let i=0;i<a.length;i+=3){
  const tri=[a[i],a[i+1],a[i+2]]
  if(tri.some(k=>!at[k]))continue
  if([0,1].some(c=>tri.every(k=>at[k][c]<0)||tri.every(k=>at[k][c]>1)))continue
  for(const k of tri){
   if(!ids.has(k)){
    ids.set(k,pos.length/3)
    for(let j=0;j<3;j++){
     norm.push(normal.getComponent(k,j))
     pos.push(p.getComponent(k,j)+.00065*normal.getComponent(k,j))
    }
    for(let j=0;j<4;j++){si.push(skinIndex.getComponent(k,j));sw.push(skinWeight.getComponent(k,j))}
    uv.push(...at[k])
   }
   ix.push(ids.get(k))
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,arr,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['skinWeight',sw,4]])
  geo.setAttribute(key,new T.Float32BufferAttribute(arr,n))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));geo.setIndex(ix)
 const mat=new T.MeshStandardMaterial({name,map:texture,alphaTest:.35,roughness:.73,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const piece=new T.SkinnedMesh(geo,mat)
 piece.name=label;piece.bind(actor.skeleton,new T.Matrix4());piece.frustumCulled=false
 actor.rig.add(piece)
 return texture
}
function finishing(actor,jacket,pants){
 const lamps=decorate(actor,jacket,'4d4e47','A08_Lampasy',(x,y,z)=>{
  const u=abs(x)-.14,v=y-1.10
  const s=.67*u-.74*v+.38*(z-.022),r=.74*u+.67*v
  const tolerance=actor.detail?.024:.002
  if(r<-tolerance-.021*smooth((s-.28)/.04)||abs(x)<(actor.detail?.065:.096))return
  const a=.016+.085*s+.075*smooth((s-.17)/.214)-(actor.detail?.009*exp(-(((s-.201)/.052)**2)):0)
  return [.5+(z-a-(actor.detail?.010:.013))/(actor.detail?.060:.071),(s+.04)/.378]
 },(u,v)=>{
  if(v<.008||v>.993)return
  const x=abs(u-.5),d=abs(x-.112)
  const weft=6*cos(v*1960)+3*cos(u*450)
  if(d<.071)return d<.061?[238+weft,235+weft,225+weft]:[175,169,153]
  if(x>.255&&x<.274)return[231,224,210]
  if(x<.31)return x>.285?[58,57,51]:[85+weft,84+weft,73+weft]
 },128,1024)
 const belt=decorate(actor,pants,'51544e','A08_Pas',(x,y,z)=>{
  if(z<.009)return
  return [.5+x/.315,(y-.66)/.22]
 },(u,v)=>{
  const x=(u-.5)*315,y=220*v,X=abs(x),w=sin(5*y)*cos(3*x)
  const d=Math.hypot(x,y-190)
  if(d<6.4){
   if(d<5)return abs(X-1.6)<.7&&abs(y-190)<1?[58,51,43]:[244,237,212]
   return d>6?[57,54,49]:[178,167,134]
  }
  if(abs(X-61)<4&&y>170&&y<205){
   const edge=abs(X-61)
   if(edge>3)return[52,51,41]
   if(y<172||y>203)return[170,162,133]
   return[121,118,92]
  }
  if(y>174&&y<205){
   if(y<175.4||y>203)return [63,61,51]
   if(y<177||y>201)return[164,159,133]
   if(abs(x)<1)return[55,54,49]
   const n=7*w+8*sin(x*.93)+4*cos(y*1.2)
   return[98+n,96+n,75+n]
  }
  const placket=x+18*smooth((y-55)/41)
  const pocket=X-82-.53*(172-y)
  const pleat=X-51-.14*(172-y)
  if(y<172&&y>55){
   if(X<.8||pocket<1.6&&pocket>-.5)return [56,52,43]
   if((abs(placket)<.55||abs(pocket+2)<.55)&&sin(y*2)>-.3)return[176,171,150]
   if(abs(pleat)<.85&&y>118)return[72,70,53]
  }
 },1024,512)
 const tag=decorate(actor,jacket,'4d4e47','A08_Suwak',(x,y,z)=>{
  if(z<.062)return
  return [.5+x/.031,(y-1.038)/.048]
 },(u,v)=>{
  const d=abs(u-.50-.07*sin(PI*v))
  if(v<.09||v>.86)return
  if(v>.62&&d<.202)return d<.13?[171,169,158]:[76,77,65]
  if(d<.156&&!(d<.065&&v<.35&&v>.19))return d<.102?[203,197,173]:[96,89,76]
 },64,96)
 const crest=decorate(actor,jacket,'4d4e47','A08_Haft',(x,y,z)=>{
  if(z<.054||x<.02||x>.165)return
  return [(x-.074)/.051,(y-1.026)/.039]
 },(u,v)=>{
  const y=v-.5,x=u-.5-y*.16
  const w=Math.abs(Math.abs(x)-(.17+.37*y))
  const thread=8*sin((v+.7*u)*317)
  if(abs(x)<.31&&y>-.325&&y<-.271+u*.026)return[207+thread,175+thread,111+thread]
  if(y<-.184||y>.263||abs(x)>.345)return
  if(w<.035||abs(abs(x)-(.089-.47*y))<.035&&y<.218)return [243+thread,238+thread,212+thread]
 },192,128)
 return [lamps,belt,tag,crest]
}
function pointed(m){
 const tints={'Guma':'#161316','Podeszwa':'#241b1e','Wypustka':'#5b3731','Buty':'#381f25','Okucia':'#bb915b','Sznurówki':'#251922'}
 const mat=m.material,kind=mat.name,shade=tints[kind]
 if(!shade)return
 mat.color.set(shade);mat.roughness=kind==='Buty'?.39:kind==='Okucia'?.26:.64
 mat.metalness=kind==='Okucia'?.73:0
 const g=m.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
  const c=Math.sign(x)*(.161-.085*max(0,z-.084))
  const t=smooth((z-.071)/.11)
  p.setXYZ(i,x-(x-c)*.72*t,y*(1-.23*t)+.002*smooth((z-.152)/.02),z+.036*t*t)
 }
 p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
}
function tailor(actor){
 let jacket,pants
 const bag=[],canvas=embroidery()
 const map=plaid('check'),trim=plaid(),tints={
  '4d4e47':'#474735','51544e':'#57563f','5f6158':'#444334','b7b2aa':'#b0a78e',
  'Oprawki':'#c4a99a','Wypustka • szałwia':'#575644'}
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material,name=mat.name,g=m.geometry
  if(m.name.startsWith('Obuwie_')||name==='Buty')pointed(m)
  const top=name==='Góra • cropzip',bottom=name==='Dół • baggy'
  if(top)jacket=m
  if(bottom)pants=m
  const zip=name==='5f6158'||name==='b7b2aa'
  const coat=top||zip||name==='4d4e47'
  const trousers=bottom||name==='51544e'||m.name.startsWith('Lamówki_')||name==='ede9de'
  if(tints[name])mat.color.set(tints[name])
  if(name==='Włosy')hairline(g)
  if(name==='602133'||name==='35121c')cap(actor,m,canvas)
  if(['a18a69','655642','bc935d'].includes(name))bag.push(m)
  if(name==='Oprawki'){
   mat.transparent=true;mat.opacity=.56;mat.depthWrite=false
   // Follow the cheekbone curve without burying the bridge in the nose.
   const p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const x=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
    const lift=smooth((y-1.293)/.012)
    const wrap=.0037*lift+.011*smooth((x-.009)/.052)
    p.setZ(i,z-wrap*smooth((z-.045)/.065))
   }
   p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  }
  if(!coat&&!trousers)return
  const p=g.attributes.position
  const uv=top||bottom?new T.Float32BufferAttribute(new Float32Array(p.count*2),2):null
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=abs(x),side=Math.sign(x)
   if(uv)uv.setXY(i,.5+x+.22*z,y-.65+.0016*sin(x*39+z*13))
   if(coat){
    const edge=(1-smooth((u-.113)/.072))*(1-smooth((y-.886)/.079))
    p.setY(i,y+edge*(.018+.009*sin(25*x)))
    const body=(1-smooth((u-.11)/.081))*(1-smooth((y-.913)/.14))
    const cinch=body*(.006*sin(93*x+18*z)+.004*sin(150*y+15*x))+.008*body*smooth((y-.89)/.026)
    p.setZ(i,z+cinch*(z-.03)/.1)
    if(top&&z>.06&&u<.077&&y>1.074)p.setZ(i,z+.003*smooth((y-1.074)/.018)*exp(-((x/.013)**2)))
   }else{
    const ease=.010*smooth((u-.085)/.09)*(1-smooth((y-.57)/.25))
    const fold=.0026*sin(48*y+side+.8*z/.09)*(1-smooth((y-.09)/.26))
    const pleat=u-.051-.141*(.832-y)
    const press=exp(-((pleat/.014)**2))-.74*exp(-(((pleat-.015)/.009)**2))
    const upper=smooth((z-.045)/.068)*smooth((.841-y)/.038)*smooth((y-.43)/.28)
    const loose=.013*smooth((.835-y)/.10)*smooth((y-.28)/.24)
    const flare=smooth((.364-y)/.13)*smooth((y-.043)/.16)
    p.setY(i,y-.019*exp(-(((y-.68)/.092)**2+(u/.069)**2)))
    p.setX(i,x+side*ease+side*flare*.002*sin(y*92+z*17))
    p.setZ(i,z+(z-.025)*(.056+fold*9)*(1-smooth((y-.49)/.29))+upper*(loose+press*.012)+.003*flare*sin(83*y+x*21))
   }
  }
  if(zip){
   const old=g.index.array,ix=[]
   for(let i=0;i<old.length;i+=3)if(p.getY(old[i])<1.079)ix.push(old[i],old[i+1],old[i+2])
   g.setIndex(ix)
  }
  if(uv){
   mat.map=map;mat.normalMap=null;mat.roughnessMap=null;mat.roughness=.81;mat.color.set('#ffffff')
   g.setAttribute('uv',uv);mat.needsUpdate=true
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()
 })
 neckline(actor,jacket,trim)
 locks(actor)
 for(const m of bag){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
 return [map,trim,canvas,...finishing(actor,jacket,pants)]
}
