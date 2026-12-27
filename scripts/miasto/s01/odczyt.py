# rozpakowuje public/miasto/m/<ID>.dat do npz (metry, y w górę, x przód, z bok)
import gzip,json,numpy as np,sys
def czytaj(p):
    D=gzip.decompress(open(p,'rb').read()); L=int.from_bytes(D[:4],'little'); h=json.loads(D[4:4+L]); B=D[4+L:]; T=dict(pos=('i2',4),nor=('i1',4),uv=('i2',2),bone=('u1',4),wag=('u1',4),kol=('u1',4),meta=('u1',4),usta=('i1',4),idx=('u4',1)); o={}
    for i,(k,at,l) in enumerate(h['pola']):
        t,s=T[k]; 
        if k=='idx': t='u4' if (h['pola'][i+1][1] if i+1<len(h['pola']) else len(B))-at>=l*4 else 'u2'
        by=np.dtype(t).itemsize; r=np.frombuffer(B,np.uint8,l*by,at).reshape(s,by,l//s).astype(np.uint32); z=sum(r[:,b]<<(8*b) for b in range(by)); v=((z>>1)^(-(z&1).astype(np.int64)&0xffffffff)).astype(np.uint32); v=np.cumsum(v.astype(np.int64),axis=1); o[k]=v.T.astype(np.uint32).astype('<u4').view('<u4').reshape(-1,s)
        m=(1<<(8*by))-1; q=o[k]&m; o[k]=(q.astype(np.int64)-((q>>(8*by-1))&1).astype(np.int64)*(m+1)) if t[0]=='i' else q
    o['pos']=o['pos'][:,:3]/32767*2; o['nor']=o['nor'][:,:3]/127; o['uv']=o['uv']/32767*h['uv']; return h,o
if __name__=='__main__':
    h,o=czytaj(sys.argv[1]); np.savez('stary.npz',**o); P=o['pos']; print(P.min(0).round(3),P.max(0).round(3),o['idx'].min(),o['idx'].max(),'wagi',set(o['wag'].sum(1).tolist()))
    w=o['meta'][:,0]+((o['meta'][:,1]>>1)<<8); 
    for t in sorted(set(w)): q=w==t; print('obraz',t,'wierzch.',q.sum(),'z',set(o['meta'][q,2].tolist()),'rodzaj',set(o['meta'][q,3].tolist()),'kości',sorted(set(o['bone'][q][o['wag'][q]>40].tolist())),P[q].min(0).round(2),P[q].max(0).round(2))
    for b in range(16):
        q=(o['bone'][:,0]==b)&(o['wag'][:,0]>200)
        if q.any(): print('kość',b,P[q].mean(0).round(3),q.sum())
    u=o['usta']; print('usta',(abs(u[:,:3]).sum(1)>0).sum(),u.min(0),u.max(0))
