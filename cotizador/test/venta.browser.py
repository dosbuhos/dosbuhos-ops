# Eric's page and the salesperson's page must quote the same event to the same peso, and a quote saved by the
# salesperson must carry the same internal numbers as one saved by Eric. Same set-up as sesion.test.mjs, plus Playwright.
import base64, hashlib, hmac, json, re, sys, time, urllib.parse
from playwright.sync_api import sync_playwright
B, KEY = 'http://localhost:8799', b'prueba-local'
b64 = lambda b: base64.urlsafe_b64encode(b).decode().rstrip('=')
def hub(role, email, name, adm=False):
    j = json.dumps({'email': email, 'name': name, 'role': role, 'hubAdmin': adm}); ts = str(int(time.time()))
    return {'X-DB-App': 'cotizador', 'X-DB-User': b64(j.encode()), 'X-DB-Ts': ts, 'X-DB-Sig': b64(hmac.new(KEY, f'{ts}.{j}'.encode(), hashlib.sha256).digest())}
BASE = {'cv_cliente': 'PRUEBA', 'cv_evento': 'Boda', 'cv_fecha': '2027-03-06', 'cv_inicio': '17:00', 'cv_fin': '23:00', 'sp_hrs': '6', 'fb_pax': '80', 'cz_modo': 'ab', 'sp_space': 'bodega', 'sp_dia': 'vd', 'fb_menu': '470', 'cv_por': 'Luis', 'sp_sup': True, 'sp_val_on': True}
CASOS = [{}, {'fb_pax': '170', 'sp_space': 'garden', 'fb_bar': '6 horas · Gran Reserva', 'fb_nalc': '12', 'st_prem': True}, {'fb_menu': '412.29', 'fb_pax': '45', 'fb_bar': '6 horas · estándar', 'cv_fecha': '2027-03-10', 'sp_dia': 'lj', 'sp_desc': '15'},
  {'cz_modo': 'renta', 'fb_menu': '', 'fb_pax': '120', 'fb_bar': '6 horas · estándar'}, {'cz_modo': 'renta', 'fb_menu': '', 'fb_pax': '60', 'sp_sup': True}, {'cz_modo': 'renta', 'fb_menu': '', 'fb_pax': '60', 'sp_sup': False},
  {'sp_space': 'rest', 'fb_pax': '15', 'cv_inicio': '14:00', 'cv_fin': '19:00', 'sp_hrs': '5'}, {'fb_fact': True, 'fb_tour': '40', 'fb_tourw': '3', 'fb_bott': '20', 'st_postre': '20:00'}, {'fb_menu': '', 'fb_bot': 3, 'fb_copa': 1, 'fb_bar': '6 horas · estándar'},
  {'sp_incl': True, 'cv_fecha': '2027-03-10', 'sp_dia': 'lj', 'fb_menu': '640', 'fb_bar': '6 horas · Gran Reserva'}, {'cv_fecha': '2027-03-08', 'sp_dia': 'lj', 'cv_inicio': '12:00', 'cv_fin': '2:00', 'sp_hrs': '14', 'st_cena_n': '2', 'st_cena_h': '19:00'}, {'sp_val_n': '3', 'sp_ban_n': '0', 'fb_menu': '637.18', 'st_cc': True, 'st_mdb': '1'}]
SET = """async (o) => { const base = Object.fromEntries(IDS.map(i => [i, $(i).type === 'checkbox' ? $(i).defaultChecked : $(i).tagName === 'SELECT' ? $(i).options[0].value : $(i).defaultValue])); base.st_setup = '';
  const d = Object.assign(base, o); for (const k of ['fb_bot', 'fb_copa']) if (typeof d[k] === 'number') d[k] = $(k).options[d[k]].value;
  clearTimeout(saveTimer); quoteId = ''; QREV = null; SAVEDSIG = ''; localStorage.removeItem('cz_id'); applyData(d); recalc(); if (typeof opListo === 'function') await opListo(); recalc(); clearTimeout(saveTimer);
  const L = LAST, p = proposalData(L); p.hoy = ''; await saveRemote(); return { grand: L.grand, todo: L.todo, lineas: L.S.LC.concat(L.F.L), prop: p, id: quoteId, est: $('savestat').textContent }; }"""
PROH = re.compile(r'margen|comisi|costoNomina|salarioDiario|efectivoFactor|rentaMelanie|costIn|hora extra ·|"costos?"|melanie_|luisTramos', re.I)
mal = 0
def dif(a, b, ruta=''):
    if isinstance(a, dict) and isinstance(b, dict): return [x for k in sorted(set(a) | set(b)) for x in dif(a.get(k), b.get(k), f'{ruta}.{k}')]
    if isinstance(a, list) and isinstance(b, list) and len(a) == len(b): return [x for i, (p, q) in enumerate(zip(a, b)) for x in dif(p, q, f'{ruta}[{i}]')]
    if isinstance(a, (int, float)) and isinstance(b, (int, float)): return [] if abs(a - b) < 0.02 else [f'{ruta}: {a} / {b}']
    return [] if a == b else [f'{ruta}: {a!r} / {b!r}']
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome'); P = {}; visto = []
    for k, h in {'eric': hub('admin', 'eric@x.com', 'Eric Maycotte', True), 'luis': hub('editor', 'eventos@x.com', 'Luis Quezada')}.items():
        cx = br.new_context(viewport={'width': 390 if k == 'luis' else 1366, 'height': 844}, service_workers='block'); r = cx.request.get(B + '/', headers=h, max_redirects=0)
        pg = cx.new_page(); pg.on('pageerror', lambda e, k=k: (print('ERROR', k, e), sys.stdout.flush())); pg.on('dialog', lambda d: d.accept())
        if k == 'luis': pg.on('response', lambda r: visto.append((r.url, r.text() if re.search('html|json|javascript', r.headers.get('content-type', '')) and r.status < 300 else '')))
        pg.goto(r.headers['location']); pg.wait_for_timeout(1500); P[k] = pg
    for i, c in enumerate(CASOS):
        R = {k: p.evaluate(SET, {**BASE, **c}) for k, p in P.items()}
        d = dif(R['eric']['prop'], R['luis']['prop']) + dif(R['eric']['lineas'], R['luis']['lineas'])
        G = {k: P['eric'].evaluate("async id => (await (await fetch('/api/quotes/' + id)).json()).data", R[k]['id']) for k in P}
        d2 = dif(G['eric']['_calc'], G['luis']['_calc'])
        print(i, c, round(R['eric']['grand']), round(R['luis']['grand']), 'OK' if not d and not d2 else ['PROP'] + d[:6] + ['CALC'] + d2[:8]); mal += bool(d or d2)
    # Ownership and limits, from his own session.
    L = P['luis']; st = lambda u, o={}: L.evaluate("async ([u, o]) => (await fetch(u, Object.assign({ redirect: 'manual' }, o))).status", [u, o])
    ajena = P['eric'].evaluate("async () => { applyData({ cv_cliente: 'Ajena', cv_por: 'Melanie', fb_pax: '50' }); quoteId = ''; recalc(); clearTimeout(saveTimer); await saveRemote(); return quoteId; }")
    T = {'ajena': st(f'/api/quotes/{ajena}'), 'ajena put': st(f'/api/quotes/{ajena}', {'method': 'PUT', 'body': '{}'}), 'ajena patch': st(f'/api/quotes/{ajena}', {'method': 'PATCH', 'body': '{"estado":"cancelada"}'}), 'ajena pdf': st(f'/pdf/q/{ajena}/x.pdf'), 'borrar': st(f"/api/quotes/{R['luis']['id']}", {'method': 'DELETE'}),
         'ajustes': st('/api/settings'), 'ajustes put': st('/api/settings', {'method': 'PUT', 'body': '{}'}), 'put scope': st('/api/settings?scope=quote', {'method': 'PUT', 'body': '{}'}), 'aprobar': st('/api/revisar/aprobar', {'method': 'POST'}), 'cambios': st('/api/cambios'), 'evento': st('/api/events/abc'), 'supuestos': st('/api/supuestos'), 'pdf doc': st('/pdf/doc', {'method': 'POST'}), 'contrato': st('/pdf/contrato', {'method': 'POST'})}
    print(T); mal += any(v == 200 for v in T.values())
    lista = L.evaluate("async () => (await (await fetch('/api/quotes')).json()).quotes"); print('su lista', len(lista), {q['por'] for q in lista}); mal += any(q['por'] != 'Luis' for q in lista)
    # Eric's internal note and agreed price survive a save by Luis, and the note never reaches him.
    qid = R['luis']['id']
    P['eric'].evaluate("async id => { await loadQuote(id); $('cz_nint').value = 'SECRETO'; recalc(); clearTimeout(saveTimer); await saveRemote(); }", qid)
    nota = L.evaluate("async id => { await loadQuote(id); const n = $('cz_nint').value; $('fb_pax').value = '81'; recalc(); await opListo(); recalc(); clearTimeout(saveTimer); await saveRemote(); return n + '|' + $('savestat').textContent; }", qid)
    d = P['eric'].evaluate("async id => (await (await fetch('/api/quotes/' + id)).json()).data", qid); print('nota', repr(nota), d['cz_nint'], d['fb_pax'], d['_calc']['notasInternas']); mal += not (nota.startswith('|') and d['cz_nint'] == 'SECRETO' and d['fb_pax'] == '81')
    L.evaluate("revisar()"); L.wait_for_timeout(5000); L.evaluate("rvClose()")
    L.goto(B + '/guia'); L.wait_for_timeout(300); L.goto(B + '/'); L.wait_for_timeout(1200)
    fugas = [(u, PROH.search(t).group(0), t[max(0, PROH.search(t).start() - 60):PROH.search(t).start() + 60]) for u, t in visto if PROH.search(t)]; print('fugas', fugas[:6]); mal += bool(fugas) or any('SECRETO' in t for _, t in visto)
    for k, fs in {'luis': ['armar', 'cot', 'enviar']}.items():
        for f in fs: P[k].evaluate("async ([f, id]) => { await loadQuote(id); tab(f); }", [f, qid]); P[k].wait_for_timeout(700); P[k].screenshot(path=f'/tmp/{k}_{f}.png', full_page=True); print(f, 'ancho', P[k].evaluate('document.documentElement.scrollWidth'))
    L.evaluate("openList()"); L.wait_for_timeout(500); L.screenshot(path='/tmp/luis_lista.png'); L.evaluate("qsheet(LIST[0].id)"); L.wait_for_timeout(300); L.screenshot(path='/tmp/luis_hoja.png')
    L.evaluate("qsheet(); closeList(); menu(true)"); L.wait_for_timeout(400); L.screenshot(path='/tmp/luis_menu.png')
    P['eric'].evaluate("async id => { await loadQuote(id); document.body.classList.add('int'); recalc(); }", qid); P['eric'].wait_for_timeout(500); P['eric'].screenshot(path='/tmp/eric.png', full_page=True)
    br.close()
print('TODO BIEN' if not mal else f'{mal} FALLAS'); sys.exit(bool(mal))
