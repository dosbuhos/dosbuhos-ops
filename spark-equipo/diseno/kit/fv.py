# Screens that take their data. Fed its sample (the default of its argument) each one is its frame of the canvas, to the
# letter: marcos.py draws the frame from here, so the proof is that the references do not change. Fed what the app reads
# from /api/data (public/n/paginas.js) it is the live screen.
from fl import *
from fp import camp
from phone import seg_btns, lab
from desk import band, split, table, tr, card, nm
from fd import pg, filt, hint, mut, sbtn
from fs import card_vacia

TONO = {'n': MUTED, 'acc': ACC, 'r': RED, 'g': GRN}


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
    camps = ('<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; align-items: center;">'
             + ''.join(f'<button type="button" style="min-height: 36px; padding: 0 12px; border-radius: 18px; border: 1px solid {INK if t == d["campana"] else RULE}; '
                       f'background: {INK if t == d["campana"] else "transparent"}; color: {"#f6f4ee" if t == d["campana"] else INK}; font-size: 13.5px; font-weight: 600;">{t}</button>'
                       for t in d['campanas'])
             + '</div>')
    pr = {'Alta': chip('Alta', 'acc'), 'Normal': mut('Normal'), 'Baja': chip('Baja', 'n')}
    rows = [tr([chip(x['cuando'], x['tono']), nm(x['titulo']), x['quien'], mut(x['campana']), pr[x['prioridad']]], sel=x['sel'], key=x['k']) for x in d['filas']]
    left = f + camps + hint(d['nota']) + table(['Para cuándo', 'Tarea', 'De quién es', 'Campaña', 'Prioridad'], rows)
    F = d['ficha']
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
    L.append('</div>')
    principal = btn('Reabrir', None, 'sec', True, 52) if d['hecha'] else btn('Marcar hecha', 'check', 'pri', True, 52)
    L.append(f'<div style="margin-top: auto; padding: 14px 16px 18px;"><div style="display: flex; border-top: 1px solid {RULE}; padding-top: 14px;">{principal}</div></div>')
    return 'Tarea abierta, final', p_sheet('Tarea', sheet_head(d['antes'], d['titulo']) + '\n'.join(L))
