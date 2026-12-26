import * as T from 'three'

const {sin,cos,abs,min,max,PI,exp}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>exp(-x*x)
const V=(...a)=>new T.Vector3(...a)
const done=new WeakSet()

function warmSkin(m){
 const {material:mat,geometry:g}=m
 const {position:p,color}=g.attributes
 // Restrained highlights at the temples and collarbones; the cooler lips,
 // warmer cheek and tan are multiplied into the existing expression atlas.
 mat.roughness=.68
 mat.color.multiply(new T.Color('#f6f7ff'))
 mat.normalScale?.multiplyScalar(1.11)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,u=abs(x)
  const jaw=bell((y-1294)/27)*smooth((z-23)/55)*smooth((u-17)/31)
  const cheek=bell((y-1339)/18)*bell((u-43)/22)*smooth((z-49)/36)
  const neck=smooth((z-12)/33)*bell((y-1211)/49)
  const tendon=neck*bell((u-15-.31*(y-1185))/7)
  const collar=bell((y-1183+.18*u)/7)*smooth((z-31)/25)*smooth((106-u)/32)
  p.setXYZ(i,x*.001*(1-.055*jaw),y*.001,(z+1.6*tendon+1.3*collar+.85*cheek)*.001)
  if(!color)continue
  const side=smooth((u-91)/74)
  const tan=.12*side*smooth((y-400)/140)+.055*smooth((800-y)/280)
  const warmth=bell((y-1340)/14)*bell((u-44)/17)*smooth((z-57)/45)
  const nuance=.014*sin(3.18*x+1.48*y)*cos(z*2.35)
  const contour=1+nuance+.036*collar+.024*tendon-.066*neck*bell(u/17)
  color.setXYZ(i,min(1,color.getX(i)*contour*(1-tan*.47)),
    min(1,color.getY(i)*contour*(1-tan-.074*warmth)),
    min(1,color.getZ(i)*contour*(1-tan*1.12-.046*warmth)))
 }
 p.needsUpdate=true
 if(color)color.needsUpdate=true
 g.computeBoundingSphere()
}

// A continuous knit and shallow twin-needle seam. The normal texture is
// independent of the number's colour map, including when it is hidden.
function jersey(m,detail){
 const {geometry:g,material:mat}=m
 const {position:p,color,normal,skinIndex,skinWeight}=g.attributes
 const arm=m.skeleton.bones.map(b=>b.name)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,u=abs(x)
  const edge=smooth((u-58)/35)
  const under=bell((y-1090)/21)*smooth((u-89)/21)*bell((z-38)/61)
  const strap=bell((y-1220)/21)*bell((u-74)/30)*bell((z-18)/25)
  // The old cut had no material under the arms. Carry the new edge and
  // its narrow piping with the deltoid instead of the immobile rib cage.
  const grip=smooth((u-92)/16)*bell((y-1090)/21)*bell((z-12)/54)
  if(grip>.001){
   const joint=arm.indexOf(x>0?'LeftArm':'RightArm')
   let slot=0,previous=0
   for(let j=0;j<4;j++){
    if(skinIndex.getComponent(i,j)===joint){
     slot=j;previous=skinWeight.getComponent(i,j);break
    }
    if(skinWeight.getComponent(i,j)<skinWeight.getComponent(i,slot))slot=j
   }
   const fraction=previous+grip*max(0,.189-previous)
   const scale=(1-fraction)/max(1e-8,1-skinWeight.getComponent(i,slot))
   for(let j=0;j<4;j++)skinWeight.setComponent(i,j,j===slot?fraction:skinWeight.getComponent(i,j)*scale)
   skinIndex.setComponent(i,slot,joint)
  }
  const folds=bell((y-1014)/24)*(.38+.62*edge)
  const ripple=sin(.188*y+.081*u+.55*sin(.037*x))+.37*sin(.32*y-.141*u)
  const drape=.77*folds*ripple+.38*edge*bell((y-1070)/51)*sin(.067*z+.086*y)
  const shade=1+.048*ripple*folds-.059*under
  p.setXYZ(i,.001*(x+normal.getX(i)*drape+Math.sign(x)*(5.7*under+1.8*strap)),
   .001*(y-.88*under+2.5*strap),.001*(z+normal.getZ(i)*drape+2.3*strap+(z-22)*under*.085))
  color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade)
 }
 skinWeight.needsUpdate=skinIndex.needsUpdate=color.needsUpdate=p.needsUpdate=true
 g.computeBoundingSphere()
 if(detail>1)return
 const n=detail?256:1024,k=1024/n,texels=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++){
  const v=k*j
  for(let i=0;i<n;i++){
   const u=k*i,px=abs(u-512),id=4*(j*n+i)
   const pitch=.69*PI,knit=cos(pitch*u+.68*sin(pitch*v))
   const horizontal=sin(v*pitch)
   const bobbin=sin(1.14*u)
   const welt=bell((v-412)/2.6)-bell((v-415)/2.3)+bell((v-429)/2.1)-bell((v-432)/2.2)
   const seam=px-264+.27*(v-231)+5*sin((v-234)*.021)
   const stitch=smooth((v-214)/42)*(bell(seam/2)-bell((seam-4)/2))
   texels[id]=128+21*knit+35*stitch*cos(v*1.62)
   texels[id+1]=128+17*horizontal+welt*(57+23*bobbin)
   texels[id+2]=248;texels[id+3]=255
  }
 }
 const map=new T.DataTexture(texels,n,n)
 map.name='D01 • Dzianina i podwójna stębnówka'
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
 mat.normalMap=map;mat.normalScale.set(.39,-.39)
 mat.addEventListener('dispose',()=>map.dispose())
 mat.needsUpdate=true
}


// Lower the inner join and let the front panel bridge the two thighs.
// Its original leg weights, side reflectors, waistband and hem stay in place.
function raceShorts(m){
 const g=m.geometry,{position:p,normal}=g.attributes
 const old=normal.clone(),mix=new Float32Array(p.count)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,u=abs(x)
  if(y<652||y>899||u>132)continue
  const lift=bell((y-732)/54)*smooth((y-656)/63)
  const inner=bell(u/70)
  const drop=24*lift*inner
  const front=smooth((z-22)/54)*smooth((132-u)/56)
  const cut=smooth((y-672)/53)*smooth((879-y)/67)
  const bias=1.6*sin(.091*x+.012*y)*smooth((y-719)/57)
  const contour=105+16*smooth((808-y)/104)+bias-6*(u/105)**2
  const fill=max(0,contour-z)*.84*front*cut
  const skirt=8*bell((u-35)/46)*bell((y-714)/54)*front
  p.setXYZ(i,x*.001,(y-drop)*.001,(z+fill+skirt)*.001)
  mix[i]=min(1,.95*max(lift*inner,front*cut))
 }
 p.needsUpdate=true
 g.computeVertexNormals()
 const v=V(),n=V()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(old,i).lerp(n.fromBufferAttribute(normal,i),mix[i]).normalize()
  normal.setXYZ(i,v.x,v.y,v.z)
 }
 g.computeBoundingSphere()
}

function pony(actor,hair){
 const {geometry:g}=hair
 const {position:hp,color:hc,skinIndex,skinWeight}=g.attributes
 const fine=actor.detail===0,tail=[]
 for(let i=0;i<hp.count;i++){
  const p=V().fromBufferAttribute(hp,i).multiplyScalar(1000)
  const end=smooth((-p.z-92)/40)*smooth((1410-p.y)/352)
  const nape=smooth((1435-p.y)/107)*smooth((50-p.z)/110)
  const shade=(.92-.20*nape+.11*end)*(.98+.075*sin(.57*p.x+.012*p.y-.043*p.z))
  hc.setXYZ(i,hc.getX(i)*shade,hc.getY(i)*shade*1.09,hc.getZ(i)*shade*1.13)
  if(p.z>=-101)continue
  const curl=.031*(p.y-1042)+.073*p.x
  p.x+=end*(8*sin(.019*p.y)+4.2*cos(curl))
  p.z+=end*(6*sin(curl)+5*sin(.033*p.y)-5)
  hp.setXYZ(i,p.x*.001,p.y*.001,p.z*.001)
  p.id=i;tail.push(p)
 }
 hp.needsUpdate=hc.needsUpdate=true
 g.computeBoundingBox();g.computeBoundingSphere()
 if(actor.detail>1)return
 const position=[],color=[],si=[],sw=[],tri=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 const moves=g.morphAttributes.position||[],target=moves.map(()=>[])
 function strand(points,n,width,tint,fall=true,loose=false){
  const curve=new T.CatmullRomCurve3(points.map(q=>V(...q)))
  const count=width>=2?(fine?6:4):fine?4:3,start=position.length/3
  const axis=V(1,0,0),base=new T.Color(tint)
  for(let j=0;j<=n;j++){
   const t=j/n,p=curve.getPoint(t),tangent=curve.getTangent(t)
   if(abs(axis.dot(tangent))>.97)axis.set(0,0,1)
   const up=tangent.clone().cross(axis).normalize()
   axis.copy(up).cross(tangent).normalize()
   let closest=-1
   if(loose&&p.y<1360){
    let d=Infinity
    for(const a of tail){
     const score=a.distanceToSquared(p)
     if(score<d){d=score;closest=a.id}
    }
   }
   const taper=fall?(1-.97*smooth((t-.52)/.48))*(.5+.5*smooth(t/.12)):1
   for(let h=0;h<count;h++){
    const a=2*PI*h/count,r=width*taper
    const v=p.clone().addScaledVector(axis,r*cos(a)).addScaledVector(up,r*.85*sin(a))
    position.push(.001*v.x,.001*v.y,.001*v.z)
    const b=.87+.1*sin(a)+.21*t
    color.push(base.r*b,base.g*b,base.b*b)
    if(closest<0){si.push(head,0,0,0);sw.push(1,0,0,0)}
    else for(let k=0;k<4;k++){
     si.push(skinIndex.getComponent(closest,k));sw.push(skinWeight.getComponent(closest,k))
    }
    for(let k=0;k<moves.length;k++){
     if(closest<0)target[k].push(0,0,0)
     else target[k].push(moves[k].getX(closest),moves[k].getY(closest),moves[k].getZ(closest))
    }
    const l=start+j*count+h,rgt=start+j*count+(h+1)%count
    if(j<n)tri.push(l,rgt,l+count,rgt,rgt+count,l+count)
   }
  }
 }
 // The tie is an angled oval around the actual gathered bundle.
 for(const k of (fine?[-2,-1,0,1,2]:[-1,0,1])){
  const ring=Array.from({length:25},(_,j)=>{
   const a=j*PI/12
   return [29*sin(a),1424+22*cos(a)+2*k,-81+9*cos(a)-4*k]
  })
  strand(ring,fine?32:12,fine?3.55:4.7,k===1?'#bdde45':k===-2||k===2?'#203334':'#166660',false)
 }
 for(const s of [-1,1]){
  const sweep=(pts,n,w,c,loose=false)=>strand(pts.map(([x,y,z])=>[x*s,y,z]),n,w,c,true,loose)
  const shades=['#68402d','#945633','#693b26','#b17c4d','#815337','#60361f']
  // Soft irregular ends in front of the ears, with a handful of longer
  // strands lifted away by movement and shorter hairs around the hairline.
  for(let j=0;j<(fine?13:3);j++){
   const c=cos(j*2.4+s),b=sin(3.77*j),d=sin(1.3*j+s*.6)
   const w=j<3?1.32:j<6?.81:.46
   sweep([[49+5*c,1431+5*b,89+9*d],[63+3*b,1415+6*c,89+6*d],
    [68+3*d,1394+6*c,80+7*b],[70+5*c,1376+7*b,71+7*d],
    [68+5*c,1351+10*b,69+7*d],[73+8*c,1344+13*b+5*s,60+10*d]],fine?15:9,w,shades[j%6])
  }
  for(let j=0;j<(fine?8:1);j++){
   const d=sin(j*3.8+s),b=cos(j*2.39),u=j/8
   sweep([[24+27*u,1440+8*d,91],[39+24*u,1452+4*d,102-25*u],
    [64+9*u,1430+8*d,88-30*u],[75+8*u,1414+7*b,60-24*u],
    [81+12*b,1395+6*d,5],[81+8*b,1386+17*d,-35],
    [75+13*b,1370+18*d,-73],[65+22*b,1364+28*d,-90-22*u]],fine?19:11,
    j<2?.83:.44,shades[(j+3)%6])
  }
  for(let j=0;j<(fine?10:2);j++){
   const d=sin(j*3.7+s),c=cos(j*2.5),b=sin(1.45*j+s)
   const x=12+j*4
   sweep([[x,1410+5*d,117-.42*x],[x+5*c,1432+5*b,122-.47*x],
    [x+10*c,1457+5*d,93-.4*x],[x+10*d,1474+5*c-.21*x,55],
    [x+9*c,1461+5*b-.25*x,-4],[x+3*d,1436+6*c,-41],
    [16,1421,-67]],fine?18:10,j<4?.87:.42,shades[j%6])
  }
  for(let j=0;j<(fine?10:2);j++){
   const c=cos(j*2.5),d=sin(j*3.7+s),b=sin(j*1.64)
   const r=(j<4?1.8:.64)
   strand([[19*s,1424,-87],[s*(32+5*b),1433+12*d,-124],
    [s*(41+7*c),1387,-166+14*d],[13+s*(47+8*c),1313,-169+29*b],
    [28+s*(48+8*d),1240,-154+35*b],[35+s*(45+6*c),1170,-170+29*b],
    [23+s*(40+7*b),1110,-151+20*d],[17+s*(23+10*c),1063+22*b,-144+20*d],
    [4+s*(19+18*c),1034+24*d,-124+14*b]],fine?28:16,r,shades[j%6],true,true)
  }
 }
 const out=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',position,3],['color',color,3],['skinWeight',sw,4]])
  out.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 out.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
 out.setIndex(tri);out.computeVertexNormals()
 out.morphTargetsRelative=true
 if(moves.length)out.morphAttributes.position=target.map((arr,k)=>{
  const attr=new T.Float32BufferAttribute(arr,3)
  attr.name=moves[k].name
  return attr
 })
 const mat=new T.MeshStandardMaterial({name:'Włosy',vertexColors:true,roughness:.65,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(out,mat)
 mesh.name='D01_Kosmyki_i_gumka';mesh.bind(actor.skeleton,hair.bindMatrix)
 if(moves.length)mesh.morphTargetInfluences=hair.morphTargetInfluences
 mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true
 hair.parent.add(mesh)
 actor.diagnostics.draws++
 actor.diagnostics.triangles+=tri.length/3
}

// On simplified bodies a few long triangles span the whole underarm.
// Limit the amount that those points follow the arm above shoulder level.
function ease(m,detail){
 if(!detail)return
 const p=m.geometry.attributes.position
 const coarse=detail>1
 const skin=m.material?.name==='Cera'
 const torso=m.material?.name==='Góra • bra'
 if(!skin&&!torso)return
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,u=abs(x)
  if(skin&&detail===3&&u<135&&y>793&&y<950){
   const shrink=.083*bell((y-882)/62)
   p.setXYZ(i,.001*x*(1-shrink),y*.001,.001*(z-(z-21)*shrink))
  }
  if(y<970||y>1260||u<36||u>172)continue
  if(skin){
   const side=bell((y-1097)/28)*bell((u-127)/23)*bell((z-8)/49)
   if(coarse&&side>.05){
    const {skinIndex:j,skinWeight:w}=m.geometry.attributes
    let a=-1,b=-1
    for(let k=0;k<4;k++){
     const nm=m.skeleton.bones[j.getComponent(i,k)]?.name
     if(nm==='Spine2')b=k
     if(nm==='LeftArm'||nm==='RightArm')a=k
    }
    if(a>=0&&b>=0){
     const old=w.getComponent(i,a),diff=max(0,old-.09)*min(1,(detail===3?2.45:1.7)*side)
     w.setComponent(i,a,old-diff)
     w.setComponent(i,b,w.getComponent(i,b)+diff)
    }
   }
   const chest=bell((y-1114)/31)*bell((u-98)/36)*smooth((z-43)/28)
   const under=bell((y-1040)/58)*smooth((u-48)/25)*smooth((137-u)/32)
   p.setXYZ(i,.001*(x-Math.sign(x)*((detail===3?19:coarse?15:6)*side+(detail===3?9:coarse?6:1)*under)),.001*y,.001*(z-7*chest))
  }
  if(torso){
   const side=bell((y-1064)/52)*smooth((u-90)/21)*bell((z-6)/40)
   const shoulder=bell((y-1197)/24)*smooth((u-51)/23)*smooth((z-4)/28)
   const front=bell((y-1116)/35)*smooth((u-83)/19)*smooth((z-40)/24)
   p.setXYZ(i,.001*(x+Math.sign(x)*(detail===3?8:coarse?5:4)*side),.001*(y+4*shoulder),.001*(z+5*front+5*shoulder))
  }
 }
 p.needsUpdate=true
 if(skin&&coarse)m.geometry.attributes.skinWeight.needsUpdate=true
 m.geometry.computeBoundingSphere()
}

export function athlete(actor){
 if(actor.recipe?.source!=='D01'||done.has(actor))return
 done.add(actor)
 let hair
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const mat=m.material
  if(m.name==='Hair_pony')hair=m
  if(mat.name==='Cera'||mat.name==='Rysy')warmSkin(m)
  if(mat.name==='Góra • bra')jersey(m,actor.detail)
  if(mat.name==='Dół • short'){
   raceShorts(m)
   mat.color.set('#d7d8db')
   mat.roughness=.83
  }
  if(mat.name==='Usta')mat.color.lerp(new T.Color('#704538'),.15)
  if(mat.name==='Brwi')mat.color.lerp(new T.Color('#674230'),.37)
  ease(m,actor.detail)
 })
 if(hair)pony(actor,hair)
}
