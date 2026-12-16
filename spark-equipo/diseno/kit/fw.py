# More screens that take their data (see fv.py for the rule): the rest of Cuentas. Fed its sample, each one is its frame of
# the canvas to the letter; fed what public/n/*.js makes of /api/data, it is the live screen.
from fl import *
from fp import meta, CT
from desk import band, split, table, tr, card, nm, urg_item, urg_block, lnk
from fd import pg, filt, hint, mut, people, nw, num, acts, kvd, tint_block, t_item, sec_h, sbtn
from r3 import head_card
from fs import card_vacia
from fv import ir, TONO, _vacio

GENTE4 = ['Equipo', 'José Luis', 'Carlos', 'Daniel']


# ---------------- Cuentas: Cobranza, computer ----------------
def _c(cliente, persona, facturas, saldo, vieja, gestion, pronostico, sel=False, k=''):
    return {'k': k, 'cliente': cliente, 'persona': persona, 'facturas': facturas, 'saldo': saldo, 'vieja': vieja, 'gestion': gestion, 'pronostico': pronostico, 'sel': sel}


COBRANZA_COMP = {
    'titulo': 'Cobranza, final', 'panel': '', 'buzon': 4, 'quien': 'Eric · Dirección',
    # label, value, what it means, tone or None
    'banda': [['Por cobrar', '$320,920', '32 facturas de 18 clientes. Hace un mes: $371,800.', None],
              ['Vencido de más de 90 días', '$186,000', '58% del saldo. Hace un mes: 65%.', 'r'],
              ['Se espera cobrar en diciembre', '$141,700', 'Según lo que prometió cada cliente. Gestiones del mes: 14.', None]],
    # the balance by age: label, its share of the longest bar (0 to 100), the amount, whether it is the oldest
    'edades': [['Hasta 30 días', 33, '$61,400', False], ['31 a 60', 26, '$48,700', False], ['61 a 90', 13, '$24,820', False], ['Más de 90', 100, '$186,000', True]],
    # what needs a person: the heading; each client shown with what it owes, its tag, the link and where it leads; how many there are in all; a line about the ones not shown
    'urgente': ['Sin gestión en 30 días', [['Distribuidora Altiplano · Carlos', '$78,300 en 3 facturas. La más vieja, de 142 días. Envíos pausados.', '31 días', 'Abrir', ''],
                                           ['Bar Mezquite · José Luis', '$21,500 en 1 factura de 97 días.', '44 días', 'Abrir', '']], 2, ''],
    'personas': GENTE4, 'persona': 'Equipo',
    'filtros': [['Más de 90 días', 6, 'r'], ['61 a 90', 3, 'a'], ['31 a 60', 4, 'n'], ['Todas', 18, 'n']], 'filtro': 'Más de 90 días',
    'nota': 'La factura más vieja primero.', 'vacio': '', 'mes': 'dic',
    'filas': [_c('Distribuidora Altiplano', 'Carlos', '3', '$78,300', ['142 días', 'r'], 'Hace 31 días. "Pago parcial en enero."', '$25,000', True),
              _c('Vinos del Puerto', 'Carlos', '2', '$34,900', ['118 días', 'r'], 'Hace 6 días. Plan de pagos.', '$12,000'),
              _c('Terraza Olivo', 'Carlos', '1', '$22,700', ['104 días', 'r'], 'Hace 9 días. Promete el 20.', '$22,700'),
              _c('Bar Mezquite', 'José Luis', '1', '$21,500', ['97 días', 'r'], 'Hace 44 días.', 'Sin promesa'),
              _c('La Barra de Ana', 'José Luis', '2', '$16,200', ['95 días', 'r'], 'Hace 2 días. Paga el 19.', '$16,200'),
              _c('Hostal Cuatro Vientos', 'José Luis', '1', '$12,400', ['91 días', 'r'], 'Hace 8 días. Transferencia.', '$12,400')],
    # the card of the client chosen (None for none): numeros are label, value, the line under it, 'r' when the value is in red
    'ficha': {'antes': 'Carlos · CDMX · distribuidor', 'nombre': 'Distribuidora Altiplano', 'sub': 'Envíos pausados desde el 12 nov', 'acciones': [['Llamar', 'tel'], ['WhatsApp', 'wa']],
              'numeros': [['Saldo', '$78,300', '', 'r'], ['Promete', '$25,000', 'en enero', ''], ['Compró 2026', '$96,500', '', '']],
              'facturas': [['A-2291 · 27 jul', '$38,100 · 142 días'], ['A-2354 · 23 ago', '$27,600 · 115 días'], ['A-2402 · 12 sep', '$12,600 · 95 días']],
              'gestiones': [['15 nov, llamada (Carlos):', '"Pago parcial en enero, piden quitar recargos."']], 'enlaces': []},
}


def cobro_ficha_comp(F):
    P = [head_card(F['antes'], F['nombre'], F['sub'])]
    P.append(acts([(t, i) for t, i in F['acciones']], ('Registrar gestión', 'plus')) if F['acciones'] else f'<div style="display: flex;">{btn("Registrar gestión", "plus", "pri", True)}</div>')
    P.append(f'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">\n' + '\n'.join(
        f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">{k}</p><p class="num" style="font-size: 19px; font-weight: 700;{" color: " + RED + ";" if c == "r" else ""}">{v}</p>'
        + (f'<p style="font-size: 12.5px; color: {MUTED};">{t}</p>' if t else '') + '</div>' for k, v, t, c in F['numeros']) + '</div>')
    Fa = F['facturas']
    P.append(f'<div>{h2("Facturas")}<div style="margin-top: 4px;">{"".join(kvd(k, v) for k, v in Fa)}</div></div>')
    G = F['gestiones']
    P.append(f'<div>{h2("Gestiones")}' + (''.join(f'<p style="font-size: 14.5px; margin-top: {4 if i == 0 else 10}px;"><b>{b}</b> {t}</p>' for i, (b, t) in enumerate(G)) if G
                                           else f'<p style="font-size: 14.5px; color: {MUTED}; margin-top: 4px;">Sin gestiones registradas.</p>') + '</div>')
    if F['enlaces']: P.append('<div style="display: flex; flex-wrap: wrap; gap: 4px 18px;">' + ''.join(lnk(t) for t in F['enlaces']) + '</div>')
    if F.get('hilo'):      # live: notes on the account (fl.notas_bloque), under its actions
        Q = [P[0], P[1], notas_bloque(F['hilo'])]
        for i, x in enumerate(P):
            if i >= 2:
                Q.append(x)
        P = Q
    return card('\n'.join(P))


def cobranza_comp(d=COBRANZA_COMP):
    ag = ''.join(
        f'<div style="display: grid; grid-template-columns: 110px 1fr 84px; gap: 12px; align-items: center; font-size: 14px;"><span style="color: {BANDMUTED};">{n}</span>'
        f'{sbar(pct, None, ROSE, BR, 10)}<span class="num" style="text-align: right; font-weight: 700; color: {"#f2a493" if viejo else BANDTXT};">{v}</span></div>' for n, pct, v, viejo in d['edades'])
    aging = (f'<div style="flex: 2 1 420px; min-width: 0;"><p style="font-size: 13px; color: {BANDMUTED}; font-weight: 600; margin-bottom: 10px;">Antigüedad del saldo</p>'
             f'<div style="display: flex; flex-direction: column; gap: 9px;">{ag}</div></div>')
    stats = ''.join(f'<div style="flex: 1 1 190px; min-width: 0;">{s}</div>' for s in [d_stat(l, v, t, tone=k) for l, v, t, k in d['banda']])
    b = (f'<section style="background: {BAND}; color: {BANDTXT};"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 24px; display: flex; flex-direction: column; gap: 16px;">'
         f'{serif_h1("Cuentas", 40)}{tabs(CT, "Cobranza", dark=True)}'
         f'<div style="display: flex; flex-wrap: wrap; gap: 20px 40px; border-top: 1px solid {BR}; padding-top: 16px;">{stats}{aging}</div></div></section>')
    U = d['urgente'][1]
    urg = (urg_block(d['urgente'][0], d['urgente'][2], [urg_item(t, s, chip(tag, 'r'), ir(lnk(e), a)) for t, s, tag, e, a in U]
                     + ([f'<p style="font-size: 13.5px; color: {MUTED}; padding: 10px 0 12px;">{d["urgente"][3]}</p>'] if d['urgente'][3] else [])) + '<div style="height: 22px;"></div>') if U else ''
    f = filt(people(d['persona'], False, d['personas']) if d['personas'] else '', status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro']))
    al = ['left', 'left', 'right', 'right', 'left', 'left', 'right']
    rows = [tr([nm(x['cliente']), nw(x['persona']), num(x['facturas'], False), num(x['saldo']), chip(x['vieja'][0], x['vieja'][1]), mut(x['gestion']), num(x['pronostico'], False)], al, sel=x['sel'], key=x['k']) for x in d['filas']]
    left = (urg + f + hint(d['nota'])
            + (table(['Cliente', 'Vendedor', 'Facturas', 'Saldo', 'Más antigua', 'Última gestión', f'Pronóstico {d["mes"]}'], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>'))
    right = d['panel'] if d['panel'] else cobro_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ningún cliente elegido', 'Elige un cliente de la lista para ver sus facturas y sus gestiones.')
    return pg(d['titulo'], 'Cuentas', b, split(left, right), d['buzon'], d['quien'])


# ---------------- Cuentas: Cobranza, phone ----------------
COBRANZA_TEL = {
    'titulo': 'Cobranza del vendedor, etapa 0', 'buzon': 1,
    'hero': ['Por cobrar de tus cuentas', '$90,700', '8 facturas de 7 clientes'],
    # label, value, what it means, tone or None
    'banda': [['Vencido de más de 90 días', '$50,100', '55% de tu saldo, en 3 clientes.', 'r'], ['Prometido', '$46,900', '4 clientes dijeron cuándo pagan.', None]],
    # the heading; each client shown: name, what it owes, its tag, where a tap leads; how many there are in all; a line about the ones not shown
    'urgente': ['Sin gestión en 30 días', [['Bar Mezquite', '$21,500 en 1 factura de 97 días. Sin promesa de pago.', '44 días', '']], 1, ''],
    'filtros': [['Más de 90 días', 3, 'r'], ['61 a 90', 0, 'a'], ['31 a 60', 2, 'n'], ['Todas', 7, 'n']], 'filtro': 'Más de 90 días',
    'nota': 'La factura más vieja primero. Toca un cliente para ver sus facturas y registrar la gestión.',
    # client, balance, in how many invoices, the oldest one and its tone, the last follow-up, where a tap leads
    'filas': [['Bar Mezquite', '$21,500', '1 factura', '97 días', 'r', 'Última gestión hace 44 días · sin promesa', ''],
              ['La Barra de Ana', '$16,200', '2 facturas', '95 días', 'r', 'Gestión hace 2 días · paga el 19 de diciembre', ''],
              ['Hostal Cuatro Vientos', '$12,400', '1 factura', '91 días', 'r', 'Gestión hace 8 días · prometió transferencia', '']],
    'vacio': '', 'resto': '',
    # the balance by age: the total as it is said, each age with its pesos, and the longest bar
    'edades': {'total': '$90,700', 'filas': [['Hasta 30 días', 22300], ['31 a 60', 18300], ['61 a 90', 0], ['Más de 90', 50100]], 'tope': 50100},
}


def cobranza_tel(d=COBRANZA_TEL):
    H = d['hero']
    band = p_band(p_tabs(CT, 'Cobranza'), p_hero(H[0], H[1], H[2]),
                  p_stats(''.join(p_stat(l, v, t, tone=k) for l, v, t, k in d['banda']), flush=False))
    U = d['urgente'][1]
    urg = p_block(d['urgente'][0], d['urgente'][2], ''.join(ir(p_row(n, t, chip(tag, 'r'), i < len(U) - 1, rule=REDL), a) for i, (n, t, tag, a) in enumerate(U)), 'r', d['urgente'][3]) if U else ''
    chips = p_chips([(l, n, TONO[k]) for l, n, k in d['filtros']], d['filtro'])
    F = d['filas']
    lst = ('<div style="padding: 2px 16px 0;">'
           + (''.join(ir(p_row(n, f'<b style="color: {INK};">{saldo}</b> en {fact}', chip(dias, k), i < len(F) - 1, extra=meta(g) if g else ''), a) for i, (n, saldo, fact, dias, k, g, a) in enumerate(F)) if F else _vacio(d['vacio']))
           + (p_link(d['resto']) if d['resto'] else '') + '</div>')
    E = d['edades']
    aging = p_sec('Antigüedad del saldo', p_count(E['total']), p_bars([(a, v) for a, v in E['filas']], E['tope']), 22)
    body = p_top(d['buzon']) + band + urg + chips + p_hint(d['nota']) + lst + aging + p_foot('Cuentas')
    return d['titulo'], body


# ---------------- Cuentas: what one client owes, phone (a sheet) ----------------
COBRO_FICHA_TEL = {
    'titulo': 'Cobranza de un cliente, etapa 0', 'antes': 'Cobranza · San Miguel · bar', 'nombre': 'Bar Mezquite', 'sub': 'Tomás Rivas, dueño · 415 555 0151', 'bajo': 40,
    'etiquetas': [['Más de 90 días', 'r'], ['Sin gestión hace 44 días', 'r']], 'acciones': [['WhatsApp', 'wa'], ['Llamar', 'tel']],
    # label, value, the line under it, 'r' when that line is in red
    'numeros': [['Saldo', '$21,500', '1 factura', 'r'], ['Promete', 'Sin promesa', '', ''], ['Compró en 2026', '$58,300', 'último pedido el 10 de septiembre', '']],
    'facturas': [['A-2318 · 10 sep', '$21,500', '97 días', 'r']],
    # what was done to collect: when and how, in bold; what came of it
    'gestiones': [['2 nov, llamada:', '"Pagan cuando cierre el mes; cambiaron de dueño."'], ['14 oct, WhatsApp:', 'sin respuesta.']],
    'enlace': 'Abrir la ficha de la cuenta', 'ir': '',
}


def cobro_ficha_tel(d=COBRO_FICHA_TEL):
    A = d['acciones']
    two = ((f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">{"".join(btn(t, i, "sec", True) for t, i in A)}</div>'
            f'<div style="display: flex; margin-top: 8px;">{btn("Registrar gestión", "plus", "pri", True, 48)}</div>') if A
           else f'<div style="display: flex;">{btn("Registrar gestión", "plus", "pri", True, 48)}</div>')
    N = d['numeros']; Fa = d['facturas']; G = d['gestiones']
    inner = (sheet_head(d['antes'], d['nombre'], d['sub'])
             + (f'<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">{"".join(chip(t, k) for t, k in d["etiquetas"])}</div>' if d['etiquetas'] else '')
             + f'<div style="padding: 14px 16px 0;">{two}</div>'
             + (notas_bloque(d['hilo']) if d.get('hilo') else '')
             + f'<div style="padding: 10px 16px 0;">{"".join(p_kv(k, v, s, i < len(N) - 1, RED if c == "r" else MUTED) for i, (k, v, s, c) in enumerate(N))}</div>'
             + p_sec('Facturas', p_count(str(len(Fa))), ''.join(p_kv(k, v, s, i < len(Fa) - 1, RED if c == 'r' else MUTED) for i, (k, v, s, c) in enumerate(Fa)), 14)
             + p_sec('Gestiones', p_count(str(len(G))),
                     ''.join(f'<p style="font-size: 14.5px; padding: 8px 0;{" border-bottom: 1px solid " + RULE + ";" if i < len(G) - 1 else ""}"><b>{b}</b> {t}</p>' for i, (b, t) in enumerate(G)) if G
                     else f'<p style="font-size: 14.5px; color: {MUTED}; padding: 8px 0;">Sin gestiones registradas.</p>', 14)
             + (f'<div style="margin-top: auto; padding: 8px 16px 18px;">{ir(p_link(d["enlace"]), d["ir"])}</div>' if d['enlace'] else ''))
    return d['titulo'], p_sheet(d['nombre'], inner, d['bajo'])


# ---------------- Cuentas: Cómo va cada una, computer ----------------
def _b(l, v, t, de='', pct=None, tono=None, barras=None, que=''):
    # One number of the band: its label, the number, what goes beside it in small ("de 75"), the line under it, a bar (0 to 100),
    # its tone, and a count for each month of the year when it carries a small chart (with what the chart shows, for a screen reader).
    return {'l': l, 'v': v, 'de': de, 't': t, 'pct': pct, 'tono': tono, 'barras': barras, 'que': que}


def _y(cliente, persona, todo, pasado, actual, dif, doce, pedidos, cada, ritmo, ultimo, copeo='', k='', a=''):
    return {'k': k, 'cliente': cliente, 'copeo': copeo, 'persona': persona, 'todo': todo, 'pasado': pasado, 'actual': actual, 'dif': dif, 'doce': doce, 'pedidos': pedidos, 'cada': cada, 'ritmo': ritmo, 'ultimo': ultimo, 'ir': a}


COMOVA_COMP = {
    'titulo': 'Cómo va cada una, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección',
    'banda': [_b('Venta 2026 de las cuentas', '$3,000,900', '+14% contra 2025 a la misma fecha ($2,636,600). Todo 2025: $2,764,300.', tono='g'),
              _b('Clientes activos', '58', 'Pidieron en los últimos 90 días.', 'de 75', 77),
              _b('Clientes nuevos en diciembre', '2', 'En el año: 7, y 5 ya volvieron a pedir (71%).', barras=[0, 1, 0, 0, 0, 0, 0, 1, 0, 3, 0, 2], que='Clientes nuevos por mes en 2026'),
              _b('Pedido promedio', '$10,200', '23 pedidos en diciembre. Noviembre: $9,400.'),
              _b('Sirven por copa', '14', 'Iniciativa de copeo: meta al 31 de marzo. 2 por confirmar.', 'de 20', 70)],
    # the clients that moved the most against last year: the heading; each one shown with what happened, its tag and where a tap leads; how many in all; what is said when there is none
    'perdidas': ['Pérdidas críticas', [['Mesón Tula, Condesa · Carlos', '$119,600 a $88,500. Ya le tocaba pedir: 44 días.', '−$31,100', ''],
                                       ['Cantina Los Arcos · José Luis', '$149,600 a $122,700. Pide menos Rosado desde septiembre.', '−$26,900', ''],
                                       ['Vinoteca Salto · José Luis', '$71,300 a $52,900. Sin pedido en 40 días.', '−$18,400', '']], 3, ''],
    'ganancias': ['Ganancias fuertes', [['Grupo Pinar Polanco · Carlos', '$279,200 a $402,100. +44%.', '+$122,900', ''], ['Rosa de Sal · José Luis', 'Cliente nuevo. Último pedido hace 1 día.', '+$98,400', ''],
                                        ['Hacienda Tres Cruces · José Luis', '$163,600 a $214,300. +31%.', '+$50,700', '']], 3, ''],
    # where each account stands: how many have no stage; what is still to win (in bold, the rest, the link and where it leads); each stage with its count, its money, its bar and what the money is
    'embudo': {'sin': '4 sin etapa', 'ganar': ['Por ganar: $920,000 al año', 'en 25 cuentas que todavía no compran regular.', 'Abrir Lo que viene', ''],
               'etapas': [['Contacto inicial', '11', '$380,000', 16, 'Estimado al año si llegan a comprar.'], ['En proceso', '14', '$540,000', 23, 'Estimado al año si llegan a comprar.'],
                          ['Catalogado', '19', '$612,400', 26, 'Vendido en 2026.'], ['Compra regular', '27', '$2,388,500', 100, 'Vendido en 2026.']]},
    'personas': GENTE4, 'persona': 'Equipo',
    'filtros': [['Todas', 75, 'n'], ['Ya les tocaba', 6, 'a'], ['Al corriente', 62, 'g'], ['Inactivas', 7, 'n'], ['Con copeo', 14, 'n']], 'filtro': 'Todas',
    'orden': 'La que más compra primero', 'anios': ['2025', '2026'], 'vacio': '', 'resto': 'Ver las 75',
    'filas': [_y('Grupo Pinar Polanco', 'Carlos', '$291,800', '$279,200', '$402,100', ['+$122,900 · +44%', 'g'], '$414,700', '26 pedidos', '14 días', ['Al corriente', 'g'], '12 dic', 'Chenin Blanc, Rosado'),
              _y('Hacienda Tres Cruces', 'José Luis', '$171,900', '$163,600', '$214,300', ['+$50,700 · +31%', 'g'], '$222,600', '20 pedidos', '18 días', ['Al corriente', 'g'], '11 dic', 'Chenin Blanc'),
              _y('Ópalo Distribución', 'Carlos', '$236,400', '$224,800', '$197,800', ['−$27,000 · −12%', 'r'], '$209,400', '12 pedidos', '30 días', ['Al corriente', 'g'], '9 dic'),
              _y('Hotel Piedra Viva', 'José Luis', '$159,300', '$152,800', '$186,400', ['+$33,600 · +22%', 'g'], '$192,900', '14 pedidos', '25 días', ['Al corriente', 'g'], '2 dic', 'Rosado'),
              _y('Bistró Lumbre', 'Carlos', '$158,900', '$151,100', '$163,200', ['+$12,100 · +8%', 'g'], '$171,000', '17 pedidos', '21 días', ['Al corriente', 'g'], '15 dic', 'Chenin Blanc'),
              _y('Cantina Los Arcos', 'José Luis', '$157,400', '$149,600', '$122,700', ['−$26,900 · −18%', 'r'], '$130,500', '15 pedidos', '21 días', ['Al corriente', 'g'], '14 dic'),
              _y('Mesón Tula, Condesa', 'Carlos', '$126,100', '$119,600', '$88,500', ['−$31,100 · −26%', 'r'], '$95,000', '9 pedidos', '33 días', ['Ya le tocaba', 'a'], '2 nov')],
}


def _stat_comp(s):
    v = s['v'] + (f' <span style="font-size: 17px; color: #c9c4b7;">{s["de"]}</span>' if s['de'] else '')
    if s['barras']: return d_stat_chart(s['l'], v, mes_bars(s['barras'], s['que']), s['t'])
    return d_stat(s['l'], v, s['t'], s['pct'], tone=s['tono'])


def _nadie(titulo, t):
    return (f'<section style="border: 1px solid {RULE}; background: {CARD}; border-radius: 14px; padding: 14px 18px;"><h2 style="font-size: 17px; font-weight: 700;">{titulo}</h2>'
            f'<p style="font-size: 14px; color: {MUTED}; margin-top: 4px;">{t}</p></section>')


def comova_comp(d=COMOVA_COMP):
    b = band('Cuentas', CT, 'Cómo va cada una', [_stat_comp(s) for s in d['banda']])
    P = d['perdidas']; G = d['ganancias']
    perd = urg_block(P[0], P[2], [ir(t_item(t, s, chip(tag, 'r'), rule=REDL), a) for t, s, tag, a in P[1]]) if P[1] else _nadie(P[0], P[3])
    gan = tint_block(G[0], G[2], [ir(t_item(t, s, chip(tag, 'g')), a) for t, s, tag, a in G[1]]) if G[1] else _nadie(G[0], G[3])

    def stage(n, c, v, w, note):
        return (f'<div style="min-width: 0;"><p style="font-weight: 650;">{n} <span class="num" style="color: {MUTED}; font-weight: 500;">{c}</span></p>'
                f'<p class="num" style="font-size: 19px; font-weight: 700; margin-top: 2px;">{v}</p><div style="margin: 7px 0 6px;">{sbar(w, None, ACC, RULE, 6)}</div>'
                f'<p style="font-size: 13px; color: {MUTED};">{note}</p></div>')
    E = d['embudo']; W = E['ganar']
    emb = (f'<section style="border: 1px solid {RULE}; background: {CARD}; border-radius: 14px; padding: 14px 18px 16px; margin-bottom: 22px;">'
           f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px 18px; flex-wrap: wrap; margin-bottom: 12px;">'
           f'<h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">Embudo {chip(E["sin"], "a") if E["sin"] else ""}</h2>'
           + (f'<p style="font-size: 14.5px;"><b>{W[0]}</b> {W[1]} {ir(lnk(W[2]), W[3])}</p>' if W else '') + '</div>'
           f'<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 28px;">'
           + ''.join(stage(n, c, v, w, note) for n, c, v, w, note in E['etapas']) + '</div></section>')
    three = (f'<div style="display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px;"><div style="flex: 1 1 380px; min-width: 0;">{perd}</div>'
             f'<div style="flex: 1 1 380px; min-width: 0;">{gan}</div></div>' + emb)
    f = filt(people(d['persona'], False, d['personas']) if d['personas'] else '', status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro']))
    al = ['left', 'left', 'right', 'right', 'right', 'right', 'left', 'left', 'left']

    def sub(t):
        return f'<div class="num" style="font-size: 13px; color: {MUTED}; white-space: nowrap;">{t}</div>'
    rows = [ir(tr([nm(x['cliente'], ('Copeo: ' + x['copeo']) if x['copeo'] else ''), nw(x['persona']), num(x['pasado'], False) + sub(f'todo el año {x["todo"]}'), num(x['actual']),
                   f'<span class="num" style="color: {GRN if x["dif"][1] == "g" else RED if x["dif"][1] == "r" else MUTED}; font-weight: 650; white-space: nowrap;">{x["dif"][0]}</span>',
                   num(x['doce'], False) + sub(x['pedidos']), mut(nw(x['cada'])), chip(x['ritmo'][0], x['ritmo'][1]), mut(nw(x['ultimo']))], al, key=x['k']), x['ir'])
            for x in d['filas']]
    A = d['anios']
    tbl = (sec_h('Año contra año', mut(d['orden']))
           + (table(['Cliente', 'Vendedor', f'{A[0]} a la fecha', A[1], 'Diferencia', 'Últimos 12 meses', 'Pide cada', 'Ritmo', 'Último pedido'], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>')
           + (lnk(d['resto']) if d['resto'] else ''))
    return pg(d['titulo'], 'Cuentas', b, three + f + tbl, d['buzon'], d['quien'])


# ---------------- Cuentas: Cómo va cada una, phone ----------------
COMOVA_TEL = {
    'titulo': 'Cómo va cada una, etapa 0', 'buzon': 1,
    'hero': ['Tus 26 cuentas, venta 2026 al 16 dic', '$1,284,600', '+18% contra 2025 a la misma fecha ($1,088,600)'],
    'banda': [_b('Clientes activos', '22 de 26', 'Pidieron en los últimos 90 días.', pct=85),
              _b('Clientes nuevos este mes', '1', 'Bistró Corredor. En el año: 4, y 3 volvieron a pedir.', barras=[0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1], que='Clientes nuevos por mes en 2026'),
              _b('Pedido promedio', '$12,500', '9 pedidos en diciembre.')],
    # the heading; each client shown with what happened, its tag and where a tap leads; how many in all; what is said when there is none
    'perdidas': ['Pérdidas críticas', [['Cantina Los Arcos', '$149,600 a $122,700. Pide menos Rosado desde septiembre.', '−$26,900', ''],
                                       ['Fonda Ámbar', '$89,100 a $79,300. Dejó de pedir el Tinto Joven en octubre.', '−$9,800', '']], 2, ''],
    'ganancias': ['Ganancias fuertes', [['Rosa de Sal', 'Cliente nuevo. Último pedido hace 1 día.', '+$98,400', ''], ['Hacienda Tres Cruces', '$163,600 a $214,300. +31%.', '+$50,700', ''],
                                        ['Hotel Piedra Viva', '$152,800 a $186,400. +22%.', '+$33,600', '']], 3, ''],
    'filtros': [['Todas', 26, 'n'], ['Ya les tocaba', 2, 'a'], ['Al corriente', 23, 'g'], ['Inactivas', 1, 'n'], ['Con copeo', 6, 'acc']], 'filtro': 'Todas',
    'nota': 'La que más compra primero.', 'anio': '2026', 'vacio': '', 'resto': 'Ver las 26',
    # client, sold this year, the change and its tone, its rhythm, last year and twelve months, its tags, where a tap leads
    'filas': [['Hacienda Tres Cruces', '$214,300', '+31%', 'g', 'Compra regular · cada 18 días · último 11 dic', '2025 completo $171,900 · 12 meses $222,600', [['Copeo: Chenin Blanc', 'acc']], ''],
              ['Hotel Piedra Viva', '$186,400', '+22%', 'g', 'Catalogado · cada 25 días · último 2 dic', '2025 completo $159,300 · 12 meses $192,900', [['Copeo: Rosado', 'acc']], ''],
              ['La Mezcalera del Jardín', '$151,900', '+9%', 'g', 'Compra regular · cada 20 días · último 5 dic', '2025 completo $146,000 · 12 meses $158,500', [['Copeo: Rosado', 'acc']], ''],
              ['Cantina Los Arcos', '$122,700', '−18%', 'r', 'Compra regular · cada 21 días · último 14 dic', '2025 completo $157,400 · 12 meses $130,500', [], ''],
              ['Terraza Nopal', '$61,200', '+4%', 'g', 'Catalogado · cada 24 días · último 9 dic', '2025 completo $61,900 · 12 meses $64,300', [], '']],
    # how many accounts stand in each stage, and the longest bar
    'embudo': {'filas': [['Contacto inicial', 3], ['En proceso', 4], ['Catalogado', 8], ['Compra regular', 11]], 'tope': 11},
}


def comova_tel(d=COMOVA_TEL):
    H = d['hero']
    band = p_band(p_tabs(CT, 'Cómo va cada una'), p_hero(H[0], H[1], H[2]),
                  p_stats(''.join(p_stat_x(s['l'], s['v'], s['t'], mes_bars(s['barras'], s['que'])) if s['barras'] else p_stat(s['l'], s['v'], s['t'], s['pct'], tone=s['tono']) for s in d['banda']), flush=False))
    P = d['perdidas']; G = d['ganancias']
    perd = (p_block(P[0], P[2], ''.join(ir(p_row(n, t, chip(tag, 'r'), i < len(P[1]) - 1, rule=REDL), a) for i, (n, t, tag, a) in enumerate(P[1]))) if P[1]
            else f'<p style="margin: 16px 16px 0; font-size: 14px; color: {MUTED};"><b style="color: {INK};">{P[0]}:</b> {P[3]}</p>')
    gan = ((f'<section style="margin: 12px 16px 0; border: 1px solid {GRNL}; background: {GRNT}; border-radius: 12px; padding: 10px 14px 2px;">'
            f'<h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">{G[0]} {chip(str(G[2]), "g")}</h2>'
            + ''.join(ir(p_row(n, t, chip(tag, 'g'), i < len(G[1]) - 1, rule=GRNL), a) for i, (n, t, tag, a) in enumerate(G[1])) + '</section>') if G[1]
           else f'<p style="margin: 12px 16px 0; font-size: 14px; color: {MUTED};"><b style="color: {INK};">{G[0]}:</b> {G[3]}</p>')
    chips = p_chips([(l, n, TONO[k]) for l, n, k in d['filtros']], d['filtro'], '18px 16px 2px')
    F = d['filas']

    def a(n, v, dd, k, m, m2, tags, line):
        ex = (meta(m) if m else '') + (meta(m2) if m2 else '') + (f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px;">{"".join(chip(t, c) for t, c in tags)}</span>' if tags else '')
        return p_row(n, f'<span class="num" style="color: {INK}; font-weight: 650;">{v}</span> en {d["anio"]}', chip(dd, k) if dd else '', line, extra=ex)
    lst = ('<div style="padding: 2px 16px 0;">'
           + (''.join(ir(a(n, v, dd, k, m, m2, tags, i < len(F) - 1), r) for i, (n, v, dd, k, m, m2, tags, r) in enumerate(F)) if F else _vacio(d['vacio']))
           + (p_link(d['resto']) if d['resto'] else '') + '</div>')
    E = d['embudo']
    emb = p_sec('Embudo: en qué etapa está cada cuenta', '', p_bars([(n, c) for n, c in E['filas']], E['tope'], '{}', 118, 28), 16)
    body = p_top(d['buzon']) + band + perd + gan + chips + p_hint(d['nota']) + lst + emb + p_foot('Cuentas')
    return d['titulo'], body


# ---------------- Cuentas: Directorio, computer ----------------
def _d(cuenta, lugar, contacto, tel, correo, atiende, copeo, encuesta, sel=False, k='', no='No', pide=True):
    # copeo and encuesta are a tag (text and tone) or None; no: what is said of an account with no copeo tag ("No", or a dash when nobody knows);
    # pide: whether what is missing is asked for ("Falta"), or the account is somebody else's to keep (a dash)
    return {'k': k, 'cuenta': cuenta, 'lugar': lugar, 'contacto': contacto, 'tel': tel, 'correo': correo, 'atiende': atiende, 'copeo': copeo, 'no': no, 'pide': pide, 'encuesta': encuesta, 'sel': sel}


DIRECTORIO_COMP = {
    'titulo': 'Directorio, final', 'panel': '', 'buzon': 4, 'quien': 'Eric · Dirección', 'vivo': False, 'busca': '', 'nueva': True,
    'banda': [_b('Cuentas en el libro', '88', '75 en México · 13 en Estados Unidos.'), _b('Con datos completos', '61', 'Meta: 88 de 88 el lunes 28.', 'de 88', 69),
              _b('Sin correo', '19', 'Sin persona de contacto: 8.', tono='a'), _b('Encuestas del trimestre', '19 contentos', 'De 22 respuestas. 2 regulares y 1 no contento: hay que llamarle.'),
              _b('Les toca encuesta', '9', 'Clientes activos sin encuesta en 90 días.', tono='a')],
    # what is missing in the book: in red, the rest, and how many each person owes (None when nothing is missing)
    'falta': ['Faltan datos en 27 cuentas.', 'Cada una necesita persona de contacto, teléfono y correo.', ['José Luis: 5', 'Carlos: 12', 'Daniel: 10']],
    'filtros': [['Todas', 88, 'n'], ['Incompletas', 27, 'a'], ['México', 75, 'n'], ['Estados Unidos', 13, 'n'], ['Con copeo', 14, 'n'], ['Les toca encuesta', 9, 'a']], 'filtro': 'Todas',
    'nota': 'Por zona y por nombre. Una fila abre a su gente, su copeo y su encuesta.', 'vacio': '', 'resto': 'Ver las 88',
    # by zone: its name, how many accounts it has in all, and the ones shown
    'grupos': [['Bajío', 26, [_d('Cantina Los Arcos', 'Cantina · San Miguel', 'Rubén Lara, dueño', '415 555 0101', True, 'José Luis', None, ['No contento · 2 nov', 'r']),
                              _d('Hacienda Tres Cruces', 'Hotel · San Miguel', 'Paola Ibarra, eventos', '415 555 0102', True, 'José Luis', ['Chenin Blanc', 'acc'], ['Contenta · 12 oct', 'g']),
                              _d('Hotel Piedra Viva', 'Hotel · San Miguel', 'Mariana Ruiz, compras', '415 555 0100', False, 'José Luis', ['Rosado', 'acc'], ['Le toca', 'a'], True),
                              _d('La Mezcalera del Jardín', 'Bar · San Miguel', 'Sofía Luna, bar', '415 555 0103', True, 'José Luis', ['Rosado', 'acc'], ['Contenta · 5 nov', 'g'])]],
               ['CDMX y Centro', 37, [_d('Bistró Lumbre', 'Restaurante · Roma Norte', 'Renata Cruz, gerente', '55 5555 0104', True, 'Carlos', ['Chenin Blanc', 'acc'], ['Enviada hace 3 días', 'n']),
                                      _d('Comedor Arena', 'Restaurante · Condesa', 'Luis Tapia, dueño', '', True, 'Daniel', None, ['Le toca', 'a']),
                                      _d('Grupo Pinar Polanco', 'Grupo · Polanco', 'Andrés Lozano, sommelier', '55 5555 0105', True, 'Carlos', ['Chenin Blanc, Rosado', 'acc'], ['Contento · 30 sep', 'g']),
                                      _d('Ópalo Distribución', 'Distribuidor · CDMX', 'Jorge Medina, director', '55 5555 0106', False, 'Carlos', None, ['Le toca', 'a'])]],
               ['Estados Unidos · Texas', 13, []]],
    # the distributors in the United States: heading, what the number is, each one with its state and its cases, the link to the rest (None for none)
    'usa': {'titulo': 'Distribuidores en Estados Unidos', 'nota': 'Cajas enviadas en 2026, del reporte del importador',
            'filas': [['Hill Country Wine Co.', 'Texas', '41'], ['Front Range Beverage', 'Colorado', '28'], ['Gulf Coast Spirits', 'Texas', '19'], ['Prairie Wine Partners', 'Illinois', '12']], 'resto': 'Ver los 12'},
    # the card of the account chosen (None for none). gente: name, what the person does there, and the parts of the line under it (text, and whether it is missing).
    # sin: what is said when nobody is known there and nobody is asked for it (empty: the contact person is missing).
    # datos: what and what is known of it. encuesta: the survey ready to send (None when it cannot be sent): for whom, the message, the buttons and the small print.
    'ficha': {'sin': '', 'antes': 'Hotel · San Miguel · la atiende José Luis', 'nombre': 'Hotel Piedra Viva', 'acciones': [['WhatsApp', 'wa'], ['Llamar', 'tel']], 'editar': True,
              'gente': [['Mariana Ruiz', 'compras', [['415 555 0100', False], ['correo', True]]], ['Darío Peña', 'chef', [['415 555 0107', False], ['sin correo', False]]],
                        ['Lucía Ortiz', 'cuentas por pagar', [['415 555 0108', False], ['con correo', False]]]],
              'datos': [['Entrega', 'Aldama 53, Centro. Recibe martes y jueves, de 9 a 12.'], ['Copeo', 'Rosado, 12 botellas al mes. Lo confirmó José Luis el 2 dic.'], ['Encuesta', 'Le toca. La última, el 14 sep: contenta.']],
              'encuesta': {'para': 'Encuesta para Mariana Ruiz', 'texto': 'Hola Mariana, soy Eric, de Dos Búhos. Gracias por tenernos en el hotel este año. ¿Me regalas 20 segundos para decirnos cómo te hemos atendido? Es una carita y un comentario.',
                           'enviar': 'Enviar por WhatsApp', 'cambiar': 'Cambiar el mensaje',
                           'nota': 'La puede mandar quien lleva la cuenta o Dirección. Queda como contacto de quien la manda; la respuesta también, y si no está contenta les avisa a los dos en Urgente.'},
              'enlaces': []},
}
_MISS = f'<span style="color: {AMB}; font-weight: 650;">Falta</span>'


def directorio_ficha_comp(F):
    def per(n, role, partes):
        return (f'<div style="padding: 9px 0; border-bottom: 1px solid {RULE};"><p style="font-weight: 650;">' + (f'{n} <span style="font-weight: 400; color: {MUTED};">· {role}</span>' if role else n) + '</p>'
                f'<p style="font-size: 14px;" class="num">{" · ".join((_MISS + " " + t) if falta else t for t, falta in partes)}</p></div>')
    A = F['acciones']; E = F['encuesta']
    P = [(f'<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{F["antes"]}</p>\n'
          f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">{F["nombre"]}</h2></div>{icon_btn("x", "Cerrar", color=INK)}</div>')]
    if A or F['editar']:
        P.append(f'<div style="display: flex; gap: 8px;">{"".join(btn(t, i, "sec", True) for t, i in A)}{btn("Editar", None, "sec") if F["editar"] else ""}</div>')
    G = F['gente']
    nadie = f'<p style="font-size: 14.5px; margin-top: 4px; color: {MUTED};">{F["sin"]}</p>' if F['sin'] else f'<p style="font-size: 14.5px; margin-top: 4px;">{_MISS} la persona de contacto.</p>'
    P.append(f'<div>{h2("Su gente")}' + (''.join(per(n, r, pp) for n, r, pp in G) if G else nadie) + '</div>')
    if F['datos']: P.append('<div>' + ''.join(kvd(k, v, 90) for k, v in F['datos']) + '</div>')
    if E:
        P.append(f'<div style="border: 1px solid {FIELD}; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;">\n'
                 f'<p style="font-size: 13px; font-weight: 700; color: {ACC};">{E["para"]}</p>\n'
                 f'<p style="font-size: 14.5px;">{E["texto"]} {chip("Liga de la encuesta", "n", True)}</p>\n'
                 f'<div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">{btn(E["enviar"], "wa")}{sbtn(E["cambiar"]) if E["cambiar"] else ""}</div>\n'
                 f'<p style="font-size: 13px; color: {MUTED};">{E["nota"]}</p></div>')
    if F['enlaces']: P.append('<div style="display: flex; flex-wrap: wrap; gap: 4px 18px;">' + ''.join(lnk(t) for t in F['enlaces']) + '</div>')
    if F.get('hilo'):      # live: notes on the account (fl.notas_bloque), under its actions
        Q = [P[0], P[1], notas_bloque(F['hilo'])]
        for i, x in enumerate(P):
            if i >= 2:
                Q.append(x)
        P = Q
    return card('\n'.join(P))


def directorio_comp(d=DIRECTORIO_COMP):
    b = band('Cuentas', CT, 'Directorio', [_stat_comp(s) for s in d['banda']], right=btn('Nueva cuenta', 'plus') if d['nueva'] else '')
    Fa = d['falta']
    falta = (f'<div style="border: 1px solid {REDL}; background: {REDT}; border-radius: 12px; padding: 10px 14px; margin-bottom: 14px; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center;">'
             f'<p style="flex: 1 1 320px;"><b style="color: {RED};">{Fa[0]}</b> {Fa[1]}</p>'
             f'<div style="display: flex; gap: 6px; flex-wrap: wrap;">{"".join(chip(t, "r") for t in Fa[2])}</div></div>') if Fa else ''
    campo = (f'<input id="busca-dir" value="{d["busca"]}" placeholder="Buscar cuenta, persona, teléfono o ciudad" autocomplete="off" style="flex: 1; min-width: 0; min-height: 42px; border: 0; outline: 0; background: transparent; font: inherit; color: {INK};">'
             if d['vivo'] else '<span>Buscar cuenta, persona, teléfono o ciudad</span>')
    search = (f'<label style="flex: 1 1 240px; display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; padding: 0 12px; color: {MUTED};">'
              f'{ic("search", 18)}{campo}</label>')
    f = (f'<div style="display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; margin-bottom: 12px;">{search}'
         + status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro']) + '</div>')
    ok = f'<span style="color: {GRN}; font-weight: 650;">Sí</span>'

    def grp(t, n):
        return f'<tr><td colspan="8" style="padding: 16px 0 6px; font-weight: 700; border-bottom: 1px solid {RULE};">{t} <span class="num" style="color: {MUTED}; font-weight: 500;">{n}</span></td></tr>'

    def r(x):
        falta = _MISS if x['pide'] else mut('—')
        return tr([nm(x['cuenta'], x['lugar']), x['contacto'] if x['contacto'] else falta, num(x['tel'], False) if x['tel'] else falta, ok if x['correo'] else falta, nw(x['atiende']),
                   chip(x['copeo'][0], x['copeo'][1]) if x['copeo'] else mut(x['no']), chip(x['encuesta'][0], x['encuesta'][1]) if x['encuesta'] else ''], sel=x['sel'], key=x['k'])
    rows = []
    for t, n, L in d['grupos']:
        rows.append(grp(t, n))
        for x in L: rows.append(r(x))
    U = d['usa']
    usd = (f'<section style="margin-top: 26px;">{sec_h(U["titulo"], mut(U["nota"]))}'
           + table(['Distribuidor', 'Estado', 'Cajas'], [tr([nm(n), e, num(c)], ['left', 'left', 'right']) for n, e, c in U['filas']], ['left', 'left', 'right']) + (lnk(U['resto']) if U['resto'] else '') + '</section>') if U else ''
    left = (falta + f + hint(d['nota'])
            + (table(['Cuenta', 'Contacto', 'Teléfono', 'Correo', 'Atiende', 'Copeo', 'Encuesta'], rows) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>') + (lnk(d['resto']) if d['resto'] else '') + usd)
    right = d['panel'] if d['panel'] else directorio_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ninguna cuenta elegida', 'Elige una cuenta de la lista para ver a su gente, su copeo y su encuesta.')
    return pg(d['titulo'], 'Cuentas', b, split(left, right), d['buzon'], d['quien'])


# ---------------- Cuentas: Directorio, phone ----------------
DIRECTORIO_TEL = {
    'titulo': 'Directorio del vendedor, final', 'buzon': 1, 'vivo': False, 'busca': '',
    # label, value, what it means, bar or None, tone or None
    'banda': [['Directorio completo', '21 de 26', 'Meta: 26 de 26 el lunes 28.', 81, None], ['Sirven por copa', '6', 'En noviembre: 4.', None, None]],
    'filtros': [['Todas', 26, 'n'], ['Incompletas', 5, 'a'], ['Con copeo', 6, 'acc'], ['Les toca encuesta', 3, 'a']], 'filtro': 'Todas',
    'nota': 'Por nombre. Toca una cuenta para ver a su gente, llamar o escribir.', 'vacio': '', 'resto': 'Ver las 26',
    # account, who to talk to there, the phone, its tags (text and tone), where a tap leads
    'filas': [['Bistró Corredor', 'Iván Soto, gerente', '415 555 0111', [['Encuesta: contento', 'g']], ''], ['Café Arriero', 'Falta el comprador', '415 555 0112', [['Falta comprador', 'a'], ['Falta correo', 'a']], ''],
              ['Cantina Los Arcos', 'Rubén Lara, dueño', '415 555 0101', [['Encuesta: no contento', 'r']], ''], ['Casa Olmo', 'Elena Prado, eventos', '415 555 0113', [['Encuesta: le toca', 'a']], ''],
              ['Fonda Ámbar', 'Tere Aguilar, dueña', '415 555 0114', [['Copeo: Chenin Blanc', 'acc']], ''], ['Hacienda Tres Cruces', 'Paola Ibarra, eventos', '415 555 0102', [['Copeo: Chenin Blanc', 'acc'], ['Encuesta: contenta', 'g']], ''],
              ['Hotel Piedra Viva', 'Mariana Ruiz, compras', '415 555 0100', [['Copeo: Rosado', 'acc'], ['Falta correo', 'a']], '']],
}


def directorio_tel(d=DIRECTORIO_TEL):
    campo = (f'<input id="busca-dir" value="{d["busca"]}" placeholder="Buscar cuenta, persona o teléfono" autocomplete="off" style="flex: 1; min-width: 0; min-height: 46px; border: 0; outline: 0; background: transparent; font: inherit; color: {BANDTXT};">'
             if d['vivo'] else '<span>Buscar cuenta, persona o teléfono</span>')
    band = p_band(p_tabs(CT, 'Directorio'),
                  f'<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: {BANDTXT}; margin-bottom: 2px;">{ic("search", 20)}{campo}</label>',
                  p_stats(''.join(p_stat(l, v, t, pct, tone=k) for l, v, t, pct, k in d['banda']), flush=False))
    chips = p_chips([(l, n, TONO[k]) for l, n, k in d['filtros']], d['filtro'])
    F = d['filas']

    def fila(n, who, tel, tags, line):
        t = ''.join(chip(x, k) for x, k in tags)
        ex = (meta(tel) if tel else '') + (f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px;">{t}</span>' if t else '')
        return p_row(n, who, '', line, extra=ex)
    lst = ('<div style="padding: 2px 16px 0;">'
           + (''.join(ir(fila(n, who, tel, tags, i < len(F) - 1), a) for i, (n, who, tel, tags, a) in enumerate(F)) if F else _vacio(d['vacio']))
           + (p_link(d['resto']) if d['resto'] else '') + '</div>')
    body = p_top(d['buzon']) + band + chips + p_hint(d['nota']) + lst + p_foot('Cuentas')
    return d['titulo'], body


def ensayo():
    # What no frame holds (nothing owed, nobody to call, no follow-ups), drawn once when the kit is converted so those branches have been seen.
    V = {**COBRANZA_COMP, 'urgente': ['Sin gestión en 30 días', [], 0, ''], 'filas': [], 'vacio': 'Nada', 'personas': None, 'ficha': None}
    cobranza_comp(V); cobranza_comp({**COBRANZA_COMP, 'panel': '<aside></aside>', 'ficha': {**COBRANZA_COMP['ficha'], 'acciones': [], 'gestiones': [], 'enlaces': ['x'], 'facturas': []}})
    cobranza_comp({**COBRANZA_COMP, 'urgente': ['x', [['a', 'b', 'c', 'd', '#/x']], 5, 'y 4 más'], 'filas': [_c('a', 'b', '1', '$1', ['1 día', 'a'], '', '', False, 'k')],
                   'ficha': {**COBRANZA_COMP['ficha'], 'gestiones': [['a', 'b'], ['c', 'd']]}})
    cobranza_tel({**COBRANZA_TEL, 'urgente': ['x', [], 0, ''], 'filas': [], 'vacio': 'Nada', 'resto': 'Ver más'})
    cobranza_tel({**COBRANZA_TEL, 'urgente': ['x', [['a', 'b', 'c', '#/x'], ['a', 'b', 'c', '']], 6, 'y 4 más'], 'filas': [['a', '$1', '1 factura', '1 día', 'a', '', '#/x']]})
    cobro_ficha_tel({**COBRO_FICHA_TEL, 'etiquetas': [], 'acciones': [], 'gestiones': [], 'facturas': [], 'enlace': '', 'ir': ''})
    cobro_ficha_tel({**COBRO_FICHA_TEL, 'ir': '#/x'})
    S = {**COMOVA_COMP, 'perdidas': ['Pérdidas críticas', [], 0, 'Ninguna'], 'ganancias': ['Ganancias fuertes', [], 0, 'Ninguna'], 'filas': [], 'vacio': 'Nada', 'resto': '', 'personas': None,
         'embudo': {'sin': '', 'ganar': None, 'etapas': COMOVA_COMP['embudo']['etapas']}}
    comova_comp(S); comova_comp({**COMOVA_COMP, 'perdidas': ['a', [['a', 'b', 'c', '#/x']], 1, ''], 'ganancias': ['a', [['a', 'b', 'c', '#/x']], 1, ''],
                                 'filas': [_y('a', 'b', '$1', '$1', '$1', ['igual', ''], '$1', '1 pedido', '—', ['Nuevo', 'acc'], '1 dic', '', 'k', '#/x')]})
    comova_tel({**COMOVA_TEL, 'perdidas': ['a', [], 0, 'Ninguna'], 'ganancias': ['a', [], 0, 'Ninguna'], 'filas': [], 'vacio': 'Nada', 'resto': ''})
    FD = DIRECTORIO_COMP['ficha']
    directorio_comp({**DIRECTORIO_COMP, 'vivo': True, 'busca': 'ho', 'nueva': False, 'falta': None, 'grupos': [], 'vacio': 'Nada', 'resto': '', 'usa': None, 'ficha': None})
    directorio_comp({**DIRECTORIO_COMP, 'panel': '<aside></aside>', 'usa': {**DIRECTORIO_COMP['usa'], 'resto': ''},
                     'grupos': [['a', 1, [_d('a', 'b', '', '', False, 'c', None, None, False, 'k'), _d('a', 'b', '', '', False, 'c', None, None, False, 'k', '—', False)]]], 'ficha': {**FD, 'acciones': [], 'editar': False, 'gente': [], 'datos': [], 'encuesta': None, 'enlaces': ['x']}})
    directorio_comp({**DIRECTORIO_COMP, 'ficha': {**FD, 'gente': [['a', '', [['b', True]]]], 'encuesta': {**FD['encuesta'], 'cambiar': ''}}})
    directorio_comp({**DIRECTORIO_COMP, 'ficha': {**FD, 'sin': 'x', 'gente': []}})
    directorio_tel({**DIRECTORIO_TEL, 'vivo': True, 'busca': 'ho', 'filas': [], 'vacio': 'Nada', 'resto': ''})
    directorio_tel({**DIRECTORIO_TEL, 'filas': [['a', '', '', [], '#/x']], 'banda': [['a', '1', 'b', None, 'r']]})
    comova_tel({**COMOVA_TEL, 'perdidas': ['a', [['a', 'b', 'c', '#/x']], 1, ''], 'ganancias': ['a', [['a', 'b', 'c', '#/x']], 1, ''], 'filas': [['a', '$1', '', 'n', '', '', [], '#/x']],
                'banda': [_b('a', '1', 'b', pct=None, tono='r')]})
