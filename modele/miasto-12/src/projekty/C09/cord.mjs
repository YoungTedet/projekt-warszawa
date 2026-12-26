import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,Vector3,CatmullRomCurve3,DoubleSide} from 'three'

const mounted=new WeakSet()
const V=(...xyz)=>new Vector3(...xyz)
const tau=2*Math.PI

// This hand-held accessory is displayed only in the open-palm pose. Read
// the actual finger transforms after IK, including the breathing cycle.
export function mountCord(a){
 if(mounted.has(a))return
 const d=a.detail,N=[38,25,17,12][d],ring=[6,5,4,3][d]
 const g=new BufferGeometry(),width=ring+1
 const counts=[N,10,9],indices=[]
 let offset=0
 for(const n of counts){
  for(let i=0;i<n;i++)for(let j=0;j<ring;j++){
   const k=offset+i*width+j
   indices.push(k,k+1,k+width,k+width,k+1,k+width+1)
  }
  offset+=(n+1)*width
 }
 const position=new Float32BufferAttribute(new Float32Array(offset*3),3)
 g.setIndex(indices);g.setAttribute('position',position)
 const m=new Mesh(g,new MeshStandardMaterial({name:'Przewód • kość słoniowa',color:'#d7d0bc',roughness:.52,side:DoubleSide}))
 m.name='C09_Słuchawki';m.frustumCulled=false;m.visible=false
 a.rig.add(m);mounted.add(a)
 const bones=Object.fromEntries(a.skeleton.bones.map(b=>[b.name,b]))
 const pants=a.rig.getObjectByName('Krój_•_baggy')
 const p=pants.geometry.attributes.position
 let pocket=0,best=Infinity
 for(let i=0;i<p.count;i++){
  const dist=(p.getX(i)-.098)**2+(p.getY(i)-.846)**2+(p.getZ(i)-.085)**2
  if(dist<best){best=dist;pocket=i}
 }
 const cordR=d<2?.00165:.0021
 const phone=new Mesh(d===0?new RoundedBoxGeometry(.122,.009,.061,1,.004):new BoxGeometry(.122,.009,.061),
  new MeshStandardMaterial({name:'Etui • satyna',color:'#846653',roughness:.43}))
 phone.name='C09_Telefon'
 phone.visible=false;phone.castShadow=phone.receiveShadow=true
 a.rig.add(phone)
 const objects=indices.length/3+(phone.geometry.index?.count??phone.geometry.attributes.position.count)/3
 function tube(n,controls,earpiece){
  const curve=new CatmullRomCurve3(controls)
  const points=curve.getPoints(n)
  const axis=V(0,0,1),tangent=V(),normal=V(),lateral=V()
  for(let i=0;i<=n;i++){
   const tip=earpiece&&i>=n-3
   const radius=tip?[.0027,.0064,.0057,.0002][i-n+3]:cordR
   tangent.subVectors(points[Math.min(n,i+1)],points[Math.max(0,i-1)]).normalize()
   normal.crossVectors(axis,tangent).normalize()
   lateral.crossVectors(tangent,normal).normalize()
   for(let j=0;j<=ring;j++){
    const u=j/ring*tau,x=Math.cos(u)*radius,y=Math.sin(u)*radius,c=points[i]
    position.setXYZ(offset++,c.x+x*normal.x+y*lateral.x,c.y+x*normal.y+y*lateral.y,c.z+x*normal.z+y*lateral.z)
   }
  }
 }
 function update(t,mode){
  const show=mode==='pose'&&!a.bag
  if(show!==m.visible){
   phone.visible=m.visible=show;a.diagnostics.draws+=show?2:-2
   a.diagnostics.triangles+=(show?1:-1)*objects
  }
  if(!show)return
  const inv=a.rig.matrixWorld.clone().invert()
  const bone=name=>V().setFromMatrixPosition(bones[name].matrixWorld).applyMatrix4(inv)
  const palm=side=>bone(side+'HandIndex1').lerp(bone(side+'HandThumb2'),.42)
  const from=palm('Right'),left=palm('Left'),raised=left.z>.155
  phone.visible=raised
  phone.position.copy(bone('LeftHandMiddle1')).add(V(0,.022,-.007))
  phone.rotation.set(.095,.16,-.036)
  phone.updateMatrixWorld(true)
  const to=raised?V(-.061,0,0).applyQuaternion(phone.quaternion).add(phone.position):pants.getVertexPosition(pocket,V())
  const knot=from.clone().lerp(to,.39).add(V(0,-.018,.034))
  const end=to.clone().lerp(knot,.32).add(V(.014,-.029,.064))
  const swing=.006*Math.sin(1.37*t)
  const mid=knot.clone().lerp(end,.58).add(V(-.021+swing,-.15,.043))
  offset=0
  tube(N,[from,knot,mid.clone().add(V(-.048,.025,0)),mid,mid.clone().add(V(.043,.008,-.006)),end,to],false)
  for(const s of [-1,1]){
   const y=s===1?-.038:-.053
   const tip=from.clone().add(V(.023*s,y,.014))
   tube(s===1?10:9,[from,from.clone().add(V(.016*s,-.013,.009)),tip,tip.clone().add(V(-s*.003,-.014,.004))],true)
  }
  position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
 }
 const hook={update,reset(){},dispose(){a.attachments.delete(hook);mounted.delete(a)}}
 a.attachments.add(hook)
 update(0,'pose')
}
