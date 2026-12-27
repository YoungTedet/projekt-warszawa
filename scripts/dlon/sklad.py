# Cień palców na ekranie i sprawdzenie, że nic nie zasłania filmu z YouTube (pole 20–332 × 62–262 px telefonu).
import sys; from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np
we,wy,k=sys.argv[1],sys.argv[2],float(sys.argv[3]); im=Image.open(we).convert('RGBA'); X=lambda x:round((x+110)*k); Y=lambda y:round((y-100)*k)
a=im.getchannel('A'); tel=Image.new('L',im.size,0); d=ImageDraw.Draw(tel); d.rounded_rectangle([X(1),Y(1),X(351),Y(729)],round(56*k),fill=255); d.rectangle([X(12),Y(50),X(340),Y(266)],fill=0); tel=ImageChops.multiply(tel,Image.new('L',im.size,255))
c=ImageChops.offset(a,round(5*k),round(9*k)).filter(ImageFilter.GaussianBlur(8*k)); c=ImageChops.multiply(c,tel).point(lambda v:round(v*.55)); w=Image.new('RGBA',im.size,(0,0,0,0)); w.putalpha(c); w=Image.alpha_composite(w,im)
f=np.array(w)[Y(62):Y(262),X(20):X(332),3]; print('piksele nad filmem:',int((f>0).sum())); w.save(wy,quality=88,method=6); print(w.size)
t=Image.new('RGB',im.size,(110,130,150)); d=ImageDraw.Draw(t); d.rounded_rectangle([X(0),Y(0),X(352),Y(730)],round(56*k),fill=(120,90,110)); d.rectangle([X(20),Y(62),X(332),Y(262)],fill=(200,60,60)); t.paste(w,(0,0),w); t.save('p3.jpg')
