import * as T from 'three'

const {PI,sin,cos,min,max,abs,round,sqrt}=Math,tau=PI*2
const point=(x,y,z)=>new T.Vector3(x,y,z),lerp=(x,y,t)=>x+(y-x)*t
const clamp=x=>max(0,min(1,x))
const roadInk=0x202530,gravelInk=0x736c60
const black=0x1d1c20,brass=0xb69b69,steel=0x9a9da0
const white=0xffffff
export {batch,cloth,point}

// Small CPU-painted decals also work in Node. +V goes up on the physical part.
function cloth(w,h,fill){
 const data=new Uint8Array(w*h*4)
 const dot=(x,y,rgb)=>{
  if(x<0||y<0||x>=w||y>=h)return
  const i=4*(x+y*w)
  data[i]=rgb>>16;data[i+1]=rgb>>8;data[i+2]=rgb;data[i+3]=255
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)dot(x,y,fill((x+.5)/w,(y+.5)/h))
 function shape(list,c){
  const vertices=list.map(([x,y])=>[x*w,y*h])
  for(let y=0;y<h;y++){
   const cuts=[]
   for(let i=0;i<vertices.length;i++){
    const [x0,y0]=vertices[i],[x1,y1]=vertices[(i+1)%vertices.length]
    if((y+.5>y0)!==(y+.5>y1))cuts.push(x0+(x1-x0)*(y+.5-y0)/(y1-y0))
   }
   cuts.sort((a,b)=>a-b)
   for(let i=0;i<cuts.length;i+=2)for(let x=round(cuts[i]);x<round(cuts[i+1]);x++)dot(x,y,c)
  }
 }
 function texture(name){
  const t=new T.DataTexture(data,w,h)
  t.name=name;t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.anisotropy=6
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
 }
 return {shape,texture,data}
}
function tone(color,k){
 const c=i=>min(255,max(0,round(((color>>i)&255)*k)))
 return c(16)<<16|c(8)<<8|c(0)
}

// Own extended, cut-corner letters. Two finishes share the same tooling.
const type={
 L:[[0,0,0,10,3,10,3,2.4,11,2.4,11,0]],
 O:[[0,2,2,0,10,0,12,2,12,8,10,10,2,10,0,8],[3,3,3.8,2.2,8.2,2.2,9,3,9,7,8.2,7.8,3.8,7.8,3,7]],
 T:[[0,10,12,10,12,7.6,7.5,7.6,7.5,0,4.5,0,4.5,7.6,0,7.6]],
 N:[[0,0,0,10,3.2,10,9,4,9,10,12,10,12,0,8.8,0,3,6,3,0]],
 A:[[0,0,4.6,10,8.8,10,13,0,9.7,0,9,1.9,4,1.9,3.2,0],[4.9,4,6.6,8,8.1,4]],
 G:[[0,2,2,0,12,0,12,5.9,6.3,5.9,6.3,3.9,9,3.9,9,2.3,3.7,2.3,3,3,3,7,3.7,7.7,12,7.7,12,10,2,10,0,8]],
 I:[[0,10,3.5,10,3.5,0,0,0]]
}
function wordmark(gravel,level){
 const base=gravel?gravelInk:roadInk,word=gravel?'GLINA':'LOTNA'
 const ink=gravel?0x202628:0xe9e9de
 const scale=1<<level
 const {shape,texture}=cloth(1024/scale,192/scale,(u,v)=>tone(base,
   .91+.14*v+.08*sin(PI*u)+.12*sin(2*PI*v)**6))
 const glyphs=[...word].map(c=>type[c])
 const widths=glyphs.map(g=>max(...g[0].filter((_,j)=>!(j%2)))+1.55)
 const unit=.60/widths.reduce((a,b)=>a+b),lean=gravel?.16:.36
 let start=.182
 for(let k=0;k<glyphs.length;k++){
  for(const [j,g] of glyphs[k].entries()){
   const vertices=[]
   for(let i=0;i<g.length;i+=2)vertices.push([start+unit*(g[i]+lean*g[i+1]),.304+.0392*g[i+1]])
   shape(vertices,j?base:ink)
  }
  start+=widths[k]*unit
 }
 const stroke=(x,d,a,b,c)=>shape([[x,a],[x+d,a],[x+d+.038,b],[x+.038,b]],c)
 for(let j=0;j<3;j++)stroke(.112+j*.014,.006,.326,.674,j===2?ink:gravel?0xd4aba0:0xc19678)
 stroke(.826,.013,0,1,gravel?0xe2cdbc:0x9d7063)
 stroke(.844,.004,0,1,ink)
 return texture(word+' • rura dolna')
}

// Build strips in millimetres. Each surface keeps its own normals at seams.
function batch(parent,name,material){
 const p=[],col=[],uv=[],ix=[]
 function grid(n,m,fn,wrap=false,flip=false){
  for(let i=0;i<=n;i++)for(let j=0;j<=(wrap?m-1:m);j++){
   const [q,tint=white,u=i/n,v=j/m,light=1]=fn(i/n,j/m,i,j)
   const k=p.length/3
   p.push(q.x*.001,q.y*.001,q.z*.001)
   col.push(...new T.Color(tint).multiplyScalar(light).toArray().map(clamp))
   uv.push(u,v)
   if(!i||(!wrap&&!j))continue
   const stride=wrap?m:m+1
   const l=j?k-1:k+m-1
   if(flip)ix.push(l-stride,k-stride,k,l-stride,k,l)
   else ix.push(l-stride,k,k-stride,l-stride,l,k)
  }
 }
 // Sweep a closed section along a polyline. Shared rings soften the elbows.
 function pipe(nodes,tint,m,guide=point(1,0,0)){
  const path=nodes.map(([x,y,z])=>point(x,y,z))
  const normal=guide.clone()
  const axes=path.map((q,i)=>{
   const d=path[min(path.length-1,i+1)].clone().sub(path[max(i-1,0)]).normalize()
   const a=normal.clone()
   if(abs(d.dot(a))>.97)a.set(0,abs(d.y)>.94?0:1,abs(d.y)>.94?1:0)
   a.addScaledVector(d,-a.dot(d)).normalize()
   normal.copy(a)
   return [a,d.clone().cross(a)]
  })
  grid(path.length-1,m,(u,v,i)=>{
   const [a,b]=axes[i],[,,,r,s=r,c=tint]=nodes[i]
   const q=path[i].clone().addScaledVector(a,r*cos(v*tau)).addScaledVector(b,s*sin(v*tau))
   return [q,c]
  },true)
 }
 function rod(a,b,r,s,c,n){pipe([[...a,r],[...b,s]],c,n)}
 function box(x,y,z,w,h,d,c){
  const base=p.length/3
  for(let i=0;i<8;i++){
   p.push((x+(i&1?w:-w)*.5)*.001,(y+(i&2?h:-h)*.5)*.001,(z+(i&4?d:-d)*.5)*.001)
   col.push(...new T.Color(c).toArray());uv.push(0,0)
  }
  for(const [a,b,e,f] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[2,6,7,3],[4,0,1,5]]){
   ix.push(base+a,base+b,base+e,base+a,base+e,base+f)
  }
 }
 function build(){
  if(!p.length)return
  const g=new T.BufferGeometry()
  for(const [key,a,d] of [['position',p,3],['color',col,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,d))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const mat=new T.MeshStandardMaterial({name,vertexColors:true,side:T.DoubleSide,roughness:.43,metalness:.31,...material})
  const m=new T.Mesh(g,mat);m.name=name;m.castShadow=true;m.receiveShadow=true
  parent.add(m)
  return m
 }
 return {grid,pipe,rod,box,build}
}

function chassis(frame,g,l,add){
 const base=g?gravelInk:roadInk
 const frameName=g?'GLINA':'LOTNA'
 const map=l<3?add(wordmark(g,l)):null
 const tube=batch(frame,frameName+' • emalia',{map,roughness:g?.34:.27,metalness:g?.49:.31})
 const a=point(0,293,0),b=g?point(0,757,371):point(0,726,350)
 const head=g?[0,879,324]:[0,827,307],seat=g?[0,855,-145]:[0,695,-145]
 const d=b.clone().sub(a).normalize(),up=point(0,d.z,-d.y)
 for(const side of [-1,1]){
  const sections=l<2?[0,.13,.73,.92,1]:[0,1]
  tube.grid(sections.length-1,[10,7,5,4][l],(k,v,i)=>{
   const u=sections[i],angle=PI*(v-.5)
   const r=(g?25:29)+5*cos(u*tau)+4*u
   const q=a.clone().lerp(b,u).addScaledVector(up,r*sin(angle))
   q.x=side*cos(angle)*r*(g?.92:.82)
   return [q,map?white:base,side<0?u:1-u,v]
  },false,side>0)
 }
 tube.build()
 const {pipe,rod,box,build}=batch(frame,frameName+' • widelec i osprzęt',{})
 const n=[10,7,5,4][l],s=[7,5,4,3][l]
 rod(a.toArray(),seat,g?20:22,16,base,n)
 rod(seat,head,14,g?17:20,base,n)
 rod(b.toArray(),head,31,24,base,n)
 rod([0,seat[1]+(g?18:8),-149],[0,seat[1]-15,-141],19,19,black,n)
 const bar=g?[0,1007,355]:[0,967,353],top=g?[0,1007,290]:[0,959,260]
 rod(head,top,19,16,black,n)
 rod(top,bar,18,16,black,n)
 rod([0,bar[1],bar[2]-14],[0,bar[1],bar[2]+14],21,21,black,n)
 const tape=g?0x4c302b:0x202126,R=g?348:340,Z=g?572:528
 for(const sign of [-1,1]){
  const x=sign
  rod([x*58,R,-431],[x*38,293,0],10,16,base,s)
  rod([x*58,R,-431],[x*10,seat[1]-28,-137],8,11,base,s)
  const fork=[[x*52,R,Z,11,14],[x*50,500,Z-75,13,16],[x*47,b.y-82,b.z+43,14,21],[x*28,b.y,b.z,17,24],[x*9,b.y+6,b.z-1,18,24]]
  pipe(l<2?fork:[fork[0],fork[2],fork[4]],base,s)
  const arc=g?[[0,1007,355],[136,1007,355],[188,1008,361],[201,1016,393],[201,1029,458],[216,1012,481],[219,974,516],[220,931,497],[221,894,450],[221,875,362]]:
   [[0,967,353],[103,967,353],[180,967,357],[219,963,354],[228,959,392],[228,953,423],[228,929,454],[228,891,455],[228,852,432],[228,841,363]]
  const radius=i=>g?(i>=3&&i<=6?12.4:14):i<=2?14:12
  const path=arc.map(([x0,y,z],i)=>[x*x0,y,z,radius(i)])
  const rounded=new T.CatmullRomCurve3(path.map(([x,y,z])=>point(x,y,z)))
  const drops=l===0?rounded.getPoints(18).map((q,i)=>[...q.toArray(),radius(i/2)]):
   l===1?path:[path[0],path[2],path[4],path[5],path[6],path[8],path[9]]
  const [x9,y9,z9,r9]=path[9]
  if(l<2)drops.push([x9,y9-1,z9-5,r9,r9,g?brass:steel],[x9,y9-1.6,z9-8,.2,.2,black])
  pipe(drops,tape,s,point(0,1,0))
  const [h,y,z]=path[g?4:5]
  if(l<3){
   // The gravel rider wraps his fingertips around the hoods. Keep the
   // levers below his knuckles instead of poking through the back of a hand.
   const hood=g?[[h,1026,447,9],[x*206,1020,466,14],[x*216,1014,479,14],[x*218,1005,491,10],[x*219,1002,495,.3]]:
    [[h,y,z-15,11],[h,y,z,14],[h,y+7,z+15,13],[h,y+16,z+28,10],[h,y+15,z+33,7],[h,y+14,z+35,.3]]
   const lever=g?[[x*218,1006,486,8],[x*219,993,505,7],[x*219,975,534,6],[x*219,940,544,4.5],[x*219,924,547,.3]]:
    [[h,y+8,z+22,6],[h,y-8,z+36,6],[h,y-43,z+46,4.5],[h,y-79,z+58,3.8],[h,y-82,z+57,.3]]
   pipe(hood,black,s)
   pipe(lever,0x353336,l?4:6)
  }
  if(l>1)continue
  rod([x*52,R,Z],[x*52,R+17,Z-8],13,12,black,s)
  rod([x*51,fork[1][1],fork[1][2]],[x*51,fork[1][1]+11,fork[1][2]-5],17,17,g?0xb78256:0xb5b8bc,s)
  if(!l){
   const cable=new T.CatmullRomCurve3([point(h,y,z),point(h*.64,y-41,z+19),point(32*x,head[1]+52,head[2]+84),point(-x*16,head[1]-20,head[2])])
   pipe(cable.getPoints(8).map(p=>[...p.toArray(),2]),black,4)
  }
 }
 if(!g&&l<2){
  rod([0,967,353],[0,969,434],8,6,black,6)
  box(0,981,433,46,16,75,black)
  box(0,990,433,38,2,63,0x697879)
  box(0,991,441,30,1,2,0xd7ddce)
 }
 if(!l){
  for(let i=0;i<8;i++){
   const r=67-4.9*i
   rod([-43-i*4,R,-431],[-45-i*4,R,-431],r,r,i%2?steel:0x514f50,14)
  }
  rod([-72,R,-430],[-79,R-98,-401],10,12,black,6)
  rod([-79,R-98,-401],[-76,R-121,-342],10,8,black,6)
  for(const [y,z] of [[R-98,-401],[R-121,-342]])rod([-86,y,z],[-61,y,z],18,18,black,8)
  rod([-69,R-138,-342],[-69,202,0],3.7,3.7,steel,4)
 }
 // Centred between the seat and down tubes, including the bottle cage.
 const bottom=point(0,448,21),axis=point(0,.81,.586).normalize()
 const at=t=>bottom.clone().addScaledVector(axis,t).toArray()
 const bottle=g?0xd4d8d6:0x19314c
 const rings=[[0,3],[2,34],[12,37],[98,36],[113,32],[130,32],[136,36],[157,35],[162,16],[173,10]]
 const r=l<2?rings:[rings[0],rings[1],rings[7],rings[9]]
 pipe(r.map(([t,d])=>[...at(t),d,d,t>152?black:bottle]),bottle,n)
 rod(at(141),at(147),36,36,g?black:0xacc5cd,n)
 rod([0,423,65],[0,513,131],8,6,black,s)
 for(const t of [16,104]){
  const [,y,z]=at(t)
  rod([0,y-18,z+24],[0,y-43,z+56],7,7,black,s)
 }
 if(l<2){
  rod(at(12),at(24),38,38,black,n)
  rod(at(173),at(182),10,7,black,n)
  for(const side of [-1,1]){
   const bracket=t=>{const [x,y,z]=at(t);return [side*36,y,z]}
   rod(bracket(22),bracket(96),3,3,black,4)
   const c=g?0x435059:0xe9ece2
   pipe([[side*36,505,62,2.4],[side*36,503,86,2.4],[side*36,527,77,2.4]],c,4)
  }
 }
 build()
}


// One repeat per arc. +V goes from inner rim to outer tread. The bevels
// and recesses on the small gravel lugs are sampled in linear wheel space.
function rubber(g,l){
 const {texture,shape}=cloth(512>>l,128>>l,(u,v)=>{
  if(g){
   if(v<.29)return tone(0x211e21,.8+.2*sin(v*9))
   if(v<.615)return tone(0xb58960,.88+.14*sin(v*19)+.043*sin(130*u))
   const t=(v-.615)/.385
   const row=min(2,Math.floor(t*3))
   const x=(u*19+row*.43+.21*t)%1
   const y=t*3-row
   const lug=max(abs(x-.48+.21*(y-.5))/.31,abs(y-.5)/.37)
   return tone(lug>1?0x72374c:0xa3566a,lug>.7&&lug<1?(x>.42?.82:1.16):.96+.06*cos(1231*u))
  }
  if(v>.62)return tone(0x222128,.85+.14*sin(v*18))
  return tone(0x2d303a,.8+.18*cos(v*22)+.04*sin(560*u-83*v))
 })
 if(g){
  shape([[.33,.372],[.48,.372],[.48,.504],[.33,.504]],0x625037)
  for(let i=0;i<4;i++){
   const k=.353+i*.025
   shape([[k,.408],[k+.011,.408],[k+.019,.47],[k+.008,.47]],0xe4c076)
  }
 }else{
  for(let i=0;i<4;i++){
   const x=.29+i*.073
   shape([[x,.14],[x+.053,.14],[x+.162,.50],[x+.11,.50]],i?0xe2e1d8:0xbca088)
  }
  shape([[.67,.17],[.844,.17],[.866,.259],[.69,.259]],0xf8f8ef)
 }
 return texture(g?'GLINA • cyklamen i tanwall':'LOTNA • karbon')
}
function wheels(bike,g,l,add){
 const map=l<2?add(rubber(g,l)):null
 const count=[56,36,28,20][l]
 const profile=g?[[0,282,0],[11,291,.16],[13,308,.29],[21,316,.42],[23,325,.54],[22,332,.63],[17,341,.77],[10,346,.89],[0,348,1]]:
  [[0,273,0],[11,278,.09],[13,309,.58],[15,325,.73],[12,335,.84],[0,340,1]]
 const path=l===0?profile:l===1?profile.filter((a,i)=>!g||i!==3&&i!==6):[profile[0],profile[1],profile[g?4:2],profile.at(-1)]
 for(const name of ['Tylne_koło','Przednie_koło']){
  const wheel=bike.getObjectByName(name)
  for(const m of [...wheel.children]){
   if(['Guma','Oplot'].includes(m.material?.name))discard(m)
   else if(m.material?.name==='Osprzęt'){
    // Keep only the original spokes and valve inside the new deep rim.
    keep(m,(x,y,z)=>Math.hypot(y,z)<.267)
   }
  }
  const {grid,build}=batch(wheel,'Obręcz • '+name,{map,bumpMap:g&&!l?map:null,bumpScale:.0011,roughness:.72,metalness:.07})
  for(const sign of [-1,1]){
   grid(count,path.length-1,(u,v,i,j)=>{
    const [w,r,h]=path[j],a=tau*u
    const base=map?white:g?h>=.76?0x914355:h>=.41?0xaa7952:0x28272a:h<.59?0x252731:0x202126
    return [point(w*sign,r*sin(a),r*cos(a)),base,u*(g?7:4),h]
   },false,sign<0)
  }
  build()
 }
 if(map)map.wrapS=T.RepeatWrapping
}

// Folded waxed canvas and an embroidered wild poppy badge. The emblem
// follows the fabric grain and is part of the flap, not a floating plane.
function canvas(l){
 let seed=3185
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 const w=512>>l,h=256>>l
 const {shape,texture,data}=cloth(w,h,(x,y)=>{
  const t=.93+.065*cos(y*14+x*7)+.043*sin(23*x+y*22)+.037*cos(x*8-11*y)
  const buckle=abs(abs(x-.5)-.314)
  const occlusion=.22*Math.exp(-buckle*buckle/.003)
  const pinch=.072*sin(105*buckle+9*y)*Math.exp(-buckle*9)
  const fold=.07*sin(62*x+sin(y*11))*clamp(1.2-y*2)
  const thread=rand()*.175+.059*sin((x*w+y*h)*1.57)+.036*cos((x*w-y*h)*1.57)
  const hem=.18*clamp(1-y*19)+.13*clamp(1-min(x,1-x)*29)
  return tone(0x746b53,t+fold+pinch+thread-hem-occlusion)
 })
 const tri=(k,c)=>shape([[.5,.394+.265*k],[.5-.131*k,.394-.211*k],[.5+.131*k,.394-.211*k]],c)
 tri(1.075,0x453e30);tri(1.03,0x303c32);tri(.94,0x8c8365);tri(.90,0x32473a);tri(.84,0xeee2be)
 shape([[.493,.235],[.5,.398],[.507,.398],[.505,.235]],0x32473a)
 for(const s of [-1,1]){
  const draw=(pts,c)=>shape(pts.map(([x,y])=>[.5+s*x,y]),c)
  draw([[0,.253],[.037,.285],[.071,.35],[.031,.33],[0,.285]],0x355844)
  draw([[0,.384],[.035,.407],[.041,.47],[.024,.454],[.006,.513],[-.002,.479]],s<0?0xc55336:0xa92e30)
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x)
  const edge=min(x,w-1-x)
  const line=edge===round(w*.022)||edge===round(w*.036)
  if((y===round(h*.051)||y===round(h*.074))&&x%7<4||line&&y%7<4){
   for(let k=0;k<3;k++)data[i+k]+=49
  }
  if(x>.36*w&&x<.64*w)for(let k=0;k<3;k++)data[i+k]=max(0,data[i+k]+(2*k-7)*((x+y)%3))
 }
 return texture('GLINA • mak polny')
}
function satchel(frame,l,add){
 const {pipe,rod,box,build}=batch(frame,'Sakwa • troki i korpus',{roughness:.94,metalness:0})
 const sack=0x5d5644,hem=0x403b30
 const n=[14,10,7,5][l]
 const rings=[[-154,.2],[-150,61],[-133,83],[-52,89],[26,86],[135,82],[151,59],[154,.2]]
 const nodes=l<2?rings:[rings[0],rings[2],rings[5],rings[7]]
 pipe(nodes.map(([x,r])=>[x,920,503,r,r*.995]),sack,n)
 const flap=(u,v)=>{
  const a=v*2.39-.57,x=(u-.5)*291*(.94+.06*sin(PI*v))
  const pinch=abs(abs(x)-88)
  const r=94.4+1.6*cos(x*.055+.7*v)+1.9*sin(19*u+2*v)
   +3*sin(pinch*.17+v*9)*Math.exp(-pinch*.034)-2.4*clamp(1-pinch/12)
  return point(x,920+r*sin(a)+7*v,503+r*cos(a))
 }
 const map=l<3?add(canvas(l)):null
 const cover=batch(frame,'Sakwa • klapa z makiem',{map,bumpMap:!l?map:null,bumpScale:.0015,metalness:0,roughness:.97})
 cover.grid([18,11,7,4][l],[11,8,5,4][l],(u,v)=>[flap(u,v),l<3?white:0x71664e,u,v,.91+.08*sin(PI*v)+.035*sin(8*u*PI+v)])
 cover.build()
 for(const s of [-1,1]){
  const x=s*88
  const strap=l<2?[[x,1008,355,11,3],[x,1016,453,11,4],[x,1021,501,11,4],[x,1008,555,11,4],[x,974,590,11,4],[x,921,606,11,4],[x,873,595,11,4],[x,839,553,11,4],[x,830,498,11,4],[x,846,451,11,4],[x,900,409,11,4],[x,963,418,11,4],[x,1001,355,11,4]]:
   [[x,1008,367,11,3],[x,1021,510,11,4],[x,981,584,11,4],[x,921,606,11,4],[x,848,570,11,4]]
  pipe(strap,0x4c4737,4)
  box(x,891,603,30,33,12,hem)
  box(x,894,610,19,17,5,0x84795c)
  if(l>1)continue
  box(x,906,610,32,5,8,brass)
  box(x,877,610,28,5,8,0xa18a62)
  pipe([[x,887,606,10,3],[x,865,594,11,3],[x,840,584,11,3],[x,831,581,9,3]],0x625841,5)
  if(!l){
   for(const a of [-1,1])box(x+12*a,891,612,4,31,5,0x8c795e)
   const side=Array.from({length:10},(_,i)=>flap(s<0?0:1,i/9))
   pipe(side.map(p=>[...p.toArray(),2.3]),hem,4)
  }
  box(154*s,940,509,6,36,65,0x977846)
  if(!l){
   for(const z of [502,516])box(157*s,940,z,2,18,4,0x4c3b28)
   for(const y of [925,955])box(157*s,y,509,2,1.3,59,0x765633)
  }
  const seam=Array.from({length:13},(_,i)=>[s*145,920+75*sin(tau*i/12),503+75*cos(tau*i/12),3])
  pipe(seam,hem,4)
 }
 if(l<2){
  const fold=Array.from({length:16},(_,i)=>[...flap(i/15,0).toArray(),3])
  pipe(fold,hem,4,point(0,1,0))
 }
 build()
}


// Prune only static components. All clip target nodes, pedals, saddle and
// hub pivots remain the original objects, with their local transforms intact.
function discard(m){
 m.removeFromParent()
 m.geometry.dispose()
}
function keep(m,test){
 const g=m.geometry,ix=g.index.array,p=g.attributes.position
 const inside=Array.from({length:p.count},(_,i)=>test(p.getX(i),p.getY(i),p.getZ(i)))
 const filtered=[]
 for(let i=0;i<ix.length;i+=3)if(inside[ix[i]]||inside[ix[i+1]]||inside[ix[i+2]])filtered.push(ix[i],ix[i+1],ix[i+2])
 if(filtered.length)g.setIndex(filtered)
 else discard(m)
}
export function finishBike(bike,level,id){
 if(id==='B07')return finishBMX(bike,level)
 const g=id==='D15',frame=bike.getObjectByName('Rama_·_'+(g?'gravel':id==='D10'?'road':'city'))
 if(!frame||(!g&&id!=='D09'&&id!=='D10'))throw Error('Nieobsługiwany rower '+id)
 const maps=[]
 function add(t){maps.push(t);return t}
 for(const m of [...frame.children]){
  const name=m.material?.name
  if(name==='Osprzęt'||name==='Stal'){
   keep(m,(x,y,z)=>{
    // At level zero the new derailleur takes the lower chain run.
    if(!level&&name==='Stal'&&x<-.061&&y<.315)return false
    return y<.404||z<-.025
   })
   m.material.color.set(name==='Osprzęt'?0x1c1c22:0x9b9ba0)
  }else if(name==='Lampka'){
   const geo=m.geometry
   geo.computeBoundingBox()
   const mid=geo.boundingBox.getCenter(new T.Vector3())
   geo.translate(-mid.x,-mid.y,-mid.z).scale(.54,.65,1).translate(mid.x,mid.y,mid.z+.012)
  }else discard(m)
 }
 chassis(frame,g,level,add)
 wheels(bike,g,level,add)
 if(g)satchel(frame,level,add)
 return {dispose(){for(const t of maps)t.dispose();maps.length=0}}
}


function finishBMX(bike,level){
 const frame=bike.getObjectByName('Rama_·_bmx')
 if(!frame)throw Error('Brak ramy BMX')
 const colors={Lakier:0x16181d,Guma:0x1d1b20,Osprzęt:0x202126,Stal:0x555559,Oplot:0x28272d}
 bike.traverse(m=>{if(m.isMesh&&colors[m.material.name])m.material.color.set(colors[m.material.name])})
 // Retain every wheel, pedal and saddle pivot. Remove only the straight
 // stock bar, its riser and levers. Their materials are shared with wheels.
 for(const m of [...frame.children]){
  const name=m.material?.name
  if(name==='Osprzęt'||name==='Stal')keep(m,(_,y,z)=>y<.61||z<-.03)
  if(name==='Oplot')discard(m)
  if(name==='Lampka'){
   const g=m.geometry
   g.translate(0,-.858,.199).scale(.57,.53,.53).translate(0,.866,-.199)
   m.material.color.set(0xa32b20)
  }
 }
 const l=level,steps=[10,7,5,4][l],small=[7,5,4,3][l]
 const enamel=0x17181c,grip=0x26262b,edge=0x515156,plug=0x9a9992
 const b=batch(frame,'LOTNA • BMX',{roughness:.36,metalness:.36})
 const {pipe,rod,box}=b
 // Millimetres in the frame coordinates. Both straight grip sections
 // pass through the original hand targets (±282, 1022.124, 301).
 const bar=1022.1236069073072,stem=bar-180
 const Z=point(0,0,1)
 rod([0,bar-222,320],[0,stem+10,304],17,15,enamel,steps)
 box(0,stem,328,44,28,63,0x2a292c)
 if(l<2){
  rod([0,stem-28,313],[0,stem-16,309],21,21,edge,steps)
  box(0,stem+15,352,48,7,41,0x363539)
  for(const s of [-1,1])for(const z of [339,365]){
   rod([s*15,stem+17,z],[s*15,stem+20,z],3.7,3.7,plug,5)
  }
 }
 const cross=bar-67
 for(const s of [-1,1]){
  const shaft=[[0,stem,355],[44,stem,355],[65,stem+5,355],[79,stem+19,354],
   [86,stem+36,352],[115,cross,341],[128,bar-34,335],[138,bar-18,330],
   [154,bar-10,325],[188,bar-5,315],[219,bar,301],[244,bar,301]]
  const path=l===0?shaft:l===1?[0,1,3,5,6,8,10,11].map(i=>shaft[i]):[0,2,5,7,10,11].map(i=>shaft[i])
  pipe(path.map(([x,y,z])=>[s*x,y,z,x<46?12.2:11.2]),enamel,steps,Z)
  if(l<2){
   pipe([[s*220,bar,301,14.4],[s*225,bar,301,17.4],[s*329,bar,301,17],[s*334,bar,301,15.9],
    [s*335,bar,301,.2]],grip,steps,Z)
   rod([s*224,bar,301],[s*228,bar,301],18.7,18.7,edge,steps)
   if(!l){
    for(let i=0;i<5;i++){
     const x=230+i*4
     rod([s*x,bar,301],[s*(x+1.5),bar,301],17.9,17.9,0x363539,steps)
    }
    rod([s*324,bar,301],[s*329,bar,301],17.8,17.8,edge,steps)
   }
  }else rod([s*220,bar,301],[s*334,bar,301],17,17,grip,steps)
  // Black rear pegs. A recessed end and a thin exposed aluminium lip
  // keep their open tubular construction visible in the close-up.
  if(l<2){
   pipe([[s*51,261,-394,20],[s*69,261,-394,22],[s*148,261,-394,22],
    [s*149,261,-394,21,21,plug],[s*149,261,-394,17,17,plug],
    [s*146,261,-394,16],[s*118,261,-394,16]],enamel,steps,Z)
   rod([s*48,261,528],[s*66,261,528],11,10,edge,6)
   if(!l){
    rod([s*54,261,528],[s*61,261,528],14,14,plug,9)
    rod([s*108,cross,341],[s*115,cross,341],8.6,8.6,edge,7)
   }
  }else if(l===2)rod([s*51,261,-394],[s*149,261,-394],20,21,enamel,small)
 }
 rod([-115,cross,341],[115,cross,341],7.7,7.7,enamel,small)
 let map
 if(l<3){
  // One atlas shared by both sides of the downtube, the top tube and
  // the coloured strip wrapped around the left riser. The white corner
  // supplies the unprinted steelwork in the very same draw call.
  const scale=1<<l,{shape,texture}=cloth(512/scale,192/scale,()=>white)
  const paper=0xece8d7,ink=0x202126,ochre=0xc9a76b,blue=0x365583,scarlet=0xce4633
  const mark=(x,y,w,h,tint)=>shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],tint)
  mark(.024,.043,.95,.426,0x15161a)
  let x=.169
  for(const ch of 'LOTNA'){
   for(const [j,g] of type[ch].entries()){
    const points=[]
    for(let i=0;i<g.length;i+=2)points.push([x+(g[i]+g[i+1]*.32)*.0098,.135+g[i+1]*.0246])
    shape(points,j?0x15161a:ochre)
   }
   x+=.136
  }
  for(const u of [.067,.098,.854,.885])shape([[u,.135],[u+.017,.135],[u+.041,.38],[u+.024,.38]],u<.1?paper:scarlet)
  mark(.17,.101,.61,.009,ochre)
  mark(.045,.525,.459,.436,paper)
  // Two offset wings, the spoke motif and a registration stripe.
  for(let i=0;i<3;i++){
   const y=.598+.106*i
   shape([[.08,y],[.176+.039*i,y],[.217+.039*i,y+.076],[.112,y+.076]],blue)
   shape([[.295,y],[.395+.036*(2-i),y],[.396+.036*(2-i),y+.076],[.333,y+.076]],ink)
  }
  shape([[.199,.566],[.27,.785],[.23,.777],[.334,.927],[.293,.758],[.34,.765]],scarlet)
  mark(.56,.525,.41,.436,blue)
  for(const [u,c] of [[.575,ochre],[.685,paper],[.79,scarlet]])shape([[u,.526],[u+.098,.526],[u+.166,.958],[u+.068,.958]],c)
  map=texture('LOTNA • seria uliczna')
  // UV offset 2 marks printed faces until the batch has been assembled.
  const down=point(0,293,0),front=point(0,bar-335,364)
  const top=point(0,bar-227,-145),head=point(0,bar-214,317)
  function sticker(a,z,start,end,ra,rb,u0,v0,w,h,side){
   const axis=z.clone().sub(a).normalize(),up=point(0,axis.z,-axis.y)
   b.grid(1,[8,5,3][l],(u,v)=>{
    const t=lerp(start,end,u),r=lerp(ra,rb,t)+[.64,1.22,2.4][l],angle=(v-.5)*1.69
    const q=a.clone().lerp(z,t).addScaledVector(up,r*sin(angle))
    q.x=side*r*cos(angle)
    return [q,white,2+u0+w*(side<0?u:1-u),2+v0+h*v]
   },false,side>0)
  }
  for(const s of [-1,1]){
   sticker(down,front,.207,.788,22,17,.039,.049,.921,.41,s)
   if(l<2)sticker(top,head,.199,.313,15,15,.054,.537,.438,.411,s)
  }
  if(l<2){
   const a=point(-86,stem+36,352),z=point(-115,cross,341)
   const d=z.clone().sub(a).normalize(),right=d.clone().cross(Z).normalize(),forward=right.clone().cross(d)
   b.grid(1,l?7:13,(u,v)=>{
    const angle=(v-.5)*4.57
    const q=a.clone().lerp(z,.254+.539*u).addScaledVector(forward,11.81*cos(angle)).addScaledVector(right,11.81*sin(angle))
    return [q,white,2.568+.386*u,2.533+.411*v]
   })
  }
 }
 const mesh=b.build()
 if(map){
  const uv=mesh.geometry.attributes.uv
  for(let i=0;i<uv.count;i++){
   const u=uv.getX(i),v=uv.getY(i)
   if(u>=2)uv.setXY(i,u-2,v-2)
   else uv.setXY(i,0,0)
  }
  mesh.material.map=map
 }
 return {dispose(){map?.dispose();map=null}}
}
