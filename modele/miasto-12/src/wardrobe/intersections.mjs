// node src/wardrobe/intersections.mjs [tee overshirt ...] [--base f] [--lod 0]
import {tops} from '../engine.mjs'
import {testGarments} from './garment-test.mjs'

const jobs=[]
for(const base of ['f','m'])for(const {id:top} of tops){
 const bottom=top==='track'?'jogger':top==='street'?'jorts':'denim'
 jobs.push({person:base,id:top,settings:{base,top,bottom}})
}
await testGarments(jobs)
