# Three more January ads: La mesa de la enóloga, Cocina invitada, Mañana de propósitos.
import sys; sys.path.insert(0,'../../tipo')
from kit import *
from PIL import Image, ImageDraw, ImageFont
import numpy as np, cv2
W,H=1080,1350; M=84
INK=(20,18,16)
WEB='DOSBUHOS.COM'; WA='WHATSAPP 415 124 7583'; IG='@VINEDODOSBUHOS'; LEY='EVITE EL EXCESO'
HAND=CAVEAT

def load(p): return Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS)
def tw(d,text,font,track): return sum(d.textlength(c,font=font) for c in text)+track*font.size*(len(text)-1)
def sturdy(size, italic=False, w=500, opsz=30):
    f=ImageFont.truetype(BODI if italic else BOD, size); f.set_variation_by_axes([w, opsz]); return f

def head(S, italic=False): return sturdy(S, italic, 440, 44)   # display Bodoni with hairlines that survive at 1080 px

def graphite(img, mask, colour=(58,56,58), strength=0.85, seed=1):
    """Multiply a pencil mask onto the paper: grainy, slightly broken strokes, the paper's light kept."""
    a=np.array(mask).astype(np.float32)/255
    g=cv2.GaussianBlur(np.random.default_rng(seed).random(a.shape).astype(np.float32),(0,0),1.0)
    a=a*np.clip(0.62+1.6*(g-0.5),0.4,1.0); a=cv2.GaussianBlur(a,(0,0),0.6)
    im=np.array(img).astype(np.float32); k=(a*strength)[...,None]
    im=im*(1-k)+im*(np.array(colour,np.float32)/255)[None,None,:]*k
    return Image.fromarray(np.clip(im,0,255).astype(np.uint8))

def shift_paper(b, sh, strip_from):
    """Move the picture up sh px; fill the bottom with the plain paper below strip_from, mirrored."""
    a=np.array(b); strip=a[strip_from:]; reps=int(np.ceil(sh/len(strip)))+1
    ext=np.concatenate([strip[::-1] if i%2==0 else strip for i in range(reps)],0)[:sh]
    return Image.fromarray(np.concatenate([a[sh:],ext],0))

# ---------------------------------------------------------------- La mesa de la enóloga
def mesa():
    SH=120
    b=shift_paper(load('mesa.jpg'),SH,1262); d=ImageDraw.Draw(b)
    S=150; r=head(S); ri=head(S,True)
    y=M+S*0.78
    draw_runs(d,M-6,y,[('Doce ',r),('lugares',ri),('.',r)],INK)
    sub=bodoni(31,430,True); y+=S*0.38
    for line in ['Una comida larga de cinco tiempos en la cava,','con la enóloga en la cabecera.']:
        y+=40; d.text((M,y),line,font=sub,fill=(52,46,42),anchor='ls')
    print('mesa headline bottom',y,'plan top',473-SH)
    # pencil layer: leader to the head of the table, and the drawing's title block
    pm=Image.new('L',(W,H),0); p=ImageDraw.Draw(pm)
    lab=archivo(12,640,100); hx,hy=566,612-SH; lx,ly=664,590-SH
    p.line([(hx,hy),(lx-6,ly-4)],fill=255,width=1); p.ellipse((hx-3,hy-3,hx+3,hy+3),fill=255)
    tracked(p,lx,ly,'LA ENÓLOGA',lab,255,track=0.16)
    X0,X1,Y0,Y1=M,W-M,1146,1312; XA,XB=600,866; YR=1268
    p.rectangle((X0,Y0,X1,Y1),outline=255,width=2)
    p.line([(XA,Y0),(XA,YR)],fill=255,width=1); p.line([(XB,Y0),(XB,YR)],fill=255,width=1); p.line([(X0,YR),(X1,YR)],fill=255,width=1)
    tiny=archivo(10,560,100)
    tracked(p,X0+14,Y0+20,'COMIDA EN LA CAVA',tiny,255,track=0.2)
    tracked(p,X0+14,Y0+52,'LA MESA DE LA ENÓLOGA',archivo(24,780,100),255,track=0.12)
    tracked(p,X0+14,Y0+80,'JUEVES 21 DE ENERO · 14:00 A 17:00',archivo(16,640,100),255,track=0.12)
    tracked(p,X0+14,Y0+104,'CADA INVITADO SE LLEVA UNA BOTELLA DE LA MESA',archivo(13,560,100),255,track=0.12)
    tracked(p,XA+14,Y0+20,'PREPAGO',tiny,255,track=0.2)
    tracked(p,XA+14,Y0+104,'POR PERSONA · 12 LUGARES',archivo(13,560,100),255,track=0.12)
    tracked(p,XB+14,Y0+20,'ESC. 1:50',tiny,255,track=0.2)
    tracked(p,X0+14,YR+28,' · '.join([WEB,WA,IG,LEY]),archivo(13,560,100),255,track=0.14)
    b=graphite(b,pm,strength=0.88,seed=3); d=ImageDraw.Draw(b)
    d.text((XA+14,Y0+80),'$3,200',font=sturdy(52,False,520,11),fill=(40,36,34),anchor='ls')
    lg=Image.new('RGB',(W,H),(255,255,255)); logo(lg,(XB+(X1-XB-104)/2,Y0+54),104,anchor="lt",black=True)
    k=np.clip((1-np.array(lg.convert('L')).astype(np.float32)/255)*0.85,0,1)[...,None]
    o=np.array(b).astype(np.float32); o=o*(1-k)+o*(np.array((52,50,52),np.float32)/255)[None,None,:]*k
    Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save('mesa-anuncio.jpg',quality=93)

# ---------------------------------------------------------------- Cocina invitada
def mandiles():
    b=load('mandiles.jpg'); d=ImageDraw.Draw(b)
    IND=(35,57,107); G=(58,54,50)
    S=124; r=head(S); ri=head(S,True)
    y=M+30+S*0.78
    draw_runs(d,M-6,y,[('A cuatro ',r),('manos',ri),('.',r)],INK)
    sub=bodoni(30,430,True)
    for line in ['Un viernes al mes, un chef invitado cocina con el nuestro.','Cinco tiempos, y la enóloga sirve un vino con cada uno.']:
        y+=62 if line.startswith('Un') else 40; d.text((M,y),line,font=sub,fill=(52,46,42),anchor='ls')
    print('mandiles sub bottom',y)
    # left column: when and what
    yl=600
    for txt,f,gap in [('VIERNES',archivo(22,760,100),32),('29 DE ENERO',archivo(22,760,100),32),('19:00 A 22:30',archivo(22,760,100),52),
                      ('CINCO TIEMPOS',archivo(15,600,100),24),('CON LA HUERTA',archivo(15,600,100),24),('Y NUESTROS VINOS',archivo(15,600,100),40),
                      ('LA RECETA DE UN',archivo(15,600,100),24),('PLATO, FIRMADA POR',archivo(15,600,100),24),('LOS DOS CHEFS',archivo(15,600,100),24)]:
        tracked(d,M,yl,txt,f,G,track=0.14); yl+=gap
    print('left column bottom',yl)
    # right column: price and contact, right aligned
    XR=W-M; yr=980
    f=sturdy(56,False,520,11); d.text((XR,yr),'$2,600',font=f,fill=INK,anchor='rs'); yr+=34
    for txt in ['POR PERSONA','PREPAGO · 40 LUGARES']:
        tracked(d,XR,yr,txt,archivo(15,640,100),G,track=0.14,align='r'); yr+=24
    yr+=26
    for txt in [WEB,'WHATSAPP','415 124 7583',IG,LEY]:
        tracked(d,XR,yr,txt,archivo(15,560,100),G,track=0.14,align='r'); yr+=24
    print('right column bottom',yr)
    logo(b,(M,1286),116,anchor='lb',black=True)
    b.save('mandiles-anuncio.jpg',quality=93)

# ---------------------------------------------------------------- Mañana de propósitos
def cuaderno():
    b=load('cuaderno.jpg')
    # pencil on the right page (page x 562-966, y 488-1092; the pencil runs (886,689)->(703,1064))
    S4=4; X0,Y0,WW,HH=560,500,400,360
    can=Image.new('L',(WW*S4,HH*S4),0); c=ImageDraw.Draw(can)
    def cav(sz,w=480):
        f=ImageFont.truetype(HAND,sz*S4); f.set_variation_by_axes([w]); return f
    rows=[('Este año:',cav(42,520),46,50),('1. Menos prisa.',cav(39),50,106),('2. Más mañanas así.',cav(38),52,160),('3.',cav(39),54,216)]
    for txt,f,x,yb in rows:
        c.text((x*S4,yb*S4),txt,font=f,fill=255,anchor='ls')
        ww=c.textlength(txt,font=f)/S4; xe=X0+x+ww; ytop=Y0+yb-30; pen=886-0.488*(ytop-689)-12
        print(f'{txt!r}: ends x {xe:.0f}, pencil edge at that height {pen:.0f}')
    can=can.rotate(-1.2,resample=Image.BICUBIC,center=(0,0)).resize((WW,HH),Image.LANCZOS)
    mask=Image.new('L',(W,H),0); mask.paste(can,(X0,Y0))
    b=graphite(b,mask,colour=(64,62,64),strength=0.74,seed=7); d=ImageDraw.Draw(b)
    S=132; r=head(S); ri=head(S,True)
    y=M+S*0.78
    draw_runs(d,M-6,y,[('Escriba ',r),('el año',ri),('.',r)],INK)
    sub=bodoni(30,440,True)
    for line in ['Yoga suave entre las vides, una hora en la capilla','para escribir sus propósitos y una comida de la huerta.']:
        y+=58 if line.startswith('Yoga') else 40; d.text((M,y),line,font=sub,fill=(44,38,34),anchor='ls')
    print('cuaderno sub bottom',y)
    G=(52,46,42); yd=1150
    tracked(d,M,yd,'DOMINGOS DE ENERO · 9:30 A 12:30',archivo(19,720,100),INK,track=0.14); yd+=54
    f=sturdy(50,False,520,11); d.text((M,yd),'$950',font=f,fill=INK,anchor='ls')
    tracked(d,M+d.textlength('$950',font=f)+14,yd,'POR PERSONA · 20 LUGARES',archivo(15,640,100),G,track=0.14); yd+=32
    tracked(d,M,yd,'SE LLEVA EL CUADERNO · EL VINO ES OPCIONAL',archivo(15,560,100),G,track=0.14); yd+=34
    for txt in [WEB+' · '+WA, IG+' · '+LEY]:
        tracked(d,M,yd,txt,archivo(14,560,100),G,track=0.14); yd+=22
    print('cuaderno details bottom',yd)
    logo(b,(W-M,H-30),104,anchor='rb',black=True)
    b.save('cuaderno-anuncio.jpg',quality=93)

if __name__=='__main__':
    for n in (sys.argv[1:] or ['mesa','mandiles','cuaderno']): globals()[n]()
