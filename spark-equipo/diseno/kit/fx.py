# More screens that take their data (see fv.py for the rule): Ventas. Fed its sample, each one is its frame of the canvas
# to the letter; fed what public/n/*.js makes of /api/data, it is the live screen.
from fl import *
from desk import band, split, table, tr, card, nm, urg_item, urg_block, lnk
from fd import pg, filt, hint, mut, people, nw, num, sec_h, tint_block, t_item, sbtn, kvd
from r3 import head_card
from fs import card_vacia
from fd2 import pcard, phead, cap, cards3, lrow, gauge
from fq import p_seg_dark, when, note_card, back
from fp import meta
from fv import ir

VT6 = ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Efectividad', 'Por confirmar · 2']
VT4 = ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Por confirmar']
_TONO = {'': INK, 'g': GRN, 'a': AMB, 'r': RED}


def flechas(antes=True, despues=True):
    # The arrows to the month (or week) before and after. One that leads nowhere is dimmed and does nothing; with nowhere to go either way there are none.
    if not antes and not despues: return ''
    a = arrows('')
    if not antes: a = a.replace('aria-label="Anterior" style="', 'aria-label="Anterior" disabled style="opacity: .35; ', 1)
    if not despues: a = a.replace('aria-label="Siguiente" style="', 'aria-label="Siguiente" disabled style="opacity: .35; ', 1)
    return a


def _s(l, v, t, pct=None, pace=None, tono=None):
    # A number of the computer band: its name, the number, what it means, and a bar with the pace mark when it has a goal.
    return {'l': l, 'v': v, 't': t, 'pct': pct, 'pace': pace, 'tono': tono}


def _tarjetas(C):
    # The people's cards side by side. One alone (a rep's own, or the person chosen) keeps a card's width.
    if not C: return ''
    return f'<div style="max-width: 560px;">{cards3(*C)}</div>' if len(C) == 1 else cards3(*C)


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
    top = (filt(status_tabs([(n, '', 'n') for n in d['personas']], d['persona'])) if d['personas'] else '') + _tarjetas([_tarjeta(t) for t in d['tarjetas']])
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
    res = ((urg_block(R[0], R[1], [urg_item(t, s, chip(tag, k), ir(lnk(l), a) if l else '') for t, s, tag, k, l, a in R[2]]) + (ir(lnk(R[3][0]), R[3][1]) if R[3] else '')) if R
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
    'titulo': 'Ventas del mes del vendedor, etapa 0', 'buzon': 1, 'mes': 'Diciembre 2026', 'pestanas': VT4, 'antes': True, 'despues': True, 'personas': [], 'persona': '',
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


def _gente(d):
    # Whose numbers a phone screen shows, for Dirección: a row of choices under the band, as on Lo que viene. A rep's screen has none.
    return p_chips([(n, '', MUTED) for n in d['personas']], d['persona']) if d['personas'] else ''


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
    body = p_top(d['buzon']) + band + _gente(d) + det + res + plan + sem + ped + p_foot('Ventas')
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
    # the weeks as lights: the note, the month over each column ('' where it goes on), each person with a count per week, which column is the one in view (-1: none), the bounds of green and amber,
    # and the column still in course with its own bounds (the pace so far; -1: none)
    'semaforo': {'nota': 'Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15. La última va en curso.', 'meses': M16, 'filas': [[n, W16[n]] for n in ['José Luis', 'Carlos', 'Daniel']], 'actual': 15, 'verde': 30, 'ambar': 15, 'enCurso': -1, 'verdeHoy': 30, 'ambarHoy': 15},
    # who they talked to: the count, each contact [day, who, account, what came of it, activity, medium, time, where a tap leads], the link to the rest, what is said when there are none
    'contactos': {'cuenta': '42 esta semana', 'resto': 'Ver los 42', 'vacio': '',
                  'filas': [['16 dic', 'Carlos', 'Norvin, Monterrey', 'Acepta la cata para restaurantes en enero; propone el 21.', 'Prospección', 'Llamada', '10 min', ''],
                            ['15 dic', 'José Luis', 'Rosa de Sal', 'Hicieron pedido de $13,600. Quieren capacitación en enero.', 'Seguimiento', 'Presencial', '1 h', ''],
                            ['15 dic', 'Carlos', 'Bistró Lumbre', 'Quieren el Chenin Blanc por copa desde enero.', 'Cata / prueba de vino', 'Presencial', '1 h', ''],
                            ['15 dic', 'Daniel', 'Pulquería Lirio', 'Le gustó el Rosado; manda pedido la próxima semana.', 'Seguimiento', 'WhatsApp', '5 min', ''],
                            ['14 dic', 'José Luis', 'Cantina Los Arcos', 'Pidieron Rosado para Navidad; falta confirmar cajas.', 'Seguimiento', 'Presencial', '1 h', '']]},
    # what they sold: the count, each order [what, amount], what is said when there are none
    'vendido': {'cuenta': '5 órdenes · $41,200', 'vacio': '', 'resto': '', 'filas': [['15 dic · Rosa de Sal · José Luis', '$13,600'], ['15 dic · Bistró Lumbre · Carlos', '$16,900'], ['14 dic · Cantina Los Arcos · José Luis', '$8,700'],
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
    def cell(v, cur, hoy):
        bg, fg = _luz(v, S['verdeHoy'] if hoy else S['verde'], S['ambarHoy'] if hoy else S['ambar'])
        return (f'<td style="padding: 3px;"><div class="num" style="height: 34px; min-width: 34px; border-radius: 7px; background: {bg}; color: {fg}; font-weight: 700; '
                f'display: grid; place-items: center; border: 2px solid {INK if cur else bg};">{v}</div></td>')
    head = '<tr><th></th>' + ''.join(f'<th style="font-size: 12.5px; font-weight: 600; color: {MUTED}; text-align: left; padding: 0 3px 4px;">{m}</th>' for m in S['meses']) + '</tr>'
    body = ''.join(f'<tr><th scope="row" style="text-align: left; font-weight: 650; font-size: 14.5px; padding-right: 12px; white-space: nowrap;">{n}</th>'
                   + ''.join(cell(v, i == S['actual'], i == S['enCurso']) for i, v in enumerate(vs)) + '</tr>' for n, vs in S['filas'])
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
    c3 = _tarjetas([person(t) for t in d['tarjetas']])
    S = d['semaforo']
    sem = (f'<section style="margin-top: 28px;">{sec_h("Semáforo", mut(S["nota"]))}{_semaforo(S)}</section>') if S else ''
    C = d['contactos']
    al = ['left', 'left', 'left', 'left', 'left', 'right']
    rows = [ir(tr([mut(nw(f)), nw(q), nm(a, r), act, mut(md), num(t, False)], al), go) for f, q, a, r, act, md, t, go in C['filas']]
    quien = (f'<section style="margin-top: 28px;">{sec_h("A quién contactaron", mut(C["cuenta"]))}'
             + (table(['Fecha', 'Quién', 'Cuenta y resultado', 'Actividad', 'Medio', 'Tiempo'], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{C["vacio"]}</p>')
             + (lnk(C['resto']) if C['resto'] else '') + '</section>')
    V = d['vendido']
    vend = card(h2('Qué vendieron', mut(V['cuenta'])) + ('<div style="margin-top: -10px;">' + ''.join(lrow(a, v) for a, v in V['filas']) + '</div>' if V['filas'] else f'<p style="font-size: 14.5px; color: {MUTED}; margin-top: -8px;">{V["vacio"]}</p>')
                + (f'<p style="font-size: 13.5px; color: {MUTED};">{V["resto"]}</p>' if V['resto'] else ''))
    body = filt(status_tabs([(n, '', 'n') for n in d['personas']], d['persona'])) + c3 + sem + split(quien, f'<div style="margin-top: 28px;">{vend}</div>')
    return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien'])


# ---------------- Semanas y meses, phone ----------------
SEMANAS_TEL = {
    'titulo': 'Semanas y meses del vendedor, etapa 0', 'buzon': 1, 'cuando': '14 al 20 dic', 'antetitulo': 'Semana', 'pestanas': VT4, 'periodo': 'Semana', 'antes': True, 'despues': True, 'personas': [], 'persona': '',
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
    'semaforo': {'filas': [['Del 31 de agosto al 25 de octubre', W16['José Luis'][:8]], ['Del 26 de octubre al 20 de diciembre. La última va en curso.', W16['José Luis'][8:]]], 'actual': 15, 'verde': 30, 'ambar': 15, 'enCurso': -1, 'verdeHoy': 30, 'ambarHoy': 15},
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
        def cell(v, cur, hoy):
            bg, fg = _luz(v, S['verdeHoy'] if hoy else S['verde'], S['ambarHoy'] if hoy else S['ambar'])
            return (f'<span class="num" style="height: 36px; border-radius: 7px; background: {bg}; color: {fg}; font-weight: 700; display: grid; place-items: center; '
                    f'border: 2px solid {INK if cur else bg};">{v}</span>')
        cap_ = f'font-size: 13px; color: {MUTED};'
        partes = ''; off = 0
        for i, (t, vals) in enumerate(S['filas']):
            partes += (f'<p style="{cap_} {"margin-bottom: 6px;" if i == 0 else "margin: 12px 0 6px;"}">{t}</p>'
                       '<div style="display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 5px;">' + ''.join(cell(x, off + j == S['actual'], off + j == S['enCurso']) for j, x in enumerate(vals)) + '</div>')
            off += len(vals)
        sem = p_sec('Semáforo', '', partes, 22)
    C = d['contactos']
    quien = p_sec(C['titulo'], p_count(C['cuenta']),
                  (''.join(ir(p_row(n, res, when(f), i < len(C['filas']) - 1, extra=meta(act)), go) for i, (f, n, act, res, go) in enumerate(C['filas'])) if C['filas'] else f'<p style="color: {MUTED}; padding: 10px 0 4px;">{C["vacio"]}</p>')
                  + (p_link(C['resto']) if C['resto'] else ''), 22)
    V = d['vendido']
    vend = p_sec(V['titulo'], p_count(V['cuenta']), ''.join(p_kv(a, v, line=i < len(V['filas']) - 1) for i, (a, v) in enumerate(V['filas'])) if V['filas'] else f'<p style="color: {MUTED}; padding: 10px 0 4px;">{V["vacio"]}</p>', 14)
    body = p_top(d['buzon']) + band + _gente(d) + nivel + que + ten + sem + quien + vend + p_foot('Ventas')
    return d['titulo'], body


# ---------------- KPIs, computer ----------------
def _de100(n):
    return f'{n} <span style="font-size: 17px; color: #c9c4b7;">de 100</span>'


KPIS_COMP = {
    'titulo': 'KPIs, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'mes': 'Diciembre 2026', 'pestanas': VT6, 'antes': True, 'despues': True,
    'banda': [_s('José Luis · Ejecutivo comercial', _de100(86), 'Noviembre: 71. Variable: en riesgo por el CRM de esta semana.', 86), _s('Carlos · Ejecutivo comercial', _de100(93), 'Noviembre: 82. Variable: cumple.', 93),
              _s('Carlos · Dirección comercial', _de100(68), 'Noviembre: 61. Spark mide 75% del tablero.', 68), _s('Daniel · Embajador de marca', _de100(55), 'Noviembre: 58. Falta el reporte de Ópalo por cuenta.', 55)],
    # the boards to choose from (name, points, tone) and the one in view
    'tableros': [['José Luis', 86, 'n'], ['Carlos · ejecutivo', 93, 'n'], ['Carlos · dirección', 68, 'n'], ['Daniel', 55, 'n']], 'tablero': 'José Luis',
    # the board in view: heading, the note beside it, its blocks [name, points of the block, [indicator, weight, result, points (None: Spark cannot measure it yet)]], and the total row [what it says, points]
    'principal': {'titulo': 'Tablero de José Luis', 'nota': 'Toca un indicador para ver cómo se calcula y qué cuentas lo mueven',
                  'bloques': [['Resultados · 60', 53, [['Ventas contra presupuesto', 45, 'Proyecta 123% de la meta de diciembre: $197,000 de $160,000', 45], ['Cuentas nuevas calificadas', 10, '1 del mes con $3,500 o más; la meta son 2', 5], ['Copeos activos', 5, '2 de 3', 3]]],
                              ['Actividad en el CRM · 25', 21, [['Contactos del mes', 8, '73 de 72 al ritmo (30 por semana)', 8], ['Capacitaciones del mes', 5, '1 de 2', 3], ['Seguimientos al día', 6, '23 de 26 cuentas sin fecha vencida', 5], ['Tareas a tiempo', 6, '4 de 5 cerradas a tiempo', 5]]],
                              ['Calidad · 15', 12, [['Calidad de los contactos', 15, '78 de 100. La califica Spark cada martes; Dirección puede corregirla', 12]]]],
                  'total': ['Estimado al 16 de diciembre. No sustituye el cálculo de comisiones.', '86']},
    # the other boards, small: heading, what it is, its points, and each indicator [name, weight, points (None: no data)]
    'otros': [{'titulo': 'Carlos · Dirección comercial', 'sub': 'Su segundo tablero, por el equipo.', 'total': 68,
               'filas': [['Venta del equipo contra presupuesto', 35, 33], ['Distribuidores activados y recomprando', 25, 10], ['Cuentas clave ganadas', 20, 12], ['Cartera del equipo al corriente', 10, 5], ['Productividad por ejecutivo', 5, 4], ['Apoyo en construcción de marca', 5, 4]]},
              {'titulo': 'Daniel · Embajador de marca', 'sub': 'Se mide por lo que Ópalo coloca y resurte.', 'total': 55,
               'filas': [['Mantener catalogación y recompra', 50, 30], ['Catalogaciones nuevas con pedido', 20, 10], ['Colocaciones a copeo', 15, 6], ['Mezcla premium', 5, 3], ['Tasa de resurtido', 5, 3], ['Apoyo en construcción de marca', 5, 3]]}],
    # what has to hold to collect the variable pay: heading, how many are at risk, each one [what, how it stands, tag, tone] (None: this board has none)
    'variable': ['Filtros para cobrar el variable', 1, [['Semanas con el CRM al día', '2 de 2 este mes. Esta semana le faltan 2 fechas: si el lunes sigue así, 5% menos.', 'En riesgo', 'a'],
                                                      ['CRM al día la semana pasada', 'Semana del 7 al 13: al día.', 'Cumple', 'g'], ['Cartera al corriente', 'Nada con más de 30 días de vencido.', 'Cumple', 'g']]],
    # the cards on the right, each None when it has nothing: heading, a note, its lines [what, value], and its buttons (the first one is the main one when 'principal')
    'cierre': {'titulo': 'Cierre del mes: ajuste por CRM al día', 'nota': 'Cada semana que no está al día cuesta 5% de la comisión del mes, hasta 20%. Al cerrar el mes, Dirección corre el ajuste y cada quien ve el suyo.',
               'filas': [['José Luis · 2 de 2 semanas al día', 'Sin ajuste'], ['Carlos · 2 de 2', 'Sin ajuste'], ['Daniel · 1 de 2', '5% menos']], 'botones': ['Correr el ensayo de diciembre'], 'principal': True},
    'calidad': {'titulo': 'Calidad de los contactos, semana por semana', 'nota': '', 'filas': [['7 al 13 dic · notas claras; faltan siguientes pasos con fecha', '78'], ['30 nov al 6 dic', '74'], ['23 al 29 nov', '69']],
                'botones': ['Corregir', 'Calificar la semana pasada ahora'], 'principal': False},
    'viajes': {'titulo': 'Viajes de venta y servicio', 'nota': 'Meta: entre 6 y 12 viajes de venta al año. Lleva 7.', 'filas': [['Catas', '10'], ['Capacitaciones', '1'], ['Visitas a la bodega', '0'], ['Detalles o Magnums', '0']], 'botones': [], 'principal': False},
}


def _lado(c):
    # a card of the right column: the note under the heading (when it has one), the lines, the buttons
    nota = f'<p style="font-size: 14px; color: {MUTED}; margin-top: -8px;">{c["nota"]}</p>' if c['nota'] else ''
    filas = ('<div' + ('' if c['nota'] else ' style="margin-top: -8px;"') + '>' + ''.join(lrow(k, v) for k, v in c['filas']) + '</div>') if c['filas'] else ''
    B = c['botones']
    bot = ''
    if B and c['principal']: bot = f'<div>{sbtn(B[0], True)}</div>'
    elif B: bot = '<div style="display: flex; gap: 8px; flex-wrap: wrap;">' + ''.join(sbtn(t) for t in B) + '</div>'
    # c['mas'] (live only): a second block of the same card, the month that ended: its note, its lines, its buttons (the
    # first one leads when 'pri'), above the rest when 'arriba' (it waits for someone) and under a rule otherwise
    M = c.get('mas')
    mas = ''
    if M:
        mb = ('<div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px;">' + ''.join(sbtn(t, M['pri'] and i == 0) for i, t in enumerate(M['botones'])) + '</div>') if M['botones'] else ''
        mas = (f'<div style="{"" if M["arriba"] else f"border-top: 1px solid {RULE}; padding-top: 14px;"}">'
               f'<p style="font-size: 14px; color: {MUTED}; margin-bottom: 4px;">{M["nota"]}</p>' + ''.join(lrow(k, v) for k, v in M['filas']) + mb + '</div>')
    partes = [mas, nota, filas, bot] if M and M['arriba'] else [nota, filas, bot, mas]
    return card(h2(c['titulo']) + '\n'.join(x for x in partes if x))


def kpis_comp(d=KPIS_COMP):
    b = band(d['mes'], d['pestanas'], 'KPIs', _stats(d['banda']), right=flechas(d['antes'], d['despues']))
    f = filt(status_tabs([(n, p, k) for n, p, k in d['tableros']], d['tablero']))
    P = d['principal']
    al = ['left', 'right', 'left', 'right']
    rows = []
    for blk, sub, items in P['bloques']:
        rows.append(f'<tr><td colspan="4" style="padding: 16px 0 6px; font-weight: 700; color: {MUTED}; border-bottom: 1px solid {RULE};">{blk} '
                    f'<span class="num" style="float: right; color: {INK};">{sub}</span></td></tr>')
        for n, p, res, pts in items:
            if pts is None:
                pun = f'<span style="color: {MUTED}; white-space: nowrap;">Sin dato</span>'
            else:
                pct = round(pts / p * 100)
                pun = (f'<div style="display: flex; align-items: center; gap: 10px; justify-content: flex-end;"><div style="width: 110px;">{bar(pct, None, ACC if pct >= 60 else AMB, RULE, 6)}</div>'
                       f'<span class="num" style="font-weight: 700; width: 24px; text-align: right;">{pts}</span></div>')
            rows.append(tr([f'<a href="#" style="color: {INK}; font-weight: 650; text-decoration: none;">{n}</a>', num(f'{p}%', False), mut(res), pun], al))
    rows.append(tr(['<b>Total</b>', num('100%'), mut(P['total'][0]), f'<span class="num" style="font-size: 20px; font-weight: 700;">{P["total"][1]}</span>'], al))
    board = sec_h(P['titulo'], mut(P['nota'])) + table(['Indicador', 'Peso', 'Resultado', 'Puntos'], rows, al)

    def mini(o):
        def fila(n, p, v):
            if v is None:
                return (f'<div style="display: grid; grid-template-columns: 1fr 40px 90px 26px; gap: 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid {RULE}; font-size: 14px;">'
                        f'<span>{n}</span><span class="num" style="color: {MUTED}; text-align: right;">{p}%</span><span style="grid-column: span 2; color: {MUTED}; text-align: right; white-space: nowrap;">Sin dato</span></div>')
            return (f'<div style="display: grid; grid-template-columns: 1fr 40px 90px 26px; gap: 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid {RULE}; font-size: 14px;">'
                    f'<span>{n}</span><span class="num" style="color: {MUTED}; text-align: right;">{p}%</span>{sbar(round(v / p * 100), None, ACC if v / p >= .6 else AMB, RULE, 6)}'
                    f'<span class="num" style="font-weight: 700; text-align: right;">{v}</span></div>')
        return card(h2(o['titulo'], f'<span class="num" style="font-size: 18px; font-weight: 700;">{o["total"]}</span>') + f'<p style="font-size: 13.5px; color: {MUTED}; margin-top: -10px;">{o["sub"]}</p><div>'
                    + ''.join(fila(n, p, v) for n, p, v in o['filas']) + '</div>')
    others = ('<div style="display: flex; flex-wrap: wrap; gap: 16px; margin-top: 26px;">' + ''.join(f'<div style="flex: 1 1 360px; min-width: 0;">{mini(o)}</div>' for o in d['otros']) + '</div>') if d['otros'] else ''
    V = d['variable']
    var = tint_block(V[0], V[1], [t_item(t, s, chip(tag, k), rule=AMBL) for t, s, tag, k in V[2]], 'a') if V else ''
    gap = '<div style="height: 16px;"></div>'
    right = gap.join(x for x in [var] + [_lado(d[k]) for k in ['cierre', 'calidad', 'viajes'] if d[k]] if x)
    return pg(d['titulo'], 'Ventas', b, f + split(board + others, right), d['buzon'], d['quien'])


# ---------------- KPIs, phone ----------------
KPIS_TEL = {
    'titulo': 'KPIs del vendedor, etapa 0', 'buzon': 1, 'mes': 'Diciembre 2026', 'pestanas': VT4, 'antes': True, 'despues': True, 'personas': [], 'persona': '',
    # the points, and the two lines beside them
    'puntos': ['86', 'de 100, estimado al 16 dic.', 'Ejecutivo comercial. Noviembre: 71.'],
    # the blocks of the board: name, points in words, percent
    'banda': [['Resultados', '53 de 60', 88], ['Actividad en el CRM', '21 de 25', 84], ['Calidad de los contactos', '12 de 15', 80]],
    # what has to hold to collect the variable pay: heading and each one [what, how it stands, tag, tone] (None: none)
    'variable': ['Filtros para cobrar el variable', [['Semanas con el CRM al día', '2 de 2 este mes. Esta semana te faltan 2 fechas: si el lunes sigue así, baja 5%.', 'En riesgo', 'a'],
                                                      ['CRM al día la semana pasada', 'Semana del 7 al 13: al día.', 'Cumple', 'g'], ['Cartera al corriente', 'Nada con más de 30 días de vencido.', 'Cumple', 'g']]],
    # the board: each block with its indicators [name, weight, what it says, points (None: Spark cannot measure it yet)], and the line under it
    'bloques': [['Resultados · 60', [['Ventas contra presupuesto', 45, 'Proyectas 123% de la meta del mes.', 45], ['Cuentas nuevas calificadas', 10, '1 de 2 del mes, con $3,500 o más.', 5], ['Copeos activos', 5, '2 de 3.', 3]]],
                ['Actividad en el CRM · 25', [['Contactos del mes', 8, '73 de 72 al ritmo (30 por semana).', 8], ['Capacitaciones del mes', 5, '1 de 2.', 3], ['Seguimientos al día', 6, '23 de 26 cuentas sin fecha vencida.', 5], ['Tareas a tiempo', 6, '4 de 5 cerradas a tiempo.', 5]]],
                ['Calidad · 15', [['Calidad de los contactos', 15, '78 de 100. Notas claras; faltan siguientes pasos con fecha.', 12]]]],
    'pie': 'Toca un indicador para ver cómo se calcula y qué cuentas lo mueven.',
    # the trips: the note and its lines [what, how many] (None: none)
    'viajes': ['Meta: entre 6 y 12 viajes de venta al año. Llevas 7.', [['Catas', '10'], ['Capacitaciones', '1'], ['Visitas a la bodega', '0'], ['Detalles o Magnums', '0']]],
    # the way into Efectividad: heading, the line [label, value, what it means, percent], where it leads (None: nothing to open)
    'efectividad': ['Efectividad 2026', ['Tu efectividad en el año', '85 de 100', 'Cuánto de tu trabajo se vuelve venta: crecimiento, clientes nuevos y contactos que compran.', 85], ''],
}


def _indicador(n, p, note, pts, line=True):
    de = (f'{pts} <span style="color: {MUTED}; font-weight: 500;">de {p}</span>') if pts is not None else f'<span style="color: {MUTED}; font-weight: 500;">Sin dato · {p}</span>'
    barra = f'<span style="display: block; margin: 7px 0 5px;">{sbar(round(pts / p * 100), None, ACC if round(pts / p * 100) >= 60 else AMB, RULE, 6)}</span>' if pts is not None else '<span style="display: block; height: 5px;"></span>'
    return (f'<button type="button" style="width: 100%; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 11px 0; text-align: left; display: block; min-height: 60px;">'
            f'<span style="display: flex; justify-content: space-between; gap: 10px;"><span style="font-weight: 650;">{n}</span>'
            f'<span class="num" style="font-weight: 700; white-space: nowrap;">{de}</span></span>'
            f'{barra}<span style="display: block; font-size: 13.5px; color: {MUTED};">{note}</span></button>')


def kpis_tel(d=KPIS_TEL):
    U = d['puntos']
    band = p_band(p_title(d['mes'], right=flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'KPIs'),
                  f'<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">{U[0]}</p>'
                  f'<p style="font-size: 14px; color: {BANDMUTED}; padding-bottom: 5px;">{U[1]}<br>{U[2]}</p></div>',
                  p_stats(''.join(p_stat(l, v, pct=pct) for l, v, pct in d['banda']), flush=False))
    V = d['variable']
    var = (f'<section style="margin: 16px 16px 0; border: 1px solid {AMBL}; background: {AMBT}; border-radius: 12px; padding: 10px 14px 2px;">'
           f'<h2 style="font-size: 16px; font-weight: 700;">{V[0]}</h2>'
           + ''.join(p_row(t, s, chip(tag, k), rule=AMBL) if i < len(V[1]) - 1 else p_row(t, s, chip(tag, k), line=False) for i, (t, s, tag, k) in enumerate(V[1])) + '</section>') if V else ''
    rows = ''
    for blk, items in d['bloques']:
        rows += f'<h3 style="font-size: 14px; font-weight: 700; color: {MUTED}; padding: 16px 0 2px;">{blk}</h3>'
        for n, p, note, pts in items: rows += _indicador(n, p, note, pts)
    J = d['viajes']
    viajes = p_sec('Viajes de venta y servicio', '',
                   f'<p style="font-size: 14.5px; color: {MUTED};">{J[0]}</p>' + ''.join(p_kv(k, v, line=i < len(J[1]) - 1) for i, (k, v) in enumerate(J[1])), 16) if J else ''
    E = d['efectividad']
    efe = p_sec(E[0], '', ir(p_yr(E[1][0], E[1][1], E[1][2], E[1][3], line=False), E[2]), 22) if E else ''
    body = (p_top(d['buzon']) + band + _gente(d) + var + f'<section style="padding: 2px 16px 0;">{rows}'
            f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">{d["pie"]}</p></section>' + viajes + efe + p_foot('Ventas'))
    return d['titulo'], body


# ---------------- Efectividad, computer ----------------
def _e(nombre, rol, puntos, tono, medidas, secciones, resto=''):
    # a person's card: the points and their tone, the measures [what, the figure, points, out of], and under them sections [heading, a paragraph or '', lines [name, what, tag, tone]]; resto: the link under the last one
    return {'nombre': nombre, 'rol': rol, 'puntos': puntos, 'tono': tono, 'medidas': medidas, 'secciones': secciones, 'resto': resto}


EFECT_COMP = {
    'titulo': 'Efectividad, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección', 'anio': 'Efectividad 2026', 'pestanas': VT6,
    'banda': [_s('José Luis', _de100(85), 'Crece 24% sin sus cuentas heredadas.', 85), _s('Carlos', _de100(62), 'Crece 9% sin heredadas; poca venta de clientes nuevos.', 62), _s('Daniel', _de100(73), 'Ópalo compra 2% menos que en 2025.', 73)],
    'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'persona': 'Equipo', 'pista': 'Dirección ve las tres. Cada vendedor ve solo la suya.',
    'tarjetas': [
        _e('José Luis', 'Ejecutivo comercial', 85, 'g', [['Contactos que compran en 30 días', '18%: 5 de 28', 10, 25], ['Crecimiento sin cuentas heredadas', '+24%', 25, 25], ['Venta de clientes nuevos', '14%: $179,300', 20, 20],
                                                         ['Prospectos que ya compraron', '4 de 11', 15, 15], ['Ventas con contacto previo', '96%', 15, 15]],
           [['Sin cuentas heredadas', '71% de su venta ($912,000) viene de cuentas heredadas. El resto: $372,600 contra $300,500 el año pasado (+24%).', []],
            ['Clientes nuevos (4) y perdidos (1)', '', [['Rosa de Sal', '$98,400 este año', 'Nuevo', 'g'], ['Casa Olmo', '$64,300 este año', 'Nuevo', 'g'], ['Café del Parque', '$31,200 el año pasado', 'Perdido', 'r']]],
            ['Prospección', '', [['Rosa de Sal', 'Primera prospección 6 oct · $98,400 después', 'Compró', 'g'], ['Casa Olmo', 'Primera prospección 14 ago · $64,300 después', 'Compró', 'g'], ['Restaurante Nogal', 'Primera prospección hoy', 'Sin compra', 'n']]]], 'Ver los 11'),
        _e('Carlos', 'Ejecutivo comercial', 62, 'a', [['Contactos que compran en 30 días', '25%: 6 de 24', 16, 25], ['Crecimiento sin cuentas heredadas', '+9%', 10, 25], ['Venta de clientes nuevos', '8%: $136,900', 8, 20],
                                                      ['Prospectos que ya compraron', '5 de 9', 13, 15], ['Ventas con contacto previo', '92%', 15, 15]],
           [['Sin cuentas heredadas', '48% de su venta ($823,800) viene de cuentas heredadas. El resto: $892,500 contra $818,800 el año pasado (+9%).', []],
            ['Clientes nuevos (3) y perdidos (0)', '', [['Casa Ceiba, Tulum', '$81,500 este año', 'Nuevo', 'g'], ['Distribuidora Peninsular', '$34,000 este año', 'Nuevo', 'g'], ['Hostal Azul', '$21,400 este año', 'Nuevo', 'g']]],
            ['Prospección', '', [['Casa Ceiba, Tulum', 'Primera prospección 21 feb · $81,500 después', 'Compró', 'g'], ['Distribuidora Peninsular', 'Primera prospección 2 oct · $34,000 después', 'Compró', 'g'], ['Grupo Montaña', 'Lead del 12 dic', 'Sin compra', 'n']]]], 'Ver los 9'),
        _e('Daniel', 'Embajador de marca', 73, 'g', [['Compras de sus distribuidores contra 2025', '−2.1%', 27, 35], ['Cuentas catalogadas o comprando', '4 de 7', 20, 35], ['Catas, capacitaciones y eventos por semana', '1.3', 12, 15],
                                                     ['Cuentas con contacto en 30 días', '15 de 18', 14, 15]],
           [['Cómo se mide', 'No lleva venta directa. Cuenta lo que compran sus distribuidores, las cuentas que cataloga y el trabajo de marca que registra.', []],
            ['Cuentas catalogadas', '', [['Pulquería Lirio', 'Catalogada el 3 nov · resurte Ópalo', 'Comprando', 'g'], ['Taquería Bruma', 'Carta sugerida enviada', 'En proceso', 'n'], ['Café Mareas', 'Sin respuesta en 5 días', 'En proceso', 'n']]]])],
}


def efect_comp(d=EFECT_COMP):
    b = band(d['anio'], d['pestanas'], 'Efectividad', _stats(d['banda']))

    def met(rows):
        return '<div>' + ''.join(
            f'<div style="display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; padding: 8px 0; border-bottom: 1px solid {RULE}; font-size: 14.5px;">'
            f'<span>{n}</span><span class="num" style="font-weight: 700; text-align: right;">{pts} <span style="color: {MUTED}; font-weight: 400;">de {mx_}</span></span>'
            f'<span style="color: {MUTED}; font-size: 13.5px;">{v}</span><span style="width: 90px; align-self: center;">{sbar(round(pts / mx_ * 100), None, ACC if pts / mx_ >= .6 else AMB, RULE, 6)}</span></div>'
            for n, v, pts, mx_ in rows) + '</div>'

    def lst(items):
        return '<div>' + ''.join(f'<div style="display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid {RULE};"><span><b style="font-weight: 650;">{n}</b><br>'
                                 f'<span style="font-size: 13.5px; color: {MUTED};">{t}</span></span>{chip(tag, k)}</div>' for n, t, tag, k in items) + '</div>'

    def tarjeta(t):
        cuerpo = ''.join(cap(h) + (f'<p style="font-size: 14px; color: {MUTED};">{p}</p>' if p else '') + (lst(L) if L else '') for h, p, L in t['secciones'])
        return pcard(phead(t['nombre'], t['rol'], chip(f'{t["puntos"]} de 100', t['tono'])) + f'<div style="display: flex; justify-content: center;">{gauge(t["puntos"], 200)}</div>'
                     + met(t['medidas']) + cuerpo + (lnk(t['resto']) if t['resto'] else ''))
    gente = filt(status_tabs([(n, '', 'n') for n in d['personas']], d['persona'])) if d['personas'] else ''
    body = gente + hint(d['pista']) + _tarjetas([tarjeta(t) for t in d['tarjetas']])
    return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien'])


# ---------------- Efectividad, phone: opens from KPIs ----------------
EFECT_TEL = {
    'titulo': 'Efectividad del vendedor, etapa 0', 'buzon': 1, 'atras': 'KPIs', 'anio': 'Efectividad 2026', 'personas': [], 'persona': '',
    'puntos': ['85', 'de 100, al 16 de diciembre.', 'Ejecutivo comercial.'], 'frase': 'Cuánto de tu trabajo se vuelve venta. Creces 24% sin tus cuentas heredadas.',
    # the measures: what, the figure, points, out of
    'medidas': [['Contactos que compran en 30 días', '18%: 5 de 28', 10, 25], ['Crecimiento sin cuentas heredadas', '+24%', 25, 25], ['Venta de clientes nuevos', '14%: $179,300', 20, 20],
                ['Prospectos que ya compraron', '4 de 11', 15, 15], ['Ventas con contacto previo', '96%', 15, 15]],
    # the sections under them: heading, the count beside it, a paragraph or '', lines [name, what, tag, tone], the link under them
    'secciones': [['Sin cuentas heredadas', '', '71% de tu venta ($912,000) viene de cuentas heredadas. El resto: $372,600 contra $300,500 el año pasado, +24%.', [], ''],
                  ['Clientes nuevos y perdidos', '4 nuevos · 1 perdido', '', [['Rosa de Sal', '$98,400 este año', 'Nuevo', 'g'], ['Casa Olmo', '$64,300 este año', 'Nuevo', 'g'], ['Bistró Corredor', '$9,400 este año', 'Nuevo', 'g'],
                                                                             ['Mercado 33', '$7,200 este año', 'Nuevo', 'g'], ['Café del Parque', '$31,200 el año pasado y nada este año', 'Perdido', 'r']], ''],
                  ['Prospección', '4 de 11 ya compraron', '', [['Rosa de Sal', 'Primera prospección 6 oct · $98,400 después', 'Compró', 'g'], ['Casa Olmo', 'Primera prospección 14 ago · $64,300 después', 'Compró', 'g'],
                                                                 ['Restaurante Nogal', 'Primera prospección hoy', 'Sin compra', 'n']], 'Ver los 11']],
}


def efect_tel(d=EFECT_TEL):
    back = (f'<a href="#" style="display: inline-flex; align-items: center; gap: 2px; min-height: 44px; margin: -8px 0 -6px -4px; color: {BANDMUTED}; font-weight: 650; '
            f'text-decoration: none;">{ic("left", 18)}{d["atras"]}</a>')
    U = d['puntos']
    band_ = p_band(back, p_title(d['anio']),
                   f'<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">{U[0]}</p>'
                   f'<p style="font-size: 14px; color: {BANDMUTED}; padding-bottom: 5px;">{U[1]}<br>{U[2]}</p></div>',
                   f'<p style="font-size: 14px; color: {BANDMUTED}; border-top: 1px solid {BR}; padding: 10px 0 8px;">{d["frase"]}</p>')
    M = d['medidas']
    rows = ''.join(
        f'<button type="button" style="width: 100%; border: 0; border-bottom: {"1px solid " + RULE if i < len(M) - 1 else "0"}; background: transparent; color: {INK}; padding: 11px 0; text-align: left; display: block; min-height: 60px;">'
        f'<span style="display: flex; justify-content: space-between; gap: 10px;"><span style="font-weight: 650;">{n}</span>'
        f'<span class="num" style="font-weight: 700; white-space: nowrap;">{pts} <span style="color: {MUTED}; font-weight: 500;">de {mx_}</span></span></span>'
        f'<span style="display: block; margin: 7px 0 5px;">{sbar(round(pts / mx_ * 100), None, ACC if pts / mx_ >= .6 else AMB, RULE, 6)}</span>'
        f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{v}</span></button>' for i, (n, v, pts, mx_) in enumerate(M))
    secs = ''.join(p_sec(h, p_count(c) if c else '', (f'<p style="font-size: 14.5px; color: {MUTED};">{p}</p>' if p else '')
                         + ''.join(p_row(n, t, chip(tag, k)) if i < len(L) - 1 else p_row(n, t, chip(tag, k), False) for i, (n, t, tag, k) in enumerate(L)) + (p_link(r) if r else ''), 22) for h, c, p, L, r in d['secciones'])
    body = p_top(d['buzon']) + band_ + _gente(d) + f'<section style="padding: 6px 16px 0;">{rows}</section>' + secs + p_foot('Ventas')
    return d['titulo'], body


# ---------------- Por confirmar, computer ----------------
def _r(cliente, orden, quien, porque, monto, estado, boton='', sel=False, k=''):
    # an order set apart: the client, its number and day, whose it is, why it is here, the amount, its state (text and tone) or the button that moves it on
    return {'k': k, 'cliente': cliente, 'orden': orden, 'quien': quien, 'porque': porque, 'monto': monto, 'estado': estado, 'boton': boton, 'sel': sel}


CONFIRMAR_COMP = {
    'titulo': 'Pedidos por confirmar, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': VT6, 'pestana': 'Por confirmar · 2', 'imprimir': 'Imprimir o guardar en PDF',
    'banda': [_s('Por decir qué son', '2', '$28,600 fuera de la venta.', tono='a'), _s('Esperan verificación', '1', '$9,400. Dirección da la verificación final.'), _s('Verificados en diciembre', '3', '$41,200 sí fueron venta; $6,100 eran muestras.')],
    'porque': 'Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Spark aparta los que van a "Público en general" '
              'y los que llevan más de 14 días sin factura. Quien hizo el pedido dice qué es; mientras tanto no cuenta en ninguna cifra.',
    'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'persona': 'Equipo',
    'filtros': [['Por decir qué son', 2, 'a'], ['Esperan verificación', 1, 'n'], ['Verificados', 3, 'g'], ['Todos', 6, 'n']], 'filtro': 'Todos', 'vacio': '',
    # the orders by state: heading, how many, the ones shown
    'grupos': [['Por decir qué son', 2, [_r('Público en general', 'SO-1187 · 9 dic', 'José Luis', 'A nombre de "Público en general"', '$17,200', ['Falta decir', 'a'], sel=True),
                                         _r('Público en general', 'SO-1193 · 12 dic', 'José Luis', 'A nombre de "Público en general"', '$11,400', ['Falta decir', 'a'])]],
               ['Esperan verificación', 1, [_r('Hotel Faro Azul', 'SO-1176 · 2 dic', 'Carlos', 'Sin factura a más de 14 días. Carlos dice: muestras para su cata.', '$9,400', None, 'Verificar')]],
               ['Verificados', 3, [_r('Grupo Pinar Polanco', 'SO-1158 · 21 nov', 'Carlos', 'Sí fue venta. Verificó Eric el 4 dic.', '$24,100', ['Venta', 'g'])]]],
    # the card of the order chosen (None for none): over its name, the name, under it, the cells [what, value, whether it is a figure], what was said of it [what, value],
    # and, on the canvas only, the form as a picture (in the app the form itself takes this card's place: panel)
    # in the app: what was just saved ('' for nothing), what the server said when it refused ('' for nothing) and the card's buttons [label, whether it is the main one]
    'ficha': {'antes': 'SO-1187 · 9 dic · José Luis', 'nombre': 'Público en general', 'sub': '24 Chenin Blanc, 12 Rosado y 12 Tinto Joven', 'celdas': [['Antes de impuestos', '$17,200', True], ['Factura', 'Sin factura', False]], 'dicho': [],
              'guardado': '', 'error': '', 'acciones': [],
              'forma': {'tipos': ['Sí es venta', 'Muestra o cortesía', 'Traspaso de inventario', 'No es venta'], 'cuenta': 'Buscar la cuenta', 'nota': 'A quién se le vendió, o para qué salió el vino', 'boton': 'Guardar y mandar a verificar',
                        'pie': ['Eric le preguntó ayer en el Buzón. José Luis no ha contestado.', 'Recordarle']}},
}


def confirmar_ficha_comp(F):
    P = [head_card(F['antes'], F['nombre'], F['sub'])]
    if F['guardado']:
        P.append(f'<div role="status" style="padding: 10px 14px; border-radius: 12px; background: {GRNT}; border: 1px solid {GRNL}; display: flex; gap: 10px; align-items: center;">{ic("check", 20, GRN)}'
                 f'<p style="font-size: 14.5px; font-weight: 600;">{F["guardado"]}</p></div>')
    if F['error']:
        P.append(f'<div role="alert" style="padding: 10px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL};"><p style="font-size: 14.5px;"><b>No se guardó.</b> {F["error"]}</p></div>')
    if F['celdas']:
        P.append(f'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">\n'
                 + '\n'.join(f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">{k}</p><p{" class=\"num\"" if n else ""} style="font-size: 19px; font-weight: 700;">{v}</p></div>' for k, v, n in F['celdas']) + '</div>')
    if F['dicho']: P.append('<div>' + ''.join(kvd(k, v, 110) for k, v in F['dicho']) + '</div>')
    M = F['forma']
    if M:
        P.append(f'<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">¿Qué es?</p><div style="display: flex; flex-wrap: wrap; gap: 8px;">{"".join(sbtn(t, i == 0) for i, t in enumerate(M["tipos"]))}</div></div>')
        P.append(f'<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">A qué cuenta va</p>\n'
                 f'<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; padding: 0 12px; color: {MUTED};">{ic("search", 18)}<span>{M["cuenta"]}</span></label></div>')
        P.append(f'<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Nota</p>\n'
                 f'<div style="min-height: 64px; border: 1px solid {FIELD}; border-radius: 10px; padding: 10px 12px; color: {MUTED};">{M["nota"]}</div></div>')
        P.append(f'<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn(M["boton"], "check")}</div>')
        if M['pie']: P.append(f'<div style="border-top: 1px solid {RULE}; padding-top: 12px; display: flex; justify-content: space-between; gap: 10px; align-items: center;"><p style="font-size: 14px; color: {MUTED};">{M["pie"][0]}</p>{sbtn(M["pie"][1])}</div>')
    if F['acciones']: P.append('<div style="display: flex; gap: 8px; flex-wrap: wrap;">' + ''.join(btn(t, 'check' if p else None, 'pri' if p else 'sec') for t, p in F['acciones']) + '</div>')
    return card('\n'.join(P))


def confirmar_comp(d=CONFIRMAR_COMP):
    b = band('Pedidos por confirmar', d['pestanas'], d['pestana'], _stats(d['banda']), right=btn(d['imprimir'], None, 'band') if d['imprimir'] else '')
    why = f'<p style="font-size: 14.5px; color: {MUTED}; margin-bottom: 14px; max-width: 880px;">{d["porque"]}</p>'
    gente = status_tabs([(n, '', 'n') for n in d['personas']], d['persona']) if d['personas'] else ''
    f = filt(gente, status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro']))
    al = ['left', 'left', 'left', 'right', 'left']
    rows = []
    for i, (t, n, L) in enumerate(d['grupos']):
        rows.append(f'<tr><td colspan="5" style="padding: {14 if i == 0 else 18}px 0 6px; font-weight: 700; border-bottom: 1px solid {RULE};">{t} <span class="num" style="color: {MUTED}; font-weight: 500;">{n}</span></td></tr>')
        for x in L:
            rows.append(tr([nm(x['cliente'], x['orden']), nw(x['quien']) if ' ' in x['quien'] else x['quien'], mut(x['porque']), num(x['monto']), sbtn(x['boton'], True) if x['boton'] else chip(x['estado'][0], x['estado'][1])], al, sel=x['sel'], key=x['k']))
    left = why + f + (table(['Pedido', 'Vendedor', 'Por qué está aquí', 'Monto', 'Estado'], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>')
    right = d['panel'] if d['panel'] else confirmar_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ningún pedido elegido', 'Elige un pedido de la lista para ver qué es y quién lo verificó.')
    return pg(d['titulo'], 'Ventas', b, split(left, right), d['buzon'], d['quien'])


# ---------------- Por confirmar, phone ----------------
CONFIRMAR_TEL = {
    'titulo': 'Por confirmar del vendedor, etapa 0', 'buzon': 1, 'mes': 'Diciembre 2026', 'pestanas': VT4, 'antes': True, 'despues': True, 'personas': [], 'persona': '',
    # label, value, what it means, tone or None
    'banda': [['Por decir qué son', '2', '$28,600 que todavía no cuentan en tu venta.', 'a'], ['Esperan verificación', '0', 'Dirección da la verificación final.', None], ['Verificados en diciembre', '1', '$6,100 eran muestras.', None]],
    'porque': 'Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Di qué es cada uno; mientras tanto no cuenta en ninguna cifra.',
    # label, count, tone of the count
    'filtros': [['Todos', 3, 'n'], ['Por decir qué son', 2, 'a'], ['Esperan verificación', 0, 'n'], ['Verificados', 1, 'g']], 'filtro': 'Todos', 'vacio': '',
    # what needs a word: heading, how many, each order [its number and amount, what it is, tag, tone, where a tap leads] (None: none)
    'pendientes': ['Por decir qué son', 2, [['SO-1187 · $17,200', '9 dic, a nombre de "Público en general". 24 Chenin Blanc, 12 Rosado y 12 Tinto Joven.', 'Falta decir', 'a', ''],
                                            ['SO-1193 · $11,400', '12 dic, a nombre de "Público en general". 12 Tempranillo Gran Reserva y 12 Rosado.', 'Falta decir', 'a', '']]],
    # the other groups: heading, how many, each order in the same shape
    'grupos': [['Verificados', '1', [['SO-1171 · $6,100', '28 nov, Casa Olmo. Eran muestras para la cata del piso. Verificó Eric el 3 dic.', 'Muestras', 'n', '']]]],
    # the note at the foot: what it says and its link (None: none)
    'aviso': ['<b>Eric te preguntó ayer</b> por los dos.', 'Abrir el Buzón', ''],
}
_CH = {'n': MUTED, 'a': AMB, 'g': GRN, 'r': RED, 'acc': ACC}


def confirmar_tel(d=CONFIRMAR_TEL):
    band = p_band(p_title(d['mes'], right=flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'Por confirmar'),
                  p_stats(''.join(p_stat(l, v, t, tone=k, first=i == 0) for i, (l, v, t, k) in enumerate(d['banda']))))
    why = p_hint(d['porque'])
    chips = p_chips([(l, n, _CH[k]) for l, n, k in d['filtros']], d['filtro'], '12px 16px 2px')
    P = d['pendientes']
    pend = p_block(P[0], P[1], ''.join(ir(p_row(t, s, chip(tag, k), rule=AMBL) if i < len(P[2]) - 1 else p_row(t, s, chip(tag, k), line=False), a) for i, (t, s, tag, k, a) in enumerate(P[2])), 'a') if P else ''
    grupos = ''.join(p_sec(h, p_count(c), ''.join(ir(p_row(t, s, chip(tag, k), i < len(L) - 1), a) for i, (t, s, tag, k, a) in enumerate(L)), 22) for h, c, L in d['grupos'])
    nada = f'<p style="color: {MUTED}; padding: 18px 16px 0;">{d["vacio"]}</p>' if d['vacio'] and not P and not d['grupos'] else ''
    A = d['aviso']
    body = (p_top(d['buzon']) + band + _gente(d) + why + chips + pend + grupos + nada + (ir(note_card(A[0], A[1]), A[2]) if A else '') + p_foot('Ventas'))
    return d['titulo'], body


# ---------------- Lo que viene, computer: week by week, and the funnel in money ----------------
VT7 = VT6 + ['Lo que viene']
VIENE_COMP = {
    'titulo': 'Lo que viene, semana por semana, idea nueva', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': VT7, 'vista': 'Semana por semana', 'vivo_k': False,
    'banda': [_s('Próximas 4 semanas', '$379,100', 'Lo que debería entrar del 17 de diciembre al 14 de enero.'), _s('Resurtidos esperados', '$159,400', '31 clientes a los que les toca pedir, por su ritmo y su pedido promedio.'),
              _s('Primeros pedidos de clientes nuevos', '$34,400', 'De 11 prospectos y leads, por la probabilidad de su etapa.'), _s('Cobranza prometida', '$185,300', 'Lo que 14 clientes dijeron que pagan en estas fechas.')],
    'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'persona': 'Equipo',
    # week by week: the note, the weeks, what comes in each [what, an amount per week], and the longest bar
    'semanas': {'nota': 'Antes de IEPS e IVA', 'cols': ['17 al 23 dic', '24 al 31 dic', '1 al 7 ene', '8 al 14 ene'], 'tope': 76300,
                'filas': [['Resurtidos esperados', [58100, 56900, 27900, 16500]], ['Primeros pedidos de clientes nuevos', [6300, 4100, 9800, 14200]], ['Cobranza prometida', [76300, 65400, 25000, 18600]]]},
    # the biggest things coming: the note, each one [when, whether it is already late, what it is, its tone, the account, what is known, who, the amount, where it leads], the link to the rest, what is said when there is nothing
    'grande': {'nota': 'Por fecha', 'resto': 'Ver los 56', 'vacio': '',
               'filas': [['Ya le tocaba', True, 'Resurtido', 'acc', 'Mesón Tula, Condesa', 'Pide cada 33 días y lleva 44. Tiene seguimiento vencido.', 'Carlos', '~$9,800', ''],
                         ['Sáb 19', False, 'Cobranza', 'n', 'La Barra de Ana', 'Prometió pagar ese día.', 'José Luis', '$16,200', ''], ['Dom 20', False, 'Cobranza', 'n', 'Terraza Olivo', 'Prometió pagar ese día.', 'Carlos', '$22,700', ''],
                         ['Hacia el 26 dic', False, 'Resurtido', 'acc', 'Grupo Pinar Polanco', 'Pide cada 14 días.', 'Carlos', '~$15,500', ''],
                         ['Hacia el 27 dic', False, 'Resurtido', 'acc', 'Hotel Piedra Viva', 'Pide cada 25 días. Tiene seguimiento vencido.', 'José Luis', '~$14,800', ''],
                         ['Hacia el 29 dic', False, 'Resurtido', 'acc', 'Hacienda Tres Cruces', 'Pide cada 18 días.', 'José Luis', '~$10,700', ''],
                         ['Hacia el 5 ene', False, 'Cliente nuevo', 'a', 'Restaurante Ébano', 'Primer pedido de $7,500 con 35% de probabilidad.', 'Carlos', '~$2,600', ''],
                         ['Enero', False, 'Cobranza', 'n', 'Distribuidora Altiplano', 'Pago parcial prometido; envíos pausados.', 'Carlos', '$25,000', '']]},
    'porpersona': [['José Luis', '$131,200'], ['Carlos', '$223,400'], ['Tito · casa', '$24,500']],
    # how it is reckoned: each rule [its name, what it says], and how well it guessed last month ('' when it cannot say yet)
    'como': [['Resurtido:', 'el pedido promedio del cliente, en la fecha que marca su ritmo de compra. Los que ya se pasaron cuentan en la primera semana.'],
             ['Clientes nuevos:', 'el primer pedido que estima Spark por tipo de cuenta, por la probabilidad de su etapa. Quien lleva la cuenta puede ajustarlo.'], ['Cobranza:', 'lo que cada cliente prometió y para cuándo.']],
    'atino': 'Para noviembre esperaba $412,000 y entraron $389,500: 95%.',
}


def _lado_e(antes, nombre, sub, chips, aviso, quienes, resto, pie):
    return {'antes': antes, 'nombre': nombre, 'sub': sub, 'chips': chips, 'aviso': aviso, 'quienes': quienes, 'resto': resto, 'pie': pie}


VIENE_EMB_COMP = {
    'titulo': 'Lo que viene, el embudo en dinero, idea nueva', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': VT7, 'vista': 'Embudo', 'vivo_k': False,
    'banda': [_s('Les toca pedir', '$159,400', '31 clientes en las próximas 4 semanas. 6 ya se pasaron de su fecha.'), _s('Clientes nuevos, al año', '$3,143,400', '51 en el embudo, si todos compran.'),
              _s('Lo probable de los nuevos', '$1,003,340', 'Al año, por lo que ha cerrado antes cada etapa.'), _s('Próximas 4 semanas', '$379,100', 'Resurtidos, primeros pedidos y cobranza: está en Semana por semana.')],
    'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'persona': 'Equipo', 'pista': 'Elige una barra para ver quién está ahí.',
    # the clients due an order, by when: the note, each bar [when, whether it is already late, how many, the amount, the bar's length, whether it is the one open], and the totals [clients, amount]
    'tocan': {'nota': 'Su pedido promedio, en la fecha de su ritmo', 'total': ['31', '$159,400'],
              'filas': [['Ya les tocaba', True, '6', '$41,300', 73, False], ['17 al 23 dic', False, '6', '$16,800', 30, False], ['24 al 31 dic', False, '6', '$56,900', 100, False], ['1 al 7 ene', False, '7', '$27,900', 49, False],
                        ['8 al 14 ene', False, '6', '$16,500', 29, False]]},
    # the funnel of the new ones: the note, each stage [name, places, worth a year, the likely part, the bar's length, whether it is the one open], the totals, and the small print
    'embudo': {'nota': 'Lo que valdrían al año si compran', 'total': ['51', '$3,143,400', '$1,003,340'],
               'filas': [['Leads sin avance', '6', '$83,400', '$8,340', 3, False], ['Contacto inicial', '11', '$380,000', '$57,000', 14, False], ['En proceso', '34', '$2,680,000', '$938,000', 100, True]],
               'pie': 'El valor lo estima Spark por tipo de cuenta, y quien la lleva lo ajusta en la ficha. Los 37 prospectos por contactar no suman: todavía no hay un primer contacto.'},
    # what each one is after: who, the clients due an order [how many in words, amount] or why none, the new ones [places in words, a year], the likely part
    'persigue': [['José Luis', ['9 clientes', '$74,600'], '', ['10 lugares', '$746,000'], '$241,900'], ['Carlos', ['22 clientes', '$84,800'], '', ['28 lugares', '$2,165,000'], '$711,750'], ['Daniel', None, 'Compra por Ópalo', ['7 lugares', '$149,000'], '$41,350'],
                 ['Leads sin avance', None, 'No aplica', ['6 lugares', '$83,400'], '$8,340']],
    # the card of the bar chosen (None for none): what it is, its name, under it, its tags [text, tone], a warning [in bold, the rest, its link, where it leads] or None,
    # who is there [name, what it is, the last contact, whether that is cold, worth, where the worth comes from, where a tap leads], the link to the rest, the line beside it
    'ficha': _lado_e('Clientes nuevos · etapa', 'En proceso', '34 lugares: 14 cuentas y 20 prospectos', [['$2,680,000 al año', 'n'], ['Lo probable $938,000', 'g']],
                     ['13 distribuidores llevan más de 30 días sin contacto.', 'Valen $1,290,000 al año.', 'Verlos en Distribuidores', ''],
                     [['Autoservicio Sierra', 'Cadena de autoservicio · Chihuahua', 'Carlos · 244 días sin contacto', True, '$300,000', 'Estimado', ''], ['Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'José Luis · contacto hace 12 días', False, '$240,000', 'Ajustado', ''],
                      ['Vinos del Pacífico', 'Distribuidor · Mazatlán', 'Carlos · 272 días sin contacto', True, '$220,000', 'Estimado', ''], ['Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Carlos · contacto hace 21 días', False, '$200,000', 'Ajustado', ''],
                      ['Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'José Luis · contacto hace 4 días', False, '$180,000', 'Ajustado', ''], ['Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Carlos · 144 días sin contacto', True, '$160,000', 'Estimado', ''],
                      ['Cava del Golfo', 'Distribuidor · Veracruz', 'Carlos · 111 días sin contacto', True, '$150,000', 'Estimado', ''], ['Selecta Puebla', 'Distribuidor con tienda · Puebla', 'Carlos · 232 días sin contacto', True, '$140,000', 'Estimado', ''],
                      ['Hotel Casa Alameda', 'Hotel boutique · Querétaro', 'José Luis · contacto hace 6 días', False, '$90,000', 'Estimado', ''], ['Restaurante Ébano', 'Restaurante · Monterrey', 'Carlos · contacto ayer', False, '$60,000', 'Estimado', '']],
                     'Ver los 34', 'Abre uno para ajustar su valor.'),
}
_VV = ['Embudo', 'Semana por semana']


def _vistas(activa):
    return ('<div role="group" aria-label="Vista" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">'
            + ''.join(f'<button type="button" {"aria-pressed=\"true\" " if t == activa else ""}style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; '
                      f'background: {BANDTXT if t == activa else "transparent"}; color: {INK if t == activa else BANDTXT}; font-weight: 650;">{t}</button>' for t in _VV) + '</div>')


def _barras(cols, head, rows, total):
    # A bar chart you can click: one row per group, label | bar | numbers. The chosen row is tinted like a chosen table row and opens its list on the right.
    g = f'display: grid; grid-template-columns: {cols}; gap: 10px; align-items: center;'
    hd = (f'<div style="{g} padding: 0 10px 8px; border-bottom: 1px solid {RULE}; font-size: 13px; font-weight: 650; color: {MUTED};">'
          + ''.join(f'<span style="text-align: {a};">{t}</span>' for t, a in head) + '</div>')
    out = ''
    for label, pct, cells, sel, k in rows:
        out += (f'<button type="button" {"aria-pressed=\"true\" " if sel else ""}{f"data-k=\"{k}\" " if k else ""}style="{g} width: 100%; min-height: 52px; padding: 6px 10px; border: 0; '
                f'border-bottom: 1px solid {RULE}; background: {ACCT if sel else "transparent"}; color: {INK}; text-align: left; font-size: 14.5px;">'
                f'<span style="font-weight: 650;">{label}</span><span>{bar(pct, None, ACC, "#e3d2d6" if sel else RULE, 12)}</span>'
                + ''.join(f'<span class="num" style="text-align: right; font-weight: {w}; white-space: nowrap;">{c}</span>' for c, w in cells)
                + f'<span style="display: grid; place-items: center; color: {CHEV};">{ic("right", 16)}</span></button>')
    tot = (f'<div style="{g} padding: 12px 10px 0; font-size: 14.5px;"><span style="font-weight: 700;">Total</span><span></span>'
           + ''.join(f'<span class="num" style="text-align: right; font-weight: 700; white-space: nowrap;">{c}</span>' for c in total) + '<span></span></div>')
    return f'<div>{hd}{out}{tot}</div>'


def viene_ficha_comp(F):
    A = F['aviso']
    who = ''.join(
        f'<li style="display: flex; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid {RULE};"><span style="min-width: 0;">'
        + ir(f'<a href="#" style="color: {INK}; font-weight: 700; text-decoration: none;">{n}</a>', a) + f'<span style="display: block; font-size: 13px; color: {MUTED};">{sub}</span>'
        f'<span style="display: block; font-size: 13px; margin-top: 2px; color: {RED if cold else MUTED}; font-weight: {650 if cold else 400};">{last}</span></span>'
        f'<span style="text-align: right; flex: none;"><span class="num" style="font-weight: 700;">{v}</span><span style="display: block; font-size: 12.5px; color: {MUTED};">{src}</span></span></li>'
        for n, sub, last, cold, v, src, a in F['quienes'])
    P = [head_card(F['antes'], F['nombre'], F['sub'])]
    if F['chips']: P.append('<div style="display: flex; gap: 6px; flex-wrap: wrap;">' + ''.join(chip(t, k) for t, k in F['chips']) + '</div>')
    if A: P.append(f'<div style="border: 1px solid {AMBL}; background: {AMBT}; border-radius: 12px; padding: 12px 14px;"><p style="font-size: 14.5px;"><b>{A[0]}</b> {A[1]}</p>\n<p style="margin-top: 4px;">{ir(lnk(A[2]), A[3])}</p></div>')
    P.append(f'<div>{h2("Quién está aquí", mut("El de más valor primero"))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">{who}</ul>\n'
             f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">{lnk(F["resto"]) if F["resto"] else "<span></span>"}<span style="font-size: 13px; color: {MUTED};">{F["pie"]}</span></div></div>')
    return card('\n'.join(P))


def viene_comp(d=VIENE_COMP):
    b = band('Lo que viene', d['pestanas'], 'Lo que viene', _stats(d['banda']), right=_vistas(d['vista']))
    gente = filt(status_tabs([(n, '', 'n') for n in d['personas']], d['persona'])) if d['personas'] else ''
    if d['vista'] == 'Embudo':
        T = d['tocan']; E = d['embudo']
        ca = '150px minmax(60px, 1fr) 62px 104px 16px'
        a = (sec_h('Clientes que ya compran: les toca pedir', mut(T['nota']))
             + _barras(ca, [('Cuándo', 'left'), ('', 'left'), ('Clientes', 'right'), ('Pedido esperado', 'right'), ('', 'left')],
                       [(chip(l, 'a') if tarde else l, pct, [(n, 400), (v, 650)], sel, f'toca:{l}' if d['vivo_k'] else '') for l, tarde, n, v, pct, sel in T['filas']], T['total']))
        cb = '150px minmax(60px, 1fr) 62px 104px 104px 16px'
        e = ('<section style="margin-top: 32px;">' + sec_h('Clientes nuevos: el embudo', mut(E['nota']))
             + _barras(cb, [('Etapa', 'left'), ('', 'left'), ('Lugares', 'right'), ('Valor al año', 'right'), ('Lo probable', 'right'), ('', 'left')],
                       [(l, pct, [(n, 400), (v, 650), (p, 400)], sel, f'etapa:{l}' if d['vivo_k'] else '') for l, n, v, p, pct, sel in E['filas']], E['total'])
             + f'<p style="font-size: 13.5px; color: {MUTED}; margin-top: 12px;">{E["pie"]}</p></section>')
        al = ['left', 'right', 'right', 'right']
        prow_ = [tr([f'<b style="font-weight: 650;">{n}</b>', (num(R[1]) + f'<div style="font-size: 13px; color: {MUTED};">{R[0]}</div>') if R else mut(sin),
                     num(N[1]) + f'<div style="font-size: 13px; color: {MUTED};">{N[0]}</div>', num(pv, False)], al) for n, R, sin, N, pv in d['persigue']]
        per = ('<section style="margin-top: 32px;">' + sec_h('Cuánto persigue cada quien')
               + table(['Quién', 'Les toca pedir', 'Clientes nuevos, al año', 'Lo probable'], prow_, al) + '</section>') if prow_ else ''
        right = d['panel'] if d['panel'] else viene_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ninguna barra elegida', 'Elige una barra para ver quién está ahí y cuánto vale.')
        body = gente + split(hint(d['pista']) + a + e + per, right)
        return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien'])
    S = d['semanas']; W = S['cols']; n = len(W)

    def cell(v, bold=False):
        return (f'<div class="num" style="font-weight: {700 if bold else 650};">${v:,}</div>'
                + ('' if bold else f'<div style="margin-top: 5px; margin-left: auto; width: 100%; max-width: 120px;">{sbar(round(v / S["tope"] * 100), None, ACC, RULE, 6)}</div>'))
    al = ['left'] + ['right'] * (n + 1)
    rows = [tr([f'<b style="font-weight: 650;">{t}</b>'] + [cell(v) for v in vs] + [num(f'${sum(vs):,}')], al) for t, vs in S['filas']]
    tot = [sum(vs[i] for _, vs in S['filas']) for i in range(n)]
    rows.append(tr(['<b>Total</b>'] + [cell(v, True) for v in tot] + [f'<span class="num" style="font-size: 17px; font-weight: 700;">${sum(tot):,}</span>'], al))
    sem = sec_h('Semana por semana', mut(S['nota'])) + table(['Qué entra'] + W + ['Total'], rows, al)
    G = d['grande']
    al2 = ['left', 'left', 'left', 'left', 'right']
    lrows = [ir(tr([chip(c, 'a') if tarde else mut(nw(c)), chip(t, k), nm(a, note), nw(q), num(v)], al2), go) for c, tarde, t, k, a, note, q, v, go in G['filas']]
    lst = (f'<section style="margin-top: 30px;">{sec_h("Lo más grande que viene", mut(G["nota"]))}'
           + (table(['Cuándo', 'Qué es', 'Cuenta', 'Quién', 'Monto'], lrows, al2) if lrows else f'<p style="color: {MUTED}; padding: 18px 0;">{G["vacio"]}</p>') + (lnk(G['resto']) if G['resto'] else '') + '</section>')
    per = card(h2('Por persona') + '<div style="margin-top: -8px;">' + ''.join(lrow(a, v) for a, v in d['porpersona']) + '</div>') if d['porpersona'] else ''
    C = d['como']
    como = card(h2('Cómo se calcula') + '\n'.join(f'<p style="font-size: 14.5px;{" margin-top: -8px;" if i == 0 else ""}"><b>{k}</b> {t}</p>' for i, (k, t) in enumerate(C))
                + (f'\n<div style="border-top: 1px solid {RULE}; padding-top: 12px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Qué tan bien atinó</p>\n'
                   f'<p style="font-size: 14.5px; margin-top: 4px;">{d["atino"]}</p></div>' if d['atino'] else ''))
    right = d['panel'] if d['panel'] else (per + ('<div style="height: 16px;"></div>' if per else '') + como)
    body = gente + split(sem + lst, right)
    return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien'])


# ---------------- Lo que viene, phone: a rep's, and Dirección's ----------------
def _bt(label, cuantos, monto, pct, abierta=False, dentro=None, resto='', k=''):
    # a bar: its name, how many are in it in words, the amount, the bar's length, whether it is open, and then who is inside [name, what is known, the amount, whether it is cold, where a tap leads] and the link to the rest
    return {'label': label, 'cuantos': cuantos, 'monto': monto, 'pct': pct, 'abierta': abierta, 'dentro': dentro or [], 'resto': resto, 'k': k}


VIENE_TEL = {
    'titulo': 'Lo que viene del vendedor, idea nueva', 'buzon': 1, 'atras': 'Ventas', 'dir': False, 'personas': [], 'persona': '',
    'heroe': ['Próximas 4 semanas', '$131,200', 'Del 17 de diciembre al 14 de enero'],
    # label, value, what it means
    'banda': [['Les toca pedir', '$74,600', '9 clientes. 2 ya se pasaron de su fecha.'], ['Primeros pedidos de clientes nuevos', '$9,700', 'De 3 prospectos, por la probabilidad de su etapa.'],
              ['Cobranza prometida', '$46,900', '4 clientes dijeron que pagan en estas fechas.']],
    'pista': 'Toca una barra para ver quién está ahí.',
    'tocan': {'cuenta': '9 clientes · $74,600', 'filas': [_bt('Ya les tocaba', '2 clientes', '$19,700', 60, True, [['Vinoteca Salto', 'Pide cada 30 días y lleva 40.', '~$11,600', False, ''], ['Café Arriero', 'Pide cada 28 días y lleva 34.', '~$8,100', False, '']]),
                                                         _bt('17 al 23 dic', '1 cliente', '$3,200', 10), _bt('24 al 31 dic', '3 clientes', '$33,100', 100), _bt('1 al 7 ene', '2 clientes', '$16,100', 49), _bt('8 al 14 ene', '1 cliente', '$2,500', 8)]},
    # the new ones: the count, the bars, and the line under them [before the likely amount, the amount, after it]
    'nuevos': {'cuenta': '10 · $746,000 al año', 'filas': [_bt('Contacto inicial', '3 lugares', '$96,000', 15), _bt('En proceso', '7 lugares', '$650,000', 100)],
               'pie': ['Lo que valdrían al año si compran. Lo probable: ', '$241,900', '. El valor lo estima Spark y tú lo ajustas en la ficha de cada uno.']},
    # what each one is after: who, the amount, what goes with it (Dirección only)
    'persigue': [],
}
VIENE_TEL_DIR = {
    'titulo': 'Lo que viene de Dirección en teléfono, etapa 0', 'buzon': 4, 'atras': 'Ventas', 'dir': True, 'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'persona': 'Equipo',
    'heroe': ['Próximas 4 semanas', '$379,100', 'Del 17 de diciembre al 14 de enero'],
    'banda': [['Les toca pedir', '$159,400', '31 clientes. 6 ya se pasaron de su fecha.'], ['Primeros pedidos de clientes nuevos', '$34,400', 'Por la probabilidad de cada etapa.'], ['Cobranza prometida', '$185,300', 'Lo que cada cliente dijo que paga en estas fechas.']],
    'pista': 'Toca una barra para ver quién está ahí.',
    'tocan': {'cuenta': '31 clientes · $159,400', 'filas': [_bt('Ya les tocaba', '6 clientes', '$41,300', 73), _bt('17 al 23 dic', '6 clientes', '$16,800', 30), _bt('24 al 31 dic', '6 clientes', '$56,900', 100), _bt('1 al 7 ene', '7 clientes', '$27,900', 49),
                                                           _bt('8 al 14 ene', '6 clientes', '$16,500', 29)]},
    'nuevos': {'cuenta': '51 · $3,143,400 al año', 'filas': [_bt('Leads', '6 sin avance', '$83,400', 3), _bt('Contacto inicial', '11 lugares', '$380,000', 14),
                                                             _bt('En proceso', '34 lugares', '$2,680,000', 100, True, [['Autoservicio Sierra', 'Carlos · 244 días sin contacto', '$300,000', True, ''], ['Selecta Occidente', 'José Luis · contacto hace 12 días', '$240,000', False, ''],
                                                                                                                      ['Vinos del Pacífico', 'Carlos · 272 días sin contacto', '$220,000', True, '']], 'Ver los 34')],
               'pie': ['Lo que valdrían al año si compran. Lo probable: ', '$1,003,340', '. Los 37 prospectos por contactar no suman: todavía no hay un primer contacto.']},
    'persigue': [['José Luis', '$746,000', 'lo probable $241,900 · les toca pedir $74,600'], ['Carlos', '$2,165,000', 'lo probable $711,750 · les toca pedir $84,800'], ['Daniel', '$149,000', 'lo probable $41,350 · compra por Ópalo'],
                 ['Leads sin avance', '$83,400', 'lo probable $8,340']],
}


def viene_tel(d=VIENE_TEL):
    H = d['heroe']; dr = d['dir']
    band = p_band(back(d['atras']), p_title('Lo que viene'), p_hero(H[0], H[1], H[2]), p_stats(''.join(p_stat(l, v, t) for l, v, t in d['banda']), flush=False))
    quien = p_chips([(n, '', MUTED) for n in d['personas']], d['persona']) if d['personas'] else ''

    def brow(x):
        sel = x['abierta']
        return (f'<button type="button" {"aria-expanded=\"true\" " if sel else ""}{f"data-k=\"{x["k"]}\" " if x["k"] else ""}style="display: grid; grid-template-columns: 116px 1fr {84 if dr else 78}px 16px; gap: 8px; align-items: center; width: 100%; '
                f'min-height: 56px; padding: 6px 8px; border: 0; border-bottom: 1px solid {RULE}; background: {ACCT if sel else "transparent"}; color: {INK}; text-align: left;">'
                f'<span><span style="display: block; font-weight: 650; font-size: 14.5px;">{x["label"]}</span><span class="num" style="display: block; font-size: 13px; color: {MUTED};">{x["cuantos"]}</span></span>'
                f'<span>{sbar(x["pct"], None, ACC, "#e3d2d6" if sel else RULE, 12)}</span><span class="num" style="text-align: right; font-weight: 650;">{x["monto"]}</span>'
                f'<span style="display: grid; place-items: center; color: {CHEV};">{ic("down" if sel else "right", 16)}</span></button>')

    def inner(n, sub, v, cold, a, line):
        col = (f'color: {RED if cold else MUTED}; font-weight: {650 if cold else 400};') if dr else f'color: {MUTED};'
        return ir(f'<button type="button" style="display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; min-height: 60px; padding: 8px 8px 8px 12px; border: 0; '
                  f'border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; text-align: left;"><span style="min-width: 0;">'
                  f'<span style="display: block; font-weight: 700;">{n}</span><span style="display: block; font-size: 13px; {col}">{sub}</span></span>'
                  f'<span class="num" style="font-weight: 650; white-space: nowrap;">{v}</span></button>', a)

    def barras(F):
        out = ''
        for x in F:
            out += brow(x)
            if x['abierta'] and (x['dentro'] or x['resto']):
                D_ = x['dentro']
                out += (f'<div style="border-left: 3px solid {ACC}; margin: 0 0 4px 8px;">' + ''.join(inner(n, sub, v, cold, a, i < len(D_) - 1) for i, (n, sub, v, cold, a) in enumerate(D_))
                        + (f'<div style="padding: 0 8px 0 12px;">{p_link(x["resto"])}</div>' if x['resto'] else '') + '</div>')
        return out
    T = d['tocan']; N = d['nuevos']
    res = p_sec('Les toca pedir', p_count(T['cuenta']), barras(T['filas']))
    nue = p_sec('Clientes nuevos', p_count(N['cuenta']), barras(N['filas'])
                + (f'<p style="font-size: 13.5px; color: {MUTED}; padding: 10px 0 0;">{N["pie"][0]}<b style="color: {INK};">{N["pie"][1]}</b>{N["pie"][2]}</p>' if N['pie'] else ''), 22)
    G = d['persigue']
    cada = p_sec('Cuánto persigue cada quien', '', ''.join(p_kv(n, v, t, line=i < len(G) - 1) for i, (n, v, t) in enumerate(G)), 22) if G else ''
    body = p_top(d['buzon']) + band + quien + p_hint(d['pista']) + res + nue + cada + p_foot('Ventas')
    return d['titulo'], body


def ensayo():
    # Every branch no frame takes, so the kit that goes to the app has them typed.
    V = VENTAS_COMP
    ventas_comp({**V, 'antes': False, 'despues': False, 'resolver': None, 'calma': 'x', 'meses': None, 'ordenes': {**V['ordenes'], 'filas': [], 'vacio': 'x', 'resto': ''},
                 'tarjetas': [{**V['tarjetas'][0], 'tag': None, 'celdas': [], 'mes': ['a', 'b', 'c', 10, None, 'd', 'r'], 'anio': ['a', 'b', '', None, None, '', '']}]})
    S = SEMANAS_COMP
    semanas_comp({**S, 'periodo': 'Mes', 'semaforo': None, 'contactos': {'cuenta': '0', 'resto': '', 'vacio': 'x', 'filas': []}, 'vendido': {'cuenta': '0', 'vacio': 'x', 'resto': '', 'filas': []},
                  'tarjetas': [{**S['tarjetas'][0], 'tag': ['a', 'n'], 'tend': None, 'valores': []}, {**S['tarjetas'][0], 'valores': [3]}]})
    semanas_comp({**S, 'contactos': {**S['contactos'], 'filas': [['a', 'b', 'c', 'd', 'e', 'f', 'g', '#/x']]}, 'vendido': {**S['vendido'], 'resto': 'x'}, 'semaforo': {**S['semaforo'], 'enCurso': 15, 'verdeHoy': 18, 'ambarHoy': 9}, 'tarjetas': [S['tarjetas'][0]]})
    Z = SEMANAS_TEL
    semanas_tel({**Z, 'periodo': 'Mes', 'nivel': None, 'tend': None, 'semaforo': None, 'contactos': {'titulo': 'a', 'cuenta': '0', 'resto': '', 'vacio': 'x', 'filas': []}, 'vendido': {'titulo': 'a', 'cuenta': '0', 'vacio': 'x', 'filas': []},
                 'hecho': {**Z['hecho'], 'barras': [], 'filas': []}})
    semanas_tel({**Z, 'contactos': {**Z['contactos'], 'filas': [['a', 'b', 'c', 'd', '#/x']]}, 'semaforo': {**Z['semaforo'], 'enCurso': 15, 'verdeHoy': 18, 'ambarHoy': 9}})
    K = KPIS_COMP
    kpis_comp({**K, 'otros': [], 'variable': None, 'cierre': None, 'calidad': None, 'viajes': None,
               'principal': {**K['principal'], 'bloques': [['a', 0, [['b', 5, 'c', None], ['b', 5, 'c', 1]]]]}})
    kpis_comp({**K, 'otros': [{'titulo': 'a', 'sub': 'b', 'total': 1, 'filas': [['a', 5, None], ['a', 5, 1]]}], 'cierre': {**K['cierre'], 'nota': '', 'botones': [], 'filas': []}})
    kpis_comp({**K, 'cierre': {**K['cierre'], 'mas': {'nota': 'a', 'filas': [['a', 'b']], 'botones': ['a', 'b'], 'pri': True, 'arriba': True}}})
    kpis_comp({**K, 'cierre': {**K['cierre'], 'mas': {'nota': 'a', 'filas': [], 'botones': [], 'pri': False, 'arriba': False}}})
    Q = KPIS_TEL
    kpis_tel({**Q, 'variable': None, 'viajes': None, 'efectividad': None, 'bloques': [['a', [['b', 5, 'c', None], ['b', 5, 'c', 1]]]]})
    kpis_tel({**Q, 'efectividad': ['a', ['b', 'c', 'd', 5], '#/x']})
    E = EFECT_COMP
    efect_comp({**E, 'personas': [], 'tarjetas': [{**E['tarjetas'][0], 'secciones': [], 'resto': ''}]})
    Y = EFECT_TEL
    efect_tel({**Y, 'personas': ['a', 'b'], 'persona': 'a', 'secciones': [['a', '', '', [], '']]})
    C = CONFIRMAR_COMP
    confirmar_comp({**C, 'imprimir': '', 'personas': [], 'grupos': [], 'vacio': 'x', 'ficha': None})
    confirmar_comp({**C, 'panel': '<aside></aside>', 'grupos': [['a', 1, [_r('a', 'b', 'c d', 'e', 'f', ['g', 'n'], '', True, 'k')]]]})
    confirmar_comp({**C, 'ficha': {**C['ficha'], 'sub': '', 'celdas': [], 'dicho': [['a', 'b']], 'forma': None}})
    confirmar_comp({**C, 'ficha': {**C['ficha'], 'forma': {**C['ficha']['forma'], 'pie': None}}})
    confirmar_comp({**C, 'ficha': {**C['ficha'], 'forma': None, 'guardado': 'a', 'error': 'b', 'acciones': [['a', True], ['b', False]]}})
    X = CONFIRMAR_TEL
    confirmar_tel({**X, 'antes': False, 'pendientes': None, 'grupos': [], 'vacio': 'x', 'aviso': None})
    confirmar_tel({**X, 'pendientes': ['a', 1, [['a', 'b', 'c', 'r', '#/x']]], 'grupos': [['a', '1', [['a', 'b', 'c', 'acc', '#/x'], ['a', 'b', 'c', 'g', '']]]], 'aviso': ['a', 'b', '#/x']})
    W = VIENE_COMP
    viene_comp({**W, 'personas': [], 'grande': {'nota': 'a', 'resto': '', 'vacio': 'x', 'filas': []}, 'porpersona': [], 'atino': ''})
    viene_comp({**W, 'panel': '<aside></aside>', 'grande': {**W['grande'], 'filas': [['a', True, 'b', 'n', 'c', 'd', 'e', 'f', '#/x']]}})
    B = VIENE_EMB_COMP
    viene_comp({**B, 'vivo_k': True, 'personas': [], 'persigue': [], 'ficha': None})
    viene_comp({**B, 'panel': '<aside></aside>'})
    viene_comp({**B, 'ficha': {**B['ficha'], 'chips': [], 'aviso': None, 'resto': '', 'quienes': [['a', 'b', 'c', False, 'd', 'e', '#/x']]}})
    viene_comp({**B, 'ficha': {**B['ficha'], 'aviso': ['a', 'b', 'c', '#/x']}})
    L = VIENE_TEL
    viene_tel({**L, 'nuevos': {**L['nuevos'], 'pie': None}, 'tocan': {'cuenta': '0', 'filas': [_bt('a', 'b', 'c', 5, True, [['a', 'b', 'c', True, '#/x']], 'Ver', 'k')]}})
    viene_tel({**VIENE_TEL_DIR, 'tocan': {'cuenta': '0', 'filas': [_bt('a', 'b', 'c', 5, True, [], 'Ver')]}})
    T = VENTAS_TEL
    ventas_tel({**T, 'antes': False, 'barra': None, 'detalle': [], 'resolver': None, 'plan': None, 'semanas': {'filas': [], 'tope': 1}, 'ordenes': {'cuenta': '0', 'resto': '', 'vacio': 'x', 'filas': []}})
    ventas_tel({**T, 'personas': ['a', 'b'], 'persona': 'a'})
    semanas_tel({**Z, 'personas': ['a', 'b'], 'persona': 'a'})
    kpis_tel({**Q, 'personas': ['a', 'b'], 'persona': 'a'})
    confirmar_tel({**X, 'personas': ['a', 'b'], 'persona': 'a'})
    ventas_tel({**T, 'plan': ['a', '', 'b', 10, None, [['a', 'b', 'c', 'r'], ['a', 'b', '', 'a']]], 'resolver': ['a', 1, [['a', 'b', 'c', 'r', '#/x']]], 'ordenes': {**T['ordenes'], 'filas': [['a', 'b', 'c', 'd', '#/x']]}})
    ventas_comp({**V, 'personas': [], 'tarjetas': [], 'resolver': ['a', 1, [['a', 'b', 'c', 'a', '', '']], ['a', '#/x']]})
    ventas_comp({**V, 'resolver': ['a', 1, [['a', 'b', 'c', 'a', 'd', '#/x']], None], 'ordenes': {**V['ordenes'], 'filas': [_o('a', 'b', 'c', 'd', 'Factura parcial', 'Pago parcial', 'e', '#/x')]}})
