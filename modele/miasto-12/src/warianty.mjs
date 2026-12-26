import fs from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {faces,localFrame,mul} from './rysy.mjs'
import assert from 'node:assert/strict'
const raw=fs.readFileSync('../tmp/wersja11/glb/A03.glb')
const end=20+raw.readUInt32LE(12)
for(let variant=1;variant<=3;variant++){
 const d=JSON.parse(raw.toString('utf8',20,end))
 const buf=Buffer.from(raw.subarray(end+8))
 function view(id,kind,count){
   const b=d.bufferViews[id.bufferView],Type=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[kind]
   assert(!b.byteStride)
   return new Type(buf.buffer,buf.byteOffset+(b.byteOffset||0)+(id.byteOffset||0),count)
 }
 const skin=d.skins[0],ib=view(d.accessors[skin.inverseBindMatrices],5126,16*skin.joints.length)
 const origin=new Vector3()
 for(const n of ['LeftEye','RightEye']){
   const i=skin.joints.findIndex(k=>d.nodes[k].name===n)
   origin.add(new Vector3().setFromMatrixPosition(new Matrix4().fromArray(ib,16*i).invert()))
 }
 origin.multiplyScalar(.5)
 let changed=0, dis=0, minimum=1
 for(const prim of d.meshes[0].primitives){
   if(prim.material===3)continue
   const pa=d.accessors[prim.attributes.POSITION],na=d.accessors[prim.attributes.NORMAL],V=view(pa,5126,pa.count*3),N=view(na,5126,pa.count*3)
   const frames=new Map()
   const bounds=(a,v)=>{
     a.min=[0,1,2].map(j=>v[j]||0);a.max=[...a.min]
     for(let i=0;i<v.length;i++){a.min[i%3]=Math.min(a.min[i%3],v[i]);a.max[i%3]=Math.max(a.max[i%3],v[i])}
     if(a.sparse)for(let k=0;k<3;k++){a.min[k]=Math.min(a.min[k],0);a.max[k]=Math.max(a.max[k],0)}
   }
   for(let i=0;i<V.length;i+=3){
     const x=1000*(V[i]-origin.x),y=1000*(V[i+1]-origin.y),z=1000*(V[i+2]-origin.z)
     const f=localFrame(x,y,z,variant,1)
     if(!f)continue
     changed++;minimum=Math.min(minimum,f.det)
     const [a,b,c]=f.p;dis=Math.max(dis,Math.hypot(a-x,b-y,c-z))
     V.set([origin.x+a/1000,origin.y+b/1000,origin.z+c/1000],i)
     const normal=mul(f.norm,N[i],N[i+1],N[i+2])
     const len=Math.hypot(...normal)
     if(len>.00001)N.set(normal.map(j=>j/len),i)
     frames.set(i/3,f)
   }
   bounds(pa,V)
   for(const t of prim.targets||[]){
     const a=d.accessors[t.POSITION],s=a.sparse
     if(!s && a.bufferView==null)continue
     const ids=s?view(s.indices,s.indices.componentType,s.count):null
     const values=view(s?s.values:a,5126,3*(s?s.count:a.count))
     let touched=false
     for(let i=0;i<values.length;i+=3){
       const f=frames.get(ids?ids[i/3]:i/3)
       if(!f)continue
       values.set(mul(f.cols,values[i],values[i+1],values[i+2]),i)
       touched=true
     }
     if(touched)bounds(a,values)
   }
 }
 assert(changed>3000&&dis<9)
 d.asset.extras={version:variant,title:faces[variant].name}
 const source=Buffer.from(JSON.stringify(d)),js=Buffer.concat([source,Buffer.alloc((-source.length)&3,32)])
 const header=Buffer.from(raw.subarray(0,20));header.writeUInt32LE(28+js.length+buf.length,8);header.writeUInt32LE(js.length,12)
 const out=Buffer.concat([header,js,raw.subarray(end,end+8),buf])
 fs.writeFileSync('glb/Lucja-'+variant+'.glb',out)
 console.log({variant,changed,dis,minimum,size:out.length})
}

