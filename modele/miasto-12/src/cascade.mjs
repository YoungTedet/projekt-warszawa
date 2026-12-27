// Sculpted guide ribbons in the local eye frame, millimetres. Each row gives
// centre, half-width vector, depth and optional curvature of the cross-section.
// Front layers fall over the clavicles, the broad inner layer rests on the back.
export function cascade({panel,strand,quality,random,beginSide}){
 const fine=quality==='high'||quality==='ultra'
 const accent=quality!=='low'
 panel([[0,94,-64,38,0,0,9,7],[0,92,-111,66,0,0,15,20],
  [0,62,-149,83,0,0,18,28],[0,18,-167,93,0,0,17,30],
  [-2,-39,-173,94,0,0,20,23],[-4,-78,-180,97,0,0,19,17],
  [2,-119,-193,107,0,0,17,11],[6,-171,-206,113,0,0,17,12],
  [2,-232,-215,112,0,0,17,11],[-3,-282,-209,107,0,0,14,9],
  [1,-329,-206,101,0,0,11,8],[6,-364,-196,79,0,0,3,7]],
  {back:true,steps:44,cols:54,ridges:7,shade:.88,ends:58,arc:.235})
 // Consume the same sequence of guide offsets across all four resolutions.
 const sides=[-1,1].map(s=>({s,offsets:Array.from({length:11},random)}))
 for(const {s,offsets} of sides){
  beginSide(s)
  let j=0
  const next=()=>offsets[j++]
  const bias=s===1?1:-1
  const part=-11*s,drop=7*bias+8*(next()-.5)
  const bend=4*(next()-.5)
  const sweep=pts=>pts.map(([x,y,z])=>[x*s,y,z])
  // A continuous curve over the ear. The negative Z edge gradually folds
  // around the shoulder rather than taking a diagonal shortcut through it.
  panel([[part,99,-43,0,11,-53,7,5],[part+24,104,-48,0,9,-60,11,8],
   [56,90,-57,0,10,-67,13,16],[77,60,-66,2,7,-73,14,18],
   [87,22,-74,1,6,-75,14,16],[91,-20,-79,1,3,-77,14,17],
   [93,-57,-88,2,11,-81,14,11],[97,-83,-116,1,14,-63,14,8],
   [105,-110,-159,3,9,-34,14,6],[110,-130,-188,9,0,-12,14,4],
   [112,-185,-203,14,0,-8,13,3],[103,-241,-216,18,0,-4,10],
   [110,-288,-211,14,0,1,7],[98,-317+drop,-199,2,0,0,1]],
   {s,steps:45,cols:30,ridges:4,arc:.2,shade:.96})
  // Full locks at the hairline, with a shallower arch on the short side.
  panel([[part,52,16,0,8,-11,6],[part+12,62+2*s,22,0,11,-17,10],
   [30,65+4*s,21,4,11,-19,13],[54,55+6*s,12,9,9,-23,14],
   [71,29,4,13,6,-26,13],[77,-6,2,17,1,-25,12],
   [76,-42,2,21,0,-21,12],[82,-78,7,25,1,-15,12],
   [98+bend,-116,13,28,1,-8,12],[97+bend,-157,19,30,1,-3,13],
   [85,-200,29,34,0,1,11],[81,-238,48,32,1,0,11],
   [91,-269,59,25,-2,0,9],[76,-302+drop,61,17,1,-1,7],
   [56,-319+drop,61,10,1,0,4],[49,-343+drop,60,1,0,-1,.76]],
   {s,steps:52,cols:34,ridges:4,shade:1.04,ends:7,arc:.18})
  // Diagonal temple layer breaks up the contour, with a rounded turn inward.
  panel([[part+3,81,1,0,8,-14,5],[25,88+4*s,5,3,11,-19,11,4],
   [59,73,-4,5,9,-23,12,6],[83,44,-14,7,6,-25,13,5],
   [94,5,-21,8,2,-23,11,5],[94,-36,-17,9,1,-20,11,3],
   [104,-80,-4,11,1,-11,11],[113,-122,10,14,2,-9,10],
   [112,-166,22,16,2,-5,9],[96,-196+drop*.52,36,13,2,-3,6],
   [87,-227+drop*.5,56,2,0,-1,.75]],{s,steps:35,cols:22,ridges:3,shade:1.04,arc:.23})
  // Front sweep narrows before touching the cheek, then widens over the zipper.
  strand(sweep([[part,53,21],[part+12,61+s*2,34],[40,51+s*4,32],
   [60,28,23],[66,-5,22],[63,-40,20],[71,-76,19],[83,-118,23],
   [78+bend,-168,32],[66,-205,45],[57,-242,61],[61,-273+drop,65],
   [51,-306+drop,66]]),10,5,44,1.02,'front',-.24*s)
  // Long independent back waves give the ends a stepped silhouette.
  for(let i=0;i<3;i++){
   const x=17+i*32
   const off=i*11+drop*.53+10*(next()-.5)
   strand(sweep([[5+i*14,94,-90],[x*.59,77,-135+i*4],[x*.91,41,-169+i*6],
    [x*1.04,4,-182+i*6],[x*1.0,-67,-193+i*6],[x-.2*off,-123,-211],
    [x+6,-192,-224],[x+10,-236,-229],[x-3,-289,-220],
    [x-6,-329+off*.75,-212],[x+8,-377+off,-202]]),
    21-i,8,37,.9+.07*i,'back',.16*s)
  }
  if(accent){
   strand(sweep([[part+3,74,16],[37,81+3*s,20],[77,51,13],
    [89,14,4],[89,-37,4],[98,-74,14],[110,-120,25],[107,-167,31],
    [86,-213,40],[88,-248,61],[93,-280,71],[70,-319+drop,68],[65,-354+drop,58]]),
    10.2,5.3,46,1.12,'front',-.16*s)
   strand(sweep([[part+4,86,-7],[54,92,-24],[87,58,-35],[102,10,-42],
    [102,-44,-51],[105,-76,-85],[112,-115,-149],[121,-150,-189],
    [125,-210,-210],[115,-248,-222],[118,-287+drop,-215]]),12,7,38,1.02,'back',.52*s)
  }
  if(accent){
   // A narrow face-framing lock bends towards the nape under the outer sweep.
   strand(sweep([[part+17,88,-21],[59,77,-27],[92,47,-50],[100,8,-66],
    [98,-38,-83],[98,-74,-115],[103,-103,-159],[111,-147,-187],
    [118,-194,-207],[122,-242,-218],[106,-296+drop,-208]]),
    19,8,36,.94,'back',.49*s)
  }
  if(fine){
   for(let i=0;i<2;i++){
    const dx=i*7,turn=(next()-.5)*8
    strand(sweep([[part+3,66,29],[part+24,65+4*s+dx,37],[51,42+dx,30],
     [65+dx,16,26],[63+dx,-13,23],[58+dx,-46,19+i],[68+dx,-86,19],
     [77+dx,-126,26],[68+dx+turn,-171,31],[60+dx,-200,42],[45+dx,-217-drop,55]]),
     i?2.35:1.55,i?1.4:1.05,38,.95+.16*i,'front')
   }
   strand(sweep([[100,-88,13],[118,-127,18],[124,-165,20],[105,-207,35],
    [103,-237,49],[111,-279,58],[112,-302+drop,61],[98,-322+drop,53]]),
    3.8,2.4,29,.92,'front')
  }
  if(accent){
   // Feather the root across the forehead instead of drawing a hard dark line.
   strand(sweep([[part,48,20],[part+8,51,28],[25,54+3*s,32],[44,44+4*s,29],
    [54,28+s*4,24],[60,8,19],[58,-12,17],[60,-32,14]]),
    6.2,3.8,28,.92,'front',-.3*s)
  }
  if(s>0){
   // A diagonal fringe overlaps the part on the fuller side.
   strand([[part-2,49,22],[1,55,33],[24,54,36],[44,40,34],
    [53,22,27],[56,6,22],[60,-7,21],[70,-26,13]],7.3,3.6,29,.97,'front',-.18)
   strand([[part,52,24],[4,53,33],[26,54,36],[41,41,33],[54,24,28],
    [56,1,24],[65,-26,18]],2.25,1.37,27,1.06,'front',-.23)
  }
  if(quality==='ultra'){
   for(let i=0;i<4;i++){
    const dx=3.1*i-5,delta=next()*8
    strand(sweep([[23,85,-35+dx],[53,91,-35+dx],[83,65,-40+dx],[101+delta,15,-42+dx],
     [104+delta,-24,-23+dx],[109+delta,-71,-15+dx],[117+delta,-109,6+dx],
     [123-dx,-152,15+dx],[113-dx,-187,27+dx],[85-dx,-223+delta,50+dx]]),
     1.16,.72,37,1.08,'front')
   }
  }
 }
}

