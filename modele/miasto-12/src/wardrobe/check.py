"""Sprawdzenie styku góra/dół w pozycji spoczynkowej."""
from pathlib import Path
import numpy as np, struct,json,io

from PIL import Image
root=Path(__file__).resolve().parents[2]
def parts(path):
 src=path.read_bytes()
 off=20+struct.unpack_from('<I',src,12)[0]
 d=json.loads(src[20:off]); B=src[off+8:]
 
 def view(i):
  a=d['bufferViews'][i];s=a.get('byteOffset',0);return B[s:s+a['byteLength']]
 def tex(i):
  return Image.open(io.BytesIO(view(d['images'][d['textures'][i]['source']]['bufferView'])))
 def read(i):
  a=d['accessors'][i];m={'VEC3':3,'VEC4':4,'VEC2':2,'MAT4':16,'SCALAR':1}[a['type']]
  def data(t,n,m):
   return np.frombuffer(view(t['bufferView']),{5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[t.get('componentType',a['componentType'])],count=n*m,offset=t.get('byteOffset',0)).reshape(-1,m).copy()
  out=data(a,a['count'],m) if 'bufferView' in a else np.zeros((a['count'],m),'f')
  if 'sparse' in a:
   s=a['sparse'];out[data(s['indices'],s['count'],1).flatten()]=data(s['values'],s['count'],m)
  return out

 global joint
 joint=[d['nodes'][i]['name']for i in d['skins'][0]['joints']]
 for i in range(len(d['textures'])):tex(i).load()
 pts=[];jointsets=[];weights=[];tri=[];off=0
 for m in d['meshes']:
  for pr in m['primitives']:
   if d['materials'][pr['material']]['name']=='Cera':continue
   p,j,w=[read(pr['attributes'][k]) for k in ('POSITION','JOINTS_0','WEIGHTS_0')]
   tri.append(read(pr['indices']).astype(int).reshape(-1,3)+off)
   pts.append(p);jointsets.append(j);weights.append(w);off+=len(p)
 return (None,np.vstack(pts),np.vstack(tri),None,None,np.vstack(jointsets),np.vstack(weights),None)
def collisions(top,bottom):
 _,v,f,_,_,j,w,_=top
 _,u,g,*_=bottom
 ok=((w*np.isin(j,[i for i,n in enumerate(joint) if 'Arm' in n or 'Hand' in n])).sum(1)<.25)
 f=f[ok[f].all(1)&(v[f,1].min(1)<u[:,1].max()+.02)]
 if not len(f):return np.empty((0,3))
 g=g[u[g,1].max(1)>v[f,1].min()-.02]
 if not len(g):return np.empty((0,3))
 def test(v,f,u,g):
  a,b,c=u[g].transpose(1,0,2)

  edges=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); edges=np.unique(np.sort(edges,axis=1),axis=0)
  first,last=v[edges].transpose(1,0,2)
  lo=u[g].min(1)
  hi=u[g].max(1)
  e0=np.minimum(first,last)
  e1=np.maximum(first,last)
  # Odrzucamy tylko rozłączne przedziały. Wąskie sprawdzenie przecięcia działa w obie strony.
  row=[];col=[]
  for start in range(0,len(e0),512):
   sel=slice(start,start+512)
   i,j=np.where((e0[sel,1,None]<=hi[None,:,1])&(e1[sel,1,None]>=lo[None,:,1]))
   i+=start
   keep=((e0[i]<=hi[j])&(e1[i]>=lo[j])).all(1)
   row.append(i[keep]);col.append(j[keep])
  rows=np.concatenate(row);index=np.concatenate(col)
  pts=first[rows];delta=last[rows]-pts
  d=b[index]-a[index];e=c[index]-a[index];p=np.cross(delta,e)
  def dot(x,y):return np.einsum('ij,ij->i',x,y)
  det=dot(d,p);det[abs(det)<1e-13]=np.nan
  z=pts-a[index]
  t=dot(z,p)/det
  q=np.cross(z,d)
  v1=dot(delta,q)/det
  wt=dot(e,q)/det
  keep=(t>=0)&(v1>=0)&(t+v1<=1)&(wt>=0)&(wt<=1)
  return pts[keep]+delta[keep]*wt[keep,None]
 return np.vstack([test(v,f,u,g),test(u,g,v,f)])

if __name__=='__main__':
 tops=['tee','varsity','overshirt','knit','track','street','cycling','nordic']
 bots=['denim','cargo','bermuda','chino','jogger','jorts']
 errors=0
 for base in ('f','m'):
  for lod in ('','-low'):
   items={style:parts(root/'tmp/wardrobe'/(base+'-'+style+lod+'.glb')) for style in tops+bots}
   for top in tops:
    for bot in bots:
     bad=collisions(items[top],items[bot])
     errors+=len(bad)
     print(base+lod,top,bot,len(bad),bad.mean(0).round(3) if len(bad) else '',flush=True)
 if errors:raise SystemExit(f'Przecięcia przy pasie: {errors}')
