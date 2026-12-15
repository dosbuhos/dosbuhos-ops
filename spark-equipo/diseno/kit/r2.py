from lib import *
from phone import row, sheet_wrap, seg_btns, lab
from desk import top, band, wrap, split, person_filter, table, tr, card, nm, pbar, urg_item, urg_block, lnk

W = 390


def ptop():
    return phone_top(icon_btn('search', 'Buscar cuenta'))


def pband(tabs_list, active, inner):
    t = tabs(tabs_list, active, dark=True) if tabs_list else ''
    return (f'<section style="background: {BAND}; color: {BANDTXT}; padding: 12px 16px 18px; display: flex; flex-direction: column; gap: 14px;">'
            f'{t}{inner}</section>')


def big(n, label, color=BANDTXT):
    return f'<div><p class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05; color: {color};">{n}</p><p style="font-size: 13px; color: {BANDMUTED};">{label}</p></div>'


def grid3(*xs, cols=3):
    return f'<div style="display: grid; grid-template-columns: repeat({cols}, minmax(0, 1fr)); gap: 12px;">' + ''.join(xs) + '</div>'


def prio(p):
    return {'Alta': chip('Alta', 'acc'), 'Normal': '', 'Baja': chip('Baja', 'n')}[p]


def check(t, sub, due, k, p='Normal', tags=''):
    pr = prio(p)
    return (f'<div style="display: flex; align-items: flex-start; gap: 10px; border-bottom: 1px solid {RULE}; padding: 10px 0;">'
            f'<button type="button" aria-label="Marcar hecha: {t}" style="width: 44px; height: 44px; margin: -6px 0 0 -10px; border: 0; background: transparent; display: grid; place-items: center; flex: none;">'
            f'<span style="width: 24px; height: 24px; border-radius: 50%; border: 2px solid {ACC if p == "Alta" else "#8d877b"}; display: block;"></span></button>'
            f'<button type="button" style="flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 2px 0 0; color: {INK};">'
            f'<span style="display: block; font-weight: 650; font-size: 15.5px;">{t}</span>'
            f'<span style="display: block; font-size: 13.5px; color: {MUTED}; margin-top: 2px;">{sub}</span>'
            f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">{pr}{chip(due, k)}{tags}</span></button></div>')


# ---------------- Tareas (rep, phone) ----------------
def tareas_tel():
    b = pband(['Hoy', 'Tareas'], 'Tareas', grid3(big('12', 'por hacer; 3 de prioridad alta'), big('1', 'vencida (la semana pasada: 2)', '#f2a493'), big('4 de 5', 'hechas a tiempo esta semana')))
    filt = f'''<div style="padding: 14px 16px 4px; display: flex; flex-direction: column; gap: 10px;">
{status_tabs([('Por hacer', 12, 'n'), ('Vencidas', 1, 'r'), ('Hechas', 6, 'g')], 'Por hacer')}
<p style="font-size: 13.5px; color: {MUTED};">Primero las de prioridad alta, luego por fecha.</p></div>'''
    camp = lambda t: chip(t, 'n', True)
    lst = f'''<div style="padding: 0 16px;">
<h2 style="font-size: 14px; font-weight: 700; color: {ACC}; padding: 8px 0 0;">Prioridad alta</h2>
{check('Nube Baja: propuesta de carta de invierno', 'De Eric · Diane revisa los vinos antes de enviar', 'Vie 18', 'a', 'Alta', camp('Crecer 2027'))}
{check('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric · nombre, comprador y si ya nos conocen', 'Vie 18', 'a', 'Alta', camp('Crecer 2027'))}
{check('Querétaro: 10 restaurantes para invitar a la bodega', 'De Eric · para la comida de enero', 'Mar 22', 'n', 'Alta', camp('Crecer 2027'))}
<h2 style="font-size: 14px; font-weight: 700; color: {MUTED}; padding: 16px 0 0;">Lo demás</h2>
{check('Enviar cotización a Casa Olmo', 'De Eric · 12 cajas de Rosado para eventos', 'Hoy', 'a', 'Normal', camp('Seguimientos vencidos'))}
{check('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n', 'Normal', camp('Plan Q1 2027'))}
{check('Pasar tus clientes a joseluis@dosbuhos.example', 'De Eric · que te escriban a tu correo de la bodega', 'Lun 21', 'n', 'Normal')}
{check('Completar el directorio de tus cuentas', 'De Eric · teléfono, correo y comprador de cada una', 'Lun 28', 'n', 'Baja')}
</div><div style="padding: 4px 16px 18px;"><a href="#" style="display: inline-flex; align-items: center; min-height: 44px; font-weight: 650;">Ver las 5 restantes</a></div>'''
    fab = (f'<div style="position: sticky; bottom: 76px; display: flex; justify-content: flex-end; padding: 0 16px 10px; pointer-events: none;">'
           f'<button type="button" style="pointer-events: auto; min-height: 52px; padding: 0 18px; border-radius: 26px; border: 0; background: {ACC}; color: #fff; font-weight: 700; font-size: 15.5px; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(38,31,26,.28);">{ic("plus", 20)}Nueva tarea</button></div>')
    return doc('Tareas del vendedor, propuesta', ptop() + b + filt + lst + fab + bottom_tabs('Inicio', True), W, 1300)


# ---------------- Tarea abierta (sheet, phone) ----------------
def tarea_sheet():
    inner = f'''<div style="padding: 6px 8px 0 16px; display: flex; align-items: flex-start; gap: 8px;">
<div style="flex: 1; padding-top: 6px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Tarea de Eric · Crecer 2027</p>
<h1 style="font-family: {SERIF}; font-weight: 500; font-size: 24px; line-height: 1.15;">Nube Baja: propuesta de carta de invierno</h1></div>{icon_btn('x', 'Cerrar', color=INK)}</div>
<div style="padding: 14px 16px 0; display: flex; flex-direction: column; gap: 18px;">
<p style="font-size: 15px;">Proponer 4 vinos para la carta de invierno con precio por botella y por copa. Diane revisa antes de enviar.</p>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Para cuándo</p><p style="font-weight: 700;">Viernes 18 dic</p><p style="font-size: 12.5px; color: {AMB}; font-weight: 650;">En 2 días</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Cuenta</p><p style="font-weight: 700;">Hotel Nube Baja</p><a href="#" style="font-size: 13px; font-weight: 650;">Abrir la ficha</a></div></div>
<div>{lab('Prioridad')}{seg_btns(['Alta', 'Normal', 'Baja'], 'Alta')}</div>
<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label>
<textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid #b9b2a4; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;"></textarea></div>
<div style="display: flex; gap: 8px;">{btn('Cambiar fecha', 'cal', 'sec', True)}{btn('Registrar contacto', 'plus', 'sec', True)}</div>
</div>
<div style="padding: 14px 16px 18px; margin-top: 14px; border-top: 1px solid {RULE};"><div style="display: flex;">{btn('Marcar hecha', 'check', 'pri', True, 52)}</div></div>'''
    return doc('Tarea abierta en teléfono, propuesta', sheet_wrap('Tarea', inner, 900), W, 900)


# ---------------- Tareas (Dirección, computer) ----------------
def tareas_desk():
    b = band('Tareas', ['Hoy', 'Tareas'], 'Tareas', [
        stat('Por hacer', '68', 'José Luis 38 · Carlos 30. Prioridad alta: 9', None, None, link='Ver las de prioridad alta'),
        stat('Vencidas', '5', 'Semana pasada: 3. La más vieja: 6 días', None, None, link='Ver'),
        stat('Hechas a tiempo en diciembre', '82%', '9 de 11. Noviembre: 64%', 82, None),
        stat('Vencen en siete días', '14', '6 son del lote Crecer 2027', None, None, link='Ver'),
    ], right=btn('Nueva tarea', 'plus'))
    filt = (f'<div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 12px;">{person_filter()}'
            f'<span style="width: 1px; height: 28px; background: {RULE};"></span>{status_tabs([("Por hacer", 68, "n"), ("Vencidas", 5, "r"), ("Hechas", 11, "g")], "Por hacer")}</div>'
            f'<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; align-items: center;"><span style="font-size: 13.5px; color: {MUTED}; margin-right: 4px;">Lote:</span>'
            + ''.join(f'<button type="button" style="min-height: 36px; padding: 0 12px; border-radius: 18px; border: 1px solid {INK if i == 0 else RULE}; background: {INK if i == 0 else "transparent"}; color: {"#f6f4ee" if i == 0 else INK}; font-size: 13.5px; font-weight: 600;">{t}</button>'
                      for i, t in enumerate(['Todos', 'Crecer 2027 · 21', 'Plan Q1 2027 · 9', 'Catas virtuales · 3', 'Bonificación 8% · 6', 'Recuperar 2027 · 2', 'Seguimientos vencidos · 7']))
            + '</div>')
    R = [('Alta', 'Monterrey: cata para restaurantes con Norvin', 'Carlos', 'Crecer 2027', 'Vencida 2 días', 'r', True),
         ('Alta', '3 catas virtuales: elegir vinos y enviar', 'Carlos', 'Catas virtuales', 'Vie 18', 'a', False),
         ('Alta', 'Nube Baja: propuesta de carta de invierno', 'José Luis', 'Crecer 2027', 'Vie 18', 'a', False),
         ('Alta', 'Lista de 15 restaurantes de lujo en San Miguel', 'José Luis', 'Crecer 2027', 'Vie 18', 'a', False),
         ('Normal', 'Proponer cierres de inicio de año', 'Carlos', 'Plan Q1 2027', 'Sáb 19', 'n', False),
         ('Normal', 'Enviar cotización a Casa Olmo', 'José Luis', 'Seguimientos vencidos', 'Hoy', 'a', False),
         ('Normal', 'Clientes cerca de la bonificación del 8%: llamar a 3', 'Carlos', 'Bonificación 8%', 'Lun 21', 'n', False),
         ('Baja', 'Completar el directorio de sus cuentas', 'Los tres', '', 'Lun 28', 'n', False)]
    rows = [tr([prio(p) or f'<span style="color: {MUTED};">Normal</span>', nm(t), q, f'<span style="color: {MUTED};">{l}</span>', chip(d, k)], sel=s) for p, t, q, l, d, k, s in R]
    left = filt + f'<p style="font-size: 13.5px; color: {MUTED}; margin-bottom: 4px;">Primero las de prioridad alta, luego por fecha.</p>' + table(['Prioridad', 'Tarea', 'De quién es', 'Lote', 'Para cuándo'], rows)
    right = card(f'''<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Carlos · Crecer 2027 · la pidió Eric el 11 dic</p>
<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 25px; line-height: 1.15;">Monterrey: cata para restaurantes con Norvin</h2></div>{icon_btn('x', 'Cerrar', color=INK)}</div>
<p>Proponer a Norvin una cata en enero para 8 grupos de restaurantes de San Pedro, con muestras de nuestra parte.</p>
<div style="padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid #e3c6bd;"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; font-weight: 700; color: {RED};">Vencida</span>{chip('Era para el lunes 14', 'r')}</div>
<p style="margin-top: 6px;">Último contacto de Carlos con Norvin: ayer, llamada. "Acepta la cata; propone el 21 de enero."</p></div>
<div>{lab('Prioridad')}{seg_btns(['Alta', 'Normal', 'Baja'], 'Alta')}</div>
<div style="display: flex; flex-wrap: wrap; gap: 8px;">{btn('Marcar hecha', 'check')}{btn('Cambiar fecha', 'cal', 'sec')}{btn('Escribirle a Carlos', 'wa', 'sec')}</div>
<div style="border-top: 1px solid {RULE}; padding-top: 12px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Notas</p>
<p style="font-size: 14.5px; margin-top: 4px;"><b>Carlos, ayer:</b> Norvin confirma interés; falta lista de restaurantes y fecha.</p></div>''')
    return doc('Tareas de Dirección, propuesta', top('Inicio') + b + wrap(split(left, right)), 1366, 1100, page=True)


# ---------------- Cartera (rep, phone) ----------------
def cartera_tel():
    b = pband(['Seguimiento', 'Cartera', 'Cobranza'], 'Cartera', f'''<div><p style="font-size: 13px; color: {BANDMUTED}; font-weight: 600;">Tus 26 cuentas, venta 2026 al 16 dic</p>
<p class="num" style="font-size: 38px; font-weight: 700; line-height: 1.05;">$1,284,600</p><p style="font-size: 14px; color: {BANDMUTED}; margin-top: 2px;">+18% vs 2025 a la misma fecha ($1,088,600)</p></div>
{grid3(big('9', 'creciendo'), big('4', 'bajando', '#f2a493'), big('5', 'con datos incompletos', '#e8c37a'))}''')
    filt = f'''<div style="padding: 14px 16px 4px; display: flex; flex-direction: column; gap: 10px;">
{status_tabs([('Compra regular', 11, 'n'), ('Catalogado', 8, 'n'), ('En proceso', 4, 'n'), ('Contacto inicial', 3, 'n')], 'Compra regular')}
<p style="font-size: 13.5px; color: {MUTED};">La que más compra primero.</p></div>'''

    def acct(n, v, d, k, meta, line=True):
        return row(n, meta, chip(d, k), f'<span class="num" style="font-size: 14px; font-weight: 650;">{v} este año</span>', line)
    sin = f'''<section style="padding: 14px 16px 0;"><div style="border: 1px solid #e8d3a8; background: {AMBT}; border-radius: 12px; padding: 4px 14px;">
<h2 style="font-size: 15px; font-weight: 700; padding: 8px 0 2px; display: flex; gap: 8px; align-items: center;">Por resolver: bajando contra 2025 {chip('4', 'a')}</h2>
{row('Cantina Los Arcos', 'Pide menos Rosado desde septiembre', chip('−18%', 'r'), '', True)}
{row('Fonda Ámbar', 'Dejó de pedir el Tinto Joven en octubre', chip('−11%', 'r'), '', False)}
<a href="#" style="display: inline-flex; align-items: center; min-height: 44px; font-weight: 650;">Ver las 4</a></div></section>'''
    lst = f'''<div style="padding: 6px 16px 18px;">
{acct('Hacienda Tres Cruces', '$214,300', '+31%', 'g', 'Pide cada 18 días · último 11 dic · Copeo: Chenin Blanc')}
{acct('Hotel Piedra Viva', '$186,400', '+22%', 'g', 'Pide cada 25 días · último 2 dic · Copeo: Rosado')}
{acct('La Mezcalera del Jardín', '$151,900', '+9%', 'g', 'Pide cada 20 días · último 5 dic')}
{acct('Cantina Los Arcos', '$122,700', '−18%', 'r', 'Pide cada 21 días · último 14 dic')}
{acct('Rosa de Sal', '$98,400', 'Nueva', 'acc', 'Pide cada 30 días · último 15 dic · falta correo', False)}
<a href="#" style="display: inline-flex; align-items: center; min-height: 44px; font-weight: 650;">Ver las 11</a></div>'''
    return doc('Cartera del vendedor, propuesta', ptop() + b + sin + filt + lst + bottom_tabs('Cuentas', True), W, 1450)


# ---------------- Cartera (Dirección, computer) ----------------
def cartera_desk():
    b = band('Cuentas', ['Seguimiento', 'Cartera', 'Cobranza'], 'Cartera', [
        stat('Venta 2026 de la cartera', '$3,412,900', '+12% vs 2025 a la misma fecha', None, None),
        stat('Directorio completo', '29 <span style="font-size: 17px; color: #c9c4b7;">de 46</span>', 'Meta: 46 de 46 el 28 dic', 63, None, link='Ver qué falta'),
        stat('Sirven por copa', '14 cuentas', 'Confirmadas por el vendedor. Noviembre: 11', None, None, link='Ver cuáles'),
        stat('Encuesta pendiente', '9', 'Cuentas activas sin encuesta en 90 días', None, None, link='Enviar encuestas'),
    ])
    filt = (f'<div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 12px;">{person_filter()}'
            f'<span style="width: 1px; height: 28px; background: {RULE};"></span>{status_tabs([("Compra regular", 29, "n"), ("Catalogado", 21, "n"), ("En proceso", 14, "n"), ("Contacto inicial", 11, "n")], "Compra regular")}</div>')
    R = [('Grupo Pinar Polanco', 'Carlos', 'CDMX', '$402,100', '+44%', 'g', '14 días', 'Sí', '', True),
         ('Hacienda Tres Cruces', 'José Luis', 'San Miguel', '$214,300', '+31%', 'g', '18 días', 'Sí', '', False),
         ('Ópalo Distribución', 'Daniel', 'CDMX', '$197,800', '−12%', 'r', '30 días', '—', 'Falta correo', False),
         ('Hotel Piedra Viva', 'José Luis', 'San Miguel', '$186,400', '+22%', 'g', '25 días', 'Sí', '', False),
         ('Bistró Lumbre', 'Carlos', 'CDMX', '$163,200', '+8%', 'g', '21 días', 'Sí', '', False),
         ('La Mezcalera del Jardín', 'José Luis', 'San Miguel', '$151,900', '+9%', 'g', '20 días', '—', '', False),
         ('Cantina Los Arcos', 'José Luis', 'San Miguel', '$122,700', '−18%', 'r', '21 días', '—', 'Falta teléfono', False),
         ('Comedor Arena', 'Daniel', 'CDMX', '$88,500', '−26%', 'r', '33 días', '—', 'Falta comprador', False)]
    rows = [tr([nm(a), p, z, f'<span class="num" style="font-weight: 650;">{v}</span>', chip(d, k), f'<span style="color: {MUTED};">{c}</span>', cp,
                chip(f, 'a') if f else f'<span style="color: {GRN}; font-weight: 650;">Completo</span>'], ['left', 'left', 'left', 'right', 'left', 'left', 'left', 'left'], sel=s) for a, p, z, v, d, k, c, cp, f, s in R]
    left = filt + f'<p style="font-size: 13.5px; color: {MUTED}; margin-bottom: 4px;">La que más compra primero.</p>' + table(['Cuenta', 'Vendedor', 'Plaza', 'Venta 2026', 'vs 2025', 'Pide cada', 'Copeo', 'Directorio'], rows, ['left', 'left', 'left', 'right', 'left', 'left', 'left', 'left'])

    def kv(k, v, miss=False):
        c = f'<span style="color: {AMB}; font-weight: 650;">Falta</span>' if miss else v
        return f'<div style="display: grid; grid-template-columns: 110px 1fr; gap: 8px; padding: 7px 0; border-bottom: 1px solid {RULE}; font-size: 14.5px;"><span style="color: {MUTED};">{k}</span><span>{c}</span></div>'
    right = card(f'''<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Carlos · CDMX · Compra regular</p>
<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">Grupo Pinar Polanco</h2></div>{icon_btn('x', 'Cerrar', color=INK)}</div>
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn('WhatsApp', 'wa', 'sec')}{btn('Llamar', 'tel', 'sec')}{btn('Registrar contacto', 'plus')}</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Venta 2026</p><p class="num" style="font-size: 19px; font-weight: 700;">$402,100</p><p style="font-size: 12.5px; color: {GRN}; font-weight: 650;">+44% vs 2025</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Pide cada</p><p class="num" style="font-size: 19px; font-weight: 700;">14 días</p><p style="font-size: 12.5px; color: {MUTED};">último 12 dic</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Por cobrar</p><p class="num" style="font-size: 19px; font-weight: 700;">$27,400</p><p style="font-size: 12.5px; color: {MUTED};">al corriente</p></div></div>
<div>{h2('Directorio')}<div style="margin-top: 4px;">{kv('Comprador', 'Andrés Lozano, sommelier')}{kv('Teléfono', '55 5555 0105')}{kv('Correo', 'compras@pinar.example')}{kv('Dirección', 'Av. Masaryk 340, Polanco')}</div></div>
<div>{h2('Copeo')}<p style="margin-top: 4px;">Sirven por copa el Chenin Blanc y el Rosado. Confirmado por Carlos el 2 dic.</p></div>
<div>{h2('Encuesta')}<p style="margin-top: 4px; color: {MUTED};">Contestó el 30 sep: muy contento, pide más visitas de capacitación.</p></div>''')
    return doc('Cartera de Dirección, propuesta', top('Cuentas') + b + wrap(split(left, right)), 1366, 1180, page=True)


# ---------------- KPIs ----------------
KP = [  # name, block, peso, JL, C, D
    ('Venta contra presupuesto', 'Resultados', 45, ('Proyecta 123% del mes', 45), ('Proyecta 119%', 45), ('Proyecta 75%', 34)),
    ('Cuentas nuevas con pedido', 'Resultados', 10, ('1 de 2', 5), ('2 de 2', 10), ('0 de 1', 0)),
    ('Cuentas nuevas con copeo', 'Resultados', 5, ('2 de 3', 3), ('1 de 3', 2), ('0 de 2', 0)),
    ('Contactos registrados', 'Actividad en el CRM', 8, ('73 de 72 al ritmo', 8), ('81 de 72', 8), ('51 de 72', 6)),
    ('Capacitaciones del mes', 'Actividad en el CRM', 5, ('1 de 2', 3), ('2 de 2', 5), ('0 de 2', 0)),
    ('Seguimientos a tiempo', 'Actividad en el CRM', 6, ('88%', 5), ('96%', 6), ('71%', 4)),
    ('Tareas hechas a tiempo', 'Actividad en el CRM', 6, ('4 de 5', 5), ('2 de 3', 4), ('1 de 3', 2)),
    ('Calidad de los contactos', 'Calidad', 15, ('78 de 100', 12), ('84 de 100', 13), ('61 de 100', 9)),
]


def kpis_tel():
    tot = sum(r[3][1] for r in KP)
    blocks = [('Resultados', 60), ('Actividad en el CRM', 25), ('Calidad', 15)]
    bl = ''.join(
        f'<div style="display: grid; grid-template-columns: 1fr 70px; gap: 4px 10px; align-items: center;"><span style="font-size: 14px;">{n}</span><span class="num" style="text-align: right; font-size: 14px; font-weight: 650;">{sum(r[3][1] for r in KP if r[1] == n)} de {p}</span>'
        f'<div style="grid-column: 1 / -1;">{bar(round(sum(r[3][1] for r in KP if r[1] == n) / p * 100), None, ROSE, "#5c5b57", 6)}</div></div>' for n, p in blocks)
    b = pband(['Ventas del mes', 'KPIs'], 'KPIs', f'''<div style="display: flex; justify-content: space-between; align-items: center;">{serif_h1('Diciembre 2026', 26)}{arrows('')}</div>
<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">{tot}</p><p style="font-size: 14px; color: {BANDMUTED}; padding-bottom: 6px;">de 100, estimado al 16 dic<br>Noviembre: 71</p></div>
<div style="display: flex; flex-direction: column; gap: 10px;">{bl}</div>''')
    filt = f'''<section style="padding: 16px 16px 0;"><div style="border: 1px solid #e3c6bd; background: {REDT}; border-radius: 12px; padding: 4px 14px;">
<h2 style="font-size: 15px; font-weight: 700; padding: 8px 0 2px;">Para cobrar el variable</h2>
{row('CRM de la semana', 'Faltan 2 fechas de próximo contacto. Si el lunes 21 sigue así: −5%.', chip('Falta', 'r'))}
{row('Cartera al corriente', 'Nada vencido de más de 60 días.', chip('Cumple', 'g'), '', False)}</div></section>'''
    rows = ''
    cur = ''
    for n, blk, p, jl, _, _ in KP:
        if blk != cur:
            rows += f'<h3 style="font-size: 14px; font-weight: 700; color: {MUTED}; padding: 14px 0 2px;">{blk}</h3>'
            cur = blk
        pct = round(jl[1] / p * 100)
        rows += (f'<button type="button" style="width: 100%; border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; padding: 11px 0; text-align: left; display: flex; flex-direction: column; gap: 6px; min-height: 60px;">'
                 f'<span style="display: flex; justify-content: space-between; gap: 10px; width: 100%;"><span style="font-weight: 650;">{n}</span><span class="num" style="font-weight: 700;">{jl[1]} <span style="color: {MUTED}; font-weight: 500;">de {p}</span></span></span>'
                 f'<span style="width: 100%;">{bar(pct, None, ACC if pct >= 60 else AMB, RULE, 6)}</span><span style="font-size: 13.5px; color: {MUTED};">{jl[0]}</span></button>')
    body = ptop() + b + filt + f'<section style="padding: 4px 16px 18px;">{rows}<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">Toca un indicador para ver cómo se calcula y qué cuentas lo mueven.</p></section>' + bottom_tabs('Ventas', True)
    return doc('KPIs del vendedor, propuesta', body, W, 1600)


def kpis_desk():
    tots = [sum(r[i][1] for r in KP) for i in (3, 4, 5)]
    b = band('Diciembre 2026', ['Ventas del mes', 'KPIs'], 'KPIs', [
        stat('José Luis', f'{tots[0]} <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Noviembre: 71. Variable: falta el CRM de esta semana', tots[0], None, link='Ver su tablero'),
        stat('Carlos', f'{tots[1]} <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Noviembre: 66. Variable: cumple', tots[1], None, link='Ver su tablero'),
        stat('Daniel', f'{tots[2]} <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Noviembre: 58. Variable: 1 semana no al día, −5%', tots[2], None, link='Ver su tablero'),
    ], right=arrows(''), kicker='KPIs estimados al 16 de diciembre')
    head = ['Indicador', 'Peso', 'José Luis', 'Carlos', 'Daniel']

    def cell(v, p):
        pct = round(v[1] / p * 100)
        return f'<span class="num" style="font-weight: 700;">{v[1]}</span> <span style="color: {MUTED};">de {p}</span><div style="width: 150px; max-width: 100%; margin: 5px 0 4px;">{bar(pct, None, ACC if pct >= 60 else AMB, RULE, 6)}</div><span style="font-size: 13px; color: {MUTED};">{v[0]}</span>'
    rows = []
    cur = ''
    for n, blk, p, a, c, d in KP:
        if blk != cur:
            rows.append(f'<tr><td colspan="5" style="padding: 16px 0 6px; font-weight: 700; color: {MUTED}; border-bottom: 1px solid {RULE};">{blk}</td></tr>')
            cur = blk
        rows.append(tr([f'<a href="#" style="color: {INK}; font-weight: 650; text-decoration: none;">{n}</a>', f'<span class="num">{p}</span>', cell(a, p), cell(c, p), cell(d, p)]))
    rows.append(tr(['<b>Total</b>', '<span class="num"><b>100</b></span>'] + [f'<span class="num" style="font-size: 18px; font-weight: 700;">{t}</span>' for t in tots]))
    left = f'{h2("Cada indicador", "<span style=\"font-size: 13.5px; color: #655f56;\">Toca uno para ver cómo se calcula y qué cuentas lo mueven</span>")}' + table(head, rows)
    right = urg_block('Para cobrar el variable', 2, [
        urg_item('Daniel: CRM no al día la semana del 7', 'Se descuenta 5% de su comisión de diciembre. Va 1 de 4 semanas.', chip('−5%', 'r'), ''),
        urg_item('José Luis: esta semana le faltan 2 fechas', 'Cierra el lunes 21, 9 pm.', chip('En riesgo', 'a'), ''),
        urg_item('Cartera al corriente', 'Daniel tiene Comedor Arena con factura de 47 días. Cuenta si pasa de 60.', chip('Vigilar', 'a'), '')]) + card(
        f'''{h2('Cierre de diciembre')}<p style="font-size: 14.5px;">El 31 Spark congela el puntaje y lo que descuenta la regla del CRM. Tú apruebas el cierre; el despacho recibe el cálculo.</p>
<p style="font-size: 14.5px; color: {MUTED};">La calidad la califica Spark cada lunes leyendo las notas de la semana; tú puedes corregirla.</p>{lnk('Ver calificaciones de calidad')}''').replace('<aside', '<aside data-x="1"', 1)
    right = right.replace('</section><aside', '</section><div style="height: 16px;"></div><aside')
    return doc('KPIs de Dirección, propuesta', top('Ventas') + b + wrap(split(left, right)), 1366, 1350, page=True)
