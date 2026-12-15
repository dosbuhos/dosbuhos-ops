# Screens that take their data. Fed its sample (the default of its argument) each one is its frame of the canvas, to the
# letter: marcos.py draws the frame from here, so the proof is that the references do not change. Fed what the app reads
# from /api/data (public/n/paginas.js) it is the live screen.
from fl import *
from fp import camp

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
