import * as T from 'three'
import {cyclingSocks} from './cycling-socks.mjs'
import {pivot} from './sculpt.mjs'

const {sin,cos,abs,min,max,PI,hypot}=Math
const TAU=2*PI,V=(x,y,z)=>new T.Vector3(x,y,z)
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const mix=(a,b,t)=>a+(b-a)*t
// Measurements in mm. Each section gives longitudinal position, half-width,
// top height, toe spring and lateral shift. The heel fits a 78 mm sock.
const last=[
 [-54,0,68,6,0],[-50,22,82,4,0],[-40,38,96,2,0],[-22,46,99,1,0],
 [4,48,94,1,0],[22,48,88,2,0],[43,47,105,4,0],[59,48,115,5,0],
 [77,50,106,5,1],[95,53,92,3,3],[117,56,78,1,6],[139,58,66,1,6],
 [164,57,58,2,5],[184,54,55,5,3],[199,48,53,9,0],[214,35,49,13,-4],
 [223,20,45,17,-6],[227,0,39,19,-7]]
const dialCentres=[[79,.285],[135,.25]]
function cross(z){
 let k=1
 while(k<last.length-1&&last[k][0]<z)k++
 const s=last[k-1],t=last[k]
 return [1,2,3,4].map(i=>mix(s[i],t[i],(z-s[0])/(t[0]-s[0])))
}
function upper(z,u,rise=0){
 const [w,h,y,x]=cross(z),a=u*PI/2,c=cos(a),s=sin(a)
 const curl=smooth((z-175)/52),heel=smooth((-z-32)/22)
 const curve=max(0,c)**.72
 return V(x+(w*.979+rise)*s,mix(y+19,h,curve)+rise*c,z+(5*heel-12*curl)*curve)
}
// One procedural atlas shared by both feet. The lugs, binding, welt,
// perforated mesh, seams and reel cables use the same UVs at every LOD.
function roadLeather(z,u,a,gravel,l){
 const toe=z-207+24*a*a,heel=z-12-34*a
 const around=Math.hypot((z-13)/50,a/.56)
 const eye=a-.295-.04*sin(z*.061)
 const trim=gravel?[34,33,37]:[191,195,198]
 let rgb=gravel?[235,233,222]:[238,239,243],f=1
 if(around<1.09)rgb=around<.98?[54,52,55]:trim
 if(toe>0||a>.93)rgb=trim
 if(heel<0&&a>.45)rgb=gravel?[48,44,41]:[210,214,220]
 if(heel<0&&heel>-30&&u>.55){
  const sun=hypot((z-12)/27,(u-.72)/.18)
  if(sun<1)rgb=sun<.54?[241,164,50]:[194,66,47]
 }
 if(abs(heel)<1.07||abs(toe+3)<1.05||abs(around-1.11)<.019)f*=.69
 if(l<2){
  if(abs(heel-3)<.92&&cos(u*115)>0||abs(toe+6)<.8&&sin(u*129)>.1)f*=.72
  const mesh=cos(z*1.35)*sin(u*74+z*.48)
  if(a<.74&&z>65&&z<197)f*=1-.42*smooth((mesh-.45)/.45)
  f*=1+.023*cos(z*2.7-u*138)*sin(z*.23+u*337)
 }
 if(z>60&&z<153){
  if(abs(eye)<.024)f*=.66
  if(gravel&&a<.32){
   const rung=(z-66)/14
   if(abs(rung-Math.round(rung))<.055&&abs(eye)<.08)rgb=trim
   if(abs(rung-.5-Math.round(rung-.5))<.11+a*.02&&l||abs(cos(PI*rung)-sin(u*4.8))<.22||abs(cos(PI*rung)+sin(u*4.8))<.22)rgb=trim
  }
  if(!gravel&&abs(sin((z-57)/19)-u*2)<.065)f*=.61
 }
 if(0.39<u&&u<.86&&z>63&&z<114&&cos((z+.32*u*100)*.29)>.33)rgb=gravel?[196,188,171]:[114,134,148]
 return rgb.map(v=>v*f)
}
function atlas(detail,road,gravel){
 const n=[512,256,128,64][detail],pixels=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=((i+.5)/n-.057)/.943*2-1,a=abs(u),z=(j+.5)/n*281-54
  const heel=-15+53*a-14*sin(PI*a),toe=198-39*a**3
  const collar=abs((z-9)/54)**2.4+(a/.63)**2.5
  const band=abs(a-.875+.044*cos(z*.063))
  let rgb=[128,125,94],f=1
  const stitch=(e,d)=>{if(abs(e)<1.9)f*=.54;if(abs(e-3.1)<.9&&cos(d*1.6)>.12)f*=1.53}
  if(detail<2){
   const weave=sin(u*120*PI)*sin(z*1.67)
   f*=1+.09*sin(z*2.7+u*100)+.064*cos(u*305-z*2.5)-.43*smooth((weave-.29)/.58)
  }
  if(a<.24&&z<168){rgb=[81,82,66];stitch((.24-a)*95,z)}
  if(z<heel||z>toe||band<.075){
   rgb=z>toe?[59,61,57]:[91,90,71];f=1+.042*sin(z*1.3+u*28)
   stitch(heel-z,u*140);stitch(z-toe,u*140)
  }
  if(a>.61&&z<64&&z>32-35*a){rgb=[55,56,51];stitch(z-32+35*a,u*120)}
  if(collar<1.17){rgb=collar<.87?[46,45,41]:[67,67,61];f=.84+.26*sin(collar*10)}
  for(const [mid,along] of dialCentres){
   if(abs(u)<.38&&abs(z-mid)<24){
    if(abs(abs(z-mid)-abs(u+.28)*32)<1.64||abs(abs(z-mid)-abs(u-.28)*32)<1.43)rgb=[50,51,48]
    if(abs(u+.31)<.042&&abs(z-mid)<13)rgb=[54,54,46]
   }
   const dist=hypot(z-mid,(u-along)*74)
   if(dist<15){rgb=dist<9?[79,82,78]:[48,47,44];f=1+.28*cos(dist*1.9)}
  }
  if(a>.938)rgb=[72,69,55]
  if(road||gravel){rgb=roadLeather(z,u,a,gravel,detail);f=1}
  if(j<n*.045&&i<n*.045){rgb=[255,255,255];f=1}
  for(let k=0;k<3;k++)pixels[(j*n+i)*4+k]=min(255,rgb[k]*f)
  pixels[(j*n+i)*4+3]=255
 }
 const map=new T.DataTexture(pixels,n,n);map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}
export function trailShoes(actor){
 const {rig,skeleton:sk,detail:l}=actor
 const road=['D09','D10'].includes(actor.recipe.source),gravel=actor.recipe.source==='D15',custom=road||gravel
 const old=[]
 rig.traverse(m=>{
  if(m.isSkinnedMesh&&((custom&&m.name.startsWith('Buty_i_skarpety_'))||m.name.startsWith('Obuwie_')||m.material.name==='Buty'||m.material.name==='f3f0e2'))old.push(m)
 })
 const g=new T.BufferGeometry(),positions=[],index=[],colors=[],joints=[],weights=[],uv=[]
 const steps=[last.map((_,i)=>i),[0,2,4,7,9,12,14,16,17],[0,2,5,7,11,14,17],[0,3,7,12,15,17]][l]
 const sections=steps.map(i=>last[i][0])
 const n=[16,7,5,4][l],map=atlas(l,road,gravel)
 for(const dir of [-1,1]){
  const side=dir>0?'Left':'Right',ankle=pivot(sk,side+'Foot')
  const joint=sk.bones.findIndex(b=>b.name===side+'Foot')
  function vertex(p,color=0xffffff,u=-1,v=0){
   const id=positions.length/3,shade=new T.Color(color)
   const sx=road?.82:gravel?.96:1,sz=road?.784:gravel?.976:1
   positions.push(ankle.x+dir*p.x*.001*sx,p.y*.001*(road?.82:1),(p.z*sz+(custom?ankle.z*1000-17*sz:0))*.001)
   joints.push(joint,0,0,0);weights.push(1,0,0,0)
   colors.push(shade.r,shade.g,shade.b)
   uv.push(u,v)
   return id
  }
  const tri=(a,b,c)=>dir===1?index.push(a,b,c):index.push(b,a,c)
  function band(left,right){
   for(let i=1;i<left.length;i++){
    const a=left[i-1],b=right[i-1],c=left[i],d=right[i]
    if(a!==c)tri(a,b,c)
    if(b!==d)tri(b,d,c)
   }
  }
  let previous,lower
  for(const z of sections){
   const [w,h,y,x]=cross(z),ring=[],rim=[]
   for(let k=0;k<=n;k++){
    const u=k*2/n-1
    ring.push(vertex(upper(z,u),0xffffff,.057+.943*k/n,(z+54)/281))
   }
   if(previous)band(previous,ring)
   previous=ring
   const layers=custom?(l?[[.979,19,0x353639],[.96,2,0x26272b]]:
    [[.979,19,gravel?0x202126:0xd9d8d5],[1,16,gravel?0x504843:0x9ea5ae],[.994,10,0x272829],[.96,1,0x18181b]]):l===0?[[.979,19,0x443c32],[1,17,0xab9067],[1,10,0x806444],[.96,6,0x39362e]]:
    l===1?[[.979,19,0xa1825f],[1,11,0x947651],[.96,3,0x352f25]]:[[.979,19,0x886f4e],[.96,3,0x453924]]
   for(const s of [-1,1]){
    const ids=layers.map(([width,dy,col])=>vertex(V(x+s*width*w,y+dy,z),col))
    rim.push(...(s===1?ids.reverse():ids))
   }
   if(lower)band(rim,lower)
   lower=rim
  }
  // Rounded toe and heel caps.
  for(const z of [-54,227]){
   const [w,h,y,x]=cross(z),i=vertex(V(x,y+19,z),0x554937)
   for(let j=0;j<n;j++){
    const p=z<0?j:n-j,q=z<0?j+1:n-j-1
    const a=upper(z,2*p/n-1),b=upper(z,2*q/n-1)
    if(j>0&&j<n/2&&a.distanceToSquared(b)>.001)tri(i,vertex(a,0x48483d),vertex(b,0x48483d))
   }
  }
  if(l>0)continue
  if(!custom)for(let i=0;i<11;i++){
   const z=-32+i*23,[w,h,y,x]=cross(z)
   for(const s of [-1,1]){
    const row=(dy,shrink)=>[[.21,6],[.86,7],[.89,-7],[.23,-4],[.21,6]].map(([f,dz])=>
     vertex(V(x+s*w*(f-(f>.5?1:-1)*shrink),y+dy,z+dz+s*2),dy>2?0x614d39:0x382f25))
    const b=row(0,.034),c=row(8,0)
    band(s>0?b:c,s>0?c:b);tri(b[0],b[1],b[2]);tri(b[0],b[2],b[3])
   }
  }
  if(gravel){
   // Dwie przeplatane taśmy, osadzone na krzywiźnie podbicia.
   for(let j=0;j<6;j++)for(const s of [-1,1]){
    let prev
    for(let k=0;k<=8;k++){
     const x=k/8,u=s*(x-.5)*.64,z=63+14*(j+x),r=2+sin(PI*x)*(s===1?4:1.75)
     const pair=[-1,1].map(d=>vertex(upper(z+d*2.31,u,r),d>0?0x1e1e21:0x353337))
     if(prev)band(prev,pair)
     prev=pair
    }
   }
   continue
  }
  for(const [z,u] of dialCentres){
   const center=upper(z,u,2)
   const fwd=upper(z+2,u).sub(upper(z-2,u)).normalize()
   const across=upper(z,u+.02).sub(upper(z,u-.02)).normalize()
   const up=fwd.clone().cross(across).normalize()
   const ax=up.clone().cross(fwd).normalize()
   let prev
   for(const [radius,h,col] of road?[[13,-3,0x535759],[12,3,0x22272b],[11,7,0xb7bdc1],[8,8,0xededeb],[2,9,0xcacdd0]]:[[15,-3,0x302e28],[14,2,0x343536],[11,4,0x161b1f],[11,9,0x515354],[8,10,0x222a30],[2,11,0x727c80]]){
    const row=[]
    for(let i=0;i<12;i++){
     const a=TAU*i/12
     row.push(vertex(center.clone().addScaledVector(ax,cos(a)*radius).addScaledVector(fwd,sin(a)*radius).addScaledVector(up,h),!road&&h===9&&i%2?0x2d2f30:col))
    }
    row.push(row[0]);if(prev)band(row,prev)
    prev=row
   }
   for(let i=2;i<12;i++)tri(prev[0],prev[i],prev[i-1])
  }
 }
 // End rings terminate at points. Skip the collapsed bottom triangles.
 const valid=[]
 const a=V(),b=V(),c=V()
 for(let i=0;i<index.length;i+=3){
  a.fromArray(positions,index[i]*3);b.fromArray(positions,index[i+1]*3);c.fromArray(positions,index[i+2]*3)
  if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-18)valid.push(index[i],index[i+1],index[i+2])
 }
 g.setIndex(valid)
 for(const [name,v,n] of [['position',positions,3],['color',colors,3],['skinIndex',joints,4],['skinWeight',weights,4],['uv',uv,2]]){
  const Attr=name==='skinIndex'?T.Uint16BufferAttribute:T.Float32BufferAttribute
  g.setAttribute(name,new Attr(v,n))
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 const mat=new T.MeshStandardMaterial({name:road?'Szosa • mikrofibra':gravel?'Gravel • skóra i guma':'MTB • siatka i guma',map,roughness:.72,vertexColors:true,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(g,mat)
 mesh.bind(sk,new T.Matrix4());mesh.name=custom?'Kolarstwo_Buty':'MTB_Buty';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
 for(const m of old){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
 actor.diagnostics.draws+=1-old.length
 actor.diagnostics.triangles+=valid.length/3-old.reduce((s,m)=>s+m.geometry.index.count/3,0)
 rig.add(mesh)
 if(custom)cyclingSocks(actor,road,mesh)
 actor.attachments.add({reset(){},update(){},dispose(){map.dispose()}})
}

