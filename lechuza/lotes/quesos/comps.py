# Dos cavas: wine and cheese with Cava Bocanegra (Tequisquiapan, Querétaro). Mock-up for Eric, 20 Dec 2026; the date,
# time, price and seats are placeholders. Run from this folder: python3 comps.py
import sys; sys.path.insert(0, '../../tipo')
from kit import *
from PIL import Image, ImageDraw, ImageFont

W, H, M = 1080, 1350, 84
INK = (24, 20, 17); G = (52, 44, 38)
WEB, WA, IG, LEY = 'DOSBUHOS.COM', 'WHATSAPP 415 124 7583', '@VINEDODOSBUHOS', 'EVITE EL EXCESO'

def sturdy(size, italic=False, w=440, opsz=44):
    f = ImageFont.truetype(BODI if italic else BOD, size); f.set_variation_by_axes([w, opsz]); return f

b = Image.open('quesos.png').convert('RGB').resize((W, H), Image.LANCZOS); d = ImageDraw.Draw(b)

# headline over the empty wall, one italic word: the picture shows the two cellars, the headline names them
S = 150; y = M + S * 0.78
draw_runs(d, M - 6, y, [('Dos ', sturdy(S)), ('cavas', sturdy(S, True)), ('.', sturdy(S))], INK)
sub = bodoni(31, 430, True); y += S * 0.36
for line in ['Cava Bocanegra trae los quesos que madura bajo tierra',
             'en Tequisquiapan; nosotros abrimos los vinos de la nuestra.',
             'Cinco quesos, cinco vinos, una tarde.']:
    y += 41; d.text((M, y), line, font=sub, fill=(52, 46, 42), anchor='ls')
print('subline bottom', y)

# the details on the floor, left: when and what; right: price; bottom: closing block and logo
yl = 1140
tracked(d, M, yl, 'SÁBADO 23 DE ENERO · 13:00 A 16:00', archivo(22, 760, 100), INK, track=0.12); yl += 32
for t in ['EN LA CAVA DE DOS BÚHOS', 'CINCO QUESOS DE CAVA BOCANEGRA', 'CON CINCO VINOS DE LA CASA']:
    tracked(d, M, yl, t, archivo(15, 620, 100), G, track=0.14); yl += 24
XR = W - M
d.text((XR, 1170), '$1,450', font=sturdy(56, False, 520, 11), fill=INK, anchor='rs')
tracked(d, XR, 1200, 'POR PERSONA · 24 LUGARES', archivo(15, 640, 100), G, track=0.14, align='r')
tracked(d, M, 1300, ' · '.join([WEB, WA, IG, LEY]), archivo(14, 600, 100), G, track=0.14)
logo(b, (XR, 1306), 118, anchor='rb', black=True)
b.save('quesos-anuncio.jpg', quality=93)
print('saved')
