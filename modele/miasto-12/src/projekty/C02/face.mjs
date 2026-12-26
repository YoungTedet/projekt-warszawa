import {smile} from '../../smile.mjs'
import {shape} from '../../sculpt.mjs'
import * as T from 'three'
import {form,color,smooth,bell,sat} from '../D15/cloth.mjs'
const {abs}=Math

// Warm shadows without a red ring around the eyelids. Anchor the mask to
// the unposed face so it follows the original blink, gaze and cheek motion.
function complexion(mat){
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  previous.call(mat,shader,renderer)
  shader.vertexShader='varying vec3 dominikFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ndominikFace=position;')
  shader.fragmentShader='varying vec3 dominikFace;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  vec3 skinTint=diffuseColor.rgb;
  #include <color_fragment>
  {
   vec3 q=dominikFace*1000.;
   float x=abs(q.x),y=q.y-1682.;
   float mask=smoothstep(80.,128.,q.z);
   vec2 eye=vec2((x-30.)/24.,(y+3.)/15.);
   float orbit=exp(-dot(eye,eye))*mask;
   float lum=dot(diffuseColor.rgb,vec3(.35,.52,.13));
   vec3 taupe=lum*vec3(1.46,.86,.62);
   diffuseColor.rgb=mix(diffuseColor.rgb,taupe,.77*orbit)+vec3(.008,.003,.001)*orbit;
   float bag=exp(-pow(abs(y+9.)/8.,2.))*orbit;
   diffuseColor.rgb+=vec3(.016,.006,.003)*bag;
   vec2 cheek=vec2((x-41.)/23.,(y+24.)/17.);
   float soft=mask*exp(-dot(cheek,cheek));
   diffuseColor.rgb=mix(diffuseColor.rgb,taupe,.29*soft);
   // Replace sparse vertex speckles with a continuous falloff and a
   // fine grain in skin coordinates. Keep the lip contours untouched.
   float side=smoothstep(19.,48.,x)*(1.-smoothstep(-76.,-45.,y-.57*(x-26.)));
   float chin=1.-smoothstep(-96.,-81.,y);
   float jaw=max(chin,side)*smoothstep(-122.,-98.,y)*smoothstep(52.,102.,q.z);
   float whisker=sin(1.39*q.x+1.58*y)*sin(1.32*q.z+q.x*1.93);
   diffuseColor.rgb=mix(diffuseColor.rgb,skinTint*(vec3(.85,.89,.933)+.003*whisker),.82*jaw);
  }`)
 }
 mat.customProgramCacheKey=()=>key+'-dominik-04'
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
   // The dental arch follows the same blend shapes as the upper lip.
   smile(m,new T.Vector3(0,1.681,.128),actor.detail)
   m.material.color.set('#c8b095')
   const arch=m.geometry.attributes
   for(let i=0;i<arch.position.count;i++){
    const x=arch.position.getX(i)*1000
    const enamel=arch.color.getY(i)>.1
    if(!enamel)continue
    const line=(.5+.5*Math.cos(Math.PI*2*x/8.4))**3
    const shade=(1-.21*line)*(1-.19*smooth((abs(x)-12)/17))
    arch.color.setXYZ(i,shade*arch.color.getX(i),shade*arch.color.getY(i),shade*arch.color.getZ(i))
    arch.position.setY(i,arch.position.getY(i)+.00085*line)
   }
   return
  }
  if(mat.name==='Brwi'&&c){
   for(let i=0;i<c.count;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000
    const stroke=.92+.17*Math.sin(2.2*x-.77*y)+.26*smooth((abs(x)-32)/19)
    c.setXYZ(i,sat(stroke*c.getX(i)),sat(stroke*c.getY(i)),sat(stroke*c.getZ(i)))
   }
  }
  if(mat.name==='Rzęsy'){
   mat.opacity=.33;mat.transparent=true;mat.depthWrite=false;m.castShadow=false
  }
  if(mat.name!=='Cera'&&mat.name!=='Rysy'&&mat.name!=='Usta')return
  const skin=mat.name==='Cera'
  // Define the angle of the jaw and reduce projection beneath the lip.
  shape(g,(x,y,z,q)=>{
   const a=abs(x)*1000,h=y*1000-1682
   q.set(x,y,z)
   if(h < -132 || h>8 || a>95 || z<.012)return q
   const jaw=bell((h+84)/23)*smooth((a-21)/26)*smooth((z-.012)/.035)
   const cheek=bell((h+24)/17)*bell((a-47)/17)*smooth((z-.06)/.05)
   const chin=bell((h+107)/13)*bell(a/29)*smooth((z-.085)/.05)
   const lip=bell((h+71)/13)*bell(a/29)*smooth((z-.144)/.014)
   q.x+=Math.sign(x)*(.0021*jaw+.0015*cheek)
   q.z+=.0023*cheek+.0027*chin-.0042*lip
   q.y+=.0021*cheek+.0005*chin+.0034*bell(a/18)*bell((h+42)/18)*smooth((z-.13)/.029)
   return q
  })
  if(skin){
   if(!actor.detail)complexion(mat)
   mat.color.multiply(new T.Color(1,1.01,1.035))
  }
  const grin=g.morphAttributes.position[d.mouthSmile]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)*1000,a=abs(x),y=p.getY(i)*1000-1682,z=p.getZ(i)*1000
   if(a>83||z<78||y< -115||y>52)continue
   const vis=smooth((z-85)/44)
   if(c&&skin){
    const orbit=vis*bell((a-30)/22)*bell((y+3)/16)
    c.setXYZ(i,c.getX(i)*(1-.062*orbit),sat(c.getY(i)*(1+.14*orbit)),sat(c.getZ(i)*(1+.16*orbit)))
   }
   const lip=bell((y+77)/14)*smooth((z-108)/32)
   const pad=bell((a-41)/19)*bell((y+27)/18)
   const nose=bell(a/16)*bell((y+42)/16)
   p.setZ(i,(z+vis*(.73*pad-1.12*nose)+-.45*lip*bell((y+77)/5.8))*.001)
   const corner=vis*bell((a-30)/14)*bell((y+75)/13)
   grin.setY(i,grin.getY(i)*(1-.17*lip)+vis*pad*.0068+corner*(x>0?.0021:.0032)+.0067*vis*bell(a/19)*bell((y+70)/7))
   grin.setX(i,grin.getX(i)*(1+.072*lip))
   grin.setZ(i,grin.getZ(i)+.0023*vis*pad-.00122*corner)
  }
 })

 const skin=actor.rig.getObjectByName('C02_•_Dominik_1')
 const whiskers=moustache(actor,skin)
 const curls=actor.rig.getObjectByName('Hair_curls'),hair=curls.geometry.attributes.position
 if(actor.detail<2)for(let i=0;i<hair.count;i++){
  const x=hair.getX(i),y=hair.getY(i),z=hair.getZ(i)
  const front=smooth((z-.045)/.091),height=smooth((y-1.72)/.115)
  const crown=-.014*height+.006*height*Math.sin(52*x+11*z)
  const lean=smooth((abs(x)-.038)/.079)
  const fringe=front*smooth((1.785-y)/.072)*smooth((y-1.685)/.047)
  const X=x*(1-.174*lean)-.008*height,Y=y-1.685+crown-.006*lean-.013*fringe,Z=(z-.044)*(.786+.229*front)
  const r=Math.hypot(X/.086,Y/.131,Z/.119)
  const dense=smooth((Y+.03)/.054)*(.91+.034*height)
  const k=1+(.993-r)*dense/Math.max(.35,r)
  hair.setXYZ(i,X*k-.004*height,1.685+Y*k,.044+Z*k)
 }
 if(actor.detail<2){curls.geometry.computeVertexNormals();curls.geometry.computeBoundingSphere()}
 curls.material.roughness=.83
 wisps(actor,curls)
 actor.attachments.add({reset(){whiskers.morphTargetInfluences.fill(0)},update(){
  for(const {d,w} of channels){
   const joy=smooth((w[d.mouthSmile]-.18)/.35)
   const soft=joy*(1-smooth((w[d.jawOpen]-.21)/.25))
   w[d.jawOpen]=Math.min(1,w[d.jawOpen]+soft*.087*(1-smooth((w[d.jawOpen]-.071)/.156)))
   w[d.mouthUpperUp]=Math.min(1,w[d.mouthUpperUp]+soft*.319)
   for(const side of ['Left','Right'])w[d['eyeSquint'+side]]=Math.min(1,w[d['eyeSquint'+side]]+(side==='Left'?.104:.161)*joy)
  }
  for(const [name,index] of Object.entries(whiskers.morphTargetDictionary)){
   whiskers.morphTargetInfluences[index]=skin.morphTargetInfluences[skin.morphTargetDictionary[name]]
  }
 }})
}

// Locks contour the hairline, following a shallow arc over the temples.
// Keep the broad locks in the same position in every detail level.
function wisps(actor,curls){
 const d=actor.detail,{sin,cos,PI}=Math
 const locks=form(actor,'C02_Loki','Włosy • kasztan')
 // A connected occipital surface for the two smallest profiles avoids
 // tiny detached spirals left by simplification near the nape.
 {
  locks.panel(d===3?18:26,d===3?7:10,(u,v)=>{
   const a=2*PI*u
   const front=smooth((cos(a)-.23)/.44)
   const back=smooth(-cos(a)/.89)
   const hairline=-.068+.355*front-.36*back+.047*sin(7*a)
   const theta=hairline+(PI/2-hairline)*v
   const rise=smooth(v/.22)
   const h=-3+10*rise+2.6*cos(9*a+8*v)*sin(v*PI)
   return [(86+h)*cos(theta)*sin(a)-5*sin(theta)**2,1684+(132+h)*sin(theta),45+(118+h)*cos(theta)*cos(a)]
  },(u,v)=>color('#35231d').multiplyScalar(.69+.19*cos(11*u*2*PI+7*v)+.14*sin(16*v)),(u,v)=>[u,.21+.79*v])
 }
 let seed=278
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function sweep(a,from,to,wide,lift,lean){
  const phase=2*PI*r(),q=9.6+1.7*r(),b=.132+.082*r()
  const dark=color('#221815').lerp(color('#4b3127'),r()**1.5)
  const offset=r(),ridge=.8+3.1*r()
  const strands=d?1:3
  for(let k=0;k<strands;k++){
   const shift=k===0?0:k===1?.36:-.38
   const w=k?1.31:wide
   locks.panel(k?16:[25,12,7,5][d],k?1:[4,3,2,1][d],(u,v)=>{
    const t=u*(1+.11*shift),theta=q*t+phase
    const width=(1.05+.26*sin(PI*u))*(1-.87*u**5)
    const temple=smooth((abs(sin(a))-.57)/.37)
    const p=from+(to-from)*t+.034*sin(theta)*t+.086*temple*t**2
    const f=Math.max(.4,cos(p))
    const turn=(b*cos(theta)+lean*(1-t)+.048*shift*sin(.6*theta)
     +width*(shift*wide+(v-.5)*w)/90)/f
    const angle=a+turn+.013*sin(2*theta)*u
    const h=((d>1?.68:1)*lift+ridge*cos(theta)+3.6*sin(PI*v)+8*abs(shift))*sin(PI*u*.91)**.47
     -9*(1-u)**5-(20+9*temple)*u**4
    return [(85+h)*cos(p)*sin(angle)-7*sin(p)**2,1684+(132+h)*sin(p),45+(118+h)*cos(p)*cos(angle)]
   },(u,v)=>dark.clone().multiplyScalar(k?1.1:.48+.83*sin(PI*v)**.44+.18*cos(9*u+phase)),
   (u,v)=>[offset+v*w*.0031,.25+.75*u])
  }
 }
 for(let i=0;i<15;i++){
  const a=-1.38+2.76*i/14
  sweep(a,.81+r()*.37,.302+.084*r()-.26*(abs(a)/1.38)**2,17+r()*6,5+8*r(),(.17*r()-.29)*Math.sign(a))
 }
 if(d<3)for(let i=0;i<19;i++){
  const a=i/19*2*PI-PI
  sweep(a,1.48-.2*r(),.35+.32*r(),18+9*r(),6+11*r(),-.24+.26*r())
 }
 if(d<2)for(let i=0;i<21;i++){
  const a=1.1+(2*PI-2.2)*i/20
  sweep(a,.81+.26*r(),-.042-.09*r()-.28*smooth(-cos(a)),17+8*r(),3+r()*7,.17*r()-.29)
 }
 if(!d)for(let i=0;i<12;i++){
  const a=-1.17+.211*i
  sweep(a,1.13+.14*r(),.18+.16*r()-.149*abs(a),3+6*r(),10+r()*7,(.17*r()-.32)*Math.sign(a))
 }
 if(d<2)for(const side of [-1,1])for(let i=0;i<8;i++){
  const a=side*(1.245+.13*i)
  sweep(a,.65+.21*r(),-.113+.124*r(),14+6*r(),10+5*r(),side*(.06+r()*.16))
 }
 const mesh=locks.finish({roughness:.8,map:curls.material.map})
 // Keep the sideburns at the ear. Lower the curl mass towards the brow
 // and spread the crown laterally to soften the triangular silhouette.
 for(const item of d>1?[mesh]:[mesh,curls]){
  const g=item.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const top=smooth((y-1.715)/.106)
   const front=smooth((z-.086)/.048)
   const curl=.0022*Math.sin(x*83+y*43)*Math.sin(54*z+8*y)
   const bangs=front*smooth((y-1.712)/.058)*smooth((1.818-y)/.066)
   p.setXYZ(i,x*(1+.064*top+.03*bangs),y-.013*top+curl-.006*bangs,z+.005*bangs)
  }
  g.computeVertexNormals();g.computeBoundingSphere()
 }
 if(d>1){
  actor.diagnostics.triangles-=curls.geometry.index.count/3
  actor.diagnostics.draws--
  curls.geometry.dispose()
  curls.geometry=mesh.geometry
  curls.material.side=T.DoubleSide
  actor.diagnostics.hairTriangles=curls.geometry.index.count/3
  mesh.removeFromParent();mesh.material.dispose()
 }else actor.diagnostics.hairTriangles+=mesh.geometry.index.count/3
}

// Interpolate the same facial targets at every root in the whisker strip.
// The tips lift by a little as they move out towards the corners.
function moustache(actor,skin){
 const d=actor.detail,model=form(actor,'C02_Was','Wąsy • orzech')
 const g=skin.geometry,p=g.attributes.position
 const triangles=[],bindings=[]
 const vec=i=>new T.Vector3().fromBufferAttribute(p,i).multiplyScalar(1000)
 for(let i=0;i<g.index.count;i+=3){
  const indices=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)]
  const pts=indices.map(vec)
  if(!pts.some(q=>q.y>1597&&q.y<1631&&q.z>110&&abs(q.x)<51))continue
  triangles.push({indices,pts})
 }
 const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,0,-1)),hit=new T.Vector3(),weight=new T.Vector3()
 const sample=(x,y,h)=>{
  ray.origin.set(x,y,250)
  let z=0,mix
  for(const {indices,pts} of triangles){
   if(!ray.intersectTriangle(...pts,false,hit)||hit.z<=z)continue
   if(!T.Triangle.getBarycoord(hit,...pts,weight))continue
   z=hit.z;mix=indices.map((id,j)=>[id,weight.getComponent(j)])
  }
  if(!mix){
   let d=Infinity
   for(const {indices,pts} of triangles)for(let k=0;k<3;k++){
    const q=pts[k],v=(q.x-x)**2+(q.y-y)**2
    if(v<d){mix=[[indices[k],1]];z=q.z;d=v}
   }
  }
  bindings.push(mix)
  return [x,y,z+h]
 }
 let seed=928
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(const s of [-1,1]){
  const arc=(u,v,h=0)=>{
   const x=s*(.34+30.8*u+v*(.26+2.5*u))
   const y=1625.6-10.9*u*u-1.5*bell(u/.095)-v*(6.4+1.35*Math.sin(Math.PI*u)-4.6*u**5)+.19*Math.sin(49*u+s)
   return sample(x,y,h+.66+1.12*Math.sin(Math.PI*v))
  }
  model.panel([20,12,8,6][d],d?3:6,arc,(u,v)=>color('#76503a').multiplyScalar(.75+.19*rand()+v*.22))
  if(d<3){
   const n=[78,26,10][d]
   for(let j=0;j<n;j++){
    const x=(j+rand())/n,drop=.71+.58*rand(),width=.012+.030*rand(),turn=.10*rand()
    const shade=color('#40281d').lerp(color('#946243'),.65*rand()**1.5)
    model.panel(d?2:4,1,(u,v)=>arc(sat(x+turn*u+(v-.5)*width*(1-.98*u)),u*drop,.3),shade)
   }
  }
 }
 const mesh=model.finish({roughness:.92}),geo=mesh.geometry
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[]
 for(const [name,id] of Object.entries(skin.morphTargetDictionary)){
  const src=g.morphAttributes.position[id]
  const dst=new T.Float32BufferAttribute(new Float32Array(bindings.length*3),3)
  let max=0
  for(let i=0;i<bindings.length;i++)for(let k=0;k<3;k++){
   let f=0
   for(const [j,w] of bindings[i])f+=src.getComponent(j,k)*w
   dst.setComponent(i,k,f)
   max=Math.max(max,abs(f))
  }
  if(max>.00001){dst.name=name;geo.morphAttributes.position.push(dst)}
 }
 mesh.updateMorphTargets()
 return mesh
}
