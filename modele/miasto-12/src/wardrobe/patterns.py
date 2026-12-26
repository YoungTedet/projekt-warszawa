"""Materiały autorskie. Współrzędne w metrach, oś V od szyi lub pasa."""
from optimize import *
from PIL import ImageFont

def texmat(label,im,rough=.74,tint='ffffff',side=768,lod=256,mask=None,bump=None):
 if type(im) is not Image.Image:
  im=Image.fromarray(byte(im))
 width=lod if low else side
 if im.width!=width:
  im=im.resize((width,round(width*im.height/im.width)),Image.Resampling.LANCZOS)
 if mask:
  im=im.quantize(32,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
 col=texture(label,im,0 if mask else 79 if low else 85)
 norm=None
 if not low and bump is not None:
  dy,dx=np.gradient(bump)
  nn=unit(np.stack([-dx,dy,np.ones_like(dy)],2))
  norm=texture(label+' • splot',(nn+1)*127.5,71)
 return material(label,tint,rough,base=col,norm=norm,mask=mask,both=True)

def cloth(tint):
 size=768
 v,u=np.indices((size,size),dtype='f')/size
 rng=np.random.default_rng(28917)
 def cloud(h,w):
  return cv2.resize(rng.standard_normal((h,w)).astype('f'),(size,size),interpolation=cv2.INTER_CUBIC)
 yarn=cloud(size,size)*3.2
 pitch=2*pi
 bump=None
 if style=='nordic':
  # Ściegi prawe i lewe, niewielkie srebrzyste kropki.
  bump=.19*sin(pitch*219*v+1.6*cos(pitch*185*u))+.082*cos(pitch*183*u)
  yarn+=bump*52+cloud(48,170)*5
  tile=(np.floor(v*30)%2)*.5
  speck=ga((abs((u*22.5+tile+.5)%1-.5))/.10)*ga((abs((v*30+.5)%1-.5))/.18)
  level=221+yarn+47*speck-19*ga((v-.52)/.042)
  rough=.95
 elif style=='jorts':
  # Twill osnowowy, wytarcie kolan i wąsy pod przednimi kieszeniami.
  twill=cos(pitch*(205*u+133*v))+.47*cos(pitch*(196*u-180*v))
  bump=.085*twill
  yarn+=11*twill+6*cloud(79,20)+5*cloud(57,568)+5*cloud(584,37)
  m=abs(u-.533)
  crease=ga((v-.185)/.072)*ga((m-.07)/.065)
  wash=ga((m-.119)/.090)*ga((v-.393)/.14)
  level=186+54*wash+34*crease*sin(195*v+sin(54*u)+51*m)+yarn+15*ga((v-.235)/.077)
  rough=.86
 elif style=='chino':
  # Drobny prążek i satynowy połysk wzdłuż kantu.
  yarn+=5*cos(pitch*(180*u-240*v))+3*cloud(14,663)
  level=228+yarn+7*cos(pitch*6*u)-16*ga((v-.19)/.069)
  rough=.78
 elif style=='street':
  yarn+=5*cloud(45,53)+4*cloud(530,82)+2.5*sin(pitch*222*u)
  level=225+yarn+6*cloud(19,14)-23*ga((v-.57)/.053)
  rough=.91
 elif style=='cycling':
  # Otwory mikrosiatki przesunięte co drugi rząd.
  mesh=ga(sin(145*pi*u+.75*cos(pi*127*v))/.46)*ga(sin(127*pi*v)/.55)
  bump=-.25*mesh
  level=242+yarn-58*mesh-21*ga((v-.42)/.07)
  rough=.49
 else:
  ladder=ga(sin(148*pi*u)/.42)
  level=232+yarn+5*sin(211*pi*v)+11*ladder+4*cloud(37,71)
  if style=='jogger':level-=18*ga((v-.47)/.047)
  rough=.54
 return texmat('Tkanina',np.repeat(level[:,:,None],3,axis=2),rough,tint,bump=bump)

def nordic():
 # Każda komórka to jedno oczko. Rozeta z ośmioma ramionami i gałązkami jodły.
 size=1024
 v,u=np.indices((size,size),dtype='f')/size
 i=np.rint((u-.5)*250)
 j=np.rint((v-.263)*250)
 x=abs((i+15)%30-15)
 y=abs(j)
 lo=np.minimum(x,y);hi=np.maximum(x,y)
 pattern=np.zeros_like(x,int)
 star=((lo<=1)&(hi<=10))|((hi-lo<=1)&(hi<=7))
 star|=((abs(hi-6)+abs(lo-2)<=.8)|(abs(hi-7)+abs(lo-3)<=.8))
 star|=((lo+hi==5)&(lo>=1))
 pattern[star]=1
 pattern[(hi<=1)|((lo==2)&(hi==2))]=2
 pattern[(abs(x-15)+y<=2) | ((x==0)&(y==11))]=2
 pattern[(y>=12)&(y<=13)]=1
 zig=abs((i+4)%8-4)
 pattern[(y>=14)&(y<=20)&(abs(zig+14-y)<=.5)]=2
 pattern[((y==18)&(zig<=1))|(y==20)]=1
 pattern[(y==22)&(i%3!=0)]=2
 palette=np.asarray([[250,235,203],[67,36,55],[193,74,45]])
 knit=10*cos(2*pi*250*v+1.78*cos(2*pi*250*u))+8*sin(2*pi*250*u)
 fray=np.random.default_rng(841).normal(0,5.1,u.shape)
 arr=palette[pattern]+(knit+fray)[:,:,None]
 # Jedynie pas między v=.166 i .360 potrzebuje tekstury.
 return texmat('Rozety żakardowe',arr[153:382],.95,side=896,lod=416)

def stripes():
 # Dwie taśmy różnej szerokości z ciepłą złotą nitką przy krawędzi.
 h,w=128,128
 v,u=np.indices((h,w))/w
 palette=np.array([[19,53,53],[254,245,219],[234,183,92]])
 mask=np.where(((u>.064)&(u<.471))|((u>.601)&(u<.846)),1,np.where((u>.89)&(u<.95),2,0))
 warp=6*cos(pi*u*100)+5*cos(pi*v*36)
 return texmat('Taśma tkana',palette[mask]+warp[:,:,None],.65,side=w,lod=64)

def rib(col):
 h,w=80,256
 v,u=np.indices((h,w))/w
 t=212+24*cos(pi*u*96)+9*sin(pi*v*134)
 return texmat('Ściągacz',np.repeat(t[:,:,None],3,axis=2),.84,col,side=w,lod=128)

def cycling():
 # Widma nieba i słońca za grzbietami, własny plakat naniesiony na panel.
 h,w=384,1024
 v,u=np.indices((h,w),dtype='f')/w
 sky=np.clip((v*1.6+.42*u-.11),0,1)
 palette=np.array([[255,246,209],[255,166,71],[226,78,56],[139,46,74],[53,44,74],[27,44,64]])
 a=palette[0]*(1-sky[:,:,None])+palette[1]*sky[:,:,None]
 sun=((u-.66)**2+(v-.112)**2)<.065**2
 a[sun]=[255,250,196]
 for k in range(4):
  m=.133+.054*k+.022*sin(20*u-1.42*k)+.009*cos(69*u-k)+.024*sin(50*u+1.034*k)+.004*sin(156*u+3*k)
  a[v>m]=palette[k+2]
 a[((v>.32)&(v<.326))|((v>.344)&(v<.346))]=[255,220,169]
 a+=(np.random.default_rng(92).normal(0,3.8,u.shape)-24*ga(sin(98*pi*u)/.46)*ga(sin(100*pi*v)/.55))[:,:,None]
 return texmat('Peleton',a,.52,side=768,lod=256)

def lettering(d,txt,rect,col,font='DIN Condensed Bold.ttf'):
 # Font służy wyłącznie do rasteryzacji własnych napisów na nadruku.
 ft=ImageFont.truetype('/System/Library/Fonts/Supplemental/'+font,160)
 a,b,c,e=ft.getbbox(txt)
 alpha=Image.new('L',(c-a,e-b))
 ImageDraw.Draw(alpha).text((-a,-b),txt,font=ft,fill=255)
 x,y,w,h=rect
 d.bitmap((x,y),alpha.resize((w,h),Image.Resampling.LANCZOS),fill=col)

def street():
 # Dwukolorowy sitodruk inspirowany warszawskim mostem, rzeką i słońcem.
 w,h=640,732
 im=Image.new('RGBA',(w,h),(232,213,167,0));d=ImageDraw.Draw(im)
 ink='#222337';cream='#f8e6bf';sun='#ef8843';water='#78aca0'
 lettering(d,'POWIŚLE',(5,0,627,144),cream,'Arial Black.ttf')
 d.rectangle((6,157,633,565),fill=ink)
 for y in range(172,450,10):
  d.line((19,y,620,y),fill=water,width=2)
 d.ellipse((111,186,413,490),fill=sun)
 for y in range(299,468,12):d.line((109,y,414,y),fill=ink,width=2)
 # Śródmiejska panorama na drugim brzegu.
 rng=np.random.default_rng(510)
 for k in range(25):
  x=21+24*k;y=int(rng.integers(291,383))
  d.rectangle((x,y,x+18,443),fill=ink)
  for a in range(y+13,405,12):
   if rng.random()>.35:d.line((x+4,a,x+10,a),fill=cream,width=3)
 for sx in (185,441):
  d.line((sx-18,432,sx,221,sx+20,438),fill=cream,width=11)
  for level in range(4):
   for s in (-1,1):
    d.line((sx,231+level*21,sx+s*(120-level*24),401),fill=cream,width=4)
 d.rectangle((18,400,620,415),fill=cream);d.rectangle((18,441,620,549),fill=ink)
 for row in range(9):
  for col in range(7):
   xp=20+86*col+int(rng.integers(0,20));yp=451+11*row
   c=(sun if col in (2,3) else water) if row%3 else cream
   d.line((xp,yp,xp+int(rng.integers(40,84)),yp),fill=c,width=int(rng.integers(3,8)))
 lettering(d,'WISŁA  •  KM  511',(7,582,625,87),cream,'Arial Black.ttf')
 lettering(d,'WARSZAWA    /    ZACHÓD  SŁOŃCA',(10,690,620,37),cream,'Arial Bold.ttf')
 a=np.array(im)
 a[(rng.random((h,w))>.981),3]=0
 return texmat('Sitodruk',Image.fromarray(a),.83,side=512,lod=192,mask=.47)
