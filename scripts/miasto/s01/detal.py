# Szczegół z bliska dla gracza S01: pory, cień zarostu i usta na skórze, cienkie pasma we włosach, kabel słuchawek i pasek z klamrą liczone wprost z powierzchni ubrania.
from zloz import *
from scipy.ndimage import gaussian_filter as roz, map_coordinates
LOS=np.random.default_rng(7)
def szum(ks,s): a=roz(LOS.standard_normal(ks),s,mode='wrap'); return a/a.std()
def wyspy(c):
    # numer płata obrazu dla każdego trójkąta
    T=c['T']; n=len(c['P']); g=np.unique(np.c_[np.round(c['U']*4096),np.round(c['P']*4000)],axis=0,return_inverse=True)[1].ravel(); E=g[np.r_[T[:,[0,1]],T[:,[1,2]]]]; _,k=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(g.max()+1,)*2),directed=False); return k[g[T[:,0]]]
def mapa(U,A,T,n=512):
    # wartości wierzchołków rozpisane na piksele obrazu (nan poza siatką)
    o=np.full((n,n,A.shape[1]),np.nan)
    for t in T:
        q=U[t]*n-.5; a=np.maximum(np.floor(q.min(0)).astype(int),0); b=np.minimum(np.ceil(q.max(0)).astype(int)+1,n); 
        if (b<=a).any(): continue
        x,y=np.meshgrid(np.arange(a[0],b[0]),np.arange(a[1],b[1])); d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
        if abs(d)<1e-9: continue
        w1=((x-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(y-q[0,1]))/d; w2=((q[1,0]-q[0,0])*(y-q[0,1])-(x-q[0,0])*(q[1,1]-q[0,1]))/d; m=(w1>-.02)&(w2>-.02)&(w1+w2<1.02); o[y[m],x[m]]=((1-w1-w2)[...,None]*A[t[0]]+w1[...,None]*A[t[1]]+w2[...,None]*A[t[2]])[m]
    return o
def skora(im,X,N,usta,drobno=1.):
    # im: 512×512×3, X: położenie, N: normalna każdego piksela; usta: środek ust (y)
    ok=~np.isnan(X[...,0]); X=np.nan_to_num(X,nan=-9); N=np.nan_to_num(N); y,z=X[...,1]-usta,abs(X[...,2]); ks=im.shape[:2]
    policzek=np.exp(-((y-.034)/.022)**2-((z-.04)/.022)**2)*(X[...,0]>.09); nos=np.exp(-((y-.036)/.016)**2-(z/.016)**2)*(X[...,0]>.13); czolo=st01(.075,.10,y)*(X[...,0]>.09)
    r=im[...,0:1]; wargi=np.clip(((im[...,0]-im[...,1])/np.maximum(im[...,0],1)-.30)/.10,0,1)*(np.hypot(y/.8,z)<.032)*(X[...,0]>.11); wargi=roz(wargi,1.5)
    p=szum(ks,.75)-.8*szum(ks,1.9); p=np.clip(-p-.55,0,2.2); sila=(.022+.022*nos+.016*policzek+.010*czolo)*drobno; w=szum(ks,1.1); w=(w-np.roll(w,(1,1),(0,1)))*.012*drobno
    m=1-p*sila*(1-wargi)+w; m*=1+.022*szum(ks,9)*.6; out=im*m[...,None]
    rum=.07*policzek+.055*nos+.02*szum(ks,16)*(1-czolo); out*=np.stack([1+rum*.25,1-rum*.75,1-rum*.6],-1)
    # zarost: żuchwa, broda i nad górną wargą; delikatny chłodny cień i pojedyncze kropki
    gorna=.0+np.clip((z-.030)*1.15,0,.06); b=st01(gorna+.006,gorna-.008,y)*st01(-.095,-.05,y)*st01(.0,.05,X[...,0]); b=np.maximum(b,st01(.022,.016,y)*st01(.036,.028,z)*st01(-.002,.004,y)*(X[...,0]>.12)); b*=(1-np.clip(wargi*1.6,0,1))*(1+.2*szum(ks,7)).clip(.5,1.4)
    kr=roz((LOS.random(ks)<.16)*1.,.62); kr=np.clip(kr/kr.max()*1.7,0,1); out*=1-(b*.050)[...,None]*[1.2,.95,.75]; out*=1-(b*kr*.13*drobno)[...,None]
    # wargi: pełniejsza barwa, pionowe bruzdki i wilgotny połysk na dolnej
    out*=1-wargi[...,None]*np.array([.02,.13,.10]); bruzdy=szum(ks,1.)*.04; polysk=np.exp(-((y+.0085)/.0032)**2-(z/.015)**2)+.45*np.exp(-((y-.0075)/.002)**2-(z/.012)**2); out=out*(1+wargi*bruzdy)[...,None]+(wargi*polysk*(34+10*szum(ks,1.4)))[...,None]*[1,.92,.9]
    return np.where(ok[...,None],out,im)
def pasma(im,dl=16,ile=.42):
    # drobny szum rozciągnięty wzdłuż kierunku włosów (całka po linii prądu), więc gruba kępka dzieli się na cienkie włosy
    a=im[...,3]/255; l=im[...,:3].mean(2)*a+a*60; gy,gx=np.gradient(roz(l,1.1)); J=[roz(q,4.) for q in(gx*gx,gx*gy,gy*gy)]; kat=.5*np.arctan2(2*J[1],J[0]-J[2])+np.pi/2; vx,vy=np.cos(kat),np.sin(kat); H,W=l.shape; Y,X=np.mgrid[:H,:W].astype(float)
    def lic(s):
        sz=szum((H,W),s); S=sz.copy()
        for zn in(1,-1):
            x,y=X.copy(),Y.copy(); px,py=vx*zn,vy*zn
            for _ in range(dl):
                x+=px; y+=py; i=np.clip(np.round(y),0,H-1).astype(int); j=np.clip(np.round(x),0,W-1).astype(int); qx,qy=vx[i,j],vy[i,j]; k=np.sign(qx*px+qy*py); k[k==0]=1; px,py=qx*k,qy*k; S+=sz[i,j]
        return S/S.std()
    f,g=lic(.6),lic(1.5); o=im.copy(); jas=np.exp(ile*(.62*f+.5*g)-.12); o[...,:3]*=jas[...,None]; ciep=.05*g; o[...,:3]*=np.stack([1+ciep,np.ones_like(g),1-ciep],-1)
    w=np.clip((.985-roz(a,3))*3.2,0,1); o[...,3]=255*np.clip(a+w*(.24*f+.10*g-.05)*(a>.04),0,1); return o
def rura(pkt,r,b=6):
    # rurka wzdłuż łamanej; zwraca P,N,T
    d=np.gradient(pkt,axis=0); d=norm(d); u=norm(np.cross(d,[1,0,0])+1e-9); v=np.cross(d,u); k=np.arange(b)/b*2*np.pi; n=(u[:,None]*np.cos(k)[None,:,None]+v[:,None]*np.sin(k)[None,:,None]); P=(pkt[:,None]+n*r).reshape(-1,3); T=[]
    for i in range(len(pkt)-1):
        for j in range(b): a,c=i*b+j,i*b+(j+1)%b; T+=[(a,c,a+b),(c,c+b,a+b)]
    T=np.array(T); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); 
    if (f*n.reshape(-1,3)[T[:,0]]).sum()<0: T=T[:,::-1]
    return P,n.reshape(-1,3),T
def kol(b): return (np.sqrt((np.array(b)/255)**2.2)*255).round()
def czesc(P,N,T,G,barwa,meta=(0,0,0,0)):
    c=dict(P=P,N=N,T=T,U=np.zeros((len(P),2)),S=np.zeros((len(P),4),np.int8),M=np.tile(np.array(meta,np.uint8),(len(P),1)),K=np.tile(np.r_[kol(barwa),0].astype(np.uint8),(len(P),1))); ustaw(c,G); return c
def razem(L): o=np.cumsum([0]+[len(c['P']) for c in L]); return {**{k:np.concatenate([c[k] for c in L]) for k in POLA},'T':np.concatenate([c['T']+a for c,a in zip(L,o)])}
def krzywa(p,n):
    p=np.array(p,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; from scipy.interpolate import PchipInterpolator as I; return I(t,p)(np.linspace(0,t[-1],n))
def punkty(czesci,nazwy):
    # gęsta chmura punktów powierzchni z wagami kości
    Q,G=[],[]
    for n,c in czesci:
        if n not in nazwy: continue
        g=np.zeros((len(c['P']),16)); [np.add.at(g,(np.arange(len(g)),c['B'][:,j]),c['W'][:,j]) for j in range(4)]; T=c['T']
        for w in((1,0,0),(.5,.5,0),(0,.5,.5),(.5,0,.5),(1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6)): Q.append(sum(k*c['P'][T[:,i]] for i,k in enumerate(w))); G.append(sum(k*g[T[:,i]] for i,k in enumerate(w)))
    return np.concatenate(Q),np.concatenate(G)
def kabel(czesci,ucho):
    # od uszu po klapach kurtki na koszulkę, złączenie na mostku, dalej jeden przewód znika pod prawą połą
    Q,G=punkty(czesci,('koszulka','kurtka')); m=Q[:,0]>.0; Q,G=Q[m],G[m]; Qk,Gk=punkty(czesci,('koszulka',)); Gk=Gk[Qk[:,0]>0]; Qk=Qk[Qk[:,0]>0]; t=cKDTree(Q[:,1:]); tk=cKDTree(Qk[:,1:]); t3=cKDTree(Q); r=.0015
    def poloz(yz,drzewo,q,n):
        yz=krzywa(yz,n); x=np.array([q[i,0].max() if len(i) else np.nan for i in drzewo.query_ball_point(yz,.006)]); x=np.interp(np.arange(n),np.flatnonzero(~np.isnan(x)),x[~np.isnan(x)]); g=x.copy()
        for _ in range(30): g=np.maximum(np.convolve(np.pad(g,3,'edge'),np.ones(7)/7,'valid'),x) # przewód nie wpada w szczelinę przy brzegu kurtki
        return np.c_[g+r+.0028,yz]
    def wygl(A,o,b=6,ile=6):
        A=A.reshape(-1,b,16).mean(1)
        for _ in range(ile): A=(np.r_[A[:1],A[:-1]]+2*A+np.r_[A[1:],A[-1:]])/4
        return np.repeat(A,b,0)
    L=[]
    for s in(1,-1):
        d=poloz([(1.462,s*.066),(1.42,s*.050),(1.37,s*.030),(1.32,s*.012),(1.285,0)],t,Q,30); u=ucho[s]; szyja=krzywa([u,[u[0]+.012,u[1]-.03,u[2]*.98],[(u[0]+d[0,0])/2+.01,1.52,s*.080],d[0]],12)[:-1]; P=np.r_[szyja,d]; o,n,T=rura(P,r); _,i=t3.query(o,k=4); gl=np.zeros(16); gl[3]=1; w=st01(1.56,1.47,o[:,1])[:,None]; L.append(czesc(o,n,T,wygl(G[i].mean(1)*w+gl*(1-w),o),(232,232,228)))
        # pchełka w uchu
        k=np.linspace(0,np.pi,6); f=np.arange(8)/8*2*np.pi; B=np.array([[np.sin(a)*np.cos(b_),np.cos(a),np.sin(a)*np.sin(b_)] for a in k for b_ in f]); T=np.array([q for a in range(5) for b_ in range(8) for q in((a*8+b_,a*8+(b_+1)%8,a*8+8+b_),(a*8+(b_+1)%8,a*8+8+(b_+1)%8,a*8+8+b_))]); fT=np.cross(B[T[:,1]]-B[T[:,0]],B[T[:,2]]-B[T[:,0]]); T=T if (fT*B[T].mean(1)).sum()>0 else T[:,::-1]; L.append(czesc(B*[.0062,.0075,.0055]+u,B,T,np.tile(gl,(len(B),1)),(228,228,224)))
    d=poloz([(1.285,0),(1.24,.004),(1.18,.012),(1.13,.034),(1.10,.075)],tk,Qk,18); o,n,T=rura(d,r); _,i=cKDTree(Qk).query(o,k=6); L.append(czesc(o,n,T,wygl(Gk[i].mean(1),o),(232,232,228)))
    return razem(L)
def pas(czesci,y,h=.034):
    # pasek: równa obręcz 4 mm nad dżinsami i stalowa klamra z bolcem
    Q,G=punkty(czesci,('jeansy',)); m=abs(Q[:,1]-y)<h*.6; Q,G=Q[m],G[m]; o=np.array([Q[:,0].min()+Q[:,0].max(),0])/2; t3=cKDTree(Q); n=96; kat=np.arange(n)/n*2*np.pi; kq,rq=np.arctan2(Q[:,2],Q[:,0]-o[0]),np.hypot(Q[:,0]-o[0],Q[:,2]); R=np.array([np.percentile(rq[abs(np.angle(np.exp(1j*(kq-a))))<.07],97) for a in kat]); 
    for _ in range(3): R=(np.roll(R,1)+2*R+np.roll(R,-1))/4
    prof=[(-.001,-h/2),(.0045,-h/2),(.0055,-h/2+.003),(.0055,h/2-.003),(.0045,h/2),(-.001,h/2)]; P=np.array([[o[0]+(R[i]+d)*np.cos(a),y+v,(R[i]+d)*np.sin(a)] for i,a in enumerate(kat) for d,v in prof]); N=norm(np.array([[np.cos(a)*c,s,np.sin(a)*c] for a in kat for c,s in((0,-1),(.5,-.8),(1,-.2),(1,.2),(.5,.8),(0,1))])); T=[]
    for i in range(n):
        for j in range(5): a,b=i*6+j,((i+1)%n)*6+j; T+=[(a,a+1,b),(a+1,b+1,b)]
    T=np.array(T); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); T=T[:,::-1] if (f*N[T[:,0]]).sum()<0 else T; g=G[t3.query(P,k=6)[1]].mean(1); L=[czesc(P,N,T,g,(104,67,45))]; brz=np.array([k%6 in(0,1,4,5) for k in range(len(P))]); L[0]['K'][brz,:3]=kol([70,45,31])
    x0=o[0]+R[0]+.0078; w,H,q=.023,.0215,.006
    def na_pasie(p): a=np.arctan2(p[:,2],R[0]); return np.c_[o[0]+(np.interp(np.mod(a,2*np.pi),np.r_[kat,2*np.pi],np.r_[R,R[0]])+p[:,0])*np.cos(a),p[:,1]+y,(np.interp(np.mod(a,2*np.pi),np.r_[kat,2*np.pi],np.r_[R,R[0]])+p[:,0])*np.sin(a)]
    ram=np.array([[.0078,sy*(H-q)+q*np.sin(a),sz*(w-q)+q*np.cos(a)] for c,(sy,sz) in enumerate(((1,1),(1,-1),(-1,-1),(-1,1))) for a in c*np.pi/2+np.linspace(0,np.pi/2,5)]); ram=np.r_[ram,ram[:1]]; Pr,Nr,Tr=rura(na_pasie(ram),.0024,6); L.append(czesc(Pr,Nr,Tr,G[t3.query(Pr,k=6)[1]].mean(1),(178,176,170))); 
    bol=np.array([[.0078,0,-w+.001],[.0088,0,-.006],[.0098,0,.010],[.0092,0,w+.001]]); Pr,Nr,Tr=rura(na_pasie(bol),.0019,6); L.append(czesc(Pr,Nr,Tr,G[t3.query(Pr,k=6)[1]].mean(1),(168,166,160))); return razem(L)

def kody_palcow(c,kat=.42):
    # Kod palca (palce.js) policzony wprost dla każdego wierzchołka gęstej dłoni; średnia kodów dwóch palców dawała trzeci palec i strzępy przy zgięciu. Liczby jak w dlonie() z scripts/miasto/osoba.mjs, ale w dłoni z wypalonym już luzem.
    PAL=np.array([[-.29,-.042,1.066,-.262,-.057,1.056,25,16,30],[-.29,-.014,1.071,-.228,-.039,1.044,10,14,30],[-.29,.005,1.064,-.22,-.008,1.027,1,9,27],[-.29,.032,1.049,-.232,.029,1.012,-4,4,23],[-.352,.03,1.032,-.307,.054,.993,-9,-24,0]]); C,S=np.cos(kat),np.sin(kat); sY,sZ=1.415,.172; DT=(C-np.cos(.733))*sY+(np.sin(.733)-S)*sZ; DW=(np.sin(.733)-S)*sY+(np.cos(.733)-C)*sZ
    P=c['P']; q=abs(P[:,2]); V=np.c_[-C*P[:,1]+S*q+DT,P[:,0],S*P[:,1]+C*q+DW]; r=np.pi/180
    def obr(v,b,z): t=v[0]*np.cos(z*r)+v[2]*np.sin(z*r); return np.array([t*np.cos(b*r)-v[1]*np.sin(b*r),v[1]*np.cos(b*r)+t*np.sin(b*r),v[2]*np.cos(z*r)-v[0]*np.sin(z*r)])
    D=[];K=[]
    for nr,f in enumerate(PAL):
        e=f[3:6]-f[:3]; m=obr(e*.45,f[6],f[7])+f[:3]; k=m+obr(obr(e*.55,0,f[8]),f[6],f[7]); L=np.linalg.norm(e)
        def odc(a,b): d=b-a; l=np.linalg.norm(d); h=(V-a)@d/l; return h,np.linalg.norm(V-a-np.clip(h,0,l)[:,None]*d/l,axis=1)
        h1,d1=odc(f[:3],m); h2,d2=odc(m,k); D.append(np.minimum(d1,d2)); k1=np.where(d2<d1,1.,st01(-.009,.009,h1)); k2=st01(-.007,.007,np.where((h1>0),h2,-9)); K.append(nr*25+1+np.round((k1+np.minimum(k2,k1))*12)*1.*(k1>0)-(k1<=0)*(nr*25+1))
    D=np.array(D); K=np.array(K); i=D.argmin(0); w=np.arange(len(V)); o=np.where(D[i,w]<.03,K[i,w],0); c['S'][:,3]=o; print('kody palców',[int(((o>j*25)&(o<=j*25+25)).sum()) for j in range(5)])
