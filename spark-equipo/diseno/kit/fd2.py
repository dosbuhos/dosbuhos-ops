# Final computer screens, part 2: Ventas (audited against today's five tabs), Plan, Zonas with the map, Distribuidores.
import math
from fd import *
from fd import CT, VT, PT, PRT, _fix, nw, acts
import mx


def gauge(pct, w=190):
    r, cx, cy, sw = 78, 100, 96, 18

    def arc(a0, a1, col):
        x0 = cx - r * math.cos(math.pi * a0); y0 = cy - r * math.sin(math.pi * a0)
        x1 = cx - r * math.cos(math.pi * a1); y1 = cy - r * math.sin(math.pi * a1)
        return f'<path d="M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}" stroke="{col}" stroke-width="{sw}" fill="none"></path>'
    p = max(0, min(pct, 100)) / 100
    nx = cx - (r - 4) * math.cos(math.pi * p); ny = cy - (r - 4) * math.sin(math.pi * p)
    return (f'<svg viewBox="0 0 200 108" width="{w}" height="{round(w * 108 / 200)}" role="img" aria-label="{pct} de 100">'
            + arc(0, 0.39, '#b3402d') + arc(0.405, 0.69, '#a87a1c') + arc(0.705, 1, '#2f7a45')
            + f'<line x1="{cx}" y1="{cy}" x2="{nx:.1f}" y2="{ny:.1f}" stroke="{INK}" stroke-width="4" stroke-linecap="round"></line>'
              f'<circle cx="{cx}" cy="{cy}" r="6.5" fill="{INK}"></circle></svg>')


def spark(vals, w=300, h=72, top=40):
    n = len(vals); sx = (w - 8) / (n - 1)

    def y(v):
        return h - 5 - (min(v, top) / top) * (h - 10)
    pts = ' '.join(f'{4 + i * sx:.1f},{y(v):.1f}' for i, v in enumerate(vals))

    def bnd(a, c, col):
        return f'<rect x="0" y="{y(c):.1f}" width="{w}" height="{y(a) - y(c):.1f}" fill="{col}"></rect>'
    return (f'<svg viewBox="0 0 {w} {h}" style="display: block; width: 100%; height: auto;" role="img" aria-label="Contactos por semana, 16 semanas">'
            + bnd(30, top, GRNT) + bnd(15, 30, AMBT) + bnd(0, 15, REDT)
            + f'<polyline points="{pts}" fill="none" stroke="{ACC}" stroke-width="2" stroke-linejoin="round"></polyline>'
            + f'<circle cx="{4 + (n - 1) * sx:.1f}" cy="{y(vals[-1]):.1f}" r="3.5" fill="{ACC}" stroke="{GROUND}" stroke-width="1.5"></circle></svg>')


# contacts per week, 16 weeks; the last one (14 to 20 Dec) is in progress
WK = {'José Luis': [8, 20, 15, 12, 13, 26, 11, 18, 14, 21, 23, 27, 29, 28, 31, 14],
      'Carlos': [7, 10, 7, 8, 6, 15, 12, 14, 13, 13, 22, 26, 30, 33, 34, 19],
      'Daniel': [16, 20, 18, 15, 21, 18, 15, 20, 19, 22, 18, 21, 20, 24, 22, 9]}
MES_EN = {0: 'sep', 5: 'oct', 9: 'nov', 13: 'dic'}   # column where each month starts


def tendencia(n):
    v = WK[n]; a = round(sum(v[7:11]) / 4 + .001); b = round(sum(v[11:15]) / 4 + .001)
    return ('Subiendo', 'g') if b - a >= 4 else (('Bajando', 'r') if a - b >= 4 else ('Estable', 'n')), f'De {a} a {b} por semana: las últimas 4 completas contra las 4 anteriores.'


def heat():
    def cell(v, cur):
        bg, fg = (GRNT, GRN) if v >= 30 else ((AMBT, AMB) if v >= 15 else (REDT, RED))
        return (f'<td style="padding: 3px;"><div class="num" style="height: 34px; min-width: 34px; border-radius: 7px; background: {bg}; color: {fg}; font-weight: 700; '
                f'display: grid; place-items: center; border: 2px solid {INK if cur else bg};">{v}</div></td>')
    head = '<tr><th></th>' + ''.join(f'<th style="font-size: 12.5px; font-weight: 600; color: {MUTED}; text-align: left; padding: 0 3px 4px;">{MES_EN.get(i, "")}</th>' for i in range(16)) + '</tr>'
    body = ''.join(f'<tr><th scope="row" style="text-align: left; font-weight: 650; font-size: 14.5px; padding-right: 12px; white-space: nowrap;">{n}</th>'
                   + ''.join(cell(v, i == 15) for i, v in enumerate(vs)) + '</tr>' for n, vs in WK.items())
    return f'<div style="overflow-x: auto;"><table style="border-collapse: collapse; width: 100%;"><thead>{head}</thead><tbody>{body}</tbody></table></div>'


def lrow(k, v):
    return (f'<div style="display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; border-bottom: 1px solid {RULE}; font-size: 14.5px;">'
            f'<span style="color: {MUTED};">{k}</span><span class="num" style="font-weight: 650; text-align: right;">{v}</span></div>')


def cards3(*cs):
    return '<div style="display: flex; flex-wrap: wrap; gap: 16px; align-items: stretch;">' + ''.join(
        f'<div style="flex: 1 1 340px; min-width: 0; display: flex;">{c}</div>' for c in cs) + '</div>'


def pcard(inner):
    return f'<section style="border: 1px solid {RULE}; border-radius: 14px; background: {CARD}; padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; width: 100%;">{inner}</section>'


def phead(name, role, tag=''):
    return (f'<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;"><div><h2 style="font-size: 18px; font-weight: 700;">{name}</h2>'
            f'<p style="font-size: 13.5px; color: {MUTED};">{role}</p></div>{tag}</div>')


def cap(t):
    return f'<p style="font-size: 12.5px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: {MUTED};">{t}</p>'


# ---------------- Ventas del mes ----------------
MES = [('Enero', 85000, 78400, 120000, 109300), ('Febrero', 90000, 96200, 130000, 124800), ('Marzo', 100000, 91700, 140000, 131500),
       ('Abril', 100000, 104300, 145000, 150200), ('Mayo', 105000, 99800, 150000, 139600), ('Junio', 100000, 88600, 145000, 128400),
       ('Julio', 105000, 112900, 150000, 147900), ('Agosto', 110000, 101500, 155000, 151300), ('Septiembre', 125000, 131200, 170000, 163800),
       ('Octubre', 130000, 127400, 180000, 171200), ('Noviembre', 140000, 140300, 185000, 176600), ('Diciembre, al 16', 160000, 112300, 180000, 121700)]


def ventas():
    b = band('Diciembre 2026', VT, 'Ventas del mes', [
        d_stat('Vendido en diciembre', '$234,000', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57),
        d_stat('Contra diciembre 2025', '+13%', 'A la misma fecha: $207,400.', tone='g'),
        d_stat('Vendido en el año', '$3,000,900', '94% de $3,200,000. El ritmo pide 95%: faltan $53,400.', 94, 95),
        d_stat('Sin facturar', '$18,400', '2 pedidos. Facturado sin pagar: $83,500.'),
        d_stat('Por confirmar', '2 pedidos', '$28,600 que no cuentan todavía.', tone='a'),
    ], right=arrows(''))

    def money(label, val, pct, pace, line, tone=None):
        col = {None: MUTED, 'g': GRN, 'a': AMB}[tone]
        return (f'<div><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">'
                f'<span class="num" style="font-size: 30px; font-weight: 700; letter-spacing: -0.01em;">{val}</span><span style="font-size: 14px; color: {MUTED};">{label}</span></div>'
                f'<div style="margin: 8px 0 6px;">{sbar(pct, pace, ACC, RULE, 8, INK)}</div><p style="font-size: 13.5px; color: {col}; font-weight: {650 if tone else 400};">{line}</p></div>')

    def cells(items):
        return (f'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 14px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">'
                + ''.join(f'<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600; white-space: nowrap;">{k}</p>'
                          f'<p class="num" style="font-size: 16px; font-weight: 700; color: {c or INK};">{v}</p></div>' for k, v, c in items) + '</div>')
    jl = pcard(phead('José Luis', 'San Miguel, Bajío, Querétaro', chip('Arriba del ritmo', 'g')) + cap('Diciembre')
               + money('70% de $160,000', '$112,300', 70, 57, 'Va $20,900 arriba del ritmo del mes (la raya).', 'g')
               + cells([('Contra dic 2025', '+16%', GRN), ('Órdenes', '9', ''), ('Clientes', '9', ''), ('Sin facturar', '$0', ''), ('Facturado sin pagar', '$22,300', ''), ('Por confirmar', '$28,600', AMB)])
               + cap('Meta de ventas 2026') + money('95% de $1,350,000', '$1,284,600', 95, 95, 'Meta a la fecha: $1,281,400. Va $3,200 arriba.', 'g'))
    ca = pcard(phead('Carlos', 'CDMX, Monterrey, Caribe, Los Cabos', chip('Arriba del ritmo', 'g')) + cap('Diciembre')
               + money('68% de $180,000', '$121,700', 68, 57, 'Va $18,800 arriba del ritmo del mes (la raya).', 'g')
               + cells([('Contra dic 2025', '+10%', GRN), ('Órdenes', '14', ''), ('Clientes', '11', ''), ('Sin facturar', '$18,400', ''), ('Facturado sin pagar', '$61,200', ''), ('Por confirmar', '$0', '')])
               + cap('Meta de ventas 2026') + money('93% de $1,850,000', '$1,716,300', 93, 96, 'Meta a la fecha: $1,772,900. Le faltan $56,600.', 'a'))
    ti = pcard(phead('Tito · casa', 'Las cuentas que llevan Eric y Diane. No entra en el total del equipo.', chip('Sin meta', 'n')) + cap('Diciembre')
               + f'<div><span class="num" style="font-size: 30px; font-weight: 700; letter-spacing: -0.01em;">$34,400</span></div>'
               + cells([('Contra dic 2025', '+6%', GRN), ('Órdenes', '4', ''), ('Clientes', '4', ''), ('Sin facturar', '$0', ''), ('Facturado sin pagar', '$0', ''), ('Por confirmar', '$0', '')])
               + cap('Año 2026') + f'<div><span class="num" style="font-size: 30px; font-weight: 700; letter-spacing: -0.01em;">$412,000</span>'
                 f'<p style="font-size: 13.5px; color: {MUTED}; margin-top: 6px;">Con el importador de Texas: $148,000. En 2025, a la misma fecha: $388,700.</p></div>')
    top = filt(people('Equipo', True)) + cards3(jl, ca, ti)

    # Órdenes del mes: the same columns the page has today
    O = [('15 dic', 'Rosa de Sal', 'SO-1204', 'José Luis', 'Facturada', 'Sin pagar', 13600), ('15 dic', 'Bistró Lumbre', 'SO-1203', 'Carlos', 'Sin facturar', '', 16900),
         ('14 dic', 'Cantina Los Arcos', 'SO-1201', 'José Luis', 'Facturada', 'Sin pagar', 8700), ('14 dic', 'Café Olivar', 'SO-1200', 'Carlos', 'Sin facturar', '', 1500),
         ('14 dic', 'Hostal Azul', 'SO-1199', 'Carlos', 'Facturada', 'Pagada', 500), ('12 dic', 'Grupo Pinar Polanco', 'SO-1198', 'Carlos', 'Facturada', 'Sin pagar', 27400),
         ('11 dic', 'Hacienda Tres Cruces', 'SO-1196', 'José Luis', 'Facturada', 'Pagada', 21600), ('9 dic', 'Terraza Nopal', 'SO-1189', 'José Luis', 'Facturada', 'Pagada', 7900)]
    alo = ['left', 'left', 'left', 'left', 'left', 'left', 'right']
    orows = [tr([mut(nw(d)), nm(n), mut(so), nw(q), chip(f, 'a') if f == 'Sin facturar' else mut(f), (chip(p, 'g' if p == 'Pagada' else 'a') if p else mut('Falta la factura')), num(f'${v:,}')], alo)
             for d, n, so, q, f, p, v in O]
    ords = (f'<section>{sec_h("Órdenes del mes", mut("Antes de IEPS e IVA"))}'
            + f'<div style="margin-bottom: 10px;">{status_tabs([("Todas", 23, "n"), ("Sin facturar", 2, "a"), ("Sin pagar", 7, "a"), ("Pagadas", 14, "g")], "Todas")}</div>'
            + hint('La más reciente primero. Una fila abre el pedido con sus vinos.')
            + table(['Fecha', 'Cliente', 'Orden', 'Vendedor', 'Facturación', 'Pago', 'Total'], orows, alo) + lnk('Ver las 23') + '</section>')
    res = urg_block('Por resolver', 8, [
        urg_item('2 pedidos por confirmar', '$28,600 a "Público en general", de José Luis. No cuentan hasta decir qué son.', chip('Ventas', 'r'), lnk('Ver')),
        urg_item('Mesón Tula, Condesa · Carlos', 'Sin pedido este mes. Último: 2 nov, $9,700.', chip('44 días', 'a'), lnk('Abrir')),
        urg_item('Vinoteca Salto · José Luis', 'Sin pedido este mes. Último: 6 nov, $12,900.', chip('40 días', 'a'), lnk('Abrir')),
        urg_item('Café Arriero · José Luis', 'Sin pedido este mes. Último: 12 nov, $8,400.', chip('34 días', 'a'), lnk('Abrir')),
    ]) + lnk('Ver las 6 cuentas sin pedido este mes')

    def pc(sold, goal, cur=False):
        p = round(sold / goal * 100)
        col = MUTED if cur else (GRN if p >= 100 else (AMB if p >= 90 else RED))
        return f'<span class="num" style="color: {col}; font-weight: 650;">{p}%</span>'
    al = ['left'] + ['right'] * 8
    rows = []
    tj = tjs = tc = tcs = 0
    for m, gj, sj, gc, sc in MES:
        cur = m.startswith('Diciembre'); tj += gj; tjs += sj; tc += gc; tcs += sc
        rows.append(tr([f'<b>{m}</b>' if cur else m, num(f'${gj:,}', False), num(f'${sj:,}'), pc(sj, gj, cur), num(f'${gc:,}', False), num(f'${sc:,}'), pc(sc, gc, cur),
                        num(f'${sj + sc:,}'), pc(sj + sc, gj + gc, cur)], al, sel=cur))
    rows.append(tr(['<b>Año</b>', num(f'${tj:,}'), num(f'${tjs:,}'), pc(tjs, tj, True), num(f'${tc:,}'), num(f'${tcs:,}'), pc(tcs, tc, True), num(f'${tjs + tcs:,}'), pc(tjs + tcs, tj + tc, True)], al))

    def gh(t, n):
        return (f'<th colspan="{n}" style="padding: 0 12px 0 0;"><div style="margin-left: 36px; border-bottom: 2px solid {INK}; padding: 4px 0 5px; text-align: right; font-size: 14px; font-weight: 700;">{t}</div></th>')
    grp = f'<tr><th></th>{gh("José Luis", 3)}{gh("Carlos", 3)}{gh("Equipo", 2)}</tr>'
    tbl = table(['Mes', 'Meta', 'Vendido', '%', 'Meta', 'Vendido', '%', 'Vendido', '%'], rows, al).replace('<thead>', '<thead>' + grp, 1)
    mes = (f'<section style="margin-top: 32px;">{sec_h("Mes por mes: meta contra vendido", mut("Meta 2026: $3,200,000 · Meta 2027: $3,590,000"))}{tbl}'
           f'<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">Vendido: pedidos de Zoho sin impuestos, sin muestras ni la cuenta de la casa. Verde: 100% o más. Ámbar: de 90 a 99%. Rojo: menos de 90%.</p></section>')
    body = top + f'<div style="margin-top: 30px;">{split(ords, res)}</div>' + mes
    return pg('Ventas del mes, final', 'Ventas', b, body)


# ---------------- Semanas y meses ----------------
def semanas():
    toggle = (f'<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;"><div role="group" aria-label="Periodo" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">'
              f'<button type="button" aria-pressed="true" style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; background: {BANDTXT}; color: {INK}; font-weight: 650;">Semana</button>'
              f'<button type="button" style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; background: transparent; color: {BANDTXT}; font-weight: 650;">Mes</button></div>{arrows("")}</div>')
    b = band('Semana del 14 al 20 de diciembre', VT, 'Semanas y meses', [
        d_stat('Contactos del equipo', '42 <span style="font-size: 17px; color: #c9c4b7;">de 90</span>', 'Al miércoles el ritmo pide 54. La semana pasada cerró en 87.', 47, 60),
        d_stat('Por persona al día', '4.7', 'La meta es 6. La semana pasada: 5.8.', tone='a'),
        d_stat('Vendido en la semana', '$41,200', '5 órdenes. La semana pasada: $92,000 en 9.'),
        d_stat('Trabajo registrado', '22 h de 72 h', 'Estimado: visita 1 h, llamada 10 min, mensaje 5 min.'),
    ], right=toggle)

    def person(n, role, tag, k, pct, big, line, hrs, rows):
        box = {'g': (GRNT, GRNL), 'a': (AMBT, AMBL), 'r': (REDT, REDL)}[k]
        (trend, tk), tnote = tendencia(n)
        return pcard(phead(n, role, chip(tag, k))
                     + f'<div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap;">{gauge(pct, 170)}'
                       f'<div><p class="num" style="font-size: 34px; font-weight: 700; line-height: 1;">{big}</p><p style="font-size: 14px; color: {MUTED};">contactos al miércoles</p></div></div>'
                     + f'<div style="padding: 10px 12px; border-radius: 10px; background: {box[0]}; border: 1px solid {box[1]}; font-size: 14.5px;"><b>{line}</b><br>{hrs}</div>'
                     + '<div>' + ''.join(lrow(a, c) for a, c in rows) + '</div>'
                     + f'<div><div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">{cap("Tendencia, 16 semanas")}{chip(trend, tk)}</div>{spark(WK[n])}'
                       f'<p style="font-size: 13px; color: {MUTED}; margin-top: 6px;">{tnote}</p></div>')
    c3 = cards3(
        person('José Luis', 'San Miguel, Bajío, Querétaro', 'Regular · en curso', 'a', 78, '14 de 18', '4.7 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 6 h de 24 h.',
               [('Ventas de la semana', '$22,300 · 2 órd.'), ('Cuentas distintas', '11'), ('Visitas en persona', '5'), ('Llamadas', '3'), ('Mensajes (WhatsApp, correo)', '6'), ('Prospección', '2'), ('Catas, capacitaciones, eventos', '1'), ('Cobranza', '1')],
               ),
        person('Carlos', 'CDMX, Monterrey', 'Productiva · en curso', 'g', 100, '19 de 18', '6.3 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 9 h de 24 h.',
               [('Ventas de la semana', '$18,900 · 3 órd.'), ('Cuentas distintas', '15'), ('Visitas en persona', '8'), ('Llamadas', '5'), ('Mensajes (WhatsApp, correo)', '6'), ('Prospección', '4'), ('Catas, capacitaciones, eventos', '2'), ('Cobranza', '2')],
               ),
        person('Daniel', 'Embajador en CDMX', 'Floja · en curso', 'r', 50, '9 de 18', '3 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 6 h de 24 h.',
               [('Ventas de la semana', 'No lleva venta directa'), ('Cuentas distintas', '8'), ('Visitas en persona', '6'), ('Llamadas', '1'), ('Mensajes (WhatsApp, correo)', '2'), ('Prospección', '1'), ('Catas, capacitaciones, eventos', '2'), ('Cobranza', '0')],
               ))
    sem = (f'<section style="margin-top: 28px;">{sec_h("Semáforo", mut("Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15. La última va en curso."))}{heat()}</section>')
    C = [('16 dic', 'Carlos', 'Norvin, Monterrey', 'Prospección', 'Llamada', '10 min', 'Acepta la cata para restaurantes en enero; propone el 21.'),
         ('15 dic', 'José Luis', 'Rosa de Sal', 'Seguimiento', 'Presencial', '1 h', 'Hicieron pedido de $13,600. Quieren capacitación en enero.'),
         ('15 dic', 'Carlos', 'Bistró Lumbre', 'Cata / prueba de vino', 'Presencial', '1 h', 'Quieren el Chenin Blanc por copa desde enero.'),
         ('15 dic', 'Daniel', 'Pulquería Lirio', 'Seguimiento', 'WhatsApp', '5 min', 'Le gustó el Rosado; manda pedido la próxima semana.'),
         ('14 dic', 'José Luis', 'Cantina Los Arcos', 'Seguimiento', 'Presencial', '1 h', 'Pidieron Rosado para Navidad; falta confirmar cajas.')]
    rows = [tr([mut(nw(d)), nw(q), nm(a, r), act, mut(md), num(t, False)], ['left', 'left', 'left', 'left', 'left', 'right']) for d, q, a, act, md, t, r in C]
    quien = (f'<section style="margin-top: 28px;">{sec_h("A quién contactaron", mut("42 esta semana"))}'
             + table(['Fecha', 'Quién', 'Cuenta y resultado', 'Actividad', 'Medio', 'Tiempo'], rows, ['left', 'left', 'left', 'left', 'left', 'right']) + lnk('Ver los 42') + '</section>')
    vend = card(h2('Qué vendieron', mut('5 órdenes · $41,200')) + '<div style="margin-top: -10px;">' + ''.join(lrow(f'{d} · {n}', f'${v:,}') for d, n, v in [
        ('15 dic', 'Rosa de Sal · José Luis', 13600), ('15 dic', 'Bistró Lumbre · Carlos', 16900), ('14 dic', 'Cantina Los Arcos · José Luis', 8700), ('14 dic', 'Café Olivar · Carlos', 1500), ('14 dic', 'Hostal Azul · Carlos', 500)]) + '</div>')
    body = filt(people('Equipo', True)) + c3 + sem + split(quien, f'<div style="margin-top: 28px;">{vend}</div>')
    return pg('Semanas y meses, final', 'Ventas', b, body)


# ---------------- KPIs ----------------
KP_JL = [('Resultados · 60', [('Ventas contra presupuesto', 45, 'Proyecta 123% de la meta de diciembre: $197,000 de $160,000', 45), ('Cuentas nuevas calificadas', 10, '1 del mes con $3,500 o más; la meta son 2', 5), ('Copeos activos', 5, '2 de 3', 3)]),
         ('Actividad en el CRM · 25', [('Contactos del mes', 8, '73 de 72 al ritmo (30 por semana)', 8), ('Capacitaciones del mes', 5, '1 de 2', 3), ('Seguimientos al día', 6, '23 de 26 cuentas sin fecha vencida', 5), ('Tareas a tiempo', 6, '4 de 5 cerradas a tiempo', 5)]),
         ('Calidad · 15', [('Calidad de los contactos', 15, '78 de 100. La califica Spark cada martes; Dirección puede corregirla', 12)])]
KP_CD = [('Venta del equipo contra presupuesto', 35, 33), ('Distribuidores activados y recomprando', 25, 10), ('Cuentas clave ganadas', 20, 12), ('Cartera del equipo al corriente', 10, 5), ('Productividad por ejecutivo', 5, 4), ('Apoyo en construcción de marca', 5, 4)]
KP_DA = [('Mantener catalogación y recompra', 50, 30), ('Catalogaciones nuevas con pedido', 20, 10), ('Colocaciones a copeo', 15, 6), ('Mezcla premium', 5, 3), ('Tasa de resurtido', 5, 3), ('Apoyo en construcción de marca', 5, 3)]


def kpis():
    b = band('Diciembre 2026', VT, 'KPIs', [
        d_stat('José Luis · Ejecutivo comercial', '86 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Noviembre: 71. Variable: en riesgo por el CRM de esta semana.', 86),
        d_stat('Carlos · Ejecutivo comercial', '93 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Noviembre: 82. Variable: cumple.', 93),
        d_stat('Carlos · Dirección comercial', '68 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Noviembre: 61. Spark mide 75% del tablero.', 68),
        d_stat('Daniel · Embajador de marca', '55 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Noviembre: 58. Falta el reporte de Ópalo por cuenta.', 55),
    ], right=arrows(''))
    f = filt(status_tabs([('José Luis', 86, 'n'), ('Carlos · ejecutivo', 93, 'n'), ('Carlos · dirección', 68, 'n'), ('Daniel', 55, 'n')], 'José Luis'))
    rows = []
    for blk, items in KP_JL:
        sub = sum(i[3] for i in items)
        rows.append(f'<tr><td colspan="4" style="padding: 16px 0 6px; font-weight: 700; color: {MUTED}; border-bottom: 1px solid {RULE};">{blk} '
                    f'<span class="num" style="float: right; color: {INK};">{sub}</span></td></tr>')
        for n, p, res, pts in items:
            pct = round(pts / p * 100)
            rows.append(tr([f'<a href="#" style="color: {INK}; font-weight: 650; text-decoration: none;">{n}</a>', num(f'{p}%', False), mut(res),
                            f'<div style="display: flex; align-items: center; gap: 10px; justify-content: flex-end;"><div style="width: 110px;">{bar(pct, None, ACC if pct >= 60 else AMB, RULE, 6)}</div>'
                            f'<span class="num" style="font-weight: 700; width: 24px; text-align: right;">{pts}</span></div>'], ['left', 'right', 'left', 'right']))
    rows.append(tr(['<b>Total</b>', num('100%'), mut('Estimado al 16 de diciembre. No sustituye el cálculo de comisiones.'), '<span class="num" style="font-size: 20px; font-weight: 700;">86</span>'], ['left', 'right', 'left', 'right']))
    board = sec_h('Tablero de José Luis', mut('Toca un indicador para ver cómo se calcula y qué cuentas lo mueven')) + table(['Indicador', 'Peso', 'Resultado', 'Puntos'], rows, ['left', 'right', 'left', 'right'])

    def mini(title, sub, items, total):
        return card(h2(title, f'<span class="num" style="font-size: 18px; font-weight: 700;">{total}</span>') + f'<p style="font-size: 13.5px; color: {MUTED}; margin-top: -10px;">{sub}</p><div>'
                    + ''.join(f'<div style="display: grid; grid-template-columns: 1fr 40px 90px 26px; gap: 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid {RULE}; font-size: 14px;">'
                              f'<span>{n}</span><span class="num" style="color: {MUTED}; text-align: right;">{p}%</span>{sbar(round(v / p * 100), None, ACC if v / p >= .6 else AMB, RULE, 6)}'
                              f'<span class="num" style="font-weight: 700; text-align: right;">{v}</span></div>' for n, p, v in items) + '</div>')
    others = (f'<div style="display: flex; flex-wrap: wrap; gap: 16px; margin-top: 26px;"><div style="flex: 1 1 360px; min-width: 0;">'
              + mini('Carlos · Dirección comercial', 'Su segundo tablero, por el equipo.', KP_CD, 68) + '</div><div style="flex: 1 1 360px; min-width: 0;">'
              + mini('Daniel · Embajador de marca', 'Se mide por lo que Ópalo coloca y resurte.', KP_DA, 55) + '</div></div>')
    var = tint_block('Filtros para cobrar el variable', 1, [
        t_item('Semanas con el CRM al día', '2 de 2 este mes. Esta semana le faltan 2 fechas: si el lunes sigue así, 5% menos.', chip('En riesgo', 'a'), rule=AMBL),
        t_item('CRM al día la semana pasada', 'Semana del 7 al 13: al día.', chip('Cumple', 'g'), rule=AMBL),
        t_item('Cartera al corriente', 'Nada con más de 30 días de vencido.', chip('Cumple', 'g'), rule=AMBL)], 'a')
    cierre = card(h2('Cierre del mes: ajuste por CRM al día') + f'''<p style="font-size: 14px; color: {MUTED}; margin-top: -8px;">Cada semana que no está al día cuesta 5% de la comisión del mes, hasta 20%. Al cerrar el mes, Dirección corre el ajuste y cada quien ve el suyo.</p>
<div>{lrow('José Luis · 2 de 2 semanas al día', 'Sin ajuste')}{lrow('Carlos · 2 de 2', 'Sin ajuste')}{lrow('Daniel · 1 de 2', '5% menos')}</div>
<div>{sbtn('Correr el ensayo de diciembre', True)}</div>''')
    cal = card(h2('Calidad de los contactos, semana por semana') + f'''<div style="margin-top: -8px;">{lrow('7 al 13 dic · notas claras; faltan siguientes pasos con fecha', '78')}{lrow('30 nov al 6 dic', '74')}{lrow('23 al 29 nov', '69')}</div>
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{sbtn('Corregir')}{sbtn('Calificar la semana pasada ahora')}</div>''')
    via = card(h2('Viajes de venta y servicio') + f'''<p style="font-size: 14px; color: {MUTED}; margin-top: -8px;">Meta: entre 6 y 12 viajes de venta al año. Lleva 7.</p>
<div>{lrow('Catas', '10')}{lrow('Capacitaciones', '1')}{lrow('Visitas a la bodega', '0')}{lrow('Detalles o Magnums', '0')}</div>''')
    gap = '<div style="height: 16px;"></div>'
    return pg('KPIs, final', 'Ventas', b, f + split(board + others, var + gap + cierre + gap + cal + gap + via))


# ---------------- Efectividad ----------------
def efectividad(e0=False):
    # e0: stage 0. Each rep now sees his own card (Eric, 15 Dec); Dirección keeps the three.
    b = band('Efectividad 2026', VT, 'Efectividad', [
        d_stat('José Luis', '85 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Crece 24% sin sus cuentas heredadas.', 85),
        d_stat('Carlos', '62 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Crece 9% sin heredadas; poca venta de clientes nuevos.', 62),
        d_stat('Daniel', '73 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Ópalo compra 2% menos que en 2025.', 73),
    ])

    def met(rows):
        return '<div>' + ''.join(
            f'<div style="display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; padding: 8px 0; border-bottom: 1px solid {RULE}; font-size: 14.5px;">'
            f'<span>{n}</span><span class="num" style="font-weight: 700; text-align: right;">{pts} <span style="color: {MUTED}; font-weight: 400;">de {mx_}</span></span>'
            f'<span style="color: {MUTED}; font-size: 13.5px;">{v}</span><span style="width: 90px; align-self: center;">{sbar(round(pts / mx_ * 100), None, ACC if pts / mx_ >= .6 else AMB, RULE, 6)}</span></div>'
            for n, v, pts, mx_ in rows) + '</div>'

    def lst(items):
        return '<div>' + ''.join(f'<div style="display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid {RULE};"><span><b style="font-weight: 650;">{n}</b><br>'
                                 f'<span style="font-size: 13.5px; color: {MUTED};">{s}</span></span>{chip(t, k)}</div>' for n, s, t, k in items) + '</div>'

    def head(n, role, sc, k):
        return phead(n, role, chip(f'{sc} de 100', k)) + f'<div style="display: flex; justify-content: center;">{gauge(sc, 200)}</div>'
    jl = pcard(head('José Luis', 'Ejecutivo comercial', 85, 'g')
               + met([('Contactos que compran en 30 días', '18%: 5 de 28', 10, 25), ('Crecimiento sin cuentas heredadas', '+24%', 25, 25), ('Venta de clientes nuevos', '14%: $179,300', 20, 20),
                      ('Prospectos que ya compraron', '4 de 11', 15, 15), ('Ventas con contacto previo', '96%', 15, 15)])
               + cap('Sin cuentas heredadas') + f'<p style="font-size: 14px; color: {MUTED};">71% de su venta ($912,000) viene de cuentas heredadas. El resto: $372,600 contra $300,500 el año pasado (+24%).</p>'
               + cap('Clientes nuevos (4) y perdidos (1)') + lst([('Rosa de Sal', '$98,400 este año', 'Nuevo', 'g'), ('Casa Olmo', '$64,300 este año', 'Nuevo', 'g'), ('Café del Parque', '$31,200 el año pasado', 'Perdido', 'r')])
               + cap('Prospección') + lst([('Rosa de Sal', 'Primera prospección 6 oct · $98,400 después', 'Compró', 'g'), ('Casa Olmo', 'Primera prospección 14 ago · $64,300 después', 'Compró', 'g'),
                                           ('Restaurante Nogal', 'Primera prospección hoy', 'Sin compra', 'n')]) + lnk('Ver los 11'))
    ca = pcard(head('Carlos', 'Ejecutivo comercial', 62, 'a')
               + met([('Contactos que compran en 30 días', '25%: 6 de 24', 16, 25), ('Crecimiento sin cuentas heredadas', '+9%', 10, 25), ('Venta de clientes nuevos', '8%: $136,900', 8, 20),
                      ('Prospectos que ya compraron', '5 de 9', 13, 15), ('Ventas con contacto previo', '92%', 15, 15)])
               + cap('Sin cuentas heredadas') + f'<p style="font-size: 14px; color: {MUTED};">48% de su venta ($823,800) viene de cuentas heredadas. El resto: $892,500 contra $818,800 el año pasado (+9%).</p>'
               + cap('Clientes nuevos (3) y perdidos (0)') + lst([('Casa Ceiba, Tulum', '$81,500 este año', 'Nuevo', 'g'), ('Distribuidora Peninsular', '$34,000 este año', 'Nuevo', 'g'), ('Hostal Azul', '$21,400 este año', 'Nuevo', 'g')])
               + cap('Prospección') + lst([('Casa Ceiba, Tulum', 'Primera prospección 21 feb · $81,500 después', 'Compró', 'g'), ('Distribuidora Peninsular', 'Primera prospección 2 oct · $34,000 después', 'Compró', 'g'),
                                           ('Grupo Montaña', 'Lead del 12 dic', 'Sin compra', 'n')]) + lnk('Ver los 9'))
    da = pcard(head('Daniel', 'Embajador de marca', 73, 'g')
               + met([('Compras de sus distribuidores contra 2025', '−2.1%', 27, 35), ('Cuentas catalogadas o comprando', '4 de 7', 20, 35), ('Catas, capacitaciones y eventos por semana', '1.3', 12, 15),
                      ('Cuentas con contacto en 30 días', '15 de 18', 14, 15)])
               + cap('Cómo se mide') + f'<p style="font-size: 14px; color: {MUTED};">No lleva venta directa. Cuenta lo que compran sus distribuidores, las cuentas que cataloga y el trabajo de marca que registra.</p>'
               + cap('Cuentas catalogadas') + lst([('Pulquería Lirio', 'Catalogada el 3 nov · resurte Ópalo', 'Comprando', 'g'), ('Taquería Bruma', 'Carta sugerida enviada', 'En proceso', 'n'), ('Café Mareas', 'Sin respuesta en 5 días', 'En proceso', 'n')]))
    body = filt(people('Equipo', True)) + hint('Dirección ve las tres. Cada vendedor ve solo la suya.' if e0 else 'Solo Dirección y los administradores ven esta pantalla.') + cards3(jl, ca, da)
    return pg('Efectividad, etapa 0' if e0 else 'Efectividad, final', 'Ventas', b, body)


# ---------------- Por confirmar ----------------
def confirmar(e0=False):
    # e0: stage 0. The four choices are the app's own (Sí es venta, Muestra o cortesía, Traspaso de inventario, No es venta).
    b = band('Pedidos por confirmar', VT, 'Por confirmar · 2', [
        d_stat('Por decir qué son', '2', '$28,600 fuera de la venta.', tone='a'),
        d_stat('Esperan verificación', '1', '$9,400. Dirección da la verificación final.'),
        d_stat('Verificados en diciembre', '3', '$41,200 sí fueron venta; $6,100 eran muestras.'),
    ], right=btn('Imprimir o guardar en PDF', None, 'band'))
    why = (f'<p style="font-size: 14.5px; color: {MUTED}; margin-bottom: 14px; max-width: 880px;">Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Spark aparta los que van a "Público en general" '
           f'y los que llevan más de 14 días sin factura. Quien hizo el pedido dice qué es; mientras tanto no cuenta en ninguna cifra.</p>')
    f = filt(people('Equipo', True), status_tabs([('Por decir qué son', 2, 'a'), ('Esperan verificación', 1, 'n'), ('Verificados', 3, 'g'), ('Todos', 6, 'n')], 'Todos'))
    al = ['left', 'left', 'left', 'right', 'left']
    rows = [f'<tr><td colspan="5" style="padding: 14px 0 6px; font-weight: 700; border-bottom: 1px solid {RULE};">Por decir qué son <span class="num" style="color: {MUTED}; font-weight: 500;">2</span></td></tr>',
            tr([nm('Público en general', 'SO-1187 · 9 dic'), nw('José Luis'), mut('A nombre de "Público en general"'), num('$17,200'), chip('Falta decir', 'a')], al, sel=True),
            tr([nm('Público en general', 'SO-1193 · 12 dic'), nw('José Luis'), mut('A nombre de "Público en general"'), num('$11,400'), chip('Falta decir', 'a')], al),
            f'<tr><td colspan="5" style="padding: 18px 0 6px; font-weight: 700; border-bottom: 1px solid {RULE};">Esperan verificación <span class="num" style="color: {MUTED}; font-weight: 500;">1</span></td></tr>',
            tr([nm('Hotel Faro Azul', 'SO-1176 · 2 dic'), 'Carlos', mut('Sin factura a más de 14 días. Carlos dice: muestras para su cata.'), num('$9,400'), sbtn('Verificar', True)], al),
            f'<tr><td colspan="5" style="padding: 18px 0 6px; font-weight: 700; border-bottom: 1px solid {RULE};">Verificados <span class="num" style="color: {MUTED}; font-weight: 500;">3</span></td></tr>',
            tr([nm('Grupo Pinar Polanco', 'SO-1158 · 21 nov'), 'Carlos', mut('Sí fue venta. Verificó Eric el 4 dic.'), num('$24,100'), chip('Venta', 'g')], al)]
    left = why + f + table(['Pedido', 'Vendedor', 'Por qué está aquí', 'Monto', 'Estado'], rows, al)
    right = card(f'''{head_card('SO-1187 · 9 dic · José Luis', 'Público en general', '24 Chenin Blanc, 12 Rosado y 12 Tinto Joven')}
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Antes de impuestos</p><p class="num" style="font-size: 19px; font-weight: 700;">$17,200</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Factura</p><p style="font-size: 19px; font-weight: 700;">Sin factura</p></div></div>
<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">¿Qué es?</p><div style="display: flex; flex-wrap: wrap; gap: 8px;">{(sbtn('Sí es venta', True) + sbtn('Muestra o cortesía') + sbtn('Traspaso de inventario') + sbtn('No es venta')) if e0 else (sbtn('Venta a un cliente', True) + sbtn('Muestras') + sbtn('Traspaso de inventario') + sbtn('Venta de mostrador'))}</div></div>
<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">A qué cuenta va</p>
<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; padding: 0 12px; color: {MUTED};">{ic('search', 18)}<span>Buscar la cuenta</span></label></div>
<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Nota</p>
<div style="min-height: 64px; border: 1px solid {FIELD}; border-radius: 10px; padding: 10px 12px; color: {MUTED};">{'A quién se le vendió, o para qué salió el vino' if e0 else 'Qué fue y a quién se le entregó'}</div></div>
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn('Guardar y mandar a verificar', 'check')}</div>
<div style="border-top: 1px solid {RULE}; padding-top: 12px; display: flex; justify-content: space-between; gap: 10px; align-items: center;"><p style="font-size: 14px; color: {MUTED};">Eric le preguntó ayer en el Buzón. José Luis no ha contestado.</p>{sbtn('Recordarle')}</div>''')
    return pg('Pedidos por confirmar, etapa 0' if e0 else 'Pedidos por confirmar, final', 'Ventas', b, split(left, right))


# ---------------- Revisión del lunes ----------------
def lunes(e0=False):
    # e0: stage 0. Each person's weeks up to date, tasks on time and unanswered questions come back (Eric, 15 Dec).
    b = band('Revisión del lunes', PT, 'Revisión del lunes', [
        d_stat('Venta de noviembre y diciembre', '$550,900', '83% de $665,000 al 31 dic. El ritmo pide 78%.', 83, 78),
        d_stat('Registro al corriente', '2 de 3', 'Meta: 3 de 3 al 31 dic. Falta Daniel.', tone='a'),
        d_stat('Vencido de más de 90 días', '$186,000', 'Meta: menos de $100,000. Hace un mes: $243,300.', tone='r'),
        d_stat('Distribuidores nuevos con pedido', '1 de 3', 'Meta al 31 ene. Lo actualizas tú.', 33),
        d_stat('San Miguel, lugares de primer nivel', '6 de 9', 'Meta al 28 feb. Lo actualizas tú.', 67),
    ], right=arrows('Semana del 7 al 13 dic'))
    steps = ''.join(
        f'<a href="#" style="display: inline-flex; align-items: center; gap: 8px; min-height: 40px; color: {INK}; text-decoration: none;">'
        f'<span class="num" style="width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid {INK}; font-size: 13px; font-weight: 700; display: grid; place-items: center;">{i + 1}</span>'
        f'<span style="font-weight: 650; white-space: nowrap;">{t}</span>{chip(str(n), k) if n else ""}</a>'
        + (f'<span style="width: 22px; height: 1px; background: {FIELD}; margin: 0 12px;"></span>' if i < 3 else '')
        for i, (t, n, k) in enumerate([('Los números', 0, ''), ('Para decidir', 3, 'r'), ('Persona por persona', 8, 'n'), ('Acuerdos y cierre', 3, 'n')]))
    agenda = (f'<div style="display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; justify-content: space-between; margin-bottom: 16px;">'
              f'<div style="display: flex; flex-wrap: wrap; align-items: center;">{steps}</div><span style="font-size: 13.5px; color: {MUTED};">Media hora. Spark la preparó el martes a las 7:30.</span></div>')

    def dec(t, s, tag, bts):
        return (f'<div style="display: flex; gap: 14px; align-items: center; padding: 12px 0; border-bottom: 1px solid {REDL}; flex-wrap: wrap;">'
                f'<div style="flex: 1 1 320px; min-width: 0;"><p style="font-weight: 700; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">{t} {tag}</p><p style="font-size: 14px; color: {MUTED};">{s}</p></div>'
                f'<div style="display: flex; gap: 6px; flex-wrap: wrap;">{bts}</div></div>')
    decide = (f'<section style="border: 1px solid {REDL}; background: {REDT}; border-radius: 14px; padding: 14px 18px 4px;">'
              f'<h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">Para decidir {chip("3", "r")}</h2>'
              + dec('Daniel: la semana no quedó al día', '22 contactos de 30 y 3 cuentas vencidas al cierre del lunes. La regla le descuenta 5% de diciembre.', chip('CRM', 'r'), sbtn('Confirmar el 5%', True) + sbtn('Ver su CRM'))
              + dec('Lista de precios 2027', 'Compromiso de Dirección en el plan. Era para el 15 de diciembre.', chip('Vencido 1 día', 'r'), sbtn('Hecho', True) + sbtn('Mover fecha'))
              + dec('Reglas de custodia firmadas por cada vendedor', 'Compromiso de Dirección, con contador y abogado. Era para el 30 de noviembre.', chip('Vencido 15 días', 'r'), sbtn('Hecho', True) + sbtn('Mover fecha'))
              + '</section>')

    def mcell(k, v, s=''):
        sub = f'<p style="font-size: 12.5px; color: {MUTED}; margin-top: 2px; line-height: 1.25; font-variation-settings: \'wdth\' 88;">{s}</p>' if s else ''
        return (f'<div style="min-width: 0;"><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600; white-space: nowrap; font-variation-settings: \'wdth\' 88;">{k}</p>'
                f'<p style="font-size: 15px; font-weight: 700; margin-top: 2px; white-space: nowrap;">{v}</p>{sub}</div>')

    def phd(n, zone, cells, pts, open_=False):
        cols = '0.85fr 1.05fr 0.6fr 1.05fr 0.95fr 0.95fr 0.85fr' if e0 else '0.9fr 1fr 0.7fr 1.15fr 1fr 1fr'
        return (f'<div style="display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: {"flex-start" if e0 else "center"}; padding: 14px 18px; {"border-bottom: 1px solid " + RULE + ";" if open_ else ""}">'
                f'<div style="flex: 0 0 {"118px" if e0 else "128px"};"><p style="font-weight: 700; font-size: 16.5px;">{n}</p><p style="font-size: 13px; color: {MUTED};">{zone}</p></div>'
                f'<div style="flex: 1 1 540px; display: grid; grid-template-columns: {cols}; gap: 10px;">{"".join(mcell(*c) for c in cells)}</div>'
                f'<button type="button" aria-expanded="{"true" if open_ else "false"}" style="min-height: 40px; padding: 0 10px; border: 1px solid {FIELD}; border-radius: 8px; background: transparent; color: {INK}; '
                f'font-weight: 650; font-size: 14px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">{pts}{ic("down" if not open_ else "x", 16)}</button></div>')

    def point(i, t, s, state):
        act = chip('Ya es tarea de José Luis · vie 18', 'g') if state == 'done' else (sbtn('Hacer tarea', True) + sbtn('Visto'))
        return (f'<li style="display: flex; gap: 12px; align-items: center; padding: 11px 0; border-bottom: 1px solid {RULE}; flex-wrap: wrap;">'
                f'<span class="num" style="width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid {INK}; font-size: 13px; font-weight: 700; display: grid; place-items: center; flex: none;">{i}</span>'
                f'<div style="flex: 1 1 300px; min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{s}</p></div>'
                f'<div style="display: flex; gap: 6px; flex-wrap: wrap;">{act}</div></li>')
    ok, no = chip('Al día', 'g'), chip('No al día', 'r')
    jl_open = (f'<div style="padding: 6px 18px 14px;"><p style="font-size: 14px; color: {MUTED}; padding: 8px 0 2px;"><b style="color: {INK};">Calidad 78:</b> notas claras; faltan siguientes pasos con fecha. '
               f'<a href="#">Corregir</a></p><ol style="list-style: none; padding: 0;">'
               + point(1, 'Nube Baja pide propuesta de carta', 'Entregarla antes del viernes; Diane revisa los vinos.', 'done')
               + point(2, '3 cuentas pidieron en noviembre y no en diciembre', 'Café Arriero, Vinoteca Salto y Mercado 33: llamada esta semana.', '')
               + point(3, 'Hotel Piedra Viva lleva 9 días vencido', 'Quedó de llevar muestras del Tempranillo Gran Reserva.', '')
               + f'</ol><div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">{lnk("Ver sus tareas: 1 vencida, 5 esta semana")}{lnk("Ver su semana")}</div></div>')
    pan = 'border: 1px solid ' + RULE + '; border-radius: 14px; background: ' + CARD + '; margin-top: 12px;'
    CJ = [('Contactos', '31 de 30'), ('CRM semanal', ok), ('Calidad', '78'), ('Dic contra ritmo', '+$20,900'), ('Capacitaciones', '1 de 2'), ('Tareas vencidas', '1')]
    CC = [('Contactos', '34 de 30'), ('CRM semanal', ok), ('Calidad', '84'), ('Dic contra ritmo', '+$18,800'), ('Capacitaciones', '2 de 2'), ('Tareas vencidas', '4')]
    CD = [('Contactos', '22 de 30'), ('CRM semanal', no), ('Calidad', '61'), ('Ópalo contra 2025', '−2%'), ('Capacitaciones', '0 de 2'), ('Tareas vencidas', '0')]
    if e0:
        CJ = [('Contactos', '31 de 30'), ('CRM semanal', ok, '2 de 2 en dic'), ('Calidad', '78'), ('Dic contra ritmo', '+$20,900'), ('Capacitaciones', '1 de 2'),
              ('Tareas', '1 vencida', '4 de 5 a tiempo'), ('Preguntas', '1', 'sin responder')]
        CC = [('Contactos', '34 de 30'), ('CRM semanal', ok, '2 de 2 en dic'), ('Calidad', '84'), ('Dic contra ritmo', '+$18,800'), ('Capacitaciones', '2 de 2'),
              ('Tareas', '4 vencidas', '5 de 6 a tiempo'), ('Preguntas', '0', 'al corriente')]
        CD = [('Contactos', '22 de 30'), ('CRM semanal', no, '1 de 2 en dic'), ('Calidad', '61'), ('Ópalo contra 2025', '−2%'), ('Capacitaciones', '0 de 2'),
              ('Tareas', '0 vencidas', 'sin tareas en dic'), ('Preguntas', '0', 'al corriente')]
    personas = (f'<section style="margin-top: 26px;">{sec_h("Persona por persona", mut("Semana del 7 al 13 de diciembre"))}'
                f'<div style="{pan}">' + phd('José Luis', 'San Miguel, Bajío', CJ, '3 puntos', True) + jl_open + '</div>'
                f'<div style="{pan}">' + phd('Carlos', 'CDMX, Monterrey', CC, '2 puntos') + '</div>'
                f'<div style="{pan}">' + phd('Daniel', 'Embajador, CDMX', CD, '3 puntos') + '</div></section>')

    def ag(t, who, due, alta=False):
        return (f'<li style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid {RULE};">'
                f'<span style="width: 22px; height: 22px; border-radius: 50%; border: 2px solid {ACC if alta else "#8d877b"}; flex: none; margin-top: 1px;"></span>'
                f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">{t}</p><div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 5px;">{chip(who, "n")}{chip(due, "n")}{chip("Alta", "acc") if alta else ""}</div></div></li>')
    acuerdos = card(h2('Acuerdos de esta junta', '<span class="num" style="font-size: 14px; color: #655f56;">3</span>') + '<ul style="list-style: none; padding: 0; margin-top: -10px;">'
                    + ag('Propuesta de carta para Nube Baja', 'José Luis', 'Vie 18', True)
                    + ag('Confirmar con Norvin la cata del 21 de enero', 'Carlos', 'Vie 18')
                    + ag('Lista de precios 2027 en Materiales', 'Eric', 'Jue 17', True) + '</ul>'
                    + f'<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; padding: 0 6px 0 12px; color: {MUTED};">'
                      f'<span style="flex: 1;">Qué, quién y para cuándo</span>{sbtn("Agregar")}</label>'
                    + f'<div style="display: flex;">{btn("Cerrar la junta y mandar el resumen", "check", "pri", True)}</div>'
                    + f'<p style="font-size: 13px; color: {MUTED};">Cada acuerdo queda como tarea de su dueño. El resumen les llega por correo.</p>')

    def ci(t, w, d, k):
        return f'<li style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid {RULE};"><div><p style="font-weight: 650;">{t}</p><p style="font-size: 13.5px; color: {MUTED};">{w}</p></div>{chip(d, k)}</li>'
    vencen = (f'<section style="margin-top: 22px;">{sec_h("Vencen esta semana en el plan", "<span class=&quot;num&quot; style=&quot;font-size: 14px; color: #655f56;&quot;>5</span>")}<ul style="list-style: none; padding: 0;">'
              + ci('Presupuesto 2027 por persona y plaza', 'Dirección', 'Hoy', 'a') + ci('Lista de restaurantes de lujo', 'José Luis', 'Vie 18', 'n')
              + ci('3 catas virtuales con vino enviado', 'Carlos', 'Vie 18', 'n') + ci('Propuesta de cierres de inicio de año', 'Carlos', 'Sáb 19', 'n')
              + ci('Separar en Zoho las muestras de CDMX', 'Dirección', 'Dom 20', 'n') + f'</ul>{lnk("Abrir el plan de 90 días")}</section>')
    return pg('Revisión del lunes, etapa 0' if e0 else 'Revisión del lunes, final', 'Plan', b, agenda + split(decide + personas, acuerdos + vencen))


def plan():
    return _fix(r3.plan())


def eventos():
    return _fix(r3.eventos())


def estrategia():
    b = band('Promociones y estrategia', PT, 'Promociones y estrategia', [
        d_stat('Promociones e iniciativas', '1 y 4', 'Bonificación 8% hasta el 31 dic. Iniciativas: copeo, catas virtuales, Monterrey y Querétaro.'),
        d_stat('Presupuesto de ventas 2026', '$3,000,900', '94% de $3,200,000. El ritmo pide 95%.', 94, 95),
        d_stat('Metas 2027 cargadas', '2 de 2', 'José Luis y Carlos. Suman $3,590,000: +20%.', 100),
    ])
    P = [('Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', '1 oct al 31 dic · la autorizó Eric el 28 sep', '4 cuentas ya la ganaron y 6 están cerca', 'Vigente', 'g'),
         ('Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021 y Malbec 2020.', '5 ene al 15 feb · por autorizar', 'Carlos propone la lista el 19 dic', 'En preparación', 'a')]
    promos = ''.join(f'<div style="display: flex; gap: 16px; padding: 14px 0; border-bottom: 1px solid {RULE}; align-items: flex-start;"><div style="flex: 1;"><p style="font-weight: 700;">{t}</p>'
                     f'<p style="color: {MUTED}; font-size: 14.5px;">{d}</p><p style="font-size: 13.5px; margin-top: 4px;">{f} · {s} · <a href="#">Ver los términos</a></p></div>{chip(e, k)}</div>' for t, d, f, s, e, k in P)
    al = ['left', 'right', 'right', 'left']
    M = [('José Luis', 'San Miguel, Bajío, Querétaro', '$1,550,000', '$1,284,600', '+21%', 'g'), ('Carlos', 'CDMX, Monterrey, Caribe, Los Cabos', '$2,040,000', '$1,716,300', '+19%', 'g'),
         ('Tito · casa', 'Eric y Diane', 'Sin meta', '$412,000', 'Aparte', 'n')]
    rows = [tr([nm(n, z), num(m, False), num(v, False), chip(c, k)], al) for n, z, m, v, c, k in M]
    metas = ''.join(f'<li style="display: flex; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid {RULE};"><span>{t}</span>{chip(d, k)}</li>' for t, d, k in [
        ('3 distribuidores nuevos con pedido', '1 de 3 · 31 ene', 'a'), ('9 lugares de primer nivel en San Miguel', '6 de 9 · 28 feb', 'n'), ('Un distribuidor en Querétaro', 'En proceso · 31 mar', 'n')])
    I = [('Copeo: que nos sirvan por copa', 'Meta: 20 cuentas al 31 de marzo. Hoy 14 nos sirven, 5 están propuestas y 2 lo mencionaron en una nota y falta confirmar.', '14 de 20', 70, 'José Luis 6 · Carlos 5 · Daniel 3'),
         ('Catas virtuales', 'Carlos: 3 catas con el vino enviado antes del 31 de diciembre.', '1 de 3', 33, 'Carlos'),
         ('Monterrey con Norvin', 'Cata para 8 grupos de restaurantes de San Pedro, el 21 de enero.', 'En marcha', 50, 'Carlos'),
         ('Querétaro: distribuidor y 10 restaurantes', 'Comida en la bodega en enero y un distribuidor en la plaza al 31 de marzo.', 'En marcha', 25, 'José Luis')]
    inic = ''.join(f'<div style="display: flex; gap: 16px; padding: 13px 0; border-bottom: 1px solid {RULE}; align-items: flex-start;"><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{t}</p>'
                   f'<p style="color: {MUTED}; font-size: 14.5px;">{d}</p><p style="font-size: 13.5px; margin-top: 4px;">{q} · <a href="#">Ver cuentas y tareas</a></p></div>'
                   f'<div style="flex: 0 0 150px;"><p class="num" style="font-weight: 700; text-align: right;">{pr}</p><div style="margin-top: 6px;">{sbar(pc_, None, ACC, RULE, 6)}</div></div></div>' for t, d, pr, pc_, q in I)
    left = (f'<section>{sec_h("Promociones", sbtn("Agregar promoción"))}{promos}</section>'
            f'<section style="margin-top: 28px;">{sec_h("Iniciativas", sbtn("Agregar iniciativa"))}{inic}</section>'
            f'<section style="margin-top: 28px;">{sec_h("Metas", sbtn("Agregar meta"))}<ul style="list-style: none; padding: 0;">{metas}</ul></section>'
            f'<section style="margin-top: 28px;">{sec_h("Presupuesto 2027 por persona", lnk("Ver 2026 mes por mes en Ventas"))}' + table(['Persona', 'Meta 2027', 'Vendido 2026', 'Crecimiento'], rows, al) + '</section>')
    docs = ''.join(f'<li style="padding: 10px 0; border-bottom: 1px solid {RULE}; display: flex; gap: 10px; align-items: center;">{ic("doc", 20, MUTED)}<div style="flex: 1;"><p style="font-weight: 650;">{t}</p>'
                   f'<p style="font-size: 13px; color: {MUTED};">{d}</p></div></li>' for t, d in [('Diagnóstico del equipo de ventas', 'Estructura y ruta · nov 2026'), ('Reglas de comisión y del CRM', 'Vigente desde el 7 dic · visible para el equipo'), ('Plan comercial 2027', 'Borrador · solo Dirección')])
    right = card(f'{h2("Documentos de estrategia", sbtn("Agregar documento"))}<ul style="list-style: none; padding: 0; margin: -8px 0 0;">{docs}</ul><p style="font-size: 13px; color: {MUTED};">Cada documento nace visible solo para Dirección; tú decides cuál ve el equipo.</p>')
    return pg('Promociones y estrategia, final', 'Plan', b, split(left, right))


# ---------------- Prospectos: Zonas y prospectos (two views), Distribuidores ----------------
# zone: name, state, sold 2026, potential, % of market, active clients, prospects worked, last contact, distributors
ZN = {'centro': ('CDMX y Centro', 'a', 1059900, 3500000, '26.1%', '26', '9 de 19', '4 dic', 'Ópalo Distribución · Selecta Puebla (sin compra en 2026)'),
      'noroeste': ('Noroeste', 'r', 0, 795100, '14.5%', '0', '6 de 9', '20 oct', 'Vinos del Pacífico y Autoservicio Sierra, sin compra'),
      'occidente': ('Occidente', 'r', 0, 721200, '13.1%', '0', '7 de 11', '4 dic', 'Selecta Occidente y Costa Vinos, en proceso'),
      'bajio': ('Bajío', 'g', 1284600, 1980000, '9.7%', '22', '11 de 14', '12 dic', 'Venta directa · Bodega Querétaro Gourmet, en proceso'),
      'caribe': ('Caribe y Península', 'a', 286000, 980000, '7.2%', '4', '3 de 6', '28 nov', 'Distribuidora Peninsular, primer pedido en noviembre · Abastos del Caribe, en proceso'),
      'noreste': ('Noreste', 'a', 58400, 673200, '12.3%', '1', '6 de 10', '15 dic', 'Norvin (compra poco)'),
      'golfo': ('Golfo', 'r', 0, 380900, '6.9%', '0', '2 de 8', '27 ago', 'Cava del Golfo, en proceso'),
      'pacsur': ('Pacífico Sur', 'r', 0, 346500, '6.3%', '0', '0 de 4', 'Nunca', 'Sin distribuidor'),
      'cabos': ('Los Cabos y Baja Sur', 'g', 312000, 420000, '3.9%', '5', '2 de 2', '2 dic', 'Cava Los Cabos')}
ZFILL = {'g': '#a9cfa5', 'a': '#f0dfae', 'r': '#eccdc3'}
ZLBL = {'g': 'Zona fuerte', 'a': 'Presencia débil', 'r': 'Sin presencia'}
ZT = ['Zonas', 'Prospectos · 83', 'Estados Unidos']


def zmoney(v):
    return '$0' if not v else (f'${v / 1e6:.2f} M' if v >= 1e6 else f'${round(v / 1000)} mil')


def mini_mx(w, sel=None, dark=True):
    # Small Mexico: strong zones filled, weak ones lighter, no presence left as an outline.
    k = w / ((-86.5 - mx.LON0) * mx.KX); h = round((mx.LAT1 - 14.3) * k)
    if dark:
        col = {'g': '#9fd0a8', 'a': '#e8c37a', 'r': '#55544f'}; edge = BAND; hi = BANDTXT; base = '#55544f'
    else:
        col = {'g': '#a9cfa5', 'a': '#ecd69a', 'r': '#e6e0d2'}; edge = CARD; hi = INK; base = '#e6e0d2'
    fills = {z: col[v[1]] for z, v in ZN.items()}
    out = mx.paths(k, fills, edge, .6, default=base)
    if dark:   # outline of the zones with no presence, so the empty territory still reads
        out += mx.paths(k, {z: 'none' for z in ZN}, '#aaa59a', .5, only={z for z, v in ZN.items() if v[1] == 'r'}, default='none')
    if sel:
        if not dark:
            out = mx.paths(k, {sel: col[ZN[sel][1]]}, edge, .6, default=base)
        out += mx.paths(k, {sel: 'none'}, hi, 1.6, only={sel}, default='none')
    return (f'<svg viewBox="-4 -4 {w + 8} {h + 8}" width="{w}" height="{h}" style="display: block; max-width: 100%; height: auto;" role="img" '
            f'aria-label="México por zona: dónde hay presencia">{out}</svg>')


def zband(active, stats, sel=None, mapa=None):
    toggle = ('<div role="group" aria-label="Vista" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">'
              + ''.join(f'<button type="button" {"aria-pressed=\"true\" " if t == active else ""}style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; '
                        f'background: {BANDTXT if t == active else "transparent"}; color: {INK if t == active else BANDTXT}; font-weight: 650;">{t}</button>' for t in ZT) + '</div>')
    key = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c}; border: 1px solid {bd};"></span>{t}</span>'
                  for t, c, bd in [('Fuerte', '#9fd0a8', '#9fd0a8'), ('Débil', '#e8c37a', '#e8c37a'), ('Sin presencia', 'transparent', '#aaa59a')])
    mapa = mapa or (f'<a href="#" aria-label="Ver el mapa" style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px; text-decoration: none; color: {BANDMUTED};">{mini_mx(232, sel)}'
                    f'<span style="display: flex; gap: 12px; font-size: 12.5px;">{key}</span></a>')
    st = ''.join(f'<div style="flex: 1 1 190px; min-width: 0;">{x}</div>' for x in stats)
    return (f'<section style="background: {BAND}; color: {BANDTXT};"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 22px; display: flex; flex-direction: column; gap: 16px;">'
            f'<div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px;"><div>{serif_h1("Prospectos", 40)}</div>{toggle}</div>'
            f'{tabs(PRT, "Zonas y prospectos", dark=True)}'
            f'<div style="display: flex; flex-wrap: wrap; gap: 20px 36px; border-top: 1px solid {BR}; padding-top: 16px; align-items: flex-start;">{st}<div style="flex: 0 0 auto;">{mapa}</div></div></div></section>')


def rank_table(head, rows, al):
    # Same table, with header labels allowed on two lines so nine columns fit beside the card.
    t = table(head, rows, al); i = t.index('</thead>')
    return t[:i].replace('white-space: nowrap;">', 'white-space: normal; line-height: 1.25; vertical-align: bottom;">') + t[i:]


def zonas():
    b = zband('Zonas', [
        d_stat('Vendido 2026 por el equipo', '$3,000,900', 'En 5 de 9 zonas. La casa vende aparte $412,000.'),
        d_stat('Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.', tone='a'),
        d_stat('Zonas sin presencia', '4', 'Noroeste, Occidente, Golfo y Pacífico Sur: 41% del mercado.', tone='r'),
        d_stat('Prospectos trabajados', '46 <span style="font-size: 17px; color: #c9c4b7;">de 83</span>', 'Ya compran 9. Por contactar: 37.', 55),
    ], 'noreste')
    order = sorted(ZN.items(), key=lambda kv: kv[1][3] - kv[1][2], reverse=True)
    top = order[0][1][3] - order[0][1][2]
    al = ['left', 'left', 'right', 'right', 'left', 'right', 'right', 'left']
    rows = [tr([nm(v[0], v[8]), chip(ZLBL[v[1]], v[1]), num(v[4], False),
                f'{num(f"${v[2]:,}")}<div class="num" style="font-size: 13px; color: {MUTED}; white-space: nowrap;">de ${v[3]:,}</div>',
                f'<div style="display: flex; align-items: center; gap: 8px;"><div style="width: 56px;">{bar(round((v[3] - v[2]) / top * 100), None, ACC, RULE, 8)}</div>{num(zmoney(v[3] - v[2]), False)}</div>',
                num(v[5], False), num(v[6], False), mut(nw(v[7]))], al, sel=(z == 'noreste')) for z, v in order]
    head = ['Zona y distribuidores', 'Estado', '% del<br>mercado', 'Vendido 2026<br>y potencial', 'Brecha', 'Clientes<br>activos', 'Prospectos<br>trabajados', 'Último<br>contacto']
    rank = (hint('La zona con más venta por ganar primero. Una fila abre la zona con su territorio y sus prospectos.')
            + rank_table(head, rows, al)
            + f'<div style="border-bottom: 1px solid {RULE}; padding: 12px 0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; font-size: 14.5px;">'
              f'<span><b>Fuera de México:</b> Lone Star Vinos, importador en Texas. Cuenta de la casa.</span><span class="num" style="font-weight: 650;">$148,000 en 2026</span></div>'
            + f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">El peso de cada zona es una estimación: 65% economía (PIB estatal, INEGI) y 35% turismo (cuartos de hotel, DataTur). Vendido: lo facturado en Zoho a clientes de José Luis y Carlos.</p>')
    pr = [('Grupo Montaña', 'Grupo de 4 restaurantes · lead del 12 dic, sin dueño', 'Lead nuevo', 'r'), ('Restaurante Ébano', 'Carlos · último contacto ayer', 'En proceso', 'a'),
          ('Hotel Valle Oriente', 'Sin primer contacto', 'Por contactar', 'n')]
    right = card(f"""{head_card('Zona · la lleva Carlos', 'Noreste', 'Nuevo León, Coahuila y Tamaulipas')}
<div style="border: 1px solid {RULE}; border-radius: 12px; background: {GROUND}; padding: 12px; display: flex; justify-content: center;">{mini_mx(300, 'noreste', False)}</div>
<div style="display: flex; gap: 6px; flex-wrap: wrap;">{chip('Presencia débil', 'a')}{chip('12.3% del mercado', 'n')}</div>
<div><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span class="num" style="font-size: 28px; font-weight: 700;">$58,400</span><span style="font-size: 14px; color: {MUTED};">9% de $673,200 de potencial</span></div>
<div style="margin-top: 8px;">{sbar(9, None, ACC, RULE, 8)}</div></div>
<div>{kvd('Brecha', '<b>$614,800</b> al año')}{kvd('Distribuidores', 'Norvin, Monterrey. Compra poco: 2 pedidos en 2026.')}{kvd('En marcha', 'Cata con Norvin para 8 grupos de San Pedro, el 21 de enero.')}</div>
<div>{h2('Prospectos de la zona', mut('6 de 10 trabajados'))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">
{"".join(f'<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid {RULE};"><span style="min-width: 0;"><b style="font-weight: 650;">{n}</b><br><span style="font-size: 13px; color: {MUTED};">{s2}</span></span>{chip(s, kk)}</li>' for n, s2, s, kk in pr)}
</ul><div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">{lnk('Ver los 10')}{lnk('Prospecto nuevo en esta zona')}</div></div>""")
    return pg('Zonas y prospectos, final', 'Prospectos', b, split(rank, right))


PAL = ['left', 'left', 'left', 'left', 'right', 'left', 'left']
PHEAD = ['Zona', 'Avance', 'Último contacto', 'Valor al año', 'Siguiente paso', 'Quién lo lleva']


VAL = {'Restaurante Ébano': '$60,000', 'Bodega Querétaro Gourmet': '$180,000', 'Hotel Casa Alameda': '$90,000', 'Selecta Occidente': '$240,000', 'Abastos del Caribe': '$200,000',
       'La Vinatería de Coyoacán': '$35,000', 'Cava del Golfo': '$150,000', 'Costa Vinos': '$160,000', 'Vinos del Pacífico': '$220,000', 'Autoservicio Sierra': '$300,000', 'Selecta Puebla': '$140,000'}


def prow(name, sub, zona, estado, k, ult, cold, paso, quien, sel=False, val=''):
    val = val or VAL.get(name, '')
    u = (chip(ult, 'r' if cold == 'r' else 'a') if cold else mut(nw(ult)))
    return tr([nm(name, sub), zona, chip(estado, k), u, num(val), paso, nw(quien)], PAL, sel=sel)


def pcard_prospecto(kicker, title, sub, estado, contacto, linea, paso, hist, extra='', valor=('', '')):
    states = ['Por contactar', 'En proceso', 'Catalogado', 'Rechazado']
    seg = ''.join(sbtn(s_, s_ == estado) for s_ in states)
    return card(f"""{head_card(kicker, title, sub)}
{acts([('WhatsApp', 'wa'), ('Llamar', 'tel')], ('Registrar contacto', 'plus'))}
<div style="padding: 12px 14px; border-radius: 12px; background: {AMBT}; border: 1px solid {AMBL};"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {AMB};">Siguiente paso</span>{paso[1]}</div>
<p style="margin-top: 6px; font-weight: 600;">{paso[0]}</p></div>
<div style="border: 1px solid {RULE}; border-radius: 12px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">{valor[0]} <span style="font-size: 13.5px; font-weight: 400; color: {MUTED};">al año</span></p>
<p style="font-size: 13px; color: {MUTED};">{valor[1]}</p></div>{sbtn('Ajustar')}</div>
<div>{kvd('Contacto', contacto, 86)}{kvd('Línea', linea, 86)}</div>
<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Estado</p><div style="display: flex; gap: 6px; flex-wrap: wrap;">{seg}</div></div>
<div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Qué pasó</p>{hist}</div>{extra}""")


def prospectos():
    def sel(label, value):
        return (f'<button type="button" aria-haspopup="listbox" style="min-height: 44px; padding: 0 10px 0 12px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; color: {INK}; '
                f'font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;"><span style="color: {MUTED};">{label}</span><b style="font-weight: 650;">{value}</b>{ic("down", 16, MUTED)}</button>')
    f = (f'<div style="display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; margin-bottom: 12px;">'
         + status_tabs([('Por contactar', 37, 'n'), ('En proceso', 20, 'a'), ('Ya compran', 9, 'g'), ('Rechazados', 17, 'n')], 'En proceso')
         + f'<div style="display: flex; gap: 8px;">{sel("Tipo", "Todos")}{sel("Zona", "Todas")}</div></div>')
    zf = ''
    rows = [prow('Restaurante Ébano', 'Restaurante · San Pedro, Monterrey', 'Noreste', 'En proceso', 'a', 'Ayer', '', 'Mandar carta sugerida y precios.', 'Carlos', True),
            prow('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 4 días', '', 'Llevar muestras para su equipo.', 'José Luis'),
            prow('Hotel Casa Alameda', 'Hotel boutique · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 6 días', '', 'Cata con el gerente de alimentos.', 'José Luis'),
            prow('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'Occidente', 'En proceso', 'a', 'Hace 12 días', '', 'Cita en Guadalajara en enero.', 'José Luis'),
            prow('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Caribe y Península', 'En proceso', 'a', 'Hace 21 días', '', 'Volver a llamar.', 'Carlos'),
            prow('La Vinatería de Coyoacán', 'Tienda · CDMX', 'CDMX y Centro', 'En proceso', 'a', '44 días', 'a', 'Dejar muestras de Rosado.', 'Daniel'),
            prow('Cava del Golfo', 'Distribuidor · Veracruz', 'Golfo', 'En proceso', 'a', '111 días', 'r', 'Mandar la lista de precios.', 'Carlos'),
            prow('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Occidente', 'En proceso', 'a', '144 días', 'r', 'Reintentar por WhatsApp.', 'Carlos')]
    left = (f + zf + hint('El contacto más reciente primero. El valor lo estima Spark por tipo de cuenta y quien lo lleva puede ajustarlo.')
            + table(['Prospecto'] + PHEAD, rows, PAL) + lnk('Ver los 20'))
    hist = (f'<p style="font-size: 14.5px; margin-top: 4px;"><b>Ayer, visita (Carlos):</b> probaron Chenin Blanc y Tempranillo. Quieren el blanco por copa.</p>'
            f'<p style="font-size: 14.5px; margin-top: 6px;"><b>3 dic, llamada (Carlos):</b> primer contacto, por recomendación de Norvin.</p>')
    extra = f'<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">{lnk("Pasarlo a cuenta")}{lnk("Hacerle tarea a Carlos")}{lnk("Ver la zona")}</div>'
    right = pcard_prospecto('Carlos · Noreste · restaurante', 'Restaurante Ébano', 'San Pedro Garza García, Monterrey', 'En proceso',
                            'Sergio Leal, sommelier<br>81 5555 0109<br>sergio@ebano.example', 'Clásicos por copa; Tempranillo Gran Reserva en carta',
                            ('Mandar carta sugerida y lista de precios.', chip('Para el vie 18', 'n')), hist, extra, ('$60,000', 'Lo estimó Spark: restaurante en plaza nueva.'))
    b = zband('Prospectos · 83', [
        d_stat('En proceso', '$2,140,000', 'Valor al año de los 20 prospectos en proceso, si todos compraran.'),
        d_stat('Lo probable', '$749,000', 'De los que ya se decidieron, 35% compró: 9 de 26.', tone='g'),
        d_stat('Ya compran', '9', '$316,200 vendidos en 2026 a prospectos de este año.'),
        d_stat('Prospectos trabajados', '46 <span style="font-size: 17px; color: #c9c4b7;">de 83</span>', 'Por contactar: 37.', 55),
    ])
    return pg('Zonas y prospectos, la lista de prospectos, final', 'Prospectos', b, split(left, right))


def distribuidores():
    b = band('Prospectos', PRT, 'Distribuidores', [
        d_stat('En proceso', '16', '13 fríos: sin contacto en más de 30 días. Los 16 valen $1,910,000 al año.', tone='a'),
        d_stat('Catalogados', '1 <span style="font-size: 17px; color: #c9c4b7;">de 3</span>', 'Distribuidora Peninsular. Meta: 3 con pedido al 31 de enero.', 33),
        d_stat('Por contactar', '9', 'Identificados, sin primer contacto.'),
        d_stat('Rechazados', '17', '3 por decisión nuestra.'),
    ], right=btn('Nuevo distribuidor', 'plus'))
    solo = (f'<button type="button" aria-pressed="false" style="min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid {AMBL}; background: {AMBT}; color: {AMB}; '
            f'font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 7px;">Solo fríos <span class="num" style="font-weight: 700;">13</span></button>')
    f = filt(status_tabs([('Por contactar', 9, 'n'), ('En proceso', 16, 'a'), ('Catalogados', 1, 'g'), ('Rechazados', 17, 'n')], 'En proceso'), solo)
    rows = [prow('Vinos del Pacífico', 'Distribuidor · Mazatlán', 'Noroeste', 'En proceso', 'a', '272 días', 'r', 'Buscar cita presencial.', 'Carlos', True),
            prow('Autoservicio Sierra', 'Cadena de autoservicio · Chihuahua', 'Noroeste', 'En proceso', 'a', '244 días', 'r', 'Investigar más sobre el cliente.', 'Carlos'),
            prow('Selecta Puebla', 'Distribuidor con tienda · Puebla', 'CDMX y Centro', 'En proceso', 'a', '232 días', 'r', 'Buscar cita presencial.', 'Carlos'),
            prow('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Occidente', 'En proceso', 'a', '144 días', 'r', 'Reintentar por WhatsApp.', 'Carlos'),
            prow('Cava del Golfo', 'Distribuidor · Veracruz', 'Golfo', 'En proceso', 'a', '111 días', 'r', 'Mandar la lista de precios.', 'Carlos'),
            prow('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Caribe y Península', 'En proceso', 'a', 'Hace 21 días', '', 'Volver a llamar.', 'Carlos'),
            prow('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'Occidente', 'En proceso', 'a', 'Hace 12 días', '', 'Cita en Guadalajara en enero.', 'José Luis'),
            prow('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 4 días', '', 'Llevar muestras para su equipo.', 'José Luis')]
    left = (f + hint('El que lleva más tiempo sin contacto primero. <a href="#">De dónde sale esta lista</a>')
            + table(['Distribuidor'] + PHEAD, rows, PAL) + lnk('Ver los 16'))
    hist = (f'<p style="font-size: 14.5px; margin-top: 4px;"><b>19 mar, correo (Carlos):</b> en depuración de catálogo; esperan el visto bueno de compras para catalogar.</p>'
            f'<p style="font-size: 14.5px; margin-top: 6px;"><b>2 mar, visita (Carlos):</b> presentó la propuesta y dejó muestras de los Clásicos.</p>')
    extra = f'<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">{lnk("Hacerle tarea a Carlos")}{lnk("Ver la zona Noroeste")}</div>'
    right = pcard_prospecto('Carlos · Noroeste · distribuidor', 'Vinos del Pacífico', 'Mazatlán, Sinaloa. Sin compra en 2026.', 'En proceso',
                            'Guillermo Vera, compras<br>669 555 0110<br>guillermo@vinospacifico.example', 'Clásicos: Chenin Blanc, Rosado y Tinto Joven',
                            ('Buscar cita presencial.', chip('Frío · 272 días', 'r')), hist, extra, ('$220,000', 'Lo estimó Spark: distribuidor regional.'))
    return pg('Distribuidores, final', 'Prospectos', b, split(left, right))


# ---------------- Ventas: Lo que viene (new idea: money expected in the next four weeks) ----------------
def lo_que_viene():
    b = band('Lo que viene', VT + ['Lo que viene'], 'Lo que viene', [
        d_stat('Próximas 4 semanas', '$379,100', 'Lo que debería entrar del 17 de diciembre al 14 de enero.'),
        d_stat('Resurtidos esperados', '$159,400', '31 clientes a los que les toca pedir, por su ritmo y su pedido promedio.'),
        d_stat('Primeros pedidos de clientes nuevos', '$34,400', 'De 11 prospectos y leads, por la probabilidad de su etapa.'),
        d_stat('Cobranza prometida', '$185,300', 'Lo que 14 clientes dijeron que pagan en estas fechas.'),
    ], right=vtoggle('Semana por semana'))
    W = ['17 al 23 dic', '24 al 31 dic', '1 al 7 ene', '8 al 14 ene']
    S = [('Resurtidos esperados', [58100, 56900, 27900, 16500]), ('Primeros pedidos de clientes nuevos', [6300, 4100, 9800, 14200]), ('Cobranza prometida', [76300, 65400, 25000, 18600])]
    mx_ = 76300

    def cell(v, bold=False):
        return (f'<div class="num" style="font-weight: {700 if bold else 650};">${v:,}</div>'
                + ('' if bold else f'<div style="margin-top: 5px; margin-left: auto; width: 100%; max-width: 120px;">{sbar(round(v / mx_ * 100), None, ACC, RULE, 6)}</div>'))
    al = ['left'] + ['right'] * 5
    rows = [tr([f'<b style="font-weight: 650;">{n}</b>'] + [cell(v) for v in vs] + [num(f'${sum(vs):,}')], al) for n, vs in S]
    tot = [sum(vs[i] for _, vs in S) for i in range(4)]
    rows.append(tr(['<b>Total</b>'] + [cell(v, True) for v in tot] + [f'<span class="num" style="font-size: 17px; font-weight: 700;">${sum(tot):,}</span>'], al))
    sem = sec_h('Semana por semana', mut('Antes de IEPS e IVA')) + table(['Qué entra'] + W + ['Total'], rows, al)
    L = [('Ya le tocaba', 'Resurtido', 'acc', 'Mesón Tula, Condesa', 'Carlos', '~$9,800', 'Pide cada 33 días y lleva 44. Tiene seguimiento vencido.'),
         ('Sáb 19', 'Cobranza', 'n', 'La Barra de Ana', 'José Luis', '$16,200', 'Prometió pagar ese día.'),
         ('Dom 20', 'Cobranza', 'n', 'Terraza Olivo', 'Carlos', '$22,700', 'Prometió pagar ese día.'),
         ('Hacia el 26 dic', 'Resurtido', 'acc', 'Grupo Pinar Polanco', 'Carlos', '~$15,500', 'Pide cada 14 días.'),
         ('Hacia el 27 dic', 'Resurtido', 'acc', 'Hotel Piedra Viva', 'José Luis', '~$14,800', 'Pide cada 25 días. Tiene seguimiento vencido.'),
         ('Hacia el 29 dic', 'Resurtido', 'acc', 'Hacienda Tres Cruces', 'José Luis', '~$10,700', 'Pide cada 18 días.'),
         ('Hacia el 5 ene', 'Cliente nuevo', 'a', 'Restaurante Ébano', 'Carlos', '~$2,600', 'Primer pedido de $7,500 con 35% de probabilidad.'),
         ('Enero', 'Cobranza', 'n', 'Distribuidora Altiplano', 'Carlos', '$25,000', 'Pago parcial prometido; envíos pausados.')]
    al2 = ['left', 'left', 'left', 'left', 'right']
    lrows = [tr([mut(nw(d)) if d != 'Ya le tocaba' else chip(d, 'a'), chip(t, k), nm(a, note), nw(q), num(v)], al2) for d, t, k, a, q, v, note in L]
    lst = (f'<section style="margin-top: 30px;">{sec_h("Lo más grande que viene", mut("Por fecha"))}'
           + table(['Cuándo', 'Qué es', 'Cuenta', 'Quién', 'Monto'], lrows, al2) + lnk('Ver los 56') + '</section>')
    per = card(h2('Por persona') + f'<div style="margin-top: -8px;">{lrow("José Luis", "$131,200")}{lrow("Carlos", "$223,400")}{lrow("Tito · casa", "$24,500")}</div>')
    como = card(h2('Cómo se calcula') + f'''<p style="font-size: 14.5px; margin-top: -8px;"><b>Resurtido:</b> el pedido promedio del cliente, en la fecha que marca su ritmo de compra. Los que ya se pasaron cuentan en la primera semana.</p>
<p style="font-size: 14.5px;"><b>Clientes nuevos:</b> el primer pedido que estima Spark por tipo de cuenta, por la probabilidad de su etapa. Quien lleva la cuenta puede ajustarlo.</p>
<p style="font-size: 14.5px;"><b>Cobranza:</b> lo que cada cliente prometió y para cuándo.</p>
<div style="border-top: 1px solid {RULE}; padding-top: 12px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Qué tan bien atinó</p>
<p style="font-size: 14.5px; margin-top: 4px;">Para noviembre esperaba $412,000 y entraron $389,500: 95%.</p></div>''')
    body = filt(people('Equipo', True)) + split(sem + lst, per + '<div style="height: 16px;"></div>' + como)
    return pg('Lo que viene, semana por semana, idea nueva', 'Ventas', b, body)


# ---------------- Prospectos: Estados Unidos (new idea: coverage by state, one source for Spark and the QR card) ----------------
TILES = {'AK': (0, 0), 'ME': (10, 0), 'WI': (5, 1), 'VT': (9, 1), 'NH': (10, 1),
         'WA': (0, 2), 'ID': (1, 2), 'MT': (2, 2), 'ND': (3, 2), 'MN': (4, 2), 'IL': (5, 2), 'MI': (6, 2), 'NY': (8, 2), 'MA': (9, 2),
         'OR': (0, 3), 'NV': (1, 3), 'WY': (2, 3), 'SD': (3, 3), 'IA': (4, 3), 'IN': (5, 3), 'OH': (6, 3), 'PA': (7, 3), 'NJ': (8, 3), 'CT': (9, 3), 'RI': (10, 3),
         'CA': (0, 4), 'UT': (1, 4), 'CO': (2, 4), 'NE': (3, 4), 'MO': (4, 4), 'KY': (5, 4), 'WV': (6, 4), 'VA': (7, 4), 'MD': (8, 4), 'DE': (9, 4),
         'AZ': (1, 5), 'NM': (2, 5), 'KS': (3, 5), 'AR': (4, 5), 'TN': (5, 5), 'NC': (6, 5), 'SC': (7, 5), 'DC': (8, 5),
         'OK': (3, 6), 'LA': (4, 6), 'MS': (5, 6), 'AL': (6, 6), 'GA': (7, 6), 'HI': (0, 7), 'TX': (3, 7), 'FL': (8, 7)}
# state: name, coverage (g with known accounts, a distributor only), distributors, cases 2026, known accounts, last shipment, shown on the public card
USA = [('TX', 'Texas', 'g', 'Hill Country Wine Co. · Gulf Coast Spirits', 60, 13, 'oct', 'Sí'),
       ('CA', 'California', 'a', 'Pacific Cellars · Bay Wine Merchants · Sierra Imports', 30, 0, 'sep', 'Sí'),
       ('CO', 'Colorado', 'a', 'Front Range Beverage', 28, 0, 'nov', 'Sí'),
       ('IL', 'Illinois', 'a', 'Prairie Wine Partners', 12, 0, 'ago', 'Sí'),
       ('AZ', 'Arizona', 'a', 'Sonoran Spirits', 10, 0, 'jun', 'Sí'),
       ('MI', 'Michigan', 'a', 'Lakeshore Wine Co.', 9, 0, 'jul', 'No'),
       ('GA', 'Georgia', 'a', 'Peachtree Imports', 8, 0, 'may', 'Sí'),
       ('FL', 'Florida', 'a', 'Sunshine Beverage', 7, 0, 'abr', 'No'),
       ('NY', 'Nueva York', 'a', 'Hudson Selections', 6, 0, 'mar', 'Sí')]


def usa_tiles(sel='TX', t=20, g=3):
    cov = {u[0]: u[2] for u in USA}
    col = {'g': ('#9fd0a8', INK), 'a': ('#e8c37a', INK)}
    out = ''
    for st, (cx, cy) in TILES.items():
        bg, fg = col.get(cov.get(st), ('#55544f', '#d5d0c4'))
        x, y = cx * (t + g), cy * (t + g)
        out += (f'<rect x="{x}" y="{y}" width="{t}" height="{t}" rx="3" fill="{bg}"' + (f' stroke="{BANDTXT}" stroke-width="2"' if st == sel else '') + '></rect>'
                f'<text x="{x + t / 2}" y="{y + t / 2 + 3.2}" text-anchor="middle" font-size="8.5" font-weight="700" fill="{fg}">{st}</text>')
    w, h = 11 * (t + g) - g, 8 * (t + g) - g
    return (f'<svg viewBox="-2 -2 {w + 4} {h + 4}" width="{w + 4}" height="{h + 4}" style="display: block; max-width: 100%; height: auto; font-family: inherit;" role="img" '
            f'aria-label="Estados Unidos por estado: dónde hay distribuidor y cuentas">{out}</svg>')


def usa():
    key = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c};"></span>{t}</span>'
                  for t, c in [('Con cuentas', '#9fd0a8'), ('Solo distribuidor', '#e8c37a'), ('Sin cobertura', '#6b6862')])
    mapa = (f'<div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px; color: {BANDMUTED};">{usa_tiles()}'
            f'<span style="display: flex; gap: 12px; font-size: 12.5px;">{key}</span></div>')
    b = zband('Estados Unidos', [
        d_stat('Cajas enviadas en 2026', '170', 'Del reporte del importador. En 2025: 151.', tone='g'),
        d_stat('Estados con distribuidor', '9', '12 distribuidores. 8 recompraron este año.'),
        d_stat('Cuentas conocidas', '13', 'Todas en Texas. En los otros 8 estados no sabemos dónde se vende.', tone='a'),
        d_stat('En la tarjeta QR', '10 y 9', 'Distribuidores y cuentas que se muestran al público.'),
    ], mapa=mapa)
    al = ['left', 'left', 'left', 'left', 'right', 'left', 'left']
    lab = {'g': 'Con cuentas', 'a': 'Solo distribuidor'}
    rows = [tr([nm(nw(n)), chip(lab[k], k), d,
                f'<div style="display: flex; align-items: center; gap: 8px;"><div style="width: 70px;">{bar(round(c / 60 * 100), None, ACC, RULE, 8)}</div>{num(str(c))}</div>',
                num(str(a_), False) if a_ else mut('Ninguna'), mut(u_), (chip('Sí', 'g') if t_ == 'Sí' else mut('No'))], al, sel=(st == 'TX'))
            for st, n, k, d, c, a_, u_, t_ in USA]
    left = (hint('El estado con más cajas primero. Una fila abre el estado con sus distribuidores y sus cuentas.')
            + table(['Estado', 'Cobertura', 'Distribuidores', 'Cajas 2026', 'Cuentas conocidas', 'Último envío', 'En la tarjeta'], rows, al)
            + f'<div style="border-bottom: 1px solid {RULE}; padding: 12px 0; display: flex; justify-content: space-between; gap: 12px; font-size: 14.5px;">'
              f'<span><b>Sin cobertura:</b> 41 estados y Washington D. C.</span>{lnk("Ver cuáles")}</div>'
            + f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">Todo sale del reporte del importador, Lone Star Vinos. La tarjeta QR toma de aquí su lista de dónde nos venden: lo que cambies aquí cambia allá.</p>')

    def li(n, s2, right):
        return (f'<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid {RULE};"><span style="min-width: 0;">'
                f'<b style="font-weight: 650;">{n}</b><br><span style="font-size: 13px; color: {MUTED};">{s2}</span></span>{right}</li>')
    right = card(f"""{head_card('Estado · cuenta de la casa', 'Texas', 'Importador: Lone Star Vinos')}
<div style="display: flex; gap: 6px; flex-wrap: wrap;">{chip('Con cuentas', 'g')}{chip('60 cajas en 2026', 'n')}{chip('+18% contra 2025', 'g')}</div>
<div>{h2('Distribuidores', mut('2'))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">
{li('Hill Country Wine Co.', 'Último envío en octubre', num('41 cajas'))}{li('Gulf Coast Spirits', 'Último envío en agosto', num('19 cajas'))}</ul></div>
<div>{h2('Cuentas conocidas', mut('13'))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">
{li('Casa Ribera', 'Restaurante · Houston', num('9 cajas'))}{li('Bodega Álamo', 'Tienda · San Antonio', num('6 cajas'))}{li('Hotel Pecos', 'Hotel · Austin', num('5 cajas'))}</ul>{lnk('Ver las 13 en el Directorio')}</div>
<div style="border: 1px solid {RULE}; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;">
<p style="font-size: 13px; font-weight: 700; color: {MUTED};">En la tarjeta QR</p>
<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 14.5px;">Se muestran 2 distribuidores y 9 de las 13 cuentas.</span>{sbtn('Elegir')}</div></div>
<div style="display: flex; justify-content: space-between; gap: 10px; align-items: center;"><p style="font-size: 13.5px; color: {MUTED};">Reporte del importador, cargado el 13 nov.</p>{sbtn('Subir reporte nuevo')}</div>""")
    return pg('Zonas y prospectos, Estados Unidos, idea nueva', 'Prospectos', b, split(left, right))


# ---------------- Ventas: Lo que viene, first view: the pipeline in money (new idea) ----------------
VV = ['Embudo', 'Semana por semana']


def vtoggle(active):
    return ('<div role="group" aria-label="Vista" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">'
            + ''.join(f'<button type="button" {"aria-pressed=\"true\" " if t == active else ""}style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; '
                      f'background: {BANDTXT if t == active else "transparent"}; color: {INK if t == active else BANDTXT}; font-weight: 650;">{t}</button>' for t in VV) + '</div>')


def barlist(cols, head, rows, total):
    # A bar chart you can click: one row per group, label | bar | numbers. The chosen row is tinted like a chosen table row and opens its list on the right.
    g = f'display: grid; grid-template-columns: {cols}; gap: 10px; align-items: center;'
    hd = (f'<div style="{g} padding: 0 10px 8px; border-bottom: 1px solid {RULE}; font-size: 13px; font-weight: 650; color: {MUTED};">'
          + ''.join(f'<span style="text-align: {a};">{t}</span>' for t, a in head) + '</div>')
    out = ''
    for label, pct, cells, sel in rows:
        out += (f'<button type="button" {"aria-pressed=\"true\" " if sel else ""}style="{g} width: 100%; min-height: 52px; padding: 6px 10px; border: 0; '
                f'border-bottom: 1px solid {RULE}; background: {ACCT if sel else "transparent"}; color: {INK}; text-align: left; font-size: 14.5px;">'
                f'<span style="font-weight: 650;">{label}</span><span>{bar(pct, None, ACC, "#e3d2d6" if sel else RULE, 12)}</span>'
                + ''.join(f'<span class="num" style="text-align: right; font-weight: {w}; white-space: nowrap;">{c}</span>' for c, w in cells)
                + f'<span style="display: grid; place-items: center; color: {CHEV};">{ic("right", 16)}</span></button>')
    tot = (f'<div style="{g} padding: 12px 10px 0; font-size: 14.5px;"><span style="font-weight: 700;">Total</span><span></span>'
           + ''.join(f'<span class="num" style="text-align: right; font-weight: 700; white-space: nowrap;">{c}</span>' for c in total) + '<span></span></div>')
    return f'<div>{hd}{out}{tot}</div>'


def viene_embudo():
    b = band('Lo que viene', VT + ['Lo que viene'], 'Lo que viene', [
        d_stat('Les toca pedir', '$159,400', '31 clientes en las próximas 4 semanas. 6 ya se pasaron de su fecha.'),
        d_stat('Clientes nuevos, al año', '$3,143,400', '51 en el embudo, si todos compran.'),
        d_stat('Lo probable de los nuevos', '$1,003,340', 'Al año, por lo que ha cerrado antes cada etapa.'),
        d_stat('Próximas 4 semanas', '$379,100', 'Resurtidos, primeros pedidos y cobranza: está en Semana por semana.'),
    ], right=vtoggle('Embudo'))
    R = [(chip('Ya les tocaba', 'a'), 6, 41300), ('17 al 23 dic', 6, 16800), ('24 al 31 dic', 6, 56900), ('1 al 7 ene', 7, 27900), ('8 al 14 ene', 6, 16500)]
    ca = '150px minmax(60px, 1fr) 62px 104px 16px'
    a = (sec_h('Clientes que ya compran: les toca pedir', mut('Su pedido promedio, en la fecha de su ritmo'))
         + barlist(ca, [('Cuándo', 'left'), ('', 'left'), ('Clientes', 'right'), ('Pedido esperado', 'right'), ('', 'left')],
                   [(l, round(v / 56900 * 100), [(str(n), 400), (f'${v:,}', 650)], False) for l, n, v in R],
                   [str(sum(n for _, n, _ in R)), f'${sum(v for _, _, v in R):,}']))
    E = [('Leads sin avance', 6, 83400, 8340), ('Contacto inicial', 11, 380000, 57000), ('En proceso', 34, 2680000, 938000)]
    cb = '150px minmax(60px, 1fr) 62px 104px 104px 16px'
    e = (f'<section style="margin-top: 32px;">' + sec_h('Clientes nuevos: el embudo', mut('Lo que valdrían al año si compran'))
         + barlist(cb, [('Etapa', 'left'), ('', 'left'), ('Lugares', 'right'), ('Valor al año', 'right'), ('Lo probable', 'right'), ('', 'left')],
                   [(l, max(2, round(v / 2680000 * 100)), [(str(n), 400), (f'${v:,}', 650), (f'${p:,}', 400)], l == 'En proceso') for l, n, v, p in E],
                   [str(sum(n for _, n, _, _ in E)), f'${sum(v for _, _, v, _ in E):,}', f'${sum(p for _, _, _, p in E):,}'])
         + f'<p style="font-size: 13.5px; color: {MUTED}; margin-top: 12px;">El valor lo estima Spark por tipo de cuenta, y quien la lleva lo ajusta en la ficha. '
           f'Los 37 prospectos por contactar no suman: todavía no hay un primer contacto.</p></section>')
    P = [('José Luis', '9', '$74,600', '10', '$746,000', '$241,900'), ('Carlos', '22', '$84,800', '28', '$2,165,000', '$711,750'),
         ('Daniel', '', '', '7', '$149,000', '$41,350'), ('Leads sin avance', '', '', '6', '$83,400', '$8,340')]
    al = ['left', 'right', 'right', 'right', 'right']
    prow_ = [tr([f'<b style="font-weight: 650;">{n}</b>', (num(rv) + f'<div style="font-size: 13px; color: {MUTED};">{rn} clientes</div>') if rv else mut('Compra por Ópalo' if n == 'Daniel' else 'No aplica'),
                 num(ev) + f'<div style="font-size: 13px; color: {MUTED};">{en} lugares</div>', num(pv, False)], ['left', 'right', 'right', 'right']) for n, rn, rv, en, ev, pv in P]
    per = (f'<section style="margin-top: 32px;">' + sec_h('Cuánto persigue cada quien')
           + table(['Quién', 'Les toca pedir', 'Clientes nuevos, al año', 'Lo probable'], prow_, ['left', 'right', 'right', 'right']) + '</section>')

    W = [('Autoservicio Sierra', 'Cadena de autoservicio · Chihuahua', 'Carlos · 244 días sin contacto', True, '$300,000', 'Estimado'),
         ('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'José Luis · contacto hace 12 días', False, '$240,000', 'Ajustado'),
         ('Vinos del Pacífico', 'Distribuidor · Mazatlán', 'Carlos · 272 días sin contacto', True, '$220,000', 'Estimado'),
         ('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Carlos · contacto hace 21 días', False, '$200,000', 'Ajustado'),
         ('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'José Luis · contacto hace 4 días', False, '$180,000', 'Ajustado'),
         ('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Carlos · 144 días sin contacto', True, '$160,000', 'Estimado'),
         ('Cava del Golfo', 'Distribuidor · Veracruz', 'Carlos · 111 días sin contacto', True, '$150,000', 'Estimado'),
         ('Selecta Puebla', 'Distribuidor con tienda · Puebla', 'Carlos · 232 días sin contacto', True, '$140,000', 'Estimado'),
         ('Hotel Casa Alameda', 'Hotel boutique · Querétaro', 'José Luis · contacto hace 6 días', False, '$90,000', 'Estimado'),
         ('Restaurante Ébano', 'Restaurante · Monterrey', 'Carlos · contacto ayer', False, '$60,000', 'Estimado')]
    who = ''.join(
        f'<li style="display: flex; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid {RULE};"><span style="min-width: 0;">'
        f'<a href="#" style="color: {INK}; font-weight: 700; text-decoration: none;">{n}</a><span style="display: block; font-size: 13px; color: {MUTED};">{sub}</span>'
        f'<span style="display: block; font-size: 13px; margin-top: 2px; color: {RED if cold else MUTED}; font-weight: {650 if cold else 400};">{last}</span></span>'
        f'<span style="text-align: right; flex: none;"><span class="num" style="font-weight: 700;">{v}</span><span style="display: block; font-size: 12.5px; color: {MUTED};">{src}</span></span></li>'
        for n, sub, last, cold, v, src in W)
    right = card(f"""{head_card('Clientes nuevos · etapa', 'En proceso', '34 lugares: 14 cuentas y 20 prospectos')}
<div style="display: flex; gap: 6px; flex-wrap: wrap;">{chip('$2,680,000 al año', 'n')}{chip('Lo probable $938,000', 'g')}</div>
<div style="border: 1px solid {AMBL}; background: {AMBT}; border-radius: 12px; padding: 12px 14px;"><p style="font-size: 14.5px;"><b>13 distribuidores llevan más de 30 días sin contacto.</b> Valen $1,290,000 al año.</p>
<p style="margin-top: 4px;">{lnk('Verlos en Distribuidores')}</p></div>
<div>{h2('Quién está aquí', mut('El de más valor primero'))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">{who}</ul>
<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">{lnk('Ver los 34')}<span style="font-size: 13px; color: {MUTED};">Abre uno para ajustar su valor.</span></div></div>""")
    body = filt(people('Equipo', True)) + split(hint('Elige una barra para ver quién está ahí.') + a + e + per, right)
    return pg('Lo que viene, el embudo en dinero, idea nueva', 'Ventas', b, body)
