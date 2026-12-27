// Side portrait of a city cyclist on a high wheeler. One pass over the
// existing 29 mm patch, independent of fonts, images, DOM and external art.
// Coordinates are in the same 1024-unit square as the other shirt details.
export function drawEmblem(ctx){
 const wine='#6e1221',ruby='#ab1425',scarlet='#d52534',silk='#f36558'
 const tau=2*Math.PI
 ctx.save()
 ctx.lineJoin=ctx.lineCap='round'
 function stroke(color,width,pattern=[]){
  ctx.strokeStyle=color;ctx.lineWidth=width
  ctx.setLineDash(pattern);ctx.stroke();ctx.setLineDash([])
 }
 function line(x,y,...points){
  ctx.beginPath();ctx.moveTo(x,y)
  for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
 }
 function circle(x,y,r){
  ctx.beginPath();ctx.arc(x,y,r,0,tau)
 }
 function fill(color){ctx.fillStyle=color;ctx.fill()}
 function satin(body,rim=8,angle=0){
  ctx.closePath()
  stroke(wine,rim*2);fill(body)
  ctx.save();ctx.clip()
  ctx.beginPath()
  for(let i=-770;i<1570;i+=12){
   ctx.moveTo(i,0);ctx.lineTo(i+angle,1024)
  }
  ctx.globalAlpha=.35;stroke(silk,4)
  ctx.restore()
 }
 function wheel(x,y,r,spokes){
  // Separate hub and radial stitches. The edge has an interrupted catch
  // stitch so the same thread still reads as a solid silhouette at distance.
  for(let i=0;i<spokes;i++){
   const a=tau*(i+.1)/spokes
   line(x,y,x+(r-9)*Math.cos(a),y+(r-9)*Math.sin(a));stroke(ruby,12)
  }
  circle(x,y,r);stroke(wine,47);stroke(scarlet,34)
  circle(x,y,r-6);stroke(silk,8,[3,13])
  circle(x,y,r+11);stroke(ruby,9)
  circle(x,y,spokes>6?32:22);fill(wine)
  circle(x,y,spokes>6?21:13);fill(scarlet)
  circle(x-4,y-4,6);fill(silk)
 }
 wheel(218,837,99,5)
 wheel(626,665,271,11)

 // Arched frame, steering column and pedals.
 ctx.beginPath();ctx.moveTo(219,838)
 ctx.bezierCurveTo(235,565,292,356,558,341)
 ctx.lineTo(622,665)
 stroke(wine,50);stroke(scarlet,33);stroke(silk,7,[4,13])
 line(510,360,485,316);stroke(wine,33)
 line(424,316,523,317);stroke(wine,34);stroke(ruby,20)
 line(551,360,548,300,692,269,717,284)
 stroke(wine,29);stroke(scarlet,17)
 line(555,719,626,665,697,611);stroke(wine,26);stroke(scarlet,14)
 line(524,729,582,729);stroke(wine,24)
 line(666,621,730,621);stroke(wine,24)

 // Far leg, boot and the free end of the windblown neckerchief.
 line(479,317,536,503,515,691,566,701,581,719,484,719,478,688,481,512,420,346)
 satin(ruby,9,-418)
 line(510,691,567,701);stroke(silk,6,[8,7])
 ctx.beginPath();ctx.moveTo(515,173)
 ctx.bezierCurveTo(424,111,366,215,253,141)
 ctx.quadraticCurveTo(290,201,336,200)
 ctx.lineTo(271,223)
 ctx.quadraticCurveTo(372,251,464,187)
 ctx.lineTo(497,229)
 satin(scarlet,6,440)
 ctx.beginPath();ctx.moveTo(314,184);ctx.quadraticCurveTo(348,204,421,179)
 stroke(silk,8,[8,6])

 // Cutaway jacket with a high collar and bent arm.
 ctx.beginPath();ctx.moveTo(538,164)
 ctx.bezierCurveTo(439,166,429,228,409,281)
 ctx.lineTo(342,341);ctx.lineTo(423,328)
 ctx.quadraticCurveTo(461,357,531,329)
 ctx.lineTo(539,244);ctx.lineTo(581,298)
 ctx.lineTo(667,294);ctx.lineTo(677,258)
 ctx.lineTo(605,258);ctx.lineTo(567,188)
 satin(scarlet,9,637)
 ctx.beginPath();ctx.moveTo(463,229);ctx.quadraticCurveTo(447,274,431,296)
 stroke(silk,8,[7,7])
 line(529,236,512,267,518,312);stroke(wine,10)
 line(638,261,635,291);stroke(wine,10)
 circle(679,274,25);fill(ruby)
 line(530,325,664,411,686,451,691,573,731,591,740,608,656,608,632,471,475,375)
 satin(scarlet,10,-741)
 line(544,365,635,422);stroke(silk,7,[6,9])
 line(661,568,683,566);stroke(wine,11)

 // Profile of the face and short peaked cycling cap.
 ctx.beginPath();ctx.moveTo(508,112)
 ctx.quadraticCurveTo(506,65,568,73)
 ctx.quadraticCurveTo(610,78,610,120)
 ctx.lineTo(626,141);ctx.lineTo(610,148);ctx.lineTo(606,175)
 ctx.lineTo(568,174);ctx.lineTo(559,208);ctx.lineTo(507,184)
 satin(ruby,6,-470)
 ctx.beginPath();ctx.moveTo(489,122)
 ctx.bezierCurveTo(499,52,561,38,602,82)
 ctx.lineTo(657,86);ctx.lineTo(661,102)
 ctx.quadraticCurveTo(560,102,489,122)
 satin(scarlet,7,386)
 ctx.beginPath();ctx.moveTo(507,99);ctx.quadraticCurveTo(525,64,563,75)
 stroke(silk,9,[7,6])
 line(503,180,547,200);stroke(wine,15);stroke(silk,5,[7,7])
 ctx.restore()
}
