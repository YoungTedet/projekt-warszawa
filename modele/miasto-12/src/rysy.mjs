// Localised deformations in millimetres. Axes are relative to the midpoint
// between eye pivots, X follows the left side of the face, Y points up.
// A field row stores |x|, y, width, height, lateral, vertical and depth shifts.
export const faces={
  0:{name:'Baza',fields:[]},
  1:{name:'Miękki owal',fields:[
    [49,-27,21,21,2.1,1.1,2.0], [38,-48,19,14,1.55,-.25,1.45],
    [36,-73,17,14,-1.7,.58,1.2], [12,-87,23,19,-1.65,3.8,.65],
    [16,-56,11,9,1.44,.63,1.09], [0,-54,8,7,0,.7,-.82],
    [11,-32,7,12,-.95,.62,-.72], [1,-27,10,14,0,.95,-1.18],
    [35,14,16,8,0,1.65,-.88], [18,13,9,8,.35,.64,-.59],
    [40,2,9,9,.58,.46,0], [27,-7,11,4,0,.47,.29]
  ]},
  2:{name:'Wyrazisty profil',fields:[
    [48,-22,17,13,2.64,1.8,2.86], [42,-46,17,17,-2.61,.14,-1.38],
    [39,-67,16,13,-1.3,-1.4,.78], [17,-81,14,14,-1.35,-1.04,1.84],
    [16,-55,13,8,2.03,.82,.16], [6,-50,4,5,.31,.89,.73],
    [0,-13,7,17,0,.04,1.46], [11,-28,8,13,-1.21,.18,-.34],
    [23,15,12,8,0,-1.17,.23], [40,15,13,8,-.4,1.56,0],
    [41,1,9,11,1.28,1.41,.63], [28,5,11,3,0,-.38,.13]
  ]},
  3:{name:'Półuśmiech',fields:[
    [45,-26,20,14,1.13,1.37,2.48], [31,-32,14,16,.91,1.62,1.87],
    [38,-62,21,14,-1.56,.69,.74], [12,-87,20,16,-.71,1.36,-.35],
    [20,-55,11,9,3.17,2.35,.17], [11,-60,12,6,.86,.54,1.06],
    [4,-53,7,5,.25,.49,1.27], [3,-32,14,13,0,1.25,-2.17],
    [43,1,9,11,.73,.68,0], [28,-6,14,4,0,.85,.39],
    [22,13,12,6,-.52,1.66,0], [43,13,11,9,.92,.72,-.61]
  ]}
}
const smooth=n=>n<=0?0:n>=1?1:n*n*(3-2*n);
export function deform(x,y,z,version,amount=1) {
  if(y<-120||y>56||Math.abs(x)>81||z<-39||!amount||!version)return [x,y,z]
  const u=Math.abs(x), s=Math.sign(x), taper=smooth((z+39)/42)*smooth((80-u)/24)*smooth((y+120)/21)*smooth((56-y)/21)*amount
  let dx=0,dy=0,dz=0
  for(const [a,b,w,h,X,Y,Z] of faces[version].fields){
    const t=((u-a)/w)**2+((y-b)/h)**2
    if(t>9)continue
    const f=Math.exp(-t)
    dx+=X*f;dy+=Y*f;dz+=Z*f
  }
  if(version===3)dy+=.96*Math.tanh(x/12)*Math.exp(-(((u-20)/11)**2+((y+54)/12)**2))+.72*s*Math.exp(-(((u-36)/11)**2+((y-14)/8)**2))
  return [x+dx*s*smooth(u/11)*taper,y+dy*taper,z+dz*taper]
}
export function localFrame(x,y,z,variant,amount){
 const p=deform(x,y,z,variant,amount)
 if(p[0]===x&&p[1]===y&&p[2]===z)return null
 const basis=[deform(x+.05,y,z,variant,amount),deform(x,y+.05,z,variant,amount),deform(x,y,z+.05,variant,amount)]
 const cols=basis.map(b=>b.map((v,i)=>(v-p[i])*20))
 const [a,b,c]=cols
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const norm=[cross(b,c),cross(c,a),cross(a,b)]
 const det=a.reduce((n,k,i)=>n+k*norm[0][i],0)
 if(det<=.05)throw Error('Fold at '+[x,y,z].join(','))
 return {p,cols,norm,det}
}
export function mul(m,x,y,z){
 return [m[0][0]*x+m[1][0]*y+m[2][0]*z,m[0][1]*x+m[1][1]*y+m[2][1]*z,m[0][2]*x+m[1][2]*y+m[2][2]*z]
}

