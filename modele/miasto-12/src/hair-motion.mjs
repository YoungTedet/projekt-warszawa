import {fittingDuration} from './fitting.mjs'
import {Float32BufferAttribute} from 'three'
const {min,max,sin,cos,PI}=Math
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x))

// Two analytic bending modes. Only tips have freedom, their roots are rigid.
// The tracks can be sampled in any order and baked into standard glTF weights.
export function bendTips(geometry,origin,cut,modes){
 if(!modes)return
 const p=geometry.getAttribute('position'),short=cut.bob||cut.id==='shag'
 const tied=cut.group==='up'
 const span=max(.07,origin.y-geometry.boundingBox.min.y)
 const scale=short?.46:tied?1.26:1
 const targets=[]
 for(let k=0;k<modes;k++){
  const m=new Float32BufferAttribute(new Float32Array(p.count*3),3)
  m.name=k?'HairLift':'HairSway'
  for(let i=0;i<p.count;i++){
   const h=(origin.y-p.getY(i))/span
   const f=scale*smooth((h-.32)/.72)**1.35
   const x=p.getX(i)-origin.x,z=p.getZ(i)-origin.z
   const front=smooth((z+.14)/.11),side=Math.tanh(x*18)
   const gap=(2*front-1)
   if(!k)m.setXYZ(i,.011*f*(1-.35*front),.0014*side*f,.001*f*side*gap)
   else m.setXYZ(i,.0024*f*side,.006*f,.009*f*gap*(1-.42*front))
  }
  targets.push(m)
 }
 geometry.morphTargetsRelative=true
 geometry.morphAttributes.position=targets
}
export function moveTips(mesh,t,mode,duration){
 const weights=mesh?.morphTargetInfluences
 if(!weights)return
 if(mode==='pose'){weights.fill(0);return}
 const walk=mode==='walk',run=mode==='run'
 if(mode==='wave')duration=5.1
 if(mode==='fitting')duration=fittingDuration
 const phase=2*PI*(t%duration)/duration
 const effort=run?1:walk?.55:mode==='cheer'?.52:mode==='wave'?.29:.16
 // Tips lag the step. The second mode lifts away from the jacket on both footfalls.
 weights[0]=effort*(.88*sin(phase-.54)+.12*sin(2*phase-.2))
 if(weights.length>1)weights[1]=effort*(.5-.5*cos(phase*2-.92))
}

