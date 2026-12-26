import * as T from 'three'

// One softly scalloped dental arch behind the upper lip. A second, inset
// surface seals the space above the tongue when the jaw is opened wide.
// The transient surfaces share the original facial animation channels.
export function smile(mesh,eye,detail){
 const {morphTargetDictionary:dict,skeleton:sk}=mesh
 const head=sk.bones.findIndex(b=>b.name==='Head')
 const p=[],col=[],joint=[],weight=[],ix=[],jaw=[]
 const n=detail?22:64
 function surface(profile,mouth){
  for(const [j,[height,offset,light,follow]] of profile.entries()){
   for(let i=0;i<=n;i++){
    const u=i/n*2-1,x=u*(mouth?32:28)
    const channel=.5+.5*Math.cos(2*Math.PI*x/8.4)
    const y=height-x*x*(mouth?.002:.0042)-(mouth?0:.46*channel**3)
    const z=offset-x*x*(mouth?.012:.018)-(mouth?0:.25*channel)
    const k=light*(1-.63*u*u)*(mouth?1:1-.047*channel**4)
    p.push(eye.x+x*.001,eye.y-y*.001,eye.z+z*.001)
    if(mouth)col.push(.072*k,.007*k,.013*k)
    else col.push(k,.953*k,.866*k)
    joint.push(head,0,0,0);weight.push(1,0,0,0)
    jaw.push(0,-.029*follow,-.006*follow)
    if(j&&i){
     const a=p.length/3-1,b=a-n-1
     ix.push(b-1,a-1,a,b-1,a,b)
    }
   }
  }
 }
 surface([[63,17,.39,0],[69,20.4,.75,0],[74,21.8,1,0],[79.3,21.3,.96,0],[80.1,20,.78,0],[80,17,.38,0]],false)
 surface([[64,12,.54,0],[78,13,.4,.06],[79,13.2,.53,.45],[80,14,1.89,.69],[84,13,1.6,.9],[95,12,.44,1]],true)
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',p,3],['color',col,3],['skinWeight',weight,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4))
 g.setIndex(ix);g.computeVertexNormals()
 g.morphTargetsRelative=true
 g.morphAttributes.position=mesh.geometry.morphAttributes.position.map((a,i)=>{
  const target=new T.Float32BufferAttribute(i===dict.jawOpen?jaw:new Float32Array(p.length),3)
  target.name=a.name;return target
 })
 mesh.geometry.dispose();mesh.geometry=g
 mesh.material.dispose()
 mesh.material=new T.MeshStandardMaterial({name:'Zęby',vertexColors:true,roughness:.89,side:T.DoubleSide})
}

