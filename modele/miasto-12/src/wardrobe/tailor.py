from lib import *
cut=dict(tee='tee',knit='knit',varsity='jacket',overshirt='shirt',track='jacket',street='tee',cycling='tee',nordic='knit').get(style,'tee')
pant=dict(denim='jeans',cargo='cargo',bermuda='shorts',jogger='cargo',jorts='jorts',chino='jeans').get(style,'jeans')
shorts=pant in ('shorts','jorts')
hip=bone['Hips'][1];neck=bone['Neck'][1];sh=bone['LeftArm'];ey=bone['LeftEye'];H=bone['HeadTop_End'][1];S=H/1.76
el=bone['LeftForeArm'];hand=bone['LeftHand'];kn=bone['LeftLeg'];ank=bone['LeftFoot']
v0,fi=np.unique(F[0],return_inverse=True);fi=fi.reshape(-1,3)
p=P[v0];j=J[v0];w=W[v0];no=N[v0]
x,y,z=p.T;sg=np.sign(x);ax=abs(x)
long=cut in ('shirt','jacket','coat','leather','cardigan','thermal','sweatshirt','cropzip','blouse','knit','track','cycle','hoodie')
bare=cut in ('tank','bra','bib','croptank')
jacket=cut in ('jacket','coat','leather','cardigan')
sport=cut in ('jersey','bra','cycle','bib','croptank','thermal')
crop=cut in ('bra','croptee','croptank','cropzip')
skirt=pant=='skirt'
phase=spec['seed']%17
arm=((np.isin(j,[i for i,v in enumerate(joint) if any(s in v for s in ('Arm','Hand','Weapon'))]))*w).sum(1)
isarm=(arm>.28)|(ax>sh[0]+.065)
# Shoulder and wrist stations follow the bent A-pose.
mirror=p.copy();mirror[:,0]=ax
ta=(mirror-sh)@unit(el-sh);tb=(mirror-el)@unit(hand-el)
l1=np.linalg.norm(el-sh);l2=np.linalg.norm(hand-el)
u=np.where(ta+tb<l1,ta,l1+tb)
if style in ('tee','overshirt','knit','varsity','street','cycling','track','nordic'):
 blend=smooth((ta+tb-l1+.15)/.30)
 u=ta*(1-blend)+(l1+tb)*blend
u=np.where(isarm|(ax>sh[0]-.036)&(y>sh[1]-.091),u,-.06)
if bare:sleeve=0
sleeve=.205*S if cut=='tee' else l1+l2-.008
if style=='street':sleeve=l1+.025
if style=='cycling':sleeve=l1-.032
hem=hip+.025
waist=hip+.066
cuff=kn[1]+.063*S if shorts else .158
if style=='jorts':cuff=kn[1]-.023
sl= (ax-(sh[0]-.033))*-1 if bare else sleeve-u
if bare:sl=np.minimum(sl,.45-arm)
collar=neck+(.016 if cut in ('track','cycle','jersey','thermal','cropzip') else .008)*S-.038*smooth((z-bone['Neck'][2])/.073)-(.048 if bare else 0)*ga(x/.106)
collar=collar+.09*smooth((ax-.064)/.052)
d1=np.minimum(np.minimum(np.where(isarm,1,y-hem),collar-y),sl)
d2=np.where(isarm,-1.,np.minimum(waist-y,y-cuff))
# The cut runs through triangles so that a cuff is continuous on both sides.
def trim(field,positions,uv,m,finish=True):
 ids=field>=0;ff=ids[fi].sum(1)
 full=fi[ff==3];edges={};more=[];border=[]
 for face in fi[(ff==1)|(ff==2)]:
  ring=[];ss=[]
  for a,b in zip(face,np.roll(face,-1)):
   if ids[a]:ring.append(a)
   if ids[a]!=ids[b]:
    e=(min(a,b),max(a,b))
    ix=edges.setdefault(e,len(p)+len(edges));ring.append(ix);ss.append(ix)
  more+= [[ring[0],ring[i],ring[i+1]] for i in range(1,len(ring)-1)]
  border.append(ss)
 a,b=np.array(list(edges)).T;k=(field[a]/(field[a]-field[b]))[:,None]
 def add(q):return np.vstack([q,q[a]*(1-k)+q[b]*k])
 q=add(positions);t=add(uv)
 wt=np.zeros((len(a),len(joint)));ii=np.arange(len(a))[:,None]
 np.add.at(wt,(ii,j[a]),w[a]*(1-k));np.add.at(wt,(ii,j[b]),w[b]*k)
 idx=np.argsort(-wt)[:,:4];j0=np.vstack([j,idx]);w0=np.vstack([w,wt[ii,idx]])
 f=np.vstack([full,more])
 if finish:
  # Dodatkowy powrót kołnierza do szyi, z tymi samymi wagami co krawędź.
  ed=np.arange(len(p),len(q));sz=len(q);r=q[ed]-unit(add(no)[ed])*.0055
  if style in ('tee','overshirt','knit','varsity','street','track','cycling','nordic'):
   upper=(q[ed,1]>neck-.067)&(abs(q[ed,0])<.126)
   center=np.array([0,neck+.025,bone['Neck'][2]])
   r[upper]=q[ed[upper]]*.34+center*.66
  # Wewnętrzny brzeg rękawa lub nogawki zachodzi pod odsłoniętą skórę.
  if style in ('tee','overshirt','knit','varsity','street','cycling','track','nordic'):
   end=add(u[:,None])[ed,0]>sleeve-.005
   ghost=add(p)[ed]
   r[end]=ghost[end]+(ghost[end]-q[ed[end]])*.12
  if style=='jorts':
   end=add(p)[ed,1]<cuff+.005
   ghost=add(p)[ed]
   r[end]=ghost[end]+(ghost[end]-q[ed[end]])*.04
   r[end,1]+=.017
  q=np.vstack([q,r]);t=np.vstack([t,t[ed]]);j0=np.vstack([j0,j0[ed]]);w0=np.vstack([w0,w0[ed]])
  e=np.array(border);l=len(ed)
  f=np.vstack([f,e[:,[0,1,1]]+[0,0,l],e[:,[0,1,0]]+[0,l,l]])
 ii,f=np.unique(f,return_inverse=True)
 return part(m,q[ii],f,t[ii],(j0[ii],w0[ii]))
def roll(v):return ga(v/.012)+.5*ga((v-.023)/.008)
def polish(q,power,mask,it=3):
 vv=np.tile(fi.ravel(),2);nn=np.r_[fi[:,[1,2,0]].ravel(),fi[:,[2,0,1]].ravel()]
 _,ids=np.unique(p.round(5),axis=0,return_inverse=True)
 m=ids[vv];s=np.maximum(1,np.bincount(m))[ids]
 for _ in range(it):
  medium=np.stack([np.bincount(m,weights=c[nn])[ids]/s for c in q.T],1)
  q+=power*(medium-q)*mask[:,None]
 return q
def fromsrc(i,m):
 vs,f=np.unique(F[i],return_inverse=True)
 return part(m,P[vs],f,T[vs],(J[vs],W[vs]),N[vs]),vs
def unwrap(piece):
 m,a,f,t,n,b,w,_=piece
 f=f.copy();bad=np.ptp(t[f,0],axis=1)>.55
 if np.any(bad):
  e=f[bad];mask=t[e,0]<.5;u,v=np.unique(e[mask],return_inverse=True)
  e[mask]=v+len(a);f[bad]=e
  a,t,n,b,w=[np.vstack([k,k[u]]) for k in (a,t,n,b,w)];t[len(t)-len(u):,0]+=1
 return (m,a,f,t,n,b,w,None)
def topmesh(m):
 tight=sport or cut=='tank'
 ease=.006 if tight else .031 if jacket or cut=='hoodie' else .018 if cut=='shirt' else .024
 s=smooth((sh[1]-.029-y)/.135)*(1-smooth(arm/.53))
 outward=unit(np.stack([x,y*0,z-(.031 if spec['age']>59 else .012)],-1))
 v=unit(no*(1-.82*s[:,None])+outward*.82*s[:,None])
 length=dict(tee=.060,shirt=.079,jacket=.05,knit=.046)[cut]*S
 length={'street':.107,'cycling':.013,'track':.032,'nordic':.058}.get(style,length)
 r=y-hem
 theta=arctan2(x,z-.02)
 k=(sin(9*theta+phase+4*r)+.65*sin(17*theta-3*r)+.5*sin(103*r+sin(theta*5)*3))*ga((r-.05)/.18)
 folds=(.004*k+.0045*sin(79*r+3*sin(13*x+phase)+8*z)*ga((r-.102)/.093))*(1-arm)
 folds+=arm*(.003*sin(u*98+36*z+phase)*ga((u-l1)/.11)+.0021*sin(114*u+38*z)*ga((u-sleeve)/.077))
 offset=ease*(1-.38*arm)+(.25 if tight else 1)*folds+.003*roll(d1)
 offset+=(.009 if sport else .006)*smooth((waist+.05-y)/.066)*(1-arm)
 q=p+v*offset[:,None]
 q[:,1]-=length*(1-arm)*smooth((hem+.085-y)/.085)
 if skirt:q[:,[0,2]]*=(1-.3*smooth((waist+.04-y)/.08)*(1-arm))[:,None]
 if not tight and not spec["m"]:
  # A loose blouse bridges the gap at the ribs, especially on older characters.
  ry=(y-hip)/(neck-hip)
  v1=(abs(x)<.14)&(ry>.40)&(ry<.80)&(arm<.15)
  front=np.percentile(q[v1,2],98)
  target=front-.046*(abs(x)/.137)**2
  q[:,2]+=np.maximum(0,target-q[:,2])*.88*smooth((ry-.12)/.21)*smooth((.86-ry)/.14)*smooth((q[:,2]-.07)/.071)*(1-arm)
 if not tight:
  q[:,2]+=(.018*ga((y-(hem+.158))/.099)+.007)*s*(z>.03)
  q[:,0]+=sg*.015*s*ga((y-hip-.169)/.105)
 q=polish(q,.67,sat((d1-.009)/.02),5 if tight else 12)
 q+=v*(.0028*sin(12*theta+phase+y*7)*ga((r-.085)/.103)+(.0011 if tight else .0040)*ga((y-hem-.095)/.084)*sin(86*y+sin(28*x+phase)*1.8-11*x+9*z))[:,None]
 if not crop and not skirt and not sport:
  # Extra ease at the back below the iliac crest, independent from the sleeve.
  factor=(1-arm)*smooth((hem+.154-y)/.118)
  back=smooth((.008-z)/.067)
  q[:,2]-=factor*back*(.045 if length>.07 else .034)
  q[:,0]+=sg*factor*smooth((ax-.076)/.052)*.012
 # A gathered sweatshirt, articulated sleeves and an eased waist.
 if not tight and not crop:
  mid=(1-arm)*smooth((hem+.27-y)/.205)
  q[:,0]-=.014*sg*mid*smooth(ax/.095)*smooth((hem+.083-y)/.077)
  q[:,2]-=np.sign(q[:,2]-.03)*.019*mid*smooth((hem+.08-y)/.074)*smooth(abs(q[:,2]-.03)/.084)
  height=q[:,1]-(hem-length)
  pinch=height+.023*sin(theta*3+phase)+.013*sin(theta*6+phase)
  gathered=.013*ga((pinch-.065)/.024)-.008*ga((pinch-.089)/.012)
  gathered+=.009*ga((pinch-.116)/.018)*cos(theta*3+1.6)+.006*sin(13*theta+height*14)*ga((height-.09)/.096)
  gathered+=(.009*ga((y-(sh[1]-.181)+abs(x)*.66)/.02)-.006*ga((y-(sh[1]-.156)+abs(x)*.66)/.012))*smooth(abs(x)/.138)
  q+=v*((1-arm)*gathered)[:,None]
  if long:
   fold=u+.27*z+.012*sin(47*z+phase)
   bend=(.009*sin(136*fold+phase)+.005*sin(65*fold-.45))*ga((fold-l1-.025)/.083)
   bend+=.013*ga((sleeve-u-.069)/.034)-.004*ga((sleeve-u-.036)/.011)
   bend+=.006*sin(139*u+69*z+.28*phase)*ga((sleeve-u-.083)/.066)
   q+=no*(arm*bend*.43)[:,None]
   q=polish(q,.44,smooth((d1-.005)/.02),3)
 # Łagodna krawędź nad wsuniętym paskiem spodni.
 low=(1-arm)*smooth((hem+.23-y)/.235)
 q[:,2]+=(.018-q[:,2])*.145*low
 q[:,0]+=sg*.003*low*smooth(ax/.09)
 q[:,1]+=low*.005*sin(theta*3+.4)
 # Luz nad rozporkiem, tak by spód obszycia również pozostał przed spodniami.
 przod=(1-arm)*smooth((hem+.15-y)/.121)*smooth((z-.012)/.049)
 q[:,2]+=przod*((.026 if base=='f' else .016) if cut=='shirt' else .015 if base=='f' else .007)
 q[:,0]+=sg*przod*.003*smooth(ax/.092)
 q[:,0]-=.014*sg*low*smooth(ax/.087)*(1. if cut in ('knit','jacket') else .51)
 # Wypustka dekoltu miękko przylega do szyi.
 edge=smooth((.052-(collar-y))/.05)*smooth((.123-ax)/.048)
 q+=((p-q)*edge[:,None])*.39
 q[:,0]+=sg*(1-arm)*.011*ga((y-hip-.168)/.125)
 q+=no*(arm*(.011 if cut=='tee' else .008)*smooth((sleeve+.008-u)/.093))[:,None]
 if cut in ('knit','jacket'):
  q+=v*(.012*ga((y-hem-.064)/.033)*(1-arm))[:,None]
 if cut=='shirt':
  q[:,1]+=low*.011*(1.-2*ga(ax/.11))
 q=polish(q,.42,smooth((d1-.007)/.02),3)
 if cut=='knit':
  q+=v*(.0028*sin(33*theta+3*y)*smooth((hem+.23-y)/.28))[:,None]
 from collars import refine_sleeves
 if style in ('street','track','cycling','nordic'):
  from cuts import upper
  q,uv=upper(q,v)
  return trim(d1,refine_sleeves(q),uv,m)
 q=refine_sleeves(q)
 # Stretch fabric and a joined underarm. Front and back occupy different halves of one repeat.
 U=.5+np.arctan2(q[:,0],q[:,2]-.026)/(2*pi)
 r=smooth((arm-.04)/.86);U=(1-r)*U+r*(.5+sg*(.25+.21*sat(u/.55)))

 V=.10+(neck-q[:,1])/S
 if cut in ('knit','shirt'):
  U=.5+q[:,0]+.37*arm*(q[:,2]-.05)
 return unwrap(trim(d1,q,np.stack([U,V],-1),m))
def pants(m):
 kx=np.interp(y,[ank[1],kn[1],hip],[ank[0],kn[0],bone['LeftUpLeg'][0]])
 kz=np.interp(y,[ank[1],kn[1],hip],[ank[2],kn[2],bone['LeftUpLeg'][2]])
 radial=unit(np.stack([x-sg*kx,y*0,z-kz],-1));a=arctan2(x-sg*kx,z-kz)
 jointY=kn[1];t=smooth((hip-.058-y)/.12)
 b=unit((1-t[:,None])*no+t[:,None]*radial)
 extra=dict(wide=.036,baggy=.031,cargo=.038,jeans=.024,shorts=.021,jorts=.034,short=.013,bike=.002,legging=.002,ankle=.032,regular=.025).get(pant,.024)
 F0=.006*sin(91*y+3.1*sin(4*a+phase)-31*z)*ga((y-kn[1])/.108)+.0027*sin(6*a+7*y+phase)+.006*sin(127*y+3*sin(3*a)+phase)*ga((y-cuff)/.079)
 off=.005+extra*(.18+t*.7+.4*smooth((jointY-y)/.37))+F0*min(1,extra/.035)+roll(d2)*.002
 off=np.where((ax<.035)&(b[:,0]*sg<0),np.minimum(off,.006),off)
 if not crop:
  off-=.011*smooth((y-hem+.005)/.043)
  if not skirt and not sport:off-=.014*smooth((y-hem+.122)/.059)
 q=p+b*off[:,None]
 q[:,0]=sg*np.maximum(.00001,sg*q[:,0])
 q[:,1]-=t*smooth((cuff+.158-y)/.158)*(.063 if pant in ('wide','cargo','baggy','regular','jeans','legging') else .015)
 q=polish(q,.55,sat((d2-.009)/.02),5)
 q+=b*((.0037*ga((y-kn[1])/.109)+.0065*ga((y-cuff-.034)/.11))*sin(103*y+35*x+sin(25*z)*2+phase)*min(1,extra/.03))[:,None]
 if pant in ('baggy','regular','jeans','cargo','wide'):
  # Knee break, ankle stack and diagonal compression under the front pocket.
  u0=y-kn[1]+.63*(ax-kx)*np.sign(x)+.34*(z-kz)
  u1=q[:,1]+.038*sin(a*2+phase)+.017*sin(a*3+sg)
  fold=(ga((u0-.015)/.024)-.78*ga((u0+.011)/.017)+.72*ga((u0+.049)/.031))*.012
  fold+=(.012*ga((u1-.147)/.03)-.008*ga((u1-.173)/.017)+.009*ga((u1-.199)/.026))*smooth((.32-y)/.07)
  fold+=.006*sin(8*a+phase+8*y)*ga((y-.31)/.36)
  fold+=.009*sin(82*y-49*ax+phase)*ga((y-hip+.105)/.07)*smooth((z-.045)/.07)
  q+=b*(.55*fold*smooth((ax-.013)/.036)*smooth((waist-y)/.077))[:,None]
  # A wide front panel drapes over the hips and merges into the upper legs.
  area=ga((y-hip+.065)/.101)*ga(x/.092)*smooth((z-.023)/.047)
  q[:,2]+=area*np.maximum(0,.121-(x/.130)**2*.038-q[:,2])*.86
  q=polish(q,.59,sat((d2-.003)/.019),4)
 # Schowanie nadmiaru przy pasku. Ten sam obwód pod każdą górą.
 tucked=smooth((y-hip+.138)/.113)
 q[:,0]*=1-.047*tucked
 q[:,2]+=(.02-q[:,2])*.095*tucked
 q[:,2]+=.01*ga((y-hip+.164)/.086)*ga(x/.071)*smooth((z-.025)/.056)
 if style in ('jogger','chino','jorts'):
  from cuts import lower
  q,uv=lower(q,kx,kz,b,a)
  return trim(d2,q,uv,m)
 U=.5+q[:,0]+.44*q[:,2]
 return trim(d2,q,np.stack([U,waist-q[:,1]],1),m)
