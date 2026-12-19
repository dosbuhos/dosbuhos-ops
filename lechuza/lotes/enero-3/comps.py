import sys; sys.path.insert(0,'../../tipo')
from kit import *
from PIL import Image, ImageDraw, ImageFont
import numpy as np
W,H=1080,1350; M=84
INK=(20,18,16)
WEB='DOSBUHOS.COM'; WA='WHATSAPP 415 124 7583'; IG='@VINEDODOSBUHOS'; LEY='EVITE EL EXCESO'
def load(p): return Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS)
def precio(d, x, y, monto, nota, fill, sz=46, align='l'):
    f=ImageFont.truetype(BOD, sz); f.set_variation_by_axes([520, 11]); nf=archivo(18,600,100)
    wn=sum(d.textlength(c,font=nf) for c in nota)+0.12*18*(len(nota)-1); w=d.textlength(monto,font=f)+16+wn
    if align=='c': x-=w/2
    d.text((x,y),monto,font=f,fill=fill,anchor='ls'); tracked(d,x+d.textlength(monto,font=f)+16,y,nota,nf,fill,track=0.12)
    return w
def sturdy(size, italic=False, w=500, opsz=30):
    f=ImageFont.truetype(BODI if italic else BOD, size); f.set_variation_by_axes([w, opsz]); return f
def centred(d, y, runs, fill):
    w=runs_width(d, runs); draw_runs(d, (W-w)/2, y, runs, fill)
def tracked_w(d, text, font, track):
    return sum(d.textlength(c,font=font) for c in text)+track*font.size*(len(text)-1)

def corre(src):
    # Escala, cartel voice: condensed caps that fill the width, the second line in Bodoni italic
    b=load(src); d=ImageDraw.Draw(b)
    mk=lambda s: archivo(s,880,62)
    s=min(fit_size(d,'CINCO KILÓMETROS',mk,W-2*M),150); f=mk(s)
    y=M-4+s*0.74; d.text((W/2,y),'CINCO KILÓMETROS',font=f,fill=INK,anchor='ms')
    fi=bodoni(84,460,True); d.text((W/2,y+82),'y chilaquiles.',font=fi,fill=(196,80,42),anchor='ms')
    G=(70,62,54)
    tracked(d,W/2,H-150,'SÁBADOS DE ENERO Y FEBRERO · 8:30 · ENTRE LAS HILERAS',archivo(20,660,100),INK,track=0.14,align='c')
    tracked(d,W/2,H-122,'A SU PASO, CORRIENDO O CAMINANDO · DESAYUNO DE LA HUERTA EN EL JARDÍN',archivo(17,460,100),G,track=0.12,align='c')
    precio(d,W/2,H-74,'$450','POR PERSONA · 30 LUGARES · '+WEB,INK,sz=42,align='c')
    tracked(d,M,H-30,WA+' · '+IG+' · '+LEY,archivo(16,460,100),G,track=0.12)
    logo(b,(W-M,H-22),120,anchor='rb')
    b.save('corre-anuncio.jpg',quality=93)

def buhos(src):
    # Lámina (celestial atlas), editorial voice reversed on the blue field
    b=load(src); CR=(240,232,218); CR2=(190,196,212); ORO=(217,162,27)
    a=np.array(b).astype(np.float32); y0,y1=1080,1200
    t=np.clip((np.arange(H)-y0)/(y1-y0),0,1)[:,None,None]; t=t*t*(3-2*t)*0.86
    a=a*(1-t)+np.array([16,22,44])[None,None,:]*t; b=Image.fromarray(a.astype(np.uint8)); d=ImageDraw.Draw(b)
    S=118; r=sturdy(S); ri=sturdy(S,True)
    y=60+S*0.80
    centred(d,y,[('Noche de ',r),('búhos',ri),('.',r)],CR)
    sub=sturdy(31,True,480,14); y+=S*0.50
    d.text((W/2,y),'Un astrónomo, tres vinos y, con suerte, los búhos de la casa.',font=sub,fill=CR2,anchor='ms')
    tracked(d,W/2,H-150,'SÁBADOS 9 DE ENERO Y 6 DE FEBRERO, LUNA NUEVA · 19:30',archivo(20,660,100),CR,track=0.14,align='c')
    tracked(d,W/2,H-122,'CAMINATA CON LÁMPARAS ENTRE LAS HILERAS · CALDO CALIENTE Y MANTAS',archivo(17,460,100),CR2,track=0.12,align='c')
    precio(d,W/2,H-74,'$1,100','POR PERSONA · 24 LUGARES · '+WEB,ORO,sz=42,align='c')
    tracked(d,M,H-30,WA+' · '+IG+' · '+LEY,archivo(16,460,100),CR2,track=0.12)
    logo(b,(W-M,H-22),120,anchor='rb',white=True)
    b.save('buhos-anuncio.jpg',quality=93)

def ciegas(src):
    b=load(src); TIN=(91,26,40); G=(92,48,60)
    a=np.array(b); SH=100
    a=np.concatenate([a[SH:], a[H-SH:]],0)              # drop empty wall from the top, repeat clean floor at the bottom
    f=np.linspace(0,1,24)[:,None,None]; seam=H-SH
    a[seam:seam+24]=(a[seam-24:seam]*(1-f)+a[seam:seam+24]*f).astype(np.uint8)
    b=Image.fromarray(a); d=ImageDraw.Draw(b)
    S=128; r=bodoni(S,420); ri=bodoni(S,420,True)
    y=M+S*0.80
    draw_runs(d,M-6,y,[('Sin ',r),('etiqueta',ri),('.',r)],INK)
    sub=bodoni(33,420,True); y+=S*0.52
    d.text((M,y),'Cuatro copas tapadas, dos nuestras. Ángel le enseña',font=sub,fill=TIN,anchor='ls'); y+=41
    d.text((M,y),'a adivinar la uva, el año y la barrica.',font=sub,fill=TIN,anchor='ls')
    print('ciegas text bottom',y)
    tracked(d,M,H-150,'ÚLTIMO JUEVES DEL MES · 28 DE ENERO · 18:00',archivo(20,660,100),INK,track=0.14)
    tracked(d,M,H-122,'QUIEN MÁS ACIERTA SE LLEVA UNA BOTELLA · QUESOS Y PAN DE LA CASA',archivo(17,460,100),G,track=0.12)
    precio(d,M,H-74,'$650','POR PERSONA · 12 LUGARES · '+WEB,INK,sz=42)
    tracked(d,M,H-30,WA+' · '+IG+' · '+LEY,archivo(16,460,100),G,track=0.12)
    logo(b,(W-M,H-22),120,anchor='rb')
    b.save('ciegas-anuncio.jpg',quality=93)

if __name__=='__main__':
    import os
    for k,fn in [('corre',corre),('buhos',buhos),('ciegas',ciegas)]:
        if os.path.exists(k+'.jpg'): fn(k+'.jpg'); print('made',k)
