# Stage 0 of the rollout (15 Dec 2026): the cards that open as sheets on the phone, Ajustes on the phone, and the states every screen shares.
from fq import *
from fq import rows, note_card, back, money
import fd, fp
from fd import people, filt, hint, pg, mut, nw, num, sbtn
from desk import band, split, table, tr, card, nm, lnk
from r3 import head_card


# ---------------- Sheets ----------------
def cobro_ficha():
    two = (f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">{btn("WhatsApp", "wa", "sec", True)}{btn("Llamar", "tel", "sec", True)}</div>'
           f'<div style="display: flex; margin-top: 8px;">{btn("Registrar gestión", "plus", "pri", True, 48)}</div>')
    inner = (sheet_head('Cobranza · San Miguel · bar', 'Bar Mezquite', 'Tomás Rivas, dueño · 415 555 0151')
             + f'<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">{chip("Más de 90 días", "r")}{chip("Sin gestión hace 44 días", "r")}</div>'
             + f'<div style="padding: 14px 16px 0;">{two}</div>'
             + f'<div style="padding: 10px 16px 0;">{p_kv("Saldo", "$21,500", "1 factura", sub_color=RED)}{p_kv("Promete", "Sin promesa")}{p_kv("Compró en 2026", "$58,300", "último pedido el 10 de septiembre", line=False)}</div>'
             + p_sec('Facturas', p_count('1'), p_kv('A-2318 · 10 sep', '$21,500', '97 días', line=False, sub_color=RED), 14)
             + p_sec('Gestiones', p_count('2'),
                     f'<p style="font-size: 14.5px; padding: 8px 0; border-bottom: 1px solid {RULE};"><b>2 nov, llamada:</b> "Pagan cuando cierre el mes; cambiaron de dueño."</p>'
                     f'<p style="font-size: 14.5px; padding: 8px 0;"><b>14 oct, WhatsApp:</b> sin respuesta.</p>', 14)
             + f'<div style="margin-top: auto; padding: 8px 16px 18px;">{p_link("Abrir la ficha de la cuenta")}</div>')
    return 'Cobranza de un cliente, etapa 0', p_sheet('Bar Mezquite', inner, 40)


def dir_evento():
    inner = (sheet_head('José Luis · lo pidió el lunes 14', 'Cata para el piso de Casa Olmo', 'Jueves 7 de enero, 17:00 · 14 meseros y 2 capitanes')
             + f'<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">{chip("Por autorizar", "a")}{chip("Cata o cena maridaje", "n")}</div>'
             + f'<div style="padding: 10px 16px 0;">{p_kv("Costo del vino", "$2,400", "8 botellas")}'
               f'{p_kv("Venta esperada", "$18,000", "7.5 veces el costo; el mínimo es 3", sub_color=GRN)}{p_kv("Casa Olmo en 2026", "$64,300", "Catalogado", line=False)}</div>'
             + f'<div style="padding: 12px 16px 0;"><p style="font-size: 13px; font-weight: 700; color: {MUTED};">Vinos</p><p style="margin-top: 2px;">Chenin Blanc, Rosado, Tinto Joven y Tempranillo Gran Reserva.</p>'
               f'<p style="font-size: 13px; font-weight: 700; color: {MUTED}; margin-top: 12px;">Para qué</p><p style="margin-top: 2px;">Que el piso venda por copa el Chenin Blanc y el Rosado.</p></div>'
             + f'<div style="margin-top: auto; padding: 14px 16px 16px;"><div style="display: flex; flex-direction: column; gap: 8px; border-top: 1px solid {RULE}; padding-top: 12px;">'
               f'<div style="display: flex;">{btn("Autorizar", "check", "pri", True, 52)}</div>'
               f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">{btn("Pedir cambios", None, "sec", True, 48)}{btn("No autorizar", None, "sec", True, 48)}</div></div></div>')
    return 'Evento por autorizar en teléfono, etapa 0', p_sheet('Cata para el piso de Casa Olmo', inner, 120)


# ---------------- Ajustes on the phone (Dirección) ----------------
def dir_ajustes():
    band_ = p_band(p_title('Ajustes'),
                   p_stats(p_stat('Hoja del CRM', 'Hoy, 6:00', 'Diario a las 6:00. 412 renglones.', tone='g')
                           + p_stat('Zoho', 'Hoy, 12:00', 'A las 6:00, 12:00 y 18:00.', tone='g')
                           + p_stat('Siguientes pasos sugeridos', 'Hoy, 6:10', 'Para 14 cuentas con contacto reciente.', tone='g'), flush=False),
                   f'<div style="display: flex; padding-bottom: 12px;">{btn("Sincronizar ahora", None, "band", True, 48)}</div>')

    def r(t, d, right='', line=True):
        return (f'<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; padding: 11px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
                f'<div style="min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{d}</p></div>{right}</div>')
    quita = f'<a href="#" style="color: {MUTED}; font-weight: 650; min-height: 44px; min-width: 44px; display: inline-flex; align-items: center; justify-content: flex-end; flex: none;">Quitar</a>'
    acc = p_sec('Quién ve qué', p_count('5 personas'),
                r('José Luis', 'joseluis@dosbuhos.example · vendedor: ve lo suyo', quita) + r('Daniel', 'daniel@dosbuhos.example · vendedor: ve lo suyo', quita)
                + r('Carlos', 'carlos@dosbuhos.example · director comercial: ve a todos', quita) + r('Eric', 'eric@dosbuhos.example · Dirección', quita)
                + r('Diane', 'diane@dosbuhos.example · Dirección', quita, False)
                + f'<div style="display: flex; margin-top: 10px;">{btn("Dar acceso", "plus", "sec", True, 48)}</div>', 18)
    reglas = p_sec('Metas y reglas', '',
                   r('Contactos por semana', '30 por persona. Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.') + r('Cierre de la semana', 'El lunes a las 21:00. Queda fija el martes a las 6:00.')
                   + r('Semana sin el CRM al día', 'Cuesta 5% de la comisión del mes, cada vez.') + r('Peso de los KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.')
                   + r('Eventos', 'La venta esperada debe ser al menos 3 veces el costo, con el vino a $300 por botella.', line=False), 22)
    valor = p_sec('Valor al año y lo probable', '',
                  r('Valor al año de un prospecto', 'El promedio de lo que nos compran al año las cuentas de ese tipo. Dice Estimado hasta que quien lo lleva lo ajusta.')
                  + r('Lo probable, por etapa', 'Leads 10%, contacto inicial 15% y en proceso 35%. Se vuelve a calcular cada mes.')
                  + r('Próximo pedido de un cliente', 'Su pedido promedio, en la fecha que marca su ritmo.', line=False), 22)
    correos = p_sec('Resúmenes por correo', '',
                    r('Resumen diario', 'Todos los días a las 7:00, a Eric y Diane.') + r('Resumen para la junta', 'Los martes a las 7:30, con la semana ya cerrada.')
                    + r('Aviso al vendedor', 'En el momento, cuando le llega un lead, una tarea o una pregunta.', line=False), 22)
    body = p_top(4) + band_ + acc + reglas + valor + correos + p_foot(None, fab=False)
    return 'Ajustes en teléfono, etapa 0', body


# ---------------- States every screen shares ----------------
def sk(w, h=14, dark=False, r=6, mt=0):
    return f'<span aria-hidden="true" style="display: block; width: {w}; height: {h}px; border-radius: {r}px; background: {"#5c5b57" if dark else RULE}; margin-top: {mt}px;"></span>'


def seg_band(stats):
    return p_band(p_tabs(CT, 'Seguimiento'), stats)


SEG_STATS = (p_stat('Vencidas', '3', 'La semana pasada: 2. La más vieja: 9 días.', tone='r', first=True)
             + p_stat('Sin próxima fecha', '2', 'Cuentan para la regla del lunes.', tone='a')
             + p_stat('Seguimientos a tiempo en diciembre', '88%', 'Noviembre: 79%.', 88))
SEG_CHIPS = [('Vencidas', 3, RED), ('Al día', 21, GRN), ('Sin fecha', 2, AMB), ('Principales', 15, MUTED), ('Todas', 26, MUTED)]


def st_cargando():
    def srow(first=False):
        return (f'<div style="border-top: {"0" if first else "1px solid " + BR}; padding: 12px 0 13px;"><div style="display: flex; justify-content: space-between; align-items: center;">{sk("48%", 14, True)}{sk("18%", 20, True)}</div>'
                f'{sk("72%", 12, True, mt=10)}</div>')
    band_ = p_band(p_tabs(CT, 'Seguimiento'), f'<div role="status" aria-label="Cargando tus cuentas" style="margin-top: -10px;">{srow(True)}{srow()}{srow()}</div>')
    chips = '<div style="display: flex; gap: 6px; padding: 14px 16px 2px;">' + ''.join(sk(w, 44, r=10) for w in ('30%', '24%', '26%', '20%')) + '</div>'

    def lrow(a, b_, c, line=True):
        return (f'<div style="padding: 13px 0; border-bottom: {"1px solid " + RULE if line else "0"};"><div style="display: flex; justify-content: space-between; align-items: center;">{sk(a, 16)}{sk("58px", 24, r=12)}</div>'
                f'{sk(b_, 13, mt=9)}{sk(c, 12, mt=8)}</div>')
    lst = '<div aria-hidden="true" style="padding: 8px 16px 0;">' + lrow('52%', '84%', '64%') + lrow('44%', '70%', '58%') + lrow('60%', '78%', '66%') + lrow('38%', '74%', '50%', False) + '</div>'
    body = p_top() + band_ + chips + lst + p_foot('Cuentas')
    return 'Estado: cargando, etapa 0', body


def st_vacio():
    band_ = seg_band(p_stats(p_stat('Vencidas', '0', 'La semana pasada: 2.', tone='g', first=True) + p_stat('Sin próxima fecha', '0', 'Cuentan para la regla del lunes.')
                             + p_stat('Seguimientos a tiempo en diciembre', '94%', 'Noviembre: 79%.', 94)))
    chips = p_chips([('Vencidas', 0, MUTED), ('Al día', 26, GRN), ('Sin fecha', 0, MUTED), ('Principales', 15, MUTED), ('Todas', 26, MUTED)], 'Vencidas')
    vacio = (f'<div style="margin: 16px 16px 0; padding: 22px 18px; border-radius: 12px; border: 1px solid {GRNL}; background: {GRNT}; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center;">'
             f'<span style="width: 40px; height: 40px; border-radius: 50%; background: {GRN}; color: #fff; display: grid; place-items: center;">{ic("check", 22, "#fff", 2.2)}</span>'
             f'<p style="font-weight: 700; font-size: 16px;">Ninguna cuenta vencida</p><p style="font-size: 14.5px; color: {MUTED};">Hoy te tocan 4 cuentas. Están en Al día.</p>{p_link("Ver las de hoy")}</div>')
    body = p_top(0) + band_ + chips + vacio + p_foot('Cuentas')
    return 'Estado: nada aquí, etapa 0', body


def st_error():
    band_ = p_band(p_tabs(CT, 'Seguimiento'), p_stats(p_stat('Vencidas', 'Sin dato', '', first=True) + p_stat('Sin próxima fecha', 'Sin dato') + p_stat('Seguimientos a tiempo en diciembre', 'Sin dato')))
    err = (f'<div role="alert" style="margin: 16px 16px 0; padding: 18px; border-radius: 12px; border: 1px solid {REDL}; background: {REDT}; display: flex; flex-direction: column; gap: 10px;">'
           f'<p style="font-weight: 700; font-size: 16px;">No se pudieron cargar tus cuentas</p>'
           f'<p style="font-size: 14.5px;">Spark no respondió. Lo que ya registraste está guardado. Vuelve a intentar en un momento.</p>'
           f'<div style="display: flex;">{btn("Reintentar", None, "pri", True, 48)}</div>'
           f'<p style="font-size: 13px; color: {MUTED};">Si sigue igual, avísale a Eric. Hora del intento: 11:42.</p></div>')
    body = p_top() + band_ + err + p_foot('Cuentas')
    return 'Estado: no se pudo cargar, etapa 0', body


def st_sinsenal():
    title, html = fp.inicio()
    aviso = (f'<div role="status" style="background: {AMBT}; border-bottom: 1px solid {AMBL}; padding: 10px 16px; display: flex; gap: 10px; align-items: flex-start;">{ic("nowifi", 20, AMB)}'
             f'<p style="font-size: 14px;"><b>Sin conexión.</b> Ves lo que cargó a las 11:32. Lo que registres se manda solo cuando vuelva la señal. <b>1 contacto por mandar.</b></p></div>')
    i = html.index('</header>') + len('</header>')
    return 'Estado: sin señal, etapa 0', html[:i] + aviso + html[i:]


def st_largo():
    band_ = seg_band(p_stats(SEG_STATS))
    chips = p_chips(SEG_CHIPS, 'Vencidas')

    def r(n, nxt, m, due, line=True):
        return p_row(f'<span style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">{n}</span>',
                     f'<span style="display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">{nxt}</span>', chip(due, 'r'), line, extra=meta(m))
    lst = rows(r('Restaurante y Cantina La Tradicional de San Miguel de Allende, Sucursal Centro Histórico',
                 'Llevar muestras del Tempranillo Gran Reserva y del Tinto Joven Syrah para la carta de invierno, y confirmar con la gerente de alimentos y bebidas la fecha de la cata con todo el equipo de piso antes del viernes.',
                 'Último contacto hace 16 días · próximo pedido ~$14,800', '9 días'),
               r('Hotel Boutique Hacienda de los Fundadores y Spa', 'Confirmar el Rosado para Navidad.', 'Último contacto hace 12 días · próximo pedido ~$108,200', '4 días'),
               r('Bar Ámbar', 'Ok.', 'Último contacto hace 8 días · aún no compra', '1 día', False))
    body = p_top() + band_ + chips + p_hint('La más atrasada primero. Toca una cuenta para abrir su ficha.') + lst + p_foot('Cuentas')
    return 'Estado: nombres y textos muy largos, etapa 0', body


# ---------------- The same states on the computer ----------------
SEG_D = [('Cuentas del equipo', '75', 'José Luis 26 · Carlos 31 · Daniel 18.', None), ('Vencidas', '7', 'La semana pasada: 4. La más atrasada: 9 días.', 'r'),
         ('Sin próxima fecha', '5', 'Cuentan para la regla del lunes.', 'a'), ('Seguimientos a tiempo', '86%', 'En diciembre. Noviembre: 79%.', None)]
SEG_T = [('Vencidas', 7, 'r'), ('Al día', 63, 'g'), ('Sin fecha', 5, 'a'), ('Principales', 15, 'n'), ('Todas', 75, 'n')]
SEG_H = ['Cuenta', 'Vendedor', 'Último contacto', 'Siguiente paso', 'Próximo pedido', 'Próximo contacto']


def card_vacia(t, s):
    return (f'<aside style="border: 1px dashed {FIELD}; border-radius: 14px; padding: 36px 24px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; min-height: 260px; justify-content: center;">'
            f'<p style="font-weight: 700; font-size: 16px;">{t}</p><p style="font-size: 14.5px; color: {MUTED}; max-width: 280px;">{s}</p></aside>')


def d_st_cargando():
    stats = [f'<div role="status" aria-label="Cargando" style="display: flex; flex-direction: column; gap: 8px;">{sk("60%", 13, True)}{sk("42%", 30, True)}{sk("86%", 12, True)}</div>' for _ in range(4)]
    b = band('Cuentas', fd.CT, 'Seguimiento', stats)
    f = '<div aria-hidden="true" style="display: flex; gap: 6px; margin-bottom: 16px;">' + ''.join(sk(w, 44, r=10) for w in ('90px', '104px', '84px', '90px', '120px', '96px', '110px')) + '</div>'
    al = ['left'] * 6
    W = [('62%', '70%', '58%', '80%', '50%', '70px'), ('48%', '60%', '66%', '70%', '44%', '70px'), ('56%', '66%', '52%', '86%', '58%', '70px'),
         ('44%', '58%', '60%', '64%', '40%', '70px'), ('58%', '64%', '56%', '76%', '52%', '70px')]
    rows_ = [tr([sk(a, 15) + sk('40%', 11, mt=7), sk(b_, 14), sk(c, 14), sk(d, 14), sk(e, 14), sk(g, 24, r=12)], al) for a, b_, c, d, e, g in W]
    left = f + table(SEG_H, rows_, al)
    right = (f'<aside aria-hidden="true" style="border: 1px solid {RULE}; border-radius: 14px; background: {CARD}; padding: 20px; display: flex; flex-direction: column; gap: 14px;">'
             f'{sk("40%", 12)}{sk("70%", 26)}{sk("56%", 13)}<div style="display: flex; gap: 8px;">{sk("50%", 44, r=10)}{sk("50%", 44, r=10)}</div>{sk("100%", 44, r=10)}{sk("100%", 84, r=12)}{sk("100%", 64, r=12)}</aside>')
    return pg('Estado en computadora: cargando, etapa 0', 'Cuentas', b, split(left, right))


def d_st_vacio():
    b = band('Cuentas', fd.CT, 'Seguimiento', [d_stat(l, ('0' if l == 'Vencidas' else v), ('La semana pasada: 4.' if l == 'Vencidas' else s), tone=('g' if l == 'Vencidas' else t)) for l, v, s, t in SEG_D])
    f = filt(people(), status_tabs([('Vencidas', 0, 'n'), ('Al día', 70, 'g'), ('Sin fecha', 5, 'a'), ('Principales', 15, 'n'), ('Todas', 75, 'n')], 'Vencidas'))
    vacio = (f'<div style="margin-top: 8px; padding: 28px 24px; border-radius: 14px; border: 1px solid {GRNL}; background: {GRNT}; display: flex; align-items: center; gap: 16px;">'
             f'<span style="width: 44px; height: 44px; border-radius: 50%; background: {GRN}; color: #fff; display: grid; place-items: center; flex: none;">{ic("check", 24, "#fff", 2.2)}</span>'
             f'<div style="flex: 1;"><p style="font-weight: 700; font-size: 17px;">Ninguna cuenta vencida</p><p style="font-size: 14.5px; color: {MUTED};">El equipo está al día. Hoy tocan 11 cuentas; están en Al día.</p></div>{lnk("Ver las de hoy")}</div>')
    return pg('Estado en computadora: nada aquí y ninguna fila elegida, etapa 0', 'Cuentas', b, split(f + vacio, card_vacia('Ninguna cuenta elegida', 'Elige una cuenta de la lista para ver su ficha aquí.')))


def d_st_error():
    b = band('Cuentas', fd.CT, 'Seguimiento', [d_stat(l, 'Sin dato', 'No se pudo cargar.') for l, v, s, t in SEG_D])
    err = (f'<div role="alert" style="padding: 22px 24px; border-radius: 14px; border: 1px solid {REDL}; background: {REDT}; display: flex; align-items: center; gap: 18px; flex-wrap: wrap;">'
           f'<div style="flex: 1 1 380px;"><p style="font-weight: 700; font-size: 17px;">No se pudieron cargar las cuentas</p>'
           f'<p style="font-size: 14.5px; margin-top: 4px;">Spark no respondió. Lo que ya se registró está guardado. Vuelve a intentar en un momento.</p>'
           f'<p style="font-size: 13px; color: {MUTED}; margin-top: 6px;">Hora del intento: 11:42. Zoho y la hoja del CRM se leyeron bien a las 6:00.</p></div>{btn("Reintentar", None, "pri", False, 48)}</div>')
    return pg('Estado en computadora: no se pudo cargar, etapa 0', 'Cuentas', b, split(err, card_vacia('Sin ficha que mostrar', 'Cuando carguen las cuentas, elige una para ver su ficha aquí.')))
