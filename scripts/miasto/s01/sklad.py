from zloz import *
import time; t0=time.time()
from scipy.ndimage import gaussian_filter as roz
def barwa(im,cel,kontrast,szew=.45):
    # sprana tkanina: jasność wzoru zostaje, odcień z `cel`, nitki szwów zachowują część własnej barwy
    c=im[...,:3]; l=c.mean(2,keepdims=True); m=np.median(l); ch=c-l; ch=ch-np.median(ch.reshape(-1,3),0); mocno=np.clip(np.abs(ch).max(2,keepdims=True)/40-.3,0,1); im[...,:3]=np.clip(np.array(cel)*(np.maximum(l,4)/m)**kontrast+ch*mocno*szew,0,255); return im
def strzep(im,sila=2.4):
    # drobne końce loków: krycie idzie za pojedynczymi włosami zamiast za rozmytą plamą
    a=im[...,3]/255; l=im[...,:3].mean(2); d=(l-roz(l,2.2))/(l.std()+1); g=a-roz(a,3); w=np.clip((.97-roz(a,2))*3,0,1); im[...,3]=255*np.clip(a+w*(sila*g+.30*d-.05),0,1); return im
rodz=O['meta'][:,3]; SK=(OW==431)|(OW==432)
# oko (warstwa 430): nasza siatka i obraz, bo mruganie i wzrok zależą od ich układu
def stary_obraz(nr):
    n={430:'7dab9c9e91bf-oko',432:'4b32f437f2a9-cialo',433:'7594148b1fc4-zwykly'}[nr]; return np.frombuffer(open(f'g/tmp/obrazy/{n}.rgba','rb').read(),np.uint8).reshape(512,512,4).astype(np.float32)
def stara_czesc(nazwa,maska,im,**z):
    c=stare(maska); c['U0']=c['U']; obr.append((nazwa,im.astype(np.uint8))); nr=430+len(obr)-1; c['M']=c['M'].copy(); c['M'][:,0]=nr&255; c['M'][:,1]=(nr>>8)<<1|(c['M'][:,1]&1); c.update(z); czesci.append((nazwa,c)); print(nazwa,'tr',len(c['T'])); return c
oko=stara_czesc('oko',OW==430,stary_obraz(430))
d=np.load('cialo.npz'); e=(d['0_P'].min(0)+d['0_P'].max(0))/2; SKALA=1.338; E0=d['0_P']
_a,_b=[(lambda q:(q.min(0)+q.max(0))/2)(E0[(E0[:,2]-e[2])*s>0]) for s in (1,-1)]; YAW=np.arctan2(_a[0]-_b[0],_a[2]-_b[2]); print('głowa skręcona o',round(np.degrees(YAW),1),'przechył',round(np.degrees(np.arctan2(_a[1]-_b[1],_a[2]-_b[2])),1))
def nowe(P,dol=False):
    q=(P-e)*SKALA; k=YAW*(st01(1.44,1.50,q[:,1]+1.612) if dol else 1); os=np.array([-.075,0]) ; h0=-.075*np.cos(YAW),.075*np.sin(YAW)*0
    c,s=np.cos(YAW),np.sin(YAW); ox=np.array([-.09*c,.09*s]) # oś szyi w układzie skręconej głowy
    x,z=q[:,0]-ox[0],q[:,2]-ox[1]; ck,sk_=np.cos(k),np.sin(k); return np.c_[x*ck-z*sk_-.09+.1455,q[:,1]+1.612,x*sk_+z*ck]
for s in (1,-1):
    q=nowe(E0[(E0[:,2]-e[2])*s>0]); c1=(q.min(0)+q.max(0))/2; r1=(q.max(0)-q.min(0))[1]/2; m=oko['P'][:,2]*s>0; A=oko['P'][m]; c0=(A.min(0)+A.max(0))/2; r0=(A.max(0)-A.min(0))[1]/2; oko['P'][m]=(A-c0)*(r1/r0)+c1; print('oko',s,c0.round(4),c1.round(4),'promień',r0.round(4),r1.round(4))
# głowa i szyja
im=png('cialo-3-Image_2'); im=relief(im,png('cialo-3-Image_3'),.25); sr=im[...,:3]; l=sr.mean(2,keepdims=True); im[...,:3]=np.clip((sr*.52+l*.48)*[1.05,.955,.915],0,255) # jaśniejsza, mniej czerwona skóra jak u dotychczasowego gracza
g=wez('cialo',[3]); g['P']=nowe(g['P'],True); g['N']=g['N']@np.array([[np.cos(YAW),0,np.sin(YAW)],[0,1,0],[-np.sin(YAW),0,np.cos(YAW)]]); g=zbij({**g,'T':g['T'][((g['P'][g['T']][:,:,1].min(1)>1.385)&(abs(g['P'][g['T']][:,:,2]).max(1)<.115))]})
wagi(g,SK&(O['pos'][:,1]>1.40)&(abs(O['pos'][:,2])<.16),ile=3,strony=False)
tw=O['pos'][:,1]>1.46; tw&=SK; t=cKDTree(O['pos'][tw]*[.6,1,1]); dd,ii=t.query(g['P']*[.6,1,1],k=6); w=1/(dd+.0015)**2; w/=w.sum(1,keepdims=True); S=(O['usta'][tw][ii]*w[...,None]).sum(1); S[:,3]=0; S=gladko(g,S,2); g['S']=np.clip(S.round(),-127,127).astype(np.int8)
GL=(g,im)
G0=g; m=abs(g['P'][:,1]-1.612)<.03; print('szerokość głowy',g['P'][m][:,2].min().round(3),g['P'][m][:,2].max().round(3),'nos',g['P'][np.argmax(g['P'][:,0])].round(3))
# dłonie: pełna siatka MakeHuman, raz zagęszczona i wygładzona
h=stara_czesc('dlonie',SK&(O['bone'][:,0]>=6)&(O['bone'][:,0]<=9)&(O['pos'][:,1]<1.08),stary_obraz(432)); h.update(zagesc(h,2)); czesci[-1]=('dlonie',h); h['K']=h['K'].copy(); h['K'][:,:3]=(np.sqrt(np.clip(np.array([.93,.93,1.02]),0,1))*255).round(); print('dłonie',len(h['T']))
# koszulka
k=stara_czesc('koszulka',OW==433,stary_obraz(433))
k0=tnij(k,.185-abs(k['P'][:,2])); z=st01(.09,.18,abs(k0['P'][:,2])); k0['P'][:,0]-=.012*z; k0['P'][:,1]-=.012*z; k0['P'][:,2]*=1-.05*z; a_=st01(1.40,1.47,k0['P'][:,1]); k0['P'][:,0]+=.016*st01(1.34,1.45,k0['P'][:,1]); k0['P'][:,2]*=1-.16*a_; k0['P'][:,0]-=(k0['P'][:,0]-.03)*.10*a_; k0=zagesc(k0,1); czesci[-1]=('koszulka',k0); print('koszulka',len(k0['T']))
g,im=GL; g=kolnierz_skory(g,k0); w_=st01(1.555,1.50,g['P'][:,1])[:,None]; g['N']=norm(g['N']*(1-w_)+norm(gladko(g,g['N'],14))*w_); dodaj('glowa',g,im,2)
# włosy: ciemny brąz
W=wez('wlosy',[0]); W['U'][:,1]-=0; f=W['U'][W['T']][:,:,1].mean(1); print('włosy v',W['U'].min(0).round(2),W['U'].max(0).round(2))
for a in (-1,1):
    pass
W['U'][:,1]=W['U'][:,1]-np.floor(W['U'][:,1].min()) if W['U'][:,1].min()<0 else W['U'][:,1]
im=png('wlosy-0-Image_0'); l=im[...,:3].mean(2,keepdims=True)/255; pusty=im[...,3:]<8; sred=l[~pusty[...,0]].mean(); im[...,:3]=np.where(pusty,sred,l)**1.15*np.array([72,58,49])*1.95
im=strzep(im); ctr=[O['pos'][OW==435][:,0].mean(),1.772,0]; pl=lambda P,b:(P-[b[0],b[1],0])*1.02+[ctr[0]+.004,1.765,0]; bz=(W['P'][:,0].mean(),W['P'][:,1].max()); W['P']=pl(W['P'],bz)
R=np.zeros((len(W['P']),16)); R[:,3]=1; ustaw(W,R)
# światło w głębi loków: im bliżej czaszki, tym ciemniej
cz=np.array([.075,1.625,0]); r=np.linalg.norm((W['P']-cz)/[1.05,1.05,.95],axis=1); W['N']=norm(W['N']*.35+norm(W['P']-cz)*.65); cien=.45+.55*st01(.085,.15,r)
im2=im; W2=W; C=np.array(cien)[:,None]*np.ones(3)
T=W['T'].copy(); U=W['U']; print('włosy uv po',U.min(0).round(2),U.max(0).round(2)); fl=np.floor(U[T].mean(1)); 
if fl.any():
    # trójkąty z sąsiedniego kafla dostają własne wierzchołki przesunięte o całe jednostki
    P0=[];kw=[]; W={k:v for k,v in W.items()}; key=np.c_[T.ravel(),np.repeat(fl,3,0)].astype(int); u,i=np.unique(key,axis=0,return_inverse=True); 
    for q in POLA:
        if q in W: W[q]=W[q][u[:,0]]
    W['U']=W['U']-u[:,1:]; C=C[u[:,0]]; W['T']=i.reshape(-1,3)
dodaj('wlosy',W,im,3,alfa=1,kolw=C,pola=[[.39,.02,.56,.44],[.02,.36,.38,.62],[.48,.54,.46,.41]])
cp=wez('wlosy',[1]); cp['P']=pl(cp['P'],bz); R=np.zeros((len(cp['P']),16)); R[:,3]=1; ustaw(cp,R); ic=png('wlosy-1-Image_3'); ic[...,:3]=ic[...,:3].mean(2,keepdims=True)/255*np.array([60,49,42])*1.4; dodaj('czepek',cp,ic,3,alfa=1)
# kurtka: opuszczone rękawy, rozpięty przód
K=wez('kurtka',[0,1,2,3]); sk=.62/(7.106-4.137); K['P']=(K['P']-[0,7.106,0])*sk+[.03,1.535,0]; P=K['P']; z=abs(P[:,2]); s=np.sign(P[:,2]); a=.55*st01(.13,.27,z); y=P[:,1]-1.415; zz=z-.172; P[:,1]=1.415+y*np.cos(a)-zz*np.sin(a); P[:,2]=s*(.172+y*np.sin(a)+zz*np.cos(a)); n=K['N']; ny,nz=n[:,1].copy(),n[:,2]*s; n[:,1]=ny*np.cos(a)-nz*np.sin(a); n[:,2]=s*(ny*np.sin(a)+nz*np.cos(a))
z=abs(P[:,2]); lz=-(P[:,1]-1.415)*np.cos(.42)+(z-.172)*np.sin(.42); wz_=(P[:,1]-1.415)*np.sin(.42)+(z-.172)*np.cos(.42); r_=st01(.15,.24,z)*st01(.02,.12,lz)
os_x=np.interp(lz,[.1,.2,.3,.4,.5],[.012,-.003,-.004,.028,.054]); cel=np.interp(lz,[.1,.2,.3,.4,.5],[.014,.004,-.003,-.003,.002]); dx=(cel-os_x)*r_; dw=np.interp(lz,[.1,.2,.3,.4,.5],[.012,.03,.045,.052,.06])*r_; dl=.075*st01(.15,.5,lz)*r_
P[:,0]+=dx+.018*(1-r_); P[:,1]+=dw*np.sin(.42)-dl*np.cos(.42); P[:,2]+=s*(dw*np.cos(.42)+dl*np.sin(.42)); P[:,2]*=1+.10*(1-r_); P[:,0]-=.045*(1-r_)*st01(1.22,1.0,P[:,1])*st01(.03,-.06,P[:,0])
P[:,0]+=.026*(1-r_)*st01(1.30,1.41,P[:,1])*st01(-.01,.04,P[:,0]); szer=lambda y:.034+.05*st01(1.45,.92,y); przod=P[:,0]>.03; f=np.where(przod,abs(P[:,2])-szer(P[:,1]),1.); n0=len(K['T']); K=tnij(K,f); print('kurtka',n0,'→',len(K['T']))
wagi(K,OW==439,ile=6); im=relief(png('kurtka-3-Image_0'),png('kurtka-3-Image_2'),.5); im=barwa(im,[139,127,115],.62,.3); jas=np.zeros(im.shape[:2],bool); jas[:104,270:530]=True; im[jas,:3]=[98,80,62]; # metalowe guziki: ciemna miedź
dodaj('kurtka',K,im,0)
# dżinsy: naszywki i metka zamalowane, nogawki bliżej stóp
im=png('jeansy-1-Image_0'); im=relief(im,png('jeansy-1-Image_2'),.45); q=im.copy(); wz=q[140:560,70:200,:3].copy()
def lata(x0,y0,x1,y1): 
    h,w=y1-y0,x1-x0; r=np.tile(wz,(h//420+1,w//130+1,1))[:h,:w]; im[y0:y1,x0:x1,:3]=r
lata(848,762,1024,1024)  # metka i skórzana łata: gładki dżins
lata(655,830,870,884); yy,xx=np.mgrid[:1024,:1024]; r_g=np.hypot(xx-80,yy-812); pier=(r_g>13)&(r_g<34); im[pier,:3]=im[pier,:3].mean(0)
lata(778,838,866,906)  # pomarańczowy znaczek
J=wez('jeansy',[0,1,2]); J['P']=(J['P']-[J['P'][:,0].mean(),J['P'][:,1].min(),0])*.93+[.01,.022,0]; P=J['P']; t=st01(.80,.10,P[:,1]); P[:,2]-=np.sign(P[:,2])*t*.036*np.minimum(1,abs(P[:,2])/.05); b_=np.where(P[:,1]<.595,st01(.12,.595,P[:,1]),1-st01(.595,.97,P[:,1])); dy=.15*b_*np.exp(-(P[:,2]/.075)**2); P[:,1]+=dy; NOGA=(P[:,1]<.742)&(P[:,1]-dy<.60); P[NOGA,2]=np.sign(P[NOGA,2]+1e-9)*np.maximum(abs(P[NOGA,2]),.006); wagi(J,(OW==440),ile=0,k=4)
G_=np.zeros((len(P),16)); [np.add.at(G_,(np.arange(len(P)),J['B'][:,j]),J['W'][:,j]) for j in range(4)]; Lw,Pr=P[:,2]<0,P[:,2]>=0; m_=st01(.80,.70,P[:,1]); 
for bok,zle,dob in ((Pr,(10,12,14),(11,13,15)),(Lw,(11,13,15),(10,12,14))):
    for z_,d_ in zip(zle,dob): q_=G_[bok,z_]*m_[bok]; G_[bok,z_]-=q_; G_[bok,d_]+=q_
P0_=P.copy(); P[:,2]+=np.where(NOGA,np.sign(P[:,2])*.5,0); G_=gladko(J,G_,8); P[:]=P0_; ustaw(J,G_); normalne(J); print('nogawki mieszane',int(((G_[:,[10,12,14]].sum(1)>.15)&(G_[:,[11,13,15]].sum(1)>.15)&(P[:,1]<.68)).sum())); im=barwa(im,[123,105,86],.85); dodaj('jeansy',J,im,1)
# buty
im=relief(png('buty-0-Image_0'),png('buty-0-Image_1'),.25); im[520:565,490:560,:3]=im[575:620,490:560,:3]; im[830:870,190:250,:3]=[38,38,42]
B=wez('buty',[0]); b0=B['P']; B['P']=(b0-[b0[:,0].min(),b0[:,1].min(),(b0[:,2].min()+b0[:,2].max())/2])*1.06+[-.072,.0,0]; print('but',B['P'].min(0).round(3),B['P'].max(0).round(3))
for s in (1,-1):
    c={k:v.copy() for k,v in B.items()}; c['P'][:,2]=c['P'][:,2]*s+s*.1; c['N'][:,2]*=s
    if s<0: c['T']=c['T'][:,::-1]
    wagi(c,(rodz==4)&(O['pos'][:,2]*s>0),ile=4,strony=False); czesci.append((f'but{s}',c)); c['_im']=im
bu=[c for n,c in czesci if n.startswith('but')]; czesci[:]=[q for q in czesci if not q[0].startswith('but')]; n=len(bu[0]['P']); X={k:np.concatenate([bu[0][k],bu[1][k]]) for k in ('P','U','N','B','W')}; X['T']=np.concatenate([bu[0]['T'],bu[1]['T']+n]); dodaj('buty',X,im,4)
# warstwy jedna pod drugą
cz=lambda n:(lambda L:dict(P=np.concatenate([c['P'] for c in L]),T=np.concatenate([c['T']+o for c,o in zip(L,np.cumsum([0]+[len(c['P']) for c in L]))])))([c for m,c in czesci if m==n])
ku,je,ks=cz('kurtka'),cz('jeansy'),cz('koszulka')
for n,c in czesci:
    if n=='koszulka': print('koszulka pod kurtkę',pod(c,ku,.006,maska=(c['P'][:,1]<1.40)).round(3)); print('koszulka pod dżinsy',pod(c,je,.005,maska=(c['P'][:,1]<1.045)).round(3)); normalne(c)
ks=cz('koszulka')
for n,c in czesci:
    if n=='jeansy': pod(c,ku,.006,maska=(c['P'][:,1]>.90)*(c['P'][:,0]<.06))
# pasek z klamrą z dawnego gracza, 4 mm na dżinsach, pod kurtką
pm=(OW==0)&(rodz==0)&(O['pos'][:,1]>.95)&(O['pos'][:,1]<1.01)&(abs(O['pos'][:,2])<.2); pa=stare(pm); P=pa['P']; je=cz('jeansy'); JP=np.r_[je['P'],je['P'][je['T']].mean(1)]; gora=je['P'][:,1].max(); print('pasek',len(P),P.min(0).round(3),P.max(0).round(3),'góra dżinsów',gora.round(3))
P[:,1]+=gora-.012-P[:,1].max(); JP=JP[abs(JP[:,1]-P[:,1].mean())<.02]; o_=np.array([JP[:,0].min()+JP[:,0].max(),JP[:,2].min()+JP[:,2].max()])/2; o0=np.array([P[:,0].min()+P[:,0].max(),P[:,2].min()+P[:,2].max()])/2; bg=lambda Q,o:(np.hypot(Q[:,0]-o[0],Q[:,2]-o[1]),np.arctan2(Q[:,2]-o[1],Q[:,0]-o[0])); rj,kj=bg(JP,o_); rp,kp=bg(P,o0); blis=lambda K_,R_,a,q,d=.12:np.array([np.percentile(R_[abs(np.angle(np.exp(1j*(K_-x))))<d],q) for x in a]); wn=blis(kp,rp,kp,5); r_=blis(kj,rj,kp,97); r_=np.array([r_[abs(np.angle(np.exp(1j*(kp-x))))<.15].mean() for x in kp])+.003+np.clip(rp-wn,0,.012); P[:,0]=o_[0]+r_*np.cos(kp); P[:,2]=o_[1]+r_*np.sin(kp); GJ=np.zeros((len(je['P']),16)); jj=[c for n,c in czesci if n=='jeansy']; BB=np.concatenate([c['B'] for c in jj]); WW=np.concatenate([c['W'] for c in jj]); [np.add.at(GJ,(np.arange(len(GJ)),BB[:,j]),WW[:,j]) for j in range(4)]; _,ii=cKDTree(je['P']).query(P,k=6); ustaw(pa,GJ[ii].mean(1)); normalne(pa); pod(pa,ku,.014,maska=(P[:,0]<.085),zasieg=.05,ile=5); pa['K']=pa['K'].copy(); skor=(pa['K'][:,:3].max(1).astype(int)-pa['K'][:,:3].min(1)>40); pa['K'][skor,:3]=(pa['K'][skor,:3]*[.74,.78,.86]).astype(np.uint8); czesci.append(('pasek',pa))
# słuchawki: kabel leży na ubraniu, 3–4 mm nad powierzchnią
sl=stare(rodz==5); P=sl['P']; cia=[(n,c) for n,c in czesci if n in('koszulka','kurtka','jeansy','glowa','pasek')]
Q=np.concatenate([(c['P'][c['T']]@np.ones(1) if 0 else np.r_[c['P'],c['P'][c['T']].mean(1),(c['P'][c['T'][:,0]]+c['P'][c['T'][:,1]])/2]) for n,c in cia]); GG=[]
for n,c in cia: g_=np.zeros((len(c['P']),16)); [np.add.at(g_,(np.arange(len(g_)),c['B'][:,j]),c['W'][:,j]) for j in range(4)]; GG.append(np.r_[g_,g_[c['T']].mean(1),(g_[c['T'][:,0]]+g_[c['T'][:,1]])/2])
GG=np.concatenate(GG); pr=Q[:,0]>-.02; Q,GG=Q[pr],GG[pr]; t2=cKDTree(Q[:,1:]); os3=cKDTree(P[:,1:]); os_x=np.array([P[i,0].mean() for i in os3.query_ball_point(P[:,1:],.012)]); sx=np.array([Q[i,0].max() if len(i) else np.nan for i in t2.query_ball_point(P[:,1:],.012)]); dol=P[:,1]<1.50; print('kabel',len(P),'bez podłoża',int((np.isnan(sx)&dol).sum()),'średni odstęp przed',np.nanmean((os_x-sx)[dol]).round(3))
sx=np.where(np.isnan(sx),os_x,sx); sas=os3.query_ball_point(P[:,1:],.022); pow_=sx.copy(); 
for _ in range(25): sx=np.maximum(np.array([sx[i].mean() for i in sas]),pow_-.0015)
gl=np.concatenate([c['P'] for n,c in czesci if n=='glowa']); w_=st01(1.535,1.47,P[:,1]); P[:,0]+=w_*(sx+.004-os_x); _,ii=cKDTree(Q).query(P,k=4); R0=GG[ii].mean(1); gl_=np.zeros(16); gl_[3]=1; ustaw(sl,R0*w_[:,None]+gl_*(1-w_[:,None])); 
for s in (1,-1):
    b=P[:,2]*s>.02; g_=b&(P[:,1]>P[b][:,1].max()-.02); u_=gl[(gl[:,2]*s>0)&(abs(gl[:,1]-1.612)<.022)&(gl[:,0]>-.03)&(gl[:,0]<.045)]; ucho=u_[np.argsort(-u_[:,2]*s)[:12]].mean(0)-[-.006,.004,s*.006]; prz=ucho-P[g_].mean(0); print('słuchawka',s,P[g_].mean(0).round(3),'ucho',ucho.round(3)); P[b]+=prz*st01(1.49,1.585,P[b][:,1])[:,None]
sl['K']=sl['K'].copy(); sl['K'][:,:3]=236; czesci.append(('sluchawki',sl))
# zapis
np.savez('zlozony.npz',**{f'{i}_{k}':c[k] for i,(n,c) in enumerate(czesci) for k in (*POLA,'T')},nazwy=[n for n,c in czesci]); np.save('obrazy.npy',np.array([a for n,a in obr])); json.dump([n for n,a in obr],open('obrazy.json','w')); print('warstw',len(obr),'trójkątów',sum(len(c['T']) for n,c in czesci),round(time.time()-t0,1),'s')
