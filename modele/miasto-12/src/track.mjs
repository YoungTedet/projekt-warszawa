import {BufferGeometry,Float32BufferAttribute,Vector3,Quaternion,Color} from 'three'
import {physique} from './body.mjs'
import {pivot} from './sculpt.mjs'
import {fabrics} from './collection.mjs'
import {sleeveTape} from './tape.mjs'
import {jacket} from './patterns.mjs'

const {abs,min,max,sin,cos,hypot,exp,PI}=Math
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bell=x=>exp(-x*x)
const ridge=x=>bell(x)-.54*bell((x+1.23)*1.12)
const joints=['LeftForeArm','RightForeArm']

function hinge(sk,key){
 const bone=sk.getBoneByName(key)
 const local=sk.boneInverses[sk.bones.indexOf(bone.parent)].clone()
   .multiply(sk.boneInverses[sk.bones.indexOf(bone)].clone().invert())
 const bind=new Quaternion().setFromRotationMatrix(local).normalize()
 return ()=>smooth((bone.quaternion.angleTo(bind)-.095)/1.53)
}

// One weight per elbow. The neutral jacket has already been graded to
// this body. Both trims and the fabric follow the same displacement field.
function foldTargets(mesh,delta){
 const g=mesh.geometry,{position,normal}=g.attributes
 const tmp=new BufferGeometry(),bent=position.clone()
 for(let i=0;i<position.count;i++)bent.setXYZ(i,position.getX(i)+delta[i*3],
     position.getY(i)+delta[i*3+1],position.getZ(i)+delta[i*3+2])
 tmp.setAttribute('position',bent);tmp.setIndex(g.index);tmp.computeVertexNormals()
 const bn=tmp.attributes.normal
 const pos=[],norm=[]
 for(let side=0;side<2;side++){
  const p=new Float32BufferAttribute(new Float32Array(delta.length),3)
  const n=new Float32BufferAttribute(new Float32Array(delta.length),3)
  p.name=n.name='Sleeve_'+joints[side]
  for(let i=0;i<position.count;i++){
   if((position.getX(i)<0?1:0)!==side)continue
   p.setXYZ(i,delta[i*3],delta[i*3+1],delta[i*3+2])
   n.setXYZ(i,bn.getX(i)-normal.getX(i),bn.getY(i)-normal.getY(i),bn.getZ(i)-normal.getZ(i))
  }
  pos.push(p);norm.push(n)
 }
 g.morphTargetsRelative=true
 g.morphAttributes.position=pos;g.morphAttributes.normal=norm
 mesh.updateMorphTargets()
 return mesh.morphTargetInfluences
}

// Fair only the narrow trough at the elbow. Weld coincident points in
// the temporary adjacency graph so texture seams cannot split apart.
function softenElbow(g,weights,passes){
 const pos=g.attributes.position,ix=g.index.array
 const ids=new Map(),index=[],neighbours=[],points=[]
 for(let i=0;i<pos.count;i++){
  const key=pos.getX(i)+','+pos.getY(i)+','+pos.getZ(i)
  if(!ids.has(key)){
   ids.set(key,i)
   neighbours[i]=new Set()
   if(weights[i]>0)points.push(i)
  }
  index[i]=ids.get(key)
 }
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){
  const a=index[ix[i+k]],b=index[ix[i+(k+1)%3]]
  neighbours[a].add(b);neighbours[b].add(a)
 }
 const prev=pos.array.slice()
 for(let n=0;n<passes;n++){
  prev.set(pos.array)
  for(const a of points){
   let x=0,y=0,z=0,w=0
   for(const b of neighbours[a]){
    const dx=prev[b*3]-prev[a*3],dy=prev[b*3+1]-prev[a*3+1],dz=prev[b*3+2]-prev[a*3+2]
    const q=1/(.000015+dx*dx+dy*dy+dz*dz)
    x+=dx*q;y+=dy*q;z+=dz*q;w+=q
   }
   if(!w)continue
   const k=weights[a]/w
   pos.setXYZ(a,prev[a*3]+k*x,prev[a*3+1]+k*y,prev[a*3+2]+k*z)
  }
 }
 for(let i=0;i<pos.count;i++)if(i!==index[i])pos.copyAt(i,pos,index[i])
}

export function fitTrack({rig,sk,r,detail,underwear}){
 if(underwear||r.source!=='A03')return
 const {fit,hem,sleeve,shoulderDrop,collarHeight,cuffGather,tension}=r
 if(![fit,hem,sleeve,shoulderDrop,collarHeight,cuffGather,tension].some(Boolean)&&r.fabric==='original')return
 const textile=fabrics.find(x=>x.id===(r.fabric==='original'?'tricot':r.fabric))
 const body=physique(r,sk)
 const [hip,neck,arm,elbow,wrist]=['Hips','Neck','LeftArm','LeftForeArm','LeftHand'].map(k=>body.joint(k,pivot(sk,k)))
 const upper=elbow.clone().sub(arm),L=upper.length();upper.normalize()
 const lower=wrist.clone().sub(elbow),R=lower.length();lower.normalize()
 const bisector=lower.clone().add(upper).normalize()
 const {stiffness,thickness}=textile
 const amplitude=(1-.46*tension)*(.98-.55*stiffness)*(detail?.51:1)
 const room=(jacket.chest-jacket.waist)/(2*PI)
 const sleeveEase=(jacket.sleeve-jacket.cuff)/(2*PI)
 let panel,tape,coords
 const animated=[],angles=joints.map(k=>hinge(sk,k))
 const pt=new Vector3(),radial=new Vector3(),axis=new Vector3()
 const tint=r.topColor!=='#ffffff'&&r.fabric!=='original'?new Color(r.topColor):null
 rig.traverse(m=>{
  if(!m.isSkinnedMesh||!(m.name.startsWith('Krój_•_track')||m.name.startsWith('Stójka')||m.material.name==='07271e'))return
  const g=m.geometry,mat=m.material,p=g.attributes.position
  if(mat.name==='e5e3d6'){tape=m;return}
  if(m.name.startsWith('Krój')){panel=m;coords=new Float32Array(3*p.count)}
  const trim={'093327':.74,'051f18':.44,'0c4434':.93,'07271e':.46}[mat.name]
  if(tint&&trim)mat.color.copy(tint).multiplyScalar(trim)
  if(mat.name==='b7af92'){mat.roughness=.38;mat.metalness=.54}
  const elbowWeights=m===panel?new Float32Array(p.count):null
  const delta=new Float32Array(3*p.count)
  let moving=false
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=abs(x),side=Math.sign(x)
   const f=(y-hip.y)/(neck.y-hip.y)
   pt.set(a,y,z).sub(elbow)
   const along=pt.dot(bisector)
   const blend=smooth((along+.058)/.116)
   axis.copy(upper).lerp(lower,blend).normalize()
   const u=pt.dot(axis)
   radial.copy(pt).addScaledVector(axis,-u)
   const radius=radial.length()
   if(m===panel){
    const yz=hypot(axis.y,axis.z),shoulder=smooth((u+L+.018)/.066)
    const cross=(radial.y*axis.z-radial.z*axis.y)/yz
    const outer=radial.x*yz-axis.x*(axis.y*radial.y+axis.z*radial.z)/yz
    const arc=(a-arm.x+.061)*(1-shoulder)+(u+L+.061)*shoulder
    coords[3*i]=cross
    coords[3*i+1]=arc/(R+L+.061-jacket.cuffHeight+.008)
    coords[3*i+2]=outer*shoulder+(1-shoulder)*(y-arm.y)
   }
   if(radius>.00001)radial.divideScalar(radius)
   // Fade across the armpit, away from the torso. Stop at the actual
   // wrist. No displacement is ever applied to skin or to the skeleton.
   const sleeveMask=smooth((a-arm.x+.005)/.057)*smooth((.119-radius)/.054)*smooth((u+L+.021)/.090)
   const toCuff=R-u,band=jacket.cuffHeight
   const fabric=sleeveMask*smooth((toCuff-.006)/(band+.018))
   const upperPart=bell((u+L*.49)/.116),wristPart=bell((toCuff-band-.029)/.047)
   const around=radial.z*.87-radial.x*.31
   if(elbowWeights)elbowWeights[i]=.87*sleeveMask*(1-smooth((abs(along)-.019)/.085))
   const pinch=toCuff-band-.011+.015*around+.006*side*radial.x
   const ripple=amplitude*(.0045*ridge(pinch/.013)+.0037*ridge((pinch-.037+.018*around)/.016)
    +(.0034+.001*cuffGather)*ridge((pinch-.069-.012*around+.007*side)/.014)
    +.0026*ridge((u+.106-.013*around)/.019)+.0018*sin(58*u+5*around)*cos(3*radial.x+side))
   const ease=sleeveEase*(sleeve>=0?sleeve:-.38*abs(sleeve))
   const width=fabric*(ease*(.9+.08*upperPart)+thickness*.57+
    wristPart*(.003+.007*cuffGather)+ripple)
   const drop=.017*shoulderDrop*bell((u+L-.028)/.088)*smooth((a-.071)/.103)
   const torso=(1-sleeveMask)*(1-smooth((a-arm.x-.038)/.048))
   const waist=smooth((f-.044)/.174)*(1-smooth((f-.49)/.28))
   const bottom=1-smooth((f-.084)/.30)
   const front=(z-.018)/.112
   const sweep=(fit>=0?fit:.35*fit)*room*1.72
   const seam=smooth((a-.017)/.045)*smooth((.18-a)/.059)
   const crease=f-1.6*(a-.065)+.017*side
   const pocket=seam*(.0058*ridge((crease-.167)/.037)
     +.004*ridge((crease-.238+.025*side)/.045)
     +.0039*ridge((f+.93*a-.428)/.034))
   const drape=(.0025*sin(34*z+16*a+side+18*f)+.0023*sin(72*a-21*f)+pocket)*waist*amplitude
   const expansion=(sweep*waist+bottom*(.003+.005*max(0,hem)+max(0,fit)*.004)+drape+
      thickness*.5*(1-smooth((f-.61)/.23)))
   const collar=smooth((y-neck.y+.029)/.064)*(1-smooth((a-.064)/.037))
   const toHem=hem*(hem>0?.054:.029)*jacket.length
   // Allow room for the collar and gathered band over the second layer.
   const edge=collar*.0021*(1+.4*collarHeight)
   p.setXYZ(i,x+side*(radial.x*width+torso*(a/.143*expansion+edge*a/.075)),
    y+radial.y*width-drop+torso*(collar*jacket.collarHeight*.56*collarHeight-bottom*toHem),
    z+radial.z*width+torso*(front*expansion*(front>0?.47:.79)+edge*(z-.012)/.072))
   if(fabric<=0||abs(u)>.145)continue
   const inside=smooth((radial.z+.54)/1.17)
   const fold=amplitude*inside*(.006*ridge((u-.031+.024*radial.x)/.017)+
       .005*ridge((u+.025-.022*radial.x)/.016)+.004*ridge((u-.076-.014*radial.x)/.016))
   const pull=bell(u/.076)
   const radialMove=fabric*(fold+.0048*pull*(1-inside))
   delta[3*i]=side*radial.x*radialMove
   delta[3*i+1]=radial.y*radialMove
   delta[3*i+2]=radial.z*radialMove-.005*fabric*pull*inside
   moving=true
  }
  if(elbowWeights)softenElbow(g,elbowWeights,detail?1:6)
  p.needsUpdate=true
  g.computeVertexNormals()
  if(moving)animated.push(foldTargets(m,delta))
  g.computeBoundingSphere();g.computeBoundingBox()
 })
 if(tape&&panel)sleeveTape(panel,tape,coords)
 return ()=>{
  const l=angles[0](),r=angles[1]()
  for(const a of animated){a[0]=l;a[1]=r}
 }
}

