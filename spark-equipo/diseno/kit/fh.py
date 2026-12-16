# Plan de 90 días made of initiatives (round of 16 Dec, approved): what Dirección wants to achieve, with why, how it is
# measured, by when and who carries it; its tasks are the asks of Lo que pide Dirección. Plan opens here; Promociones,
# Eventos and the Monday review follow. Every function takes the data it shows; the samples are the canvas frames (h_*).
from fl import *
from desk import band, split, card, lnk
from fd import pg, hint
from fd2 import lrow
from fn import d_drop, d_controles
from fv import ir, _vacio
from fs import card_vacia


def ini_fila(x):
    # x: k, nombre, estado and tono (its chip), porque, sig (the next task, said), tarde [what, tone] or None, lleva, limite,
    # h and t (tasks done and in all), sel. Tapping it opens its card.
    bg = f'background: {ACCT}; border-color: #e3c4cb;' if x['sel'] else f'background: transparent; border-color: {RULE};'
    pct = round(x['h'] / x['t'] * 100) if x['t'] else 0
    tarde = (f' <span style="color: {AMB if x["tarde"][1] == "a" else RED}; font-weight: 650;">· {x["tarde"][0]}</span>' if x['tarde'] else '')
    return (f'<button type="button" data-k="{x["k"]}" style="width: 100%; text-align: left; border: 1px solid; {bg} border-radius: 12px; padding: 14px 16px; color: {INK}; display: flex; flex-direction: column; gap: 8px;">'
            f'<span style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><span style="font-weight: 700; font-size: 16.5px;">{x["nombre"]}</span>{chip(x["estado"], x["tono"])}</span>'
            f'<span style="font-size: 14.5px; color: {MUTED}; line-height: 1.4;">{x["porque"]}</span>'
            f'<span style="display: grid; grid-template-columns: 1fr 150px; gap: 16px; align-items: center;">'
            f'<span style="font-size: 14px;"><span style="color: {MUTED};">Siguiente:</span> {x["sig"]}{tarde}</span>'
            f'<span><span class="num" style="display: block; font-size: 13px; color: {MUTED}; text-align: right; margin-bottom: 4px;">{x["h"]} de {x["t"]} tareas</span>{sbar(pct, None, ACC, RULE, 6)}</span></span>'
            f'<span style="font-size: 13.5px; color: {MUTED};">{x["lleva"]} · {x["limite"]}</span></button>')


def _tarea(t, line=True):
    # t: titulo, quien, cuando, hecha, chips [[text, tone]], k (the task, opens it)
    return (f'<div style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
            f'<span style="width: 22px; height: 22px; border-radius: 50%; flex: none; margin-top: 1px; display: grid; place-items: center; '
            f'{"background: " + GRN + "; color: #fff;" if t["hecha"] else "border: 2px solid #8d877b;"}">{ic("check", 14, "#fff", 2.4) if t["hecha"] else ""}</span>'
            + ir(f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 650; {"color: " + MUTED + "; text-decoration: line-through;" if t["hecha"] else ""}">{t["titulo"]}</p>'
                 f'<p style="font-size: 13.5px; color: {MUTED};">{t["quien"]} · {t["cuando"]}</p>'
                 + (f'<p style="display: flex; gap: 6px; margin-top: 6px;">{"".join(chip(c, k) for c, k in t["chips"])}</p>' if t['chips'] else '') + '</div>', t['ir'])
            + '</div>')


def ini_ficha(F, tel=False):
    # F: kicker, nombre, aviso [what, tone] or None, porque ('' when it was never written), datos [[label, value]], tareas,
    # cuenta (tasks done of all), admin (may ask, edit and hide), visible, resto (a link to the rest of its tasks, or '').
    T = F['tareas']
    cab = (f'<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{F["kicker"]}</p>'
           f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 28px; line-height: 1.12; margin-top: 2px;">{F["nombre"]}</h2></div>{"" if tel else icon_btn("x", "Cerrar", color=INK)}</div>')
    aviso = f'<div style="margin-top: -6px;">{chip(F["aviso"][0], F["aviso"][1])}</div>' if F['aviso'] else ''
    porque = (f'<div><p style="font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; letter-spacing: .04em;">Por qué</p>'
              + (f'<p style="margin-top: 4px;">{F["porque"]}</p>' if F['porque'] else f'<p style="margin-top: 4px; color: {AMB}; font-weight: 600;">Falta decir por qué importa. El equipo lo lee aquí.</p>') + '</div>')
    datos = '<div>' + ''.join(lrow(k, v) for k, v in F['datos']) + '</div>'
    tareas = (f'<div><p style="font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; letter-spacing: .04em;">Tareas · {F["cuenta"]}</p>'
              + (''.join(_tarea(t, i < len(T) - 1) for i, t in enumerate(T)) if T else _vacio('Todavía no tiene tareas. Pide la primera.'))
              + (ir(lnk(F['resto']), F['ir_resto']) if F['resto'] else '') + '</div>')
    botones = (f'<div style="display: flex; flex-direction: column; gap: 8px;">{btn("Pedir algo para esta iniciativa", "plus", "pri", True)}'
               f'<div style="display: flex; gap: 8px;">{btn("Editar" if F["porque"] else "Escribir su porqué", None, "sec", True)}{btn("Ocultar al equipo" if F["visible"] else "Mostrar al equipo", None, "sec", True)}</div></div>'
               if F['admin'] else '')
    return cab + aviso + porque + datos + tareas + botones


def plan90_comp(d):
    # d: titulo, kicker, pestanas, banda [[label, value, what it means, bar, pace, tone]], boton ('Nueva iniciativa' or ''),
    # controles [[label, chosen]], nota, filas (ini_fila), hechas [label, how many] or None, vacio, ficha (ini_ficha's data) or None,
    # compromisos [what, link] or [], buzon, quien, panel. hechas is [] when none are done.
    b = band(d['titulo'], d['pestanas'], 'Plan de 90 días', [d_stat(l, v, s, pct, pace, tone=k) for l, v, s, pct, pace, k in d['banda']],
             right=btn(d['boton'], 'plus', 'pri') if d['boton'] else '', kicker=d['kicker'])
    F = d['filas']
    left = (d_controles([d_drop(l + ':', v) for l, v in d['controles']]) + hint(d['nota'])
            + (f'<div style="display: flex; flex-direction: column; gap: 10px; margin-top: 6px;">{"".join(ini_fila(x) for x in F)}</div>' if F else _vacio(d['vacio']))
            + (f'<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid {RULE}; margin-top: 8px;">'
               f'<span style="font-weight: 650;">{d["hechas"][0]} <span class="num" style="color: {MUTED}; font-weight: 500;">{d["hechas"][1]}</span></span>{lnk("Ver")}</div>' if d['hechas'] else '')
            + (f'<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid {RULE};">'
               f'<span style="font-size: 14.5px; color: {MUTED};">{d["compromisos"][0]}</span>{ir(lnk("Abrir"), d["compromisos"][1])}</div>' if d['compromisos'] else ''))
    right = d['panel'] if d['panel'] else (card(ini_ficha(d['ficha'])) if d['ficha'] else card_vacia('Ninguna iniciativa elegida', 'Elige una de la lista para ver su porqué y sus tareas.'))
    return pg(d['titulo'], 'Plan', b, split(left, right), d['buzon'], d['quien'])


def plan90_tel(d):
    # d: pestanas, banda [[label, value, what it means, tone]], tarjetas (the person's initiatives) [k, nombre, estado, tono,
    # porque, sig, tarde or None, h, t, lleva, limite], nota, otros [[k, nombre, what]] (the rest of the team's), vacio, buzon.
    band_ = p_band(p_title('Plan'), p_tabs(d['pestanas'], d['pestanas'][0]),
                   p_stats(''.join(p_stat(l, v, s, tone=k, first=i == 0) for i, (l, v, s, k) in enumerate(d['banda'])), False), pb=8)

    def tarj(n):
        pct = round(n['h'] / n['t'] * 100) if n['t'] else 0
        return (f'<button type="button" data-k="{n["k"]}" style="width: 100%; text-align: left; color: {INK}; border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;">'
                f'<span style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><b style="font-size: 16.5px;">{n["nombre"]}</b>{chip(n["estado"], n["tono"])}</span>'
                f'<span style="font-size: 14.5px; color: {MUTED};">{n["porque"]}</span>'
                f'<span style="font-size: 14px;"><span style="color: {MUTED};">{n["quien_sig"]}</span> {n["sig"]}'
                + (f' <b style="color: {AMB if n["tarde"][1] == "a" else RED};">· {n["tarde"][0]}</b>' if n['tarde'] else '') + '</span>'
                f'<span style="display: flex; align-items: center; gap: 10px;"><span style="flex: 1;">{sbar(pct, None, ACC, RULE, 6)}</span>'
                f'<span class="num" style="font-size: 13px; color: {MUTED};">{n["h"]} de {n["t"]}</span></span>'
                f'<span style="font-size: 13.5px; color: {MUTED};">La lleva {n["lleva"]} · {n["limite"]}</span></button>')
    T = d['tarjetas']; O = d['otros']
    body = (f'<section style="padding: 16px 16px 0; display: flex; flex-direction: column; gap: 10px;">'
            + (''.join(tarj(n) for n in T) if T else _vacio(d['vacio']))
            + (f'<p style="font-size: 13.5px; color: {MUTED};">{d["nota"]}</p>' if d['nota'] else '') + '</section>'
            + (p_sec(d['otros_titulo'], p_count(str(len(O))), ''.join(f'<div data-k="{k}">{p_row(n, s, line=i < len(O) - 1)}</div>' for i, (k, n, s) in enumerate(O))) if O else ''))
    foot = p_foot(None, fab='Nueva iniciativa') if d['boton'] else p_foot(None)
    return 'Plan de 90 días', p_top(d['buzon']) + band_ + body + foot


def ini_hoja(F):
    return F['nombre'], p_sheet('Iniciativa', f'<div style="padding: 4px 16px 18px; display: flex; flex-direction: column; gap: 14px;"><div style="display: flex; justify-content: flex-end; margin: 0 -12px -18px 0;">{icon_btn("x", "Cerrar", color=INK)}</div>{ini_ficha(F, True)}</div>', 56)


# ---------------- Samples: the canvas frames ----------------
def _ini(k, nombre, estado, tono, porque, sig, tarde, lleva, limite, h, t, sel=False):
    return {'k': k, 'nombre': nombre, 'estado': estado, 'tono': tono, 'porque': porque, 'sig': sig, 'tarde': tarde, 'lleva': lleva, 'limite': limite, 'h': h, 't': t, 'sel': sel}


FILAS = [_ini('', 'Monterrey con Vinpar', 'En riesgo', 'a', 'Activar a Vinpar en Monterrey: catas con 3 grupos de restaurantes y su primer pedido de reposición.',
              'Agendar la cata con Vinpar · Carlos · vie 18', ['sin abrir', 'a'], 'La lleva Carlos', 'fecha límite 31 ene', 1, 4, True),
         _ini('', 'Querétaro 2027', 'Atrasada', 'r', 'Abrir Querétaro: un distribuidor y 10 restaurantes comprando en el primer semestre.',
              'Agendar la cata con 6 restaurantes · José Luis', ['Vencida 2 días', 'r'], 'La lleva José Luis', 'fecha límite 30 jun', 2, 6),
         _ini('', 'Catas virtuales', 'En tiempo', 'g', 'Tres catas por videollamada con clientes fuera de San Miguel; el vino les llega antes.',
              'Mandar el vino a los 3 clientes · Carlos · sáb 19', None, 'La lleva Carlos', 'fecha límite 31 dic', 1, 3)]
FICHA = {'kicker': 'Iniciativa · la lleva Carlos', 'nombre': 'Monterrey con Vinpar', 'aviso': ['En riesgo: la siguiente tarea no se ha abierto', 'a'],
         'porque': 'Vinpar es nuestro distribuidor en Monterrey y casi no mueve vino. Con catas a grupos de restaurantes le damos razones para pedir, y vemos si vale la pena seguir con ellos.',
         'datos': [['Cómo se mide', '3 catas y un pedido de $60,000'], ['Fecha límite', '31 de enero'], ['Quién la ve', 'Todo el equipo']],
         'cuenta': '1 de 4', 'tareas': [{'titulo': 'Mandar muestras a Vinpar', 'quien': 'Carlos', 'cuando': 'hecha el 4 dic', 'hecha': True, 'chips': [], 'ir': ''},
                                       {'titulo': 'Agendar la cata con Vinpar', 'quien': 'Carlos', 'cuando': 'vie 18', 'hecha': False, 'chips': [['Alta', 'acc'], ['Sin abrir', 'a']], 'ir': ''},
                                       {'titulo': 'Lista de 3 grupos de restaurantes para la cata', 'quien': 'Carlos', 'cuando': 'jue 8 ene', 'hecha': False, 'chips': [], 'ir': ''}],
         'resto': '', 'ir_resto': '', 'admin': True, 'visible': True}
PLAN90_COMP = {
    'titulo': 'Plan de 90 días', 'kicker': '', 'pestanas': ['Plan de 90 días', 'Promociones y estrategia', 'Eventos', 'Revisión del lunes'],
    'banda': [['Iniciativas', '6', '2 atrasadas y 1 en riesgo. Todas las ve el equipo.', None, None, None],
              ['Tareas de las iniciativas', '7 de 24', 'Hechas.', 29, None, None],
              ['Tareas vencidas', '2', 'La más vieja: los vinos de cierre, 6 días.', None, None, 'r'],
              ['Lo que sigue', 'Vie 18', 'Cata en Monterrey con Vinpar · Carlos. Todavía no la abre.', None, None, None]],
    'boton': 'Nueva iniciativa', 'controles': [['Persona', 'Todos'], ['Ordenar', 'Lo atrasado primero']],
    'nota': 'Cada iniciativa es lo que Dirección quiere lograr, con su porqué. Sus tareas le llegan a cada quien arriba de su Inicio.',
    'filas': FILAS, 'hechas': ['Hechas', '2'], 'vacio': 'Todavía no hay iniciativas.', 'ficha': FICHA, 'compromisos': ['Compromisos de Dirección del plan: 69', ''],
    'buzon': 4, 'quien': 'Eric · Dirección', 'panel': '',
}
PLAN90_TEL = {
    'pestanas': ['Plan de 90 días', 'Promociones', 'Eventos'], 'buzon': 1, 'boton': '',
    'banda': [['Tus iniciativas', '2', 'Querétaro 2027 y San Miguel de lujo.', None], ['Tus tareas de las iniciativas', '3 por hacer', '1 vencida: la cata en Querétaro.', 'r']],
    'tarjetas': [{**FILAS[1], 'quien_sig': 'Tu siguiente:', 'sig': 'Agendar la cata con 6 restaurantes'},
                 {**FILAS[2], 'nombre': 'San Miguel de lujo', 'quien_sig': 'Tu siguiente:', 'sig': 'Mandar la lista de los 15', 'lleva': 'José Luis', 'h': 0, 't': 3}],
    'nota': 'Tus tareas de cada iniciativa están arriba de tu Inicio. Aquí ves para qué son.', 'vacio': 'Ninguna iniciativa tuya por ahora.',
    'otros_titulo': 'Del resto del equipo', 'otros': [['', 'Monterrey con Vinpar', 'Carlos · 1 de 4'], ['', 'Catas virtuales', 'Carlos · 1 de 3']],
}


def h_d_plan():
    return plan90_comp(PLAN90_COMP)


def h_p_plan():
    return plan90_tel(PLAN90_TEL)


def h_p_ini():
    return ini_hoja({**FICHA, 'admin': False, 'aviso': None})
