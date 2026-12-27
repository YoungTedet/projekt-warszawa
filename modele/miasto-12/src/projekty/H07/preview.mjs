import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {shape} from '../../sculpt.mjs'
import {fabric} from './fabric.mjs'

export const descriptor={id:'H07',base:'f',key:'f-probahg',label:'Stefania',age:82,photo:'P05/02',group:'Sąsiedzi',
 height:159,top:'blouse',bottom:'skirt',tc:'#162448',bc:'#162448',hair:'short',shade:'#ded9ca',extras:'pearls'}
export const settings={source:'H07',face:'H07',head:'H07',base:'f',blend:0,seed:77,height:159,age:1,stylize:.21,style:'source',
 hairColor:descriptor.shade,brow:'silk',browColor:'#b9ad99',skin:'#fff3df',iris:'#6c8185',build:.045,bodyFat:.08,shoulders:.03,bust:-.08,
 hips:.014,belly:.063,waist:.054,eyes:-.16,lids:-.41,jaw:.37,cheeks:.34,length:.04,width:.12,lipTint:.74,lipColor:'#c72546',
 lips:-.17,corners:-.32,brows:-.32,browWeight:-.15,browDensity:-.21,browArch:-.25,noseTip:-.24,chin:.1,
 nose:.27,noseWidth:.14,bridge:.21,blush:.12,blushColor:'#994532',topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'}
export async function preview(load,detail=0){
 const model=await load(detail?'H07-daleko.glb':'H07.glb')
 const engine=createEngine({load:async()=>model})
 const prior=bySource.get('H07')
 if(!prior)bySource.set('H07',descriptor)
 let actor
 try{
  actor=await engine.create(settings,{detail})
  tailor(actor)
  actor.sample(0,'pose')
  return {...actor,dispose(){actor.dispose();engine.dispose()}}
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!prior)bySource.delete('H07')}
}
const {sin,cos,abs,exp,min,max,PI}=Math,tau=2*PI
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
const sq=x=>x*x
const bell=x=>exp(-x*x)
function builder(actor,name,color,roughness=.8,metalness=0){
 const pos=[],uv=[],colors=[],si=[],sw=[],tri=[]
 const sk=actor.skeleton,lod=actor.detail
 const bone=Object.fromEntries(sk.bones.map((b,i)=>[b.name,i]))
 function grid(nx,ny,fn,segments=0){
  const level=[1,.49,.30,.21][lod]
  nx=segments||max(2,Math.ceil(nx*level));ny=max(2,Math.ceil(ny*level))
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const k=pos.length/3
   const [x,y,z,shade=1,a='Head',b='Neck',f=0,u=i/nx,v=j/ny]=fn(i/nx,j/ny,k)
   pos.push(x,y,z);uv.push(u,v);si.push(bone[a],bone[b],0,0);sw.push(1-f,f,0,0)
   colors.push(...(Array.isArray(shade)?shade:[shade,shade,shade]))
   if(i&&j){const q=k-nx-2;tri.push(q,q+1,k,q,k,k-1)}
  }
 }
 function ball(center,radius,a='Head',b='Neck',f=0,steps=16){
  grid(steps,Math.ceil(.56*steps),(u,t)=>{
   const p=(t-.5)*3.11,d=cos(p),w=u*tau
   return [center[0]+radius[0]*d*sin(w),center[1]+radius[1]*sin(p),center[2]+radius[2]*d*cos(w),.89+.10*t,a,b,f]
  })
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3],['skinWeight',sw,4]])
   g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(tri);g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({name,color,roughness,metalness,vertexColors:true,side:T.DoubleSide})
  const m=new T.SkinnedMesh(g,mat);m.name='H07_'+name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true
  m.bind(sk,new T.Matrix4());actor.rig.add(m)
  actor.diagnostics.triangles+=tri.length/3;actor.diagnostics.draws++
  return m
 }
 return {grid,ball,build}
}

// The rig ends each hand at an irregular ring under the former cuff.
// Extract open edges after welding UV splits, then sew the new forearm
// to this exact boundary. Each LOD has a different number of ring points.
function wristRing(g,origin,axis,across){
 const {position:p}=g.attributes,idx=g.index.array
 const radial=new T.Vector3().crossVectors(axis,across).normalize()
 const points=new Map(),vertices=new Map(),boundary=new Map()
 for(let i=0;i<p.count;i++){
  const d=new T.Vector3().fromBufferAttribute(p,i).sub(origin)
  if(d.lengthSq()>.0064||d.dot(axis)>-.033)continue
  const key=d.toArray().map(x=>Math.round(x*1e5)).join()
  if(!points.has(key))points.set(key,{ids:[],angle:Math.atan2(d.dot(across),d.dot(radial)),key:i})
  const entry=points.get(key);entry.ids.push(i);vertices.set(i,entry)
 }
 for(let j=0;j<idx.length;j+=3){
  if(!vertices.has(idx[j])&&!vertices.has(idx[j+1])&&!vertices.has(idx[j+2]))continue
  for(let k=0;k<3;k++){
   const a=vertices.get(idx[j+k]),b=vertices.get(idx[j+(k+1)%3])
   if(!a||!b||a===b)continue
   const edge=min(a.key,b.key)*p.count+max(a.key,b.key)
   if(boundary.has(edge))boundary.delete(edge)
   else boundary.set(edge,[a,b])
  }
 }
 return [...new Set([...boundary.values()].flat())].sort((a,b)=>a.angle-b.angle)
}
function coat(actor,skin,skinGeometry){
 const bodice=builder(actor,'Góra • blouse','#172544')
 const lapel=builder(actor,'Klapy kostiumu','#172544')
 const sleeve=builder(actor,'Rękawy kostiumu','#172544')
 const binding=builder(actor,'Satynowa lamówka','#16274e',.57)
 const button=builder(actor,'Masa perłowa','#e6dfc9',.27,.23)
 const bare=builder(actor,'Ramiona i dekolt','#ffffff',.72)
 const pearls=builder(actor,'Perły','#fff1d2',.29,.17)
 const open=y=>.056*smooth((y-1.019)/.230)**.74
 function bod(y){
  const high=smooth((y-1.189)/.091),waist=bell((y-.961)/.095)
  const rx=.186+.016*smooth((.962-y)/.124)-.026*waist-.115*high
  const rear=-.083-.026*smooth((.977-y)/.128)+.014*waist+.061*high
  const front=.191+.009*bell((y-1.076)/.085)-.014*waist-.091*smooth((y-1.074)/.182)
  return [rx,(rear+front)/2,(front-rear)/2]
 }
 function bodyAt(x,y){
  const [radius,c,d]=bod(y)
  return c+d*Math.sqrt(max(.013,1-sq(x/radius)))
 }
 function spine(y){
  return y<.888?['Hips','Spine',smooth((y-.805)/.083)]:y<.946?['Spine','Spine1',smooth((y-.888)/.058)]:['Spine1','Spine2',smooth((y-.946)/.076)]
 }
 bodice.grid(64,39,(u,v)=>{
  const y=.817+.462*v,[radius,c,d]=bod(y),gap=Math.asin(min(.945,open(y)/radius))
  const a=gap+(tau-2*gap)*u,x=radius*sin(a)
  const s=smooth((y-.841)/.068)*(1-smooth((y-1.194)/.057))
  const fold=s*(.0028*sin(10*a+9*y)+.0023*cos(18*a-10*y))+.0015*cos(30*a)
  const dart=bell((abs(x)-.098+.025*sin(10*y))/.003)*s
  const z=c+(d+fold-.002*dart)*cos(a)
  const slope=.023*smooth((abs(x)-.096)/.078)*smooth((y-1.11)/.081)
  return [x+fold*sin(a),y+.004*cos(6*a)*bell((v-.05)/.1)-slope,z,.96+fold*9-.18*dart,...spine(y)]
 })
 bare.grid(30,18,(u,v)=>{
  const y=.999+.237*v,k=u*2-1,x=(.015+.092*smooth(v))*(1-.50*smooth((v-.80)/.20))*k
  const z=bodyAt(x,y)-.005-.014*smooth((y-1.176)/.061)-.005*sq(k)
  // Match the albedo of the lower edge of the neck atlas. Blend the
  // delicate shadow below the necklace into the exposed collarbones.
  const warm=1-smooth((y-1.068)/.138),shade=1-.043*sq(k)-.027*bell((y-1.161)/.027)
  const skinTone=[.505+.087*warm,.415+.082*warm,.353+.072*warm].map(x=>x*shade)
  return [x,y,z,skinTone,'Spine2','Neck',.22*smooth((v-.72)/.28),.38+1.06*x,.179+.078*Math.tanh((1.20-y)*15.1)]
 })
 // The lapels have a stepped notch and a parallel satin return.
 function edge(side,y,v){
  const t=(y-.967)/.302
  const inner=side*(open(y)+.002)-.009*(1-smooth(t*3))
  const notch=smooth((t-.674)/.017)
  const width=.013+.058*smooth(t/.48)-.027*smooth((t-.48)/.2)+.018*notch-.034*smooth((t-.739)/.26)
  const radius=bod(y)[0]
  const x=side*min(radius*.951,side*inner+v*width)
  return [x,y,bodyAt(x,y)+.003+.005*sin(v*PI)+.002*(1-v),.92+.1*sin(PI*v),...spine(y)]
 }
 for(const side of [-1,1]){
  lapel.grid(10,44,(v,t)=>edge(side,.967+.302*t,v*.745))
  binding.grid(5,44,(v,t)=>{
   const p=edge(side,.967+.302*t,.73+.27*v);p[2]+=.001+.0015*sin(v*PI);return p
  })
 }
 binding.grid(4,20,(u,v)=>{
  const x=-.009+.004*u,y=.818+.158*v
  return [x,y,bodyAt(x,y)+.004+.001*cos(PI*u),.85,...spine(y)]
 })
 for(const y of [.942,.859]){
  const z=bodyAt(0,y)+.005
  button.ball([.003,y,z],[.011,.011,.005],...spine(y),14)
  binding.grid(25,6,(u,v)=>{
   const a=tau*u,b=tau*v,r=.010+.002*cos(b)
   return [.003+r*cos(a),y+r*sin(a),z+.003+.0025*sin(b),1,...spine(y)]
  })
 }
 const pearlAt=a=>{
  const x=.060*sin(a),y=1.172+.061*(1-cos(a)),z=bodyAt(x,y)+.002-.020*(1-cos(a))-.006*smooth((abs(a)-.98)/.35)
  return [x,y,z]
 }
 const total=[10,9,7,6][actor.detail]
 for(let i=-total;i<=total;i++){
  const p=pearlAt(i*1.38/total),r=.0064*(10/total)**.51
  pearls.ball(p,[r,r,r],'Spine2','Neck',.08,11)
 }
 pearls.grid(48,6,(u,v)=>{
  const [x,y,z]=pearlAt((u-.5)*2.87)
  return [x,y+.002*cos(tau*v),z+.002*sin(tau*v),.82,'Spine2','Neck',.08]
 })
 const welds=[]
 for(const s of [-1,1]){
  const side=s>0?'Left':'Right',arm=side+'Arm',fore=side+'ForeArm',hand=side+'Hand'
  const joint=name=>new T.Vector3().setFromMatrixPosition(actor.skeleton.boneInverses[actor.skeleton.bones.findIndex(b=>b.name===name)].clone().invert())
  const a=joint(arm),b=joint(fore),c=joint(hand)
  const upper=b.clone().sub(a).normalize(),lower=c.clone().sub(b).normalize()
  const across=new T.Vector3().crossVectors(upper,new T.Vector3(0,0,1)).normalize()
  function section(pos,axis,theta,r,acrossRadius=r){
   const f=new T.Vector3().crossVectors(axis,across).normalize()
   const p=pos.clone().addScaledVector(f,r*cos(theta)).addScaledVector(across,acrossRadius*sin(theta))
   return p.toArray()
  }
  function jacket(u,v){
   const t=.596-v*.716,theta=u*tau
   const round=smooth((v-.62)/.38),shoulder=smooth((v-.67)/.33)
   const pos=a.clone().lerp(b,t)
   pos.x-=s*.013*shoulder;pos.y-=.018*round
   const r=.061+.007*sin(2.4*v)+.0016*sin(6*theta+3*v)-.022*shoulder
   return [...section(pos,upper,theta,r),.96+.06*sin(6*theta+3*v),arm,'Spine2',shoulder*.78]
  }
  sleeve.grid(32,18,jacket)
  binding.grid(32,5,(u,v)=>{
   const p=jacket(u,v*.062-.055)
   p[1]-=.001*sq(1-v)
   return p
  })
  const ring=wristRing(skinGeometry,c,lower,across)
  const {position:hp,color:hc,skinIndex:hi,skinWeight:hw,uv:hu}=skinGeometry.attributes
  const foreIndex=actor.skeleton.bones.findIndex(b=>b.name===fore),handIndex=actor.skeleton.bones.findIndex(b=>b.name===hand)
  const join=1-.047/c.distanceTo(b)
  bare.grid(28,26,(u,v,k)=>{
   const t=join-(join+.635)*v,base=ring[0].angle+tau*u
   const entry=ring[Math.round(u*ring.length)%ring.length]
   const theta=base+(entry.angle+(u===1?tau:0)-base)*(1-smooth(v/.187))
   const bend=smooth((t+.431)/.862)
   const center=b.clone().lerp(a,-t).lerp(b.clone().lerp(c,t),bend)
   const axis=upper.clone().lerp(lower,bend).normalize()
   const wrist=smooth((t-.30)/.45)
   const r=.0365+.007*bell((t+.50)/.35)+.003*bell((t-.235)/.25)-.0121*smooth((t-.19)/.67)
   const shade=.985-.12*smooth((v-.78)/.18)+.012*sin(6*theta+7*t)
   const tone=[.776+.061*wrist,.699+.063*wrist,.63+.075*wrist].map(x=>x*shade)
   const turn=.035*smooth((t-.53)/.24),pair=t>.5?[fore,hand,turn]:[arm,fore,bend]
   const pos=section(center,axis,theta,r,r*(1-.102*wrist))
   if(!v){
    for(const i of entry.ids){
     hp.setXYZ(i,...pos);hc.setXYZ(i,...tone)
     hi.setXYZW(i,foreIndex,handIndex,0,0);hw.setXYZW(i,1-turn,turn,0,0)
    }
    welds.push([k,entry])
   }
   // Extend the hand's texture island up the arm, mirrored left and right.
   const tu=hu.getX(entry.key)-s*.077*v,tv=hu.getY(entry.key)+.009*v*sin(2*theta)
   return [...pos,tone,...pair,tu,tv]
  },ring.length)
 }
 for(const part of [bodice,lapel,sleeve,binding,button])part.build()
 pearls.build().name='Pearls'
 const mesh=bare.build(),mat=mesh.material
 const {position:p,normal:n}=mesh.geometry.attributes,seam=new Map()
 for(let i=0;i<p.count;i++){
  const normal=new T.Vector3().fromBufferAttribute(n,i)
  if(abs(p.getX(i))<.142){
   const atNeck=smooth((p.getY(i)-1.104)/.082)
   normal.lerp(new T.Vector3(p.getX(i)*3.2,.389,1).normalize(),atNeck).normalize()
   n.setXYZ(i,normal.x,normal.y,normal.z)
  }else{
   // Keep the arm smooth where the two edges of the UV island meet.
   const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join()
   const other=seam.get(key)
   if(other===undefined){seam.set(key,i);continue}
   normal.add(new T.Vector3().fromBufferAttribute(n,other)).normalize()
   for(const j of [other,i])n.setXYZ(j,normal.x,normal.y,normal.z)
  }
 }
 const hn=skinGeometry.attributes.normal
 for(const [i,entry]of welds){
  const normal=new T.Vector3().fromBufferAttribute(n,i)
  for(const j of entry.ids)hn.setXYZ(j,normal.x,normal.y,normal.z)
 }
 mat.color.copy(skin.color);mat.map=skin.map;mat.roughness=skin.roughness
 mat.roughnessMap=skin.roughnessMap;mat.metalnessMap=skin.metalnessMap
 mat.onBeforeCompile=skin.onBeforeCompile;mat.customProgramCacheKey=skin.customProgramCacheKey
}
function spectacles(actor){
 const frame=builder(actor,'Metalowe oprawki','#654334',.36,.55)
 const lens=builder(actor,'Herbaciane szkła','#b67d50',.23,.09)
 function rim(u,s,t=1){
  const a=tau*u,oval=x=>Math.sign(x)*abs(x)**.61
  const x=.037+.030*t*oval(cos(a)),y=1.386+.020*t*oval(sin(a))-.002*cos(a)
  const nose=.006*smooth((1.397-y)/.022)*(1-smooth((x-.013)/.011))
  return [s*x,y,.1785-.021*sq(x/.067)+nose]
 }
 for(const s of [-1,1]){
  frame.grid(54,8,(u,v)=>{
   const [x,y,z]=rim(u,s,1+.046*cos(v*tau))
   return [x,y,z+.0013*sin(v*tau),1,'Head']
  })
  lens.grid(54,3,(u,v)=>{
   const [x,y,z]=rim(u,s,.001+.996*v)
   return [x,y,z+.001*(1-v),1,'Head']
  })
  frame.grid(22,7,(u,v)=>{
  const y=1.39+.009*sin(u*PI)-.016*smooth((u-.80)/.2)
   return [s*(.066+.013*smooth(4*u)+.0016*cos(tau*v)),y+.0017*sin(v*tau),.158-.115*u,1,'Head']
  })
  frame.ball([s*.066,1.39,.158],[.003,.003,.002],'Head','Neck',0,10)
 }
 for(const high of [false,true])frame.grid(18,7,(u,v)=>{
  const x=2*u-1
  return [.011*x,(high?1.402:1.393)+.0023*(1-x*x)+.0011*cos(v*tau),.1785+.002*(1-x*x)+.001*sin(v*tau),1,'Head']
 })
 frame.build().name='Frames'
 const m=lens.build()
 m.name='Lens';m.material.transparent=true;m.material.depthWrite=false;m.material.opacity=.167
 m.material.forceSinglePass=true;m.castShadow=false
}
// Soft, deep lines at the mouth, brows, throat and upper eyelid.
// Offsets also carry the existing shape keys through their local gradient.
function matureFace(x,y,z,p){
 p.set(x,y,z)
 if(y<1.235||y>1.47||z<.061)return p
 const a=abs(x)*1000,b=(y-1.392)*1000
 const f=(r,h)=>bell(r)*bell(h)
 const w=smooth((z-.071)/.06)*smooth((y-1.235)/.045)
 const hood=f((a-29)/17,(b-10)/5)
 const bag=f((a-31)/16,(b+15-.013*sq(a-30))/5)
 const jowl=f((a-42)/17,(b+78)/21)
 const fold=f((a-24+.28*(b+48))/5,(b+53)/21)
 const cheek=f((a-47)/17,(b+38)/13)
 const chin=f(a/26,(b+93)/16)
 p.x+=Math.sign(x)*w*smooth(a/10)*(.0048*jowl-.0016*cheek)
 p.y-=w*(.0075*jowl+.0025*hood+.0014*bag+.003*cheek+.003*chin)
 p.z+=w*(.0028*hood+.0027*bag-.0036*fold-.0031*cheek+.0024*jowl+.0037*chin)
 return p
}
function patina(mat){
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  prev.call(mat,shader,renderer)
  shader.vertexShader='varying vec3 h07Rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nh07Rest=position;')
  shader.fragmentShader='varying vec3 h07Rest;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  {
   vec2 xy=1000.*(h07Rest.xy-vec2(0.,1.392));
   float x=abs(xy.x), y=xy.y, side=sign(xy.x);
   float mask=(1.-smoothstep(60.,80.,x))*smoothstep(-176.,-128.,y)*(1.-smoothstep(51.,76.,y))*smoothstep(.059,.134,h07Rest.z+.028*(1.-smoothstep(-115.,-87.,y)));
   if(mask>.003){
    float grain=cos(.26*y-.45*xy.x)+.48*cos(.62*y+.74*xy.x);
    float wr=0.;
    float d=y-.003*x*x+.72*sin(.13*xy.x)+.32*grain;
    for(int i=0;i<5;i++){
     float j=float(i);
     float line=d-23.-j*6.28+.47*cos(.17*x+1.3*j);
     wr+=.29*exp(-line*line*.64-x*x*.00059);
    }
    float furrow=x-3.6-.19*(y-8.)+.22*grain;
    wr+=.28*exp(-furrow*furrow*.66-(y-16.)*(y-16.)*.017);
    float smile=x-23.+.39*(y+51.)+.004*(y+51.)*(y+51.)+.36*grain;
    wr+=.44*exp(-smile*smile*.44-(y+52.)*(y+52.)*.003);
    float crease=x-30.+.31*(y+78.)+.41*grain;
    wr+=.37*exp(-crease*crease*.48-(y+79.)*(y+79.)*.009);
    float e=x-31.,bag=y+16.8-.017*e*e+.27*grain+.62*side;
    wr+=exp(-e*e*.0037)*(.34*exp(-.51*bag*bag)+.21*exp(-(bag+4.)*(bag+4.)));
    for(int i=0;i<4;i++){
     float edge=x-41.,r=y+1.4-(.37-.39*float(i))*edge+.26*grain;
     wr+=.23*exp(-r*r-(edge-10.)*(edge-10.)*.011);
    }
    float throat=y+136.-.004*x*x+1.2*sin(xy.x*.091)+.5*grain;
    wr+=exp(-x*x*.0008)*(.26*exp(-.24*throat*throat)+.28*exp(-.19*(throat+12.)*(throat+12.)));
    wr+=.093*cos(1.23*x+.28*y)*exp(-(y+54.)*(y+54.)*.065-x*x*.0013);
    float spots=.46*cos(.65*xy.x+.36*y)+.35*sin(.54*y-.32*xy.x)+.2*cos(y*.30+.12*xy.x);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,1.04,1.03)*(1.-wr+.029*grain)-smoothstep(.73,.98,spots)*vec3(.09,.132,.16),mask);
   }
  }`)
 }
 mat.customProgramCacheKey=()=>key+'-stefania-82'
 mat.needsUpdate=true
}
function tailor(actor){
 let skin,skinGeometry
 const drop=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material
  if(['Cera','Brwi','Rzęsy','Rysy','Usta'].includes(mat.name)){
   const {minDet,maxMove}=shape(m.geometry,matureFace)
   actor.diagnostics.minDet=min(actor.diagnostics.minDet,minDet)
   actor.diagnostics.maxMove=max(actor.diagnostics.maxMove,maxMove)
  }
  if(mat.name==='Brwi')mat.color.set('#aa9682')
  if(mat.name==='Cera'){
   skin=mat
   skinGeometry=m.geometry
   const {position:p,color:c,normal:n}=m.geometry.attributes
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(c&&abs(x)>.325&&y>.77&&y<1.067&&z>.1&&z<.279){
     // Undo the wrist occlusion baked underneath the old long sleeve.
     const k=1-smooth((z-.210)/.065)
     c.setXYZ(i,c.getX(i)*(1-k)+.83*k,c.getY(i)*(1-k)+.753*k,c.getZ(i)*(1-k)+.695*k)
    }
    if(y<1.163||y>1.30||abs(x)>.121)continue
    const shoulder=smooth((abs(x)-.033)/.044)*smooth((1.29-y)/.041)
    p.setXYZ(i,x*(1-.178*shoulder),y-.036*shoulder,z-.009*shoulder)
    // The reduced rig lacks the original neck occlusion. Reconstruct the
    // transition for every LOD instead of baking a dark line into the collar.
    const join=(1-smooth((y-1.208)/.057))*smooth((z-.035)/.041)*(1-smooth((abs(x)-.048)/.034))
    if(c&&join){
     c.setXYZ(i,c.getX(i)*(1-join)+.503*join,c.getY(i)*(1-join)+.414*join,c.getZ(i)*(1-join)+.352*join)
     const normal=new T.Vector3().fromBufferAttribute(n,i)
     normal.lerp(new T.Vector3(x*3.2,.389,1).normalize(),join).normalize()
     n.setXYZ(i,normal.x,normal.y,normal.z)
    }
   }
  }
  if(/^Akcesoria_|^Pasmanteria_|^Twarz_i_nakrycie/.test(m.name)||mat.name==='Góra • blouse')drop.push(m)
  if(mat.name==='Spódnica • zakładki'){
   const g=m.geometry,{position:p,skinIndex:si,skinWeight:sw}=g.attributes
   const joints=actor.skeleton.bones.map(b=>b.name)
   const left=joints.indexOf('LeftUpLeg'),right=joints.indexOf('RightUpLeg')
   for(let i=0;i<p.count;i++){
    const [x,y,z]=new T.Vector3().fromBufferAttribute(p,i).toArray()
    const tuck=smooth((y-.76)/.10),s=smooth((y-.356)/.432)
    // Broader, softer folds at the hem. Keep the waist and the upper
    // part of the hips unchanged to preserve the jacket overlap.
    const flare=smooth((.714-y)/.362)
    const xx=x*(.81+.08*s-.09*tuck),zz=(z-.032)*(.79+.12*s-.07*tuck)
    const angle=Math.atan2(xx/.24,zz/.18)
    const wave=7*angle+.53*sin(3*angle+1.6)+1.4*flare
    const drape=.066*sin(wave)+.027*sin(2*wave+.2)+.021*cos(5*angle-1)
    const radius=Math.hypot(xx/(.241-(y-.35)*.081),zz/(.177-(y-.35)*.033))
    const roll=flare*(drape+.48*(1-radius))
    p.setXYZ(i,xx*(1+.124*flare+roll),y+.018*bell((y-.345)/.132)+.008*flare*cos(wave),.032+zz*(1+.102*flare+roll))
    // Let each forward pleat follow its own knee as the stride opens.
    // Retain the loose original weights on the seat, sides and back.
    const w=.67*smooth((.683-y)/.183)*smooth(abs(x)/.092)*smooth((z-.012)/.090)*(.77+.23*smooth((y-.345)/.108))
    if(w){
     const joint=x>0?left:right
     let k=0
     for(let j=0;j<4;j++){
      if(si.getComponent(i,j)===joint){k=j;break}
      if(sw.getComponent(i,j)<sw.getComponent(i,k))k=j
     }
     for(let j=0;j<4;j++)sw.setComponent(i,j,sw.getComponent(i,j)*(1-w))
     si.setComponent(i,k,joint);sw.setComponent(i,k,sw.getComponent(i,k)+w)
    }
   }
   g.computeVertexNormals();g.computeBoundingSphere()
  }
 })
 for(const m of drop){
  actor.diagnostics.triangles-=m.geometry.index.count/3;actor.diagnostics.draws--
  m.removeFromParent();m.geometry.dispose();m.material.dispose()
 }
 coat(actor,skin,skinGeometry)
 spectacles(actor)
 if(actor.detail<2)patina(skin)
 fabric(actor)
}
