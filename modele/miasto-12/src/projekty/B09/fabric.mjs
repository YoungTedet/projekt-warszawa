import {map} from '../A11/textile.mjs'
const {abs,sin,cos,min,max,PI}=Math,tau=2*PI

// A pair of honey warp bands over dark espresso. The reverse side
// shows through a brushed diagonal twill along every second crossing.
export function flannel(detail,plaid){
 const n=(plaid?[512,256,128,64]:[128,96,64,32])[detail]
 const px=new Uint8Array(4*n*n)
 let seed=9709
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 function yarn(){
  const columns=new Float32Array(3*n)
  for(let i=0;i<n;i++){
   const k=(i+.5)/n,v=abs(((6*k+.5)%1)-.5),d=abs(v-.103)
   const soft=.012+1.9/n
   const band=(x,r)=>max(0,min(1,.5+.5*(r-x)/soft))
   const rust=.57*band(v,.244)+.43*band(v,.176)
   const light=.63*band(d,.054)+.37*band(d,.039)
   const pin=band(abs(v-.212),.008)
   const k0=3.6*sin(53*tau*k)+1.4*sin(11*tau*k)+8*rand()
   for(let c=0;c<3;c++){
    const check=[64,42,43][c]+rust*[101,29,5][c]+light*[83,85,56][c]+pin*[45,22,17][c]
    columns[3*i+c]=(plaid?check:[150,68,40][c])+k0
   }
  }
  return columns
 }
 const warp=yarn(),weft=yarn()
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=tau*(x+.5)/n,v=tau*(y+.5)/n
  const a=3*((x+n+Math.round(n*(.0013*sin(7*v)+.002*sin(2*v))+.58*rand()))%n)
  const b=3*((y+n+Math.round(n*(.001*cos(9*u)+.002*sin(3*u))+.58*rand()))%n)
  const twill=(x+3*y)%4<2?1:-1
  const w=.535+.049*sin(76*u+32*v)+(detail<2?.093:.03)*twill
  const fuzz=18*(rand()+rand())+3.1*twill+2.7*sin(15*u+2*cos(7*v))
  const i=4*(y*n+x)
  for(let c=0;c<3;c++)px[i+c]=max(0,min(255,warp[a+c]*w+weft[b+c]*(1-w)+fuzz))
  px[i+3]=255
 }
 return map(px,n,plaid?'Oskar • miodowa krata':'Oskar • rdza')
}

export function wool(detail){
 const n=[256,128,64,32][detail],px=new Uint8Array(4*n*n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=tau*x/n,v=tau*y/n
  const rib=cos(12*u),loop=sin(24*v+3*rib+.14*sin(23*u))
  const c=28+5.1*rib-2*cos(24*u)+3.6*loop+1.8*sin(7*u+v)+1.3*sin(21*v+3*u)
  px.set([c-3,c-1,c+4,255],4*(x+y*n))
 }
 return map(px,n,'Oskar • ściągacz')
}
