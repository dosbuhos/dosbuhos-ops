# Ronda del 16 de diciembre: lo que Eric pidió después del cambio (mock-ups, nada de esto está en la app todavía).
#   1. Lo que pide Dirección, arriba de Inicio, con quién lo pidió; un solo control para ordenar y filtrar.
#   2. Buzón = lo que hay que contestar (preguntas, notas y pedidos por confirmar); Inicio = lo que hay que hacer.
#   3. Plan: abre en el Plan de 90 días, hecho de iniciativas con descripción y sus tareas; Promociones aparte;
#      la Revisión del lunes al final.
#   4. Un embudo de verdad en Prospectos: leads, lugares nuevos por etapa y los resurtidos de los clientes de hoy.
#   5. Recursos rehecho con todo lo de la tarjeta QR: lo que más se manda, los vinos, prensa y fotos, dónde comprar.
# Sample: miércoles 16 de diciembre de 2026, el mismo equipo del lienzo (José Luis, Carlos, Daniel; Eric es Dirección).
from fl import *
from desk import band, split, table, tr, card, nm, lnk
from fd import pg, filt, hint, mut, nw, num, sec_h, sbtn, kvd
from fd2 import pcard, lrow

ICONS.update({
    'abrir': 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
    'orden': 'M4 7h10M4 12h7M4 17h4M17 5v14M14 16l3 3 3-3',
    'copy': 'M9 9h10v10H9zM5 15V5h10',
    'link': 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    'eye': 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    'flag': 'M5 21V4M5 4h11l-2 4 2 4H5',
    'img': 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-.01',
    'glass': 'M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v7M8.5 20h7',
    'award': 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 13.5L7 21l5-3 5 3-1.5-7.5',
    'store': 'M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6',
})

# The bottle pictures: in the published frame they are assets of the canvas (/_blob/<id>); the local check reads out/vinos/.
FOTO_ID = {'aglianico': '89de7bd3763f2569664a6f87e1db33a9', 'anaranjado': '4a665b74e3984267f8e296f7d923b2de', 'cab-franc': '225ae48cabf6db3ee06bb8a8c59ce4c1',
           'cab-sauvignon': 'c3939f2f3ef2948568db2db304a66faa', 'chenin': 'bdeafb54d2e51efa8df816dd548131ba', 'espumoso-rose': 'a01594113c712eafe9929935f71fc31b',
           'grenache': 'd19119b23cd6f6945de31c591b46e79a', 'montepulciano': '4c6d0f66e2e4e0ec27b25ea12be5049b', 'mosaico-blanco': 'ec30c2428facdfa5e4f6b36dfe003dae',
           'mosaico-tinto': '1860966333d4d3dcda9c507543236ff5', 'petnat': '6f6748bc77e16740925e229191b8377b', 'roble': 'f316d1fba9b1994afc92d2ce7583aac3',
           'rose-1524': '3517d475bac237222fe045571eb68373', 'sauvignon': '3d3dc0b2ea3b1d99d65895a20e7012d7', 'seleccion': '7e19bd0448c3cc49982d80e5b0f449eb',
           'semillon-sb': '4c240af35ca8f116d8af46140e411229', 'tempranillo-1524': '74c2fce375635a88e5c5ccc9cfb3af2a', 'tempranillo-gr': 'f1f21c3009a91166e3aa7d11d6c30fbe',
           'vin-dorange': 'ca808154aa237a9bcdb40a0e418f7914'}


def foto(slug):
    return f'__FOTO_{slug}__'      # build_nueva.py puts the right address in


# ---------------- Shared pieces ----------------
def p_orden(texto):
    # The one control of a phone list: what it shows and how it is ordered, in a sentence; a tap opens the sheet. Full width.
    return (f'<button type="button" style="width: 100%; min-height: 44px; display: flex; align-items: center; gap: 10px; padding: 0 12px; border-radius: 10px; '
            f'border: 1px solid {FIELD}; background: transparent; color: {INK}; text-align: left;">{ic("orden", 18, MUTED)}'
            f'<span style="flex: 1; min-width: 0; font-size: 14.5px;"><b style="font-weight: 650;">Ordenar y filtrar</b> <span style="color: {MUTED};">· {texto}</span></span>{ic("down", 18, MUTED)}</button>')


def d_drop(label, valor, dark=False):
    # One dropdown of the computer's control row: what it is and what is chosen. A tap opens its menu.
    col, bd, mu = (BANDTXT, '#6b6862', BANDMUTED) if dark else (INK, FIELD, MUTED)
    return (f'<button type="button" style="min-height: 40px; padding: 0 10px 0 12px; border-radius: 10px; border: 1px solid {bd}; background: transparent; color: {col}; '
            f'display: inline-flex; align-items: center; gap: 6px; font-size: 14.5px; white-space: nowrap;"><span style="color: {mu};">{label}</span>'
            f'<b style="font-weight: 650;">{valor}</b>{ic("down", 16, mu)}</button>')


def d_controles(drops, derecha=''):
    return (f'<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px;">{"".join(drops)}'
            f'<span style="flex: 1;"></span>{derecha}</div>')


def quien_pidio(n):
    # Who asked, as a small round mark: Eric in wine, Carlos in ink. Read with its name beside it, never alone.
    c = ACC if n == 'Eric' else INK
    return (f'<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 50%; background: {c}; color: #fff; font-size: 11.5px; font-weight: 700; '
            f'display: inline-grid; place-items: center; flex: none;">{n[0]}</span>')


def p_pedido(t, de, cuando, inic, due, k='n', prio='Normal', nueva=False, line=True, rule=RULE):
    # One ask on the phone: the circle marks it done; the rest opens it. Who asked leads its second line.
    ring = ACC if prio == 'Alta' else '#8d877b'
    pr = chip('Alta', 'acc') if prio == 'Alta' else (chip('Baja', 'n') if prio == 'Baja' else '')
    dot = (f'<span style="display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 700; color: {ACC}; margin-bottom: 2px;">'
           f'<span style="width: 8px; height: 8px; border-radius: 50%; background: {ACC};"></span>Nueva</span>') if nueva else ''
    return (f'<div style="display: flex; align-items: flex-start; gap: 6px; border-bottom: {"1px solid " + rule if line else "0"}; padding: 8px 0;">'
            f'<button type="button" aria-label="Marcar hecha: {t}" style="width: 44px; height: 44px; margin: -4px 0 0 -10px; border: 0; background: transparent; '
            f'display: grid; place-items: center; flex: none;"><span style="width: 24px; height: 24px; border-radius: 50%; border: 2px solid {ring}; display: block;"></span></button>'
            f'<button type="button" style="flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 4px 0 2px; color: {INK}; min-height: 44px;">'
            f'{dot}<span style="display: block; font-weight: 650; font-size: 15.5px; line-height: 1.3;">{t}</span>'
            f'<span style="display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: {MUTED}; margin-top: 4px;">{quien_pidio(de)}'
            f'<span>Te la pidió <b style="color: {INK}; font-weight: 650;">{de}</b> · {cuando}</span></span>'
            f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px;">{pr}{chip(due, k)}{chip(inic, "n")}</span></button></div>')


def p_grupo(t, n=''):
    return (f'<p style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; '
            f'letter-spacing: .04em; padding: 14px 0 2px;"><span>{t}</span><span class="num">{n}</span></p>')


def opcion(t, sel=False, sub=''):
    s = f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{sub}</span>' if sub else ''
    return (f'<button type="button" role="menuitemradio" aria-checked="{"true" if sel else "false"}" style="width: 100%; min-height: 48px; display: flex; align-items: center; gap: 10px; '
            f'border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; text-align: left; padding: 6px 0;">'
            f'<span style="flex: 1;"><span style="font-weight: {700 if sel else 550};">{t}</span>{s}</span>{ic("check", 20, ACC) if sel else ""}</button>')


def wa_btn(label='Mandar por WhatsApp'):
    return (f'<button type="button" aria-label="{label}" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; '
            f'color: {INK}; display: grid; place-items: center; flex: none;">{ic("wa", 20)}</button>')


# ---------------- 1. Inicio, el teléfono de José Luis: lo que le pide Dirección arriba ----------------
PEDIDOS_JL = [
    # (title, who asked, when, initiative, due, kind, priority, new)
    ('Agendar la cata en Querétaro con 6 restaurantes', 'Eric', 'el 9 dic', 'Querétaro 2027', 'Vencida 2 días', 'r', 'Alta', False),
    ('Mandar la lista de 15 restaurantes de lujo de San Miguel', 'Eric', 'ayer', 'San Miguel de lujo', 'Hoy', 'a', 'Alta', True),
    ('Llamar a las 2 cuentas cerca del 8%', 'Carlos', 'el 14 dic', 'Bonificación 8%', 'Vie 18', 'n', 'Normal', False),
    ('Proponer 2 fechas fijas de capacitación en enero', 'Eric', 'el 11 dic', 'Capacitaciones 2027', 'Lun 21', 'n', 'Normal', False),
    ('Completar el directorio de tus cuentas', 'Eric', 'el 1 dic', 'Directorio al día', 'Lun 28', 'n', 'Baja', False),
]


def n_p_inicio():
    band_ = p_band(p_title('Miércoles 16 de diciembre', 'Hola, José Luis'),
                   p_stats(p_stat('Contactos esta semana', '14 de 30', 'Al miércoles el ritmo pide 18. Te faltan 4.', 47, 60, first=True)
                           + p_stat('Venta de diciembre', '$112,300', '70% de $160,000. Vas $29,719 arriba del ritmo.', 70, 52)
                           + p_stat('CRM de la semana', 'Faltan 2 fechas', 'Y 1 vencida. Cierra el lunes 21 a las 9 pm.', tone='r'), flush=False), pb=8)
    P = PEDIDOS_JL
    lista = (f'<div style="background: {REDT}; border: 1px solid {REDL}; border-radius: 10px; padding: 0 10px; margin: 10px 0 0;">' + p_grupo('Vencida', '1').replace(MUTED, RED, 1) + p_pedido(*P[0], rule=REDL, line=False) + '</div>'
             + p_grupo('Hoy', '1') + p_pedido(*P[1]) + p_grupo('Esta semana', '1') + p_pedido(*P[2], line=False)
             + p_grupo('Después', '2') + p_pedido(*P[3]) + p_pedido(*P[4], line=False))
    pide = (f'<section style="margin: 16px 16px 0; border: 1px solid {RULE}; border-top: 4px solid {ACC}; background: {CARD}; border-radius: 12px; padding: 12px 14px 6px;">'
            f'<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;"><h2 style="font-size: 18px; font-weight: 700;">Lo que te pide Dirección</h2>'
            f'{p_count("5 por hacer")}</div>'
            f'<p style="font-size: 14px; color: {MUTED}; margin: 2px 0 10px;">Eric y Carlos. Ven cuándo la abres y cuándo la terminas.</p>{p_orden("por fecha, todas")}{lista}'
            f'<div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid {RULE}; margin-top: 2px;">'
            f'<span style="font-size: 14px; color: {MUTED};">1 hecha esta semana</span>{p_link("Ver las hechas")}</div></section>')
    urg = p_block('Urgente', 3, ''.join([
        p_row('2 contactos sin próxima fecha y 1 cuenta vencida', 'Bistró Corredor, Café Arriero y 1 más. Si el lunes siguen así, la semana cuesta 5% de tu comisión.', chip('CRM', 'r'), rule=REDL),
        p_row('1 lead por contactar', 'Andrea Solís. Llegó ayer por correo.', chip('1 día', 'a'), rule=REDL),
        p_row('Hotel Piedra Viva', 'Seguimiento vencido hace 20 días: llevar muestras del Tempranillo Gran Reserva.', chip('20 días', 'r'), line=False, rule=REDL)]),
        note='Lo que el CRM necesita de ti. Lo que hay que contestar está en el Buzón.')
    hoy = p_sec('Contactar hoy', p_count('4 cuentas'), p_row('La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.')
                + p_row('Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', extra=f'<span style="margin-top: 6px;">{chip("Ya le tocaba pedir", "a")}</span>', line=False))
    anio = p_sec('Tu año', '', p_yr('Venta del año', '$1,284,600', '92% de $1,397,500. Vas $35,481 abajo de la meta a la fecha.', 92, 94)
                 + p_yr('Contactos del año', '310 de 468', 'Desde el 31 de agosto. La meta es de 30 por semana.', 66, line=False))
    return 'Inicio de José Luis, lo que le pide Dirección arriba · propuesta', p_top(1) + band_ + pide + urg + hoy + anio + p_foot('Inicio')


def n_p_pedido():
    inner = (sheet_head('Te la pidió Eric · el 9 de diciembre', 'Agendar la cata en Querétaro con 6 restaurantes')
             + f'<div style="padding: 10px 16px 18px; display: flex; flex-direction: column; gap: 14px;">'
             f'<div style="border: 1px solid {REDL}; background: {REDT}; border-radius: 10px; padding: 10px 12px; display: flex; justify-content: space-between; gap: 10px;">'
             f'<b style="color: {RED};">Vencida hace 2 días</b><span style="color: {RED}; font-weight: 650;">Era para el lunes 14</span></div>'
             f'<div><p style="font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; letter-spacing: .04em;">Lo que pide</p>'
             f'<p style="margin-top: 4px;">Invita a 6 restaurantes de Querétaro a una cata en la bodega o en un restaurante que pagamos nosotros. '
             f'Manda a Eric la fecha y la lista de invitados.</p></div>'
             f'<div style="border: 1px solid {RULE}; border-radius: 10px; padding: 10px 12px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Iniciativa</p>'
             f'<p style="font-weight: 700; margin-top: 2px;">Querétaro 2027</p><p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">Abrir Querétaro: un distribuidor y '
             f'10 restaurantes comprando en el primer semestre. Va en 2 de 6 tareas.</p></div>'
             + p_kv('Prioridad', chip('Alta', 'acc')) + p_kv('Cuenta', 'Ninguna en particular')
             + p_kv('Eric la ve', 'Abierta hoy, 9:12', line=False)
             + f'<div style="display: flex; flex-direction: column; gap: 8px; margin-top: 4px;">{btn("Marcar hecha", "check", "pri", True, 48)}'
             f'<div style="display: flex; gap: 8px;">{btn("Pedir otra fecha", "cal", "sec", True)}{btn("Preguntar a Eric", "mail", "sec", True)}</div>'
             f'<p style="font-size: 13.5px; color: {MUTED};">"Pedir otra fecha" le llega a Eric al Buzón con tu motivo; la fecha cambia cuando él la acepta.</p></div></div>')
    return 'Lo que pide Dirección, una tarea abierta · propuesta', p_sheet('Tarea de Eric', inner, under=56)


def n_p_orden():
    sec = lambda t: f'<p style="font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; letter-spacing: .04em; padding: 16px 0 2px;">{t}</p>'
    inner = (sheet_head('', 'Ordenar y filtrar', 'Lo que te pide Dirección', 24)
             + f'<div style="padding: 0 16px 16px;">'
             + sec('Ordenar por') + opcion('Para cuándo', True, 'Lo vencido primero, luego hoy, esta semana y después.') + opcion('Prioridad', sub='Alta, normal, baja; dentro de cada una, por fecha.')
             + opcion('Quién la pidió', sub='Eric, luego Carlos.') + opcion('Iniciativa')
             + sec('Mostrar') + opcion('Por hacer', True, '5') + opcion('Hechas', sub='1 esta semana')
             + sec('Iniciativa') + opcion('Todas', True) + opcion('Querétaro 2027') + opcion('San Miguel de lujo') + opcion('Bonificación 8%') + opcion('Capacitaciones 2027')
             + f'<div style="display: flex; padding-top: 16px;">{btn("Ver 5 tareas", None, "pri", True, 48)}</div></div>')
    return 'Ordenar y filtrar: un solo control en el teléfono · propuesta', p_sheet('Ordenar y filtrar', inner, under=40)


# ---------------- 2. Buzón: lo que hay que contestar (preguntas, notas y pedidos por confirmar) ----------------
def tipo_btns(sel=''):
    ops = ['Sí es venta', 'Muestra o cortesía', 'Traspaso', 'No es venta']
    return '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px;">' + ''.join(
        f'<button type="button" {"aria-pressed=\"true\" " if o == sel else ""}style="min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid {INK if o == sel else FIELD}; '
        f'background: {INK if o == sel else "transparent"}; color: {"#f6f4ee" if o == sel else INK}; font-weight: 650; font-size: 14.5px;">{o}</button>' for o in ops) + '</div>'


def n_p_buzon():
    band_ = p_band(p_title('Buzón', 'Lo que hay que contestar'),
                   p_stats(p_stat('Por contestar', '4', 'La campana cuenta estas. Lo más viejo: 5 días.', tone='a', first=True)
                           + p_stat('Contestadas esta semana', '3', 'Eric ve cuándo contestas.'), flush=False), pb=8)
    q = (f'<div style="padding: 12px 0; border-bottom: 1px solid {RULE};"><p style="display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: {MUTED};">'
         f'{quien_pidio("Eric")}<span><b style="color: {INK};">Pregunta de Eric</b> · hace 5 días</span></p>'
         f'<p style="font-weight: 650; margin-top: 6px;">¿Los $28,600 a "Público en general" fueron venta o muestras?</p>'
         f'<div style="display: flex; margin-top: 8px;">{btn("Contestar", None, "sec", True)}</div></div>')
    ped = lambda n, f, c, m, line=True: (
        f'<div style="padding: 12px 0; border-bottom: {"1px solid " + RULE if line else "0"};"><p style="font-size: 13.5px; color: {MUTED};"><b style="color: {INK};">Pedido por confirmar</b> · {n} · {f}</p>'
        f'<p style="font-weight: 650; margin-top: 4px;">{c} · {m}</p><p style="font-size: 14px; color: {MUTED};">Va a nombre de "Público en general". No cuenta como venta hasta que digas qué es.</p>'
        f'{tipo_btns()}</div>')
    nota = (f'<div style="padding: 12px 0;"><p style="display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: {MUTED};">{quien_pidio("Carlos")}'
            f'<span><b style="color: {INK};">Nota de Carlos</b> · ayer</span></p><p style="margin-top: 6px;">El jueves pasamos por Querétaro, lleva el Rosado y el Mosaico.</p>'
            f'<div style="display: flex; margin-top: 8px;">{btn("Enterado", "check", "sec", True)}</div></div>')
    cuerpo = (p_sec('Por contestar', p_count('4'), q + ped('SO-1193', '12 dic', 'Público en general', '$11,400') + ped('SO-1187', '9 dic', 'Público en general', '$17,200') + nota)
              + p_hint('Un pedido se contesta aquí mismo: elige qué es y, si hace falta, escribe a quién se le vendió. Dirección lo verifica después.')
              + p_sec('Contestadas', p_link('Ver las 3'), ''))
    return 'Buzón: preguntas, notas y pedidos por confirmar en una lista · propuesta', p_top(4) + band_ + cuerpo + p_foot('Inicio')


# ---------------- 1. Inicio de Dirección en la computadora: lo que pediste, en la misma página ----------------
PEDIDOS_EQ = [
    # (due, kind, title, initiative, for, asked by, seen, priority)
    ('Vencida 6 días', 'r', 'Proponer los vinos de cierre de inicio de año', 'Cierres de inicio de año', 'Carlos', 'Eric', ('Abierta el 10 dic', 'n'), 'Alta'),
    ('Vencida 2 días', 'r', 'Agendar la cata en Querétaro con 6 restaurantes', 'Querétaro 2027', 'José Luis', 'Eric', ('Abierta hoy', 'n'), 'Alta'),
    ('Hoy', 'a', 'Mandar la lista de 15 restaurantes de lujo de San Miguel', 'San Miguel de lujo', 'José Luis', 'Eric', ('Sin abrir', 'a'), 'Alta'),
    ('Vie 18', 'n', 'Agendar la cata en Monterrey con Vinpar', 'Monterrey con Vinpar', 'Carlos', 'Eric', ('Sin abrir', 'a'), 'Alta'),
    ('Vie 18', 'n', 'Llamar a las 2 cuentas cerca del 8%', 'Bonificación 8%', 'José Luis', 'Carlos', ('Abierta ayer', 'n'), 'Normal'),
    ('Sáb 19', 'n', 'Mandar el vino a los 3 clientes de las catas virtuales', 'Catas virtuales', 'Carlos', 'Eric', ('Abierta el 15 dic', 'n'), 'Normal'),
    ('Mar 22', 'n', 'Reporte de venta por cuenta de Ópalo', 'Distribuidores CDMX', 'Daniel', 'Carlos', ('Abierta el 14 dic', 'n'), 'Normal'),
]


def tabla_pedidos(P, sel=-1):
    al = ['left', 'left', 'left', 'left', 'left', 'left']
    rows = []
    for i, (due, k, t, ini, para, de, (vio, vk), pr) in enumerate(P):
        tt = f'<b style="font-weight: 650;">{t}</b><div style="font-size: 13.5px; color: {MUTED};">{ini}</div>'
        quien = f'<span style="display: inline-flex; align-items: center; gap: 6px;">{quien_pidio(de)}{de}</span>'
        rows.append(tr([chip(due, k), tt, nw(para), nw(quien), chip(vio, vk) if vk == 'a' else mut(nw(vio)), chip('Alta', 'acc') if pr == 'Alta' else mut(pr)], al, sel=i == sel))
    return table(['Para cuándo', 'Lo que pediste', 'Para', 'La pidió', 'La vio', 'Prioridad'], rows, al)


def n_d_inicio():
    st = [d_stat('Venta de diciembre', '$234,000', '69% de $340,000. Vamos $58,516 arriba del ritmo.', 69, 52),
          d_stat('Venta del año', '$3,000,900', '92% de $3,273,337. El ritmo pide 95%.', 92, 95),
          d_stat('Contactos esta semana', '42 <span style="font-size: 17px; color: #c9c4b7;">de 90</span>', 'Al miércoles el ritmo pide 54.', 47, 60),
          d_stat('CRM de la semana', '1 de 3 al día', 'José Luis: 2 sin fecha, 1 vencida. Daniel: 3 vencidas.', tone='a'),
          d_stat('Lo que pediste', '10 por hacer', '2 vencidas y 2 sin abrir. Hechas a tiempo en diciembre: 64%.', tone='r')]
    b = band('Miércoles 16 de diciembre', None, None, st, right=d_drop('Ver:', 'Todo el equipo', dark=True), kicker='Hola, Eric')
    pedidos = (f'<section>{sec_h(f"Lo que pediste <span class=\"num\" style=\"font-size: 15px; color: {MUTED}; font-weight: 600;\">10</span>", "")}'
               + d_controles([d_drop('Ordenar:', 'Para cuándo'), d_drop('Iniciativa:', 'Todas'), d_drop('Mostrar:', 'Por hacer')],
                             btn('Pedir algo', 'plus', 'pri', h=40))
               + hint('Lo vencido primero. A cada quien le llega arriba de su Inicio, con tu nombre; "La vio" dice si ya la abrió.')
               + tabla_pedidos(PEDIDOS_EQ)
               + f'<div style="display: flex; justify-content: space-between; align-items: center; padding-top: 6px;"><span style="font-size: 14px; color: {MUTED};">'
               f'José Luis 5 por hacer · Carlos 4 · Daniel 1</span>{lnk("Ver las 10")}</div></section>')
    urg = (f'<section style="margin-top: 28px; border: 1px solid {REDL}; background: {REDT}; border-radius: 14px; padding: 14px 18px 4px;">'
           f'<h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">Urgente {chip("4", "r")}</h2>'
           + ''.join(f'<div style="display: flex; gap: 14px; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid {REDL};">{chip(tg, k)}'
                     f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{s}</p></div>{lnk(a)}</div>'
                     for tg, k, t, s, a in [('CRM', 'r', 'José Luis va atrás: 14 contactos de 18, 2 sin fecha y 1 cuenta vencida', 'Si el lunes sigue así, su semana cuesta 5% de la comisión de diciembre.', 'Ver su semana'),
                                            ('CRM', 'r', 'Daniel va atrás: 9 contactos de 18 y 3 cuentas vencidas', 'Si el lunes sigue así, su semana cuesta 5%.', 'Ver su semana'),
                                            ('4 días', 'r', 'Lead sin dueño: Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro. Valor estimado: $38,000.', 'Asignar'),
                                            ('Eventos', 'a', '2 eventos por autorizar', 'Cata para el piso de Casa Olmo (José Luis) y Capacitación en Ópalo (Carlos).', 'Revisar')])
           + '</section>')
    cumple_rows = [('José Luis', 4, 6, '1 vencida', 'r'), ('Carlos', 2, 5, '1 vencida, 1 sin abrir', 'r'), ('Daniel', 1, 1, 'Al día', 'g')]
    cumple = card(h2('Quién cumple', f'<span style="font-size: 13.5px; color: {MUTED};">Hechas a tiempo en diciembre</span>')
                  + '<div style="display: flex; flex-direction: column; gap: 14px; margin-top: -4px;">'
                  + ''.join(f'<div><div style="display: flex; justify-content: space-between; gap: 8px;"><b>{p}</b><span class="num" style="font-weight: 650;">{a} de {t}</span></div>'
                            f'<div style="margin-top: 6px;">{bar(round(a / t * 100), None, ACC, RULE, 8)}</div><p style="font-size: 13.5px; color: {RED if k == "r" else GRN}; margin-top: 4px; font-weight: 600;">{n}</p></div>'
                            for p, a, t, n, k in cumple_rows) + '</div>'
                  + f'<p style="font-size: 13.5px; color: {MUTED};">Lo que pide Carlos cuenta igual. La revisión del lunes empieza por aquí.</p>')
    promo = card(h2('Promociones', lnk('Abrir')) + f'<p style="margin-top: -6px;"><b>Bonificación 8%</b> termina el 31 de diciembre: 5 cuentas ya la ganaron y 2 están cerca.</p>')
    al = ['left', 'left', 'left', 'left', 'right']
    eq = [tr([nm(p, z), c, v, chip(k, kk) if kk != 'n' else mut(k), num(t, False)], al) for p, z, c, v, k, kk, t in [
        ('José Luis', 'San Miguel, Bajío, Querétaro', '14 de 18 al ritmo', '$112,300 · 70%', '2 sin fecha, 1 vencida', 'r', '5 · 1 vencida'),
        ('Carlos', 'CDMX, Monterrey', '19 de 18 al ritmo', '$121,700 · 68%', 'Al día', 'g', '4 · 1 vencida'),
        ('Daniel', 'Embajador en CDMX', '9 de 18 al ritmo', 'Sin meta de venta', '3 vencidas', 'r', '1')]]
    equipo = (f'<section style="margin-top: 28px;">{sec_h("El equipo", lnk("Abrir la revisión del lunes"))}'
              + table(['Persona', 'Contactos', 'Venta del mes', 'CRM semanal', 'Lo que le pediste'], eq, al) + '</section>')
    body = split(pedidos + urg + equipo, cumple + '<div style="height: 16px;"></div>' + promo)
    return pg('Inicio de Dirección con lo que pediste · propuesta', 'Inicio', b, body, quien='Eric · Dirección')


# ---------------- 3. Plan: el Plan de 90 días hecho de iniciativas ----------------
INICIATIVAS = [
    # (name, state, state kind, description, owner, deadline, done, total, next, late)
    ('Monterrey con Vinpar', 'En riesgo', 'a', 'Activar a Vinpar en Monterrey: catas con 3 grupos de restaurantes y su primer pedido de reposición.', 'Carlos', '31 ene', 1, 4,
     'Agendar la cata con Vinpar · Carlos · vie 18', 'sin abrir'),
    ('Querétaro 2027', 'Atrasada', 'r', 'Abrir Querétaro: un distribuidor y 10 restaurantes comprando en el primer semestre.', 'José Luis', '30 jun', 2, 6,
     'Agendar la cata con 6 restaurantes · José Luis', 'Vencida 2 días'),
    ('Cierres de inicio de año', 'Atrasada', 'r', 'Vender lo que queda de añadas cortas a precio de cierre, del 5 al 31 de enero.', 'Carlos', '31 ene', 0, 2,
     'Proponer los vinos y el precio · Carlos', 'Vencida 6 días'),
    ('Catas virtuales', 'En tiempo', 'g', 'Tres catas por videollamada con clientes fuera de San Miguel; el vino les llega antes.', 'Carlos', '31 dic', 1, 3,
     'Mandar el vino a los 3 clientes · Carlos · sáb 19', ''),
    ('San Miguel de lujo', 'En tiempo', 'g', 'Entrar a los 15 restaurantes de lujo de San Miguel que todavía no nos sirven.', 'José Luis', '31 mar', 0, 3,
     'Mandar la lista de los 15 · José Luis · hoy', ''),
    ('Capacitaciones 2027', 'En tiempo', 'g', 'Dos capacitaciones fijas al mes por vendedor, en fechas que no se mueven, aunque no llegue nadie.', 'José Luis y Carlos', 'cada mes', 3, 6,
     'Proponer 2 fechas de enero · José Luis · lun 21', ''),
]


def ini_row(n, sel=False):
    nom, est, k, d, quien, lim, h, t, sig, tarde = n
    bg = f'background: {ACCT}; border-color: #e3c4cb;' if sel else f'background: transparent; border-color: {RULE};'
    pct = round(h / t * 100)
    return (f'<button type="button" style="width: 100%; text-align: left; border: 1px solid; {bg} border-radius: 12px; padding: 14px 16px; color: {INK}; display: flex; flex-direction: column; gap: 8px;">'
            f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><span style="font-weight: 700; font-size: 16.5px;">{nom}</span>{chip(est, k)}</span>'
            f'<span style="font-size: 14.5px; color: {MUTED}; line-height: 1.4;">{d}</span>'
            f'<span style="display: grid; grid-template-columns: 1fr 150px; gap: 16px; align-items: center;">'
            f'<span style="font-size: 14px;"><span style="color: {MUTED};">Siguiente:</span> {sig}'
            + (f' <span style="color: {AMB if tarde == "sin abrir" else RED}; font-weight: 650;">· {tarde}</span>' if tarde else '') + '</span>'
            f'<span><span class="num" style="display: block; font-size: 13px; color: {MUTED}; text-align: right; margin-bottom: 4px;">{h} de {t} tareas</span>{bar(pct, None, ACC, RULE, 6)}</span></span>'
            f'<span style="font-size: 13.5px; color: {MUTED};">{quien} · fecha límite {lim}</span></button>')


def n_d_plan():
    st = [d_stat('Iniciativas', '6', '2 atrasadas y 1 en riesgo. Todas las ve el equipo.', tone=None),
          d_stat('Tareas de las iniciativas', '7 de 24', 'Hechas. A esta altura el plan pide 10.', 29, 42),
          d_stat('Tareas vencidas', '2', 'La más vieja: los vinos de cierre, 6 días.', tone='r'),
          d_stat('Lo que sigue', 'Vie 18', 'Cata en Monterrey con Vinpar · Carlos. Todavía no la abre.')]
    b = band('Plan de 90 días', ['Plan de 90 días', 'Promociones', 'Eventos', 'Revisión del lunes'], 'Plan de 90 días', st,
             right=btn('Nueva iniciativa', 'plus', 'pri'), kicker='16 de noviembre al 15 de febrero')
    left = (d_controles([d_drop('Persona:', 'Todos'), d_drop('Ordenar:', 'Lo atrasado primero')])
            + hint('Cada iniciativa es lo que Dirección quiere lograr, con su porqué. Sus tareas le llegan a cada quien arriba de su Inicio.')
            + '<div style="display: flex; flex-direction: column; gap: 10px; margin-top: 6px;">' + ''.join(ini_row(n, i == 0) for i, n in enumerate(INICIATIVAS)) + '</div>'
            + f'<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid {RULE}; margin-top: 8px;">'
            f'<span style="font-weight: 650;">Hechas <span class="num" style="color: {MUTED}; font-weight: 500;">2</span></span>{lnk("Ver")}</div>')
    tarea = lambda hecha, t, quien, cuando, extra='', line=True: (
        f'<div style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
        f'<span style="width: 22px; height: 22px; border-radius: 50%; flex: none; margin-top: 1px; display: grid; place-items: center; '
        f'{"background: " + GRN + "; color: #fff;" if hecha else "border: 2px solid #8d877b;"}">{ic("check", 14, "#fff", 2.4) if hecha else ""}</span>'
        f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 650; {"color: " + MUTED + "; text-decoration: line-through;" if hecha else ""}">{t}</p>'
        f'<p style="font-size: 13.5px; color: {MUTED};">{quien} · {cuando}</p>{extra}</div></div>')
    detalle = card(
        f'<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Iniciativa · la lleva Carlos</p>'
        f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 28px; line-height: 1.12; margin-top: 2px;">Monterrey con Vinpar</h2></div>{icon_btn("x", "Cerrar", color=INK)}</div>'
        f'<div style="margin-top: -6px;">{chip("En riesgo: la siguiente tarea no se ha abierto", "a")}</div>'
        f'<div><p style="font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; letter-spacing: .04em;">Por qué</p>'
        f'<p style="margin-top: 4px;">Vinpar es nuestro distribuidor en Monterrey y casi no mueve vino. Con catas a grupos de restaurantes le damos razones para pedir, '
        f'y vemos si vale la pena seguir con ellos.</p></div>'
        + '<div>' + lrow('Cómo se mide', '3 catas y un pedido de $60,000') + lrow('Fecha límite', '31 de enero') + lrow('Quién la ve', 'Todo el equipo') + '</div>'
        + f'<div><p style="font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; letter-spacing: .04em;">Tareas · 1 de 4</p>'
        + tarea(True, 'Mandar muestras a Vinpar', 'Carlos', 'hecha el 4 dic')
        + tarea(False, 'Agendar la cata con Vinpar', 'Carlos', 'vie 18', f'<p style="display: flex; gap: 6px; margin-top: 6px;">{chip("Alta", "acc")}{chip("Sin abrir", "a")}</p>')
        + tarea(False, 'Lista de 3 grupos de restaurantes para la cata', 'Carlos', 'jue 8 ene')
        + tarea(False, 'Reporte de la cata: qué pidió cada grupo', 'Carlos', 'vie 22 ene', line=False) + '</div>'
        + f'<div style="display: flex; flex-direction: column; gap: 8px;">{btn("Pedir algo para esta iniciativa", "plus", "pri", True)}'
        f'<div style="display: flex; gap: 8px;">{btn("Editar", None, "sec", True)}{btn("Ocultar al equipo", None, "sec", True)}</div></div>')
    return pg('Plan de 90 días hecho de iniciativas · propuesta', 'Plan', b, split(left, detalle))


def n_p_plan():
    band_ = p_band(p_title('Plan'), p_tabs(['Plan de 90 días', 'Promociones', 'Eventos'], 'Plan de 90 días'),
                   p_stats(p_stat('Tus iniciativas', '3', 'Querétaro 2027, San Miguel de lujo y Capacitaciones 2027.', first=True)
                           + p_stat('Tus tareas de las iniciativas', '3 por hacer', '1 vencida: la cata en Querétaro.', tone='r'), flush=False), pb=8)
    tarj = lambda n: (f'<div style="border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;">'
                      f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><b style="font-size: 16.5px;">{n[0]}</b>{chip(n[1], n[2])}</div>'
                      f'<p style="font-size: 14.5px; color: {MUTED};">{n[3]}</p>'
                      f'<p style="font-size: 14px;"><span style="color: {MUTED};">Tu siguiente:</span> {n[8].split(" · ")[0]}'
                      + (f' <b style="color: {RED};">· {n[9]}</b>' if n[9] else '') + '</p>'
                      f'<div style="display: flex; align-items: center; gap: 10px;"><span style="flex: 1;">{bar(round(n[6] / n[7] * 100), None, ACC, RULE, 6)}</span>'
                      f'<span class="num" style="font-size: 13px; color: {MUTED};">{n[6]} de {n[7]}</span></div>'
                      f'<p style="font-size: 13.5px; color: {MUTED};">La lleva {n[4]} · fecha límite {n[5]}</p></div>')
    body = (f'<section style="padding: 16px 16px 0; display: flex; flex-direction: column; gap: 10px;">'
            + ''.join(tarj(n) for n in [INICIATIVAS[1], INICIATIVAS[4], INICIATIVAS[5]])
            + f'<p style="font-size: 13.5px; color: {MUTED};">Tus tareas de cada iniciativa están arriba de tu Inicio. Aquí ves para qué son.</p></section>'
            + p_sec('Del resto del equipo', p_count('3'), p_row('Monterrey con Vinpar', 'Carlos · 1 de 4') + p_row('Catas virtuales', 'Carlos · 1 de 3')
                    + p_row('Cierres de inicio de año', 'Carlos · 0 de 2', line=False)))
    return 'Plan de 90 días de José Luis · propuesta', p_top(1) + band_ + body + p_foot('Inicio')


# ---------------- 3. Plan: Promociones, en su propia pestaña ----------------
CUENTAS_8 = [('Hotel Piedra Viva', 'José Luis', '+41%', 'La ganó', 'g'), ('Casa Olmo', 'Carlos', '+38%', 'La ganó', 'g'), ('Terraza Olivo', 'Carlos', '+33%', 'La ganó', 'g'),
             ('Fonda Ámbar', 'José Luis', '+26%', 'Le faltan $4,200', 'a'), ('Taberna El Sauce', 'José Luis', '+22%', 'Le faltan $9,800', 'a'),
             ('Grupo Pinar Polanco', 'Carlos', '+8%', 'Le faltan $31,500', 'n')]


def segbar(parts):
    # One bar in parts that add up: each part keeps the colour of its state, and its count is said beside it.
    tot = sum(v for _, v, _ in parts)
    col = {'g': GRN, 'a': '#a87410', 'n': '#8d877b'}      # marks of at least 3:1 on the card
    return ('<div style="display: flex; height: 12px; border-radius: 6px; overflow: hidden; gap: 2px;">'
            + ''.join(f'<span style="width: {v / tot * 100}%; background: {col[k]};"></span>' for _, v, k in parts) + '</div>'
            '<div style="display: flex; gap: 18px; margin-top: 8px; font-size: 14px; flex-wrap: wrap;">'
            + ''.join(f'<span style="display: inline-flex; align-items: center; gap: 6px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {col[k]};"></span>'
                      f'{t} <b class="num">{v}</b></span>' for t, v, k in parts) + '</div>')


def n_d_promos():
    st = [d_stat('Vigente', 'Bonificación 8%', 'Hasta el 31 de diciembre.'),
          d_stat('Ya la ganaron', '5 cuentas', 'Crecieron 30% o más contra 2025.', tone='g'),
          d_stat('Cerca', '2 cuentas', 'Les faltan $14,000 entre las dos.', tone='a'),
          d_stat('La siguiente', 'Cierres de inicio de año', 'Empieza el 5 de enero. Carlos entrega la lista el 19.')]
    b = band('Promociones', ['Plan de 90 días', 'Promociones', 'Eventos', 'Revisión del lunes'], 'Promociones', st, right=btn('Agregar promoción', 'plus', 'band'))
    al = ['left', 'left', 'right', 'left']
    filas = [tr([f'<b style="font-weight: 650;">{c}</b>', p, num(g, False), chip(e, k) if k != 'n' else mut(e)], al) for c, p, g, e, k in CUENTAS_8]
    bono = pcard(
        f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><h2 style="font-family: {SERIF}; font-weight: 500; font-size: 30px;">Bonificación 8%</h2>{chip("Vigente", "g")}</div>'
        f'<p style="font-size: 19px; line-height: 1.4; font-weight: 600;">8% de bonificación en producto a distribuidores y cuentas especiales que crezcan 30% o más contra 2025.</p>'
        f'<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;">'
        + ''.join(f'<div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{k}</p><p style="font-weight: 650;">{v}</p></div>'
                  for k, v in [('Quién califica', 'Distribuidores y cuentas especiales'), ('Vigencia', '1 de julio al 31 de diciembre'), ('La autorizó', 'Eric, el 30 de junio')]) + '</div>'
        + f'<div>{segbar([("Ya la ganaron", 5, "g"), ("Cerca", 2, "a"), ("Les falta más", 4, "n")])}</div>'
        + table(['Cuenta', 'La lleva', 'Contra 2025', 'Cómo va'], filas, al) + f'<div style="display: flex; justify-content: flex-end; margin-top: -4px;">{lnk("Ver las 11")}</div>'
        + f'<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn("Mandar las condiciones", "wa", "sec")}{btn("Ver el documento", "doc", "sec")}{btn("Pedir llamadas a las cercanas", "plus", "sec")}</div>')
    cierres = pcard(
        f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><h2 style="font-size: 20px; font-weight: 700;">Cierres de inicio de año</h2>{chip("En preparación", "a")}</div>'
        f'<p style="font-size: 16px;">Precio de cierre en 6 vinos de añadas cortas, del 5 al 31 de enero.</p>'
        f'<p style="font-size: 14px; color: {MUTED};">Solo la ven los administradores hasta que la muestres. Falta la lista de vinos y precios: la tarea de Carlos está vencida 6 días.</p>'
        f'<div style="display: flex; gap: 8px;">{btn("Mostrar al equipo", None, "sec")}{btn("Ver la tarea de Carlos", None, "sec")}</div>')
    pasadas = card(h2('Terminadas') + lrow('Cajas navideñas 2025', '31 dic 2025') + lrow('Rosado de verano', '31 ago 2026')
                   + f'<p style="font-size: 13.5px; color: {MUTED};">Una promoción terminada se queda aquí con su resultado.</p>')
    return pg('Plan, Promociones en su pestaña · propuesta', 'Plan', b, split(bono + '<div style="height: 16px;"></div>' + cierres, pasadas))


def n_p_promos():
    band_ = p_band(p_title('Plan'), p_tabs(['Plan de 90 días', 'Promociones', 'Eventos'], 'Promociones'), pb=0)
    cerca = lambda c, f, line=True: (f'<div style="display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
                                     f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">{c}</p><p style="font-size: 14px; color: {AMB}; font-weight: 600;">{f}</p></div>'
                                     f'{wa_btn("Mandarle la promoción a " + c)}</div>')
    body = (f'<section style="margin: 16px 16px 0; border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 14px;">'
            f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px;">Bonificación 8%</h2>{chip("Vigente", "g")}</div>'
            f'<p style="font-size: 17px; font-weight: 600; line-height: 1.4; margin-top: 6px;">8% de bonificación en producto si la cuenta crece 30% o más contra 2025.</p>'
            f'<p style="font-size: 14px; color: {MUTED}; margin-top: 6px;">Distribuidores y cuentas especiales · hasta el 31 de diciembre.</p>'
            f'<div style="margin-top: 12px;">{segbar([("Tuyas que la ganaron", 1, "g"), ("Cerca", 2, "a"), ("Lejos", 1, "n")])}</div>'
            f'<h3 style="font-size: 15px; font-weight: 700; margin-top: 14px;">Tus cuentas cerca de ganarla</h3>'
            + cerca('Fonda Ámbar', 'Le faltan $4,200 de compra') + cerca('Taberna El Sauce', 'Le faltan $9,800 de compra', False)
            + f'<div style="display: flex; margin-top: 10px;">{btn("Mandar las condiciones", "wa", "sec", True)}</div></section>'
            + f'<section style="margin: 12px 16px 0; border: 1px solid {RULE}; border-radius: 12px; padding: 12px 14px;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;">'
            f'<b>Cierres de inicio de año</b>{chip("Desde el 5 ene", "n")}</div><p style="font-size: 14px; color: {MUTED}; margin-top: 4px;">Precio de cierre en 6 vinos de añadas cortas. '
            f'La lista sale el 19 de diciembre.</p></section>')
    return 'Promociones en el teléfono de José Luis · propuesta', p_top(1) + band_ + body + p_foot('Inicio')


# ---------------- 4. Prospectos: el embudo ----------------
def ecard(nom, tipo, lugar, valor, quien, paso, pk='n'):
    return (f'<button type="button" style="width: 100%; text-align: left; border: 1px solid {RULE}; background: {GROUND}; border-radius: 10px; padding: 10px 11px; '
            f'color: {INK}; display: flex; flex-direction: column; gap: 5px;">'
            f'<span style="display: flex; justify-content: space-between; gap: 6px; align-items: baseline;"><b style="font-size: 14.5px; line-height: 1.25;">{nom}</b>'
            f'<span class="num" style="font-weight: 650; font-size: 14px; white-space: nowrap;">{valor}</span></span>'
            f'<span style="font-size: 13px; color: {MUTED};">{tipo} · {lugar}</span>'
            f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">{chip(paso, pk, True)}'
            f'<span title="{quien}" style="width: 24px; height: 24px; border-radius: 50%; border: 1px {"dashed" if quien == "Sin dueño" else "solid"} {FIELD}; font-size: 11.5px; font-weight: 700; display: grid; place-items: center; flex: none;">'
            f'{"" if quien == "Sin dueño" else "".join(w[0] for w in quien.split()[:2])}</span></span></button>')


ETAPAS = [
    ('Leads sin avance', '6', '$83,400', '$8,340', [('Grupo Montaña', 'Lead · chat', 'San Pedro', '$38,000', 'Sin dueño', 'Sin dueño · 4 días', 'r'),
                                                     ('Andrea Solís', 'Lead · correo', 'San Miguel', '$17,500', 'José Luis', 'Contactar hoy', 'a')]),
    ('Primer contacto', '11', '$380,000', '$57,000', [('Hacienda El Mirador', 'Hotel', 'San Miguel', '$43,100', 'José Luis', 'Vie 18 · muestras', 'n'),
                                                      ('Vinoteca Norte', 'Tienda', 'Monterrey', '$37,600', 'Carlos', 'Sin siguiente paso', 'r'),
                                                      ('Bistró Corredor', 'Restaurante', 'San Miguel', '$43,100', 'José Luis', 'Lun 21 · llamada', 'n')]),
    ('En proceso', '29', '$2,467,000', '$863,450', [('Vinpar', 'Distribuidor', 'Monterrey', '$341,200', 'Carlos', 'Cata vie 18', 'n'),
                                                    ('Bajío Norte', 'Distribuidor', 'Querétaro', '$341,200', 'José Luis', 'Sin siguiente paso', 'r'),
                                                    ('Grupo Pinar Polanco', 'Restaurantes', 'CDMX', '$124,000', 'Carlos', 'Propuesta lun 21', 'n')]),
    ('Catalogados sin pedido', '5', '$213,000', '$74,550', [('Ópalo Roma', 'Restaurante', 'CDMX', '$43,100', 'Daniel', 'Jue 7 ene', 'n'),
                                                             ('La Barra de Ana', 'Restaurante', 'San Miguel', '$38,200', 'José Luis', 'Sin siguiente paso', 'r')]),
    ('Primer pedido', '2 en dic', '$21,400', 'ganado', [('Casa Olmo', 'Restaurante', 'CDMX', '$12,600', 'Carlos', 'Pidió el 10 dic', 'g'),
                                                         ('Rosa de Sal', 'Restaurante', 'San Miguel', '$8,800', 'José Luis', 'Pidió el 15 dic', 'g')]),
]


def n_d_embudo():
    st = [d_stat('Clientes nuevos en el embudo', '$3,143,400', '51 lugares, al año si todos compran.'),
          d_stat('Lo probable', '$1,003,340', 'Por lo que ha cerrado antes cada etapa.'),
          d_stat('Resurtidos en 4 semanas', '$159,400', '31 clientes de hoy. 6 ya se pasaron de su fecha.'),
          d_stat('Ganados en diciembre', '2', 'Primer pedido por $21,400.', tone='g'),
          d_stat('Sin siguiente paso', '14', 'Lugares del embudo sin fecha de próximo contacto.', tone='r')]
    b = band('Prospectos', ['Embudo', 'Leads entrantes', 'Zonas y prospectos', 'Distribuidores'], 'Embudo', st, right=btn('Nuevo lead', 'plus', 'pri'))
    cols = ''.join(
        f'<div style="min-width: 0; display: flex; flex-direction: column; gap: 8px; background: {CARD}; border: 1px solid {RULE}; border-radius: 12px; padding: 10px;">'
        f'<button type="button" style="border: 0; background: transparent; text-align: left; color: {INK}; padding: 2px 2px 6px; border-bottom: 1px solid {RULE};">'
        f'<span style="display: flex; justify-content: space-between; gap: 6px;"><b style="font-size: 14.5px;">{n}</b><span class="num" style="font-size: 13.5px; color: {MUTED}; font-weight: 650;">{c}</span></span>'
        f'<span class="num" style="display: block; font-size: 20px; font-weight: 700; margin-top: 2px;">{v}</span>'
        f'<span style="display: block; font-size: 12.5px; color: {MUTED};">{"Probable " + p if p != "ganado" else "Su primer pedido, este mes"}</span></button>'
        + ''.join(ecard(*x) for x in L)
        + (f'<a href="#" style="font-size: 14px; font-weight: 650; padding: 4px 2px;">Ver los {c}</a>' if c.isdigit() and int(c) > len(L) else '')
        + '</div>' for n, c, v, p, L in ETAPAS)
    tablero = (f'<section>{sec_h("Clientes nuevos", f"<span style=\"font-size: 13.5px; color: {MUTED};\">Lo que valen al año; lo estima Spark por tipo de cuenta y quien la lleva lo ajusta</span>")}'
               + d_controles([d_drop('Tipo:', 'Todos'), d_drop('Persona:', 'Todo el equipo'), d_drop('Ordenar:', 'Valor')])
               + f'<div style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; align-items: start;">{cols}</div></section>')
    al = ['left', 'left', 'right', 'left', 'left', 'right', 'left']
    res = [('Vinoteca Salto', 'Mediano', 'cada 30 días', '8 nov', 'Ya le tocaba · 8 días', '$12,400', 'José Luis', 'r'),
           ('Café Arriero', 'Chico', 'cada 45 días', '20 oct', 'Ya le tocaba · 12 días', '$7,300', 'José Luis', 'r'),
           ('Grupo Pinar Polanco', 'Grande', 'cada 21 días', '2 dic', 'Mié 23', '$24,100', 'Carlos', 'a'),
           ('Taberna El Sauce', 'Mediano', 'cada 35 días', '17 nov', 'Lun 21', '$10,000', 'José Luis', 'a'),
           ('Terraza Olivo', 'Mediano', 'cada 14 días', '9 dic', 'Mié 23', '$20,000', 'Carlos', 'n')]
    filas = [tr([f'<b style="font-weight: 650;">{c}</b>', t, mut(nw(cada)), mut(nw(u)), chip(toca, k) if k != 'n' else mut(toca), num(v), q], al) for c, t, cada, u, toca, v, q, k in res]
    actuales = (f'<section style="margin-top: 28px;">{sec_h("Clientes de hoy: lo que viene", lnk("Ver los 31"))}'
                + f'<div style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 12px;">'
                + ''.join(f'<button type="button" style="border: 1px solid {RULE}; background: {CARD}; border-radius: 10px; padding: 8px 14px; text-align: left; color: {INK}; min-width: 190px;">'
                          f'<span style="display: block; font-size: 13px; color: {MUTED}; font-weight: 650;">{t}</span><span class="num" style="font-size: 18px; font-weight: 700;">{v}</span>'
                          f'<span style="display: block; font-size: 13px; color: {MUTED};">{s}</span></button>'
                          for t, v, s in [('Grandes, más de $200,000 al año', '$86,000', '4 clientes en 4 semanas'), ('Medianos, $50,000 a $200,000', '$52,300', '12 clientes'),
                                          ('Chicos, menos de $50,000', '$21,100', '15 clientes')]) + '</div>'
                + table(['Cliente', 'Tamaño', 'Pide', 'Último pedido', 'Le toca', 'Pedido esperado', 'Lo lleva'], filas, al) + '</section>')
    return pg('Prospectos: el embudo · propuesta', 'Prospectos', b, tablero + actuales)


def n_p_embudo():
    band_ = p_band(p_title('Prospectos'), p_tabs(['Embudo', 'Leads', 'Zonas'], 'Embudo'),
                   p_stats(p_stat('Tus nuevos en el embudo', '$1,131,200', '16 lugares, al año si todos compran. Probable: $359,065.', first=True)
                           + p_stat('Tus resurtidos en 4 semanas', '$71,300', '12 clientes. 2 ya se pasaron de su fecha.')
                           + p_stat('Sin siguiente paso', '3', 'Bajío Norte, La Barra de Ana y 1 más.', tone='r'), flush=False), pb=8)
    etapa = lambda n, c, v, filas: p_sec(n, p_count(f'{c} · {v}'), filas)
    row = lambda nom, sub, val, ch, k, line=True: p_row(nom, sub, f'<span class="num" style="font-weight: 650; margin-right: 4px;">{val}</span>', line,
                                                        f'<span style="margin-top: 6px;">{chip(ch, k)}</span>')
    body = (f'<div style="padding: 14px 16px 0;">{p_orden("por valor, todos los tipos")}</div>'
            + etapa('Leads sin avance', '1', '$17,500', row('Andrea Solís', 'Lead por correo · San Miguel', '$17,500', 'Contactar hoy', 'a', False))
            + etapa('Primer contacto', '4', '$162,400', row('Hacienda El Mirador', 'Hotel · San Miguel', '$43,100', 'Vie 18 · muestras', 'n')
                    + row('Bistró Corredor', 'Restaurante · San Miguel', '$43,100', 'Lun 21 · llamada', 'n', False) + p_link('Ver los 4'))
            + etapa('En proceso', '9', '$870,000', row('Bajío Norte', 'Distribuidor · Querétaro', '$341,200', 'Sin siguiente paso', 'r')
                    + row('Hotel Faro Azul', 'Hotel · San Miguel', '$43,100', 'Cata jue 7 ene', 'n', False) + p_link('Ver los 9'))
            + etapa('Catalogados sin pedido', '2', '$81,300', row('La Barra de Ana', 'Restaurante · San Miguel', '$38,200', 'Sin siguiente paso', 'r', False))
            + p_sec('Tus clientes: lo que viene', p_count('12 · $71,300'),
                    row('Vinoteca Salto', 'Mediano · pide cada 30 días', '$12,400', 'Ya le tocaba · 8 días', 'r')
                    + row('Taberna El Sauce', 'Mediano · pide cada 35 días', '$10,000', 'Lun 21', 'a', False) + p_link('Ver los 12')))
    return 'Prospectos: tu embudo en el teléfono · propuesta', p_top(1) + band_ + body + p_foot('Prospectos')


# ---------------- 5. Recursos ----------------
VINOS = [
    # (slug, name, kind, price, awards)
    ('espumoso-rose', '1524 Espumoso Rosé Brut', 'Espumoso · método tradicional', '$565', ['95 pts', 'Plata LA 2025']),
    ('petnat', 'Espontáneo Pet Nat', 'Espumoso · método ancestral', '$728', ['Oro LA 2025']),
    ('chenin', 'Chenin Blanc', 'Blanco', '$623', ['Plata LA 2026']),
    ('sauvignon', 'Sauvignon Blanc', 'Blanco', '$623', ['Plata Bruselas 2025']),
    ('semillon-sb', 'Sauvignon Blanc – Semillón', 'Blanco de mezcla', '$517', []),
    ('mosaico-blanco', '1524 Mosaico Blanco', 'Blanco de mezcla', '$527', []),
    ('rose-1524', '1524 Rosé', 'Rosado', '$527', []),
    ('anaranjado', 'Espontáneo Anaranjado', 'Vino naranja', '$1,045', ['Oro Bacchus 2026']),
    ('mosaico-tinto', '1524 Mosaico Tinto', 'Tinto de mezcla', '$527', ['Oro Bruselas México 2026']),
    ('tempranillo-1524', '1524 Tempranillo', 'Tinto', '$527', []),
    ('roble', 'Blend Roble', 'Tinto de mezcla · roble', '$590', []),
    ('seleccion', 'Selección Especial', 'Tinto de mezcla', '$792', ['92 pts']),
    ('grenache', 'Grenache Gran Reserva', 'Gran Reserva', '$939', ['Gran Oro Bruselas 2024']),
    ('tempranillo-gr', 'Tempranillo Gran Reserva', 'Gran Reserva', '$697', ['Oro Bacchus 2026', '95 pts']),
    ('cab-sauvignon', 'Cabernet Sauvignon Gran Reserva', 'Gran Reserva', '$792', ['93 pts']),
    ('cab-franc', 'Cabernet Franc Gran Reserva', 'Gran Reserva', '$939', ['Plata Bruselas México 2026']),
    ('aglianico', 'Aglianico Gran Reserva', 'Gran Reserva · el insignia', '$1,150', ['97 pts', 'Plata Bruselas 2026']),
    ('montepulciano', '1524 Montepulciano', 'Generoso', '$988', []),
    ('vin-dorange', "1524 Vin d'Orange Amères", 'Aperitivo', '$988', []),
]
FAMILIAS = [('Espumosos', ['espumoso-rose', 'petnat']), ('Blancos', ['chenin', 'sauvignon', 'semillon-sb', 'mosaico-blanco']),
            ('Rosado y naranja', ['rose-1524', 'anaranjado']), ('Tintos', ['mosaico-tinto', 'tempranillo-1524', 'roble', 'seleccion']),
            ('Gran Reserva', ['grenache', 'tempranillo-gr', 'cab-sauvignon', 'cab-franc', 'aglianico']), ('Generosos y aperitivo', ['montepulciano', 'vin-dorange'])]
V = {v[0]: v for v in VINOS}

KIT = [
    # (icon, title, what for, languages, state)
    ('doc', 'Presentación para sommeliers 2026', 'La que se manda primero a un restaurante.', 'ES', ''),
    ('glass', 'Fichas técnicas 2025', 'Los 19 vinos: uva, crianza, maridaje.', 'ES · EN', ''),
    ('list', 'Lista de precios 2027', 'Precio a restaurante, distribuidor y público.', '', 'falta'),
    ('award', 'Premios y puntos', 'Cada medalla y calificación, la más nueva primero.', 'ES · EN', ''),
    ('doc', 'Kit de prensa', 'Historia, datos, vinos, premios y contacto.', 'ES · EN', ''),
    ('cal', 'Reservar visita y cata', 'La visita guiada con 4 vinos, en OpenTable.', '', ''),
    ('users', 'Club de vino', 'Los cuatro Círculos y cómo inscribirse.', '', ''),
    ('spark', 'Tu tarjeta digital', 'hola.dosbuhos.com/joseluis: tu contacto y todo lo de la bodega.', 'ES · EN', ''),
]


def kit_tile(i, t, s, lang, est):
    falta = est == 'falta'
    bg, bd = (AMBT, AMBL) if falta else (CARD, RULE)
    pie = (f'<p style="font-size: 13.5px; color: {AMB}; font-weight: 650;">Falta. Compromiso de Carlos: era para el 15 de diciembre.</p>' if falta else
           f'<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">{btn("Mandar", "wa", "sec", h=40)}{btn("Copiar liga", "link", "sec", h=40)}</div>')
    return (f'<div style="border: 1px solid {bd}; background: {bg}; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; min-width: 0;">'
            f'<div style="display: flex; justify-content: space-between; align-items: flex-start;"><span style="width: 40px; height: 40px; border-radius: 10px; background: {"#fff7e6" if falta else GROUND}; border: 1px solid {bd}; display: grid; place-items: center; color: {AMB if falta else ACC};">{ic(i, 20)}</span>'
            + (chip(lang, 'n', True) if lang else '') + '</div>'
            f'<div style="flex: 1;"><p style="font-weight: 700; font-size: 15.5px; line-height: 1.3;">{t}</p><p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">{s}</p></div>{pie}</div>')


def rec_band(activa):
    st = [d_stat('Vinos', '19', 'Cada uno con ficha, foto de la etiqueta y premios.'),
          d_stat('Premios y puntos', '52', 'Desde 2021. El último: Oro en Bacchus 2026.'),
          d_stat('Lista de precios 2027', 'Falta', 'Compromiso de Carlos: era para el 15 de diciembre.', tone='a'),
          d_stat('Promoción vigente', 'Bonificación 8%', 'Hasta el 31 de diciembre.')]
    buscar = (f'<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; width: 340px; max-width: 100%; border-radius: 10px; background: #5a5852; padding: 0 12px; color: {BANDTXT};">'
              f'{ic("search", 18)}<span style="color: #d8d2c4;">Buscar un vino, un premio o un material</span></label>')
    return band('Recursos', ['Para mandar', 'Vinos', 'Prensa y fotos', 'Dónde comprar'], activa, st,
                right=f'<div style="display: flex; gap: 8px; flex-wrap: wrap;">{buscar}{btn("Agregar material", "plus", "band")}</div>')


def n_d_recursos():
    kit = (f'<section>{sec_h("Lo que más se manda", f"<span style=\"font-size: 13.5px; color: {MUTED};\">Lo mismo que trae la tarjeta QR, en el orden en que se pide</span>")}'
           f'<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px;">{"".join(kit_tile(*k) for k in KIT)}</div></section>')
    bodega = (f'<section style="margin-top: 28px;">{sec_h("La bodega: para invitar")}'
              f'<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px;">'
              + ''.join(f'<div style="border: 1px solid {RULE}; border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; align-items: center; min-width: 0;">'
                        f'<span style="color: {ACC};">{ic(i, 22)}</span><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 13.5px; color: {MUTED};">{s}</p></div>{wa_btn()}</div>'
                        for i, t, s in [('glass', 'Visita y degustación', 'Mié a dom · OpenTable'), ('home', 'Restaurante', 'Comida en el jardín · OpenTable'),
                                        ('users', 'Eventos y bodas', 'WhatsApp de Melanie'), ('store', 'Tienda en línea', 'dosbuhos.com/todos-los-vinos')]) + '</div></section>')
    favoritos = ''.join(f'<button type="button" style="border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 10px; display: flex; gap: 12px; align-items: center; text-align: left; color: {INK}; min-width: 0;">'
                        f'<img src="{foto(s)}" alt="" style="width: 54px; height: 76px; object-fit: cover; border-radius: 6px; flex: none;">'
                        f'<span style="min-width: 0;"><b style="display: block; font-size: 14.5px; line-height: 1.25;">{V[s][1]}</b><span style="font-size: 13px; color: {MUTED};">{V[s][3]} · {V[s][4][0] if V[s][4] else V[s][2]}</span></span></button>'
                        for s in ['aglianico', 'tempranillo-gr', 'mosaico-tinto', 'anaranjado'])
    vinos = (f'<section style="margin-top: 28px;">{sec_h("Los vinos que más se piden", lnk("Ver los 19"))}'
             f'<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px;">{favoritos}</div></section>')
    equipo = (f'<section style="margin-top: 28px;">{sec_h("Para el equipo")}'
              + ''.join(f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid {RULE};">'
                        f'<div><p style="font-weight: 650;">{t}</p><p style="font-size: 14px; color: {MUTED};">{s}</p></div>{ic("right", 18, CHEV)}</div>'
                        for t, s in [('Reglas del equipo', 'CRM semanal, comisión y KPIs: cómo se mide el trabajo.'), ('Capacitación', 'somma.academy: vino y servicio.'),
                                     ('Marca: logos y fotos para prensa', 'Los archivos para un menú, una carta o una nota.')]) + '</section>')
    return pg('Recursos: lo que más se manda · propuesta', 'Recursos', rec_band('Para mandar'), kit + vinos + bodega + equipo)


def vcard(s, sel=False):
    v = V[s]
    aw = ''.join(chip(a, 'a' if 'Oro' in a else 'n', True) for a in v[4][:2])
    return (f'<button type="button" style="border: 1px solid {"#e3c4cb" if sel else RULE}; background: {ACCT if sel else CARD}; border-radius: 12px; padding: 10px; display: flex; gap: 12px; '
            f'text-align: left; color: {INK}; min-width: 0; align-items: flex-start;">'
            f'<img src="{foto(s)}" alt="" style="width: 64px; height: 92px; object-fit: cover; border-radius: 6px; flex: none;">'
            f'<span style="min-width: 0; display: flex; flex-direction: column; gap: 4px;"><b style="font-size: 15px; line-height: 1.25;">{v[1]}</b>'
            f'<span style="font-size: 13.5px; color: {MUTED};">{v[2]} · <span class="num">{v[3]}</span></span>'
            f'<span style="display: flex; flex-wrap: wrap; gap: 4px;">{aw}</span></span></button>')


def n_d_vinos():
    grid = ''.join(f'<section style="margin-bottom: 22px;">{sec_h(f, f"<span class=\"num\" style=\"font-size: 13.5px; color: {MUTED};\">{len(L)}</span>")}'
                   f'<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px;">{"".join(vcard(s, s == "aglianico") for s in L)}</div></section>'
                   for f, L in FAMILIAS)
    d = card(f'<div style="display: flex; gap: 16px; align-items: flex-start;"><img src="{foto("aglianico")}" alt="Etiqueta del Aglianico Gran Reserva" style="width: 120px; height: 172px; object-fit: cover; border-radius: 8px; flex: none;">'
             f'<div style="flex: 1; min-width: 0;"><div style="display: flex; justify-content: space-between; gap: 6px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Tinto · el insignia</p>{icon_btn("x", "Cerrar", color=INK)}</div>'
             f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 28px; line-height: 1.1;">Aglianico Gran Reserva</h2>'
             f'<p style="font-size: 14px; color: {MUTED}; margin-top: 4px;">100% Aglianico · dos barricas al año</p><p class="num" style="font-size: 20px; font-weight: 700; margin-top: 6px;">$1,150</p></div></div>'
             f'<p style="line-height: 1.5;">Suelo volcánico, uva volcánica. Fruta negra, cardamomo, clavo, una acidez que no se rinde. Dos barricas al año y casi todas comprometidas.</p>'
             f'<div style="display: flex; flex-wrap: wrap; gap: 6px;">{chip("97 pts · Catadores", "a")}{chip("Plata · Bruselas 2026", "n")}{chip("Plata · Los Ángeles 2026", "n")}</div>'
             f'<div style="display: flex; flex-direction: column; gap: 8px;">{btn("Mandar este vino por WhatsApp", "wa", "pri", True)}'
             f'<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn("Ficha técnica", "doc", "sec", True)}{btn("Foto", "img", "sec", True)}{btn("En la tienda", "store", "sec", True)}</div></div>'
             f'<p style="font-size: 13.5px; color: {MUTED};">El mensaje lleva el nombre, la nota de cata, los premios y la liga a su ficha.</p>')
    return pg('Recursos: los vinos · propuesta', 'Recursos', rec_band('Vinos'), split(grid, d))


def n_p_recursos():
    band_ = p_band(p_title('Recursos'), p_tabs(['Para mandar', 'Vinos', 'Prensa', 'Dónde'], 'Para mandar'), pb=0)
    fila = lambda i, t, s, falta=False, line=True: (
        f'<div style="display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
        f'<span style="width: 40px; height: 40px; border-radius: 10px; border: 1px solid {AMBL if falta else RULE}; background: {AMBT if falta else CARD}; display: grid; place-items: center; '
        f'color: {AMB if falta else ACC}; flex: none;">{ic(i, 20)}</span>'
        f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 700; line-height: 1.3;">{t}</p><p style="font-size: 13.5px; color: {AMB if falta else MUTED}; font-weight: {650 if falta else 400};">{s}</p></div>'
        + ('' if falta else wa_btn()) + '</div>')
    kit = ''.join(fila(i, t, 'Falta: la entrega Carlos' if e == 'falta' else s, e == 'falta', n < len(KIT) - 1) for n, (i, t, s, lang, e) in enumerate(KIT))
    buscar = (f'<div style="padding: 14px 16px 0;"><label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; border: 1px solid {FIELD}; padding: 0 12px; color: {MUTED};">'
              f'{ic("search", 18)}Buscar un vino, un premio o un material</label></div>')
    body = (buscar + p_sec('Lo que más se manda', '', kit, 14)
            + p_sec('Los que más se piden', p_link('Ver los 19'), ''.join(
                f'<button type="button" style="width: 100%; display: flex; gap: 12px; align-items: center; border: 0; border-bottom: 1px solid {RULE}; background: transparent; text-align: left; color: {INK}; padding: 8px 0;">'
                f'<img src="{foto(s)}" alt="" style="width: 44px; height: 62px; object-fit: cover; border-radius: 6px; flex: none;">'
                f'<span style="flex: 1; min-width: 0;"><b style="display: block; line-height: 1.3;">{V[s][1]}</b><span style="font-size: 13.5px; color: {MUTED};">{V[s][3]} · {V[s][4][0] if V[s][4] else V[s][2]}</span></span>{ic("right", 18, CHEV)}</button>'
                for s in ['aglianico', 'tempranillo-gr', 'mosaico-tinto'])))
    return 'Recursos en el teléfono: lo que más se manda · propuesta', p_top(1) + band_ + body + p_foot('Recursos')


def n_p_vino():
    inner = (f'<div style="padding: 4px 4px 0 16px; display: flex; gap: 14px; align-items: flex-start;">'
             f'<img src="{foto("aglianico")}" alt="Etiqueta del Aglianico Gran Reserva" style="width: 96px; height: 138px; object-fit: cover; border-radius: 8px; margin-top: 10px; flex: none;">'
             f'<div style="flex: 1; min-width: 0; padding-top: 12px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Tinto · el insignia</p>'
             f'<h1 style="font-family: {SERIF}; font-weight: 500; font-size: 25px; line-height: 1.12;">Aglianico Gran Reserva</h1>'
             f'<p class="num" style="font-size: 19px; font-weight: 700; margin-top: 6px;">$1,150</p></div>{icon_btn("x", "Cerrar", color=INK)}</div>'
             f'<div style="padding: 12px 16px 18px; display: flex; flex-direction: column; gap: 12px;">'
             f'<p style="line-height: 1.5;">Suelo volcánico, uva volcánica. Fruta negra, cardamomo, clavo, una acidez que no se rinde. Dos barricas al año y casi todas comprometidas.</p>'
             f'<div style="display: flex; flex-wrap: wrap; gap: 6px;">{chip("97 pts · Catadores", "a")}{chip("Plata · Bruselas 2026", "n")}{chip("Plata · Los Ángeles 2026", "n")}</div>'
             + p_kv('Uva', '100% Aglianico') + p_kv('Para', 'Cordero, mole negro, quesos curados', line=False)
             + f'<div style="display: flex; flex-direction: column; gap: 8px;">{btn("Mandar este vino por WhatsApp", "wa", "pri", True, 48)}'
             f'<div style="display: flex; gap: 8px;">{btn("Ficha", "doc", "sec", True)}{btn("Foto", "img", "sec", True)}</div></div>'
             f'<p style="font-size: 13.5px; color: {MUTED};">El mensaje lleva el nombre, la nota de cata, los premios y la liga a su ficha.</p></div>')
    return 'Recursos: un vino abierto en el teléfono · propuesta', p_sheet('Aglianico Gran Reserva', inner, under=48)


def n_d_lunes():
    # The Monday review keeps its four steps; it is the last tab, and what comes out of it are tasks with a name on them.
    st = [d_stat('Venta de noviembre y diciembre', '$244,000', '37% de $665,000 al 31 dic. El ritmo pide 75%.', 37, 75),
          d_stat('Lo que pidió Dirección', '10 por hacer', '2 vencidas, 2 sin abrir. A tiempo en diciembre: 64%.', tone='r'),
          d_stat('Personas con el CRM al día', '0 de 3', 'Meta: 3 de 3 al 31 dic.', tone='a'),
          d_stat('Vencido de más de 90 días', '$186,000', 'Meta: menos de $100,000 al 31 dic.', tone='r')]
    b = band('Revisión del lunes', ['Plan de 90 días', 'Promociones', 'Eventos', 'Revisión del lunes'], 'Revisión del lunes', st,
             right=f'<span style="color: {BANDMUTED};">Semana del 7 al 13 dic</span>')
    pasos = (f'<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 16px;">'
             + ''.join(f'<span style="display: inline-flex; align-items: center; gap: 8px; font-weight: 650;"><span style="width: 26px; height: 26px; border-radius: 50%; border: 1.5px solid {INK}; display: grid; place-items: center; font-size: 13px;">{i}</span>{t}</span>'
                       + ('<span style="width: 24px; border-top: 1px solid #b9b2a4;"></span>' if i < 4 else '') for i, t in enumerate(['Lo que se pidió', 'Para decidir', 'Persona por persona', 'Lo que sale de la junta'], 1)) + '</div>')
    pedidos = f'<section>{sec_h("1. Lo que se pidió: lo vencido y lo sin abrir")}' + tabla_pedidos(PEDIDOS_EQ[:4]) + '</section>'
    sale = card(h2('Lo que sale de esta junta', p_count('2'))
                + f'<p style="font-size: 14px; color: {MUTED}; margin-top: -8px;">Cada punto es una tarea con nombre, fecha e iniciativa. Le llega a su dueño arriba de su Inicio al guardar.</p>'
                + lrow('Llamar a Vinpar y confirmar la cata · Carlos', 'vie 18') + lrow('Mandar a Eric la lista de los 15 · José Luis', 'hoy')
                + f'<div style="display: flex;">{btn("Agregar tarea de la junta", "plus", "sec", True)}</div>')
    decidir = (f'<section style="margin-top: 26px; border: 1px solid {REDL}; background: {REDT}; border-radius: 14px; padding: 14px 18px 4px;">'
               f'<h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">2. Para decidir {chip("3", "r")}</h2>'
               + ''.join(f'<div style="display: flex; gap: 14px; align-items: center; padding: 12px 0; border-bottom: 1px solid {REDL};">'
                         f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{x}</p></div>{sbtn(a_, True)}</div>'
                         for t, x, a_ in [('Cierres de inicio de año: la lista no llegó', 'Carlos la debía el 10 de diciembre. Sin ella la promoción no puede empezar el 5 de enero.', 'Darle fecha nueva'),
                                          ('Evento por autorizar: cata para el piso de Casa Olmo', 'Lo pide José Luis para el 7 de enero. 8 botellas, venta esperada $18,000.', 'Verlo'),
                                          ('Daniel: la semana no quedó al día', 'Ningún contacto con fecha en 3 cuentas. Le cuesta 5% de su comisión de diciembre.', 'Ver su semana')])
               + '</section>')
    al = ['left', 'left', 'left', 'left', 'right']
    gente = [tr([f'<b style="font-weight: 650;">{p}</b>', c, chip(k, kk), x, sbtn(pt)], al) for p, c, k, kk, x, pt in [
        ('José Luis', '31 de 30', 'No al día', 'r', '5 por hacer · 1 vencida', '2 puntos'),
        ('Carlos', '29 de 30', 'No al día', 'r', '4 por hacer · 1 vencida, 1 sin abrir', '1 punto'),
        ('Daniel', '27 de 30', 'No al día', 'r', '1 por hacer · al día', '1 punto')]]
    persona = (f'<section style="margin-top: 26px;">{sec_h("3. Persona por persona", "")}'
               + table(['Persona', 'Contactos', 'CRM semanal', 'Lo que le pidieron', 'Puntos'], gente, al) + '</section>')
    return pg('Revisión del lunes, la última pestaña · propuesta', 'Plan', b, pasos + split(pedidos + decidir + persona, sale))


PHONES = {'n_p_inicio': n_p_inicio, 'n_p_pedido': n_p_pedido, 'n_p_orden': n_p_orden, 'n_p_buzon': n_p_buzon, 'n_p_plan': n_p_plan,
          'n_p_promos': n_p_promos, 'n_p_embudo': n_p_embudo, 'n_p_recursos': n_p_recursos, 'n_p_vino': n_p_vino}
DESKS = {'n_d_inicio': n_d_inicio, 'n_d_plan': n_d_plan, 'n_d_promos': n_d_promos, 'n_d_lunes': n_d_lunes, 'n_d_embudo': n_d_embudo,
         'n_d_recursos': n_d_recursos, 'n_d_vinos': n_d_vinos}
