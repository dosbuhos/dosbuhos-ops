import sys; sys.path.insert(0,'../../tipo')
from kit import *
from PIL import Image, ImageDraw, ImageFont
import numpy as np
W,H=1080,1350; M=84
INK=(20,18,16)
WEB='DOSBUHOS.COM'; WA='WHATSAPP 415 124 7583'; IG='@VINEDODOSBUHOS'; LEY='EVITE EL EXCESO'
def load(p): return Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS)
def precio(d, x, y, monto, nota, fill, sz=46, align='l'):
    f=ImageFont.truetype(BOD, sz); f.set_variation_by_axes([520, 11])
    nf=archivo(18,600,100)
    wn=sum(d.textlength(c,font=nf) for c in nota)+0.12*18*(len(nota)-1); w=d.textlength(monto,font=f)+16+wn
    if align=='c': x-=w/2
    if align=='r': x-=w
    d.text((x,y),monto,font=f,fill=fill,anchor='ls'); tracked(d,x+d.textlength(monto,font=f)+16,y,nota,nf,fill,track=0.12)
    return w

# 1 · PODA DE INVIERNO — Grabado voice: condensed caps in the print's ink, second line in Bodoni italic, in the ink of the fire
TER=(196,80,42)
b=load('poda.jpg'); d=ImageDraw.Draw(b)
mk=lambda s: archivo(s,880,62)
s=min(fit_size(d,'PODA',mk,560),250); f=mk(s)
y=M-10+s*0.74
d.text((M-6,y),'PODA',font=f,fill=INK,anchor='ls')
fi=bodoni(92,460,True); y2=y+86
d.text((M,y2),'de invierno',font=fi,fill=TER,anchor='ls')
print('poda caps',s,'baseline',y,'italic',y2)
# details in the plain paper at the bottom
G=(70,62,54)
tracked(d,M,H-184,'SÁBADOS DE ENERO Y FEBRERO · 10:30 A 14:00',archivo(20,660,100),INK,track=0.14)
tracked(d,M,H-154,'PODA CON EL EQUIPO DEL VIÑEDO · COMIDA AL FUEGO DE SARMIENTOS',archivo(18,460,100),G,track=0.12)
precio(d,M,H-98,'$1,400','POR PERSONA · TEMPRANILLO 1524 EN LA MESA · 16 LUGARES',INK,sz=40)
tracked(d,M,H-62,WEB+' · '+WA,archivo(17,460,100),G,track=0.12)
tracked(d,M,H-36,IG+' · '+LEY,archivo(17,460,100),G,track=0.12)
logo(b,(W-M,H-30),150,anchor='rb')
b.save('poda-anuncio.jpg',quality=93)

# 2 · TARDE DE VERMUT — Anatomía/editorial voice on the mustard: Bodoni headline, numbered labels on the three bands
b=load('vermut.jpg'); d=ImageDraw.Draw(b)
S=150; r=bodoni(S,420); ri=bodoni(S,420,True)
y=M+S*0.80
draw_runs(d,M-6,y,[('Partes',r)],INK); y+=S*0.96
draw_runs(d,M-6,y,[('iguales',ri),('.',r)],INK)
sub=bodoni(34,420,True); y+=S*0.44
d.text((M,y),'Michael le enseña el Negroni con nuestro vermut.',font=sub,fill=(40,30,14),anchor='ls'); y+=42
d.text((M,y),'Usted lo prepara, y se lleva la botella.',font=sub,fill=(40,30,14),anchor='ls'); y+=48
tracked(d,M,y,'DOMINGOS 10 Y 24 DE ENERO · 16:00 · BARRA DEL PATIO',archivo(20,660,100),INK,track=0.14)
print('vermut text bottom',y)
# the three bands, measured on the image: gin, bitter, vermouth (each a third)
a=np.array(b).astype(int)
col=a[:, 540]; xs=None
red=(col[:,0]>150)&(col[:,1]<60)
rows=np.nonzero(red)[0]; r0,r1=rows.min(),rows.max()
band=r1-r0
gin=(r0-band//2); ver=(r1+band//2)
glass_left=np.nonzero(np.abs(a[(r0+r1)//2,:,:]-a[(r0+r1)//2,200,:]).max(axis=1)>40)[0].min()
print('bands', gin, (r0+r1)//2, ver, 'glass left', glass_left)
lf=archivo(17,640,100); nf=bodoni(28,460,True)
for k,(yy,txt) in enumerate([(gin,'GINEBRA'),((r0+r1)//2,'BITTER'),(ver,'NUESTRO VERMUT')]):
    d.text((M+8,yy+9),str(k+1),font=nf,fill=INK,anchor='ms')           # the numbers in one column at the margin
    wt=tracked(d,M+30,yy+6,txt,lf,INK,track=0.09)
    d.line([(M+40+wt+12,yy),(glass_left-6,yy)],fill=INK,width=1)        # a hairline from the word to its band
precio(d,M,H-76,'$750','POR PERSONA · TRES TRAGOS Y BOTANAS · 12 LUGARES',INK,sz=44)
tracked(d,M,H-40,WEB+' · '+WA+' · '+IG,archivo(17,460,100),(52,40,18),track=0.12)
tracked(d,M,H-16,LEY,archivo(15,460,100),(52,40,18),track=0.12)
logo(b,(W-M,H-24),140,anchor='rb')
b.save('vermut-anuncio.jpg',quality=93)

# 3 · VINO Y LUZ EN LA CAPILLA — Foto real, un solo cambio; editorial voice in the night sky, details on the dark lawn
CR=(240,232,218); CR2=(196,190,182); ORO=(233,165,75)
b=load('capilla2.jpg'); d=ImageDraw.Draw(b)
# light on dark: a sturdier optical size, so Bodoni's hairlines (the v, the i) don't vanish into the sky
S=116
r=ImageFont.truetype(BOD,S); r.set_variation_by_axes([500,30]); ri=ImageFont.truetype(BODI,S); ri.set_variation_by_axes([500,30])
def centred(y, runs, fill):
    w=runs_width(d, runs); draw_runs(d, (W-w)/2, y, runs, fill)
y=56+S*0.78
centred(y,[('Cuatro vinos,',r)],CR); y+=S*0.98
centred(y,[('cuatro ',r),('luces',ri),('.',r)],CR)
sub=ImageFont.truetype(BODI,31); sub.set_variation_by_axes([480,14]); y+=S*0.53
d.text((W/2,y),'Una cata dentro de la capilla, con la proyección de Contemplo.',font=sub,fill=CR2,anchor='ms')
print('capilla headline bottom',y)
yb=H-170
tracked(d,W/2,yb,'VIERNES · 19:00 Y 20:15 · 20 LUGARES POR SESIÓN',archivo(20,660,100),CR,track=0.14,align='c')
precio(d,W/2,yb+56,'$750','POR PERSONA · CUATRO VINOS',ORO,sz=42,align='c')
tracked(d,W/2,yb+96,WEB+' · '+WA+' · '+IG,archivo(17,460,100),CR2,track=0.12,align='c')
tracked(d,M,H-28,LEY,archivo(15,460,100),CR2,track=0.12)
logo(b,(W-M,H-22),130,anchor='rb',white=True)
b.save('capilla-anuncio.jpg',quality=93)
