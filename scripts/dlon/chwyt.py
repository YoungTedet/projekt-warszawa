# Dobiera kąty dłoni tak, by palce obejmowały lewy brzeg telefonu, a kciuk leżał na prawym. Wynik: parametry dla poza.py.
import sys, json, io, contextlib, numpy as np
from scipy.optimize import least_squares
sys.argv=['x']; 
with contextlib.redirect_stdout(io.StringIO()): exec(open('poza.py').read().split('# kości:')[0])
N0=lambda a: a/np.linalg.norm(a)
JJ={(k,i):J(f'finger-{k}-{i}') for k in range(1,6) for i in range(1,5)}
HW,HH,G=.7097/2,1.4718/2,.08
def fk(p):
    q=dict(tilt=p[0],roll=p[1],pitch=p[2],tel=p[3:6],f=p[6:18].reshape(4,3),sp=p[18:22],t1=p[22:25],t2=p[25],t3=p[26])
    R0=rot([0,0,1],q['tilt'])@rot([0,1,0],q['roll'])@rot([1,0,0],q['pitch']); out={}
    for i,k in enumerate(range(2,6)):
        d=N0(JJ[k,2]-JJ[k,1]); ax=N0(np.cross(d,[0,0,1])); A=np.eye(3); t=np.zeros(3); pts=[JJ[k,1]]
        for s in range(3):
            R=rot(ax,q['f'][i][s]); 
            if s==0: R=R@rot([0,0,1],q['sp'][i])
            h=JJ[k,s+1]; t=A@(h-R@h)+t; A=A@R; pts.append(A@JJ[k,s+2]+t)
        out[k]=[R0@x for x in pts]
    d=N0(JJ[1,4]-JJ[1,2]); axT=N0(np.cross(d,N0(np.array([-.8,0,.6])))); A=np.eye(3); t=np.zeros(3); pts=[JJ[1,1]]
    for s,R in enumerate([rot([0,1,0],q['t1'][0])@rot([1,0,0],q['t1'][1])@rot([0,0,1],q['t1'][2]),rot(axT,q['t2']),rot(axT,q['t3'])]):
        h=JJ[1,s+1]; t=A@(h-R@h)+t; A=A@R; pts.append(A@JJ[1,s+2]+t)
    out[1]=[R0@x for x in pts]; return q,out
def sd(p,c): # odległość od bryły telefonu (z od c.z do c.z+G)
    d=np.abs(p-(c+[0,0,G/2]))-[HW,HH,G/2]; return np.linalg.norm(np.maximum(d,0))+min(d.max(),0)
RAD={1:[.13,.115,.105,.085],2:[.105,.09,.08,.068],3:[.105,.09,.08,.07],4:[.10,.088,.078,.068],5:[.09,.078,.07,.06]}
Y_T=dict(zip(range(2,6),[.05,-.13,-.31,-.47])) # wysokość opuszków względem środka telefonu
x0=np.array([44,0,0,-.05,.95,.22]+[15,50,30]*4+[4,1,-3,-8]+[0,0,0,5,5],float); lo=np.array([30,-25,-25,-1,.2,.05]+[0,40,15]+[0,15,8]*3+[-14,-6,-10,-20]+[-40,-40,-40,-10,-15]); hi=np.array([50,25,25,.8,1.8,.7]+[75,95,60]*4+[12,8,6,4]+[40,40,40,35,35])
mid=x0.copy()
def koszt(p):
    q,o=fk(p); c=np.asarray(q['tel']); r=[]
    for k in range(2,6):
        T=o[k][3]-c; r+=[(T[0]-(-HW+.03))*8,(T[1]-Y_T[k])*2.5,(T[2]-(G+.066))*(16 if k==2 else 9)]; r+=[min(0,o[k][j][0]-c[0]+HW+.16)*12 for j in (1,2)]; r.append((o[k][0][2]-c[2]+.19)*3)
        for i in range(4):
            r.append(min(0,sd(o[k][i],c)-RAD[k][i])*14)
            if i<3:
                for u in (.33,.66): m=o[k][i]*(1-u)+o[k][i+1]*u; r.append(min(0,sd(m,c)-(RAD[k][i]*(1-u)+RAD[k][i+1]*u))*14)
    T=o[1][3]-c; r+=[(T[0]-(HW-.05))*7,(T[1]-.03)*4,(T[2]-(G+.08))*8,min(0,.17-(o[1][1][0]-c[0]-HW))*8]
    for i in range(4):
        r.append(min(0,sd(o[1][i],c)-RAD[1][i])*14)
        if i<3:
            for u in (.33,.66): m=o[1][i]*(1-u)+o[1][i+1]*u; r.append(min(0,sd(m,c)-(RAD[1][i]*(1-u)+RAD[1][i+1]*u))*14)
    # dłoń: środek śródręcza za telefonem, kłąb kciuka przy prawym brzegu
    R0=rot([0,0,1],p[0])@rot([0,1,0],p[1])@rot([1,0,0],p[2])
    for a,rad in [((0.05,.55,0),.17),((.25,.45,.05),.2),((-.2,.6,0),.15),((.1,.25,.02),.2)]: r.append(min(0,sd(R0@np.array(a),c)-rad)*8)
    return np.r_[r,(p-mid)/np.r_[60,30,30,1e3,1e3,1e3,[90,120,90]*4,[25]*4,[60,60,60,90,90]]*.5]
best=None
for s in range(10):
    rng=np.random.default_rng(s); p=np.clip(x0+rng.normal(0,1,len(x0))*(hi-lo)*.12*(s>0),lo+1e-3,hi-1e-3); a=least_squares(koszt,p,bounds=(lo,hi),max_nfev=250); 
    if best is None or a.cost<best.cost: best=a
p=best.x; q,o=fk(p); c=p[3:6]; print('koszt',round(best.cost,3)); print({k:[(x-c).round(2).tolist() for x in o[k]] for k in o})
json.dump(dict(tilt=p[0],roll=p[1],pitch=p[2],tel=p[3:6].tolist(),f2=p[6:9].tolist(),f3=p[9:12].tolist(),f4=p[12:15].tolist(),f5=p[15:18].tolist(),sp=p[18:22].tolist(),t1=p[22:25].tolist(),t2=p[25],t3=p[26]),open('chwyt.json','w')); print(p.round(1).tolist())
