# Barrica abierta, second version: the type is stamped into the oak in dark brown, like a barrel brand.
# Crisp letters (small type must stay readable), the wood grain showing through the ink.
import sys; sys.path.insert(0,'../../tipo')
from kit import *
from PIL import Image, ImageDraw, ImageFont
import numpy as np, cv2
W,H=1080,1350; M=84
base=Image.open('barrica2.jpg').convert('RGB').resize((W,H),Image.LANCZOS)
bg=np.array(base).astype(np.float32)
grain=cv2.cvtColor(np.clip(bg,0,255).astype(np.uint8),cv2.COLOR_RGB2GRAY).astype(np.float32)/255
INK=np.array((44,24,12),np.float32)
def stamp(draw_fn, strength=0.9, soft=0.7):
    m=Image.new('L',(W,H),0); draw_fn(ImageDraw.Draw(m))
    a=cv2.GaussianBlur(np.array(m).astype(np.float32)/255,(0,0),soft)
    var=np.clip(0.86+0.5*(grain-grain.mean()),0.70,1.0)              # grain shows through the ink
    return np.clip(a*strength*var,0,0.95)[...,None]
def sturdy(size, italic=False, w=560, opsz=24):
    f=ImageFont.truetype(BODI if italic else BOD, size); f.set_variation_by_axes([w, opsz]); return f
mk=lambda s: archivo(s,860,62)
d0=ImageDraw.Draw(Image.new('L',(10,10)))
s=min(fit_size(d0,'ANTES DE SER',mk,int(W*0.74)),170); fcap=mk(s)
y1=172+s*0.74
def headline(d):
    d.text((W/2,y1),'ANTES DE SER',font=fcap,fill=255,anchor='ms')
    d.text((W/2,y1+s*0.86),'VINO.',font=fcap,fill=255,anchor='ms')
sub=sturdy(31,True)
ys=y1+s*0.86+62
def subline(d):
    d.text((W/2,ys),'La enóloga abre tres barricas y le sirve, con la pipeta,',font=sub,fill=255,anchor='ms')
    d.text((W/2,ys+39),'el mismo vino en tres momentos, junto a la botella terminada.',font=sub,fill=255,anchor='ms')
print('caps',s,'sub bottom',ys+39)
XR=W-M
def details(d):
    y=1002
    tracked(d,XR,y,'MIÉRCOLES 13 DE ENERO',archivo(22,760,100),255,track=0.14,align='r'); y+=32
    tracked(d,XR,y,'17:00 · EN LA CAVA',archivo(22,760,100),255,track=0.14,align='r'); y+=66
    f=sturdy(54,False,600,11); nf=archivo(18,720,100)
    wn=sum(d.textlength(c,font=nf) for c in 'POR PERSONA')+0.12*18*10
    d.text((XR-wn-14,y),'$850',font=f,fill=255,anchor='rs'); tracked(d,XR,y,'POR PERSONA',nf,255,track=0.12,align='r'); y+=36
    tracked(d,XR,y,'16 LUGARES · PREVENTA DE LA PRÓXIMA AÑADA',archivo(17,640,100),255,track=0.12,align='r'); y+=44
    for line in ['DOSBUHOS.COM · WHATSAPP 415 124 7583','@VINEDODOSBUHOS · EVITE EL EXCESO']:
        tracked(d,XR,y,line,archivo(16,600,100),255,track=0.12,align='r'); y+=26
    print('details bottom',y)
out=bg.copy()
for k in [stamp(headline,0.92), stamp(subline,0.88,0.5), stamp(details,0.9,0.45)]:
    out=out*(1-k)+(out*INK/255.0*0.5+INK*0.5)*k
im=Image.fromarray(np.clip(out,0,255).astype(np.uint8))
lg_im=Image.new('RGB',(W,H),(255,255,255)); logo(lg_im,(XR,H-26),120,anchor='rb',black=True)
k=np.clip((1-np.array(lg_im.convert('L')).astype(np.float32)/255)*0.85,0,1)[...,None]
o=np.array(im).astype(np.float32); o=o*(1-k)+(o*INK/255.0*0.5+INK*0.5)*k
Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save('barrica-anuncio-v2.jpg',quality=93)
