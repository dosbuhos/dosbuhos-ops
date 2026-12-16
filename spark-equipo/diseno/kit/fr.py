# Recursos with its data as an argument: the sales materials, where Dos Búhos is sold and the awards, on the computer
# and on the phone. Each screen takes a dict; its default is the canvas sample, so marcos.py draws the same frames.
# The phone's "Dónde nos venden" and "Premios" have no frame of their own: they are drawn from the same pieces.
from fd2 import *
from fd import nw, acts, segl, sbtn, kvd, mut, num, hint, filt, pg, sec_h
from r3 import head_card
from fc import RT, rsearch, li, MED, DISC, _premios, _pts, _corto, _peso, _lugar, _marca
from fp import p_top, p_band, p_tabs, p_chips, p_sec, p_row, p_link, p_count, p_foot, p_hint
from fv import ir
from fs import card_vacia


def _dk(k):
    return f' data-k="{k}"' if k else ''


# ---------------- the band of the three pages on the computer ----------------
def _busca(d, ph, w=300):
    # the search of the band: a real field in the app (d['busca'] is what is typed), the drawing of one on the canvas
    if d['busca'] is None: return rsearch(ph, w)
    return (f'<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; min-width: {w}px; border-radius: 10px; background: #5a5852; padding: 0 12px; color: {BANDTXT};">{ic("search", 18)}'
            f'<input id="busca-rec" value="{d["busca"]}" placeholder="{ph}" autocomplete="off" style="flex: 1; min-width: 0; min-height: 42px; border: 0; outline: 0; background: transparent; font: inherit; color: {BANDTXT};"></label>')


def _rband(d, ph='Buscar ficha, vino, precio o premio'):
    der = _busca(d, ph) if not d['boton'] else f'<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">{_busca(d, ph)}{btn(d["boton"], "plus", "band")}</div>'
    return band('Recursos', d['pestanas'], d['pestana'], [d_stat(l, v, t, tone=k) for l, v, t, k in d['banda']], right=der)


_BANDA = [['Materiales', '35', '12 fichas, 2 listas de precios, 3 presentaciones y 18 fotos.', None], ['Compartidos en diciembre', '46', 'El más compartido: la ficha del Chenin Blanc 2024, 14 veces.', None],
          ['Promoción vigente', 'Bonificación 8%', 'Hasta el 31 de diciembre. 4 cuentas ya la ganaron y 6 están cerca.', None], ['Lista de precios 2027', 'Falta', 'Compromiso de Dirección para el jueves 17.', 'a']]
_FILTROS = [['Fichas', 12, 'n'], ['Listas de precios', 2, 'n'], ['Presentaciones', 3, 'n'], ['Fotos', 18, 'n'], ['Dónde nos venden', 14, 'n']]


# ---------------- Materiales de venta, computer ----------------
RECURSOS_COMP = {
    'titulo': 'Recursos, materiales de venta, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': RT, 'pestana': 'Materiales de venta', 'busca': None, 'boton': 'Agregar material', 'banda': _BANDA,
    # the promotions on top [name, the offer, when, its tone, what it means for whoever reads], and where they live
    'promos': {'enlace': ['Abrir en Plan', ''], 'filas': [['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', 'Hasta el 31 dic', 'g', '4 cuentas ya la ganaron y 6 están cerca.'],
                                                         ['Cierres de inicio de año', 'Grenache 2021 y Malbec 2020 a precio especial, hasta agotar.', 'Empieza el 5 ene', 'n', 'Carlos entrega la lista de vinos y precios el 19 dic.']]},
    'filtros': _FILTROS, 'filtro': 'Fichas', 'pista': 'La más compartida del mes primero. Una fila abre el material; el botón lo manda por WhatsApp sin abrirlo.',
    # the columns [title, alignment]; each material: name, a line under it, quiet cells, number cells, whether it is open, which one it is
    'columnas': [['Material', 'left'], ['Formato', 'left'], ['Idioma', 'left'], ['Compartido en dic', 'right'], ['', 'right']],
    'filas': [{'t': 'Chenin Blanc 2024', 'd': 'Ficha técnica y nota de cata', 'muts': ['PDF · 2 páginas', 'Español e inglés'], 'nums': ['14'], 'sel': True, 'clave': ''},
              {'t': 'Rosado 2025', 'd': 'Ficha técnica', 'muts': ['PDF · 2 páginas', 'Español e inglés'], 'nums': ['9'], 'sel': False, 'clave': ''},
              {'t': 'Grenache Gran Reserva 2019', 'd': 'Ficha técnica · Gran Oro en Bruselas 2024', 'muts': ['PDF · 2 páginas', 'Español'], 'nums': ['7'], 'sel': False, 'clave': ''},
              {'t': 'Tinto Joven Syrah 2023', 'd': 'Ficha técnica', 'muts': ['PDF · 2 páginas', 'Español'], 'nums': ['5'], 'sel': False, 'clave': ''},
              {'t': 'Sauvignon Blanc 2024', 'd': 'Ficha técnica y nota de cata', 'muts': ['PDF · 2 páginas', 'Español e inglés'], 'nums': ['4'], 'sel': False, 'clave': ''},
              {'t': 'Tempranillo Gran Reserva 2022', 'd': 'Ficha técnica', 'muts': ['PDF · 2 páginas', 'Español'], 'nums': ['3'], 'sel': False, 'clave': ''}],
    'vacio': '', 'resto': 'Ver las 12 fichas', 'reglas': True,
    # the card of the material open: over its name, its name, a line under it, the quiet actions and the main one, who shared it, to whom, quiet links
    'ficha': {'antes': 'Ficha técnica y nota de cata · PDF', 'nombre': 'Chenin Blanc 2024', 'sub': '2 páginas · español e inglés · actualizada el 3 de noviembre', 'guardado': '',
              'acciones': [['Abrir', 'doc'], ['Copiar liga', None]], 'principal': ['Mandar por WhatsApp', 'wa'],
              'compartida': ['14 veces', [['José Luis', '8'], ['Carlos', '4'], ['Daniel', '2']]],
              'enviados': [[['Restaurante Ébano', 'Carlos · ayer, por WhatsApp'], ['Bodega Querétaro Gourmet', 'José Luis · 12 dic, por WhatsApp'], ['Rosa de Sal', 'José Luis · 10 dic, por correo']], 'Ver los 14'],
              'reglas': [], 'enlaces': [['Cambiar el archivo', ''], ['Quitar', '']]},
}


def ficha_material(F):
    P = [head_card(F['antes'], F['nombre'], F['sub'])]
    if F['guardado']: P.append(f'<p role="status" style="font-size: 14px; color: {GRN}; font-weight: 650;">{F["guardado"]}</p>')
    if F['principal']: P.append(acts(F['acciones'], F['principal']))
    C = F['compartida']
    if C: P.append(f'<div>{h2("Compartida en diciembre", mut(C[0]))}<div style="margin-top: 4px;">{"".join(kvd(n, v) for n, v in C[1])}</div></div>')
    E = F['enviados']
    if E: P.append(f'<div>{h2("A quién se le mandó")}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n{"".join(li(n, s) for n, s in E[0])}</ul>{lnk(E[1])}</div>')
    if F['reglas']: P.append(f'<ul style="list-style: none; padding: 0; margin: -8px 0 0;">{"".join(li(n, s) for n, s in F["reglas"])}</ul>')
    L = F['enlaces']
    if L:
        P.append(f'<div style="display: flex; gap: 4px 18px; flex-wrap: wrap; border-top: 1px solid {RULE}; padding-top: 8px;">'
                 + ''.join(ir(f'<a href="#" style="color: {MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">{t}</a>' if t.startswith('Quitar') or t.startswith('Toca otra vez') else lnk(t), a) for t, a in L) + '</div>')
    return card('\n'.join(P))


def _wa(t):
    return (f'<button type="button" aria-label="Mandar por WhatsApp" style="width: 40px; height: 40px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; color: {INK}; '
            f'display: inline-grid; place-items: center;">{ic("wa", 18)}</button>')


def _promos_comp(PR):
    if not PR: return ''
    def promo(t, d, when, k, mine):
        return (f'<div style="flex: 1 1 320px; min-width: 0; padding: 12px 16px; border-radius: 12px; border: 1px solid {RULE}; background: {CARD};">'
                f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;"><b>{t}</b>{chip(when, k)}</div>'
                f'<p style="font-size: 14.5px; margin-top: 4px;">{d}</p><p style="font-size: 13.5px; color: {MUTED}; margin-top: 4px;">{mine}</p></div>')
    return (sec_h('Promociones', ir(lnk(PR['enlace'][0]), PR['enlace'][1]))
            + '<div style="display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 26px;">' + ''.join(promo(t, x, w, k, m) for t, x, w, k, m in PR['filas']) + '</div>')


def _reglas_comp():
    return (f'<a href="#" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 22px; padding: 12px 0; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; '
            f'color: {INK}; text-decoration: none;"><span><b style="font-weight: 700;">Reglas del equipo</b><br><span style="font-size: 14px; color: {MUTED};">CRM semanal, comisión y KPIs: cómo se mide el trabajo</span></span>'
            f'{ic("right", 18, CHEV)}</a>')


def recursos_comp(d=RECURSOS_COMP):
    al = [a for _, a in d['columnas']]
    rows = [tr([nm(x['t'], x['d'])] + [mut(nw(m)) for m in x['muts']] + [num(c, False) for c in x['nums']] + [_wa(x['t'])], al, sel=x['sel'], key=x['clave']) for x in d['filas']]
    lista = table([t for t, _ in d['columnas']], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>'
    left = (_promos_comp(d['promos']) + filt(status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro'])) + (hint(d['pista']) if d['pista'] else '')
            + lista + (lnk(d['resto']) if d['resto'] else '') + (_reglas_comp() if d['reglas'] else ''))
    right = d['panel'] if d['panel'] else ficha_material(d['ficha']) if d['ficha'] else card_vacia('Ningún material elegido', 'Elige uno de la lista para abrirlo, copiar su liga o mandarlo.')
    return pg(d['titulo'], 'Recursos', _rband(d), split(left, right), d['buzon'], d['quien'])


# ---------------- Dónde nos venden, computer ----------------
DONDE_COMP = {
    'titulo': 'Recursos, dónde nos venden, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección', 'pestanas': RT, 'pestana': 'Materiales de venta', 'busca': None, 'boton': 'Agregar material', 'banda': _BANDA,
    'filtros': _FILTROS, 'filtro': 'Dónde nos venden', 'pista': 'A quién mandar a un cliente que pregunta dónde comprar. En el Bajío y Querétaro vende directo la bodega.',
    # each group: its title and count, its columns, their alignment (None: the table's own), its rows, whether the first cell keeps to one line,
    # whether the last one is quiet, and a paragraph under it
    'grupos': [{'titulo': 'México: distribuidores', 'cuenta': '4', 'titulos': ['Plaza', 'Distribuidor', 'Para pedir'], 'al': ['left', 'left', 'left'], 'nw': False, 'mut': True, 'nota': '',
                'filas': [['Ciudad de México y Centro', 'Ópalo Distribución', 'Renata Solís, ventas · 55 5555 0131'], ['Monterrey', 'Norvin', 'Héctor Garza, compras · 81 5555 0132'],
                          ['Los Cabos', 'Cava Los Cabos', 'Paula Meza, ventas · 624 555 0133'], ['Cancún y Riviera Maya', 'Distribuidora Peninsular', 'Iván Cetina, ventas · 998 555 0134']]},
               {'titulo': 'México: dónde nos sirven', 'cuenta': '10', 'titulos': ['Plaza', 'Restaurantes y hoteles'], 'al': None, 'nw': True, 'mut': False, 'nota': '',
                'filas': [['San Miguel de Allende', 'Hacienda Tres Cruces · Hotel Piedra Viva · La Mezcalera del Jardín · Cantina Los Arcos · Rosa de Sal'],
                          ['Ciudad de México', 'Grupo Pinar Polanco · Bistró Lumbre · Mesón Tula, Condesa'], ['Querétaro', 'Casa Olmo'], ['Tulum', 'Casa Ceiba']]},
               {'titulo': 'Estados Unidos: importador Lone Star Vinos', 'cuenta': '10 distribuidores en 7 estados', 'titulos': ['Estado', 'Distribuidores'], 'al': None, 'nw': True, 'mut': False,
                'nota': ('<b>Cuentas en Texas:</b> Casa Ribera, Houston · Bodega Álamo, San Antonio · Hotel Pecos, Austin · La Loma Cantina, Austin · '
                         'Mesa Verde Kitchen, Dallas · Riverbend Wine Bar, San Antonio · Casa Lirio, Houston · The Copper Oak, Dallas · Olmo &amp; Vine, Austin.'),
                'filas': [['Texas', 'Hill Country Wine Co. · Gulf Coast Spirits'], ['California', 'Pacific Cellars · Bay Wine Merchants · Sierra Imports'], ['Colorado', 'Front Range Beverage'],
                          ['Illinois', 'Prairie Wine Partners'], ['Arizona', 'Sonoran Spirits'], ['Georgia', 'Peachtree Imports'], ['Nueva York', 'Hudson Selections']]}],
    'vacio': '',
    # the card: its title, the actions, the figures [name, value], where the list comes from, and links [text, where]
    'ficha': {'antes': 'La lista de la tarjeta QR', 'nombre': 'Dónde nos venden', 'sub': 'México y Estados Unidos. Es la misma del kit de prensa.', 'guardado': '',
              'acciones': [['Copiar todo', None], ['Abrir la tarjeta', None]], 'principal': ['Mandar por WhatsApp', 'wa'],
              'datos': [['Distribuidores', '14: 4 en México y 10 en Estados Unidos'], ['Restaurantes y hoteles', '10 en México y 9 en Texas'], ['Se actualizó', 'el 13 de noviembre, con el reporte del importador']],
              'origen': 'De Prospectos: los distribuidores catalogados y, en Estados Unidos, lo que está marcado para mostrarse en la tarjeta. Lo que cambies allá cambia aquí.',
              'enlaces': [['Abrir Distribuidores', ''], ['Abrir Estados Unidos', '']]},
}


def _grupo(g):
    cnt = f'<span class="num" style="font-size: 14px; color: {MUTED}; font-weight: 500;">{g["cuenta"]}</span>'

    def celdas(F):
        n = len(F)
        return ([f'<b style="font-weight: 650;">{nw(F[0]) if g["nw"] else F[0]}</b>'] + [mut(x) if g['mut'] and i == n - 2 else x for i, x in enumerate(F[1:])])
    body = ((table(g['titulos'], [tr(celdas(F), g['al']) for F in g['filas']], g['al']) if g['filas'] else '')
            + (f'<p style="font-size: 14.5px; padding: 12px 0; border-bottom: 1px solid {RULE};">{g["nota"]}</p>' if g['nota'] else ''))
    return f'<section style="margin-top: 22px;">{sec_h(g["titulo"] + " " + cnt, sbtn("Copiar lista"))}{body}</section>'


def donde_comp(d=DONDE_COMP):
    F = d['ficha']
    gs = ''.join(_grupo(g) for g in d['grupos']) if d['grupos'] else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>'
    left = filt(status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro'])) + (hint(d['pista']) if d['pista'] else '') + gs
    right = card(f"""{head_card(F['antes'], F['nombre'], F['sub'])}
{acts(F['acciones'], F['principal'])}
<div>{"".join(kvd(k, v, 130) for k, v in F['datos'])}</div>
<div style="padding: 12px 14px; border-radius: 12px; background: {ACCT};"><p style="font-size: 13px; font-weight: 700; color: {ACC};">De dónde sale</p>
<p style="margin-top: 4px;">{F['origen']}</p></div>
<div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">{"".join(ir(lnk(t), a) for t, a in F['enlaces'])}</div>""")
    return pg(d['titulo'], 'Recursos', _rband(d), split(left, right), d['buzon'], d['quien'])


# ---------------- Premios, computer ----------------
# The awards are the app's own list (public/marca.js), the same on the canvas and in the app: what changes is what is chosen.
PREMIOS_COMP = {'titulo': 'Recursos, premios, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección', 'pestanas': RT, 'busca': None, 'elegido': 0, 'modo': 'Por vino', 'todos': False, 'guardado': ''}


def premios_familias(busca=''):
    # the wines a buyer knows, each with what it has won, the highest first
    P, todos = _premios()
    G = {}
    for x in todos:
        G.setdefault(x['fam'], []).append(x)
    fam = sorted(({'n': k, 'L': sorted(L, key=lambda x: (-_peso(x), -(x['p']['anio'] or 0)))} for k, L in G.items()), key=lambda g: (-_peso(g['L'][0]), -len(g['L'])))
    return fam


def premios_comp(d=PREMIOS_COMP):
    P, todos = _premios()
    cuenta = lambda k: sum(1 for x in todos if x['m'] == k and not x['etq'])
    mejor = max(todos, key=lambda x: _pts(x['m']))
    n90 = len({x['vino'] for x in todos if _pts(x['m']) >= 90})
    b = band('Recursos', d['pestanas'], 'Premios', [
        d_stat('Gran Medalla de Oro', str(cuenta('gg')), 'Grenache 2019 · Bruselas 2024.'),
        d_stat('Medallas de oro', str(cuenta('g')), 'Bacchus 2026 y Los Ángeles 2025.'),
        d_stat('Medallas de plata', str(cuenta('s')), 'Bruselas y Los Ángeles, de 2021 a 2026.'),
        d_stat('Puntaje más alto', str(_pts(mejor['m'])), f'{mejor["vino"]} · Guía Catadores 2027.'),
        d_stat('Vinos con 90 puntos o más', str(n90), 'Guía Catadores del Vino Mexicano.'),
    ], right=_busca(d, 'Buscar vino'))
    dest = [next(x for x in todos if x['m'] == 'gg'), mejor] + [x for x in todos if x['m'] == 'g']

    def tile(x):
        big = (f'<span class="num" style="font-size: 26px; font-weight: 700; line-height: 1;">{_pts(x["m"])}</span>' if _pts(x['m'])
               else f'<span style="width: 26px; height: 26px; border-radius: 50%; background: {DISC[x["m"]]}; display: block;"></span>')
        t = f'{_pts(x["m"])} puntos' if _pts(x['m']) else ('Gran Medalla de Oro' if x['m'] == 'gg' else 'Medalla de ' + MED[x['m']][0].lower())
        return (f'<div style="flex: 1 1 250px; min-width: 0; border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; align-items: center;">'
                f'<span style="flex: none; width: 34px; display: grid; place-items: center;">{big}</span><span style="min-width: 0;"><b style="display: block; font-weight: 700; font-size: 14.5px;">{t}</b>'
                f'<span style="display: block; font-size: 14px;">{x["vino"]}</span><span style="display: block; font-size: 13px; color: {MUTED};">{_corto(x["p"]["concurso"])} {x["p"]["anio"] or ""}</span></span></div>')
    abrir = sec_h('Para abrir la conversación') + f'<div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 26px;">{"".join(tile(x) for x in dest[:5])}</div>'
    fam = premios_familias()
    q = (d['busca'] or '').lower()
    ver = [g for g in fam if not q or q in g['n'].lower()]
    n = len(ver) if d['todos'] else 8
    if d['modo'] == 'Por concurso':
        alc = ['left', 'left', 'right', 'left']
        rows = []
        for i, p in enumerate(P):
            V = sorted(p['vinos'], key=lambda v: -(_pts(v[1]) / 10 - 6 if _pts(v[1]) else MED[v[1]][1] + .5))
            rows.append(tr([f'<b style="font-weight: 700;">{p["concurso"]}</b>', mut(str(p['anio']) if p['anio'] else 'Ediciones anteriores'), num(str(len(p['vinos'])), False),
                            f'{_marca(V[0][1])} <span style="margin-left: 6px;">{V[0][0]}</span>'], alc))
        cuerpo = table(['Concurso', 'Edición', 'Vinos premiados', 'Lo mejor'], rows, alc)
    else:
        al = ['left', 'left', 'right', 'left']
        rows = [tr([f'<b style="font-weight: 700;">{g["n"]}</b>', f'{_marca(g["L"][0]["m"])} <span style="margin-left: 6px;">{_lugar(g["L"][0])}</span>', num(str(len(g['L'])), False),
                    mut(', '.join(sorted({x['cosecha'] for x in g['L'] if x['cosecha']}, reverse=True)[:4]))], al, sel=(fam.index(g) == d['elegido']), key=f'v{fam.index(g)}' if d['busca'] is not None else '') for g in ver[:n]]
        cuerpo = (table(['Vino', 'Lo mejor', 'Reconocimientos', 'Cosechas premiadas'], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">Ningún vino premiado con ese nombre.</p>')
    lista = (f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 8px;">{h2("Todos los reconocimientos")}{segl(["Por vino", "Por concurso"], d["modo"])}</div>'
             + hint('El vino con el premio más alto primero. Una fila abre todo lo que ha ganado, listo para copiar.' if d['modo'] == 'Por vino' else 'Cada concurso con los vinos que premió.')
             + cuerpo + (lnk(f'Ver los {len(ver)} vinos') if d['modo'] == 'Por vino' and len(ver) > n else ''))
    g0 = fam[d['elegido']] if d['elegido'] is not None and d['elegido'] < len(fam) else ver[0] if ver else fam[0]
    items = ''.join(f'<li style="display: flex; gap: 10px; align-items: baseline; padding: 9px 0; border-bottom: 1px solid {RULE};"><span style="flex: 0 0 58px;">{_marca(x["m"])}</span>'
                    f'<span style="flex: 1; min-width: 0;">{_lugar(x)}</span>'
                    f'<span style="font-size: 13px; color: {MUTED}; white-space: nowrap;">{"Cosecha " + x["cosecha"] if x["cosecha"] else ""}</span></li>' for x in g0['L'])
    right = card(f"""{head_card('Vino · ' + str(len(g0['L'])) + ' reconocimientos', g0['n'], 'Del más alto al más reciente')}{d['guardado']}
{acts([('Copiar', None), ('Ver la ficha', 'doc')], ('Mandar por WhatsApp', 'wa'))}
<ul style="list-style: none; padding: 0; margin: 0;">{items}</ul>
<div>{h2('Para mandar')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">{li('Premios y puntajes (español)', 'PDF · 1 página · una hoja para mandar o imprimir', sbtn('Copiar liga'))}{li('Awards and scores (English)', 'PDF · 1 página', sbtn('Copiar liga'))}</ul></div>
<p style="font-size: 13px; color: {MUTED};">Fuente: la hoja de premios de Dos Búhos y la Guía Catadores del Vino Mexicano de Rodolfo Gerschman. Es la misma lista de la tarjeta QR y el kit de prensa.</p>""")
    return pg(d['titulo'], 'Recursos', b, split(abrir + lista, right), d['buzon'], d['quien'])


# ---------------- Recursos on the phone: materials (and where we are sold) ----------------
RECURSOS_TEL = {
    'titulo': 'Recursos del vendedor, final', 'buzon': 1, 'pestanas': RT, 'pestana': 'Materiales de venta', 'busca': None,
    'promos': {'cuenta': '1 vigente · 1 por empezar', 'filas': [['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', 'Hasta el 31 dic', 'g', 'Tus cuentas cerca: Fonda Ámbar y Rosa de Sal.'],
                                                             ['Cierres de inicio de año', 'Grenache 2021 y Malbec 2020 a precio especial, hasta agotar.', 'Empieza el 5 ene', 'n', 'La lista de vinos y precios llega el 19 dic.']]},
    'filtros': [['Fichas', 12], ['Listas de precios', 2], ['Presentaciones', 3], ['Fotos', 18], ['Dónde nos venden', 14]], 'filtro': 'Fichas',
    # each material: its name, a line under it, which one it is
    'filas': [['Chenin Blanc 2024', 'Ficha técnica y nota de cata · la más compartida del mes', ''], ['Rosado 2025', 'Ficha técnica · español e inglés', ''],
              ['Grenache Gran Reserva 2019', 'Ficha técnica · Gran Oro en Bruselas 2024', ''], ['Tinto Joven Syrah 2023', 'Ficha técnica · español', '']],
    'grupos': [], 'vacio': '', 'resto': 'Ver las 12 fichas', 'boton': '', 'reglas': True,
}


def recursos_tel(d=RECURSOS_TEL):
    busca = ('<span>Buscar ficha, vino, precio o premio</span>' if d['busca'] is None
             else f'<input id="busca-rec" value="{d["busca"]}" placeholder="Buscar ficha, lugar o vino" autocomplete="off" style="flex: 1; min-width: 0; min-height: 46px; border: 0; outline: 0; background: transparent; font: inherit; color: {BANDTXT};">')
    band_ = p_band(p_tabs(d['pestanas'], d['pestana']),
                   f'<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: {BANDTXT}; margin-bottom: 12px;">{ic("search", 20)}{busca}</label>')
    PR = d['promos']

    def promo(t, x, when, k, mine):
        return (f'<div style="padding: 12px 14px; border-radius: 12px; border: 1px solid {RULE}; background: {CARD}; margin-top: 8px;">'
                f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;"><b>{t}</b>{chip(when, k)}</div>'
                f'<p style="font-size: 14.5px; margin-top: 4px;">{x}</p><p style="font-size: 13.5px; color: {MUTED}; margin-top: 4px;">{mine}</p></div>')
    promos = p_sec('Promociones', p_count(PR['cuenta']), ''.join(promo(t, x, w, k, m) for t, x, w, k, m in PR['filas']), 16) if PR else ''
    chips = p_chips([(l, n, MUTED) for l, n in d['filtros']], d['filtro'], '18px 16px 2px')

    def item(t, x, k):
        return (f'<div{_dk(k)} style="display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid {RULE};">'
                f'<span style="width: 40px; height: 50px; border-radius: 6px; background: {CARD}; border: 1px solid {RULE}; display: grid; place-items: center; color: {ACC}; flex: none;">{ic("doc", 20)}</span>'
                f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">{t}</p><p style="font-size: 13px; color: {MUTED};">{x}</p></div>'
                f'<button type="button" aria-label="Compartir {t} por WhatsApp" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; color: {INK}; display: grid; place-items: center; flex: none;">{ic("wa", 20)}</button></div>')
    G = d['grupos']
    if G:
        # where we are sold: each group with its places by city or state [city, places]
        lst = ''.join(p_sec(g['titulo'], p_count(g['cuenta']), ''.join(p_row(c or g['titulo'], x, '', i < len(g['filas']) - 1) for i, (c, x) in enumerate(g['filas'])), 14) for g in G)
    else:
        lst = ('<section style="padding: 2px 16px 0;">' + (''.join(item(t, x, k) for t, x, k in d['filas']) if d['filas'] else f'<p style="color: {MUTED}; padding: 14px 0;">{d["vacio"]}</p>')
               + (p_link(d['resto']) if d['resto'] else '') + '</section>')
    add = f'<div style="padding: 14px 16px 0; display: flex;">{btn(d["boton"], "plus", "sec", True, 48)}</div>' if d['boton'] else ''
    reglas = (f'<div style="padding: 4px 16px 0;"><div style="border-top: 1px solid {RULE};">'
              + p_row('Reglas del equipo', 'CRM semanal, comisión y KPIs: cómo se mide tu trabajo', line=False) + '</div></div>') if d['reglas'] else ''
    body = p_top(d['buzon']) + band_ + promos + chips + lst + add + reglas + p_foot('Recursos')
    return d['titulo'], body


# ---------------- Premios on the phone (no frame: the computer's page in the phone's pieces) ----------------
def premios_tel(buzon=1, busca=''):
    P, todos = _premios()
    mejor = max(todos, key=lambda x: _pts(x['m']))
    dest = [next(x for x in todos if x['m'] == 'gg'), mejor] + [x for x in todos if x['m'] == 'g']
    campo = (f'<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: {BANDTXT}; margin-bottom: 12px;">{ic("search", 20)}'
             f'<input id="busca-rec" value="{busca}" placeholder="Buscar vino" autocomplete="off" style="flex: 1; min-width: 0; min-height: 46px; border: 0; outline: 0; background: transparent; font: inherit; color: {BANDTXT};"></label>')
    band_ = p_band(p_tabs(RT, 'Premios'), campo)

    def titulo(x):
        return f'{_pts(x["m"])} puntos' if _pts(x['m']) else ('Gran Medalla de Oro' if x['m'] == 'gg' else 'Medalla de ' + MED[x['m']][0].lower())
    abrir = p_sec('Para abrir la conversación', '', ''.join(p_row(titulo(x), f'{x["vino"]} · {_corto(x["p"]["concurso"])} {x["p"]["anio"] or ""}', _marca(x['m'], 20), i < 4) for i, x in enumerate(dest[:5])), 16)
    q = busca.lower()
    fam = premios_familias()
    ver = [(i, g) for i, g in enumerate(fam) if not q or q in g['n'].lower()]
    lst = ''.join(f'<div data-k="v{i}">{p_row(g["n"], _lugar(g["L"][0]), chip(str(len(g["L"])), "n"), j < len(ver) - 1)}</div>' for j, (i, g) in enumerate(ver))
    todos_ = p_sec('Todos los reconocimientos', p_count(f'{len(ver)} vinos'), lst if ver else f'<p style="color: {MUTED}; padding: 12px 0;">Ningún vino premiado con ese nombre.</p>', 22)
    mandar = p_sec('Para mandar', '', p_row('Premios y puntajes (español)', 'PDF · 1 página', '') + p_row('Awards and scores (English)', 'PDF · 1 página', '', False), 22)
    body = p_top(buzon) + band_ + abrir + todos_ + mandar + p_hint('Fuente: la hoja de premios de Dos Búhos y la Guía Catadores del Vino Mexicano. Es la misma lista de la tarjeta QR y el kit de prensa.') + p_foot('Recursos')
    return 'Premios', body


def premio_vino(i):
    # one wine's awards, for its sheet on the phone and to copy: [the line of each award, its vintage]
    g = premios_familias()[i]
    return {'nombre': g['n'], 'filas': [[(f'{_pts(x["m"])} puntos' if _pts(x['m']) else MED[x['m']][0] + (' al diseño de etiqueta' if x['etq'] else '')) + f' · {_corto(x["p"]["concurso"])}' + (f' {x["p"]["anio"]}' if x['p']['anio'] else ''), x['cosecha']] for x in g['L']]}


def ensayo():
    # What no frame shows, so the converter sees the types of every branch.
    R = RECURSOS_COMP
    recursos_comp({**R, 'busca': '', 'boton': '', 'promos': None, 'filas': [], 'vacio': 'x', 'resto': '', 'reglas': False, 'pista': '', 'panel': '', 'ficha': None})
    recursos_comp({**R, 'busca': 'x', 'columnas': [['Material', 'left'], ['Formato', 'left'], ['', 'right']], 'filas': [{'t': 'a', 'd': 'b', 'muts': ['c'], 'nums': [], 'sel': True, 'clave': 'm1'}],
                   'ficha': {**R['ficha'], 'guardado': 'Guardado.', 'principal': None, 'compartida': None, 'enviados': None, 'reglas': [['a', 'b']], 'enlaces': [['Toca otra vez para quitarlo', '#/x']]}})
    recursos_comp({**R, 'panel': '<aside></aside>', 'promos': {'enlace': ['Abrir en Plan', '#/plan/estrategia'], 'filas': []}})
    D = DONDE_COMP
    donde_comp({**D, 'busca': '', 'boton': '', 'grupos': [], 'vacio': 'x', 'pista': '', 'ficha': {**D['ficha'], 'enlaces': [['a', '#/x']]}})
    donde_comp({**D, 'grupos': [{**D['grupos'][0], 'filas': [], 'nota': 'x'}, {**D['grupos'][1], 'al': ['left', 'left']}]})
    premios_comp({**PREMIOS_COMP, 'busca': 'gre', 'elegido': None, 'modo': 'Por vino', 'todos': True, 'buzon': 3, 'quien': 'x', 'guardado': '<p>Copiado.</p>'})
    premios_comp({**PREMIOS_COMP, 'busca': '', 'modo': 'Por concurso'})
    premios_comp({**PREMIOS_COMP, 'busca': 'zzz', 'elegido': 0})
    T = RECURSOS_TEL
    recursos_tel({**T, 'busca': 'x', 'promos': None, 'filas': [], 'vacio': 'x', 'resto': '', 'boton': 'Agregar material', 'reglas': False})
    recursos_tel({**T, 'busca': '', 'grupos': [{'titulo': 'a', 'cuenta': '1', 'filas': [['', 'b'], ['c', 'd']]}]})
    premios_tel(2, 'gre'); premios_tel(); premio_vino(0)
