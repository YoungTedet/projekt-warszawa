from bands import *
from fabric import paint, low, optimize
import subprocess
prefix=f'{base}-{style}'+('-low' if low else '')
def exposed(mask):
 f=fi[mask[fi].any(1)]
 vs,ix=np.unique(v0[f],return_inverse=True)
 side=192 if low else 512
 m=material('Cera','e4c8ad' if base=='f' else 'f5e5dd',.77,base=texture('Cera',tex(0).convert('RGB').resize((side,side)),85))
 skin=P[vs].copy()
 if shorts:
  shrink=smooth((.255-skin[:,1])/.052)
  shank=np.interp(skin[:,1],[ank[1],kn[1]],[ank[0],kn[0]])*np.sign(skin[:,0])
  cz=np.interp(skin[:,1],[ank[1],kn[1]],[ank[2],kn[2]])
  skin[:,0]+=(shank-skin[:,0])*shrink*.32
  skin[:,2]+=(cz-skin[:,2])*shrink*.32
 return part(m,skin,ix,T[vs],(J[vs],W[vs]),N[vs])
def emblem(pc,rim,dark):
 # Koło, tarcza słońca i fale rzutowane bezpośrednio na przód ubrania.
 _,p,f,_,n,j,w,_=pc
 x0=.075 if base=='f' else .087
 y0=neck-.174
 ctr=p[f].mean(1)
 faces=f[(abs(ctr[:,0]-x0)<.096)&(abs(ctr[:,1]-y0)<.082)&(ctr[:,2]>.062)]
 v=p[faces,:2];mat=v[:,1:]-v[:,:1]
 ok=abs(np.linalg.det(mat))>1.e-9
 inv=np.linalg.inv(mat[ok]);v=v[ok];faces=faces[ok]
 def project(mat,points,lift):
  idx=[];wt=[];pos=[]
  for x,y in points.reshape(-1,2):
   st=np.einsum('ij,ijk->ik',[x0+x,y0+y]-v[:,0],inv)
   bc=np.column_stack([1-st.sum(1),st]);i=bc.min(1).argmax()
   vv=faces[i];a=bc[i];pt=a@p[vv]+[0,0,lift]
   ws=np.zeros(len(joint));np.add.at(ws,j[vv],w[vv]*np.maximum(a,0)[:,None])
   sel=np.argsort(-ws)[:4];idx.append(sel);wt.append(ws[sel]);pos.append(pt)
  return grid(mat,np.array(pos).reshape(*points.shape[:2],3),(np.array(idx),np.array(wt)))
 def disc(m,r,h,depth):
  t,u=np.meshgrid(np.linspace(0,2*pi,14 if low else 24),np.linspace(0,r,3 if low else 4))
  return project(m,np.stack([u*cos(t),h+u*sin(t)],2),depth)
 pieces=[disc(rim,.036,0,.0048 if low else .0033)]
 if not low:
  sun=material('Emalia','d69346',.54,both=True)
  pieces.append(disc(sun,.0155,.009,.0054))
  for offset in (.008,.016):
   x,y=np.meshgrid(np.linspace(-.024+offset*.18,.024-offset*.18,17),[0,.0041])
   pieces.append(project(dark,np.stack([x,y-offset+.0028*sin(145*x)],2),.0068))
 return pieces
def sew_top(pc):
 _,a,f,uv,n,j,w,_=pc
 ax,h,z=a.T
 wt=(w*np.isin(j,[i for i,name in enumerate(joint) if 'Hand' in name or 'Arm' in name])).sum(1)
 body=wt<.28
 rim=material('Lamówka','eddfbf' if cut!='shirt' else '531f23',.75,both=True)
 dark=material('Szew',dict(tee='643226',jacket='112e2c',knit='22344d',shirt='4c2423')[cut],.71,both=True)
 mir=a.copy();mir[:,0]=abs(ax)
 t=(mir-sh)@unit(el-sh);s=(mir-el)@unit(hand-el)
 blend=smooth((t+s-l1+.15)/.30)
 length=t*(1-blend)+(l1+s)*blend
 ends=wt[f].mean(1)>.55
 lo=h[body].min()
 # Odcinanie pasów po redukcji daje współdzielone krawędzie na obu poziomach.
 def detail(piece,col,dist):
  out.append(panel(piece,col,dist,0,10))
  return panel(piece,piece[0],dist,-10,0)
 def arms(piece):
  _,p,_,_,_,j,w,_=piece
  q=p.copy();q[:,0]=abs(q[:,0])
  wt=(w*np.isin(j,[i for i,name in enumerate(joint) if 'Hand' in name or 'Arm' in name])).sum(1)
  t=(q-sh)@unit(el-sh);s=(q-el)@unit(hand-el)
  blend=smooth((t+s-l1+.15)/.30)
  return wt,t,t*(1-blend)+(l1+s)*blend
 from collars import collar
 out=[collar(rim)]
 piece=pc
 band=.021 if cut=='tee' else .048
 sw,st,slen=arms(piece)
 cuff=np.minimum(slen-sleeve+band,sw-.45)
 if cut in ('knit','jacket'):
  pt=piece[1]
  hemline=pt[:,1]-lo-.005*sin(3*arctan2(pt[:,0],pt[:,2]-.02)+.4)
  cuff=np.maximum(cuff,np.minimum(.042-hemline,.27-sw))
 piece=detail(piece,dark if long else rim,cuff)
 if cut=='jacket':
  sw,st,slen=arms(piece)
  piece=detail(piece,rim,np.minimum(st-.025,(sw-.42)*.166))
 out.insert(0,piece)
 if not low:
  out.append(panel(pc,rim if long else dark,sleeve-length,band-.014 if long else band+.002,band-.009 if long else band+.005,ends,.0013))
  hemline=h-lo-.005*sin(3*arctan2(ax,z-.02)+.4)
  if cut in ('knit','jacket'):
   out.append(panel(pc,rim,hemline,.024,.030,body[f].all(1),.0014))
  else:
   out.append(panel(pc,dark,hemline,.011,.013,body[f].all(1),.0014))
 if cut in ('jacket','shirt'):
  forward=(z[f].mean(1)>.059)&body[f].all(1)
  out.append(panel(pc,dark,ax,-.013,.013,forward,.0022))
  if not low:
   metal=material('Zatrzaski','d7c6a9',.28,.58,both=True)
   for yy in np.linspace(lo+.059,neck-.061,7):
    section=f[forward];zz=a[section,2];v=a[section,:2]
    inv=v[:,1:]-v[:,:1]
    sel=abs(np.linalg.det(inv))>1.e-10
    st=np.einsum('ij,ijk->ik',[0,yy]-v[sel,0],np.linalg.inv(inv[sel]))
    bc=np.column_stack([1-st.sum(1),st]);i=bc.min(1).argmax()
    pos=a[section[sel][i]];p=bc[i]@pos
    if bc[i].min()<-.02:continue
    pt=section[sel][i][bc[i].argmax()]
    out.append(ell(metal,p+[0,0,.004],[.006,.006,.0033],(np.tile(j[pt],(45,1)),np.tile(w[pt],(45,1))),8,4))
 if cut in ('tee','jacket'):
  out.extend(emblem(pc,rim,dark))
 return out
def sew_bottom(pc):
 _,a,f,uv,n,j,w,_=pc
 x,h,z=a.T
 cx=np.interp(h,[ank[1],kn[1],hip],[ank[0],kn[0],bone['LeftUpLeg'][0]])
 cz=np.interp(h,[ank[1],kn[1],hip],[ank[2],kn[2],bone['LeftUpLeg'][2]])
 flank=(abs(x)-cx)[f].mean(1)>.026
 seam=z-cz-.017
 shadow=material('Zakładka',dict(denim='2f4760',cargo='424535',bermuda='f4a052')[style],.79,both=True)
 gold=material('Nić',dict(denim='b29669',cargo='969370',bermuda='fff4d8')[style],.74,both=True)
 width=.013 if shorts else .0033
 end=h.min()
 border=end+.016-h
 if shorts:
  broad=width-.0
  side=np.minimum(broad-abs(seam),abs(x)-cx-.020)
  border=np.maximum(border,side)
 out=[panel(pc,pc[0],border,-10,0),panel(pc,shadow,border,0,10)]
 if not low:
  if not shorts:out.append(panel(pc,shadow,seam,-width,width,flank,.00138))
  for s in [-1,1]:out.append(panel(pc,gold,s*seam,width+.001,width+(.005 if shorts else .0022),flank,.00188))
  out.append(panel(pc,gold,h,end+.012,end+.0134,rise=.00172))
 if style=='cargo':
  # Kieszenie po zewnętrznej stronie ud z szeroką patką.
  outside=(abs(x)-cx)[f].mean(1)>.019
  y0=kn[1]+.164
  field=((abs(seam)/.065)**5+(abs(h-y0)/.079)**5)**.2
  out.append(panel(pc,shadow,field,-1,1,outside,.007))
  out.append(panel(pc,pc[0],field,-1,.95,outside,.012))
  flap=np.maximum(abs(seam)-.061,abs(h-y0-.051)-.021)
  out.append(panel(pc,shadow,flap,-1,0,outside,.017))
  if not low:
   trim=h-y0-.035
   out.append(panel(pc,gold,trim,-.001,.001,outside&(abs(seam[f].mean(1))<.055),.019))
 return out
def build():
 m=paint()
 upper=style in ('tee','overshirt','knit','varsity','track','street','cycling','nordic')
 top,bottom=sew_top,sew_bottom
 if style in ('track','street','cycling','nordic','jogger','chino','jorts'):
  from finish import top,bottom
 if upper:
  pc=topmesh(m)
  from collars import shoulder
  pc=shoulder(optimize([pc],True)[0])
  if style=='overshirt':
   from fabric import map_check
   pc=map_check(pc)
  pieces=top(pc)
  pieces.append(exposed(isarm&(u>sleeve-.028)&(y<neck-.064)))
 else:
  pc=pants(m)
  pieces=bottom(optimize([pc],False)[0])
  if shorts:pieces.append(exposed((y<cuff+.031)&(y>.103)))
 pieces=[v for v in pieces if len(v[2])]
 if upper or shorts:pieces[-1]=optimize([pieces[-1]],upper)[0]
 mesh('Ubiór • '+prefix,pieces)
 raw=TMP/(prefix+'.glb')
 save(raw)
 target=WEB/(prefix+'.glb')
 stage=TMP/(prefix+'.web.glb')
 subprocess.run(['node',str(ROOT.parent/'src/pack.mjs'),str(raw),str(stage)],check=True)
 stage.replace(target)
if __name__=='__main__':build()
