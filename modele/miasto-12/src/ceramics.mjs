import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One mesh per hand. The profile includes the inside of the rim, the
// unglazed foot ring, and a shallow contrasting slip around the lip.
export function mountCeramics(actor){
 const detail=actor.detail,n=[40,22,14,9][detail]
 const set=new T.Group()
 set.name='Kawa w porcelanie'
 const piece=(name,build)=>{
  const pieces=[]
  function part(geometry,colour){
   const g=geometry.index?geometry.toNonIndexed():geometry
   if(g!==geometry)geometry.dispose()
   const p=g.attributes.position,c=new T.Color(colour),rgb=new Float32Array(p.count*3)
   for(let j=0;j<p.count;j++){
    const glaze=.94+.055*Math.cos(23*Math.atan2(p.getX(j),p.getZ(j)))
    c.clone().multiplyScalar(glaze).toArray(rgb,3*j)
   }
   g.setAttribute('color',new T.BufferAttribute(rgb,3))
   pieces.push(g)
  }
  const lathe=(profile,tint)=>part(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n),tint)
  build(lathe,part)
  const g=mergeGeometries(pieces)
  for(const p of pieces)p.dispose()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({roughness:.27,vertexColors:true,side:T.DoubleSide}))
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
  set.add(mesh)
  return mesh
 }
 const clay=0x6f2216,ivory=0xffecd4
 const cup=piece('Filiżanka',(lathe,part)=>{
  lathe([[0,-24],[22,-24],[24,-26],[26,-26],[27,-24],[36,-11],[41,5],[44,23],[44,25]],clay)
  lathe([[44,25],[43,26],[41,25],[41,14]],ivory)
  lathe([[41,19],[38,20],[0,20]],0xc68a50)
  lathe([[37,20.2],[32,20.4],[0,20.4]],0x793f18)
  const handle=new T.CatmullRomCurve3([[-42,17],[-59,18],[-65,10],[-61,-3],[-36,-12]].map(([x,y])=>new T.Vector3(x,y,0)))
  part(new T.TubeGeometry(handle,n/2|0,3.8,detail?4:8),clay)
  if(detail<2){
   const swirl=Array.from({length:16},(_,i)=>new T.Vector3(14*Math.sin(i*.32)-2,20.6,10*Math.cos(i*.32)+1))
   part(new T.TubeGeometry(new T.CatmullRomCurve3(swirl),18,1.3,4),0xf3cb88)
  }
 })
 const saucer=piece('Spodek',(lathe,part)=>{
  lathe([[0,0],[31,0],[33,-1.7],[35,-1.7],[38,.1],[57,4],[69,10],[70,12],[68,13]],ivory)
  lathe([[68,13],[56,8],[40,4],[30,4],[28,3],[0,3]],clay)
  if(detail<2){
   part(new T.SphereGeometry(1,12,8).scale(10,2,13).translate(-29,7,0),0xc7b5a2)
   part(new T.BoxGeometry(86,1.9,5).rotateZ(.071).translate(19,9,0),0xd6c6b1)
  }
 })
 set.scale.setScalar(.001*actor.scale)
 set.userData.enabled=true
 actor.root.add(set);actor.cup=set
 actor.attachments.add({
  reset(){},
  update(t,mode){
   set.visible=mode==='pose'&&set.userData.enabled
   if(!set.visible)return
   const drift=4*Math.sin(t*1.52+2)
   cup.position.set(-61,1116+drift,306)
   saucer.position.set(65,1024+drift*.65,313)
   saucer.rotation.set(.078,-.54,-.061)
   set.updateMatrixWorld(true)
  },
  dispose(){
   set.removeFromParent()
   for(const m of set.children){m.geometry.dispose();m.material.dispose()}
  }
 })
}

