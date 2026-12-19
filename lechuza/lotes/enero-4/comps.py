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


def subir(b, sh, face_from, dark):
    """Move the picture up by sh px (dropping empty wall at the top) and extend the ledge's front face to the
    bottom, darkened toward the bottom edge, so the details sit on the face like a printed caption band."""
    a=np.array(b).astype(np.float32)
    face=a[face_from+4:]; reps=int(np.ceil((sh+8)/len(face)))+1
    ext=np.concatenate([face if i%2==0 else face[::-1] for i in range(reps)],0)[:sh]
    a=np.concatenate([a[sh:], ext],0)
    y0=face_from-sh; t=np.clip((np.arange(H)-y0)/(H-y0),0,1)[:,None,None]*0.55
    a=a*(1-t)+np.array(dark,np.float32)[None,None,:]*t
    return Image.fromarray(np.clip(a,0,255).astype(np.uint8))

def ensamble(src):
    # Bodegón de laboratorio, editorial voice on the empty wall at the left
    b=subir(load('ensamble-escrita.jpg'),112,1255,(52,36,24)); d=ImageDraw.Draw(b); G=(70,62,54); CR=(242,234,220); CR2=(214,200,184)
    S=134; r=bodoni(S,420); ri=bodoni(S,420,True)
    y=M+S*0.80
    draw_runs(d,M-6,y,[('Póngale',r)],INK); y+=S*0.96
    draw_runs(d,M-6,y,[('nombre',ri),('.',r)],INK)
    sub=bodoni(32,420,True); y+=S*0.46
    for line in ['Tres vinos de la casa, probetas y pipeta.','Usted hace su ensamble, lo embotella','y le escribe la etiqueta.']:
        d.text((M,y),line,font=sub,fill=(52,44,38),anchor='ls'); y+=40
    print('ensamble text bottom',y)
    tracked(d,M,H-184,'JUEVES DE ENERO · 16:00 · DOS HORAS EN LA BODEGA',archivo(20,660,100),CR,track=0.14)
    tracked(d,M,H-154,'EL ENSAMBLE DEL MES SE SIRVE POR COPA, CON EL NOMBRE DE QUIEN LO HIZO',archivo(17,460,100),CR2,track=0.12)
    precio(d,M,H-100,'$1,600','POR PERSONA · SE LLEVA SU BOTELLA · 10 LUGARES',CR,sz=42)
    tracked(d,M,H-58,WEB+' · '+WA,archivo(16,460,100),CR2,track=0.12)
    tracked(d,M,H-32,IG+' · '+LEY,archivo(16,460,100),CR2,track=0.12)
    logo(b,(W-M,H-30),120,anchor='rb',white=True)
    b.save('ensamble-anuncio.jpg',quality=93)

def barrica(src):
    # Anatomía (museum cutaway), editorial voice reversed out of the dark cellar
    b=load(src); d=ImageDraw.Draw(b); CR=(240,232,218); CR2=(200,186,168); ORO=(217,162,27)
    S=124; r=sturdy(S); ri=sturdy(S,True)
    y=60+S*0.80
    centred(d,y,[('Antes de ser ',r),('vino',ri),('.',r)],CR)
    sub=sturdy(31,True,480,14); y+=S*0.52
    d.text((W/2,y),'La enóloga abre tres barricas y le sirve, con la pipeta,',font=sub,fill=CR2,anchor='ms'); y+=40
    d.text((W/2,y),'el mismo vino en tres momentos, junto a la botella terminada.',font=sub,fill=CR2,anchor='ms')
    print('barrica text bottom',y)
    tracked(d,W/2,H-150,'MIÉRCOLES 13 DE ENERO · 17:00 · EN LA CAVA',archivo(20,660,100),CR,track=0.14,align='c')
    tracked(d,W/2,H-122,'AL FINAL, BOTELLAS DE LA PRÓXIMA AÑADA A PRECIO DE PREVENTA',archivo(17,460,100),CR2,track=0.12,align='c')
    precio(d,W/2,H-74,'$850','POR PERSONA · 16 LUGARES · '+WEB,ORO,sz=42,align='c')
    tracked(d,M,H-30,WA+' · '+IG+' · '+LEY,archivo(16,460,100),CR2,track=0.12)
    logo(b,(W-M,H-22),120,anchor='rb',white=True)
    b.save('barrica-anuncio.jpg',quality=93)

def verjus(src):
    # Sombra, cartel voice: condensed caps and a Bodoni italic second line, in the shadow's green
    b=subir(load(src),120,1215,(40,42,26)); d=ImageDraw.Draw(b); VER=(70,78,52); G=(70,74,56); CR=(240,238,222); CR2=(206,206,184)
    mk=lambda s: archivo(s,880,62)
    s=min(fit_size(d,'TODO UVA.',mk,W-2*M),230); f=mk(s)
    y=M-8+s*0.74; d.text((M-6,y),'TODO UVA.',font=f,fill=INK,anchor='ls')
    fi=bodoni(80,460,True); d.text((M,y+80),'Nada de alcohol.',font=fi,fill=VER,anchor='ls')
    print('verjus caps',s,'italic',y+80)
    tracked(d,M,H-170,'SÁBADOS DE ENERO · 12:00 · HORA Y MEDIA EN LA BARRA',archivo(20,660,100),CR,track=0.14)
    tracked(d,M,H-140,'TRES BEBIDAS CON NUESTRO VERJUS · SE LLEVA LA BOTELLA Y LAS RECETAS',archivo(17,460,100),CR2,track=0.12)
    precio(d,M,H-86,'$750','POR PERSONA · 16 LUGARES · '+WEB,CR,sz=42)
    tracked(d,M,H-40,WA+' · '+IG,archivo(16,460,100),CR2,track=0.12)
    logo(b,(W-M,H-30),120,anchor='rb',white=True)
    b.save('verjus-anuncio.jpg',quality=93)

if __name__=='__main__':
    import os
    for k,fn in [('ensamble',ensamble),('barrica',barrica),('verjus',verjus)]:
        if os.path.exists(k+'.jpg'): fn(k+'.jpg'); print('made',k)
