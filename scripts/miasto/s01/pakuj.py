# z zlozony.npz robi pliki do uproszczenia, a potem .dat w formacie gry
import numpy as np,json,os,gzip,sys,subprocess
D=np.load('zlozony.npz',allow_pickle=True); N=[str(n) for n in D['nazwy']]; os.makedirs('cz',exist_ok=True); ile={}
for i,n in enumerate(N): ile[n]=ile.get(n,0)+len(D[f'{i}_T'])
CEL=dict(oko=(296,296,296),glowa=(7800,3600,1700),dlonie=(7000,2200,900),koszulka=(2600,1000,450),wlosy=(26000,11000,4200),czepek=(1000,500,250),kurtka=(11712,4600,1900),jeansy=(15000,4200,1500),buty=(11000,3000,900),sluchawki=(1500,500,250),pasek=(1500,600,300))
spis=[]
for i,n in enumerate(N):
    P,U,Nn,T=[D[f'{i}_{k}'] for k in 'PUNT']; open(f'cz/{i}.bin','wb').write(np.c_[P,Nn,U].astype('<f4').tobytes()+T.astype('<u4').tobytes()); w=.004 if n!='glowa' else .008; spis.append(dict(plik=str(i),v=len(P),t=len(T),cel=[max(8,int(c*len(T)/ile[n])) for c in CEL[n]],wagi=[w,w,w,.02,.02] if n!='wlosy' else [.001,.001,.001,.02,.02]))
json.dump(spis,open('cz/spis.json','w')); C='/private/tmp/claude-501/s/308155593953/scratchpad/s01/cz'
pr=[subprocess.Popen(['node','scripts/miasto/lzej.mjs',C,str(p)],cwd=os.path.expanduser('~/PROJEKT_WARSZAWA-metro'),stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True) for p in range(3)]
for p in pr: o=p.communicate()[0]; print(o if p.returncode else '',end='')
S0=gzip.decompress(open(os.path.expanduser('~/PROJEKT_WARSZAWA-wersja38/public/miasto/m/S01.dat'),'rb').read()); L=int.from_bytes(S0[:4],'little'); H0=json.loads(S0[4:4+L])
W=len(np.load('obrazy.npy',mmap_mode='r')); UV=float(H0['uv'])
# miejsce górnej powieki na obrazie skóry
best=None
for i,n in enumerate(N):
    if n!='glowa': continue
    P=D[f'{i}_P']; q=(abs(P[:,1]-1.624)<.003)&(abs(P[:,2]-.032)<.004)&(P[:,0]>.12)
    if q.any(): j=np.flatnonzero(q)[0]; M=D[f'{i}_M'][j]; best=(int(M[0])+((int(M[1])>>1)<<8),D[f'{i}_U'][j].round(4).tolist())
print('powieka',best)
def koduj(p):
    pola={k:[] for k in('pos','nor','uv','bone','wag','kol','meta','usta')}; idx=[]; off=0
    for i,n in enumerate(N):
        t=np.fromfile(f'cz/{i}.{p}.idx','<u4').reshape(-1,3); 
        if not len(t): continue
        u,first,inv=np.unique(t,return_index=True,return_inverse=True); por=np.argsort(first); r=np.empty(len(por),int); r[por]=np.arange(len(por)); u=u[por]; t=r[inv].reshape(-1,3); idx.append(t+off); off+=len(u); g=lambda k:D[f'{i}_{k}'][u]
        w=np.floor(g('W')*255+1e-6).astype(int); w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1); z=np.zeros((len(u),1)); K=g('K').copy(); K[:,3]=0
        pola['pos'].append(np.c_[np.clip((g('P')/2*32767).round(),-32767,32767),z]); pola['nor'].append(np.c_[(g('N')*127).round(),z]); pola['uv'].append(np.clip((g('U')/UV*32767).round(),-32767,32767)); pola['bone'].append(g('B')); pola['wag'].append(w); pola['kol'].append(K); pola['meta'].append(g('M')); pola['usta'].append(g('S'))
    T=dict(pos='<i2',nor='i1',uv='<i2',bone='u1',wag='u1',kol='u1',meta='u1',usta='i1'); out=[];h=[];at=0; I=np.concatenate(idx).ravel(); 
    def dop(k,A,by):
        nonlocal at
        A=A.astype(np.int64); m=(1<<(8*by))-1; d=np.diff(A,axis=0,prepend=0); d=((d+(1<<(8*by-1)))&m)-(1<<(8*by-1)); zz=((d<<1)^(d>>63))&m; b=np.concatenate([((zz[:,c]>>(8*e))&255).astype(np.uint8) for c in range(A.shape[1]) for e in range(by)]); n=len(b); b=np.r_[b,np.zeros(-n%4,np.uint8)]; h.append([k,at,A.size]); out.append(b.tobytes()); at+=len(b)
    for k in T: dop(k,np.concatenate(pola[k]).astype(T[k]),np.dtype(T[k]).itemsize)
    dop('idx',I[:,None],4 if off>65535 else 2); return off,len(I),h,b''.join(out)
O=np.load('obrazy.npy'); [open(f'ktx/t{430+i}.rgba','wb').write(a.tobytes()) for i,a in enumerate(O)]
osoba=dict(H0['osoba']); osoba.update(skora=best[0],powieka=best[1],odcien=[1,1,1],ubrania=dict(top='Biały T-shirt',outer='Kurtka dżinsowa',bottom='Szerokie dżinsy',shoes='Czarne buty na deskę',headphones='Słuchawki przewodowe'),wlosy=dict(nazwa='loki',dlugie=False),opis='Mężczyzna, ok. 20 lat, streetwear: ciemne loki, biały T-shirt, rozpięta kurtka dżinsowa, szerokie dżinsy, czarne buty na deskę, słuchawki przewodowe.')
nr_oka=[int(D[f'{i}_M'][0][0])+((int(D[f'{i}_M'][0][1])>>1)<<8) for i,n in enumerate(N) if n=='oko'][0]; osoba['oko']=nr_oka
for p,nz in enumerate(('S01','S01-1','S01-2')):
    v,ix,h,b=koduj(p); o=dict(osoba); o['blisko']=[v,ix]; j=json.dumps({**{k:H0[k] for k in H0 if k not in('v','pola','osoba','obrazy')},'v':v,'obrazy':W,'pola':h,'osoba':o},ensure_ascii=False,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); f=f'nowy/m/{nz}.dat'; open(f,'wb').write(gzip.compress(len(j).to_bytes(4,'little')+j+b,9,mtime=0)); print(nz,'wierzch.',v,'trójk.',ix//3,'kB',os.path.getsize(f)//1024)
