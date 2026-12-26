import {CanvasTexture,DataTexture,SRGBColorSpace} from 'three'
import {drawJersey} from './preview.mjs'
import {watch as addWatch} from './watch.mjs'

// The headless loader deliberately discards image maps. Keep the two
// states distinct there too, with a small printable number at the same UVs.
function headlessBib(){
 const data=new Uint8Array(256*256*4).fill(255)
 function rect(x,y,w,h,r,g,b){
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)data.set([r,g,b],(j*256+i)*4)
 }
 rect(100,54,56,48,195,204,208)
 rect(101,55,54,46,255,254,249)
 rect(101,55,54,9,20,41,67)
 rect(101,90,54,11,5,121,152)
 rect(101,86,54,1,236,88,60)
 for(const [i,d] of [...'4473'].entries()){
  const x=103+13*i
  const ink=(u,v,w,h)=>rect(x+u,66+v,w,h,19,27,37)
  if(d==='4')ink(0,0,3,10)
  else ink(0,0,10,3)
  if(d!=='7')ink(0,8,10,3)
  ink(8,0,3,18)
  if(d==='3')ink(0,15,10,3)
 }
 return new DataTexture(data,256,256)
}

function cleanJersey(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 drawJersey(canvas.getContext('2d'),false)
 return new CanvasTexture(canvas)
}

const active=new WeakMap()
export function createLayers(actor){
 if(active.has(actor))return active.get(actor)
 if(actor.recipe?.source!=='D01')throw Error('D01: expected Sara')
 let top
 actor.rig.traverse(m=>{if(m.material?.name==='Góra • bra')top=m.material})
 if(!top)throw Error('D01: missing jersey')
 const original=top.map
 const originalWatch=actor.rig.getObjectByName('D01_Zegarek_Tempo')
 let watch=originalWatch,parent=watch?.parent,other,closed=false
 const originalSlot=parent?.children.indexOf(watch)
 function setMap(texture){
  if(top.map===texture)return
  if(!!top.map!==!!texture)top.needsUpdate=true
  top.map=texture
 }
 function setBib(bib){
  if(original?bib:!bib){setMap(original);return}
  if(!other){
   other=original?cleanJersey():headlessBib()
   other.name=bib?'D01 • 4473':'D01 • Biały top'
   other.colorSpace=SRGBColorSpace
   other.flipY=original?.flipY??false
   if(original){
    other.wrapS=original.wrapS;other.wrapT=original.wrapT;other.anisotropy=original.anisotropy
   }
   other.needsUpdate=true
  }
  setMap(other)
 }
 function setWatch(on){
  if(!watch&&on){
   // Lower-detail actors omit the watch by default. Explicit selection
   // gets the light 14-sided variant on their own arm and bind matrix.
   addWatch({...actor,detail:1})
   watch=actor.rig.getObjectByName('D01_Zegarek_Tempo')
   parent=watch.parent
   watch.updateMatrixWorld(true)
  }
  if(!watch||!!watch.parent===on)return
  // Detach completely: exports may include meshes with visible=false.
  if(on){
   parent.add(watch)
   if(originalSlot!=null&&originalSlot<parent.children.length-1){
    parent.children.pop();parent.children.splice(originalSlot,0,watch)
   }
   watch.updateMatrixWorld(true)
  }else watch.removeFromParent()
  actor.diagnostics.draws+=on?1:-1
  actor.diagnostics.triangles+=(on?1:-1)*watch.geometry.index.count/3
 }
 function set({bib,watch}={}){
  if(closed)return
  if(typeof bib==='boolean')setBib(bib)
  if(typeof watch==='boolean')setWatch(watch)
 }
 function dispose(){
  if(closed)return
  closed=true
  actor.attachments?.delete(lifetime)
  setMap(original)
  other?.dispose()
  setWatch(!!originalWatch)
  if(watch&&!originalWatch){watch.geometry.dispose();watch.material.dispose()}
  active.delete(actor)
 }
 const lifetime={reset(){},update(){},dispose}
 const api={set,dispose}
 actor.attachments?.add(lifetime)
 active.set(actor,api)
 return api
}
