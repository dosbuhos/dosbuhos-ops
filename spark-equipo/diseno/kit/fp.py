# Final phone screens: vendedor (José Luis) and Dirección.
from fl import *
from phone import seg_btns, lab
import r2

CT = ['Seguimiento', 'Cómo va cada una', 'Directorio', 'Cobranza']


def camp(t):
    return chip(t, 'n', True)


def meta(t):
    return f'<span style="font-size: 13px; color: {MUTED};">{t}</span>'


# ---------------- Inicio ----------------
def inicio(clear=False, e0=False):
    # e0: stage 0 of the rollout. The year and the health of the book come back under the day's work (Eric, 15 Dec).
    if clear:
        stats = p_stats(p_stat('Contactos esta semana', '18 de 30', 'Vas al ritmo del miércoles.', 60, 60, first=True)
                        + p_stat('Venta de diciembre', '$112,300', '70% de $160,000. Vas $20,900 arriba del ritmo.', 70, 57)
                        + p_stat('CRM de la semana', 'Al día', 'Cierra el lunes 21 a las 9 pm.', tone='g'))
    else:
        stats = p_stats(p_stat('Contactos esta semana', '14 de 30', 'Al miércoles el ritmo pide 18. Te faltan 4.', 47, 60, first=True)
                        + p_stat('Venta de diciembre', '$112,300', '70% de $160,000. Vas $20,900 arriba del ritmo.', 70, 57)
                        + p_stat('CRM de la semana', 'Faltan 2 fechas', 'Cierra el lunes 21 a las 9 pm.', tone='a'))
    band = p_band(p_title('Miércoles 16 de diciembre', 'Hola, José Luis'), p_tabs(['Inicio', 'Tareas'], 'Inicio'), stats)
    if clear:
        urg = (f'<section style="margin: 16px 16px 0; border: 1px solid {GRNL}; background: {GRNT}; border-radius: 12px; padding: 14px; display: flex; gap: 12px; align-items: center;">'
               f'<span style="width: 36px; height: 36px; border-radius: 50%; background: {GRN}; color: #fff; display: grid; place-items: center; flex: none;">{ic("check", 20)}</span>'
               f'<div><h2 style="font-size: 16px; font-weight: 700;">Nada urgente</h2>'
               f'<p style="font-size: 14px; color: {MUTED};">Sin seguimientos vencidos ni preguntas pendientes, y tu CRM está al día.</p></div></section>')
        hoy = p_sec('Contactar hoy', p_count('0 cuentas'),
                    f'<p style="padding: 6px 0 0; color: {MUTED};">Hoy no toca ninguna cuenta. Mañana tocan 3.</p>{p_link("Ver las de mañana")}')
        tar = p_sec('Tareas de la semana', p_link('Ver las 6'),
                    p_check('Nube Baja: propuesta de carta de invierno', 'De Eric', 'Vie 18', 'n', 'Alta')
                    + p_check('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n', line=False))
    else:
        urg = p_block('Urgente', 4,
                      p_row('Hotel Piedra Viva', 'Seguimiento vencido hace 9 días: llevar muestras del Tempranillo Gran Reserva.', chip('9 días', 'r'), rule=REDL)
                      + p_row('Pregunta de Eric sin responder', 'Sobre los $28,600 a "Público en general": ¿ventas o muestras?', chip('Buzón', 'r'), rule=REDL)
                      + p_row('2 contactos sin próxima fecha', 'Bistró Corredor y Café Arriero. Si el lunes siguen así, la semana cuesta 5% de tu comisión.', chip('CRM', 'a'), rule=REDL)
                      + p_row('Tarea vencida: pasar tus clientes a tu correo', 'Era para el lunes 14.', chip('2 días', 'r'), line=False))
        hoy = p_sec('Contactar hoy', p_count('4 cuentas'),
                    p_row('La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.')
                    + p_row('Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', extra=f'<span style="margin-top: 4px;">{chip("Ya le tocaba pedir", "a")}</span>')
                    + p_row('Rosa de Sal', 'Agradecer el pedido y ofrecer la capacitación de enero.')
                    + p_row('Fonda Ámbar', 'Llevar la lista de precios 2027.',
                            extra=f'<span style="margin-top: 4px;">{chip("Le faltan $4,200 para el 8%", "g")}</span>', line=False))
        tar = p_sec('Tareas de la semana', p_link('Ver las 7'),
                    p_check('Enviar cotización a Casa Olmo', 'De Eric', 'Hoy', 'a')
                    + p_check('Nube Baja: propuesta de carta de invierno', 'De Eric', 'Vie 18', 'n', 'Alta')
                    + p_check('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric', 'Vie 18', 'n', 'Alta', line=False))
    if e0:
        anio = p_sec('Tu año', '',
                     p_yr('Venta del año', '$1,284,600', '95% de $1,350,000. Vas $3,200 arriba de la meta a la fecha.', 95, 95)
                     + p_yr('Crecimiento', '+24%', 'Las mismas cuentas contra 2025, sin las heredadas.', tone='g')
                     + p_yr('Cuentas nuevas', '4', '$179,300 este año. 3 ya volvieron a pedir.')
                     + p_yr('Dejaron de comprar', '1', 'Café del Parque: $31,200 en 2025 y nada este año.')
                     + p_yr('Contactos del año', '310 de 480', 'Desde el 31 de agosto. La meta es de 30 por semana.', 65, line=False), 22)
        if clear:
            salud = p_sec('Salud de la cartera', p_count('Sin avisos'),
                          f'<p style="padding: 6px 0 0; color: {MUTED};">Nadie pasó su fecha de pedido y no hay saldos de más de 90 días.</p>', 22)
        else:
            salud = p_sec('Salud de la cartera', p_count('2 avisos'),
                          p_row('Vinoteca Salto y Café Arriero ya debían pedir', 'Pedidos esperados por $19,700.')
                          + p_row('3 saldos de más de 90 días', '$50,100: Bar Mezquite, La Barra de Ana y Hostal Cuatro Vientos.', '', False), 22)
        body = p_top(0 if clear else 1) + band + urg + hoy + tar + anio + salud + p_foot('Inicio', fab='Registrar')
        return ('Inicio del vendedor sin pendientes, etapa 0' if clear else 'Inicio del vendedor, etapa 0'), body
    body = p_top(0 if clear else 1) + band + urg + hoy + tar + p_foot('Inicio', fab='Registrar')
    return ('Inicio del vendedor sin pendientes, final' if clear else 'Inicio del vendedor, final'), body


def menu(role='rep', e0=False):
    # e0: stage 0. A rep's Prospectos now includes the distributors he carries.
    rows = (p_row('Prospectos', 'Leads entrantes, zonas, prospectos y tus distribuidores' if e0 else 'Leads entrantes, zonas y prospectos', chip('2 leads tuyos', 'acc'))
            + p_row('Plan', 'Eventos y promociones', chip('1 evento por autorizar', 'a'), line=False))
    who = 'José Luis · joseluis@dosbuhos.example'
    if role == 'dir':
        rows = (p_row('Prospectos', 'Leads entrantes, zonas, prospectos y distribuidores', chip('3 leads sin dueño', 'r'))
                + p_row('Plan', 'Revisión del lunes, plan de 90 días, eventos y promociones', chip('2 por decidir', 'a'))
                + p_row('Ajustes', 'Accesos del equipo, metas y reglas', line=False))
        who = 'Eric · Dirección'
    inner = (sheet_head('', 'Más', who) + f'<div style="padding: 8px 16px 0;">{rows}</div>'
             + f'<div style="margin-top: auto; padding: 14px 16px 20px; border-top: 1px solid {RULE};">'
               f'<p style="font-size: 13.5px; color: {MUTED};">Inicio, Cuentas, Ventas y Recursos están siempre abajo. El Buzón se abre con la campana.</p>'
               f'<a href="#" style="display: inline-flex; align-items: center; min-height: 44px; font-weight: 650;">Cerrar sesión</a></div>')
    return ('Menú Más, etapa 0' if e0 else 'Menú Más, final'), p_sheet('Más', inner, 330 if role == 'rep' else 250)


# ---------------- Tareas ----------------
def tareas():
    band = p_band(p_tabs(['Inicio', 'Tareas'], 'Tareas'),
                  p_stats(p_stat('Por hacer', '38', '4 son de prioridad alta. Esta semana: 7.', first=True)
                          + p_stat('Vencidas', '1', 'La semana pasada: 2.', tone='r')
                          + p_stat('Hechas a tiempo en diciembre', '4 de 5', pct=80)))
    chips = p_chips([('Por hacer', 38, MUTED), ('Alta', 4, ACC), ('Vencidas', 1, RED), ('Hechas', 5, GRN)], 'Por hacer')
    venc = p_block('Vencidas', 1, p_check('Pasar tus clientes a tu correo de la bodega', 'De Eric · era para el lunes 14', 'Vencida 2 días', 'r', line=False))

    def grp(t, n):
        return (f'<h2 style="font-size: 14px; font-weight: 700; color: {MUTED}; padding: 16px 0 0; display: flex; justify-content: space-between;">'
                f'{t}<span class="num">{n}</span></h2>')
    lst = ('<div style="padding: 0 16px;">' + grp('Vence hoy', 1)
           + p_check('Enviar cotización a Casa Olmo', 'De Eric · 12 cajas de Rosado para eventos', 'Hoy', 'a', tags=camp('Seguimientos vencidos'))
           + grp('En siete días', 5)
           + p_check('Nube Baja: propuesta de carta de invierno', 'De Eric · Diane revisa los vinos antes de enviar', 'Vie 18', 'n', 'Alta', camp('Crecer 2027'))
           + p_check('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric · nombre, comprador y si ya nos conocen', 'Vie 18', 'n', 'Alta', camp('Crecer 2027'))
           + p_check('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n', tags=camp('Plan Q1 2027'))
           + p_check('Llamar a 2 cuentas cerca de la bonificación del 8%', 'De Eric · Fonda Ámbar y Rosa de Sal', 'Lun 21', 'n', tags=camp('Bonificación 8%'))
           + p_check('Querétaro: 10 restaurantes para invitar a la bodega', 'De Eric · para la comida de enero', 'Mar 22', 'n', 'Alta', camp('Crecer 2027'))
           + grp('Después', 31)
           + p_check('Completar el directorio de tus cuentas', 'De Eric · teléfono, correo y comprador de cada una', 'Lun 28', 'n', 'Baja')
           + p_check('Proponer 2 viajes de venta para el primer trimestre', 'De Eric · destino, fechas y a quién vas a ver', 'Lun 28', 'n', tags=camp('Plan Q1 2027'), line=False)
           + p_link('Ver las 29 restantes') + '</div>')
    body = p_top() + band + chips + p_hint('Por fecha. Las de prioridad alta llevan la etiqueta Alta.') + venc + lst + p_foot('Inicio', fab='Nueva tarea')
    return 'Tareas del vendedor, final', body


def tarea():
    inner = (sheet_head('Tarea de Eric · Crecer 2027', 'Nube Baja: propuesta de carta de invierno')
             + f'''<div style="padding: 12px 16px 0; display: flex; flex-direction: column; gap: 16px;">
<p>Proponer 4 vinos para la carta de invierno, con precio por botella y por copa. Diane revisa antes de enviar.</p>
<div style="border-top: 1px solid {RULE};">{p_kv('Para cuándo', 'Viernes 18 dic', 'En 2 días', sub_color=AMB)}{p_kv('Cuenta', 'Hotel Nube Baja', '<a href="#" style="display: inline-block; padding: 15px 4px; margin: -15px -4px;">Abrir la ficha</a>')}{p_kv('La pidió', 'Eric, el 11 dic', line=False)}</div>
<div>{lab('Prioridad')}{seg_btns(['Alta', 'Normal', 'Baja'], 'Alta')}</div>
<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label>
<textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;"></textarea></div>
<div style="display: flex; flex-direction: column; gap: 8px;"><div style="display: flex;">{btn('Registrar contacto con Nube Baja', 'plus', 'sec', True)}</div><div style="display: flex;">{btn('Cambiar fecha', 'cal', 'sec', True)}</div></div>
</div>
<div style="margin-top: auto; padding: 14px 16px 18px;"><div style="display: flex; border-top: 1px solid {RULE}; padding-top: 14px;">{btn('Marcar hecha', 'check', 'pri', True, 52)}</div></div>''')
    return 'Tarea abierta, final', p_sheet('Tarea', inner)


# ---------------- Cuentas: Seguimiento ----------------
def seguimiento():
    band = p_band(p_tabs(CT, 'Seguimiento'),
                  p_stats(p_stat('Vencidas', '3', 'La semana pasada: 2. La más vieja: 9 días.', tone='r', first=True)
                          + p_stat('Sin próxima fecha', '2', 'Cuentan para la regla del lunes.', tone='a')
                          + p_stat('Seguimientos a tiempo en diciembre', '88%', 'Noviembre: 79%.', 88)))
    chips = p_chips([('Vencidas', 3, RED), ('Al día', 21, GRN), ('Sin fecha', 2, AMB), ('Principales', 15, MUTED), ('Todas', 26, MUTED)], 'Vencidas')

    def r(n, nxt, m, due, line=True):
        return p_row(n, nxt, chip(due, 'r'), line, extra=meta(m))
    lst = ('<div style="padding: 2px 16px 0;">'
           + r('Hotel Piedra Viva', 'Llevar muestras del Tempranillo Gran Reserva.', 'Último contacto hace 16 días · próximo pedido ~$14,800', '9 días')
           + r('Cantina Los Arcos', 'Confirmar el Rosado para Navidad.', 'Último contacto hace 12 días · próximo pedido ~$8,200', '4 días')
           + r('Hacienda Tres Cruces', 'Cerrar el vino de la boda del 9 de enero.', 'Último contacto hace 8 días · próximo pedido ~$10,700', '1 día', False)
           + '</div>')
    nxt = (f'<div style="margin: 14px 16px 0; padding: 4px 14px; border-radius: 12px; background: {CARD}; border: 1px solid {RULE}; display: flex; '
           f'justify-content: space-between; align-items: center; gap: 10px;"><p style="font-size: 14.5px;"><b>Hoy tocan 4 cuentas más.</b> Están en Al día.</p>{p_link("Verlas")}</div>')
    body = p_top() + band + chips + p_hint('La más atrasada primero. Toca una cuenta para abrir su ficha.') + lst + nxt + p_foot('Cuentas')
    return 'Seguimiento del vendedor, final', body


def ficha(saved=False):
    head = sheet_head('', 'Hotel Piedra Viva', 'San Miguel · Mariana Ruiz, compras', 26)
    tags = (f'<div style="padding: 8px 16px 0; display: flex; flex-wrap: wrap; gap: 6px;">{chip("Catalogado", "n")}{chip("Copeo: Rosado", "acc")}'
            f'{chip("Encuesta: le toca", "a")}</div>')
    acts = (f'<div style="padding: 12px 16px 0; display: flex; gap: 8px;">{btn("WhatsApp", "wa", "sec", True)}{btn("Llamar", "tel", "sec", True)}</div>'
            f'<div style="padding: 8px 16px 0; display: flex;">{btn("Registrar contacto", "plus", "pri", True, 48)}</div>')
    if saved:
        nxt = (f'<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: {GRNT}; border: 1px solid {GRNL};">'
               f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {GRN};">Siguiente paso</span>{chip("Viernes 18", "g")}</div>'
               f'<p style="margin-top: 6px; font-weight: 600;">Cata con el chef: llevar 2 tintos.</p></div>')
    else:
        nxt = (f'<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL};">'
               f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {RED};">Siguiente paso</span>{chip("Vencido desde el 7 dic", "r")}</div>'
               f'<p style="margin-top: 6px; font-weight: 600;">Llevar muestras del Tempranillo Gran Reserva para la carta de invierno.</p></div>')
    promo = (f'<div style="margin: 10px 16px 0; padding: 10px 14px; border-radius: 12px; background: {GRNT}; border: 1px solid {GRNL}; display: flex; gap: 10px; align-items: flex-start;">'
             f'{ic("sparkle", 20, GRN)}<p style="font-size: 14.5px;"><b>Bonificación 8%:</b> ya la ganó este trimestre. En enero ofrécele los cierres de inicio de año.</p></div>')
    nums = (f'<div style="margin: 14px 16px 0; border-top: 1px solid {RULE};">' + p_kv('Venta 2026', '$186,400', '+22% contra 2025', sub_color=GRN)
            + p_kv('Último pedido', '2 dic · $14,800') + p_kv('Próximo pedido', '~$14,800', 'Hacia el 27 dic · pide cada 25 días') + p_kv('Por cobrar', 'Al corriente') + '</div>')

    def ev(m, t):
        return (f'<li style="padding: 10px 0; border-bottom: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{m}</p>'
                f'<p style="font-size: 14.5px; margin-top: 1px;">{t}</p></li>')
    items = ((ev('Hoy · WhatsApp · José Luis', 'Mariana confirma la cata el viernes con el chef. Llevo Tempranillo Gran Reserva y Tinto Joven Syrah.') if saved else '')
             + ev('2 dic · Pedido · Zoho', '$14,800: 24 Chenin Blanc y 12 Rosado.')
             + ev('30 nov · Visita · José Luis', 'Con Mariana y el chef. Quieren un tinto con más cuerpo para el menú de invierno; pidieron muestras.')
             + ('' if saved else ev('18 nov · WhatsApp · José Luis', 'Confirmó que el Rosado se vende bien en la terraza.')))
    hist = (f'<section style="padding: 16px 16px 0;">{p_h2("Historial")}<ul style="list-style: none; padding: 0;">{items}</ul>'
            f'{p_link("Ver los 15 contactos" if saved else "Ver los 14 contactos")}</section>')
    if saved:
        toast = (f'<div style="margin: auto 16px 14px; padding: 6px 4px 6px 14px; border-radius: 12px; background: {INK}; color: #f6f4ee; display: flex; align-items: center; gap: 10px; '
                 f'box-shadow: 0 6px 18px rgba(38,31,26,.3);">{ic("check", 20, "#9fd0a8")}<p style="flex: 1; font-size: 14.5px;">Contacto guardado. También quedó en tu hoja de Drive.</p>'
                 f'<button type="button" style="min-height: 44px; padding: 0 10px; border: 0; background: transparent; color: #f6f4ee; font-weight: 700; text-decoration: underline;">Deshacer</button></div>')
        return 'Contacto guardado, final', p_sheet('Hotel Piedra Viva', head + tags + acts + nxt + hist + toast)
    compra = (f'<section style="padding: 8px 16px 0;">{p_h2("Lo que compra", p_count("botellas en 2026"))}'
              + p_bars([('Chenin Blanc', 96), ('Rosado', 60), ('Tinto Joven', 24)], 96, '{}', 110, 36) + '</section>')
    datos = (f'<section style="padding: 16px 16px 0;">{p_h2("Directorio", p_link("Editar"))}<div style="border-top: 1px solid {RULE};">'
             + p_kv('Compras', 'Mariana Ruiz') + p_kv('Teléfono', '415 555 0100')
             + p_kv('Correo', f'<span style="color: {AMB};">Falta</span>') + p_kv('Encuesta', 'Le toca', 'La última, el 14 sep: contenta', line=False) + '</div></section>')
    share = (f'<div style="padding: 10px 16px 22px; display: flex; flex-direction: column; gap: 8px;"><div style="display: flex;">{btn("Enviar encuesta", "mail", "sec", True)}</div>'
             f'<div style="display: flex;">{btn("Compartir ficha o lista de precios", "wa", "sec", True)}</div></div>')
    return 'Ficha de cuenta, final', p_sheet('Hotel Piedra Viva', head + tags + acts + nxt + promo + nums + hist + compra + datos + share)


def registrar(error=False):
    err = ''
    if error:
        err = (f'<div style="margin: 12px 16px 0; padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL}; display: flex; gap: 10px; align-items: flex-start;">'
               f'{ic("nowifi", 20, RED)}<p style="font-size: 14.5px;"><b>Sin conexión. No se guardó.</b> Tu nota sigue aquí y se manda sola cuando vuelva la señal.</p></div>')
    inner = (sheet_head('Registrar contacto', 'Hotel Piedra Viva') + err + f'''<div style="padding: 14px 16px 0; display: flex; flex-direction: column; gap: 18px;">
<div>{lab('Cómo', f'<span style="font-size: 13px; color: {MUTED};">Hoy, 11:40 · <a href="#" style="display: inline-block; padding: 15px 4px; margin: -15px -4px;">cambiar</a></span>')}{seg_btns(['WhatsApp', 'Llamada', 'Visita', 'Correo'], 'WhatsApp')}</div>
<div>{lab('Cómo quedó')}{seg_btns(['Hizo pedido', 'Quiere muestra o cata', 'Lo va a pensar', 'No contestó', 'No por ahora'], 'Quiere muestra o cata')}</div>
<div><label for="nota" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué pasó</label>
<div style="position: relative;"><textarea id="nota" rows="3" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 48px 10px 12px; font: inherit; color: {INK}; resize: none;">Mariana confirma la cata el viernes con el chef. Llevo Tempranillo Gran Reserva y Tinto Joven Syrah.</textarea>
<button type="button" aria-label="Dictar" style="position: absolute; right: 2px; top: 2px; width: 44px; height: 44px; border: 0; background: transparent; color: {ACC}; display: grid; place-items: center;">{ic('mic', 20)}</button></div></div>
<div>{lab('Próximo contacto')}{seg_btns(['Mañana', 'Viernes 18', 'En una semana', 'En dos semanas', 'Otra fecha', 'Cerrar la cuenta'], 'Viernes 18')}
<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">Sin fecha, este contacto cuenta contra tu CRM de la semana.</p></div>
<div><label for="sig" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué sigue</label>
<input id="sig" value="Cata con el chef: llevar 2 tintos" style="width: 100%; min-height: 46px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};"></div>
<button type="button" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: {INK}; font-weight: 650; display: inline-flex; align-items: center; gap: 6px; text-align: left;">{ic('down', 18)}Más detalles: tipo de visita, etapa, botellas, tiempo</button>
</div>
<div style="margin-top: auto; padding: 12px 16px 16px;"><div style="display: flex; border-top: 1px solid {RULE}; padding-top: 12px;">{btn('Reintentar' if error else 'Guardar', 'check', 'pri', True, 52)}</div>
<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: 8px;">También queda en tu hoja de Drive.</p></div>''')
    return ('Registrar contacto sin conexión, final' if error else 'Registrar contacto, final'), p_sheet('Registrar contacto', inner)


# ---------------- Cuentas: Cómo va cada una ----------------
def como_va():
    band = p_band(p_tabs(CT, 'Cómo va cada una'),
                  p_hero('Tus 26 cuentas, venta 2026 al 16 dic', '$1,284,600', '+18% contra 2025 a la misma fecha ($1,088,600)'),
                  p_stats(p_stat('Bajando contra 2025', '4', '9 van creciendo.', tone='r') + p_stat('Ya les tocaba pedir', '2', 'Pasaron su ritmo normal de pedido.', tone='a'), flush=False))
    block = p_block('Por resolver: bajando contra 2025', 4,
                    p_row('Cantina Los Arcos', 'Pide menos Rosado desde septiembre.', chip('−18%', 'r'), rule=AMBL)
                    + p_row('Fonda Ámbar', 'Dejó de pedir el Tinto Joven en octubre.', chip('−11%', 'r'), line=False)
                    + p_link('Ver las 4'), 'a')
    chips = p_chips([('Compra regular', 11, MUTED), ('Catalogado', 8, MUTED), ('En proceso', 4, MUTED), ('Contacto inicial', 3, MUTED)], 'Compra regular')

    def a(n, v, d, k, m, cp='', line=True):
        ex = meta(m) + (f'<span style="margin-top: 4px;">{chip("Copeo: " + cp, "acc")}</span>' if cp else '')
        return p_row(n, f'<span class="num" style="color: {INK}; font-weight: 650;">{v}</span> este año', chip(d, k), line, extra=ex)
    lst = ('<div style="padding: 2px 16px 0;">'
           + a('Hacienda Tres Cruces', '$214,300', '+31%', 'g', 'Pide cada 18 días · último pedido 11 dic', 'Chenin Blanc')
           + a('Hotel Piedra Viva', '$186,400', '+22%', 'g', 'Pide cada 25 días · último pedido 2 dic', 'Rosado')
           + a('La Mezcalera del Jardín', '$151,900', '+9%', 'g', 'Pide cada 20 días · último pedido 5 dic', 'Rosado')
           + a('Cantina Los Arcos', '$122,700', '−18%', 'r', 'Pide cada 21 días · último pedido 14 dic')
           + a('Rosa de Sal', '$98,400', 'Nueva', 'acc', 'Pide cada 30 días · último pedido 15 dic', line=False)
           + p_link('Ver las 11') + '</div>')
    body = p_top() + band + block + chips + p_hint('La que más compra primero. Las etapas son el embudo.') + lst + p_foot('Cuentas')
    return 'Cómo va cada una, final', body


# ---------------- Cuentas: Directorio ----------------
def directorio():
    band = p_band(p_tabs(CT, 'Directorio'),
                  f'<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: {BANDTXT}; margin-bottom: 2px;">{ic("search", 20)}<span>Buscar cuenta, persona o teléfono</span></label>',
                  p_stats(p_stat('Directorio completo', '21 de 26', 'Meta: 26 de 26 el lunes 28.', 81) + p_stat('Sirven por copa', '6', 'En noviembre: 4.'), flush=False))
    chips = p_chips([('Todas', 26, MUTED), ('Incompletas', 5, AMB), ('Con copeo', 6, ACC), ('Les toca encuesta', 3, AMB)], 'Todas')

    def d(n, who, tel, tags, line=True):
        t = ''.join(tags)
        ex = (meta(tel) if tel else '') + (f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px;">{t}</span>' if t else '')
        return p_row(n, who, '', line, extra=ex)
    lst = ('<div style="padding: 2px 16px 0;">'
           + d('Bistró Corredor', 'Iván Soto, gerente', '415 555 0111', [chip('Encuesta: contento', 'g')])
           + d('Café Arriero', 'Falta el comprador', '415 555 0112', [chip('Falta comprador', 'a'), chip('Falta correo', 'a')])
           + d('Cantina Los Arcos', 'Rubén Lara, dueño', '415 555 0101', [chip('Encuesta: no contento', 'r')])
           + d('Casa Olmo', 'Elena Prado, eventos', '415 555 0113', [chip('Encuesta: le toca', 'a')])
           + d('Fonda Ámbar', 'Tere Aguilar, dueña', '415 555 0114', [chip('Copeo: Chenin Blanc', 'acc')])
           + d('Hacienda Tres Cruces', 'Paola Ibarra, eventos', '415 555 0102', [chip('Copeo: Chenin Blanc', 'acc'), chip('Encuesta: contenta', 'g')])
           + d('Hotel Piedra Viva', 'Mariana Ruiz, compras', '415 555 0100', [chip('Copeo: Rosado', 'acc'), chip('Falta correo', 'a')], False)
           + p_link('Ver las 26') + '</div>')
    body = p_top() + band + chips + p_hint('Por nombre. Toca una cuenta para ver a su gente, llamar o escribir.') + lst + p_foot('Cuentas', fab='Nueva cuenta')
    return 'Directorio del vendedor, final', body


# ---------------- Ventas ----------------
def ventas():
    band = p_band(p_title('Diciembre 2026', right=arrows('')), p_tabs(['Ventas del mes', 'KPIs'], 'Ventas del mes'),
                  p_hero('Vendido al 16 de diciembre', '$112,300', '70% de tu meta de $160,000'),
                  f'<div>{sbar(70, 57, ROSE, BR, 8, BANDTXT)}<p style="display: flex; justify-content: space-between; font-size: 13px; color: {BANDMUTED}; margin-top: 6px;"><span>La raya es el ritmo del mes: 57%</span><span>Meta</span></p></div>',
                  p_stats(p_stat('Contra el ritmo', '+$20,900', 'Si sigues así cierras en $197,000.', tone='g')
                          + p_stat('Contra diciembre 2025', '+16%', 'A la misma fecha llevabas $96,800.', tone='g'), flush=False))
    plan = p_sec('Tu plan de ventas 2026', p_link('Mes por mes'),
                 f'<div style="padding: 2px 0 4px;"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">'
                 f'<span style="font-size: 14px; color: {MUTED};">Año</span><span class="num" style="font-weight: 700;">$1,284,600 de $1,350,000</span></div>'
                 f'<div style="margin: 8px 0 6px;">{sbar(95, 96, ACC, RULE, 8, INK)}</div>'
                 f'<p style="font-size: 13.5px; color: {MUTED};">Llevas 95% de la meta. El ritmo del año pide 96%: te faltan $11,400.</p></div>'
                 + f'<div style="border-top: 1px solid {RULE}; margin-top: 6px;">' + p_kv('Meta 2027', '$1,550,000', '+21% sobre 2026', line=False) + '</div>')
    sin = p_block('Por resolver: sin pedido este mes', 3,
                  p_row('Café Arriero', 'Último pedido 12 nov · $8,400', chip('34 días', 'a'), rule=AMBL)
                  + p_row('Vinoteca Salto', 'Último pedido 6 nov · $12,900', chip('40 días', 'a'), rule=AMBL)
                  + p_row('Mercado 33', 'Último pedido 28 oct · $5,600', chip('49 días', 'a'), line=False), 'a',
                  'Pidieron en octubre o noviembre y en diciembre todavía no.')
    sem = p_sec('Por semana', '', p_bars([('1 al 6 dic', 49200), ('7 al 13 dic', 40800), ('14 al 16 dic', 22300)], 49200, '${:,}', 96, 70))
    ords = [('15 dic', 'Rosa de Sal', 13600), ('14 dic', 'Cantina Los Arcos', 8700), ('11 dic', 'Hacienda Tres Cruces', 21600), ('9 dic', 'Terraza Nopal', 7900), ('8 dic', 'Casa Olmo', 11300)]
    ped = p_sec('Pedidos del mes', p_count('9 · sin IVA, de Zoho'), ''.join(
        f'<button type="button" style="width: 100%; border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; min-height: 48px; display: flex; '
        f'align-items: center; gap: 12px; text-align: left; padding: 0;"><span class="num" style="width: 48px; font-size: 13px; color: {MUTED}; font-weight: 650;">{d}</span>'
        f'<span style="flex: 1; min-width: 0; font-weight: 600;">{n}</span><span class="num" style="font-weight: 650;">${v:,}</span></button>' for d, n, v in ords)
        + p_link('Ver los 9'))
    body = p_top() + band + plan + sin + sem + ped + p_foot('Ventas')
    return 'Ventas del mes del vendedor, final', body


def kpis():
    band = p_band(p_title('Diciembre 2026', right=arrows('')), p_tabs(['Ventas del mes', 'KPIs'], 'KPIs'),
                  f'<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">86</p>'
                  f'<p style="font-size: 14px; color: {BANDMUTED}; padding-bottom: 5px;">de 100, estimado al 16 dic.<br>Noviembre: 71.</p></div>',
                  p_stats(p_stat('Resultados', '53 de 60', pct=88) + p_stat('Actividad en el CRM', '21 de 25', pct=84)
                          + p_stat('Calidad de los contactos', '12 de 15', pct=80), flush=False))
    var = p_block('Para cobrar el variable', 1,
                  p_row('CRM de la semana', 'Faltan 2 fechas de próximo contacto. Si el lunes 21 sigue así, baja 5%.', chip('Falta', 'r'), rule=REDL)
                  + p_row('Cartera al corriente', 'Nada vencido de más de 60 días.', chip('Cumple', 'g'), line=False))
    rows, cur = '', ''
    for n, blk, p, jl, _, _ in r2.KP:
        if blk != cur:
            rows += f'<h3 style="font-size: 14px; font-weight: 700; color: {MUTED}; padding: 16px 0 2px;">{blk}</h3>'
            cur = blk
        pct = round(jl[1] / p * 100)
        rows += (f'<button type="button" style="width: 100%; border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; padding: 11px 0; text-align: left; display: block; min-height: 60px;">'
                 f'<span style="display: flex; justify-content: space-between; gap: 10px;"><span style="font-weight: 650;">{n}</span>'
                 f'<span class="num" style="font-weight: 700; white-space: nowrap;">{jl[1]} <span style="color: {MUTED}; font-weight: 500;">de {p}</span></span></span>'
                 f'<span style="display: block; margin: 7px 0 5px;">{sbar(pct, None, ACC if pct >= 60 else AMB, RULE, 6)}</span>'
                 f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{jl[0]}</span></button>')
    body = (p_top() + band + var + f'<section style="padding: 2px 16px 0;">{rows}'
            f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">Toca un indicador para ver cómo se calcula y qué cuentas lo mueven.</p></section>' + p_foot('Ventas'))
    return 'KPIs del vendedor, final', body


# ---------------- Recursos ----------------
def recursos():
    band = p_band(p_tabs(['Materiales de venta', 'Premios'], 'Materiales de venta'),
                  f'<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: {BANDTXT}; margin-bottom: 12px;">{ic("search", 20)}<span>Buscar ficha, vino, precio o premio</span></label>')

    def promo(t, d, when, k, mine):
        return (f'<div style="padding: 12px 14px; border-radius: 12px; border: 1px solid {RULE}; background: {CARD}; margin-top: 8px;">'
                f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;"><b>{t}</b>{chip(when, k)}</div>'
                f'<p style="font-size: 14.5px; margin-top: 4px;">{d}</p><p style="font-size: 13.5px; color: {MUTED}; margin-top: 4px;">{mine}</p></div>')
    promos = p_sec('Promociones', p_count('1 vigente · 1 por empezar'),
                   promo('Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', 'Hasta el 31 dic', 'g', 'Tus cuentas cerca: Fonda Ámbar y Rosa de Sal.')
                   + promo('Cierres de inicio de año', 'Grenache 2021 y Malbec 2020 a precio especial, hasta agotar.', 'Empieza el 5 ene', 'n', 'La lista de vinos y precios llega el 19 dic.'), 16)
    chips = p_chips([('Fichas', 12, MUTED), ('Listas de precios', 2, MUTED), ('Presentaciones', 3, MUTED), ('Fotos', 18, MUTED), ('Dónde nos venden', 14, MUTED)], 'Fichas', '18px 16px 2px')

    def item(t, d):
        return (f'<div style="display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid {RULE};">'
                f'<span style="width: 40px; height: 50px; border-radius: 6px; background: {CARD}; border: 1px solid {RULE}; display: grid; place-items: center; color: {ACC}; flex: none;">{ic("doc", 20)}</span>'
                f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">{t}</p><p style="font-size: 13px; color: {MUTED};">{d}</p></div>'
                f'<button type="button" aria-label="Compartir {t} por WhatsApp" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; color: {INK}; display: grid; place-items: center; flex: none;">{ic("wa", 20)}</button></div>')
    lst = ('<section style="padding: 2px 16px 0;">'
           + item('Chenin Blanc 2024', 'Ficha técnica y nota de cata · la más compartida del mes')
           + item('Rosado 2025', 'Ficha técnica · español e inglés')
           + item('Grenache Gran Reserva 2019', 'Ficha técnica · Gran Oro en Bruselas 2024')
           + item('Tinto Joven Syrah 2023', 'Ficha técnica · español')
           + p_link('Ver las 12 fichas') + '</section>')
    reglas = (f'<div style="padding: 4px 16px 0;"><div style="border-top: 1px solid {RULE};">'
              + p_row('Reglas del equipo', 'CRM semanal, comisión y KPIs: cómo se mide tu trabajo', line=False) + '</div></div>')
    body = p_top() + band + promos + chips + lst + reglas + p_foot('Recursos')
    return 'Recursos del vendedor, final', body


# ---------------- Buzón ----------------
def buzon():
    band = p_band(p_title('Buzón'), p_stats(p_stat('Por responder', '1', 'Pregunta de Eric, de ayer.', tone='r'), flush=False))
    q = (f'<section style="margin: 16px 16px 0; border: 1px solid {REDL}; background: {REDT}; border-radius: 12px; padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px;">'
         f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {RED};">Pregunta de Eric · ayer</span>{chip("Por responder", "r")}</div>'
         f'<p style="font-weight: 600;">En Zoho hay $28,600 en pedidos a "Público en general" a tu nombre. ¿Son ventas o muestras? ¿A qué clientes van?</p>'
         f'<label for="r1" style="font-size: 14px; font-weight: 700;">Tu respuesta</label>'
         f'<textarea id="r1" rows="3" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; resize: none;"></textarea>'
         f'<div style="display: flex;">{btn("Responder", None, "pri", True)}</div></section>')
    chips = p_chips([('Todo', 6, MUTED), ('Preguntas', 1, RED), ('Notas', 3, MUTED), ('Avisos', 2, MUTED)], 'Todo', '18px 16px 2px')
    lst = ('<div style="padding: 2px 16px 0;">'
           + p_row('Bien: Rosa de Sal pidió $13,600', 'Nota de Eric · hoy', chip('Nota', 'g'))
           + p_row('Hotel Piedra Viva lleva 9 días vencido', 'Aviso de Spark · hoy', chip('Aviso', 'a'))
           + p_row('Esta semana: 14 contactos de 18 al ritmo', 'Aviso de Spark · hoy', chip('Aviso', 'a'))
           + p_row('La propuesta de Nube Baja la revisa Diane antes', 'Nota de Eric · lunes', chip('Nota', 'n'))
           + p_row('Semana del 7 al 13: tu CRM quedó al día', 'Nota de Eric · lunes', chip('Nota', 'g'), line=False) + '</div>')
    body = p_top() + band + q + chips + lst + p_foot(None)
    return 'Buzón del vendedor, final', body


# ---------------- Dirección en teléfono ----------------
def dir_inicio(e0=False, vista='semana'):
    # e0: stage 0. The year per person and Salud de la cartera come back (Eric, 15 Dec).
    band = p_band(p_title('Miércoles 16 de diciembre', 'Hola, Eric'), p_tabs(['Inicio', 'Tareas'], 'Inicio'),
                  p_stats(p_stat('Venta de diciembre', '$234,000', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57, first=True)
                          + p_stat('Contactos esta semana', '42 de 90', 'Al miércoles el ritmo pide 54. La semana pasada: 87.', 47, 60)
                          + p_stat('CRM de la semana', '1 de 3 al día', 'José Luis: 2 sin fecha. Daniel: 3 vencidas.', tone='a')
                          + p_stat('Leads sin dueño', '3', 'El más viejo llegó hace 4 días.', tone='r')))
    urg = p_block('Urgente', 5,
                  p_row('Daniel va atrás', '9 contactos de 18 y 3 cuentas vencidas. El lunes le cuesta 5% de su comisión.', chip('CRM', 'r'), rule=REDL)
                  + p_row('Lead sin dueño: Grupo Montaña', 'Monterrey. Lista de precios para 4 restaurantes. $38,000.', chip('4 días', 'r'), rule=REDL)
                  + p_row('2 pedidos por confirmar', '$28,600 de José Luis que no cuentan todavía.', chip('Ventas', 'a'), rule=REDL)
                  + p_row('2 eventos por autorizar', 'Cata en Casa Olmo y capacitación en Ópalo.', chip('Eventos', 'a'), rule=REDL)
                  + p_row('Compromiso vencido: lista de precios 2027', 'Plan de 90 días. Era para ayer.', chip('1 día', 'a'), line=False))

    def person(n, zone, c, cp, v, vp, crm, k, line=True, note=''):
        venta = (f'<span style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 8px;"><span>Diciembre</span><span class="num"><b>{v}</b> · {vp}% de su meta</span></span>'
                 f'<span style="display: block; margin-top: 5px;">{sbar(vp, 57)}</span>') if v else f'<span style="display: block; font-size: 14px; color: {MUTED}; margin-top: 8px;">{note}</span>'
        return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">{n}</span>{chip(crm, k)}</span>'
                f'<span style="display: block; font-size: 13px; color: {MUTED};">{zone}</span>'
                f'<span style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 8px;"><span>Contactos</span><span class="num"><b>{c}</b> de 18 al ritmo</span></span>'
                f'<span style="display: block; margin-top: 5px;">{sbar(cp, 60)}</span>{venta}</button>')
    team = p_sec('El equipo esta semana', p_link('Revisión del lunes'),
                 person('José Luis', 'San Miguel, Bajío, Querétaro', 14, 47, '$112,300', 70, 'Faltan 2 fechas', 'a')
                 + person('Carlos', 'CDMX, Monterrey', 19, 63, '$121,700', 68, 'Al día', 'g')
                 + person('Daniel', 'Embajador en CDMX, cuentas de Ópalo', 9, 30, '', 0, '3 vencidas', 'r', False, 'Sin meta de venta. Ópalo compra 2% menos que en 2025.'))
    ayer = (f'<div style="margin: 14px 16px 0; padding: 4px 14px; border-radius: 12px; background: {CARD}; border: 1px solid {RULE}; display: flex; justify-content: space-between; '
            f'align-items: center; gap: 10px;"><p style="font-size: 14.5px;"><b>Ayer:</b> 17 contactos y 2 pedidos.</p>{p_link("Verlos")}</div>')
    if e0:
        def kv(k, v, s='', pct=None, pace=None, tone=None):
            col = {None: INK, 'g': GRN, 'r': RED}[tone]
            return (f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-top: 8px;"><span>{k}</span>'
                    f'<span class="num" style="text-align: right;"><b style="color: {col};">{v}</b>{(" · " + s) if s else ""}</span></span>'
                    + (f'<span style="display: block; margin-top: 5px;">{sbar(pct, pace)}</span>' if pct is not None else ''))

        def pyear(n, zone, rows, line=True):
            return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                    f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">{n}</span>{ic("right", 18, CHEV)}</span>'
                    f'<span style="display: block; font-size: 13px; color: {MUTED};">{zone}</span>{rows}</button>')
        anio = (pyear('José Luis', 'San Miguel, Bajío, Querétaro',
                      kv('Venta del año', '$1,284,600', '95% de su meta', 95, 95) + kv('Crecimiento contra 2025', '+24%', 'sin heredadas', tone='g')
                      + kv('Cuentas nuevas', '4', '$179,300') + kv('Dejaron de comprar', '1', 'Café del Parque') + kv('Contactos del año', '310', 'de 480', 65))
                + pyear('Carlos', 'CDMX, Monterrey',
                        kv('Venta del año', '$1,716,300', '93% de su meta', 93, 96) + kv('Crecimiento contra 2025', '+9%', 'sin heredadas', tone='g')
                        + kv('Cuentas nuevas', '3', '$136,900') + kv('Dejaron de comprar', '0') + kv('Contactos del año', '269', 'de 480', 56))
                + pyear('Daniel', 'Embajador en CDMX, cuentas de Ópalo',
                        kv('Lo que compra Ópalo contra 2025', '−2%', tone='r') + kv('Contactos del año', '298', 'de 480', 62))
                + pyear('Tito · casa', 'Eric y Diane', kv('Venta del año', '$412,000', 'aparte del equipo') + kv('Contactos del año', '88', 'sin meta'), False)
                + f'<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">Los contactos del año cuentan desde el 31 de agosto. La meta es de 30 por semana.</p>')
        semana = (person('José Luis', 'San Miguel, Bajío, Querétaro', 14, 47, '$112,300', 70, 'Faltan 2 fechas', 'a')
                  + person('Carlos', 'CDMX, Monterrey', 19, 63, '$121,700', 68, 'Al día', 'g')
                  + person('Daniel', 'Embajador en CDMX, cuentas de Ópalo', 9, 30, '', 0, '3 vencidas', 'r', False, 'Sin meta de venta. Ópalo compra 2% menos que en 2025.'))
        team = p_sec('El equipo', p_link('Revisión del lunes'), p_seg(['Esta semana', 'El año'], 'El año' if vista == 'anio' else 'Esta semana') + (anio if vista == 'anio' else semana))
        salud = p_sec('Salud de la cartera', p_count('2 avisos'),
                      p_row('6 clientes ya debían pedir', '$41,300 en pedidos esperados. José Luis 2, Carlos 4.')
                      + p_row('6 saldos de más de 90 días', '$186,000. Carlos $135,900, José Luis $50,100.', '', False), 22)
        body = p_top(4) + band + urg + team + salud + ayer + p_foot('Inicio', fab='Registrar')
        return ('Inicio de Dirección en teléfono, vista del año, etapa 0' if vista == 'anio' else 'Inicio de Dirección en teléfono, etapa 0'), body
    body = p_top(4) + band + urg + team + ayer + p_foot('Inicio', fab='Registrar')
    return 'Inicio de Dirección en teléfono, final', body
