"""Modelowanie objętości na szkielecie wspólnym z gamą podstawową."""
from tailor import *

def upper(q,v):
 torso=1-smooth(arm/.65)
 arm0=smooth((arm-.12)/.77)
 centre=np.array([0,neck,bone['Neck'][2]])
 # Uwzględnij łokieć i zmianę kierunku rękawa na przedramieniu.
 mid=sh+(el-sh)*sat(u[:,None]/l1)+(hand-el)*sat((u[:,None]-l1)/l2)
 mid[:,0]*=sg
 radius=unit(p-mid)
 theta=arctan2(x,z-.02)
 side=smooth(ax/.096)
 belt=1-smooth((y-hip-.066)/.099)
 if style=='street':
  # Prosty, obszerny korpus i opadający za łokieć rękaw.
  drop=smooth((neck-y)/.165)
  q[:,0]+=sg*side*torso*(.027+.009*drop)*smooth((neck-y)/.086)
  q[:,2]+=torso*smooth(abs(z-.01)/.066)*np.sign(z-.01)*(.012+.016*belt)
  q[:,2]-=torso*belt*.012*smooth((.014-z)/.08)
  q+=radius*(arm0*(.009+.014*smooth(u/.179))*(1-.12*ga((u-l1)/.034)))[:,None]
  q+=v*(.005*sin(14*theta+3*y+.8*sin(9*y))*drop*torso)[:,None]
  q[:,1]-=.019*arm0*smooth(u/.213)
  q[:,1]-=.014*ga((ax-sh[0]-.035)/.062)*smooth((y-sh[1]+.045)/.104)
 elif style=='cycling':
  # Koszulka zapinana, krótki przód i dłuższa część lędźwiowa.
  ry=(y-hip)/(neck-hip)
  keep=smooth((ry-.12)/.25)*smooth((.99-ry)/.16)
  q+=((p-q)*(.71*keep*torso+.48*arm0)[:,None])
  q+=no*(arm0*.0035)[:,None]
  q[:,1]-=torso*belt*.034*smooth((.028-z)/.077)
  q[:,2]-=torso*belt*.012*smooth((.024-z)/.061)
  q[:,0]-=sg*torso*belt*side*.009
  q[:,0]-=sg*torso*side*.016*ga((y-hip-.105)/.055)
  q[:,2]+=(.018-q[:,2])*.095*torso*belt
  q[:,1]-=torso*belt*.004
  q[:,2]+=torso*belt*.004*smooth((z-.024)/.06)
 elif style=='track':
  # Ciasny ściągacz, napuszona powłoka i bufiaste raglany.
  q+=radius*(arm0*(.010*smooth((sleeve-.013-u)/.081)+.009*ga((u-sleeve+.086)/.032)))[:,None]
  q[:,0]+=sg*torso*side*(.003+.009*ga((y-hip-.144)/.09))
  q[:,0]-=sg*torso*side*.007*ga((y-hip-.083)/.035)
  q[:,2]+=torso*np.sign(z-.01)*smooth(abs(z-.01)/.06)*(.012*ga((y-hip-.117)/.12)+.006*belt)
  q[:,1]-=torso*.009*ga((ax-.127)/.03)*ga((y-hip-.12)/.086)
 else:
  # Dodatkowa grubość wełny. Lekko skręcone warkocze boczne.
  q+=v*((.008+.0019*sin(39*theta+4*y))*smooth((neck-y)/.13)*torso)[:,None]
  q+=radius*((.012+.004*cos(6*x+19*u))*arm0*smooth((sleeve-.022-u)/.076))[:,None]
  q[:,0]+=sg*side*torso*.006*belt
 q=polish(q,.57,smooth((d1-.005)/.02),4)
 # Fałdy schodzą od szwów przy pachach i ukośnych kieszeniach.
 if style in ('street','track','nordic'):
  crease=y-(sh[1]-.169)+.49*ax
  fold=(ga((crease-.012)/.023)-.61*ga((crease+.016)/.018))*.007
  fold+=.0055*ga((y-hip-.146)/.081)*sin(86*y+sin(28*ax)*2)
  q+=v*(fold*torso*side*smooth((y-hip-.046)/.063))[:,None]
  if style!='street':
   phi=u+.015*sin(42*z+phase)+.31*z
   pinch=.005*sin(104*phi)*ga((u-sleeve+.086)/.048)
   pinch+=.004*sin(86*phi+.54*phase)*ga((u-l1+.029)/.062)
   q+=radius*(arm0*pinch)[:,None]
 # Wysoka stójka z przodu wycięta pod brodą.
 if style in ('track','cycling'):
  e=smooth((.048-(collar-y))/.048)*smooth((.10-ax)/.035)
  e*=1-.83*smooth((z-.004)/.064)
  q[:,1]+=e*(.034 if style=='track' else .019)
  q[:,2]+=(.011-q[:,2])*.065*e
 # Dopasowanie wzoru na obu stronach korpusu i na rękawie.
 U=.5+q[:,0]+.25*arm0*(q[:,2]-.03)
 V=.10+neck-q[:,1]
 return q,np.stack([U,V],-1)

def lower(q,kx,kz,b,a):
 leg=smooth((hip-.092-y)/.085)
 outer=smooth((ax-.008)/.05)
 drape=q[:,1]-q[d2>=0,1].min()
 if style=='chino':
  # Mniej objętości niż w dżinsach, kant z przodu i z tyłu, twill.
  q+=((p-q)*[1,0,1])*(leg*.31)[:,None]
  q[:,0]+=sg*leg*.007*outer*smooth((.41-y)/.18)
  q[:,0]-=sg*.006*leg*ga((y-.394)/.235)*outer
  q[:,0]+=sg*.006*leg*ga((y-.19)/.04)*outer
  axis=abs(q[:,0])-kx
  q[:,2]+=np.sign(z-kz)*leg*(.015*ga(axis/.016)-.003*ga((abs(axis)-.025)/.012))
  q[:,2]+=leg*(kz-q[:,2])*.08*ga((y-.346)/.135)
  q+=b*(.004*leg*outer*ga((drape-.024)/.009))[:,None]
  q=polish(q,.55,smooth((d2-.005)/.012),3)
 elif style=='jogger':
  # Zwężająca się nogawka ze zbieraniem ponad mankietem.
  flare=.003+.004*ga((y-kn[1]-.116)/.104)
  pinch=smooth((.093-drape)/.042)
  off=(flare-.027*pinch+.012*ga((drape-.098)/.03)+.004*sin(11*a+y*9))
  q+=b*(leg*outer*off)[:,None]
  q=polish(q,.5,smooth((d2-.005)/.02),3)
 else:
  # Szeroko rozstawione nogawki za kolano, wyraźnie odwinięty brzeg.
  wave=.0038*sin(8*a+7*y)+.0023*cos(4*a-17*y)
  q+=b*(outer*leg*(.020+.005*smooth((kn[1]+.145-y)/.152)+wave))[:,None]
  q[:,0]+=sg*.012*smooth((kn[1]+.183-y)/.167)
  q[:,1]-=.018*ga((y-hip+.143)/.07)*ga(x/.070)
  q=polish(q,.59,smooth((d2-.005)/.02),4)
  # Unikamy rozkloszowania i nachodzenia szerokich nogawek.
  axis=sg*(kx+.009)
  legzero=smooth((kn[1]+.126-y)/.117)
  offset=unit(np.stack([q[:,0]-axis,q[:,1]*0,q[:,2]-kz],1))
  r=.101+.005*ga((drape-.031)/.023)
  q[:,0]+=(axis+r*offset[:,0]-q[:,0])*legzero
  q[:,2]+=(kz+.94*r*offset[:,2]-q[:,2])*legzero
  q[:,0]+=sg*.018*leg*smooth((.068-abs(q[:,0]))/.064)
 # Załamania materiału na kolanie i nad butem.
 if style!='jorts':
  diag=y-kn[1]+.28*(ax-kx)*sg-.36*(z-kz)
  fold=.007*ga((diag-.021)/.025)-.005*ga((diag+.011)/.019)
  fold+=.005*ga((diag+.047)/.019)
  fold+=.007*sin(110*y+2*sin(29*x)+a*2)*ga((drape-.110)/.057)
  q+=b*(leg*outer*fold*(.8 if style=='chino' else 1.))[:,None]
 else:
  fold=.006*sin(a*7+6*y)+.005*cos(a*12-y*3)
  q+=b*(leg*outer*fold*ga((drape-.135)/.091))[:,None]
 # Fałda schodząca od środkowego szwu rozporka.
 crotch=ga((y-hip+.120)/.064)*ga(x/.074)*smooth((z-.024)/.064)
 q[:,2]+=crotch*(.005*cos(58*x)-.005*sin(116*y+39*ax))
 q[:,0]=sg*np.maximum(.001,sg*q[:,0])
 return q,np.stack([.5+q[:,0]+.31*q[:,2],waist-q[:,1]],1)
