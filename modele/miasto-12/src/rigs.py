"""Compile the two shared rigs and skin, excluding covered limbs and obsolete resources."""
import copy,json,sys,os,struct,io,subprocess
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root.parent/'src'))
import motion,web
os.chdir(root)
for p in ('tmp/sel','tmp/ruch','tmp/rigs','web/rigs'):
 Path(p).mkdir(exist_ok=True,parents=True)
def build(base,key,head=False):
 d,b=web.readglb('../glb/'+key+'.glb')
 if head:d['animations']=[]
 if not head and key=='B05':
  d['animations']=d['animations'][:1]
  web.saveglb('tmp/B05.glb',d,b)
  motion.catalog[key]['opts']['run']=''
  motion.animate(key)
  d,b=web.readglb('tmp/ruch/B05.glb')
 def raw(i):
  h=d['bufferViews'][i];s=h.get('byteOffset',0)
  return b[s:s+h['byteLength']]
 def arr(i):
  a=d['accessors'][i];n=a['count'];m=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)[a['type']]
  def get(t,n,w):
   dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[t.get('componentType',a['componentType'])]
   return np.frombuffer(raw(t['bufferView']),dtype,n*w,t.get('byteOffset',0)).reshape(-1,w).copy()
  v=get(a,n,m) if 'bufferView' in a else np.zeros((n,m),'f')
  if 'sparse' in a:
   s=a['sparse'];v[get(s['indices'],s['count'],1).ravel()]=get(s['values'],s['count'],m)
  return v
 # Simplification uses the same UV/normal-aware error metric as the city assets.
 web.saveglb('tmp/'+key+'.glb',d,b)
 subprocess.run(['node','../src/pick.mjs',key],check=True,stdout=subprocess.DEVNULL)
 low=json.loads(Path('tmp/sel/'+key+'.json').read_text())[1]
 nodes=d['nodes'];sk=d['skins'][0]
 names=[nodes[i]['name']for i in sk['joints']]
 bind=np.linalg.inv(arr(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1))
 neck=bind[names.index('Neck'),1,3]
 for lod in (0,1):
  D=copy.deepcopy(d);buf=bytearray()
  for k in ['bufferViews','accessors','meshes','textures','materials','images']:D[k]=[]
  def store(a):
   buf.extend(b'\x00'*(-len(buf)%4));i=len(D['bufferViews'])
   D['bufferViews'].append(dict(buffer=0,byteLength=len(a),byteOffset=len(buf)));buf.extend(a)
   return i
  def emit(data,src,sparse=False):
   source=d['accessors'][src]
   assert np.isfinite(data).all()
   a=dict(count=len(data),type=source['type'],componentType={'uint8':5121,'uint16':5123,'uint32':5125,'float32':5126}[data.dtype.name])
   if 'min' in source:a.update(min=data.min(0).tolist(),max=data.max(0).tolist())
   if source.get('normalized'):a['normalized']=True
   if sparse:
    r=np.where((data!=0).any(1))[0]
    if r.size:
     a['sparse']=dict(count=len(r),indices=dict(bufferView=store(r.astype('H').tobytes()),componentType=5123),values=dict(bufferView=store(data[r].tobytes())))
   else:a['bufferView']=store(data.tobytes())
   D['accessors'].append(a);return len(D['accessors'])-1
  remap={}
  def copyresource(kind,i):
   key=(kind,i)
   if key in remap:return remap[key]
   obj=copy.deepcopy(d[kind][i])
   if kind=='images':
    blob=raw(obj['bufferView']);im=Image.open(io.BytesIO(blob))
    cap=(384 if obj.get('name')=='Cera' else 128) if lod else (1536 if obj.get('name')=='Cera' else 768 if obj.get('name') in ['Rysy','Tęczówki'] else 512)
    if head:
     cap=min(cap,1280 if obj.get('name')=='Cera' else 512)
    if im.width>cap:
     im.thumbnail((cap,cap),Image.Resampling.LANCZOS)
     stream=io.BytesIO();im.save(stream,'PNG');blob=stream.getvalue();obj['mimeType']='image/png'
    obj['bufferView']=store(blob)
   if kind=='textures':obj['source']=copyresource('images',obj['source'])
   if kind=='materials':
    if head:obj['pbrMetallicRoughness'].pop('metallicRoughnessTexture',None)
    if lod:obj.pop('normalTexture',None);obj['pbrMetallicRoughness'].pop('metallicRoughnessTexture',None)
    for spec in (obj,obj['pbrMetallicRoughness']):
     for k,v in spec.items():
      if k.endswith('Texture'):v['index']=copyresource('textures',v['index'])
   remap[key]=len(D[kind]);D[kind].append(obj);return remap[key]
  tri=0
  for i,node in enumerate(D['nodes']):
   if 'mesh' not in node:continue
   j=node['mesh'];m=copy.deepcopy(d['meshes'][j]);name=m['name']
   if j and (head or name not in ['Obuwie','Buty i skarpety']):
    D['scenes'][0]['nodes'].remove(i);node.pop('mesh');node.pop('skin');continue
   node['mesh']=len(D['meshes'])
   node['name']=m['name']='Face' if not j else 'Socks' if name.startswith('Buty') else 'Shoes'
   D['meshes'].append(m)
   parts=[]
   for t,p in enumerate(m['primitives']):
    if lod and not low[j][t]:continue
    ix=p['indices'];f=np.array(low[j][t] if lod else arr(ix),int).reshape(-1,3)
    if not j and not t:
     pos=arr(p['attributes']['POSITION'])
     f=f[(pos[f,1].max(1)>neck-.080)]
     if head:f=f[(abs(pos[f,0]).max(1)<.114)&(pos[f,1].min(1)>neck-.119)]
     else:assert pos[f,1].min()>neck-.14
    ids,inv=np.unique(f.ravel(),return_inverse=True)
    p['indices']=emit(inv.reshape(-1,1).astype('H'),ix)
    for a,r in p['attributes'].items():p['attributes'][a]=emit(arr(r)[ids],r)
    for target in p.get('targets',[]):
     for a,r in target.items():target[a]=emit(arr(r)[ids],r,True)
    p['material']=copyresource('materials',p['material'])
    tri+=len(f);parts.append(p)
   m['primitives']=parts
  a=sk['inverseBindMatrices'];D['skins'][0]['inverseBindMatrices']=emit(arr(a),a)
  if head:D.pop('animations',None)
  lookup={}
  for anim in D.get('animations',[]):
   anim['name']=anim['name'].split('_')[-1]
   for sampler in anim['samplers']:
    for k in ('input','output'):
     i=sampler[k]
     if i not in lookup:lookup[i]=emit(arr(i),i)
     sampler[k]=lookup[i]
  D['asset']['generator']='Warszawa / Atelier'
  name=base+('-low' if lod else '')
  temp=Path('tmp/rigs/'+name+'.glb');out=Path('web/rigs/'+name+'.glb')
  web.saveglb(temp,D,buf)
  # Reuse the local WebP + Meshopt converter with its temp files confined to Silnik.
  convert=web.convert
  web.root=root
  convert(temp,out)
  print(name,tri,[a['name']for a in D.get('animations',[])])
if __name__=='__main__':
 for s,k in [('f','A03'),('m','B05')]:build(s,k)

