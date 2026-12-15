# Final phone screens, second part: the analytical pages audited against today's app.
from fp import *
from fp import CT, meta, camp

VT = ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Por confirmar']


def como_va(e0=False):
    # e0: stage 0. The new clients by month, the full 2025 and the last 12 months come back (Eric, 15 Dec).
    band = p_band(p_tabs(CT, 'Cómo va cada una'),
                  p_hero('Tus 26 cuentas, venta 2026 al 16 dic', '$1,284,600', '+18% contra 2025 a la misma fecha ($1,088,600)'),
                  p_stats(p_stat('Clientes activos', '22 de 26', 'Pidieron en los últimos 90 días.', 85)
                          + (p_stat_x('Clientes nuevos este mes', '1', 'Bistró Corredor. En el año: 4, y 3 volvieron a pedir.', mes_bars([0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1])) if e0
                             else p_stat('Clientes nuevos este mes', '1', 'Bistró Corredor. En el año: 4, y 3 volvieron a pedir.'))
                          + p_stat('Pedido promedio', '$12,500', '9 pedidos en diciembre.'), flush=False))
    perd = p_block('Pérdidas críticas', 2,
                   p_row('Cantina Los Arcos', '$149,600 a $122,700. Pide menos Rosado desde septiembre.', chip('−$26,900', 'r'), rule=REDL)
                   + p_row('Fonda Ámbar', '$89,100 a $79,300. Dejó de pedir el Tinto Joven en octubre.', chip('−$9,800', 'r'), line=False))
    gan = (f'<section style="margin: 12px 16px 0; border: 1px solid {GRNL}; background: {GRNT}; border-radius: 12px; padding: 10px 14px 2px;">'
           f'<h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">Ganancias fuertes {chip("3", "g")}</h2>'
           + p_row('Rosa de Sal', 'Cliente nuevo. Último pedido hace 1 día.', chip('+$98,400', 'g'), rule=GRNL)
           + p_row('Hacienda Tres Cruces', '$163,600 a $214,300. +31%.', chip('+$50,700', 'g'), rule=GRNL)
           + p_row('Hotel Piedra Viva', '$152,800 a $186,400. +22%.', chip('+$33,600', 'g'), line=False) + '</section>')
    chips = p_chips([('Todas', 26, MUTED), ('Ya les tocaba', 2, AMB), ('Al corriente', 23, GRN), ('Inactivas', 1, MUTED), ('Con copeo', 6, ACC)], 'Todas', '18px 16px 2px')

    Y25 = {'Hacienda Tres Cruces': ('$171,900', '$222,600'), 'Hotel Piedra Viva': ('$159,300', '$192,900'), 'La Mezcalera del Jardín': ('$146,000', '$158,500'),
           'Cantina Los Arcos': ('$157,400', '$130,500'), 'Terraza Nopal': ('$61,900', '$64,300')}

    def a(n, v, d, k, m, tags='', line=True):
        ex = meta(m) + (meta(f'2025 completo {Y25[n][0]} · 12 meses {Y25[n][1]}') if e0 else '') + (f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px;">{tags}</span>' if tags else '')
        return p_row(n, f'<span class="num" style="color: {INK}; font-weight: 650;">{v}</span> en 2026', chip(d, k), line, extra=ex)
    lst = ('<div style="padding: 2px 16px 0;">'
           + a('Hacienda Tres Cruces', '$214,300', '+31%', 'g', 'Compra regular · cada 18 días · último 11 dic', chip('Copeo: Chenin Blanc', 'acc'))
           + a('Hotel Piedra Viva', '$186,400', '+22%', 'g', 'Catalogado · cada 25 días · último 2 dic', chip('Copeo: Rosado', 'acc'))
           + a('La Mezcalera del Jardín', '$151,900', '+9%', 'g', 'Compra regular · cada 20 días · último 5 dic', chip('Copeo: Rosado', 'acc'))
           + a('Cantina Los Arcos', '$122,700', '−18%', 'r', 'Compra regular · cada 21 días · último 14 dic')
           + a('Terraza Nopal', '$61,200', '+4%', 'g', 'Catalogado · cada 24 días · último 9 dic', line=False)
           + p_link('Ver las 26') + '</div>')
    emb = p_sec('Embudo: en qué etapa está cada cuenta', '',
                p_bars([('Contacto inicial', 3), ('En proceso', 4), ('Catalogado', 8), ('Compra regular', 11)], 11, '{}', 118, 28), 16)
    body = p_top() + band + perd + gan + chips + p_hint('La que más compra primero.') + lst + emb + p_foot('Cuentas')
    return ('Cómo va cada una, etapa 0' if e0 else 'Cómo va cada una, final'), body


def ventas(e0=False):
    # e0: stage 0. A rep also sees the team's total against the goal (Eric, 15 Dec).
    band = p_band(p_title('Diciembre 2026', right=arrows('')), p_tabs(VT, 'Ventas del mes'),
                  p_hero('Vendido al 16 de diciembre', '$112,300', '70% de tu meta de $160,000'),
                  f'<div>{sbar(70, 57, ROSE, BR, 8, BANDTXT)}<p style="display: flex; justify-content: space-between; font-size: 13px; color: {BANDMUTED}; margin-top: 6px;"><span>La raya es el ritmo del mes: 57%</span><span>Meta</span></p></div>',
                  p_stats(p_stat('Contra el ritmo', '+$20,900', 'Si sigues así cierras en $197,000.', tone='g')
                          + p_stat('Contra diciembre 2025', '+16%', 'A la misma fecha llevabas $96,800.', tone='g')
                          + p_stat('Lo que viene en 4 semanas', '$131,200', 'Resurtidos de tus clientes, clientes nuevos y cobranza.')
                          + (p_stat('El equipo en diciembre', '$234,000', '69% de la meta de $340,000. Va $39,700 arriba del ritmo.', 69, 57) if e0 else ''), flush=False))
    det = (f'<section style="padding: 14px 16px 0;"><div>' + p_kv('Órdenes', '9', 'de 9 clientes') + p_kv('Sin facturar', '$0')
           + p_kv('Facturado sin pagar', '$22,300', '2 facturas', line=False) + '</div></section>')
    res = p_block('Por resolver', 4,
                  p_row('2 pedidos por confirmar', '$28,600 a "Público en general". No cuentan como venta hasta que digas qué son.', chip('Decir qué son', 'r'), rule=AMBL)
                  + p_row('Café Arriero', 'Sin pedido este mes. Último 12 nov · $8,400', chip('34 días', 'a'), rule=AMBL)
                  + p_row('Vinoteca Salto', 'Sin pedido este mes. Último 6 nov · $12,900', chip('40 días', 'a'), rule=AMBL)
                  + p_row('Mercado 33', 'Sin pedido este mes. Último 28 oct · $5,600', chip('49 días', 'a'), line=False), 'a')
    plan = p_sec('Meta de ventas 2026', p_link('Mes por mes'),
                 f'<div style="padding: 2px 0 4px;"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">'
                 f'<span style="font-size: 14px; color: {MUTED};">Vendido en el año</span><span class="num" style="font-weight: 700; font-size: 17px;">$1,284,600</span></div>'
                 f'<div style="margin: 8px 0 6px;">{sbar(95, 95, ACC, RULE, 8, INK)}</div></div>'
                 + f'<div style="border-top: 1px solid {RULE}; margin-top: 6px;">'
                 + p_kv('Meta a la fecha', '$1,281,400', 'Vas $3,200 arriba.', sub_color=GRN)
                 + p_kv('Meta del año', '$1,350,000', 'Llevas 95%.')
                 + p_kv('Meta 2027', '$1,550,000', '+21% sobre 2026', line=False) + '</div>')
    sem = p_sec('Por semana', '', p_bars([('1 al 6 dic', 49200), ('7 al 13 dic', 40800), ('14 al 16 dic', 22300)], 49200, '${:,}', 96, 70))
    ords = [('15 dic', 'Rosa de Sal', 'SO-1204 · facturada, sin pagar', 13600), ('14 dic', 'Cantina Los Arcos', 'SO-1201 · facturada, sin pagar', 8700),
            ('11 dic', 'Hacienda Tres Cruces', 'SO-1196 · pagada', 21600), ('9 dic', 'Terraza Nopal', 'SO-1189 · pagada', 7900), ('8 dic', 'Casa Olmo', 'SO-1185 · pagada', 11300)]
    ped = p_sec('Órdenes del mes', p_count('9 · sin IVA, de Zoho'), ''.join(
        f'<button type="button" style="width: 100%; border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; min-height: 56px; display: flex; '
        f'align-items: center; gap: 12px; text-align: left; padding: 6px 0;"><span class="num" style="width: 48px; font-size: 13px; color: {MUTED}; font-weight: 650;">{d}</span>'
        f'<span style="flex: 1; min-width: 0;"><span style="display: block; font-weight: 600;">{n}</span><span style="display: block; font-size: 13px; color: {MUTED};">{st}</span></span>'
        f'<span class="num" style="font-weight: 650;">${v:,}</span></button>' for d, n, st, v in ords)
        + p_link('Ver las 9'))
    body = p_top() + band + det + res + plan + sem + ped + p_foot('Ventas')
    return ('Ventas del mes del vendedor, etapa 0' if e0 else 'Ventas del mes del vendedor, final'), body


KPJ = [('Ventas contra presupuesto', 'Resultados · 60', 45, 'Proyectas 123% de la meta del mes.', 45),
       ('Cuentas nuevas calificadas', 'Resultados · 60', 10, '1 de 2 del mes, con $3,500 o más.', 5),
       ('Copeos activos', 'Resultados · 60', 5, '2 de 3.', 3),
       ('Contactos del mes', 'Actividad en el CRM · 25', 8, '73 de 72 al ritmo (30 por semana).', 8),
       ('Capacitaciones del mes', 'Actividad en el CRM · 25', 5, '1 de 2.', 3),
       ('Seguimientos al día', 'Actividad en el CRM · 25', 6, '23 de 26 cuentas sin fecha vencida.', 5),
       ('Tareas a tiempo', 'Actividad en el CRM · 25', 6, '4 de 5 cerradas a tiempo.', 5),
       ('Calidad de los contactos', 'Calidad · 15', 15, '78 de 100. Notas claras; faltan siguientes pasos con fecha.', 12)]


def kpis(e0=False):
    # e0: stage 0. A rep opens his own Efectividad from here (Eric, 15 Dec).
    band = p_band(p_title('Diciembre 2026', right=arrows('')), p_tabs(VT, 'KPIs'),
                  f'<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">86</p>'
                  f'<p style="font-size: 14px; color: {BANDMUTED}; padding-bottom: 5px;">de 100, estimado al 16 dic.<br>Ejecutivo comercial. Noviembre: 71.</p></div>',
                  p_stats(p_stat('Resultados', '53 de 60', pct=88) + p_stat('Actividad en el CRM', '21 de 25', pct=84)
                          + p_stat('Calidad de los contactos', '12 de 15', pct=80), flush=False))
    var = (f'<section style="margin: 16px 16px 0; border: 1px solid {AMBL}; background: {AMBT}; border-radius: 12px; padding: 10px 14px 2px;">'
           f'<h2 style="font-size: 16px; font-weight: 700;">Filtros para cobrar el variable</h2>'
           + p_row('Semanas con el CRM al día', '2 de 2 este mes. Esta semana te faltan 2 fechas: si el lunes sigue así, baja 5%.', chip('En riesgo', 'a'), rule=AMBL)
           + p_row('CRM al día la semana pasada', 'Semana del 7 al 13: al día.', chip('Cumple', 'g'), rule=AMBL)
           + p_row('Cartera al corriente', 'Nada con más de 30 días de vencido.', chip('Cumple', 'g'), line=False) + '</section>')
    rows, cur = '', ''
    for n, blk, p, note, pts in KPJ:
        if blk != cur:
            rows += f'<h3 style="font-size: 14px; font-weight: 700; color: {MUTED}; padding: 16px 0 2px;">{blk}</h3>'
            cur = blk
        pct = round(pts / p * 100)
        rows += (f'<button type="button" style="width: 100%; border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; padding: 11px 0; text-align: left; display: block; min-height: 60px;">'
                 f'<span style="display: flex; justify-content: space-between; gap: 10px;"><span style="font-weight: 650;">{n}</span>'
                 f'<span class="num" style="font-weight: 700; white-space: nowrap;">{pts} <span style="color: {MUTED}; font-weight: 500;">de {p}</span></span></span>'
                 f'<span style="display: block; margin: 7px 0 5px;">{sbar(pct, None, ACC if pct >= 60 else AMB, RULE, 6)}</span>'
                 f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{note}</span></button>')
    viajes = p_sec('Viajes de venta y servicio', '',
                   f'<p style="font-size: 14.5px; color: {MUTED};">Meta: entre 6 y 12 viajes de venta al año. Llevas 7.</p>'
                   + p_kv('Catas', '10') + p_kv('Capacitaciones', '1') + p_kv('Visitas a la bodega', '0') + p_kv('Detalles o Magnums', '0', line=False), 16)
    body = (p_top() + band + var + f'<section style="padding: 2px 16px 0;">{rows}'
            f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">Toca un indicador para ver cómo se calcula y qué cuentas lo mueven.</p></section>' + viajes
            + (p_sec('Efectividad 2026', '', p_yr('Tu efectividad en el año', '85 de 100', 'Cuánto de tu trabajo se vuelve venta: crecimiento, clientes nuevos y contactos que compran.', 85, line=False), 22) if e0 else '')
            + p_foot('Ventas'))
    return ('KPIs del vendedor, etapa 0' if e0 else 'KPIs del vendedor, final'), body


def lead_nuevo():
    inner = (sheet_head('Nuevo', 'Lead nuevo', 'Un lugar que conociste y quieres que alguien siga')
             + f'''<div style="padding: 14px 16px 0; display: flex; flex-direction: column; gap: 16px;">
<div><label for="l1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Lugar o persona</label>
<input id="l1" value="Restaurante Nogal, San Miguel" style="width: 100%; min-height: 46px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};"></div>
<div><label for="l2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Con quién hablar</label>
<input id="l2" value="Chef Martín Peña · 415 555 0115" style="width: 100%; min-height: 46px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};"></div>
<div><label for="l3" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué viste</label>
<div style="position: relative;"><textarea id="l3" rows="3" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 48px 10px 12px; font: inherit; color: {INK}; resize: none;">Cené ahí el sábado. Carta corta, sin vinos mexicanos de altura. El chef quiere probar el Chenin Blanc.</textarea>
<button type="button" aria-label="Dictar" style="position: absolute; right: 2px; top: 2px; width: 44px; height: 44px; border: 0; background: transparent; color: {ACC}; display: grid; place-items: center;">{ic('mic', 20)}</button></div></div>
<div>{lab('Para quién')}{seg_btns(['José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'José Luis')}</div>
<div>{lab('Primer contacto antes de')}{seg_btns(['Mañana', 'Viernes 18', 'En una semana', 'Otra fecha'], 'Viernes 18')}</div>
</div>
<div style="margin-top: auto; padding: 14px 16px 16px;"><div style="display: flex; border-top: 1px solid {RULE}; padding-top: 12px;">{btn('Guardar y avisarle a José Luis', 'check', 'pri', True, 52)}</div>
<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: 8px;">Le llega a su Inicio como lead nuevo, con su tarea y la fecha.</p></div>''')
    return 'Lead nuevo, final', p_sheet('Lead nuevo', inner)


def registrar_menu(role='rep'):
    def opt(icon, title, sub, new=False, line=True):
        tag = chip('Nuevo', 'acc') if new else ''
        return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; '
                f'padding: 12px 0; display: flex; align-items: center; gap: 12px; min-height: 60px;">'
                f'<span style="width: 40px; height: 40px; border-radius: 10px; background: {ACCT}; color: {ACC}; display: grid; place-items: center; flex: none;">{ic(icon, 20)}</span>'
                f'<span style="flex: 1; min-width: 0;"><span style="display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15.5px;">{title}{tag}</span>'
                f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{sub}</span></span>{ic("right", 18, CHEV)}</button>')

    def acc(n, s, line=True):
        return p_row(n, s, '', line)
    inner = (sheet_head('', 'Registrar')
             + f'<div style="padding: 12px 16px 0;"><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Contacto con una cuenta</p>'
               f'<label style="display: flex; align-items: center; gap: 8px; min-height: 46px; border: 1px solid {FIELD}; border-radius: 10px; padding: 0 12px; color: {MUTED};">'
               f'{ic("search", 18)}<span>Buscar cuenta</span></label>'
               f'<p style="font-size: 13px; color: {MUTED}; font-weight: 650; margin-top: 12px;">{"Las últimas que abriste" if role == "dir" else "Te tocan hoy"}</p>'
             + (acc('Mesón Tula, Condesa', 'Carlos · seguimiento vencido hace 1 día')
                + acc('Hotel Piedra Viva', 'José Luis · seguimiento vencido hace 9 días')
                + acc('Lone Star Vinos', 'Tito · casa · importador en Texas', False)
                if role == 'dir' else
                acc('La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.')
                + acc('Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.')
                + acc('Rosa de Sal', 'Agradecer el pedido y ofrecer la capacitación de enero.', False))
             + '</div>'
             + f'<div style="margin-top: 14px; padding: 14px 16px 18px; border-top: 1px solid {RULE};"><p style="font-size: 14px; font-weight: 700;">Otra cosa</p>'
             + (opt('check', 'Tarea para alguien del equipo', 'Qué, quién y para cuándo') if role == 'dir' else '')
             + opt('plus', 'Cliente o prospecto nuevo', 'Un lugar que vas a trabajar tú')
             + opt('pin', 'Lead para alguien del equipo', 'Un lugar que conociste y quieres que otro siga', True)
             + opt('cal', 'Evento', 'Una cata, capacitación o cena por autorizar', line=False)
             + '</div>')
    return ('Registrar de Dirección, final' if role == 'dir' else 'Registrar, final'), p_sheet('Registrar', inner, 60 if role == 'dir' else 120)


# ---------------- Ventas: Lo que viene, on the rep's phone (new idea; opens from the number in Ventas del mes) ----------------
def viene():
    back = (f'<a href="#" style="display: inline-flex; align-items: center; gap: 2px; min-height: 44px; margin: -8px 0 -6px -4px; color: {BANDMUTED}; font-weight: 650; '
            f'text-decoration: none;">{ic("left", 18)}Ventas</a>')
    band = p_band(back, p_title('Lo que viene'),
                  p_hero('Próximas 4 semanas', '$131,200', 'Del 17 de diciembre al 14 de enero'),
                  p_stats(p_stat('Les toca pedir', '$74,600', '9 clientes. 2 ya se pasaron de su fecha.')
                          + p_stat('Primeros pedidos de clientes nuevos', '$9,700', 'De 3 prospectos, por la probabilidad de su etapa.')
                          + p_stat('Cobranza prometida', '$46,900', '4 clientes dijeron que pagan en estas fechas.'), flush=False))

    def brow(label, n, unit, v, pct, sel=False):
        return (f'<button type="button" {"aria-expanded=\"true\" " if sel else ""}style="display: grid; grid-template-columns: 116px 1fr 78px 16px; gap: 8px; align-items: center; width: 100%; '
                f'min-height: 56px; padding: 6px 8px; border: 0; border-bottom: 1px solid {RULE}; background: {ACCT if sel else "transparent"}; color: {INK}; text-align: left;">'
                f'<span><span style="display: block; font-weight: 650; font-size: 14.5px;">{label}</span><span class="num" style="display: block; font-size: 13px; color: {MUTED};">{n} {unit}</span></span>'
                f'<span>{sbar(pct, None, ACC, "#e3d2d6" if sel else RULE, 12)}</span><span class="num" style="text-align: right; font-weight: 650;">${v:,}</span>'
                f'<span style="display: grid; place-items: center; color: {CHEV};">{ic("down" if sel else "right", 16)}</span></button>')

    def inner(n, sub, v, line=True):
        return (f'<button type="button" style="display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; min-height: 60px; padding: 8px 8px 8px 12px; border: 0; '
                f'border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; text-align: left;"><span style="min-width: 0;">'
                f'<span style="display: block; font-weight: 700;">{n}</span><span style="display: block; font-size: 13px; color: {MUTED};">{sub}</span></span>'
                f'<span class="num" style="font-weight: 650; white-space: nowrap;">{v}</span></button>')
    R = [('17 al 23 dic', 1, 3200), ('24 al 31 dic', 3, 33100), ('1 al 7 ene', 2, 16100), ('8 al 14 ene', 1, 2500)]
    res = p_sec('Les toca pedir', p_count('9 clientes · $74,600'),
                brow('Ya les tocaba', 2, 'clientes', 19700, round(19700 / 33100 * 100), True)
                + f'<div style="border-left: 3px solid {ACC}; margin: 0 0 4px 8px;">'
                + inner('Vinoteca Salto', 'Pide cada 30 días y lleva 40.', '~$11,600') + inner('Café Arriero', 'Pide cada 28 días y lleva 34.', '~$8,100', False) + '</div>'
                + ''.join(brow(l, n, 'cliente' if n == 1 else 'clientes', v, round(v / 33100 * 100)) for l, n, v in R))
    nue = p_sec('Clientes nuevos', p_count('10 · $746,000 al año'),
                brow('Contacto inicial', 3, 'lugares', 96000, round(96000 / 650000 * 100)) + brow('En proceso', 7, 'lugares', 650000, 100)
                + f'<p style="font-size: 13.5px; color: {MUTED}; padding: 10px 0 0;">Lo que valdrían al año si compran. Lo probable: <b style="color: {INK};">$241,900</b>. '
                  f'El valor lo estima Spark y tú lo ajustas en la ficha de cada uno.</p>', 22)
    body = p_top() + band + p_hint('Toca una barra para ver quién está ahí.') + res + nue + p_foot('Ventas')
    return 'Lo que viene del vendedor, idea nueva', body
