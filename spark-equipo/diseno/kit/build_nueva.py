# Builds the frames of the 16 Dec round (fn.py) the way build_final.py builds the canvas: one .dc.html per frame in out/,
# its height, a screenshot in out/shots/, and the measured audit (overflow at 360 and 390 on the phone, 1024 and 1366 on the
# computer; buttons under 44 px on the phone).   python3 build_nueva.py [frame ...]
import os, sys, json, re
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import fl, fn
OUT = os.path.join(AQUI, 'out'); SHOT = os.path.join(OUT, 'shots')
os.makedirs(SHOT, exist_ok=True)
GLINK = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;display=swap">'
FD = 'file://' + os.path.normpath(os.path.join(AQUI, '..', 'ref', 'fonts')) + '/'
LOCAL = ('<style>'
         f'@font-face{{font-family:"Archivo";font-style:normal;font-weight:100 900;font-stretch:62% 125%;src:url({FD}archivo-latin-standard-normal.woff2)}}'
         f'@font-face{{font-family:"Bodoni Moda";font-style:normal;font-weight:400 900;src:url({FD}bodoni-moda-latin-standard-normal.woff2)}}'
         '</style>')
localize = lambda html: html.replace(GLINK, LOCAL)
from playwright.sync_api import sync_playwright

FOTO = re.compile(r'__FOTO_([\w-]+)__')
local = lambda h: FOTO.sub(lambda m: f'vinos/{m.group(1)}.jpg', h)
publica = lambda h: FOTO.sub(lambda m: f'/_blob/{fn.FOTO_ID[m.group(1)]}', h)
only = set(sys.argv[1:])
sizes = json.load(open(AQUI + '/alturas_n.json')) if os.path.exists(AQUI + '/alturas_n.json') else {}
AUDIT = """(() => { const out = { ov: document.documentElement.scrollWidth - innerWidth, small: [] };
  if (innerWidth < 500) for (const b of document.querySelectorAll('x-dc button, x-dc a, x-dc label')) { const r = b.getBoundingClientRect();
    if (r.width && r.height && (r.height < 43.5 || r.width < 43.5) && !b.closest('[aria-hidden]')) out.small.push(Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + b.textContent.trim().slice(0, 30)); }
  return out; })()"""

with sync_playwright() as p:
    b = p.chromium.launch()

    def build(html, w, name, floor, otros):
        tmp = f'{OUT}/_{name}.html'
        open(tmp, 'w').write(local(localize(html)).replace('__H__', '0').replace('__PH__', '900'))
        pg = b.new_page(viewport={'width': w, 'height': 900})
        pg.goto('file://' + tmp); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(600)
        h = max(floor, int(pg.evaluate("Math.ceil(document.querySelector('x-dc > div').getBoundingClientRect().height)")))
        a = pg.evaluate(AUDIT)
        res = {w: a['ov']}
        for ow in otros:
            # the phone frame is drawn 390 wide: at 360 it is measured fluid, as the app is
            if ow < 390:
                open(tmp, 'w').write(local(localize(html)).replace('width: 390px;', 'width: 100%;').replace('__H__', '0').replace('__PH__', '900')); pg.goto('file://' + tmp)
            pg.set_viewport_size({'width': ow, 'height': 900}); pg.wait_for_timeout(250); res[ow] = pg.evaluate(AUDIT)['ov']
        final = html.replace('__H__', str(h)).replace('__PH__', str(h))
        open(f'{OUT}/{name}.dc.html', 'w').write(publica(final))
        open(tmp, 'w').write(local(localize(final)))
        pg.goto('file://' + tmp); pg.set_viewport_size({'width': w, 'height': h}); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(500)
        pg.screenshot(path=f'{SHOT}/{name}.png', full_page=True)
        pg.close(); os.remove(tmp)
        print(name, h, 'overflow', res, ('small: ' + '; '.join(a['small'][:6])) if a['small'] else '')
        return h

    for name, f in fn.PHONES.items():
        if only and name not in only: continue
        t, body = f(); sizes[name] = [390, build(fl.pdoc(t, body), 390, name, 844, [360])]
    for name, f in fn.DESKS.items():
        if only and name not in only: continue
        sizes[name] = [1366, build(f(), 1366, name, 0, [1024])]
    b.close()
json.dump(sizes, open(AQUI + '/alturas_n.json', 'w'), indent=1)
