import {rolldown} from 'rolldown'
import fs from 'node:fs'
for(const [n,out] of [['studio','studio'],['projekty','projekty'],['faces','twarze'],['gallery','ludzie'],['ensemble','obsada'],['api','warszawa']]){
 if(!fs.existsSync('src/'+n+'.mjs'))continue
 const b=await rolldown({input:'src/'+n+'.mjs',external:n==='api'?[/^three(\/|$)/]:[]})
 await b.write({file:'web/'+out+'.js',format:'es',minify:true})
 await b.close()
}

const {wardrobeModels,wardrobeItems,wardrobeSlots}=await import('./closet.mjs')
const catalog={version:1,models:wardrobeModels.map(({id,name})=>({id,name})),slots:wardrobeSlots,items:wardrobeItems}
fs.mkdirSync('web/closet',{recursive:true})
fs.writeFileSync('web/closet/catalog.json',JSON.stringify(catalog,null,2)+'\n')

const {generateResidents}=await import('./crowd.mjs')
fs.writeFileSync('web/closet/residents.json',JSON.stringify(generateResidents())+'\n')
if(process.argv.includes('--export')){
 fs.mkdirSync('tmp/jury',{recursive:true})
 const b=await rolldown({input:'src/closet-export.mjs'})
 await b.write({file:'tmp/jury/bake.js',format:'es',minify:true})
 await b.close()
}
