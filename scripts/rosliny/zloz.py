# Składa arkusz kart roślin: przycięcie, barwy odmian, wypełnienie koloru pod przezroczystością (bez ciemnych obwódek w mipmapach).
import numpy as np, sys
from PIL import Image
A=Image.open(sys.argv[1]).convert('RGBA'); T=1024; H=640; w,h=512,320; out=Image.new('RGBA',(w*3,h*2))
def rgb2hsv(a):
    return np.asarray(Image.fromarray(a.astype('uint8')).convert('HSV')).astype(float)
def blur(a,r):
    p=np.pad(a,((r+1,r),(r+1,r)),'edge').cumsum(0).cumsum(1); n=2*r+1
    return (p[n:,n:]-p[:-n,n:]-p[n:,:-n]+p[:-n,:-n])/(n*n)
def back(a): return np.asarray(Image.fromarray(np.clip(a,0,255).astype('uint8'),'HSV').convert('RGB')).astype(float)
for k in range(6):
    x,y=(k%3)*T,(k//3)*T; t=np.asarray(A.crop((x,y+T-H,x+T,y+T))).astype(float); c,a=t[...,:3].copy(),t[...,3]
    v=rgb2hsv(c); hue,s,l=v[...,0],v[...,1],v[...,2]
    petal=(hue<34)&(s>120)&(l>95)
    if k==1: c[petal]=np.stack([150+0.42*l[petal],150+0.41*l[petal],138+0.40*l[petal]],-1)     # złocień: białe płatki
    if k==5: c[petal]=np.stack([60+0.42*l[petal],38+0.32*l[petal],95+0.55*l[petal]],-1)       # aster: fioletowe
    if k==2:
        y2=(hue>20)&(hue<46)&(s>110); v[y2,0]=62; v[y2,1]*=0.8; v[y2,2]*=0.62; c=back(v)        # żółte spody liści na zielone
    leaf=(hue>=34)&(hue<125)&(k!=3) if k!=2 else np.zeros_like(petal)
    c[leaf]*=[0.80,1.05,0.85] if k==0 else [0.95,1.10,0.85]
    # wypełnienie: rozlewamy kolor na zewnątrz
    m=(a/255.)[...,None]; pre=c*m; fillc=c.copy(); acc=pre.copy(); am=m.copy()
    for r in (2,6,18,60):
        P=np.stack([blur(pre[...,i],r) for i in range(3)],-1); M=blur(m[...,0],r)[...,None]
        hole=am<0.02; col=P/np.maximum(M,1e-4); fillc=np.where(hole&(M>0.004),col,fillc); am=np.where(hole&(M>0.004),1,am)
    fillc=np.where(am<0.02,(pre.sum((0,1))/m.sum()),fillc)
    rgb=Image.fromarray(np.clip(fillc,0,255).astype('uint8')).resize((w,h),Image.LANCZOS); al=Image.fromarray(a.astype('uint8')).resize((w,h),Image.LANCZOS)
    al=np.asarray(al).copy(); al[:2]=0; al[:,:3]=0; al[:,-3:]=0; rgb.putalpha(Image.fromarray(al)); out.paste(rgb,((k%3)*w,(k//3)*h))
out.save(sys.argv[2],quality=86,alpha_quality=90,method=6,exact=True)
