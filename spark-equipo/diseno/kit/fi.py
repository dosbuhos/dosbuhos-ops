# Prospectos → Embudo (round of 16 Dec, with Eric's changes): the cash expected to come in, from the clients who already
# buy and from new ones, month by month against what was really sold; how close the estimate has come; and the two
# pipelines as boards (Clientes de hoy by when each one reorders, Clientes nuevos by stage). Frames i_* in marcos.py.
from fl import *
from desk import band, split, card, lnk, table, tr
from fd import pg, hint, segl
from fv import ir, _vacio

# The three series, validated (dataviz validator, light, on the card #f1ecdf): what was sold, what the clients of today are
# expected to reorder, what new clients are expected to buy.
REAL = '#9b2c45'; HOY = '#1a7fa8'; NUEVOS = '#8a8a24'


def grafica(G, tel=False):
    # G: max, filas [mes, real, hoy, nuevos, total, etiqueta, sub, ahora]. Bars stacked from the base: real, then the clients
    # of today, then new clients, a 2 px gap between parts; the total over each bar; one tooltip per bar.
    h = 150 if tel else 200
    cols = ''
    for f in G['filas']:
        P = [p for p in [[f['real'], REAL], [f['hoy'], HOY], [f['nuevos'], NUEVOS]] if p[0] > 0]
        segs = ''.join(f'<span style="display: block; height: {max(2, round(v / G["max"] * h))}px; background: {c}; border-radius: {"4px 4px 0 0" if i == len(P) - 1 else "0"};"></span>'
                       for i, (v, c) in enumerate(P))
        cols += (f'<div title="{f["mes"]}: {f["etiqueta"]}" style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; min-width: 0;">'
                 f'<span class="num" style="font-size: {12 if tel else 13}px; font-weight: 700; color: {INK}; white-space: nowrap;">{f["etiqueta"]}</span>'
                 f'<span style="display: flex; flex-direction: column-reverse; gap: 2px; width: {"70%" if tel else "56px"}; max-width: 56px;">{segs}</span>'
                 f'<span style="font-size: {12.5 if tel else 13.5}px; font-weight: {700 if f["ahora"] else 550}; color: {INK if f["ahora"] else MUTED};">{f["mes"]}</span>'
                 + ('' if tel else f'<span style="font-size: 12px; color: {MUTED};">{f["sub"]}</span>') + '</div>')
    ley = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; color: {INK};"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c};"></span>{t}</span>'
                  for t, c in [('Vendido', REAL), ('Clientes de hoy · estimado', HOY), ('Clientes nuevos · estimado', NUEVOS)])
    return (f'<div style="display: flex; flex-wrap: wrap; gap: 8px 16px; margin-bottom: 14px;">{ley}</div>'
            f'<div role="img" aria-label="Venta real y estimada por mes" style="display: grid; grid-template-columns: repeat({len(G["filas"])}, minmax(0, 1fr)); gap: {6 if tel else 12}px; align-items: end; '
            f'border-bottom: 1px solid {RULE}; padding-bottom: 6px;">{cols}</div>')


def atino_card(A):
    # A: filas [window, what was expected, what came in, the difference], nota.
    al = ['left', 'right', 'right', 'right']
    return card(h2('Cómo le atinamos', '') + f'<p style="font-size: 14px; color: {MUTED}; margin-top: -8px;">Lo que esperábamos de los clientes de hoy en cada cuatro semanas, contra lo que entró.</p>'
                + (table(['Semanas', 'Esperábamos', 'Entró', 'Diferencia'], [tr(r, al) for r in A['filas']], al) if A['filas'] else _vacio('Todavía no hay historia para medirlo.'))
                + f'<p style="font-size: 13.5px; color: {MUTED};">{A["nota"]}</p>')


def carta(x):
    # x: nombre, tipo, lugar, valor, quien, paso, tono, ir. Opens the account, the place or the lead.
    q = x['quien']
    return ir(f'<button type="button" style="width: 100%; text-align: left; border: 1px solid {RULE}; background: {GROUND}; border-radius: 10px; padding: 10px 11px; '
              f'color: {INK}; display: flex; flex-direction: column; gap: 5px;">'
              f'<span style="display: flex; justify-content: space-between; gap: 6px; align-items: baseline;"><b style="font-size: 14.5px; line-height: 1.25;">{x["nombre"]}</b>'
              f'<span class="num" style="font-weight: 650; font-size: 14px; white-space: nowrap;">{x["valor"]}</span></span>'
              f'<span style="font-size: 13px; color: {MUTED};">{x["tipo"]}{(" · " + x["lugar"]) if x["lugar"] else ""}</span>'
              f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">{chip(x["paso"], x["tono"], True)}'
              f'<span title="{q}" style="width: 24px; height: 24px; border-radius: 50%; border: 1px {"dashed" if q == "Sin dueño" else "solid"} {FIELD}; font-size: 11.5px; font-weight: 700; display: grid; place-items: center; flex: none;">'
              f'{"" if q == "Sin dueño" else "".join(w[0] for w in q.split(" ")[:2] if w)}</span></span></button>', x['ir'])


def embudo_comp(d):
    # d: titulo, pestanas, banda [[label, value, what it means, bar, pace, tone]], boton, grafica, atino, lado ('hoy' or
    # 'nuevos'), lados (the switch's two labels), nota, columnas [nombre, cuenta, valor, sub, total, cartas, ir (where all of it is)], buzon, quien.
    b = band(d['titulo'], d['pestanas'], 'Embudo', [d_stat(l, v, s, pct, pace, tone=k) for l, v, s, pct, pace, k in d['banda']], right=btn(d['boton'], 'plus', 'pri'))
    flujo = (f'<section style="border: 1px solid {RULE}; border-radius: 14px; background: {CARD}; padding: 18px 20px;">'
             f'<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 10px;"><h2 style="font-size: 17px; font-weight: 700;">Lo que entra por mes</h2>'
             f'<span style="font-size: 13.5px; color: {MUTED};">Antes de impuestos</span></div>{grafica(d["grafica"])}</section>')
    C = d['columnas']
    cols = ''.join(
        f'<div style="min-width: 0; display: flex; flex-direction: column; gap: 8px; background: {CARD}; border: 1px solid {RULE}; border-radius: 12px; padding: 10px;">'
        f'<div style="padding: 2px 2px 6px; border-bottom: 1px solid {RULE};">'
        f'<span style="display: flex; justify-content: space-between; gap: 6px;"><b style="font-size: 14.5px;">{c["nombre"]}</b><span class="num" style="font-size: 13px; color: {MUTED}; font-weight: 650; white-space: nowrap;">{c["cuenta"]}</span></span>'
        f'<span class="num" style="display: block; font-size: 20px; font-weight: 700; margin-top: 2px;">{c["valor"]}</span>'
        f'<span style="display: block; font-size: 12.5px; color: {MUTED};">{c["sub"]}</span></div>'
        + (''.join(carta(x) for x in c['cartas']) if c['cartas'] else f'<p style="font-size: 13.5px; color: {MUTED}; padding: 4px 2px;">Nada aquí.</p>')
        + (ir(f'<a href="#" style="font-size: 14px; font-weight: 650; padding: 4px 2px;">Ver los {c["total"]}</a>', c['ir']) if c['total'] > len(c['cartas']) else '') + '</div>' for c in C)
    tablero = (f'<section style="margin-top: 28px;"><div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 8px;">'
               f'{segl(d["lados"], d["lados"][0] if d["lado"] == "hoy" else d["lados"][1])}</div>' + hint(d['nota'])
               + f'<div style="display: grid; grid-template-columns: repeat({len(C)}, minmax(0, 1fr)); gap: 10px; align-items: start;">{cols}</div></section>')
    return pg(d['titulo'], 'Prospectos', b, split(flujo, atino_card(d['atino'])) + tablero, d['buzon'], d['quien'])


def embudo_tel(d):
    # d: pestanas, banda [[label, value, what it means, bar, tone]], grafica, lado, lados, etapa (the column in view),
    # etapas [[name, how many, value]], columna (as on the computer), anterior and siguiente (names, or ''), buzon.
    band_ = p_band(p_title('Prospectos'), p_tabs(d['pestanas'], 'Embudo'),
                   p_stats(''.join(p_stat(l, v, s, pct, None, k, i == 0) for i, (l, v, s, pct, k) in enumerate(d['banda'])), False), pb=8)
    flujo = (f'<section style="margin: 16px 16px 0; border: 1px solid {RULE}; border-radius: 12px; background: {CARD}; padding: 14px;">'
             f'<h2 style="font-size: 16px; font-weight: 700; margin-bottom: 10px;">Lo que entra por mes</h2>{grafica(d["grafica"], True)}</section>')
    E = d['etapas']; c = d['columna']; i = d['etapa']
    pasos = ('<div aria-hidden="true" style="display: flex; gap: 3px; margin-top: 10px;">'
             + ''.join(f'<span style="flex: 1; height: 5px; border-radius: 3px; background: {INK if j == i else "#c9c2b2"};"></span>' for j, e in enumerate(E)) + '</div>')
    nav = (f'<div style="display: flex; align-items: center; gap: 8px; margin-top: 12px;">'
           f'<button type="button" aria-label="Etapa anterior" {"disabled " if not d["anterior"] else ""}style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; color: {INK if d["anterior"] else "#c9c2b2"}; display: grid; place-items: center; flex: none;">{ic("left", 20)}</button>'
           f'<div style="flex: 1; min-width: 0; text-align: center;"><p style="font-weight: 700; font-size: 15.5px;">{c["nombre"]}</p>'
           f'<p class="num" style="font-size: 13.5px; color: {MUTED};">{c["cuenta"]} · {c["valor"]}</p></div>'
           f'<button type="button" aria-label="Etapa siguiente" {"disabled " if not d["siguiente"] else ""}style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; color: {INK if d["siguiente"] else "#c9c2b2"}; display: grid; place-items: center; flex: none;">{ic("right", 20)}</button></div>')
    cartas = ''.join(f'<div style="margin-top: 8px;">{carta(x)}</div>' for x in c['cartas']) if c['cartas'] else _vacio('Nada en esta etapa.')
    sig = f'<div style="display: flex; justify-content: flex-end;">{p_link("Siguiente: " + d["siguiente"])}</div>' if d['siguiente'] else ''
    tab = (f'<section style="padding: 18px 16px 0;">{p_seg(d["lados"], d["lados"][0] if d["lado"] == "hoy" else d["lados"][1])}{pasos}{nav}'
           f'<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: 2px;">{c["sub"]}</p>{cartas}{sig}</section>')
    return 'Prospectos: el embudo', p_top(d['buzon']) + band_ + flujo + tab + p_foot('Prospectos')


# ---------------- Samples: the canvas frames ----------------
def _c(nombre, tipo, lugar, valor, quien, paso, tono='n'):
    return {'nombre': nombre, 'tipo': tipo, 'lugar': lugar, 'valor': valor, 'quien': quien, 'paso': paso, 'tono': tono, 'ir': ''}


GRAFICA = {'max': 352000, 'filas': [
    {'mes': 'Octubre', 'real': 327000, 'hoy': 0, 'nuevos': 0, 'total': 327000, 'ir': '', 'etiqueta': '$327,000', 'sub': 'Real', 'ahora': False},
    {'mes': 'Noviembre', 'real': 281000, 'hoy': 0, 'nuevos': 0, 'total': 281000, 'ir': '', 'etiqueta': '$281,000', 'sub': 'Real', 'ahora': False},
    {'mes': 'Diciembre', 'real': 234000, 'hoy': 106000, 'nuevos': 0, 'total': 340000, 'ir': '', 'etiqueta': '$340,000', 'sub': 'Real y lo que falta', 'ahora': True},
    {'mes': 'Enero', 'real': 0, 'hoy': 171000, 'nuevos': 64000, 'total': 235000, 'ir': '', 'etiqueta': '$235,000', 'sub': 'Estimado', 'ahora': False},
    {'mes': 'Febrero', 'real': 0, 'hoy': 158000, 'nuevos': 83000, 'total': 241000, 'ir': '', 'etiqueta': '$241,000', 'sub': 'Estimado', 'ahora': False},
    {'mes': 'Marzo', 'real': 0, 'hoy': 169000, 'nuevos': 92000, 'total': 261000, 'ir': '', 'etiqueta': '$261,000', 'sub': 'Estimado', 'ahora': False}]}
COLUMNAS = [
    {'nombre': 'Ya les tocaba', 'cuenta': '3 clientes', 'valor': '$41,300', 'sub': 'Ya pasó su fecha de pedido.', 'total': 3, 'ir': '',
     'cartas': [_c('Casa Olmo', 'Grande', 'pide cada 21 días', '$21,600', 'Carlos', 'Ya le tocaba · 5 días', 'r'), _c('Vinoteca Salto', 'Mediano', 'pide cada 30 días', '$12,400', 'José Luis', 'Ya le tocaba · 8 días', 'r'),
                _c('Café Arriero', 'Chico', 'pide cada 45 días', '$7,300', 'José Luis', 'Ya le tocaba · 12 días', 'r')]},
    {'nombre': 'Resto de diciembre', 'cuenta': '9 clientes', 'valor': '$64,700', 'sub': 'Hasta el 31 de diciembre.', 'total': 9, 'ir': '',
     'cartas': [_c('Grupo Pinar Polanco', 'Grande', 'pide cada 21 días', '$24,100', 'Carlos', 'Mié 23', 'a'), _c('Terraza Olivo', 'Mediano', 'pide cada 14 días', '$20,000', 'Carlos', 'Mié 23', 'a'),
                _c('Taberna El Sauce', 'Mediano', 'pide cada 35 días', '$10,000', 'José Luis', 'Lun 21', 'a')]},
    {'nombre': 'Enero', 'cuenta': '24 clientes', 'valor': '$171,000', 'sub': '27 pedidos esperados.', 'total': 27, 'ir': '',
     'cartas': [_c('Norvin', 'Grande', 'pide cada 30 días', '$36,000', 'Carlos', '14 ene'), _c('Hotel Piedra Viva', 'Mediano', 'pide cada 30 días', '$18,200', 'José Luis', '8 ene')]},
    {'nombre': 'Febrero', 'cuenta': '22 clientes', 'valor': '$158,000', 'sub': '25 pedidos esperados.', 'total': 25, 'ir': '', 'cartas': [_c('Casa Olmo', 'Grande', 'pide cada 21 días', '$21,600', 'Carlos', '2 feb')]},
    {'nombre': 'Marzo', 'cuenta': '23 clientes', 'valor': '$169,000', 'sub': '26 pedidos esperados.', 'total': 26, 'ir': '', 'cartas': []}]
EMBUDO_COMP = {
    'titulo': 'Prospectos', 'pestanas': ['Embudo', 'Zonas y prospectos', 'Distribuidores'], 'boton': 'Nuevo lead', 'buzon': 4, 'quien': 'Eric · Dirección',
    'banda': [['Estimado al 31 de marzo', '$855,000', 'Clientes de hoy $604,000 + clientes nuevos $251,000.', None, None, None],
              ['Diciembre: real contra estimado', '$234,000', 'De $340,000 que esperamos al 31: falta $106,000 de resurtidos.', 69, None, None],
              ['Ya les tocaba pedir', '$41,300', '3 clientes de hoy ya pasaron su fecha.', None, None, 'r'],
              ['Ganados en diciembre', '2', 'Primer pedido por $21,400.', None, None, 'g'],
              ['Sin siguiente paso', '14', 'Lugares nuevos sin fecha de próximo contacto.', None, None, 'r']],
    'grafica': GRAFICA,
    'atino': {'filas': [['17 nov al 14 dic', '$214,000', '$198,500', '+8%'], ['20 oct al 16 nov', '$231,000', '$246,200', '−6%'], ['22 sep al 19 oct', '$219,500', '$205,000', '+7%']],
              'nota': 'En promedio, lo que esperamos de los clientes de hoy en cuatro semanas se desvía 7% de lo que entra.'},
    'lado': 'hoy', 'lados': ['Clientes de hoy · $604,000', 'Clientes nuevos · $251,000'],
    'nota': 'Lo que cada cliente pide a su ritmo, cuándo le toca y cuánto. Un pedido que ya pasó su fecha va primero.', 'columnas': COLUMNAS,
}
EMBUDO_TEL = {
    'pestanas': ['Embudo', 'Zonas y prospectos', 'Distribuidores'], 'buzon': 1,
    'banda': [['Estimado al 31 de marzo', '$303,800', 'Tus clientes $214,000 + nuevos $89,800.', None, None], ['Diciembre: real contra estimado', '$112,300', 'De $152,200 que esperamos.', 74, None],
              ['Ya les tocaba pedir', '$19,700', '2 clientes.', None, 'r']],
    'grafica': {'max': 152200, 'filas': [
        {'mes': 'Oct', 'real': 131000, 'hoy': 0, 'nuevos': 0, 'total': 131000, 'ir': '', 'etiqueta': '$131k', 'sub': 'Real', 'ahora': False},
        {'mes': 'Nov', 'real': 118600, 'hoy': 0, 'nuevos': 0, 'total': 118600, 'ir': '', 'etiqueta': '$119k', 'sub': 'Real', 'ahora': False},
        {'mes': 'Dic', 'real': 112300, 'hoy': 35600, 'nuevos': 4300, 'total': 152200, 'ir': '', 'etiqueta': '$152k', 'sub': 'Real y lo que falta', 'ahora': True},
        {'mes': 'Ene', 'real': 0, 'hoy': 62400, 'nuevos': 23000, 'total': 85400, 'ir': '', 'etiqueta': '$85k', 'sub': 'Estimado', 'ahora': False},
        {'mes': 'Feb', 'real': 0, 'hoy': 55000, 'nuevos': 29500, 'total': 84500, 'ir': '', 'etiqueta': '$85k', 'sub': 'Estimado', 'ahora': False},
        {'mes': 'Mar', 'real': 0, 'hoy': 61000, 'nuevos': 33000, 'total': 94000, 'ir': '', 'etiqueta': '$94k', 'sub': 'Estimado', 'ahora': False}]},
    'lado': 'hoy', 'lados': ['Clientes de hoy', 'Clientes nuevos'], 'etapa': 0, 'etapas': [['Ya les tocaba', 2, '$19,700'], ['Resto de diciembre', 2, '$15,900'], ['Enero', 6, '$62,400']],
    'columna': {**COLUMNAS[0], 'cuenta': '2 clientes', 'valor': '$19,700', 'cartas': COLUMNAS[0]['cartas'][1:]}, 'anterior': '', 'siguiente': 'Resto de diciembre',
}


def i_d_embudo():
    return embudo_comp(EMBUDO_COMP)


def i_d_embudo_nuevos():
    return embudo_comp({**EMBUDO_COMP, 'lado': 'nuevos', 'nota': 'Lo que valdría cada lugar a tres meses, por lo que hemos cerrado antes en cada etapa.', 'columnas': [
        {'nombre': 'Leads sin avance', 'cuenta': '6 lugares', 'valor': '$2,100', 'sub': 'Valen $83,400 al año si todos compran.', 'total': 6, 'ir': '',
         'cartas': [_c('Grupo Montaña', 'Lead · chat', 'San Pedro', '$38,000', 'Sin dueño', 'Sin dueño · 4 días', 'r')]},
        {'nombre': 'Por contactar', 'cuenta': '11 lugares', 'valor': '$14,300', 'sub': 'Valen $380,000 al año si todos compran.', 'total': 11, 'ir': '',
         'cartas': [_c('Hacienda El Mirador', 'Hotel', 'San Miguel', '$43,100', 'José Luis', 'Vie 18 · muestras')]},
        {'nombre': 'En proceso', 'cuenta': '29 lugares', 'valor': '$215,900', 'sub': 'Valen $2,467,000 al año si todos compran.', 'total': 29, 'ir': '',
         'cartas': [_c('Vinpar', 'Distribuidor', 'Monterrey', '$341,200', 'Carlos', 'Cata vie 18'), _c('Bajío Norte', 'Distribuidor', 'Querétaro', '$341,200', 'José Luis', 'Sin siguiente paso', 'r')]},
        {'nombre': 'Catalogados sin pedido', 'cuenta': '5 lugares', 'valor': '$18,700', 'sub': 'Valen $213,000 al año si todos compran.', 'total': 5, 'ir': '', 'cartas': []},
        {'nombre': 'Primer pedido en diciembre', 'cuenta': '2 clientes nuevos', 'valor': '$21,400', 'sub': 'Ya compraron: sus resurtidos cuentan en Clientes de hoy.', 'total': 2, 'ir': '',
         'cartas': [_c('Casa Olmo', 'Cliente nuevo', '', '$12,600', 'Carlos', 'Pidió el 10 dic', 'g')]}]})


def i_p_embudo():
    return embudo_tel(EMBUDO_TEL)
