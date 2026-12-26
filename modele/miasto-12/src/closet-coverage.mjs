import * as T from 'three'
import {pivot,shape} from './sculpt.mjs'
import {reduceExposedBody} from './lod.mjs'
import {physique} from './body.mjs'
import {fitPiece} from './closet-fit.mjs'
import {cutTraits} from './closet-rules.mjs'

// Cylindryczne mapy w pozie bazowej. Kieszenie i guziki nie zasłaniają skóry.
// Gęstość próbkowania jest niezależna od liczby wierzchołków modelu.
function envelopes(actor){
 const sk=actor.skeleton,hip=pivot(sk,'Hips'),neck=pivot(sk,'Neck')
 const N=96,H=300,step=H/(neck.y*1.12),circle=2*Math.PI
 const kind=sk.bones.map(b=>/Arm|Hand/.test(b.name)?1:0)
 const arms=[],legs=[]
 for(const s of ['Left','Right']){
  arms.push(['Arm','ForeArm','Hand'].map(k=>pivot(sk,s+k)))
  legs.push(['UpLeg','Leg','Foot'].map(k=>pivot(sk,s+k)))
 }
 let waist=null,waistRadius=null,hem=0,shorts=0
 function trousers(list){
  if(!list?.length)return
  const p=list.reduce((a,b)=>a.geometry.attributes.position.count>b.geometry.attributes.position.count?a:b).geometry.attributes.position
  const rim=new Float32Array(N)
  let min=neck.y
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),theta=.5+Math.atan2(p.getX(i),p.getZ(i)-hip.z-.009)/circle
   const j=Math.round(theta*N)%N
   min=Math.min(min,y)
   if(y>rim[j])rim[j]=y
  }
  const belt=Math.min(hip.y+(neck.y-hip.y)*.27,Math.max(...rim))
  waist=Array.from(rim,(_,i)=>Math.min(belt,Math.max(belt-.035,...[-3,-2,-1,0,1,2,3].map(j=>rim[(i+N+j)%N]))))
  // Sample just inside the waistband. A fixed percentage of the entire
  // waist makes a pinched notch above loose trousers under cropped tops.
  if(actor.detail===0)waistRadius=waist.map((y,i)=>{
   let r=0,hits=0
   for(let j=1;j<=4;j++)for(let k=-1;k<=1;k++){
    const d=maps[0][(Math.round(y*step)-j)*N+(i+k+N)%N]
    if(d>.025){r+=d;hits++}
   }
   return hits?r/hits:0
  })
  hem=Math.min(hip.y-.07,min+.05)
  if(min>legs[0][1].y&&min<hip.y-.09)shorts=min
 }
 const maps=Array.from({length:5},()=>new Float32Array(N*H))
 const mix=(l,r,t)=>l+(r-l)*t
 function project(g){
  const {position:p,skinIndex:si,skinWeight:sw}=g.attributes
  const result=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=+(x<0)
   let w=0
   for(let j=0;j<4;j++)w+=sw.getComponent(i,j)*kind[si.getComponent(i,j)]
   const ax=Math.abs(x)
   const arm=w>.49&&ax>Math.abs(arms[side][0].x)*.74
   const leg=!arm&&y<hip.y-.108*(neck.y-hip.y)
   const id=arm?1+side:leg?3+side:0
   result.push(coords({x,y,z},id))
  }
  return result
 }
 function coords({x,y,z},id){
  const arm=id===1||id===2,leg=id>=3
  let dx=x,dz=z-mix(hip.z,neck.z,(y-hip.y)/(neck.y-hip.y))-.009,v=y
  let along=-1,across=0
  if(arm||leg){
   const chain=(arm?arms:legs)[(id-1)%2]
   const [a,b]=y>=chain[1].y?chain:chain.slice(1)
   const vx=b.x-a.x,vy=b.y-a.y,len=Math.hypot(vx,vy)
   const t=((x-a.x)*vx+(y-a.y)*vy)/(len*len)
   dx=((x-a.x)*vy-(y-a.y)*vx)/len;dz=z-mix(a.z,b.z,t)
   along=vy/len;across=vx/len
   v=arm?neck.y-(a===chain[0]?0:chain[0].distanceTo(chain[1]))-len*t:y
  }
  return {x,y,z,id,u:N*(.5+Math.atan2(dx,dz)/circle),v:v*step,r:Math.hypot(dx,dz),dx,dz,arm,leg,along,across}
 }
 function paint(g){
  const vs=project(g),ix=g.index.array
  for(let i=0;i<ix.length;i+=3){
   const a=vs[ix[i]],b=vs[ix[i+1]],c=vs[ix[i+2]]
   // At the armhole and crotch, a single low-poly triangle can span
   // multiple charts. Rasterize the whole triangle in each adjacent chart.
   stamp(a,b,c)
   if(b.id!==a.id)stamp(b,c,a)
   if(c.id!==a.id&&c.id!==b.id)stamp(c,a,b)
  }
 }
 function stamp(a,b,c){
   if(b.id!==a.id)b=coords(b,a.id)
   if(c.id!==a.id)c=coords(c,a.id)
   const grid=maps[a.id]
   const x=a.u,y=a.v,p=b.u-x-N*Math.round((b.u-x)/N),q=b.v-y,r=c.u-x-N*Math.round((c.u-x)/N),s=c.v-y
   const det=p*s-q*r
   if(Math.abs(det)<1e-6)return
   const l=Math.ceil(x+Math.min(0,p,r)),h=Math.floor(x+Math.max(0,p,r))
   const lo=Math.max(0,Math.ceil(y+Math.min(0,q,s))),hi=Math.min(H-1,Math.floor(y+Math.max(0,q,s)))
   for(let Y=lo;Y<=hi;Y++)for(let X=l;X<=h;X++){
    const u=((X-x)*s-(Y-y)*r)/det,v=(p*(Y-y)-q*(X-x))/det
    if(u<-.001||v<-.001||u+v>1.001)continue
    const k=Y*N+(X+N)%N
    grid[k]=Math.max(grid[k],(1-u-v)*a.r+u*b.r+v*c.r)
   }
 }
 // Locate a continuous sleeve well past each shoulder. The binding switches
 // between upper arm and ribcage inside the armhole, where neither cylinder
 // covers a full ring. Keep a safety band near cuffs, straps and open necks.
 function sleeveEdge(map){
  let streak=0
  for(let y=Math.round(hip.y*step*.65);y<(neck.y-.065)*step;y++){
   let hits=0
   for(let x=0;x<N;x++)if(map[y*N+x]>.014)hits++
   streak=hits>N*.58?streak+1:0
   if(streak===3)return y+3
  }
  return Infinity
 }
 // A long shirt covers the waistband. Compress only the intersecting part
 // of a new bottom, following the arc of the shirt including open fronts.
 function tuck(g){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)
   if(y<hip.y-.12)continue
   const x=p.getX(i),z=p.getZ(i)
   const {u,v,r,dz}=coords({x,y,z},0)
   if(r<.012)continue
   let sum=0,hits=0
   for(let j=-1;j<=1;j++)for(let k=-2;k<=6;k++){
    const d=maps[0][(Math.round(v)+k)*N+(Math.round(u)+j+N)%N]
    if(d>.018){sum+=d;hits++}
   }
   if(!hits)continue
   const w=Math.min(1,(y-hip.y+.12)/.06)*Math.min(1,hits/8)
   const f=w*Math.max(0,Math.min(.47,1-(sum/hits-.018)/r))
   p.setX(i,x*(1-f));p.setZ(i,z-dz*f)
  }
  p.needsUpdate=true
  g.computeBoundingSphere();g.computeBoundingBox()
 }
 // Coarse triangles over the belly can span more than one chart. A closed
 // tube above AND below an isolated hole is opaque in between as well.
 let solid=null
 function shirtInterior(){
  const ring=new Uint8Array(H),map=maps[0]
  for(let j=Math.floor((hip.y-.07)*step);j<(neck.y-.13)*step;j++){
   let hits=0
   for(let k=0;k<N;k++)if(map[j*N+k]>.028)hits++
   ring[j]=+(hits>=N*.87)
  }
  solid=new Uint8Array(H)
  for(let j=3;j<H-3;j++)solid[j]=ring[j-3]&&ring[j+3]&&ring[j]
 }
 function under(g,{feet=false,inner=false,straps=false,lined=false}={}){
  const vs=project(g),p=g.attributes.position,ix=g.index.array,covered=new Uint8Array(p.count),kept=[]
  const cuffs=[sleeveEdge(maps[1]),sleeveEdge(maps[2])]
  for(let i=0;i<p.count;i++){
   const a=vs[i],u=Math.round(a.u),v=Math.round(a.v),map=maps[a.id]
   const side=+(a.x<0),shoulder=arms[side][0]
   // Preserve the inner placket in an open coat. Above the collarbone
   // only the central neckline needs this exception, not both shoulders.
   const yoke=inner&&a.y>hip.y+.76*(neck.y-hip.y)
   const placket=inner&&a.dz>0&&!a.id&&Math.abs(a.x)<Math.abs(shoulder.x)*(yoke?.36:.84)
   // Low-detail inner triangles can run from a visible lapel all the way
   // to the hidden side seam. Their hidden endpoints still affect the
   // silhouette, even when the neighbouring faces are removed below.
   let tucked=0
   if(inner&&(actor.detail>=2||lined)&&!a.id&&a.r>.01&&isFinite(cuffs[side])&&
    a.y>hip.y-.05&&a.y<neck.y-.025){
    const flank=Math.min(1,Math.max(0,(Math.abs(a.x/shoulder.x)-.30)/.44))
    tucked=(actor.detail>=2?(placket?.23:.27):.12)*flank*flank*(3-2*flank)
    p.setX(i,a.x-a.dx*tucked);p.setZ(i,a.z-a.dz*tucked)
    // Keep an underlayer from dropping below the seat on wide strides.
    if(actor.detail>=2&&a.y<hip.y&&a.dz<0)p.setY(i,a.y+.84*(hip.y-a.y)*Math.min(1,-a.dz/.08))
   }
   if(!a.id&&solid?.[v]&&Math.abs(a.x)<Math.abs(shoulder.x)*.82){
    covered[i]=1;continue
   }
   if((!a.id||yoke)&&isFinite(cuffs[side])&&!placket&&
    a.y>hip.y+.34*(neck.y-hip.y)&&a.y<neck.y+(inner?.014:0)&&Math.abs(a.x)>(yoke?.36:.47)*Math.abs(shoulder.x)){
    if(yoke){
     p.setY(i,a.y-.015)
     p.setZ(i,a.z-(a.z-shoulder.z)*(actor.detail?.43:.15))
    }
    covered[i]=1;continue
   }
   // The final row of visible thigh triangles can reach through the hem
   // on a coarse LOD. Ease their covered endpoints into the garment.
   if(shorts&&a.leg&&a.y>shorts-.018&&a.y<hem+.05){
    const t=Math.min(1,(a.y-shorts+.018)/.045)
    const f=t*t*(3-2*t)*(actor.detail>0?.19:.115)
    p.setX(i,a.x-a.dx*f*a.along)
    p.setY(i,a.y+a.dx*f*a.across)
    p.setZ(i,a.z-a.dz*f)
   }
   if(waist&&!inner&&!a.arm&&p.getY(i)>hem){
    const limit=waist[u%N],dy=limit-p.getY(i)
    // A triangle straddling the waistband keeps its covered vertices too.
    // Tuck that last row in before dropping fully hidden faces.
    if(waistRadius&&dy>-.043&&dy<.085&&a.r>.01){
     const t=Math.min(1,(dy+.043)/.044)
     const f=Math.min(.30,Math.max(0,1-(waistRadius[u%N]-.009)/a.r))*t*t*(3-2*t)
     p.setX(i,a.x-a.dx*f);p.setZ(i,a.z-a.dz*f)
     if(dy<=.009)continue
    }else if(dy>-.028&&dy<.085){
     const t=Math.min(1,(dy+.028)/.035)
     const f=1-.30*t*t*(3-2*t)
     p.setX(i,a.x*f);p.setZ(i,hip.z+(a.z-hip.z)*f)
    }
    if(dy>.009){covered[i]=1;continue}
   }
   if(feet&&p.getY(i)<legs[0][2].y+.009){covered[i]=1;continue}
   let hits=0,radius=0
   for(let y=v-1;y<=v+1;y++)for(let x=u-1;x<=u+1;x++){
    const r=map[y*N+(x+N)%N]
    if(r>0){hits++;radius+=r}
   }
   // A narrow overlap at the hem of a sleeve hides the difference
   // between a faceted cuff and a more finely tessellated arm.
   if(a.arm&&v>cuffs[side]-10&&a.r>0){
    const t=Math.min(1,(v-cuffs[side]+10)/6)
    const f=t*t*(3-2*t)*(actor.detail>1?.30:.19)
    p.setX(i,a.x-a.dx*f*a.along)
    p.setY(i,a.y+a.dx*f*a.across)
    p.setZ(i,a.z-a.dz*f)
    if(v>cuffs[side]-2){covered[i]=1;continue}
   }
   // Lower the side edge of the fitted sports layer at deep armholes.
   // Apply the same offset to the adjoining skin to keep the seam closed.
   if(straps&&!a.id){
    const h=(a.y-hip.y)/(neck.y-hip.y)
    const wing=Math.min(1,Math.max(0,(Math.abs(a.x/shoulder.x)-.53)/.19))
    const front=Math.max(0,1-Math.abs(a.x/shoulder.x)/.32)
    const q=Math.max(0,1-Math.abs(h-.647)/.11)*(wing+.62*front)
    if(q>0)p.setY(i,a.y-.022*q)
   }
   if(!hits||!a.r)continue
   radius/=hits
   const margin=inner?(actor.detail>=2?.018:.009):actor.detail>1?.012:.007
   const f=Math.min(1,hits/4)*Math.max(0,Math.min(.5,1-(radius-margin)/a.r)-tucked)
   if(f){
    p.setX(i,p.getX(i)-a.dx*f*(a.id?a.along:1))
    if(a.id)p.setY(i,p.getY(i)+a.dx*f*a.across)
    p.setZ(i,p.getZ(i)-a.dz*f)
   }
   if(hits>=8&&!placket)covered[i]=1
  }
  for(let j=0;j<ix.length;j+=3)
   if(!(covered[ix[j]]&&covered[ix[j+1]]&&covered[ix[j+2]]))kept.push(ix[j],ix[j+1],ix[j+2])
  g.setIndex(kept)
  p.needsUpdate=true
  g.computeBoundingSphere();g.computeBoundingBox()
 }
 return {under,paint,trousers,tuck,shirtInterior}
}

function patchBody(actor,asset,head,parts){
 const sk=actor.skeleton,cut=pivot(sk,'Neck').y+.006,skin=head.material,start=parts.length
 asset.scene.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const isSkin=m.material.name==='Cera'
  const mat=(isSkin?skin:m.material).clone(),geo=m.geometry.clone()
  const mesh=new T.SkinnedMesh(geo,mat)
  mesh.name='Body_'+(parts.length-start)
  parts.push(mesh)
  if(isSkin)mat.vertexColors=!!geo.attributes.color
  if(actor.recipe.source){
   shape(geo,physique(actor.recipe,m.skeleton))
   mesh.bind(sk,new T.Matrix4())
  }else{
   fitPiece(mesh,m.skeleton,actor,{slot:'body',size:0,sourceRecipe:{base:actor.recipe.base}})
  }
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
 })
 const g=head.geometry,p=g.attributes.position,ix=g.index.array,kept=[]
 for(let i=0;i<ix.length;i+=3){
  if(Math.max(p.getY(ix[i]),p.getY(ix[i+1]),p.getY(ix[i+2]))>=cut)kept.push(ix[i],ix[i+1],ix[i+2])
 }
 return new T.BufferAttribute(new (ix.constructor)(kept),1)
}

// The mask is rebuilt when clothes change. No ray casts during animation.
export function fitLayers(actor,originals,replaced,lists,asset,own,wasHidden,closedTop){
 const slots=Object.fromEntries(Object.entries(lists).map(([k,v])=>[k,v.slice()]))
 let head
 for(const [m,slot] of originals){
  if(m.material?.name==='Cera'&&(!head||m.morphTargetDictionary))head=m
  if(!slot||replaced.has(slot)||!(wasHidden.get(m)??m.visible))continue
  ;(slots[slot]??=[]).push(m)
 }
 if(!asset||!head)return null
 const mask=envelopes(actor)
 function cover(slot){
  for(const m of slots[slot]??[]){
   if(!m.isSkinnedMesh||m.name.endsWith('_Garderoba'))continue
   if(m.geometry.index?.count>24)mask.paint(m.geometry)
  }
 }
 cover('outer')
 if(lists.outer?.length&&lists.top?.length){
  const lined=lists.outer.some(m=>m.userData.piece==='C02-outer')&&actor.recipe.base==='f'&&!!actor.catalogOutfit
  for(const m of lists.top)mask.under(m.geometry,{inner:true,lined})
 }
 cover('top')
 if(closedTop)mask.shirtInterior()
 for(const m of lists.bottom??[])mask.tuck(m.geometry)
 cover('bottom');cover('socks');mask.trousers(slots.bottom)
 const start=own.length
 const index=patchBody(actor,asset,head,own)
 const straps=actor.recipe.base==='f'&&lists.top?.some(m=>cutTraits(m.userData.piece).cut==='strap')
 for(const m of own.slice(start)){
  mask.under(m.geometry,{feet:!!slots.shoes?.length,straps})
  reduceExposedBody(m.geometry,actor.detail)
 }
 return {head,index}
}

