const {sin,cos,min,max,PI,floor}=Math
const TAU=2*PI
const ramp=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// A cap with skinned, tapered locks. Resample the coarse shell so there is no
// new rig, transparency pass, separate material or per-frame CPU simulation.
export function addWaves({level,nx,ny,pos,ix,strand}){
 const center=pos.length/3
 strand(0,1.465,.035,.5,0,.71)
 for(let i=0;i<nx;i++)ix.push(center,i,i+1)
 if(level>1)return
 function sample(u,t,axis){
  const x=max(0,min(nx-.0001,nx*u)),y=max(0,min(ny-.0001,ny*t))
  const i=floor(x),j=floor(y),a=x-i,b=y-j
  const p=3*(i+j*(nx+1))+axis,q=p+3*(nx+1)
  return (pos[p]*(1-a)+pos[p+3]*a)*(1-b)+(pos[q]*(1-a)+pos[q+3]*a)*b
 }
 const half=level?4:11,rows=level?9:17,sides=level?3:5
 for(const sign of [-1,1])for(let i=0;i<half;i++){
  const k=i/(half-1),phase=2.4*i+sign*.82
  const start=.19+.13*sin(phase)+.055*cos(i+sign)
  const offset=.48*k**1.85
  const root=sign<0?1-offset:offset
  const depth=i===0?.0038:i===1?.006:.005+.003*sin(phase)
  const extension=.02+.016*cos(phase)+.01*sin(4*phase)
  for(let j=0;j<=rows;j++){
   const v=j/rows,t=start+v*(1-start),end=ramp((v-.58)/.42)
   const arc=ramp((t-.18)/.5)
   const f=.67*sin(11*t+phase)+.37*sin(18*t+.6*phase)
   const u=root+sign*(.01*f+.014*cos(phase)*v)
   const x=sample(u,t,0),y=sample(u,t,1),z=sample(u,t,2)
   const a=Math.atan2(x,z-.035),dx=sin(a),dz=cos(a)
   const lift=arc*(.0034+.004*cos(phase+9*t)+end*.003)
   const w=depth*(.12+.88*ramp(v*4))*(1-.98*ramp((v-.57)/.43))
   const fringe=i<3?(1-i/3)*arc:0
   for(let h=0;h<=sides;h++){
    const theta=TAU*h/sides
    const radius=lift+w*.77*cos(theta),tangent=w*1.52*sin(theta)
    const p=pos.length/3
    strand(x+dx*radius+dz*tangent+sign*end*.011*f-sign*fringe*.01,
     y-end*extension,z+dz*radius-dx*tangent+fringe*(.023+.008*f)+end*.011*sin(phase+v*6),
     4*root+.069*h/sides,t,.91+.19*cos(theta)+.14*sin(phase*3)+.09*f-.21*end)
    if(j&&h){const q=p-sides-2;ix.push(q,p,q+1,q,p-1,p)}
   }
  }
 }
}

