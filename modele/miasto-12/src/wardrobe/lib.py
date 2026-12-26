from base import *
import copy,cv2,math
from math import pi
from numpy import sin,cos,exp,sqrt,abs,arctan2,clip
def unit(a):return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
def sat(x):return clip(x,0,1)
def smooth(x):
 a=sat(x);return a*a*(3-2*a)
def ga(x):return exp(-x*x)
def byte(x):return np.uint8(clip(x,0,255))
def cross(a,b):return np.cross(a,b)
def color(hex):
 c=np.array(list(bytes.fromhex(hex)))/255
 return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4).tolist()
def normal(p,f):
 p0,p1,p2=p[f].transpose(1,0,2);n=cross(p1-p0,p2-p0)
 _,ids=np.unique(p.round(6),axis=0,return_inverse=True)
 g=np.zeros_like(p,dtype=float)
 for j in f.T:np.add.at(g,ids[j],n)
 n=unit(g[ids]);n[np.linalg.norm(n,axis=1)<.9]=[0,1,0]
 return n
def rect(n,m):
 a=(np.arange(n-1)[:,None]*m+np.arange(m-1)).reshape(-1,1)
 return (a+np.array([[0,1,m],[m,1,m+1]])[:,None,:]).reshape(-1,3)
g={key:copy.deepcopy(d[key]) for key in ['scenes','scene','skins','nodes','samplers']}
g['asset']=dict(version='2.0',generator='Warszawa / Szafa - Ara 0.34 + custom tailoring',copyright='MakeHuman CC0 + Szafa original details')
for key in ['bufferViews','accessors','meshes','textures','images','materials','animations']:g[key]=[]
buf=bytearray()
def push(k,a):
 g[k].append(a);return len(g[k])-1
def bv(a):
 while len(buf)%4:buf.append(0)
 i=push('bufferViews',dict(buffer=0,byteOffset=len(buf),byteLength=len(a)));buf.extend(a);return i
def acc(a,kind='f',bounds=False,sparse=False):
 a=np.ascontiguousarray(a,dtype=kind);n=len(a);a=a.reshape(n,-1)
 out=dict(count=n,componentType={'f':5126,'H':5123,'I':5125,'B':5121}[kind],type={16:'MAT4',4:'VEC4',3:'VEC3',2:'VEC2',1:'SCALAR'}[a.shape[1]])
 if bounds:out.update(min=a.min(0).tolist(),max=a.max(0).tolist())
 if sparse:
  i=np.where((a!=0).any(1))[0]
  if len(i):out['sparse']=dict(count=len(i),indices=dict(bufferView=bv(i.astype('H').tobytes()),componentType=5123),values=dict(bufferView=bv(a[i].tobytes())))
  else:out['bufferView']=bv(a.tobytes())
 else:out['bufferView']=bv(a.tobytes())
 return push('accessors',out)
def texture(name,a,jpg=0):
 if type(a)==int:
  im=d['images'][d['textures'][a]['source']];blob=view(im['bufferView']);kind=im['mimeType']
 else:
  out=io.BytesIO();im=Image.fromarray(byte(a)) if isinstance(a,np.ndarray) else a
  if jpg:im.convert('RGB').save(out,'JPEG',quality=jpg,subsampling=0)
  else:im.save(out,'PNG',compress_level=4)
  blob=out.getvalue();kind='image/jpeg' if jpg else 'image/png'
 i=push('images',dict(name=name,bufferView=bv(blob),mimeType=kind))
 return {'index':push('textures',dict(sampler=0,source=i))}
def material(name,col='ffffff',rough=.65,metal=0,base=None,norm=None,mr=None,mask=None,both=False,ext=None):
 p=dict(baseColorFactor=color(col)+[1.],metallicFactor=metal,roughnessFactor=rough)
 m=dict(name=name,pbrMetallicRoughness=p,doubleSided=both)
 if base is not None:p['baseColorTexture']=base
 if norm is not None:m['normalTexture']=norm
 if mr is not None:p['metallicRoughnessTexture']=mr
 if mask=='blend':m['alphaMode']='BLEND'
 elif mask!=None:m.update(alphaMode='MASK',alphaCutoff=mask)
 if ext:
  m['extensions']=ext
  for x in ext:
   if x not in g.setdefault('extensionsUsed',[]):g['extensionsUsed'].append(x)
 return push('materials',m)
def weights(key,n):
 if isinstance(key,tuple):return key
 j=np.zeros((n,4),int); w=np.zeros((n,4));j[:,0]=joint.index(key);w[:,0]=1
 return j,w
def part(m,p,f,t,key='Head',norm=None,flip=False,tan=None):
 p=np.asarray(p,dtype=float).reshape(-1,3);f=np.array(f,dtype=int).reshape(-1,3);t=np.array(t).reshape(-1,2)
 if flip:f=f[:,::-1]
 ok=np.linalg.norm(cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]),axis=1)>1.e-12
 f=f[ok]
 if norm is None:norm=normal(p,f)
 j,w=weights(key,len(p));w=clip(w,0,1);w=w/w.sum(1,keepdims=True)
 return (m,p,f,t,norm.reshape(-1,3),j,w,tan)
def grid(m,p,key='Head',uv=None,**kw):
 n,h=p.shape[:2]
 if uv is None:uv=np.stack(np.meshgrid(np.linspace(0,1,h),np.linspace(0,1,n)),axis=-1)
 return part(m,p,rect(n,h),uv,key,**kw)
def tube(m,path,r,key='Head',k=7,guide=None,stretch=1):
 a=np.array(path);u=unit(np.gradient(a,axis=0));ref=np.eye(3)[np.argmin(np.max(abs(u),axis=0))] if guide is None else guide
 w=unit(cross(u,ref));v=cross(u,w);ang=np.linspace(0,2*pi,k+1)
 b=a[:,None,:]+np.broadcast_to(r,(len(a),))[:,None,None]*(cos(ang)[None,:,None]*w[:,None,:]+sin(ang)[None,:,None]*v[:,None,:]*stretch)
 return grid(m,b,key)
def ell(m,pos,r,key='Head',w=16,l=10,rot=None):
 a,b=np.meshgrid(np.linspace(0,2*pi,w+1),np.linspace(-pi/2,pi/2,l+1))
 p=np.stack([sin(a)*cos(b),sin(b),cos(a)*cos(b)],-1)*r
 if rot is not None:p=p@rot.T
 return grid(m,p+pos,key)
blocks=[]
def mesh(name,parts,face=False):
 groups={}
 for v in parts:groups.setdefault(v[0],[]).append(v)
 out=[]
 for m,vs in groups.items():
  n=0;fs=[]
  for a in vs:fs.append(a[2]+n);n+=len(a[1])
  f=np.concatenate(fs);p,t,no,j,w=[np.concatenate([a[b] for a in vs]) for b in [1,3,4,5,6]]
  if style in ('tee','overshirt','knit','varsity','street','track','cycling','nordic'):
   from collars import fit_motion
   fit_motion(p,j,w)
  attr=dict(POSITION=acc(p,bounds=True),NORMAL=acc(unit(no)),TEXCOORD_0=acc(t),JOINTS_0=acc(j,'B'),WEIGHTS_0=acc(w))
  if style in ('tee','overshirt','knit','varsity','street','track','cycling','nordic') and g['materials'][m]['name']!='Cera':
   from collars import shade
   occlusion=shade(p,j,w,g['materials'][m]['name'])
   if occlusion.min()<.995:
    i=acc(np.column_stack([np.rint(occlusion*255)]*3+[np.full(len(p),255)]),'B')
    g['accessors'][i]['normalized']=True
    attr['COLOR_0']=i
  blocks.append((attr,m,p,f,unit(no)))
  if vs[0][7] is not None:attr['TANGENT']=acc(np.concatenate([a[7] for a in vs]))
  comp=dict(attributes=attr,material=m,indices=acc(f.flatten(),'H' if n<65536 else 'I'))
  out.append(comp)
 obj=dict(name=name,primitives=out)

 i=push('meshes',obj)
 if i==0:g['nodes'][0]['name']=name;return 0
 idx=push('nodes',dict(name=name,mesh=i,skin=0));g['scenes'][0]['nodes'].append(idx)
 return idx
def save(path):
 g.pop('animations',None)
 g['skins'][0]['inverseBindMatrices']=acc(bind.transpose(0,2,1))
 while len(buf)%4:buf.append(0)
 g['buffers']=[{'byteLength':len(buf)}]
 js=json.dumps(g,separators=(',',':'),allow_nan=False).encode();js+=b' '*(-len(js)%4)
 Path(path).write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<2I',len(buf),0x004e4942)+buf)
 print(path,len(buf)//1024,'KiB',sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives']),'tri')


def frame(points):
 x,y,z=points.T
 if key!='A03':
  h=bone['Neck'][1]
  scale=(1-smooth((y-h+.073)/.105))*smooth((y-.094)/.214)
  f=.069 if not spec['m'] else .044
  x*=1-f*scale
  z*=1-f*.76*scale
  return
 head=smooth((y-1.239)/.071)
 slim=(1-head)*smooth((y-.117)/.31)
 x*=1-.069*slim
 z*=1-.077*slim
 # Lengthen from ankle to pelvis, then across the torso, without stretching the skull.
 y+=.115*np.clip((y-.093)/.732,0,1)+.042*np.clip((y-.825)/.441,0,1)


key={'f':'A03','m':'B05'}[base]
spec={'m':base=='m','age':30,'seed':291}
old=np.stack([bone[k] for k in joint])
new=old.copy()
frame(new)
frame(P)
predicted=bind.copy()
predicted[:,:3,3]=-(predicted[:,:3,:3]@new[:,:,None])[:,:,0]
assert np.allclose(predicted,ibm,atol=2e-6),np.max(abs(predicted-ibm))
bind=ibm.copy()
bone={j:np.linalg.inv(b)[:3,3] for j,b in zip(joint,bind)}
for i in g['skins'][0]['joints']:
 g['nodes'][i]=copy.deepcopy(model['nodes'][i])
assert all('mesh' not in x for i,x in enumerate(g['nodes']) if i>0)
cv2.setNumThreads(1)
