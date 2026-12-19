import sys; sys.path.insert(0,'../../tipo')
from kit import *
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont
import numpy as np
W,H=1080,1350; M=84
INK=(20,18,16)
WEB='DOSBUHOS.COM'; WA='WHATSAPP 415 124 7583'; IG='@VINEDODOSBUHOS'; LEY='EVITE EL EXCESO'
def precio(d, x, y, monto, nota, fill, sz=46, align='l', italic=False):
    # price in Bodoni, its note in tracked caps on the same baseline
    f=ImageFont.truetype(BODI if italic else BOD, sz); f.set_variation_by_axes([520, 11])   # low optical size: sturdy hairlines, so the $ reads
    nf=archivo(18,600,100)
    wn=sum(d.textlength(c,font=nf) for c in nota)+0.12*18*(len(nota)-1); w=d.textlength(monto,font=f)+16+wn
    if align=='c': x-=w/2
    d.text((x,y),monto,font=f,fill=fill,anchor='ls'); tracked(d,x+d.textlength(monto,font=f)+16,y,nota,nf,fill,track=0.12)
    return w
def load(p): return Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS)

# 1 · ROSCA — Bodegón de estudio, editorial voice. The bottle and flute are in the photo; our real Espontáneo
#     label is wrapped onto the bottle's blank label by etiqueta.py
b=load('rosca-v6-etiqueta.jpg')
d=ImageDraw.Draw(b)
S=124; r=bodoni(S,420); ri=bodoni(S,420,True)
y=M+S*0.84
draw_runs(d,M-4,y,[('¿Le salió',r)],INK); y+=S*0.98
draw_runs(d,M-4,y,[('el ',r),('niño',ri),('?',r)],INK)
dk=bodoni(33,420,True); y+=S*0.46
d.text((M,y),'Si le sale, los tamales de la Candelaria',font=dk,fill=(52,44,38),anchor='ls'); y+=42
d.text((M,y),'van por nuestra cuenta.',font=dk,fill=(52,44,38),anchor='ls'); y+=50
tracked(d,M,y,'DEL 2 AL 6 DE ENERO',archivo(20,640,100),INK,track=0.14)
tracked(d,M,y+31,'DESPUÉS DE CADA VISITA',archivo(20,440,100),(70,62,54),track=0.14)
wl=tracked(d,M,y+62,'ROSCA Y NUESTRO PET-NAT',archivo(20,440,100),(70,62,54),track=0.14)
print('rosca text bottom',y+62,'widest data',M+wl)
CR=(242,234,220); CR2=(214,204,190)
precio(d,M,H-118,'$750','POR PERSONA · VISITA GUIADA Y CATA',CR)
tracked(d,M,H-78,'RESERVA EN '+WEB+' · '+WA,archivo(18,600,100),CR,track=0.12)
tracked(d,M,H-48,IG+' · '+LEY,archivo(18,420,100),CR2,track=0.12)
logo(b,(W-M,H-44),170,anchor='rb',white=True)
b.save('rosca-anuncio.jpg',quality=93)

# 2 · CATA MADRUGADORA — Sustitución, cartel voice: the type says "LA CATA DE LAS" and the two glasses are the 11
b=load('madrugadora.jpg'); d=ImageDraw.Draw(b)
mk=lambda s: archivo(s,880,62)
L1,L2='LA CATA','DE LAS'
s=min(fit_size(d,L1,mk,W-2*M),fit_size(d,L2,mk,W-2*M),232)
f=mk(s); y=66+s*0.72
d.text((W/2,y),L1,font=f,fill=INK,anchor='ms'); y+=s*0.86
d.text((W/2,y),L2,font=f,fill=INK,anchor='ms')
print('madrugadora cap size',s,'line2 baseline',y)
f2=archivo(44,860,62); d.text((W/2,H-148),'$705  ·  ANTES  $940',font=f2,fill=INK,anchor='ms')
tracked(d,W/2,H-110,'JUEVES Y VIERNES · 11:00 Y 12:00 · EL VIÑEDO SIN GENTE',archivo(18,600,100),INK,track=0.12,align='c')
tracked(d,W/2,H-80,'RESERVA EN '+WEB+' · '+WA,archivo(18,600,100),(70,72,76),track=0.12,align='c')
tracked(d,M,H-34,IG+' · '+LEY,archivo(18,420,100),(70,72,76),track=0.12)
logo(b,(W-M,H-26),118,anchor='rb')
b.save('madrugadora-anuncio.jpg',quality=93)

# 3 · JUEVES DE HUERTA — Lámina naturalista, editorial voice on the empty paper
b=load('huerta.jpg'); d=ImageDraw.Draw(b)
S=124; r=bodoni(S,420); ri=bodoni(S,420,True)
y=M-6+S*0.84
draw_runs(d,M-4,y,[('Jueves',r)],INK); y+=S*0.98
draw_runs(d,M-4,y,[('de ',r),('huerta',ri),('.',r)],INK)
y+=S*0.50
tracked(d,M,y,'CADA JUEVES · 12:30 A 15:00 · EN LA HUERTA',archivo(20,640,100),INK,track=0.14)
tracked(d,M,y+30,'SE CORTA CON EL COCINERO Y SE COME ESE DÍA',archivo(20,440,100),(78,68,56),track=0.14)
tracked(d,M,y+60,'TRES TIEMPOS Y UNA COPA DE NUESTRO MOSAICO BLANCO',archivo(20,440,100),(78,68,56),track=0.14)
print('huerta text bottom',y+60)
precio(d,M,H-64,'$1,150','POR PERSONA · 12 LUGARES · '+WEB,INK,sz=42)
tracked(d,M,H-30,WA+' · '+IG,archivo(18,420,100),(78,68,56),track=0.12)
tracked(d,W-M,M+62,LEY,archivo(18,420,100),(78,68,56),track=0.12,align='r')
logo(b,(W-M,M-10),150,anchor='rt')
b.save('huerta-anuncio.jpg',quality=93)

# side by side
w,h=480,600; pad=24
B=Image.new('RGB',(pad+3*(w+pad),h+2*pad),(238,234,226))
for k,p in enumerate(['rosca-anuncio.jpg','madrugadora-anuncio.jpg','huerta-anuncio.jpg']):
    B.paste(Image.open(p).resize((w,h),Image.LANCZOS),(pad+k*(w+pad),pad))
B.save('enero-tres.jpg',quality=90)
