import {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,DoubleSide} from 'three'
const {abs,min,max,sin,cos,exp,PI}=Math
const TAU=2*PI
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>exp(-x*x)

// All surfaces are built in the actor's neutral frame. A section through
// the neck roll is closed, with its top folded back down onto the neck.
function weave(){
 const vertices=[],joints=[],weights=[],color=[],uv=[],triangles=[]
 function grid(nx,ny,fn,reverse=false){
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const [x,y,z,u,v,shade]=fn(i/nx,j/ny)
   const id=vertices.length/3
   vertices.push(x,y,z);uv.push(u,v)
   color.push(.98*shade,shade,1.015*shade)
   const neck=.52*smooth((y-1.42)/.121),hip=.25*smooth((1.109-y)/.162)
   const low=(1-hip)*.72*smooth((1.231-y)/.16)
   const torso=(1-low-hip)*.63*smooth((1.271-y)/.126)
   if(neck){
    joints.push(3,4,0,0);weights.push(1-neck,neck,0,0)
   }else{
    joints.push(3,2,1,0);weights.push(1-torso-low-hip,torso,low,hip)
   }
   if(i&&j){
    const a=id-nx-2
    if(reverse)triangles.push(a,id,a+1,a,id-1,id)
    else triangles.push(a,a+1,id,a,id,id-1)
   }
  }
 }
 function replace(m){
  const g=new BufferGeometry()
  for(const [name,data,size] of [['position',vertices,3],['color',color,3],['uv',uv,2],['skinWeight',weights,4]])
   g.setAttribute(name,new Float32BufferAttribute(data,size))
  g.setAttribute('skinIndex',new Uint16BufferAttribute(joints,4))
  g.setIndex(triangles);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  m.geometry.dispose();m.geometry=g
  const mat=m.material
  mat.vertexColors=true;mat.roughness=1;mat.metalness=0;mat.side=DoubleSide
  mat.color.set(mat.name==='636870'?'#5f6563':'#7f8583')
  mat.needsUpdate=true
 }
 return {grid,replace}
}
export function wrapScarf(actor){
 const wool=actor.rig.getObjectByName('Edmund_Szal'),fringe=actor.rig.getObjectByName('Edmund_Frędzle')
 if(!wool)return
 const roll=weave(),ends=fringe?weave():roll
 const level=actor.detail
 const count=(near,mid,far,tiny)=>[near,mid,far,tiny][level]
 // Inner turn, then a second swathe crossing it on the bias. Both turn
 // in below the jaw, preventing a visible well behind the chin.
 roll.grid(count(78,36,22,18),count(26,12,8,6),(u,v)=>{
  const a=TAU*(u-.5),f=max(0,cos(a)),s=sin(a)
  const b=TAU*(v-.5),h=sin(b)
  const front=f**1.36
  const level=1.509-.044*front-.006*s-.003*sin(2*a+.94)
  const y=level+h*(.036-.005*f)+.0031*sin(3*a+1.6*h)
  const fold=h-.23*sin(2*a+.9)-.15*cos(3*a-1.3*h)
  const ridge=.004*cos(6.7*fold)-.0025*bell((fold-.26)/.13)+.0022*sin(5*a+2*h)
  const r=.090+.023*cos(b)+ridge-.010*max(0,h)**3
  const x=s*(r+.004*front)
  const z=.021+cos(a)*(r+.021*front-.014*max(0,-cos(a)))
  return [x,y,z,9.6*u,v*2.2,.85+.12*h-.23*bell((fold-.39)/.22)-.20*max(0,-cos(b))]
 })
 roll.grid(count(62,28,18,14),count(22,10,8,6),(u,v)=>{
  const a=(u-.5)*4.41,ca=cos(a),f=max(0,ca),s=sin(a)
  const b=TAU*(v-.5),h=sin(b),t=smooth((2.21-abs(a))/.84)
  const f1=h+.23*cos(2.6*a-.74)+.13*sin(3*a+2*h)
  const crease=bell((f1-.33)/.18)+.65*bell((f1+.56)/.17)
  const gather=bell((a-.084)/.64)
  const y=1.497-.058*f**1.46+.020*s*t+.004*sin(2.1*a-.76)-.011*gather
    +(.026*h+.006*gather*h+.003*sin(2*a+2*h))*t
  const r=.094+.015*cos(b)*t-.0048*crease+.004*sin(a*2.7+.3)-.016*(1-t)
  const x=s*(r+.011*t+.002*sin(6*a+h))
  const ridge=bell((h+.21-.29*sin(a*3.1))/.4)
  const z=.028+ca*(r+.029*f+.004*sin(2*a+h))
    +gather*(.009+.009*ridge)*(.68+.32*cos(b))
    +.027*smooth((abs(x)-.043)/.047)*bell((y-1.444)/.047)*smooth((ca-.08)/.25)
  return [x,y,z,u*7,v*2.2,t*(.86+.10*h-.21*crease+.12*gather*ridge)-.20*max(0,-cos(b))+.37*(1-t)]
 })
 // The two tails leave the same loose loop. Their centre lines diverge
 // below the knot, then fold back together over the chest.
 function panel(short,a,t){
  const u=sin(a),side=cos(a),phase=short?2.36:-.37
  const expand=smooth(t/.56),free=smooth((t-.58)/.42)
  const width=short?.031+.013*expand:.031+.035*expand
  const x0=short?.011+.032*expand+.009*sin(4*t):-.007+.018*sin(4.4*t+.45)-.006*free
  const x=x0+u*(width+.005*sin(t*7+phase))+.003*sin(u*4+7*t+phase)
  const y=1.438-(short?.262:.432)*t+u*(.016*sin(3*t+phase)-.010*free)
   +.007*free*sin(3*u+phase)+.0017*sin(6*u+7*t)
  const profile=.163+.071*smooth((1.386-y)/.305)+.007*smooth((1.137-y)/.153)
  const f=sin(4.7*u+4.3*t+phase)+.40*sin(9.8*u+1.8*t+phase)+.22*cos(14*u-3*t)
  const loft=.010*f*(.80+.20*sin(5*t))+.0042*side
  const z=profile+loft-(short?.011:.000)+.008*sin(3*t)*expand
    +.018*smooth((abs(x)-.043)/.035)*bell((y-1.262)/.056)
    -.006*u*u+.005*free*cos(6*u+phase)-.030*(1-smooth(t/(short?.23:.16)))
  const light=(short?.76:.96)+.081*f-.12*u*u-.20*(1-smooth(t/.14))-.15*bell((t-.978)/.013)
  return [x,y,z,((u+1)*width+.01*t)*16,t*(short?3.7:6.17),light]
 }
 for(const short of [true,false]){
  roll.grid(count(34,14,10,8),count(28,12,8,6),(u,t)=>panel(short,TAU*(u-.5),t),true)
  // Connect both sides at the turned hem.
  roll.grid(count(17,7,5,4),1,(u,v)=>panel(short,v?PI-(u-.5)*PI:(u-.5)*PI,1))
  const n=count(short?25:31,9,5,3)
  for(let i=0;i<n;i++){
   const u=(i+.52)/n
   const [x,y,z]=panel(short,Math.asin(2*u-1),1)
   const len=.014+.013*(.5+.5*cos(i*11.3))+.006*sin(i*3.7)
   ends.grid(count(4,3,3,3),count(4,2,1,1),(angle,v)=>{
    const a=angle*TAU,r=(level?.0026:.0016)*(1-.67*v)
    return [x+r*sin(a)+.002*sin(6*v+2*i)*v+.005*sin(i*2.1)*v,
      y+.002-len*v,z+r*cos(a)-.003*v+.004*sin(i*7+v)*v,angle,v,.79+.18*sin(i*5.7)]
   },true)
  }
 }
 roll.replace(wool)
 if(fringe)ends.replace(fringe)
}
