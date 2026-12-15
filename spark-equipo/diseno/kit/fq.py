# Stage 0 of the rollout (15 Dec 2026): the phone screens the Final never drew.
# A rep's phone (José Luis) unless the name says dir (Eric, Dirección). Same kit, same sample day (Wednesday 16 Dec 2026).
from fp2 import *
from fp import CT, meta
from fd2 import mini_mx, USA, TILES, ZN, ZLBL, zmoney, spark, WK, tendencia
import mx
from phone import seg_btns, lab

PRT = ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores']
PT_REP = ['Eventos', 'Promociones y estrategia']
PT_DIR = ['Lunes', '90 días', 'Eventos', 'Promociones']       # the page title carries the full name; four full names do not fit in 390
ZT = ['Zonas', 'Prospectos', 'Estados Unidos']


def p_seg_dark(items, active):
    # Two or three views of one page, inside the dark band: one control across the full width.
    return ('<div role="group" aria-label="Vista" style="display: flex; padding: 3px; border-radius: 12px; border: 1px solid #6b6862;">'
            + ''.join(f'<button type="button" {"aria-pressed=\"true\" " if t == active else ""}style="flex: 1 1 auto; min-height: 44px; padding: 0 6px; border: 0; border-radius: 9px; '
                      f'background: {BANDTXT if t == active else "transparent"}; color: {INK if t == active else BANDTXT}; font-weight: 650; font-size: 14.5px; white-space: nowrap;">{t}</button>'
                      for t in items) + '</div>')


def back(t):
    return (f'<a href="#" style="display: inline-flex; align-items: center; gap: 2px; min-height: 44px; margin: -8px 0 -6px -4px; color: {BANDMUTED}; font-weight: 650; '
            f'text-decoration: none;">{ic("left", 18)}{t}</a>')


def mx_one(w, sel):
    # Mexico with one zone lit: what a rep carries. The other zones stay neutral, so no one else's numbers show.
    k = w / ((-86.5 - mx.LON0) * mx.KX); h = round((mx.LAT1 - 14.3) * k)
    out = mx.paths(k, {sel: '#9fd0a8'}, BAND, .6, default='#5c5b57') + mx.paths(k, {sel: 'none'}, BANDTXT, 1.4, only={sel}, default='none')
    return (f'<svg viewBox="-4 -4 {w + 8} {h + 8}" width="{w}" height="{h}" style="display: block; flex: none;" role="img" '
            f'aria-label="México, con tu zona marcada">{out}</svg>')


def usa_tiles_p(sel='TX', t=27, g=4):
    # The same tile map as the computer, with tiles and letters sized for the phone.
    cov = {u[0]: u[2] for u in USA}
    col = {'g': ('#9fd0a8', INK), 'a': ('#e8c37a', INK)}
    out = ''
    for st, (cx, cy) in TILES.items():
        bg, fg = col.get(cov.get(st), ('#55544f', '#d5d0c4'))
        x, y = cx * (t + g), cy * (t + g)
        out += (f'<rect x="{x}" y="{y}" width="{t}" height="{t}" rx="4" fill="{bg}"' + (f' stroke="{BANDTXT}" stroke-width="2"' if st == sel else '') + '></rect>'
                f'<text x="{x + t / 2}" y="{y + t / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="{fg}">{st}</text>')
    w, h = 11 * (t + g) - g, 8 * (t + g) - g
    return (f'<svg viewBox="-2 -2 {w + 4} {h + 4}" width="{w + 4}" height="{h + 4}" style="display: block; max-width: 100%; height: auto; font-family: inherit;" role="img" '
            f'aria-label="Estados Unidos por estado: dónde hay distribuidor y cuentas">{out}</svg>')


def money(v, col=INK):
    return f'<span class="num" style="font-weight: 700; white-space: nowrap; color: {col};">{v}</span>'


def when(t):
    return f'<span style="font-size: 13px; color: {MUTED}; white-space: nowrap;">{t}</span>'


def note_card(text, link):
    return (f'<div style="margin: 16px 16px 0; padding: 4px 14px; border-radius: 12px; background: {CARD}; border: 1px solid {RULE}; display: flex; '
            f'justify-content: space-between; align-items: center; gap: 10px;"><p style="font-size: 14.5px;">{text}</p><span style="white-space: nowrap;">{p_link(link)}</span></div>')


def rows(*r):
    return '<div style="padding: 2px 16px 0;">' + ''.join(r) + '</div>'


# ---------------- Cuentas: Cobranza ----------------
def cobranza():
    band = p_band(p_tabs(CT, 'Cobranza'),
                  p_hero('Por cobrar de tus cuentas', '$90,700', '8 facturas de 7 clientes'),
                  p_stats(p_stat('Vencido de más de 90 días', '$50,100', '55% de tu saldo, en 3 clientes.', tone='r')
                          + p_stat('Prometido', '$46,900', '4 clientes dijeron cuándo pagan.'), flush=False))
    urg = p_block('Sin gestión en 30 días', 1,
                  p_row('Bar Mezquite', '$21,500 en 1 factura de 97 días. Sin promesa de pago.', chip('44 días', 'r'), line=False))
    chips = p_chips([('Más de 90 días', 3, RED), ('61 a 90', 0, AMB), ('31 a 60', 2, MUTED), ('Todas', 7, MUTED)], 'Más de 90 días')

    def r(n, saldo, fact, dias, gest, line=True):
        return p_row(n, f'<b style="color: {INK};">{saldo}</b> en {fact}', chip(dias, 'r'), line, extra=meta(gest))
    lst = rows(r('Bar Mezquite', '$21,500', '1 factura', '97 días', 'Última gestión hace 44 días · sin promesa'),
               r('La Barra de Ana', '$16,200', '2 facturas', '95 días', 'Gestión hace 2 días · paga el 19 de diciembre'),
               r('Hostal Cuatro Vientos', '$12,400', '1 factura', '91 días', 'Gestión hace 8 días · prometió transferencia', False))
    aging = p_sec('Antigüedad del saldo', p_count('$90,700'),
                  p_bars([('Hasta 30 días', 22300), ('31 a 60', 18300), ('61 a 90', 0), ('Más de 90', 50100)], 50100), 22)
    body = (p_top() + band + urg + chips + p_hint('La factura más vieja primero. Toca un cliente para ver sus facturas y registrar la gestión.')
            + lst + aging + p_foot('Cuentas'))
    return 'Cobranza del vendedor, etapa 0', body


# ---------------- Ventas: Semanas y meses ----------------
def semanas():
    band = p_band(p_title('14 al 20 dic', 'Semana', right=arrows('')), p_tabs(VT, 'Semanas y meses'), p_seg_dark(['Semana', 'Mes'], 'Semana'),
                  p_stats(p_stat('Contactos', '14 de 30', 'Al miércoles el ritmo pide 18: te faltan 4. Vas en 4.7 al día y la meta es 6.', 47, 60, first=True)
                          + p_stat('Vendido en la semana', '$22,300', '2 órdenes. La semana pasada: $40,800.')
                          + p_stat('Trabajo registrado', '6 h de 24 h', 'Estimado: visita 1 h, llamada 10 min, mensaje 5 min.'), flush=False))
    nivel = (f'<div style="padding: 14px 16px 0; display: flex; gap: 8px; align-items: flex-start;">{chip("Regular · en curso", "a")}'
             f'<span style="font-size: 13.5px; color: {MUTED};">Verde: 30 contactos o más. Ámbar: de 15 a 29. Rojo: menos de 15.</span></div>')
    que = p_sec('Qué hiciste', p_count('14 contactos · 11 cuentas'),
                p_bars([('Mensajes', 6), ('Visitas', 5), ('Llamadas', 3)], 6, fmt='{}', w1=104, w3=28)
                + '<div style="margin-top: 10px;">' + p_kv('Prospección', '2') + p_kv('Catas, capacitaciones y eventos', '1') + p_kv('Cobranza', '1', line=False) + '</div>')
    (trend, tk), tnote = tendencia('José Luis')
    ten = p_sec('Tendencia, 16 semanas', chip(trend, tk),
                f'<div style="margin-top: 4px;">{spark(WK["José Luis"], 358, 84)}</div><p style="font-size: 13px; color: {MUTED}; margin-top: 6px;">{tnote}</p>', 22)

    def cell(v, cur):
        bg, fg = (GRNT, GRN) if v >= 30 else ((AMBT, AMB) if v >= 15 else (REDT, RED))
        return (f'<span class="num" style="height: 36px; border-radius: 7px; background: {bg}; color: {fg}; font-weight: 700; display: grid; place-items: center; '
                f'border: 2px solid {INK if cur else bg};">{v}</span>')

    def grid(vals, off):
        return ('<div style="display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 5px;">'
                + ''.join(cell(x, off + i == 15) for i, x in enumerate(vals)) + '</div>')
    v = WK['José Luis']
    cap_ = f'font-size: 13px; color: {MUTED};'
    sem = p_sec('Semáforo', '',
                f'<p style="{cap_} margin-bottom: 6px;">Del 31 de agosto al 25 de octubre</p>{grid(v[:8], 0)}'
                f'<p style="{cap_} margin: 12px 0 6px;">Del 26 de octubre al 20 de diciembre. La última va en curso.</p>{grid(v[8:], 8)}', 22)

    def c(d, n, act, res, line=True):
        return p_row(n, res, when(d), line, extra=meta(act))
    quien = p_sec('A quién contactaste', p_count('14 esta semana'),
                  c('15 dic', 'Rosa de Sal', 'Seguimiento · presencial · 1 h', 'Hicieron pedido de $13,600. Quieren capacitación en enero.')
                  + c('14 dic', 'Cantina Los Arcos', 'Seguimiento · presencial · 1 h', 'Pidieron Rosado para Navidad; falta confirmar cajas.')
                  + c('14 dic', 'Bistró Corredor', 'Seguimiento · llamada · 10 min', 'Llegó su primer pedido. Piden las fichas técnicas.', False)
                  + p_link('Ver los 14'), 22)
    vend = p_sec('Qué vendiste', p_count('2 órdenes · $22,300'),
                 p_kv('15 dic · Rosa de Sal', '$13,600') + p_kv('14 dic · Cantina Los Arcos', '$8,700', line=False), 14)
    body = p_top() + band + nivel + que + ten + sem + quien + vend + p_foot('Ventas')
    return 'Semanas y meses del vendedor, etapa 0', body


# ---------------- Ventas: Por confirmar ----------------
def confirmar():
    band = p_band(p_title('Diciembre 2026', right=arrows('')), p_tabs(VT, 'Por confirmar'),
                  p_stats(p_stat('Por decir qué son', '2', '$28,600 que todavía no cuentan en tu venta.', tone='a', first=True)
                          + p_stat('Esperan verificación', '0', 'Dirección da la verificación final.')
                          + p_stat('Verificados en diciembre', '1', '$6,100 eran muestras.')))
    why = p_hint('Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Di qué es cada uno; mientras tanto no cuenta en ninguna cifra.')
    chips = p_chips([('Todos', 3, MUTED), ('Por decir qué son', 2, AMB), ('Esperan verificación', 0, MUTED), ('Verificados', 1, GRN)], 'Todos', '12px 16px 2px')
    pend = p_block('Por decir qué son', 2,
                   p_row('SO-1187 · $17,200', '9 dic, a nombre de "Público en general". 24 Chenin Blanc, 12 Rosado y 12 Tinto Joven.', chip('Falta decir', 'a'), rule=AMBL)
                   + p_row('SO-1193 · $11,400', '12 dic, a nombre de "Público en general". 12 Tempranillo Gran Reserva y 12 Rosado.', chip('Falta decir', 'a'), line=False), 'a')
    ver = p_sec('Verificados', p_count('1'),
                p_row('SO-1171 · $6,100', '28 nov, Casa Olmo. Eran muestras para la cata del piso. Verificó Eric el 3 dic.', chip('Muestras', 'n'), False), 22)
    body = (p_top() + band + why + chips + pend + ver + note_card('<b>Eric te preguntó ayer</b> por los dos.', 'Abrir el Buzón') + p_foot('Ventas'))
    return 'Por confirmar del vendedor, etapa 0', body


# ---------------- Prospectos: Leads entrantes (Dirección: assigns the ones with no owner) ----------------
def dir_leads():
    band = p_band(p_title('Prospectos'), p_tabs(PRT, 'Leads entrantes'),
                  p_stats(p_stat('Sin dueño', '3', 'La semana pasada: 1. El más viejo llegó hace 4 días.', tone='r', first=True)
                          + p_stat('Valor estimado abierto', '$83,400', 'De los 6 sin avance.')
                          + p_stat('Primera respuesta', '1.8 días', 'Promedio de diciembre. Noviembre: 3.2.')))
    chips = p_chips([('Sin avance', 6, RED), ('En proceso', 5, AMB), ('Cerrados', 12, GRN), ('Todos', 23, MUTED)], 'Sin avance')

    def r(n, q, por, v, own, k, line=True):
        return p_row(n, q, chip(own, k), line, extra=meta(f'{por} · {v}'))
    lst = rows(r('Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro, Monterrey.', 'Correo · hace 4 días', '$38,000', 'Sin dueño', 'r'),
               r('Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', 'Chat · hace 2 días', '$18,000', 'Sin dueño', 'r'),
               r('Hotel Faro Azul', 'Distribución en Puerto Vallarta; preguntan por precio de mayoreo.', 'Correo · ayer', '$9,500', 'De Carlos', 'a'),
               r('Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', 'Chat · ayer', '$4,200', 'Sin dueño', 'r'),
               r('Restaurante Nogal', 'Lo trajiste tú: el chef quiere probar el Chenin Blanc.', 'Eric · hoy', '$12,000', 'De José Luis', 'a'),
               r('Andrea Solís', 'Visita con cata para 6 personas el sábado.', 'Chat · hoy', '$1,700', 'De José Luis', 'a', False))
    body = (p_top(4) + band + chips + p_hint('El más viejo primero. Toca uno para asignarlo o contestarle.')
            + lst + p_foot(None))
    return 'Leads entrantes de Dirección en teléfono, etapa 0', body


def lead_ficha():
    two = (f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">{btn("Correo", "mail", "sec", True)}{btn("Llamar", "tel", "sec", True)}</div>'
           f'<div style="display: flex; margin-top: 8px;">{btn("Asignar a Carlos", "users", "pri", True, 48)}</div>')
    links = ''.join(f'<a href="#" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; border-bottom: 1px solid {RULE}; color: {INK}; '
                    f'font-weight: 650; text-decoration: none;">{t}{ic("right", 18, CHEV)}</a>' for t in ['Asignar a otra persona', 'Ver la conversación', 'Hacer tarea', 'Pasarlo a cuenta'])
    inner = (sheet_head('Correo · llegó el sábado 12, 18:40', 'Grupo Montaña', 'Rodrigo Treviño, director de compras · Monterrey')
             + f'<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">{chip("Sin dueño", "r")}{chip("4 días sin respuesta", "r")}</div>'
             + f'<div style="padding: 14px 16px 0;">{two}</div>'
             + f'<div style="padding: 16px 16px 0;"><p style="font-size: 13px; font-weight: 700; color: {MUTED};">Qué pide</p>'
               f'<p style="margin-top: 2px;">Lista de precios y condiciones para 4 restaurantes en San Pedro. Les interesan blancos para copeo y un tinto de guarda para la carta.</p></div>'
             + f'<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: {ACCT};"><p style="font-size: 13px; font-weight: 700; color: {ACC};">Qué hacer</p>'
               f'<p style="margin-top: 4px;">Asignarlo a Carlos: entra en la iniciativa de Monterrey con Norvin. Mandar la lista de precios hoy y proponer la cata del 21 de enero.</p></div>'
             + f'<div style="padding: 10px 16px 0;">{p_kv("Valor estimado", "$38,000", "primer pedido")}{p_kv("Sin respuesta", "4 días", "la meta es 1 día", sub_color=RED)}</div>'
             + f'<div style="padding: 0 16px;">{links}</div>'
             + f'<div style="margin-top: auto; padding: 8px 16px 18px;"><a href="#" style="display: inline-flex; align-items: center; min-height: 44px; color: {MUTED}; font-weight: 650;">No aplica para ventas</a></div>')
    return 'Ficha de un lead, etapa 0', p_sheet('Grupo Montaña', inner)


# ---------------- Prospectos: Zonas y prospectos ----------------
def zonas():
    # A rep sees the zone he carries and his own prospects, on one screen.
    zona = (f'<div style="display: flex; gap: 14px; align-items: center; border-top: 1px solid {BR}; padding-top: 12px;">{mx_one(150, "bajio")}'
            f'<div style="min-width: 0;"><p style="font-size: 13.5px; color: {BANDMUTED}; font-weight: 600;">Tu zona</p>'
            f'<p style="font-family: {SERIF}; font-size: 28px; line-height: 1.05;">Bajío</p>'
            f'<p style="font-size: 13px; color: {BANDMUTED}; margin-top: 4px; line-height: 1.35;">Guanajuato, Querétaro, San Luis Potosí y Aguascalientes</p></div></div>')
    band = p_band(p_title('Prospectos'), p_tabs(PRT, 'Zonas y prospectos'), zona,
                  p_stats(p_stat('Vendido 2026 en la zona', '$1,284,600', '65% del potencial de $1,980,000. Por ganar: $695,400.', 65)
                          + p_stat('Tus prospectos en proceso', '$510,000', 'Lo que valdrían al año los 3, si todos compran.')
                          + p_stat('Lo probable', '$178,500', '35% de lo que está en proceso, por lo que hemos cerrado antes.', tone='g')
                          + p_stat('Prospectos trabajados', '11 de 14', 'Ya compran 4. Por contactar: 3.', 79), flush=False))
    chips = p_chips([('Por contactar', 3, MUTED), ('En proceso', 3, AMB), ('Ya compran', 4, GRN), ('Rechazados', 4, MUTED)], 'En proceso')

    def r(n, paso, m, v, line=True):
        return p_row(n, paso, money(v), line, extra=meta(m))
    lst = rows(r('Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor · Querétaro · hace 4 días', '$180,000'),
               r('Hotel Casa Alameda', 'Cata con el gerente de alimentos.', 'Hotel · Querétaro · hace 6 días', '$90,000'),
               r('Selecta Occidente', 'Cita en Guadalajara en enero.', 'Vinaterías · Guadalajara · hace 12 días', '$240,000', False))
    body = (p_top() + band + chips + p_hint('El contacto más reciente primero. El valor al año lo estima Spark y tú lo ajustas en la ficha.')
            + lst + note_card('<b>3 lugares por contactar</b> en tu zona.', 'Verlos') + p_foot(None))
    return 'Zonas y prospectos del vendedor, etapa 0', body


def dir_zonas():
    key = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c}; border: 1px solid {bd};"></span>{t}</span>'
                  for t, c, bd in [('Fuerte', '#9fd0a8', '#9fd0a8'), ('Débil', '#e8c37a', '#e8c37a'), ('Sin presencia', 'transparent', '#aaa59a')])
    mapa = (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; color: {BANDMUTED};">{mini_mx(280)}'
            f'<span style="display: flex; gap: 14px; font-size: 12.5px;">{key}</span></div>')
    band = p_band(p_title('Prospectos'), p_tabs(PRT, 'Zonas y prospectos'), p_seg_dark(ZT, 'Zonas'), mapa,
                  p_stats(p_stat('Vendido 2026 por el equipo', '$3,000,900', 'En 5 de 9 zonas. La casa vende aparte $412,000.')
                          + p_stat('Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.', tone='a')
                          + p_stat('Zonas sin presencia', '4', 'Noroeste, Occidente, Golfo y Pacífico Sur: 41% del mercado.', tone='r'), flush=False))
    order = sorted(ZN.items(), key=lambda kv: kv[1][3] - kv[1][2], reverse=True)
    top = order[0][1][3] - order[0][1][2]
    out = ''
    for i, (z, v) in enumerate(order):
        gap = v[3] - v[2]
        out += (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if i < len(order) - 1 else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">{v[0]}</span>{chip(ZLBL[v[1]], v[1])}</span>'
                f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-top: 8px;"><span>Por ganar</span>'
                f'<span class="num"><b>{zmoney(gap)}</b> · vendido ${v[2]:,}</span></span>'
                f'<span style="display: block; margin-top: 5px;">{sbar(round(gap / top * 100), None, ACC, RULE, 8)}</span>'
                f'<span style="display: block; font-size: 13px; color: {MUTED}; margin-top: 6px;">{v[4]} del mercado · {v[5]} clientes activos</span>'
                f'<span style="display: block; font-size: 13px; color: {MUTED};">Prospectos trabajados: {v[6]} · último contacto: {v[7].lower() if v[7] == "Nunca" else v[7]}</span></button>')
    lst = (f'<section style="padding: 4px 16px 0;">{out}'
           f'<div style="border-top: 1px solid {RULE}; padding: 12px 0 0; font-size: 14.5px;"><b>Fuera de México:</b> Lone Star Vinos, importador en Texas. Cuenta de la casa: $148,000 en 2026.</div></section>')
    body = p_top(4) + band + p_hint('La zona con más venta por ganar primero. Toca una para ver su territorio y sus prospectos.') + lst + p_foot(None)
    return 'Zonas de Dirección en teléfono, etapa 0', body


def dir_usa():
    key = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {c};"></span>{t}</span>'
                  for t, c in [('Con cuentas', '#9fd0a8'), ('Solo distribuidor', '#e8c37a'), ('Sin cobertura', '#6b6862')])
    mapa = (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; color: {BANDMUTED};">{usa_tiles_p()}'
            f'<span style="display: flex; gap: 12px; font-size: 12.5px; flex-wrap: wrap; justify-content: center;">{key}</span></div>')
    band = p_band(p_title('Prospectos'), p_tabs(PRT, 'Zonas y prospectos'), p_seg_dark(ZT, 'Estados Unidos'), mapa,
                  p_stats(p_stat('Cajas enviadas en 2026', '170', 'Del reporte del importador, Lone Star Vinos. En 2025: 151.', tone='g')
                          + p_stat('Estados con distribuidor', '9', '12 distribuidores. 8 recompraron este año.')
                          + p_stat('Cuentas conocidas', '13', 'Todas en Texas. En los otros 8 estados no sabemos dónde se vende.', tone='a')
                          + p_stat('En la tarjeta QR', '10 y 9', 'Distribuidores y cuentas que se muestran al público.'), flush=False))
    lab_ = {'g': 'Con cuentas', 'a': 'Solo distribuidor'}
    out = ''
    for i, (st, n, k, d, c, a_, u_, t_) in enumerate(USA):
        out += (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if i < len(USA) - 1 else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">{n}</span>{chip(lab_[k], k)}</span>'
                f'<span style="display: block; font-size: 14px; color: {MUTED}; margin-top: 2px;">{d}</span>'
                f'<span style="display: grid; grid-template-columns: 1fr 76px; gap: 10px; align-items: center; margin-top: 8px;">{sbar(round(c / 60 * 100), None, ACC, RULE, 8)}'
                f'<span class="num" style="text-align: right; font-size: 14px;"><b>{c}</b> cajas</span></span>'
                f'<span style="display: block; font-size: 13px; color: {MUTED}; margin-top: 6px;">{(str(a_) + " cuentas conocidas") if a_ else "Sin cuentas conocidas"} · último envío en {u_} · '
                f'{"en la tarjeta" if t_ == "Sí" else "no está en la tarjeta"}</span></button>')
    lst = (f'<section style="padding: 4px 16px 0;">{out}'
           f'<div style="border-top: 1px solid {RULE}; padding: 12px 0 0; font-size: 14.5px;"><b>Sin cobertura:</b> 41 estados y Washington D. C.</div>'
           f'<p style="font-size: 13px; color: {MUTED}; margin-top: 10px;">La tarjeta QR toma de aquí su lista de dónde nos venden: lo que cambies aquí cambia allá.</p></section>')
    body = p_top(4) + band + p_hint('El estado con más cajas primero. Toca uno para ver sus distribuidores y sus cuentas.') + lst + p_foot(None)
    return 'Estados Unidos en teléfono, etapa 0', body


# ---------------- Prospectos: Distribuidores (a rep sees the ones he carries) ----------------
def distribuidores():
    band = p_band(p_title('Prospectos'), p_tabs(PRT, 'Distribuidores'),
                  p_stats(p_stat('Los que llevas, en proceso', '2', 'Valen $420,000 al año si compran.', tone='a', first=True)
                          + p_stat('Catalogados', '0', 'Meta del equipo: 3 con pedido al 31 de enero. Va 1.')
                          + p_stat('Distribuidor en Querétaro', 'En proceso', 'Meta al 31 de marzo. Tu candidato: Bodega Querétaro Gourmet.')))
    chips = p_chips([('Por contactar', 1, MUTED), ('En proceso', 2, AMB), ('Catalogados', 0, GRN), ('Rechazados', 1, MUTED)], 'En proceso')

    def r(n, paso, m, v, line=True):
        return p_row(n, paso, money(v), line, extra=meta(m))
    lst = rows(r('Selecta Occidente', 'Cita en Guadalajara en enero.', 'Vinaterías · Guadalajara · hace 12 días', '$240,000'),
               r('Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor · Querétaro · hace 4 días', '$180,000', False))
    body = (p_top() + band + chips + p_hint('Solo los distribuidores que llevas tú. El que lleva más tiempo sin contacto primero.') + lst + p_foot(None))
    return 'Distribuidores del vendedor, etapa 0', body


def prospecto_ficha():
    seg = seg_btns(['Por contactar', 'En proceso', 'Catalogado', 'Rechazado'], 'En proceso')
    two = (f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">{btn("WhatsApp", "wa", "sec", True)}{btn("Llamar", "tel", "sec", True)}</div>'
           f'<div style="display: flex; margin-top: 8px;">{btn("Registrar contacto", "plus", "pri", True, 48)}</div>')
    inner = (sheet_head('Distribuidor con tienda · Bajío', 'Bodega Querétaro Gourmet', 'Querétaro, Qro. · Laura Mendiola, compras')
             + f'<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">{chip("En proceso", "a")}{chip("Distribuidor", "n")}</div>'
             + f'<div style="padding: 14px 16px 0;">{two}</div>'
             + f'<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: {AMBT}; border: 1px solid {AMBL};">'
               f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: {AMB};">Siguiente paso</span>{chip("Para el vie 18", "n")}</div>'
               f'<p style="margin-top: 6px; font-weight: 600;">Llevar muestras para su equipo.</p></div>'
             + f'<div style="margin: 12px 16px 0; border: 1px solid {RULE}; border-radius: 12px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">'
               f'<div><p style="font-size: 13px; color: {MUTED}; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">$180,000 <span style="font-size: 13.5px; font-weight: 400; color: {MUTED};">al año</span></p>'
               f'<p style="font-size: 13px; color: {MUTED};">Lo ajustaste tú el 12 de diciembre. Spark estimaba $150,000.</p></div>{btn("Ajustar", None, "sec")}</div>'
             + f'<div style="padding: 8px 16px 0;">{p_kv("Teléfono", "442 555 0121")}{p_kv("Correo", "laura@bqgourmet.example")}{p_kv("Línea", "Clásicos y Tempranillo Gran Reserva", line=False)}</div>'
             + f'<div style="padding: 12px 16px 0;">{lab("Estado")}{seg}</div>'
             + f'<div style="padding: 16px 16px 0;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Qué pasó</p>'
               f'<p style="font-size: 14.5px; margin-top: 4px;"><b>12 dic, visita (José Luis):</b> les gustó el Chenin Blanc. Piden muestras para que su equipo de piso las pruebe.</p>'
               f'<p style="font-size: 14.5px; margin-top: 6px;"><b>28 nov, llamada (José Luis):</b> primer contacto. Venden a 30 restaurantes de Querétaro.</p></div>'
             + f'<div style="margin-top: auto; padding: 10px 16px 18px; display: flex; gap: 4px 18px; flex-wrap: wrap;">{p_link("Pasarlo a cuenta")}{p_link("Ver la zona")}</div>')
    return 'Ficha de un prospecto, etapa 0', p_sheet('Bodega Querétaro Gourmet', inner, 40)


# ---------------- Plan: Eventos (a rep sees the ones he asked for) ----------------
def eventos():
    band = p_band(p_title('Plan'), p_tabs(PT_REP, 'Eventos'),
                  p_stats(p_stat('Por autorizar', '1', 'La pediste el lunes 14. Dirección contesta en 2 días.', tone='a', first=True)
                          + p_stat('Botellas en eventos, diciembre', '18 de 24', 'Tu presupuesto del mes.', 75)
                          + p_stat('Venta atribuida a tus eventos', '$31,400', 'En 2026. Por cada $1 en vino de evento: $4.30 en venta.')))
    urg = p_block('Por resolver', 1,
                  p_row('Falta el resultado de la capacitación en Hacienda Tres Cruces', 'Fue el 4 de diciembre. Se reporta a los 7 días: quiénes fueron, fotos, botellas y pedidos.',
                        chip('5 días tarde', 'r'), line=False))
    chips = p_chips([('Por autorizar', 1, AMB), ('Autorizados', 1, MUTED), ('Por reportar', 1, RED), ('Cerrados', 5, GRN)], 'Por autorizar')
    lst = rows(p_row('Cata para el piso de Casa Olmo', 'Jue 7 ene · 8 botellas · $2,400', chip('Por autorizar', 'a'), False,
                     extra=meta('Venta esperada $18,000: 7.5 veces el costo')))
    pasos = ''.join(f'<li>{t}</li>' for t in ['Se pide con números, 15 días antes: a quién va, cuántos, botellas y venta esperada.', 'Venta esperada de al menos 3 veces el costo del vino.',
                                              'Dirección autoriza; las botellas salen como pedido en $0 en Zoho.', 'A los 7 días: nombres, fotos, botellas usadas y pedidos que salieron.'])
    como = p_sec('Cómo se autoriza un evento', '',
                 f'<ol style="margin: 4px 0 0; padding-left: 20px; font-size: 14.5px; color: {MUTED}; display: flex; flex-direction: column; gap: 6px;">{pasos}</ol>', 22)
    pedir = f'<div style="padding: 16px 16px 0; display: flex;">{btn("Pedir un evento", "plus", "sec", True, 48)}</div>'
    body = p_top() + band + urg + chips + lst + pedir + como + p_foot(None)
    return 'Eventos del vendedor, etapa 0', body


# ---------------- Plan: Promociones y estrategia (a rep sees what Dirección shares) ----------------
def estrategia():
    band = p_band(p_title('Plan'), p_tabs(PT_REP, 'Promociones y estrategia'),
                  p_stats(p_stat('Promoción vigente', 'Bonificación 8%', 'Termina el 31 de diciembre. 2 cuentas tuyas ya la ganaron y 2 están cerca.', first=True)
                          + p_stat('Tu meta 2027', '$1,550,000', '+21% sobre lo vendido en 2026.')
                          + p_stat('Nos sirven por copa', '14 de 20', 'Meta del equipo al 31 de marzo. 6 son tuyas.', 70)))

    def promo(t, d, f, e, k, line=True):
        return p_row(t, d, chip(e, k), line, extra=meta(f))
    promos = p_sec('Promociones', p_count('2'),
                   promo('Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', '1 oct al 31 dic', 'Vigente', 'g')
                   + promo('Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021 y Malbec 2020.', '5 ene al 15 feb · la lista sale el 19 dic', 'En preparación', 'a', False))

    def ini(t, d, pr, pc_, line=True):
        return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 12px 0; display: block;">'
                f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span style="font-weight: 700; font-size: 15.5px;">{t}</span>'
                f'<span class="num" style="font-weight: 700; white-space: nowrap;">{pr}</span></span>'
                f'<span style="display: block; margin: 7px 0 6px;">{sbar(pc_, None, ACC, RULE, 6)}</span>'
                f'<span style="display: block; font-size: 14px; color: {MUTED};">{d}</span></button>')
    inic = p_sec('Iniciativas en las que estás', p_count('2'),
                 ini('Copeo: que nos sirvan por copa', 'Meta: 20 cuentas al 31 de marzo. Hoy nos sirven 14; 6 son tuyas y tienes 2 propuestas.', '14 de 20', 70)
                 + ini('Querétaro: distribuidor y 10 restaurantes', 'Comida en la bodega en enero y un distribuidor en la plaza al 31 de marzo.', 'En marcha', 25, False), 22)
    metas = p_sec('Metas', p_count('2 tuyas'),
                  p_row('9 lugares de primer nivel en San Miguel', 'Al 28 de febrero.', chip('6 de 9', 'n'))
                  + p_row('Un distribuidor en Querétaro', 'Al 31 de marzo.', chip('En proceso', 'n'), False), 22)
    docs = p_sec('Documentos', p_count('1'),
                 p_row('Reglas de comisión y del CRM', 'Vigente desde el 7 de diciembre.', '', False)
                 + f'<p style="font-size: 13px; color: {MUTED}; margin-top: 4px;">Aquí aparece lo que Dirección comparte con el equipo.</p>', 22)
    body = p_top() + band + promos + inic + metas + docs + p_foot(None)
    return 'Promociones y estrategia del vendedor, etapa 0', body


# ---------------- Plan: Revisión del lunes (Dirección) ----------------
def dir_lunes():
    band = p_band(p_title('Revisión del lunes', 'Semana del 7 al 13 de diciembre', right=arrows('')), p_tabs(PT_DIR, 'Lunes'),
                  p_stats(p_stat('Venta de noviembre y diciembre', '$550,900', '83% de $665,000 al 31 dic. El ritmo pide 78%.', 83, 78, first=True)
                          + p_stat('Registro al corriente', '2 de 3', 'Meta: 3 de 3 al 31 dic. Falta Daniel.', tone='a')
                          + p_stat('Vencido de más de 90 días', '$186,000', 'Meta: menos de $100,000. Hace un mes: $243,300.', tone='r')
                          + p_stat('Distribuidores nuevos con pedido', '1 de 3', 'Meta al 31 ene. Lo actualizas tú.', 33)
                          + p_stat('San Miguel, lugares de primer nivel', '6 de 9', 'Meta al 28 feb. Lo actualizas tú.', 67)))

    def dec(t, s, tag, a, b_, line=True):
        return (f'<div style="padding: 12px 0; border-bottom: {"1px solid " + REDL if line else "0"};">'
                f'<p style="font-weight: 700; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">{t} {tag}</p><p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">{s}</p>'
                f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px;">{btn(a, None, "pri", True)}{btn(b_, None, "sec", True)}</div></div>')
    decide = (f'<section style="margin: 16px 16px 0; border: 1px solid {REDL}; background: {REDT}; border-radius: 12px; padding: 10px 14px 2px;">'
              f'<h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">Para decidir {chip("3", "r")}</h2>'
              + dec('Daniel: la semana no quedó al día', '22 contactos de 30 y 3 cuentas vencidas al cierre del lunes. La regla le descuenta 5% de diciembre.', chip('CRM', 'r'), 'Confirmar el 5%', 'Ver su CRM')
              + dec('Lista de precios 2027', 'Compromiso de Dirección en el plan. Era para el 15 de diciembre.', chip('Vencido 1 día', 'r'), 'Hecho', 'Mover fecha')
              + dec('Reglas de custodia firmadas por cada vendedor', 'Compromiso de Dirección, con contador y abogado. Era para el 30 de noviembre.', chip('Vencido 15 días', 'r'), 'Hecho', 'Mover fecha', False)
              + '</section>')
    ok, no = chip('Al día', 'g'), chip('No al día', 'r')

    def person(n, zone, pts, summary='', open_=''):
        head = (f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><div style="min-width: 0;"><p style="font-weight: 700; font-size: 16px;">{n}</p>'
                f'<p style="font-size: 13px; color: {MUTED};">{zone}</p></div>'
                f'<button type="button" aria-expanded="{"true" if open_ else "false"}" style="min-height: 44px; padding: 0 12px; border: 1px solid {FIELD}; border-radius: 10px; background: transparent; color: {INK}; '
                f'font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">{pts}{ic("x" if open_ else "down", 16)}</button></div>')
        s_ = f'<p style="font-size: 14px; color: {MUTED}; margin-top: 8px;">{summary}</p>' if summary else ''
        return f'<div style="border: 1px solid {RULE}; border-radius: 12px; background: {CARD}; padding: 12px 14px; margin-top: 10px;">{head}{s_}{open_}</div>'

    def point(i, t, s, done=False, line=True):
        act = (f'<div style="margin-top: 8px;">{chip("Ya es tarea de José Luis · vie 18", "g")}</div>' if done
               else f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px;">{btn("Hacer tarea", None, "pri", True)}{btn("Visto", None, "sec", True)}</div>')
        return (f'<li style="display: flex; gap: 10px; align-items: flex-start; padding: 12px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
                f'<span class="num" style="width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid {INK}; font-size: 13px; font-weight: 700; display: grid; place-items: center; flex: none;">{i}</span>'
                f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{s}</p>{act}</div></li>')
    jl = ('<div style="margin-top: 6px;">' + p_kv('Contactos', '31 de 30') + p_kv('CRM semanal', ok, '2 de 2 en dic') + p_kv('Calidad', '78', 'faltan siguientes pasos con fecha')
          + p_kv('Diciembre contra el ritmo', '+$20,900') + p_kv('Capacitaciones', '1 de 2') + p_kv('Tareas', '1 vencida', '4 de 5 a tiempo') + p_kv('Preguntas tuyas', '1', 'sin responder')
          + '<ol style="list-style: none; padding: 0; margin: 0;">'
          + point(1, 'Nube Baja pide propuesta de carta', 'Entregarla antes del viernes; Diane revisa los vinos.', True)
          + point(2, '3 cuentas pidieron en noviembre y no en diciembre', 'Café Arriero, Vinoteca Salto y Mercado 33: llamada esta semana.')
          + point(3, 'Hotel Piedra Viva lleva 9 días vencido', 'Quedó de llevar muestras del Tempranillo Gran Reserva.', line=False) + '</ol></div>')
    personas = p_sec('Persona por persona', p_count('8 puntos'),
                     person('José Luis', 'San Miguel, Bajío', '3 puntos', open_=jl)
                     + person('Carlos', 'CDMX, Monterrey', '2 puntos', 'Contactos 34 de 30 · CRM al día · 4 tareas vencidas · +$18,800 contra el ritmo')
                     + person('Daniel', 'Embajador, CDMX', '3 puntos', 'Contactos 22 de 30 · CRM no al día · Ópalo −2% contra 2025'), 22)
    acuerdos = p_sec('Acuerdos de esta junta', p_count('3'),
                     p_check('Propuesta de carta para Nube Baja', 'José Luis', 'Vie 18', 'n', 'Alta')
                     + p_check('Confirmar con Norvin la cata del 21 de enero', 'Carlos', 'Vie 18')
                     + p_check('Lista de precios 2027 en Materiales', 'Eric', 'Jue 17', 'n', 'Alta', line=False)
                     + f'<label for="ac" style="display: block; font-size: 14px; font-weight: 700; margin: 12px 0 8px;">Acuerdo nuevo</label>'
                       f'<div style="display: flex; gap: 8px;"><input id="ac" placeholder="Qué, quién y para cuándo" style="flex: 1; min-width: 0; min-height: 46px; border: 1px solid {FIELD}; border-radius: 10px; '
                       f'background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};">{btn("Agregar", None, "sec")}</div>'
                     + f'<div style="display: flex; margin-top: 14px;">{btn("Cerrar la junta y mandar el resumen", "check", "pri", True, 52)}</div>'
                     + f'<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: 8px;">Cada acuerdo queda como tarea de su dueño. El resumen les llega por correo.</p>', 22)
    vencen = p_sec('Vencen esta semana en el plan', p_count('5'),
                   p_row('Presupuesto 2027 por persona y plaza', 'Dirección', chip('Hoy', 'a')) + p_row('Lista de restaurantes de lujo', 'José Luis', chip('Vie 18', 'n'))
                   + p_row('3 catas virtuales con vino enviado', 'Carlos', chip('Vie 18', 'n')) + p_row('Propuesta de cierres de inicio de año', 'Carlos', chip('Sáb 19', 'n'))
                   + p_row('Separar en Zoho las muestras de CDMX', 'Dirección', chip('Dom 20', 'n'), False) + p_link('Abrir el plan de 90 días'), 22)
    body = (p_top(4) + band + p_hint('Media hora. Spark la preparó el martes a las 7:30. Arriba, los cinco números del plan.')
            + decide + personas + acuerdos + vencen + p_foot(None))
    return 'Revisión del lunes en teléfono, etapa 0', body


# ---------------- Plan: Plan de 90 días (Dirección) ----------------
def dir_plan():
    band = p_band(p_title('Plan de 90 días', '1 de diciembre al 28 de febrero'), p_tabs(PT_DIR, '90 días'),
                  p_stats(p_stat('Hechos', '18 de 46', 'A esta altura el plan pide 16.', 39, 35, first=True)
                          + p_stat('Vencidos', '3', 'La semana pasada: 5.', tone='r')
                          + p_stat('Vencen en siete días', '5', '2 son de Dirección.', tone='a')))
    chips = (p_chips([('Vencidos', 3, RED), ('Esta semana', 5, AMB), ('Después', 20, MUTED), ('Hechos', 18, GRN)], 'Esta semana')
             + p_chips([(n, '', MUTED) for n in ['Todos', 'Dirección', 'José Luis', 'Carlos', 'Daniel']], 'Todos', '6px 16px 2px'))
    lst = rows(p_check('Presupuesto 2027 por persona y plaza', 'Dirección · se mide: metas 2027 en Spark antes del 1 de enero', 'Hoy', 'a'),
               p_check('Lista de restaurantes de lujo en San Miguel', 'José Luis · se mide: 15 lugares con comprador', 'Vie 18'),
               p_check('3 catas virtuales con vino enviado', 'Carlos · se mide: 3 catas con fecha y vino entregado', 'Vie 18'),
               p_check('Propuesta de cierres de inicio de año', 'Carlos · se mide: vinos, precio y a quién', 'Sáb 19'),
               p_check('Separar en Zoho las muestras de CDMX', 'Dirección · se mide: almacén CDMX con cada muestra', 'Dom 20', line=False))
    add = f'<div style="padding: 14px 16px 0; display: flex;">{btn("Agregar compromiso", "plus", "sec", True, 48)}</div>'
    body = p_top(4) + band + chips + p_hint('El que vence primero arriba. El círculo lo marca hecho; el texto abre el compromiso.') + lst + add + p_foot(None)
    return 'Plan de 90 días en teléfono, etapa 0', body


# ---------------- Ventas: Lo que viene (Dirección) ----------------
def dir_viene():
    band = p_band(back('Ventas'), p_title('Lo que viene'),
                  p_hero('Próximas 4 semanas', '$379,100', 'Del 17 de diciembre al 14 de enero'),
                  p_stats(p_stat('Les toca pedir', '$159,400', '31 clientes. 6 ya se pasaron de su fecha.')
                          + p_stat('Primeros pedidos de clientes nuevos', '$34,400', 'Por la probabilidad de cada etapa.')
                          + p_stat('Cobranza prometida', '$185,300', 'Lo que cada cliente dijo que paga en estas fechas.'), flush=False))
    quien = p_chips([(n, '', MUTED) for n in ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa']], 'Equipo')

    def brow(label, n, unit, v, pct, sel=False):
        return (f'<button type="button" {"aria-expanded=\"true\" " if sel else ""}style="display: grid; grid-template-columns: 116px 1fr 84px 16px; gap: 8px; align-items: center; width: 100%; '
                f'min-height: 56px; padding: 6px 8px; border: 0; border-bottom: 1px solid {RULE}; background: {ACCT if sel else "transparent"}; color: {INK}; text-align: left;">'
                f'<span><span style="display: block; font-weight: 650; font-size: 14.5px;">{label}</span><span class="num" style="display: block; font-size: 13px; color: {MUTED};">{n} {unit}</span></span>'
                f'<span>{sbar(pct, None, ACC, "#e3d2d6" if sel else RULE, 12)}</span><span class="num" style="text-align: right; font-weight: 650;">${v:,}</span>'
                f'<span style="display: grid; place-items: center; color: {CHEV};">{ic("down" if sel else "right", 16)}</span></button>')

    def inner(n, sub, v, cold=False, line=True):
        return (f'<button type="button" style="display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; min-height: 60px; padding: 8px 8px 8px 12px; border: 0; '
                f'border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; text-align: left;"><span style="min-width: 0;">'
                f'<span style="display: block; font-weight: 700;">{n}</span><span style="display: block; font-size: 13px; color: {RED if cold else MUTED}; font-weight: {650 if cold else 400};">{sub}</span></span>'
                f'<span class="num" style="font-weight: 650; white-space: nowrap;">{v}</span></button>')
    R = [('Ya les tocaba', 6, 41300), ('17 al 23 dic', 6, 16800), ('24 al 31 dic', 6, 56900), ('1 al 7 ene', 7, 27900), ('8 al 14 ene', 6, 16500)]
    res = p_sec('Les toca pedir', p_count('31 clientes · $159,400'), ''.join(brow(l, n, 'clientes', v, round(v / 56900 * 100)) for l, n, v in R))
    nue = p_sec('Clientes nuevos', p_count('51 · $3,143,400 al año'),
                brow('Leads', 6, 'sin avance', 83400, 3) + brow('Contacto inicial', 11, 'lugares', 380000, 14) + brow('En proceso', 34, 'lugares', 2680000, 100, True)
                + f'<div style="border-left: 3px solid {ACC}; margin: 0 0 4px 8px;">'
                + inner('Autoservicio Sierra', 'Carlos · 244 días sin contacto', '$300,000', True) + inner('Selecta Occidente', 'José Luis · contacto hace 12 días', '$240,000')
                + inner('Vinos del Pacífico', 'Carlos · 272 días sin contacto', '$220,000', True, False)
                + f'<div style="padding: 0 8px 0 12px;">{p_link("Ver los 34")}</div></div>'
                + f'<p style="font-size: 13.5px; color: {MUTED}; padding: 10px 0 0;">Lo que valdrían al año si compran. Lo probable: <b style="color: {INK};">$1,003,340</b>. '
                  f'Los 37 prospectos por contactar no suman: todavía no hay un primer contacto.</p>', 22)
    cada = p_sec('Cuánto persigue cada quien', '',
                 p_kv('José Luis', '$746,000', 'lo probable $241,900 · les toca pedir $74,600') + p_kv('Carlos', '$2,165,000', 'lo probable $711,750 · les toca pedir $84,800')
                 + p_kv('Daniel', '$149,000', 'lo probable $41,350 · compra por Ópalo') + p_kv('Leads sin avance', '$83,400', 'lo probable $8,340', line=False), 22)
    body = p_top(4) + band + quien + p_hint('Toca una barra para ver quién está ahí.') + res + nue + cada + p_foot('Ventas')
    return 'Lo que viene de Dirección en teléfono, etapa 0', body
