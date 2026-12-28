"""Compress measured facial proportions into a common field, aligned at both pupils.
Only project GLBs are read. No photos, image sampling or face recognition.
"""
from pathlib import Path
import numpy as np,sys,json
from scipy.spatial import cKDTree
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root.parent/'src'))
from web import readglb
def landmarks(k):
 d,b=readglb(root.parent/'glb'/(k+'.glb'))
 def arr(i):
  ac=d['accessors'][i];return np.frombuffer(b,dtype='f',count=ac['count']*{'VEC3':3,'VEC2':2,'MAT4':16}[ac['type']],offset=d['bufferViews'][ac['bufferView']].get('byteOffset',0)).reshape(ac['count'],-1)
 sk=d['skins'][0];names=[d['nodes'][n]['name']for n in sk['joints']]
 eye=np.linalg.inv(arr(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1))[names.index('LeftEye'),:3,3].copy()
 q=d['meshes'][0]['primitives'][0]['attributes']
 u=arr(q['TEXCOORD_0']);p=arr(q['POSITION']).copy()
 eye[0]=0;p=(p-eye)*1000
 ids=(p[:,1]>-119)&(p[:,1]<62)&(p[:,2]>-54)
 p=p[ids];p[:,0]=np.abs(p[:,0])
 return {tuple(uv):pos for uv,pos in zip(u[ids],p)}
cast=[('A03','Łucja'),('A02','Kinga'),('A04','Anka'),('A06','Hanna'),('B01','Natalka'),('C07','Zofia'),('D01','Sara'),('H08','Janina'),('B05','Igor'),('A11','Irek'),('C02','Dominik'),('D03','Aron'),('D04','Leszek'),('D16','Radek'),('G02','Stefan'),('G05','Antoni')]
names={x.split()[0]:x.split()[1] for x in (root.parent/'src/list.txt').read_text().splitlines()}
entries=[]
axes=[np.arange(0,91,10),np.arange(-120,61,10),np.arange(-60,61,20)]
points=np.stack(np.meshgrid(*axes,indexing='ij'),axis=-1).reshape(-1,3)
for i,(k,name) in enumerate(cast):
 family='f' if i<8 else 'm'
 ref=landmarks('A03' if family=='f' else 'B05')
 target=landmarks(k);keys=sorted(set(ref)&set(target))
 a=np.stack([ref[x]for x in keys]);b=np.stack([target[x]for x in keys])
 assert len(a)>600
 # Shrink extreme differences, e.g. open mouth corners, and blend fields in millimetres.
 dif=b-a
 dif*=np.minimum(1,12/np.maximum(np.linalg.norm(dif,axis=1),1e-6))[:,None]
 tree=cKDTree(a)
 distances,ix=tree.query(points,k=72)
 w=np.exp(-((distances/15)**2))
 data=(w[:,:,None]*dif[ix]).sum(1)/np.maximum(.00001,w.sum(1))[:,None]
 data[:,0]*=np.clip(points[:,0]/18,0,1)
 from scipy.ndimage import gaussian_filter
 data=gaussian_filter(data.reshape(10,19,7,3),[.77,.82,.59,0]).reshape(-1,3)
 encoded=np.rint(8*data).astype('b')
 import base64
 entries.append(dict(id=k,label=names[k],family=family,data=base64.b64encode(encoded.tobytes()).decode() if encoded.any() else ''))
 print(k,len(a),np.max(abs(data)).round(2))
(root/'src/profiles.json').write_text(json.dumps(entries,ensure_ascii=False,separators=(',',':')))

