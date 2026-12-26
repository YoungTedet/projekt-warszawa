import {pivot} from '../../sculpt.mjs'
import {smooth,bell,ridge,form,color,project} from '../D15/cloth.mjs'
import {garment} from '../A07/gear.mjs'
import {CatmullRomCurve3,Vector3} from 'three'
const {abs,sign,sin,cos,PI}=Math,tau=2*PI

// Work on the instance only. The other skaters share the underlying
// clothing generator, but differ in neckline, proportions and grooming.
export function finish(a){
 const blonde=a.recipe.source==='B03',eye=pivot(a.skeleton,'LeftEye')
 const mesh=name=>a.rig.getObjectByName(name)
 const get=name=>{
  let found
  a.rig.traverse(m=>{if(m.material?.name===name)found=m})
  return found
 }
 const lash=get('Rzęsy')
 if(lash){
  lash.material.transparent=true;lash.material.opacity=blonde?.39:.57
  lash.material.depthWrite=false;lash.castShadow=false
 }
 const skin=get('Cera').geometry.attributes
 if(skin.color)for(let i=0;i<skin.position.count;i++){
  const p=skin.position,c=skin.color
  const dx=abs(p.getX(i))-eye.x,dy=p.getY(i)-eye.y
  const t=(blonde?.65:.43)*bell(dx/.025)*bell((dy+.003)/.019)*smooth((p.getZ(i)-eye.z+.044)/.043)
  for(let j=0;j<3;j++){
   const k=c.getComponent(i,j)
   c.setComponent(i,j,k+t*(1-k))
  }
 }
 const hair=mesh(blonde?'Hair_pony':'Hair_chignon')
 if(hair){
  const g=hair.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const temple=smooth((abs(x)-.038)/.031)*smooth((y-eye.y+.031)/.066)
   const crown=smooth((y-eye.y-.019)/.072)
   if(blonde){
    const pony=smooth((-z-.069)/.071)
    p.setXYZ(i,x*(1-.031*temple)+.014*pony*sin(28*y),y-.004*crown,z+.008*pony*sin(35*y+1))
   }else p.setXYZ(i,x*(1-.038*temple),y-.0028*crown,z-.002*crown*smooth((z-.024)/.052))
  }
  p.needsUpdate=true;g.computeBoundingSphere()
 }
 if(blonde){
  const l=mesh('B03_Pasma')
  if(l){
   l.material.color.setHex(0xc0ad9b)
   const g=l.geometry,p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const root=smooth((y-eye.y-.007)/.046)
    const tuck=root*smooth((abs(x)-.038)/.014)*smooth((z-.066)/.025)
    const rear=smooth((y-eye.y+.022)/.046)*smooth((.043-z)/.028)
    p.setXYZ(i,x*(1-.20*root-.13*rear),y+.009*root+.023*rear,z-.016*root-.013*tuck)
   }
   p.needsUpdate=true;g.computeBoundingSphere()
  }
  const g=mesh('Krój_•_jorts').geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=abs(x)
   const amount=smooth((.824-y)/.174)*smooth((y-.377)/.184)
   const outer=smooth((w-.082)/.118)
   const ease=.017*outer*amount
   const crease=.003*ridge(y-.505-.26*w,.019)+.003*ridge(y-.414+.24*w,.023)
   p.setXYZ(i,x-sign(x)*(ease-outer*crease),y-.021*amount*bell(w/.066),
    z+(crease-.005*amount)*Math.tanh((z-.022)/.055))
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()
 }
 // Ease the underlayer back underneath the independent shoulder trim.
 const top=mesh(blonde?'Krój_•_bra':'Krój_•_croptank')
 const p=top.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const tuck=smooth((y-eye.y+.247)/.045)*smooth((abs(x)-.059)/.034)
  p.setXYZ(i,x*(1-.083*tuck),y-.005*tuck,z-.004*sign(z-.013)*tuck)
 }
 p.needsUpdate=true;top.geometry.computeBoundingSphere()
 if(a.detail<2)accents(a,blonde,eye)
 return a
}

function accents(a,blonde,eye){
 const id=a.recipe.source
 const hair=garment(a,'Skronie','Kosmyki • skronie','',{roughness:.65})
 const shade=blonde?[0xb79059,0xceae72,0xe3c68d]:[0x4c382d,0x795b43,0x997356]
 const Y=eye.y*1000
 for(const s of [-1,1]){
  const n=a.detail?2:6
  for(let j=0;j<n;j++){
   const delta=3*sin(j*2.7),lift=s*3
   const path=new CatmullRomCurve3((blonde?[
    [18+delta,74,89],[40+delta,63,109],[62,43,91+delta],[73,22+lift,73],
    [76+delta,2,63],[71,-26+lift,69],[80+delta,-51+2*lift,77],[83,-66-6*j,66]
   ]:[
    [11,76,97],[36,61,94],[59,42,82],[67,29+delta,75],
    [71+delta*.37,8,66],[74+delta*.41,1,55],[72,-19+2*delta,56]
   ]).map(([x,y,z])=>new Vector3(s*x,Y+y,z)))
   hair.thread(a.detail?10:21,a.detail?3:5,t=>[...path.getPoint(t).toArray()],
    t=>(j===0?blonde?3.5:2:1.04)*(1-.98*t**1.25),shade[j%3])
  }
 }
 const m=hair.build()
 m.name=id+'_Skronie';delete m.userData.marta
 // Follow the moving front of the ribbed hem with the same skin weights.
 const top=a.rig.getObjectByName(blonde?'Krój_•_bra':'Krój_•_croptank')
 const ray=project(top.geometry,'y',v=>v.z>27),lo=top.geometry.boundingBox.min.y*1000
 const tape=form(a,id+'_Obszycie','Obszycie • dół')
 for(const edge of [8,12]){
  tape.panel(a.detail?12:26,1,(u,v)=>{
   const x=146*(u-.5),y=lo+edge+v*1.25+.00068*x*x
   return ray(x,y,230,0,0,-1,-1.7)
  },color(blonde?'#36323d':'#3e3d50'))
 }
 tape.finish()
}
