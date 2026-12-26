import * as T from 'three'

// A tile of twill with mirrored diagonal ribs. Work in bind coordinates.
// A repeat is 64 mm across, so density does not depend on atlas packing.
let tile,owners=0
function twill(){
 const n=128,bytes=new Uint8Array(4*n*n)
 let seed=71239
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+y*n)
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const heather=(seed/4294967296-.5)*53
  const lane=x%32,diag=lane<16?lane:32-lane
  const stitch=Math.cos((diag+y)*Math.PI*.25)
  const weft=Math.sin((x+y%2)*Math.PI*.5)
  const v=203+stitch*16+heather+5*weft+(lane<16?2:-2)
  bytes[i]=Math.min(v+1,255);bytes[i+1]=v;bytes[i+2]=v-2;bytes[i+3]=255
 }
 const t=new T.DataTexture(bytes,n,n)
 t.name='Wełna • jodełka';t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
 return t
}
export function wool(mesh,r){
 const mat=mesh.material,g=mesh.geometry,p=g.attributes.position
 const uv=new T.Float32BufferAttribute(new Float32Array(p.count*2),2)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  uv.setXY(i,(x+.31*z)*20.0,(y-.18*z+.075*x)*20.0)
 }
 g.setAttribute('uv',uv)
 mat.normalMap=null;mat.map=tile??=twill();owners++
 mat.addEventListener('dispose',()=>{if(--owners===0){tile.dispose();tile=null}})
 mat.color.set(mat.name==='434141'?'#696d74':'#51565d').multiply(new T.Color(r.topColor))
 mat.roughness=.97;mat.vertexColors=!!g.attributes.color
}

export function portraitLight(mat){
 const skin=mat.name==='Cera'||mat.name==='Rysy'
 const hair=mat.name==='Włosy'
 if(!skin&&!hair)return
 mat.customProgramCacheKey=()=>skin?'portrait-skin-v2':'portrait-hair-v2'
 mat.onBeforeCompile=shader=>{
  // A positive mip bias suppresses high frequency pores without flattening
  // wrinkles or the lower lip. Keep premultiplied transparent edges intact.
  if(skin)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace(/texture2D\( map, vMapUv \)/g,'texture2D( map, vMapUv, 1.25 )'))
  const end='#include <lights_fragment_end>'
  const soft=skin?
   'reflectedLight.indirectDiffuse *= vec3(1.19,1.025,.98) + .13 * edge; reflectedLight.directSpecular *= .63;':
   'reflectedLight.indirectDiffuse *= 1.02 + .67 * edge; reflectedLight.directSpecular *= .45;'
  shader.fragmentShader=shader.fragmentShader.replace(end,end+'\n{float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.3);'+soft+'}\n')
 }
}

