# Two reference boards for the Final page: where each of today's screens lives, and who sees what.
from fl import *


def _table(head, rows, widths):
    th = ''.join(f'<th scope="col" style="text-align: left; font-size: 13px; font-weight: 650; color: {MUTED}; padding: 10px 14px 10px 0; border-bottom: 1px solid {RULE}; width: {w};">{h}</th>' for h, w in zip(head, widths))
    return f'<table style="width: 100%; border-collapse: collapse; font-size: 14.5px; table-layout: fixed;"><thead><tr>{th}</tr></thead><tbody>{"".join(rows)}</tbody></table>'


def _tr(cells, group=False):
    if group:
        return f'<tr><td colspan="{cells[1]}" style="padding: 18px 0 6px; font-weight: 700; font-size: 15.5px; border-bottom: 1px solid {RULE};">{cells[0]}</td></tr>'
    return '<tr>' + ''.join(f'<td style="padding: 10px 14px 10px 0; border-bottom: 1px solid {RULE}; vertical-align: top;">{c}</td>' for c in cells) + '</tr>'


def _head(title, sub):
    return (f'<div style="padding: 28px 36px 8px;"><h1 style="font-family: {SERIF}; font-weight: 500; font-size: 34px; line-height: 1.1;">{title}</h1>'
            f'<p style="font-size: 15.5px; color: {MUTED}; margin-top: 8px; max-width: 820px;">{sub}</p></div>')


def donde():
    G = [('Inicio', [('Inicio', 'Inicio · Inicio', 'Lo urgente arriba; después a quién contactar hoy y las tareas de la semana.'),
                     ('Tareas', 'Inicio · Tareas', 'Por fecha, con prioridad alta marcada y filtro por campaña.')]),
         ('Cuentas', [('Seguimiento', 'Cuentas · Seguimiento', 'Suma la pestaña Principales y lo que vale el próximo pedido.'),
                      ('Cómo va cada una', 'Cuentas · Cómo va cada una', 'Pérdidas y ganancias arriba; año contra año; el embudo con su valor.'),
                      ('Directorio', 'Cuentas · Directorio', 'Con la gente de cada cuenta, su copeo y su encuesta.'),
                      ('Cobranza', 'Cuentas · Cobranza', 'Igual, con lo que no tiene gestión en 30 días arriba.'),
                      ('Copeo y embudo', 'Se reparte', 'Copeo: etiqueta en la cuenta e iniciativa en Plan. Embudo: tarjeta en Cómo va cada una.'),
                      ('Encuestas', 'Cuentas · Directorio', 'La manda cualquiera desde la ficha de la cuenta y queda como contacto; la respuesta también.')]),
         ('Prospectos', [('Leads entrantes', 'Prospectos · Leads entrantes', 'Con "Nuevo lead" para dar de alta uno a mano y asignarlo.'),
                         ('Zonas y prospectos', 'Prospectos · Zonas y prospectos', 'Dos vistas: Zonas, con el mapa chico arriba, y Prospectos, con su valor.'),
                         ('Distribuidores', 'Prospectos · Distribuidores', 'La misma fila y la misma ficha que en Prospectos.')]),
         ('Ventas', [('Ventas del mes', 'Ventas · Ventas del mes', 'Todo lo de hoy: mes y año por persona, órdenes, mes por mes.'),
                     ('Semanas y meses', 'Ventas · Semanas y meses', 'Igual: medidores, semáforo, tendencia, a quién contactaron, qué vendieron.'),
                     ('KPIs', 'Ventas · KPIs', 'El tablero real de cada persona, filtros del variable y cierre del mes.'),
                     ('Por confirmar', 'Ventas · Por confirmar', 'Igual, con la ficha del pedido a la derecha.'),
                     ('Efectividad', 'Ventas · Efectividad', 'Igual.')]),
         ('Plan', [('Revisión del lunes', 'Plan · Revisión del lunes', 'Como guion de la junta: decidir, persona por persona, acuerdos y cierre.'),
                   ('Plan de 90 días', 'Plan · Plan de 90 días', 'Igual.'), ('Eventos', 'Plan · Eventos', 'Igual.'),
                   ('Promociones y estrategia', 'Plan · Promociones y estrategia', 'Suma Iniciativas: copeo, catas virtuales, Monterrey, Querétaro.')]),
         ('Recursos y lo demás', [('Materiales de venta', 'Recursos · Materiales de venta', 'Con las promociones vigentes arriba.'),
                                  ('Premios', 'Recursos · Premios', 'Igual.'), ('Comunicaciones', 'Recursos', 'Cuando exista, como otra pestaña.'),
                                  ('Buzón', 'La campana', 'En todas las pantallas, con el número de pendientes.'),
                                  ('Ajustes', 'Tu nombre, arriba', 'En el teléfono, en el menú Más.')])]
    rows = []
    for g, items in G:
        rows.append(_tr((g, 3), True))
        rows += [_tr([f'<b style="font-weight: 650;">{a}</b>', b, f'<span style="color: {MUTED};">{c}</span>']) for a, b, c in items]
    body = (_head('Dónde quedó cada pantalla', 'Las 25 pantallas de hoy siguen ahí, con su mismo nombre. En el teléfono abajo hay cuatro: Inicio, Cuentas, Ventas y Recursos. Prospectos, Plan y Ajustes están en el menú Más.')
            + f'<div style="padding: 0 36px 36px;">{_table(["Hoy", "En el final", "Qué cambia"], rows, ["24%", "28%", "48%"])}</div>')
    return 'Dónde quedó cada pantalla', body


def quien(e0=False):
    # e0: stage 0. Eric settled what a rep sees on 15 Dec: his own data plus the team total, his own Efectividad and the distributors he carries.
    T, S, N = chip('Todo', 'g'), chip('Lo suyo', 'n'), chip('No', 'r')

    def c(tag, note=''):
        return tag + (f'<div style="font-size: 13px; color: {MUTED}; margin-top: 4px;">{note}</div>' if note else '')
    R = [('Inicio y Tareas', c(S), c(S), c(T), c(T)),
         ('Cuentas: Seguimiento, Cómo va cada una, Directorio, Cobranza', c(S, 'Solo sus cuentas.'), c(S, 'Igual. El directorio completo es de la empresa.'), c(T), c(T)),
         ('Prospectos: Leads entrantes, Zonas y prospectos', c(S, 'Sus leads y sus prospectos.'), c(S, 'Igual, y puede pasarle un lead a otro.'), c(T), c(T)),
         ('Prospectos: Distribuidores', c(N), c(S, 'Los que lleva, sin la lista completa.'), c(T), c(T)),
         ('Ventas: Ventas del mes, Semanas y meses, Por confirmar', c(S), c(S, 'Más el total del equipo contra la meta.'), c(T, 'No acredita ventas ni verifica pedidos.'), c(T)),
         ('Ventas: KPIs', c(S, 'Su tablero.'), c(S, 'Igual. Nadie ve el tablero de otro.'), c(T), c(T)),
         ('Ventas: Efectividad', c(N), c(S, 'La suya.'), c(T), c(T)),
         ('Plan: Revisión del lunes y Plan de 90 días', c(N, 'Ve sus compromisos, uno por uno.'), c(N, 'Igual.'), c(T), c(T)),
         ('Plan: Eventos, promociones e iniciativas', c(S), c(S), c(T, 'No autoriza sus propios eventos.'), c(T)),
         ('Plan: documentos de estrategia', c(N), c(N, 'Solo los que Dirección comparte.'), c(T), c(T)),
         ('Recursos y Buzón', c(T), c(T), c(T), c(T)),
         ('Ajustes', c(N), c(N), c(S, 'Sin dar accesos.'), c(T))]
    rows = [_tr([f'<b style="font-weight: 650;">{a}</b>', b, d, e, f]) for a, b, d, e, f in R]
    body = (_head('Quién ve qué', 'Todos entran a las mismas secciones. Lo que cambia es de quién son los datos: un vendedor ve lo suyo; Carlos y Dirección ven a todos. Con Dirección se quedan la revisión del lunes, el plan completo, la estrategia y los ajustes.' + (' Decidido el 15 de diciembre.' if e0 else ''))
            + f'<div style="padding: 0 36px 36px;">{_table(["Pantallas", "Vendedor, hoy", "Vendedor, en la app nueva" if e0 else "Vendedor, propuesta", "Carlos, director comercial", "Dirección: Eric y Diane"], rows, ["30%", "17%", "20%", "17%", "16%"])}</div>')
    return ('Quién ve qué, etapa 0' if e0 else 'Quién ve qué'), body


BOARDS = {'f_b_donde': (donde, 1100), 'f_b_quien': (quien, 1240), 'e_b_quien': (lambda: quien(e0=True), 1240)}
