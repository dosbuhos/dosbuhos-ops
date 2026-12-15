from lib import *

NAV = ['Inicio', 'Cuentas', 'Prospectos', 'Ventas', 'Plan', 'Recursos']


def top(active):
    nav = ''.join(f'<a href="#" {"aria-current=\"page\" " if n == active else ""}style="min-height: 60px; display: inline-flex; align-items: center; '
                  f'padding: 0 2px; border-bottom: 3px solid {BANDTXT if n == active else "transparent"}; color: {BANDTXT if n == active else "#b9b2a4"}; '
                  f'font-weight: {700 if n == active else 550}; text-decoration: none; white-space: nowrap;">{n}</a>' for n in NAV)
    return (f'<header style="background: {TOP}; color: {BANDTXT}; display: flex; align-items: center; flex-wrap: wrap; gap: 8px 28px; padding: 0 24px; min-height: 60px;">'
            f'{logo(22)}<nav style="display: flex; gap: 22px; flex: 1; overflow-x: auto;">{nav}</nav>'
            f'<div style="display: flex; align-items: center; gap: 6px;">{icon_btn("search", "Buscar cuenta")}{icon_btn("inbox", "Buzón", 4)}'
            f'<button type="button" style="min-height: 40px; padding: 0 14px; border-radius: 10px; border: 0; background: {ACC}; color: #fff; font-weight: 650; display: inline-flex; align-items: center; gap: 6px;">{ic("plus", 18)}Registrar contacto</button>'
            f'<span style="margin-left: 8px; font-size: 13.5px; color: #b9b2a4; white-space: nowrap;">Eric · Dirección</span></div></header>')


def band(title, sub_tabs, active_sub, stats, right='', kicker=''):
    k = f'<p style="font-size: 14px; color: {BANDMUTED};">{kicker}</p>' if kicker else ''
    st = ''.join(f'<div style="flex: 1 1 200px; min-width: 0;">{s}</div>' for s in stats)
    t = tabs(sub_tabs, active_sub, dark=True) if sub_tabs else ''
    return (f'<section style="background: {BAND}; color: {BANDTXT};"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 24px; display: flex; flex-direction: column; gap: 16px;">'
            f'<div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px;"><div>{k}{serif_h1(title, 40)}</div>{right}</div>'
            f'{t}<div style="display: flex; flex-wrap: wrap; gap: 20px 40px; border-top: 1px solid #5c5b57; padding-top: 16px;">{st}</div></div></section>')


def wrap(inner):
    return f'<main style="max-width: 1366px; margin: 0 auto; padding: 24px 32px 48px;">{inner}</main>'


def split(left, right):
    return (f'<div style="display: flex; flex-wrap: wrap; gap: 28px; align-items: flex-start;">'
            f'<div style="flex: 999 1 560px; min-width: 0;">{left}</div><div style="flex: 1 1 380px; min-width: 0;">{right}</div></div>')


def person_filter(active='Equipo'):
    return status_tabs([(n, c, 'n') for n, c in [('Equipo', ''), ('José Luis', ''), ('Carlos', ''), ('Daniel', '')]], active)


def th(cells, aligns=None):
    aligns = aligns or ['left'] * len(cells)
    return '<tr>' + ''.join(f'<th scope="col" style="text-align: {a}; font-size: 13px; font-weight: 650; color: {MUTED}; padding: 10px 12px 10px 0; border-bottom: 1px solid {RULE}; white-space: nowrap;">{c}</th>' for c, a in zip(cells, aligns)) + '</tr>'


def tr(cells, aligns=None, sel=False, key=''):
    # key: which record this row is, for the live app (data-k). The sample passes none, so no frame carries it.
    aligns = aligns or ['left'] * len(cells)
    bg = f'background: {ACCT};' if sel else ''
    dk = f' data-k="{key}"' if key else ''
    return f'<tr{dk} style="{bg}">' + ''.join(f'<td style="text-align: {a}; padding: 12px 12px 12px 0; border-bottom: 1px solid {RULE}; vertical-align: top;">{c}</td>' for c, a in zip(cells, aligns)) + '</tr>'


def table(head, rows, aligns=None):
    return (f'<div style="overflow-x: auto;"><table style="width: 100%; border-collapse: collapse; font-size: 14.5px;">'
            f'<thead>{th(head, aligns)}</thead><tbody>{"".join(rows)}</tbody></table></div>')


def card(inner):
    return f'<aside style="border: 1px solid {RULE}; border-radius: 14px; background: {CARD}; padding: 20px; display: flex; flex-direction: column; gap: 16px;">{inner}</aside>'


def nm(name, sub=''):
    s = f'<div style="font-size: 13px; color: {MUTED};">{sub}</div>' if sub else ''
    return f'<a href="#" style="color: {INK}; font-weight: 700; text-decoration: none;">{name}</a>{s}'


def pbar(pct, pace, w=160):
    return f'<div style="width: {w}px; max-width: 100%; margin-top: 6px;">{bar(pct, pace, ACC, RULE, 6, INK)}</div>'


def urg_item(title, sub, tag, action):
    return (f'<div style="display: flex; gap: 14px; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid #e3c6bd;">'
            f'<div style="padding-top: 2px;">{tag}</div><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{title}</p>'
            f'<p style="font-size: 14px; color: {MUTED};">{sub}</p></div>{action}</div>')


def urg_block(title, n, items):
    return (f'<section style="border: 1px solid #e3c6bd; background: {REDT}; border-radius: 14px; padding: 14px 18px 4px;">'
            f'<h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">{title} {chip(str(n), "r")}</h2>{"".join(items)}</section>')


def lnk(t):
    return f'<a href="#" style="font-weight: 650; white-space: nowrap; min-height: 44px; display: inline-flex; align-items: center;">{t}</a>'


# ---------------- Inicio (Dirección) ----------------
def inicio():
    b = band('Miércoles 16 de diciembre', None, None, [
        stat('Venta de diciembre', '$268,400', '64% de $420,000. Ritmo: 57%, vamos $28,400 arriba', 64, 57),
        stat('Contactos esta semana', '42 <span style="font-size: 17px; color: #c9c4b7;">de 90</span>', 'Al miércoles el ritmo pide 54. Semana pasada: 87', 47, 60),
        stat('CRM de la semana', '1 de 3', 'al día. José Luis: 2 sin fecha. Daniel: 3 vencidas. Cierra el lunes 21', None, None, link='Ver a cada uno'),
        stat('Leads sin dueño', '3', 'El más viejo llegó hace 4 días. Semana pasada: 1', None, None, link='Abrir Leads'),
    ], kicker='Hola, Eric')
    urg = urg_block('Urgente', 4, [
        urg_item('Daniel: 3 cuentas vencidas y 9 contactos de 18', 'Si el lunes sigue así, su semana cuesta 5% de la comisión de diciembre.', chip('CRM', 'r'), lnk('Ver su cartera')),
        urg_item('Lead sin dueño: Grupo Montaña, Monterrey', 'Restaurantes en San Pedro, piden lista de precios para 4 locales. Valor estimado $38,000.', chip('4 días', 'r'), lnk('Asignar')),
        urg_item('2 eventos por autorizar', 'Cata en Casa Olmo (José Luis) y capacitación en Ópalo (Carlos).', chip('Eventos', 'a'), lnk('Revisar')),
        urg_item('Compromiso vencido: lista de precios 2027', 'Plan de 90 días. Era para el 15 de diciembre.', chip('1 día', 'a'), lnk('Abrir el plan')),
    ])
    rows = [
        tr([nm('José Luis', 'San Miguel, Bajío, Querétaro'), f'<span class="num" style="font-weight: 700;">14</span> <span style="color: {MUTED};">de 18 al ritmo</span>{pbar(47, 60)}',
            f'<span class="num" style="font-weight: 700;">$112,300</span> <span style="color: {MUTED};">70%</span>{pbar(70, 57)}', chip('Faltan 2 fechas', 'a'), chip('78', 'g'), '1']),
        tr([nm('Carlos', 'CDMX, Monterrey'), f'<span class="num" style="font-weight: 700;">19</span> <span style="color: {MUTED};">de 18 al ritmo</span>{pbar(63, 60)}',
            f'<span class="num" style="font-weight: 700;">$121,700</span> <span style="color: {MUTED};">68%</span>{pbar(68, 57)}', chip('Al día', 'g'), chip('84', 'g'), '0']),
        tr([nm('Daniel', 'CDMX, cuentas de Ópalo'), f'<span class="num" style="font-weight: 700;">9</span> <span style="color: {MUTED};">de 18 al ritmo</span>{pbar(30, 60)}',
            f'<span class="num" style="font-weight: 700;">$34,400</span> <span style="color: {MUTED};">43%</span>{pbar(43, 57)}', chip('3 vencidas', 'r'), chip('61', 'a'), '2']),
    ]
    team = (f'<section style="margin-top: 28px;">{h2("El equipo esta semana", lnk("Abrir la revisión del lunes"))}'
            + table(['Persona', 'Contactos', 'Venta del mes', 'CRM semanal', 'Calidad', 'Tareas vencidas'], rows, ['left', 'left', 'left', 'left', 'left', 'right']) + '</section>')

    def fe(t, who, acc, txt, src):
        return (f'<li style="padding: 11px 0; border-bottom: 1px solid {RULE};"><div style="display: flex; justify-content: space-between; gap: 8px;">'
                f'<span style="font-size: 13px; color: {MUTED};"><b style="color: {INK};">{who}</b> · {t}</span>{chip(src, "n", True)}</div>'
                f'<p style="font-weight: 650; margin-top: 2px;">{acc}</p><p style="font-size: 14px; color: {MUTED};">{txt}</p></li>')
    feed = card(f'''{h2('Ayer', '<span class="num" style="font-size: 14px; color: #655f56;">17 contactos · 2 pedidos</span>')}
<ul style="list-style: none; padding: 0; margin: -6px 0 0;">
{fe('Visita', 'Carlos', 'Bistró Lumbre, Roma Norte', 'Quieren el Chenin Blanc por copa desde enero. Cata el 22.', 'App')}
{fe('Pedido', 'José Luis', 'Rosa de Sal', '$13,600 · Tinto Joven y Rosado.', 'Zoho')}
{fe('WhatsApp', 'Daniel', 'Pulquería Lirio', 'Le gustó el Rosado; manda pedido la próxima semana.', 'Hoja')}
{fe('Llamada', 'Carlos', 'Norvin, Monterrey', 'Acepta la cata para restaurantes en enero; propone el 21.', 'App')}
{fe('Visita', 'José Luis', 'Cantina Los Arcos', 'Pidieron Rosado para Navidad, falta confirmar cajas.', 'Hoja')}
</ul>{lnk('Ver los 17')}''')
    left = urg + team
    body = top('Inicio') + b + wrap(split(left, feed))
    return doc('Inicio de Dirección, propuesta', body, 1366, 1180, page=True)


# ---------------- Seguimiento con ficha (Dirección) ----------------
def seguimiento():
    b = band('Cuentas', ['Seguimiento', 'Cartera', 'Cobranza'], 'Seguimiento', [
        stat('Cuentas del equipo', '75', 'José Luis 26 · Carlos 31 · Daniel 18', None, None, link='Ver la cartera'),
        stat('Vencidas', '7', 'Semana pasada: 4. La más vieja: 16 días', None, None, link='Por qué cuentan'),
        stat('Sin próxima fecha', '5', 'Cuentan para la regla del lunes', None, None, link='Ver la regla'),
        stat('Contactadas en 30 días', '68 <span style="font-size: 17px; color: #c9c4b7;">de 75</span>', '91%. Noviembre: 84%', 91, None),
    ])
    filt = (f'<div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 14px;">{person_filter()}'
            f'<span style="width: 1px; height: 28px; background: {RULE};"></span>'
            f'{status_tabs([("Vencidas", 7, "r"), ("Al día", 63, "g"), ("Sin fecha", 5, "a"), ("Todas", 75, "n")], "Vencidas")}</div>')
    R = [('Hotel Piedra Viva', 'José Luis', 'Catalogado', 'hace 16 días · Visita', 'Llevar muestras del Tempranillo Gran Reserva.', 'Vencida 9 días', True),
         ('Taquería Bruma', 'Daniel', 'Contacto inicial', 'hace 14 días · WhatsApp', 'Mandar la carta de vinos sugerida.', 'Vencida 7 días', False),
         ('Cantina Los Arcos', 'José Luis', 'Compra regular', 'hace 12 días · Visita', 'Confirmar Rosado para Navidad.', 'Vencida 4 días', False),
         ('Café Mareas', 'Daniel', 'En proceso', 'hace 5 días · WhatsApp', 'Volver a intentar; no contestó.', 'Vencida 3 días', False),
         ('Comedor Arena', 'Daniel', 'Catalogado', 'hace 11 días · Llamada', 'Cobrar factura de noviembre.', 'Vencida 2 días', False),
         ('Hacienda Tres Cruces', 'José Luis', 'Compra regular', 'hace 8 días · Llamada', 'Cerrar el vino de la boda del 9 de enero.', 'Vencida 1 día', False),
         ('Mesón Tula, Condesa', 'Carlos', 'Catalogado', 'hace 9 días · Llamada', 'Enviar cotización de Chenin Blanc por caja.', 'Vencida 1 día', False)]
    rows = [tr([nm(a), p, e, f'<span style="color: {MUTED};">{u}</span>', s, chip(d, 'r')], sel=sel) for a, p, e, u, s, d, sel in R]
    tbl = table(['Cuenta', 'Vendedor', 'Etapa', 'Último contacto', 'Siguiente paso', 'Próximo contacto'], rows)
    left = filt + f'<p style="font-size: 13.5px; color: {MUTED}; margin-bottom: 4px;">La más atrasada primero.</p>' + tbl
    right = card(f'''<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">José Luis · San Miguel</p>
<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">Hotel Piedra Viva</h2>
<p style="font-size: 14px; color: {MUTED};">Catalogado · Mariana Ruiz, compras</p></div>{icon_btn('x', 'Cerrar', color=INK)}</div>
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn('WhatsApp', 'wa', 'sec')}{btn('Llamar', 'tel', 'sec')}{btn('Registrar contacto', 'plus')}</div>
<div style="padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid #e3c6bd;"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; font-weight: 700; color: {RED};">Siguiente paso</span>{chip('Vencido desde el 7 dic', 'r')}</div>
<p style="margin-top: 6px; font-weight: 600;">Llevar muestras del Tempranillo Gran Reserva para la carta de invierno.</p></div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; padding: 12px 0;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Venta 2026</p><p class="num" style="font-size: 19px; font-weight: 700;">$186,400</p><p style="font-size: 12.5px; color: {GRN}; font-weight: 650;">+22% vs 2025</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Último pedido</p><p class="num" style="font-size: 19px; font-weight: 700;">$14,800</p><p style="font-size: 12.5px; color: {MUTED};">2 dic</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Botellas al mes</p><p class="num" style="font-size: 19px; font-weight: 700;">36</p><p style="font-size: 12.5px; color: {MUTED};">6 meses</p></div></div>
<div>{h2('Historial')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">
<li style="padding: 9px 0; border-bottom: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED};">30 nov · Visita · José Luis</p><p style="font-size: 14.5px;">Quieren un tinto con más cuerpo para el menú de invierno; pidieron muestras.</p></li>
<li style="padding: 9px 0; border-bottom: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED};">2 dic · Pedido · Zoho</p><p style="font-size: 14.5px;">$14,800 · 24 Chenin Blanc, 12 Rosado</p></li>
<li style="padding: 9px 0; border-bottom: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED};">18 nov · WhatsApp · José Luis</p><p style="font-size: 14.5px;">El Rosado se vende bien en la terraza.</p></li></ul>{lnk('Ver los 14 contactos')}</div>
<button type="button" style="align-self: flex-start; min-height: 44px; border: 0; background: transparent; padding: 0; font-weight: 650; color: {INK}; display: inline-flex; gap: 6px; align-items: center;">{ic('plus', 18)}Hacerle una tarea a José Luis</button>''')
    body = top('Cuentas') + b + wrap(split(left, right))
    return doc('Seguimiento con la ficha abierta, propuesta', body, 1366, 1080, page=True)


# ---------------- Revisión del lunes ----------------
def lunes():
    b = band('Revisión del lunes', ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'], 'Revisión del lunes', [
        stat('Venta de noviembre y diciembre', '$783,600', 'Meta: $1,000,000 al 31 dic. Ritmo: 76%', 78, 76),
        stat('Registro al corriente', '2 de 3', 'Meta: 3 de 3 al 31 dic', 67, None),
        stat('Vencido de más de 90 días', '$186,000', 'Meta: menos de $100,000. Hace un mes: $243,300', None, None),
        stat('Distribuidores nuevos con pedido', '1 de 3', 'Meta al 31 ene', 33, None),
        stat('San Miguel, lugares de primer nivel', '6 de 9', 'Meta al 28 feb', 67, None),
    ], right=arrows('Semana del 14 al 20 dic'))
    pts = [('Daniel se está quedando atrás', 'Revisar con él sus 3 cuentas vencidas y acordar 6 contactos diarios esta semana.', 'Eric y Daniel'),
           ('Norvin acepta la cata en Monterrey', 'Confirmar el 21 de enero y que Carlos invite a 8 restaurantes de San Pedro.', 'Carlos'),
           ('Nube Baja pide propuesta de carta', 'José Luis entrega la propuesta antes del viernes; Diane revisa los vinos.', 'José Luis'),
           ('3 cuentas pidieron en noviembre y no en diciembre', 'Café Arriero, Vinoteca Salto y Mercado 33: llamada esta semana.', 'José Luis'),
           ('Catas virtuales de Carlos', 'Faltan los 3 vinos y los envíos; la primera es el 18.', 'Carlos')]
    junta = (f'<section style="border: 1px solid {RULE}; border-radius: 14px; background: {CARD}; padding: 16px 20px 6px;">'
             f'{h2("Para la junta", f"<span style=\"font-size: 13.5px; color: {MUTED};\">Lo preparó Spark el martes 7:30 con los contactos de la semana</span>")}'
             + '<ol style="margin: 6px 0 0; padding: 0; list-style: none;">' + ''.join(
                 f'<li style="display: flex; gap: 14px; padding: 11px 0; border-bottom: 1px solid {RULE};"><span class="num" style="width: 26px; height: 26px; border-radius: 50%; background: {ACC}; color: #fff; font-weight: 700; font-size: 13.5px; display: grid; place-items: center; flex: none;">{i+1}</span>'
                 f'<div style="flex: 1;"><p style="font-weight: 700;">{t}</p><p style="font-size: 14.5px; color: {MUTED};">{a}</p></div><span style="font-size: 13.5px; font-weight: 650; white-space: nowrap;">{q}</span></li>'
                 for i, (t, a, q) in enumerate(pts)) + '</ol></section>')
    rows = [
        tr([nm('José Luis'), '<span class="num"><b>31</b> de 30</span>', chip('Al día', 'g'), '<span class="num"><b>78</b></span> <span style="color: #655f56;">Notas claras; faltan siguientes pasos con fecha</span>', '<span class="num" style="white-space: nowrap;">$112,300 · +$20,900</span>', '1 de 2', '1']),
        tr([nm('Carlos'), '<span class="num"><b>34</b> de 30</span>', chip('Al día', 'g'), '<span class="num"><b>84</b></span> <span style="color: #655f56;">Buen detalle de cada cata</span>', '<span class="num" style="white-space: nowrap;">$121,700 · +$18,800</span>', '2 de 2', '0']),
        tr([nm('Daniel'), '<span class="num"><b>22</b> de 30</span>', chip('No al día · 5%', 'r'), '<span class="num"><b>61</b></span> <span style="color: #655f56;">Muchos "no contestó" sin siguiente paso</span>', '<span class="num" style="white-space: nowrap;">$34,400 · −$11,300</span>', '0 de 2', '2']),
    ]
    per = (f'<section style="margin-top: 26px;">{h2("Cada persona, semana pasada")}'
           + table(['Persona', 'Contactos', 'CRM semanal', 'Calidad de los contactos', 'Diciembre vs ritmo', 'Capacitaciones del mes', 'Tareas vencidas'], rows,
                   ['left', 'left', 'left', 'left', 'left', 'left', 'right']) + '</section>')

    def ci(t, w, d, k):
        return f'<li style="display: flex; justify-content: space-between; gap: 12px; padding: 11px 0; border-bottom: 1px solid {RULE};"><div><p style="font-weight: 650;">{t}</p><p style="font-size: 13.5px; color: {MUTED};">{w}</p></div>{chip(d, k)}</li>'
    right = (urg_block('Compromisos vencidos', 3, [
        urg_item('Lista de precios 2027', 'Dirección · Se mide: lista en Materiales', chip('1 día', 'r'), ''),
        urg_item('Reglas de custodia firmadas por cada vendedor', 'Dirección · Contador y abogado', chip('15 días', 'r'), ''),
        urg_item('Alta de Daniel en el registro de la hoja', 'Dirección', chip('15 días', 'r'), '')])
        + f'<section style="margin-top: 22px;">{h2("Vencen en siete días", "<span class=\"num\" style=\"font-size: 14px; color: #655f56;\">5</span>")}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">'
        + ci('Presupuesto 2027 por persona y plaza', 'Dirección', 'Vence hoy', 'a') + ci('Lista de restaurantes de lujo', 'José Luis', '18 dic', 'n')
        + ci('3 catas virtuales con vino enviado', 'Carlos', '18 dic', 'n') + ci('Propuesta de cierres de inicio de año', 'Carlos', '19 dic', 'n')
        + ci('Directorio completo', 'Los tres', '28 dic', 'n') + f'</ul>{lnk("Abrir el plan")}</section>')
    body = top('Plan') + b + wrap(split(junta + per, right))
    return doc('Revisión del lunes, propuesta', body, 1366, 1240, page=True)


# ---------------- Ventas del mes (Dirección) ----------------
def ventas():
    def pr(n, v, m, pct, d):
        col = GRN if d.startswith('+') else RED
        return (f'<div style="display: grid; grid-template-columns: 80px minmax(0, 1fr) minmax(150px, 240px); gap: 14px; align-items: center;">'
                f'<span style="font-weight: 650;">{n}</span>{bar(pct, 57, ROSE, "#5c5b57", 10, BANDTXT)}'
                f'<span class="num" style="font-size: 14px;"><b>{v}</b> <span style="color: {BANDMUTED};">de {m} · {d}</span></span></div>')
    persons = (f'<div style="flex: 2 1 520px; display: flex; flex-direction: column; gap: 12px;"><span style="font-size: 13px; color: {BANDMUTED}; font-weight: 600;">Cada persona contra su meta (la raya es el ritmo del mes)</span>'
               + pr('José Luis', '$112,300', '$160,000', 70, '+$20,900') + pr('Carlos', '$121,700', '$180,000', 68, '+$18,800') + pr('Daniel', '$34,400', '$80,000', 43, '−$11,300') + '</div>')
    b = (f'<section style="background: {BAND}; color: {BANDTXT};"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 24px; display: flex; flex-direction: column; gap: 16px;">'
         f'<div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px;">{serif_h1("Diciembre 2026", 40)}{arrows("")}</div>'
         f'{tabs(["Ventas del mes", "Semanas", "Copeo", "Efectividad"], "Ventas del mes", dark=True)}'
         f'<div style="display: flex; flex-wrap: wrap; gap: 24px 48px; border-top: 1px solid #5c5b57; padding-top: 16px;">'
         f'<div style="flex: 1 1 280px;">{stat("Vendido al 16 de diciembre", "$268,400", "64% de $420,000. Ritmo: 57%, vamos $28,400 arriba. Diciembre 2025 a la misma fecha: $241,300 (+11%)", 64, 57)}</div>'
         f'{persons}</div></div></section>')
    sin = urg_block('Por resolver: sin pedido este mes', 6, [
        urg_item('Café Arriero · José Luis', 'Último pedido 12 nov · $8,400', chip('34 días', 'a'), lnk('Abrir')),
        urg_item('Vinoteca Salto · José Luis', 'Último pedido 6 nov · $12,900', chip('40 días', 'a'), lnk('Abrir')),
        urg_item('Comedor Arena · Daniel', 'Último pedido 30 oct · $9,700. Factura de noviembre sin cobrar.', chip('47 días', 'r'), lnk('Abrir')),
    ]) + lnk('Ver las 6')
    O = [('15 dic', 'Rosa de Sal', 'José Luis', 13600), ('15 dic', 'Bistró Lumbre', 'Carlos', 16900), ('14 dic', 'Cantina Los Arcos', 'José Luis', 8700),
         ('12 dic', 'Grupo Pinar Polanco', 'Carlos', 27400), ('11 dic', 'Hacienda Tres Cruces', 'José Luis', 21600), ('10 dic', 'Taquería Bruma', 'Daniel', 6300),
         ('9 dic', 'Terraza Nopal', 'José Luis', 7900), ('9 dic', 'Ópalo · reposición CDMX', 'Daniel', 28100)]
    rows = [tr([f'<span class="num" style="color: {MUTED};">{d}</span>', nm(a), p, f'<span class="num" style="font-weight: 650;">${v:,}</span>'], ['left', 'left', 'left', 'right']) for d, a, p, v in O]
    ped = (f'<section style="margin-top: 26px;">{h2("Pedidos del mes", "<span class=\"num\" style=\"font-size: 14px; color: #655f56;\">31 pedidos · el más reciente primero</span>")}'
           + table(['Fecha', 'Cuenta', 'Vendedor', 'Monto sin IVA'], rows, ['left', 'left', 'left', 'right']) + lnk('Ver los 31') + '</section>')
    wk = [('1 al 6 dic', 112600), ('7 al 13 dic', 104100), ('14 al 16 dic', 51700)]
    week = card(f'{h2("Por semana")}' + ''.join(
        f'<div style="display: grid; grid-template-columns: 96px 1fr 76px; gap: 10px; align-items: center; font-size: 14px;"><span style="color: {MUTED};">{a}</span>{bar(round(v / 112600 * 100), color=ACC, h=10)}<span class="num" style="text-align: right; font-weight: 650;">${v:,}</span></div>' for a, v in wk)
        + f'<p style="font-size: 13px; color: {MUTED};">La semana en curso va en 3 de 5 días.</p>'
        + f'<div style="border-top: 1px solid {RULE}; padding-top: 14px;">{h2("Por plaza")}</div>' + ''.join(
        f'<div style="display: grid; grid-template-columns: 96px 1fr 76px; gap: 10px; align-items: center; font-size: 14px;"><span style="color: {MUTED};">{a}</span>{bar(round(v / 156100 * 100), color=ACC, h=10)}<span class="num" style="text-align: right; font-weight: 650;">${v:,}</span></div>'
        for a, v in [('CDMX', 156100), ('San Miguel', 89600), ('Querétaro', 22700)]))
    body = top('Ventas') + b + wrap(split(sin + ped, week))
    return doc('Ventas del mes de Dirección, propuesta', body, 1366, 1250, page=True)


# ---------------- Leads entrantes ----------------
def leads():
    b = band('Prospectos', ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores'], 'Leads entrantes', [
        stat('Sin dueño', '3', 'Semana pasada: 1. El más viejo: 4 días', None, None, link='Por qué importa'),
        stat('En proceso', '4', 'Con alguien del equipo', None, None, link='Ver'),
        stat('Valor estimado abierto', '$71,400', 'De los 5 sin avance; lo estima Tito', None, None),
        stat('Primera respuesta', '1.8 días', 'Promedio de diciembre. Noviembre: 3.2', None, None),
    ])
    filt = f'<div style="margin-bottom: 14px;">{status_tabs([("Sin avance", 5, "r"), ("En proceso", 4, "a"), ("Cerrados", 12, "g"), ("Todos", 21, "n")], "Sin avance")}</div>'
    L = [('hace 4 días', 'Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro, Monterrey.', 'Correo', '$38,000', chip('Sin dueño', 'r'), True),
         ('hace 2 días', 'Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', 'Chat', '$18,000', chip('Sin dueño', 'r'), False),
         ('ayer', 'Hotel Faro Azul', 'Distribución en Puerto Vallarta; preguntan por precio de mayoreo.', 'Correo', '$9,500', chip('De Carlos', 'a'), False),
         ('ayer', 'Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', 'Chat', '$4,200', chip('Sin dueño', 'r'), False),
         ('hoy', 'Andrea Solís', 'Reservar visita con cata para 6 personas el sábado.', 'Chat', '$1,700', chip('De José Luis', 'a'), False)]
    rows = [tr([f'<span style="color: {MUTED}; white-space: nowrap;">{a}</span>', nm(n, q), c, f'<span class="num">{v}</span>', o], ['left', 'left', 'left', 'right', 'left'], sel=s) for a, n, q, c, v, o, s in L]
    left = filt + f'<p style="font-size: 13.5px; color: {MUTED}; margin-bottom: 4px;">El más viejo primero.</p>' + table(['Llegó', 'Quién y qué pide', 'Por', 'Valor', 'Dueño'], rows, ['left', 'left', 'left', 'right', 'left'])
    right = card(f'''<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Correo · llegó el sábado 12, 18:40</p>
<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">Grupo Montaña</h2>
<p style="font-size: 14px; color: {MUTED};">Rodrigo Treviño, director de compras · Monterrey</p></div>{icon_btn('x', 'Cerrar', color=INK)}</div>
<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn('Correo', 'mail', 'sec')}{btn('Llamar', 'tel', 'sec')}{btn('Asignar a Carlos', 'users')}</div>
<div><p style="font-size: 13px; font-weight: 700; color: {MUTED};">Qué pide</p><p>Lista de precios y condiciones para 4 restaurantes en San Pedro. Les interesan blancos para copeo y un tinto de guarda para la carta.</p></div>
<div style="padding: 12px 14px; border-radius: 12px; background: {ACCT};"><p style="font-size: 13px; font-weight: 700; color: {ACC};">Qué hacer</p>
<p style="margin-top: 4px;">Asignarlo a Carlos: entra en la iniciativa de Monterrey con Norvin. Mandar lista de precios hoy y proponer la cata del 21 de enero.</p></div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid {RULE}; padding-top: 12px;">
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">$38,000</p><p style="font-size: 12.5px; color: {MUTED};">primer pedido</p></div>
<div><p style="font-size: 12.5px; color: {MUTED}; font-weight: 600;">Sin respuesta</p><p class="num" style="font-size: 19px; font-weight: 700; color: {RED};">4 días</p><p style="font-size: 12.5px; color: {MUTED};">la meta es 1 día</p></div></div>
<div style="display: flex; gap: 16px; flex-wrap: wrap;">{lnk('Ver el correo completo')}{lnk('Hacer tarea')}<a href="#" style="color: {MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">No aplica</a></div>''')
    body = top('Prospectos') + b + wrap(split(left, right))
    return doc('Leads entrantes, propuesta', body, 1366, 1000, page=True)
