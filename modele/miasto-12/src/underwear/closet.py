"""Generate the private fitting layer, in each design's undeformed bind pose.

Run from Silnik with python3 -B src/underwear/closet.py [B04 B09 ...].
The clothing replaces skin faces on one continuous surface. UVs are inherited
from the matching body, no photos, images, face, or head are packaged.
"""
import json
import struct
import subprocess
import sys
import numpy as np
from scipy.sparse.csgraph import connected_components
from source import ROOT, DET, TMP, GLB, basis, catalog, feet, smooth, unit
from build import collapse, normals, simplify, compact, pieces, glb

OUT=ROOT/'web/closet'
INDEX={row[0]:i for i,row in enumerate(catalog)}


def bind_surface(key, rig, mesh):
    """Keep the connected body below the collar; add two compact sports cuts."""
    female=catalog[INDEX[key]][2].startswith('f')
    senior=key.startswith('H')
    p,_,uv,j,w,f=mesh
    neck,hip=(rig.bone[name] for name in ('Neck','Hips'))
    # Meet the actor's trimBody cut at Neck.y + 6 mm. The small inward taper
    # on the extension stays inside the visible neck when the head turns.
    f=f[(p[f,1]<neck[1]+.022).all(1)]
    graph,seam=collapse(p,f)
    _,labels=connected_components(graph,directed=False)
    keep=labels[seam]==np.bincount(labels[seam]).argmax()
    a,j,w,f=compact(np.c_[p,uv],j,w,f[keep[f].all(1)])
    p=a[:,:3].copy()
    uv=a[:,3:]
    graph,seam=collapse(p,f)
    n=normals(p,f,seam)
    x,y,z=p.T
    length=neck[1]-hip[1]
    h=(y-hip[1])/length
    lateral=abs(x)/rig.bone['LeftArm'][0]
    arm_joints=[i for i,name in enumerate(rig.joints) if any(s in name for s in ('Arm','Hand','Weapon'))]
    arm=(w*np.isin(j,arm_joints)).sum(1)
    trunk=(.34-arm)*.38
    front=smooth((z-hip[2]+.025)/.07)

    # The lower band clears the deepest point of the crotch on each rig.
    # Lift the outer hem on the briefs, while the boxers retain a straight leg.
    crotch=y[(abs(x)<.005)&(y>rig.bone['LeftLeg'][1])].min()
    side=smooth((lateral-.25)/.89)
    waist=hip[1]+length*((.111 if female else .122)+.022*side-.015*front)-.018
    if female:
        hem=crotch-.013+length*side*(.097+.087*front)
    else:
        hem=crotch-.032+length*.014*side
    lower=np.minimum.reduce([waist-y,y-hem,trunk])

    # Strapless sports top. Match the sweetheart opening under the B04 top
    # and lower its band on the older bodies without reducing coverage.
    upper=np.full_like(lower,-1.)
    if female:
        curve=smooth(lateral/.42)*(1.-smooth((lateral-.52)/.38))
        neckline=.641+.010*front+.066*curve*front
        # The camisoles have deep armholes. Ease the top into a shorter
        # side wing, without lowering the front of the sports cup.
        if key in ('B03','C09','D10'):
            neckline-=.100*smooth((lateral-.49)/.29)
        if key=='H07':
            # Narrow V between the lapels of the suit.
            neckline-=.152*front*(1-smooth(lateral/.34))
        band=(.39 if senior else .477)+.013*side
        upper=np.minimum.reduce([y-hip[1]-band*length,hip[1]+neckline*length-y,trunk])

    field=np.maximum(lower,upper)
    cloth=smooth((field+.002)/.018)
    # Compression extends gradually into the surrounding skin. A tight band
    # should stay below the shell of sport tops and low-rise trousers.
    compression=smooth((field+.041)/.051)
    x*=1-.031*compression
    z-=.049*compression*(z-hip[2])
    p+=n*(cloth*.0006)[:,None]
    bridge=(1-smooth((abs(x)-.011)/.081))*cloth
    pelvis=bridge*smooth((h+.315)/.17)*(1-smooth((h+.13)/.182))
    z+=pelvis*(.009*front-.009*(1-front))
    if female:
        z+=front*bridge*np.exp(-((h-(.565 if senior else .605))/.104)**2)*(.016 if senior else .008)

    # Continuous smoothing across duplicate UV coordinates, including the
    # newly stitched feet. Keep the exposed skin and original fingers intact.
    _,sel=np.unique(seam,return_index=True)
    q=p[sel];mask=cloth[sel,None]
    for _ in range(14):q+=mask*(graph@q-q)*.42
    ankle=1-smooth((q[:,1:2]-.107)/.068)
    for _ in range(3):q+=ankle*(graph@q-q)*.44
    p[:]=q[seam]
    inward=unit(np.c_[x,y*0,z-neck[2]])
    p-=inward*(.0026*smooth((y-neck[1]-.001)/.015))[:,None]
    n=normals(p,f,seam)
    edging=np.where(lower>upper,np.where(waist-y<y-hem,.019,.008),np.where(h<.56,.014,.006))
    trim=field-edging
    pipe=trim+np.where(edging>.012,.0028,.0019)
    return np.c_[p,n,uv,field,trim,pipe],j,w,f


def encode(key,rig,parts):
    # Reuse the proven skin/knit/rib/piping GLB layout and matching palette.
    template='H02' if key.startswith('H') else 'A03' if catalog[INDEX[key]][2].startswith('f') else 'D16'
    a,j,w,f=parts[0]
    parts[0]=(np.c_[a,np.ones((len(a),3))],j,w,f)
    buf=glb(template,rig,parts)
    stop=20+struct.unpack_from('<I',buf,12)[0]
    data=json.loads(buf[20:stop])
    data['nodes'][0]['name']='Baza '+key
    data['meshes'][0]['name']='body-'+key
    data['materials'][0]['pbrMetallicRoughness']['baseColorFactor']=[1.,1.,1.,1.]
    data['scenes'][0]['extras']={'source':key,'neckCut':float(rig.bone['Neck'][1]+.006)}
    js=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    return struct.pack('<4sIII4s',b'glTF',2,len(js)+len(buf)-stop+20,len(js),b'JSON')+js+buf[stop:]


def levels(key):
    # Some first-generation far rigs predate the final slimming pass. Their
    # bind skeleton (in particular the hand positions) is that of the initial
    # CC0 shape. Never use close geometry on that skeleton or vice versa.
    idx=INDEX[key]
    high,raw=basis(idx)
    far=GLB(DET/'daleko'/f'{key}.glb')
    assert far.joints==high.joints
    same=np.array_equal(high.bind,far.bind)
    a,j,w,f=bind_surface(key,high,feet(high,raw))
    meshes=simplify(a,f,[22100,6600] if same else [22100,22100])
    yield 0,high,compact(a,j,w,next(meshes))
    if same:
        yield 1,far,compact(a,j,w,next(meshes))
    else:
        source=GLB(DET/'tmp'/f'{key}_face{31991+idx*73}.glb')
        assert np.array_equal(far.bind,source.bind), key
        a,j,w,f=bind_surface(key,far,feet(far,source.skin()))
        yield 1,far,compact(a,j,w,next(simplify(a,f,[6600,6600])))


def build(key):
    for lod,rig,mesh in levels(key):
        parts=pieces(mesh)
        dest=OUT/f'body-{key}-{lod}.glb'
        intermediate=TMP/dest.name
        packed=TMP/('packed-'+dest.name)
        intermediate.write_bytes(encode(key,rig,parts))
        subprocess.run(['node',DET/'src/pack.mjs',intermediate,packed],check=True,stdout=subprocess.DEVNULL)
        packed.replace(dest)
        intermediate.unlink()
        print(dest.name,[len(part[3]) for part in parts],dest.stat().st_size,flush=True)


if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    TMP.mkdir(parents=True,exist_ok=True)
    keys=sys.argv[1:] or subprocess.check_output(['node','--input-type=module','-e',
        "import {closetItems} from './src/closet-catalog.mjs';console.log([...new Set(closetItems.map(x=>x.source))].join(' '))"],
        cwd=ROOT,text=True).split()
    for key in keys:build(key)
