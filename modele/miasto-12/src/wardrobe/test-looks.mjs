// node src/wardrobe/test-looks.mjs --fitting --quick --person A03 --look szuter --lod 0
import {outfits,modular,presets} from '../engine.mjs'
import {testGarments} from './garment-test.mjs'

const jobs=[]
for(const {recipe:source} of presets){
 const person=source.source,body=modular(source)
 for(const {id,settings} of outfits)jobs.push({person,id,settings:{...body,...settings}})
}
await testGarments(jobs,{looks:true})
