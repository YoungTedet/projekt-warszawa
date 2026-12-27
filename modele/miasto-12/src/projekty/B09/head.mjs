import * as T from 'three'
import {form,smooth,bell} from '../D15/cloth.mjs'
import {moustache} from '../../moustache.mjs'
import {wool} from './fabric.mjs'
const {abs,min,max,sin,cos,hypot,PI}=Math,tau=2*PI
const cropped=new WeakMap()
const brim=a=>11+15*cos(a)+2.5*sin(a)-6*max(0,-cos(a))

export function wearBeanie(actor,on){
 const {hair,under,free}=cropped.get(actor)
 const g=on?under:free
 actor.diagnostics.triangles+=(g.index.count-hair.geometry.index.count)/3
 actor.diagnostics.hairTriangles=g.index.count/3
 hair.geometry=g;hair.boundingBox=hair.boundingSphere=null
}

function comb(actor,hair,y0,z0){
 const free=hair.geometry,under=free.clone(),p=free.attributes.position,q=under.attributes.position
 const keep=new Uint8Array(p.count)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000-y0,z=p.getZ(i)*1000-z0
  const a=Math.atan2(x/86,z/106),base=brim(a)
  const r=hypot(x/87,z/107),lower=smooth((base-y+9)/41)
  const tail=smooth((-y-12)/106)
  const turn=2.3*sin(7*a+.013*y)*lower+2.6*tail*sin(16*a-.024*y)
  const r1=min(1,(1.04+.045*lower)/max(.04,r))
  const r2=min(r1,(.86+.21*lower)/max(.04,r))
  const fall=y+lower*3.1+tail*(30+3*sin(13*a))
  p.setXYZ(i,.001*(x*r1*(1-.23*tail)+turn),.001*(y0+fall),.001*(z0+z*r1*(1-.051*tail)))
  q.setXYZ(i,.001*(x*r2*(1-.17*tail)+turn),.001*(y0+min(base+13,fall+tail*15)),.001*(z0+z*r2*(1-.09*tail)))
  keep[i]=y<base+9
 }
 const list=[],ix=free.index.array
 for(let i=0;i<ix.length;i+=3)if(keep[ix[i]]||keep[ix[i+1]]||keep[ix[i+2]])list.push(ix[i],ix[i+1],ix[i+2])
 under.setIndex(list)
 for(const g of [free,under]){g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()}
 cropped.set(actor,{hair,free,under})
 actor.attachments.add({reset(){},update(){},dispose(){(hair.geometry===under?free:under).dispose();cropped.delete(actor)}})
 wearBeanie(actor,true)
}

function hat(a,y0,z0){
 const d=a.detail,m=form(a,'B09_Czapka','Dzianina • grafit')
 const rings=[[-1,71,91],[-4,83,104],[-1,92,111],[3,94,113],[8,94,114],[17,94,113],
  [34,93,112],[44,92,110],[48,91,109],[50,88,106],[48,85,104],[42,84,102],[56,84,103],
  [70,83,102],[82,79,97],[98,72,86],[113,59,68],[124,41,48],[129,21,24],[130,.1,.1]]
 const rows=[rings,[0,1,3,6,8,10,12,14,15,16,17,18,19].map(i=>rings[i]),
  [0,2,6,8,10,13,15,17,19].map(i=>rings[i]),[0,2,8,10,14,16,18,19].map(i=>rings[i])][d]
 function shape(u,v){
  const [h,rx,rz]=rows[Math.round(v*(rows.length-1))]
  const phi=tau*(u-.5),t=smooth((h-41)/88),r=sin(PI*t)
  const w=(.87+1.15*r)*(sin(5*phi+.018*h)+.56*cos(8*phi-.022*h))*(1-t*t)
  const seam=1.75*r*cos(phi*6)
  return [sin(phi)*(rx+w-seam)-5*t,y0+brim(phi)*(1-t)+h+13*t+1.75*r*cos(phi*3),
   z0+cos(phi)*(rz+w-seam)-11*t, .97-.29*bell((h+2)/4)-.2*bell((h-49)/4)+.04*w-.065*seam, h]
 }
 m.panel([66,33,22,14][d],rows.length-1,(u,v)=>shape(u,v).slice(0,3),
  (u,v)=>shape(u,v)[3],(u,v)=>[u*10,shape(u,v)[4]/72])
 const tex=wool(d),hat=m.finish({roughness:.96,map:tex})
 hat.material.addEventListener('dispose',()=>tex.dispose())
}

export function head(a,parts,eye){
 const y0=eye.y*1000,z0=eye.z*1000-81
 const hair=parts['Hair • mullet']
 comb(a,hair,y0,z0)
 hat(a,y0,z0)
 // The rolled surface shares the upper lip's expression targets.
 const skin=parts.Cera,e=eye.clone();e.x=0
 const {position:face,color:tint}=skin.geometry.attributes
 if(tint)for(let i=0;i<face.count;i++){
  const x=abs(face.getX(i)),y=face.getY(i)-eye.y,z=face.getZ(i)-eye.z
  const orbit=bell((x-eye.x)/.023)*bell((y+.006)/.018)*smooth((z+.04)/.029)
  tint.setXYZ(i,tint.getX(i)*(1-.14*orbit),tint.getY(i)*(1+.19*orbit),tint.getZ(i)*(1+.27*orbit))
 }
 if(parts['Rzęsy'])parts['Rzęsy'].material.opacity=.29
 const beard=moustache({...a.recipe,mouth:-.34},skin,e,68)
 if(!beard)throw Error('B09 – zabrakło powierzchni nad ustami')
 const g=beard.geometry,p=g.attributes.position
 const uv=new T.Float32BufferAttribute(new Float32Array(p.count*2),2)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)-e.y
  uv.setXY(i,.48+8*(x+.47*(y+.057)*Math.tanh(x*230)),.44+31*(y+.057))
 }
 g.setAttribute('uv',uv)
 beard.material.map=hair.material.map
 beard.material.color.set('#80533a')
 beard.name='B09_Wąsy';beard.frustumCulled=false
 beard.morphTargetInfluences=skin.morphTargetInfluences
 a.rig.add(beard);a.diagnostics.draws++;a.diagnostics.triangles+=g.index.count/3
}
