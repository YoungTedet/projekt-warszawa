import numpy as np, json
D='/tmp/bl/dane/'
_i={k:json.load(open(f'{D}{k}.dat.json')) for k in('szafa','siatki')}; _b={k:open(f'{D}{k}.dat.bin','rb').read() for k in _i}
def lod(plik,l):
    b=_b[plik]; n=l['v']; f=lambda o,t,k:np.frombuffer(b,t,n*k,o).reshape(n,k)
    return dict(pos=f(l['pos'],'<i2',4)[:,:3]/32767*2.0,nor=f(l['nor'],'i1',4)[:,:3]/127.,uv=f(l['uv'],'<u2',2)/65535.,bone=f(l['bone'],'u1',4),w=f(l['w'],'u1',4)/255.,meta=f(l['meta'],'u1',4),idx=np.frombuffer(b,'<u2',l['i'],l['idx']).reshape(-1,3).astype(int))
def cialo(no,l=0): return lod('szafa',_i['szafa']['ciala'][no]['lod'][l]) | {'g':_i['szafa']['ciala'][no]['lod'][l]['g']}
def czesc(id,l=0): return lod('szafa',next(c for c in _i['szafa']['czesci'] if c['id']==id)['lod'][l])
def model(i,l=0): return lod('siatki',_i['siatki']['modele'][i]['lod'][l])
info=_i
