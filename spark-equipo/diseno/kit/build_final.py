# Builds every frame of the canvas from the kit: one .dc.html per frame in out/ (the format the Design canvas takes), its
# measured height in alturas.json and a screenshot in out/shots/. Needs Playwright for Python.
#   python3 build_final.py [frame ...]
import os, sys, json
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import fl
from marcos import PHONES, DESKS
from playwright.sync_api import sync_playwright

OUT = os.path.join(AQUI, 'out')
SHOT = os.path.join(OUT, 'shots')
os.makedirs(OUT, exist_ok=True); os.makedirs(SHOT, exist_ok=True)

BOARDS = {}
try:
    import fb
    BOARDS = fb.BOARDS
except ImportError:
    pass

GLINK = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;display=swap">'
FD = 'file://' + os.path.normpath(os.path.join(AQUI, '..', 'ref', 'fonts')) + '/'
LOCAL = ('<style>'
         f'@font-face{{font-family:"Archivo";font-style:normal;font-weight:100 900;font-stretch:62% 125%;src:url({FD}archivo-latin-standard-normal.woff2)}}'
         f'@font-face{{font-family:"Bodoni Moda";font-style:normal;font-weight:400 900;src:url({FD}bodoni-moda-latin-standard-normal.woff2)}}'
         '</style>')


def localize(html):
    # The published file loads the fonts from Google; the local check uses the same font files from disk.
    assert GLINK in html
    return html.replace(GLINK, LOCAL)


only = set(sys.argv[1:])
sizes = {}
if os.path.exists(AQUI + '/alturas.json'):
    sizes = json.load(open(AQUI + '/alturas.json'))

with sync_playwright() as p:
    b = p.chromium.launch()

    def measure(html, w, name, floor=0, shot=True):
        tmp = f'{OUT}/_{name}.html'
        open(tmp, 'w').write(localize(html).replace('__H__', '0').replace('__PH__', '900'))
        pg = b.new_page(viewport={'width': w, 'height': 900})
        pg.goto('file://' + tmp); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(700)
        nf = pg.evaluate("[...document.fonts].filter(f => f.status == 'loaded').length")
        assert nf >= 1, 'fonts not loaded'
        h = int(pg.evaluate("Math.ceil(document.querySelector('x-dc > div').getBoundingClientRect().height)"))
        ov = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        clip = pg.evaluate("""[...document.querySelectorAll('x-dc *')].filter(e => e.scrollWidth > e.clientWidth + 1 && ['auto','scroll','hidden'].includes(getComputedStyle(e).overflowX)).map(e => e.tagName + ':' + e.textContent.trim().slice(0, 40))""")
        if clip:
            print('   CLIPPED', name, clip[:4])
        h = max(h, floor)
        final = html.replace('__H__', str(h)).replace('__PH__', str(h))
        open(f'{OUT}/{name}.dc.html', 'w').write(final)
        if shot:
            open(tmp, 'w').write(localize(final))
            pg.goto('file://' + tmp); pg.set_viewport_size({'width': w, 'height': h}); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(500)
            pg.screenshot(path=f'{SHOT}/{name}.png', full_page=True)
        pg.close(); os.remove(tmp)
        return h, ov

    for name, fn in PHONES.items():
        if only and name not in only:
            continue
        title, body = fn()
        h, ov = measure(fl.pdoc(title, body), 390, name, 844)
        sizes[name] = [390, h]; print(name, h, 'overflow', ov)
    for name, fn in DESKS.items():
        if only and name not in only:
            continue
        h, ov = measure(fn(), 1366, name)
        sizes[name] = [1366, h]; print(name, h, 'overflow', ov)
    for name, (fn, w) in BOARDS.items():
        if only and name not in only:
            continue
        title, body = fn()
        h, ov = measure(fl.bdoc(title, body, w), w, name)
        sizes[name] = [w, h]; print(name, h, 'overflow', ov)
    b.close()
json.dump(sizes, open(AQUI + '/alturas.json', 'w'), indent=1)
