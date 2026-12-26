"""Wykończenia krojów sportowych i miejskich."""
from bands import *
from patterns import low, stripes, cycling, nordic, street, rib

def remap(pc,u,v):
 m,a,f,t,n,b,w,_=pc
 return (m,a,f,np.stack([u,v],-1),n,b,w,None)

def separate(pc,mat,field,uv=None):
 # Po przecięciu obie części mają wspólne pozycje i wagi na linii wszycia.
 base=panel(pc,pc[0],field,-10,0)
 inset=panel(remap(pc,*uv) if uv else pc,mat,field,0,10)
 return base,inset

def strip(pc,out,mat,field,lo,hi,uv,keep=None):
 # Długie trójkąty zdalnej wersji często przecinają OBIE granice taśmy.
 # Dwa cięcia płaszczyzną zachowują jej pełną szerokość nawet w takim przypadku.
 m,a,f,t,n,b,w,_=pc
 if keep is not None:
  ids,faces=np.unique(f[~keep],return_inverse=True)
  out.append(part(m,a[ids],faces,t[ids],(b[ids],w[ids]),n[ids]))
 out.append(panel(pc,m,field,hi,100,keep))
 out.append(panel(remap(pc,*uv),mat,field,lo,hi,keep))
 return panel(pc,m,field,-100,lo,keep)

def sleeves(pc):
 _,a,f,uv,n,j,w,_=pc
 m=a.copy();m[:,0]=abs(a[:,0])
 wt=(w*np.isin(j,[i for i,name in enumerate(joint) if 'Hand' in name or 'Arm' in name])).sum(1)
 d1=unit(el-sh);d2=unit(hand-el)
 s=(m-sh)@d1
 t=(m-el)@d2
 dist=np.where(s+t<l1,s,l1+t)
 if style in ('street','cycling','track','nordic'):
  blend=smooth((s+t-l1+.15)/.30)
  dist=s*(1-blend)+(l1+t)*blend
 # Rzut na odcinek kości ręki z ciągłą osią dookoła łokcia.
 k=smooth((dist-l1+.062)/.124)
 axis=unit(d1+(d2-d1)*k[:,None])
 center=sh+(el-sh)*sat(dist[:,None]/l1)+(hand-el)*sat((dist[:,None]-l1)/l2)
 center+=d1*np.minimum(dist[:,None],0)
 delta=m-center
 outer=unit(cross([0,0,1.],axis))
 front=cross(axis,outer)
 return wt,dist,(delta*outer).sum(1),(delta*front).sum(1)

def rectcut(pc,mat,xlo,xhi,ylo,yhi,front,rise):
 # Wąskie szwy i nadruki wycinamy w dwóch krokach, żeby nie urywały się
 # pomiędzy odległymi wierzchołkami uproszczonej siatki.
 field=pc[1][:,1]
 cap=panel(pc,mat,field,ylo,yhi,front)
 return panel(cap,mat,cap[1][:,0],xlo,xhi,rise=rise)

def slash(pc,mat,field,lo,hi,keep,y0,y1,rise):
 sl=panel(pc,mat,field,lo,hi,keep)
 return panel(sl,mat,sl[1][:,1],y0,y1,rise=rise)

def nearest(pc,points,l=1):
 a,f,t,n,j,w=pc[1:7]
 ids=cKDTree(a).query(points)[1]
 return np.repeat(j[ids],l,axis=0),np.repeat(w[ids],l,axis=0)

def frontpoint(pc,xc,yc):
 _,a,f,*_=pc
 tri=a[f]
 valid=((tri[:,:,0].min(1)<=xc)&(tri[:,:,0].max(1)>=xc)&(tri[:,:,1].min(1)<=yc)&(tri[:,:,1].max(1)>=yc))
 tri=tri[valid]
 mat=tri[:,1:,:2]-tri[:,:1,:2]
 keep=abs(np.linalg.det(mat))>1.e-10
 st=np.einsum('ij,ijk->ik',[xc,yc]-tri[keep,0,:2],np.linalg.inv(mat[keep]))
 bc=np.column_stack([1-st.sum(1),st])
 pts=(bc[:,:,None]*tri[keep]).sum(1)
 return pts[bc.min(1)>-1.e-5,2].max(initial=-1)

def zipper(pc,out,dark,metal,lo,high):
 _,a,f,_,n,j,w,_=pc
 x,h,z=a.T
 forward=z[f].mean(1)>.035
 out.append(panel(pc,dark,x,-.007,.007,forward,.0018))
 out.append(panel(pc,metal,x,-.00165,.00165,forward,.0029))
 if low:return
 # Ruchomy języczek zamka oraz metalowa kostka.
 pz=frontpoint(pc,0,high)
 if pz<.036:return
 pnt=np.array([0,high,pz+.005])
 out.append(ell(metal,pnt,[.005,.008,.003],nearest(pc,[pnt],45),8,4))
 pull=np.array([pnt+[u,v,d] for u,v,d in ((0,0,.001),(-.004,-.003,.009),(-.003,-.024,.018),(.004,-.024,.018),(.004,-.003,.009),(0,0,.001))])
 out.append(tube(metal,pull,.0016,nearest(pc,pull,6),5,guide=np.array([0,0,1.])))
 for yc in (lo+.041,lo+.053):
  if frontpoint(pc,0,yc)>.036:
   out.append(rectcut(pc,metal,-.007,.007,yc,yc+.002,forward,.0032))

def chest_logo(pc,out,cream,brass):
 # Mały haft na piersi tworzy znak dwóch przesuniętych grotów.
 _,a,f,*_=pc
 x,h,z=a.T
 x0=.071 if base=='f' else .082
 y0=neck-.133
 front=z[f].mean(1)>.054
 for dy,m in ((0,cream),(-.012,brass)):
  for k in (-1,1):
   section=panel(pc,m,h-y0-dy+.47*(x-x0)*k,-.004,.004,front)
   out.append(panel(section,m,(section[1][:,0]-x0)*k,0,.022,rise=.002))

def top(pc):
 dark=material('Podszycie',dict(track='113937',street='40182b',cycling='192735',nordic='382238')[style],.74,both=True)
 cream=material('Wypustka','fff0ca',.72,both=True)
 out=[]
 _,a,f,*_=pc
 x,h,z=a.T
 wt,dist,outer,side=sleeves(pc)
 lo=h[wt<.28].min()
 # Obszycia mankietów, pasa i dekoltu.
 hem=h-lo-.005*sin(3*arctan2(x,z-.02)+.4)
 if style=='cycling':hem-=.034*(1-smooth((.028-z)/.077))
 band=dict(street=.019,cycling=.042,track=.048,nordic=.064)[style]
 width=dict(street=.0,cycling=.026,track=.042,nordic=.052)[style]
 cuff=np.minimum(dist-sleeve+band,wt-.48)
 from collars import collar
 cutoff=cuff
 if width:cutoff=np.maximum(cutoff,np.minimum(width-hem,.27-wt))
 thread=dict(street='481f2c',cycling='202c3b',track='143733',nordic='472339')[style]
 boss=rib(thread)
 piece,border=separate(pc,boss,cutoff,((x+.73*z)*4.7,h*3))
 out.extend([border,collar(boss)])
 if style=='nordic':
  _,p0,*_=piece
  ax,hy,z0=p0.T
  # Łuk karczku i rozety biegnące z ramion na rękawy.
  fabric=nordic()
  u0=piece[3][:,0]
  v0=.10+neck-hy-.053*smooth(abs(ax)/.256)
  piece=strip(piece,out,fabric,v0,.171,.355,(u0,(v0*1024-153)/229))
  if not low:
   out.append(panel(pc,cream,dist,sleeve-.056,sleeve-.049,wt[f].mean(1)>.58,.0014))
   out.append(panel(pc,cream,hem,.038,.045,wt[f].mean(1)<.17,.0014))
 if style=='track':
  _,p0,*_=piece
  sw,ds,od,sd=sleeves(piece)
  x0,y0,z0=p0.T
  # Taśma biegnie od kołnierza do ściągacza, podąża za zgięciem ręki.
  along=sd-.015
  faces=piece[2]
  keep=(od[faces].mean(1)>-.004)&(abs(x0)[faces].mean(1)>.058)
  piece=strip(piece,out,stripes(),along,-.025,.025,(along/.051+.5,ds*7),keep)
  silver=material('Nikiel','c7c5ad',.32,.56,both=True)
  zipper(pc,out,dark,silver,lo,neck-.061)
  chest_logo(pc,out,cream,silver)
  if not low:
   # Zapięcia wpuszczonych kieszeni oraz ozdobna nić na mankietach.
   front=(z[f].mean(1)>.048)&(wt[f].mean(1)<.18)
   welt=abs(x)+.42*(h-lo-.121)-.104
   out.append(slash(pc,dark,welt,-.008,.008,front,lo+.070,lo+.174,.0025))
   out.append(slash(pc,cream,welt,.004,.006,front,lo+.070,lo+.174,.0031))
   out.append(panel(pc,cream,dist,sleeve-.037,sleeve-.032,wt[f].mean(1)>.58,.0016))
   out.append(panel(pc,cream,hem,.026,.031,wt[f].mean(1)<.17,.0016))
 if style=='street':
  # Ślad sitodruku na powierzchni korpusu, bez mnożenia koloru przez tkaninę.
  side=.241 if base=='f' else .273
  v0=(neck-h-.136)/(side*732/640)
  u0=x/side+.5
  sheet=remap(pc,u0,v0)
  out.append(rectcut(sheet,street(),-.5*side,.5*side,neck-.136-side*732/640,neck-.136,(z[f].mean(1)>.035)&(wt[f].mean(1)<.26),.0014))
  # Mały haft na karku.
  if not low:
   back=z[f].mean(1)<0
   for j0 in (-1,0,1):
    out.append(slash(pc,cream,x-.42*(h-neck+.114),j0*.014-.004,j0*.014+.004,back,neck-.130,neck-.098,.0019))
   out.append(panel(pc,dark,hem,.012,.014,wt[f].mean(1)<.17,.0014))
   out.append(rectcut(pc,cream,-.111,-.081,lo+.014,lo+.041,z[f].mean(1)>.056,.0016))
   out.append(rectcut(pc,dark,-.105,-.088,lo+.019,lo+.026,z[f].mean(1)>.056,.0024))
 if style=='cycling':
  _,p0,*_=piece
  x0,y0,z0=p0.T
  sw,ds,od,sd=sleeves(piece)
  # Ukośny panel z panoramą obejmuje tułów i rękawy.
  ordinate=neck-y0-.164-.16*x0
  piece=strip(piece,out,cycling(),ordinate,0,.168,(.5+x0/.45,ordinate/.169))
  silver=material('Suwak','d1ccba',.32,.63,both=True)
  zipper(pc,out,dark,silver,lo,neck-.054)
  chest_logo(pc,out,cream,silver)
  # Trzy kieszenie na plecach, spięte kontrastową gumą.
  back=(z[f].mean(1)<.003)&(wt[f].mean(1)<.19)
  pouch=np.maximum(abs(x)-.126,abs(h-lo-.106)-.053)
  out.append(panel(pc,dark,pouch,-1,0,back,.005))
  if not low:
   for c in (-.082,0,.082):
    field=np.maximum(abs(x-c)-.039,abs(h-lo-.104)-.048)
    out.append(panel(pc,pc[0],field,-1,0,back,.007))
   out.append(panel(pc,cream,h,lo+.151,lo+.159,back&(abs(x[f]).mean(1)<.116),.009))
   out.append(panel(pc,cream,dist,sleeve-.019,sleeve-.011,wt[f].mean(1)>.58,.0018))
 return [piece]+out

def bottom(pc):
 _,a,f,uv,n,j,w,_=pc
 x,h,z=a.T
 cx=np.interp(h,[ank[1],kn[1],hip],[ank[0],kn[0],bone['LeftUpLeg'][0]])
 cz=np.interp(h,[ank[1],kn[1],hip],[ank[2],kn[2],bone['LeftUpLeg'][2]])
 flank=(abs(x)-cx)[f].mean(1)>.024
 front=(z-cz)[f].mean(1)>.032
 back=(z-cz)[f].mean(1)<-.037
 seam=z-cz-.008
 lift=h-h.min()
 cut=dict(jorts=.042,jogger=.059,chino=.011)[style]
 ink=material('Zakładka',dict(jorts='263044',jogger='123333',chino='795839')[style],.79,both=True)
 gold=material('Stębnówka',dict(jorts='efc799',jogger='f8f2d5',chino='e8c89c')[style],.76,both=True)
 cuff=rib('173936' if style=='jogger' else '8299a9' if style=='jorts' else 'af8761')
 piece,end=separate(pc,cuff,cut-lift,((x+.58*z)*4.1,h*4))
 out=[end]
 if style=='jogger':
  # Pasek tnie się po mankietach, aby kończył się dokładnie na łączeniu.
  _,p0,*_=piece
  x0,h0,z0=p0.T
  zc=np.interp(h0,[ank[1],kn[1],hip],[ank[2],kn[2],bone['LeftUpLeg'][2]])
  xc=np.interp(h0,[ank[1],kn[1],hip],[ank[0],kn[0],bone['LeftUpLeg'][0]])
  uu=z0-zc-.008+.013*sin(9*h0+.48)
  faces=piece[2]
  outside=(abs(x0)-xc)[faces].mean(1)>.014
  piece=strip(piece,out,stripes(),uu,-.023,.023,(uu/.047+.5,h0*7),outside)
  if not low:
   out.append(panel(pc,gold,lift,.040,.045,rise=.001))
   welt=seam-.065-.29*(h-hip+.135)
   out.append(slash(pc,ink,welt,-.005,.005,flank,hip-.193,hip-.095,.0024))
 elif style=='jorts':
  # Wzmocnione, pięciokątne kieszenie i dwa szwy boczne.
  pocket=np.maximum(abs(abs(x)-.092)-.055,abs(h-hip+.154)-.061)
  pocket=np.maximum(pocket,.47*abs(abs(x)-.092)-.220+hip-h)
  out.append(panel(pc,ink,pocket,-1,0,back,.004))
  if not low:
   out.append(panel(pc,pc[0],pocket,-1,-.002,back,.0065))
   out.append(panel(pc,gold,pocket,-.007,-.005,back,.008))
   mouth=h-hip+.129+.57*(abs(x)-.101)
   out.append(slash(pc,gold,mouth,-.0013,.0013,front,hip-.165,hip-.098,.002))
   out.append(panel(pc,ink,seam,-.005,.005,flank,.0013))
   for offset in (-.004,.003):
    out.append(panel(pc,gold,seam,offset,offset+.0016,flank,.0025))
   for offset in (.009,.036):
    out.append(panel(pc,gold,lift,offset,offset+.0017,rise=.0016))
 else:
  # Kieszenie skośne z przodu, poziome z tyłu i boczna stębnówka.
  welt=abs(x)-.118+.39*(h-hip+.138)
  if not low:
   out.append(slash(pc,ink,welt,-.004,.004,front,hip-.193,hip-.093,.0022))
   for side in (-1,1):
    out.append(rectcut(pc,ink,side*.09-.047,side*.09+.047,hip-.128,hip-.118,back,.0026))
    out.append(rectcut(pc,gold,side*.09-.046,side*.09+.046,hip-.128,hip-.124,back,.0032))
   out.append(panel(pc,ink,seam,-.0013,.0013,flank,.0016))
   out.append(panel(pc,gold,lift,.018,.0198,rise=.0013))
 return [piece]+out
