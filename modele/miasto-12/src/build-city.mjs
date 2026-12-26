// Uruchom node src/build-city.mjs w Silnik. Budujemy wyłącznie wariant
// podglądowy v38. Kopia gry w ../miasto-src pozostaje niezmieniona.
import {build} from 'vite'
import {resolve,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import {brotliCompressSync,brotliDecompressSync,constants} from 'node:zlib'

const here=dirname(fileURLToPath(import.meta.url))
const root=resolve(here,'../../miasto-src'), outDir=resolve(here,'../miasto')
const tmp=resolve(here,'../tmp/testcity')
const voices=resolve(root,'src/audio/pliki.js')
const marker='virtual:warszawa-kreator'
function once(source,needle,replacement){
 if(source.split(needle).length!==2)throw Error('Zmienił się punkt integracji v38 – '+needle)
 return source.replace(needle,replacement)
}
const adapter={
 name:'warszawa-podglad-kreatora',
 enforce:'pre',
 resolveId(id){
  if(id===marker)return resolve(here,'city.mjs')
  if(id.includes('/glosy/')&&/\.(mp3|m4a|ogg|wav)(\?|$)/i.test(id))throw Error('Prywatne nagranie poza podglądem')
 },
 load(id){
  // Pusta lista przed rozwinięciem globu Vite. Gra korzysta ze swojego
  // wariantu bez głosów, z napisami nad rozmówcami.
  if(id===voices)return 'export const URLS={};'
 },
 transform(source,id){
  if(id===resolve(root,'src/world/sky.js')){
   const row=source.match(/^const PHOTOS = .*$/m)
   if(!row)throw Error('Nieznany wariant nieba v38')
   return once(source,row[0],'const PHOTOS = {};') // proceduralne chmury gry
  }
  if(id!==resolve(root,'src/main.js'))return
  const head='import {cityPreview} from '+JSON.stringify(marker)+';\n'
  const start='hud.help(!q.has(\'x\') && !q.has(\'deska\'));'
  const preview="const visitor=q.get('kreator')==='1'?cityPreview({scene,camera,controls,mover,collision}):null;"
  let code=once(source,start,start+'\n'+preview)
  code=once(code,'world.draw(() => post.render());','visitor?.update(dt); world.draw(() => post.render());')
  const walkers='skate.walkers = traffic.sim.walkers;'
  code=once(code,walkers,walkers+' visitor?.reserve(skate.walkers);')
  code=once(code,"if (q.get('sasiedzi') !== '0')","if (false)")
  return head+code
 },
 transformIndexHtml(html){
  return once(html,'href="/data/city.json"','href="./data/city.json"')
 },
 generateBundle(_,bundle){
  for(const entry of Object.values(bundle)){
   if(/\.(mp3|m4a|wav|ogg|jpe?g|heic|png)$/i.test(entry.fileName))throw Error('Nieoczekiwany załącznik '+entry.fileName)
   if(entry.type==='chunk'&&Object.keys(entry.modules).some(path=>path.startsWith(root+'/glosy/')))throw Error('Niedozwolony import głosów')
  }
 }
}
fs.mkdirSync(tmp,{recursive:true})
await build({
 root,configFile:false,publicDir:false,cacheDir:resolve(tmp,'vite'),base:'./',plugins:[adapter],logLevel:'warn',
 // Osobny katalog wynikowy. Nie zostawiamy poprzednich pakietów z hashem.
 build:{outDir,emptyOutDir:true,assetsInlineLimit:0,chunkSizeWarningLimit:2500}
})

// Zamknięta lista zasobów publicznych v38. Bez glosy, zdjęć, źródeł i osobnej
// dużej obsady. Kreator ładuje własne pliki GLB spod ../rigs i ../wardrobe.
const publicRoot=resolve(root,'public')
const allow={
 data:/^(city\.json|far\.bin|patelnia\.bin)$/,
 img:/^(grafiki-[cy]|towary-[cy]|rosliny)\.webp$/,
 postacie:/^([\w-]+\.(ktx2|dat|txt)|basis\/basis_transcoder\.(js|wasm))$/,
 ruchy:/^(klipy|skaterzy)\.bin$/,
 skaterzy:/^[\w-]+\.(bin|webp)$/,
 snd:/^(autorzy\.txt|(?:grajek\/)?[\w-]+\.mp3)$/,
 tex:/^[\w-]+\.webp$/
}
for(const [dir,match] of Object.entries(allow)){
 const src=resolve(publicRoot,dir)
 for(const name of fs.readdirSync(src,{recursive:true})){
  const file=resolve(src,name)
  if(!fs.lstatSync(file).isFile())continue
  if(!match.test(name))continue
  const target=resolve(outDir,dir,name)
  fs.mkdirSync(dirname(target),{recursive:true})
  fs.copyFileSync(file,target)
 }
}
const records=[]
for(const file of fs.readdirSync(outDir,{recursive:true})){
 const f=resolve(outDir,file)
 if(!fs.lstatSync(f).isFile()||file.endsWith('.br'))continue
 const name=relative(outDir,f),n=fs.statSync(f).size
 if(/^(glosy|sasiedzi)\/|\.(jpg|jpeg|heic|png|m4a|ogg|wav)$/i.test(name)||(/\.mp3$/i.test(name)&&!name.startsWith('snd/')))throw Error('Niedozwolony plik '+name)
 let bytes=n
 if(/\.(json|js|css|html|bin|svg|txt|dat|wasm)$/i.test(name)&&n>350){
  const b=fs.readFileSync(f)
  const packed=brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:5}})
  if(packed.length<n){
   if(!brotliDecompressSync(packed).equals(b))throw Error('Błąd kompresji '+name)
   fs.writeFileSync(f+'.br',packed)
   bytes=packed.length
  }
 }
 records.push({name,n,bytes})
}
fs.writeFileSync(resolve(tmp,'miasto.json'),JSON.stringify(records))
console.log('Podgląd v38',records.length,'plików,',records.reduce((s,r)=>s+r.bytes,0),'B po kompresji')
