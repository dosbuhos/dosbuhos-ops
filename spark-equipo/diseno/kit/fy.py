# More screens that take their data (see fv.py for the rule): Prospectos. Fed its sample, each one is its frame of the
# canvas to the letter; fed what public/n/*.js makes of /api/data, it is the live screen.
from fl import *
from desk import band, split, table, tr, card, nm, lnk
from fd import pg, filt, hint, mut, nw, num, sbtn, kvd, acts
from r3 import head_card
from fs import card_vacia
from fd2 import zband, rank_table, zmoney, PAL, PHEAD
from fq import p_seg_dark, note_card, rows, money, PRT, ZT
from fp import meta
from fv import ir
from fx import _s, _stats
from phone import seg_btns, lab
import mx

_GUARDADO = (f'<div role="status" style="padding: 10px 14px; border-radius: 12px; background: {GRNT}; border: 1px solid {GRNL}; display: flex; gap: 10px; align-items: center;">'
             f'{ic("check", 20, GRN)}<p style="font-size: 14.5px; font-weight: 600;">')


def _aviso(F):
    # what was just saved on a card, and what the server said when it refused
    return ((_GUARDADO + F['guardado'] + '</p></div>' if F['guardado'] else '')
            + (f'<div role="alert" style="padding: 10px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL};"><p style="font-size: 14.5px;"><b>No se guardó.</b> {F["error"]}</p></div>' if F['error'] else ''))


def _acciones(secs, pri):
    # The actions of a card: the quiet ones share a row, the main one takes the width below. Either may be missing.
    if secs and pri: return acts([(t, i) for t, i in secs], (pri[0], pri[1]))
    if pri: return f'<div style="display: flex;">{btn(pri[0], pri[1], "pri", True)}</div>'
    if secs: return '<div style="display: flex; gap: 8px;">' + ''.join(btn(t, i, 'sec', True) for t, i in secs) + '</div>'
    return ''


# ---------------- Leads entrantes, computer ----------------
def _l(llego, nombre, pide, por, valor, dueno, sel=False, k=''):
    # a lead: when it came, who, what they ask, through what, what it is worth, whose it is [text, tone], whether it is the one in the card, its key
    return {'llego': llego, 'nombre': nombre, 'pide': pide, 'por': por, 'valor': valor, 'dueno': dueno, 'sel': sel, 'k': k}


LEADS_COMP = {
    'titulo': 'Leads entrantes, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': PRT, 'boton': 'Nuevo lead',
    'banda': [_s('Sin dueño', '3', 'La semana pasada: 1. El más viejo: 4 días.', tono='r'), _s('En proceso', '5', 'Con alguien del equipo, ya contactados.'),
              _s('Valor estimado abierto', '$83,400', 'De los 6 sin avance.'), _s('Primera respuesta', '1.8 días', 'Promedio de diciembre. Noviembre: 3.2.')],
    'filtros': [['Sin avance', 6, 'r'], ['En proceso', 5, 'a'], ['Cerrados', 12, 'g'], ['Todos', 23, 'n']], 'filtro': 'Sin avance',
    'pista': 'El más viejo primero. Los que tú o el equipo dan de alta entran en la misma lista.', 'vacio': '',
    'filas': [_l('hace 4 días', 'Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro, Monterrey.', 'Correo', '$38,000', ['Sin dueño', 'r'], True),
              _l('hace 2 días', 'Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', 'Chat', '$18,000', ['Sin dueño', 'r']),
              _l('ayer', 'Hotel Faro Azul', 'Distribución en Puerto Vallarta; preguntan por precio de mayoreo.', 'Correo', '$9,500', ['De Carlos', 'a']),
              _l('ayer', 'Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', 'Chat', '$4,200', ['Sin dueño', 'r']),
              _l('hoy', 'Restaurante Nogal', 'Lo trajo Eric: cenó ahí el sábado. El chef quiere probar el Chenin Blanc.', 'Eric', '$12,000', ['De José Luis', 'a']),
              _l('hoy', 'Andrea Solís', 'Reservar visita con cata para 6 personas el sábado.', 'Chat', '$1,700', ['De José Luis', 'a'])],
    # the card of the lead chosen (None for none): over its name, the name, under it, the quiet actions [label, icon] and the main one (or None), what they ask,
    # what to do ('' for nothing), two cells [what, value, under it, whether it is red], the links [label, where it leads] and the quiet one that lets it go ('' for none)
    'ficha': {'antes': 'Correo · llegó el sábado 12, 18:40', 'nombre': 'Grupo Montaña', 'sub': 'Rodrigo Treviño, director de compras · Monterrey', 'guardado': '', 'error': '',
              'acciones': [['Correo', 'mail'], ['Llamar', 'tel']], 'principal': ['Asignar a Carlos', 'users'],
              'pide': 'Lista de precios y condiciones para 4 restaurantes en San Pedro. Les interesan blancos para copeo y un tinto de guarda para la carta.',
              'hacer': 'Asignarlo a Carlos: entra en la iniciativa de Monterrey con Norvin. Mandar la lista de precios hoy y proponer la cata del 21 de enero.',
              'celdas': [['Valor estimado', '$38,000', 'primer pedido', False], ['Sin respuesta', '4 días', 'la meta es 1 día', True]],
              'enlaces': [['Ver la conversación', ''], ['Hacer tarea', ''], ['Pasarlo a cuenta', '']], 'descartar': 'No aplica'},
}


def lead_ficha_comp(F):
    celdas = ''.join(f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">{k}</p><p class="num" style="font-size: 19px; font-weight: 700;{" color: " + RED + ";" if rojo else ""}">{v}</p>'
                     f'<p style="font-size: 12.5px; color: {MUTED};">{s}</p></div>' for k, v, s, rojo in F['celdas'])
    P = [f'''<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{F["antes"]}</p>
<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">{F["nombre"]}</h2>
<p style="font-size: 14px; color: {MUTED};">{F["sub"]}</p></div>{icon_btn('x', 'Cerrar', color=INK)}</div>''']
    av = _aviso(F)
    if av: P.append(av)
    ac = _acciones(F['acciones'], F['principal'])
    if ac: P.append(ac)
    P.append(f'<div><p style="font-size: 13px; font-weight: 700; color: {MUTED};">Qué pide</p><p>{F["pide"]}</p></div>')
    if F['hacer']:
        P.append(f'<div style="padding: 12px 14px; border-radius: 12px; background: {ACCT};"><p style="font-size: 13px; font-weight: 700; color: {ACC};">Qué hacer</p>\n<p style="margin-top: 4px;">{F["hacer"]}</p></div>')
    if F['celdas']:
        P.append(f'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; padding-top: 12px;">\n' + '\n'.join(
            f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">{k}</p><p class="num" style="font-size: 19px; font-weight: 700;{" color: " + RED + ";" if rojo else ""}">{v}</p><p style="font-size: 12.5px; color: {MUTED};">{s}</p></div>'
            for k, v, s, rojo in F['celdas']) + '</div>')
    if F['enlaces'] or F['descartar']:
        P.append('<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">' + ''.join(ir(lnk(t), a) for t, a in F['enlaces'])
                 + (f'<a href="#" style="color: {MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">{F["descartar"]}</a>' if F['descartar'] else '') + '</div>')
    return card('\n'.join(P))


def leads_comp(d=LEADS_COMP):
    b = band('Prospectos', d['pestanas'], 'Leads entrantes', _stats(d['banda']), right=btn(d['boton'], 'plus') if d['boton'] else '')
    f = f'<div style="margin-bottom: 14px;">{status_tabs([(l, n, k) for l, n, k in d["filtros"]], d["filtro"])}</div>'
    al = ['left', 'left', 'left', 'right', 'left']
    filas = [tr([f'<span style="color: {MUTED}; white-space: nowrap;">{x["llego"]}</span>', nm(x['nombre'], x['pide']), x['por'], num(x['valor'], False), chip(x['dueno'][0], x['dueno'][1])], al, sel=x['sel'], key=x['k']) for x in d['filas']]
    left = f + hint(d['pista']) + (table(['Llegó', 'Quién y qué pide', 'Por', 'Valor', 'Dueño'], filas, al) if filas else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>')
    right = d['panel'] if d['panel'] else lead_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ningún lead elegido', 'Elige un lead de la lista para ver qué pide y a quién le toca.')
    return pg(d['titulo'], 'Prospectos', b, split(left, right), d['buzon'], d['quien'])


# ---------------- Leads entrantes, phone ----------------
_CH = {'n': MUTED, 'a': AMB, 'g': GRN, 'r': RED}
LEADS_TEL = {
    'titulo': 'Leads entrantes de Dirección en teléfono, etapa 0', 'buzon': 4, 'pestanas': PRT, 'pie': None,
    # label, value, what it means, tone or None
    'banda': [['Sin dueño', '3', 'La semana pasada: 1. El más viejo llegó hace 4 días.', 'r'], ['Valor estimado abierto', '$83,400', 'De los 6 sin avance.', None], ['Primera respuesta', '1.8 días', 'Promedio de diciembre. Noviembre: 3.2.', None]],
    'filtros': [['Sin avance', 6, 'r'], ['En proceso', 5, 'a'], ['Cerrados', 12, 'g'], ['Todos', 23, 'n']], 'filtro': 'Sin avance',
    'pista': 'El más viejo primero. Toca uno para asignarlo o contestarle.', 'vacio': '',
    # each lead: who, what they ask, through what and when with its worth, whose it is [text, tone], where a tap leads
    'filas': [['Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro, Monterrey.', 'Correo · hace 4 días · $38,000', ['Sin dueño', 'r'], ''],
              ['Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', 'Chat · hace 2 días · $18,000', ['Sin dueño', 'r'], ''],
              ['Hotel Faro Azul', 'Distribución en Puerto Vallarta; preguntan por precio de mayoreo.', 'Correo · ayer · $9,500', ['De Carlos', 'a'], ''],
              ['Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', 'Chat · ayer · $4,200', ['Sin dueño', 'r'], ''],
              ['Restaurante Nogal', 'Lo trajiste tú: el chef quiere probar el Chenin Blanc.', 'Eric · hoy · $12,000', ['De José Luis', 'a'], ''],
              ['Andrea Solís', 'Visita con cata para 6 personas el sábado.', 'Chat · hoy · $1,700', ['De José Luis', 'a'], '']],
}


def leads_tel(d=LEADS_TEL):
    band_ = p_band(p_title('Prospectos'), p_tabs(d['pestanas'], 'Leads entrantes'),
                   p_stats(''.join(p_stat(l, v, t, tone=k, first=i == 0) for i, (l, v, t, k) in enumerate(d['banda']))))
    chips = p_chips([(l, n, _CH[k]) for l, n, k in d['filtros']], d['filtro'])
    L = d['filas']
    lst = rows(*[ir(p_row(n, q, chip(own[0], own[1]), i < len(L) - 1, extra=meta(m)), a) for i, (n, q, m, own, a) in enumerate(L)]) if L else f'<p style="color: {MUTED}; padding: 18px 16px 0;">{d["vacio"]}</p>'
    body = p_top(d['buzon']) + band_ + chips + p_hint(d['pista']) + lst + p_foot(d['pie'])
    return d['titulo'], body


# the sheet of a lead: over its name, the name, under it, its tags [text, tone], the quiet actions and the main one, what they ask, what to do,
# two lines [what, value, under it, whether it is red], the links [label, where it leads] and the quiet one that lets it go
LEAD_FICHA_TEL = {
    'titulo': 'Ficha de un lead, etapa 0', 'antes': 'Correo · llegó el sábado 12, 18:40', 'nombre': 'Grupo Montaña', 'sub': 'Rodrigo Treviño, director de compras · Monterrey', 'guardado': '', 'error': '',
    'etiquetas': [['Sin dueño', 'r'], ['4 días sin respuesta', 'r']], 'acciones': [['Correo', 'mail'], ['Llamar', 'tel']], 'principal': ['Asignar a Carlos', 'users'],
    'pide': 'Lista de precios y condiciones para 4 restaurantes en San Pedro. Les interesan blancos para copeo y un tinto de guarda para la carta.',
    'hacer': 'Asignarlo a Carlos: entra en la iniciativa de Monterrey con Norvin. Mandar la lista de precios hoy y proponer la cata del 21 de enero.',
    'celdas': [['Valor estimado', '$38,000', 'primer pedido', False], ['Sin respuesta', '4 días', 'la meta es 1 día', True]],
    'enlaces': [['Asignar a otra persona', ''], ['Ver la conversación', ''], ['Hacer tarea', ''], ['Pasarlo a cuenta', '']], 'descartar': 'No aplica para ventas',
}


def lead_ficha_tel(d=LEAD_FICHA_TEL):
    S = d['acciones']; pri = d['principal']
    two = ((f'<div style="display: grid; grid-template-columns: {" ".join(["1fr"] * len(S))}; gap: 8px;">{"".join(btn(t, i, "sec", True) for t, i in S)}</div>' if S else '')
           + (f'<div style="display: flex;{" margin-top: 8px;" if S else ""}">{btn(pri[0], pri[1], "pri", True, 48)}</div>' if pri else ''))
    links = ''.join(ir(f'<a href="#" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; border-bottom: 1px solid {RULE}; color: {INK}; '
                       f'font-weight: 650; text-decoration: none;">{t}{ic("right", 18, CHEV)}</a>', a) for t, a in d['enlaces'])
    av = _aviso(d)
    inner = (sheet_head(d['antes'], d['nombre'], d['sub'])
             + (f'<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">{"".join(chip(t, k) for t, k in d["etiquetas"])}</div>' if d['etiquetas'] else '')
             + (f'<div style="padding: 12px 16px 0;">{av}</div>' if av else '')
             + (f'<div style="padding: 14px 16px 0;">{two}</div>' if two else '')
             + f'<div style="padding: 16px 16px 0;"><p style="font-size: 13px; font-weight: 700; color: {MUTED};">Qué pide</p>'
               f'<p style="margin-top: 2px;">{d["pide"]}</p></div>'
             + (f'<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: {ACCT};"><p style="font-size: 13px; font-weight: 700; color: {ACC};">Qué hacer</p>'
                f'<p style="margin-top: 4px;">{d["hacer"]}</p></div>' if d['hacer'] else '')
             + (f'<div style="padding: 10px 16px 0;">{"".join(p_kv(k, v, s, sub_color=RED) if rojo else p_kv(k, v, s) for k, v, s, rojo in d["celdas"])}</div>' if d['celdas'] else '')
             + (f'<div style="padding: 0 16px;">{links}</div>' if links else '')
             + (f'<div style="margin-top: auto; padding: 8px 16px 18px;"><a href="#" style="display: inline-flex; align-items: center; min-height: 44px; color: {MUTED}; font-weight: 650;">{d["descartar"]}</a></div>' if d['descartar'] else ''))
    return d['titulo'], p_sheet(d['nombre'], inner)


# ---------------- A prospect: its row in a table and its card (the list of prospects and Distribuidores share them) ----------------
def _p(nombre, sub, zona, estado, k, ult, frio, paso, quien, valor, sel=False, clave=''):
    # a prospect: its name, what it is, its zone, how far it has got [text, tone k], the last contact and whether it has gone cold ('' | 'a' | 'r'), the next step, who carries it, what it is worth a year
    return {'nombre': nombre, 'sub': sub, 'zona': zona, 'estado': estado, 'k': k, 'ult': ult, 'frio': frio, 'paso': paso, 'quien': quien, 'valor': valor, 'sel': sel, 'clave': clave}


def _prow(x):
    u = (chip(x['ult'], 'r' if x['frio'] == 'r' else 'a') if x['frio'] else mut(nw(x['ult'])))
    return tr([nm(x['nombre'], x['sub']), x['zona'], chip(x['estado'], x['k']), u, num(x['valor']), x['paso'], nw(x['quien'])], PAL, sel=x['sel'], key=x['clave'])


def _ficha_p(antes, nombre, sub, estado, contacto, linea, paso, historia, enlaces, valor):
    # the card of a prospect: over its name, the name, under it, its state, the contact, the line it would carry, the next step [text, tag, tone] (or None),
    # what happened [in bold, the rest], the links [label, where it leads] and what it is worth [amount, where the figure comes from, the button ('' for none)] (or None)
    return {'antes': antes, 'nombre': nombre, 'sub': sub, 'estado': estado, 'estados': ['Por contactar', 'En proceso', 'Catalogado', 'Rechazado'], 'datos': [['Contacto', contacto], ['Línea', linea]], 'paso': paso,
            'historia': historia, 'sinHistoria': '', 'enlaces': enlaces, 'valor': valor, 'acciones': [['WhatsApp', 'wa'], ['Llamar', 'tel']], 'principal': ['Registrar contacto', 'plus'], 'guardado': '', 'error': ''}


def prospecto_ficha_comp(F):
    P = [head_card(F['antes'], F['nombre'], F['sub'])]
    av = _aviso(F)
    if av: P.append(av)
    ac = _acciones(F['acciones'], F['principal'])
    if ac: P.append(ac)
    S = F['paso']
    if S:
        P.append(f'<div style="padding: 12px 14px; border-radius: 12px; background: {AMBT}; border: 1px solid {AMBL};"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;">'
                 f'<span style="font-size: 13px; font-weight: 700; color: {AMB};">Siguiente paso</span>{chip(S[1], S[2]) if S[1] else ""}</div>\n<p style="margin-top: 6px; font-weight: 600;">{S[0]}</p></div>')
    V = F['valor']
    if V:
        P.append(f'<div style="border: 1px solid {RULE}; border-radius: 12px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">\n'
                 f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">{V[0]} <span style="font-size: 13.5px; font-weight: 400; color: {MUTED};">al año</span></p>\n'
                 f'<p style="font-size: 13px; color: {MUTED};">{V[1]}</p></div>{sbtn(V[2]) if V[2] else ""}</div>')
    if F['datos']: P.append('<div>' + ''.join(kvd(k, v, 86) for k, v in F['datos']) + '</div>')
    if F['estados']:
        P.append(f'<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Estado</p><div style="display: flex; gap: 6px; flex-wrap: wrap;">{"".join(sbtn(s_, s_ == F["estado"]) for s_ in F["estados"])}</div></div>')
    H = F['historia']
    hist = (f'<div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Qué pasó</p>'
            + (''.join(f'<p style="font-size: 14.5px; margin-top: {4 if i == 0 else 6}px;"><b>{b_}</b> {t}</p>' for i, (b_, t) in enumerate(H)) if H else f'<p style="font-size: 14.5px; margin-top: 4px; color: {MUTED};">{F["sinHistoria"]}</p>') + '</div>') if H or F['sinHistoria'] else ''
    enl = ('<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">' + ''.join(ir(lnk(t), a) for t, a in F['enlaces']) + '</div>') if F['enlaces'] else ''
    if hist or enl: P.append(hist + enl)
    if F.get('hilo'):      # live: notes on the account (fl.notas_bloque), under its actions
        Q = [P[0], P[1], notas_bloque(F['hilo'])]
        for i, x in enumerate(P):
            if i >= 2:
                Q.append(x)
        P = Q
    return card('\n'.join(P))


# ---------------- Zonas y prospectos: the list of prospects, computer ----------------
PROSPECTOS_COMP = {
    'titulo': 'Zonas y prospectos, la lista de prospectos, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'vistas': ['Zonas', 'Prospectos · 83', 'Estados Unidos'], 'vista': 'Prospectos · 83',
    'banda': [_s('En proceso', '$2,140,000', 'Valor al año de los 20 prospectos en proceso, si todos compraran.'), _s('Lo probable', '$749,000', 'De los que ya se decidieron, 35% compró: 9 de 26.', tono='g'),
              _s('Ya compran', '9', '$316,200 vendidos en 2026 a prospectos de este año.'), _s('Prospectos trabajados', '46 <span style="font-size: 17px; color: #c9c4b7;">de 83</span>', 'Por contactar: 37.', 55)],
    # the zones of the small map: each one's presence (g strong, a weak, r none), and the one lit (None for none)
    'mapa': {'centro': 'a', 'noroeste': 'r', 'occidente': 'r', 'bajio': 'g', 'caribe': 'a', 'noreste': 'a', 'golfo': 'r', 'pacsur': 'r', 'cabos': 'g'}, 'zona': None,
    'filtros': [['Por contactar', 37, 'n'], ['En proceso', 20, 'a'], ['Ya compran', 9, 'g'], ['Rechazados', 17, 'n']], 'filtro': 'En proceso',
    # the two lists to choose from: [label, the choice in view, the choices] (the canvas draws them closed; the app, as lists that open)
    'elige': [['Tipo', 'Todos', []], ['Zona', 'Todas', []]],
    'pista': 'El contacto más reciente primero. El valor lo estima Spark por tipo de cuenta y quien lo lleva puede ajustarlo.', 'resto': 'Ver los 20', 'vacio': '', 'titulos': ['Prospecto'] + PHEAD,
    'filas': [_p('Restaurante Ébano', 'Restaurante · San Pedro, Monterrey', 'Noreste', 'En proceso', 'a', 'Ayer', '', 'Mandar carta sugerida y precios.', 'Carlos', '$60,000', True),
              _p('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 4 días', '', 'Llevar muestras para su equipo.', 'José Luis', '$180,000'),
              _p('Hotel Casa Alameda', 'Hotel boutique · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 6 días', '', 'Cata con el gerente de alimentos.', 'José Luis', '$90,000'),
              _p('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'Occidente', 'En proceso', 'a', 'Hace 12 días', '', 'Cita en Guadalajara en enero.', 'José Luis', '$240,000'),
              _p('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Caribe y Península', 'En proceso', 'a', 'Hace 21 días', '', 'Volver a llamar.', 'Carlos', '$200,000'),
              _p('La Vinatería de Coyoacán', 'Tienda · CDMX', 'CDMX y Centro', 'En proceso', 'a', '44 días', 'a', 'Dejar muestras de Rosado.', 'Daniel', '$35,000'),
              _p('Cava del Golfo', 'Distribuidor · Veracruz', 'Golfo', 'En proceso', 'a', '111 días', 'r', 'Mandar la lista de precios.', 'Carlos', '$150,000'),
              _p('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Occidente', 'En proceso', 'a', '144 días', 'r', 'Reintentar por WhatsApp.', 'Carlos', '$160,000')],
    'ficha': _ficha_p('Carlos · Noreste · restaurante', 'Restaurante Ébano', 'San Pedro Garza García, Monterrey', 'En proceso', 'Sergio Leal, sommelier<br>81 5555 0109<br>sergio@ebano.example',
                      'Clásicos por copa; Tempranillo Gran Reserva en carta', ['Mandar carta sugerida y lista de precios.', 'Para el vie 18', 'n'],
                      [['Ayer, visita (Carlos):', 'probaron Chenin Blanc y Tempranillo. Quieren el blanco por copa.'], ['3 dic, llamada (Carlos):', 'primer contacto, por recomendación de Norvin.']],
                      [['Pasarlo a cuenta', ''], ['Hacerle tarea a Carlos', ''], ['Ver la zona', '']], ['$60,000', 'Lo estimó Spark: restaurante en plaza nueva.', 'Ajustar']),
}


def mini_mx(w, zonas, sel=None, dark=True):
    # Small Mexico (fd2.mini_mx with the zones given): strong zones filled, weak ones lighter, no presence left as an outline.
    k = w / ((-86.5 - mx.LON0) * mx.KX); h = round((mx.LAT1 - 14.3) * k)
    if dark:
        col = {'g': '#9fd0a8', 'a': '#e8c37a', 'r': '#55544f'}; edge = BAND; hi = BANDTXT; base = '#55544f'
    else:
        col = {'g': '#a9cfa5', 'a': '#ecd69a', 'r': '#e6e0d2'}; edge = CARD; hi = INK; base = '#e6e0d2'
    fills = {z: col[v] for z, v in zonas.items()}
    out = mx.paths(k, fills, edge, .6, default=base)
    if dark:
        out += mx.paths(k, {z: 'none' for z in zonas}, '#aaa59a', .5, only={z for z, v in zonas.items() if v == 'r'}, default='none')
    if sel:
        if not dark:
            out = mx.paths(k, {sel: col[zonas[sel]]}, edge, .6, default=base)
        out += mx.paths(k, {sel: 'none'}, hi, 1.6, only={sel}, default='none')
    return (f'<svg viewBox="-4 -4 {w + 8} {h + 8}" width="{w}" height="{h}" style="display: block; max-width: 100%; height: auto;" role="img" '
            f'aria-label="México por zona: dónde hay presencia">{out}</svg>')


def _zband(d, mapa=None):
    # The band of Zonas y prospectos (fd2.zband with what it shows given): the three views, the numbers and the small map.
    toggle = ('<div role="group" aria-label="Vista" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">'
              + ''.join(f'<button type="button" {"aria-pressed=\"true\" " if t == d["vista"] else ""}style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; '
                        f'background: {BANDTXT if t == d["vista"] else "transparent"}; color: {INK if t == d["vista"] else BANDTXT}; font-weight: 650;">{t}</button>' for t in d['vistas']) + '</div>')
    key = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c}; border: 1px solid {bd};"></span>{t}</span>'
                  for t, c, bd in [('Fuerte', '#9fd0a8', '#9fd0a8'), ('Débil', '#e8c37a', '#e8c37a'), ('Sin presencia', 'transparent', '#aaa59a')])
    mapa = mapa or (f'<a href="#" aria-label="Ver el mapa" style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px; text-decoration: none; color: {BANDMUTED};">{mini_mx(232, d["mapa"], d["zona"])}'
                    f'<span style="display: flex; gap: 12px; font-size: 12.5px;">{key}</span></a>')
    st = ''.join(f'<div style="flex: 1 1 190px; min-width: 0;">{x}</div>' for x in _stats(d['banda']))
    return (f'<section style="background: {BAND}; color: {BANDTXT};"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 22px; display: flex; flex-direction: column; gap: 16px;">'
            f'<div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px;"><div>{serif_h1("Prospectos", 40)}</div>{toggle}</div>'
            f'{tabs(PRT, "Zonas y prospectos", dark=True)}'
            f'<div style="display: flex; flex-wrap: wrap; gap: 20px 36px; border-top: 1px solid {BR}; padding-top: 16px; align-items: flex-start;">{st}<div style="flex: 0 0 auto;">{mapa}</div></div></div></section>')


def _elige(label, value, ops):
    # One list to choose from. With its choices it is a list that opens (the app); without, the canvas's closed picture of one.
    # The open list takes the width of what is chosen (field-sizing), as the picture does, so the two lists stay beside the tabs.
    if ops:
        return (f'<label style="min-height: 44px; padding: 0 4px 0 12px; border-radius: 10px; border: 1px solid {FIELD}; color: {INK}; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">'
                f'<span style="color: {MUTED};">{label}</span><select aria-label="{label}" style="min-height: 42px; border: 0; background: transparent; color: {INK}; font: inherit; font-weight: 650; padding-right: 4px; field-sizing: content;">'
                + ''.join(f'<option{" selected" if o == value else ""}>{o}</option>' for o in ops) + '</select></label>')
    return (f'<button type="button" aria-haspopup="listbox" style="min-height: 44px; padding: 0 10px 0 12px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; color: {INK}; '
            f'font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;"><span style="color: {MUTED};">{label}</span><b style="font-weight: 650;">{value}</b>{ic("down", 16, MUTED)}</button>')


def prospectos_comp(d=PROSPECTOS_COMP):
    f = (f'<div style="display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; margin-bottom: 12px;">'
         + status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro'])
         + f'<div style="display: flex; gap: 8px;">{"".join(_elige(l, v, o) for l, v, o in d["elige"])}</div></div>')
    filas = [_prow(x) for x in d['filas']]
    left = (f + hint(d['pista']) + (table(d['titulos'], filas, PAL) if filas else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>') + (lnk(d['resto']) if d['resto'] else ''))
    right = d['panel'] if d['panel'] else prospecto_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ningún prospecto elegido', 'Elige un prospecto de la lista para ver en qué va y qué sigue.')
    return pg(d['titulo'], 'Prospectos', _zband(d), split(left, right), d['buzon'], d['quien'])


# ---------------- Distribuidores, computer ----------------
DISTRIB_COMP = {
    'titulo': 'Distribuidores, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': PRT, 'boton': 'Nuevo distribuidor',
    'banda': [_s('En proceso', '16', '13 fríos: sin contacto en más de 30 días. Los 16 valen $1,910,000 al año.', tono='a'), _s('Catalogados', '1 <span style="font-size: 17px; color: #c9c4b7;">de 3</span>', 'Distribuidora Peninsular. Meta: 3 con pedido al 31 de enero.', 33),
              _s('Por contactar', '9', 'Identificados, sin primer contacto.'), _s('Rechazados', '17', '3 por decisión nuestra.')],
    'filtros': [['Por contactar', 9, 'n'], ['En proceso', 16, 'a'], ['Catalogados', 1, 'g'], ['Rechazados', 17, 'n']], 'filtro': 'En proceso',
    # the cold ones: how many, and whether only they are in view (None: no such button)
    'frios': [13, False], 'pista': 'El que lleva más tiempo sin contacto primero. <a href="#">De dónde sale esta lista</a>', 'resto': 'Ver los 16', 'vacio': '', 'titulos': ['Distribuidor'] + PHEAD,
    'filas': [_p('Vinos del Pacífico', 'Distribuidor · Mazatlán', 'Noroeste', 'En proceso', 'a', '272 días', 'r', 'Buscar cita presencial.', 'Carlos', '$220,000', True),
              _p('Autoservicio Sierra', 'Cadena de autoservicio · Chihuahua', 'Noroeste', 'En proceso', 'a', '244 días', 'r', 'Investigar más sobre el cliente.', 'Carlos', '$300,000'),
              _p('Selecta Puebla', 'Distribuidor con tienda · Puebla', 'CDMX y Centro', 'En proceso', 'a', '232 días', 'r', 'Buscar cita presencial.', 'Carlos', '$140,000'),
              _p('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Occidente', 'En proceso', 'a', '144 días', 'r', 'Reintentar por WhatsApp.', 'Carlos', '$160,000'),
              _p('Cava del Golfo', 'Distribuidor · Veracruz', 'Golfo', 'En proceso', 'a', '111 días', 'r', 'Mandar la lista de precios.', 'Carlos', '$150,000'),
              _p('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Caribe y Península', 'En proceso', 'a', 'Hace 21 días', '', 'Volver a llamar.', 'Carlos', '$200,000'),
              _p('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'Occidente', 'En proceso', 'a', 'Hace 12 días', '', 'Cita en Guadalajara en enero.', 'José Luis', '$240,000'),
              _p('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 4 días', '', 'Llevar muestras para su equipo.', 'José Luis', '$180,000')],
    'ficha': _ficha_p('Carlos · Noroeste · distribuidor', 'Vinos del Pacífico', 'Mazatlán, Sinaloa. Sin compra en 2026.', 'En proceso', 'Guillermo Vera, compras<br>669 555 0110<br>guillermo@vinospacifico.example',
                      'Clásicos: Chenin Blanc, Rosado y Tinto Joven', ['Buscar cita presencial.', 'Frío · 272 días', 'r'],
                      [['19 mar, correo (Carlos):', 'en depuración de catálogo; esperan el visto bueno de compras para catalogar.'], ['2 mar, visita (Carlos):', 'presentó la propuesta y dejó muestras de los Clásicos.']],
                      [['Hacerle tarea a Carlos', ''], ['Ver la zona Noroeste', '']], ['$220,000', 'Lo estimó Spark: distribuidor regional.', 'Ajustar']),
}


def distrib_comp(d=DISTRIB_COMP):
    b = band('Prospectos', d['pestanas'], 'Distribuidores', _stats(d['banda']), right=btn(d['boton'], 'plus') if d['boton'] else '')
    FR = d['frios']
    solo = (f'<button type="button" aria-pressed="{"true" if FR[1] else "false"}" style="min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid {AMBL}; background: {AMBT}; color: {AMB}; '
            f'font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 7px;{" box-shadow: inset 0 0 0 1.5px " + AMB + ";" if FR[1] else ""}">Solo fríos <span class="num" style="font-weight: 700;">{FR[0]}</span></button>') if FR else ''
    f = filt(status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro']), solo)
    filas = [_prow(x) for x in d['filas']]
    left = (f + hint(d['pista']) + (table(d['titulos'], filas, PAL) if filas else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>') + (lnk(d['resto']) if d['resto'] else ''))
    right = d['panel'] if d['panel'] else prospecto_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ningún distribuidor elegido', 'Elige un distribuidor de la lista para ver en qué va y qué sigue.')
    return pg(d['titulo'], 'Prospectos', b, split(left, right), d['buzon'], d['quien'])


# ---------------- Distribuidores, phone (a rep sees the ones he carries) ----------------
DISTRIB_TEL = {
    'titulo': 'Distribuidores del vendedor, etapa 0', 'buzon': 1, 'pestanas': PRT, 'pie': None,
    'banda': [['Los que llevas, en proceso', '2', 'Valen $420,000 al año si compran.', 'a'], ['Catalogados', '0', 'Meta del equipo: 3 con pedido al 31 de enero. Va 1.', None],
              ['Distribuidor en Querétaro', 'En proceso', 'Meta al 31 de marzo. Tu candidato: Bodega Querétaro Gourmet.', None]],
    'filtros': [['Por contactar', 1, 'n'], ['En proceso', 2, 'a'], ['Catalogados', 0, 'g'], ['Rechazados', 1, 'n']], 'filtro': 'En proceso',
    'pista': 'Solo los distribuidores que llevas tú. El que lleva más tiempo sin contacto primero.', 'vacio': '', 'resto': '',
    # each one: its name, the next step, what it is with where and when, what it is worth, where a tap leads
    'filas': [['Selecta Occidente', 'Cita en Guadalajara en enero.', 'Vinaterías · Guadalajara · hace 12 días', '$240,000', ''], ['Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor · Querétaro · hace 4 días', '$180,000', '']],
}


def _lista_p(L, vacio):
    return rows(*[ir(p_row(n, paso, money(v), i < len(L) - 1, extra=meta(m)), a) for i, (n, paso, m, v, a) in enumerate(L)]) if L else f'<p style="color: {MUTED}; padding: 18px 16px 0;">{vacio}</p>'


def distrib_tel(d=DISTRIB_TEL):
    band_ = p_band(p_title('Prospectos'), p_tabs(d['pestanas'], 'Distribuidores'), p_stats(''.join(p_stat(l, v, t, tone=k, first=i == 0) for i, (l, v, t, k) in enumerate(d['banda']))))
    chips = p_chips([(l, n, _CH[k]) for l, n, k in d['filtros']], d['filtro'])
    body = (p_top(d['buzon']) + band_ + chips + p_hint(d['pista']) + _lista_p(d['filas'], d['vacio']) + (f'<div style="padding: 0 16px;">{p_link(d["resto"])}</div>' if d['resto'] else '') + p_foot(d['pie']))
    return d['titulo'], body


# ---------------- The sheet of a prospect, phone ----------------
PROSPECTO_FICHA_TEL = {
    'titulo': 'Ficha de un prospecto, etapa 0', 'antes': 'Distribuidor con tienda · Bajío', 'nombre': 'Bodega Querétaro Gourmet', 'sub': 'Querétaro, Qro. · Laura Mendiola, compras', 'guardado': '', 'error': '',
    'etiquetas': [['En proceso', 'a'], ['Distribuidor', 'n']], 'acciones': [['WhatsApp', 'wa'], ['Llamar', 'tel']], 'principal': ['Registrar contacto', 'plus'],
    'paso': ['Llevar muestras para su equipo.', 'Para el vie 18', 'n'], 'valor': ['$180,000', 'Lo ajustaste tú el 12 de diciembre. Spark estimaba $150,000.', 'Ajustar'],
    'datos': [['Teléfono', '442 555 0121'], ['Correo', 'laura@bqgourmet.example'], ['Línea', 'Clásicos y Tempranillo Gran Reserva']], 'estado': 'En proceso', 'estados': ['Por contactar', 'En proceso', 'Catalogado', 'Rechazado'],
    'historia': [['12 dic, visita (José Luis):', 'les gustó el Chenin Blanc. Piden muestras para que su equipo de piso las pruebe.'], ['28 nov, llamada (José Luis):', 'primer contacto. Venden a 30 restaurantes de Querétaro.']], 'sinHistoria': '',
    'enlaces': [['Pasarlo a cuenta', ''], ['Ver la zona', '']],
}


def prospecto_ficha_tel(d=PROSPECTO_FICHA_TEL):
    S = d['acciones']; pri = d['principal']
    two = ((f'<div style="display: grid; grid-template-columns: {" ".join(["1fr"] * len(S))}; gap: 8px;">{"".join(btn(t, i, "sec", True) for t, i in S)}</div>' if S else '')
           + (f'<div style="display: flex;{" margin-top: 8px;" if S else ""}">{btn(pri[0], pri[1], "pri", True, 48)}</div>' if pri else ''))
    P = d['paso']; V = d['valor']; DT = d['datos']; H = d['historia']; av = _aviso(d)
    inner = (sheet_head(d['antes'], d['nombre'], d['sub'])
             + (f'<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">{"".join(chip(t, k) for t, k in d["etiquetas"])}</div>' if d['etiquetas'] else '')
             + (f'<div style="padding: 12px 16px 0;">{av}</div>' if av else '')
             + (f'<div style="padding: 14px 16px 0;">{two}</div>' if two else '')
             + (f'<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: {AMBT}; border: 1px solid {AMBL};">'
                f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {AMB};">Siguiente paso</span>{chip(P[1], P[2]) if P[1] else ""}</div>'
                f'<p style="margin-top: 6px; font-weight: 600;">{P[0]}</p></div>' if P else '')
             + (f'<div style="margin: 12px 16px 0; border: 1px solid {RULE}; border-radius: 12px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">'
                f'<div><p style="font-size: 13px; color: {MUTED}; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">{V[0]} <span style="font-size: 13.5px; font-weight: 400; color: {MUTED};">al año</span></p>'
                f'<p style="font-size: 13px; color: {MUTED};">{V[1]}</p></div>{btn(V[2], None, "sec") if V[2] else ""}</div>' if V else '')
             + (f'<div style="padding: 8px 16px 0;">{"".join(p_kv(k, v, line=i < len(DT) - 1) if i == len(DT) - 1 else p_kv(k, v) for i, (k, v) in enumerate(DT))}</div>' if DT else '')
             + (f'<div style="padding: 12px 16px 0;">{lab("Estado")}{seg_btns(d["estados"], d["estado"])}</div>' if d['estados'] else '')
             + (notas_bloque(d['hilo']) if d.get('hilo') else '')
             + ((f'<div style="padding: 16px 16px 0;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Qué pasó</p>'
                 + (''.join(f'<p style="font-size: 14.5px; margin-top: {4 if i == 0 else 6}px;"><b>{b_}</b> {t}</p>' for i, (b_, t) in enumerate(H)) if H else f'<p style="font-size: 14.5px; margin-top: 4px; color: {MUTED};">{d["sinHistoria"]}</p>') + '</div>') if H or d['sinHistoria'] else '')
             + (f'<div style="margin-top: auto; padding: 10px 16px 18px; display: flex; gap: 4px 18px; flex-wrap: wrap;">{"".join(ir(p_link(t), a) for t, a in d["enlaces"])}</div>' if d['enlaces'] else ''))
    return d['titulo'], p_sheet(d['nombre'], inner, 40)


# ---------------- Zonas y prospectos: the zones, computer ----------------
ZLBL = {'g': 'Zona fuerte', 'a': 'Presencia débil', 'r': 'Sin presencia'}


def _z(k, nombre, dist, estado, peso, vendido, potencial, activos, trabajados, ultimo, sel=False):
    # a zone: its key, its name, its distributors, its presence (g, a, r), its share of the market, sold this year and what it could buy (numbers),
    # active clients, prospects worked, the last contact with a prospect, whether it is the one in the card
    return {'k': k, 'nombre': nombre, 'dist': dist, 'estado': estado, 'peso': peso, 'vendido': vendido, 'potencial': potencial, 'activos': activos, 'trabajados': trabajados, 'ultimo': ultimo, 'sel': sel}


_ZN = [_z('centro', 'CDMX y Centro', 'Ópalo Distribución · Selecta Puebla (sin compra en 2026)', 'a', '26.1%', 1059900, 3500000, '26', '9 de 19', '4 dic'),
       _z('noroeste', 'Noroeste', 'Vinos del Pacífico y Autoservicio Sierra, sin compra', 'r', '14.5%', 0, 795100, '0', '6 de 9', '20 oct'),
       _z('occidente', 'Occidente', 'Selecta Occidente y Costa Vinos, en proceso', 'r', '13.1%', 0, 721200, '0', '7 de 11', '4 dic'),
       _z('bajio', 'Bajío', 'Venta directa · Bodega Querétaro Gourmet, en proceso', 'g', '9.7%', 1284600, 1980000, '22', '11 de 14', '12 dic'),
       _z('noreste', 'Noreste', 'Norvin (compra poco)', 'a', '12.3%', 58400, 673200, '1', '6 de 10', '15 dic', True),
       _z('caribe', 'Caribe y Península', 'Distribuidora Peninsular, primer pedido en noviembre · Abastos del Caribe, en proceso', 'a', '7.2%', 286000, 980000, '4', '3 de 6', '28 nov'),
       _z('golfo', 'Golfo', 'Cava del Golfo, en proceso', 'r', '6.9%', 0, 380900, '0', '2 de 8', '27 ago'),
       _z('pacsur', 'Pacífico Sur', 'Sin distribuidor', 'r', '6.3%', 0, 346500, '0', '0 de 4', 'Nunca'),
       _z('cabos', 'Los Cabos y Baja Sur', 'Cava Los Cabos', 'g', '3.9%', 312000, 420000, '5', '2 de 2', '2 dic')]
_MAPA = {'centro': 'a', 'noroeste': 'r', 'occidente': 'r', 'bajio': 'g', 'caribe': 'a', 'noreste': 'a', 'golfo': 'r', 'pacsur': 'r', 'cabos': 'g'}
ZONAS_COMP = {
    'vivo': False, 'titulo': 'Zonas y prospectos, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'vistas': ['Zonas', 'Prospectos · 83', 'Estados Unidos'], 'vista': 'Zonas',
    'banda': [_s('Vendido 2026 por el equipo', '$3,000,900', 'En 5 de 9 zonas. La casa vende aparte $412,000.'), _s('Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.', tono='a'),
              _s('Zonas sin presencia', '4', 'Noroeste, Occidente, Golfo y Pacífico Sur: 41% del mercado.', tono='r'),
              _s('Prospectos trabajados', '46 <span style="font-size: 17px; color: #c9c4b7;">de 83</span>', 'Ya compran 9. Por contactar: 37.', 55)],
    'mapa': _MAPA, 'zona': 'noreste', 'pista': 'La zona con más venta por ganar primero. Una fila abre la zona con su territorio y sus prospectos.',
    'filas': _ZN,
    # the line under the table about what is sold outside Mexico [what, how much] (None for none), and the small print
    'fuera': ['<b>Fuera de México:</b> Lone Star Vinos, importador en Texas. Cuenta de la casa.', '$148,000 en 2026'],
    'pie': 'El peso de cada zona es una estimación: 65% economía (PIB estatal, INEGI) y 35% turismo (cuartos de hotel, DataTur). Vendido: lo facturado en Zoho a clientes de José Luis y Carlos.',
    # the card of the zone chosen (None for none): over its name, the name, its states, its key on the map, its tags, what it sold, of what, the bar, the facts [what, value],
    # and its prospects: how many are worked, the first ones [name, what is known, state, tone, where it leads] and the links [label, where it leads]
    'ficha': {'antes': 'Zona · la lleva Carlos', 'nombre': 'Noreste', 'sub': 'Nuevo León, Coahuila y Tamaulipas', 'zona': 'noreste', 'etiquetas': [['Presencia débil', 'a'], ['12.3% del mercado', 'n']],
              'vendido': '$58,400', 'de': '9% de $673,200 de potencial', 'pct': 9,
              'datos': [['Brecha', '<b>$614,800</b> al año'], ['Distribuidores', 'Norvin, Monterrey. Compra poco: 2 pedidos en 2026.'], ['En marcha', 'Cata con Norvin para 8 grupos de San Pedro, el 21 de enero.']],
              'prospectos': {'cuenta': '6 de 10 trabajados', 'vacio': '',
                             'filas': [['Grupo Montaña', 'Grupo de 4 restaurantes · lead del 12 dic, sin dueño', 'Lead nuevo', 'r', ''], ['Restaurante Ébano', 'Carlos · último contacto ayer', 'En proceso', 'a', ''],
                                       ['Hotel Valle Oriente', 'Sin primer contacto', 'Por contactar', 'n', '']],
                             'enlaces': [['Ver los 10', ''], ['Prospecto nuevo en esta zona', '']]}},
}


def zona_ficha_comp(F, mapa):
    PR = F['prospectos']
    lis = "".join(ir(f'<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid {RULE};"><span style="min-width: 0;"><b style="font-weight: 650;">{n}</b><br><span style="font-size: 13px; color: {MUTED};">{s2}</span></span>{chip(s_, kk)}</li>', a) for n, s2, s_, kk, a in PR['filas'])
    return card(f"""{head_card(F['antes'], F['nombre'], F['sub'])}
<div style="border: 1px solid {RULE}; border-radius: 12px; background: {GROUND}; padding: 12px; display: flex; justify-content: center;">{mini_mx(300, mapa, F['zona'], False)}</div>
<div style="display: flex; gap: 6px; flex-wrap: wrap;">{"".join(chip(t, k) for t, k in F['etiquetas'])}</div>
<div><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span class="num" style="font-size: 28px; font-weight: 700;">{F['vendido']}</span><span style="font-size: 14px; color: {MUTED};">{F['de']}</span></div>
<div style="margin-top: 8px;">{sbar(F['pct'], None, ACC, RULE, 8)}</div></div>
<div>{"".join(kvd(k, v) for k, v in F['datos'])}</div>
<div>{h2('Prospectos de la zona', mut(PR['cuenta']))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">
{lis if lis else f'<li style="padding: 9px 0; color: {MUTED};">{PR["vacio"]}</li>'}
</ul><div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">{"".join(ir(lnk(t), a) for t, a in PR['enlaces'])}</div></div>""")


def zonas_comp(d=ZONAS_COMP):
    Z = d['filas']; top = max([1] + [z['potencial'] - z['vendido'] for z in Z])
    orden = sorted(Z, key=lambda z: z['potencial'] - z['vendido'], reverse=True)
    al = ['left', 'left', 'right', 'right', 'left', 'right', 'right', 'left']
    filas = [tr([nm(z['nombre'], z['dist']), chip(ZLBL[z['estado']], z['estado']), num(z['peso'], False),
                 f'{num(f"${z["vendido"]:,}")}<div class="num" style="font-size: 13px; color: {MUTED}; white-space: nowrap;">de ${z["potencial"]:,}</div>',
                 f'<div style="display: flex; align-items: center; gap: 8px;"><div style="width: 56px;">{bar(round((z["potencial"] - z["vendido"]) / top * 100), None, ACC, RULE, 8)}</div>{num(zmoney(z["potencial"] - z["vendido"]), False)}</div>',
                 num(z['activos'], False), num(z['trabajados'], False), mut(nw(z['ultimo']))], al, sel=z['sel'], key=z['k'] if d['vivo'] else '') for z in orden]
    head = ['Zona y distribuidores', 'Estado', '% del<br>mercado', 'Vendido 2026<br>y potencial', 'Brecha', 'Clientes<br>activos', 'Prospectos<br>trabajados', 'Último<br>contacto']
    FU = d['fuera']
    rank = (hint(d['pista']) + rank_table(head, filas, al)
            + (f'<div style="border-bottom: 1px solid {RULE}; padding: 12px 0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; font-size: 14.5px;">'
               f'<span>{FU[0]}</span><span class="num" style="font-weight: 650;">{FU[1]}</span></div>' if FU else '')
            + f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">{d["pie"]}</p>')
    right = d['panel'] if d['panel'] else zona_ficha_comp(d['ficha'], d['mapa']) if d['ficha'] else card_vacia('Ninguna zona elegida', 'Elige una zona de la lista para ver su territorio y sus prospectos.')
    return pg(d['titulo'], 'Prospectos', _zband(d), split(rank, right), d['buzon'], d['quien'])


# ---------------- Zonas y prospectos, phone: a rep's zone with his prospects (and, for Dirección, the list of prospects) ----------------
def mx_one(w, sel, que='México, con tu zona marcada'):
    # Mexico with one zone lit (fq.mx_one): what a rep carries. The other zones stay neutral.
    k = w / ((-86.5 - mx.LON0) * mx.KX); h = round((mx.LAT1 - 14.3) * k)
    out = mx.paths(k, {sel: '#9fd0a8'}, BAND, .6, default='#5c5b57') + mx.paths(k, {sel: 'none'}, BANDTXT, 1.4, only={sel}, default='none')
    return (f'<svg viewBox="-4 -4 {w + 8} {h + 8}" width="{w}" height="{h}" style="display: block; flex: none;" role="img" '
            f'aria-label="{que}">{out}</svg>')


ZONAS_TEL = {
    'titulo': 'Zonas y prospectos del vendedor, etapa 0', 'buzon': 1, 'pestanas': PRT, 'pie': None, 'vistas': [], 'vista': '',
    # the zone the person carries: its key on the map, over its name, its name, its states (None for none)
    'zona': ['bajio', 'Tu zona', 'Bajío', 'Guanajuato, Querétaro, San Luis Potosí y Aguascalientes'],
    # label, value, what it means, the bar (or None), tone (or None)
    'banda': [['Vendido 2026 en la zona', '$1,284,600', '65% del potencial de $1,980,000. Por ganar: $695,400.', 65, None], ['Tus prospectos en proceso', '$510,000', 'Lo que valdrían al año los 3, si todos compran.', None, None],
              ['Lo probable', '$178,500', '35% de lo que está en proceso, por lo que hemos cerrado antes.', None, 'g'], ['Prospectos trabajados', '11 de 14', 'Ya compran 4. Por contactar: 3.', 79, None]],
    'filtros': [['Por contactar', 3, 'n'], ['En proceso', 3, 'a'], ['Ya compran', 4, 'g'], ['Rechazados', 4, 'n']], 'filtro': 'En proceso',
    'pista': 'El contacto más reciente primero. El valor al año lo estima Spark y tú lo ajustas en la ficha.', 'vacio': '', 'resto': '',
    'filas': [['Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor · Querétaro · hace 4 días', '$180,000', ''], ['Hotel Casa Alameda', 'Cata con el gerente de alimentos.', 'Hotel · Querétaro · hace 6 días', '$90,000', ''],
              ['Selecta Occidente', 'Cita en Guadalajara en enero.', 'Vinaterías · Guadalajara · hace 12 días', '$240,000', '']],
    # the note at the foot: what it says, its link and where it leads (None for none)
    'aviso': ['<b>3 lugares por contactar</b> en tu zona.', 'Verlos', ''],
}


def zonas_tel(d=ZONAS_TEL):
    Z = d['zona']
    zona = (f'<div style="display: flex; gap: 14px; align-items: center; border-top: 1px solid {BR}; padding-top: 12px;">{mx_one(150, Z[0])}'
            f'<div style="min-width: 0;"><p style="font-size: 13.5px; color: {BANDMUTED}; font-weight: 600;">{Z[1]}</p>'
            f'<p style="font-family: {SERIF}; font-size: 28px; line-height: 1.05;">{Z[2]}</p>'
            f'<p style="font-size: 13px; color: {BANDMUTED}; margin-top: 4px; line-height: 1.35;">{Z[3]}</p></div></div>') if Z else ''
    st = p_stats(''.join(p_stat(l, v, t, pct, tone=k) for l, v, t, pct, k in d['banda']), flush=False)
    partes = [p_title('Prospectos'), p_tabs(d['pestanas'], 'Zonas y prospectos')] + ([p_seg_dark(d['vistas'], d['vista'])] if d['vistas'] else []) + ([zona] if zona else []) + [st]
    band_ = p_band(*partes)
    chips = p_chips([(l, n, _CH[k]) for l, n, k in d['filtros']], d['filtro'])
    A = d['aviso']
    body = (p_top(d['buzon']) + band_ + chips + p_hint(d['pista']) + _lista_p(d['filas'], d['vacio']) + (f'<div style="padding: 0 16px;">{p_link(d["resto"])}</div>' if d['resto'] else '')
            + (ir(note_card(A[0], A[1]), A[2]) if A else '') + p_foot(d['pie']))
    return d['titulo'], body


# ---------------- Zonas, Dirección's phone ----------------
ZONAS_DIR_TEL = {
    'vivo': False, 'titulo': 'Zonas de Dirección en teléfono, etapa 0', 'buzon': 4, 'pestanas': PRT, 'pie': None, 'vistas': ZT, 'vista': 'Zonas', 'mapa': _MAPA,
    'banda': [['Vendido 2026 por el equipo', '$3,000,900', 'En 5 de 9 zonas. La casa vende aparte $412,000.', None], ['Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.', 'a'],
              ['Zonas sin presencia', '4', 'Noroeste, Occidente, Golfo y Pacífico Sur: 41% del mercado.', 'r']],
    'pista': 'La zona con más venta por ganar primero. Toca una para ver su territorio y sus prospectos.', 'filas': [{**z, 'sel': False} for z in _ZN],
    'fuera': '<b>Fuera de México:</b> Lone Star Vinos, importador en Texas. Cuenta de la casa: $148,000 en 2026.',
}


def zonas_dir_tel(d=ZONAS_DIR_TEL):
    key = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c}; border: 1px solid {bd};"></span>{t}</span>'
                  for t, c, bd in [('Fuerte', '#9fd0a8', '#9fd0a8'), ('Débil', '#e8c37a', '#e8c37a'), ('Sin presencia', 'transparent', '#aaa59a')])
    mapa = (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; color: {BANDMUTED};">{mini_mx(280, d["mapa"])}'
            f'<span style="display: flex; gap: 14px; font-size: 12.5px;">{key}</span></div>')
    band_ = p_band(p_title('Prospectos'), p_tabs(d['pestanas'], 'Zonas y prospectos'), p_seg_dark(d['vistas'], d['vista']), mapa,
                   p_stats(''.join(p_stat(l, v, t, tone=k) for l, v, t, k in d['banda']), flush=False))
    Z = d['filas']; top = max([1] + [z['potencial'] - z['vendido'] for z in Z])
    orden = sorted(Z, key=lambda z: z['potencial'] - z['vendido'], reverse=True)
    out = ''
    for i, z in enumerate(orden):
        gap = z['potencial'] - z['vendido']
        out += (f'<button type="button" {f"data-k=\"{z["k"]}\" " if d["vivo"] else ""}style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if i < len(orden) - 1 else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">{z["nombre"]}</span>{chip(ZLBL[z["estado"]], z["estado"])}</span>'
                f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-top: 8px;"><span>Por ganar</span>'
                f'<span class="num"><b>{zmoney(gap)}</b> · vendido ${z["vendido"]:,}</span></span>'
                f'<span style="display: block; margin-top: 5px;">{sbar(round(gap / top * 100), None, ACC, RULE, 8)}</span>'
                f'<span style="display: block; font-size: 13px; color: {MUTED}; margin-top: 6px;">{z["peso"]} del mercado · {z["activos"]} clientes activos</span>'
                f'<span style="display: block; font-size: 13px; color: {MUTED};">Prospectos trabajados: {z["trabajados"]} · último contacto: {z["ultimo"].lower() if z["ultimo"] == "Nunca" else z["ultimo"]}</span></button>')
    lst = (f'<section style="padding: 4px 16px 0;">{out}'
           + (f'<div style="border-top: 1px solid {RULE}; padding: 12px 0 0; font-size: 14.5px;">{d["fuera"]}</div>' if d['fuera'] else '') + '</section>')
    body = p_top(d['buzon']) + band_ + p_hint(d['pista']) + lst + p_foot(d['pie'])
    return d['titulo'], body


# ---------------- Estados Unidos, computer and phone ----------------
TILES = {'AK': (0, 0), 'ME': (10, 0), 'WI': (5, 1), 'VT': (9, 1), 'NH': (10, 1),
         'WA': (0, 2), 'ID': (1, 2), 'MT': (2, 2), 'ND': (3, 2), 'MN': (4, 2), 'IL': (5, 2), 'MI': (6, 2), 'NY': (8, 2), 'MA': (9, 2),
         'OR': (0, 3), 'NV': (1, 3), 'WY': (2, 3), 'SD': (3, 3), 'IA': (4, 3), 'IN': (5, 3), 'OH': (6, 3), 'PA': (7, 3), 'NJ': (8, 3), 'CT': (9, 3), 'RI': (10, 3),
         'CA': (0, 4), 'UT': (1, 4), 'CO': (2, 4), 'NE': (3, 4), 'MO': (4, 4), 'KY': (5, 4), 'WV': (6, 4), 'VA': (7, 4), 'MD': (8, 4), 'DE': (9, 4),
         'AZ': (1, 5), 'NM': (2, 5), 'KS': (3, 5), 'AR': (4, 5), 'TN': (5, 5), 'NC': (6, 5), 'SC': (7, 5), 'DC': (8, 5),
         'OK': (3, 6), 'LA': (4, 6), 'MS': (5, 6), 'AL': (6, 6), 'GA': (7, 6), 'HI': (0, 7), 'TX': (3, 7), 'FL': (8, 7)}


def usa_tiles(cob, sel, tel=False):
    # The United States as tiles (fd2.usa_tiles and fq.usa_tiles_p with the coverage given): a state with known accounts, with a distributor only, or with nothing.
    t = 27 if tel else 20; g = 4 if tel else 3; rx = 4 if tel else 3; fs = '11' if tel else '8.5'; dy = 4 if tel else 3.2
    col = {'g': ('#9fd0a8', INK), 'a': ('#e8c37a', INK)}
    out = ''
    for st, (cx, cy) in TILES.items():
        bg, fg = col.get(cob.get(st), ('#55544f', '#d5d0c4'))
        x, y = cx * (t + g), cy * (t + g)
        out += (f'<rect x="{x}" y="{y}" width="{t}" height="{t}" rx="{rx}" fill="{bg}"' + (f' stroke="{BANDTXT}" stroke-width="2"' if st == sel else '') + '></rect>'
                f'<text x="{x + t / 2}" y="{y + t / 2 + dy}" text-anchor="middle" font-size="{fs}" font-weight="700" fill="{fg}">{st}</text>')
    w, h = 11 * (t + g) - g, 8 * (t + g) - g
    return (f'<svg viewBox="-2 -2 {w + 4} {h + 4}" width="{w + 4}" height="{h + 4}" style="display: block; max-width: 100%; height: auto; font-family: inherit;" role="img" '
            f'aria-label="Estados Unidos por estado: dónde hay distribuidor y cuentas">{out}</svg>')


def _u(k, nombre, cob, dist, cajas, cuentas, ultimo, tarjeta, sel=False):
    # a state: its two letters, its name, its coverage (g with known accounts, a a distributor only), its distributors, cases this year (a number), known accounts (a number),
    # the last shipment, whether it shows on the public card ('Sí' | 'No'), whether it is the one in the card
    return {'k': k, 'nombre': nombre, 'cob': cob, 'dist': dist, 'cajas': cajas, 'cuentas': cuentas, 'ultimo': ultimo, 'tarjeta': tarjeta, 'sel': sel}


_USA = [_u('TX', 'Texas', 'g', 'Hill Country Wine Co. · Gulf Coast Spirits', 60, 13, 'oct', 'Sí', True), _u('CA', 'California', 'a', 'Pacific Cellars · Bay Wine Merchants · Sierra Imports', 30, 0, 'sep', 'Sí'),
        _u('CO', 'Colorado', 'a', 'Front Range Beverage', 28, 0, 'nov', 'Sí'), _u('IL', 'Illinois', 'a', 'Prairie Wine Partners', 12, 0, 'ago', 'Sí'), _u('AZ', 'Arizona', 'a', 'Sonoran Spirits', 10, 0, 'jun', 'Sí'),
        _u('MI', 'Michigan', 'a', 'Lakeshore Wine Co.', 9, 0, 'jul', 'No'), _u('GA', 'Georgia', 'a', 'Peachtree Imports', 8, 0, 'may', 'Sí'), _u('FL', 'Florida', 'a', 'Sunshine Beverage', 7, 0, 'abr', 'No'),
        _u('NY', 'Nueva York', 'a', 'Hudson Selections', 6, 0, 'mar', 'Sí')]
_COB = {u['k']: u['cob'] for u in _USA}
_UCOL = ['estado', 'cobertura', 'dist', 'cajas', 'cuentas', 'ultimo', 'tarjeta']
USA_COMP = {
    'vivo': False, 'titulo': 'Zonas y prospectos, Estados Unidos, idea nueva', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'vistas': ['Zonas', 'Prospectos · 83', 'Estados Unidos'], 'vista': 'Estados Unidos',
    'banda': [_s('Cajas enviadas en 2026', '170', 'Del reporte del importador. En 2025: 151.', tono='g'), _s('Estados con distribuidor', '9', '12 distribuidores. 8 recompraron este año.'),
              _s('Cuentas conocidas', '13', 'Todas en Texas. En los otros 8 estados no sabemos dónde se vende.', tono='a'), _s('En la tarjeta QR', '10 y 9', 'Distribuidores y cuentas que se muestran al público.')],
    'cobertura': _COB, 'estado': 'TX', 'pista': 'El estado con más cajas primero. Una fila abre el estado con sus distribuidores y sus cuentas.',
    # which columns the table shows, and the cases that fill a bar
    'columnas': _UCOL, 'tope': 60, 'filas': _USA,
    'sin': ['<b>Sin cobertura:</b> 41 estados y Washington D. C.', 'Ver cuáles'],
    'pie': 'Todo sale del reporte del importador, Lone Star Vinos. La tarjeta QR toma de aquí su lista de dónde nos venden: lo que cambies aquí cambia allá.',
    # the card of the state chosen (None for none): its distributors and known accounts [name, under it, at the right], the link to the rest, the public card [what, button] and the report [what, button] (None for none)
    'ficha': {'antes': 'Estado · cuenta de la casa', 'nombre': 'Texas', 'sub': 'Importador: Lone Star Vinos', 'etiquetas': [['Con cuentas', 'g'], ['60 cajas en 2026', 'n'], ['+18% contra 2025', 'g']],
              'dist': ['2', [['Hill Country Wine Co.', 'Último envío en octubre', '41 cajas'], ['Gulf Coast Spirits', 'Último envío en agosto', '19 cajas']]],
              'cuentas': ['13', [['Casa Ribera', 'Restaurante · Houston', '9 cajas'], ['Bodega Álamo', 'Tienda · San Antonio', '6 cajas'], ['Hotel Pecos', 'Hotel · Austin', '5 cajas']], ['Ver las 13 en el Directorio', ''], ''],
              'qr': ['Se muestran 2 distribuidores y 9 de las 13 cuentas.', 'Elegir'], 'reporte': ['Reporte del importador, cargado el 13 nov.', 'Subir reporte nuevo']},
}
_ULAB = {'g': 'Con cuentas', 'a': 'Solo distribuidor'}


def usa_ficha_comp(F):
    def li(n, s2, right):
        return (f'<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid {RULE};"><span style="min-width: 0;">'
                f'<b style="font-weight: 650;">{n}</b><br><span style="font-size: 13px; color: {MUTED};">{s2}</span></span>{right}</li>')
    DI = F['dist']; CU = F['cuentas']; Q = F['qr']; R = F['reporte']
    P = [head_card(F['antes'], F['nombre'], F['sub']),
         f'<div style="display: flex; gap: 6px; flex-wrap: wrap;">{"".join(chip(t, k) for t, k in F["etiquetas"])}</div>',
         f'<div>{h2("Distribuidores", mut(DI[0]))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n{"".join(li(n, s2, num(c) if c else "") for n, s2, c in DI[1])}</ul></div>',
         f'<div>{h2("Cuentas conocidas", mut(CU[0]))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n'
         + (''.join(li(n, s2, num(c) if c else '') for n, s2, c in CU[1]) if CU[1] else f'<li style="padding: 9px 0; color: {MUTED};">{CU[3]}</li>') + f'</ul>{ir(lnk(CU[2][0]), CU[2][1]) if CU[2] else ""}</div>']
    if Q:
        P.append(f'<div style="border: 1px solid {RULE}; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;">\n<p style="font-size: 13px; font-weight: 700; color: {MUTED};">En la tarjeta QR</p>\n'
                 f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 14.5px;">{Q[0]}</span>{sbtn(Q[1])}</div></div>')
    if R:
        P.append(f'<div style="display: flex; justify-content: space-between; gap: 10px; align-items: center;"><p style="font-size: 13.5px; color: {MUTED};">{R[0]}</p>{sbtn(R[1]) if R[1] else ""}</div>')
    return card('\n'.join(P))


def usa_comp(d=USA_COMP):
    key = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c};"></span>{t}</span>'
                  for t, c in [('Con cuentas', '#9fd0a8'), ('Solo distribuidor', '#e8c37a'), ('Sin cobertura', '#6b6862')])
    mapa = (f'<div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px; color: {BANDMUTED};">{usa_tiles(d["cobertura"], d["estado"])}'
            f'<span style="display: flex; gap: 12px; font-size: 12.5px;">{key}</span></div>')
    C = d['columnas']; AL = {'estado': 'left', 'cobertura': 'left', 'dist': 'left', 'cajas': 'left', 'cuentas': 'right', 'ultimo': 'left', 'tarjeta': 'left'}
    TI = {'estado': 'Estado', 'cobertura': 'Cobertura', 'dist': 'Distribuidores', 'cajas': 'Cajas 2026', 'cuentas': 'Cuentas conocidas', 'ultimo': 'Último envío', 'tarjeta': 'En la tarjeta'}
    al = [AL[c] for c in C]

    def celda(u, c):
        if c == 'estado': return nm(nw(u['nombre']))
        if c == 'cobertura': return chip(_ULAB[u['cob']], u['cob'])
        if c == 'dist': return u['dist']
        if c == 'cajas': return f'<div style="display: flex; align-items: center; gap: 8px;"><div style="width: 70px;">{bar(round(u["cajas"] / d["tope"] * 100), None, ACC, RULE, 8)}</div>{num(str(u["cajas"]))}</div>'
        if c == 'cuentas': return num(str(u['cuentas']), False) if u['cuentas'] else mut('Ninguna')
        if c == 'ultimo': return mut(u['ultimo'])
        return chip('Sí', 'g') if u['tarjeta'] == 'Sí' else mut('No')
    filas = [tr([celda(u, c) for c in C], al, sel=u['sel'], key=u['k'] if d['vivo'] else '') for u in d['filas']]
    SI = d['sin']
    left = (hint(d['pista']) + table([TI[c] for c in C], filas, al)
            + (f'<div style="border-bottom: 1px solid {RULE}; padding: 12px 0; display: flex; justify-content: space-between; gap: 12px; font-size: 14.5px;">'
               f'<span>{SI[0]}</span>{lnk(SI[1]) if SI[1] else ""}</div>' if SI else '')
            + f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">{d["pie"]}</p>')
    right = d['panel'] if d['panel'] else usa_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ningún estado elegido', 'Elige un estado de la lista para ver sus distribuidores y sus cuentas.')
    return pg(d['titulo'], 'Prospectos', _zband(d, mapa), split(left, right), d['buzon'], d['quien'])


USA_TEL = {
    'vivo': False, 'titulo': 'Estados Unidos en teléfono, etapa 0', 'buzon': 4, 'pestanas': PRT, 'pie': None, 'vistas': ZT, 'vista': 'Estados Unidos', 'cobertura': _COB, 'estado': 'TX', 'tope': 60,
    'banda': [['Cajas enviadas en 2026', '170', 'Del reporte del importador, Lone Star Vinos. En 2025: 151.', 'g'], ['Estados con distribuidor', '9', '12 distribuidores. 8 recompraron este año.', None],
              ['Cuentas conocidas', '13', 'Todas en Texas. En los otros 8 estados no sabemos dónde se vende.', 'a'], ['En la tarjeta QR', '10 y 9', 'Distribuidores y cuentas que se muestran al público.', None]],
    'pista': 'El estado con más cajas primero. Toca uno para ver sus distribuidores y sus cuentas.', 'filas': [{**u, 'sel': False} for u in _USA], 'abierto': '', 'dentro': [],
    'sin': '<b>Sin cobertura:</b> 41 estados y Washington D. C.', 'pie2': 'La tarjeta QR toma de aquí su lista de dónde nos venden: lo que cambies aquí cambia allá.',
}


def usa_tel(d=USA_TEL):
    key = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c};"></span>{t}</span>'
                  for t, c in [('Con cuentas', '#9fd0a8'), ('Solo distribuidor', '#e8c37a'), ('Sin cobertura', '#6b6862')])
    mapa = (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; color: {BANDMUTED};">{usa_tiles(d["cobertura"], d["estado"], True)}'
            f'<span style="display: flex; gap: 12px; font-size: 12.5px; flex-wrap: wrap; justify-content: center;">{key}</span></div>')
    band_ = p_band(p_title('Prospectos'), p_tabs(d['pestanas'], 'Zonas y prospectos'), p_seg_dark(d['vistas'], d['vista']), mapa,
                   p_stats(''.join(p_stat(l, v, t, tone=k) for l, v, t, k in d['banda']), flush=False))
    U = d['filas']; out = ''
    for i, u in enumerate(U):
        resto = ' · '.join(x for x in [(str(u['cuentas']) + (' cuenta conocida' if u['cuentas'] == 1 else ' cuentas conocidas')) if u['cuentas'] else 'Sin cuentas conocidas', ('último envío en ' + u['ultimo']) if u['ultimo'] else '',
                                        ('en la tarjeta' if u['tarjeta'] == 'Sí' else 'no está en la tarjeta') if u['tarjeta'] else ''] if x)
        out += (f'<button type="button" {f"data-k=\"{u["k"]}\" " if d["vivo"] else ""}style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if i < len(U) - 1 else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">{u["nombre"]}</span>{chip(_ULAB[u["cob"]], u["cob"])}</span>'
                f'<span style="display: block; font-size: 14px; color: {MUTED}; margin-top: 2px;">{u["dist"]}</span>'
                f'<span style="display: grid; grid-template-columns: 1fr 76px; gap: 10px; align-items: center; margin-top: 8px;">{sbar(round(u["cajas"] / d["tope"] * 100), None, ACC, RULE, 8)}'
                f'<span class="num" style="text-align: right; font-size: 14px;"><b>{u["cajas"]}</b> cajas</span></span>'
                f'<span style="display: block; font-size: 13px; color: {MUTED}; margin-top: 6px;">{resto}</span></button>')
        if d['abierto'] == u['k'] and d['dentro']:
            out += (f'<div style="border-left: 3px solid {ACC}; margin: 0 0 6px 4px; padding: 2px 0 6px 12px;">'
                    + ''.join(f'<p style="font-size: 14px; padding: 6px 0;{" border-bottom: 1px solid " + RULE + ";" if j < len(d["dentro"]) - 1 else ""}"><b style="font-weight: 650;">{n}</b><br><span style="font-size: 13px; color: {MUTED};">{s2}</span></p>' for j, (n, s2) in enumerate(d['dentro'])) + '</div>')
    lst = (f'<section style="padding: 4px 16px 0;">{out}'
           + (f'<div style="border-top: 1px solid {RULE}; padding: 12px 0 0; font-size: 14.5px;">{d["sin"]}</div>' if d['sin'] else '')
           + (f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">{d["pie2"]}</p>' if d['pie2'] else '') + '</section>')
    body = p_top(d['buzon']) + band_ + p_hint(d['pista']) + lst + p_foot(d['pie'])
    return d['titulo'], body


def ensayo():
    # Draws the screens with what the canvas frames do not hold, so the converted kit has seen every branch.
    L = LEADS_COMP
    leads_comp({**L, 'boton': '', 'filas': [], 'vacio': 'x', 'ficha': None})
    leads_comp({**L, 'panel': '<aside></aside>', 'filas': [_l('a', 'b', 'c', 'd', 'e', ['f', 'n'], True, 'k')],
                'ficha': {**L['ficha'], 'guardado': 'a', 'error': 'b', 'acciones': [], 'principal': None, 'hacer': '', 'celdas': [], 'enlaces': [['a', '#/x']], 'descartar': ''}})
    leads_comp({**L, 'ficha': {**L['ficha'], 'acciones': [], 'enlaces': []}})
    leads_comp({**L, 'ficha': {**L['ficha'], 'principal': None}})
    T = LEADS_TEL
    leads_tel({**T, 'filas': [], 'vacio': 'x', 'pie': 'Ventas'})
    leads_tel({**T, 'filas': [['a', 'b', 'c', ['d', 'g'], '#/x']]})
    F = LEAD_FICHA_TEL
    lead_ficha_tel({**F, 'etiquetas': [], 'acciones': [], 'principal': None, 'hacer': '', 'celdas': [], 'enlaces': [], 'descartar': '', 'guardado': 'a', 'error': 'b'})
    lead_ficha_tel({**F, 'acciones': [], 'enlaces': [['a', '#/x']]})
    lead_ficha_tel({**F, 'principal': None})
    P = PROSPECTOS_COMP
    prospectos_comp({**P, 'zona': 'bajio', 'elige': [['Tipo', 'Todos', ['Todos', 'a']], ['Zona', 'Todas', ['Todas', 'b']]], 'filas': [], 'vacio': 'x', 'resto': '', 'ficha': None})
    prospectos_comp({**P, 'panel': '<aside></aside>', 'filas': [_p('a', 'b', 'c', 'd', 'n', 'e', 'a', 'f', 'g', 'h', True, 'k')],
                     'ficha': {**P['ficha'], 'guardado': 'a', 'error': 'b', 'acciones': [], 'principal': None, 'paso': None, 'valor': None, 'datos': [], 'estados': [], 'historia': [], 'sinHistoria': 'x', 'enlaces': [['a', '#/x']]}})
    prospectos_comp({**P, 'ficha': {**P['ficha'], 'paso': ['a', '', 'n'], 'valor': ['a', 'b', ''], 'historia': [], 'sinHistoria': '', 'enlaces': []}})
    D = DISTRIB_COMP
    distrib_comp({**D, 'boton': '', 'frios': None, 'filas': [], 'vacio': 'x', 'resto': '', 'ficha': None})
    distrib_comp({**D, 'panel': '<aside></aside>', 'frios': [1, True]})
    DT = DISTRIB_TEL
    distrib_tel({**DT, 'filas': [], 'vacio': 'x', 'pie': 'Ventas', 'resto': 'a'})
    distrib_tel({**DT, 'filas': [['a', 'b', 'c', 'd', '#/x']]})
    PF = PROSPECTO_FICHA_TEL
    prospecto_ficha_tel({**PF, 'etiquetas': [], 'acciones': [], 'principal': None, 'paso': None, 'valor': None, 'datos': [], 'estados': [], 'historia': [], 'sinHistoria': 'x', 'enlaces': [], 'guardado': 'a', 'error': 'b'})
    prospecto_ficha_tel({**PF, 'acciones': [], 'paso': ['a', '', 'n'], 'valor': ['a', 'b', ''], 'historia': [], 'sinHistoria': '', 'enlaces': [['a', '#/x']]})
    prospecto_ficha_tel({**PF, 'principal': None})
    Z = ZONAS_COMP
    zonas_comp({**Z, 'vivo': True, 'fuera': None, 'ficha': None, 'zona': None})
    zonas_comp({**Z, 'panel': '<aside></aside>', 'filas': []})
    zonas_comp({**Z, 'ficha': {**Z['ficha'], 'prospectos': {'cuenta': 'a', 'vacio': 'x', 'filas': [], 'enlaces': []}}})
    zonas_comp({**Z, 'ficha': {**Z['ficha'], 'prospectos': {'cuenta': 'a', 'vacio': '', 'filas': [['a', 'b', 'c', 'n', '#/x']], 'enlaces': [['a', '#/x']]}}})
    ZT_ = ZONAS_TEL
    zonas_tel({**ZT_, 'zona': None, 'vistas': ['a', 'b'], 'vista': 'a', 'filas': [], 'vacio': 'x', 'aviso': None, 'resto': 'a', 'pie': 'Ventas'})
    zonas_tel({**ZT_, 'aviso': ['a', 'b', '#/x'], 'filas': [['a', 'b', 'c', 'd', '#/x']]})
    ZD = ZONAS_DIR_TEL
    zonas_dir_tel({**ZD, 'vivo': True, 'fuera': '', 'pie': 'Ventas'})
    zonas_dir_tel({**ZD, 'filas': []})
    U = USA_COMP
    usa_comp({**U, 'vivo': True, 'columnas': ['estado', 'cobertura', 'dist', 'cajas', 'cuentas'], 'sin': None, 'ficha': None, 'estado': ''})
    usa_comp({**U, 'panel': '<aside></aside>', 'sin': ['a', ''], 'filas': []})
    usa_comp({**U, 'ficha': {**U['ficha'], 'dist': ['1', [['a', 'b', '']]], 'cuentas': ['0', [], None, 'x'], 'qr': None, 'reporte': None}})
    usa_comp({**U, 'ficha': {**U['ficha'], 'cuentas': ['1', [['a', 'b', '']], ['a', '#/x'], ''], 'reporte': ['a', '']}})
    UT = USA_TEL
    usa_tel({**UT, 'vivo': True, 'abierto': 'TX', 'dentro': [['a', 'b'], ['c', 'd']], 'sin': '', 'pie2': '', 'pie': 'Ventas'})
    usa_tel({**UT, 'filas': [{**UT['filas'][0], 'cuentas': 1, 'ultimo': '', 'tarjeta': ''}, {**UT['filas'][1], 'ultimo': '', 'tarjeta': ''}]})
