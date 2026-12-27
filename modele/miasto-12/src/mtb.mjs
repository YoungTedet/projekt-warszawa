import * as T from 'three'
const V=(x,y,z)=>new T.Vector3(x,y,z),{PI,sin,cos,abs}=Math
const TAU=2*PI
// Bespoke wide, oblique logotype. No web fonts or browser font metrics.
const alphabet={
 S:['12,0 12,2 3,2 3,4 10,4 12,6 12,8 10,10 0,10 0,8 9,8 9,6 2,6 0,4 0,2 2,0'],
 '-':['0,4 6,4 6,6 0,6'],
 W:['0,0 3,0 4,7 6,0 9,0 11,7 12,0 15,0 13,10 9.5,10 7.5,4 5.5,10 2,10'],
 R:['0,10 0,0 10,0 12,2 12,5 9.5,6.6 12,10 8,10 5.4,6.8 3,6.8 3,10','3,2 3,4.7 8.5,4.7 9,4.2 9,2.6 8.5,2'],
 O:['0,2 2,0 10,0 12,2 12,8 10,10 2,10 0,8','3,2.6 3.6,2 8.4,2 9,2.6 9,7.4 8.4,8 3.6,8 3,7.4'],
 T:['0,0 12,0 12,2.5 7.6,2.5 7.6,10 4.4,10 4.4,2.5 0,2.5'],
 K:['0,0 3,0 3,4 8,0 12,0 6.3,4.9 12,10 7.7,10 3,5.9 3,10 0,10'],
 I:['0,0 3,0 3,10 0,10']
}
function enamel(detail){
 if(!globalThis.document)return null
 const canvas=document.createElement('canvas'),s=detail?.5:1
 canvas.width=1024*s;canvas.height=256*s
 const ctx=canvas.getContext('2d')
 ctx.scale(s,s)
 const varnish=ctx.createLinearGradient(0,0,0,256)
 for(const [a,c] of [[0,'#665282'],[.11,'#1c9a95'],[.32,'#178b83'],[.67,'#066664'],[.92,'#373963'],[1,'#67457d']])varnish.addColorStop(a,c)
 ctx.fillStyle=varnish;ctx.fillRect(0,0,1024,256)
 ctx.save();ctx.translate(108,182);ctx.transform(8.7,0,3,-10.9,0,0)
 ctx.fillStyle='#cef1dc'
 for(const char of 'S-WROTKI'){
  let width=0
  ctx.beginPath()
  for(const polygon of alphabet[char]){
   for(const [i,pair] of polygon.split(' ').entries()){
    const [x,y]=pair.split(',').map(Number)
    width=Math.max(width,x)
    if(i===0)ctx.moveTo(x,10-y);else ctx.lineTo(x,10-y)
   }
   ctx.closePath()
  }
  ctx.fill('evenodd');ctx.translate(width+1.25,0)
 }
 ctx.restore()
 ctx.fillStyle='#ab9cdf'
 for(let i=0;i<3;i++){ctx.beginPath();const x=945+i*12;ctx.moveTo(x,45);ctx.lineTo(x+7,45);ctx.lineTo(x-31,198);ctx.lineTo(x-38,198);ctx.fill()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
function downtube(frame,level){
 const base=V(0,.293,0),tip=V(0,.7836,.424)
 const d=tip.clone().sub(base).normalize(),n=V(0,d.z,-d.y)
 const p=[],uv=[],ix=[],sides=[10,7,5,4][level]
 // Two independent faces with the same lettering read left-to-right.
 for(const side of [-1,1]){
  const offset=p.length/3,rows=level<2?[0,.14,.81,.94,1]:[0,1]
  for(const [i,t] of rows.entries()){
   const r=.031+.006*Math.cos(t*TAU)+.005*t
   for(let j=0;j<=sides;j++){
    const a=PI*(j/sides-.5)
    const v=base.clone().lerp(tip,t).addScaledVector(n,r*sin(a))
    v.x=side*cos(a)*r*.92
    p.push(...v.toArray());uv.push(side<0?t:1-t,j/sides)
    const k=offset+i*(sides+1)+j
    if(i&&j)ix.push(k-sides-2,k-1,k,k-sides-2,k,k-sides-1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 const map=enamel(level)
 const m=new T.Mesh(g,new T.MeshStandardMaterial({name:'S-WROTKI • lakier',color:map?0xffffff:0x187c78,map,metalness:.43,roughness:.27,side:T.DoubleSide}))
 m.name='S-WROTKI';m.castShadow=m.receiveShadow=true;frame.add(m)
 return map
}
function frameParts(frame,level){
 const p=[],ix=[],color=[]
 function rod(a,b,r,s,tint,segments=level?5:9){
  const n=b.clone().sub(a).normalize()
  const e=V(0,0,1)
  if(abs(n.z)>.92)e.set(1,0,0)
  e.cross(n).normalize()
  const f=n.clone().cross(e)
  const rgb=new T.Color(tint)
  const off=p.length/3
  for(let k=0;k<segments;k++){
   const angle=TAU*k/segments
   const off1=off+k*2,off2=off+2*((k+1)%segments)
   for(const [point,size] of [[a,r],[b,s]]){
    const v=point.clone().addScaledVector(e,cos(angle)*size).addScaledVector(f,sin(angle)*size)
    p.push(...v.toArray());color.push(...rgb.toArray())
   }
   ix.push(off1,off2,off1+1,off1+1,off2,off2+1)
  }
 }
 const black=0x20212a,steel=0x9b9ba0,teal=0x158780,gold=0xb0996e
 const seat=V(0,.77,-.115),head=V(0,.894,.382)
 rod(seat,head,.016,.024,teal)
 rod(V(0,.293,0),V(0,.8,-.121),.018,.017,teal)
 rod(V(0,.786,-.118),V(0,.992,-.183),.015,.014,black)
 rod(V(0,.793,-.121),V(0,.805,-.125),.021,.021,black)
 rod(V(0,.7836,.424),V(0,.913,.374),.036,.028,teal)
 rod(V(0,.912,.375),V(0,.929,.369),.028,.025,black)
 rod(V(-.055,.758,.44),V(.055,.758,.44),.022,.022,black)
 for(const s of [-1,1]){
  rod(V(s*.058,.348,-.431),V(s*.012,.733,-.106),.009,.013,teal)
  rod(V(s*.058,.348,-.431),V(s*.036,.293,0),.012,.017,teal)
  const foot=V(s*.052,.348,.624),crown=V(s*.051,.764,.438)
  const at=t=>foot.clone().lerp(crown,t)
  rod(foot,at(.72),.019,.024,black)
  rod(at(.71),at(.745),.026,.026,black)
  rod(at(.742),crown,.016,.016,0x535360)
  if(level>1)continue
  rod(at(.946),at(.969),.020,.020,gold)
  rod(V(s*.17,1.108,.368),V(s*.31,1.118,.364),.014,.016,black)
  rod(V(s*.22,1.116,.37),V(s*.31,1.10,.412),.006,.004,black)
  // Housing curves around the head tube, below the brake levers.
  const path=new T.CatmullRomCurve3([V(s*.215,1.115,.374),V(s*.10,1.046,.478),V(-s*.041,.955,.452),V(-s*.02,.893,.386)])
  let prev=path.getPoint(0)
  for(let i=1;i<=7;i++){const next=path.getPoint(i/7);rod(prev,next,.0024,.0024,black,4);prev=next}
 }
 // Bottle cage, shoulder and cap.
 rod(V(0,.383,.017),V(0,.407,.033),.037,.038,black)
 rod(V(0,.494,.085),V(0,.512,.099),.036,.036,0x303f36)
 rod(V(0,.541,.117),V(0,.558,.13),.038,.036,0x434d36)
 rod(V(0,.556,.128),V(0,.568,.137),.036,.036,0x283733)
 if(!level){
  for(let i=0;i<9;i++){
   const x=-.04-.004*i,r=.076-.0056*i
   rod(V(x,.348,-.431),V(x-.002,.348,-.431),r,r,i%2?steel:0x45454a,16)
  }
  rod(V(-.073,.367,-.43),V(-.078,.238,-.402),.015,.011,black)
  rod(V(-.077,.238,-.402),V(-.072,.22,-.336),.01,.012,black)
  for(const [y,z] of [[.244,-.402],[.22,-.336]])rod(V(-.09,y,z),V(-.063,y,z),.023,.023,black)
  rod(V(-.068,.2,0),V(-.068,.197,-.339),.004,.003,steel,4)
  // A low-profile computer and its stem clamp.
  rod(V(0,1.10,.366),V(0,1.146,.372),.021,.023,black)
  rod(V(0,1.144,.372),V(0,1.161,.377),.041,.039,0x282e30,6)
  rod(V(0,1.16,.377),V(0,1.161,.377),.038,.0001,0x5e7477,6)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(ix);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({name:'MTB • osprzęt',side:T.DoubleSide,vertexColors:true,metalness:.44,roughness:.36}))
 m.name='Widelec i rama';m.castShadow=m.receiveShadow=true;frame.add(m)
}
// Keep the native wheel and crank pivots. Replace the old frame with
// a sloping hardtail, including the cassette, fork and bottle cage.
export function finishMTB(bike,level){
 const frame=bike.getObjectByName('Rama_·_mtb')
 const painted=frame.children.find(m=>m.material?.name==='Lakier')
 painted.removeFromParent();painted.geometry.dispose();painted.material.dispose()
 for(const m of frame.children){
  if(m.material?.name==='Bidon')m.material.color.set('#596240')
 }
 for(const name of ['Tylne_koło','Przednie_koło']){
  const wheel=bike.getObjectByName(name)
  for(const m of wheel.children){
   if(m.material.name==='Oplot')m.material.color.set('#b38056')
   if(m.material.name!=='Guma')continue
   const g=m.geometry,p=g.attributes.position
   const dye=new T.Color(),cols=[]
   for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getY(i),p.getZ(i)),x=abs(p.getX(i))
    dye.set(r>.333||x<.013?0x1e1b21:r>.31?0xb4835d:0x996c49)
    cols.push(...dye.toArray())
   }
   g.setAttribute('color',new T.Float32BufferAttribute(cols,3));m.material.color.set(0xffffff);m.material.vertexColors=true
  }
 }
 frameParts(frame,level)
 return downtube(frame,level)
}

