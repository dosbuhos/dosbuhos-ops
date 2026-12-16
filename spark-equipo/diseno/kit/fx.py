# More screens that take their data (see fv.py for the rule): Ventas. Fed its sample, each one is its frame of the canvas
# to the letter; fed what public/n/*.js makes of /api/data, it is the live screen.
from fl import *
from desk import band, split, table, tr, card, nm, urg_item, urg_block, lnk
from fd import pg, filt, hint, mut, people, nw, num, sec_h
from fd2 import pcard, phead, cap, cards3, lrow, gauge
from fq import p_seg_dark, when, note_card
from fp import meta
from fv import ir

VT6 = ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Efectividad', 'Por confirmar · 2']
VT4 = ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Por confirmar']
_TONO = {'': INK, 'g': GRN, 'a': AMB, 'r': RED}


def flechas(antes=True, despues=True):
    # The arrows to the month (or week) before and after. One that leads nowhere is dimmed and does nothing.
    a = arrows('')
    if not antes: a = a.replace('aria-label="Anterior" style="', 'aria-label="Anterior" disabled style="opacity: .35; ', 1)
    if not despues: a = a.replace('aria-label="Siguiente" style="', 'aria-label="Siguiente" disabled style="opacity: .35; ', 1)
    return a


def _s(l, v, t, pct=None, pace=None, tono=None):
    # A number of the computer band: its name, the number, what it means, and a bar with the pace mark when it has a goal.
    return {'l': l, 'v': v, 't': t, 'pct': pct, 'pace': pace, 'tono': tono}


def _stats(B):
    return [d_stat(s['l'], s['v'], s['t'], s['pct'], s['pace'], tone=s['tono']) for s in B]


# ---------------- Ventas del mes, computer ----------------
def _o(dia, cliente, orden, quien, fact, pago, total, a=''):
    # an order: its day, the client, its number, whose it is, whether it is invoiced, whether it is paid ('' when there is no invoice yet), the amount, where a tap leads
    return {'dia': dia, 'cliente': cliente, 'orden': orden, 'quien': quien, 'fact': fact, 'pago': pago, 'total': total, 'ir': a}


VENTAS_COMP = {
    'titulo': 'Ventas del mes, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'mes': 'Diciembre 2026', 'pestanas': VT6, 'antes': True, 'despues': True,
    'banda': [_s('Vendido en diciembre', '$234,000', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57), _s('Contra diciembre 2025', '+13%', 'A la misma fecha: $207,400.', tono='g'),
              _s('Vendido en el año', '$3,000,900', '94% de $3,200,000. El ritmo pide 95%: faltan $53,400.', 94, 95), _s('Sin facturar', '$18,400', '2 pedidos. Facturado sin pagar: $83,500.'),
              _s('Por confirmar', '2 pedidos', '$28,600 que no cuentan todavía.', tono='a')],
    'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'persona': 'Equipo',
    # each person's card: who, what they cover, the tag (text and tone, or None); the month and the year as [heading, the amount, its goal in words, percent, pace, the line under it, tone]
    # (no percent: no goal, the amount alone and the line as a note); and the cells between them [what, value, tone]
    'tarjetas': [
        {'nombre': 'José Luis', 'rol': 'San Miguel, Bajío, Querétaro', 'tag': ['Arriba del ritmo', 'g'],
         'mes': ['Diciembre', '$112,300', '70% de $160,000', 70, 57, 'Va $20,900 arriba del ritmo del mes (la raya).', 'g'],
         'celdas': [['Contra dic 2025', '+16%', 'g'], ['Órdenes', '9', ''], ['Clientes', '9', ''], ['Sin facturar', '$0', ''], ['Facturado sin pagar', '$22,300', ''], ['Por confirmar', '$28,600', 'a']],
         'anio': ['Meta de ventas 2026', '$1,284,600', '95% de $1,350,000', 95, 95, 'Meta a la fecha: $1,281,400. Va $3,200 arriba.', 'g']},
        {'nombre': 'Carlos', 'rol': 'CDMX, Monterrey, Caribe, Los Cabos', 'tag': ['Arriba del ritmo', 'g'],
         'mes': ['Diciembre', '$121,700', '68% de $180,000', 68, 57, 'Va $18,800 arriba del ritmo del mes (la raya).', 'g'],
         'celdas': [['Contra dic 2025', '+10%', 'g'], ['Órdenes', '14', ''], ['Clientes', '11', ''], ['Sin facturar', '$18,400', ''], ['Facturado sin pagar', '$61,200', ''], ['Por confirmar', '$0', '']],
         'anio': ['Meta de ventas 2026', '$1,716,300', '93% de $1,850,000', 93, 96, 'Meta a la fecha: $1,772,900. Le faltan $56,600.', 'a']},
        {'nombre': 'Tito · casa', 'rol': 'Las cuentas que llevan Eric y Diane. No entra en el total del equipo.', 'tag': ['Sin meta', 'n'],
         'mes': ['Diciembre', '$34,400', '', None, None, '', ''],
         'celdas': [['Contra dic 2025', '+6%', 'g'], ['Órdenes', '4', ''], ['Clientes', '4', ''], ['Sin facturar', '$0', ''], ['Facturado sin pagar', '$0', ''], ['Por confirmar', '$0', '']],
         'anio': ['Año 2026', '$412,000', '', None, None, 'Con el importador de Texas: $148,000. En 2025, a la misma fecha: $388,700.', '']}],
    # the orders of the month: the note beside the heading, the filters and the one that is on, the line over the table, the rows, the link to the rest, what is said when there are none
    'ordenes': {'nota': 'Antes de IEPS e IVA', 'filtros': [['Todas', 23, 'n'], ['Sin facturar', 2, 'a'], ['Sin pagar', 7, 'a'], ['Pagadas', 14, 'g']], 'filtro': 'Todas',
                'pista': 'La más reciente primero. Una fila abre el pedido con sus vinos.', 'resto': 'Ver las 23', 'vacio': '',
                'filas': [_o('15 dic', 'Rosa de Sal', 'SO-1204', 'José Luis', 'Facturada', 'Sin pagar', '$13,600'), _o('15 dic', 'Bistró Lumbre', 'SO-1203', 'Carlos', 'Sin facturar', '', '$16,900'),
                          _o('14 dic', 'Cantina Los Arcos', 'SO-1201', 'José Luis', 'Facturada', 'Sin pagar', '$8,700'), _o('14 dic', 'Café Olivar', 'SO-1200', 'Carlos', 'Sin facturar', '', '$1,500'),
                          _o('14 dic', 'Hostal Azul', 'SO-1199', 'Carlos', 'Facturada', 'Pagada', '$500'), _o('12 dic', 'Grupo Pinar Polanco', 'SO-1198', 'Carlos', 'Facturada', 'Sin pagar', '$27,400'),
                          _o('11 dic', 'Hacienda Tres Cruces', 'SO-1196', 'José Luis', 'Facturada', 'Pagada', '$21,600'), _o('9 dic', 'Terraza Nopal', 'SO-1189', 'José Luis', 'Facturada', 'Pagada', '$7,900')]},
    # what needs a person: heading, how many, each one [title, what, tag, its tone, the link, where it leads], and the link under the block [text, where] (None for none). None: nothing to resolve.
    'resolver': ['Por resolver', 8, [['2 pedidos por confirmar', '$28,600 a "Público en general", de José Luis. No cuentan hasta decir qué son.', 'Ventas', 'r', 'Ver', ''],
                                     ['Mesón Tula, Condesa · Carlos', 'Sin pedido este mes. Último: 2 nov, $9,700.', '44 días', 'a', 'Abrir', ''],
                                     ['Vinoteca Salto · José Luis', 'Sin pedido este mes. Último: 6 nov, $12,900.', '40 días', 'a', 'Abrir', ''],
                                     ['Café Arriero · José Luis', 'Sin pedido este mes. Último: 12 nov, $8,400.', '34 días', 'a', 'Abrir', '']], ['Ver las 6 cuentas sin pedido este mes', '']],
    'calma': '',
    # month by month: the note beside the heading, who has a goal, each month [name, whether it is the one in course, then per person goal, sold, percent and its tone, then the team's sold, percent and tone],
    # the year's row in the same shape, and the small print. None: nobody has a goal this year.
    'meses': {'nota': 'Meta 2026: $3,200,000 · Meta 2027: $3,590,000', 'gente': ['José Luis', 'Carlos'],
              'filas': [['Enero', False, [['$85,000', '$78,400', '92%', 'a'], ['$120,000', '$109,300', '91%', 'a']], ['$187,700', '92%', 'a']],
                        ['Febrero', False, [['$90,000', '$96,200', '107%', 'g'], ['$130,000', '$124,800', '96%', 'a']], ['$221,000', '100%', 'g']],
                        ['Marzo', False, [['$100,000', '$91,700', '92%', 'a'], ['$140,000', '$131,500', '94%', 'a']], ['$223,200', '93%', 'a']],
                        ['Abril', False, [['$100,000', '$104,300', '104%', 'g'], ['$145,000', '$150,200', '104%', 'g']], ['$254,500', '104%', 'g']],
                        ['Mayo', False, [['$105,000', '$99,800', '95%', 'a'], ['$150,000', '$139,600', '93%', 'a']], ['$239,400', '94%', 'a']],
                        ['Junio', False, [['$100,000', '$88,600', '89%', 'r'], ['$145,000', '$128,400', '89%', 'r']], ['$217,000', '89%', 'r']],
                        ['Julio', False, [['$105,000', '$112,900', '108%', 'g'], ['$150,000', '$147,900', '99%', 'a']], ['$260,800', '102%', 'g']],
                        ['Agosto', False, [['$110,000', '$101,500', '92%', 'a'], ['$155,000', '$151,300', '98%', 'a']], ['$252,800', '95%', 'a']],
                        ['Septiembre', False, [['$125,000', '$131,200', '105%', 'g'], ['$170,000', '$163,800', '96%', 'a']], ['$295,000', '100%', 'g']],
                        ['Octubre', False, [['$130,000', '$127,400', '98%', 'a'], ['$180,000', '$171,200', '95%', 'a']], ['$298,600', '96%', 'a']],
                        ['Noviembre', False, [['$140,000', '$140,300', '100%', 'g'], ['$185,000', '$176,600', '95%', 'a']], ['$316,900', '98%', 'a']],
                        ['Diciembre, al 16', True, [['$160,000', '$112,300', '70%', 'n'], ['$180,000', '$121,700', '68%', 'n']], ['$234,000', '69%', 'n']]],
              'anio': [[['$1,350,000', '$1,284,600', '95%', 'n'], ['$1,850,000', '$1,716,300', '93%', 'n']], ['$3,000,900', '94%', 'n']],
              'pie': 'Vendido: pedidos de Zoho sin impuestos, sin muestras ni la cuenta de la casa. Verde: 100% o más. Ámbar: de 90 a 99%. Rojo: menos de 90%.'},
}


def _dinero(val, label, pct, pace, line, tono):
    if pct is None:      # no goal: the amount alone, and a note when there is one
        return (f'<div><span class="num" style="font-size: 30px; font-weight: 700; letter-spacing: -0.01em;">{val}</span>'
                + (f'<p style="font-size: 13.5px; color: {MUTED}; margin-top: 6px;">{line}</p>' if line else '') + '</div>')
    col = {'': MUTED, 'g': GRN, 'a': AMB, 'r': RED}[tono]
    return (f'<div><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">'
            f'<span class="num" style="font-size: 30px; font-weight: 700; letter-spacing: -0.01em;">{val}</span><span style="font-size: 14px; color: {MUTED};">{label}</span></div>'
            f'<div style="margin: 8px 0 6px;">{sbar(pct, pace, ACC, RULE, 8, INK)}</div><p style="font-size: 13.5px; color: {col}; font-weight: {650 if tono else 400};">{line}</p></div>')


def _celdas(items):
    return (f'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 14px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">'
            + ''.join(f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600; white-space: nowrap;">{k}</p>'
                      f'<p class="num" style="font-size: 16px; font-weight: 700; color: {_TONO[c]};">{v}</p></div>' for k, v, c in items) + '</div>')


def _tarjeta(t):
    M = t['mes']; A = t['anio']
    return pcard(phead(t['nombre'], t['rol'], chip(t['tag'][0], t['tag'][1]) if t['tag'] else '') + cap(M[0]) + _dinero(M[1], M[2], M[3], M[4], M[5], M[6])
                 + (_celdas(t['celdas']) if t['celdas'] else '') + cap(A[0]) + _dinero(A[1], A[2], A[3], A[4], A[5], A[6]))


def _pc(p, k):
    col = {'n': MUTED, 'g': GRN, 'a': AMB, 'r': RED}[k]
    return f'<span class="num" style="color: {col}; font-weight: 650;">{p}</span>'


def ventas_comp(d=VENTAS_COMP):
    b = band(d['mes'], d['pestanas'], 'Ventas del mes', _stats(d['banda']), right=flechas(d['antes'], d['despues']))
    top = filt(status_tabs([(n, '', 'n') for n in d['personas']], d['persona'])) + cards3(*[_tarjeta(t) for t in d['tarjetas']])
    O = d['ordenes']
    alo = ['left', 'left', 'left', 'left', 'left', 'left', 'right']
    orows = [ir(tr([mut(nw(o['dia'])), nm(o['cliente']), mut(o['orden']), nw(o['quien']), chip(o['fact'], 'a') if o['fact'] != 'Facturada' else mut(o['fact']),
                    (chip(o['pago'], 'g' if o['pago'] == 'Pagada' else 'a') if o['pago'] else mut('Falta la factura')), num(o['total'])], alo), o['ir']) for o in O['filas']]
    ords = (f'<section>{sec_h("Órdenes del mes", mut(O["nota"]))}'
            + f'<div style="margin-bottom: 10px;">{status_tabs([(l, n, k) for l, n, k in O["filtros"]], O["filtro"])}</div>'
            + hint(O['pista'])
            + (table(['Fecha', 'Cliente', 'Orden', 'Vendedor', 'Facturación', 'Pago', 'Total'], orows, alo) if orows else f'<p style="color: {MUTED}; padding: 18px 0;">{O["vacio"]}</p>')
            + (lnk(O['resto']) if O['resto'] else '') + '</section>')
    R = d['resolver']
    res = ((urg_block(R[0], R[1], [urg_item(t, s, chip(tag, k), ir(lnk(l), a)) for t, s, tag, k, l, a in R[2]]) + (ir(lnk(R[3][0]), R[3][1]) if R[3] else '')) if R
           else f'<section style="border: 1px solid {RULE}; background: {CARD}; border-radius: 14px; padding: 14px 18px;"><h2 style="font-size: 17px; font-weight: 700;">Por resolver</h2>'
                f'<p style="font-size: 14px; color: {MUTED}; margin-top: 4px;">{d["calma"]}</p></section>')
    M = d['meses']
    mes = ''
    if M:
        n = len(M['gente'])
        al = ['left'] + ['right'] * (3 * n + 2)

        def fila(nombre, cur, P, E, negro=False):
            c = [f'<b>{nombre}</b>' if cur or negro else nombre]
            for meta, vend, p, k in P: c += [num(meta, negro), num(vend), _pc(p, k)]
            return tr(c + [num(E[0]), _pc(E[1], E[2])], al, sel=cur)
        rows = [fila(m, cur, P, E) for m, cur, P, E in M['filas']] + [fila('Año', False, M['anio'][0], M['anio'][1], True)]

        def gh(t, k):
            return (f'<th colspan="{k}" style="padding: 0 12px 0 0;"><div style="margin-left: 36px; border-bottom: 2px solid {INK}; padding: 4px 0 5px; text-align: right; font-size: 14px; font-weight: 700;">{t}</div></th>')
        grp = '<tr><th></th>' + ''.join(gh(g, 3) for g in M['gente']) + gh('Equipo', 2) + '</tr>'
        tbl = table(['Mes'] + ['Meta', 'Vendido', '%'] * n + ['Vendido', '%'], rows, al).replace('<thead>', '<thead>' + grp, 1)
        mes = (f'<section style="margin-top: 32px;">{sec_h("Mes por mes: meta contra vendido", mut(M["nota"]))}{tbl}'
               f'<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">{M["pie"]}</p></section>')
    body = top + f'<div style="margin-top: 30px;">{split(ords, res)}</div>' + mes
    return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien'])


# ---------------- Ventas del mes, phone ----------------
VENTAS_TEL = {
    'titulo': 'Ventas del mes del vendedor, etapa 0', 'buzon': 1, 'mes': 'Diciembre 2026', 'pestanas': VT4, 'antes': True, 'despues': True,
    'heroe': ['Vendido al 16 de diciembre', '$112,300', '70% de tu meta de $160,000'],
    # the bar of the month against its goal: percent, pace, and the two ends of the line under it (None: no goal)
    'barra': [70, 57, 'La raya es el ritmo del mes: 57%', 'Meta'],
    # label, value, what it means, bar and pace or None, tone or None
    'banda': [['Contra el ritmo', '+$20,900', 'Si sigues así cierras en $197,000.', None, None, 'g'], ['Contra diciembre 2025', '+16%', 'A la misma fecha llevabas $96,800.', None, None, 'g'],
              ['Lo que viene en 4 semanas', '$131,200', 'Resurtidos de tus clientes, clientes nuevos y cobranza.', None, None, None],
              ['El equipo en diciembre', '$234,000', '69% de la meta de $340,000. Va $39,700 arriba del ritmo.', 69, 57, None]],
    'detalle': [['Órdenes', '9', 'de 9 clientes'], ['Sin facturar', '$0', ''], ['Facturado sin pagar', '$22,300', '2 facturas']],
    # what needs a person: heading, how many, each one [title, what, tag, its tone, where it leads] (None: nothing)
    'resolver': ['Por resolver', 4, [['2 pedidos por confirmar', '$28,600 a "Público en general". No cuentan como venta hasta que digas qué son.', 'Decir qué son', 'r', ''],
                                     ['Café Arriero', 'Sin pedido este mes. Último 12 nov · $8,400', '34 días', 'a', ''], ['Vinoteca Salto', 'Sin pedido este mes. Último 6 nov · $12,900', '40 días', 'a', ''],
                                     ['Mercado 33', 'Sin pedido este mes. Último 28 oct · $5,600', '49 días', 'a', '']]],
    # the year against its goal: heading, the link beside it, what was sold, percent and pace, and the lines under it [what, value, note, tone of the note] (None: no goal this year)
    'plan': ['Meta de ventas 2026', 'Mes por mes', '$1,284,600', 95, 95, [['Meta a la fecha', '$1,281,400', 'Vas $3,200 arriba.', 'g'], ['Meta del año', '$1,350,000', 'Llevas 95%.', ''], ['Meta 2027', '$1,550,000', '+21% sobre 2026', '']]],
    # week by week: label and amount, and the longest bar
    'semanas': {'filas': [['1 al 6 dic', 49200], ['7 al 13 dic', 40800], ['14 al 16 dic', 22300]], 'tope': 49200},
    # the orders: the count beside the heading, each one [day, client, its number and state, amount, where it leads], the link to the rest, what is said when there are none
    'ordenes': {'cuenta': '9 · sin IVA, de Zoho', 'resto': 'Ver las 9', 'vacio': '',
                'filas': [['15 dic', 'Rosa de Sal', 'SO-1204 · facturada, sin pagar', '$13,600', ''], ['14 dic', 'Cantina Los Arcos', 'SO-1201 · facturada, sin pagar', '$8,700', ''],
                          ['11 dic', 'Hacienda Tres Cruces', 'SO-1196 · pagada', '$21,600', ''], ['9 dic', 'Terraza Nopal', 'SO-1189 · pagada', '$7,900', ''], ['8 dic', 'Casa Olmo', 'SO-1185 · pagada', '$11,300', '']]},
}


def ventas_tel(d=VENTAS_TEL):
    H = d['heroe']; B = d['barra']
    barra = (f'<div>{sbar(B[0], B[1], ROSE, BR, 8, BANDTXT)}<p style="display: flex; justify-content: space-between; font-size: 13px; color: {BANDMUTED}; margin-top: 6px;"><span>{B[2]}</span><span>{B[3]}</span></p></div>') if B else ''
    band = p_band(p_title(d['mes'], right=flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'Ventas del mes'), p_hero(H[0], H[1], H[2]), barra,
                  p_stats(''.join(p_stat(l, v, t, pct, pace, tone=k) for l, v, t, pct, pace, k in d['banda']), flush=False))
    D_ = d['detalle']
    det = ('<section style="padding: 14px 16px 0;"><div>' + ''.join(p_kv(k, v, s, line=i < len(D_) - 1) for i, (k, v, s) in enumerate(D_)) + '</div></section>') if D_ else ''
    R = d['resolver']
    res = p_block(R[0], R[1], ''.join(ir(p_row(t, s, chip(tag, k), line=i < len(R[2]) - 1, rule=AMBL), a) for i, (t, s, tag, k, a) in enumerate(R[2])), 'a') if R else ''
    P = d['plan']
    plan = p_sec(P[0], p_link(P[1]) if P[1] else '',
                 f'<div style="padding: 2px 0 4px;"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">'
                 f'<span style="font-size: 14px; color: {MUTED};">Vendido en el año</span><span class="num" style="font-weight: 700; font-size: 17px;">{P[2]}</span></div>'
                 f'<div style="margin: 8px 0 6px;">{sbar(P[3], P[4], ACC, RULE, 8, INK)}</div></div>'
                 + f'<div style="border-top: 1px solid {RULE}; margin-top: 6px;">'
                 + ''.join(p_kv(k, v, s, line=i < len(P[5]) - 1, sub_color={'': MUTED, 'g': GRN, 'a': AMB, 'r': RED}[t]) for i, (k, v, s, t) in enumerate(P[5])) + '</div>') if P else ''
    S = d['semanas']
    sem = p_sec('Por semana', '', p_bars([(a, v) for a, v in S['filas']], S['tope'], '${:,}', 96, 70)) if S['filas'] else ''
    O = d['ordenes']
    ped = p_sec('Órdenes del mes', p_count(O['cuenta']), (''.join(
        ir(f'<button type="button" style="width: 100%; border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; min-height: 56px; display: flex; '
           f'align-items: center; gap: 12px; text-align: left; padding: 6px 0;"><span class="num" style="width: 48px; font-size: 13px; color: {MUTED}; font-weight: 650;">{f}</span>'
           f'<span style="flex: 1; min-width: 0;"><span style="display: block; font-weight: 600;">{n}</span><span style="display: block; font-size: 13px; color: {MUTED};">{st}</span></span>'
           f'<span class="num" style="font-weight: 650;">{v}</span></button>', a) for f, n, st, v, a in O['filas']) if O['filas'] else f'<p style="color: {MUTED}; padding: 10px 0 4px;">{O["vacio"]}</p>')
        + (p_link(O['resto']) if O['resto'] else ''))
    body = p_top(d['buzon']) + band + det + res + plan + sem + ped + p_foot('Ventas')
    return d['titulo'], body


# ---------------- Semanas y meses, computer ----------------
W16 = {'José Luis': [8, 20, 15, 12, 13, 26, 11, 18, 14, 21, 23, 27, 29, 28, 31, 14], 'Carlos': [7, 10, 7, 8, 6, 15, 12, 14, 13, 13, 22, 26, 30, 33, 34, 19], 'Daniel': [16, 20, 18, 15, 21, 18, 15, 20, 19, 22, 18, 21, 20, 24, 22, 9]}
M16 = ['sep', '', '', '', '', 'oct', '', '', '', 'nov', '', '', '', 'dic', '', '']


def _p(nombre, rol, tag, pct, grande, caja, filas, tend, valores):
    # a person's week (or month): the tag (text and tone), the gauge, the big count, the box under it [bold line, second line], the rows [what, value],
    # and the trend: its tag (text and tone), its note and the counts it draws (None: no trend to draw)
    return {'nombre': nombre, 'rol': rol, 'tag': tag, 'pct': pct, 'grande': grande, 'caja': caja, 'filas': filas, 'tend': tend, 'valores': valores}


SEMANAS_COMP = {
    'titulo': 'Semanas y meses, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'cuando': 'Semana del 14 al 20 de diciembre', 'pestanas': VT6, 'periodo': 'Semana', 'antes': True, 'despues': True,
    'banda': [_s('Contactos del equipo', '42 <span style="font-size: 17px; color: #c9c4b7;">de 90</span>', 'Al miércoles el ritmo pide 54. La semana pasada cerró en 87.', 47, 60),
              _s('Por persona al día', '4.7', 'La meta es 6. La semana pasada: 5.8.', tono='a'), _s('Vendido en la semana', '$41,200', '5 órdenes. La semana pasada: $92,000 en 9.'),
              _s('Trabajo registrado', '22 h de 72 h', 'Estimado: visita 1 h, llamada 10 min, mensaje 5 min.')],
    'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'persona': 'Equipo', 'bajo': 'contactos al miércoles', 'tope': 40, 'tendencia': 'Tendencia, 16 semanas',
    'tarjetas': [
        _p('José Luis', 'San Miguel, Bajío, Querétaro', ['Regular · en curso', 'a'], 78, '14 de 18', ['4.7 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 6 h de 24 h.'],
           [['Ventas de la semana', '$22,300 · 2 órd.'], ['Cuentas distintas', '11'], ['Visitas en persona', '5'], ['Llamadas', '3'], ['Mensajes (WhatsApp, correo)', '6'], ['Prospección', '2'], ['Catas, capacitaciones, eventos', '1'], ['Cobranza', '1']],
           [['Subiendo', 'g'], 'De 19 a 29 por semana: las últimas 4 completas contra las 4 anteriores.'], W16['José Luis']),
        _p('Carlos', 'CDMX, Monterrey', ['Productiva · en curso', 'g'], 100, '19 de 18', ['6.3 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 9 h de 24 h.'],
           [['Ventas de la semana', '$18,900 · 3 órd.'], ['Cuentas distintas', '15'], ['Visitas en persona', '8'], ['Llamadas', '5'], ['Mensajes (WhatsApp, correo)', '6'], ['Prospección', '4'], ['Catas, capacitaciones, eventos', '2'], ['Cobranza', '2']],
           [['Subiendo', 'g'], 'De 16 a 31 por semana: las últimas 4 completas contra las 4 anteriores.'], W16['Carlos']),
        _p('Daniel', 'Embajador en CDMX', ['Floja · en curso', 'r'], 50, '9 de 18', ['3 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 6 h de 24 h.'],
           [['Ventas de la semana', 'No lleva venta directa'], ['Cuentas distintas', '8'], ['Visitas en persona', '6'], ['Llamadas', '1'], ['Mensajes (WhatsApp, correo)', '2'], ['Prospección', '1'], ['Catas, capacitaciones, eventos', '2'], ['Cobranza', '0']],
           [['Estable', 'n'], 'De 20 a 22 por semana: las últimas 4 completas contra las 4 anteriores.'], W16['Daniel'])],
    # the weeks as lights: the note, the month over each column ('' where it goes on), each person with a count per week, which column is in course (-1: none), and the bounds of green and amber
    'semaforo': {'nota': 'Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15. La última va en curso.', 'meses': M16, 'filas': [[n, W16[n]] for n in ['José Luis', 'Carlos', 'Daniel']], 'actual': 15, 'verde': 30, 'ambar': 15},
    # who they talked to: the count, each contact [day, who, account, what came of it, activity, medium, time, where a tap leads], the link to the rest, what is said when there are none
    'contactos': {'cuenta': '42 esta semana', 'resto': 'Ver los 42', 'vacio': '',
                  'filas': [['16 dic', 'Carlos', 'Norvin, Monterrey', 'Acepta la cata para restaurantes en enero; propone el 21.', 'Prospección', 'Llamada', '10 min', ''],
                            ['15 dic', 'José Luis', 'Rosa de Sal', 'Hicieron pedido de $13,600. Quieren capacitación en enero.', 'Seguimiento', 'Presencial', '1 h', ''],
                            ['15 dic', 'Carlos', 'Bistró Lumbre', 'Quieren el Chenin Blanc por copa desde enero.', 'Cata / prueba de vino', 'Presencial', '1 h', ''],
                            ['15 dic', 'Daniel', 'Pulquería Lirio', 'Le gustó el Rosado; manda pedido la próxima semana.', 'Seguimiento', 'WhatsApp', '5 min', ''],
                            ['14 dic', 'José Luis', 'Cantina Los Arcos', 'Pidieron Rosado para Navidad; falta confirmar cajas.', 'Seguimiento', 'Presencial', '1 h', '']]},
    # what they sold: the count, each order [what, amount], what is said when there are none
    'vendido': {'cuenta': '5 órdenes · $41,200', 'vacio': '', 'filas': [['15 dic · Rosa de Sal · José Luis', '$13,600'], ['15 dic · Bistró Lumbre · Carlos', '$16,900'], ['14 dic · Cantina Los Arcos · José Luis', '$8,700'],
                                                                         ['14 dic · Café Olivar · Carlos', '$1,500'], ['14 dic · Hostal Azul · Carlos', '$500']]},
}


def chispa(vals, w=300, h=72, top=40, verde=30, ambar=15, que='Contactos por semana, 16 semanas'):
    # The counts as a line over the three bands (red, amber, green). One count alone is a dot.
    n = len(vals); sx = (w - 8) / max(1, n - 1)

    def y(v):
        return h - 5 - (min(v, top) / top) * (h - 10)
    pts = ' '.join(f'{4 + i * sx:.1f},{y(v):.1f}' for i, v in enumerate(vals))

    def bnd(a, c, col):
        return f'<rect x="0" y="{y(c):.1f}" width="{w}" height="{y(a) - y(c):.1f}" fill="{col}"></rect>'
    return (f'<svg viewBox="0 0 {w} {h}" style="display: block; width: 100%; height: auto;" role="img" aria-label="{que}">'
            + bnd(verde, top, GRNT) + bnd(ambar, verde, AMBT) + bnd(0, ambar, REDT)
            + f'<polyline points="{pts}" fill="none" stroke="{ACC}" stroke-width="2" stroke-linejoin="round"></polyline>'
            + f'<circle cx="{4 + (n - 1) * sx:.1f}" cy="{y(vals[-1]):.1f}" r="3.5" fill="{ACC}" stroke="{GROUND}" stroke-width="1.5"></circle></svg>')


def _luz(v, verde, ambar):
    return (GRNT, GRN) if v >= verde else ((AMBT, AMB) if v >= ambar else (REDT, RED))


def _semaforo(S):
    def cell(v, cur):
        bg, fg = _luz(v, S['verde'], S['ambar'])
        return (f'<td style="padding: 3px;"><div class="num" style="height: 34px; min-width: 34px; border-radius: 7px; background: {bg}; color: {fg}; font-weight: 700; '
                f'display: grid; place-items: center; border: 2px solid {INK if cur else bg};">{v}</div></td>')
    head = '<tr><th></th>' + ''.join(f'<th style="font-size: 12.5px; font-weight: 600; color: {MUTED}; text-align: left; padding: 0 3px 4px;">{m}</th>' for m in S['meses']) + '</tr>'
    body = ''.join(f'<tr><th scope="row" style="text-align: left; font-weight: 650; font-size: 14.5px; padding-right: 12px; white-space: nowrap;">{n}</th>'
                   + ''.join(cell(v, i == S['actual']) for i, v in enumerate(vs)) + '</tr>' for n, vs in S['filas'])
    return f'<div style="overflow-x: auto;"><table style="border-collapse: collapse; width: 100%;"><thead>{head}</thead><tbody>{body}</tbody></table></div>'


def _periodo(activo, antes, despues):
    def b(t):
        on = t == activo
        return (f'<button type="button" {"aria-pressed=\"true\" " if on else ""}style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; '
                f'background: {BANDTXT if on else "transparent"}; color: {INK if on else BANDTXT}; font-weight: 650;">{t}</button>')
    return (f'<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;"><div role="group" aria-label="Periodo" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">'
            f'{b("Semana")}{b("Mes")}</div>{flechas(antes, despues)}</div>')


def semanas_comp(d=SEMANAS_COMP):
    b = band(d['cuando'], d['pestanas'], 'Semanas y meses', _stats(d['banda']), right=_periodo(d['periodo'], d['antes'], d['despues']))

    def person(t):
        k = t['tag'][1]
        box = {'g': (GRNT, GRNL), 'a': (AMBT, AMBL), 'r': (REDT, REDL), 'n': (CARD, RULE)}[k]
        T = t['tend']
        return pcard(phead(t['nombre'], t['rol'], chip(t['tag'][0], k))
                     + f'<div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap;">{gauge(t["pct"], 170)}'
                       f'<div><p class="num" style="font-size: 34px; font-weight: 700; line-height: 1;">{t["grande"]}</p><p style="font-size: 14px; color: {MUTED};">{d["bajo"]}</p></div></div>'
                     + f'<div style="padding: 10px 12px; border-radius: 10px; background: {box[0]}; border: 1px solid {box[1]}; font-size: 14.5px;"><b>{t["caja"][0]}</b><br>{t["caja"][1]}</div>'
                     + '<div>' + ''.join(lrow(a, c) for a, c in t['filas']) + '</div>'
                     + ((f'<div><div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">{cap(d["tendencia"])}{chip(T[0][0], T[0][1])}</div>{chispa(t["valores"], 300, 72, d["tope"])}'
                         f'<p style="font-size: 13px; color: {MUTED}; margin-top: 6px;">{T[1]}</p></div>') if T else ''))
    c3 = cards3(*[person(t) for t in d['tarjetas']])
    S = d['semaforo']
    sem = (f'<section style="margin-top: 28px;">{sec_h("Semáforo", mut(S["nota"]))}{_semaforo(S)}</section>') if S else ''
    C = d['contactos']
    al = ['left', 'left', 'left', 'left', 'left', 'right']
    rows = [ir(tr([mut(nw(f)), nw(q), nm(a, r), act, mut(md), num(t, False)], al), go) for f, q, a, r, act, md, t, go in C['filas']]
    quien = (f'<section style="margin-top: 28px;">{sec_h("A quién contactaron", mut(C["cuenta"]))}'
             + (table(['Fecha', 'Quién', 'Cuenta y resultado', 'Actividad', 'Medio', 'Tiempo'], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{C["vacio"]}</p>')
             + (lnk(C['resto']) if C['resto'] else '') + '</section>')
    V = d['vendido']
    vend = card(h2('Qué vendieron', mut(V['cuenta'])) + ('<div style="margin-top: -10px;">' + ''.join(lrow(a, v) for a, v in V['filas']) + '</div>' if V['filas'] else f'<p style="font-size: 14.5px; color: {MUTED}; margin-top: -8px;">{V["vacio"]}</p>'))
    body = filt(status_tabs([(n, '', 'n') for n in d['personas']], d['persona'])) + c3 + sem + split(quien, f'<div style="margin-top: 28px;">{vend}</div>')
    return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien'])


# ---------------- Semanas y meses, phone ----------------
SEMANAS_TEL = {
    'titulo': 'Semanas y meses del vendedor, etapa 0', 'buzon': 1, 'cuando': '14 al 20 dic', 'antetitulo': 'Semana', 'pestanas': VT4, 'periodo': 'Semana', 'antes': True, 'despues': True,
    # label, value, what it means, bar and pace or None, tone or None
    'banda': [['Contactos', '14 de 30', 'Al miércoles el ritmo pide 18: te faltan 4. Vas en 4.7 al día y la meta es 6.', 47, 60, None], ['Vendido en la semana', '$22,300', '2 órdenes. La semana pasada: $40,800.', None, None, None],
              ['Trabajo registrado', '6 h de 24 h', 'Estimado: visita 1 h, llamada 10 min, mensaje 5 min.', None, None, None]],
    # how the week (or month) stands: the tag (text and tone) and the key beside it (None: nothing to say yet)
    'nivel': [['Regular · en curso', 'a'], 'Verde: 30 contactos o más. Ámbar: de 15 a 29. Rojo: menos de 15.'],
    # what was done: heading, the count, the bars [what, how many], the longest, and the lines under them [what, how many]
    'hecho': {'titulo': 'Qué hiciste', 'cuenta': '14 contactos · 11 cuentas', 'barras': [['Mensajes', 6], ['Visitas', 5], ['Llamadas', 3]], 'tope': 6, 'filas': [['Prospección', '2'], ['Catas, capacitaciones y eventos', '1'], ['Cobranza', '1']]},
    # the trend: heading, its tag (text and tone), its note, the counts and the top of the scale (None: no trend to draw)
    'tend': ['Tendencia, 16 semanas', ['Subiendo', 'g'], 'De 19 a 29 por semana: las últimas 4 completas contra las 4 anteriores.', W16['José Luis'], 40],
    # the weeks as lights, eight to a row: each row [what it covers, its counts], which count is in course (-1: none), and the bounds of green and amber (None: no lights)
    'semaforo': {'filas': [['Del 31 de agosto al 25 de octubre', W16['José Luis'][:8]], ['Del 26 de octubre al 20 de diciembre. La última va en curso.', W16['José Luis'][8:]]], 'actual': 15, 'verde': 30, 'ambar': 15},
    # who was talked to: heading, the count, each contact [day, account, activity, what came of it, where a tap leads], the link to the rest, what is said when there are none
    'contactos': {'titulo': 'A quién contactaste', 'cuenta': '14 esta semana', 'resto': 'Ver los 14', 'vacio': '',
                  'filas': [['15 dic', 'Rosa de Sal', 'Seguimiento · presencial · 1 h', 'Hicieron pedido de $13,600. Quieren capacitación en enero.', ''],
                            ['14 dic', 'Cantina Los Arcos', 'Seguimiento · presencial · 1 h', 'Pidieron Rosado para Navidad; falta confirmar cajas.', ''],
                            ['14 dic', 'Bistró Corredor', 'Seguimiento · llamada · 10 min', 'Llegó su primer pedido. Piden las fichas técnicas.', '']]},
    'vendido': {'titulo': 'Qué vendiste', 'cuenta': '2 órdenes · $22,300', 'vacio': '', 'filas': [['15 dic · Rosa de Sal', '$13,600'], ['14 dic · Cantina Los Arcos', '$8,700']]},
}


def semanas_tel(d=SEMANAS_TEL):
    band = p_band(p_title(d['cuando'], d['antetitulo'], right=flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'Semanas y meses'), p_seg_dark(['Semana', 'Mes'], d['periodo']),
                  p_stats(''.join(p_stat(l, v, t, pct, pace, tone=k, first=i == 0) for i, (l, v, t, pct, pace, k) in enumerate(d['banda'])), flush=False))
    N = d['nivel']
    nivel = (f'<div style="padding: 14px 16px 0; display: flex; gap: 8px; align-items: flex-start;">{chip(N[0][0], N[0][1])}'
             f'<span style="font-size: 13.5px; color: {MUTED};">{N[1]}</span></div>') if N else ''
    Q = d['hecho']
    que = p_sec(Q['titulo'], p_count(Q['cuenta']),
                p_bars([(a, v) for a, v in Q['barras']], Q['tope'], fmt='{}', w1=104, w3=28)
                + '<div style="margin-top: 10px;">' + ''.join(p_kv(k, v, line=i < len(Q['filas']) - 1) for i, (k, v) in enumerate(Q['filas'])) + '</div>')
    T = d['tend']
    ten = p_sec(T[0], chip(T[1][0], T[1][1]),
                f'<div style="margin-top: 4px;">{chispa(T[3], 358, 84, T[4])}</div><p style="font-size: 13px; color: {MUTED}; margin-top: 6px;">{T[2]}</p>', 22) if T else ''
    S = d['semaforo']
    sem = ''
    if S:
        def cell(v, cur):
            bg, fg = _luz(v, S['verde'], S['ambar'])
            return (f'<span class="num" style="height: 36px; border-radius: 7px; background: {bg}; color: {fg}; font-weight: 700; display: grid; place-items: center; '
                    f'border: 2px solid {INK if cur else bg};">{v}</span>')
        cap_ = f'font-size: 13px; color: {MUTED};'
        partes = ''; off = 0
        for i, (t, vals) in enumerate(S['filas']):
            partes += (f'<p style="{cap_} {"margin-bottom: 6px;" if i == 0 else "margin: 12px 0 6px;"}">{t}</p>'
                       '<div style="display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 5px;">' + ''.join(cell(x, off + j == S['actual']) for j, x in enumerate(vals)) + '</div>')
            off += len(vals)
        sem = p_sec('Semáforo', '', partes, 22)
    C = d['contactos']
    quien = p_sec(C['titulo'], p_count(C['cuenta']),
                  (''.join(ir(p_row(n, res, when(f), i < len(C['filas']) - 1, extra=meta(act)), go) for i, (f, n, act, res, go) in enumerate(C['filas'])) if C['filas'] else f'<p style="color: {MUTED}; padding: 10px 0 4px;">{C["vacio"]}</p>')
                  + (p_link(C['resto']) if C['resto'] else ''), 22)
    V = d['vendido']
    vend = p_sec(V['titulo'], p_count(V['cuenta']), ''.join(p_kv(a, v, line=i < len(V['filas']) - 1) for i, (a, v) in enumerate(V['filas'])) if V['filas'] else f'<p style="color: {MUTED}; padding: 10px 0 4px;">{V["vacio"]}</p>', 14)
    body = p_top(d['buzon']) + band + nivel + que + ten + sem + quien + vend + p_foot('Ventas')
    return d['titulo'], body


def ensayo():
    # Every branch no frame takes, so the kit that goes to the app has them typed.
    V = VENTAS_COMP
    ventas_comp({**V, 'antes': False, 'despues': False, 'resolver': None, 'calma': 'x', 'meses': None, 'ordenes': {**V['ordenes'], 'filas': [], 'vacio': 'x', 'resto': ''},
                 'tarjetas': [{**V['tarjetas'][0], 'tag': None, 'celdas': [], 'mes': ['a', 'b', 'c', 10, None, 'd', 'r'], 'anio': ['a', 'b', '', None, None, '', '']}]})
    S = SEMANAS_COMP
    semanas_comp({**S, 'periodo': 'Mes', 'semaforo': None, 'contactos': {'cuenta': '0', 'resto': '', 'vacio': 'x', 'filas': []}, 'vendido': {'cuenta': '0', 'vacio': 'x', 'filas': []},
                  'tarjetas': [{**S['tarjetas'][0], 'tag': ['a', 'n'], 'tend': None, 'valores': []}, {**S['tarjetas'][0], 'valores': [3]}]})
    semanas_comp({**S, 'contactos': {**S['contactos'], 'filas': [['a', 'b', 'c', 'd', 'e', 'f', 'g', '#/x']]}})
    Z = SEMANAS_TEL
    semanas_tel({**Z, 'periodo': 'Mes', 'nivel': None, 'tend': None, 'semaforo': None, 'contactos': {'titulo': 'a', 'cuenta': '0', 'resto': '', 'vacio': 'x', 'filas': []}, 'vendido': {'titulo': 'a', 'cuenta': '0', 'vacio': 'x', 'filas': []},
                 'hecho': {**Z['hecho'], 'barras': [], 'filas': []}})
    semanas_tel({**Z, 'contactos': {**Z['contactos'], 'filas': [['a', 'b', 'c', 'd', '#/x']]}})
    T = VENTAS_TEL
    ventas_tel({**T, 'antes': False, 'barra': None, 'detalle': [], 'resolver': None, 'plan': None, 'semanas': {'filas': [], 'tope': 1}, 'ordenes': {'cuenta': '0', 'resto': '', 'vacio': 'x', 'filas': []}})
    ventas_tel({**T, 'plan': ['a', '', 'b', 10, None, [['a', 'b', 'c', 'r'], ['a', 'b', '', 'a']]], 'resolver': ['a', 1, [['a', 'b', 'c', 'r', '#/x']]], 'ordenes': {**T['ordenes'], 'filas': [['a', 'b', 'c', 'd', '#/x']]}})
    ventas_comp({**V, 'resolver': ['a', 1, [['a', 'b', 'c', 'a', 'd', '#/x']], None], 'ordenes': {**V['ordenes'], 'filas': [_o('a', 'b', 'c', 'd', 'Factura parcial', 'Pago parcial', 'e', '#/x')]}})
