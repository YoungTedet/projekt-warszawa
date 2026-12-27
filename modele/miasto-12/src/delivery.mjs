import * as T from 'three'
import {batch,point} from './bikes.mjs'
import {surfaceFit} from './surface-fit.mjs'

const ink=0x172128,teal=0x10615f,pine=0x15494c,ochre=0xffb625,trim=0xffda73,reflect=0xd4e5e3
// The insulated shell keeps its shape. Only the two webbing strips borrow
// skin weights from the hoodie. Both parts share a single draw and no atlas.
export function mountDelivery(actor){
 const l=actor.detail,near=l<2
 const b=batch(new T.Group(),'Pęd • torba termiczna',{roughness:.82,metalness:.035})
 const chest=actor.skeleton.bones.findIndex(bone=>bone.name==='Spine2')
 const contact=surfaceFit(actor,m=>/^(Góra • hoodie|111a28)$/.test(m.material.name),970,1450,208)
 const influence=[]
 const steps=[2,2,1,1][l],n=4*(steps+1)
 function shell(profiles){
  if(l>1)profiles=[profiles[0],profiles[2],profiles.at(-3),profiles.at(-1)]
  b.grid(profiles.length-1,n,(u,v,i,j)=>{
   const [y,w,d,r,tint]=profiles[i],a=Math.floor(j/(steps+1)),theta=(a+j%(steps+1)/steps)*Math.PI/2
   return [point((a===0||a===3?1:-1)*(w-r)+r*Math.cos(theta),y,
    -278+(a<2?1:-1)*(d-r)+r*Math.sin(theta)),tint]
  },true)
 }
 // Padded shoulder straps. Samples fan from the back over the shoulders
 // and down the front, then return to a buckle at each hip.
 const path=[[106,1286,-148],[107,1352,-82],[116,1406,-46],[122,1418,5],[122,1404,53],[119,1367,81],
  [111,1300,123],[108,1240,166],[115,1176,167],[131,1120,156],[158,1086,127],[180,1068,72],[181,1051,10],[156,1024,-76],[125,1018,-147]]
 for(const s of [-1,1]){
  const rail=new T.CatmullRomCurve3(path.map(([x,y,z])=>point(s*x,y,z)))
  const rows=[35,23,14,10][l],segments=near?8:4
  b.grid(rows,segments,(u,v,i,j)=>{
   const p=rail.getPointAt(u),t=rail.getTangentAt(u)
   const across=point(s,0,0).lerp(point(0,1,0),T.MathUtils.smoothstep(u,.59,.79))
   across.addScaledVector(t,-t.dot(across)).normalize()
   const out=across.clone().cross(t).multiplyScalar(-s)
   const [edge,h]=near?[[1,-3],[1,3],[.86,5],[.64,6],[-.64,6],[-.86,5],[-1,3],[-1,-3]][j]:[[1,-2],[1,5],[-1,5],[-1,-2]][j]
   p.addScaledVector(across,edge*(22-8*T.MathUtils.smoothstep(u,.58,.68)))
   const snap=u>.055&&u<.79?contact(p,out,43):null
   if(snap)p.addScaledVector(out,Math.max(-4,snap.point.clone().sub(p).dot(out))+5)
   influence.push(snap?.weights??[[chest,1]])
   const patch=near&&i===Math.round(rows*.443)&&Math.abs(edge)<.86
   return [p.addScaledVector(out,h),patch?reflect:Math.abs(edge)>.9?ink:0x303940]
  },true)
 }
 shell([[947,1,1,.4,ink],[947,164,132,22,ink],[957,177,142,24,ink],[981,180,144,24,ink],
  [986,180,144,24,pine],[1020,180,144,24,teal],[1222,180,144,24,teal],[1260,179,144,24,pine],[1270,167,133,16,pine]])
 shell([[1225,181,145,22,ink],[1231,184,148,25,ink],[1235,184,148,25,ochre],[1283,184,148,25,ochre],
  [1296,177,141,23,trim],[1299,165,129,20,ochre],[1299,1,1,.5,ochre]])
 // The rear mark is a winged P cut from reflective vinyl.
 function mark(x0,y0,x1,y1,w0,w1,col){
  b.grid(1,1,(u,v)=>[point(-x0+(x0-x1)*u-w0*v-(w1-w0)*v*u,y0+(y1-y0)*u,-423.8),col])
 }
 mark(-39,1066,-20,1174,26,26,reflect)
 mark(-20,1174,-16,1190,71,55,reflect)
 mark(26,1174,39,1190,33,11,reflect)
 mark(21,1138,26,1174,35,33,reflect)
 mark(-6,1114,-3,1138,30,51,reflect)
 mark(-86,1160,-102,1174,51,70,ochre)
 mark(-77,1136,-88,1150,38,53,ochre)
 if(l<3){
  // Ventilated pads bridge the narrow gap between shell and lower back.
  b.box(0,1117,-116,250,247,45,ink)
  b.box(0,1017,-423,316,10,3,reflect)
  for(const s of [-1,1]){
   b.box(181*s,1017,-278,3,10,244,reflect)
   b.box(s*125,1185,-424,21,79,6,ink)
   b.box(s*125,1182,-430,30,29,9,0x354246)
   b.box(s*125,1187,-435,22,5,3,ink)
   if(near){
    b.box(s*125,1147,-427,17,17,3,ochre)
    b.box(s*153,1114,-422,3,194,3,pine)
    b.box(s*103,1136,-103,57,263,55,0x24313a)
    b.box(s*181,1179,-278,3,12,236,pine)
    b.box(s*181,1050,-278,3,3,238,pine)
    b.box(s*181,1043,-278,3,3,238,pine)
    b.box(s*181,1101,-381,3,148,5,pine)
    b.box(s*181,1101,-176,3,148,5,pine)
    b.box(s*183,1175,-244,4,10,66,ochre)
    b.box(s*183,1175,-295,4,10,18,reflect)
   }
  }
 }
 if(near){
  b.pipe([[-67,1298,-278,12,4],[-49,1324,-278,12,5],[49,1324,-278,12,5],[67,1298,-278,12,4]],ink,6,point(0,0,1))
  b.box(0,1244,-426,315,3,3,0xdc8619)
  b.box(-100,1245,-430,13,9,6,0xc0c1ba)
  b.box(-104,1230,-435,6,29,4,ink)
 }
 const raw=b.build(),g=raw.geometry,count=g.attributes.position.count
 const bones=new T.Uint16BufferAttribute(new Uint16Array(count*4),4)
 const weights=new T.Float32BufferAttribute(new Float32Array(count*4),4)
 for(let i=0;i<count;i++){
  const bind=influence[i]??[[chest,1]]
  bind.forEach(([joint,w],j)=>{bones.setComponent(i,j,joint);weights.setComponent(i,j,w)})
 }
 g.setAttribute('skinIndex',bones);g.setAttribute('skinWeight',weights)
 const mesh=new T.SkinnedMesh(g,raw.material)
 mesh.bind(actor.skeleton,new T.Matrix4())
 mesh.name='B07_Plecak';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
 actor.rig.add(mesh);actor.diagnostics.draws++;actor.diagnostics.triangles+=g.index.count/3
 return mesh
}
