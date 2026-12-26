"""Generate sports layers directly on the bind-pose surface. No body under cloth."""
from source import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import subprocess,sys

PEOPLE={'A03':(2,'f-bodyac'),'D16':(50,'m-bodyby'),'H02':(69,'f-bodycr')}

def collapse(P,F):
    # Join UV seams for smoothing only. Keep the two UV values in the export.
    _,id=np.unique(P.round(6),axis=0,return_inverse=True)
    a=id[F]; b=np.roll(a,1,1)
    G=coo_matrix((np.ones(a.size),(a.ravel(),b.ravel())),shape=(id.max()+1,)*2).tocsr()
    G+=G.T
    count=np.asarray(G.sum(axis=1)).ravel()
    G=G.multiply((1/np.maximum(count,1))[:,None]).tocsr()
    return G,id

def normals(p,f,id):
    a,b,c=p[f].transpose(1,0,2)
    d=np.cross(b-a,c-a)
    v=np.zeros((id.max()+1,3))
    for k in range(3):np.add.at(v,id[f[:,k]],d)
    return unit(v)[id]

def simplify(data,indices,goals):
    # Lock the collar in both LODs. Material cuts are made after decimation.
    a=data.astype('<f4');f=indices.astype('<u4')
    record=struct.pack('<4I',len(a),f.size,*goals)+a[:,:3].tobytes()+a[:,3:11].tobytes()+f.tobytes()
    b=subprocess.check_output(['node',ROOT/'src/underwear/reduce.mjs'],input=record)
    r=np.frombuffer(b,'<u4');k=0
    for _ in goals:
        n=int(r[k]);yield r[k+1:k+1+n].reshape(-1,3)
        k+=n+1
    assert k==len(r)

def compact(a,j,w,f):
    idx,inv=np.unique(f,return_inverse=True)
    return a[idx],j[idx],w[idx],inv.reshape(-1,3)

def cut(mesh,channel):
    """Split crossing triangles. Each intersection shares its attributes and weights."""
    a,j,w,f=mesh
    d=a[:,channel]; positive=d>=0; inside=positive[f]
    border=f[inside.any(1)&~inside.all(1)]
    if not len(border):
        return tuple(compact(a,j,w,f[inside[:,0]==k])for k in (False,True))
    edges=np.stack((border,np.roll(border,-1,1)),axis=2)
    m=positive[edges[:,:,0]]!=positive[edges[:,:,1]]
    pairs,idx=np.unique(np.sort(edges[m],axis=1),axis=0,return_inverse=True)
    u,v=pairs.T
    t=(d[u]/(d[u]-d[v]))[:,None]
    x=a[u]*(1-t)+a[v]*t
    x[:,channel]=0
    weights=np.zeros((len(x),69))
    r=np.arange(len(x))[:,None]
    for ids,factor in [(u,1-t),(v,t)]:np.add.at(weights,(r,j[ids]),w[ids]*factor)
    ji=np.argsort(-weights,axis=1,kind='stable')[:,:4]
    ww=weights[r,ji];ww/=ww.sum(1,keepdims=True)
    cross=np.full(m.shape,-1);cross[m]=idx+len(a)
    out=[[],[]]
    for ids,signs,isec in zip(border.tolist(),positive[border].tolist(),cross.tolist()):
        for side in [0,1]:
            poly=[]
            for n in range(3):
                if signs[n]==side:poly.append(ids[n])
                if isec[n]>=0:poly.append(isec[n])
            out[side].append(poly[:3])
            if len(poly)>3:out[side].append([poly[0],poly[2],poly[3]])
    a=np.vstack((a,x));w=np.vstack((w,ww));j=np.vstack((j,ji))
    return tuple(compact(a,j,w,np.vstack([f[(inside==k).all(1)],out[k]]))for k in (0,1))

def patterns(key,rig,mesh):
    p,n,t,j,w,f=mesh
    neck=rig.bone['Neck']; hip=rig.bone['Hips']; knee=rig.bone['LeftLeg']
    # Stop before the chin. Any small disconnected fragment is excluded.
    valid=p[:,1]<neck[1]+(.015 if key=="D16" else .023)
    f=f[valid[f].all(1)]
    g,id=collapse(p,f)
    _,c=connected_components(g,directed=False)
    keep=c[id]==np.bincount(c[id]).argmax()
    f=f[keep[f].all(1)]
    attr,j,w,f=compact(np.c_[p,t],j,w,f)
    p=attr[:,:3].copy();t=attr[:,3:]
    g,id=collapse(p,f)
    n=normals(p,f,id)
    arm=(w*np.isin(j,[v for v,name in enumerate(rig.joints) if any(s in name for s in ('Arm','Hand','Weapon'))])).sum(1)
    x,y,z=p.T; ax=abs(x); L=neck[1]-hip[1]; h=(y-hip[1])/L
    shoulder=rig.bone['LeftArm'][0]
    # Waist rises toward sides and back. Leg bands sit on the upper thighs.
    side=smooth((ax-.05)/.10)
    waist=hip[1]+L*dict(A03=.184,H02=.23,D16=.168)[key]+.007*side-.006*np.tanh((z-hip[2])/.073)
    cuff=knee[1]+(hip[1]-knee[1])*dict(A03=.534,H02=.491,D16=.506)[key]+.009*side
    bottom=np.minimum.reduce([waist-y,y-cuff,(.35-arm)*.62])
    top=np.full_like(bottom,-1.0)
    if key!='D16':
        # Wide straps and a rounded high neckline with a slightly deeper back.
        front=smooth((z-.004)/.062)
        under=hip[1]+L*(.384 if key=='H02' else .411)+.006*side
        centre=shoulder*(.64+.047*front)
        band=L*(.052 if key=='H02' else .047)
        line=L*(.735+.013*front-h)+.025*(ax/centre)**2
        inner=band+ax-centre
        outer=band-ax+centre
        inner=.5*(line+inner+np.hypot(line-inner,.019))
        outer+=.036*smooth((.867-h)/.205)
        top=np.minimum.reduce([y-under,inner,outer,(.31+.51*smooth((h-.67)/.159)-arm)*.28])
    field=np.maximum(bottom,top)
    # Conceal the underlying contours with a smoother soft-shell profile.
    cloth=smooth((field+.004)/.021)
    p+=n*(cloth*(.0075+.0015*(h<.3)))[:,None]
    front=smooth((z-hip[2]-.028)/.042)
    bridge=(1-smooth((ax-.014)/.072))*cloth
    pelvis=bridge*smooth((h+.325)/.175)*(1-smooth((h+.135)/.186))
    z+=front*pelvis*dict(A03=.017,D16=.018,H02=.021)[key]
    z-=(1-front)*bridge*smooth((h+.326)/.195)*(1-smooth((h+.126)/.189))*.016
    if key!='D16':
        z+=front*bridge*np.exp(-((h-(.565 if key=='H02' else .61))/.111)**2)*(.022 if key=='H02' else .011)
    _,sel=np.unique(id,return_index=True)
    q=p[sel];mask=cloth[sel,None]
    for _ in range(17):q+=mask*(g@q-q)*.42
    # Ease the generated foot quads without erasing toenails or ankle landmarks.
    feet_mask=1-smooth((q[:,1:2]-.107)/.068)
    for _ in range(3):q+=feet_mask*(g@q-q)*.44
    p[:]=q[id]
    # Ease the neck underneath the original head to guarantee a clean overlap.
    inward=unit(np.c_[x,y*0,z-neck[2]])
    p-=inward*(.0026*smooth((y-neck[1]-.001)/.015))[:,None]
    n=normals(p,f,id)
    # Sports piping occupies a true strip of the surface, even on LOD1.
    waist=hip[1]+L*dict(A03=.184,H02=.23,D16=.168)[key]+.007*side-.006*np.tanh((z-hip[2])/.073)
    bottom=np.minimum.reduce([waist-y,y-cuff,(.35-arm)*.62])
    if key!='D16':
        top=np.minimum.reduce([y-under,inner,outer,(.31+.51*smooth((h-.67)/.159)-arm)*.28])
    field=np.maximum(bottom,top)
    edging=np.where(bottom>top,np.where(waist-y<y-cuff,.031,.013),np.where(h<.556,.025,.007))
    trim=field-edging
    pipe=trim+np.where(edging>.016,.0042,.0027)
    a=np.c_[p,n,t,field,trim,pipe]
    return a,j,w,f

def clean_skin(mesh):
    # A collapsed fold at a nail can leave the same triangle twice with
    # opposite winding. Cancel both so every internal edge has two faces.
    a,j,w,f=mesh
    _,remap=np.unique(a[:,:3].astype('<f4'),axis=0,return_inverse=True)
    _,ids,count=np.unique(np.sort(remap[f],1),axis=0,return_inverse=True,return_counts=True)
    return compact(a,j,w,f[count[ids]==1])

def pieces(mesh):
    skin,garment=cut(mesh,8)
    skin=clean_skin(skin)
    edge,knit=cut(garment,9)
    base,pipe=cut(edge,10)
    return [skin,knit,base,pipe]

def color(hex):
    rgb=np.array(list(bytes.fromhex(hex)))/255.
    return np.where(rgb<.04045,rgb/12.92,((rgb+.055)/1.055)**2.4).tolist()+[1.]

def collar(key,rig,mesh,lod):
    filename=PEOPLE[key][1].replace('body','photo')+('-low' if lod else '')+'.glb'
    lines=np.asarray(json.loads(subprocess.check_output(['node',ROOT/'src/underwear/collar.mjs',filename])))
    a,j,w,f=mesh
    p=a[:,:3]
    c=lines.reshape(-1,19)
    near=cKDTree(c[:,:3])
    d,idx=near.query(p,k=8)
    ratio=1/(.002+d)**2
    ratio/=ratio.sum(1,keepdims=True)
    colors=(ratio[:,:,None]*c[idx,16:19]).sum(1)
    influence=1-smooth((d[:,0]-.009)/.081)
    colors=1+(colors-1)*influence[:,None]
    return np.c_[a,colors],j,w,f

def glb(key,rig,parts):
    name=PEOPLE[key][1]
    nodes=rig.g['nodes'][:71];nodes[0]=dict(mesh=0,skin=0,name='Strój sportowy '+key)
    palette={'A03':['203e4a','112932','7edbc2'],'D16':['263347','151e2f','9db5d1'],'H02':['41384e','281e36','e1b8c2']}[key]
    mats=[dict(name=label,alphaMode='OPAQUE',doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=color(rgb),metallicFactor=0,roughnessFactor=.79 if i==0 else .86))for i,(label,rgb) in enumerate(zip(['Cera','Dzianina','Ściągacz','Lamówka'],['d59876',*palette]))]
    views=[];acc=[];data=bytearray();pr=[]
    def add(arr,typ,component,target=None,limit=False):
        a=np.ascontiguousarray(arr,dtype={5121:'u1',5123:'<u2',5126:'<f4'}[component])
        assert np.isfinite(a).all()
        desc=dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes)
        if target:desc['target']=target
        ac=dict(bufferView=len(views),componentType=component,count=len(a),type=typ)
        if limit:ac.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        data.extend(a.tobytes());data.extend(b'\0'*(-len(data)%4))
        views.append(desc);acc.append(ac);return len(acc)-1
    sk=dict(rig.g['skins'][0],inverseBindMatrices=add(rig.bind,'MAT4',5126))
    for i,(a,j,w,f) in enumerate(parts):
        assert len(a)<65536 and len(a)>10 and np.max(np.abs(w.sum(1)-1))<.0001
        attrib=dict(POSITION=add(a[:,:3],'VEC3',5126,34962,True),NORMAL=add(unit(a[:,3:6]),'VEC3',5126,34962),
            TEXCOORD_0=add(a[:,6:8],'VEC2',5126,34962),JOINTS_0=add(j,'VEC4',5121,34962),WEIGHTS_0=add(w,'VEC4',5126,34962))
        if i==0:attrib['COLOR_0']=add(a[:,11:14],'VEC3',5126,34962)
        pr.append(dict(attributes=attrib,indices=add(f.reshape(-1),'SCALAR',5123,34963),material=i))
    d=dict(asset=dict(version='2.0',generator='Warszawa · sportswear'),scene=0,scenes=[dict(nodes=[0,1])],nodes=nodes,meshes=[dict(name=name,primitives=pr)],skins=[sk],materials=mats,buffers=[dict(byteLength=len(data))],bufferViews=views,accessors=acc)
    js=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4)
    return struct.pack('<4sIII4s',b'glTF',2,len(js)+len(data)+28,len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data

def build(key):
    i,name=PEOPLE[key]
    assert catalog[i][0]==key and name==catalog[i][2][0]+'-body'+code(i)
    rig,b=basis(i)
    a,j,w,f=patterns(key,rig,feet(rig,b))
    for lod,indices in enumerate(simplify(a,f,[31000,8700])):
        parts=pieces(compact(a,j,w,indices))
        parts[0]=collar(key,rig,parts[0],lod)
        path=TMP/(name+('-low' if lod else '')+'.glb')
        path.write_bytes(glb(key,rig,parts))
        compressed=TMP/('packed-'+path.name)
        subprocess.run(['node',DET/'src/pack.mjs',path,compressed],check=True,stdout=subprocess.DEVNULL)
        print(path.name,[len(m[3])for m in parts],compressed.stat().st_size,flush=True)
        if os.getenv('PREVIEW_ONLY')!='1':compressed.replace(OUT/path.name)
if __name__=='__main__':
    for key in sys.argv[1:] or PEOPLE:build(key)
