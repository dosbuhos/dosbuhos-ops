# Rebuilds the sheet of graded ads that Pulso's flyer maker shows Claude as the bar
# (reservaciones/diseno/app/flyer/ejemplos.jpg, published to public/n/flyer/ by diseno/publica.mjs; this writes both): the fifteen January finals, five across, in the order src/flyer.js names
# them (HOJA). Run from the repo root after changing an ad in lotes/:  python3 lechuza/hoja-ejemplos.py
from PIL import Image
L = 'lechuza/lotes/'
ORDEN = ['enero-1/rosca', 'enero-1/madrugadora', 'enero-1/huerta', 'enero-2/poda', 'enero-2/vermut', 'enero-2/capilla', 'enero-3/corre', 'enero-3/buhos',
         'enero-3/ciegas', 'enero-4/ensamble', 'enero-4/barrica', 'enero-4/verjus', 'enero-5/mesa', 'enero-5/mandiles', 'enero-5/cuaderno']
hoja = Image.new('RGB', (360 * 5, 450 * 3), (255, 255, 255))
for i, f in enumerate(ORDEN):
    ruta = L + f + ('-anuncio-v2.jpg' if f.endswith('barrica') else '-anuncio.jpg')
    hoja.paste(Image.open(ruta).convert('RGB').resize((360, 450), Image.LANCZOS), ((i % 5) * 360, (i // 5) * 450))
for destino in ('reservaciones/diseno/app/flyer/ejemplos.jpg', 'reservaciones/public/n/flyer/ejemplos.jpg'):
    hoja.save(destino, quality=86); print(destino, 'written')
