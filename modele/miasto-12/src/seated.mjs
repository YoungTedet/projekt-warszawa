import {Matrix4,Vector3} from 'three'

// Łucja na trybunie, P01/03. Lokalne kwaterniony z ../src/trybuna.py
// w kolejności [x,y,z,w] i pozycja bioder w metrach, przed skalą postaci.
const sitting={
 offset:[0.0,0.573,0.018],
 Hips:[-0.6034117,0.0,0.0,0.7974298],
 Spine:[0.5110672,0.012996,0.024339,0.8590978],
 Spine1:[-0.0235903,0.0152428,0.0109877,0.9995451],
 Spine2:[-0.0525846,0.0077351,0.0043976,0.9985768],
 Neck:[0.2004503,0.0958926,0.0079657,0.9749671],
 Head:[-0.1833277,0.1514964,0.0445891,0.9702843],
 HeadTop_End:[0.0,0.0,0.0,1.0],
 Jaw:[0.0,0.2483173,0.9686787,-0.0],
 LeftEye:[0.080127,0.6700544,0.733133,-0.0843966],
 RightEye:[0.0691059,0.6713782,0.7343783,-0.0718616],
 LeftShoulder:[-0.0522887,-0.0821037,0.7848532,-0.6119888],
 LeftArm:[0.175892,0.033134,-0.3599583,0.9156386],
 LeftForeArm:[0.71992,0.0665704,-0.2375509,0.648732],
 LeftHand:[-0.0539501,-0.2923052,-0.1587902,0.9415056],
 LeftHandThumb1:[-0.0024669,0.6125418,0.5275214,-0.588649],
 LeftHandThumb2:[-0.0035806,0.5386467,0.2010772,0.8181778],
 LeftHandThumb3:[-0.0555686,-0.2156589,0.0924281,0.9704949],
 LeftHandThumb4:[0.0,0.0,-0.0,1.0],
 LeftHandIndex1:[0.0085748,-0.1815871,-0.1139851,0.9767088],
 LeftHandIndex2:[-0.0712001,-0.0973384,-0.1554219,0.980459],
 LeftHandIndex3:[-0.0567869,-0.0532838,-0.0859127,0.9932548],
 LeftHandIndex4:[-0.0,-0.0,-0.0,1.0],
 LeftHandMiddle1:[-0.0386983,-0.1589689,-0.1488748,0.9752269],
 LeftHandMiddle2:[-0.0587515,-0.0640028,-0.1879916,0.9783205],
 LeftHandMiddle3:[-0.0407422,-0.0567684,-0.1123091,0.9912134],
 LeftHandMiddle4:[0.0,-0.0,-0.0,1.0],
 LeftHandRing1:[-0.0701745,-0.1347644,-0.1782046,0.972192],
 LeftHandRing2:[-0.0562809,-0.0730759,-0.2176132,0.9716671],
 LeftHandRing3:[-0.0458574,-0.0574453,-0.1270586,0.989168],
 LeftHandRing4:[-0.0,0.0,0.0,1.0],
 LeftHandPinky1:[-0.1169746,-0.1567249,-0.2186314,0.9560097],
 LeftHandPinky2:[-0.0587144,-0.0709743,-0.2208437,0.9709497],
 LeftHandPinky3:[-0.0438191,-0.02271,-0.1141522,0.9922366],
 LeftHandPinky4:[0.0,-0.0,-0.0,1.0],
 LeftUpLeg:[-0.0860951,0.4627641,0.8800999,-0.0621388],
 LeftLeg:[0.7544715,0.0988502,0.1214787,-0.637373],
 LeftFoot:[0.1124108,0.051535,0.0724757,0.9896743],
 LeftToeBase:[0.1244114,-0.0116593,0.0284485,0.9917543],
 LeftToe_End:[0.0,0.0,0.0,1.0],
 RightShoulder:[0.0434191,-0.082714,0.761097,0.6418759],
 RightArm:[0.1544812,0.0324651,0.3756008,0.9132391],
 RightForeArm:[0.822989,-0.0591833,0.2415636,0.5107186],
 RightHand:[-0.125735,-0.2147423,0.1915589,0.9494112],
 RightHandThumb1:[0.0006088,0.6112963,0.5285695,0.5890083],
 RightHandThumb2:[-0.0044708,-0.5378665,-0.1997813,0.8190037],
 RightHandThumb3:[-0.0559049,0.2169223,-0.0910628,0.9703231],
 RightHandThumb4:[0.0,-0.0,0.0,1.0],
 RightHandIndex1:[0.0078879,0.1815118,0.118888,0.9761439],
 RightHandIndex2:[-0.0721925,0.0977374,0.1579233,0.9799469],
 RightHandIndex3:[-0.0580668,0.0535832,0.0883201,0.9929535],
 RightHandIndex4:[-0.0,-0.0,-0.0,1.0],
 RightHandMiddle1:[-0.0392639,0.1595012,0.153345,0.9744244],
 RightHandMiddle2:[-0.0596207,0.0641047,0.1903279,0.9778094],
 RightHandMiddle3:[-0.0419747,0.0572317,0.1144991,0.9908848],
 RightHandMiddle4:[0.0,-0.0,-0.0,1.0],
 RightHandRing1:[-0.0705938,0.1355165,0.1820939,0.971336],
 RightHandRing2:[-0.0570724,0.0732042,0.2196523,0.9711523],
 RightHandRing3:[-0.0470164,0.0580684,0.1289538,0.9888319],
 RightHandRing4:[-0.0,-0.0,0.0,1.0],
 RightHandPinky1:[-0.1173627,0.1574714,0.2217719,0.9551157],
 RightHandPinky2:[-0.0595312,0.0711039,0.2224748,0.970518],
 RightHandPinky3:[-0.0448196,0.0231463,0.1157098,0.9920014],
 RightHandPinky4:[-0.0,-0.0,-0.0,1.0],
 RightUpLeg:[0.0992718,0.2558517,0.9576724,0.0868824],
 RightLeg:[0.7341524,-0.090034,-0.1709324,-0.6509194],
 RightFoot:[0.1958152,0.077235,-0.1489955,0.9661736],
 RightToeBase:[0.1244114,0.0116593,-0.0284485,0.9917543],
 RightToe_End:[0.0,-0.0,-0.0,1.0],
 WeaponR:[-0.0066855,0.7884305,0.6150278,0.0085704]
}

// Stosuj po performance.update(), przywracaj przed performance.reset().
// Kopie należą do konkretnego szkieletu. Dwukrotne apply() bez reset()
// nie może zastąpić zapamiętanego ruchu pozą siedzącą.
export function createSeatPose(sk){
 const hips=sk.getBoneByName('Hips')
 const rotations=sk.bones.map(b=>{
  if(!Object.hasOwn(sitting,b.name)||sitting[b.name].length!==4)throw Error('Nieznana kość w pozie siedzącej '+b.name)
  return {bone:b,values:sitting[b.name],saved:b.quaternion.clone()}
 })
 if(!hips||rotations.length!==Object.keys(sitting).length-1)throw Error('Niekompletny szkielet Łucji')
 const origin=hips.position.clone()
 let active=false
 function apply(){
  if(!active){
   origin.copy(hips.position)
   for(const {bone,saved} of rotations)saved.copy(bone.quaternion)
   active=true
  }
  hips.position.fromArray(sitting.offset)
  for(const {bone,values} of rotations)bone.quaternion.fromArray(values)
 }
 function reset(){
  if(!active)return
  hips.position.copy(origin)
  for(const {bone,saved} of rotations)bone.quaternion.copy(saved)
  active=false
 }
 return {apply,reset}
}

// Raz po sample(t,'seated') dla nowego aktora. Podparcie wyznaczamy
// na siatce po ubraniu i skinningu, we współrzędnych szkieletu przed
// skalowaniem. Profil odpowiada przednim powierzchniom shell() w bench.mjs.
export function fitSeat(bench,actor){
 const {rig}=actor
 rig.updateWorldMatrix(true,true)
 const inverse=rig.matrixWorld.clone().invert(),local=new Matrix4()
 const p=new Vector3(),seat=[],back=[]
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  local.multiplyMatrices(inverse,m.matrixWorld)
  const n=m.geometry.attributes.position.count
  for(let i=0;i<n;i++){
   m.getVertexPosition(i,p).applyMatrix4(local)
   if(Math.abs(p.x)>.246)continue
   if(p.y>.32&&p.y<.53&&p.z>-.153&&p.z<.27)seat.push(p.clone())
   if(p.y>.435&&p.y<1.08&&p.z<-.09)back.push(p.clone())
  }
 })
 if(!seat.length)throw Error('Brak punktów podparcia w pozie siedzącej')
 let sy=1,dz=0
 // Przesunięcie oparcia zmienia miejsce oparcia bioder na lekko
 // wklęsłym siedzisku. Drugi przebieg uwzględnia tę różnicę.
 for(let pass=0;pass<2;pass++){
  sy=Infinity
  for(const {x,y,z} of seat){
   const h=.468+.014*(x/.235)**2+.005*((z-dz-.059)/.219)**2
   sy=Math.min(sy,(y-.0012)/h)
  }
  dz=0
  for(const {x,y,z} of back){
   const v=y/sy
   if(v<.465||v>1)continue
   const front=-.146-.375*(v-.482)+.023*(x/.235)**2
   dz=Math.min(dz,z-front-.007)
  }
 }
 // Fotel ma własny układ współrzędnych i może być obok aktora w scenie.
 // Zmieniamy wysokość względem posadzki, nie podnosząc stóp stelaża.
 local.makeScale(1,sy,1).setPosition(0,0,dz).premultiply(rig.matrixWorld)
 if(bench.parent){
  bench.parent.updateWorldMatrix(true,false)
  local.premultiply(inverse.copy(bench.parent.matrixWorld).invert())
 }
 local.decompose(bench.position,bench.quaternion,bench.scale)
 bench.updateMatrixWorld(true)
 return bench
}
