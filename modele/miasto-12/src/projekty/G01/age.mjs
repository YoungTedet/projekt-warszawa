import {wrapScarf} from './scarf.mjs'
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,Vector3} from 'three'
import {shape} from '../../sculpt.mjs'
import {styleBrows} from '../../brows.mjs'

const {abs,min,max,sin,cos,exp,sign,PI}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const g=x=>exp(-x*x)
const spot=(x,y)=>exp(-x*x-y*y)
const eyeY=1.632
const W=384,H=576
let pixels

// Coordinates in millimetres relative to the orbital line. Use several
// shallow, broken folds with a lighter edge along the raised skin.
function folds(x,y){
 const a=abs(x),side=sign(x)
 const wobble=.29*sin(.75*x+.25*y)+.55*sin(.32*x+.077*y)
 const track=(d,w)=>g(d/w)-.41*g((d-1.42*w)/(w*1.25))
 const forehead=y-.003*a*a+1.65*cos(x*.134)+.53*wobble
 let relief=0
 if(y>14){
  relief+=.36*track(forehead-29-1.9*sin(.12*x),1.04)*g((x+4)/34)
  relief+=.32*track(forehead-37-.63*sin(.20*x),.93)*g((x-3)/43)
  relief+=.25*track(forehead-44+.94*cos(.18*x),.77)*g(x/38)
  relief+=.18*track(forehead-50-.8*sin(.105*x),.72)*g((x+13)/31)
 }
 const tension=a-3.8-.13*(y-8)-.63*sin(.28*y+side)
 relief+=.33*track(tension,1.12)*g((y-16)/8)
 relief+=.13*track(tension-3,.77)*g((y-19)/6)
 const eye=a-30,swag=y+16.1-.020*eye*eye-.086*eye+wobble*.46
 const orbit=g((a-30)/16)
 relief+=.32*track(swag,1.38)*orbit+.22*track(swag-4.1,.75)*g((eye+1)/14)
 relief+=.18*track(swag+4.4,.74)*g((eye-7)/11)
 const outer=a-45
 for(const [angle,d,w] of [[.28,-2,.22],[.06,1,.26],[-.26,3,.29],[-.59,6,.22],[-.82,10,.17]]){
  relief+=w*track(y-angle*outer+d+.46*wobble,.73)*g((outer-7)/8.2)
 }
 const valley=a-21+.43*(y+44)+.004*(y+44)**2+.36*wobble
 relief+=.43*track(valley,1.72)*g((y+54)/17)
 relief+=.19*track(valley-4.4,1.03)*g((y+62)/15)
 relief+=.27*track(a-36+.13*(y+83)+.39*wobble,1.8)*g((y+86)/11)
 relief+=.26*track(y+100-.006*a*a+.25*wobble,1.54)*g(x/24)
 return relief
}
function skinAtlas(){
 if(pixels)return pixels
 const data=new Uint8Array(W*H*4)
 let seed=771
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let row=0;row<H;row++)for(let col=0;col<W;col++){
  const i=4*(row*W+col),x=(col-W*.5)*.5,y=row*.5-142
  const a=abs(x),orb=spot((a-29)/16,(y+12)/6.7)
  const flush=spot((a-44)/17,(y+33)/16)+.68*spot(x/13,(y+42)/9)
  const hollow=spot((a-50)/14,(y+54)/15)
  const coarse=sin(x*.49+sin(y*.17))*cos(y*.71+x*.11)
  const tone=1+.032*coarse+.028*sin(x*.28+.85*y)*sin(y*.29)+.056*(rand()-.5)
  const shade=tone-(row<448?folds(x,y):0)
  const channels=row<448?[shade-.19*orb-.13*hollow+.018*flush,
    shade-.13*orb-.145*hollow-.11*flush,shade+.11*orb-.11*hollow-.084*flush]:[shade,shade,shade]
  for(let k=0;k<3;k++)data[i+k]=max(28,min(254,Math.round(174*channels[k])))
  data[i+3]=255
 }
 // Irregular lentigines, denser along the temples and backs of the hands.
 for(let l=0;l<284;l++){
  const hand=l>=190
  const x0=hand?W*rand():W/2+(l%2?1:-1)*(l%5?58+rand()*67:rand()*106)
  const y0=hand?451+120*rand():150+rand()*235
  const r=1+rand()**3*4.8,tint=.095+.28*rand(),stretch=.57+.65*rand()
  for(let y=max(0,Math.floor(y0-r*2));y<min(H,y0+2*r);y++)for(let x=max(0,Math.floor(x0-2*r));x<min(W,x0+2*r);x++){
   const k=4*(y*W+x)
   const f=tint*spot((x-x0)/r,(y-y0)/r/stretch)*(.82+.24*rand())
   data[k]*=1-.61*f;data[k+1]*=1-f;data[k+2]*=1-1.17*f
  }
 }
 return pixels=data
}
function complexion(mat){
 const map=new DataTexture(skinAtlas(),W,H)
 map.name='Edmund • zmarszczki i przebarwienia'
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=LinearFilter
 map.minFilter=LinearMipmapLinearFilter;map.needsUpdate=true
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  previous.call(mat,shader,renderer)
  shader.uniforms.edmundAge={value:map}
  shader.vertexShader='varying vec3 edmundSkin;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nedmundSkin=position;')
  shader.fragmentShader='varying vec3 edmundSkin; uniform sampler2D edmundAge;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   {
    vec3 p=edmundSkin;
    float hand=smoothstep(.33,.41,abs(p.x));
    float face=smoothstep(.066,.113,p.z)*smoothstep(1.50,1.537,p.y)*(1.-smoothstep(1.696,1.71,p.y));
    vec2 uv=vec2(.5+p.x/.192,(p.y-1.490)/.288);
    vec3 wrinkle=texture2D(edmundAge,clamp(uv,vec2(.001),vec2(.999,.77))).rgb*1.46552;
    diffuseColor.rgb*=mix(vec3(1.),wrinkle,face);
    vec2 spots=vec2(.5+(abs(p.x)-.51)*4.+.34*p.z,.883+.094*sin(29.*p.z+12.*p.y));
    vec3 marks=texture2D(edmundAge,clamp(spots,vec2(.001,.79),vec2(.999,.996))).rgb*1.46552;
    float throat=(1.-hand)*smoothstep(1.431,1.47,p.y)*(1.-smoothstep(1.519,1.562,p.y));
    float lines=sin(536.*p.y+5.*p.x+19.*p.z+1.4*sin(287.*p.y+41.*p.x));
    diffuseColor.rgb*=mix(vec3(1.),marks,hand+.65*throat);
    diffuseColor.rgb*=1.-throat*(.051+.16*smoothstep(.63,1.,lines));
   }`)
 }
 mat.customProgramCacheKey=()=>key+'-edmund-senior-01'
 mat.addEventListener('dispose',()=>map.dispose())
 mat.needsUpdate=true
}

// Alter the tissue, keeping the eyelid margins, eyeballs and lips aligned.
// The common shape field also transports normals and expression deltas.
function tissue(x,y,z,p){
 p.set(x,y,z)
 const a=abs(x)*1000,h=(y-eyeY)*1000
 if(y<1.474||y>1.706||z<.056||a>94)return p
 const mask=smooth((z-.056)/.058)*smooth((y-1.474)/.056)
 const bag=spot((a-31)/16,(h+13.3)/5.9)*smooth((-h-6)/5.4)
 const trough=spot((a-31)/17,(h+19-.014*(a-31)**2)/3.7)
 const jowl=spot((a-46)/17,(h+78)/26)
 const cheek=spot((a-50)/16,(h+52)/16)
 const bridge=spot((a-10)/9,(h-12)/9)
 const crease=spot((a-23+.36*(h+49))/4.3,(h+53)/18)
 const chin=spot(a/27,(h+104)/16)
 p.x+=sign(x)*mask*(.0038*jowl-.003*cheek)
 p.y-=mask*(.0072*jowl+.0025*bag+.003*cheek+.0024*chin)
 p.z+=mask*(.0034*bag-.0021*trough-.0055*cheek+.0018*jowl+.0023*bridge-.0033*crease+.0018*chin)
 return p
}
// Mix dark roots and individual silver flyaways on the same animated brow.
function bristles(material){
 const source=material.map?.image
 if(!source?.data||source.width!==384||source.height!==192)return
 const {width:w,height:h}=source,data=source.data.slice()
 let seed=501
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<data.length;i+=4){
  data[i]=data[i+1]=data[i+2]=Math.round(data[i]*.54)
  data[i+3]=Math.round(data[i+3]*.71)
 }
 for(let side=0;side<2;side++)for(let hair=0;hair<292;hair++){
  const t=.04+.86*rand(),lift=1-smooth(t/.42)
  const x=t*w,y=side*h*.5+19+49*rand()
  const dx=(14+rand()*47)*(1-.73*lift)
  const dy=11+34*lift+(rand()-.5)*24
  const shade=rand()<.33?46+71*rand():134+119*rand()
  const radius=.96+rand()*1.04
  for(let j=0;j<=96;j++){
   const a=j/96,X=x+dx*(.55*a+.45*a*a),Y=y+a*dy+8*sin(a*PI)-13*t*a
   const r=radius*(1-.83*a)
   for(let row=Math.floor(Y)-2;row<=Y+2;row++)for(let col=Math.floor(X)-2;col<=X+2;col++){
    if(row<side*96+3||row>side*96+93||col<0||col>w-3)continue
    const alpha=.66*smooth(r+.68-Math.hypot(X-col,Y-row))*smooth((w-col)/22)*smooth((side*96+93-row)/8)
    const k=4*(row*w+col)
    data[k]=data[k+1]=data[k+2]=Math.round(data[k]+alpha*(shade-data[k]))
    data[k+3]=Math.round(data[k+3]+alpha*(248-data[k+3]))
   }
  }
 }
 const map=new DataTexture(data,w,h)
 map.name='Edmund • srebrzyste brwi'
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=LinearFilter
 map.minFilter=LinearMipmapLinearFilter;map.needsUpdate=true
 material.map=map
 material.addEventListener('dispose',()=>map.dispose())
}
function greyBrows(actor,skin,mesh){
 if(!mesh)return
 if(skin.geometry.morphAttributes.position?.length&&actor.detail<=1){
  styleBrows(mesh,skin,new Vector3(0,eyeY,.124),{
   ...actor.recipe,brow:'thick',browColor:'#b9b3a5',browDensity:.83,browWeight:.57,
   brows:.06,browArch:-.54
  },actor.detail)
 }
 bristles(mesh.material)
 mesh.material.color.set('#bcb7ad')
 const {position:p,color:c}=mesh.geometry.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)
  const salt=.91+.11*sin(x*375+y*270)+.07*cos(x*210-y*601)
  if(c)c.setXYZ(i,salt*.96,salt,salt*1.08)
  p.setY(i,y+.00057*cos(715*x)+.00031*sin(311*x))
  p.setZ(i,p.getZ(i)+.0006+.0004*cos(x*371))
 }
 if(c){mesh.material.vertexColors=true;c.needsUpdate=true}
 p.needsUpdate=true
}
function locks(m){
 const {position:p,color:c}=m.geometry.attributes
 const moustache=m.name==='Twarz_i_nakrycie_3'
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const loose=.58*sin(96*x+51*y-47*z)+.27*cos(102*z+111*y)+.15*cos(89*x-164*y)
  const fluff=smooth((y-1.6)/.064)
  if(moustache){
   const tip=smooth((1.579-y)/.020)
   p.setX(i,x*(1+.089*tip))
   p.setY(i,y+tip*(.0028*loose+.00138*sin(x*322)-.0024))
  }else{
   p.setX(i,x*(1+.028*loose))
   p.setY(i,y+.0065*fluff*loose-.006*smooth((x+.08)/.14)*fluff)
   p.setZ(i,z+.0032*fluff*loose)
  }
  if(c){
   const silver=(moustache?1.06:1.28)+.27*loose+.094*sin(x*402-y*181)
   c.setXYZ(i,c.getX(i)*silver,c.getY(i)*silver,c.getZ(i)*silver*1.016)
  }
 }
 if(c)c.needsUpdate=true
 p.needsUpdate=true
 m.geometry.computeBoundingSphere()
}
const done=new WeakSet()
export function ageEdmund(actor){
 if(done.has(actor))return
 const meshes=[]
 actor.rig.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)})
 const get=name=>meshes.find(m=>m.material.name===name)
 const skin=get('Cera')
 if(!skin)return
 for(const m of meshes){
  const name=m.material.name
  if(name==='Cera'||name==='Rysy'){
   shape(m.geometry,tissue)
   if(name==='Cera'){
    complexion(m.material)
    m.material.color.multiplyScalar(.94)
    m.material.roughness=.81
    const {position:p,color:c}=m.geometry.attributes
    if(c)for(let i=0;i<p.count;i++){
     const x=abs(p.getX(i)),y=p.getY(i)
     const hand=smooth((x-.4)/.06)
     const f=1-.11*hand+.09*hand*sin(x*242+156*y)
     const lid=.23*spot((x-.031)/.022,(y-1.635)/.006)*smooth((p.getZ(i)-.103)/.022)
     c.setXYZ(i,c.getX(i)*(f+lid),c.getY(i)*(f+lid),c.getZ(i)*(f+lid))
    }
   }
  }else if(name==='Rzęsy'){
   m.material.color.set('#76685e');m.material.opacity=.46
  }else if(name==='Zarost'||name==='Włosy')locks(m)
 }
 greyBrows(actor,skin,get('Brwi'))
 wrapScarf(actor)
 done.add(actor)
}
