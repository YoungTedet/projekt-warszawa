# Krój: płaski obrys (z, y) → dwie warstwy siatki nadmuchane rozwiązaniem równania Poissona, szwy wspólne.
import numpy as np
from scipy.spatial import Delaunay, cKDTree
import scipy.sparse as sp, scipy.sparse.linalg as sl
def krzywa(P,n=40):  # gładka krzywa Catmulla–Roma przez punkty
    P=np.array(P,float); 
    if len(P)==2: return P
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]
    for i in range(1,len(Q)-2):
        t=np.linspace(0,1,n,endpoint=False)[:,None]; a,b,c,d=Q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+[P[-1:]])
def probki(P,h):  # równe odcinki długości ~h
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=max(1,round(L[-1]/h)); s=np.linspace(0,L[-1],n+1); return np.c_[np.interp(s,L,P[:,0]),np.interp(s,L,P[:,1])]
def wnetrze(poly,X):
    x,y=X.T; c=np.zeros(len(X),bool); a=poly; b=np.roll(poly,-1,0)
    for (x0,y0),(x1,y1) in zip(a,b):
        k=(y0>y)!=(y1>y); 
        if y1!=y0: c^=k&(x<(x1-x0)*(y-y0)/(y1-y0)+x0)
    return c
class Panel:
    # odcinki: lista (punkty, rodzaj, nazwa); rodzaj 'szew' albo 'otwor'; obieg zamknięty
    def __init__(s,odc,h,seed=1):
        P=[];R=[];N=[]
        for pts,rodz,naz in odc:
            q=probki(krzywa(pts),h); 
            for i,p in enumerate(q[:-1]): P.append(p); R.append(rodz if i else 'rog'); N.append(naz)
        s.n_brzeg=len(P); B=np.array(P); s.rodz=R; s.naz=N
        # róg należy do szwu, jeśli choć jeden z sąsiednich odcinków jest szwem
        for i in range(len(R)):
            if R[i]=='rog': a=R[i-1]; b=R[(i+1)%len(R)]; R[i]='szew' if 'szew' in(a,b) else 'otwor'
        lo,hi=B.min(0),B.max(0); rng=np.random.default_rng(seed); ys=np.arange(lo[1],hi[1],h*.866); G=np.vstack([np.c_[np.arange(lo[0]+(j%2)*h/2,hi[0],h),np.full(len(np.arange(lo[0]+(j%2)*h/2,hi[0],h)),y)] for j,y in enumerate(ys)]); G+=rng.uniform(-.13,.13,G.shape)*h
        G=G[wnetrze(B,G)]; G=G[cKDTree(B).query(G)[0]>.62*h]; s.P=np.vstack([B,G]); T=Delaunay(s.P).simplices; c=s.P[T].mean(1); T=T[wnetrze(B,c)]
        a,b,c=s.P[T].transpose(1,0,2); A=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); T=T[abs(A)>h*h*.02]; A=A[abs(A)>h*h*.02]; T[A<0]=T[A<0][:,::-1]; s.T=T; s.h=h
    def poisson(s):
        P,T=s.P,s.T; n=len(P); a,b,c=P[T].transpose(1,0,2); A=((b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]))/2; e=[c-b,a-c,b-a]; I=[];J=[];V=[]; M=np.zeros(n)
        for i in range(3):
            np.add.at(M,T[:,i],A/3)
            for j in range(3): I.append(T[:,i]); J.append(T[:,j]); V.append((e[i]*e[j]).sum(1)/(4*A))
        K=sp.csr_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),(n,n)); st=np.zeros(n,bool); st[:s.n_brzeg]=[r=='szew' for r in s.rodz]; w=~st; u=np.zeros(n); u[w]=sl.spsolve(K[w][:,w],M[w]); return np.maximum(u,0)
def zszyj(F,B,hF,hB,xc):
    # łączy przód i tył na wierzchołkach szwu (te same współrzędne)
    n=len(F.P); d,i=cKDTree(F.P[:F.n_brzeg]).query(B.P[:B.n_brzeg]); mapa=np.empty(len(B.P),int); k=n; wsp=[]
    for v in range(len(B.P)):
        if v<B.n_brzeg and B.rodz[v]=='szew' and d[v]<1e-6 and F.rodz[i[v]]=='szew': mapa[v]=i[v]
        else: mapa[v]=k; k+=1; wsp.append(v)
    zy=np.vstack([F.P,B.P[wsp]]); x=np.r_[hF,-hB[wsp]]+xc(zy[:,1],zy[:,0]); V=np.c_[x,zy[:,1],zy[:,0]]; T=np.vstack([F.T,mapa[B.T][:,::-1]]) # przód patrzy w +x
    # orientacja: normalna przodu ma mieć +x
    a,b,c=V[F.T].transpose(1,0,2); 
    if np.cross(b-a,c-a)[:,0].mean()<0: T=T[:,::-1]
    strona=np.r_[np.zeros(len(F.T),int),np.ones(len(B.T),int)]; return V,T,strona,mapa
