from pathlib import Path
import numpy as np,struct,json,io,os
from PIL import Image,ImageDraw,ImageFilter
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial.transform import Rotation as Rot
import sys
ROOT=Path(__file__).resolve().parents[2]
TMP=ROOT/'tmp/wardrobe'
WEB=ROOT/'web/wardrobe'
base,style=sys.argv[1:3]
key,rawname={'f':('A03','A03_face32137.glb'),'m':('B05','B05_face33232.glb')}[base]
src=(ROOT.parent/'tmp'/rawname).read_bytes()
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
M=d['meshes'][0];pr=M['primitives'];F=[read(p['indices']).reshape(-1,3) for p in pr]
P,N,T,J,W=[read(pr[0]['attributes'][s]) for s in ['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0']]
P=P.astype(float);N=N.astype(float)
joint=[d['nodes'][i]['name'] for i in d['skins'][0]['joints']]
bind=read(d['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
bone={j:np.linalg.inv(b)[:3,3] for j,b in zip(joint,bind)}


# Zestawienie macierzy z modelem garderoby. Surowa baza ma inne proporcje.
target=(ROOT.parent/'glb'/(key+'.glb')).read_bytes()
end=20+struct.unpack_from('<I',target,12)[0]
model=json.loads(target[20:end])
skin0=model['skins'][0]
assert len(joint)==69 and joint==[model['nodes'][i]['name'] for i in skin0['joints']]
ac=model['accessors'][skin0['inverseBindMatrices']]
ibm=np.frombuffer(target,dtype='<f4',count=69*16,offset=end+8+model['bufferViews'][ac['bufferView']].get('byteOffset',0)).reshape(-1,4,4).transpose(0,2,1)
