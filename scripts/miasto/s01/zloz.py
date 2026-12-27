# Składa gracza S01 z pobranych modeli (głowa, włosy, kurtka, dżinsy, buty) oraz dłoni i koszulki MakeHuman; szkielet i wagi z obecnej postaci.
import numpy as np, glob, json, sys
from PIL import Image
from scipy.spatial import cKDTree
from scipy import sparse
O=dict(np.load('pelny.npz')); OW=O['meta'][:,0]+((O['meta'][:,1]>>1)<<8); OT=O['idx'].reshape(-1,3); KAT=.42
obr=[]; czesci=[]
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-9)
def st01(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def png(n): return np.asarray(Image.open(f'obr-{n}.png').convert('RGBA')).astype(np.float32)
def wez(k,ii):
    d=np.load(k+'.npz'); P=[];U=[];N=[];T=[];n=0
    for i in ii: P.append(d[f'{i}_P']);U.append(d[f'{i}_U']);N.append(d[f'{i}_N']);T.append(d[f'{i}_T']+n);n+=len(P[-1])
    U=np.concatenate(U); U=np.c_[U[:,0],1-U[:,1]]; return dict(P=np.concatenate(P),U=U,N=norm(np.concatenate(N)),T=np.concatenate(T))
def stare(maska):
    t=OT[maska[OT].all(1)]; u,i=np.unique(t,return_inverse=True); return dict(P=O['pos'][u],U=O['uv'][u],N=norm(O['nor'][u].astype(float)),T=i.reshape(-1,3),B=O['bone'][u],W=O['wag'][u]/255.,K=O['kol'][u],M=O['meta'][u],S=O['usta'][u])
POLA=('P','U','N','B','W','K','M','S')
def tnij(c,f):
    # zostawia stronę, gdzie f>=0; f liczone na wierzchołkach
    T=c['T']; s=f[T]>=0; ile=s.sum(1); out=[T[ile==3]]; nowe={k:[] for k in POLA if k in c}; n=len(c['P']); mapa={}
    def kr(a,b):
        k=(min(a,b),max(a,b))
        if k not in mapa:
            t=f[k[0]]/(f[k[0]]-f[k[1]]); mapa[k]=n+len(mapa)
            for q in nowe: nowe[q].append(c[q][k[0]]*(1-t)+c[q][k[1]]*t if q in 'PUNW' else c[q][k[0] if t<.5 else k[1]])
        return mapa[k]
    L=[]
    for t,g,i in zip(T,s,ile):
        if i in(0,3): continue
        j=int(np.argmax(g if i==1 else ~g)); a,b,d=t[j],t[(j+1)%3],t[(j+2)%3]; x,y=kr(a,b),kr(a,d)
        if i==1: L.append((a,x,y))
        else: L+=[(x,b,d),(x,d,y)]
    r=dict(c); 
    for q in nowe:
        if nowe[q]: r[q]=np.concatenate([c[q],np.array(nowe[q],dtype=c[q].dtype)])
    r['T']=np.concatenate([out[0],np.array(L,int).reshape(-1,3)]); r['brzeg']=list(mapa.values()); return zbij(r)
def zbij(c):
    u,i=np.unique(c['T'],return_inverse=True); r={k:(c[k][u] if k in POLA else c[k]) for k in c}; r['T']=i.reshape(-1,3); return r
def spawaj(P): _,i=np.unique(np.round(P*4000),axis=0,return_inverse=True); return i.ravel()
def gladko(c,A,ile):
    g=spawaj(c['P']); n=g.max()+1; E=np.r_[c['T'][:,[0,1]],c['T'][:,[1,2]],c['T'][:,[2,0]]]; E=g[E]; M=sparse.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)).tocsr(); M=((M+M.T)>0).astype(float)+sparse.eye(n); M=sparse.diags(1/np.asarray(M.sum(1)).ravel())@M
    X=np.zeros((n,A.shape[1])); q=np.bincount(g,minlength=n); [np.add.at(X[:,k],g,A[:,k]) for k in range(A.shape[1])]; X/=q[:,None]
    for _ in range(ile): X=M@X
    return X[g]
def wagi(c,maska,ile=4,k=5,strony=True,bez=()):
    # Data Transfer: najbliższe punkty obecnej postaci, osobno lewa i prawa strona, potem wygładzenie
    G=np.zeros((len(OW),16)); [np.add.at(G,(np.arange(len(OW)),O['bone'][:,j]),O['wag'][:,j]/255.) for j in range(4)]; G[:,list(bez)]=0; G/=np.maximum(G.sum(1,keepdims=True),1e-9); R=np.zeros((len(c['P']),16))
    for s in ((1,-1) if strony else (0,)):
        a=maska&((O['pos'][:,2]*s>=-.004) if s else True); b=(c['P'][:,2]*s>=0) if s else np.ones(len(c['P']),bool)
        if s==-1: b=c['P'][:,2]<0
        t=cKDTree(O['pos'][a]); d,i=t.query(c['P'][b],k=k); w=1/(d+.004)**2; w/=w.sum(1,keepdims=True); R[b]=(G[a][i]*w[...,None]).sum(1)
    if ile: R=gladko(c,R,ile)
    ustaw(c,R)
def ustaw(c,R):
    i=np.argsort(-R,1)[:,:4]; w=np.take_along_axis(R,i,1); w/=w.sum(1,keepdims=True); c['B']=i.astype(np.uint8); c['W']=w
def dodaj(nazwa,c,im,rodzaj,alfa=0,kol=(1,1,1),cwiartki=True,kolw=None,pola=None):
    # cztery warstwy 512 px z obrazu 1024 px, z zakładką 8 px
    H=im.shape[0]; n=len(c['P']); c.setdefault('S',np.zeros((n,4),np.int8)); c['K']=(np.sqrt(np.clip(kolw if kolw is not None else np.tile(kol,(n,1)),0,1))*255).round().astype(np.uint8); c['K']=np.c_[c['K'][:,:3],np.zeros(n,np.uint8)]; c['M']=np.zeros((n,4),np.uint8); c['U']=c['U'].copy(); ile=0
    if pola:
        s=c['U'][c['T']].mean(1); kt=np.argmin([np.maximum(abs(s[:,0]-(r[0]+r[2]/2))/r[2],abs(s[:,1]-(r[1]+r[3]/2))/r[3]) for r in pola],0)
        for i,r in enumerate(pola):
            q=zbij({**c,'T':c['T'][kt==i]}); q['U']=np.c_[(q['U'][:,0]-r[0])/r[2],(q['U'][:,1]-r[1])/r[3]]
            for f in (lambda z:z['U'][:,0]-.004,lambda z:.996-z['U'][:,0],lambda z:z['U'][:,1]-.004,lambda z:.996-z['U'][:,1]): q=tnij(q,f(q))
            w=im[round(r[1]*H):round((r[1]+r[3])*H),round(r[0]*H):round((r[0]+r[2])*H)]
            print('  pole',i,len(q['T']),q['U'].min(0).round(2),q['U'].max(0).round(2)); obr.append((f'{nazwa}{i}',np.asarray(Image.fromarray(np.clip(w,0,255).astype(np.uint8),'RGBA').resize((512,512),Image.LANCZOS)))); nr=430+len(obr)-1; q['M']=np.tile(np.array([nr&255,(nr>>8)<<1,alfa,rodzaj],np.uint8),(len(q['P']),1)); czesci.append((nazwa,q))
        return
    for a in ((0,1) if cwiartki else (0,)):
        for b in ((0,1) if cwiartki else (0,)):
            q=c
            if cwiartki:
                for f in ((lambda z:z['U'][:,0]-.5) if a else (lambda z:.5-z['U'][:,0]),(lambda z:z['U'][:,1]-.5) if b else (lambda z:.5-z['U'][:,1])): q=tnij(q,f(q)) if len(q['T']) else q
                if not len(q['T']): continue
                m=8/1024; r=[a*.5-m,b*.5-m,.5+2*m]; ii=np.clip(np.arange(round(r[0]*H),round((r[0]+r[2])*H)),0,H-1); jj=np.clip(np.arange(round(r[1]*H),round((r[1]+r[2])*H)),0,H-1); w=im[np.ix_(jj,ii)]; q=dict(q); q['U']=np.c_[(q['U'][:,0]-r[0])/r[2],(q['U'][:,1]-r[1])/r[2]]
            else: w=im
            obr.append((f'{nazwa}{a}{b}',np.asarray(Image.fromarray(np.clip(w,0,255).astype(np.uint8),'RGBA').resize((512,512),Image.LANCZOS)))); nr=430+len(obr)-1; q['M']=np.tile(np.array([nr&255,(nr>>8)<<1,alfa,rodzaj],np.uint8),(len(q['P']),1)); czesci.append((nazwa,q)); ile+=1
    print(nazwa,'tr',sum(len(q['T']) for k,q in czesci if k==nazwa),'warstwy',ile)
def relief(im,nor,sila=.35,ao=None):
    n=nor[...,:3]/127.5-1; s=1+sila*(n[...,1]*.55-n[...,0]*.35)-(1-np.clip(n[...,2],0,1))*sila*.8
    if ao is not None: s*=.45+.55*ao[...,:1].squeeze()/255
    o=im.copy(); o[...,:3]*=np.clip(s,.35,1.5)[...,None]; return o

def zagesc(c,ile=1):
    # podział Loopa z wygładzeniem; szwy obrazu spawane po położeniu
    for _ in range(ile):
        T=c['T']; g=spawaj(c['P']); n=len(c['P']); E=np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1); u,i=np.unique(E,axis=0,return_inverse=True); i=i.ravel(); m=len(T); a,b,d=n+i[:m],n+i[m:2*m],n+i[2*m:]; r={}
        opp=np.r_[T[:,2],T[:,0],T[:,1]]; ge=np.sort(g[E],1); ug,gi=np.unique(ge,axis=0,return_inverse=True); gi=gi.ravel(); X=np.zeros((g.max()+1,3)); X[g]=c['P']; so=np.zeros((len(ug),3)); np.add.at(so,gi,X[g[opp]]); lo=np.bincount(gi); mid=np.where((lo==2)[:,None],.375*(X[ug[:,0]]+X[ug[:,1]])+.125*so,(X[ug[:,0]]+X[ug[:,1]])/2); key=np.zeros(len(u),int); key[i]=gi
        v=np.zeros(len(X)); S=np.zeros_like(X); np.add.at(S,ug[:,0],X[ug[:,1]]); np.add.at(S,ug[:,1],X[ug[:,0]]); np.add.at(v,ug[:,0],1); np.add.at(v,ug[:,1],1); br=np.zeros(len(X),bool); br[ug[lo!=2].ravel()]=True; be=np.where(v>3,3/(8*np.maximum(v,1)),3/16)[:,None]; Y=np.where(br[:,None],X,X*(1-v[:,None]*be)+S*be)
        for k in POLA:
            if k not in c: continue
            A=c[k]; 
            if k=='P': r[k]=np.r_[Y[g],mid[key]]
            elif k in 'UN': r[k]=np.r_[A,(A[u[:,0]]+A[u[:,1]])/2]
            elif k in 'BW': continue
            else: r[k]=np.r_[A,((A[u[:,0]].astype(float)+A[u[:,1]])/2).round().astype(A.dtype) if k!='M' else A[u[:,0]]]
        G=np.zeros((n,16)); [np.add.at(G,(np.arange(n),c['B'][:,j]),c['W'][:,j]) for j in range(4)]; ustaw(r,np.r_[G,(G[u[:,0]]+G[u[:,1]])/2]); r['T']=np.r_[np.c_[T[:,0],a,d],np.c_[a,T[:,1],b],np.c_[d,b,T[:,2]],np.c_[a,b,d]]; normalne(r); c=r
    return c
def normalne(c):
    g=spawaj(c['P']); P=c['P'];T=c['T']; f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); X=np.zeros((g.max()+1,3)); [np.add.at(X,g[T[:,k]],f) for k in range(3)]; N=norm(X)[g]; 
    if (N*c['N']).sum(1).mean()<0: N=-N
    c['N']=N

def pod(c,b,odstep,maska=None,zasieg=.02,ile=2,os_=(.02,0.)):
    # wciska część `c` pod powierzchnię `b` (normalne zawsze od osi tułowia)
    P=c['P']; T=b['T']; Q=np.r_[b['P'],b['P'][T].mean(1)]; f=np.cross(b['P'][T[:,1]]-b['P'][T[:,0]],b['P'][T[:,2]]-b['P'][T[:,0]]); N0=np.zeros_like(b['P']); [np.add.at(N0,T[:,k],f) for k in range(3)]; N=norm(np.r_[N0,f]); od=Q-np.array([os_[0],0,os_[1]]); od[:,1]=np.clip(Q[:,1]-1.36,0,.1)*1.2; N*=np.where((N*od).sum(1)<0,-1,1)[:,None]; t=cKDTree(Q)
    for _ in range(ile):
        d,i=t.query(P,k=3); w=1/(d+.002)**2; w/=w.sum(1,keepdims=True); q=(Q[i]*w[...,None]).sum(1); n=norm((N[i]*w[...,None]).sum(1)); h=((P-q)*n).sum(1); bok=np.linalg.norm(P-q-n*h[:,None],axis=1); r=np.maximum(0,h+odstep)*(h<.07)*st01(zasieg,zasieg*.4,bok); 
        if maska is not None: r=r*maska
        P-=n*r[:,None]
    return r.max()

def kolnierz_skory(g,ks,y0=1.487,poziomy=((1.468,.45),(1.445,1.),(1.415,1.))):
    # od równego cięcia szyi schodzi pierścień skóry pod koszulkę
    g=tnij(g,g['P'][:,1]-y0); w=spawaj(g['P']); T=g['T']; E=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]; k=np.sort(w[E],1); _,i,n=np.unique(k,axis=0,return_inverse=True,return_counts=True); B=E[(n[i.ravel()]==1)&(g['P'][E][:,:,1].max(1)<y0+.002)]; c=np.array([.03,0.]); rad=lambda P:(np.hypot(P[:,0]-c[0],P[:,2]-c[1]),np.arctan2(P[:,2]-c[1],P[:,0]-c[0]))
    u=np.unique(B); lok={v:j for j,v in enumerate(u)}; r0,kat=rad(g['P'][u]); wn=[u]; off=len(g['P']); dod={q:[] for q in POLA if q in g}
    for y,m in poziomy:
        S=ks['P'][abs(ks['P'][:,1]-min(y,1.45))<.012]; rs,ks_=rad(S); R=np.array([np.percentile(rs[abs(np.angle(np.exp(1j*(ks_-a))))<.3],55) if (abs(np.angle(np.exp(1j*(ks_-a))))<.3).any() else .08 for a in kat]); r=r0*(1-m)+np.minimum(R*.93-.003,r0*1.35)*m; q=g['P'][u].copy(); q[:,0]=c[0]+r*np.cos(kat); q[:,2]=c[1]+r*np.sin(kat); q[:,1]=y
        for f in dod: dod[f].append(q if f=='P' else g[f][u])
        wn.append(off+np.arange(len(u))); off+=len(u)
    for f in dod: g[f]=np.concatenate([g[f],*dod[f]])
    nt=[]; 
    for a,b in B:
        for d,e in zip(wn,wn[1:]): x,y=lok[a],lok[b]; nt+=[(d[y],d[x],e[x]),(d[y],e[x],e[y])]
    g['T']=np.r_[g['T'],np.array(nt)]; st=g['N'].copy(); normalne(g); n=off-len(u)*len(poziomy); g['N'][:n]=np.where((g['P'][:n,1]>y0+.012)[:,None],st[:n],g['N'][:n]); print('kołnierz skóry: krawędzi',len(B)); return g
