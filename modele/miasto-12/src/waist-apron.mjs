import {form,weave,smooth,bell,color} from './projekty/D15/cloth.mjs'

const {PI,abs,sin,cos}=Math,tau=2*PI
const fitted=new WeakMap()
const mix=(a,b,f)=>a+(b-a)*f

function bistro(a){
 const d=a.detail,near=d<2
 const fabric=form(a,'A13_Zapaska','Fartuch • jodła')
 const joint=name=>a.skeleton.bones.findIndex(b=>b.name===name)
 const spine=joint('Spine'),hips=joint('Hips'),chest=joint('Spine1')
 const left=joint('LeftUpLeg'),right=joint('RightUpLeg')
 const belt=[[spine,.56],[hips,.36],[chest,.08]]
 const pine=color('#183f38'),welt=color('#285247'),pocket=color('#235044'),deep=color('#102f2b')
 const thread=color('#a7966f'),brass=color('#c0974e')
 const n=[32,18,12,8][d],m=[18,11,8,6][d]
 // Larger triangles at distance bridge the hip fold instead of following
 // its curve. Ease the waist to match the simplified trouser silhouette.
 const rx=[154,159,165,168][d],rz=[108,111,115,116][d]
 // The waistband uses the same frame as the leather belt underneath.
 // Below the hip crease both thighs carry the cloth across a soft pleat.
 function surface(q,t,h=0){
  const angle=q*1.28,rise=smooth(t/.26),lower=smooth(t/.71)
  const width=mix(rx,196,lower)
  const side=mix(sin(angle),q,lower)
  const x=width*side
  const fold=(2.7*sin(13*q-3*t)+1.55*sin(22*q+t)+2.3*sin(7*q+1.6*t))*rise
  const y=973-3*cos(angle)-327*t+(4*sin(4*q-1)+3*q+5*q*q)*lower
  const wrap=25+rz*cos(angle)
  const hip=[4,12,16,16][d]*bell((t-.109)/.147)*smooth(t/.1)*abs(q)**.7
  const z=mix(wrap,154-32*q**4,rise)+10*lower+fold+hip
  const shoulder=smooth((969-y)/78)
  if(y>=969)return [x,y,z+h,belt]
  const forward=smooth((963-y)/135)
  const turn=smooth(.5+x/126),leg=forward*(.94+.06*lower)
  const bend=(1-leg)*(.56-.32*shoulder)
  const weights=[[spine,bend],[hips,1-leg-bend],[left,turn*leg],[right,(1-turn)*leg]]
  return [x,y,z+h,weights]
 }
 const band=(u,v,h=0)=>{
  const angle=tau*u
  return [(rx+4+h)*sin(angle),957+39*v-3*cos(angle),25+(rz+5+h)*cos(angle),belt]
 }
 const tint=(c,k)=>c.clone().multiplyScalar(k)
 fabric.panel(n,m,(u,v)=>surface(2*u-1,1-v),(u,v)=>tint(pine,
  .89+.08*sin(32*u+v)+.09*cos(19*u-2*v)+.035*sin(v*15+u*tau)+.09*v),
  (u,v)=>[1.13*u,.81*v])
 fabric.panel(n*2,near?3:1,(u,v)=>band(u,v,1.3*sin(PI*v)),
  (u,v)=>tint(welt,.75+.25*sin(PI*v)),(u,v)=>[2.2*u,.11*v])
 for(const b of [0,1]){
  fabric.panel(n*2,1,(u,v)=>band(u,b,-9*v),deep)
  if(!d)fabric.panel(n*2,1,(u,v)=>band(u,b?.82+.035*v:.13+.035*v,2),thread)
 }
 // Folded hem and topstitching are cut from the same surface.
 fabric.panel(n,1,(u,v)=>surface(2*u-1,.962+.038*v,1.2),welt)
 if(near){
  fabric.panel(n,1,(u,v)=>surface(2*u-1,.963+.005*v,2.1),thread)
  for(const s of [-1,1])fabric.panel(1,m,(u,v)=>surface((.967+.009*u)*s,v,2.2),thread)
 }
 for(const s of [-1,1]){
  // Two patch pockets with sloping openings and clipped bottom corners.
  const bag=(u,v,h=0)=>{
   const q=s*(.053+.75*u-.052*smooth((v-.82)/.18)*(2*u-1))
   const t=.237+.037*u+.42*v-.027*v*u
   const loft=near?6*sin(PI*u)*sin(PI*(.29+.71*v)):0
   return surface(q,t,5+loft+h)
  }
  const across=[13,8,4,3][d],high=[9,5,3,2][d]
  fabric.panel(across,high,(u,v)=>bag(u,v),(u,v)=>tint(pocket,.86+.18*sin(PI*u)-.19*v+.036*sin(17*u+v)),
   (u,v)=>[u*.37,v*.33])
  fabric.panel(across,1,(u,v)=>bag(u,v*.083,1.7),welt)
  if(near){
   for(const edge of [0,1]){
    fabric.panel(1,high,(u,v)=>bag(.022+.946*edge+.01*u,v,1.5),thread)
    fabric.panel(across,1,(u,v)=>bag(u,.072+.888*edge+v*.011,2.2),thread)
   }
   for(const edge of [.055,.945]){
    const rivet=bag(edge,.044,3.8)
    fabric.panel(d?6:14,1,(u,v)=>[rivet[0]+4.2*v*cos(tau*u),rivet[1]+4.2*v*sin(tau*u),
     rivet[2]+2.1*(1-v),rivet[3]],(u,v)=>tint(brass,1.32-.46*v+.32*sin(u*tau)))
   }
  }
  if(s<0&&near){
   // Slim stitched pencil slot, with just the ferrule and paint showing.
   fabric.panel(1,high,(u,v)=>bag(.73+.012*u,v,1.7),thread)
   const top=bag(.845,0)
   const pencil=(u,y,r)=>[top[0]+r*cos(tau*u)-.092*y,top[1]+y,top[2]+r*sin(tau*u)-.22*y,top[3]]
   fabric.panel(d?5:8,1,(u,v)=>pencil(u,-5+55*v,4.2),color('#dc9a37'))
   fabric.panel(d?5:8,1,(u,v)=>pencil(u,42+9*v,4.4),color('#b8b1a1'))
   fabric.panel(d?5:8,1,(u,v)=>pencil(u,51+6*v,4.1-1.6*v),color('#ad5440'))
  }
 }
 const mesh=fabric.finish()
 weave(mesh.material,'#ffffff',d,true)
 mesh.material.map.name='Jonasz • jodła'
 return mesh
}

export function withApron(actor,layers){
 if(fitted.has(actor))return fitted.get(actor)
 const belt=actor.rig.getObjectByName('A13_Pasek')
 let apron=false,keys=!!actor.rig.getObjectByName('A13_Klucze'),mesh=null,closed=false
 function toggle(item,on){
  if(!!item.parent===on)return
  if(on){actor.rig.add(item);item.updateMatrixWorld(true)}
  else item.removeFromParent()
  actor.diagnostics.draws+=on?1:-1
  actor.diagnostics.triangles+=(on?1:-1)*item.geometry.index.count/3
 }
 function set(next={}){
  if(closed)return
  if(typeof next.keys==='boolean')keys=next.keys
  if(typeof next.apron==='boolean'&&next.apron!==apron){
   if(next.apron&&!mesh)mesh=bistro(actor)
   apron=next.apron
   toggle(mesh,apron)
   toggle(belt,!apron)
  }
  const state=layers.set({...next,keys:keys&&!apron})
  return {...state,apron,keys}
 }
 function dispose(){
  if(closed)return
  set({apron:false})
  closed=true
  if(mesh){mesh.geometry.dispose();mesh.material.dispose()}
  fitted.delete(actor);actor.attachments.delete(entry)
  layers.dispose()
 }
 const api={set,dispose},entry={dispose,reset(){},update(){}}
 actor.attachments.add(entry)
 fitted.set(actor,api)
 return api
}
