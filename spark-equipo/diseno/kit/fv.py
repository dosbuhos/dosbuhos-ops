# Screens that take their data. Fed its sample (the default of its argument) each one is its frame of the canvas, to the
# letter: marcos.py draws the frame from here, so the proof is that the references do not change. Fed what the app reads
# from /api/data (public/n/paginas.js) it is the live screen.
from fl import *
from fp import camp, meta, CT
from phone import seg_btns, lab
from desk import band, split, table, tr, card, nm, pbar, urg_item, urg_block, lnk
from fd import pg, filt, hint, mut, sbtn, people, nw, num, segl, acts, kvd
from r3 import head_card
import ff
import fd as _fd
from fs import card_vacia

TONO = {'n': MUTED, 'acc': ACC, 'r': RED, 'g': GRN, 'a': AMB}
_Q = '"'


def ir(html, a=''):
    # Where a tap on this piece leads in the live app: a route, read by app.js. The canvas samples name none, so a frame keeps its markup.
    return html.replace('>', f' data-ir="{a}">', 1) if a else html


# ---------------- Tareas, phone ----------------
def _t(titulo, sub, cuando, tono='n', prioridad='Normal', campana='', k=''):
    return {'k': k, 'titulo': titulo, 'sub': sub, 'cuando': cuando, 'tono': tono, 'prioridad': prioridad, 'campana': campana}


TAREAS_TEL = {
    'buzon': 1,
    # label, value, what it means, bar (0 to 100) or None, tone or None
    'banda': [['Por hacer', '38', '4 son de prioridad alta. Esta semana: 7.', None, None],
              ['Vencidas', '1', 'La semana pasada: 2.', None, 'r'],
              ['Hechas a tiempo en diciembre', '4 de 5', '', 80, None]],
    'filtros': [['Por hacer', 38, 'n'], ['Alta', 4, 'acc'], ['Vencidas', 1, 'r'], ['Hechas', 5, 'g']], 'filtro': 'Por hacer',
    'nota': 'Por fecha. Las de prioridad alta llevan la etiqueta Alta.',
    'vencidas': [_t('Pasar tus clientes a tu correo de la bodega', 'De Eric · era para el lunes 14', 'Vencida 2 días', 'r')],
    # heading, how many in all, the ones shown
    'grupos': [['Vence hoy', 1, [_t('Enviar cotización a Casa Olmo', 'De Eric · 12 cajas de Rosado para eventos', 'Hoy', 'a', campana='Seguimientos vencidos')]],
               ['En siete días', 5, [
                   _t('Nube Baja: propuesta de carta de invierno', 'De Eric · Diane revisa los vinos antes de enviar', 'Vie 18', 'n', 'Alta', 'Crecer 2027'),
                   _t('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric · nombre, comprador y si ya nos conocen', 'Vie 18', 'n', 'Alta', 'Crecer 2027'),
                   _t('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n', campana='Plan Q1 2027'),
                   _t('Llamar a 2 cuentas cerca de la bonificación del 8%', 'De Eric · Fonda Ámbar y Rosa de Sal', 'Lun 21', 'n', campana='Bonificación 8%'),
                   _t('Querétaro: 10 restaurantes para invitar a la bodega', 'De Eric · para la comida de enero', 'Mar 22', 'n', 'Alta', 'Crecer 2027')]],
               ['Después', 31, [
                   _t('Completar el directorio de tus cuentas', 'De Eric · teléfono, correo y comprador de cada una', 'Lun 28', 'n', 'Baja'),
                   _t('Proponer 2 viajes de venta para el primer trimestre', 'De Eric · destino, fechas y a quién vas a ver', 'Lun 28', 'n', campana='Plan Q1 2027')]]],
    'resto': 'Ver las 29 restantes',
}


def tareas_tel(d=TAREAS_TEL):
    def fila(t, line=True):
        return p_check(t['titulo'], t['sub'], t['cuando'], t['tono'], t['prioridad'], camp(t['campana']) if t['campana'] else '', line, key=t['k'])

    def grp(t, n):
        return (f'<h2 style="font-size: 14px; font-weight: 700; color: {MUTED}; padding: 16px 0 0; display: flex; justify-content: space-between;">'
                f'{t}<span class="num">{n}</span></h2>')
    band = p_band(p_tabs(['Inicio', 'Tareas'], 'Tareas'),
                  p_stats(''.join(p_stat(l, v, s, pct, None, tono, i == 0) for i, (l, v, s, pct, tono) in enumerate(d['banda']))))
    chips = p_chips([(l, n, TONO[k]) for l, n, k in d['filtros']], d['filtro'])
    V = d['vencidas']; G = [g for g in d['grupos'] if g[2]]
    venc = p_block('Vencidas', len(V), ''.join(fila(t, i < len(V) - 1) for i, t in enumerate(V))) if V else ''
    lst = '<div style="padding: 0 16px;">' + ''.join(
        grp(t, n) + ''.join(fila(x, not (gi == len(G) - 1 and i == len(L) - 1)) for i, x in enumerate(L)) for gi, (t, n, L) in enumerate(G)) + (
        p_link(d['resto']) if d['resto'] else '') + '</div>'
    body = p_top(d['buzon']) + band + chips + p_hint(d['nota']) + venc + lst + p_foot('Inicio', fab='Nueva tarea')
    return 'Tareas del vendedor, final', body


# ---------------- Tareas, computer ----------------
def _f(cuando, tono, titulo, quien, campana, prioridad, sel=False, k=''):
    return {'k': k, 'cuando': cuando, 'tono': tono, 'titulo': titulo, 'quien': quien, 'campana': campana, 'prioridad': prioridad, 'sel': sel}


TAREAS_COMP = {
    'panel': '',      # a form (forma_comp) in the place of the card, when one is open
    'buzon': 4, 'quien': 'Eric · Dirección',
    'banda': [['Por hacer', '68', 'José Luis 38 · Carlos 30. De prioridad alta: 9.', None, None],
              ['Vencidas', '5', 'La semana pasada: 3. La más vieja: 6 días.', None, 'r'],
              ['Vencen en siete días', '14', '6 son de la campaña Crecer 2027.', None, None],
              ['Hechas a tiempo en diciembre', '82%', '9 de 11. Noviembre: 64%.', 82, None]],
    'personas': [['Todos', '', 'n'], ['José Luis', 38, 'n'], ['Carlos', 30, 'n'], ['Daniel', 0, 'n']], 'persona': 'Todos',
    'estados': [['Por hacer', 68, 'n'], ['Alta', 9, 'n'], ['Vencidas', 5, 'r'], ['Hechas', 11, 'g']], 'estado': 'Por hacer',
    'campanas': ['Todas las campañas', 'Crecer 2027 · 21', 'Plan Q1 2027 · 9', 'Catas virtuales · 3', 'Bonificación 8% · 6', 'Recuperar 2027 · 2', 'Seguimientos vencidos · 7'],
    'campana': 'Todas las campañas',
    'nota': 'Por fecha. La prioridad alta va marcada y tiene su filtro.',
    'filas': [_f('Vencida 2 días', 'r', 'Monterrey: cata para restaurantes con Norvin', 'Carlos', 'Crecer 2027', 'Alta', True),
              _f('Vencida 2 días', 'r', 'Pasar sus clientes a su correo de la bodega', 'José Luis', '', 'Normal'),
              _f('Hoy', 'a', 'Enviar cotización a Casa Olmo', 'José Luis', 'Seguimientos vencidos', 'Normal'),
              _f('Vie 18', 'n', '3 catas virtuales: elegir vinos y enviar', 'Carlos', 'Catas virtuales', 'Alta'),
              _f('Vie 18', 'n', 'Nube Baja: propuesta de carta de invierno', 'José Luis', 'Crecer 2027', 'Alta'),
              _f('Vie 18', 'n', 'Lista de 15 restaurantes de lujo en San Miguel', 'José Luis', 'Crecer 2027', 'Alta'),
              _f('Sáb 19', 'n', 'Proponer cierres de inicio de año', 'Carlos', 'Plan Q1 2027', 'Normal'),
              _f('Lun 21', 'n', 'Llamar a 3 cuentas cerca de la bonificación del 8%', 'Carlos', 'Bonificación 8%', 'Normal'),
              _f('Lun 28', 'n', 'Completar el directorio de sus cuentas', 'Los tres', '', 'Baja')],
    # the task that is open on the right; None when no row is chosen
    'ficha': {'antes': 'Carlos · Crecer 2027 · la pidió Eric el 11 dic', 'titulo': 'Monterrey: cata para restaurantes con Norvin',
              'detalle': 'Proponer a Norvin una cata en enero para 8 grupos de restaurantes de San Pedro, con muestras de nuestra parte.',
              'aviso': ['r', 'Vencida', 'Era para el lunes 14', 'Último contacto de Carlos con Norvin: ayer, llamada. "Acepta la cata; propone el 21 de enero."'],
              'prioridad': 'Alta', 'principal': 'Marcar hecha',
              # admin: may set the priority, the date and the text; cuenta: the task names an account; cierre: None, or the note being written to close it
              'admin': True, 'cuenta': True, 'cierre': None,
              'notas': [['Carlos, ayer:', 'Norvin confirma interés; falta lista de restaurantes y fecha.']]},
}
AVISO = {'r': (REDT, REDL, RED), 'a': (AMBT, AMBL, AMB), 'g': (GRNT, GRNL, GRN), 'n': ('#ebe6da', RULE, MUTED)}


def tareas_comp(d=TAREAS_COMP):
    b = band('Tareas', ['Inicio', 'Tareas'], 'Tareas', [d_stat(l, v, s, pct, tone=tono) for l, v, s, pct, tono in d['banda']], right=btn('Agregar tarea', 'plus'))
    f = filt(status_tabs(d['personas'], d['persona']), status_tabs(d['estados'], d['estado']))
    camps = d_filtro('Campaña', d['campanas'], d['campana'])      # one control, not a row per campaign (Eric, 16 Dec)
    pr = {'Alta': chip('Alta', 'acc'), 'Normal': mut('Normal'), 'Baja': chip('Baja', 'n')}
    rows = [tr([chip(x['cuando'], x['tono']), nm(x['titulo']), x['quien'], mut(x['campana']), pr[x['prioridad']]], sel=x['sel'], key=x['k']) for x in d['filas']]
    left = f + camps + hint(d['nota']) + table(['Para cuándo', 'Tarea', 'De quién es', 'Campaña', 'Prioridad'], rows)
    F = d['ficha']
    if d['panel']:
        return pg('Tareas de Dirección, final', 'Inicio', b, split(left, d['panel']), d['buzon'], d['quien'])
    if F is None:
        return pg('Tareas de Dirección, final', 'Inicio', b, split(left, card_vacia('Ninguna tarea elegida', 'Elige una tarea de la lista para verla aquí.')), d['buzon'], d['quien'])
    fondo, borde, tinta = AVISO[F['aviso'][0]]
    partes = [f'<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{F["antes"]}</p>\n'
              f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 25px; line-height: 1.15;">{F["titulo"]}</h2></div>{icon_btn("x", "Cerrar", color=INK)}</div>']
    if F['detalle']:
        partes.append(f'<p>{F["detalle"]}</p>')
    partes.append(f'<div style="padding: 12px 14px; border-radius: 12px; background: {fondo}; border: 1px solid {borde};"><div style="display: flex; justify-content: space-between; gap: 8px;">'
                  f'<span style="font-size: 13px; font-weight: 700; color: {tinta};">{F["aviso"][1]}</span>{chip(F["aviso"][2], F["aviso"][0])}</div>'
                  + (f'\n<p style="margin-top: 6px;">{F["aviso"][3]}</p>' if F['aviso'][3] else '') + '</div>')
    if F.get('extra'):
        partes.append(F['extra'])
    partes.append(f'<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Prioridad</p>'
                  + ('<div style="display: flex; gap: 8px;">' + ''.join(sbtn(p, p == F['prioridad']) for p in ['Alta', 'Normal', 'Baja']) + '</div>' if F['admin'] else f'<p>{F["prioridad"]}</p>') + '</div>')
    if F['cierre'] is not None:      # closing the task: what came of it, in the place of the buttons
        partes.append(f'<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label>\n'
                      f'<textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;">{F["cierre"]["nota"]}</textarea>'
                      + (f'<p role="alert" style="font-size: 13px; color: {RED}; margin-top: 6px;">{F["cierre"]["error"]}</p>' if F['cierre']['error'] else '') + '</div>')
        partes.append(f'<div style="display: flex; gap: 8px;">{btn("Marcar hecha", "check", "pri", True)}{btn("Cancelar", None, "sec")}</div>')
    else:
        otros = ([sbtn('Registrar contacto', icon='plus')] if F['cuenta'] else []) + ([sbtn('Cambiar fecha', icon='cal'), sbtn('Editar')] if F['admin'] else [])
        principal = btn(F['principal'], None, 'sec', True) if F['principal'] == 'Reabrir' else btn(F['principal'], 'check', 'pri', True)
        partes.append(f'<div style="display: flex; flex-direction: column; gap: 8px;"><div style="display: flex;">{principal}</div>'
                      + (f'\n<div style="display: flex; flex-wrap: wrap; gap: 6px;">{"".join(otros)}</div>' if otros else '') + '</div>')
    if F.get('hilo'):      # live: notes on the task (fg.notas_bloque)
        partes.append(notas_bloque(F['hilo']))
    if F['notas']:
        partes.append(f'<div style="border-top: 1px solid {RULE}; padding-top: 12px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Notas</p>\n'
                      + '\n'.join(f'<p style="font-size: 14.5px; margin-top: 4px;"><b>{a}</b> {t}</p>' for a, t in F['notas']) + '</div>')
    return pg('Tareas de Dirección, final', 'Inicio', b, split(left, card('\n'.join(partes))), d['buzon'], d['quien'])


# ---------------- A task, phone sheet ----------------
TAREA_TEL = {
    'antes': 'Tarea de Eric · Crecer 2027', 'titulo': 'Nube Baja: propuesta de carta de invierno',
    'detalle': 'Proponer 4 vinos para la carta de invierno, con precio por botella y por copa. Diane revisa antes de enviar.',
    'cuando': ['Viernes 18 dic', 'En 2 días', 'a'],      # the date, how far it is, the tone of that ('a', 'r' or '')
    'cuenta': 'Hotel Nube Baja', 'cuenta_corta': 'Nube Baja', 'pidio': 'Eric, el 11 dic',
    # admin: may set the priority and the date; hecha: the task is closed (nota then is what came of it); error: under the note
    'prioridad': 'Alta', 'admin': True, 'hecha': False, 'nota': '', 'error': '',
}
SUBTONO = {'a': AMB, 'r': RED, 'g': GRN, '': MUTED}


def tarea_tel(d=TAREA_TEL):
    kv = p_kv('Para cuándo', d['cuando'][0], d['cuando'][1], sub_color=SUBTONO[d['cuando'][2]])
    if d['cuenta']:
        kv += p_kv('Cuenta', d['cuenta'], '<a href="#" style="display: inline-block; padding: 15px 4px; margin: -15px -4px;">Abrir la ficha</a>')
    if not d['admin']:
        kv += p_kv('Prioridad', d['prioridad'])
    kv += p_kv('La pidió', d['pidio'], line=False)
    L = ['<div style="padding: 12px 16px 0; display: flex; flex-direction: column; gap: 16px;">']
    if d['detalle']:
        L.append(f'<p>{d["detalle"]}</p>')
    if d.get('extra'):
        L.append(d['extra'])
    L.append(f'<div style="border-top: 1px solid {RULE};">{kv}</div>')
    if d['admin']:
        L.append(f'<div>{lab("Prioridad")}{seg_btns(["Alta", "Normal", "Baja"], d["prioridad"])}</div>')
    if d['hecha']:
        L.append(f'<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</p><p>{d["nota"]}</p></div>')
    else:
        L.append('<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label>')
        L.append(f'<textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;">{d["nota"]}</textarea>'
                 + (f'<p role="alert" style="font-size: 13px; color: {RED}; margin-top: 6px;">{d["error"]}</p>' if d['error'] else '') + '</div>')
    otros = ([f'<div style="display: flex;">{btn("Registrar contacto con " + d["cuenta_corta"], "plus", "sec", True)}</div>'] if d['cuenta'] and not d['hecha'] else []) + (
        [f'<div style="display: flex;">{btn("Cambiar fecha", "cal", "sec", True)}</div>'] if d['admin'] and not d['hecha'] else [])
    if otros:
        L.append(f'<div style="display: flex; flex-direction: column; gap: 8px;">{"".join(otros)}</div>')
    if d.get('hilo'):      # live: notes on the task (fg.notas_bloque)
        L.append(notas_bloque(d['hilo']))
    L.append('</div>')
    principal = btn('Reabrir', None, 'sec', True, 52) if d['hecha'] else btn('Marcar hecha', 'check', 'pri', True, 52)
    L.append(f'<div style="margin-top: auto; padding: 14px 16px 18px;"><div style="display: flex; border-top: 1px solid {RULE}; padding-top: 14px;">{principal}</div></div>')
    return 'Tarea abierta, final', p_sheet('Tarea', sheet_head(d['antes'], d['titulo']) + '\n'.join(L))


# ---------------- Inicio, phone, a rep ----------------
_ANIO_JL = [['Venta del año', '$1,284,600', '95% de $1,350,000. Vas $3,200 arriba de la meta a la fecha.', 95, 95, None, ''],
            ['Crecimiento', '+24%', 'Las mismas cuentas contra 2025, sin las heredadas.', None, None, 'g', ''],
            ['Cuentas nuevas', '4', '$179,300 este año. 3 ya volvieron a pedir.', None, None, None, ''],
            ['Dejaron de comprar', '1', 'Café del Parque: $31,200 en 2025 y nada este año.', None, None, None, ''],
            ['Contactos del año', '310 de 480', 'Desde el 31 de agosto. La meta es de 30 por semana.', 65, None, None, '']]
INICIO_TEL = {
    'titulo': 'Inicio del vendedor, etapa 0', 'buzon': 1, 'fecha': 'Miércoles 16 de diciembre', 'hola': 'Hola, José Luis',
    # label, value, what it means, bar and pace (0 to 100) or None, tone or None, where a tap leads
    'banda': [['Contactos esta semana', '14 de 30', 'Al miércoles el ritmo pide 18. Te faltan 4.', 47, 60, None, ''],
              ['Venta de diciembre', '$112,300', '70% de $160,000. Vas $20,900 arriba del ritmo.', 70, 57, None, ''],
              ['CRM de la semana', 'Faltan 2 fechas', 'Cierra el lunes 21 a las 9 pm.', None, None, 'a', '']],
    # title, what it is, tag, the tag's tone, where a tap leads. With none, 'calma' says so.
    'urgente': [['Hotel Piedra Viva', 'Seguimiento vencido hace 9 días: llevar muestras del Tempranillo Gran Reserva.', '9 días', 'r', ''],
                ['Pregunta de Eric sin responder', 'Sobre los $28,600 a "Público en general": ¿ventas o muestras?', 'Buzón', 'r', ''],
                ['2 contactos sin próxima fecha', 'Bistró Corredor y Café Arriero. Si el lunes siguen así, la semana cuesta 5% de tu comisión.', 'CRM', 'a', ''],
                ['Tarea vencida: pasar tus clientes a tu correo', 'Era para el lunes 14.', '2 días', 'r', '']],
    'calma': '',
    # account, what to do, a tag and its tone ('' for none), where a tap leads
    'hoy': {'cuenta': '4 cuentas', 'vacio': '', 'enlace': '', 'ir': '',
            'filas': [['La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', '', '', ''],
                      ['Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', 'Ya le tocaba pedir', 'a', ''],
                      ['Rosa de Sal', 'Agradecer el pedido y ofrecer la capacitación de enero.', '', '', ''],
                      ['Fonda Ámbar', 'Llevar la lista de precios 2027.', 'Le faltan $4,200 para el 8%', 'g', '']]},
    'tareas': {'enlace': 'Ver las 7', 'ir': '', 'vacio': '',
               'filas': [_t('Enviar cotización a Casa Olmo', 'De Eric', 'Hoy', 'a'), _t('Nube Baja: propuesta de carta de invierno', 'De Eric', 'Vie 18', 'n', 'Alta'),
                         _t('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric', 'Vie 18', 'n', 'Alta')]},
    'anio': _ANIO_JL, 'anio_titulo': 'Tu año',
    # what it is, the figures, where a tap leads
    'salud': {'cuenta': '2 avisos', 'vacio': '', 'filas': [['Vinoteca Salto y Café Arriero ya debían pedir', 'Pedidos esperados por $19,700.', ''],
                                                          ['3 saldos de más de 90 días', '$50,100: Bar Mezquite, La Barra de Ana y Hostal Cuatro Vientos.', '']]},
}
INICIO_TEL_OK = {
    'titulo': 'Inicio del vendedor sin pendientes, etapa 0', 'buzon': 0, 'fecha': 'Miércoles 16 de diciembre', 'hola': 'Hola, José Luis',
    'banda': [['Contactos esta semana', '18 de 30', 'Vas al ritmo del miércoles.', 60, 60, None, ''],
              ['Venta de diciembre', '$112,300', '70% de $160,000. Vas $20,900 arriba del ritmo.', 70, 57, None, ''],
              ['CRM de la semana', 'Al día', 'Cierra el lunes 21 a las 9 pm.', None, None, 'g', '']],
    'urgente': [], 'calma': 'Sin seguimientos vencidos ni preguntas pendientes, y tu CRM está al día.',
    'hoy': {'cuenta': '0 cuentas', 'vacio': 'Hoy no toca ninguna cuenta. Mañana tocan 3.', 'enlace': 'Ver las de mañana', 'ir': '', 'filas': []},
    'tareas': {'enlace': 'Ver las 6', 'ir': '', 'vacio': '',
               'filas': [_t('Nube Baja: propuesta de carta de invierno', 'De Eric', 'Vie 18', 'n', 'Alta'), _t('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n')]},
    'anio': _ANIO_JL, 'anio_titulo': 'Tu año',
    'salud': {'cuenta': 'Sin avisos', 'vacio': 'Nadie pasó su fecha de pedido y no hay saldos de más de 90 días.', 'filas': []},
}


def _fila(t, line=True):
    return p_check(t['titulo'], t['sub'], t['cuando'], t['tono'], t['prioridad'], camp(t['campana']) if t['campana'] else '', line, key=t['k'])


def _vacio(t):
    return f'<p style="padding: 6px 0 0; color: {MUTED};">{t}</p>'


def _banda_tel(B):
    return p_stats(''.join(ir(p_stat(l, v, s, pct, pace, tono, i == 0), a) for i, (l, v, s, pct, pace, tono, a) in enumerate(B)))


def _urgente_tel(U, calma):
    if U:
        return p_block('Urgente', len(U), ''.join(ir(p_row(t, s, chip(tag, k), i < len(U) - 1, rule=REDL), a) for i, (t, s, tag, k, a) in enumerate(U)))
    return (f'<section style="margin: 16px 16px 0; border: 1px solid {GRNL}; background: {GRNT}; border-radius: 12px; padding: 14px; display: flex; gap: 12px; align-items: center;">'
            f'<span style="width: 36px; height: 36px; border-radius: 50%; background: {GRN}; color: #fff; display: grid; place-items: center; flex: none;">{ic("check", 20)}</span>'
            f'<div><h2 style="font-size: 16px; font-weight: 700;">Nada urgente</h2>'
            f'<p style="font-size: 14px; color: {MUTED};">{calma}</p></div></section>')


def _salud_tel(S):
    F = S['filas']
    return p_sec('Salud de la cartera', p_count(S['cuenta']), ''.join(ir(p_row(t, s, '', i < len(F) - 1), a) for i, (t, s, a) in enumerate(F)) if F else _vacio(S['vacio']), 22)


def inicio_tel(d=INICIO_TEL):
    band = p_band(p_title(d['fecha'], d['hola']), p_tabs(['Inicio', 'Tareas'], 'Inicio'), _banda_tel(d['banda']))
    H = d['hoy']; T = d['tareas']; A = d['anio']
    hoy = p_sec('Contactar hoy', p_count(H['cuenta']),
                ''.join(ir(p_row(t, s, extra=f'<span style="margin-top: 4px;">{chip(tag, k)}</span>' if tag else '', line=i < len(H['filas']) - 1), a)
                        for i, (t, s, tag, k, a) in enumerate(H['filas'])) if H['filas']
                else _vacio(H['vacio']) + (ir(p_link(H['enlace']), H['ir']) if H['enlace'] else ''))
    tar = p_sec('Tareas de la semana', ir(p_link(T['enlace']), T['ir']) if T['enlace'] else '',
                ''.join(_fila(t, i < len(T['filas']) - 1) for i, t in enumerate(T['filas'])) if T['filas'] else _vacio(T['vacio']))
    anio = p_sec(d['anio_titulo'], '', ''.join(ir(p_yr(l, v, s, pct, pace, tono, i < len(A) - 1), a) for i, (l, v, s, pct, pace, tono, a) in enumerate(A)), 22)
    body = p_top(d['buzon']) + band + _urgente_tel(d['urgente'], d['calma']) + hoy + tar + anio + _salud_tel(d['salud']) + p_foot('Inicio', fab='Registrar')
    return d['titulo'], body


# ---------------- Inicio, phone, Dirección ----------------
def _p(nombre, zona, contactos, ritmo, pct, paso, venta, vpct, vpaso, crm, tono, nota='', a=''):
    return {'nombre': nombre, 'zona': zona, 'contactos': contactos, 'ritmo': ritmo, 'pct': pct, 'paso': paso, 'venta': venta, 'vpct': vpct, 'vpaso': vpaso,
            'crm': crm, 'tono': tono, 'nota': nota, 'ir': a}


INICIO_DIR_TEL = {
    'titulo': 'Inicio de Dirección en teléfono, etapa 0', 'buzon': 4, 'fecha': 'Miércoles 16 de diciembre', 'hola': 'Hola, Eric',
    'banda': [['Venta de diciembre', '$234,000', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57, None, ''],
              ['Contactos esta semana', '42 de 90', 'Al miércoles el ritmo pide 54. La semana pasada: 87.', 47, 60, None, ''],
              ['CRM de la semana', '1 de 3 al día', 'José Luis: 2 sin fecha. Daniel: 3 vencidas.', None, None, 'a', ''],
              ['Leads sin dueño', '3', 'El más viejo llegó hace 4 días.', None, None, 'r', '']],
    'urgente': [['Daniel va atrás', '9 contactos de 18 y 3 cuentas vencidas. El lunes le cuesta 5% de su comisión.', 'CRM', 'r', ''],
                ['Lead sin dueño: Grupo Montaña', 'Monterrey. Lista de precios para 4 restaurantes. $38,000.', '4 días', 'r', ''],
                ['2 pedidos por confirmar', '$28,600 de José Luis que no cuentan todavía.', 'Ventas', 'a', ''],
                ['2 eventos por autorizar', 'Cata en Casa Olmo y capacitación en Ópalo.', 'Eventos', 'a', ''],
                ['Compromiso vencido: lista de precios 2027', 'Plan de 90 días. Era para ayer.', '1 día', 'a', '']],
    'calma': '', 'vista': 'semana', 'mes': 'Diciembre', 'lunes': '',
    # one person this week: contacts so far against what the pace asks, the month's sales against the goal (or a note when there is no goal), the week's CRM
    'semana': [_p('José Luis', 'San Miguel, Bajío, Querétaro', 14, 18, 47, 60, '$112,300', 70, 57, 'Faltan 2 fechas', 'a'),
               _p('Carlos', 'CDMX, Monterrey', 19, 18, 63, 60, '$121,700', 68, 57, 'Al día', 'g'),
               _p('Daniel', 'Embajador en CDMX, cuentas de Ópalo', 9, 18, 30, 60, '', 0, 57, '3 vencidas', 'r', 'Sin meta de venta. Ópalo compra 2% menos que en 2025.')],
    # one person's year: name, zone, and lines of [what, value, a note, bar, pace, tone]
    'anio': [['José Luis', 'San Miguel, Bajío, Querétaro', [['Venta del año', '$1,284,600', '95% de su meta', 95, 95, None], ['Crecimiento contra 2025', '+24%', 'sin heredadas', None, None, 'g'],
                                                             ['Cuentas nuevas', '4', '$179,300', None, None, None], ['Dejaron de comprar', '1', 'Café del Parque', None, None, None],
                                                             ['Contactos del año', '310', 'de 480', 65, None, None]], ''],
             ['Carlos', 'CDMX, Monterrey', [['Venta del año', '$1,716,300', '93% de su meta', 93, 96, None], ['Crecimiento contra 2025', '+9%', 'sin heredadas', None, None, 'g'],
                                            ['Cuentas nuevas', '3', '$136,900', None, None, None], ['Dejaron de comprar', '0', '', None, None, None],
                                            ['Contactos del año', '269', 'de 480', 56, None, None]], ''],
             ['Daniel', 'Embajador en CDMX, cuentas de Ópalo', [['Lo que compra Ópalo contra 2025', '−2%', '', None, None, 'r'], ['Contactos del año', '298', 'de 480', 62, None, None]], ''],
             ['Tito · casa', 'Eric y Diane', [['Venta del año', '$412,000', 'aparte del equipo', None, None, None], ['Contactos del año', '88', 'sin meta', None, None, None]], '']],
    'anio_nota': 'Los contactos del año cuentan desde el 31 de agosto. La meta es de 30 por semana.',
    'salud': {'cuenta': '2 avisos', 'vacio': '', 'filas': [['6 clientes ya debían pedir', '$41,300 en pedidos esperados. José Luis 2, Carlos 4.', ''],
                                                          ['6 saldos de más de 90 días', '$186,000. Carlos $135,900, José Luis $50,100.', '']]},
    # the day's name, what happened, where a tap leads
    'ayer': ['Ayer', '17 contactos y 2 pedidos.', ''],
}
INICIO_DIR_TEL_ANIO = {**INICIO_DIR_TEL, 'titulo': 'Inicio de Dirección en teléfono, vista del año, etapa 0', 'vista': 'anio'}


def inicio_dir_tel(d=INICIO_DIR_TEL):
    band = (p_band(p_title(d['fecha'], d['hola']), p_stats(''.join(ir(p_stat(l, v, s, pct, pace, tono, i == 0), a) for i, (l, v, s, pct, pace, tono, a) in enumerate(d['banda'])), False), pb=8)
            if d.get('arriba') else p_band(p_title(d['fecha'], d['hola']), p_tabs(['Inicio', 'Tareas'], 'Inicio'), _banda_tel(d['banda'])))

    def person(x, line=True):
        venta = (f'<span style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 8px;"><span>{d["mes"]}</span><span class="num"><b>{x["venta"]}</b> · {x["vpct"]}% de su meta</span></span>'
                 f'<span style="display: block; margin-top: 5px;">{sbar(x["vpct"], x["vpaso"])}</span>') if x['venta'] else f'<span style="display: block; font-size: 14px; color: {MUTED}; margin-top: 8px;">{x["nota"]}</span>'
        return ir(f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                  f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">{x["nombre"]}</span>{chip(x["crm"], x["tono"])}</span>'
                  f'<span style="display: block; font-size: 13px; color: {MUTED};">{x["zona"]}</span>'
                  f'<span style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 8px;"><span>Contactos</span><span class="num"><b>{x["contactos"]}</b> de {x["ritmo"]} al ritmo</span></span>'
                  f'<span style="display: block; margin-top: 5px;">{sbar(x["pct"], x["paso"])}</span>{venta}</button>', x['ir'])

    def kv(k, v, s='', pct=None, pace=None, tone=None):
        col = {None: INK, 'g': GRN, 'r': RED}[tone]
        return (f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-top: 8px;"><span>{k}</span>'
                f'<span class="num" style="text-align: right;"><b style="color: {col};">{v}</b>{(" · " + s) if s else ""}</span></span>'
                + (f'<span style="display: block; margin-top: 5px;">{sbar(pct, pace)}</span>' if pct is not None else ''))

    def pyear(n, zone, rows, line=True, a=''):
        return ir(f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                  f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">{n}</span>{ic("right", 18, CHEV)}</span>'
                  f'<span style="display: block; font-size: 13px; color: {MUTED};">{zone}</span>{rows}</button>', a)
    S = d['semana']; A = d['anio']
    anio = (''.join(pyear(n, z, ''.join(kv(k, v, s, pct, pace, tone) for k, v, s, pct, pace, tone in R), i < len(A) - 1, a) for i, (n, z, R, a) in enumerate(A))
            + f'<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">{d["anio_nota"]}</p>')
    semana = ''.join(person(x, i < len(S) - 1) for i, x in enumerate(S))
    team = p_sec('El equipo', ir(p_link('Revisión del lunes'), d['lunes']), p_seg(['Esta semana', 'El año'], 'El año' if d['vista'] == 'anio' else 'Esta semana') + (anio if d['vista'] == 'anio' else semana))
    Y = d['ayer']
    ayer = (f'<div style="margin: 14px 16px 0; padding: 4px 14px; border-radius: 12px; background: {CARD}; border: 1px solid {RULE}; display: flex; justify-content: space-between; '
            f'align-items: center; gap: 10px;"><p style="font-size: 14.5px;"><b>{Y[0]}:</b> {Y[1]}</p>{ir(p_link("Verlos"), Y[2])}</div>')
    body = p_top(d['buzon']) + band + (d['arriba'] if d.get('arriba') else '') + _urgente_tel(d['urgente'], d['calma']) + team + _salud_tel(d['salud']) + ayer + p_foot('Inicio', fab='Registrar')
    return d['titulo'], body


# ---------------- Inicio, computer ----------------
def _ps(nombre, zona, contactos, venta, crm, kpis, vencidas, nota='', a=''):
    return {'nombre': nombre, 'zona': zona, 'contactos': contactos, 'venta': venta, 'nota': nota, 'crm': crm, 'kpis': kpis, 'vencidas': vencidas, 'ir': a}


def _pa(nombre, zona, venta, crec, nuevas, perdidas, contactos, nota='', a=''):
    return {'nombre': nombre, 'zona': zona, 'venta': venta, 'nota': nota, 'crec': crec, 'nuevas': nuevas, 'perdidas': perdidas, 'contactos': contactos, 'ir': a}


INICIO_COMP = {
    'titulo': 'Inicio de Dirección, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección', 'fecha': 'Miércoles 16 de diciembre', 'hola': 'Hola, Eric',
    # label, value, a smaller "de N" after it, what it means, bar, pace, tone, where a tap leads
    'banda': [['Venta de diciembre', '$234,000', '', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57, None, ''],
              ['Venta del año', '$3,000,900', '', '94% de $3,200,000. El ritmo pide 95%: faltan $53,400.', 94, 95, None, ''],
              ['Contactos esta semana', '42', 'de 90', 'Al miércoles el ritmo pide 54. La semana pasada: 87.', 47, 60, None, ''],
              ['CRM de la semana', '1 de 3 al día', '', 'José Luis: 2 sin fecha. Daniel: 3 vencidas.', None, None, 'a', ''],
              ['Leads sin dueño', '3', '', 'El más viejo llegó hace 4 días.', None, None, 'r', '']],
    # the people to choose from (none for a rep, who sees only his own) and the one chosen
    'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'persona': 'Equipo',
    # title, what it is, tag, the tag's tone, the action and where it leads
    'urgente': [['Daniel va atrás: 9 contactos de 18 y 3 cuentas vencidas', 'Si el lunes sigue así, su semana cuesta 5% de la comisión de diciembre.', 'CRM', 'r', 'Ver su semana', ''],
                ['Lead sin dueño: Grupo Montaña, Monterrey', 'Lista de precios para 4 restaurantes en San Pedro. Valor estimado: $38,000.', '4 días', 'r', 'Asignar', ''],
                ['2 pedidos por confirmar: $28,600 fuera de la venta', 'A "Público en general", de José Luis. Le preguntaste ayer y no ha contestado.', 'Ventas', 'a', 'Ver los pedidos', ''],
                ['2 eventos por autorizar', 'Cata en Casa Olmo (José Luis) y capacitación en Ópalo (Carlos).', 'Eventos', 'a', 'Revisar', ''],
                ['Compromiso vencido: lista de precios 2027', 'Plan de 90 días. Era para el 15 de diciembre.', '1 día', 'a', 'Abrir el plan', '']],
    'calma': '', 'vista': 'semana', 'lunes': '', 'equipo': 'El equipo',
    # this week, one person a row: contacts and month sales are [figure, note, bar, pace] (without sales, None and a note), CRM is [tag, tone] or None, KPIs a number or None
    'semana': [_ps('José Luis', 'San Miguel, Bajío, Querétaro', ['14', 'de 18 al ritmo', 47, 60], ['$112,300', '70% de su meta', 70, 57], ['Faltan 2 fechas', 'a'], '86', '1'),
               _ps('Carlos', 'CDMX, Monterrey', ['19', 'de 18 al ritmo', 63, 60], ['$121,700', '68% de su meta', 68, 57], ['Al día', 'g'], '93', '4'),
               _ps('Daniel', 'Embajador en CDMX, cuentas de Ópalo', ['9', 'de 18 al ritmo', 30, 60], None, ['3 vencidas', 'r'], '55', '0', 'Sin meta de venta. Ópalo compra 2% menos que en 2025.'),
               _ps('Tito · casa', 'Eric y Diane', ['6', 'sin meta', None, None], ['$34,400', 'aparte del equipo', None, None], None, None, '0')],
    # the year: sales [figure, note, bar, pace] (without sales, None and a note), growth [figure, note, tone], new and lost accounts [count, note], contacts [figure, note, bar]; None reads "No aplica"
    'anio': [_pa('José Luis', 'San Miguel, Bajío, Querétaro', ['$1,284,600', '95% de su meta', 95, 95], ['+24%', 'las mismas cuentas, sin heredadas', 'g'], ['4', '$179,300 este año'], ['1', 'Café del Parque'], ['310', 'de 480', 65]),
             _pa('Carlos', 'CDMX, Monterrey', ['$1,716,300', '93% de su meta', 93, 96], ['+9%', 'las mismas cuentas, sin heredadas', 'g'], ['3', '$136,900 este año'], ['0', ''], ['269', 'de 480', 56]),
             _pa('Daniel', 'Embajador en CDMX', None, ['−2%', 'lo que compra Ópalo', 'r'], None, None, ['298', 'de 480', 62], 'Sin meta de venta'),
             _pa('Tito · casa', 'Eric y Diane', ['$412,000', 'aparte del equipo', None, None], None, None, None, ['88', 'sin meta', None])],
    'anio_nota': 'Los contactos del año cuentan desde el 31 de agosto, la primera semana registrada. La meta es de 30 por semana.',
    # yesterday: the day's name, its count, rows of [kind, who, account, what happened, where it was logged], the link under them and where it leads
    'ayer': {'titulo': 'Ayer', 'resumen': '17 contactos · 2 pedidos', 'enlace': 'Ver los 17', 'ir': '', 'vacio': '',
             'filas': [['Visita', 'Carlos', 'Bistró Lumbre, Roma Norte', 'Quieren el Chenin Blanc por copa desde enero. Cata el 22.', 'App'],
                       ['Pedido', 'José Luis', 'Rosa de Sal', '$13,600: Tinto Joven y Rosado.', 'Zoho'],
                       ['Llamada', 'Carlos', 'Norvin, Monterrey', 'Acepta la cata para restaurantes en enero; propone el 21.', 'App'],
                       ['Visita', 'José Luis', 'Cantina Los Arcos', 'Pidieron Rosado para Navidad, falta confirmar cajas.', 'Hoja']]},
    # what it is, the figures, the action and where it leads
    'salud': {'cuenta': '2 avisos', 'vacio': '', 'filas': [['6 clientes ya debían pedir', '$41,300 en pedidos esperados. José Luis 2, Carlos 4.', 'Verlos', ''],
                                                          ['6 saldos de más de 90 días', '$186,000. Carlos $135,900, José Luis $50,100.', 'Cobranza', '']]},
    # promotions in force or about to start: name and what to know; then where "Abrir" leads
    'promos': [['Bonificación 8%', 'termina el 31 de diciembre: 4 cuentas ya la ganaron y 6 están cerca.'], ['Cierres de inicio de año', 'empieza el 5 de enero. Carlos entrega la lista el 19.']],
    'promos_ir': '',
}
INICIO_COMP_ANIO = {**INICIO_COMP, 'titulo': 'Inicio de Dirección, vista del año, etapa 0', 'vista': 'anio'}


def inicio_comp(d=INICIO_COMP):
    # arriba / lado: Lo que pide Dirección (fg.pedidos_comp, fg.cumple_card), already drawn; with them the Inicio/Tareas switch goes.
    b = band(d['fecha'], None if d.get('arriba') else ['Inicio', 'Tareas'], 'Inicio',
             [ir(d_stat(l, f'{v} <span style="font-size: 17px; color: #c9c4b7;">{de}</span>' if de else v, s, pct, pace, tone=tono), a) for l, v, de, s, pct, pace, tono, a in d['banda']], kicker=d['hola'])
    U = d['urgente']
    urg = (urg_block('Urgente', len(U), [urg_item(t, s, chip(tag, k), ir(lnk(ac), a)) for t, s, tag, k, ac, a in U]) if U else
           f'<section style="border: 1px solid {GRNL}; background: {GRNT}; border-radius: 14px; padding: 14px 18px; display: flex; gap: 12px; align-items: center;">'
           f'<span style="width: 36px; height: 36px; border-radius: 50%; background: {GRN}; color: #fff; display: grid; place-items: center; flex: none;">{ic("check", 20)}</span>'
           f'<div><h2 style="font-size: 17px; font-weight: 700;">Nada urgente</h2><p style="font-size: 14px; color: {MUTED};">{d["calma"]}</p></div></section>')

    def cell(main, sub, pct=None, pace=None):
        return f'{num(main)} {mut(sub)}' + (pbar(pct, pace) if pct is not None else '')
    na = mut('No aplica')
    al = ['left', 'left', 'left', 'left', 'left', 'right']
    rows = [tr([ir(nm(x['nombre'], x['zona']), x['ir']), cell(*x['contactos']), cell(*x['venta']) if x['venta'] else mut(x['nota']),
                chip(x['crm'][0], x['crm'][1]) if x['crm'] else na, nw(f'{num(x["kpis"])} {mut("de 100")}') if x['kpis'] else na, x['vencidas']], al) for x in d['semana']]
    up = lambda t: f'<span class="num" style="color: {GRN}; font-weight: 700;">{t}</span>'
    dn = lambda t: f'<span class="num" style="color: {RED}; font-weight: 700;">{t}</span>'
    sub = lambda t: f'<div style="font-size: 13px; color: {MUTED};">{t}</div>'
    al2 = ['left', 'left', 'left', 'left', 'left', 'left']
    c2 = lambda main, st, pct=None, pace=None: num(main) + sub(st) + (pbar(pct, pace) if pct is not None else '')
    yrows = [tr([ir(nm(x['nombre'], x['zona']), x['ir']), c2(*x['venta']) if x['venta'] else mut(x['nota']),
                 (up(x['crec'][0]) if x['crec'][2] == 'g' else dn(x['crec'][0])) + sub(x['crec'][1]) if x['crec'] else na,
                 num(x['nuevas'][0]) + (sub(nw(x['nuevas'][1])) if x['nuevas'][1] else '') if x['nuevas'] else na,
                 num(x['perdidas'][0]) + (sub(x['perdidas'][1]) if x['perdidas'][1] else '') if x['perdidas'] else na, cell(*x['contactos'])], al2) for x in d['anio']]
    hd = (f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px 18px; flex-wrap: wrap; margin-bottom: 6px;">'
          f'<h2 style="font-size: 17px; font-weight: 700;">{d["equipo"]}</h2><div style="display: flex; align-items: center; gap: 18px; flex-wrap: wrap;">'
          f'{segl(["Esta semana", "El año"], "El año" if d["vista"] == "anio" else "Esta semana")}{ir(lnk("Abrir la revisión del lunes"), d["lunes"]) if d["personas"] else ""}</div></div>')
    tb = (table(['Persona', 'Venta del año', 'Crecimiento contra 2025', 'Cuentas nuevas', 'Dejaron de comprar', 'Contactos del año'], yrows, al2)
          + f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">{d["anio_nota"]}</p>'
          if d['vista'] == 'anio' else table(['Persona', 'Contactos', 'Venta del mes', 'CRM semanal', 'KPIs', 'Tareas vencidas'], rows, al))
    team = f'<section style="margin-top: 28px;">{hd}{tb}</section>'

    def fe(t, who, acc, txt, src):
        return (f'<li style="padding: 11px 0; border-bottom: 1px solid {RULE};"><div style="display: flex; justify-content: space-between; gap: 8px;">'
                f'<span style="font-size: 13px; color: {MUTED};"><b style="color: {INK};">{who}</b> · {t}</span>{chip(src, "n", True)}</div>'
                f'<p style="font-weight: 650; margin-top: 2px;">{acc}</p><p style="font-size: 14px; color: {MUTED};">{txt}</p></li>')

    def sl(t, s, a, to):
        return (f'<li style="padding: 11px 0; border-bottom: 1px solid {RULE}; display: flex; justify-content: space-between; gap: 12px; align-items: flex-start;">'
                f'<span style="min-width: 0;"><span style="display: block; font-weight: 650;">{t}</span><span style="display: block; font-size: 14px; color: {MUTED};">{s}</span></span>'
                f'<span style="flex: none; white-space: nowrap;">{ir(lnk(a), to)}</span></li>')
    cnt = lambda t: f'<span class="num" style="font-size: 14px; color: #655f56;">{t}</span>'
    ul = '<ul style="list-style: none; padding: 0; margin: -6px 0 0;">'
    txt = lambda t: f'<p style="font-size: 14.5px; margin-top: -8px; color: {MUTED};">{t}</p>'
    Y = d['ayer']; S = d['salud']; P = d['promos']
    feed = card(h2(Y['titulo'], cnt(Y['resumen'])) + (f'\n{ul}\n' + '\n'.join(fe(*f) for f in Y['filas']) + '\n</ul>' + (ir(lnk(Y['enlace']), Y['ir']) if Y['enlace'] else '') if Y['filas'] else '\n' + txt(Y['vacio'])))
    salud = card(h2('Salud de la cartera', cnt(S['cuenta'])) + '\n' + (ul + '\n' + '\n'.join(sl(*f) for f in S['filas']) + '\n</ul>' if S['filas'] else txt(S['vacio'])))
    promo = card(h2('Promociones', ir(lnk('Abrir'), d['promos_ir'])) + '\n' + ('\n'.join(
        f'<p style="font-size: 14.5px;{" margin-top: -8px;" if i == 0 else ""}"><b>{n}</b> {t}</p>' for i, (n, t) in enumerate(P)) if P else txt('Ninguna promoción vigente.')))
    gap = '<div style="height: 16px;"></div>'
    return pg(d['titulo'], 'Inicio', b, (filt(people(d['persona'], True, d['personas'])) if d['personas'] else '') + split((d['arriba'] + '<div style="height: 28px;"></div>' if d.get('arriba') else '') + urg + team, (d['lado'] + gap if d.get('lado') else '') + ('' if d.get('sin_ayer') else feed + gap) + salud + gap + promo), d['buzon'], d['quien'])


# ---------------- Buzón, phone ----------------
BUZON_TEL = {
    'buzon': 1, 'nueva': False,      # Dirección asks questions: her Buzón has the button for a new one
    # what waits: label, how many, what it is, tone
    'banda': ['Por responder', '1', 'Pregunta de Eric, de ayer.', 'r'],
    # the questions waiting for this person: who asked and when, the question, what is typed so far, what went wrong
    'abiertas': [{'k': '', 'de': 'Pregunta de Eric · ayer', 'texto': 'En Zoho hay $28,600 en pedidos a "Público en general" a tu nombre. ¿Son ventas o muestras? ¿A qué clientes van?', 'valor': '', 'error': ''}],
    'filtros': [['Todo', 6, 'n'], ['Preguntas', 1, 'r'], ['Notas', 3, 'n'], ['Avisos', 2, 'n']], 'filtro': 'Todo',
    # the message, from whom and when, its tag and tone, where a tap leads
    'filas': [['Bien: Rosa de Sal pidió $13,600', 'Nota de Eric · hoy', 'Nota', 'g', ''], ['Hotel Piedra Viva lleva 9 días vencido', 'Aviso de Spark · hoy', 'Aviso', 'a', ''],
              ['Esta semana: 14 contactos de 18 al ritmo', 'Aviso de Spark · hoy', 'Aviso', 'a', ''], ['La propuesta de Nube Baja la revisa Diane antes', 'Nota de Eric · lunes', 'Nota', 'n', ''],
              ['Semana del 7 al 13: tu CRM quedó al día', 'Nota de Eric · lunes', 'Nota', 'g', '']],
    'vacio': '',
}


def buzon_tel(d=BUZON_TEL):
    B = d['banda']
    band = p_band(p_title('Buzón'), p_stats(p_stat(B[0], B[1], B[2], tone=B[3]), flush=False))
    q = ''.join(
        f'<section{" data-k=" + _Q + str(x["k"]) + _Q if x["k"] else ""} style="margin: 16px 16px 0; border: 1px solid {REDL}; background: {REDT}; border-radius: 12px; padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px;">'
        f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {RED};">{x["de"]}</span>{chip("Por responder", "r")}</div>'
        f'<p style="font-weight: 600;">{x["texto"]}</p>'
        f'<label for="r{i + 1}" style="font-size: 14px; font-weight: 700;">Tu respuesta</label>'
        f'<textarea id="r{i + 1}" rows="3" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; resize: none;">{x["valor"]}</textarea>'
        + (f'<p role="alert" style="font-size: 13px; color: {RED}; margin-top: -4px;">{x["error"]}</p>' if x['error'] else '')
        + f'<div style="display: flex;">{btn("Responder", None, "pri", True)}</div></section>' for i, x in enumerate(d['abiertas']))
    chips = p_chips([(l, n, TONO[k]) for l, n, k in d['filtros']], d['filtro'], '18px 16px 2px')
    F = d['filas']
    lst = ('<div style="padding: 2px 16px 0;">' + (''.join(ir(p_row(t, s, chip(tag, k), i < len(F) - 1), a) for i, (t, s, tag, k, a) in enumerate(F)) if F else _vacio(d['vacio'])) + '</div>')
    nueva = f'<div style="display: flex; padding: 16px 16px 0;">{btn("Nueva pregunta", "plus", "sec", True)}</div>' if d['nueva'] else ''
    body = p_top(d['buzon']) + band + nueva + q + (d['arriba'] if d.get('arriba') else '') + chips + lst + p_foot(None)
    return 'Buzón del vendedor, final', body


# ---------------- Buzón, computer ----------------
def _m(cuando, quien, texto, que, tag, tono, sel=False, k=''):
    return {'k': k, 'cuando': cuando, 'quien': quien, 'texto': texto, 'que': que, 'tag': tag, 'tono': tono, 'sel': sel}


BUZON_COMP = {
    'panel': '',
    'titulo': 'Buzón de Dirección, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección',
    # label, value, what it means, tone
    'banda': [['Preguntas sin responder', '1', 'José Luis, desde ayer: los $28,600 a "Público en general".', 'r'], ['Avisos de hoy', '2', 'Daniel va atrás y hay un lead sin dueño hace 4 días.', 'a'],
              ['Respuesta a tus preguntas', '1.3 días', 'Promedio de diciembre. Noviembre: 2.6.', None], ['Notas que escribiste', '4', 'Esta semana. 3 para José Luis y 1 para Carlos.', None]],
    # Dirección asks questions and chooses whose messages to see; a rep sees his own
    'nueva': True, 'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel'], 'persona': 'Equipo',
    'filtros': [['Todo', 9, 'n'], ['Preguntas', 3, 'r'], ['Notas', 4, 'n'], ['Avisos', 2, 'a']], 'filtro': 'Todo',
    'nota': 'Lo que falta por responder primero; después, lo más reciente.', 'cabeza': 'De quién o para quién', 'vacio': '',
    'filas': [_m('Ayer', 'José Luis', '¿Los $28,600 a "Público en general" son ventas o muestras?', 'Pregunta tuya', 'Sin responder', 'r', True),
              _m('Hoy', 'Daniel', 'Va atrás: 9 contactos de 18 y 3 cuentas vencidas', 'Aviso de Spark', 'Aviso', 'a'),
              _m('Hoy', 'Sin dueño', 'Lead sin dueño hace 4 días: Grupo Montaña, Monterrey', 'Aviso de Spark', 'Aviso', 'a'),
              _m('Hoy', 'José Luis', 'Bien: Rosa de Sal pidió $13,600', 'Nota tuya', 'Nota', 'g'),
              _m('Ayer', 'Carlos', 'Bien: Bistró Lumbre quiere el Chenin Blanc por copa', 'Nota tuya', 'Nota', 'g'),
              _m('Lunes', 'Carlos', '¿Qué vinos van en los cierres de inicio de año?', 'Pregunta tuya', 'Respondida', 'g'),
              _m('Lunes', 'Daniel', '¿Por qué 3 cuentas quedaron sin próxima fecha?', 'Pregunta tuya', 'Respondida', 'g'),
              _m('Lunes', 'José Luis', 'La propuesta de Nube Baja la revisa Diane antes', 'Nota tuya', 'Nota', 'n'),
              _m('Lunes', 'José Luis', 'Semana del 7 al 13: tu CRM quedó al día', 'Nota tuya', 'Nota', 'g')],
    # the message chosen: what it is, the message in a tinted block [tone, heading, text], the answer when there is one (same shape), the quiet actions and the
    # main one [label, icon], facts as [what, value], the field to write to that person ({valor, error} or None), the field to answer ({valor, error} or None), two links
    'ficha': {'antes': 'Pregunta para José Luis · ayer, 17:20', 'titulo': 'Público en general', 'sub': 'Para hoy. Sin respuesta desde hace 1 día.',
              'bloque': ['r', 'Tu pregunta', 'En Zoho hay $28,600 en pedidos a "Público en general" a tu nombre. ¿Son ventas o muestras? ¿A qué clientes van?'], 'respuesta': None,
              'secs': ['Ver los 2 pedidos', 'Cambiar la pregunta'], 'principal': ['Recordarle por WhatsApp', 'wa'],
              'datos': [['La vio', 'Ayer a las 18:05, en el teléfono'], ['Cuenta en', 'Revisión del lunes: preguntas sin responder']],
              'nota': {'valor': '', 'error': ''}, 'responder': None, 'enlaces': ['Ver todo lo de José Luis', 'Quitar la pregunta']},
}
_TINTE = {'r': (REDT, REDL, RED), 'g': (GRNT, GRNL, GRN), 'a': (AMBT, AMBL, AMB), 'n': (GROUND, RULE, MUTED)}


def buzon_comp(d=BUZON_COMP):
    b = band('Buzón', None, None, [d_stat(l, v, s, tone=t) for l, v, s, t in d['banda']], right=btn('Nueva pregunta', 'plus') if d['nueva'] else '')
    f = filt(people(d['persona'], False, d['personas']) if d['personas'] else '', status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro']))
    al = ['left', 'left', 'left', 'left']
    rows = [tr([mut(nw(x['cuando'])), nw(x['quien']), nm(x['texto'], x['que']), chip(x['tag'], x['tono'])], al, sel=x['sel'], key=x['k']) for x in d['filas']]
    # arriba: what has to be answered right here (fg.por_confirmar, fg.piden_tareas), already drawn
    left = (d['arriba'] if d.get('arriba') else '') + f + hint(d['nota']) + (table(['Cuándo', d['cabeza'], 'Mensaje', 'Estado'], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>')
    F = d['ficha']
    if F:
        def blk(B):
            bg, bd, col = _TINTE[B[0]]
            return (f'<div style="padding: 12px 14px; border-radius: 12px; background: {bg}; border: 1px solid {bd};"><p style="font-size: 13px; font-weight: 700; color: {col};">{B[1]}</p>\n'
                    f'<p style="margin-top: 4px; font-weight: 600;">{B[2]}</p></div>')

        def campo(i, rot, C, ph, boton, kind):
            return (f'<div><label for="{i}" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">{rot}</label>\n'
                    f'<textarea id="{i}" rows="3"{" placeholder=" + _Q + ph + _Q if ph else ""} style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;">{C["valor"]}</textarea>'
                    + (f'<p role="alert" style="font-size: 13px; color: {RED}; margin-top: 6px;">{C["error"]}</p>' if C['error'] else '')
                    + f'\n<div style="display: flex; margin-top: 8px;">{btn(boton, None, kind, True)}</div></div>')
        P = [head_card(F['antes'], F['titulo'], F['sub']), blk(F['bloque'])]
        if F['respuesta']: P.append(blk(F['respuesta']))
        if F['responder']: P.append(campo('r1', 'Tu respuesta', F['responder'], '', 'Responder', 'pri'))
        if F['principal']: P.append(acts([(t, None) for t in F['secs']], (F['principal'][0], F['principal'][1])))
        elif F['secs']: P.append('<div style="display: flex; gap: 8px;">' + ''.join(btn(t, None, 'sec', True) for t in F['secs']) + '</div>')
        if F['datos']: P.append('<div>' + ''.join(kvd(k, v) for k, v in F['datos']) + '</div>')
        if F['nota']: P.append(campo('nt', 'Escribirle una nota', F['nota'], 'Lo que quieres que sepa', 'Mandar nota', 'sec'))
        E = F['enlaces']
        if E[0] or E[1]:
            P.append('<div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">' + (lnk(E[0]) if E[0] else '')
                     + (f'<a href="#" style="color: {MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">{E[1]}</a>' if E[1] else '') + '</div>')
        right = card('\n'.join(P))
    else:
        right = card_vacia('Ningún mensaje elegido', 'Elige un mensaje de la lista para verlo aquí.')
    return pg(d['titulo'], None, b, split(left, d['panel'] if d['panel'] else right), d['buzon'], d['quien'])


# ---------------- Cuentas: Seguimiento, phone ----------------
SEG_TEL = {
    'buzon': 1,
    # label, value, what it means, bar or None, tone or None
    'banda': [['Vencidas', '3', 'La semana pasada: 2. La más vieja: 9 días.', None, 'r'], ['Sin próxima fecha', '2', 'Cuentan para la regla del lunes.', None, 'a'],
              ['Seguimientos a tiempo en diciembre', '88%', 'Noviembre: 79%.', 88, None]],
    'filtros': [['Vencidas', 3, 'r'], ['Al día', 21, 'g'], ['Sin fecha', 2, 'a'], ['Principales', 15, 'n'], ['Todas', 26, 'n']], 'filtro': 'Vencidas',
    'nota': 'La más atrasada primero. Toca una cuenta para abrir su ficha.',
    # the account, what is next with it, the line under that, its tag and tone, where a tap leads
    'filas': [['Hotel Piedra Viva', 'Llevar muestras del Tempranillo Gran Reserva.', 'Último contacto hace 16 días · próximo pedido ~$14,800', '9 días', 'r', ''],
              ['Cantina Los Arcos', 'Confirmar el Rosado para Navidad.', 'Último contacto hace 12 días · próximo pedido ~$8,200', '4 días', 'r', ''],
              ['Hacienda Tres Cruces', 'Cerrar el vino de la boda del 9 de enero.', 'Último contacto hace 8 días · próximo pedido ~$10,700', '1 día', 'r', '']],
    'vacio': '', 'resto': '',
    # a line under the list about what is not in it: in bold, the rest, the link and where it leads; None for none
    'aparte': ['Hoy tocan 4 cuentas más.', 'Están en Al día.', 'Verlas', ''],
}


def seguimiento_tel(d=SEG_TEL):
    band = p_band(p_tabs(CT, 'Seguimiento'), p_stats(''.join(p_stat(l, v, t, pct, tone=k, first=i == 0) for i, (l, v, t, pct, k) in enumerate(d['banda']))))
    chips = p_chips([(l, n, TONO[k]) for l, n, k in d['filtros']], d['filtro'])
    F = d['filas']
    lst = ('<div style="padding: 2px 16px 0;">'
           # one column: the tag goes under the text with the account's details, not in a column of its own (Eric, 17 Dec)
        + (''.join(ir(p_row(n, nxt, '', i < len(F) - 1, extra=f'<span style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 4px;">{chip(due, k) if due else ""}{meta(m) if m else ""}</span>' if (due or m) else ''), a) for i, (n, nxt, m, due, k, a) in enumerate(F)) if F else _vacio(d['vacio']))
           + (p_link(d['resto']) if d['resto'] else '') + '</div>')
    A = d['aparte']
    nxt = (f'<div style="margin: 14px 16px 0; padding: 4px 14px; border-radius: 12px; background: {CARD}; border: 1px solid {RULE}; display: flex; '
           f'justify-content: space-between; align-items: center; gap: 10px;"><p style="font-size: 14.5px;"><b>{A[0]}</b> {A[1]}</p>{ir(p_link(A[2]), A[3])}</div>') if A else ''
    mz = (mezcla_bloque(d.get('mezcla')) if d.get('mezcla') else '') + (clientes_bloque(d.get('clientes')) if d.get('clientes') else '')      # live: prospección vs servicio, reorder and net growth
    body = p_top(d['buzon']) + band + mz + chips + p_hint(d['nota']) + lst + nxt + p_foot('Cuentas')
    return 'Seguimiento del vendedor, final', body


# ---------------- Cuentas: the card of an account, phone ----------------
_HIST = [['2 dic · Pedido · Zoho', '$14,800: 24 Chenin Blanc y 12 Rosado.'],
         ['30 nov · Visita · José Luis', 'Con Mariana y el chef. Quieren un tinto con más cuerpo para el menú de invierno; pidieron muestras.']]
FICHA_TEL = {
    'titulo': 'Ficha de cuenta, final', 'nombre': 'Hotel Piedra Viva', 'sub': 'San Miguel · Mariana Ruiz, compras',
    # tags: text and tone
    'etiquetas': [['Catalogado', 'n'], ['Copeo: Rosado', 'acc'], ['Encuesta: le toca', 'a']],
    # the quiet actions [label, icon] and whether this person may register a contact with the account
    'acciones': [['WhatsApp', 'wa'], ['Llamar', 'tel']], 'registrar': True,
    # what is next: tone, tag, text (None when the account has no next step)
    'sigue': ['r', 'Vencido desde el 7 dic', 'Llevar muestras del Tempranillo Gran Reserva para la carta de invierno.'],
    'promo': '<b>Bonificación 8%:</b> ya la ganó este trimestre. En enero ofrécele los cierres de inicio de año.',
    # figures: what, value, a note, the note's tone ('' muted, 'g', 'r')
    'numeros': [['Venta 2026', '$186,400', '+22% contra 2025', 'g'], ['Último pedido', '2 dic · $14,800', '', ''], ['Próximo pedido', '~$14,800', 'Hacia el 27 dic · pide cada 25 días', ''],
                ['Por cobrar', 'Al corriente', '', '']],
    # the latest first: [when, how, who] in one line, then what happened; and the link to the rest
    'historial': _HIST + [['18 nov · WhatsApp · José Luis', 'Confirmó que el Rosado se vende bien en la terraza.']], 'historial_mas': 'Ver los 14 contactos',
    # what it buys: the note beside the heading, rows of [name, amount], the largest, how an amount is written and how wide (None for none)
    'compra': {'cuenta': 'botellas en 2026', 'filas': [['Chenin Blanc', 96], ['Rosado', 60], ['Tinto Joven', 24]], 'tope': 96, 'fmt': '{}', 'w3': 36},
    # the directory: what, value, a note, 'a' when the value is missing
    'directorio': [['Compras', 'Mariana Ruiz', '', ''], ['Teléfono', '415 555 0100', '', ''], ['Correo', 'Falta', '', 'a'], ['Encuesta', 'Le toca', 'La última, el 14 sep: contenta', '']],
    'editar': True, 'pie': [['Enviar encuesta', 'mail'], ['Compartir ficha o lista de precios', 'wa']],
    # just after a contact was saved: what the bar at the bottom says, whether it can be undone, and whether it stays in view while the card scrolls
    'guardado': None,
}
FICHA_TEL_OK = {**FICHA_TEL, 'titulo': 'Contacto guardado, final', 'sigue': ['g', 'Viernes 18', 'Cata con el chef: llevar 2 tintos.'], 'promo': '', 'numeros': [],
                'historial': [['Hoy · WhatsApp · José Luis', 'Mariana confirma la cata el viernes con el chef. Llevo Tempranillo Gran Reserva y Tinto Joven Syrah.']] + _HIST,
                'historial_mas': 'Ver los 15 contactos', 'compra': None, 'directorio': [], 'pie': [],
                'guardado': {'texto': 'Contacto guardado. También quedó en tu hoja de Drive.', 'deshacer': True, 'fijo': False}}


def ficha_tel(d=FICHA_TEL):
    head = sheet_head('', d['nombre'], d['sub'], 26)
    tags = (f'<div style="padding: 8px 16px 0; display: flex; flex-wrap: wrap; gap: 6px;">' + ''.join(chip(t, k) for t, k in d['etiquetas']) + '</div>') if d['etiquetas'] else ''
    acts = ((f'<div style="padding: 12px 16px 0; display: flex; gap: 8px;">' + ''.join(btn(t, i, 'sec', True) for t, i in d['acciones']) + '</div>') if d['acciones'] else '') + (
        f'<div style="padding: 8px 16px 0; display: flex;">{btn("Registrar contacto", "plus", "pri", True, 48)}</div>' if d['registrar'] else '')
    S = d['sigue']
    if S:
        bg, bd, col = _TINTE[S[0]]
        nxt = (f'<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: {bg}; border: 1px solid {bd};">'
               f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {col};">Siguiente paso</span>{chip(S[1], S[0])}</div>'
               f'<p style="margin-top: 6px; font-weight: 600;">{S[2]}</p></div>')
    else:
        nxt = ''
    promo = (f'<div style="margin: 10px 16px 0; padding: 10px 14px; border-radius: 12px; background: {GRNT}; border: 1px solid {GRNL}; display: flex; gap: 10px; align-items: flex-start;">'
             f'{ic("sparkle", 20, GRN)}<p style="font-size: 14.5px;">{d["promo"]}</p></div>') if d['promo'] else ''
    N = d['numeros']
    nums = (f'<div style="margin: 14px 16px 0; border-top: 1px solid {RULE};">' + ''.join(p_kv(k, v, t, sub_color={'g': GRN, 'r': RED, '': MUTED}[c]) for k, v, t, c in N) + '</div>') if N else ''

    def ev(m, t):
        return (f'<li style="padding: 10px 0; border-bottom: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{m}</p>'
                f'<p style="font-size: 14.5px; margin-top: 1px;">{t}</p></li>')
    H = d['historial']
    hist = (f'<section style="padding: 16px 16px 0;">{p_h2("Historial")}' + (f'<ul style="list-style: none; padding: 0;">{"".join(ev(m, t) for m, t in H)}</ul>' if H else _vacio('Sin contactos registrados todavía.'))
            + (p_link(d['historial_mas']) if d['historial_mas'] else '') + '</section>')
    G = d['guardado']
    toast = (f'<div style="margin: auto 16px 14px; padding: 6px 4px 6px 14px; border-radius: 12px; background: {INK}; color: #f6f4ee; display: flex; align-items: center; gap: 10px; '
             f'box-shadow: 0 6px 18px rgba(38,31,26,.3);{" position: sticky; bottom: 14px; min-height: 56px;" if G["fijo"] else ""}">{ic("check", 20, "#9fd0a8")}<p style="flex: 1; font-size: 14.5px;">{G["texto"]}</p>'
             + ('<button type="button" style="min-height: 44px; padding: 0 10px; border: 0; background: transparent; color: #f6f4ee; font-weight: 700; text-decoration: underline;">Deshacer</button>' if G['deshacer'] else '')
             + '</div>') if G else ''
    C = d['compra']
    compra = (f'<section style="padding: 8px 16px 0;">{p_h2("Lo que compra", p_count(C["cuenta"]))}' + p_bars([(n, v) for n, v in C['filas']], C['tope'], C['fmt'], 110, C['w3']) + '</section>') if C else ''
    DI = d['directorio']
    datos = (f'<section style="padding: 16px 16px 0;">{p_h2("Directorio", p_link("Editar") if d["editar"] else "")}<div style="border-top: 1px solid {RULE};">'
             + ''.join(p_kv(k, f'<span style="color: {AMB};">{v}</span>' if c == 'a' else v, t, line=i < len(DI) - 1) for i, (k, v, t, c) in enumerate(DI)) + '</div></section>') if DI else ''
    P = d['pie']
    share = ('<div style="padding: 10px 16px 22px; display: flex; flex-direction: column; gap: 8px;">' + ''.join(f'<div style="display: flex;">{btn(t, i, "sec", True)}</div>' for t, i in P) + '</div>') if P else ''
    if G and not G['fijo']:
        return d['titulo'], p_sheet(d['nombre'], head + tags + acts + nxt + hist + toast)
    return d['titulo'], p_sheet(d['nombre'], head + tags + acts + (notas_bloque(d['hilo']) if d.get('hilo') else '') + nxt + promo + nums + hist + compra + datos + share + toast)


# ---------------- Cuentas: Seguimiento with the card of an account, computer ----------------
def _s(cuenta, persona, etapa, ultimo, sigue, pedido, estado, sel=False, k=''):
    return {'k': k, 'cuenta': cuenta, 'persona': persona, 'etapa': etapa, 'ultimo': ultimo, 'sigue': sigue, 'pedido': pedido, 'estado': estado, 'sel': sel}


SEG_COMP = {
    'panel': '', 'titulo': 'Seguimiento con la ficha abierta, final', 'buzon': 4, 'quien': 'Eric · Dirección',
    # label, value, what it means, bar or None, tone or None
    'banda': [['Cuentas del equipo', '75', 'José Luis 26 · Carlos 31 · Daniel 18.', None, None], ['Vencidas', '7', 'La semana pasada: 4. La más atrasada: 9 días.', None, 'r'],
              ['Sin próxima fecha', '5', 'Cuentan para la regla del lunes.', None, 'a'],
              ['En juego en las vencidas', '$43,500', 'Pedidos que tocan antes de un mes en 4 de las 7. De las otras 3, 2 aún no compran y 1 compra por Ópalo.', None, 'a'],
              ['Seguimientos a tiempo', '86%', 'En diciembre. Noviembre: 79%.', 86, None]],
    'personas': ['Equipo', 'José Luis', 'Carlos', 'Daniel'], 'persona': 'Equipo',
    'filtros': [['Vencidas', 7, 'r'], ['Al día', 63, 'g'], ['Sin fecha', 5, 'a'], ['Principales', 15, 'n'], ['Todas', 75, 'n']], 'filtro': 'Vencidas',
    'nota': 'La más atrasada primero. El próximo pedido sale de su ritmo y de su pedido promedio.', 'vacio': '',
    # the account and its stage, who carries it, the last contact, what is next, the next order [about how much, when, 'a' when it is late], the next contact [tag, tone]
    'filas': [_s('Hotel Piedra Viva', 'José Luis', 'Catalogado', 'hace 16 días · Visita', 'Llevar muestras del Tempranillo Gran Reserva.', ['~$14,800', 'hacia el 27 dic', ''], ['Vencida 9 días', 'r'], True),
              _s('Taquería Bruma', 'Daniel', 'Contacto inicial', 'hace 14 días · WhatsApp', 'Mandar la carta de vinos sugerida.', ['', 'aún no compra', ''], ['Vencida 7 días', 'r']),
              _s('Cantina Los Arcos', 'José Luis', 'Compra regular', 'hace 12 días · Visita', 'Confirmar el Rosado para Navidad.', ['~$8,200', 'hacia el 4 ene', ''], ['Vencida 4 días', 'r']),
              _s('Café Mareas', 'Daniel', 'En proceso', 'hace 5 días · WhatsApp', 'Volver a intentar; no contestó.', ['', 'aún no compra', ''], ['Vencida 3 días', 'r']),
              _s('Comedor Arena', 'Daniel', 'Catalogado', 'hace 11 días · Llamada', 'Revisar por qué Ópalo no ha resurtido.', ['', 'compra por Ópalo', ''], ['Vencida 2 días', 'r']),
              _s('Hacienda Tres Cruces', 'José Luis', 'Compra regular', 'hace 8 días · Llamada', 'Cerrar el vino de la boda del 9 de enero.', ['~$10,700', 'hacia el 29 dic', ''], ['Vencida 1 día', 'r']),
              _s('Mesón Tula, Condesa', 'Carlos', 'Catalogado', 'hace 9 días · Llamada', 'Enviar cotización de Chenin Blanc por caja.', ['~$9,800', 'ya le tocaba', 'a'], ['Vencida 1 día', 'r'])],
    # the account chosen (None for none): as on the phone, with the figures as [what, value, a note, the note's tone] and the links under it
    'ficha': {'antes': 'José Luis · San Miguel', 'nombre': 'Hotel Piedra Viva', 'sub': 'Mariana Ruiz, compras · 415 555 0100',
              'etiquetas': [['Catalogado', 'n'], ['Copeo: Rosado', 'acc'], ['Encuesta: le toca', 'a']], 'acciones': [['WhatsApp', 'wa'], ['Llamar', 'tel']], 'registrar': True,
              'sigue': ['r', 'Vencido desde el 7 dic', 'Llevar muestras del Tempranillo Gran Reserva para la carta de invierno.'], 'promo': '<b>Bonificación 8%:</b> ya la ganó este trimestre.',
              'numeros': [['Venta 2026', '$186,400', '+22% contra 2025', 'g'], ['Último pedido', '$14,800', '2 dic', ''], ['Próximo pedido', '~$14,800', 'hacia el 27 dic · pide cada 25 días', '']],
              'historial': [['2 dic · Pedido · Zoho', '$14,800: 24 Chenin Blanc y 12 Rosado.'], ['30 nov · Visita · José Luis', 'Quieren un tinto con más cuerpo para el menú de invierno; pidieron muestras.'],
                            ['14 sep · Encuesta · Dirección', 'Contenta. "Quisiéramos más capacitación al piso."']], 'historial_mas': 'Ver los 14 contactos',
              'enlaces': ['Ver su directorio', 'Cómo va la cuenta', 'Hacerle una tarea a José Luis'], 'guardado': ''},
}


def ficha_comp(F):
    def ev(m, t):
        return f'<li style="padding: 9px 0; border-bottom: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED};">{m}</p><p style="font-size: 14.5px;">{t}</p></li>'
    P = [(f'<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{F["antes"]}</p>\n'
          f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">{F["nombre"]}</h2>\n'
          f'<p style="font-size: 14px; color: {MUTED};">{F["sub"]}</p>\n'
          f'<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;">{"".join(chip(t, k) for t, k in F["etiquetas"])}</div></div>{icon_btn("x", "Cerrar", color=INK)}</div>')]
    if F['guardado']:
        P.append(f'<div role="status" style="padding: 10px 14px; border-radius: 12px; background: {GRNT}; border: 1px solid {GRNL}; display: flex; gap: 10px; align-items: center;">{ic("check", 20, GRN)}'
                 f'<p style="font-size: 14.5px; font-weight: 600;">{F["guardado"]}</p></div>')
    if F['registrar']: P.append(acts([(t, i) for t, i in F['acciones']], ('Registrar contacto', 'plus')))
    elif F['acciones']: P.append('<div style="display: flex; gap: 8px;">' + ''.join(btn(t, i, 'sec', True) for t, i in F['acciones']) + '</div>')
    if F.get('hilo'): P.append(notas_bloque(F['hilo']))      # live: notes on the account, right under its actions (fg.notas_bloque)
    S = F['sigue']
    if S:
        bg, bd, col = _TINTE[S[0]]
        P.append(f'<div style="padding: 12px 14px; border-radius: 12px; background: {bg}; border: 1px solid {bd};"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; font-weight: 700; color: {col};">Siguiente paso</span>{chip(S[1], S[0])}</div>\n'
                 f'<p style="margin-top: 6px; font-weight: 600;">{S[2]}</p></div>')
    if F['promo']:
        P.append(f'<div style="padding: 10px 14px; border-radius: 12px; background: {GRNT}; border: 1px solid {GRNL}; display: flex; gap: 10px; align-items: flex-start;">{ic("sparkle", 20, GRN)}<p style="font-size: 14.5px;">{F["promo"]}</p></div>')
    if F['numeros']:
        P.append(f'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">\n' + '\n'.join(
            f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">{k}</p><p class="num" style="font-size: 19px; font-weight: 700;">{v}</p>'
            + (f'<p style="font-size: 12.5px; color: {GRN if c == "g" else RED}; font-weight: 650;">{t}</p>' if c else f'<p style="font-size: 12.5px; color: {MUTED};">{t}</p>') + '</div>' for k, v, t, c in F['numeros']) + '</div>')
    H = F['historial']
    P.append(f'<div>{h2("Historial")}' + ('<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n' + '\n'.join(ev(m, t) for m, t in H) + '</ul>' if H else f'<p style="font-size: 14.5px; color: {MUTED};">Sin contactos registrados todavía.</p>')
             + (lnk(F['historial_mas']) if F['historial_mas'] else '') + '</div>')
    if F['enlaces']: P.append('<div style="display: flex; flex-wrap: wrap; gap: 4px 18px;">' + ''.join(lnk(t) for t in F['enlaces']) + '</div>')
    return card('\n'.join(P))


def seguimiento_comp(d=SEG_COMP):
    b = band('Cuentas', CT, 'Seguimiento', [d_stat(l, v, t, pct, tone=k) for l, v, t, pct, k in d['banda']])
    f = filt(people(d['persona'], False, d['personas']) if d['personas'] else '', status_tabs([(l, n, k) for l, n, k in d['filtros']], d['filtro']))
    al = ['left', 'left', 'left', 'left', 'right', 'left']
    rows = [tr([nm(x['cuenta'], x['etapa']), nw(x['persona']), mut(x['ultimo']), x['sigue'],
                (num(x['pedido'][0]) if x['pedido'][0] else '') + f'<div style="font-size: 13px; color: {AMB if x["pedido"][2] == "a" else MUTED}; white-space: nowrap;">{x["pedido"][1]}</div>',
                chip(x['estado'][0], x['estado'][1])], al, sel=x['sel'], key=x['k']) for x in d['filas']]
    mz = (mezcla_bloque(d.get('mezcla')) if d.get('mezcla') else '') + (clientes_bloque(d.get('clientes')) if d.get('clientes') else '')      # live: prospección vs servicio, reorder and net growth
    left = mz + f + hint(d['nota']) + (table(['Cuenta', 'Vendedor', 'Último contacto', 'Siguiente paso', 'Próximo pedido', 'Próximo contacto'], rows, al) if rows else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>')
    right = d['panel'] if d['panel'] else ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ninguna cuenta elegida', 'Elige una cuenta de la lista para ver su ficha.')
    return pg(d['titulo'], 'Cuentas', b, split(left, right), d['buzon'], d['quien'])


# ---------------- Registrar contacto: the one form with a layout of its own ----------------
MEDIOS = ['WhatsApp', 'Llamada', 'Visita', 'Correo']
QUEDO = ['Hizo pedido', 'Quiere muestra o cata', 'Lo va a pensar', 'No contestó', 'No por ahora']
PROXIMOS = ['Mañana', 'Viernes 18', 'En una semana', 'En dos semanas', 'Otra fecha', 'Cerrar la cuenta']
ETAPAS = ['Sin cambio', 'Contacto inicial', 'En proceso', 'Catalogado', 'Compra regular']
_MAS = 'Más detalles: tipo de visita, etapa, botellas, tiempo'
CONTACTO_TEL = {
    'titulo': 'Registrar contacto, final', 'cuenta': 'Hotel Piedra Viva', 'vivo': False,
    # '' while all is well; 'red' when there was no connection (the note stays and the button retries); anything else is what the server said
    'error': '', 'antes': '', 'cuando': 'Hoy, 11:40', 'medio': 'WhatsApp', 'quedo': 'Quiere muestra o cata',
    'nota': 'Mariana confirma la cata el viernes con el chef. Llevo Tempranillo Gran Reserva y Tinto Joven Syrah.', 'falta': '',
    'proximos': PROXIMOS, 'proximo': 'Viernes 18', 'otra': '', 'pista': 'Sin fecha, este contacto cuenta contra tu CRM de la semana.', 'sigue': 'Cata con el chef: llevar 2 tintos',
    # the details that stay folded: None while folded, else what each one holds
    'mas': None, 'pie': 'También queda en tu hoja de Drive.',
}
CONTACTO_TEL_ERR = {**CONTACTO_TEL, 'titulo': 'Registrar contacto sin conexión, final', 'error': 'red'}
# estimado: the minutes Spark puts when none are given, by how the contact was made, and the sentence that says so
_MAS_M = {'actividad': 'Cata / prueba de vino', 'actividades': None, 'etapa': 'Sin cambio', 'botellas': '', 'minutos': '', 'pausa': 'No', 'estimado': ['5', 'Si lo dejas vacío, Spark pone 5 min por un mensaje.']}
CONTACTO_TEL_MAS = {**CONTACTO_TEL, 'titulo': 'Registrar contacto con más detalles, etapa 0', 'mas': _MAS_M}


def _campo(d, k, html):
    # In the live app each field carries its key, so a tap or a keystroke knows whose it is. The canvas frames carry none.
    return html.replace('<div', f'<div data-campo="{k}"', 1) if d['vivo'] else html


def _mas(d, comp=False):
    M = d['mas']
    if not M:
        return (f'<button type="button" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: {INK}; font-weight: 650; display: inline-flex; align-items: center; gap: 6px; text-align: left;">'
                f'{ic("down", 18)}{_MAS}</button>')
    return (f'<button type="button" aria-expanded="true" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: {INK}; font-weight: 650; '
            f'display: inline-flex; align-items: center; gap: 6px; text-align: left;"><span style="display: inline-flex; transform: rotate(180deg);">{ic("down", 18)}</span>Menos detalles</button>'
            + _campo(d, 'actividad', ff.select('Qué fue', M['actividad'], False, '', M['actividades']))
            + _campo(d, 'etapa', ff.seg('Etapa de la cuenta', ETAPAS, M['etapa']))
            + _campo(d, 'botellas', ff.num('Botellas al mes que podría comprar', M['botellas'], 'botellas', 'Tu estimado', opt=True))
            + _campo(d, 'minutos', ff.num('Tiempo que te tomó, con el traslado', M['minutos'], 'min', M['estimado'][0], opt=True, hint=M['estimado'][1]))
            + _campo(d, 'pausa', ff.seg('Envíos pausados por cobranza', ['No', 'Sí, hasta que paguen'], M['pausa'])))


def _alerta(t):
    return f'<p role="alert" style="font-size: 13px; color: {RED}; margin-top: 8px;">{t}</p>' if t else ''


def contacto_tel(d=CONTACTO_TEL):
    err = ''
    if d['error'] == 'red':
        err = (f'<div style="margin: 12px 16px 0; padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL}; display: flex; gap: 10px; align-items: flex-start;">'
               f'{ic("nowifi", 20, RED)}<p style="font-size: 14.5px;"><b>Sin conexión. No se guardó.</b> Tu nota sigue aquí y se manda sola cuando vuelva la señal.</p></div>')
    elif d['error']:
        err = (f'<div role="alert" style="margin: 12px 16px 0; padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL};"><p style="font-size: 14.5px;"><b>No se guardó.</b> {d["error"]}</p></div>')
    cuando = f'<span style="font-size: 13px; color: {MUTED};">{d["cuando"]} · <a href="#" style="display: inline-block; padding: 15px 4px; margin: -15px -4px;">cambiar</a></span>'
    inner = (sheet_head('Registrar contacto', d['cuenta']) + err + f"""<div style="padding: 14px 16px 0; display: flex; flex-direction: column; gap: 18px;">
{d['antes']}{_campo(d, 'medio', f'<div>{lab("Cómo", cuando)}{seg_btns(MEDIOS, d["medio"])}</div>')}
{_campo(d, 'quedo', f'<div>{lab("Cómo quedó")}{seg_btns(QUEDO, d["quedo"])}</div>')}
{_campo(d, 'nota', f'<div><label for="nota" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué pasó</label>')}
<div style="position: relative;"><textarea id="nota" rows="3" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 48px 10px 12px; font: inherit; color: {INK}; resize: none;">{d['nota']}</textarea>
<button type="button" aria-label="Dictar" style="position: absolute; right: 2px; top: 2px; width: 44px; height: 44px; border: 0; background: transparent; color: {ACC}; display: grid; place-items: center;">{ic('mic', 20)}</button></div>{_alerta(d['falta'])}</div>
{_campo(d, 'proximo', f'<div>{lab("Próximo contacto")}{seg_btns(d["proximos"], d["proximo"])}')}
<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">{d['pista']}</p></div>{d['otra']}
{_campo(d, 'sigue', f'<div><label for="sig" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué sigue</label>')}
<input id="sig" value="{d['sigue']}" style="width: 100%; min-height: 46px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};"></div>
{_mas(d)}
</div>
<div style="margin-top: auto; padding: 12px 16px 16px;"><div style="display: flex; border-top: 1px solid {RULE}; padding-top: 12px;">{btn('Reintentar' if d['error'] == 'red' else 'Guardar', 'check', 'pri', True, 52)}</div>
<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: 8px;">{d['pie']}</p></div>""")
    return d['titulo'], p_sheet('Registrar contacto', inner)


CONTACTO_COMP = {**CONTACTO_TEL, 'medio': 'Llamada', 'nota': 'Mariana confirma la cata el viernes con el chef. José Luis lleva Tempranillo Gran Reserva y Tinto Joven Syrah.',
                 'pista': 'Sin fecha, este contacto cuenta contra su CRM de la semana.', 'pie': 'También queda en la hoja de Drive de José Luis.',
                 # on whose behalf (Dirección chooses; a rep registers his own, and the field is not there): the one chosen and the choices
                 'persona': 'José Luis', 'personas': None}


def contacto_comp(d=CONTACTO_COMP):
    inp = f'width: 100%; min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};'
    ops = ''.join(f'<option{" selected" if x == d["persona"] else ""}>{x}</option>' for x in d['personas']) if d['personas'] else f'<option>{d["persona"]}</option>'
    quien = (_campo(d, 'persona', f'<div><label for="q0" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">A nombre de</label><select id="q0" style="{inp}">{ops}</select></div>') + '\n') if d['persona'] else ''
    err = (f'<div role="alert" style="padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL};"><p style="font-size: 14.5px;"><b>No se guardó.</b> '
           f'{"Sin conexión. Tu nota sigue aquí y se manda sola cuando vuelva la señal." if d["error"] == "red" else d["error"]}</p></div>\n') if d['error'] else ''
    cuando = f'<span style="font-size: 13px; color: {MUTED};">{d["cuando"]} · <a href="#">cambiar</a></span>'
    return card(f"""<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Registrar contacto</p>
<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">{d['cuenta']}</h2></div>{icon_btn('x', 'Cerrar sin guardar', color=INK)}</div>
{err}{quien}{d['antes']}{_campo(d, 'medio', f'<div>{lab("Cómo", cuando)}{seg_btns(MEDIOS, d["medio"])}</div>')}
{_campo(d, 'quedo', f'<div>{lab("Cómo quedó")}{seg_btns(QUEDO, d["quedo"])}</div>')}
{_campo(d, 'nota', f'<div><label for="q1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué pasó</label>')}
<textarea id="q1" rows="3" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;">{d['nota']}</textarea>{_alerta(d['falta'])}</div>
{_campo(d, 'proximo', f'<div>{lab("Próximo contacto")}{seg_btns(d["proximos"], d["proximo"])}')}
<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">{d['pista']}</p></div>{d['otra']}
{_campo(d, 'sigue', f'<div><label for="q2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué sigue</label><input id="q2" value="{d["sigue"]}" style="{inp}"></div>')}
{_mas(d, True)}
<div style="display: flex; gap: 8px; border-top: 1px solid {RULE}; padding-top: 14px;">{btn('Reintentar' if d['error'] == 'red' else 'Guardar', 'check', 'pri', True, 48)}{btn('Cancelar', None, 'sec', False, 48)}</div>
<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: -6px;">{d['pie']}</p>""")


# ---------------- Registrar: the sheet (phone) and the menu (computer) the plus opens ----------------
_OTRAS = [['plus', 'Cliente o prospecto nuevo', 'Un lugar que vas a trabajar tú', False, ''], ['pin', 'Lead para alguien del equipo', 'Un lugar que conociste y quieres que otro siga', True, ''],
          ['cal', 'Evento', 'Una cata, capacitación o cena por autorizar', False, '']]
REGMENU_TEL = {
    'titulo': 'Registrar, final', 'bajo': 120, 'vivo': False, 'busca': '',
    # the heading over the accounts offered, and each one: name, what it is about, where a tap leads
    'rotulo': 'Te tocan hoy', 'cuentas': [['La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', ''], ['Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', ''],
                                          ['Rosa de Sal', 'Agradecer el pedido y ofrecer la capacitación de enero.', '']], 'vacio': '',
    # the other things that can be registered: icon, name, what it is, whether it is new, where a tap leads
    'otras': _OTRAS,
}
_CUENTAS_DIR = [['Mesón Tula, Condesa', 'Carlos · seguimiento vencido hace 1 día', ''], ['Hotel Piedra Viva', 'José Luis · seguimiento vencido hace 9 días', ''], ['Lone Star Vinos', 'Tito · casa · importador en Texas', '']]
_OTRAS_DIR = [['check', 'Tarea para alguien del equipo', 'Qué, quién y para cuándo', False, '']] + _OTRAS
REGMENU_TEL_DIR = {**REGMENU_TEL, 'titulo': 'Registrar de Dirección, final', 'bajo': 60, 'rotulo': 'Las últimas que abriste', 'cuentas': _CUENTAS_DIR, 'otras': _OTRAS_DIR}


def _busca(d, alto):
    campo = (f'<input id="busca" value="{d["busca"]}" placeholder="Buscar cuenta" autocomplete="off" style="flex: 1; min-width: 0; min-height: {alto - 2}px; border: 0; outline: 0; background: transparent; font: inherit; color: {INK};">'
             if d['vivo'] else '<span>Buscar cuenta</span>')
    return f'<label style="display: flex; align-items: center; gap: 8px; min-height: {alto}px; border: 1px solid {FIELD}; border-radius: 10px; padding: 0 12px; color: {MUTED};">{ic("search", 18)}{campo}</label>'


def registrar_menu_tel(d=REGMENU_TEL):
    def opt(icon, title, sub, new=False, line=True):
        tag = chip('Nuevo', 'acc') if new else ''
        return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; '
                f'padding: 12px 0; display: flex; align-items: center; gap: 12px; min-height: 60px;">'
                f'<span style="width: 40px; height: 40px; border-radius: 10px; background: {ACCT}; color: {ACC}; display: grid; place-items: center; flex: none;">{ic(icon, 20)}</span>'
                f'<span style="flex: 1; min-width: 0;"><span style="display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15.5px;">{title}{tag}</span>'
                f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{sub}</span></span>{ic("right", 18, CHEV)}</button>')
    C = d['cuentas']; O = d['otras']
    inner = (sheet_head('', 'Registrar')
             + f'<div style="padding: 12px 16px 0;"><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Contacto con una cuenta</p>'
             + _busca(d, 46)
             + f'<p style="font-size: 13px; color: {MUTED}; font-weight: 650; margin-top: 12px;">{d["rotulo"]}</p>'
             + (''.join(ir(p_row(n, t, '', i < len(C) - 1), a) for i, (n, t, a) in enumerate(C)) if C else _vacio(d['vacio']))
             + '</div>'
             + (f'<div style="margin-top: 14px; padding: 14px 16px 18px; border-top: 1px solid {RULE};"><p style="font-size: 14px; font-weight: 700;">Otra cosa</p>'
                + ''.join(ir(opt(i, t, u, n, k < len(O) - 1), a) for k, (i, t, u, n, a) in enumerate(O)) + '</div>' if O else ''))
    return d['titulo'], p_sheet('Registrar', inner, d['bajo'])


REGMENU_COMP = {**REGMENU_TEL, 'rotulo': 'Las últimas que abriste', 'cuentas': _CUENTAS_DIR, 'otras': _OTRAS_DIR, 'derecha': 24}      # derecha: how far from the right edge it hangs (under the Registrar button)


def registrar_menu_comp(d=REGMENU_COMP):
    # The menu under the Registrar button of the top bar: it goes right after the page's header.
    def acc(n, t, line=True):
        return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 9px 0; '
                f'display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 52px;"><span style="min-width: 0;"><b style="display: block; font-weight: 700;">{n}</b>'
                f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{t}</span></span>{ic("right", 18, CHEV)}</button>')

    def opt(icon, title, sub, new=False, line=True):
        tag = chip('Nuevo', 'acc') if new else ''
        return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; '
                f'padding: 10px 0; display: flex; align-items: center; gap: 12px; min-height: 56px;">'
                f'<span style="width: 36px; height: 36px; border-radius: 10px; background: {ACCT}; color: {ACC}; display: grid; place-items: center; flex: none;">{ic(icon, 18)}</span>'
                f'<span style="flex: 1; min-width: 0;"><span style="display: flex; align-items: center; gap: 8px; font-weight: 700;">{title}{tag}</span>'
                f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{sub}</span></span>{ic("right", 18, CHEV)}</button>')
    C = d['cuentas']; O = d['otras']
    return (f'<div style="position: relative; height: 0; z-index: 5;"><section role="dialog" aria-label="Registrar" style="position: absolute; top: -4px; right: {d["derecha"]}px; width: 400px; background: {GROUND}; '
            f'border: 1px solid {RULE}; border-radius: 14px; box-shadow: 0 14px 36px rgba(28,26,24,.3); padding: 16px 18px 8px;">'
            f'<p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Contacto con una cuenta</p>'
            + _busca(d, 44)
            + f'<p style="font-size: 13px; color: {MUTED}; font-weight: 650; margin-top: 12px;">{d["rotulo"]}</p>'
            + (''.join(ir(acc(n, t, i < len(C) - 1), a) for i, (n, t, a) in enumerate(C)) if C else _vacio(d['vacio']))
            + (f'<p style="font-size: 14px; font-weight: 700; margin-top: 14px; padding-top: 12px; border-top: 1px solid {RULE};">Otra cosa</p>'
               + ''.join(ir(opt(i, t, u, n, k < len(O) - 1), a) for k, (i, t, u, n, a) in enumerate(O)) if O else '')
            + '</section></div>')


def regmenu_marco():
    # The frame of the canvas: the menu open over the Final Inicio.
    html = _fd.inicio()
    i = html.index('</header>') + len('</header>')
    html = html[:i] + registrar_menu_comp() + html[i:]
    return html.replace('<title>Inicio de Dirección, final</title>', '<title>Registrar en computadora, el menú, etapa 0</title>')


SEG_COMP_REG = {**SEG_COMP, 'titulo': 'Registrar en computadora, el formulario en el lugar de la ficha, etapa 0', 'panel': contacto_comp()}


# ---------------- A form on the computer: the same fields as on the phone (ff), in the place of the card on the right ----------------
def forma_comp(antes, titulo, sub, campos, principal, nota='', icono='check', segundo=''):
    st = f'<p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">{sub}</p>' if sub else ''
    return card(f'<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{antes}</p>\n'
                f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">{titulo}</h2>{st}</div>{icon_btn("x", "Cerrar sin guardar", color=INK)}</div>\n'
                + '\n'.join(campos)
                + f'\n<div style="display: flex; gap: 8px; border-top: 1px solid {RULE}; padding-top: 14px;">{btn(principal, icono, "pri", True, 48)}{btn(segundo, None, "sec", False, 48) if segundo else ""}{btn("Cancelar", None, "sec", False, 48)}</div>'
                + (f'\n<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: -6px;">{nota}</p>' if nota else ''))


# ---------------- What no frame holds (see ENSAYOS in marcos.py) ----------------
def ensayo():
    nada = {'cuenta': 'Sin avisos', 'vacio': 'Nada', 'filas': []}
    inicio_tel({**INICIO_TEL, 'urgente': [], 'calma': 'Nada', 'hoy': {'cuenta': '0 cuentas', 'vacio': 'Nada', 'enlace': '', 'ir': '', 'filas': []},
                'tareas': {'enlace': '', 'ir': '', 'vacio': 'Nada', 'filas': []}, 'salud': nada,
                'banda': [['Contactos', '0 de 30', '', None, None, 'r', '#/x']], 'anio': [['Venta del año', '$0', '', None, None, 'r', '#/x']]})
    inicio_tel({**INICIO_TEL, 'urgente': [['a', 'b', 'c', 'r', '#/x']], 'hoy': {'cuenta': '1', 'vacio': '', 'enlace': '', 'ir': '', 'filas': [['a', 'b', 'c', 'g', '#/x']]},
                'tareas': {'enlace': 'Ver', 'ir': '#/x', 'vacio': '', 'filas': [_t('a', 'b', 'Hoy', 'a', k='7')]}, 'salud': {'cuenta': '1', 'vacio': '', 'filas': [['a', 'b', '#/x']]}})
    for v in ('semana', 'anio'):
        inicio_dir_tel({**INICIO_DIR_TEL, 'vista': v, 'urgente': [], 'calma': 'Nada', 'semana': [], 'anio': [], 'salud': nada, 'lunes': '#/x', 'ayer': ['El lunes', 'Nada', '#/x']})
        inicio_dir_tel({**INICIO_DIR_TEL, 'vista': v, 'semana': [_p('a', 'b', 0, 0, 0, 0, '', 0, 0, 'Al día', 'g', 'Sin meta', '#/x')], 'anio': [['a', 'b', [['k', 'v', '', None, None, None]], '#/x']]})
        inicio_comp({**INICIO_COMP, 'vista': v, 'urgente': [], 'calma': 'Nada', 'personas': [], 'semana': [], 'anio': [], 'salud': {'cuenta': '', 'vacio': 'Nada', 'filas': []},
                     'ayer': {'titulo': 'Ayer', 'resumen': '', 'enlace': '', 'ir': '', 'vacio': 'Nada', 'filas': []}, 'promos': [], 'promos_ir': '#/x', 'lunes': '#/x'})
        inicio_comp({**INICIO_COMP, 'vista': v, 'sin_ayer': True, 'persona': 'a', 'personas': ['Equipo', 'a'], 'urgente': [['a', 'b', 'c', 'r', 'd', '#/x']],
                     'banda': [['a', '1', 'de 2', 'b', None, None, 'g', '#/x']], 'semana': [_ps('a', 'b', ['1', 'c', None, None], None, None, None, '0', 'nota', '#/x')],
                     'anio': [_pa('a', 'b', None, None, None, None, ['1', 'c', None], 'nota', '#/x')],
                     'ayer': {'titulo': 'Ayer', 'resumen': '1', 'enlace': 'Ver', 'ir': '#/x', 'vacio': '', 'filas': [['a', 'b', 'c', 'd', 'e']]},
                     'salud': {'cuenta': '1', 'vacio': '', 'filas': [['a', 'b', 'c', '#/x']]}})
    seguimiento_tel({**SEG_TEL, 'filas': [], 'vacio': 'Nada', 'aparte': None, 'resto': ''})
    seguimiento_tel({**SEG_TEL, 'filas': [['a', 'b', '', '', 'g', '#/x'], ['a', '', 'm', 'Hoy', 'a', '']], 'resto': 'Ver más', 'aparte': ['a', 'b', 'c', '#/x'], 'banda': [['a', '1', 'b', None, None]]})
    ficha_tel({**FICHA_TEL, 'etiquetas': [], 'acciones': [], 'registrar': False, 'sigue': None, 'promo': '', 'numeros': [['a', 'b', 'c', 'r'], ['a', 'b', '', '']], 'historial': [], 'historial_mas': '', 'compra': None,
               'directorio': [], 'editar': False, 'pie': []})
    ficha_tel({**FICHA_TEL, 'sigue': ['n', 'a', 'b'], 'editar': False, 'compra': {'cuenta': 'a', 'filas': [['2026', 10], ['2025', 0]], 'tope': 10, 'fmt': '${:,}', 'w3': 72},
               'guardado': {'texto': 'Guardado', 'deshacer': False, 'fijo': True}})
    ficha_tel({**FICHA_TEL, 'sigue': ['a', 'a', 'b'], 'guardado': {'texto': 'Guardado', 'deshacer': True, 'fijo': True}})
    F2 = SEG_COMP['ficha']
    seguimiento_comp({**SEG_COMP, 'personas': [], 'filas': [], 'vacio': 'Nada', 'ficha': None})
    seguimiento_comp({**SEG_COMP, 'filas': [_s('a', 'b', '', 'c', '', ['', '', ''], ['Sin fecha', 'a'], False, 'x')],
                      'ficha': {**F2, 'etiquetas': [], 'acciones': [['Llamar', 'tel']], 'registrar': False, 'sigue': None, 'promo': '', 'numeros': [['a', 'b', 'c', 'r'], ['a', 'b', '', '']], 'historial': [],
                                'historial_mas': '', 'enlaces': [], 'guardado': 'Contacto guardado.'}})
    seguimiento_comp({**SEG_COMP, 'ficha': {**F2, 'acciones': [], 'registrar': False, 'numeros': [], 'sigue': ['g', 'a', 'b']}})
    V = {**REGMENU_COMP, 'vivo': True, 'busca': 'ho', 'cuentas': [['a', 'b', '#/x']], 'otras': [['check', 'a', 'b', True, '#/x']]}
    registrar_menu_tel(V); registrar_menu_comp(V); registrar_menu_tel({**V, 'cuentas': [], 'otras': [], 'vacio': 'Nada'}); registrar_menu_comp({**V, 'cuentas': [], 'otras': [], 'vacio': 'Nada'})
    C = {**CONTACTO_TEL, 'vivo': True, 'antes': '<div>x</div>', 'otra': '<div>y</div>', 'falta': 'Falta', 'medio': '', 'quedo': '', 'proximo': '', 'nota': '', 'sigue': ''}
    contacto_tel(C); contacto_tel({**C, 'error': 'No se pudo'}); contacto_tel({**C, 'error': 'red', 'mas': {**_MAS_M, 'actividades': ['Seguimiento', 'Cata / prueba de vino'], 'botellas': '12', 'minutos': '30', 'pausa': 'Sí, hasta que paguen'}})
    K = {**CONTACTO_COMP, 'vivo': True, 'antes': '<div>x</div>', 'otra': '<div>y</div>', 'falta': 'Falta'}
    contacto_comp({**K, 'persona': '', 'error': 'red'}); contacto_comp({**K, 'personas': ['José Luis', 'Carlos'], 'error': 'No', 'mas': {**_MAS_M, 'actividades': ['Seguimiento']}})
    tareas_tel({**TAREAS_TEL, 'vencidas': [], 'grupos': [], 'resto': ''})
    tareas_comp({**TAREAS_COMP, 'filas': [], 'ficha': None})
    P = forma_comp('a', 'b', 'c', ['<div>d</div>', '<div>e</div>'], 'Guardar', 'f') + forma_comp('a', 'b', '', [], 'Guardar') + forma_comp('a', 'b', '', [], 'Guardar', '', 'check', 'Otro')
    tareas_comp({**TAREAS_COMP, 'panel': P}); buzon_comp({**BUZON_COMP, 'panel': P})
    tarea_tel({**TAREA_TEL, 'admin': True}); tarea_tel({**TAREA_TEL, 'hecha': True, 'nota': 'x'}); tarea_tel({**TAREA_TEL, 'error': 'x', 'cuenta': '', 'detalle': ''})
    buzon_tel({**BUZON_TEL, 'abiertas': [], 'filas': [], 'vacio': 'Nada', 'nueva': True})
    buzon_tel({**BUZON_TEL, 'abiertas': [{'k': '7', 'de': 'a', 'texto': 'b', 'valor': 'c', 'error': 'd'}, {'k': '8', 'de': 'a', 'texto': 'b', 'valor': '', 'error': ''}], 'filas': [['a', 'b', 'c', 'g', '#/x']]})
    buzon_comp({**BUZON_COMP, 'nueva': False, 'personas': [], 'filas': [], 'vacio': 'Nada', 'ficha': None})
    F = BUZON_COMP['ficha']
    buzon_comp({**BUZON_COMP, 'filas': [_m('a', 'b', 'c', 'd', 'e', 'g', False, '7')], 'ficha': {**F, 'respuesta': ['g', 'Su respuesta', 'x'], 'secs': [], 'principal': None, 'datos': [], 'nota': None,
                                                                                             'responder': {'valor': 'x', 'error': 'y'}, 'enlaces': ['', '']}})
    buzon_comp({**BUZON_COMP, 'ficha': {**F, 'secs': ['Reabrir'], 'principal': None, 'nota': {'valor': 'x', 'error': 'y'}, 'enlaces': ['', 'Quitar']}})
