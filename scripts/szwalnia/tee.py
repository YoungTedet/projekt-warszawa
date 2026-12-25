import sys; sys.path.insert(0,'/tmp/bl')
from kroj import *; from symul import *
H=float(sys.argv[1]) if len(sys.argv)>1 else .016
def koszulka(dl_rek=.25,r_rek=.088,bok=.245,dol=.86,szyja=.088,przod=1.440,h=H):
    d=np.array([math.sin(KAT),-math.cos(KAT)]); n=np.array([math.cos(KAT),math.sin(KAT)]); S=np.array([.172,1.415]); A=np.array([.176,1.497]); E=S+d*dl_rek; g=E+n*r_rek; e=E-n*r_rek; U=np.array([bok-.004,1.245])
    def pol(sgn): 
        f=lambda P:[(sgn*p[0],p[1]) for p in P]; return f
    r=pol(1); l=pol(-1); N=(szyja,1.522); D=(bok+.008,dol)
    bark=[N,A,S+n*.072+d*.05,g]; pacha=[e,U+np.array([.018,-.004]),U+np.array([.001,-.045]),((bok+U[0])/2,(1.2+dol)/2),D]
    def obrys(y,dz): return [(r(bark),'szew','bark'),(r([g,e]),'otwor','rekaw'),(r(pacha),'szew','bok'),([(D[0],dol),(-D[0],dol)],'otwor','dol'),(l(pacha[::-1]),'szew','bok'),(l([e,g]),'otwor','rekaw'),(l(bark[::-1]),'szew','bark'),([(-szyja,1.522),(-szyja*.86,1.522-(1.522-y)*.62),(0,y),(szyja*.86,1.522-(1.522-y)*.62),(szyja,1.522)],'otwor','szyja')]
    F=Panel(obrys(przod,0),h); B=Panel(obrys(1.505,0),h,2)
    def wys(p): u=np.sqrt(2*p.poisson()); q=np.clip((abs(p.P[:,0])-.19)/.08,0,1)*np.clip((1.5-p.P[:,1])/.02,0,1); return u*(.60+.42*q)*1.0
    xc=lambda y,z:np.interp(y,[.8,1.0,1.2,1.35,1.45,1.53],[.012,.018,.018,.004,-.018,-.04])*np.clip((.30-abs(z))/.12,0,1)
    return F,B,zszyj(F,B,wys(F),wys(B),xc)
if __name__=='__main__':
    F,B,(V,T,st,mp)=koszulka(); print(len(V),len(T)); scena(); P,FB,BB,W=cialo_pelne(0,8); siatka('c',obroc(P,ramie(BB,W),.172,1.415,KAT),FB,(.7,.45,.35)); siatka('t',V,T,(.35,.5,.7)); render('/tmp/shots/b1.jpg',spp=8)
    ns=np.array(F.naz+[''] * (len(F.P)-F.n_brzeg)); kol=[i for i in range(F.n_brzeg) if F.naz[i]=='szyja']+[mp[i] for i in range(B.n_brzeg) if B.naz[i]=='szyja']; dkol=cKDTree(V[kol]).query(V)[0]; k=np.where(dkol<.022)[0]; gr={'sciag':(k,np.ones(len(k))),'sztywne':(k,np.ones(len(k))*.5)}
    R=symuluj(V,T,0,8,{},grupy=gr); np.savez('/tmp/bl/tee_wynik.npz',V=V,R=R,T=T,st=st); render('/tmp/shots/b2.jpg',spp=8)
