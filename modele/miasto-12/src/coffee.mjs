import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function mountCup(actor){
 const shapes=[],sides=[24,14,9,7][actor.detail]
 function ring(a,b,h,y,color){
  const g=new T.CylinderGeometry(a,b,h,sides).translate(0,y,0).toNonIndexed()
  const rgb=new T.Color(color),colors=new Float32Array(3*g.attributes.position.count)
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
  g.setAttribute('color',new T.BufferAttribute(colors,3));shapes.push(g)
 }
 ring(.041,.032,.106,0,0xfbf3de)
 ring(.043,.044,.008,.055,0x513028)
 if(actor.detail<2){
  ring(.039,.041,.009,.063,0x341e1c)
  ring(.0388,.035,.038,-.003,0xc3a17b)
  ring(.036,.035,.003,-.02,0xae8057)
 }
 const cup=new T.Mesh(mergeGeometries(shapes),new T.MeshStandardMaterial({vertexColors:true,roughness:.71}))
 for(const g of shapes)g.dispose()
 cup.name='Kawa na wynos';cup.castShadow=cup.receiveShadow=true
 cup.position.set(-.024,1.176,.312)
 cup.userData.enabled=true
 actor.root.add(cup);actor.cup=cup
 actor.attachments.add({
  reset(){},
  update(t,mode){cup.visible=mode==='pose'&&cup.userData.enabled},
  dispose(){cup.removeFromParent();cup.geometry.dispose();cup.material.dispose()}
 })
}
