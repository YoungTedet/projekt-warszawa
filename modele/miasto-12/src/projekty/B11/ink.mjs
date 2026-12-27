import {ink} from '../A11/ink.mjs'
const {abs,min,max,cos,sin}=Math
function draw(line,paint){
 // Flared textile cross with concave arms and a slight hand-cut wobble.
 paint(-191,-218,191,218,(x,y)=>{
  const X=abs(x)/191,Y=abs(y)/218
  const edge=.004*cos(.09*y)+.002*sin(.19*x)
  const vertical=X<.187+.407*Y**1.86+edge&&Y<.936+.018*cos(5.4*X+2.7)
  const horizontal=Y<.146+.245*X**1.32-edge&&X<.971+.022*cos(9*Y+.6)
  return vertical||horizontal?1:0
 })
 const paths=[
  [-171,30,-165,-48,-161,14],[-168,6,-134,-45,-167,-10,-134,34],
  [-132,25,-124,-30,-124,13],[-137,-24,-116,-35,-101,-29,-108,-13,-125,-6,-100,24],
  [-94,-24,-63,-28,-94,22,-63,19],[-96,-3,-69,-7],
  [58,-19,71,3,84,-25,64,23],[70,1,76,-2],
  [90,-30,97,25,114,-9,119,30,137,-39],
  [158,-43,146,-25,141,7,150,33,163,26,172,-9,168,-37,153,-36,144,-23]
 ]
 for(const [k,path] of paths.entries()){
  // Broad downstroke, lifting off into each terminal.
  const p=path.map((x,i)=>i%2?x*1.17+2.4*sin(i+k):x+1.6*cos(i+k))
  for(let i=2;i<p.length;i+=2){
   const down=p[i+1]>p[i-1]
   const [x,y,X,Y]=p.slice(i-2,i+2)
   line([x,y,.74*X+.26*x,.74*Y+.26*y],down?7.1:4.7,2)
   line([.74*X+.26*x,.74*Y+.26*y,X,Y],down?4.8:3.1,2)
  }
 }
 line([-176,52,-131,43,-86,37,-68,41],2.4,2)
 line([66,36,104,34,159,51],2.3,2)
}
export function cross(level,print){
 return ink(level,print,print?'Kajtek • KRZYWO':'Kajtek • czerwień',[602,650],
 [[189,51,60],[31,25,31],[193,55,62]],draw)
}
