import {T,smooth,bell,ridge,pivot,metricUV,weave,form,project,color,oval} from '../C06/racing.mjs'
import {settle} from '../A11/textile.mjs'
const {cos,sin,abs,min,max,sign,PI}=Math

// Front, back and sleeves share one tile. Atlas coordinates on the front
// are measured in millimetres, which lets the zip run to the same point on
// both the wool and the sewn trim, even on the simplified model.
function fabric(d,pullover){
 const n=[1024,512,256,128][d],pixels=new Uint8Array(4*n*n)
 const cocoa=[48,29,30],rib=[42,26,27],tee=[246,245,242],stitch=[75,52,47]
 let seed=34125
 for(let j=0;j<n;j++){
  const y=748+620*(j+.5)/n
  for(let i=0;i<n;i++){
   const x=(i+.5)/n*960-240,front=x<240,a=abs(x),k=4*(n*j+i)
   const needle=abs((x/3-Math.round(x/3))*2),purl=cos(2*PI*(y/3.3-.46*needle))
   const hem=y-878-3*sin(x*.028)-2*cos(x*.055)
   const gap=a-(y-1145)*.303
   const cuff=abs(hem-9)<9
   const inner=front&&gap<1
   const cotton=!pullover||hem<0||inner
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const fleck=(seed/4294967296-.5)*(d?.14:.24)
   let base=cotton?tee:cuff||front&&gap<11?rib:cocoa
   let f=1+fleck*(cotton?.26:.95)+(d<2?.11:.019)*(cotton?.26:1)*purl
   if(cotton){
    f-=.086*bell((y-792)/1.32)+.018*sin(.29*x+.09*y)
    if(pullover)f-=.23*bell(hem/10)+.17*bell(gap/8)
   }else{
    f+=.048*sin(.049*x+.02*y)+.034*cos(.012*y+.083*x)
    f-=.23*bell((hem-19)/1.67)+.23*bell((gap-11)/1.41)
    if(cuff)f+=.105*cos(1.38*x)
    if(front&&gap<1.92&&cos(.94*y)>.02)base=stitch
    if(abs(hem-15)<.84&&cos(1.53*x)>-.3)base=stitch
   }
   for(let c=0;c<3;c++)pixels[k+c]=min(255,max(0,base[c]*f))
   pixels[k+3]=255
  }
 }
 const map=new T.DataTexture(pixels,n,n)
 map.name='A02 • '+(pullover?'Kakao i bawełna':'Bawełna')
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.anisotropy=4
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}
function shirt(a,m,pullover){
 const g=m.geometry,{position:p,skinIndex:ids,skinWeight:w}=g.attributes
 const upper=pivot(a.skeleton,'LeftArm').multiplyScalar(1000)
 const elbow=pivot(a.skeleton,'LeftForeArm').multiplyScalar(1000)
 const hand=pivot(a.skeleton,'LeftHand').multiplyScalar(1000)
 const hi=elbow.clone().sub(upper).normalize(),lo=hand.clone().sub(elbow).normalize()
 const forearm=elbow.distanceTo(hand),angle=hi.clone().add(lo).normalize()
 const outside=new T.Vector3(-angle.y,angle.x,0).normalize(),fwd=angle.clone().cross(outside)
 const arm=a.skeleton.bones.map(b=>/Arm|Hand/.test(b.name))
 const col=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
 const back=new Float32Array(p.count)
 const uv=new T.Float32BufferAttribute(new Float32Array(p.count*2),2)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1e3,y=p.getY(i)*1e3,z=p.getZ(i)*1e3,s=sign(x)
  let weight=0
  for(let k=0;k<4;k++)if(arm[ids.getComponent(i,k)])weight+=w.getComponent(i,k)
  const sleeve=max(smooth((weight-.25)/.66),smooth((abs(x)-146)/74)),torso=1-sleeve
  const rel=new T.Vector3(abs(x),y,z).sub(elbow),t=rel.dot(angle)/angle.dot(hi)
  rel.addScaledVector(t>=0?lo:hi,-t)
  const r=max(1,rel.length()),u=Math.atan2(rel.dot(fwd),rel.dot(outside))
  const knit=pullover?1:.56
  const wave=7*ridge(t+28-17*sin(u)-9*s,17)+8*ridge(t-15+22*cos(u+.9),14)
    +7*ridge(t-56-26*sin(u+1.4)+14*s,16)+5*ridge(t-101+12*cos(3*u),11)
    +6*ridge(t-136-16*sin(u-.67),16)+2.2*sin(4*u-.012*y)
  const cuff=smooth((t-forearm+76)/29)
  const full=(1-cuff)*smooth((t+197)/108)
  const bulk=full*((pullover?6:-9)+knit*wave)+cuff*((pullover?34:29)-r+1.26*cos(t*.18))*.83
  const shrink=torso*smooth((1110-y)/166)
  const theta=Math.atan2(x/177,(z-25)/134),front=smooth((z+14)/76)
  const turn=bell((y-872)/65),bottom=smooth((955-y)/168)
  const crumple=(2.91*sin(9*theta+.012*y)+1.98*cos(16*theta-.009*y)+1.12*sin(27*theta+.002*y))
   +4.6*ridge(y-945-.23*x,22)+4.8*ridge(y-1003+.19*x,22)
  const skirt=(pullover?8+4*turn:1)+crumple+2*sin(.037*x)*bottom
  const neck=torso*smooth((y-1220)/90)*smooth((129-abs(x))/70)
  const y1=y-9*bottom+bottom*(3.3*sin(x*.039)+8*smooth((abs(x)-85)/62))
    -neck*(pullover?7+13*front:11+19*front)
  const drop=sleeve*(pullover?2:11)*full
  // The cotton shirttail is narrower than the knit above it and curves
  // up at the sides. Ease out the corners before the cloth follows the leg.
  const tail=torso*smooth((897-y)/89)
  const X=x+s*sleeve*bulk*rel.x/r+shrink*(sin(theta)*(179+skirt)-x)*.82-10*tail*sin(theta)
  const Y=y1+sleeve*bulk*rel.y/r-drop+tail*(16*sin(theta)**2+4*sin(2*theta+.6))
  const Z=z+sleeve*bulk*rel.z/r+shrink*(25+cos(theta)*(134+skirt)-z)*.78
   +torso*bell((y-1112)/103)*(pullover?3:-4)*front-8*tail*cos(theta)
  const light=1+.016*torso*crumple+.021*wave*full*sleeve-.088*cuff*sleeve-.08*bell((y-797)/14)
  col.setXYZ(i,light,light,light)
  p.setXYZ(i,X*.001,Y*.001,Z*.001)
  // Keep the rear yoke clear of the white V. Move the chart boundary
  // around the side seam outside the quarter-zip opening.
  const stripe=z<13||sleeve>.63
  const U=stripe?480+min(210,max(-210,X-sign(X)*sleeve*251)):min(223,max(-223,X))
  uv.setXY(i,(X+240)/960,(Y-748)/620)
  back[i]=stripe?U:-999
 }
 g.setAttribute('color',col);g.setAttribute('uv',uv)
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 settle(a,m,750)
 // Duplicate only UV seam vertices. Positions and skinning remain identical
 // on both sides, so the white inset cannot bleed across the shoulder.
 const ix=g.index.array,idx=[],refs=[],mapped=new Map()
 for(let j=0;j<ix.length;j+=3){
  const rear=(+(back[ix[j]]>-999)+ +(back[ix[j+1]]>-999)+ +(back[ix[j+2]]>-999))>=2
  for(let k=j;k<j+3;k++){
   const i=ix[k],key=i+(rear?p.count:0)
   if(!mapped.has(key)){mapped.set(key,refs.length);refs.push({i,rear})}
   idx.push(mapped.get(key))
  }
 }
 for(const [key,src] of Object.entries(g.attributes)){
  const attr=new T.BufferAttribute(new src.array.constructor(refs.length*src.itemSize),src.itemSize,src.normalized)
  refs.forEach(({i,rear},j)=>{
   attr.copyAt(j,src,i)
   if(key==='uv'){
    const X=p.getX(i)*1e3
    const u=rear?back[i]===-999?480+min(195,max(-195,X)):back[i]:min(229,max(-229,X))
    attr.setX(j,(u+240)/960)
   }
  })
  g.setAttribute(key,attr)
 }
 g.setIndex(idx)
 const mat=m.material
 mat.name=pullover?'Dzianina • kakao':'Bawełna • mleko'
 mat.vertexColors=true;mat.color.set('#ffffff')
 const tile=fabric(a.detail,pullover)
 mat.map=tile;mat.normalMap=null;mat.roughness=pullover?.96:.92
 mat.side=T.DoubleSide;mat.needsUpdate=true
 mat.addEventListener('dispose',()=>tile.dispose())
}

function collar(a,g){
 const dark=color('#351f20'),rib=color('#462b29'),chain=color('#938379'),shine=color('#cebeac')
 const m=form(a,'A02_Zamek','Stójka • suwak')
 const d=a.detail,N=[26,15,9,6][d],rows=d?3:6
 const hit=project(g,'y',p=>p.z>45&&abs(p.x)<87)
 const joint=name=>a.skeleton.bones.findIndex(b=>b.name===name)
 const neck=[[joint('Neck'),.74],[joint('Spine2'),.26]]
 function rail(s,t,off=0,h=0){
  const y=1143+t*177,x=s*(.303*(y-1145)+1+off)
  const [,,depth,w]=hit(x,min(y,1276),240,0,0,-1)
  const raised=smooth((y-1245)/73)
  return [x+s*raised*3,y,depth+4+h+raised*(15-off*.6),y>1290?neck:w]
 }
 for(const s of [-1,1]){
  m.panel(N,rows,(t,v)=>{
   const w=smooth((t-.53)/.47)
   const [x,y,z,bind]=rail(s,t,v*(11+24*w),1.6*sin(v*PI)+w*5)
   return [x,y-24*w*v,z-8*w*v,bind]
  },(t,v)=>v===1?dark:rib.clone().multiplyScalar(.77+.21*cos(v*5.7)))
  m.panel(N,1,(t,v)=>rail(s,t,v*2.7,.98),color('#634840'))
  if(!d)for(let i=0;i<39;i++)m.panel(1,1,(u,v)=>rail(s,(i+.62*u)/39,v*2.66,1.43),chain)
 }
 // Bias-cut standing collar wraps uninterrupted around the back of the neck.
 m.panel([32,19,12,8][d],rows,(u,v)=>{
  const t=.68+u*(2*PI-1.36),r=77+19*(1-v)+3*sin(6*t+v)
  return [sin(t)*r,1280+41*v+4*sin(3*t),7+cos(t)*(82+6*v),neck]
 },(u,v)=>rib.clone().multiplyScalar(.72+.21*v+.047*cos(u*34)))
 const [x,y,z,skin]=rail(1,0)
 oval(m,[x,y,z+1],[4.4,6,2.4],chain,d?6:10,skin)
 const pull=(u,v)=>{
  const k=u*PI*2
  return [x+sin(k)*(2.6+1.25*v),y-13+cos(k)*(7.8+1.3*v),z+4.4-1.65*cos(k),skin]
 }
 m.panel(d?7:15,1,pull,shine)
 return m.finish({roughness:.72})
}

function trousers(a,m){
 const g=m.geometry,{position:p}=g.attributes
 const col=new T.Float32BufferAttribute(new Float32Array(3*p.count),3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1e3,y=p.getY(i)*1e3,z=p.getZ(i)*1e3
  const side=sign(x),lat=abs(x)-(155-.079*y),leg=smooth((817-y)/160),bottom=smooth((315-y)/238)
  const ankle=3.7*ridge(y-132-.29*lat+.13*z-9*side,19)+3*ridge(y-180+.24*lat+7*side,23)
  const seam=2.2*ridge(y-486+.28*lat-22*side,25)+2.4*ridge(y-423-.27*lat+13*side,24)
  const dart=3*sin(.082*x+.003*y)-3.5*bell((lat-5)/10)
  const fold=leg*(ankle+seam+dart)
  const fork=bell(x/72)*bell((y-745)/156)
  const taper=leg*(.063+.081*bottom+.038*bell((y-449)/103))
  const X=x+side*(fold*.72*Math.tanh(lat/46)-taper*lat-4*fork*smooth(abs(x)/10))
  const Y=y-50*fork+bottom*(15+9*smooth((z+31)/109)+2*sin(.051*x))
  const Z=z+.81*fold*Math.tanh((z-18)/51)-.07*(z-21)*bottom
  const shade=.97+.021*fold-.12*fork-.13*smooth((y-707)/94)-.16*leg*bell((lat-79)/3.2)
  col.setXYZ(i,shade,shade,shade)
  p.setXYZ(i,.001*X,.001*Y,.001*Z)
 }
 g.setAttribute('color',col);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 metricUV(g);weave(m.material,'#352427',a.detail,true)
 m.material.map.name='Kinga • miękki diagonal'
 m.material.vertexColors=true;m.material.normalMap=null
}

export function clothes(a,{top,pants}){
 trousers(a,pants)
 const under=top.clone()
 under.geometry=top.geometry.clone();under.material=top.material.clone()
 shirt(a,under,false);shirt(a,top,true)
 const worn={geometry:top.geometry,material:top.material}
 const fit=({sweater})=>{
  const layer=sweater?worn:under
  top.geometry=layer.geometry;top.material=layer.material
  top.boundingSphere=top.boundingBox=null
 }
 a.attachments.add({reset(){},update(){},dispose(){
  fit({sweater:true});under.geometry.dispose();under.material.dispose()
 }})
 return {sweater:[collar(a,top.geometry)],fit}
}

