import {shape} from '../../sculpt.mjs'
const {abs,min,max}=Math,sq=x=>x*x,bell=x=>Math.exp(-x*x)
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
// Soft, deep lines at the mouth, brows, throat and upper eyelid.
// Offsets also carry the existing shape keys through their local gradient.
function matureFace(x,y,z,p){
 p.set(x,y,z)
 if(y<1.298||y>1.541||z<.061)return p
 const a=abs(x)*1000,b=(y-1.453)*1000
 const f=(r,h)=>bell(r)*bell(h)
 const w=smooth((z-.071)/.06)*smooth((y-1.298)/.045)
 const hood=f((a-29)/17,(b-10)/5)
 const bag=f((a-31)/16,(b+15-.013*sq(a-30))/5)
 const jowl=f((a-42)/17,(b+78)/21)
 const fold=f((a-24+.28*(b+48))/5,(b+53)/21)
 const cheek=f((a-43)/20,(b+35)/17)
 const chin=f(a/26,(b+93)/16)
 p.x+=Math.sign(x)*w*smooth(a/10)*(.0038*jowl+.0044*cheek)
 const smile=f((a-29)/13,(b+64)/22)
 p.y-=w*(.0058*jowl+.0013*hood+.0007*bag-.0022*cheek+.003*chin-.0094*smile)
 p.z+=w*(.0017*hood+.0016*bag-.0019*fold+.005*cheek+.0031*jowl+.0037*chin)
 return p
}
function patina(mat){
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  prev.call(mat,shader,renderer)
  shader.vertexShader='varying vec3 h08Rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nh08Rest=position;')
  shader.fragmentShader='varying vec3 h08Rest;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  {
   vec2 xy=1000.*(h08Rest.xy-vec2(0.,1.453));
   float x=abs(xy.x), y=xy.y, side=sign(xy.x);
   float mask=(1.-smoothstep(60.,80.,x))*smoothstep(-176.,-128.,y)*(1.-smoothstep(51.,76.,y))*smoothstep(.059,.134,h08Rest.z+.028*(1.-smoothstep(-115.,-87.,y)));
   if(mask>.003){
    float grain=cos(.26*y-.45*xy.x)+.48*cos(.62*y+.74*xy.x);
    float wr=0.;
    float d=y-.003*x*x+.72*sin(.13*xy.x)+.32*grain;
    for(int i=0;i<5;i++){
     float j=float(i);
     float line=d-23.-j*6.28+.47*cos(.17*x+1.3*j);
     wr+=.245*exp(-line*line*.64-x*x*.00059);
    }
    float furrow=x-3.6-.19*(y-8.)+.22*grain;
    wr+=.16*exp(-furrow*furrow*.66-(y-16.)*(y-16.)*.017);
    float smile=x-24.+.28*(y+51.)+.004*(y+51.)*(y+51.)+.36*grain;
    wr+=.215*exp(-smile*smile*.44-(y+52.)*(y+52.)*.003);
    float crease=x-30.+.31*(y+78.)+.41*grain;
    wr+=.126*exp(-crease*crease*.48-(y+79.)*(y+79.)*.009);
    float e=x-31.,bag=y+16.8-.017*e*e+.27*grain+.62*side;
    wr+=exp(-e*e*.0037)*(.22*exp(-.51*bag*bag)+.15*exp(-(bag+4.)*(bag+4.)));
    for(int i=0;i<4;i++){
     float edge=x-41.,r=y+1.4-(.37-.39*float(i))*edge+.26*grain;
     wr+=.23*exp(-r*r-(edge-10.)*(edge-10.)*.011);
    }
    float throat=y+136.-.004*x*x+1.2*sin(xy.x*.091)+.5*grain;
    wr+=exp(-x*x*.0008)*(.26*exp(-.24*throat*throat)+.28*exp(-.19*(throat+12.)*(throat+12.)));
    wr+=.093*cos(1.23*x+.28*y)*exp(-(y+54.)*(y+54.)*.065-x*x*.0013);
    float spots=.46*cos(.65*xy.x+.36*y)+.35*sin(.54*y-.32*xy.x)+.2*cos(y*.30+.12*xy.x);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.01,1.065,1.088)*(1.-wr+.024*grain)-smoothstep(.73,.98,spots)*vec3(.066,.09,.11),mask);
    float socket=exp(-e*e*.00236-y*y*.00291);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.47,.33),.33*socket*mask);
   }
  }`)
 }
 mat.customProgramCacheKey=()=>key+'-janina-84'
 mat.needsUpdate=true
}

export function age(actor,m){
 const mat=m.material
 if(!['Cera','Brwi','Rzęsy','Rysy','Usta'].includes(mat.name))return
 const stats=shape(m.geometry,matureFace)
 actor.diagnostics.minDet=min(actor.diagnostics.minDet,stats.minDet)
 actor.diagnostics.maxMove=max(actor.diagnostics.maxMove,stats.maxMove)
 if(mat.name==='Brwi'||mat.name==='Rzęsy'){
  mat.color.set(mat.name==='Brwi'?'#8a6e57':'#866f64')
  mat.transparent=true;mat.depthWrite=false;mat.opacity=mat.name==='Brwi'?.39:.27
 }
 if(mat.name==='Cera'||mat.name==='Rysy'){
  const {position:p,color:c}=m.geometry.attributes
  const lift=m.geometry.morphAttributes.position[m.morphTargetDictionary.mouthSmile]
  for(let i=0;i<p.count;i++){
   const a=abs(p.getX(i))*1000,b=(p.getY(i)-1.453)*1000,z=p.getZ(i)
   if(a>75||z<.089||b>52||b< -95)continue
   const near=smooth((z-.089)/.049)
   const cheek=near*bell((a-38)/19)*bell((b+25)/16)*smooth((-b-3)/10)
   const eye=near*bell((a-31)/19)*bell((b+5)/21)
   // The cheek pad rises toward the lower lid only during a smile.
   const k=cheek*(p.getX(i)>0?.009:.010)
   lift.setY(i,lift.getY(i)+k)
   lift.setZ(i,lift.getZ(i)+k*.65)
   if(c)c.setXYZ(i,min(1,c.getX(i)*(1+.12*eye)),min(1,c.getY(i)*(1+.41*eye+.08*cheek)),min(1,c.getZ(i)*(1+.47*eye+.10*cheek)))
  }
 }
 if(mat.name==='Cera'&&actor.detail<2)patina(mat)
}

export function smile(actor){
 const seen=new Set(),faces=[]
 actor.rig.traverse(m=>{
  const d=m.morphTargetDictionary,w=m.morphTargetInfluences
  if(d?.mouthSmile===undefined||d.eyeBlinkLeft===undefined||seen.has(w))return
  seen.add(w);faces.push({d,w})
 })
 actor.attachments.add({reset(){},update(){
  for(const {d,w} of faces){
   const ease=smooth((w[d.mouthSmile]-.03)/.32)
   for(const side of ['Left','Right']){
    const blink=d['eyeBlink'+side],squint=d['eyeSquint'+side]
    const lift=ease*(1-w[blink])*(side==='Left'?.97:1.04)
    w[squint]+=(1-w[squint])*.43*lift
    w[blink]+=.082*lift
   }
  }
 }})
}
