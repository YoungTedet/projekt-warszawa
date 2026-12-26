import {shape} from './sculpt.mjs'

const {min,max,abs,exp,sin,cos,sign}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>exp(-x*x)

// Keep morphs, eyelid closure and lip outline in the same frame as the skin.
function features(actor,field){
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh||!['Cera','Rysy','Usta','Brwi','Rzęsy','Zarost'].includes(m.material.name))return
  const {minDet,maxMove}=shape(m.geometry,field)
  actor.diagnostics.minDet=min(actor.diagnostics.minDet,minDet)
  actor.diagnostics.maxMove=max(actor.diagnostics.maxMove,maxMove)
 })
}
function roundJaw(x,y,z,p){
 p.set(x,y,z)
 if(y<1.244||y>1.405||z<.038)return p
 const a=abs(x)*1000,b=1000*y-1392
 const cheek=bell((b+42)/21)*bell((a-46)/21)
 const jaw=bell((b+82)/22)*smooth((a-7)/40)
 const lip=bell((b+62)/11)*bell((a-22)/12)
 const w=smooth((z-.038)/.058)*smooth((1.405-y)/.03)*smooth((y-1.244)/.06)
 p.x+=sign(x)*w*(.0028*cheek*smooth(a/20)-.0061*jaw)
 p.y+=w*(.0018*lip-.0026*cheek)
 p.z+=w*(.0019*cheek+.0011*lip-.0022*jaw)
 return p
}
function smile(x,y,z,p){
 p.set(x,y,z)
 if(y<1.42||y>1.54||z<.051)return p
 const a=abs(x)*1000,b=1000*y-1544
 const cheek=bell((b+37)/15)*bell((a-46)/17)
 const lip=bell((b+64)/13)*bell((a-24)/11)
 const tip=bell((b+39)/9)*bell(a/14)
 const fold=bell((a-22+.35*(b+47))/4.6)*bell((b+52)/20)
 const w=smooth((z-.051)/.052)*smooth((1.54-y)/.011)*smooth((y-1.42)/.032)
 p.x+=sign(x)*smooth(a/12)*w*(.0015*cheek+.0017*lip+.0012*tip)
 p.y+=w*((.0018+.00055*sign(x)*smooth(a/18))*lip+.0023*cheek-.002*tip)
 p.z+=w*(.0028*cheek-.0025*fold+.0017*tip)
 return p
}

// A brushed side part with a higher crest and less flyaway at the temples.
// Warp the existing locks together. No new transparent cards or draw calls.
function sweep(m){
 const {position:p,color:c}=m.geometry.attributes
 const fine=m.name==='Kosmyki'
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const top=smooth((y-1.392)/.096)
  const front=smooth((z-.046)/.1)
  const side=smooth((abs(x)-.038)/.051)
  const quiff=bell((x-.029)/.047)*bell((y-1.478)/.047)*smooth((z-.058)/.075)
  const push=fine?.102+.054*front:0
  const arch=sin(x*33+.53)*front
  const lift=.004*top+.007*quiff+.003*arch*top+.006*bell((x+.036)/.038)*top
  p.setXYZ(i,x*(1+.057*side-push)+.009*top*top-.003*front*arch,
   y+lift-(y-1.388)*push*.67-.007*side,
   .08+(z-.08)*(1-push)+.004*quiff)
  if(c){
   const strand=.934+.044*sin(x*281+8*top)+.047*cos(x*114+4.4*front)
   const k=(.89+.08*top-.118*side)*strand
   c.setXYZ(i,min(1,c.getX(i)*k*1.08),min(1,c.getY(i)*k),min(1,c.getZ(i)*k*.917))
  }
 }
 if(c)c.needsUpdate=true
 p.needsUpdate=true
 m.geometry.computeVertexNormals()
 m.geometry.computeBoundingSphere()
}

// A tailored stocking shades the visible leg in place. The mesh extending
// up from the shoe is a buffer under the ankle, not a second rolled sock.
function stockings(a){
 const cuffs=[]
 a.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {position:p,color:c}=m.geometry.attributes
  if(m.material.name==='201e23'&&/^Buty_i_skarpety/.test(m.name))cuffs.push(m)
  if(m.material.name==='Cera'&&c){
   for(let i=0;i<p.count;i++){
    const y=p.getY(i)
    if(y>.62)continue
    const f=smooth((.62-y)/.11)*(.97-.055*bell((y-.29)/.11))
    c.setXYZ(i,c.getX(i)*(1-.795*f),c.getY(i)*(1-.81*f),c.getZ(i)*(1-.765*f))
   }
   c.needsUpdate=true
  }
  if(m.material.name==='Buty'){
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(y<.099)continue
    const t=smooth((y-.099)/.03)
    const axis=sign(x)*.179
    p.setXYZ(i,axis+(x-axis)*(1-.47*t),y-.022*t,.017+(z-.017)*(1-.32*t))
   }
   p.needsUpdate=true
   m.geometry.computeBoundingSphere()
  }
 })
 for(const cuff of cuffs){
  a.diagnostics.draws--
  a.diagnostics.triangles-=cuff.geometry.index.count/3
  cuff.removeFromParent()
  cuff.geometry.dispose();cuff.material.dispose()
 }
}
export function finishStefania(a){
 features(a,roundJaw)
 a.rig.traverse(m=>{if(m.isSkinnedMesh&&m.material.name==='Włosy')sweep(m)})
 stockings(a)
}
export function finishZenon(a){
 features(a,smile)
 workwear(a)
}

// A softer, slightly tapered trouser break over the laces. Weight and fold
// shading live on the existing panels, even with the bib unfastened.
function workwear(a){
 let pants
 a.rig.traverse(m=>{if(m.material?.name==='Dół • regular')pants=m})
 if(!pants)return
 const {geometry:g,material:mat}=pants
 const {position:p,color:c}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  if(y>912)continue
  const side=sign(x),lat=abs(x)-min(177,111+(884-y)*.089)
  const front=smooth((z+38)/70)
  const tuck=smooth((410-y)/245)
  const wide=bell((y-680)/175)
  const hem=smooth((143-y)/54)
  const knee=y-467-16*side
  const tension=y-129+lat*.34-11*side
  const fold=(h,w)=>bell(h/w)-.68*bell((h+1.32*w)/(.76*w))
  const drape=(.59+.29*front)*(8.3*fold(tension,20)+4.2*fold(y-175-lat*.5+side*13,14))
    +4.4*fold(knee+.43*lat,22)+3.6*fold(knee-48-.47*lat,19)
    +fold(y-756+.44*lat+7*side,16)*5.2
  const swell=1+.046*wide-.129*tuck+.014*hem
  const center=32*smooth((y-275)/227)
  const fac=smooth((912-y)/116)*smooth((abs(x)-5)/61)
  p.setXYZ(i,
    (x+side*fac*lat*(swell-1+drape*.010))*.001,
    (y+hem*(2.5*side-7+10*front+.031*lat))*.001,
    (z+fac*(z-center)*(swell-1+drape*.012))*.001)
  if(c){
   const fade=bell((knee-40)/74)*front+.38*wide
   const shade=1+.022*drape+.16*fade-.095*hem
   const k=min(1,max(.16,c.getX(i)*shade))
   c.setXYZ(i,k,k,k)
  }
 }
 if(c)c.needsUpdate=true
 p.needsUpdate=true
 // Keep the continuous cloth normals across the planar UV chart boundaries.
 // The small change of cut is shaded with the local weave and crease mask.
 g.computeBoundingSphere()
 if(a.detail>1)return
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(shader,renderer)=>{
  prev.call(mat,shader,renderer)
  shader.vertexShader='varying vec3 trouser;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ntrouser=position*1000.;')
  shader.fragmentShader='varying vec3 trouser;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  {
   float y=trouser.y, z=trouser.z, x=abs(trouser.x);
   float leg=x-min(177.,111.+(884.-y)*.089);
   float line=z+12.-44.*smoothstep(180.,850.,y);
   float seam=abs(line);
   float outer=smoothstep(23.,52.,leg);
   float front=smoothstep(17.,76.,z);
   float rear=1.-smoothstep(-52.,-19.,z);
   float h=y-96.-sign(trouser.x)*2.5-10.*smoothstep(-38.,32.,z)-.031*leg;
   float fold=abs(h);
   float pocket=abs(x-63.)-52.;
   float panel=max(max(pocket,747.+.38*abs(x-63.)-y),y-876.+.056*x);
   float opening=y-895.+.62*(x-83.);
   float mask=smoothstep(67.,83.,x)*(1.-smoothstep(137.,185.,x))*front;
   float stitch=smoothstep(.02,.57,cos(y*1.52));
   float shadow=.35*outer*exp(-seam*seam*.092)+.33*exp(-fold*fold*.16)
    +.54*exp(-panel*panel*.073)*rear+.48*exp(-opening*opening*.047)*mask;
   float yoke=abs(panel+4.);
   float back=(1.-smoothstep(-2.,2.,panel))*rear;
   float wear=front*exp(-pow(abs(y-523.)*.009,2.)-pow(abs(leg)*.016,2.));
   float thread=outer*stitch*exp(-pow(abs(seam-3.)*1.06,2.))
    +rear*exp(-yoke*yoke)*smoothstep(.0,.56,cos(1.38*(x+y)))
    +exp(-pow(abs(fold-2.6),2.))*smoothstep(.0,.56,cos(x*1.53))
    +mask*exp(-pow(abs(opening-4.),2.))*smoothstep(.0,.56,cos(x*1.55));
   diffuseColor.rgb*=(1.-shadow+.105*back+.17*wear);
   diffuseColor.rgb+=vec3(.018,.022,.027)*thread+vec3(.003,.004,.006)*wear;
  }`)
 }
 mat.customProgramCacheKey=()=>key+'-workwear-1'
 mat.needsUpdate=true
}

