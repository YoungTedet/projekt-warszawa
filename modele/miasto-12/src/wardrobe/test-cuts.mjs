// node src/wardrobe/test-cuts.mjs [--fitting | --dense | --quick]
// node src/wardrobe/test-cuts.mjs --person A03 --look denim-wide,adi-wide --lod 0
import {legCuts,modular,presets,outfits} from '../engine.mjs'
import {testGarments} from './garment-test.mjs'

// Keep the upper garment, body sliders and shoulder adjustments fixed.
// The original cut is the control for each long trouser pattern.
const jobs=[],long=['denim','cargo','chino','jogger']
for(const {recipe:source} of presets){
 const person=source.source,body=modular(source)
 for(const bottom of long)for(const {id:legCut} of legCuts){
  jobs.push({person,id:bottom+'-'+legCut,settings:{...body,bottom,legCut}})
 }
 // test-looks covers original gallery settings. Keep the woven fabric,
 // opening and hem of each look when switching just the leg cut.
 for(const {id,settings} of outfits){
  if(!long.includes(settings.bottom))continue
  for(const {id:legCut} of legCuts){
   if(legCut===settings.legCut)continue
   jobs.push({person,id:id+'-'+legCut,settings:{...body,...settings,legCut}})
  }
 }
}
if(process.argv.includes('--help')){
 const names=key=>[...new Set(jobs.map(key))].join(',')
 console.log([
  'node src/wardrobe/test-cuts.mjs',
  'Bez opcji sprawdza pozę, chód, bieg i machanie. Filtry przyjmują listy ID po przecinku.',
  '  --fitting  10 próbek przymiarki',
  '  --dense    przymiarka co 0,2 s',
  '  --quick    6 próbek podnoszenia i opuszczania ręki w przymiarce',
  '  --person '+names(j=>j.person),
  '  --top '+names(j=>j.settings.top),
  '  --lod 0,1',
  '  --look '+names(j=>j.id)
 ].join('\n'))
}else await testGarments(jobs,{looks:true})
