import {form,color,smooth,project,line,oval,wrist} from '../C06/racing.mjs'
import {shield} from './shield.mjs'
const {abs,sin,cos,PI}=Math
export function equipment(a,{top}){
 const d=a.detail,sk=a.skeleton
 const ix=n=>sk.bones.findIndex(b=>b.name===n)
 const neck=ix('Neck'),torso=ix('Spine2')
 const scarf=form(a,'C07_Apaszka','Jedwab • nocna orbita')
 const ink=color('#231f24'),cream=color('#e4dfd1')
 const fabric=(u,v)=>ink.clone().multiplyScalar(.64+.46*sin(11*u+16*v)+.56*sin(17*v)**2)
 const rim=(u,v)=>v>.91||v<.09?cream:fabric(u,v)
 const bind=[[neck,.74],[torso,.26]]
 const at=(u,v)=>{
  const f=2*PI*u,fold=3*sin(13*v+3.1*cos(f))+1.7*sin(4*f+4*v)
  const t=1-v
  return [(52+20*t+fold)*sin(f),1344+38*v-17*cos(f)-8*t*cos(f),9+(55+17*t+fold)*cos(f),bind]
 }
 const n=[42,24,16,10][d]
 scarf.panel(n,d?6:15,at,rim)
 oval(scarf,[-4,1343,73],[16,18,16],fabric,d?9:18,bind)
 const surface=project(top.geometry,'y',p=>p.z>30&&abs(p.x)<130)
 for(const s of [-1,1]){
  scarf.panel([10,6,4,2][d],[18,10,6,4][d],(u,v)=>{
   const y=1348-(s>0?134:104)*v+13*(u-.5)*v
   const x=-5+s*(5+v*(s>0?18:24)+8*sin(PI*v))+(u-.5)*(22+25*sin(2.45*v))
   const root=smooth((1342-y)/47)
   const hit=surface(x,y,0,0,0,1,6+3*sin(6*u+2*v)+4*sin(11*u))
   const z=90+18*v+4*sin(8*u)
   return [x,y,z+(hit[2]+6-z)*root,root>.98?hit[3]:[[neck,.74*(1-root)],[torso,.26+.74*root]]]
  },(u,v)=>u<.07||u>.93||v>.94?cream:sin(10*u+8*v)>.91?color('#71645f'):fabric(u,v))
 }
 const hair=a.rig.getObjectByName('Hair_pony')
 const p=hair.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const tail=smooth((-z-.057)/.052),t=smooth((1.584-y)/.35)
  const wave=.011*sin(13*t+11*x+9*z)
  p.setXYZ(i,x+tail*(.052*t+wave),y+tail*(-.048+.073*t+.008*sin(54*x)),z+tail*(.018-.017*t+wave))
 }
 hair.geometry.computeVertexNormals();hair.geometry.computeBoundingSphere()
 const wisp=form(a,'C07_Wloski','Włosy • przy uszach')
 for(const s of [-1,1]){
  const count=[6,3,2,1][d]
  for(let i=0;i<count;i++){
   const k=i/(count+1)
   line(wisp,[[s*(52+6*k),1540,96-32*k],[s*65,1518,84-23*k],[s*69,1487,72-21*k],
    [s*(67+3*k),1464,72-24*k],[s*(71+3*k),1441-9*k,74-29*k]],u=>(1.92-k)*(1.02-u*u),color('#332123'),d?5:10,d?3:4)
  }
 }
 wisp.finish({roughness:.74})
 // A broad laugh lifts the cheeks and leaves just a little space under the incisors.
 const seen=new Set(),faces=[]
 a.rig.traverse(m=>{
  const d=m.morphTargetDictionary,w=m.morphTargetInfluences
  if(m.material?.name==='Zęby'){
   const pos=m.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    const upper=smooth((pos.getY(i)-1.405)/.01)*smooth((pos.getZ(i)-.107)/.018)
    pos.setY(i,pos.getY(i)-.00194*upper)
   }
  }
  if(d?.mouthSmile===undefined||seen.has(w))return
  seen.add(w);faces.push({d,w})
 })
 a.attachments.add({reset(){},update(){
  for(const {d,w} of faces){
   const joy=smooth((w[d.mouthSmile]-.2)/.39)
   const relax=joy*(1-smooth((w[d.jawOpen]-.25)/.29))
   w[d.jawOpen]+=.122*relax
   w[d.mouthUpperUp]=Math.min(1,w[d.mouthUpperUp]+.134*relax)
   for(const side of ['Left','Right']){
    const k=d['eyeSquint'+side]
    w[k]=Math.min(1,w[k]+.134*joy*(1-w[d['eyeBlink'+side]]))
   }
  }
 }})
 return {groups:{scarf:[scarf.finish({roughness:.57})],shades:[shield(a,false)],watch:[wrist(a,'Left','C07_Zegarek',true)]}}
}
