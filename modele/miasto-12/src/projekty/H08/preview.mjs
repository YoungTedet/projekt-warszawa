import {bySource,createEngine} from '../../engine.mjs'
import {age,smile} from './age.mjs'
import {kerchief} from './kerchief.mjs'
import {floral,apron} from './fabrics.mjs'
const source={id:'H08',base:'f',key:'f-probahh',label:'Janina',age:84,photo:'P05/02',group:'Sąsiedzi',
 height:154,top:'blouse',bottom:'skirt',tc:'#233d29',bc:'#293e2a',hair:'short',shade:'#ded4cb',extras:'scarf,apron'}
export const settings={source:'H08',face:'H08',head:'H08',base:'f',blend:0,seed:84,height:154,age:.99,stylize:.21,style:'pixie',
 hairColor:'#cfc5b2',volume:-.59,roots:.17,parting:.25,brow:'silk',browColor:'#9b836d',skin:'#fff5ed',iris:'#6e6958',
 bodyFat:.17,shoulders:-.08,bust:-.16,hips:.11,belly:.18,waist:.21,
 eyes:-.05,lids:-.19,jaw:.3,cheeks:.38,noseWidth:.14,noseTip:-.3,chin:-.17,spacing:.09,
 lipTint:.05,lipColor:'#bc846c',blush:.065,blushColor:'#cc8e76',lips:-.4,corners:.24,
 brows:-.21,browWeight:-.52,browDensity:-.57,browArch:-.07,topColor:'#ffffff',bottomColor:'#ffffff',shoes:'#ffffff'}
let users=0
export async function preview(load,detail=0){
 const model=await load(detail?'H08-daleko.glb':'H08.glb')
 const engine=createEngine({limit:1,load:()=>model})
 if(!bySource.has('H08'))bySource.set('H08',source)
 users++
 let actor
 try{
  actor=await engine.create(settings,{detail})
  dress(actor)
  actor.root.name='H08_Janina';actor.sample(0,'pose','happy',.31)
  const release=actor.dispose
  actor.dispose=()=>{release();engine.dispose()}
  return actor
 }catch(e){actor?.dispose();engine.dispose();throw e}
 finally{if(!--users&&bySource.get('H08')===source)bySource.delete('H08')}
}
const {sin,cos,abs,exp,PI}=Math,tau=2*PI,sq=x=>x*x,smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
function dress(actor){
 let blouse,skirt
 const remove=[]
 actor.rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const name=m.material.name
  if(/^Akcesoria_|^Pasmanteria_|^Twarz_i_nakrycie/.test(m.name)||name==='1d2d1e'){remove.push(m);return}
  age(actor,m)
  const g=m.geometry,{position:p,uv}=g.attributes
  if(name==='Cera'){
   // The rig has separate calves under the skirt. Tint those vertices in
   // place so the opaque tights keep the exact knee and ankle weights.
   const color=g.attributes.color
   for(let i=0;i<p.count;i++){
    const y=p.getY(i)
    if(y>.65)continue
    const stretch=.96+.18*exp(-sq((y-.423)/.065))+.053*cos(135*y+53*p.getX(i))
    color.setXYZ(i,color.getX(i)*.041*stretch,color.getY(i)*.055*stretch,color.getZ(i)*.079*stretch)
   }
  }
  if(name==='Góra • blouse'){
   blouse=m
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const tuck=smooth((.998-y)/.084)*(1-smooth((abs(x)-.187)/.07))
    const fold=.004*sin(123*x+17*y)*tuck+.0026*sin(92*y-9*x)
    const relax=exp(-sq((y-1.091)/.078))*smooth((z-.087)/.086)*smooth((abs(x)-.045)/.072)
    p.setXYZ(i,x*(1-.122*tuck),y,z+fold-.038*tuck*smooth((z-.074)/.082)-.026*relax)
   }
  }else if(name==='Spódnica • zakładki'){
   skirt=m
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=uv.getX(i),v=uv.getY(i)
    const wave=sin(tau*8*u+v+sin(tau*3*u))+.42*sin(tau*15*u+3*v)
    const fold=wave*.044*smooth(v*2)
    const belt=smooth((.22-v)/.22)
    p.setXYZ(i,x*(.943-.075*v+fold-.154*belt),y+.008*wave*v+.007*belt,.032+(z-.032)*(.985-.117*v+fold-.035*belt)+.019*belt)
   }
  }else{
   if(m.name.startsWith('Hair_'))m.visible=false
   return
  }
  g.computeVertexNormals();g.computeBoundingSphere()
 })
 for(const m of remove){
  m.removeFromParent();actor.diagnostics.draws--
  actor.diagnostics.triangles-=m.geometry.index.count/3
  m.geometry.dispose();m.material.dispose()
 }
 floral(actor,blouse,skirt);apron(actor,skirt)
 kerchief(actor);smile(actor)
}
