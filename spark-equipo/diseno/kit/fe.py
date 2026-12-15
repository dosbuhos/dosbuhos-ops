# Stage 0 of the rollout (15 Dec 2026): frames for what came back, what a rep sees, and the screens the Final never drew.
# Small changes to Final screens live in their own functions behind e0=True (fd.inicio, fd2.lunes, fd2.efectividad, fp.inicio, fp2.como_va,
# fp2.ventas, fp2.kpis). What needed a new layout or did not exist is here.
from fd2 import *
from fd import CT, VT, PT, PRT, nw, acts, segl
from fp import meta
import fd, fd2, fp, fp2


# ---------------- Cuentas: Cómo va cada una, computer. The full 2025, the last 12 months and the new clients by month come back. ----------------
def como_va2():
    b = band('Cuentas', CT, 'Cómo va cada una', [
        d_stat('Venta 2026 de las cuentas', '$3,000,900', '+14% contra 2025 a la misma fecha ($2,636,600). Todo 2025: $2,764,300.', tone='g'),
        d_stat('Clientes activos', '58 <span style="font-size: 17px; color: #c9c4b7;">de 75</span>', 'Pidieron en los últimos 90 días.', 77),
        d_stat_chart('Clientes nuevos en diciembre', '2', mes_bars([0, 1, 0, 0, 0, 0, 0, 1, 0, 3, 0, 2]), 'En el año: 7, y 5 ya volvieron a pedir (71%).'),
        d_stat('Pedido promedio', '$10,200', '23 pedidos en diciembre. Noviembre: $9,400.'),
        d_stat('Sirven por copa', '14 <span style="font-size: 17px; color: #c9c4b7;">de 20</span>', 'Iniciativa de copeo: meta al 31 de marzo. 2 por confirmar.', 70),
    ])
    perd = urg_block('Pérdidas críticas', 3, [
        t_item('Mesón Tula, Condesa · Carlos', '$119,600 a $88,500. Ya le tocaba pedir: 44 días.', chip('−$31,100', 'r'), rule=REDL),
        t_item('Cantina Los Arcos · José Luis', '$149,600 a $122,700. Pide menos Rosado desde septiembre.', chip('−$26,900', 'r'), rule=REDL),
        t_item('Vinoteca Salto · José Luis', '$71,300 a $52,900. Sin pedido en 40 días.', chip('−$18,400', 'r'), rule=REDL)])
    gan = tint_block('Ganancias fuertes', 3, [
        t_item('Grupo Pinar Polanco · Carlos', '$279,200 a $402,100. +44%.', chip('+$122,900', 'g')),
        t_item('Rosa de Sal · José Luis', 'Cliente nuevo. Último pedido hace 1 día.', chip('+$98,400', 'g')),
        t_item('Hacienda Tres Cruces · José Luis', '$163,600 a $214,300. +31%.', chip('+$50,700', 'g'))])

    def stage(n, c, v, w, note):
        return (f'<div style="min-width: 0;"><p style="font-weight: 650;">{n} <span class="num" style="color: {MUTED}; font-weight: 500;">{c}</span></p>'
                f'<p class="num" style="font-size: 19px; font-weight: 700; margin-top: 2px;">{v}</p><div style="margin: 7px 0 6px;">{sbar(w, None, ACC, RULE, 6)}</div>'
                f'<p style="font-size: 13px; color: {MUTED};">{note}</p></div>')
    emb = (f'<section style="border: 1px solid {RULE}; background: {CARD}; border-radius: 14px; padding: 14px 18px 16px; margin-bottom: 22px;">'
           f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px 18px; flex-wrap: wrap; margin-bottom: 12px;">'
           f'<h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">Embudo {chip("4 sin etapa", "a")}</h2>'
           f'<p style="font-size: 14.5px;"><b>Por ganar: $920,000 al año</b> en 25 cuentas que todavía no compran regular. {lnk("Abrir Lo que viene")}</p></div>'
           f'<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 28px;">'
           + stage('Contacto inicial', 11, '$380,000', 16, 'Estimado al año si llegan a comprar.') + stage('En proceso', 14, '$540,000', 23, 'Estimado al año si llegan a comprar.')
           + stage('Catalogado', 19, '$612,400', 26, 'Vendido en 2026.') + stage('Compra regular', 27, '$2,388,500', 100, 'Vendido en 2026.') + '</div></section>')
    three = (f'<div style="display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px;"><div style="flex: 1 1 380px; min-width: 0;">{perd}</div>'
             f'<div style="flex: 1 1 380px; min-width: 0;">{gan}</div></div>' + emb)
    f = filt(people(), status_tabs([('Todas', 75, 'n'), ('Ya les tocaba', 6, 'a'), ('Al corriente', 62, 'g'), ('Inactivas', 7, 'n'), ('Con copeo', 14, 'n')], 'Todas'))
    # client, rep, all of 2025, 2025 to date, 2026, difference, kind, orders 12 m, sold 12 m, orders every, rhythm, kind, last order, copeo
    R = [('Grupo Pinar Polanco', 'Carlos', '$291,800', '$279,200', '$402,100', '+$122,900 · +44%', 'g', '26', '$414,700', '14 días', 'Al corriente', 'g', '12 dic', 'Chenin Blanc, Rosado'),
         ('Hacienda Tres Cruces', 'José Luis', '$171,900', '$163,600', '$214,300', '+$50,700 · +31%', 'g', '20', '$222,600', '18 días', 'Al corriente', 'g', '11 dic', 'Chenin Blanc'),
         ('Ópalo Distribución', 'Carlos', '$236,400', '$224,800', '$197,800', '−$27,000 · −12%', 'r', '12', '$209,400', '30 días', 'Al corriente', 'g', '9 dic', ''),
         ('Hotel Piedra Viva', 'José Luis', '$159,300', '$152,800', '$186,400', '+$33,600 · +22%', 'g', '14', '$192,900', '25 días', 'Al corriente', 'g', '2 dic', 'Rosado'),
         ('Bistró Lumbre', 'Carlos', '$158,900', '$151,100', '$163,200', '+$12,100 · +8%', 'g', '17', '$171,000', '21 días', 'Al corriente', 'g', '15 dic', 'Chenin Blanc'),
         ('Cantina Los Arcos', 'José Luis', '$157,400', '$149,600', '$122,700', '−$26,900 · −18%', 'r', '15', '$130,500', '21 días', 'Al corriente', 'g', '14 dic', ''),
         ('Mesón Tula, Condesa', 'Carlos', '$126,100', '$119,600', '$88,500', '−$31,100 · −26%', 'r', '9', '$95,000', '33 días', 'Ya le tocaba', 'a', '2 nov', '')]
    al = ['left', 'left', 'right', 'right', 'right', 'right', 'left', 'left', 'left']
    sub = lambda t: f'<div class="num" style="font-size: 13px; color: {MUTED}; white-space: nowrap;">{t}</div>'
    rows = [tr([nm(a, ('Copeo: ' + cp) if cp else ''), nw(p), num(y5, False) + sub(f'todo el año {yc}'), num(y6),
                f'<span class="num" style="color: {GRN if k == "g" else RED}; font-weight: 650; white-space: nowrap;">{d}</span>',
                num(v12, False) + sub(f'{n12} pedidos'), mut(nw(cada)), chip(rt, rk), mut(nw(ult))], al)
            for a, p, yc, y5, y6, d, k, n12, v12, cada, rt, rk, ult, cp in R]
    tbl = (sec_h('Año contra año', mut('La que más compra primero'))
           + table(['Cliente', 'Vendedor', '2025 a la fecha', '2026', 'Diferencia', 'Últimos 12 meses', 'Pide cada', 'Ritmo', 'Último pedido'], rows, al) + lnk('Ver las 75'))
    return pg('Cómo va cada una, etapa 0', 'Cuentas', b, three + f + tbl)


# ---------------- Ventas: Efectividad, on the rep's phone. Opens from KPIs. A rep sees only his own. ----------------
def p_efect():
    back = (f'<a href="#" style="display: inline-flex; align-items: center; gap: 2px; min-height: 44px; margin: -8px 0 -6px -4px; color: {BANDMUTED}; font-weight: 650; '
            f'text-decoration: none;">{ic("left", 18)}KPIs</a>')
    band_ = p_band(back, p_title('Efectividad 2026'),
                   f'<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">85</p>'
                   f'<p style="font-size: 14px; color: {BANDMUTED}; padding-bottom: 5px;">de 100, al 16 de diciembre.<br>Ejecutivo comercial.</p></div>',
                   f'<p style="font-size: 14px; color: {BANDMUTED}; border-top: 1px solid {BR}; padding: 10px 0 8px;">Cuánto de tu trabajo se vuelve venta. Creces 24% sin tus cuentas heredadas.</p>')
    M = [('Contactos que compran en 30 días', '18%: 5 de 28', 10, 25), ('Crecimiento sin cuentas heredadas', '+24%', 25, 25), ('Venta de clientes nuevos', '14%: $179,300', 20, 20),
         ('Prospectos que ya compraron', '4 de 11', 15, 15), ('Ventas con contacto previo', '96%', 15, 15)]
    rows = ''.join(
        f'<button type="button" style="width: 100%; border: 0; border-bottom: {"1px solid " + RULE if i < len(M) - 1 else "0"}; background: transparent; color: {INK}; padding: 11px 0; text-align: left; display: block; min-height: 60px;">'
        f'<span style="display: flex; justify-content: space-between; gap: 10px;"><span style="font-weight: 650;">{n}</span>'
        f'<span class="num" style="font-weight: 700; white-space: nowrap;">{pts} <span style="color: {MUTED}; font-weight: 500;">de {mx_}</span></span></span>'
        f'<span style="display: block; margin: 7px 0 5px;">{sbar(round(pts / mx_ * 100), None, ACC if pts / mx_ >= .6 else AMB, RULE, 6)}</span>'
        f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{v}</span></button>' for i, (n, v, pts, mx_) in enumerate(M))
    her = p_sec('Sin cuentas heredadas', '',
                f'<p style="font-size: 14.5px; color: {MUTED};">71% de tu venta ($912,000) viene de cuentas heredadas. El resto: $372,600 contra $300,500 el año pasado, +24%.</p>', 22)
    nue = p_sec('Clientes nuevos y perdidos', p_count('4 nuevos · 1 perdido'),
                p_row('Rosa de Sal', '$98,400 este año', chip('Nuevo', 'g')) + p_row('Casa Olmo', '$64,300 este año', chip('Nuevo', 'g'))
                + p_row('Bistró Corredor', '$9,400 este año', chip('Nuevo', 'g')) + p_row('Mercado 33', '$7,200 este año', chip('Nuevo', 'g'))
                + p_row('Café del Parque', '$31,200 el año pasado y nada este año', chip('Perdido', 'r'), False), 22)
    pro = p_sec('Prospección', p_count('4 de 11 ya compraron'),
                p_row('Rosa de Sal', 'Primera prospección 6 oct · $98,400 después', chip('Compró', 'g'))
                + p_row('Casa Olmo', 'Primera prospección 14 ago · $64,300 después', chip('Compró', 'g'))
                + p_row('Restaurante Nogal', 'Primera prospección hoy', chip('Sin compra', 'n'), False) + p_link('Ver los 11'), 22)
    body = p_top() + band_ + f'<section style="padding: 6px 16px 0;">{rows}</section>' + her + nue + pro + p_foot('Ventas')
    return 'Efectividad del vendedor, etapa 0', body
