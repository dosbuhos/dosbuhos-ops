# Stage 0 of the rollout (15 Dec 2026): every form of today's app in the one form system of the redesign.
# One column on the phone. A choice of up to five is a row of buttons; longer lists are a select. Dates near today are quick picks.
# What is optional says so; everything else is required. The main button names what it does. On the computer the same fields, in the
# same order, take the place of the card on the right (see fc.registrar_panel).
import re
from fp2 import *
from phone import seg_btns, lab
import fp

OPT = f' <span style="font-weight: 400; color: {MUTED};">· opcional</span>'
INP = f'width: 100%; min-height: 46px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};'
_n = [0]


def _id():
    _n[0] += 1
    return f'c{_n[0]}'


def flab(i, t, opt=False):
    return f'<label for="{i}" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">{t}{OPT if opt else ""}</label>'


def fhint(t):
    return f'<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">{t}</p>' if t else ''


def text(t, value='', ph='', opt=False, hint='', kind='text'):
    i = _id()
    return f'<div>{flab(i, t, opt)}<input id="{i}" type="{kind}" value="{value}" placeholder="{ph}" style="{INP}">{fhint(hint)}</div>'


def area(t, value='', ph='', opt=False, hint='', rows=3, mic=True):
    i = _id()
    m = (f'<button type="button" aria-label="Dictar" style="position: absolute; right: 2px; top: 2px; width: 44px; height: 44px; border: 0; background: transparent; color: {ACC}; '
         f'display: grid; place-items: center;">{ic("mic", 20)}</button>') if mic else ''
    return (f'<div>{flab(i, t, opt)}<div style="position: relative;"><textarea id="{i}" rows="{rows}" placeholder="{ph}" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; '
            f'background: {GROUND}; padding: 10px {48 if mic else 12}px 10px 12px; font: inherit; color: {INK}; resize: none;">{value}</textarea>{m}</div>{fhint(hint)}</div>')


def seg(t, opts, on, opt=False, hint='', extra=''):
    return f'<div>{lab(t + (OPT if opt else ""), extra)}{seg_btns(opts, on)}{fhint(hint)}</div>'


def select(t, value, opt=False, hint='', ops=None):
    # ops: every choice, in the live app; the canvas draws the one that is chosen
    i = _id()
    o = ''.join(f'<option{" selected" if x == value else ""}>{x}</option>' for x in ops) if ops else f'<option>{value}</option>'
    return (f'<div>{flab(i, t, opt)}<div style="position: relative;"><select id="{i}" style="{INP} appearance: none; -webkit-appearance: none; padding-right: 40px;">{o}</select>'
            f'<span style="position: absolute; right: 12px; top: 14px; pointer-events: none; color: {MUTED};">{ic("down", 18)}</span></div>{fhint(hint)}</div>')


def date(t, value='', ph='Elegir fecha', opt=False, hint=''):
    i = _id()
    v = f'<span>{value}</span>' if value else f'<span style="color: {MUTED};">{ph}</span>'
    return (f'<div>{flab(i, t, opt)}<button id="{i}" type="button" style="{INP} display: flex; align-items: center; justify-content: space-between; text-align: left;">{v}{ic("cal", 18, MUTED)}</button>'
            f'{fhint(hint)}</div>')


def money(t, value='', ph='0', opt=False, hint=''):
    i = _id()
    return (f'<div>{flab(i, t, opt)}<div style="position: relative;"><span style="position: absolute; left: 12px; top: 12px; color: {MUTED};">$</span>'
            f'<input id="{i}" inputmode="numeric" value="{value}" placeholder="{ph}" style="{INP} padding-left: 26px;"></div>{fhint(hint)}</div>')


def num(t, value='', unit='', ph='', opt=False, hint=''):
    i = _id()
    u = f'<span style="position: absolute; right: 12px; top: 12px; color: {MUTED};">{unit}</span>' if unit else ''
    return (f'<div>{flab(i, t, opt)}<div style="position: relative;"><input id="{i}" inputmode="numeric" value="{value}" placeholder="{ph}" style="{INP}">{u}</div>{fhint(hint)}</div>')


def file(t, name='', opt=False, hint=''):
    i = _id()
    return (f'<div>{flab(i, t, opt)}<button id="{i}" type="button" style="width: 100%; min-height: 56px; border: 1.5px dashed {FIELD}; border-radius: 10px; background: transparent; color: {INK}; '
            f'font: inherit; font-weight: 650; display: flex; align-items: center; justify-content: center; gap: 8px;">{ic("doc", 18)}{name or "Elegir archivo"}</button>{fhint(hint)}</div>')


def search(t, ph, value='', opt=False, hint=''):
    i = _id()
    return (f'<div>{flab(i, t, opt)}<div style="position: relative;"><span style="position: absolute; left: 12px; top: 13px; color: {MUTED};">{ic("search", 18)}</span>'
            f'<input id="{i}" value="{value}" placeholder="{ph}" style="{INP} padding-left: 38px;"></div>{fhint(hint)}</div>')


def box(html, kind='g'):
    bg, bd = {'g': (GRNT, GRNL), 'a': (AMBT, AMBL), 'r': (REDT, REDL), 'n': (CARD, RULE)}[kind]
    return f'<div style="padding: 12px 14px; border-radius: 12px; background: {bg}; border: 1px solid {bd}; font-size: 14.5px;">{html}</div>'


def form(name, kicker, title, sub, fields, primary, note='', icon='check', second='', under=64, top=''):
    sec = f'<div style="display: flex;">{btn(second, None, "sec", True, 48)}</div>' if second else ''
    nt = f'<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: 8px;">{note}</p>' if note else ''
    inner = (sheet_head(kicker, title, sub) + top
             + f'<div style="padding: 14px 16px 0; display: flex; flex-direction: column; gap: 18px;">{"".join(fields)}</div>'
             + f'<div style="margin-top: auto; padding: 14px 16px 16px;"><div style="display: flex; flex-direction: column; gap: 8px; border-top: 1px solid {RULE}; padding-top: 12px;">'
               f'<div style="display: flex;">{btn(primary, icon, "pri", True, 52)}</div>{sec}</div>{nt}</div>')
    return name + ', etapa 0', p_sheet(title, inner, under)


CUANDO = ['Mañana', 'Viernes 18', 'En una semana', 'Otra fecha']
TIPO_REV = ['Sí es venta', 'Muestra o cortesía', 'Traspaso de inventario', 'No es venta']
GENTE = ['José Luis', 'Carlos', 'Daniel']


# ---------------- Ventas ----------------
def reasignar():
    return form('Formulario: de quién es la venta', 'De quién es la venta', 'SO-1201 · Cantina Los Arcos', '$8,700 · 14 de diciembre. Solo cambia Spark; la orden en Zoho queda igual.', [
        seg('Esta venta es de', ['José Luis', 'Carlos', 'Tito · casa', 'Como está en Zoho: José Luis'], 'Carlos'),
        text('Por qué', 'La cerró Carlos en la cata del 12 de diciembre.', 'Quién la vendió en realidad')], 'Guardar', under=260)


def tiempo():
    return form('Formulario: tiempo que tomó', 'Tiempo que tomó', 'Rosa de Sal', 'Visita del 15 de diciembre', [
        num('Minutos, con el traslado', '90', 'min', hint='El estimado es 60 min por visita, 10 por llamada y 5 por mensaje. Corrígelo si fue más o menos.')], 'Guardar', under=400)


def confirmar():
    return form('Formulario: qué es este pedido', 'SO-1187 · 9 de diciembre', 'Público en general', '$17,200 antes de impuestos. Está aquí porque va a nombre de "Público en general".', [
        seg('¿Qué es este pedido?', TIPO_REV, 'Sí es venta'),
        search('A qué cuenta va', 'Buscar la cuenta', 'Hacienda Tres Cruces', hint='Así la venta queda en la cuenta y no en "Público en general".'),
        area('A quién se le vendió, o para qué salió el vino', 'Vino de la boda del 5 de diciembre. Lo pagó la hacienda de contado.')],
        'Guardar y mandar a verificar', 'Dirección lo verifica después. Mientras tanto no cuenta en ninguna cifra.', under=40)


def verificar():
    return form('Formulario: verificar un pedido', 'Verificar SO-1176 · 2 de diciembre', 'Hotel Faro Azul', '$9,400. Carlos dijo: muestra o cortesía. "Muestras para su cata."', [
        seg('Veredicto final', TIPO_REV, 'Muestra o cortesía'),
        area('Nota', '', 'Lo que quieras dejar escrito', opt=True, hint='Obligatoria si tu veredicto no coincide con el del equipo.')], 'Verificar', under=200)


# ---------------- Cuentas ----------------
def cuenta_nueva():
    return form('Formulario: cliente o prospecto nuevo', 'Nuevo', 'Cliente o prospecto nuevo', 'Un lugar que todavía no compra. Queda en el Directorio y en su zona.', [
        text('Nombre', 'Hacienda El Mirador'),
        seg('Tipo', ['Restaurante', 'Hotel', 'Tienda', 'Distribuidor', 'Bar', 'Evento / catering', 'Particular'], 'Hotel'),
        select('Zona', 'Bajío'),
        text('Ciudad', 'San Miguel de Allende'),
        text('Persona de contacto', '', 'Nombre y puesto'),
        text('Teléfono o WhatsApp', '', '', kind='tel'),
        text('Correo', '', '', kind='email', hint='Teléfono o correo: al menos uno.')],
        'Crear cuenta', 'El primer contacto se registra después.', under=40)


def cuenta_editar():
    return form('Formulario: datos de la cuenta', 'Directorio', 'Hotel Piedra Viva', 'Lo que cambies aquí cambia en su ficha.', [
        text('Persona de contacto', 'Mariana Ruiz'),
        text('Puesto', 'Compras', 'Compras, sommelier, gerente'),
        text('Teléfono o WhatsApp', '415 555 0100', kind='tel'),
        text('Correo', '', 'Falta', kind='email'),
        text('Ciudad', 'San Miguel de Allende'),
        text('Estado', 'Guanajuato'),
        select('Tipo de cuenta', 'Hotel'),
        seg('Etapa', ['La del último registro', 'Contacto inicial', 'En proceso', 'Catalogado', 'Compra regular'], 'Catalogado'),
        seg('Copeo: vino por copa', ['No sabemos', 'Sí, nos sirven por copa', 'Propuesto, sin respuesta', 'No'], 'Sí, nos sirven por copa'),
        text('Qué vino por copa', 'Rosado'),
        area('Nuestros vinos en su carta', '', 'Por ejemplo: Chenin, Rosado y Tempranillo Crianza en carta; Rosado por copa', rows=2),
        num('Botellas al mes que podría comprar', '36', 'botellas'),
        seg('Envíos pausados por cobranza', ['No', 'Sí, hasta que paguen'], 'No'),
        area('Notas', 'Cierran los lunes. Mariana prefiere WhatsApp antes de las 12.', opt=True)], 'Guardar', under=40)


def cobro():
    return form('Formulario: gestión de cobro', 'Gestión de cobro', 'Bar Mezquite', 'Saldo $21,500 en 1 factura. La más antigua venció hace 97 días.', [
        area('Qué pasó', '', 'Con quién hablaste y qué dijo'),
        date('Fecha en que prometió pagar', '', opt=True),
        money('Monto prometido', '', '21,500', opt=True)], 'Guardar', 'Queda en la ficha de la cuenta y cuenta como contacto de cobranza.', under=180)


def valor():
    return form('Formulario: ajustar el valor al año', 'Valor estimado', 'Bodega Querétaro Gourmet', 'Spark estima $150,000 al año: lo que nos compra en promedio un distribuidor con tienda.', [
        money('Valor al año', '180,000'),
        area('Por qué', 'Venden a 30 restaurantes de Querétaro y quieren los Clásicos y el Gran Reserva.', opt=True)],
        'Guardar', 'Con tu ajuste deja de decir Estimado.', second='Volver al estimado de Spark', under=220)


def encuesta():
    return form('Formulario: enviar encuesta', 'Enviar encuesta', 'Hotel Piedra Viva', 'Mariana Ruiz, compras. La última fue el 14 de septiembre: contenta.', [
        seg('Por dónde', ['WhatsApp', 'Correo'], 'WhatsApp'),
        area('Mensaje', 'Hola, Mariana. En Dos Búhos queremos saber cómo vamos con ustedes. Son dos preguntas y toma un minuto.', rows=4, mic=False,
             hint='La liga de la encuesta va al final del mensaje.')],
        'Mandar por WhatsApp', 'Queda registrada en la ficha de la cuenta, y su respuesta también.', icon='wa', under=180)


# ---------------- Prospectos: leads ----------------
def lead_tarea():
    return form('Formulario: tarea para un lead', 'Tarea para este lead', 'Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', [
        seg('De quién es', GENTE, 'José Luis'),
        seg('Para cuándo', CUANDO, 'Viernes 18'),
        area('Tarea', 'Contactar a Lucía Benítez'),
        area('Cómo o por qué', 'Vino para su boda en marzo, 120 invitados. Contacto: 415 555 0142. Llegó por chat.', opt=True, rows=4),
        seg('Prioridad', ['Alta', 'Normal', 'Baja'], 'Normal')], 'Crear tarea', 'Le llega a su Inicio, con el lead ligado.', under=40)


def lead_noaplica():
    return form('Formulario: lead que no aplica', 'No aplica para ventas', 'Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', [
        area('Por qué', '', 'Por ejemplo: ya le contestó Diana, o es un proveedor', opt=True)], 'Cerrar lead', under=330)


def lead_contacte():
    return form('Formulario: lead ya contactado', 'Ya lo contacté', 'Andrea Solís', 'Visita con cata para 6 personas el sábado.', [
        area('Qué pasó', '', 'Por ejemplo: le mandé precios por WhatsApp; quiere 3 cajas para el 20')], 'Guardar', under=330)


# ---------------- Tareas y Plan ----------------
def tarea():
    return form('Formulario: tarea nueva', 'Nueva', 'Tarea para alguien del equipo', '', [
        seg('De quién es', GENTE, 'José Luis'),
        seg('Para cuándo', CUANDO, 'Viernes 18'),
        area('Tarea', 'Enviar cotización a Casa Olmo', 'Qué tiene que pasar. Por ejemplo: agendar la visita del comprador a la bodega'),
        search('Cliente', 'Buscar la cuenta', 'Casa Olmo', opt=True),
        area('Cómo o por qué', '', 'El contexto que necesita para hacerla bien', opt=True),
        seg('Prioridad', ['Alta', 'Normal', 'Baja'], 'Normal'),
        text('Campaña', '', 'Por ejemplo: Reconectar clientes', opt=True)], 'Crear tarea', 'Le llega a su Inicio y a su correo.', under=40)


def compromiso():
    return form('Formulario: compromiso nuevo', 'Plan de 90 días', 'Nuevo compromiso', '', [
        seg('De quién es', ['Dirección'] + GENTE, 'Dirección'),
        date('Para cuándo', 'Jueves 31 de diciembre'),
        area('Compromiso', '', 'Qué va a quedar hecho'),
        area('Cómo se mide', '', 'El dato o la evidencia que dirá que se cumplió', opt=True),
        seg('Etapa', ['Esta semana', 'Diciembre', 'Enero', 'Febrero y marzo'], 'Diciembre'),
        seg('Quién lo ve', ['Solo yo', 'Todo el equipo'], 'Solo yo')], 'Guardar', under=40)


def compromiso_hecho():
    return form('Formulario: compromiso hecho', 'Marcar como hecho', 'Lista de restaurantes de lujo en San Miguel', 'José Luis · para el viernes 18. Se mide: 15 lugares con comprador.', [
        area('Qué quedó hecho y dónde se ve', '', 'Por ejemplo: acuerdo firmado; está en la carpeta de contratos')], 'Marcar hecho', under=300)


def lunes_numero():
    return form('Formulario: número de la revisión', 'Actualizar', 'Distribuidores nuevos con pedido', 'Meta: 3 al 31 de enero.', [
        num('Valor de hoy', '1', 'de 3', hint='Este número se captura a mano en la revisión, hasta que Spark lo pueda calcular.')], 'Guardar', under=380)


def meta():
    return form('Formulario: meta nueva', 'Promociones y estrategia', 'Nueva meta', '', [
        text('Meta', '', 'Por ejemplo: 40 cuentas con copeo al cierre de 2027'),
        area('Cómo se mide y para cuándo', ''),
        text('Liga al documento', '', 'https://', opt=True, kind='url'),
        num('Año', '2027'),
        seg('Quién lo ve', ['Solo administradores', 'Todo el equipo'], 'Solo administradores')], 'Guardar', under=120)


def promo():
    return form('Formulario: promoción nueva', 'Promociones y estrategia', 'Nueva promoción', '', [
        text('Promoción', '', 'Por ejemplo: 6 + 1 en Mosaico Blanco'),
        text('La oferta en una línea', '', '1 botella sin costo por cada 6 de la misma etiqueta'),
        area('Condiciones completas', '', 'Etiquetas, vigencia, cómo se valida', opt=True),
        file('Documento original', opt=True, hint='PDF, hasta 1.5 MB.'),
        text('A quién aplica', '', 'Restaurantes de San Miguel, distribuidores, todos', opt=True),
        date('Empieza', '', opt=True),
        date('Termina', '', opt=True),
        text('Quién la autorizó', 'Eric'),
        date('Fecha de autorización', 'Hoy, 16 de diciembre'),
        seg('Quién la ve', ['Todo el equipo', 'Solo administradores'], 'Todo el equipo')], 'Guardar', under=40)


def promo_doc():
    return form('Formulario: documento de una promoción', 'Bonificación 8%', 'Adjuntar el documento original', '', [
        file('Documento', hint='PDF, PNG o JPG, hasta 1.5 MB.')], 'Guardar', under=420)


# ---------------- Eventos ----------------
def evento_pedir():
    return form('Formulario: pedir un evento', 'Nuevo', 'Pedir un evento', 'Pídelo con 15 días de anticipación.', [
        text('Evento', 'Cata para el piso de Casa Olmo', 'Por ejemplo: Aire Tinto, Val’Quirico'),
        select('Qué es', 'Cata o cena maridaje'),
        date('Fecha', 'Jueves 7 de enero'),
        text('Ciudad', 'Querétaro', opt=True),
        text('Quién surte ahí', 'La bodega, directo', 'Distribuidor, o “nadie todavía”', opt=True),
        area('Para qué vamos', 'Que el piso venda por copa el Chenin Blanc y el Rosado.', 'Qué cuentas o distribuidores queremos abrir o cuidar'),
        area('A quién vamos a ver, con nombre', '14 meseros y 2 capitanes. Lucía Ferrer, gerente.', 'Compradores, sommeliers, distribuidores', opt=True),
        money('Costo: lugar, viaje, hotel', '0', opt=True),
        num('Botellas que pides', '8', 'botellas'),
        money('Venta que esperas en 60 días', '18,000'),
        box('<b>Pasa el filtro.</b> Cuesta $2,400 con el vino a $300 por botella. La venta esperada es 7.5 veces el costo; el mínimo es 3.')],
        'Enviar solicitud', 'Dirección contesta en 2 días.', under=40)


def evento_autorizar():
    return form('Formulario: autorizar un evento', 'José Luis · jueves 7 de enero', 'Autorizar la cata para el piso de Casa Olmo', 'Pide 8 botellas y $0 de gasto. Venta esperada: $18,000.', [
        num('Botellas autorizadas', '8', 'botellas'),
        money('Gasto autorizado', '0'),
        area('Condiciones', '', 'Por ejemplo: va con el distribuidor; cierre en 7 días', opt=True)], 'Autorizar', 'Las botellas salen como pedido en $0 en Zoho.', under=150)


def evento_no():
    return form('Formulario: no autorizar un evento', 'Carlos · martes 12 de enero', 'No autorizar la capacitación en Ópalo', '12 botellas y $3,600. Venta esperada: $42,000.', [
        area('Por qué no', '')], 'No autorizar', 'Carlos lo ve en su Inicio con tu motivo.', icon=None, under=300)


def evento_cerrar():
    return form('Formulario: cerrar un evento', 'Cerrar evento', 'Capacitación en Hacienda Tres Cruces', 'Fue el 4 de diciembre. 6 botellas autorizadas.', [
        num('Contactos nuevos con nombre', '9'),
        num('Cuentas que ya compraron', '1'),
        num('Botellas usadas', '6', 'botellas'),
        money('Venta a la fecha', '10,700'),
        area('Qué pasó y qué sigue', '', 'Con quién hablaste, qué pidieron, siguiente paso y fecha', rows=4)],
        'Cerrar evento', 'Registra también cada contacto en su cuenta. La venta se actualiza a los 60 días; sin cierre no se autoriza el siguiente evento.', under=40)


# ---------------- Buzón y Recursos ----------------
def pregunta():
    return form('Formulario: pregunta nueva', 'Buzón', 'Nueva pregunta', '', [
        seg('Para quién', GENTE, 'Carlos'),
        area('Pregunta', '', 'Lo que necesitas saber'),
        seg('Para cuándo', CUANDO, 'Viernes 18')], 'Preguntar', 'Le llega a su Buzón. Sin respuesta, aparece en la revisión del lunes.', under=200)


def material():
    return form('Formulario: agregar material', 'Recursos', 'Agregar material', 'Por ahora son ligas: Drive, un PDF o una carpeta de fotos.', [
        text('Título', '', 'Por ejemplo: Lista de precios restaurantes 2027'),
        text('Liga', '', 'https://', kind='url'),
        select('Categoría', 'Listas de precios'),
        text('Nota corta', '', '', opt=True)], 'Agregar', under=180)


# ---------------- Registrar contacto, with "Más detalles" open ----------------
def registrar_mas():
    title, html = fp.registrar()
    m = re.search(r'<button type="button" style="align-self: flex-start;[^>]*>.*?Más detalles: tipo de visita, etapa, botellas, tiempo</button>', html, re.S)
    assert m
    abierto = (f'<button type="button" aria-expanded="true" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: {INK}; font-weight: 650; '
               f'display: inline-flex; align-items: center; gap: 6px; text-align: left;"><span style="display: inline-flex; transform: rotate(180deg);">{ic("down", 18)}</span>Menos detalles</button>'
               + select('Qué fue', 'Cata / prueba de vino')
               + seg('Etapa de la cuenta', ['Sin cambio', 'Contacto inicial', 'En proceso', 'Catalogado', 'Compra regular'], 'Sin cambio')
               + num('Botellas al mes que podría comprar', '', 'botellas', 'Tu estimado', opt=True)
               + num('Tiempo que te tomó, con el traslado', '', 'min', '5', opt=True, hint='Si lo dejas vacío, Spark pone 5 min por un mensaje.')
               + seg('Envíos pausados por cobranza', ['No', 'Sí, hasta que paguen'], 'No'))
    return 'Registrar contacto con más detalles, etapa 0', html[:m.start()] + abierto + html[m.end():]
