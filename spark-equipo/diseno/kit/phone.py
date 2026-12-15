from lib import *

W = 390


def row(title, sub, right, meta='', line=True):
    return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; '
            f'background: transparent; color: {INK}; padding: 13px 0; display: flex; align-items: flex-start; gap: 12px; min-height: 64px;">'
            f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px;">'
            f'<span style="font-weight: 700; font-size: 16px;">{title}</span>'
            f'<span style="color: {MUTED}; font-size: 14px; line-height: 1.4;">{sub}</span>{meta}</span>'
            f'<span style="display: flex; align-items: center; gap: 4px; padding-top: 1px;">{right}{ic("right", 18, MUTED)}</span></button>')


# ---------------- Inicio (rep) ----------------
def inicio():
    band = f'''<section aria-label="Tu semana" style="background: {BAND}; color: {BANDTXT}; padding: 14px 16px 20px; display: flex; flex-direction: column; gap: 16px;">
<div><p style="font-size: 14px; color: {BANDMUTED};">Hola, José Luis</p>{serif_h1('Miércoles 16 de diciembre', 28)}</div>
<div style="display: flex; flex-direction: column; gap: 18px;">
{stat('Contactos esta semana', '14 <span style="font-size: 17px; font-weight: 600; color: #c9c4b7;">de 30</span>', 'Al miércoles el ritmo pide 18: te faltan 4', 47, 60)}
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">
{stat('Venta de diciembre', '$112,300', '70% de $160,000. Ritmo: 57%', 70, 57)}
{stat('CRM de la semana', 'Faltan 2', 'fechas de próximo contacto. Cierra el lunes 21, 9 pm', None, None, link='Ver qué falta')}
</div></div></section>'''
    urg = f'''<section aria-labelledby="urg" style="padding: 18px 16px 6px; display: flex; flex-direction: column; gap: 10px;">
<h2 id="urg" style="font-size: 17px; font-weight: 700; display: flex; align-items: center; gap: 8px;">Urgente {chip('3', 'r')}</h2>
<div style="border: 1px solid #e3c6bd; background: {REDT}; border-radius: 12px; padding: 2px 14px;">
{row('Hotel Piedra Viva', 'Seguimiento vencido hace 9 días. Quedaste de llevar muestras del Tempranillo Gran Reserva.', chip('9 días', 'r'))}
{row('2 contactos sin próxima fecha', 'Bistró Corredor y Café Arriero. Si el lunes siguen así, la semana cuesta 5% de la comisión.', chip('CRM', 'a'))}
{row('Enviar cotización a Casa Olmo', 'Tarea de Eric. Vence hoy.', chip('Hoy', 'a'), line=False)}
</div></section>'''
    hoy = f'''<section aria-labelledby="hoy" style="padding: 18px 16px 6px;">
{h2('<span id="hoy">Contactar hoy</span>', '<span class="num" style="color: #655f56; font-size: 14px;">4 cuentas</span>')}
<div style="margin-top: 4px;">
{row('La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', chip('Hoy', 'acc'), f'<span style="font-size: 13px; color: {MUTED};">Último: hace 6 días · Visita</span>')}
{row('Terraza Nopal', 'Preguntar cómo se movió el Chenin Blanc en copeo.', chip('Hoy', 'acc'), f'<span style="font-size: 13px; color: {MUTED};">Último: hace 7 días · WhatsApp</span>')}
{row('Rosa de Sal', 'Agradecer el pedido y ofrecer capacitación de enero.', chip('Hoy', 'acc'), f'<span style="font-size: 13px; color: {MUTED};">Último: ayer · Llamada</span>')}
{row('Fonda Ámbar', 'Llevar la lista de precios 2027.', chip('Hoy', 'acc'), f'<span style="font-size: 13px; color: {MUTED};">Último: hace 15 días · Visita</span>', line=False)}
</div></section>'''

    def task(t, due, k, who='De Eric'):
        return (f'<div style="display: flex; align-items: flex-start; gap: 10px; border-bottom: 1px solid {RULE}; padding: 8px 0;">'
                f'<button type="button" aria-label="Marcar hecha: {t}" style="width: 44px; height: 44px; margin: -4px 0 0 -10px; border: 0; background: transparent; display: grid; place-items: center;">'
                f'<span style="width: 24px; height: 24px; border-radius: 50%; border: 2px solid #8d877b; display: block;"></span></button>'
                f'<div style="flex: 1; min-width: 0; padding-top: 4px;"><p style="font-weight: 600; font-size: 15px;">{t}</p>'
                f'<p style="font-size: 13px; color: {MUTED};">{who}</p></div><span style="padding-top: 4px;">{chip(due, k)}</span></div>')
    tareas = f'''<section aria-labelledby="tar" style="padding: 18px 16px 20px;">
{h2('<span id="tar">Tareas de la semana</span>', '<a href="#" style="font-size: 14px; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">Ver las 7</a>')}
<div style="margin-top: 2px;">
{task('Lista de 15 restaurantes de lujo en San Miguel', '18 dic', 'n')}
{task('Proponer 2 fechas fijas de capacitación en enero', '19 dic', 'n')}
{task('Querétaro: lista de 10 restaurantes para invitar a la bodega', '22 dic', 'n')}
</div></section>'''
    body = phone_top(icon_btn('search', 'Buscar cuenta') + icon_btn('bell', 'Avisos', 2)) + band + urg + hoy + tareas + \
        f'<div style="position: sticky; bottom: 70px; display: flex; justify-content: flex-end; padding: 0 16px 10px; pointer-events: none;">' \
        f'<button type="button" style="pointer-events: auto; min-height: 52px; padding: 0 18px; border-radius: 26px; border: 0; background: {ACC}; color: #fff; font-weight: 700; font-size: 15.5px; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(38,31,26,.28);">{ic("plus", 20)}Registrar contacto</button></div>' + \
        bottom_tabs('Inicio')
    return doc('Inicio del vendedor, propuesta', body, W, 1580)


# ---------------- Seguimiento (rep) ----------------
def seg_list():
    def r(n, st, last, nxt, due, k, line=True):
        return row(n, nxt, chip(due, k), f'<span style="font-size: 13px; color: {MUTED};">{st} · {last}</span>', line)
    return f'''<div style="padding: 6px 16px 0;">
{r('Hotel Piedra Viva', 'Catalogado', 'último hace 16 días', 'Llevar muestras del Tempranillo Gran Reserva.', 'Vencida 9 días', 'r')}
{r('Cantina Los Arcos', 'Compra regular', 'último hace 12 días', 'Revisar si ya tienen el Rosado para Navidad.', 'Vencida 4 días', 'r')}
{r('Hacienda Tres Cruces', 'Compra regular', 'último hace 8 días', 'Cerrar el vino de la boda del 9 de enero.', 'Vencida 1 día', 'r', line=False)}
</div>'''


def seguimiento():
    band = f'''<section aria-label="Tu cartera" style="background: {BAND}; color: {BANDTXT}; padding: 12px 16px 18px; display: flex; flex-direction: column; gap: 14px;">
{tabs(['Seguimiento', 'Cartera', 'Cobranza'], 'Seguimiento', dark=True)}
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px;">
<div><p class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05;">26</p><p style="font-size: 13px; color: {BANDMUTED};">cuentas tuyas</p></div>
<div><p class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05; color: #f2a493;">3</p><p style="font-size: 13px; color: {BANDMUTED};">vencidas (2 la semana pasada)</p></div>
<div><p class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05; color: #e8c37a;">2</p><p style="font-size: 13px; color: {BANDMUTED};">sin próxima fecha</p></div>
</div>
<div style="display: flex; height: 8px; border-radius: 4px; overflow: hidden; gap: 2px;" role="img" aria-label="3 vencidas, 21 al día, 2 sin fecha">
<span style="flex: 3; background: #f2a493;"></span><span style="flex: 21; background: #9fd0a8;"></span><span style="flex: 2; background: #e8c37a;"></span></div>
</section>'''
    filt = f'''<div style="padding: 14px 16px 4px; display: flex; flex-direction: column; gap: 10px;">
{status_tabs([('Vencidas', 3, 'r'), ('Al día', 21, 'g'), ('Sin fecha', 2, 'a'), ('Todas', 26, 'n')], 'Vencidas')}
<p style="font-size: 13.5px; color: {MUTED};">La más atrasada primero.</p></div>'''
    nxt = f'''<section style="padding: 14px 16px 18px;">
<h2 style="font-size: 15px; font-weight: 700; color: {MUTED};">Siguen al día: próximas fechas</h2>
<div style="margin-top: 4px;">
{row('La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', chip('Hoy', 'acc'), f'<span style="font-size: 13px; color: {MUTED};">En proceso · último hace 6 días</span>')}
{row('Terraza Nopal', 'Preguntar cómo se movió el Chenin Blanc en copeo.', chip('Hoy', 'acc'), f'<span style="font-size: 13px; color: {MUTED};">Catalogado · último hace 7 días</span>', line=False)}
</div><a href="#" style="display: inline-flex; align-items: center; min-height: 44px; font-weight: 650;">Ver las 21 al día</a></section>'''
    body = phone_top(icon_btn('search', 'Buscar cuenta') + icon_btn('bell', 'Avisos', 2)) + band + filt + seg_list() + nxt + bottom_tabs('Seguimiento')
    return doc('Seguimiento del vendedor, propuesta', body, W, 1080)


# ---------------- Ficha de cuenta (sheet) ----------------
def sheet_wrap(title_bar, inner, h):
    dim = f'''<div aria-hidden="true" style="height: 64px; background: rgba(28,26,24,.55);"></div>'''
    return f'''<div style="background: rgba(28,26,24,.55); min-height: {h}px;">{dim}
<section role="dialog" aria-label="{title_bar}" style="background: {GROUND}; border-radius: 18px 18px 0 0; min-height: {h-64}px;">
<div style="display: flex; justify-content: center; padding-top: 8px;"><span style="width: 40px; height: 5px; border-radius: 3px; background: #c9c2b2;"></span></div>
{inner}</section></div>'''


def ficha():
    head = f'''<div style="padding: 6px 8px 0 16px; display: flex; align-items: flex-start; gap: 8px;">
<div style="flex: 1; min-width: 0; padding-top: 6px;"><h1 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">Hotel Piedra Viva</h1>
<p style="font-size: 14px; color: {MUTED}; margin-top: 4px;">San Miguel · Catalogado · Mariana Ruiz, compras</p></div>
{icon_btn('x', 'Cerrar', color=INK)}</div>'''
    acts = f'''<div style="padding: 14px 16px 0; display: flex; gap: 8px;">{btn('WhatsApp', 'wa', 'sec', True)}{btn('Llamar', 'tel', 'sec', True)}</div>
<div style="padding: 8px 16px 0; display: flex;">{btn('Registrar contacto', 'plus', 'pri', True, 48)}</div>'''
    nxt = f'''<div style="margin: 16px 16px 0; padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid #e3c6bd;">
<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {RED};">Siguiente paso</span>{chip('Vencido desde el 7 dic', 'r')}</div>
<p style="margin-top: 6px; font-weight: 600;">Llevar muestras del Tempranillo Gran Reserva para la carta de invierno.</p></div>'''
    nums = f'''<div style="margin: 16px 16px 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 14px 0;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Venta 2026</p><p class="num" style="font-size: 19px; font-weight: 700;">$186,400</p><p style="font-size: 12.5px; color: {GRN}; font-weight: 650;">+22% vs 2025</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Último pedido</p><p class="num" style="font-size: 19px; font-weight: 700;">$14,800</p><p style="font-size: 12.5px; color: {MUTED};">2 dic</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Botellas al mes</p><p class="num" style="font-size: 19px; font-weight: 700;">36</p><p style="font-size: 12.5px; color: {MUTED};">promedio 6 meses</p></div></div>'''

    def ev(d, how, t, who='José Luis'):
        return (f'<li style="display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid {RULE};">'
                f'<span class="num" style="width: 54px; flex: none; font-size: 13px; color: {MUTED}; font-weight: 650;">{d}</span>'
                f'<div style="min-width: 0;"><p style="font-size: 13px; color: {MUTED};">{how} · {who}</p><p style="font-size: 14.5px;">{t}</p></div></li>')
    hist = f'''<section style="padding: 16px 16px 0;">{h2('Historial')}
<ul style="list-style: none; padding: 0; margin: 4px 0 0;">
{ev('30 nov', 'Visita', 'Con Mariana y el chef. Quieren un tinto con más cuerpo para el menú de invierno; pidieron muestras.')}
{ev('2 dic', 'Pedido', '$14,800 · 24 Chenin Blanc, 12 Rosado', 'Zoho')}
{ev('18 nov', 'WhatsApp', 'Confirmó que el Rosado se vende bien en la terraza.')}
</ul><a href="#" style="display: inline-flex; align-items: center; min-height: 44px; font-weight: 650;">Ver los 14 contactos</a></section>'''
    wines = f'''<section style="padding: 8px 16px 24px;">{h2('Lo que compra')}
<div style="margin-top: 8px; display: flex; flex-direction: column; gap: 8px;">
{"".join(f'<div style="display: grid; grid-template-columns: 130px 1fr 40px; align-items: center; gap: 10px; font-size: 14px;"><span>{n}</span>{bar(p, color=ACC)}<span class="num" style="text-align: right; color: {MUTED};">{b}</span></div>' for n, p, b in [('Chenin Blanc', 100, 96), ('Rosado', 62, 60), ('Tinto Joven', 25, 24)])}
</div><p style="font-size: 13px; color: {MUTED}; margin-top: 6px;">Botellas en 2026</p></section>'''
    inner = head + acts + nxt + nums + hist + wines
    return doc('Ficha de cuenta en teléfono, propuesta', sheet_wrap('Hotel Piedra Viva', inner, 1060), W, 1060)


# ---------------- Registrar contacto (sheet) ----------------
def seg_btns(opts, on, icons=None):
    out = []
    for i, o in enumerate(opts):
        sel = o == on
        icn = ic(icons[i], 17) if icons else ''
        out.append(f'<button type="button" {"aria-pressed=\"true\" " if sel else ""}style="min-height: 44px; padding: 0 12px; border-radius: 10px; '
                   f'border: 1px solid {ACC if sel else "#b9b2a4"}; background: {ACCT if sel else "transparent"}; color: {ACC if sel else INK}; '
                   f'font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px;">{icn}{o}</button>')
    return '<div style="display: flex; flex-wrap: wrap; gap: 8px;">' + ''.join(out) + '</div>'


def lab(t, extra=''):
    return f'<div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px;"><span style="font-size: 14px; font-weight: 700;">{t}</span>{extra}</div>'


def registrar():
    inner = f'''<div style="padding: 6px 8px 0 16px; display: flex; align-items: flex-start; gap: 8px;">
<div style="flex: 1; padding-top: 6px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Registrar contacto</p>
<h1 style="font-family: {SERIF}; font-weight: 500; font-size: 24px; line-height: 1.15;">Hotel Piedra Viva</h1></div>{icon_btn('x', 'Cerrar', color=INK)}</div>
<div style="padding: 14px 16px 0; display: flex; flex-direction: column; gap: 18px;">
<div>{lab('Cómo', f'<span style="font-size: 13px; color: {MUTED};">Hoy, 11:40</span>')}{seg_btns(['WhatsApp', 'Llamada', 'Visita', 'Correo'], 'WhatsApp')}</div>
<div>{lab('Cómo quedó')}{seg_btns(['Hizo pedido', 'Quiere muestra o cata', 'Lo va a pensar', 'No contestó', 'No por ahora'], 'Quiere muestra o cata')}</div>
<div><label for="nota" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué pasó</label>
<div style="position: relative;"><textarea id="nota" rows="3" style="width: 100%; border: 1px solid #b9b2a4; border-radius: 10px; background: {GROUND}; padding: 10px 48px 10px 12px; font: inherit; color: {INK}; resize: none;">Mariana confirma la cata el viernes con el chef. Llevo Tempranillo Gran Reserva y Tinto Joven Syrah.</textarea>
<button type="button" aria-label="Dictar" style="position: absolute; right: 2px; top: 2px; width: 44px; height: 44px; border: 0; background: transparent; color: {ACC}; display: grid; place-items: center;">{ic('mic', 20)}</button></div></div>
<div>{lab('Próximo contacto')}{seg_btns(['Mañana', 'Viernes 18', 'En una semana', 'En dos semanas', 'Otra fecha'], 'Viernes 18')}</div>
<div><label for="sig" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué sigue</label>
<input id="sig" value="Cata con el chef: llevar 2 tintos" style="width: 100%; min-height: 46px; border: 1px solid #b9b2a4; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};"></div>
<button type="button" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: {INK}; font-weight: 650; display: inline-flex; align-items: center; gap: 6px; text-align: left;">{ic('down', 18)}Más detalles: tipo de visita, etapa, botellas, tiempo</button>
</div>
<div style="position: sticky; bottom: 0; padding: 12px 16px 16px; background: {GROUND}; border-top: 1px solid {RULE}; margin-top: 10px;">
<div style="display: flex;">{btn('Guardar', 'check', 'pri', True, 52)}</div><p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: 8px;">También queda en tu hoja de Drive.</p></div>'''
    return doc('Registrar contacto en teléfono, propuesta', sheet_wrap('Registrar contacto', inner, 960), W, 960)


# ---------------- Ventas (rep) ----------------
def ventas():
    band = f'''<section aria-label="Tu venta del mes" style="background: {BAND}; color: {BANDTXT}; padding: 12px 16px 20px; display: flex; flex-direction: column; gap: 16px;">
<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">{serif_h1('Diciembre 2026', 28)}{arrows('')}</div>
<div><p style="font-size: 13px; color: {BANDMUTED}; font-weight: 600;">Vendido al 16 de diciembre</p>
<p class="num" style="font-size: 44px; font-weight: 700; line-height: 1.05; letter-spacing: -0.015em;">$112,300</p>
<p style="font-size: 14px; color: {BANDMUTED}; margin: 4px 0 10px;">de $160,000 · 70%</p>{bar(70, 57, ROSE, '#5c5b57', 8, BANDTXT)}
<div style="display: flex; justify-content: space-between; font-size: 13px; color: {BANDMUTED}; margin-top: 6px;"><span>Ritmo del mes: 57%</span><span>Meta</span></div></div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; border-top: 1px solid #5c5b57; padding-top: 14px;">
<div><p class="num" style="font-size: 22px; font-weight: 700;">+$20,900</p><p style="font-size: 13px; color: {BANDMUTED};">arriba del ritmo</p></div>
<div><p class="num" style="font-size: 22px; font-weight: 700;">+16%</p><p style="font-size: 13px; color: {BANDMUTED};">vs diciembre 2025 a la misma fecha ($96,800)</p></div></div>
</section>'''
    sin = f'''<section style="padding: 18px 16px 4px;">{h2('Por resolver: sin pedido este mes', chip('3', 'a'))}
<p style="font-size: 13.5px; color: {MUTED}; margin-top: 2px;">Pidieron en octubre o noviembre y en diciembre todavía no.</p>
<div style="margin-top: 2px;">
{row('Café Arriero', 'Último pedido 12 nov · $8,400', chip('34 días', 'a'))}
{row('Vinoteca Salto', 'Último pedido 6 nov · $12,900', chip('40 días', 'a'))}
{row('Mercado 33', 'Último pedido 28 oct · $5,600', chip('49 días', 'a'), line=False)}
</div></section>'''
    wk = [('1 al 6 dic', 49200), ('7 al 13 dic', 40800), ('14 al 16 dic', 22300)]
    chart = f'''<section style="padding: 18px 16px 4px;">{h2('Por semana')}
<div style="margin-top: 10px; display: flex; flex-direction: column; gap: 10px;">
{"".join(f'<div style="display: grid; grid-template-columns: 96px 1fr 70px; align-items: center; gap: 10px; font-size: 14px;"><span style="color: {MUTED};">{a}</span>{bar(round(v/49200*100), color=ACC, h=10)}<span class="num" style="text-align: right; font-weight: 650;">${v:,}</span></div>' for a, v in wk)}
</div></section>'''
    ords = [('15 dic', 'Rosa de Sal', 13600), ('14 dic', 'Cantina Los Arcos', 8700), ('11 dic', 'Hacienda Tres Cruces', 21600), ('9 dic', 'Terraza Nopal', 7900), ('8 dic', 'Casa Olmo', 11300), ('5 dic', 'La Mezcalera del Jardín', 18400), ('3 dic', 'Bistró Corredor', 6200), ('2 dic', 'Hotel Piedra Viva', 14800), ('1 dic', 'Fonda Ámbar', 9800)]
    lst = f'''<section style="padding: 18px 16px 20px;">{h2('Pedidos del mes', '<span class="num" style="font-size: 14px; color: #655f56;">9</span>')}
<div style="margin-top: 4px;">{"".join(f'<button type="button" style="width: 100%; border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; min-height: 48px; display: flex; align-items: center; gap: 12px; text-align: left; padding: 0;"><span class="num" style="width: 48px; font-size: 13px; color: {MUTED}; font-weight: 650;">{d}</span><span style="flex: 1; min-width: 0; font-weight: 600;">{n}</span><span class="num" style="font-weight: 650;">${v:,}</span></button>' for d, n, v in ords)}
</div><p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">Montos sin IVA, de Zoho.</p></section>'''
    body = phone_top(icon_btn('search', 'Buscar cuenta') + icon_btn('bell', 'Avisos', 2)) + band + sin + chart + lst + bottom_tabs('Ventas')
    return doc('Ventas del mes del vendedor, propuesta', body, W, 1500)


def image_board(title, src, w, h):
    return doc(title, f'<img src="{src}" alt="{title}" style="display: block; width: {w}px; height: {h}px;">', w, h)
