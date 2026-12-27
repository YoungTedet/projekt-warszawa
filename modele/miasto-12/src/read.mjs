import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export async function nodeLoad(path){
 const b=fs.readFileSync('web/'+path),n=b.readUInt32LE(12),d=JSON.parse(b.toString('utf8',20,20+n))
 d.materials=d.materials.map(m=>({name:m.name}));delete d.textures;delete d.images
 b.fill(32,20,20+n);Buffer.from(JSON.stringify(d)).copy(b,20)
 return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
}

