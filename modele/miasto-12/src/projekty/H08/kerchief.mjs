import * as T from 'three'
const {sin,cos,abs,min,max,exp,PI}=Math,tau=2*PI,sq=x=>x*x
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
export function kerchief(actor){
 const {detail}=actor,vertices=[],joints=[],weights=[],color=[],uv=[],triangles=[]
 const head=actor.skeleton.bones.findIndex(b=>b.name==='Head')
 const neck=actor.skeleton.bones.findIndex(b=>b.name==='Neck')
 const level=(a,b,c,d)=>[a,b,c,d][detail]
 function grid(nx,ny,fn){
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const [x,y,z,u,v,shade,warm=0]=fn(i/nx,j/ny)
   const id=vertices.length/3,low=.32*smooth((1.370-y)/.098)*smooth((.155-z)/.08)
   vertices.push(.984*x,y-.031,z+.003);uv.push(u,v)
   color.push(shade,shade*(1-warm*.21),shade*(1-warm*.46))
   joints.push(head,neck,0,0);weights.push(1-low,low,0,0)
   if(i&&j){
    const a=id-nx-2
    triangles.push(a,id,a+1,a,id-1,id)
   }
  }
 }
 // Rounded crown, opening over the brow, two biased folds gathering underneath
 // the chin. Analytic rim normals are approximated by a folded-back lining.
 function veil(u,v,lining=0){
  const y0=1.627-.29*v
  const s=min(1,max(0,(1.572-y0)/.207))
  const open=.849*(4*s*(1-s))**.495*(1+.045*sin(6.7*s))
  const a=open+(tau-2*open)*u
  const side=sin(a),front=cos(a),rear=(1-front)*.5
  const crown=Math.sqrt(max(.00014,1-sq(max(0,(y0-1.522)/.105))))
  const low=smooth((1.462-y0)/.126)
  const pinch=smooth((1.427-y0)/.081),near=smooth((front-.15)/.76)
  const width=abs(u-.5)*2
  const edge=(1-width)*.23
  const peak=exp(-sq((y0-1.589)/.057))*near*smooth(crown/.54)
  const curve=edge+.009*sin(2.84*a+6.6*v)+.012*sin(6*v+side)*sin(2.1*a)
  const fold=sin(9*a+2.6*v+sin(a*3+v))+.31*sin(19*a+.58+v*5)
  const ridge=.0034*cos(177*curve+4.3*s)*exp(-sq(edge/.055))
  const gather=exp(-sq((curve-.029)/.0056))+.45*exp(-sq((curve-.041)/.0048))
  const crease=crown*(.0032*fold+ridge+.0026*sin(5*a+4*v)-.006*gather)
  const wrap=exp(-sq((y0-1.446)/.066))
  const crownFit=smooth((y0-1.446)/.067)
  const snug=(.002+.008*low)*smooth((.47-front)/.42)
  const r=(.089+.010*wrap+.003*low-.011*pinch+.002*cos(6*v)-.006*crownFit-snug)*crown+crease
  const x=side*r+.001*low+.001*crown*sin(a*2+3.1*v)+.001*peak
  const z=.066+front*((.126-.024*rear-.011*low-.005*crownFit)*crown+crease)
   +.004*low+.003*sin(3*a)*v+.002*peak+.006*wrap*near
  const y=y0-.048*rear**3*low+.003*sin(4*a+v*3)*crown+.0036*low*side+.012*low*near
   +.020*low*(1-near)*side*side-.004*peak-.010*smooth((y0-1.47)/.143)
  const seam=exp(-sq((edge-.012)/.0025))+.66*exp(-sq((edge-.018)/.0019))
  const tone=.964+.056*fold+.063*sin(138*curve+2*s)-seam*.62-.15*low-.28*lining-.22*gather
  return [x*(1-.021*lining),y,z-.002*lining,u*3.1,v*1.72,tone,seam]
 }
 const cols=level(76,28,21,15)
 grid(cols,level(44,19,14,11),veil)
 // Close the tiny aperture at the pole without collapsing a row into
 // zero-area triangles. A shared centre keeps the top normals rounded.
 const pole=vertices.length/3
 vertices.push(0,1.58605,.069);uv.push(1.55,0);color.push(.94,.94,.94)
 joints.push(head,neck,0,0);weights.push(1,0,0,0)
 for(let i=0;i<cols;i++)triangles.push(pole,i,i+1)
 for(const side of [0,1])grid(1,level(44,19,14,11),(t,v)=>veil(side,v,t))
 // The binding winds over the two free ends. Its cross section is pinched
 // where one layer of cotton pulls over the other.
 grid(level(20,10,7,5),level(12,6,4,3),(u,v)=>{
  const a=tau*u,b=PI*(v-.5)*.993,f=cos(b)*(.98+.14*cos(3*a-b)+.09*sin(6*a+b))
  return [.007+.015*sin(a)*f+.005*sin(b),1.354+.011*sin(b)+.002*cos(a)*f,.192+.011*cos(a)*f,u*.45,v*.33,.91+.19*cos(3*a-b),.12]
 })
 for(const side of [-1,1])grid(level(18,8,6,4),level(17,8,5,3),(u,t)=>{
  const a=tau*u,w=sin(a),h=cos(a)
  const width=.004+.012*smooth(t*2.7)-.005*t
  const x=.007+side*(.003+t*(.033+side*.007)+.010*w*t*t)
  const y=1.354-(.054-.009*side)*t*t+w*width+side*.005*t+.006*sin(4*t+side)
  const z=.193+.006*sin(3*t+side)+.0011*h-.023*t*t+.004*sin(5*w+3*t)
  return [x,y,z,w*.26,.58*t,.99+.17*sin(5*w+3*t)-.12*t,.12]
 })
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',vertices,3],['normal',[],3],['color',color,3],['uv',uv,2],['skinWeight',weights,4]]){
  if(data.length)g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setIndex(triangles);g.computeVertexNormals()
 const material=new T.MeshStandardMaterial({name:'Chusta • bordo',color:'#411720',vertexColors:true,side:T.DoubleSide,roughness:.94})
 const m=new T.SkinnedMesh(g,material)
 m.bind(actor.skeleton,new T.Matrix4());m.name='H08_Chustka';m.frustumCulled=false
 m.castShadow=true;m.receiveShadow=true;actor.rig.add(m)
 actor.diagnostics.triangles+=triangles.length/3;actor.diagnostics.draws++
 return m
}
