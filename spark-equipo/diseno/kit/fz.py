# Plan on real data: the 90-day plan, the events, promotions and strategy, and the Monday review. Each screen takes what
# it shows as an argument; the sample of the canvas is its default, so the frame it draws does not change.
from fl import *
from desk import band, wrap, split, table, tr, card, nm, lnk
from fd import pg, filt, hint, mut, nw, num, sbtn, sec_h, PT
from r3 import head_card, kv
from fs import card_vacia
from fq import PT_REP, PT_DIR, rows
from fp import meta
from fv import ir
from fx import _s, _stats, flechas

_GUARDADO = f'<div role="status" style="padding: 10px 14px; border-radius: 12px; background: {GRNT}; border: 1px solid {GRNL}; color: {GRN}; font-weight: 650;">'


def _aviso(F):
    # What a card says after a save, or when the server refused it.
    if F['error']: return f'<div role="alert" style="padding: 10px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL}; color: {RED}; font-weight: 650;">{F["error"]}</div>'
    return _GUARDADO + F['guardado'] + '</div>' if F['guardado'] else ''


def _botones(B):
    # The buttons of a card, side by side: each one [text, icon or None, 'pri' | 'sec'].
    return f'<div style="display: flex; gap: 8px; flex-wrap: wrap;">{"".join(btn(t, i, k) for t, i, k in B)}</div>' if B else ''


def _enlaces(E):
    return ('<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">' + ''.join(ir(lnk(t), a) for t, a in E) + '</div>') if E else ''


def _pagina(d, banda, cuerpo, alto):
    # The page of a computer screen of Plan. Two of its frames (the plan and the events) were drawn on the first page template
    # (lib.doc, with the height of its preview): they keep it, so their reference does not move. The app only takes the body out of it.
    return doc(d['titulo'], d_top('Plan', d['buzon'], d['quien']) + banda + wrap(cuerpo), 1366, alto, page=True)


# ---------------- Plan de 90 días, computer ----------------
def _c(titulo, quien, mide, cuando, k, sel=False, clave=''):
    # a commitment: what, whose, how it is measured, for when [text, tone], and which one it is (data-k in the app)
    return {'titulo': titulo, 'quien': quien, 'mide': mide, 'cuando': cuando, 'k': k, 'sel': sel, 'clave': clave}


PLAN_COMP = {
    'titulo': 'Plan de 90 días, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': PT, 'boton': 'Agregar compromiso',
    'banda': [_s('Compromisos', '46', '1 dic al 28 feb'), _s('Hechos', '18 <span style="font-size: 17px; color: #c9c4b7;">de 46</span>', 'A esta altura el plan pide 16', 39, 35),
              _s('Vencidos', '3', 'Semana pasada: 5'), _s('Vencen en siete días', '5', '2 son de Dirección')],
    'filtros': [['Vencidos', 3, 'r'], ['Esta semana', 5, 'a'], ['Después', 20, 'n'], ['Hechos', 18, 'g']], 'filtro': 'Esta semana',
    'personas': ['Todos', 'Dirección', 'José Luis', 'Carlos', 'Daniel'], 'persona': 'Todos', 'pista': '', 'vacio': '', 'resto': '',
    'filas': [_c('Presupuesto 2027 por persona y plaza', 'Dirección', 'Metas 2027 en Spark antes del 1 de enero', 'Hoy', 'a', True),
              _c('Lista de restaurantes de lujo en San Miguel', 'José Luis', '15 lugares con comprador', 'Vie 18', 'n'),
              _c('3 catas virtuales con vino enviado', 'Carlos', '3 catas con fecha y vino entregado', 'Vie 18', 'n'),
              _c('Propuesta de cierres de inicio de año', 'Carlos', 'Vinos, precio y a quién', 'Sáb 19', 'n'),
              _c('Separar en Zoho las muestras de CDMX', 'Dirección', 'Almacén CDMX con cada muestra', 'Dom 20', 'n')],
    # the card: who and where, what, its facts [name, value], its buttons, a note under them [title, text] or None, and quiet links
    'ficha': {'antes': 'Dirección · Plan de 90 días', 'nombre': 'Presupuesto 2027 por persona y plaza', 'guardado': '', 'error': '',
              'datos': [['Se mide', 'Metas 2027 cargadas en Spark antes del 1 de enero; lista de precios en Materiales'], ['Para cuándo', '<b>Hoy</b>, 16 dic'], ['Avance', 'José Luis y Carlos listos; falta Daniel y la plaza de Querétaro']],
              'botones': [['Marcar hecho', 'check', 'pri'], ['Cambiar fecha', 'cal', 'sec']], 'nota': ['Notas de la revisión del lunes', '14 dic: se mueve a hoy; Diane revisa precios de exportación.'], 'enlaces': []},
}


def plan_ficha_comp(F):
    P = [head_card(F['antes'], F['nombre'])]
    av = _aviso(F)
    if av: P.append(av)
    P.append(''.join(kv(k, v) for k, v in F['datos']))
    if F['botones']: P.append(_botones(F['botones']))
    N = F['nota']
    if N: P.append(f'<div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{N[0]}</p><p style="font-size: 14.5px; margin-top: 4px;">{N[1]}</p></div>')
    if F['enlaces']: P.append(_enlaces(F['enlaces']))
    return card('\n'.join(P))


def plan_comp(d=PLAN_COMP):
    b = band('Plan de 90 días', d['pestanas'], 'Plan de 90 días', _stats(d['banda']), right=btn(d['boton'], 'plus') if d['boton'] else '')
    quienes = (f'<span style="width: 1px; height: 28px; background: {RULE};"></span>{status_tabs([(n, "", "n") for n in d["personas"]], d["persona"])}') if d['personas'] else ''
    f = (f'<div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 12px;">'
         f'{status_tabs([(l, n, k) for l, n, k in d["filtros"]], d["filtro"])}{quienes}</div>')
    filas = [tr([nm(x['titulo']), x['quien'], f'<span style="color: {MUTED};">{x["mide"]}</span>', chip(x['cuando'], x['k'])], sel=x['sel'], key=x['clave']) for x in d['filas']]
    left = (f + (hint(d['pista']) if d['pista'] else '') + (table(['Compromiso', 'De quién', 'Se mide', 'Para cuándo'], filas) if filas else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>')
            + (lnk(d['resto']) if d['resto'] else ''))
    right = d['panel'] if d['panel'] else plan_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ningún compromiso elegido', 'Elige un compromiso de la lista para ver cómo se mide y marcarlo.')
    return _pagina(d, b, split(left, right), 900)


# ---------------- Plan de 90 días, phone ----------------
_CH = {'n': MUTED, 'a': AMB, 'g': GRN, 'r': RED}
PLAN_TEL = {
    'titulo': 'Plan de 90 días en teléfono, etapa 0', 'buzon': 4, 'pestanas': PT_DIR, 'periodo': '1 de diciembre al 28 de febrero',
    # label, value, what it means, bar and pace or None, tone or None
    'banda': [['Hechos', '18 de 46', 'A esta altura el plan pide 16.', 39, 35, None], ['Vencidos', '3', 'La semana pasada: 5.', None, None, 'r'], ['Vencen en siete días', '5', '2 son de Dirección.', None, None, 'a']],
    'filtros': [['Vencidos', 3, 'r'], ['Esta semana', 5, 'a'], ['Después', 20, 'n'], ['Hechos', 18, 'g']], 'filtro': 'Esta semana',
    'personas': ['Todos', 'Dirección', 'José Luis', 'Carlos', 'Daniel'], 'persona': 'Todos',
    'pista': 'El que vence primero arriba. El círculo lo marca hecho; el texto abre el compromiso.', 'vacio': '', 'boton': 'Agregar compromiso',
    # each commitment: what, whose and how it is measured, for when, its tone, and which one it is (data-k in the app)
    'filas': [['Presupuesto 2027 por persona y plaza', 'Dirección · se mide: metas 2027 en Spark antes del 1 de enero', 'Hoy', 'a', ''],
              ['Lista de restaurantes de lujo en San Miguel', 'José Luis · se mide: 15 lugares con comprador', 'Vie 18', 'n', ''],
              ['3 catas virtuales con vino enviado', 'Carlos · se mide: 3 catas con fecha y vino entregado', 'Vie 18', 'n', ''],
              ['Propuesta de cierres de inicio de año', 'Carlos · se mide: vinos, precio y a quién', 'Sáb 19', 'n', ''],
              ['Separar en Zoho las muestras de CDMX', 'Dirección · se mide: almacén CDMX con cada muestra', 'Dom 20', 'n', '']],
}


def plan_tel(d=PLAN_TEL):
    band_ = p_band(p_title('Plan de 90 días', d['periodo']), p_tabs(d['pestanas'], '90 días'),
                   p_stats(''.join(p_stat(l, v, t, pct, pace, tone=k, first=i == 0) for i, (l, v, t, pct, pace, k) in enumerate(d['banda']))))
    chips = (p_chips([(l, n, _CH[k]) for l, n, k in d['filtros']], d['filtro'])
             + (p_chips([(n, '', MUTED) for n in d['personas']], d['persona'], '6px 16px 2px') if d['personas'] else ''))
    L = d['filas']
    lst = rows(*[p_check(t, s, due, k, line=i < len(L) - 1, key=c) for i, (t, s, due, k, c) in enumerate(L)]) if L else f'<p style="color: {MUTED}; padding: 18px 16px 0;">{d["vacio"]}</p>'
    add = f'<div style="padding: 14px 16px 0; display: flex;">{btn(d["boton"], "plus", "sec", True, 48)}</div>' if d['boton'] else ''
    body = p_top(d['buzon']) + band_ + chips + p_hint(d['pista']) + lst + add + p_foot(None)
    return d['titulo'], body


# ---------------- Eventos, computer ----------------
def _e(nombre, pide, fecha, costo, venta, sel=False, clave=''):
    # an event: its name, who asks for it, its day, the wine and what it costs, the sale expected, and which one it is (data-k in the app)
    return {'nombre': nombre, 'pide': pide, 'fecha': fecha, 'costo': costo, 'venta': venta, 'sel': sel, 'clave': clave}


PASOS_EV = ['Se pide con números, 15 días antes: a quién va, cuántos, botellas y venta esperada.', 'Venta esperada de al menos 3 veces el costo del vino.',
            'Dirección autoriza; las botellas salen como pedido en $0 en Zoho.', 'A los 7 días: nombres, fotos, botellas usadas y pedidos que salieron.']
EVENTOS_COMP = {
    'titulo': 'Eventos, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': PT, 'boton': 'Pedir un evento',
    'banda': [_s('Por autorizar', '2', 'La más vieja: hace 2 días'), _s('Botellas en eventos, diciembre', '54', 'Presupuesto del mes: 72', 75, 52),
              _s('Venta atribuida a eventos', '$86,200', '2026. Por cada $1 en vino de evento: $4.10 en venta'), _s('Sin resultado reportado', '1', 'Se reporta 7 días después')],
    'filtros': [['Por autorizar', 2, 'a'], ['Autorizados', 3, 'n'], ['Por reportar', 1, 'r'], ['Cerrados', 14, 'g']], 'filtro': 'Por autorizar', 'vacio': '',
    'filas': [_e('Cata para el piso de Casa Olmo', 'José Luis', 'Jue 7 ene', '8 botellas · $2,400', '$18,000', True), _e('Capacitación en Ópalo para 3 restaurantes', 'Carlos', 'Mar 12 ene', '12 botellas · $3,600', '$42,000')],
    'pasos': PASOS_EV,
    # the card: who asked and when, the event, its day; three figures [name, value, what it means, tone 'g' | 'r' | '']; its facts; its buttons; quiet links
    'ficha': {'antes': 'José Luis · pidió el lunes 14', 'nombre': 'Cata para el piso de Casa Olmo', 'sub': 'Jueves 7 de enero, 17:00 · 14 meseros y 2 capitanes', 'guardado': '', 'error': '',
              'celdas': [['Costo del vino', '$2,400', '8 botellas', ''], ['Venta esperada', '$18,000', '7.5 veces el costo', 'g'], ['Casa Olmo 2026', '$64,300', 'Catalogado', '']],
              'datos': [['Vinos', 'Chenin Blanc, Rosado, Tinto Joven, Tempranillo Gran Reserva'], ['Objetivo', 'Que el piso venda por copa el Chenin Blanc y el Rosado']],
              'botones': [['Autorizar', 'check', 'pri'], ['Pedir cambios', None, 'sec'], ['No autorizar', None, 'sec']], 'enlaces': []},
}
_TONO_C = {'g': GRN, 'r': RED}


def _celda_ev(l, v, s, k):
    col = f'{_TONO_C[k]}; font-weight: 650' if k else MUTED
    return (f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">{l}</p><p class="num" style="font-size: 19px; font-weight: 700;">{v}</p>'
            f'<p style="font-size: 12.5px; color: {col};">{s}</p></div>')


def evento_ficha_comp(F):
    P = [head_card(F['antes'], F['nombre'], F['sub'])]
    av = _aviso(F)
    if av: P.append(av)
    if F['celdas']:
        P.append(f'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">\n'
                 + '\n'.join(_celda_ev(l, v, s_, k) for l, v, s_, k in F['celdas']) + '</div>')
    if F['datos']: P.append(''.join(kv(k, v) for k, v in F['datos']))
    if F['botones']: P.append(_botones(F['botones']))
    if F['enlaces']: P.append(_enlaces(F['enlaces']))
    return card('\n'.join(P))


def _pasos_comp(L):
    lis = ''.join(('\n' if i % 2 == 0 else '') + f'<li>{t}</li>' for i, t in enumerate(L))
    return (f'''<section style="margin-top: 26px;">{h2('Cómo se autoriza un evento')}
<ol style="margin: 8px 0 0; padding-left: 20px; font-size: 14.5px; color: {MUTED}; display: flex; flex-direction: column; gap: 4px;">{lis}</ol></section>''')


def eventos_comp(d=EVENTOS_COMP):
    b = band('Eventos', d['pestanas'], 'Eventos', _stats(d['banda']), right=btn(d['boton'], 'plus') if d['boton'] else '')
    f = f'<div style="margin-bottom: 12px;">{status_tabs([(l, n, k) for l, n, k in d["filtros"]], d["filtro"])}</div>'
    al = ['left', 'left', 'left', 'left', 'right']
    filas = [tr([nm(x['nombre']), x['pide'], x['fecha'], f'<span class="num">{x["costo"]}</span>', f'<span class="num">{x["venta"]}</span>'], al, sel=x['sel'], key=x['clave']) for x in d['filas']]
    left = f + (table(['Evento', 'Pide', 'Fecha', 'Vino y costo', 'Venta esperada'], filas) if filas else f'<p style="color: {MUTED}; padding: 18px 0;">{d["vacio"]}</p>') + (_pasos_comp(d['pasos']) if d['pasos'] else '')
    right = d['panel'] if d['panel'] else evento_ficha_comp(d['ficha']) if d['ficha'] else card_vacia('Ningún evento elegido', 'Elige un evento de la lista para ver qué pide y qué se espera de él.')
    return _pagina(d, b, split(left, right), 1000)


# ---------------- Eventos, phone ----------------
EVENTOS_TEL = {
    'titulo': 'Eventos del vendedor, etapa 0', 'buzon': 1, 'pestanas': PT_REP,
    # label, value, what it means, bar or None, tone or None
    'banda': [['Por autorizar', '1', 'La pediste el lunes 14. Dirección contesta en 2 días.', None, 'a'], ['Botellas en eventos, diciembre', '18 de 24', 'Tu presupuesto del mes.', 75, None],
              ['Venta atribuida a tus eventos', '$31,400', 'En 2026. Por cada $1 en vino de evento: $4.30 en venta.', None, None]],
    # what waits for the person: what, why, its tag [text, tone], where a tap leads
    'resolver': [['Falta el resultado de la capacitación en Hacienda Tres Cruces', 'Fue el 4 de diciembre. Se reporta a los 7 días: quiénes fueron, fotos, botellas y pedidos.', ['5 días tarde', 'r'], '']],
    'filtros': [['Por autorizar', 1, 'a'], ['Autorizados', 1, 'n'], ['Por reportar', 1, 'r'], ['Cerrados', 5, 'g']], 'filtro': 'Por autorizar', 'vacio': '',
    # each event: its name, its day with the wine and the cost, its state [text, tone], the sale expected, where a tap leads
    'filas': [['Cata para el piso de Casa Olmo', 'Jue 7 ene · 8 botellas · $2,400', ['Por autorizar', 'a'], 'Venta esperada $18,000: 7.5 veces el costo', '']],
    'boton': 'Pedir un evento', 'pasos': PASOS_EV,
}


def eventos_tel(d=EVENTOS_TEL):
    band_ = p_band(p_title('Plan'), p_tabs(d['pestanas'], 'Eventos'), p_stats(''.join(p_stat(l, v, t, pct, tone=k, first=i == 0) for i, (l, v, t, pct, k) in enumerate(d['banda']))))
    R = d['resolver']
    urg = p_block('Por resolver', len(R), ''.join(ir(p_row(t, s_, chip(c[0], c[1]), line=i < len(R) - 1), a) for i, (t, s_, c, a) in enumerate(R))) if R else ''
    chips = p_chips([(l, n, _CH[k]) for l, n, k in d['filtros']], d['filtro'])
    L = d['filas']
    lst = rows(*[ir(p_row(t, s_, chip(c[0], c[1]), i < len(L) - 1, extra=meta(x) if x else ''), a) for i, (t, s_, c, x, a) in enumerate(L)]) if L else f'<p style="color: {MUTED}; padding: 18px 16px 0;">{d["vacio"]}</p>'
    pasos = ''.join(f'<li>{t}</li>' for t in d['pasos'])
    como = p_sec('Cómo se autoriza un evento', '',
                 f'<ol style="margin: 4px 0 0; padding-left: 20px; font-size: 14.5px; color: {MUTED}; display: flex; flex-direction: column; gap: 6px;">{pasos}</ol>', 22) if d['pasos'] else ''
    pedir = f'<div style="padding: 16px 16px 0; display: flex;">{btn(d["boton"], "plus", "sec", True, 48)}</div>' if d['boton'] else ''
    body = p_top(d['buzon']) + band_ + urg + chips + lst + pedir + como + p_foot(None)
    return d['titulo'], body


# ---------------- Promociones y estrategia, computer ----------------
ESTRATEGIA_COMP = {
    'titulo': 'Promociones y estrategia, final', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': PT,
    'banda': [_s('Promociones e iniciativas', '1 y 4', 'Bonificación 8% hasta el 31 dic. Iniciativas: copeo, catas virtuales, Monterrey y Querétaro.'),
              _s('Presupuesto de ventas 2026', '$3,000,900', '94% de $3,200,000. El ritmo pide 95%.', 94, 95), _s('Metas 2027 cargadas', '2 de 2', 'José Luis y Carlos. Suman $3,590,000: +20%.', 100)],
    # each promotion: its name, the offer, a line of dates and where it stands, the links after it, its state [text, tone], which one it is (data-k in the app)
    'promos': {'boton': 'Agregar promoción', 'vacio': '', 'filas': [
        ['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', '1 oct al 31 dic · la autorizó Eric el 28 sep · 4 cuentas ya la ganaron y 6 están cerca', ['Ver los términos'], ['Vigente', 'g'], ''],
        ['Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021 y Malbec 2020.', '5 ene al 15 feb · por autorizar · Carlos propone la lista el 19 dic', ['Ver los términos'], ['En preparación', 'a'], '']]},
    # each initiative: its name, what it is after, who is in it, the links after that, how far it is, its bar, which one it is; None for no section
    'iniciativas': {'boton': 'Agregar iniciativa', 'filas': [
        ['Copeo: que nos sirvan por copa', 'Meta: 20 cuentas al 31 de marzo. Hoy 14 nos sirven, 5 están propuestas y 2 lo mencionaron en una nota y falta confirmar.', 'José Luis 6 · Carlos 5 · Daniel 3', ['Ver cuentas y tareas'], '14 de 20', 70, ''],
        ['Catas virtuales', 'Carlos: 3 catas con el vino enviado antes del 31 de diciembre.', 'Carlos', ['Ver cuentas y tareas'], '1 de 3', 33, ''],
        ['Monterrey con Norvin', 'Cata para 8 grupos de restaurantes de San Pedro, el 21 de enero.', 'Carlos', ['Ver cuentas y tareas'], 'En marcha', 50, ''],
        ['Querétaro: distribuidor y 10 restaurantes', 'Comida en la bodega en enero y un distribuidor en la plaza al 31 de marzo.', 'José Luis', ['Ver cuentas y tareas'], 'En marcha', 25, '']]},
    # each goal: what, its tag [text, tone], which one it is; None for no section
    'metas': {'boton': 'Agregar meta', 'vacio': '', 'filas': [['3 distribuidores nuevos con pedido', ['1 de 3 · 31 ene', 'a'], ''], ['9 lugares de primer nivel en San Miguel', ['6 de 9 · 28 feb', 'n'], ''], ['Un distribuidor en Querétaro', ['En proceso · 31 mar', 'n'], '']]},
    # the budget by person: who and where, the goal, what was sold, how it compares [text, tone]
    'presupuesto': {'titulo': 'Presupuesto 2027 por persona', 'enlace': ['Ver 2026 mes por mes en Ventas', ''], 'titulos': ['Persona', 'Meta 2027', 'Vendido 2026', 'Crecimiento'],
                    'filas': [['José Luis', 'San Miguel, Bajío, Querétaro', '$1,550,000', '$1,284,600', ['+21%', 'g']], ['Carlos', 'CDMX, Monterrey, Caribe, Los Cabos', '$2,040,000', '$1,716,300', ['+19%', 'g']],
                              ['Tito · casa', 'Eric y Diane', 'Sin meta', '$412,000', ['Aparte', 'n']]]},
    # the documents: its name, what it is, which one it is (data-k in the app)
    'docs': {'boton': 'Agregar documento', 'vacio': '', 'nota': 'Cada documento nace visible solo para Dirección; tú decides cuál ve el equipo.',
             'filas': [['Diagnóstico del equipo de ventas', 'Estructura y ruta · nov 2026', ''], ['Reglas de comisión y del CRM', 'Vigente desde el 7 dic · visible para el equipo', ''], ['Plan comercial 2027', 'Borrador · solo Dirección', '']]},
}


def _dk(k):
    return f' data-k="{k}"' if k else ''


def _despues(E):
    # the links at the end of a line of facts
    return ''.join(f' · <a href="#">{t}</a>' for t in E)


def estrategia_comp(d=ESTRATEGIA_COMP):
    b = band('Promociones y estrategia', d['pestanas'], 'Promociones y estrategia', _stats(d['banda']))
    PR = d['promos']
    promos = ''.join(f'<div{_dk(c)} style="display: flex; gap: 16px; padding: 14px 0; border-bottom: 1px solid {RULE}; align-items: flex-start;"><div style="flex: 1;"><p style="font-weight: 700;">{t}</p>'
                     f'<p style="color: {MUTED}; font-size: 14.5px;">{x}</p><p style="font-size: 13.5px; margin-top: 4px;">{f}{_despues(E)}</p></div>{chip(e[0], e[1])}</div>' for t, x, f, E, e, c in PR['filas'])
    if not PR['filas']: promos = f'<p style="color: {MUTED}; padding: 12px 0;">{PR["vacio"]}</p>'
    left = f'<section>{sec_h("Promociones", sbtn(PR["boton"]) if PR["boton"] else "")}{promos}</section>'
    IN = d['iniciativas']
    if IN:
        inic = ''.join(f'<div{_dk(c)} style="display: flex; gap: 16px; padding: 13px 0; border-bottom: 1px solid {RULE}; align-items: flex-start;"><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{t}</p>'
                       f'<p style="color: {MUTED}; font-size: 14.5px;">{x}</p><p style="font-size: 13.5px; margin-top: 4px;">{q}{_despues(E)}</p></div>'
                       f'<div style="flex: 0 0 150px;"><p class="num" style="font-weight: 700; text-align: right;">{pr}</p><div style="margin-top: 6px;">{sbar(pc_, None, ACC, RULE, 6)}</div></div></div>' for t, x, q, E, pr, pc_, c in IN['filas'])
        left += f'<section style="margin-top: 28px;">{sec_h("Iniciativas", sbtn(IN["boton"]) if IN["boton"] else "")}{inic}</section>'
    ME = d['metas']
    if ME:
        metas = ''.join(f'<li{_dk(c)} style="display: flex; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid {RULE};"><span>{t}</span>{chip(e[0], e[1])}</li>' for t, e, c in ME['filas'])
        left += (f'<section style="margin-top: 28px;">{sec_h("Metas", sbtn(ME["boton"]) if ME["boton"] else "")}'
                 + (f'<ul style="list-style: none; padding: 0;">{metas}</ul>' if ME['filas'] else f'<p style="color: {MUTED}; padding: 12px 0;">{ME["vacio"]}</p>') + '</section>')
    PP = d['presupuesto']
    if PP:
        al = ['left', 'right', 'right', 'left']
        filas = [tr([nm(n, z), num(m, False), num(v, False), chip(c[0], c[1])], al) for n, z, m, v, c in PP['filas']]
        left += f'<section style="margin-top: 28px;">{sec_h(PP["titulo"], ir(lnk(PP["enlace"][0]), PP["enlace"][1]) if PP["enlace"] else "")}' + table(PP['titulos'], filas, al) + '</section>'
    DO = d['docs']
    docs = ''.join(f'<li{_dk(c)} style="padding: 10px 0; border-bottom: 1px solid {RULE}; display: flex; gap: 10px; align-items: center;">{ic("doc", 20, MUTED)}<div style="flex: 1;"><p style="font-weight: 650;">{t}</p>'
                   f'<p style="font-size: 13px; color: {MUTED};">{x}</p></div></li>' for t, x, c in DO['filas'])
    right = card(f'{h2("Documentos de estrategia", sbtn(DO["boton"]) if DO["boton"] else "")}'
                 + (f'<ul style="list-style: none; padding: 0; margin: -8px 0 0;">{docs}</ul>' if DO['filas'] else f'<p style="color: {MUTED};">{DO["vacio"]}</p>')
                 + (f'<p style="font-size: 13px; color: {MUTED};">{DO["nota"]}</p>' if DO['nota'] else ''))
    return pg(d['titulo'], 'Plan', b, split(left, d['panel'] if d['panel'] else right), d['buzon'], d['quien'])


# ---------------- Promociones y estrategia, phone ----------------
ESTRATEGIA_TEL = {
    'titulo': 'Promociones y estrategia del vendedor, etapa 0', 'buzon': 1, 'pestanas': PT_REP, 'pestana': 'Promociones y estrategia',
    # label, value, what it means, bar or None
    'banda': [['Promoción vigente', 'Bonificación 8%', 'Termina el 31 de diciembre. 2 cuentas tuyas ya la ganaron y 2 están cerca.', None], ['Tu meta 2027', '$1,550,000', '+21% sobre lo vendido en 2026.', None],
              ['Nos sirven por copa', '14 de 20', 'Meta del equipo al 31 de marzo. 6 son tuyas.', 70]],
    # each promotion: its name, the offer, its dates, its state [text, tone], where a tap leads
    'promos': {'cuenta': '2', 'vacio': '', 'filas': [['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', '1 oct al 31 dic', ['Vigente', 'g'], ''],
                                                    ['Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021 y Malbec 2020.', '5 ene al 15 feb · la lista sale el 19 dic', ['En preparación', 'a'], '']]},
    # each initiative: its name, what it is after, how far it is, its bar; None for no section
    'iniciativas': {'titulo': 'Iniciativas en las que estás', 'cuenta': '2', 'filas': [
        ['Copeo: que nos sirvan por copa', 'Meta: 20 cuentas al 31 de marzo. Hoy nos sirven 14; 6 son tuyas y tienes 2 propuestas.', '14 de 20', 70],
        ['Querétaro: distribuidor y 10 restaurantes', 'Comida en la bodega en enero y un distribuidor en la plaza al 31 de marzo.', 'En marcha', 25]]},
    # each goal: what, for when, its tag [text, tone]; None for no section
    'metas': {'cuenta': '2 tuyas', 'filas': [['9 lugares de primer nivel en San Miguel', 'Al 28 de febrero.', ['6 de 9', 'n']], ['Un distribuidor en Querétaro', 'Al 31 de marzo.', ['En proceso', 'n']]]},
    # the documents: its name, what it is, where a tap leads
    'docs': {'cuenta': '1', 'filas': [['Reglas de comisión y del CRM', 'Vigente desde el 7 de diciembre.', '']], 'nota': 'Aquí aparece lo que Dirección comparte con el equipo.'},
}


def _ini_tel(t, x, pr, pc_, line=True):
    return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
            f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span style="font-weight: 700; font-size: 15.5px;">{t}</span>'
            f'<span class="num" style="font-weight: 700; white-space: nowrap;">{pr}</span></span>'
            f'<span style="display: block; margin: 7px 0 6px;">{sbar(pc_, None, ACC, RULE, 6)}</span>'
            f'<span style="display: block; font-size: 14px; color: {MUTED};">{x}</span></button>')


def estrategia_tel(d=ESTRATEGIA_TEL):
    band_ = p_band(p_title('Plan'), p_tabs(d['pestanas'], d['pestana']), p_stats(''.join(p_stat(l, v, t, pct, first=i == 0) for i, (l, v, t, pct) in enumerate(d['banda']))))
    PR = d['promos']; L = PR['filas']
    body = p_top(d['buzon']) + band_ + p_sec('Promociones', p_count(PR['cuenta']) if PR['cuenta'] else '',
                                             ''.join(ir(p_row(t, x, chip(e[0], e[1]), i < len(L) - 1, extra=meta(f) if f else ''), a) for i, (t, x, f, e, a) in enumerate(L)) if L else f'<p style="color: {MUTED};">{PR["vacio"]}</p>')
    IN = d['iniciativas']
    if IN:
        L = IN['filas']
        body += p_sec(IN['titulo'], p_count(IN['cuenta']), ''.join(_ini_tel(t, x, pr, pc_, i < len(L) - 1) for i, (t, x, pr, pc_) in enumerate(L)), 22)
    ME = d['metas']
    if ME:
        L = ME['filas']
        body += p_sec('Metas', p_count(ME['cuenta']), ''.join(p_row(t, x, chip(e[0], e[1]), i < len(L) - 1) for i, (t, x, e) in enumerate(L)), 22)
    DO = d['docs']
    if DO:
        L = DO['filas']
        body += p_sec('Documentos', p_count(DO['cuenta']) if DO['cuenta'] else '', ''.join(ir(p_row(t, x, '', i < len(L) - 1), a) for i, (t, x, a) in enumerate(L))
                      + (f'<p style="font-size: 13px; color: {MUTED}; margin-top: 4px;">{DO["nota"]}</p>' if DO['nota'] else ''), 22)
    return d['titulo'], body + p_foot(None)


# ---------------- Revisión del lunes, computer ----------------
_PUNTOS_JL = [['Nube Baja pide propuesta de carta', 'Entregarla antes del viernes; Diane revisa los vinos.', 'Ya es tarea de José Luis · vie 18', []],
              ['3 cuentas pidieron en noviembre y no en diciembre', 'Café Arriero, Vinoteca Salto y Mercado 33: llamada esta semana.', '', [['Hacer tarea', True], ['Visto', False]]],
              ['Hotel Piedra Viva lleva 9 días vencido', 'Quedó de llevar muestras del Tempranillo Gran Reserva.', '', [['Hacer tarea', True], ['Visto', False]]]]
_DECIDIR = [['Daniel: la semana no quedó al día', '22 contactos de 30 y 3 cuentas vencidas al cierre del lunes. La regla le descuenta 5% de diciembre.', ['CRM', 'r'], [['Confirmar el 5%', True], ['Ver su CRM', False]], ''],
            ['Lista de precios 2027', 'Compromiso de Dirección en el plan. Era para el 15 de diciembre.', ['Vencido 1 día', 'r'], [['Hecho', True], ['Mover fecha', False]], ''],
            ['Reglas de custodia firmadas por cada vendedor', 'Compromiso de Dirección, con contador y abogado. Era para el 30 de noviembre.', ['Vencido 15 días', 'r'], [['Hecho', True], ['Mover fecha', False]], '']]
_VENCEN = [['Presupuesto 2027 por persona y plaza', 'Dirección', 'Hoy', 'a', ''], ['Lista de restaurantes de lujo', 'José Luis', 'Vie 18', 'n', ''], ['3 catas virtuales con vino enviado', 'Carlos', 'Vie 18', 'n', ''],
           ['Propuesta de cierres de inicio de año', 'Carlos', 'Sáb 19', 'n', ''], ['Separar en Zoho las muestras de CDMX', 'Dirección', 'Dom 20', 'n', '']]
_NUMEROS = [['Venta de noviembre y diciembre', '$550,900', '83% de $665,000 al 31 dic. El ritmo pide 78%.', 83, 78, None], ['Registro al corriente', '2 de 3', 'Meta: 3 de 3 al 31 dic. Falta Daniel.', None, None, 'a'],
            ['Vencido de más de 90 días', '$186,000', 'Meta: menos de $100,000. Hace un mes: $243,300.', None, None, 'r'], ['Distribuidores nuevos con pedido', '1 de 3', 'Meta al 31 ene. Lo actualizas tú.', 33, None, None],
            ['San Miguel, lugares de primer nivel', '6 de 9', 'Meta al 28 feb. Lo actualizas tú.', 67, None, None]]
LUNES_COMP = {
    'titulo': 'Revisión del lunes, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '', 'pestanas': PT, 'semana': 'Semana del 7 al 13 dic', 'antes': True, 'despues': True,
    'banda': [_s(l, v, t, pct, pace, k) for l, v, t, pct, pace, k in _NUMEROS],
    # the steps of the meeting [name, how many, tone], and a note beside them
    'pasos': [['Los números', 0, ''], ['Para decidir', 3, 'r'], ['Persona por persona', 8, 'n'], ['Acuerdos y cierre', 3, 'n']], 'nota': 'Media hora. Spark la preparó el martes a las 7:30.',
    # what waits for a decision: what, why, its tag [text, tone], its buttons [text, whether it is the main one], which one it is (data-k in the app)
    'decidir': _DECIDIR,
    # person by person: name, zone, the figures of the week [name, value, a line under it, a tone when the value is a tag], how many points, and, open, the points to go through
    'personas': {'sub': 'Semana del 7 al 13 de diciembre', 'filas': [
        {'nombre': 'José Luis', 'zona': 'San Miguel, Bajío', 'k': '', 'puntos': '3 puntos',
         'celdas': [['Contactos', '31 de 30', '', ''], ['CRM semanal', 'Al día', '2 de 2 en dic', 'g'], ['Calidad', '78', '', ''], ['Dic contra ritmo', '+$20,900', '', ''], ['Capacitaciones', '1 de 2', '', ''], ['Tareas', '1 vencida', '4 de 5 a tiempo', ''], ['Preguntas', '1', 'sin responder', '']],
         # the line about quality [bold, text, link], the points [what, why, a tag when it is already someone's task, or its buttons], and the links under them
         'abierta': {'calidad': ['Calidad 78:', 'notas claras; faltan siguientes pasos con fecha.', 'Corregir'], 'puntos': _PUNTOS_JL, 'enlaces': [['Ver sus tareas: 1 vencida, 5 esta semana', ''], ['Ver su semana', '']]}},
        {'nombre': 'Carlos', 'zona': 'CDMX, Monterrey', 'k': '', 'puntos': '2 puntos', 'abierta': None,
         'celdas': [['Contactos', '34 de 30', '', ''], ['CRM semanal', 'Al día', '2 de 2 en dic', 'g'], ['Calidad', '84', '', ''], ['Dic contra ritmo', '+$18,800', '', ''], ['Capacitaciones', '2 de 2', '', ''], ['Tareas', '4 vencidas', '5 de 6 a tiempo', ''], ['Preguntas', '0', 'al corriente', '']]},
        {'nombre': 'Daniel', 'zona': 'Embajador, CDMX', 'k': '', 'puntos': '3 puntos', 'abierta': None,
         'celdas': [['Contactos', '22 de 30', '', ''], ['CRM semanal', 'No al día', '1 de 2 en dic', 'r'], ['Calidad', '61', '', ''], ['Ópalo contra 2025', '−2%', '', ''], ['Capacitaciones', '0 de 2', '', ''], ['Tareas', '0 vencidas', 'sin tareas en dic', ''], ['Preguntas', '0', 'al corriente', '']]}]},
    # the agreements of this meeting [what, whose, for when, whether it is high priority, where a tap leads], the row that adds one, the button that closes the meeting, a note
    'acuerdos': {'cuenta': '3', 'filas': [['Propuesta de carta para Nube Baja', 'José Luis', 'Vie 18', True, ''], ['Confirmar con Norvin la cata del 21 de enero', 'Carlos', 'Vie 18', False, ''], ['Lista de precios 2027 en Materiales', 'Eric', 'Jue 17', True, '']],
                 'campo': 'Qué, quién y para cuándo', 'agregar': 'Agregar', 'cerrar': 'Cerrar la junta y mandar el resumen', 'nota': 'Cada acuerdo queda como tarea de su dueño. El resumen les llega por correo.', 'vacio': ''},
    # what is due this week in the plan [what, whose, for when, tone, where a tap leads], and the link under it [text, where it leads]
    'vencen': {'cuenta': '5', 'filas': _VENCEN, 'enlace': ['Abrir el plan de 90 días', ''], 'vacio': ''},
}
_NUM = 'class="num" style="width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid ' + INK + '; font-size: 13px; font-weight: 700; display: grid; place-items: center;'


def _sbtns(B):
    return ''.join(sbtn(t, on) for t, on in B)


def _semana(d):
    # Which week the review is about, with the arrows to the one before and after. With nowhere to go it is only its name.
    if not d['antes'] and not d['despues']: return f'<span style="color: {BANDMUTED}; font-size: 14.5px;">{d["semana"]}</span>'
    a = arrows(d['semana'])
    if not d['antes']: a = a.replace('aria-label="Anterior" style="', 'aria-label="Anterior" disabled style="opacity: .35; ', 1)
    if not d['despues']: a = a.replace('aria-label="Siguiente" style="', 'aria-label="Siguiente" disabled style="opacity: .35; ', 1)
    return a


def lunes_comp(d=LUNES_COMP):
    b = band('Revisión del lunes', d['pestanas'], 'Revisión del lunes', _stats(d['banda']), right=_semana(d))
    S = d['pasos']
    steps = ''.join(
        f'<a href="#" style="display: inline-flex; align-items: center; gap: 8px; min-height: 40px; color: {INK}; text-decoration: none;">'
        f'<span {_NUM}">{i + 1}</span>'
        f'<span style="font-weight: 650; white-space: nowrap;">{t}</span>{chip(str(n), k) if n else ""}</a>'
        + (f'<span style="width: 22px; height: 1px; background: {FIELD}; margin: 0 12px;"></span>' if i < len(S) - 1 else '')
        for i, (t, n, k) in enumerate(S))
    agenda = (f'<div style="display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; justify-content: space-between; margin-bottom: 16px;">'
              f'<div style="display: flex; flex-wrap: wrap; align-items: center;">{steps}</div><span style="font-size: 13.5px; color: {MUTED};">{d["nota"]}</span></div>')
    DE = d['decidir']
    decide = ''
    if DE:
        decide = (f'<section style="border: 1px solid {REDL}; background: {REDT}; border-radius: 14px; padding: 14px 18px 4px;">'
                  f'<h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">Para decidir {chip(str(len(DE)), "r")}</h2>'
                  + ''.join(f'<div{_dk(c)} style="display: flex; gap: 14px; align-items: center; padding: 12px 0; border-bottom: 1px solid {REDL}; flex-wrap: wrap;">'
                            f'<div style="flex: 1 1 320px; min-width: 0;"><p style="font-weight: 700; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">{t} {chip(g[0], g[1])}</p><p style="font-size: 14px; color: {MUTED};">{x}</p></div>'
                            f'<div style="display: flex; gap: 6px; flex-wrap: wrap;">{_sbtns(B)}</div></div>' for t, x, g, B, c in DE)
                  + '</section>')

    def mcell(k, v, x, tono):
        v = chip(v, tono) if tono else v
        sub = f'<p style="font-size: 12.5px; color: {MUTED}; margin-top: 2px; line-height: 1.25; font-variation-settings: \'wdth\' 88;">{x}</p>' if x else ''
        return (f'<div style="min-width: 0;"><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600; white-space: nowrap; font-variation-settings: \'wdth\' 88;">{k}</p>'
                f'<p style="font-size: 15px; font-weight: 700; margin-top: 2px; white-space: nowrap;">{v}</p>{sub}</div>')

    def point(i, t, x, hecho, B):
        act = chip(hecho, 'g') if hecho else _sbtns(B)
        return (f'<li style="display: flex; gap: 12px; align-items: center; padding: 11px 0; border-bottom: 1px solid {RULE}; flex-wrap: wrap;">'
                f'<span {_NUM} flex: none;">{i}</span>'
                f'<div style="flex: 1 1 300px; min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{x}</p></div>'
                f'<div style="display: flex; gap: 6px; flex-wrap: wrap;">{act}</div></li>')

    def persona(P):
        A = P['abierta']; C = P['celdas']
        cols = '0.85fr 1.05fr 0.6fr 1.05fr 0.95fr 0.95fr 0.85fr' if len(C) == 7 else ' '.join(['1fr'] * len(C))
        head = (f'<div style="display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: flex-start; padding: 14px 18px; {"border-bottom: 1px solid " + RULE + ";" if A else ""}">'
                f'<div style="flex: 0 0 118px;"><p style="font-weight: 700; font-size: 16.5px;">{P["nombre"]}</p><p style="font-size: 13px; color: {MUTED};">{P["zona"]}</p></div>'
                f'<div style="flex: 1 1 540px; display: grid; grid-template-columns: {cols}; gap: 10px;">{"".join(mcell(k, v, x, tono) for k, v, x, tono in C)}</div>'
                + (f'<button type="button" aria-expanded="{"true" if A else "false"}" style="min-height: 40px; padding: 0 10px; border: 1px solid {FIELD}; border-radius: 8px; background: transparent; color: {INK}; '
                   f'font-weight: 650; font-size: 14px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">{P["puntos"]}{ic("down" if not A else "x", 16)}</button>' if P['puntos'] else '') + '</div>')
        dentro = ''
        if A:
            Q = A['calidad']
            cal = (f'<p style="font-size: 14px; color: {MUTED}; padding: 8px 0 2px;"><b style="color: {INK};">{Q[0]}</b> {Q[1]}' + (f' <a href="#">{Q[2]}</a>' if Q[2] else '') + '</p>') if Q else ''
            dentro = (f'<div style="padding: 6px 18px 14px;">{cal}<ol style="list-style: none; padding: 0;">'
                      + ''.join(point(i + 1, t, x, h_, B) for i, (t, x, h_, B) in enumerate(A['puntos']))
                      + f'</ol><div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">{"".join(ir(lnk(t), a) for t, a in A["enlaces"])}</div></div>')
        return f'<div{_dk(P["k"])} style="border: 1px solid {RULE}; border-radius: 14px; background: {CARD}; margin-top: 12px;">' + head + dentro + '</div>'
    PE = d['personas']
    personas = f'<section style="margin-top: 26px;">{sec_h("Persona por persona", mut(PE["sub"]))}' + ''.join(persona(P) for P in PE['filas']) + '</section>' if PE['filas'] else ''
    AC = d['acuerdos']
    acuerdos = ''
    if AC:
        ags = ''.join(ir(f'<li style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid {RULE};">'
                         f'<span style="width: 22px; height: 22px; border-radius: 50%; border: 2px solid {ACC if alta else "#8d877b"}; flex: none; margin-top: 1px;"></span>'
                         f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">{t}</p><div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 5px;">{chip(w, "n")}{chip(due, "n")}{chip("Alta", "acc") if alta else ""}</div></div></li>', a)
                      for t, w, due, alta, a in AC['filas'])
        acuerdos = card(h2(AC.get('titulo') or 'Acuerdos de esta junta', f'<span class="num" style="font-size: 14px; color: #655f56;">{AC["cuenta"]}</span>')
                        + (f'<ul style="list-style: none; padding: 0; margin-top: -10px;">{ags}</ul>' if AC['filas'] else f'<p style="color: {MUTED}; margin-top: -8px;">{AC["vacio"]}</p>')
                        + (f'<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; padding: 0 6px 0 12px; color: {MUTED};">'
                           f'<span style="flex: 1;">{AC["campo"]}</span>{sbtn(AC["agregar"])}</label>' if AC['campo'] else f'<div style="display: flex;">{btn(AC["agregar"], "plus", "sec", True)}</div>' if AC['agregar'] else '')
                        + (f'<div style="display: flex;">{btn(AC["cerrar"], "check", "pri", True)}</div>' if AC['cerrar'] else '')
                        + (f'<p style="font-size: 13px; color: {MUTED};">{AC["nota"]}</p>' if AC['nota'] else ''))
    VE = d['vencen']
    vencen = ''
    if VE:
        cis = ''.join(ir(f'<li style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid {RULE};"><div><p style="font-weight: 650;">{t}</p><p style="font-size: 13.5px; color: {MUTED};">{w}</p></div>{chip(x, k)}</li>', a)
                      for t, w, x, k, a in VE['filas'])
        vencen = (f'<section style="margin-top: 22px;">{sec_h("Vencen esta semana en el plan", "<span class=&quot;num&quot; style=&quot;font-size: 14px; color: #655f56;&quot;>" + VE["cuenta"] + "</span>")}'
                  + (f'<ul style="list-style: none; padding: 0;">{cis}</ul>' if VE['filas'] else f'<p style="color: {MUTED};">{VE["vacio"]}</p>')
                  + (ir(lnk(VE['enlace'][0]), VE['enlace'][1]) if VE['enlace'] else '') + '</section>')
    # arriba (live only): what was asked and is late or unopened, drawn by fg.pedidos_comp, before what waits for a decision
    arriba = f'<div style="margin-bottom: 26px;">{d.get("arriba")}</div>' if d.get('arriba') else ''
    return pg(d['titulo'], 'Plan', b, agenda + split(arriba + decide + personas, d['panel'] if d['panel'] else acuerdos + vencen), d['buzon'], d['quien'])


# ---------------- Revisión del lunes, phone ----------------
LUNES_TEL = {
    'titulo': 'Revisión del lunes en teléfono, etapa 0', 'buzon': 4, 'pestanas': PT_DIR, 'semana': 'Semana del 7 al 13 de diciembre', 'antes': True, 'despues': True,
    'banda': _NUMEROS, 'pista': 'Media hora. Spark la preparó el martes a las 7:30. Arriba, los cinco números del plan.', 'decidir': _DECIDIR,
    # person by person: name, zone, how many points, a line that sums the week up (closed), and, open, the figures [name, value, a line under it, a tone when the value is a tag] and the points
    'personas': {'cuenta': '8 puntos', 'filas': [
        {'nombre': 'José Luis', 'zona': 'San Miguel, Bajío', 'k': '', 'puntos': '3 puntos', 'resumen': '',
         'abierta': {'datos': [['Contactos', '31 de 30', '', ''], ['CRM semanal', 'Al día', '2 de 2 en dic', 'g'], ['Calidad', '78', 'faltan siguientes pasos con fecha', ''], ['Diciembre contra el ritmo', '+$20,900', '', ''], ['Capacitaciones', '1 de 2', '', ''],
                               ['Tareas', '1 vencida', '4 de 5 a tiempo', ''], ['Preguntas tuyas', '1', 'sin responder', '']], 'puntos': _PUNTOS_JL}},
        {'nombre': 'Carlos', 'zona': 'CDMX, Monterrey', 'k': '', 'puntos': '2 puntos', 'resumen': 'Contactos 34 de 30 · CRM al día · 4 tareas vencidas · +$18,800 contra el ritmo', 'abierta': None},
        {'nombre': 'Daniel', 'zona': 'Embajador, CDMX', 'k': '', 'puntos': '3 puntos', 'resumen': 'Contactos 22 de 30 · CRM no al día · Ópalo −2% contra 2025', 'abierta': None}]},
    # the agreements [what, whose, for when, its priority, which one it is]
    'acuerdos': {'cuenta': '3', 'filas': [['Propuesta de carta para Nube Baja', 'José Luis', 'Vie 18', 'Alta', ''], ['Confirmar con Norvin la cata del 21 de enero', 'Carlos', 'Vie 18', 'Normal', ''], ['Lista de precios 2027 en Materiales', 'Eric', 'Jue 17', 'Alta', '']],
                 'campo': 'Qué, quién y para cuándo', 'agregar': 'Agregar', 'cerrar': 'Cerrar la junta y mandar el resumen', 'nota': 'Cada acuerdo queda como tarea de su dueño. El resumen les llega por correo.', 'vacio': ''},
    'vencen': {'cuenta': '5', 'filas': _VENCEN, 'enlace': ['Abrir el plan de 90 días', ''], 'vacio': ''},
}


def lunes_tel(d=LUNES_TEL):
    band_ = p_band(p_title('Revisión del lunes', d['semana'], right=flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'Lunes'),
                   p_stats(''.join(p_stat(l, v, t, pct, pace, tone=k, first=i == 0) for i, (l, v, t, pct, pace, k) in enumerate(d['banda']))))
    DE = d['decidir']
    decide = ''
    if DE:
        decide = (f'<section style="margin: 16px 16px 0; border: 1px solid {REDL}; background: {REDT}; border-radius: 12px; padding: 10px 14px 2px;">'
                  f'<h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">Para decidir {chip(str(len(DE)), "r")}</h2>'
                  + ''.join(f'<div{_dk(c)} style="padding: 12px 0; border-bottom: {"1px solid " + REDL if i < len(DE) - 1 else "0"};">'
                            f'<p style="font-weight: 700; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">{t} {chip(g[0], g[1])}</p><p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">{x}</p>'
                            f'<div style="display: grid; grid-template-columns: {" ".join(["1fr"] * len(B))}; gap: 8px; margin-top: 10px;">{"".join(btn(bt, None, "pri" if on else "sec", True) for bt, on in B)}</div></div>'
                            for i, (t, x, g, B, c) in enumerate(DE))
                  + '</section>')

    def point(i, t, x, hecho, B, line):
        act = (f'<div style="margin-top: 8px;">{chip(hecho, "g")}</div>' if hecho
               else f'<div style="display: grid; grid-template-columns: {" ".join(["1fr"] * len(B))}; gap: 8px; margin-top: 10px;">{"".join(btn(bt, None, "pri" if on else "sec", True) for bt, on in B)}</div>' if B else '')
        return (f'<li style="display: flex; gap: 10px; align-items: flex-start; padding: 12px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
                f'<span {_NUM} flex: none;">{i}</span>'
                f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{x}</p>{act}</div></li>')

    def persona(P):
        A = P['abierta']
        head = (f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><div style="min-width: 0;"><p style="font-weight: 700; font-size: 16px;">{P["nombre"]}</p>'
                f'<p style="font-size: 13px; color: {MUTED};">{P["zona"]}</p></div>'
                f'<button type="button" aria-expanded="{"true" if A else "false"}" style="min-height: 44px; padding: 0 12px; border: 1px solid {FIELD}; border-radius: 10px; background: transparent; color: {INK}; '
                f'font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">{P["puntos"]}{ic("x" if A else "down", 16)}</button></div>')
        s_ = f'<p style="font-size: 14px; color: {MUTED}; margin-top: 8px;">{P["resumen"]}</p>' if P['resumen'] else ''
        dentro = ''
        if A:
            Q = A['puntos']
            dentro = ('<div style="margin-top: 6px;">' + ''.join(p_kv(k, chip(v, tono) if tono else v, x) for k, v, x, tono in A['datos'])
                      + '<ol style="list-style: none; padding: 0; margin: 0;">' + ''.join(point(i + 1, t, x, h_, B, i < len(Q) - 1) for i, (t, x, h_, B) in enumerate(Q)) + '</ol></div>')
        return f'<div{_dk(P["k"])} style="border: 1px solid {RULE}; border-radius: 12px; background: {CARD}; padding: 12px 14px; margin-top: 10px;">{head}{s_}{dentro}</div>'
    PE = d['personas']
    personas = p_sec('Persona por persona', p_count(PE['cuenta']) if PE['cuenta'] else '', ''.join(persona(P) for P in PE['filas']), 22) if PE['filas'] else ''
    AC = d['acuerdos']
    acuerdos = ''
    if AC:
        L = AC['filas']
        acuerdos = p_sec(AC.get('titulo') or 'Acuerdos de esta junta', p_count(AC['cuenta']),
                         (''.join(p_check(t, w, due, 'n', pr, line=i < len(L) - 1, key=c) for i, (t, w, due, pr, c) in enumerate(L)) if L else f'<p style="color: {MUTED};">{AC["vacio"]}</p>')
                         + (f'<label for="ac" style="display: block; font-size: 14px; font-weight: 700; margin: 12px 0 8px;">Acuerdo nuevo</label>'
                            f'<div style="display: flex; gap: 8px;"><input id="ac" placeholder="{AC["campo"]}" style="flex: 1; min-width: 0; min-height: 46px; border: 1px solid {FIELD}; border-radius: 10px; '
                            f'background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};">{btn(AC["agregar"], None, "sec")}</div>' if AC['campo']
                            else f'<div style="display: flex; margin-top: 12px;">{btn(AC["agregar"], "plus", "sec", True, 48)}</div>' if AC['agregar'] else '')
                         + (f'<div style="display: flex; margin-top: 14px;">{btn(AC["cerrar"], "check", "pri", True, 52)}</div>' if AC['cerrar'] else '')
                         + (f'<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: 8px;">{AC["nota"]}</p>' if AC['nota'] else ''), 22)
    VE = d['vencen']
    vencen = ''
    if VE:
        L = VE['filas']
        vencen = p_sec('Vencen esta semana en el plan', p_count(VE['cuenta']),
                       (''.join(ir(p_row(t, w, chip(x, k), i < len(L) - 1), a) for i, (t, w, x, k, a) in enumerate(L)) if L else f'<p style="color: {MUTED};">{VE["vacio"]}</p>')
                       + (ir(p_link(VE['enlace'][0]), VE['enlace'][1]) if VE['enlace'] else ''), 22)
    body = p_top(d['buzon']) + band_ + p_hint(d['pista']) + (d.get('arriba') or '') + decide + personas + acuerdos + vencen + p_foot(None)
    return d['titulo'], body


# ---------------- A commitment or an event as a sheet on the phone ----------------
# No frame of its own: the canvas opens them from the list. It is the lead's sheet with these parts: over its name, the name, under it, its tags
# [text, tone], the buttons [text, icon or None, 'pri' | 'sec'] one under another, the figures [name, value, a line under it, tone 'g' | 'r' | ''],
# the facts [name, value], a note [title, text] or None, and the quiet links [text, where it leads].
FICHA_TEL = {
    'titulo': 'Compromiso', 'antes': 'Dirección · Plan de 90 días', 'nombre': 'Lista de precios 2027', 'sub': '', 'guardado': '', 'error': '', 'etiquetas': [['Vencido 1 día', 'r']],
    'botones': [['Marcar hecho', 'check', 'pri'], ['Cambiar fecha', 'cal', 'sec']], 'celdas': [], 'datos': [['Se mide', 'Publicada en Materiales, con precio por canal.'], ['Para cuándo', '<b>Vencido 1 día</b>: era para el 15 dic']],
    'nota': None, 'enlaces': [['Editar', ''], ['Ocultar al equipo', ''], ['Quitar', '']],
}


def ficha_tel(d=FICHA_TEL):
    B = d['botones']; av = _aviso(d); C = d['celdas']; N = d['nota']
    bot = ''.join(f'<div style="display: flex;{" margin-top: 8px;" if i else ""}">{btn(t, icono, k, True, 48)}</div>' for i, (t, icono, k) in enumerate(B))
    inner = (sheet_head(d['antes'], d['nombre'], d['sub'])
             + (f'<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">{"".join(chip(t, k) for t, k in d["etiquetas"])}</div>' if d['etiquetas'] else '')
             + (f'<div style="padding: 12px 16px 0;">{av}</div>' if av else '')
             + (f'<div style="padding: 14px 16px 0;">{bot}</div>' if bot else '')
             + (f'<div style="padding: 10px 16px 0;">{"".join(p_kv(l, v, x, sub_color=_TONO_C[k]) if k else p_kv(l, v, x) for l, v, x, k in C)}</div>' if C else '')
             + ''.join(f'<div style="padding: 14px 16px 0;"><p style="font-size: 13px; font-weight: 700; color: {MUTED};">{k}</p><p style="margin-top: 2px;">{v}</p></div>' for k, v in d['datos'])
             + (f'<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: {GRNT};"><p style="font-size: 13px; font-weight: 700; color: {GRN};">{N[0]}</p>'
                f'<p style="margin-top: 4px;">{N[1]}</p></div>' if N else '')
             + (f'<div style="margin-top: auto; padding: 14px 16px 18px; display: flex; gap: 0 18px; flex-wrap: wrap;">'
                + ''.join(ir(f'<a href="#" style="display: inline-flex; align-items: center; min-height: 44px; color: {MUTED}; font-weight: 650;">{t}</a>', a) for t, a in d['enlaces']) + '</div>' if d['enlaces'] else ''))
    return d['titulo'], p_sheet(d['nombre'], inner)


def ensayo():
    # What no frame shows, so the converter sees the types of every branch.
    P = PLAN_COMP
    plan_comp({**P, 'panel': '<div>x</div>'}); plan_comp({**P, 'ficha': None, 'filas': [], 'vacio': 'x', 'personas': [], 'boton': '', 'pista': 'x', 'resto': 'Ver los 20'})
    plan_comp({**P, 'filas': [_c('a', 'b', 'c', 'Hoy', 'a', True, 'k1')], 'ficha': {**P['ficha'], 'guardado': 'Listo.', 'botones': [], 'nota': None, 'enlaces': [['Editar', ''], ['Ver', '#/x']]}})
    plan_comp({**P, 'ficha': {**P['ficha'], 'error': 'No se pudo.'}})
    T = PLAN_TEL
    plan_tel({**T, 'filas': [], 'vacio': 'x', 'personas': [], 'boton': ''}); plan_tel({**T, 'filas': [['a', 'b', 'Hoy', 'a', 'k1'], ['a', '', 'Hoy', 'r', 'k2']]})
    E = EVENTOS_COMP
    eventos_comp({**E, 'panel': '<div>x</div>'}); eventos_comp({**E, 'ficha': None, 'filas': [], 'vacio': 'x', 'boton': '', 'pasos': []})
    eventos_comp({**E, 'filas': [_e('a', 'b', 'c', 'd', 'e', True, 'k1')], 'ficha': {**E['ficha'], 'error': 'No.', 'celdas': [['a', 'b', 'c', 'r']], 'datos': [], 'botones': [], 'enlaces': [['Quitar', '']]}})
    eventos_comp({**E, 'ficha': {**E['ficha'], 'guardado': 'Listo.', 'celdas': []}})
    S = ESTRATEGIA_COMP
    estrategia_comp({**S, 'panel': '<div>x</div>'}); estrategia_comp({**S, 'iniciativas': None, 'metas': None, 'presupuesto': None, 'promos': {'boton': '', 'vacio': 'x', 'filas': []}, 'docs': {'boton': '', 'vacio': 'x', 'nota': '', 'filas': []}})
    estrategia_comp({**S, 'promos': {'boton': 'a', 'vacio': '', 'filas': [['a', 'b', 'c', [], ['d', 'n'], 'k1'], ['a', 'b', 'c', ['x', 'y'], ['d', 'r'], 'k2']]}, 'iniciativas': {'boton': '', 'filas': [['a', 'b', 'c', [], 'd', 10, 'k']]},
                     'metas': {'boton': '', 'vacio': 'x', 'filas': []}, 'presupuesto': {**S['presupuesto'], 'enlace': None}, 'docs': {**S['docs'], 'filas': [['a', 'b', 'k']]}})
    estrategia_comp({**S, 'metas': {'boton': 'a', 'vacio': '', 'filas': [['a', ['b', 'g'], 'k']]}, 'presupuesto': {**S['presupuesto'], 'enlace': ['a', '#/x']}})
    U = ESTRATEGIA_TEL
    estrategia_tel({**U, 'iniciativas': None, 'metas': None, 'docs': None, 'promos': {'cuenta': '', 'vacio': 'x', 'filas': []}})
    estrategia_tel({**U, 'promos': {'cuenta': '1', 'vacio': '', 'filas': [['a', 'b', '', ['c', 'g'], '#/x']]}, 'docs': {'cuenta': '', 'filas': [['a', 'b', '#/x'], ['a', 'b', '']], 'nota': ''}})
    N = LUNES_COMP; J = N['personas']['filas'][0]
    lunes_comp({**N, 'antes': False, 'despues': False, 'decidir': [], 'acuerdos': None, 'vencen': None, 'personas': {'sub': 'x', 'filas': []}})
    lunes_comp({**N, 'antes': True, 'despues': False, 'decidir': [['a', 'b', ['c', 'a'], [['d', True]], 'k1'], ['a', 'b', ['c', 'r'], [], '']],
                'personas': {'sub': 'x', 'filas': [{**J, 'k': 'José Luis', 'celdas': [['a', 'b', '', ''], ['a', 'b', 'c', 'r']], 'puntos': '', 'abierta': {'calidad': None, 'puntos': [['a', '', '', []], ['a', 'b', 'c', [['d', False]]]], 'enlaces': [['a', '#/x']]}},
                                                    {**J, 'k': 'Carlos', 'abierta': {'calidad': ['a', 'b', ''], 'puntos': [], 'enlaces': []}}]},
                'acuerdos': {'cuenta': '0', 'filas': [], 'campo': '', 'agregar': 'Agregar acuerdo', 'cerrar': '', 'nota': '', 'vacio': 'x'}, 'vencen': {'cuenta': '0', 'filas': [], 'enlace': ['a', '#/x'], 'vacio': 'x'}})
    lunes_comp({**N, 'antes': False, 'despues': True, 'panel': '<aside></aside>', 'acuerdos': {**N['acuerdos'], 'filas': [['a', 'b', 'c', True, '#/x']], 'campo': '', 'agregar': ''}, 'vencen': {**N['vencen'], 'filas': [['a', 'b', 'c', 'n', '#/x']], 'enlace': None}})
    lunes_comp({**N, 'acuerdos': {**N['acuerdos'], 'filas': [['a', 'b', 'c', False, '#/x']]}})
    M = LUNES_TEL; K = M['personas']['filas'][0]
    lunes_tel({**M, 'antes': False, 'despues': False, 'decidir': [], 'acuerdos': None, 'vencen': None, 'personas': {'cuenta': '', 'filas': []}})
    lunes_tel({**M, 'decidir': [['a', 'b', ['c', 'a'], [['d', True]], 'k1'], ['a', 'b', ['c', 'r'], [], '']],
               'personas': {'cuenta': '1', 'filas': [{**K, 'k': 'José Luis', 'abierta': {'datos': [['a', 'b', '', ''], ['a', 'b', 'c', 'r']], 'puntos': [['a', '', '', []], ['a', 'b', 'c', [['d', False]]], ['a', 'b', '', [['d', True]]]]}}, {**K, 'k': 'Carlos', 'resumen': 'x', 'abierta': None}]},
               'acuerdos': {'cuenta': '0', 'filas': [], 'campo': '', 'agregar': 'Agregar acuerdo', 'cerrar': '', 'nota': '', 'vacio': 'x'}, 'vencen': {'cuenta': '0', 'filas': [], 'enlace': ['a', '#/x'], 'vacio': 'x'}})
    lunes_tel({**M, 'acuerdos': {**M['acuerdos'], 'filas': [['a', 'b', 'c', 'Alta', 'k1']], 'campo': '', 'agregar': ''}, 'vencen': {**M['vencen'], 'filas': [['a', 'b', 'c', 'n', '#/x']], 'enlace': None}})
    ficha_tel()
    ficha_tel({**FICHA_TEL, 'sub': 'x', 'guardado': 'Guardado.', 'etiquetas': [], 'botones': [], 'celdas': [['a', 'b', 'c', 'g'], ['a', 'b', '', ''], ['a', 'b', 'c', 'r']], 'nota': ['a', 'b'], 'enlaces': [['a', '#/x']]})
    ficha_tel({**FICHA_TEL, 'error': 'x', 'enlaces': [], 'datos': []})
    V = EVENTOS_TEL
    eventos_tel({**V, 'resolver': [], 'filas': [], 'vacio': 'x', 'boton': '', 'pasos': []}); eventos_tel({**V, 'resolver': [['a', 'b', ['c', 'r'], '#/x'], ['a', 'b', ['c', 'a'], '']], 'filas': [['a', 'b', ['c', 'n'], '', '#/x'], ['a', 'b', ['c', 'g'], 'x', '']]})
