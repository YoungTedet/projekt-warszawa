import * as T from 'three'
import {form,smooth,sat,color,bell} from '../D15/cloth.mjs'
import {hat} from './felt.mjs'
const {abs,min,max,sin,cos,PI}=Math,tau=2*PI

function hair(mesh){
 if(!mesh)return
 const g=mesh.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x)
  const front=smooth((z-.045)/.051),fringe=front*smooth((.092-a)/.031)
  const y0=y+.029*fringe*smooth((y-1.534)/.041)*smooth((1.684-y)/.08)
  const cap=smooth((y0-1.563)/.081),long=smooth((1.622-y0)/.35)
  const tuck=smooth((a-.055)/.059)*front*smooth((1.591-y)/.073)
  const pull=smooth((.07-z)/.08)*smooth((1.536-y)/.13)
  p.setXYZ(i,x*(1-.116*cap-.152*long)-Math.sign(x)*.008*tuck+.005*sin(y*63)*long,
   y0-.009*cap+.096*long,.04+(z-.04)*(1-.132*cap)-.082*tuck+.046*pull)
 }
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
}
function whiskers(actor,beard){
 const d=actor.detail
 // Keep the sideburn roots in place. The longest locks roll forward and
 // outward below the jaw, rounding the pointed lower edge of the base mesh.
 const full=(x,y,z)=>{
  const a=abs(x),gain=smooth((1504-y)/60),rise=smooth((1440-y)/56)
  const cheek=smooth((a-29)/34)*smooth((y-1441)/45)
  const wave=sin(x*.125+y*.107)+.52*cos(.29*x-.15*y)
  const end=rise*(10*bell(x/16)-9*smooth(a/29))+1.9*wave*gain
  const warm=smooth((y-1453)/25)*smooth((55-a)/18)
  return [x*(1+.167*gain+.185*rise)+1.4*wave*gain,
   y+end+8*cheek-5*gain*smooth(a/31),
   z+gain*(10+wave)+12*rise-10*warm]
 }
 if(beard){
  const g=beard.geometry,{position:p}=g.attributes
  const c=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const warm=smooth((y-1.453)/.025)*smooth((.055-abs(x))/.018)
   const shade=.87+.135*sin(740*x+90*y)+.094*cos(1192*x-18*y)
   const [X,Y,Z]=full(x*1000,y*1000,z*1000)
   p.setXYZ(i,X*.001,Y*.001,Z*.001)
   c.setXYZ(i,shade,shade*(1-.14*warm),shade*(1-.35*warm))
  }
  g.setAttribute('color',c);g.computeVertexNormals();g.computeBoundingSphere()
  beard.material.vertexColors=true;beard.material.color.set('#e2e0d6')
  beard.material.roughness=.91
 }
 const hair=form(actor,'G04_Wasy','Wąsy • stare złoto')
 let seed=409
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
 const arc=(s,u,v)=>{
  const w=sin(PI*u)**.38
  const x=s*(-1.5+u*42+v*(1.9+10.2*u))
  const y=1491-u*u*12+1.4*cos(9*u)-v*(17+9.2*w)+1.4*sin(23*u+3*v)
  const z=154+7.3*w+10*sin(PI*v)*(.74+.26*w)-10*u*u+1.6*sin(27*u+1.8*v)+6.6*v+.64*s
  return [x,y,z]
 }
 for(const s of [-1,1]){
  hair.panel([26,14,9,6][d],[8,5,4,3][d],(u,v)=>arc(s,u,v),
   (u,v)=>color('#99825d').lerp(color('#d1bd8e'),rand()*.83).multiplyScalar(.64+.36*sin(v*PI)**.53))
  const locks=[92,33,12,4][d]
  for(let i=0;i<locks;i++){
   const start=(i+rand())/locks,width=.013+.035*rand(),drop=1+rand()*7,turn=.082*rand()
   const shade=color('#806949').lerp(color('#e9d8b0'),rand())
   hair.panel(d?3:6,1,(u,v)=>{
    const p=arc(s,sat(start+(v-.5)*width*(1-u)+turn*u),u)
    p[1]-=drop*u**3;p[2]+=.51+1.33*sin(u*PI)
    return p
   },shade)
  }
 }
 // Scatter curved flyaways along the same surface as the G04 beard,
 // turning in under the tips. Use the existing material and draw call.
 const count=[175,46,16,6][d]
 for(let i=0;i<count;i++){
  const root=2*(i+rand())/count-1,phase=tau*rand(),width=.011+.026*rand()
  const from=i%3?.18+rand()*.51:-.08+rand()*.22
  const to=min(1.055,from+.36+rand()*.42),drift=.086*rand()-.043
  const light=color('#7d7a70').lerp(color('#d7d4be'),rand()**1.8)
  hair.panel(d?4:8,1,(t,w)=>{
   const v=from+(to-from)*t
   const u=root+drift*t+(w-.5)*width*(1-.98*t)+.019*sin(8*t+phase)
   const x=71*sin(1.52*u)*(1-.34*v*v)
   const y=1469+13*bell((abs(u)-.32)/.16)+49*abs(u)**3-91*v*(1-.38*abs(u))+2.5*v*sin(47*u)
   const z=153-83*(1-cos(u*1.6))+4*sin(26*u+3*v)*sin(PI*v)+17*sin(PI*v)-31*v**4-4*bell(u/.19)
   const p=full(x,y,z),tip=smooth((v-.7)/.34)
   const lift=2.8+1.6*sin(phase+12*t)+1.5*sin(PI*t)
   p[0]+=lift*sin(1.52*u);p[1]-=lift*tip;p[2]+=lift*cos(1.52*u)
   return p
  },light)
 }
 hair.finish({roughness:.89})
}

function weather(skin,full){
 const {position:p,color:c}=skin.geometry.attributes
 for(let i=0;c&&i<p.count;i++){
  const x=p.getX(i)*1000,a=abs(x),y=p.getY(i)*1000-1544,z=p.getZ(i)*1000
  if(a<82&&y>-116&&y<96&&z>75){
   const crease=bell((a-24+.41*(y+51))/2.7)*bell((y+54)/19)
   const frown=bell((a-3-.088*y)/1.9)*bell((y-18)/13)
   const eyelid=bell((y+12-.017*(a-29)**2)/3.3)*bell((a-30)/18)
   const cheek=bell((y+36)/13)*bell((a-41)/19)
   const fold=bell((a-34+.12*(y+78))/2.6)*bell((y+84)/18)
   const fade=smooth((z-75)/41),k=fade*(.22*crease+.29*frown+.14*eyelid+.26*fold)
   const orbit=fade*bell((a-30)/23)*bell((y+5)/16)
   c.setXYZ(i,c.getX(i)*(1-k*.87-.08*orbit),sat(c.getY(i)*(1-k-.03*cheek+.22*orbit)),sat(c.getZ(i)*(1-k-.03*cheek+.23*orbit)))
  }
 }
 if(!full)return
 const mat=skin.material,previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  previous.call(mat,shader,renderer)
  shader.vertexShader='varying vec3 rochPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nrochPoint=position;')
  shader.fragmentShader='varying vec3 rochPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  {
   vec3 mm=rochPoint*1000.;
   float x=mm.x,y=mm.y-1544.,a=abs(x);
   float vis=smoothstep(78.,123.,mm.z)*smoothstep(-117.,-84.,y)*(1.-smoothstep(65.,88.,y));
   float r=sin(x*.39+y*.12)*.43+sin(x*.82)*.23;
   float fore=y-.0031*x*x+1.54*sin(.123*x)+r;
   float lines=0.;
   for(int i=0;i<4;i++){
    float F=fore-27.-float(i)*7.+.62*cos(x*.21+float(i));
    lines+=(.32*exp(-F*F)-.096*exp(-(F-1.33)*(F-1.33)))*exp(-x*x/1880.);
   }
   float b=a-47.,t=y+.45*r;
   for(int i=0;i<4;i++){
    float F=t-.8+float(i)*2.8+(.3*float(i)-.32)*b;
    lines+=.26*exp(-F*F*1.54-(b-5.)*(b-5.)*.015);
   }
   float eye=a-30.,low=t+16.-.018*eye*eye;
   vec2 oct=vec2(eye/24.,(y+5.)/16.);
   float socket=vis*exp(-dot(oct,oct));
   vec3 neutral=dot(diffuseColor.rgb,vec3(.39,.5,.11))*vec3(1.56,.86,.61);
   diffuseColor.rgb=mix(diffuseColor.rgb,neutral,.68*socket)+vec3(.023,.026,.015)*socket;
   lines+=(.23*exp(-low*low*.57)+.15*exp(-(low+4.)*(low+4.)))*exp(-eye*eye*.004);
   float frown=a-3.1-.12*y+.62*sin(y*.25);
   lines+=.32*exp(-frown*frown*.67-(y-18.)*(y-18.)*.004);
   float cheek=a-23.+.37*(y+46.)+.001*(y+42.)*(y+42.)+r;
   lines+=.33*exp(-cheek*cheek*.57-(y+53.)*(y+53.)*.0025);
   float spots=smoothstep(.71,.96,sin(x*.227+y*.34)*sin(y*.57-x*.21))*.13;
   float hand=smoothstep(380.,450.,a);
   diffuseColor.rgb*=1.-lines*vis-spots*(vis*.63+hand);
  }`)
 }
 mat.customProgramCacheKey=()=>key+'-roch-03'
 mat.needsUpdate=true
}

export function portrait(actor){
 let skin,beard
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material
  if(mat.name==='Cera')skin=m
  if(mat.name==='Zarost')beard=m
  if(mat.name==='Brwi')mat.color.set('#71695d')
  if(mat.name==='Cera'||mat.name==='Rysy'||mat.name==='Skóra • szyja')mat.color.multiply(new T.Color(.84,.966,1.017))
  if(mat.name==='Rysy')weather(m,false)
  if(mat.name==='Rzęsy'){
   mat.opacity=.46;mat.transparent=true;mat.depthWrite=false;m.castShadow=false
  }
 })
 weather(skin,!actor.detail)
 whiskers(actor,beard)
 hair(actor.rig.getObjectByName('Hair_shag'))
 hat(actor)
}
