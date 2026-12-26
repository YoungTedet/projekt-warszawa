import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const V=(...x)=>new T.Vector3(...x)
const {PI,abs,sqrt,max,min}=Math
const wheelR=.0265,axle=.186,lift=.055
// Bent maple deck, dimensions in metres. The tail has a slightly shorter kick.
function curve(x){
 const d=max(0,abs(x)-.205)
 return (x<0?.29:.262)*(d-.034*(1-Math.exp(-d/.034)))
}
function span(x){
 const p=max(0,(abs(x)-.302)/.103)
 return .104*(1-.027*Math.cos(x*10))*sqrt(max(.001,1-p**2))
}
export function makeBoard(level=0,art=null){
 const group=new T.Group(),parts=[[],[],[]]
 group.name='Deska • 8.2'
 const n=[34,20,12,10][level],m=[6,4,2,2][level],sides=[14,9,7,5][level]
 const add=(g,tone,batch=0)=>{
  const rgb=new T.Color(tone),a=new Float32Array(3*g.attributes.position.count)
  for(let i=0;i<a.length;i+=3)rgb.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3))
  parts[batch].push(g.index?g.toNonIndexed():g)
  if(g.index)g.dispose()
 }
 const pts=[],uv=[],top=[],bottom=[],rail=[]
 for(let k=0;k<2;k++)for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  const x=.405*Math.sin(PI*(i/n-.5)),z=(j/m*2-1)*span(x),y=curve(x)+.94*z*z-.012*k
  pts.push(x,y,z);uv.push(.5+x/.81,.5+z/.222)
  const a=i*(m+1)+j,b=a+m+1,off=(m+1)*(n+1)
  if(!k&&i<n&&j<m){
   top.push(a,a+1,b,b,a+1,b+1)
   bottom.push(a+off,b+off,a+1+off,b+off,b+1+off,a+1+off)
  }
  if(!k){
   function edge(p,q){rail.push(p,q,p+off,p+off,q,q+off)}
   if(!j&&i<n)edge(b,a)
   if(j===m&&i<n)edge(a,b)
   if(!i&&j<m)edge(a,a+1)
   if(i===n&&j<m)edge(a+1,a)
  }
 }
 for(const [ix,tint,batch] of [[top,0x292a30,0],[bottom,art?0xffffff:0xbc201a,art?2:0],[rail,0xcf9557,0]]){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals();add(g,tint,batch)
 }
 const steel=0xb3b6b5
 const cyl=(r,thick,x,y,z,tone,metal=1,n=sides)=>add(new T.CylinderGeometry(r,r,thick,n).rotateX(PI/2).translate(x,y,z),tone,metal)
 for(const end of [-1,1]){
  const x=end*axle
  add(new T.BoxGeometry(.074,.006,.051).translate(x,-.013,0),steel,1)
  cyl(.010,.195,x,-lift,0,steel,1,level<2?8:4)
  add(new T.CylinderGeometry(.021,.013,.043,level?5:10).rotateZ(-end*.22).translate(x,-.034,0),steel,1)
  if(level<2){
   add(new T.CylinderGeometry(.015,.016,.018,8).rotateZ(-end*.32).translate(x-end*.024,-.033,0),0x982419)
   add(new T.CylinderGeometry(.009,.009,.014,6).translate(x-end*.02,-.05,0),0x7b7f84,1)
   for(const a of [-1,1])for(const b of [-1,1])add(new T.CylinderGeometry(.004,.004,.003,6).translate(x+a*.027,.0009,b*.021),steel,1)
  }
  for(const s of [-1,1]){
   const at=-lift
   if(!level){
    const profile=[[.006,-.013],[.020,-.016],[.025,-.014],[wheelR,-.009],[wheelR,.009],[.025,.014],[.021,.016],[.011,.016],[.009,.013],[.006,.013]]
    const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),sides)
    add(g.rotateX(s*PI/2).translate(x,at,s*.086),0xf2e5c7)
    for(const [r,tone] of [[.017,0x342628],[.0198,0xd03125]])add(new T.TorusGeometry(r,.00084,3,14).translate(x,at,s*.102),tone)
   }else cyl(wheelR,.032,x,at,s*.086,0xede2c9,0)
   if(level<3)cyl(.009,.006,x,at,s*.102,0x3c393b,0,level?6:9)
   if(level<2)cyl(.006,.008,x,at,s*.104,steel,1,6)
  }
 }
 for(const [idx,list] of parts.entries())if(list.length){
  const g=mergeGeometries(list)
  for(const p of list)p.dispose()
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:idx===1?.79:0,roughness:idx===1?.34:idx===2?.5:.84,map:idx===2?art:null,side:T.DoubleSide})
  const m=new T.Mesh(g,mat);m.name=['Grip, klon i koła','Trucki','Sitodruk'][idx]
  m.castShadow=m.receiveShadow=true;group.add(m)
 }
 return group
}

export function mountBoard(actor,map){
 const deck=makeBoard(actor.detail,map)
 actor.root.add(deck)
 const pitch=-.36,yaw=1.02,at=.287
 const h=wheelR-axle*Math.sin(pitch)+lift*Math.cos(pitch)
 const contact=V(at,curve(at)+.009,0)
 deck.rotation.set(0,yaw,pitch,'YXZ')
 contact.applyQuaternion(deck.quaternion)
 const support=V(-.184,h+contact.y,.091)
 deck.position.copy(support).sub(contact)
 deck.userData.support=support
 actor.board=deck
 deck.userData.enabled=true
 deck.visible=false
 actor.attachments.add({
  reset(){},
  update(t,mode){deck.visible=deck.userData.enabled&&mode==='pose'},
  dispose(){
   deck.removeFromParent()
   for(const m of deck.children){m.geometry.dispose();m.material.dispose()}
   map?.dispose()
  }
 })
}

