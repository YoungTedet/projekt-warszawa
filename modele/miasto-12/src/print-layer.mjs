import * as T from 'three'
import {pivot} from './sculpt.mjs'
import {prints,drawPrint} from './prints.mjs'

// Peleton i rozety są wycięte z tkaniny, a nie naklejone na nią.
// Razem z główną częścią tworzą jedną powierzchnię do projekcji.
const panels=new Set(['Tkanina','Peleton','Rozety żakardowe'])
const ids=new Set(prints.map(p=>p.id))

function printTexture(id,detail){
 const size=detail?256:1024
 const canvas=typeof document!=='undefined'?document.createElement('canvas'):
  typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(size,size):null
 let map
 if(canvas){
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  if(ctx){
   const s=size/1088
   ctx.setTransform(s,0,0,s,32*s,32*s)
   drawPrint(ctx,id)
   map=new T.CanvasTexture(canvas)
  }
 }
 // Testy geometrii bez Canvas zachowują siatkę, UV i identyfikator projektu.
 // Przezroczysty piksel nie wprowadza obcego znaku ani białego prostokąta.
 if(!map){
  map=new T.DataTexture(new Uint8Array(4),1,1)
  map.userData.deferred=true
 }
 map.name='Nadruk_'+id
 map.colorSpace=T.SRGBColorSpace
 map.flipY=false
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.anisotropy=4
 map.needsUpdate=true
 return map
}

// Na bluzie z lampasami i koszulce kolarskiej haft i zamek współdzielą
// materiał. Wycinamy tylko trójkąty małego haftu na lewej piersi.
function trimEmblem(mesh,neck){
 const g=mesh.geometry,p=g.attributes.position,ix=g.index.array
 const kept=[]
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const x=(p.getX(a)+p.getX(b)+p.getX(c))/3
  const y=neck-(p.getY(a)+p.getY(b)+p.getY(c))/3
  if(x>.027&&x<.151&&y>.078&&y<.192&&p.getZ(a)>.048)continue
  kept.push(a,b,c)
 }
 if(kept.length!==ix.length)g.setIndex(kept)
}

export function applyPrint({rig,sk,r,detail=0}){
 const original=!r.print||r.print==='original'
 if(original&&r.top!=='street')return null
 const id=original?'powisle':r.print
 if(id!=='none'&&!ids.has(id))return null
 const tops=rig.children.filter(m=>m.isSkinnedMesh&&m.name.startsWith('Top_'))
 if(!tops.length)return null
 const neck=pivot(sk,'Neck').y
 const back=r.printPlace==='back',chest=r.printPlace==='chest'
 const side=back?-1:1,female=r.base==='f'
 const size=T.MathUtils.clamp(r.printSize??0,-1,1)
 const wide=r.top==='street'
 // Kolarska góra zwęża się tuż pod pachami. Jej największy nadruk
 // kończy się przed bocznym szwem i kieszeniami.
 const stretch=r.top==='cycling'&&size>0?.09:.27
 const span=(chest?(female?.104:.116):wide?(female?.283:.315):(female?.238:.268))*(1+stretch*size)
 const cx=chest?(female?.072:.082):0
 const cy=neck-(chest?.149:back?.227:wide?.262:.235)
 const radius=span*.5
 const positions=[],normals=[],uv=[],bones=[],weights=[],indices=[]
 const arm=sk.bones.map(b=>/Arm|Hand/.test(b.name))
 for(const m of tops){
  const name=m.material.name
  if(name==='Sitodruk'||(name==='Emalia'&&(!back||id==='none'))){
   m.removeFromParent()
   m.geometry.dispose();m.material.dispose()
   continue
  }
  if((!back||id==='none')&&['track','cycling'].includes(r.top)&&
     ['Wypustka','Suwak','Nikiel'].includes(name))trimEmblem(m,neck)
  if(id==='none'||!panels.has(name))continue
  const g=m.geometry,{position:p,normal:n,skinIndex,skinWeight}=g.attributes
  const src=g.index.array,remap=new Map()
  function copy(i){
   if(remap.has(i))return remap.get(i)
   const j=positions.length/3
   remap.set(i,j)
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   // Przesunięcie wzdłuż osi projekcji zapobiega szczelinom na szwach
   // między panelami o różnych normalnych, także po eksporcie do GLB.
   positions.push(x,y,z+side*.00085)
   normals.push(n.getX(i),n.getY(i),n.getZ(i))
   uv.push(.5+side*(x-cx)/span,.5-(y-cy)/span)
   for(let k=0;k<4;k++){
    bones.push(skinIndex.getComponent(i,k))
    weights.push(skinWeight.getComponent(i,k))
   }
   return j
  }
  for(let i=0;i<src.length;i+=3){
   const a=src[i],b=src[i+1],c=src[i+2]
   const ax=p.getX(a),ay=p.getY(a),bx=p.getX(b),by=p.getY(b),dx=p.getX(c),dy=p.getY(c)
   if(Math.min(ax,bx,dx)>cx+radius||Math.max(ax,bx,dx)<cx-radius||
      Math.min(ay,by,dy)>cy+radius||Math.max(ay,by,dy)<cy-radius)continue
   // Orientacja w rzucie XY rozróżnia przód i tył również na dopasowanej
   // koszulce, której plecy miejscami przechodzą przez płaszczyznę Z=0.
   if(side*((bx-ax)*(dy-ay)-(dx-ax)*(by-ay))<=0)continue
   let sleeve=0
   for(const v of [a,b,c])for(let k=0;k<4;k++){
    if(arm[skinIndex.getComponent(v,k)])sleeve+=skinWeight.getComponent(v,k)
   }
   if(sleeve>2.5)continue
   indices.push(copy(a),copy(b),copy(c))
  }
 }
 if(!indices.length)return null
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 g.setIndex(indices)
 g.computeBoundingBox();g.computeBoundingSphere()
 const map=printTexture(id,detail)
 const mat=new T.MeshStandardMaterial({name:'Nadruk • '+id,map,roughness:.83,metalness:0,
  alphaTest:.41,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 mat.addEventListener('dispose',()=>map.dispose())
 const mesh=new T.SkinnedMesh(g,mat)
 mesh.name='Print_'+id
 mesh.userData.print=id
 mesh.bind(sk,new T.Matrix4())
 rig.add(mesh)
 return mesh
}
