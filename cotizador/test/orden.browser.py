# The event page's service order must read exactly as before the texts moved to orden.js (pass the old evento.html to
# compare), and the salesperson's copy must carry no amounts. Same set-up as venta.browser.py, which leaves quotes behind.
import json, re, subprocess, sys, base64, hashlib, hmac, time
from playwright.sync_api import sync_playwright
B, KEY = 'http://localhost:8799', b'prueba-local'
b64 = lambda b: base64.urlsafe_b64encode(b).decode().rstrip('=')
def hub(app, role, email, name):
    j = json.dumps({'email': email, 'name': name, 'role': role, 'hubAdmin': False}); ts = str(int(time.time()))
    return {'X-DB-App': app, 'X-DB-User': b64(j.encode()), 'X-DB-Ts': ts, 'X-DB-Sig': b64(hmac.new(KEY, f'{ts}.{j}'.encode(), hashlib.sha256).digest())}
viejo = open(sys.argv[1]).read() if len(sys.argv) > 1 else None; mal = 0
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    lu = br.new_context(viewport={'width': 390, 'height': 844}); r = lu.request.get(B + '/', headers=hub('cotizador', 'editor', 'eventos@x.com', 'Luis Quezada'), max_redirects=0); lu.request.get(r.headers['location'])
    ids = [q['id'] for q in lu.request.get(B + '/api/quotes').json()['quotes']]
    ad = br.new_context(service_workers='block'); H = lambda: hub('velada', 'editor', 'mel@x.com', 'Melanie')
    ev = {'data': {'orden': {'especiales': 'Pastel del cliente, $3,500 pagado aparte', 'contacto': 'Ana 415', 'menu': 'Canapés · $205 p/p y agua'}, 'transporte': {}}}
    ad.request.put(f'{B}/api/events/{ids[0]}', headers={**H(), 'content-type': 'application/json'}, data=json.dumps(ev))
    def doc(html, i):
        pg = ad.new_page(); pg.on('pageerror', lambda e: print('ERROR', e))
        def ruta(rt):
            if html and '/evento' in rt.request.url and rt.request.resource_type == 'document': return rt.fulfill(body=html, content_type='text/html')
            return rt.continue_(headers={**rt.request.headers, **{k.lower(): v for k, v in H().items()}})
        pg.route('**/*', ruta); pg.goto(f'{B}/evento?id={i}'); pg.wait_for_function('C && CFG'); pg.wait_for_timeout(300); d = pg.evaluate("[docBody('orden'), docText('orden'), docBody('conta'), docBody('personal')]"); pg.close(); return d
    for i in ids:
        n = doc(None, i)
        if viejo: a = doc(viejo, i); mal += a != n; print(i, 'igual' if a == n else 'DISTINTO')
        t = lu.request.get(f'{B}/orden/{i}').text(); cuerpo = t[t.index('<body'):]; vis = re.sub(r'<style.*?</style>|<[^>]+>', ' ', cuerpo, flags=re.S)
        m = re.search(r'.{40}(\$ ?\d|presupuesto|costo|notas internas|SECRETO|margen).{30}', vis, re.S | re.I); mal += bool(m); m and print(i, 'MONTO', m.group(0))
    pg = lu.new_page(); pg.goto(f'{B}/orden/{ids[0]}'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/orden.png', full_page=True); print('ancho', pg.evaluate('document.documentElement.scrollWidth'))
    br.close()
print('TODO BIEN' if not mal else f'{mal} FALLAS'); sys.exit(bool(mal))
