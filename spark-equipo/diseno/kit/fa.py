# Ajustes with its data as an argument (Dirección only): how fresh the data is, who sees what, the rules, how Spark
# estimates, and the mails it sends. Each screen takes a dict; its default is the canvas sample, so marcos.py draws the
# same frames.
from fd2 import *
from fd import nw, acts, sbtn, kvd, mut, num, hint, pg, sec_h
from fp import p_top, p_band, p_title, p_stats, p_stat, p_sec, p_count, p_foot


AJUSTES_COMP = {
    'titulo': 'Ajustes, etapa 0', 'buzon': 4, 'quien': 'Eric · Dirección', 'boton': 'Sincronizar ahora', 'error': '',
    # the band: name, value, what it means, tone
    'banda': [['Hoja del CRM', 'Hoy, 6:00', 'Diario a las 6:00. 412 renglones.', 'g'], ['Zoho', 'Hoy, 12:00', 'A las 6:00, 12:00 y 18:00. 9 órdenes nuevas en diciembre.', 'g'],
              ['Siguientes pasos sugeridos', 'Hoy, 6:10', 'Para 14 cuentas con contacto reciente.', 'g'], ['Accesos', '5 personas', '3 del equipo de ventas y 2 de Dirección.', None]],
    # where the data comes from: what, how it is read, its state [text, tone] or None, and a button
    'datos': [['Hoja del CRM', 'Lee la hoja de Drive todos los días a las 6:00. Última vez: hoy a las 6:00, 412 renglones.', ['Bien', 'g'], ''],
              ['Zoho', 'Lee órdenes, facturas y cobranza a las 6:00, 12:00 y 18:00. Última vez: hoy a las 12:00.', ['Bien', 'g'], ''],
              ['Siguientes pasos sugeridos', 'Después de leer la hoja. Última vez: hoy a las 6:10, para 14 cuentas.', ['Bien', 'g'], ''],
              ['Reporte del importador de Estados Unidos', 'Se sube a mano. El último, del 13 de noviembre.', None, 'Subir reporte nuevo']],
    # who sees what: each login [mail, whose it is, what it sees, which one it is], and the row that gives one (ops: the people, None on the canvas)
    'accesos': {'enlace': 'Ver el detalle por pantalla', 'pista': 'Un vendedor ve lo suyo, más el total del equipo contra la meta. Carlos y Dirección ven a todos. Aquí se liga el correo con el que entra cada quien.',
                'filas': [['joseluis@dosbuhos.example', 'José Luis', 'Vendedor: ve lo suyo', ''], ['daniel@dosbuhos.example', 'Daniel', 'Vendedor: ve lo suyo', ''],
                          ['carlos@dosbuhos.example', 'Carlos', 'Director comercial: ve a todos, no da accesos', ''], ['eric@dosbuhos.example', 'Eric', 'Dirección: ve y cambia todo', ''],
                          ['diane@dosbuhos.example', 'Diane', 'Dirección: ve y cambia todo', '']],
                'correo': '', 'persona': 'José Luis', 'ops': None, 'quitar': ''},
    # the rules and the reckonings: what, how, and a link [text, where] or None
    'reglas': [['Contactos por semana', '30 por persona. Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.', None], ['Cierre de la semana', 'El lunes a las 21:00. Queda fija el martes a las 6:00.', None],
               ['Semana sin el CRM al día', 'Cuesta 5% de la comisión del mes, cada vez.', None], ['Peso de los KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.', None],
               ['Eventos', 'La venta esperada debe ser al menos 3 veces el costo, con el vino a $300 por botella.', None], ['Presupuesto 2026 y metas 2027', 'Se cargan en Plan, en Promociones y estrategia.', ['Abrir', '']]],
    'valor': [['Valor al año de un prospecto', 'Spark pone el promedio de lo que nos compran al año las cuentas de ese tipo, y lo marca como Estimado hasta que quien lo lleva lo ajusta.', ['Ver los promedios', '']],
              ['Lo probable, por etapa', 'Leads 10%, contacto inicial 15% y en proceso 35%: de cada 100 que llegaron ahí, los que terminaron comprando. Se vuelve a calcular cada mes.', ['Ver el historial', '']],
              ['Próximo pedido de un cliente', 'Su pedido promedio, en la fecha que marca su ritmo. Los que compran por un distribuidor no tienen estimado.', None]],
    'correos': {'filas': [['Resumen diario', 'Todos los días a las 7:00, a Eric y Diane. El de hoy salió a las 7:00.'], ['Resumen para la junta', 'Los martes a las 7:30, con la semana ya cerrada.'],
                          ['Aviso al vendedor', 'En el momento, cuando le llega un lead, una tarea o una pregunta.']], 'enlace': 'Cambiar horas y destinatarios'},
    'version': [['Spark', 'Versión del 16 de diciembre'], ['Entraste como', 'Eric · Dirección']],
}


def _a(t, a):
    return f'<a href="#" data-ir="{a}" style="font-weight: 650; white-space: nowrap; min-height: 44px; display: inline-flex; align-items: center;">{t}</a>' if a else lnk(t)


def ajustes_comp(d=AJUSTES_COMP):
    b = band('Ajustes', None, None, [d_stat(l, v, t, tone=k) for l, v, t, k in d['banda']], right=btn(d['boton'], None, 'band') if d['boton'] else '')

    def row(t, x, right):
        return (f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid {RULE};"><div style="min-width: 0;">'
                f'<p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{x}</p></div><div style="display: flex; gap: 8px; align-items: center; flex: none;">{right}</div></div>')
    err = f'<p role="alert" style="color: {RED}; font-weight: 650; margin-bottom: 8px;">{d["error"]}</p>' if d['error'] else ''
    datos = f'<section>{sec_h("Datos")}{err}' + ''.join(row(t, x, chip(c[0], c[1]) if c else sbtn(bt) if bt else '') for t, x, c, bt in d['datos']) + '</section>'
    A = d['accesos']
    al = ['left', 'left', 'left', 'right']

    def quita(k):
        return f'<a href="#"{f" data-k=\"{k}\"" if k else ""} style="color: {MUTED}; font-weight: 650;">{"Toca otra vez para quitarlo" if k and k == A["quitar"] else "Quitar"}</a>'
    inp = f'min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};'
    ops = ''.join(f'<option{" selected" if o == A["persona"] else ""}>{o}</option>' for o in A['ops']) if A['ops'] else f'<option>{A["persona"]}</option>'
    alta = (f'<div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; margin-top: 12px;">'
            f'<div style="flex: 2 1 240px; min-width: 0;"><label for="a1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px;">Correo con el que entra al Hub</label><input id="a1" placeholder="nombre@dosbuhos.com" style="width: 100%; {inp}"></div>'
            f'<div style="flex: 1 1 150px; min-width: 0;"><label for="a2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px;">Quién es</label><select id="a2" style="width: 100%; {inp}">{ops}</select></div>'
            f'{btn("Dar acceso", None, "sec")}</div>')
    if A['correo']: alta = alta.replace('<input id="a1" placeholder=', f'<input id="a1" value="{A["correo"]}" placeholder=', 1)
    accesos = (f'<section style="margin-top: 28px;">{sec_h("Quién ve qué", lnk(A["enlace"]) if A["enlace"] else "")}'
               + hint(A['pista'])
               + table(['Correo', 'Persona', 'Qué ve', ''], [tr([f'<b style="font-weight: 650;">{c}</b>', p, mut(q), quita(k)], al) for c, p, q, k in A['filas']], al) + alta + '</section>')
    reglas = (f'<section style="margin-top: 28px;">{sec_h("Metas y reglas")}' + ''.join(row(t, x, _a(e[0], e[1]) if e else '') for t, x, e in d['reglas']) + '</section>')
    valor = (f'<section style="margin-top: 28px;">{sec_h("Valor al año y lo probable")}' + ''.join(row(t, x, _a(e[0], e[1]) if e else '') for t, x, e in d['valor']) + '</section>')
    C = d['correos']
    correos = card(h2('Resúmenes por correo') + '<div style="margin-top: -8px;">'
                   + ''.join(f'<div style="padding: 10px 0; border-bottom: 1px solid {RULE};"><p style="font-weight: 650;">{t}</p><p style="font-size: 13.5px; color: {MUTED};">{x}</p></div>' for t, x in C['filas']) + '</div>'
                   + (f'<div style="display: flex;">{lnk(C["enlace"])}</div>' if C['enlace'] else ''))
    # d['hoy'] (live only): [text, href] of today's app, kept for two weeks after the switch. The canvas has none.
    hoy = d.get('hoy')
    version = card(h2('Esta versión') + f'<div style="margin-top: -6px;">{"".join(kvd(k, v) for k, v in d["version"])}</div>'
                   + (f'<a href="{hoy[1]}" style="font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">{hoy[0]}</a>' if hoy else ''))
    return pg(d['titulo'], None, b, split(datos + accesos + reglas + valor, correos + '<div style="height: 16px;"></div>' + version), d['buzon'], d['quien'])


AJUSTES_TEL = {
    'titulo': 'Ajustes en teléfono, etapa 0', 'buzon': 4, 'boton': 'Sincronizar ahora', 'error': '',
    'banda': [['Hoja del CRM', 'Hoy, 6:00', 'Diario a las 6:00. 412 renglones.', 'g'], ['Zoho', 'Hoy, 12:00', 'A las 6:00, 12:00 y 18:00.', 'g'], ['Siguientes pasos sugeridos', 'Hoy, 6:10', 'Para 14 cuentas con contacto reciente.', 'g']],
    # each login: whose it is, its mail and what it sees, which one it is
    'accesos': {'cuenta': '5 personas', 'quitar': '', 'filas': [['José Luis', 'joseluis@dosbuhos.example · vendedor: ve lo suyo', ''], ['Daniel', 'daniel@dosbuhos.example · vendedor: ve lo suyo', ''],
                                                                 ['Carlos', 'carlos@dosbuhos.example · director comercial: ve a todos', ''], ['Eric', 'eric@dosbuhos.example · Dirección', ''], ['Diane', 'diane@dosbuhos.example · Dirección', '']]},
    'reglas': [['Contactos por semana', '30 por persona. Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.'], ['Cierre de la semana', 'El lunes a las 21:00. Queda fija el martes a las 6:00.'],
               ['Semana sin el CRM al día', 'Cuesta 5% de la comisión del mes, cada vez.'], ['Peso de los KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.'],
               ['Eventos', 'La venta esperada debe ser al menos 3 veces el costo, con el vino a $300 por botella.']],
    'valor': [['Valor al año de un prospecto', 'El promedio de lo que nos compran al año las cuentas de ese tipo. Dice Estimado hasta que quien lo lleva lo ajusta.'],
              ['Lo probable, por etapa', 'Leads 10%, contacto inicial 15% y en proceso 35%. Se vuelve a calcular cada mes.'], ['Próximo pedido de un cliente', 'Su pedido promedio, en la fecha que marca su ritmo.']],
    'correos': [['Resumen diario', 'Todos los días a las 7:00, a Eric y Diane.'], ['Resumen para la junta', 'Los martes a las 7:30, con la semana ya cerrada.'],
                ['Aviso al vendedor', 'En el momento, cuando le llega un lead, una tarea o una pregunta.']],
}


def ajustes_tel(d=AJUSTES_TEL):
    band_ = p_band(p_title('Ajustes'),
                   p_stats(''.join(p_stat(l, v, t, tone=k) for l, v, t, k in d['banda']), flush=False),
                   f'<div style="display: flex; padding-bottom: 12px;">{btn(d["boton"], None, "band", True, 48)}</div>' if d['boton'] else '')

    def r(t, x, right='', line=True):
        return (f'<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; padding: 11px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
                f'<div style="min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{x}</p></div>{right}</div>')
    A = d['accesos']

    def quita(k):
        return (f'<a href="#"{f" data-k=\"{k}\"" if k else ""} style="color: {MUTED}; font-weight: 650; min-height: 44px; min-width: 44px; display: inline-flex; align-items: center; justify-content: flex-end; flex: none;">'
                f'{"Toca otra vez" if k and k == A["quitar"] else "Quitar"}</a>')
    L = A['filas']
    err = f'<p role="alert" style="color: {RED}; font-weight: 650; padding: 12px 16px 0;">{d["error"]}</p>' if d['error'] else ''
    acc = p_sec('Quién ve qué', p_count(A['cuenta']), ''.join(r(p, x, quita(k), i < len(L) - 1) for i, (p, x, k) in enumerate(L))
                + f'<div style="display: flex; margin-top: 10px;">{btn("Dar acceso", "plus", "sec", True, 48)}</div>', 18)

    def lista(T, L):
        return p_sec(T, '', ''.join(r(t, x, line=i < len(L) - 1) for i, (t, x) in enumerate(L)), 22)
    hoy = d.get('hoy')      # live only, as on the computer
    vuelta = p_sec('Esta versión', '', f'<a href="{hoy[1]}" style="font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">{hoy[0]}</a>', 22) if hoy else ''
    body = p_top(d['buzon']) + band_ + err + acc + lista('Metas y reglas', d['reglas']) + lista('Valor al año y lo probable', d['valor']) + lista('Resúmenes por correo', d['correos']) + vuelta + p_foot(None, fab=False)
    return d['titulo'], body


def ensayo():
    # What no frame shows, so the converter sees the types of every branch.
    A = AJUSTES_COMP
    ajustes_comp({**A, 'boton': '', 'error': 'x', 'accesos': {**A['accesos'], 'enlace': '', 'filas': [['a', 'b', 'c', 'k1']], 'correo': 'a@b.c', 'ops': ['a', 'b'], 'persona': 'b', 'quitar': 'k1'},
                  'reglas': [['a', 'b', ['c', '#/x']]], 'correos': {'filas': [], 'enlace': ''}, 'hoy': ['a', 'b']})
    T = AJUSTES_TEL
    ajustes_tel({**T, 'boton': '', 'error': 'x', 'accesos': {'cuenta': '1', 'quitar': 'k1', 'filas': [['a', 'b', 'k1'], ['a', 'b', '']]}, 'hoy': ['a', 'b']})
