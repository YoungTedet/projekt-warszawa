# Składa prawą dłoń z siatki MakeHuman (CC0) w chwyt telefonu i zapisuje siatkę do Blendera. Jednostka: 1 = 10 cm; x w prawo, y w górę, z do patrzącego.
import json, sys, numpy as np
import os; D=os.environ.get('DLON','modele/dlon').rstrip('/')+'/' # folder z plikami MakeHuman
def laduj():
    v=[];vt=[];f=[];g=None;grp={}
    for l in open(D+'base.obj'):
        a=l.split()
        if not a: continue
        if a[0]=='v': v.append([float(x) for x in a[1:4]])
        elif a[0]=='vt': vt.append([float(x) for x in a[1:3]])
        elif a[0]=='g': g=a[1]
        elif a[0]=='f':
            q=[tuple(int(x) for x in p.split('/')[:2]) for p in a[1:]]; grp.setdefault(g,set()).update(p[0]-1 for p in q)
            if g=='body': f.append([(p[0]-1,p[1]-1) for p in q])
    v=np.array(v)
    for t in ('caucasian-male-young.target','universal-male-young-averagemuscle-averageweight.target'):
        for l in open(D+t):
            a=l.split()
            if len(a)==4 and a[0].isdigit(): v[int(a[0])]+=[float(x) for x in a[1:]]
    return v,np.array(vt),f,{k:sorted(s) for k,s in grp.items()}
v,vt,F,G=laduj(); rig=json.load(open(D+'rig.default.json')); W=json.load(open(D+'weights.default.json'))['weights']
J=lambda n: v[G['joint-r-'+n]].mean(0)
n=lambda a: a/np.linalg.norm(a)
def rot(ax,deg):
    a=np.radians(deg); x,y,z=n(np.asarray(ax,float)); c,s=np.cos(a),np.sin(a); C=1-c
    return np.array([[x*x*C+c,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,y*y*C+c,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,z*z*C+c]])
w=J('hand'); Y=n(J('finger-3-1')-w); X=J('finger-2-1')-J('finger-5-1'); X=n(X-Y*X.dot(Y)); Z=np.cross(X,Y)
B=np.stack([X,Y,Z]) # świat MakeHuman → układ dłoni
loc=lambda p: (np.asarray(p)-w)@B.T
v=loc(v)
def J(name): return v[G['joint-r-'+name]].mean(0)
tip=J('finger-3-4')-J('finger-3-1'); print('palce uginają się ku +z:', tip.round(3), 'kciuk', J('finger-1-4').round(3))
P=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}
Q=dict(tilt=34, roll=0, pitch=0, f2=[12,48,32], f3=[14,52,34], f4=[16,54,36], f5=[18,50,34], sp=[4,1,-3,-8], t1=[0,0,0], t2=0, t3=0, tel=[0,0,0], arm=[0,0]); Q.update(P)
# kości: przekształcenia od nadgarstka do czubków
M={}
def bone(name,parent,head,R):
    A=M.get(parent,(np.eye(3),np.zeros(3))); h=np.asarray(head); M[name]=(A[0]@R, A[0]@(h-R@h)+A[1])
root=(np.eye(3),np.zeros(3)); M['wrist.R']=root
for i,k in enumerate('2345'):
    m=f'metacarpal{i+1}.R'; bone(m,'wrist.R',J('hand-3'),np.eye(3)); par=m
    a=Q['f'+k]; d=n(J(f'finger-{k}-2')-J(f'finger-{k}-1')); ax=n(np.cross(d,[0,0,1])) # zgięcie: y → z wokół +x
    for s in range(3):
        R=rot(ax,a[s]);
        if s==0: R=R@rot([0,0,1],Q['sp'][i])
        nm=f'finger{k}-{s+1}.R'; bone(nm,par,J(f'finger-{k}-{s+1}'),R); par=nm
a=Q['t1']; d=n(J('finger-1-2')-J('finger-1-1')); R=rot([0,1,0],a[0])@rot([1,0,0],a[1])@rot([0,0,1],a[2]); bone('finger1-1.R','wrist.R',J('finger-1-1'),R)
dt=n(J('finger-1-4')-J('finger-1-2')); axT=n(np.cross(dt,n(np.array([-.8,0,.6])))); bone('finger1-2.R','finger1-1.R',J('finger-1-2'),rot(axT,Q['t2'])); bone('finger1-3.R','finger1-2.R',J('finger-1-3'),rot(axT,Q['t3']))
Ra=rot([1,0,0],Q['arm'][0])@rot([0,0,1],Q['arm'][1]); M['lowerarm02.R']=(Ra,np.zeros(3)); M['lowerarm01.R']=M['lowerarm02.R']; M['upperarm02.R']=M['lowerarm02.R']; M['upperarm01.R']=M['lowerarm02.R']
S=np.zeros((len(v),4,4)); S_=np.zeros(len(v)); reka=np.zeros(len(v))
for b,l in W.items():
    A=M.get(b); 
    for i,x in l:
        S_[i]+=x
        if A is None: S[i]+=x*np.eye(4); continue
        T=np.eye(4); T[:3,:3]=A[0]; T[:3,3]=A[1]; S[i]+=x*T
        if b in M and not b.startswith('upper'): reka[i]+=x
S_[S_==0]=1; S/=S_[:,None,None]; V=np.einsum('nij,nj->ni',S,np.c_[v,np.ones(len(v))])[:,:3]
R=rot([0,0,1],Q['tilt'])@rot([0,1,0],Q['roll'])@rot([1,0,0],Q['pitch']); V=V@R.T
ok=reka/S_>.5; f=[q for q in F if all(ok[p[0]] for p in q)]; use=sorted({p[0] for q in f for p in q}); ix={a:i for i,a in enumerate(use)}
# rękaw: pierścienie wokół osi przedramienia od nadgarstka w dół
osi=(v[:,1]<-.1)&(reka/S_>.5); a=V[osi]; dl=-v[osi][:,1]; rek=dict(v=[],f=[]); K=28; os0=None
for j,t in enumerate([.42,.44,.52,.62,.75,.9,1.1,1.3,1.5,1.7,1.9,2.1]):
    c=a[np.abs(dl-t)<.12]; c0=c.mean(0); kier=(a[np.abs(dl-t-.25)<.14].mean(0)-a[np.abs(dl-t+.05)<.12].mean(0)) if t<1.8 else kier; kier=n(kier); e1=n(np.cross(kier,[0,0,1])); e2=np.cross(kier,e1); q=c-c0; r1,r2=np.abs(q@e1).max()+.085+.03*t,np.abs(q@e2).max()+.085+.03*t
    if j==0: r1-=.02; r2-=.02
    rek['v']+=[(c0+e1*r1*np.cos(u)+e2*r2*np.sin(u)).tolist() for u in np.linspace(0,2*np.pi,K,endpoint=False)]
    if j: rek['f']+=[[(j-1)*K+i,(j-1)*K+(i+1)%K,j*K+(i+1)%K,j*K+i] for i in range(K)]
json.dump(dict(rekaw=rek, v=V[use].round(5).tolist(), f=[[ix[p[0]] for p in q] for q in f], uv=[[vt[p[1]].tolist() for p in q] for q in f], tel=Q['tel']), open('reka.json','w'))
print(len(use),'wierzchołków', V[use].min(0).round(2), V[use].max(0).round(2))
