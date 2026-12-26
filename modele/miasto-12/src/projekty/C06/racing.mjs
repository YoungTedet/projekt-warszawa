import * as T from 'three'
import {bySource,createEngine} from '../../engine.mjs'
import {form,color,smooth,bell,ridge,metricUV,weave,project} from '../D15/cloth.mjs'
import {pivot} from '../../sculpt.mjs'

const running=new Map(),sets=new WeakMap()
export async function racing(read,detail,source,settings,style){
 const model=await read(source.id+(detail?'-daleko':'')+'.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has(source.id))bySource.set(source.id,source)
 running.set(source,(running.get(source)||0)+1)
 let a
 try{
  a=await engine.create(settings,{detail})
  const body={},drop=[]
  a.rig.traverse(m=>{
   if(!m.isSkinnedMesh)return
   if(m.material.name==='Cera')body.skin=m
   if(m.material.name.startsWith('Góra •'))body.top=m
   if(m.material.name.startsWith('Dół •'))body.pants=m
   if(/^Przeszycia_|^Wykończenie_|^Akcesoria_/.test(m.name)&&m.material.name!=='f3f0e2')drop.push(m)
   if(m.material.name==='Zęby'){m.material.color.set('#ccbdac');m.material.roughness=.51}
   if(m.material.name==='Rzęsy'){m.material.transparent=true;m.material.opacity=.54;m.material.depthWrite=false;m.castShadow=false}
  })
  for(const m of drop){a.diagnostics.draws--;a.diagnostics.triangles-=m.geometry.index.count/3
   m.removeFromParent();m.geometry.dispose();m.material.dispose()}
  a.root.name=source.id+'_'+source.label
  const bundle=style(a,body)
  sets.set(a,bundle)
  a.sample(0)
  const release=a.dispose
  a.dispose=()=>{release();engine.dispose();sets.delete(a)}
  return a
 }catch(e){a?.dispose();engine.dispose();throw e}
 finally{const left=running.get(source)-1
  if(left)running.set(source,left)
  else {running.delete(source);if(bySource.get(source.id)===source)bySource.delete(source.id)}}
}

const states=new WeakMap()
export function createLayers(actor){
 if(states.has(actor))return states.get(actor)
 const {groups,fit}=sets.get(actor)
 const defaults={},original=new Map(),current={}
 for(const [key,list] of Object.entries(groups)){
  current[key]=defaults[key]=true
  for(const m of list)original.set(m,m.parent)
 }
 let end=false
 function set(options={}){
  if(end)return
  for(const [key,list] of Object.entries(groups)){
   const on=options[key]
   if(typeof on!=='boolean'||current[key]===on)continue
   current[key]=on
   for(const m of list){
    if(on){original.get(m).add(m);m.updateMatrixWorld(true)}
    else m.removeFromParent()
    actor.diagnostics.draws+=on?1:-1
    actor.diagnostics.triangles+=(on?1:-1)*m.geometry.index.count/3
   }
  }
  fit?.(current)
 }
 const dispose=()=>{if(end)return;set(defaults);end=true;states.delete(actor);actor.attachments.delete(hook)}
 const hook={reset(){},update(){},dispose},result={set,dispose}
 states.set(actor,result);actor.attachments.add(hook)
 set(defaults)
 return result
}

// Store both profiles in bind space. Toggle by copying coordinates so the
// geometry, material, armature and draw count remain stable.
export function profile(mesh,fn){
 const g=mesh.geometry,p=g.attributes.position
 const normal=p.array.slice()
 for(let i=0;i<p.count;i++)p.setXYZ(i,...fn(p.getX(i)*1000,p.getY(i)*1000,p.getZ(i)*1000).map(k=>k*.001))
 const fitted=p.array.slice()
 let state
 function set(on){
  if(on===state)return
  state=on;p.copyArray(on?fitted:normal);p.needsUpdate=true
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();mesh.boundingBox=mesh.boundingSphere=null
 }
 set(true)
 return set
}
export function line(model,points,radius,tint,steps,ring=5,bind){
 const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 const n=steps||points.length-1,pts=line.getPoints(n),frame=line.computeFrenetFrames(n,false)
 model.panel(n,ring,(u,v)=>{
  const i=Math.round(n*u),r=typeof radius==='function'?radius(u):radius
  const p=pts[i].clone().addScaledVector(frame.normals[i],r*Math.cos(v*6.28318530718))
   .addScaledVector(frame.binormals[i],r*Math.sin(v*6.28318530718))
  return [...p.toArray(),typeof bind==='function'?bind(u):bind]
 },tint)
}
export function oval(m,center,radii,tint,n=12,bind){
 m.panel(n,Math.max(3,Math.floor(n/2)),(u,v)=>{
  const a=u*Math.PI*2,t=v*Math.PI
  return [center[0]+radii[0]*Math.cos(a)*Math.sin(t),center[1]+radii[1]*Math.cos(t),
   center[2]+radii[2]*Math.sin(a)*Math.sin(t),bind]
 },tint)
}
export function wrist(a,side,name,watch=false){
 const model=form(a,name,watch?'Minutnik • aluminium':'Frotka • noc'),d=a.detail
 const arm=side+'ForeArm',hand=side+'Hand',sk=a.skeleton
 const ix=n=>sk.bones.findIndex(b=>b.name===n)
 const start=pivot(sk,hand).multiplyScalar(1000)
 const axis=pivot(sk,arm).multiplyScalar(1000).sub(start).normalize()
 const normal=axis.clone().cross(pivot(sk,hand+'Pinky1').sub(pivot(sk,hand+'Index1'))).normalize()
 if(normal.x*(side==='Left'?1:-1)<0)normal.negate()
 const right=normal.clone().cross(axis).normalize()
 const skin=[[ix(hand),.13],[ix(arm),.87]]
 const point=(x,y,z)=>[...start.clone().addScaledVector(axis,x+(watch?17:28)).addScaledVector(right,y).addScaledVector(normal,z).toArray(),skin]
 const size=[28,16,10,7][d],black=color('#221c24')
 model.panel(size,d?4:8,(u,v)=>{
  const t=u*2*Math.PI,h=v*2*Math.PI,f=watch?29:22,r=f+3.1*Math.cos(h)+.77*Math.sin(6*t+h)
  return point(Math.sin(h)*(watch?10:9),r*Math.sin(t),(r-1.6)*Math.cos(t))
 },watch?color('#bfc3be'):(u,v)=>black.clone().multiplyScalar(.7+.5*Math.cos(23*u+Math.sin(v))))
 if(watch){
  const at=(u,r,h)=>point(r*Math.cos(u*6.283),r*Math.sin(u*6.283),h)
  model.panel(size,2,(u,v)=>at(u,18.3-v,27+7*v),color('#ced0d2'))
  model.panel(size,1,(u,v)=>at(u,v*17,34),color('#253139'))
  for(let i=0;i<(d>1?2:12);i++)model.panel(1,1,(u,v)=>at((i+.14*u)/12,13+2*v,34.4),color('#ece6c9'))
  for(const q of [-1,1])model.panel(1,1,(u,v)=>point(1.7*u+v*(q<0?-11:7),v*7,34.7),color('#f7eee2'))
 }
 return model.finish({roughness:watch?.32:.87,metalness:watch?.42:0})
}
export {form,color,smooth,bell,ridge,metricUV,weave,project,pivot,T}
