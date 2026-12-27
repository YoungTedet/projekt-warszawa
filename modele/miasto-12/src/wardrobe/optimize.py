from lib import *
import subprocess
low='--low' in sys.argv
def optimize(parts,upper):
 # Sklej duplikaty wprowadzone przy wycinaniu lamówek.
 welded=[]
 for m,a,f,t,n,b,w,_ in parts:
  _,idx,mp=np.unique(np.column_stack([a,t]).round(6),axis=0,return_index=True,return_inverse=True)
  welded.append((m,a[idx],mp[f],t[idx],n[idx],b[idx],w[idx],None))
 parts=welded
 req=bytearray()
 for m,a,f,t,n,b,w,_ in parts:
  mat=g['materials'][m]['name']
  if mat=='Tkanina' and len(f)>4200:goal=(1660 if upper else 1360) if low else 7400
  elif mat=='Cera':goal=(1050 if upper else 480) if low else (6250 if upper else 2100)
  else:goal=max(10,int(len(f)*(.061 if low else .65)))
  if low and mat=='Tkanina':
   goal={'track':1840,'street':1860,'nordic':1750,'cycling':1610,'jogger':1540,'chino':1570,'jorts':1370}.get(style,goal)
  req+=struct.pack('<4I',len(a),f.size,goal,int(not low or mat in ['Tkanina','Cera']))
  req+=a.astype('<f4').tobytes()+np.column_stack([n,t]).astype('<f4').tobytes()+f.astype('<u4').tobytes()
 raw=subprocess.run(['node',str(ROOT/'src/wardrobe/reduce.mjs')],input=req,check=True,capture_output=True).stdout
 cursor=0;out=[]
 for m,a,f,t,n,b,w,_ in parts:
  k=struct.unpack_from('<I',raw,cursor)[0];cursor+=4
  idx=np.frombuffer(raw,'<u4',k,cursor);cursor+=k*4
  vs,fs=np.unique(idx,return_inverse=True)
  out.append(part(m,a[vs],fs,t[vs],(b[vs],w[vs]),n[vs]))
 assert cursor==len(raw)
 return out
