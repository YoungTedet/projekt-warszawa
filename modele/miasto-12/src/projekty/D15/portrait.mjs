import * as T from 'three'
import {form,project,smooth,bell,sat,color} from './cloth.mjs'
const {abs,min,max,sin,cos,PI}=Math

function temples(actor,skin){
 const d=actor.detail
 const mesh=form(actor,'D15_Baki','Baki • kasztan')
 const hair=project(skin.geometry,'y',p=>p.y>1593&&abs(p.x)<96&&p.z>=28)
 const at=(s,u,v,h=0)=>{
  const rise=smooth((v-.35)/.56)
  const y=1617+83*v+4*sin(PI*u)
  const z=62-31*rise+u*(16+41*rise)+3.6*sin(4*v)
  const r=[1.05,1.9,2.4,2.9][d]+h+(1.54+2.99*rise)*sin(PI*u)**.52
  return hair(0,y,z,s,0,0,r)
 }
 let seed=122
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
 for(const s of [-1,1]){
  const n=[10,6,5,4][d]
  mesh.panel(n,n,(u,v)=>at(s,u,v),(u,v)=>.73+.16*v+.19*rand())
  const count=[55,19,6,0][d]
  for(let i=0;i<count;i++){
   const k=.055+.88*rand(),base=.29+.58*rand(),width=.018+.014*rand(),span=.21+.13*rand()
   const tint=color('#38281f').lerp(color('#95705a'),rand()*.63)
   mesh.panel(d?2:4,1,(u,v)=>at(s,sat(k+.096*sin(PI*u)-.062*u+(v-.5)*width*(1-u)),max(.058,base-span*u),.58+1.23*sin(PI*u)),
    tint,(u,v)=>[.47+.044*v,.79-.14*u])
  }
 }
 const n=d?64:192,pixels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,i=4*(y*n+x),curve=u+.12*v+.045*sin(8*v+u)
  const grain=.52*sin(164*curve)+.24*sin(307*curve)+.24*rand()
  const fade=smooth(min(u,1-u)*7)*smooth((v-.028-.06*grain)/.38)*smooth((1-v)*7)
  const c=max(26,56+15*v+21*grain)
  pixels[i]=c;pixels[i+1]=c*.67;pixels[i+2]=c*.48
  pixels[i+3]=255*sat(fade*(.91+.32*grain))
 }
 const map=new T.DataTexture(pixels,n,n)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.anisotropy=4
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 const m=mesh.finish({map,roughness:.86,transparent:true,opacity:.99,alphaTest:.02,depthWrite:false,forceSinglePass:true})
 m.material.addEventListener('dispose',()=>map.dispose())
}

// Broad tones travel with the mesh and remain visible in glTF exports.
function pigment(mesh){
 const {position:p,color:c}=mesh.geometry.attributes
 if(!c)return
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,a=abs(x),y=p.getY(i)*1000,z=p.getZ(i)*1000
  if(a>84||y<1511||y>1702||z<52)continue
  const side=smooth((a-21)/16)*smooth((1577+.68*(a-26)+18*smooth((112-z)/35)-y)/18)
  const chin=smooth((1569-y+5*bell(a/10))/13)
  const lip=smooth((32-a)/9)*smooth((8.8-abs(y-1593+.009*a*a))/6)*smooth((z-133)/11)
  const coverage=max(.69*chin,.62*side,.48*lip)*smooth((y-1514)/18)*smooth((z-53)/30)
  const grain=.77+.12*sin(2.76*x+y*1.14)+.11*sin(z*5.42-y*2.71)
  const smile=bell((a-24+.36*(y-1596))/3.1)*bell((y-1586)/21)*smooth((z-97)/39)
  const temple=bell((a-50)/12)*bell((y-1648)/13)
  const k=coverage*grain+.21*smile+.079*temple
  const eyelid=bell((a-31)/16)*bell((y-1653)/8)*smooth((z-95)/30)
  c.setXYZ(i,sat(c.getX(i)*(1-k*.63-.19*eyelid)),sat(c.getY(i)*(1-k*.49+.09*eyelid)),sat(c.getZ(i)*(1-k*.4+.14*eyelid)))
 }
 c.needsUpdate=true
}

// Bind-space fine lines and scattered individual whiskers. Barycentric
// interpolation makes them follow animated cheeks, including closed eyes.
const finishSkin=`
#include <color_fragment>
{
 vec3 p=kajPoint*1000.;
 float a=abs(p.x),y=p.y-1653.;
 if(a<82. && y>-135. && y<50. && p.z>53.){
  float t=a-42.;
  float eye=smoothstep(83.,105.,p.z)*smoothstep(41.,47.,a)*(1.-smoothstep(52.,65.,a));
  float wave=.32*sin(.56*t)+.21*sin(.82*t+.28*p.x);
  float q=y+2.1+wave;
  vec3 crease=vec3(q-.24*t,q+1.8+.14*t,q+2.55+.47*t);
  float lines=dot(exp(-3.2*crease*crease)-.35*exp(-2.3*(crease+.93)*(crease+.93)),vec3(.21,.26,.23))*eye;
  float under=y+12.-.013*(a-30.)*(a-30.)+.18*sin(a);
  lines+=.144*exp(-.59*under*under-.0048*(a-31.)*(a-31.))*smoothstep(103.,129.,p.z);
  float nasolabial=a-21.+.35*(y+51.)+.3*sin(y*.26);
  lines+=.12*exp(-.47*nasolabial*nasolabial-.003*(y+65.)*(y+65.))*smoothstep(102.,136.,p.z);
  float beard=max(smoothstep(82.,94.,-y),smoothstep(21.,36.,a)*smoothstep(69.,83.,-y+.65*(a-22.)));
  float lip=(1.-smoothstep(3.,7.,abs(y+60.+.008*a*a)))*(1.-smoothstep(22.,32.,a))*smoothstep(133.,150.,p.z);
  beard=max(beard,.82*lip)*smoothstep(64.,95.,p.z)*(1.-smoothstep(110.,129.,-y));
  vec2 comb=vec2(p.x-.41*sign(p.x)*p.z+.28*y,y*.7+.23*p.z);
  vec2 cell=floor(comb*1.06);
  float noise=fract(sin(dot(mod(cell,51.),vec2(12.73,58.57)))*4388.);
  vec2 delta=fract(comb*1.06)-vec2(.24+.54*noise,.49);
  delta.x+=.22*delta.y;
  float grain=exp(-dot(delta*delta,vec2(51.,17.)))*(.33+.36*noise);
  float fade=1.-smoothstep(.72,1.68,length(fwidth(comb)));
  diffuseColor.rgb*=max(vec3(.34),1.-lines*vec3(.91,1.,1.05)-beard*mix(.08,grain,fade));
 }
}
`
export function portrait(actor){
 const faces=[],seen=new Set()
 let skin
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const name=m.material.name
  if(name==='Cera')skin=m
  if(name==='Cera'||name==='Rysy')pigment(m)
  if(name==='Brwi')m.material.color.multiplyScalar(.67)
  if(name==='Rzęsy'){
   m.material.transparent=true;m.material.opacity=.52
   m.material.depthWrite=false;m.castShadow=false
  }
  const dict=m.morphTargetDictionary,weights=m.morphTargetInfluences
  if(dict?.mouthSmile!==undefined&&!seen.has(weights)){
   seen.add(weights);faces.push({dict,weights})
  }
 })
 temples(actor,skin)
 if(!actor.detail){
  const mat=skin.material,previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.onBeforeCompile=(shader,renderer)=>{
   previous.call(mat,shader,renderer)
   shader.vertexShader='varying vec3 kajPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nkajPoint=position;')
   shader.fragmentShader='varying vec3 kajPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',finishSkin)
  }
  mat.customProgramCacheKey=()=>key+'-kaj-1'
  mat.needsUpdate=true
 }
 actor.attachments.add({
  reset(){},update(){
   for(const {dict:d,weights:w} of faces){
    const smile=w[d.mouthSmile],happy=smooth((smile-.06)/.47)
    w[d.mouthSmile]=smile+.107*happy*(1-smile)
    w[d.jawOpen]=max(w[d.jawOpen],.086*happy)
    w[d.mouthUpperUp]=max(w[d.mouthUpperUp],.092*happy)
    for(const side of ['Left','Right']){
     const i=d['eyeSquint'+side]
     w[i]=max(w[i],(side==='Left'?.45:.40)*happy*(1-w[d['eyeBlink'+side]]))
    }
   }
  }
 })
}
