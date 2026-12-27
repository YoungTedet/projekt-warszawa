import * as T from 'three'
import {pivot} from '../../sculpt.mjs'
const {cos,sin,PI}=Math,tau=2*PI
export function cuff(a,side){
 const key=side>0?'Left':'Right'
 const index=n=>a.skeleton.bones.findIndex(b=>b.name===key+n)
 const wrist=pivot(a.skeleton,key+'Hand').multiplyScalar(1000)
 const axis=pivot(a.skeleton,key+'ForeArm').multiplyScalar(1000).sub(wrist).normalize()
 const front=new T.Vector3(side,.23,.27)
 const tangent=axis.clone().cross(front).normalize()
 front.crossVectors(tangent,axis).normalize()
 const bind=[[index('ForeArm'),.82],[index('Hand'),.18]]
 function at(x,y,z){
  const v=wrist.clone().addScaledVector(axis,y).addScaledVector(tangent,x).addScaledVector(front,z)
  return [v.x,v.y,v.z,bind]
 }
 const band=(u,h,r)=>at(.91*r*sin(u*tau),h,r*cos(u*tau))
 return {at,band}
}
