"""A continuous neckline, sharing the shoulder seam and its skinning weights."""
from bands import *
from optimize import low

male=base=='m'
segments=22 if low else 48
angles=np.arange(segments+1)*2*pi/segments
raised=style in ('cycling','track')
rx=.082 if male else .077
rz=.071 if male else .063
cz=.016 if male else .011

def oval(u=0,rise=0):
 front=np.maximum(0,cos(angles))
 rear=np.maximum(0,-cos(angles))
 h=neck-.0005-(.046 if male else .041)*front**1.5-.016*rear**1.6
 h+=rise
 return np.stack([(rx-u)*sin(angles),h,cz+(rz-u)*cos(angles)],axis=1)

def tie(amount):
 # The shoulder seam moves with the upper spine; the folded edge follows the neck.
 idx=np.tile([joint.index('Spine2'),joint.index('Neck'),0,0],(segments+1,1))
 wt=np.tile([1-amount,amount,0.,0.],(segments+1,1))
 return idx,wt

def boundary(a,f):
 # Weld duplicate UV coordinates only for following the actual edge loop.
 points,old,ids=np.unique(a.round(6),axis=0,return_index=True,return_inverse=True)
 ids=ids.ravel()
 tris=ids[f]
 valid=(tris[:,0]!=tris[:,1])&(tris[:,1]!=tris[:,2])&(tris[:,2]!=tris[:,0])
 edges=tris[valid][:,[[0,1],[1,2],[2,0]]].reshape(-1,2)
 edges,degree=np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
 edges=edges[(degree==1)&(points[edges,1].mean(1)>neck-.105)&(abs(points[edges,0]).mean(1)<.168)]
 adjacent={}
 for i,k in edges:
  adjacent.setdefault(i,[]).append(k)
  adjacent.setdefault(k,[]).append(i)
 loops=[]
 while adjacent:
  start=next(iter(adjacent))
  curr=start;prev=None;loop=[]
  while curr in adjacent:
   loop.append(curr)
   pair=adjacent.pop(curr)
   nxt=next((k for k in pair if k!=prev and k in adjacent),None)
   prev,curr=curr,nxt
  loops.append(np.array(loop))
 ring=old[max(loops,key=len)]
 phi=arctan2(a[ring,0]/rx,(a[ring,2]-cz)/rz)
 if np.median(np.diff(np.unwrap(phi)))<0:
  ring=ring[::-1];phi=phi[::-1]
 k=int(np.argmin(abs(phi)))
 ring=np.roll(ring,-k);phi=np.unwrap(np.roll(phi,-k))
 assert len(ring)>9 and phi[-1]>4.9,(base,style,phi)
 return ring,phi

def shoulder(pc):
 m,a,f,t,n,b,w,_=pc
 x,h,z=a.T
 # Discard the old triangulated neckline and its return, including the back.
 field=neck-h+.41*abs(x)-.025*smooth((z-.004)/.07)
 pc=panel(pc,m,field,.044,10)
 m,a,f,t,n,b,w,_=pc
 edge,phi=boundary(a,f)
 rim=oval()
 j0,w0=tie(.25)
 # Connect the irregular shoulder loop to a uniform elliptical seam. Each step
 # advances exactly one side, so all collar styles share the same closed border.
 phi=np.r_[phi,phi[0]+2*pi]
 edge=np.r_[edge,edge[0]]
 i=k=0;join=[]
 while i+1<len(edge) or k<segments:
  if k==segments or (i+1<len(edge) and phi[i+1]<angles[k+1]):
   join.append([edge[i],edge[i+1],len(a)+k]);i+=1
  else:
   join.append([edge[i],len(a)+k+1,len(a)+k]);k+=1
 # Use explicit normals to keep the highlights smooth at both sides of the seam.
 norms=unit(np.stack([.12*sin(angles),np.ones_like(angles),.66*cos(angles)],axis=1))
 uv=np.stack([.5+rim[:,0],.10+(neck-rim[:,1])/(S if style in ('overshirt','knit','tee','varsity') else 1.)],1)
 return part(m,np.vstack([a,rim]),np.vstack([f,join]),np.vstack([t,uv]),(np.vstack([b,j0]),np.vstack([w,w0])),np.vstack([n,norms]))

def collar(m):
 # The final ring terminates under the neck. No independent flaps above the surface.
 front=np.maximum(0,cos(angles))
 r=.011 if style in ('tee','street') else .015
 rise=(.020+.005*front) if not raised else ((.042 if style=='track' else .027)-.008*front)
 if low:
  stations=[(0,0,.25),(r,rise,.51),(.047,.004+.027*front,.55)]
 else:
  stations=[(0,0,.25),(.001,.0035,.26),(r*.55,rise*.67,.39),(r,rise,.51),(r+.003,rise+.0006,.55),(.047,.004+.027*front,.56)]
 rings=np.array([oval(u,lift) for u,lift,_ in stations])
 js,ws=zip(*(tie(wt) for _,_,wt in stations))
 U,V=np.meshgrid(np.linspace(0,2.4,segments+1),np.linspace(0,1,len(stations)))
 uv=np.stack([U,V],2)
 return grid(m,rings,(np.vstack(js),np.vstack(ws)),uv)

def refine_sleeves(q):
 # Ease over the deltoid, a gradual taper behind the elbow and a fitted wrist.
 w0=smooth((arm-.10)/.77)
 d=unit(el-sh);e=unit(hand-el)
 k=smooth((u-l1+.06)/.12)
 axis=unit(d+(e-d)*k[:,None]);axis[:,0]*=sg
 extra=q-p
 radial=extra-axis*(extra*axis).sum(1,keepdims=True)
 amount=dict(tee=.31,varsity=.35,overshirt=.28,knit=.32,
             track=.39,street=.28,nordic=.37,cycling=.17)[style]
 taper=amount*(.91+.14*ga((u-l1-.035)/.106))+.05*smooth((u-sleeve+.073)/.047)
 q-=radial*(w0*taper)[:,None]
 shoulder=smooth((ax-sh[0]+.038)/.079)*smooth((y-sh[1]+.078)/.089)
 q[:,1]-=.009*shoulder
 q[:,0]-=.004*sg*shoulder
 return q

def shade(a,b,w,mat):
 # Ambient occlusion on the sewn edges is stored in linear vertex colours.
 x,h,z=a.T
 radius=sqrt((x/rx)**2+((z-cz)/rz)**2)
 close=smooth((h-neck+.110)/.055)
 v=np.ones_like(h)
 v-=.35*ga((radius-1)/.100)*close
 v-=.14*ga((radius-1.11)/.181)*close
 v-=.29*smooth((.89-radius)/.31)*close
 if mat not in ('Tkanina','Ściągacz','Lamówka','Szew','Taśma tkana','Rozety żakardowe','Peleton'):
  return v
 m=a.copy();m[:,0]=abs(x)
 d=unit(el-sh);e=unit(hand-el)
 s=(m-sh)@d;t=(m-el)@e
 k=smooth((s+t-l1+.15)/.30)
 length=s*(1-k)+(l1+t)*k
 wt=(w*np.isin(b,[i for i,name in enumerate(joint) if 'Hand' in name or 'Arm' in name])).sum(1)
 band=dict(tee=.021,street=.019,cycling=.042,track=.048,nordic=.064).get(style,.048)
 v-=.24*ga((length-sleeve+band)/.009)*smooth((wt-.44)/.28)
 v-=.16*ga((s-.027)/.016)*smooth((wt-.25)/.29)
 v-=.10*ga((s-.039)/.029)*smooth((wt-.25)/.29)
 v-=.22*ga((h-sh[1]+.125)/.071)*ga((abs(x)-sh[0]-.008)/.05)*ga((z-.02)/.07)
 if style in ('overshirt','varsity','cycling','track'):
  half=.013 if style in ('overshirt','varsity') else .007
  v-=.27*ga((abs(x)-half)/.007)*smooth((z-.034)/.034)
  v-=.075*ga((abs(x)-half)/.018)*smooth((z-.034)/.034)
 if mat=='Tkanina' and style=='track':
  welt=abs(x)+.42*(h-hip-.114)-.104
  v-=.22*ga(welt/.014)*smooth((.072-abs(h-hip-.114))/.022)*smooth((z-.030)/.044)
 return clip(v,.43,1)

def fit_motion(a,b,w):
 # Prefit the inside of the sleeve for arm swing. Apply the same map to
 # arm skin, seams and overlays so the cuff can't separate during a bend.
 x,h,z=a.T
 wt=(w*np.isin(b,[i for i,name in enumerate(joint) if 'Hand' in name or 'Arm' in name])).sum(1)
 d=unit(el-sh)
 out=np.array([-d[1],d[0],0.])
 q=a.copy();q[:,0]=abs(x)
 u0=(q-sh)@d
 inside=(q-sh)@out
 broad=style=='street'
 shift=(.043 if broad else .037)*smooth((.048-inside)/.128)+(.033 if broad else .017 if style=="tee" else .012)
 c=smooth((wt-.20)/.64)*smooth((u0+.015)/.115)*smooth((.405-u0)/.165)
 gather=(1-smooth(wt/.6))*smooth(abs(x)/.166)*ga((h-sh[1]+.154)/sqrt(.014))
 x+=np.sign(x)*(c*shift*out[0]-gather*(.029 if broad else .017))
 h+=c*shift*out[1]
 # The natural shoulder slopes gently away from the seam.
 h-=.015*smooth((abs(x)-.069)/.070)*smooth((h-neck+.105)/.085)*smooth((.214-abs(x))/.055)
 # Original lower hems extended from the ribcage retained spine weights
 # even below the hips. Share motion with the thigh driving each front panel.
 ids=(h<hip+.108)&(abs(x)<.245)&(wt<.25)
 if not np.any(ids):return
 level=h[ids]-hip
 belt=smooth((.105-level)/.184)
 leg=.88*belt*(.38+.62*smooth((z[ids]+.01)/.076))
 left=.5+.5*np.tanh(x[ids]/.044)
 spine=.71*smooth((level+.055)/.174)
 b[ids]=[joint.index(bone) for bone in ('Hips','Spine','LeftUpLeg','RightUpLeg')]
 w[ids]=np.column_stack([1-leg-spine,spine,leg*left,leg*(1-left)])
 offset=.043 if style=='cycling' else .023
 z[ids]+=offset*belt*smooth((z[ids]-.020)/.066)
 assert w.min()>=0 and np.allclose(w.sum(1),1.,atol=2e-6)
