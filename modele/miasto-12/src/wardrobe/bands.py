from tailor import *
def panel(pc,m,val,lo,hi,keep=None,rise=0):
 # Przecięcie trójkąta z pasem, w układzie barycentrycznym.
 _,a,f,t,n,b,w,_=pc
 if keep is not None:f=f[keep]
 vals=val[f]
 low=vals.min(1);high=vals.max(1)
 inside=(low>=lo)&(high<=hi)
 ii,idx=np.unique(f[inside],return_inverse=True)
 faces=idx.reshape(-1,3).tolist()
 cuts=[];coef=[];offset=len(ii)
 for tri in f[(low<hi)&(high>lo)&~inside]:
  v=val[tri];poly=list(np.eye(3))
  for edge,sign in [(lo,1),(hi,-1)]:
   if not poly:break
   pts=[]
   for prev,cur in zip(poly[-1:]+poly[:-1],poly):
    k=(v@prev-edge)*sign;l=(v@cur-edge)*sign
    if (k<0)!=(l<0):pts.append(prev+(cur-prev)*(k/(k-l)))
    if l>=0:pts.append(cur)
   poly=pts
  if len(poly)<3:continue
  faces.extend([[offset,offset+h,offset+h+1] for h in range(1,len(poly)-1)])
  offset+=len(poly);cuts.extend([tri]*len(poly));coef.extend(poly)
 cuts=np.asarray(cuts,int).reshape(-1,3);coef=np.asarray(coef).reshape(-1,3,1)
 def add(v):return np.vstack([v[ii],(v[cuts]*coef).sum(1)])
 weights=np.zeros((len(coef),len(joint)))
 np.add.at(weights,(np.arange(len(coef))[:,None,None],b[cuts]),w[cuts]*coef)
 js=np.argsort(-weights,axis=1)[:,:4]
 ws=np.take_along_axis(weights,js,axis=1)
 nv=unit(add(n));q=add(a)+nv*rise
 return part(m,q,faces,add(t),(np.vstack([b[ii],js]),np.vstack([w[ii],ws])),nv)


