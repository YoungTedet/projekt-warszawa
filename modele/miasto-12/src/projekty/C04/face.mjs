import * as T from 'three'
import {smooth,bell,sat} from '../D15/cloth.mjs'
const {abs}=Math

// Warm shadows without a red ring around the eyelids. Anchor the mask to
// the unposed face so it follows the original blink, gaze and cheek motion.
function complexion(mat){
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  previous.call(mat,shader,renderer)
  shader.vertexShader='varying vec3 tomaszFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ntomaszFace=position;')
  shader.fragmentShader='varying vec3 tomaszFace;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  vec3 skinTint=diffuseColor.rgb;
  #include <color_fragment>
  {
   vec3 q=tomaszFace*1000.;
   float x=abs(q.x),y=q.y-1600.;
   float mask=smoothstep(80.,128.,q.z);
   vec2 eye=vec2((x-30.)/24.,(y+3.)/15.);
   float orbit=exp(-dot(eye,eye))*mask;
   float lum=dot(diffuseColor.rgb,vec3(.35,.52,.13));
   vec3 taupe=lum*vec3(1.46,.86,.62);
   diffuseColor.rgb=mix(diffuseColor.rgb,taupe,.77*orbit)+vec3(.047,.036,.023)*orbit;
   float bag=exp(-pow(abs(y+9.)/8.,2.))*orbit;
   diffuseColor.rgb+=vec3(.062,.025,.009)*bag;
   vec2 cheek=vec2((x-41.)/23.,(y+24.)/17.);
   float soft=mask*exp(-dot(cheek,cheek));
   diffuseColor.rgb=mix(diffuseColor.rgb,taupe,.29*soft);
   // Replace sparse vertex speckles with a continuous falloff and a
   // fine grain in skin coordinates. Keep the lip contours untouched.
   float side=smoothstep(22.,43.,x)*(1.-smoothstep(-86.,-58.,y-.51*(x-26.)));
   float chin=1.-smoothstep(-96.,-81.,y);
   float jaw=max(chin,side)*smoothstep(-122.,-98.,y)*smoothstep(54.,114.,q.z);
   float whisker=sin(5.2*q.x+8.8*y)*sin(9.73*q.z+q.x*3.1);
   diffuseColor.rgb=mix(diffuseColor.rgb,skinTint*(vec3(.715,.758,.797)+.038*whisker),.76*jaw);
  }`)
 }
 mat.customProgramCacheKey=()=>key+'-tomasz-02'
 mat.needsUpdate=true
}
export function face(actor){
 const channels=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const d=m.morphTargetDictionary,w=m.morphTargetInfluences
  if(d?.mouthSmile!==undefined&&d.jawOpen!==undefined&&!channels.some(c=>c.w===w))channels.push({d,w})
  const mat=m.material,g=m.geometry
  const {position:p,color:c}=g.attributes
  if(mat.name==='Zęby'){
   mat.color.set('#c9b9a2');mat.roughness=.43
   for(let i=0;i<p.count;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
    const front=smooth((z-122)/24)*smooth((y-1514)/10)
    p.setY(i,(y+front*(.44-1.6*bell(x/13)))*.001)
    p.setZ(i,(z-1.37*front)*.001)
   }
  }
  if(mat.name==='Rzęsy'){
   mat.opacity=.33;mat.transparent=true;mat.depthWrite=false;m.castShadow=false
  }
  if(mat.name!=='Cera'&&mat.name!=='Rysy'&&mat.name!=='Usta')return
  const skin=mat.name==='Cera'
  if(skin){
   if(!actor.detail)complexion(mat)
   mat.color.multiply(new T.Color(.91,.967,.99))
  }
  const smile=g.morphAttributes.position[d.mouthSmile]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)*1000,a=abs(x),y=p.getY(i)*1000-1600,z=p.getZ(i)*1000
   if(a>83||z<78||y< -115||y>52)continue
   const vis=smooth((z-85)/44)
   if(c&&skin){
    const orbit=vis*bell((a-30)/22)*bell((y+3)/16)
    c.setXYZ(i,c.getX(i)*(1-.062*orbit),sat(c.getY(i)*(1+.14*orbit)),sat(c.getZ(i)*(1+.16*orbit)))
   }
   const lip=bell((y+70)/14)*smooth((z-108)/32)
   const pad=bell((a-41)/19)*bell((y+27)/18)
   const nose=bell(a/16)*bell((y+42)/16)
   p.setZ(i,(z+vis*(.73*pad-1.54*nose)+1.4*lip*bell((y+77)/5.8))*.001)
   const corner=vis*bell((a-29)/13)*bell((y+69)/12)
   smile.setY(i,smile.getY(i)*(1-.2*lip)+vis*pad*.0031+corner*(x>0?.00268:.0017))
   smile.setX(i,smile.getX(i)*(1-.35*lip))
   smile.setZ(i,smile.getZ(i)+.0023*vis*pad-.00135*corner)
  }
 })
 // Keep an easy smile distinct from a laugh. Preserve the large opening
 // of the jaw for laughter, speech and surprise, and leave blinks alone.
 return {reset(){},update(){
  for(const {d,w} of channels){
   const smile=smooth((w[d.mouthSmile]-.17)/.52)
   const soft=smile*(1-smooth((w[d.jawOpen]-.227)/.25))
   const grin=smooth((w[d.mouthSmile]-.50)/.39)
   const ease=soft*(1-grin)
   w[d.jawOpen]=Math.max(.143*grin,w[d.jawOpen]*(1-.86*ease))
   w[d.mouthUpperUp]=Math.max(.162*grin,w[d.mouthUpperUp]*(1-.55*ease))
   w[d.mouthStretch]=Math.max(.06*grin,w[d.mouthStretch])
   for(const side of ['Left','Right']){
    const cheek=d['eyeSquint'+side],open=d['eyeWide'+side],blink=d['eyeBlink'+side]
    w[cheek]=sat(w[cheek]*(1-.31*soft)+.107*soft*(1-w[blink]))
    w[open]*=1-.63*soft
   }
  }
 }}
}
