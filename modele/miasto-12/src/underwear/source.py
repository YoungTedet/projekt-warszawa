"""Read the neutral CC0 basis, without any texture or face exports."""
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
import gzip, json, struct, os
ROOT=Path(__file__).resolve().parents[2]
DET=ROOT.parent
TMP=ROOT/'tmp/underwear'
OUT=ROOT/'web/wardrobe'
catalog=[s.split() for s in (DET/'src/list.txt').read_text().splitlines() if s.strip()]
def code(i):
    return chr(97+i//26)+chr(97+i%26)
def smooth(t):
    x=np.clip(t,0,1)
    return x*x*(3-2*x)
def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1.e-10)
class GLB:
    def __init__(self,path):
        self.buf=Path(path).read_bytes()
        stop=20+struct.unpack_from('<I',self.buf,12)[0]
        self.g=json.loads(self.buf[20:stop]);self.start=stop+8
        sk=self.g['skins'][0]
        self.joints=[self.g['nodes'][i]['name']for i in sk['joints']]
        self.bind=self.read(sk['inverseBindMatrices'])
        self.pivots=np.linalg.inv(self.bind.reshape(-1,4,4).transpose(0,2,1))[:,:3,3].astype(float)
        self.bone=dict(zip(self.joints,self.pivots))
    def read(self,index):
        acc=self.g['accessors'][index]
        view=self.g['bufferViews'][acc['bufferView']]
        w={'VEC3':3,'VEC4':4,'VEC2':2,'SCALAR':1,'MAT4':16}[acc['type']]
        typ={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[acc['componentType']]
        return np.frombuffer(self.buf,typ,count=w*acc['count'],offset=self.start+view.get('byteOffset',0)+acc.get('byteOffset',0)).reshape(-1,w).copy()
    def skin(self):
        pr=self.g['meshes'][0]['primitives'][0]
        f=self.read(pr['indices']).reshape(-1,3)
        idx,f=np.unique(f,return_inverse=True)
        return (*[self.read(pr['attributes'][a])[idx]for a in ('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')],f.reshape(-1,3))
def basis(i):
    key,_,sex,*_=catalog[i]
    raw=GLB(DET/'tmp'/f'{key}_face{31991+i*73}.glb')
    target=GLB(DET/'glb'/f'{key}.glb')
    assert raw.joints==target.joints and len(raw.joints)==69
    p,n,t,j,w,f=raw.skin()
    p=p.astype(float)
    if not np.allclose(target.pivots,raw.pivots,atol=2e-6):
        def frame(v):
            out=v.copy();x,y,z=out.T
            if key=='A03':
                slim=(1-smooth((y-1.239)/.071))*smooth((y-.117)/.31)
                x*=1-.069*slim;z*=1-.077*slim
                y+=.115*np.clip((y-.093)/.732,0,1)+.042*np.clip((y-.825)/.441,0,1)
            else:
                h=raw.bone['Neck'][1]
                slim=(1-smooth((y-h+.073)/.105))*smooth((y-.094)/.214)
                k=.069 if sex[0]=='f' else .044
                x*=1-k*slim;z*=1-.76*k*slim
            return out
        err=np.max(abs(frame(raw.pivots)-target.pivots))
        assert err<3e-6, (key,err)
        p=frame(p)
    return target,(p,n,t,j,w,f)
def make_feet():
    # Raw Ara skin excludes the portion beneath shoes. Use just the two feet
    # of the same CC0 topology. One quad split reproduces the source UV grid.
    src=next((DET.parents[1]/'T8-Festiwal/tmp/dane').glob('*/base.pack'))
    z=gzip.decompress(src.read_bytes());off=8+struct.unpack_from('<I',z,4)[0]
    meta=json.loads(z[8:off])
    def get(name,dims):
        d=next(x for x in meta['arrays'] if x['name']==name)
        return np.frombuffer(z,'<u4' if d['type']=='Uint32Array' else '<f4',count=d['length'],offset=off+d['offset']).reshape(-1,dims)
    p=get('positions',3);q=get('faceVerts',4);mask=p[q,1].mean(1)<-6.0
    q=q[mask]
    t=get('uvs',2)[get('faceUVs',4)[mask]]*[1,-1]+[0,1]
    def split(a):
        return np.concatenate([a,(a+np.roll(a,1,1))*.5,a.mean(1)[:,None,:]],1)
    pos,uv=split(p[q]),split(t)
    corners=np.array([[i,4+(i+1)%4,8,4+i] for i in range(4)])
    f=(np.arange(len(q))[:,None,None]*9+corners[None,:,:]).reshape(-1,4)
    f=f[:,[0,1,2,0,2,3]].reshape(-1,3)
    return pos.reshape(-1,3).astype(float),uv.reshape(-1,2),f
FOOT=make_feet()
def feet(rig,arrays):
    p,n,t,j,w,f=arrays
    q,tex,polys=FOOT
    # Reuse all source points on the open ankle ring, including UV cuts.
    ring=np.where(p[:,1]<.29)[0]
    distance,near=cKDTree(t[ring]).query(tex)
    fixed=distance<.000003
    # Where the ankle meets a UV island the identical point occurs twice.
    # Snap the second copy geometrically but preserve its own texture UVs.
    delta,seam=cKDTree(q[fixed]).query(q)
    welded=delta<1.e-6
    near[~fixed]=near[fixed][seam[~fixed]]
    cut=polys[~welded[polys].all(1)&(q[polys,1].mean(1)<-6.65)]
    use,tri=np.unique(cut,return_inverse=True)
    tri=tri.reshape(-1,3)
    foot=q[use].copy();st=tex[use]
    existing=welded[use]
    fid=ring[near[use]]
    jj=np.zeros((len(use),4),dtype=j.dtype);ww=np.zeros((len(use),4),dtype=w.dtype)
    for sign,side in [(1,'Left'),(-1,'Right')]:
        ankle,toe,end=(rig.bone[side+b]for b in ['Foot','ToeBase','Toe_End'])
        sel=foot[:,0]*sign>0
        x,y,z=foot[sel].T
        length=(end[2]-ankle[2])/1.88
        height=(ankle[1]-.001)/.71975
        yaw=(end[0]-ankle[0])/(end[2]-ankle[2])
        dz=(z+.0091)*length
        width=.55*length+.45*height
        x=ankle[0]+(x-sign*2.1962)*width+yaw*dz
        y=.001+(y+8.1676)*height
        z=ankle[2]+dz
        foot[sel]=np.column_stack([x,y,z])
        jj[sel,:3]=[rig.joints.index(side+b)for b in ['Leg','Foot','ToeBase']]
        ww[sel,0]=smooth((y-ankle[1]+.021)/.098)
        ww[sel,2]=smooth((z-toe[2]-.01)/.081)*(1-ww[sel,0])
        ww[sel,1]=1-ww[sel,0]-ww[sel,2]
    # Fit the surrounding two rows continuously to each character's ankle.
    dist,ix=cKDTree(foot[existing]).query(foot,k=6)
    coeff=1/(.0002+dist)**2
    coeff/=coeff.sum(1,keepdims=True)
    correction=p[fid[existing]]-foot[existing]
    foot+=(coeff[:,:,None]*correction[ix]).sum(1)*(1-smooth(dist[:,0]/.053))[:,None]
    foot[existing]=p[fid[existing]]
    jj[existing]=j[fid[existing]];ww[existing]=w[fid[existing]]
    # Shared indices for both sides of the join, and no hidden duplicates.
    v,sel,remap=np.unique(np.round(st,6),axis=0,return_index=True,return_inverse=True)
    existing=fixed[use]
    keep=sel[~existing[sel]]
    ids=np.empty(len(sel),int)
    ids[existing[sel]]=fid[sel[existing[sel]]]
    ids[~existing[sel]]=len(p)+np.arange(len(keep))
    tri=ids[remap[tri]]
    return (np.vstack([p,foot[keep]]),np.vstack([n,np.zeros((len(keep),3))]),np.vstack([t,st[keep]]),
      np.vstack([j,jj[keep]]),np.vstack([w,ww[keep]]),np.vstack([f,tri]))
