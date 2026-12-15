from lib import *
from phone import row
from desk import top, band, wrap, split, person_filter, table, tr, card, nm, urg_item, urg_block, lnk
from r2 import ptop, pband, big, grid3

W = 390


def kv(k, v):
    return f'<div style="display: grid; grid-template-columns: 120px 1fr; gap: 8px; padding: 7px 0; border-bottom: 1px solid {RULE}; font-size: 14.5px;"><span style="color: {MUTED};">{k}</span><span>{v}</span></div>'


def head_card(kicker, title, sub=''):
    s = f'<p style="font-size: 14px; color: {MUTED};">{sub}</p>' if sub else ''
    return (f'<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{kicker}</p>'
            f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 25px; line-height: 1.15;">{title}</h2>{s}</div>{icon_btn("x", "Cerrar", color=INK)}</div>')


# ---------------- Cobranza ----------------
def cobranza():
    seg = [('Hasta 30 días', 61400, '#9fd0a8'), ('31 a 60', 48700, '#e8c37a'), ('61 a 90', 24820, '#f2a493'), ('Más de 90', 186000, '#e0604a')]
    tot = sum(v for _, v, _ in seg)
    stack = ''.join(f'<span style="flex: {v}; background: {c};"></span>' for _, v, c in seg)
    legend = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; color: {BANDMUTED};"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c}; outline: 1px solid #f1ecdf55;"></span>{n} <b class="num" style="color: {BANDTXT};">${v:,}</b></span>' for n, v, c in seg)
    stack_html = (f'<div style="flex: 2 1 520px;"><p style="font-size: 13px; color: {BANDMUTED}; font-weight: 600; margin-bottom: 8px;">Antigüedad del saldo</p>'
                  f'<div style="display: flex; gap: 2px; height: 14px; border-radius: 4px; overflow: hidden;" role="img" aria-label="Saldo por antigüedad">{stack}</div>'
                  f'<div style="display: flex; flex-wrap: wrap; gap: 6px 18px; margin-top: 10px;">{legend}</div></div>')
    b = (f'<section style="background: {BAND}; color: {BANDTXT};"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 24px; display: flex; flex-direction: column; gap: 16px;">'
         f'{serif_h1("Cuentas", 40)}{tabs(["Seguimiento", "Cartera", "Cobranza"], "Cobranza", dark=True)}'
         f'<div style="display: flex; flex-wrap: wrap; gap: 20px 40px; border-top: 1px solid #5c5b57; padding-top: 16px;">'
         f'<div style="flex: 1 1 220px;">{stat("Por cobrar", f"${tot:,}", "32 facturas de 18 clientes. Hace un mes: $371,800", None, None, link="Cómo se calcula")}</div>'
         f'<div style="flex: 1 1 220px;">{stat("Se espera cobrar en diciembre", "$141,700", "Según lo que prometió cada cliente", None, None, link="Ver promesas")}</div>'
         f'{stack_html}</div></div></section>')
    filt = (f'<div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 12px;">{person_filter()}'
            f'<span style="width: 1px; height: 28px; background: {RULE};"></span>{status_tabs([("Más de 90 días", 6, "r"), ("61 a 90", 3, "a"), ("31 a 60", 4, "n"), ("Todas", 18, "n")], "Más de 90 días")}</div>')
    urg = urg_block('Sin gestión en 30 días', 2, [
        urg_item('Distribuidora Altiplano · Carlos', '$78,300 · 3 facturas · la más vieja de 142 días. Envíos pausados.', chip('31 días', 'r'), lnk('Abrir')),
        urg_item('Bar Mezquite · José Luis', '$21,500 · 1 factura de 97 días.', chip('44 días', 'r'), lnk('Abrir'))])
    R = [('Distribuidora Altiplano', 'Carlos', '3', '$78,300', '142 días', 'Hace 31 días · "Pago parcial en enero"', '$25,000', True),
         ('Vinos del Puerto', 'Daniel', '2', '$34,900', '118 días', 'Hace 6 días · plan de pagos', '$12,000', False),
         ('Terraza Olivo', 'Carlos', '1', '$22,700', '104 días', 'Hace 9 días · promete el 20', '$22,700', False),
         ('Bar Mezquite', 'José Luis', '1', '$21,500', '97 días', 'Hace 44 días', '—', False),
         ('La Barra de Ana', 'Daniel', '2', '$16,200', '95 días', 'Hace 2 días · paga el 19', '$16,200', False),
         ('Hostal Cuatro Vientos', 'José Luis', '1', '$12,400', '91 días', 'Hace 8 días · transferencia', '$12,400', False)]
    rows = [tr([nm(a), p, f'<span class="num">{f}</span>', f'<span class="num" style="font-weight: 650;">{s}</span>', chip(d, 'r'), f'<span style="color: {MUTED};">{g}</span>', f'<span class="num">{pr}</span>'],
               ['left', 'left', 'right', 'right', 'left', 'left', 'right'], sel=sel) for a, p, f, s, d, g, pr, sel in R]
    left = urg + '<div style="height: 22px;"></div>' + filt + f'<p style="font-size: 13.5px; color: {MUTED}; margin-bottom: 4px;">La factura más vieja primero.</p>' + table(
        ['Cliente', 'Vendedor', 'Facturas', 'Saldo', 'Más antigua', 'Última gestión', 'Pronóstico dic'], rows, ['left', 'left', 'right', 'right', 'left', 'left', 'right'])
    right = card(f'''{head_card('Carlos · CDMX · distribuidor', 'Distribuidora Altiplano', 'Envíos pausados desde el 12 nov')}
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn('Llamar', 'tel', 'sec')}{btn('WhatsApp', 'wa', 'sec')}{btn('Registrar gestión', 'plus')}</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Saldo</p><p class="num" style="font-size: 19px; font-weight: 700; color: {RED};">$78,300</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Promete</p><p class="num" style="font-size: 19px; font-weight: 700;">$25,000</p><p style="font-size: 12.5px; color: {MUTED};">en enero</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Compró 2026</p><p class="num" style="font-size: 19px; font-weight: 700;">$96,500</p></div></div>
<div>{h2('Facturas')}<div style="margin-top: 4px;">{kv('A-2291 · 26 jul', '$38,100 · 142 días')}{kv('A-2354 · 22 ago', '$27,600 · 115 días')}{kv('A-2402 · 18 sep', '$12,600 · 88 días')}</div></div>
<div>{h2('Gestiones')}<p style="font-size: 14.5px; margin-top: 4px;"><b>14 nov, llamada (Carlos):</b> "Pago parcial en enero, piden quitar recargos."</p></div>''')
    return doc('Cobranza, propuesta', top('Cuentas') + b + wrap(split(left, right)), 1366, 1180, page=True)


# ---------------- Plan de 90 días ----------------
def plan():
    b = band('Plan de 90 días', ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'], 'Plan de 90 días', [
        stat('Compromisos', '46', '1 dic al 28 feb', None, None),
        stat('Hechos', '18 <span style="font-size: 17px; color: #c9c4b7;">de 46</span>', 'A esta altura el plan pide 16', 39, 35),
        stat('Vencidos', '3', 'Semana pasada: 5', None, None, link='Ver'),
        stat('Vencen en siete días', '5', '2 son de Dirección', None, None, link='Ver'),
    ], right=btn('Agregar compromiso', 'plus'))
    filt = (f'<div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 12px;">'
            f'{status_tabs([("Vencidos", 3, "r"), ("Esta semana", 5, "a"), ("Después", 20, "n"), ("Hechos", 18, "g")], "Esta semana")}'
            f'<span style="width: 1px; height: 28px; background: {RULE};"></span>{status_tabs([(n, "", "n") for n in ["Todos", "Dirección", "José Luis", "Carlos", "Daniel"]], "Todos")}</div>')
    R = [('Presupuesto 2027 por persona y plaza', 'Dirección', 'Metas 2027 en Spark antes del 1 de enero', 'Hoy', 'a', True),
         ('Lista de restaurantes de lujo en San Miguel', 'José Luis', '15 lugares con comprador', 'Vie 18', 'n', False),
         ('3 catas virtuales con vino enviado', 'Carlos', '3 catas con fecha y vino entregado', 'Vie 18', 'n', False),
         ('Propuesta de cierres de inicio de año', 'Carlos', 'Vinos, precio y a quién', 'Sáb 19', 'n', False),
         ('Separar en Zoho las muestras de CDMX', 'Dirección', 'Almacén CDMX con cada muestra', 'Dom 20', 'n', False)]
    rows = [tr([nm(t), q, f'<span style="color: {MUTED};">{m}</span>', chip(d, k)], sel=s) for t, q, m, d, k, s in R]
    left = filt + table(['Compromiso', 'De quién', 'Se mide', 'Para cuándo'], rows)
    right = card(f'''{head_card('Dirección · Plan de 90 días', 'Presupuesto 2027 por persona y plaza')}
{kv('Se mide', 'Metas 2027 cargadas en Spark antes del 1 de enero; lista de precios en Materiales')}{kv('Para cuándo', '<b>Hoy</b>, 16 dic')}{kv('Avance', 'José Luis y Carlos listos; falta Daniel y la plaza de Querétaro')}
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn('Marcar hecho', 'check')}{btn('Cambiar fecha', 'cal', 'sec')}</div>
<div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Notas de la revisión del lunes</p><p style="font-size: 14.5px; margin-top: 4px;">14 dic: se mueve a hoy; Diane revisa precios de exportación.</p></div>''')
    return doc('Plan de 90 días, propuesta', top('Plan') + b + wrap(split(left, right)), 1366, 900, page=True)


# ---------------- Eventos ----------------
def eventos():
    b = band('Eventos', ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'], 'Eventos', [
        stat('Por autorizar', '2', 'La más vieja: hace 2 días', None, None, link='Ver'),
        stat('Botellas en eventos, diciembre', '54', 'Presupuesto del mes: 72', 75, 52),
        stat('Venta atribuida a eventos', '$86,200', '2026. Por cada $1 en vino de evento: $4.10 en venta', None, None, link='Cómo se calcula'),
        stat('Sin resultado reportado', '1', 'Se reporta 7 días después', None, None, link='Ver'),
    ], right=btn('Pedir un evento', 'plus'))
    filt = f'<div style="margin-bottom: 12px;">{status_tabs([("Por autorizar", 2, "a"), ("Autorizados", 3, "n"), ("Por reportar", 1, "r"), ("Cerrados", 14, "g")], "Por autorizar")}</div>'
    R = [('Cata para el piso de Casa Olmo', 'José Luis', 'Jue 7 ene', '8 botellas · $2,400', '$18,000', True),
         ('Capacitación en Ópalo para 3 restaurantes', 'Carlos', 'Mar 12 ene', '12 botellas · $3,600', '$42,000', False)]
    rows = [tr([nm(t), q, d, f'<span class="num">{c}</span>', f'<span class="num">{v}</span>'], ['left', 'left', 'left', 'left', 'right'], sel=s) for t, q, d, c, v, s in R]
    left = filt + table(['Evento', 'Pide', 'Fecha', 'Vino y costo', 'Venta esperada'], rows) + f'''<section style="margin-top: 26px;">{h2('Cómo se autoriza un evento')}
<ol style="margin: 8px 0 0; padding-left: 20px; font-size: 14.5px; color: {MUTED}; display: flex; flex-direction: column; gap: 4px;">
<li>Se pide con números, 15 días antes: a quién va, cuántos, botellas y venta esperada.</li><li>Venta esperada de al menos 3 veces el costo del vino.</li>
<li>Dirección autoriza; las botellas salen como pedido en $0 en Zoho.</li><li>A los 7 días: nombres, fotos, botellas usadas y pedidos que salieron.</li></ol></section>'''
    right = card(f'''{head_card('José Luis · pidió el lunes 14', 'Cata para el piso de Casa Olmo', 'Jueves 7 de enero, 17:00 · 14 meseros y 2 capitanes')}
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Costo del vino</p><p class="num" style="font-size: 19px; font-weight: 700;">$2,400</p><p style="font-size: 12.5px; color: {MUTED};">8 botellas</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Venta esperada</p><p class="num" style="font-size: 19px; font-weight: 700;">$18,000</p><p style="font-size: 12.5px; color: {GRN}; font-weight: 650;">7.5 veces el costo</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Casa Olmo 2026</p><p class="num" style="font-size: 19px; font-weight: 700;">$64,300</p><p style="font-size: 12.5px; color: {MUTED};">Catalogado</p></div></div>
{kv('Vinos', 'Chenin Blanc, Rosado, Tinto Joven, Tempranillo Gran Reserva')}{kv('Objetivo', 'Que el piso venda por copa el Chenin Blanc y el Rosado')}
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn('Autorizar', 'check')}{btn('Pedir cambios', None, 'sec')}{btn('No autorizar', None, 'sec')}</div>''')
    return doc('Eventos, propuesta', top('Plan') + b + wrap(split(left, right)), 1366, 1000, page=True)


# ---------------- Promociones y estrategia ----------------
def estrategia():
    b = band('Promociones y estrategia', ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'], 'Promociones y estrategia', [
        stat('Promociones activas', '2', 'Bonificación 8% · Cierres de inicio de año', None, None, link='Ver'),
        stat('Metas 2027 cargadas', '2 de 3', 'Falta Daniel', 67, None, link='Cargar'),
        stat('Vendido 2026 al 16 dic', '$3,412,900', '89% del presupuesto de $3,840,000. Ritmo: 96%', 89, 96),
    ])
    P = [('Bonificación 8%', 'Clientes que suben 20% su compra trimestral reciben 8% en vino', '1 oct al 31 dic', '6 cuentas cerca · 4 ya la ganaron', 'Activa', 'g'),
         ('Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021, Malbec 2020', '5 ene al 15 feb', 'Carlos propone la lista el 19 dic', 'En preparación', 'a')]
    promos = ''.join(f'<div style="display: flex; gap: 16px; padding: 14px 0; border-bottom: 1px solid {RULE}; align-items: flex-start;"><div style="flex: 1;"><p style="font-weight: 700;">{t}</p><p style="color: {MUTED}; font-size: 14.5px;">{d}</p>'
                     f'<p style="font-size: 13.5px; margin-top: 4px;">{f} · {s}</p></div>{chip(e, k)}</div>' for t, d, f, s, e, k in P)
    M = [('José Luis', 'San Miguel y Querétaro', '$1,550,000', '$1,284,600', '+21%'), ('Carlos', 'CDMX y Monterrey', '$2,040,000', '$1,716,300', '+19%'), ('Daniel', 'CDMX, Ópalo', '—', '$412,000', 'Por cargar')]
    rows = [tr([nm(n, z), f'<span class="num">{m}</span>', f'<span class="num">{v}</span>', chip(c, 'g' if c.startswith('+') else 'a')], ['left', 'right', 'right', 'left']) for n, z, m, v, c in M]
    left = f'<section>{h2("Promociones", btn("Agregar promoción", "plus", "sec"))}{promos}</section><section style="margin-top: 28px;">{h2("Metas 2027 por persona")}' + table(['Persona', 'Meta 2027', 'Vendido 2026', 'Crecimiento'], rows, ['left', 'right', 'right', 'left']) + '</section>'
    docs = ''.join(f'<li style="padding: 10px 0; border-bottom: 1px solid {RULE}; display: flex; gap: 10px; align-items: center;">{ic("doc", 20, MUTED)}<div style="flex: 1;"><p style="font-weight: 650;">{t}</p><p style="font-size: 13px; color: {MUTED};">{d}</p></div></li>'
                   for t, d in [('Diagnóstico del equipo de ventas', 'Estructura y ruta · nov 2026'), ('Reglas de comisión y del CRM', 'Vigente desde el 7 dic'), ('Plan comercial 2027', 'Borrador · Dirección')])
    right = card(f'{h2("Documentos de estrategia", lnk("Agregar"))}<ul style="list-style: none; padding: 0; margin: 0;">{docs}</ul><p style="font-size: 13px; color: {MUTED};">Solo Dirección los ve.</p>')
    return doc('Promociones y estrategia, propuesta', top('Plan') + b + wrap(split(left, right)), 1366, 960, page=True)


# ---------------- Distribuidores ----------------
def distribuidores():
    b = band('Prospectos', ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores'], 'Distribuidores', [
        stat('Distribuidores nuevos con pedido', '1 de 3', 'Meta al 31 ene. Norvin fue el último', 33, None),
        stat('En proceso', '16', '13 sin contacto en más de 30 días', None, None, link='Ver los fríos'),
        stat('Por contactar', '9', 'Identificados, sin primer contacto', None, None, link='Ver'),
    ], right=btn('Nuevo distribuidor', 'plus'))
    filt = f'<div style="margin-bottom: 12px;">{status_tabs([("En proceso", 16, "n"), ("Fríos", 13, "a"), ("Por contactar", 9, "n"), ("Catalogados", 1, "g"), ("Rechazados", 17, "n")], "En proceso")}</div>'
    R = [('Norvin', 'Monterrey · Noreste', 'Carlos', 'Ayer · llamada', 'Cata con restaurantes el 21 ene', True),
         ('Cava del Golfo', 'Veracruz · Golfo', 'Carlos', 'Hace 9 días', 'Mandar lista de precios', False),
         ('Selecta Occidente', 'Guadalajara · Occidente', 'José Luis', 'Hace 12 días', 'Cita en Guadalajara en enero', False),
         ('Bodega Querétaro Gourmet', 'Querétaro · Bajío', 'José Luis', 'Hace 4 días', 'Muestras para su equipo', False),
         ('Distribuidora Peninsular', 'Mérida · Caribe', 'Carlos', 'Hace 21 días', 'Volver a llamar', False)]
    rows = [tr([nm(n, z), q, f'<span style="color: {MUTED};">{u}</span>', s], sel=sel) for n, z, q, u, s, sel in R]
    left = filt + f'<p style="font-size: 13.5px; color: {MUTED}; margin-bottom: 4px;">El contacto más reciente primero.</p>' + table(['Distribuidor', 'Lleva', 'Último contacto', 'Siguiente paso'], rows)
    right = card(f'''{head_card('Carlos · Noreste · iniciativa de Monterrey', 'Norvin', 'Mauricio Garza, compras · ya nos compra poco')}
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn('Llamar', 'tel', 'sec')}{btn('WhatsApp', 'wa', 'sec')}{btn('Registrar contacto', 'plus')}</div>
{kv('Compró 2026', '$58,400 · 2 pedidos')}{kv('Siguiente paso', 'Cata para 8 grupos de San Pedro, 21 de enero')}{kv('Tarea ligada', 'Monterrey: cata con Norvin · vencida 2 días')}
<div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Último contacto</p><p style="font-size: 14.5px; margin-top: 4px;">Ayer, llamada: acepta la cata; propone el 21. Pide muestras de Chenin Blanc y Tempranillo.</p></div>''')
    return doc('Distribuidores, propuesta', top('Prospectos') + b + wrap(split(left, right)), 1366, 960, page=True)


# ---------------- Zonas y prospectos ----------------
def zonas():
    b = band('Prospectos', ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores'], 'Zonas y prospectos', [
        stat('Vendido 2026', '$3,412,900', 'En 3 de 11 zonas', None, None),
        stat('Brecha más grande', 'CDMX y Centro', '$1.43 millones contra su potencial', None, None, link='Por qué'),
        stat('Prospectos trabajados', '41', 'de 71 identificados', 58, None),
    ], right=f'<div style="display: flex; gap: 8px;">{btn("Ranking", None, "band")}{btn("Mapa", "pin", "band")}</div>')
    Z = [('CDMX y Centro', 'Con presencia', '$2,069,900', '$3,500,000', 100, 9, 19), ('Noroeste (Tijuana, Sonora, Sinaloa)', 'Sin presencia', '$0', '$795,100', 56, 6, 9),
         ('Occidente (Guadalajara, Vallarta)', 'Sin presencia', '$0', '$721,200', 50, 7, 11), ('Bajío', 'Con presencia', '$1,284,600', '$1,980,000', 49, 11, 14),
         ('Noreste (Monterrey)', 'Poca presencia', '$58,400', '$673,200', 43, 6, 10), ('Golfo (Veracruz, Tabasco)', 'Sin presencia', '$0', '$380,900', 27, 2, 8)]
    rows = [tr([nm(z), chip(e, 'g' if e == 'Con presencia' else ('a' if e == 'Poca presencia' else 'r')), f'<span class="num">{v}</span>', f'<span class="num">{p}</span>',
                f'<div style="width: 180px; max-width: 100%;">{bar(br, None, ACC, RULE, 8)}</div>', f'<span class="num">{t} de {i}</span>'], ['left', 'left', 'right', 'right', 'left', 'left']) for z, e, v, p, br, t, i in Z]
    left = f'<p style="font-size: 13.5px; color: {MUTED}; margin-bottom: 4px;">La zona con más venta por ganar primero. La barra es lo que falta para su potencial.</p>' + table(
        ['Zona', 'Presencia', 'Vendido 2026', 'Potencial', 'Brecha', 'Prospectos trabajados'], rows, ['left', 'left', 'right', 'right', 'left', 'left'])
    right = card(f'''{head_card('Zona · Carlos', 'Noreste (Monterrey)', 'Poca presencia · un distribuidor flojo (Norvin)')}
{kv('Vendido 2026', '$58,400')}{kv('Potencial', '$673,200 al año, según restaurantes de su nivel')}{kv('En marcha', 'Cata con Norvin el 21 ene; Grupo Montaña pide precios')}
<div>{h2('Prospectos de la zona')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">
{"".join(f'<li style="display: flex; justify-content: space-between; gap: 8px; padding: 9px 0; border-bottom: 1px solid {RULE};"><span>{n}</span>{chip(s, k)}</li>' for n, s, k in [('Grupo Montaña (4 locales)', 'Lead nuevo', 'r'), ('Restaurante Ébano', 'Contacto inicial', 'n'), ('Hotel Valle Oriente', 'Por contactar', 'n')])}
</ul>{lnk('Ver los 10')}</div>''')
    return doc('Zonas y prospectos, propuesta', top('Prospectos') + b + wrap(split(left, right)), 1366, 960, page=True)


# ---------------- Recursos (phone) ----------------
def recursos_tel():
    b = pband(['Materiales', 'Premios'], 'Materiales', f'''<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #58564f; padding: 0 12px; color: {BANDMUTED};">{ic('search', 20)}<span>Buscar ficha, vino o premio</span></label>
<p style="font-size: 13.5px; color: {BANDMUTED};">Lo que más compartió el equipo este mes: ficha del Chenin Blanc (14 veces).</p>''')

    def item(t, d, kind):
        return (f'<div style="display: flex; gap: 12px; align-items: center; padding: 12px 0; border-bottom: 1px solid {RULE};">'
                f'<span style="width: 44px; height: 54px; border-radius: 6px; background: {CARD}; border: 1px solid {RULE}; display: grid; place-items: center; color: {ACC}; flex: none;">{ic(kind, 22)}</span>'
                f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">{t}</p><p style="font-size: 13px; color: {MUTED};">{d}</p></div>'
                f'<button type="button" aria-label="Compartir {t} por WhatsApp" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid #b9b2a4; background: transparent; color: {INK}; display: grid; place-items: center;">{ic("wa", 20)}</button></div>')
    body = ptop() + b + f'''<section style="padding: 14px 16px 0;">{status_tabs([('Fichas', 12, 'n'), ('Presentaciones', 3, 'n'), ('Listas de precios', 2, 'n'), ('Fotos', 18, 'n')], 'Fichas')}</section>
<section style="padding: 6px 16px 18px;">
{item('Chenin Blanc 2024', 'Ficha técnica y nota de cata · español · 1 pág.', 'doc')}
{item('Rosado 2025', 'Ficha técnica · español e inglés', 'doc')}
{item('Tempranillo Gran Reserva 2019', 'Ficha técnica · Oro, Concours Mondial de Bruxelles', 'doc')}
{item('Tinto Joven Syrah 2023', 'Ficha técnica · español', 'doc')}
{item('Lista de precios 2027', 'Restaurantes y hoteles · vigente desde el 1 ene', 'doc')}
<a href="#" style="display: inline-flex; align-items: center; min-height: 44px; font-weight: 650;">Ver las 12 fichas</a></section>''' + bottom_tabs('Recursos', True)
    return doc('Recursos en teléfono, propuesta', body, W, 1000)


# ---------------- Buzón (phone) ----------------
def buzon_tel():
    b = pband(None, None, f'''{serif_h1('Buzón', 28)}{grid3(big('1', 'pregunta de Eric por responder', '#f2a493'), big('3', 'notas nuevas'), big('2', 'avisos de Spark'))}''')
    q = f'''<section style="padding: 16px 16px 0;"><div style="border: 1px solid #e3c6bd; background: {REDT}; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;">
<div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; font-weight: 700; color: {RED};">Pregunta de Eric · ayer</span>{chip('Por responder', 'r')}</div>
<p style="font-weight: 600;">En Zoho hay $28,600 en pedidos a "Público en general" a tu nombre. ¿Son ventas reales o muestras? ¿A qué clientes van?</p>
<label for="r1" style="font-size: 14px; font-weight: 700;">Tu respuesta</label>
<textarea id="r1" rows="3" style="width: 100%; border: 1px solid #b9b2a4; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; resize: none;"></textarea>
<div style="display: flex;">{btn('Responder', None, 'pri', True)}</div></div></section>'''
    notas = f'''<section style="padding: 18px 16px 18px;">{status_tabs([('Todo', 6, 'n'), ('Notas', 3, 'n'), ('Avisos', 2, 'n')], 'Todo')}
<div style="margin-top: 6px;">
{row('Bien: Rosa de Sal pidió $13,600', 'Nota de Eric · hoy', chip('Nota', 'g'))}
{row('Hotel Piedra Viva lleva 9 días vencido', 'Aviso de Spark · hoy', chip('Aviso', 'a'))}
{row('Esta semana: 14 contactos de 18 al ritmo', 'Aviso de Spark · hoy', chip('Aviso', 'a'))}
{row('La propuesta de Nube Baja la revisa Diane antes', 'Nota de Eric · lunes', chip('Nota', 'n'), '', False)}
</div></section>'''
    return doc('Buzón en teléfono, propuesta', ptop() + b + q + notas + bottom_tabs('Buzón', True), W, 1100)


# ---------------- Map of Spark ----------------
def mapa():
    S = [('Inicio', ['Hoy', 'Tareas'], ['Inicio', 'Tareas'], 'Tareas gana prioridad (alta, normal, baja).'),
         ('Cuentas', ['Seguimiento', 'Cartera', 'Cobranza'], ['Seguimiento', 'Cómo va cada una', 'Directorio', 'Cobranza', 'Copeo y embudo', 'Encuestas'],
          'Cartera junta Cómo va cada una y Directorio. Copeo, etapa y encuesta viven en la ficha de la cuenta.'),
         ('Prospectos', ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores'], ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores'], 'Sin cambios de lugar; cada lista abre su ficha.'),
         ('Ventas', ['Ventas del mes', 'KPIs'], ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Por confirmar', 'Efectividad'],
          'Semanas: flechas de semana o mes. Por confirmar: bloque por resolver. Efectividad: el detalle de cada KPI.'),
         ('Plan', ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'], ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'], 'Solo Dirección. Para la junta arriba de la revisión.'),
         ('Recursos', ['Materiales', 'Premios'], ['Materiales de venta', 'Premios y puntajes', 'Comunicaciones', 'Ajustes'], 'Comunicaciones pasa al Buzón. Ajustes, al menú de tu nombre.'),
         ('Buzón', ['Preguntas, notas y avisos'], ['Buzón'], 'Pasa a la barra de abajo en el teléfono.')]

    def pill(t, on):
        return f'<span style="display: inline-flex; align-items: center; min-height: 30px; padding: 0 10px; border-radius: 8px; background: {ACCT if on else "#ebe6da"}; color: {ACC if on else INK}; font-size: 14px; font-weight: 600;">{t}</span>'
    rows = ''.join(
        f'<div style="display: grid; grid-template-columns: 150px minmax(0, 1.2fr) 40px minmax(0, 1fr) minmax(0, 1.1fr); gap: 16px; align-items: start; padding: 16px 0; border-bottom: 1px solid {RULE};">'
        f'<p style="font-weight: 700; font-size: 17px;">{s}</p><div style="display: flex; flex-wrap: wrap; gap: 6px;">{"".join(pill(o, False) for o in old)}</div>'
        f'<span style="color: {MUTED}; padding-top: 4px;">{ic("right", 22)}</span><div style="display: flex; flex-wrap: wrap; gap: 6px;">{"".join(pill(n, True) for n in new)}</div>'
        f'<p style="font-size: 14px; color: {MUTED};">{note}</p></div>' for s, new, old, note in S)
    body = f'''<div style="padding: 40px 48px 48px;">
<p style="font-size: 14px; color: {MUTED}; font-weight: 650;">Spark, todas las pantallas</p>
<h1 style="font-family: {SERIF}; font-weight: 500; font-size: 44px; line-height: 1.1; margin-top: 4px;">De 25 pantallas a 17</h1>
<div style="display: grid; grid-template-columns: 150px minmax(0, 1.2fr) 40px minmax(0, 1fr) minmax(0, 1.1fr); gap: 16px; margin-top: 28px; padding-bottom: 8px; border-bottom: 2px solid {INK}; font-size: 13px; font-weight: 700; color: {MUTED};">
<span>Sección</span><span>Hoy</span><span></span><span>Propuesta</span><span>Qué cambia</span></div>{rows}
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 28px;">
<div><h2 style="font-size: 17px; font-weight: 700;">Vendedor en el teléfono</h2><p style="color: {MUTED}; margin-top: 4px;">Barra de abajo: Inicio, Cuentas, Ventas, Recursos, Buzón. No ve Plan ni Prospectos salvo sus leads, que le llegan como tarea.</p></div>
<div><h2 style="font-size: 17px; font-weight: 700;">Dirección en la computadora</h2><p style="color: {MUTED}; margin-top: 4px;">Barra de arriba con las seis secciones y el buscador. Cada lista abre su ficha a la derecha; cada número abre su explicación.</p></div></div></div>'''
    return doc('Mapa de Spark, propuesta', body, 1366, 1040)
