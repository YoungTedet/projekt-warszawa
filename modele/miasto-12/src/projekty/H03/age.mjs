import {DataTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {shape} from '../../sculpt.mjs'

const {sin,cos,min,max,exp,abs,sign}=Math
const fall=(x,y)=>exp(-x*x-y*y)
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const crease=(v,w)=>exp(-v*v/(w*w))-.40*exp(-((v/w-1.6)**2)/1.44)

// The existing blend shapes carry these small resting offsets. Keep the
// upper lash line, lid margin and lip contact points together as they move.
function tissue(x,y,z,out){
 out.set(x,y,z)
 if(y<1.294||y>1.56||z<.044||abs(x)>.093)return out
 const side=sign(x),a=1000*abs(x),b=1000*(y-1.485)
 const face=smooth((z-.061)/.058)*smooth((1.56-y)/.032)*smooth((y-1.335)/.033)
 const pouch=fall((a-30)/17,(b+14-.014*(a-30)**2)/6)*smooth((-b-6)/6)
 const hollow=fall((a-28)/15,(b+21-.022*(a-31)**2)/3.3)
 const hood=fall((a-34)/17,(b-10)/5)*smooth((b-4)/5)
 const cheek=fall((a-46)/17,(b+44)/16)
 const jowl=fall((a-45)/17,(b+81)/20)
 const fold=fall((a-23+.36*(b+49))/4.6,(b+56)/20)
 const sag=fall((a-26)/22,(b+87)/19)
 const throat=fall((a-21)/12,(b+138)/32)*smooth((z-.049)/.044)
 out.x+=side*face*(.0047*jowl-.0023*cheek+.0017*sag)*smooth(a/8)
 out.y+=face*(-.007*jowl-.002*hood-.0015*pouch-.004*cheek-.0027*sag)-.0018*throat
 out.z+=face*(.0028*pouch-.0016*hollow+.0019*hood-.0033*cheek-.0027*fold+.0029*sag+.0017*jowl)+.002*throat
 return out
}

let patina
const W=336,H=544
function complexion(){
 if(patina)return patina
 const bytes=new Uint8ClampedArray(W*H*4)
 let seed=63807
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=4*(i+j*W),x=.5*(i-W*.5),y=.5*j-190
  const side=sign(x),a=abs(x),e=a-30,grain=sin(.63*x+.26*y)+.55*cos(y*.36-x*.32)
  let relief=0
  if(y>6){
   const b=y-.0035*a*a+1.6*cos(.121*x)+.35*grain+.72*side
   for(const [h,w,r] of [[25,1.3,.28],[32,1.15,.42],[39,1.25,.34],[45,.88,.31],[52,1.23,.26]])
    relief+=r*crease(b-h+.86*cos(.173*x+h*.74),w)*fall(x/41,0)
   relief+=.4*crease(a-3.71-.24*(y-9)+.38*grain,1.09)*fall((y-16)/8,0)
   relief+=.22*crease(a-7.9-.18*(y-9),.84)*fall((y-17)/7,0)
  }
  if(y>-38&&y<20){
   const bag=y+17.6-.015*e*e+.064*e+.26*grain-.31*side
   relief+=.31*crease(bag-1,1.25)*fall(e/15,0)+.20*crease(bag+4,1.04)*fall((e-6)/13,0)
   relief+=.25*crease(bag-5.3,.83)*fall(e/15,0)
   const edge=a-44
   for(const angle of [-.79,-.56,-.27,.09,.38]){
    relief+=.29*crease(y+2.7-angle*(edge+6)+.28*grain,.78)*fall((edge-10)/9,0)
   }
  }
  if(y< -26){
   const smile=a-24+.38*(y+50)+.0038*(y+50)**2+.36*grain
   relief+=.47*crease(smile,1.56)*fall((y+54)/17,0)
   relief+=.21*crease(smile-4.3,.97)*fall((y+60)/15,0)
   relief+=.39*crease(a-31+.315*(y+80)+.31*grain,1.29)*fall((y+81)/13,0)
   relief+=.27*crease(y+81-.006*a*a+.2*grain,1.28)*fall(x/18,0)
   relief+=.22*crease(y+97-.004*a*a+.32*grain,1.38)*fall(x/25,0)
   relief+=.14*cos(1.48*x+.16*y+.4*grain)*fall((a-11)/13,(y+57)/4)
   const throat=y+136-.004*x*x+2.2*sin(x*.085)+.41*grain
   relief+=.22*crease(throat,2.1)*fall(x/38,0)+.24*crease(throat+11-.05*x+1.06*cos(x*.11),1.85)*fall((x-6)/55,0)
   relief+=.16*crease(throat+21+.04*x-.83*sin(x*.21),1.32)*fall((x+14)/32,0)
   relief+=.18*crease(a-14+.12*(y+141)+.33*grain,1.7)*fall((y+141)/25,0)
  }
  const warmth=fall((a-43)/19,(y+30)/19)+.8*fall(a/12,(y+37)/8)
  const orbital=fall(e/21,(y+14)/11)
  const liver=sin(.158*x+.09*y)*cos(y*.258-x*.07)+.57*sin(.44*y+.18*x)
  const v=1-relief+.092*(random()-.5)+.028*grain+.033*liver+.106*orbital
  bytes[k]=v*174;bytes[k+1]=v*(173-6*warmth+29*orbital)
  bytes[k+2]=v*(172-7*warmth+32*orbital);bytes[k+3]=255
 }
 for(let q=0;q<263;q++){
  const x=random()*W,y=random()*H,r=.9+random()**3*5
  const strength=.075+.22*random()
  if(abs(x-W*.5)<53&&y>216&&y<395)continue
  for(let j=max(0,Math.floor(y-2*r));j<min(H,y+2*r);j++)for(let i=max(0,Math.floor(x-2*r));i<min(W,x+2*r);i++){
   const k=4*(i+j*W),d=strength*fall((x-i)/r,(y-j)/r)*(.82+.26*random())
   bytes[k]*=1-.7*d;bytes[k+1]*=1-d;bytes[k+2]*=1-1.18*d
  }
 }
 return patina=new Uint8Array(bytes.buffer)
}
function skin(mat){
 const map=new DataTexture(complexion(),W,H)
 map.name='Halina • bruzdy mimiczne, cera i szyja'
 map.generateMipmaps=true;map.anisotropy=4;map.magFilter=LinearFilter
 map.minFilter=LinearMipmapLinearFilter;map.needsUpdate=true
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  previous.call(mat,shader,renderer)
  shader.uniforms.halinaAge={value:map}
  shader.vertexShader='varying vec3 halinaBind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nhalinaBind=position;')
  shader.fragmentShader='varying vec3 halinaBind; uniform sampler2D halinaAge;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   {
    vec3 p=halinaBind;
    vec2 hUV=vec2(.5+p.x/.168,(p.y-1.295)/.272);
    float mask=(1.-smoothstep(.068,.083,abs(p.x)))*smoothstep(1.295,1.331,p.y)*(1.-smoothstep(1.55,1.565,p.y));
    mask*=smoothstep(.043,.112,p.z+.022*(1.-smoothstep(1.361,1.395,p.y)));
    vec3 wear=texture2D(halinaAge,clamp(hUV,vec2(.001),vec2(.999))).rgb*1.48;
    diffuseColor.rgb*=mix(vec3(1.),wear,mask);
   }`)
 }
 mat.customProgramCacheKey=()=>key+'-halina-age1'
 mat.addEventListener('dispose',()=>map.dispose());mat.needsUpdate=true
}
export function mature(actor){
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material
  if(['Cera','Rysy','Brwi','Rzęsy','Usta'].includes(mat.name)){
   const result=shape(m.geometry,tissue)
   actor.diagnostics.minDet=min(actor.diagnostics.minDet,result.minDet)
   actor.diagnostics.maxMove=max(actor.diagnostics.maxMove,result.maxMove)
  }
  if(mat.name==='Cera'&&actor.detail<=1)skin(mat)
  if(mat.name==='Brwi'){
   mat.opacity=.76;mat.transparent=true;mat.color.set('#8b816d')
  }
 })
}
