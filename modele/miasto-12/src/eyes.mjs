import * as T from 'three'

const {sin,cos,hypot,atan2,exp}=Math
const smooth=x=>(x=Math.max(0,Math.min(x,1)),x*x*(3-2*x))
const cache=new Map()

// Both atlas islands run in the same direction. Put them into one shared
// corneal chart. No lighting or window reflections are painted on the pupil.
function pigment(hex,pupil){
 const n=256,data=new Uint8ClampedArray(n*n*4)
 const tint=new T.Color(hex).convertLinearToSRGB().toArray()
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5-n/2)/48,y=(j+.5-n/2)/48
  const r=hypot(x,y),a=atan2(y,x)
  const wave=sin(a*17+.87*sin(9*a)+r*8)
  const fibre=.47*sin(a*79+2*wave-3*r)+.34*sin(a*123+wave+4*r)+.19*cos(a*49+r*11)
  const border=pupil+.131+.032*wave+.013*fibre
  const ring=exp(-(((r-border)/.082)**2))
  const opening=smooth((r-pupil+.026)*19)
  const outside=smooth((r-.943-.008*fibre)*8.5)
  const edge=smooth((r-.777-.012*wave)*5)
  const contrast=.78+.15*y+.11*fibre+.047*wave+.063*ring
  const pigment=contrast*(1-.54*edge)
  const warmth=(.087+.021*fibre)*ring
  const corners=smooth((r-1.08)*.86)
  const shade=.655-.132*corners-.095*smooth(.37-y)
  const k=4*(i+j*n)
  for(let c=0;c<3;c++){
   const iris=tint[c]*pigment+warmth*(1-c*.46)
   const inner=(.032+.007*c)*(1-opening)+iris*opening
   const sclera=shade+[.027+.047*corners,-.013*corners,-.015-.027*corners][c]
   data[k+c]=255*(inner*(1-outside)+sclera*outside)
  }
  data[k+3]=255
 }
 const tex=new T.DataTexture(new Uint8Array(data.buffer),n,n)
 tex.name='Tęczówka';tex.colorSpace=T.SRGBColorSpace
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

export function fitEyes(mesh,r){
 const mat=mesh.material,g=mesh.geometry
 const {position,uv,normal}=g.attributes
 const key=r.iris+'/'+r.pupil
 let entry=cache.get(key)
 if(!entry){entry={map:pigment(r.iris,.423+.133*r.pupil),users:0};cache.set(key,entry)}
 entry.users++
 mat.addEventListener('dispose',()=>{
  if(!--entry.users){entry.map.dispose();cache.delete(key)}
 })
 mat.map=entry.map;mat.color.setRGB(1,1,1)
 mat.vertexColors=false;mat.normalMap=null
 mat.roughness=.185;mat.metalness=0;mat.envMapIntensity=.28
 const radius=.107*(1+.19*r.irisSize)
 const texcoords=new T.Float32BufferAttribute(new Float32Array(uv.count*2),2)
 const convex=new T.Vector3(),out=new T.Vector3()
 for(let i=0;i<uv.count;i++){
  const left=position.getX(i)>0
  const x=uv.getX(i)-(left?.293:.707),y=uv.getY(i)-(left?.702:.298)
  const d=hypot(x,y)
  texcoords.setXY(i,.5+x*.1875/radius,.5+y*.192/radius)
  // The source has a concave iris bed. Shade it with the outer tear film
  // normal, smoothly blending back into the globe outside the limbus.
  // Leave the lid contact surface and closed blink untouched.
  if(d<.207){
   convex.set(6.6*x,-6.45*y,Math.sqrt(Math.max(.04,1-42*d*d))).normalize()
   out.fromBufferAttribute(normal,i).lerp(convex,1-smooth((d-.109)/.098)).normalize()
   normal.setXYZ(i,out.x,out.y,out.z)
  }
 }
 g.setAttribute('uv',texcoords)
 return lidShadow(mat,radius)
}

// Express the pupil's displacement in limbal radii. The shadow is attached
// to the lids, not the iris. The two eyes blink independently during a wink.
// Standard GLB viewers keep the atlas, gloss and corneal normals.
function lidShadow(mat,radius){
 const offset=new T.Vector4(0,0,radius/(.107*.1875),0)
 const aperture=new T.Vector4(-.72,.79,-.72,.79)
 mat.customProgramCacheKey=()=>'eyelid-shadow-v1'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.gazeOffset={value:offset}
  shader.uniforms.lidEdges={value:aperture}
  shader.vertexShader='varying float eyeSide;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n eyeSide=step(0.,position.x);')
  const token='#include <map_fragment>'
  shader.fragmentShader='varying float eyeSide; uniform vec4 lidEdges; uniform vec4 gazeOffset;\n'+
   shader.fragmentShader.replace(token,token+`
   {
    vec2 p = (vMapUv - 0.5) * gazeOffset.z + gazeOffset.xy;
    vec2 lids = mix(lidEdges.xy,lidEdges.zw,eyeSide);
    float upper = p.y - lids.x - .141*p.x*p.x;
    float lower = lids.y - p.y - .108*p.x*p.x;
    float shadow = (.36+.64*smoothstep(-.07,.93,upper))*(.62+.38*smoothstep(-.08,.41,lower));
    float corner = smoothstep(1.11,2.24,abs(p.x));
    diffuseColor.rgb *= shadow * mix(vec3(1.), vec3(.84,.59,.56), corner);
   }`)
 }
 return (yaw,pitch,factors)=>{
  offset.x=.036*yaw
  offset.y=.036*pitch
  for(const sd of ['Left','Right']){
   const blink=factors['eyeBlink'+sd],wide=factors['eyeWide'+sd],squint=factors['eyeSquint'+sd]
   const top=-.776+1.25*blink-.39*wide+.21*squint
   const bottom=.83-.28*blink+.16*wide-.46*squint
   if(sd==='Left'){aperture.z=top;aperture.w=bottom}
   else{aperture.x=top;aperture.y=bottom}
  }
 }
}
