# Builds src/historia-datos.js, the history Pulso needs for the day in two (Eric, 19 Dec 2026), from files Eric gave
# (Rezdy's order export, Wansoft's daily, cash-up and product reports), parsed into JSON in HISTORIA_DIR:
#   REZDY: Rezdy's confirmed visits from Aug 2026 (no guest names; an event product named after a guest is "Evento").
#   RECORRIDOS_ANTES: tours and tastings per day before Parrot (to 9 Aug 2026). Where Wansoft's "Ventas Por Hora"
#     reports give each day's items (1 Jan 2024 to 2 May 2026; `--horas` turns them into wansoft_items_diarios.json):
#     that day's tour and tasting units, plus Rezdy's prepaid visits that day it did not ring (each day's prepaid
#     people beyond the share of their money that day's transfers, PayPal and cortesías cover, and never more than
#     the units). Elsewhere (Sep 2022 to 2023, 3 May to 9 Aug 2026), estimated from the period's totals:
#     prepaid (Rezdy, that day's visits) + walk-ins, where a period's walk-ins = Wansoft's tour and tasting units in the
#     period minus the prepaid it rang (each day's prepaid people times the share of their money that day's transfers,
#     PayPal and cortesías cover), spread over the period's days by Wansoft's to-go checks (they track walk-in tours,
#     r = 0.73 on Parrot's days).
#   PREPAGO_ANTES: before Parrot, the money paid ahead in Rezdy per visit day that Wansoft never held (Eric, 20 Dec 2026:
#     prepayments are income of the visit day everywhere). Wansoft rang a prepaid visit as a transfer or PayPal; the
#     day's prepaid money beyond what those cover was never rung, so it is added, tours and picnics apart, as Parrot's
#     days add the prepayments no check holds.
# Usage: python3 -I historia_partida.py [monthly.json|-] [out.js]  (monthly: {"YYYY-MM": units}; - for the yearly reports)
import json, collections, sys, os

D = os.environ.get('HISTORIA_DIR', os.getcwd())
if len(sys.argv) > 1 and sys.argv[1] == '--horas':   # --horas file.xlsx …: Wansoft's "Ventas Por Hora", by day and item
    import openpyxl, re
    REC_, CAT_ = re.compile(r'^(tour|estudiantes universidad)', re.I), re.compile(r'^(degustaci[oó]n 5|degustacion 5|3 vinos|descubre)', re.I)
    dia = collections.defaultdict(lambda: collections.Counter())
    for f in sys.argv[2:]:
        hdr = None
        for r in openpyxl.load_workbook(f, read_only=True)['Por platillo y tipo de orden'].iter_rows(values_only=True):
            v = [x for x in r if x is not None]
            if not v: continue
            if not hdr:
                if 'Platillo/Artículo' in v: hdr = v
                continue
            x = dict(zip(hdr, v)); p = str(x['Platillo/Artículo']).strip()
            if x['Grupo'] != 'Enoturismo': continue
            k = 'rec' if REC_.match(p) else 'cat' if CAT_.match(p) else None
            if k: dia[x['Fecha']][k] += float(x['Cantidad'] or 0)
    json.dump(dia, open(f'{D}/wansoft_items_diarios.json', 'w'))
    print(len(dia), 'days', file=sys.stderr); sys.exit(0)  # rezdy_pedidos.json, wansoft_dias.json, wansoft_diario.json, wansoft_productos_anuales.json
R = json.load(open(f'{D}/rezdy_pedidos.json'))
C = json.load(open(f'{D}/wansoft_dias.json'))      # cortes: payments by day
W = json.load(open(f'{D}/wansoft_diario.json'))    # daily report: orders, guests, to-go checks
ANUAL = json.load(open(f'{D}/wansoft_productos_anuales.json'))
DIARIO = json.load(open(f'{D}/wansoft_items_diarios.json')) if os.path.exists(f'{D}/wansoft_items_diarios.json') else {}
# the span the daily reports cover (Wansoft's "Ventas Por Hora" for 2024, 2025 and 1 Jan to 2 May 2026)
DIARIO_DE, DIARIO_A = (min(DIARIO), max(DIARIO)) if DIARIO else ('9999', '0000')
diario = lambda d: DIARIO_DE[:4] + '-01-01' <= d <= DIARIO_A
FIN = '2026-08-09'

TIPO = {'tour': 'rec', 'degustación': 'cat', 'maridaje': 'mar', 'picnic': 'pic', 'pétanque': 'pet', 'restaurante': 'rest', 'evento/otro': 'otro'}
def canal(o):
    u = o.upper()
    return 'viator' if 'VIATOR' in u else 'getyourguide' if 'GETYOURGUIDE' in u else 'equipo' if o.startswith('Internal') else 'online'

# what a Wansoft item is, in people: tours and tastings only (petanque and setup services are not)
NO = ('PETANQUE', 'AMBIENTACION')
def unidades_tour(items):
    return sum(v for g, p, v in items if g == 'Enoturismo' and not any(x in p.upper() for x in NO))

filas, prepago, dinero, picnic = [], collections.Counter(), collections.Counter(), collections.Counter()  # filas: no guest names
pagado = collections.defaultdict(lambda: [0, 0])   # day -> [tours and tastings, picnics and maridaje] paid ahead, centavos (as recorridos.js REZ)
for r in R:
    tot = sum(l['personas'] for l in r['lineas']) or 1
    for i, l in enumerate(r['lineas']):
        t = TIPO.get(l['tipo'], 'otro'); m = round(r['monto'] * 100 * l['personas'] / tot)
        prod = 'Evento' if t == 'otro' else l['producto']
        filas.append((r['ref'], i, r['estado'], canal(r.get('origen_full') or r.get('origen') or ''), r.get('creado'), l['visita'], l.get('hora'), t, prod, l['personas'], m))
        if r['estado'] != 'Confirmed': continue
        if t in ('rec', 'cat'): prepago[l['visita']] += l['personas']; dinero[l['visita']] += m / 100
        if t == 'pic': picnic[l['visita']] += l['personas']
        if t in ('rec', 'cat', 'pet', 'mar', 'pic'): pagado[l['visita']][1 if t in ('mar', 'pic') else 0] += m

# periods: the yearly reports, or months when given
mensual = json.load(open(sys.argv[1])) if len(sys.argv) > 1 and sys.argv[1] != '-' else None
periodos = {}
if mensual:
    for m, u in mensual.items(): periodos[m] = u
else:
    for f, x in ANUAL.items():
        y = [s for s in x['top'] if 'Reporte del' in s][0].split(':')[1].strip()[:4]
        periodos[y] = unidades_tour(x['items'])
base = 'mensual' if mensual else 'anual'
dias = sorted(d for d, x in W.items() if d <= FIN and (x.get('ord') or 0) > 0)
cubre = lambda d: (C.get(d, {}).get('Por forma de pago|Transferencia', 0) or 0) + (C.get(d, {}).get('Por forma de pago|PayPal', 0) or 0) + (C.get(d, {}).get('Detractores de venta|Cortesías', 0) or 0)
sonado = lambda d, tope: min(tope, prepago[d], prepago[d] * min(1, cubre(d) / dinero[d])) if dinero[d] > 0 else 0
out = []
# the days Wansoft's daily items cover: their units, plus the prepaid it did not ring
for d in dias:
    if not diario(d): continue
    x = DIARIO.get(d, {}); u = x.get('rec', 0) + x.get('cat', 0); falta = prepago[d] - sonado(d, u)
    out.append((d, round(u + falta), prepago[d], round(falta), picnic[d], 'diario', round(x.get('rec', 0)), round(x.get('cat', 0))))
# the rest: each period's units less the days above, its walk-ins spread over its days by the to-go checks
dias_p = collections.defaultdict(list)
for d in dias:
    if diario(d): continue
    k = d[:7] if mensual else d[:4]
    if k in periodos: dias_p[k].append(d)
for k, ds in sorted(dias_p.items()):
    resto = periodos[k] - sum(DIARIO[d].get('rec', 0) + DIARIO[d].get('cat', 0) for d in DIARIO if d.startswith(k))
    sitio = max(0, resto - sum(sonado(d, 10 ** 9) for d in ds))
    peso = sum(W[d].get('l_ord') or 0 for d in ds) or 1
    for d in ds:
        s_ = sitio * (W[d].get('l_ord') or 0) / peso
        out.append((d, round(prepago[d] + s_), prepago[d], round(s_), picnic[d], base, None, None))
    print(k, 'unidades', round(resto), 'sin reserva', round(sitio), 'dias', len(ds), file=sys.stderr)
out.sort()
# the prepaid money Wansoft never held: beyond what the day's transfers and PayPal cover (cortesías are $0 checks)
cobrado = lambda d: round(((C.get(d, {}).get('Por forma de pago|Transferencia', 0) or 0) + (C.get(d, {}).get('Por forma de pago|PayPal', 0) or 0)) * 100)
antes = {}
for d in sorted(pagado):
    if d > FIN: continue
    e, k = pagado[d]; tot = e + k
    if tot <= 0: continue
    falta = max(0.0, 1 - cobrado(d) / tot)
    if falta > 0: antes[d] = [round(e * falta), round(k * falta)]
# only the visits Parrot's days and the days ahead need (the earlier ones are folded into RECORRIDOS_ANTES)
filas = [f for f in filas if f[5] >= '2026-08-01' and f[2] == 'Confirmed']
# the module Pulso bundles (src/historia-datos.js): static history, so no table to load
import datetime
js = ['// Generated by reservaciones/scripts/historia_partida.py on ' + datetime.date.today().isoformat() + ' from Rezdy\'s export and Wansoft\'s',
      '// reports (README, "The day in two"). Do not edit by hand: run the script again. No guest names, phones or emails.',
      f"export const BASE = '{base}';",
      "/** Tours and tastings per day before Parrot (to 9 Aug 2026): date -> [people, Rezdy's prepaid visits that day, picnics",
      " *  paid ahead in Rezdy, tour units Wansoft rang that day, tasting units]. With the units (1 Jan 2024 to 2 May 2026),",
      " *  people = the units plus the prepaid never rung; without them (null), estimated from the period's totals. */",
      'export const RECORRIDOS_ANTES = ' + json.dumps({d: [p, pr, pc, rc, ct] for d, p, pr, s, pc, b, rc, ct in out}, separators=(',', ':')) + ';',
      "/** Rezdy's confirmed visits from August 2026 (it was shut down in November): [day, HH:MM, kind, people, amount in",
      ' *  centavos, order code]. kind: rec tour, cat tasting, mar maridaje, pic picnic, pet petanque, rest restaurant, otro. */',
      "/** Before Parrot (to 9 Aug 2026): date -> [tours and tastings, picnics and maridaje] paid ahead in Rezdy that Wansoft",
      " *  never held (the day's prepaid money beyond its transfers and PayPal), centavos with IVA. */",
      'export const PREPAGO_ANTES = ' + json.dumps(antes, separators=(',', ':')) + ';',
      'export const REZDY = ' + json.dumps([[f[5], f[6], f[7], f[9], f[10], f[0]] for f in sorted(filas, key=lambda x: (x[5], x[6] or ''))], separators=(',', ':')) + ';', '']
open(sys.argv[2] if len(sys.argv) > 2 else f'{D}/historia-datos.js', 'w').write('\n'.join(js))
print(len(filas), 'rezdy', len(out), 'dias', len(antes), 'dias con prepago sin cobrar', round(sum(sum(v) for v in antes.values()) / 100), 'pesos', file=sys.stderr)
