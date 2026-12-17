# Lo que pide Dirección (round of 16 Dec, approved by Eric): what Eric or Carlos ask of each person sits on top of that
# person's Inicio, with who asked, the priority, the initiative and whether it was opened; one control sorts and filters
# it; an ask opens as a sheet with "Pedir otra fecha" and "Preguntar"; Dirección follows all of it on its own Inicio.
# Every function takes the data it shows; the samples below are what the canvas frames (marcos.py: g_*) are drawn with.
from fl import *
from desk import band, split, table, tr, card, nm, lnk
from fd import pg, hint, mut, nw, num, sec_h, sbtn
from fn import quien_pidio, p_grupo, opcion, p_orden, d_drop, d_controles, tipo_btns
import fv
from fv import ir, _urgente_tel, _salud_tel, _vacio, _fila


# ---------------- One ask, on the phone ----------------
def pedido_fila(t, line=True, rule=RULE):
    # t: k (the task's id, for the live app), titulo, de (who asked), cuando (when), due and tono (the date chip), prio, ini
    # (the initiative, or ''), nueva (not opened yet), extra (one more chip [text, tone], e.g. an answer waiting) or None.
    # The circle marks it done; the rest opens it.
    dk = f' data-k="{t["k"]}"' if t['k'] else ''
    ring = ACC if t['prio'] == 'Alta' else '#8d877b'
    pr = chip('Alta', 'acc') if t['prio'] == 'Alta' else (chip('Baja', 'n') if t['prio'] == 'Baja' else '')
    dot = (f'<span style="display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 700; color: {ACC}; margin-bottom: 2px;">'
           f'<span style="width: 8px; height: 8px; border-radius: 50%; background: {ACC};"></span>Nueva</span>') if t['nueva'] else ''
    return (f'<div{dk} style="display: flex; align-items: flex-start; gap: 6px; border-bottom: {"1px solid " + rule if line else "0"}; padding: 8px 0;">'
            f'<button type="button" aria-label="Marcar hecha: {t["titulo"]}" style="width: 44px; height: 44px; margin: -4px 0 0 -10px; border: 0; background: transparent; '
            f'display: grid; place-items: center; flex: none;"><span style="width: 24px; height: 24px; border-radius: 50%; border: 2px solid {ring}; display: block;"></span></button>'
            f'<button type="button" style="flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 4px 0 2px; color: {INK}; min-height: 44px;">'
            f'{dot}<span style="display: block; font-weight: 650; font-size: 15.5px; line-height: 1.3;">{t["titulo"]}</span>'
            f'<span style="display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: {MUTED}; margin-top: 4px;">{quien_pidio(t["de"])}'
            f'<span>Te la pidió <b style="color: {INK}; font-weight: 650;">{t["de"]}</b> · {t["cuando"]}</span></span>'
            f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px;">{pr}{chip(t["due"], t["tono"])}{chip(t["ini"], "n") if t["ini"] else ""}{chip(t["extra"][0], t["extra"][1]) if t["extra"] else ""}</span></button></div>')


def pide_tel(P):
    # The block on top of a person's Inicio. P: cuenta, nota, orden (what the control says), grupos [label, how many, asks],
    # hechas and ver (the done ones and the link to them, with ir), vacio (said when nothing is asked).
    G = P['grupos']
    lista = ''
    for gi, g in enumerate(G):
        L = g[2]
        filas = ''.join(pedido_fila(t, i < len(L) - 1, REDL if g[0] == 'Vencida' else RULE) for i, t in enumerate(L))
        if g[0] == 'Vencida':
            lista += (f'<div style="background: {REDT}; border: 1px solid {REDL}; border-radius: 10px; padding: 0 10px; margin: 10px 0 0;">'
                      + p_grupo(g[0], str(g[1])).replace(MUTED, RED, 1) + filas + '</div>')
        else:
            lista += p_grupo(g[0], str(g[1])) + filas
    if not G:
        lista = _vacio(P['vacio'])
    pie = (f'<div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid {RULE}; margin-top: 2px;">'
           f'<span style="font-size: 14px; color: {MUTED};">{P["hechas"]}</span>{ir(p_link(P["ver"]), P["ir"]) if P["ver"] else ""}</div>')
    return (f'<section style="margin: 16px 16px 0; border: 1px solid {RULE}; border-top: 4px solid {ACC}; background: {CARD}; border-radius: 12px; padding: 12px 14px 6px;">'
            f'<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;"><h2 style="font-size: 18px; font-weight: 700;">Lo que te pide Dirección</h2>'
            f'{p_count(P["cuenta"])}</div>'
            f'<p style="font-size: 14px; color: {MUTED}; margin: 2px 0 10px;">{P["nota"]}</p>{p_orden(P["orden"]) if G else ""}{lista}{pie}</section>')


# ---------------- Inicio of a rep, phone: what Dirección asks on top, no Inicio/Tareas switch ----------------
def inicio_pide_tel(d):
    band_ = p_band(p_title(d['fecha'], d['hola']), p_stats(''.join(ir(p_stat(l, v, s, pct, pace, tono, i == 0), a) for i, (l, v, s, pct, pace, tono, a) in enumerate(d['banda'])), False), pb=8)
    H = d['hoy']; M = d['mias']; A = d['anio']
    hoy = p_sec('Contactar hoy', p_count(H['cuenta']),
                ''.join(ir(p_row(t, s, extra=f'<span style="margin-top: 4px;">{chip(tag, k)}</span>' if tag else '', line=i < len(H['filas']) - 1), a)
                        for i, (t, s, tag, k, a) in enumerate(H['filas'])) if H['filas']
                else _vacio(H['vacio']) + (ir(p_link(H['enlace']), H['ir']) if H['enlace'] else ''))
    mias = p_sec('Tus pendientes', ir(p_link(M['enlace']), M['ir']) if M['enlace'] else '',
                 ''.join(_fila(t, i < len(M['filas']) - 1) for i, t in enumerate(M['filas']))) if M['filas'] else ''
    anio = p_sec(d['anio_titulo'], '', ''.join(ir(p_yr(l, v, s, pct, pace, tono, i < len(A) - 1), a) for i, (l, v, s, pct, pace, tono, a) in enumerate(A)), 22)
    body = (p_top(d['buzon']) + band_ + (d.get('logros') or '') + pide_tel(d['pide']) + (d.get('seg') or '') + _urgente_tel(d['urgente'], d['calma']) + hoy + mias + anio + _salud_tel(d['salud'])
            + p_foot('Inicio', fab='Registrar'))
    return d['titulo'], body


# ---------------- One ask, open (the person's sheet) ----------------
def pedido_hoja(d):
    # d: kicker, titulo, cuando [what, the date it was for, tone], detalle, ini {nombre, texto} or None, prio, cuenta,
    # ve [label, value], hecha, nota, error, pide (an open ask for another date: [what, tone]) and pregunta [question, answer
    # or ''] or None, de (who asked, for the button), cierre (the closing note is being written).
    fondo, borde, tinta = {'r': (REDT, REDL, RED), 'a': (AMBT, AMBL, AMB), 'g': (GRNT, GRNL, GRN), 'n': (CARD, RULE, INK)}[d['cuando'][2]]
    L = [f'<div style="border: 1px solid {borde}; background: {fondo}; border-radius: 10px; padding: 10px 12px; display: flex; justify-content: space-between; gap: 10px;">'
         f'<b style="color: {tinta};">{d["cuando"][0]}</b><span style="color: {tinta}; font-weight: 650;">{d["cuando"][1]}</span></div>']
    if d['detalle']:
        L.append(f'<div><p style="font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; letter-spacing: .04em;">Lo que pide</p>'
                 f'<p style="margin-top: 4px;">{d["detalle"]}</p></div>')
    if d['ini']:
        L.append(f'<div style="border: 1px solid {RULE}; border-radius: 10px; padding: 10px 12px;"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Iniciativa</p>'
                 f'<p style="font-weight: 700; margin-top: 2px;">{d["ini"]["nombre"]}</p><p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">{d["ini"]["texto"]}</p></div>')
    if d['pide']:
        L.append(f'<p style="padding: 10px 12px; border-radius: 10px; background: {AMBT}; border: 1px solid {AMBL}; font-size: 14.5px;">{d["pide"][0]}</p>')
    if d['pregunta']:
        Q = d['pregunta']
        L.append(f'<div style="padding: 10px 12px; border-radius: 10px; border: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Tu pregunta</p>'
                 f'<p style="margin-top: 2px;">{Q[0]}</p><p style="font-size: 14px; margin-top: 6px; color: {MUTED if not Q[1] else INK};">'
                 f'{("<b>" + d["de"] + ":</b> " + Q[1]) if Q[1] else "Sin respuesta todavía."}</p></div>')
    kv = p_kv('Prioridad', chip('Alta', 'acc') if d['prio'] == 'Alta' else d['prio']) + p_kv('Cuenta', d['cuenta']) + p_kv(d['ve'][0], d['ve'][1], line=False)
    L.append(f'<div>{kv}</div>')
    if d['hecha']:
        L.append(f'<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 4px;">Qué resultó</p><p>{d["nota"]}</p></div>'
                 f'<div style="display: flex;">{btn("Reabrir", None, "sec", True, 48)}</div>')
    else:
        if d['cierre']:
            L.append('<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label>'
                     f'<textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; '
                     f'padding: 10px 12px; font: inherit; color: {INK}; resize: none;">{d["nota"]}</textarea>'
                     + (f'<p role="alert" style="font-size: 13px; color: {RED}; margin-top: 6px;">{d["error"]}</p>' if d['error'] else '') + '</div>')
        L.append(f'<div style="display: flex; flex-direction: column; gap: 8px; margin-top: 4px;">{btn("Marcar hecha", "check", "pri", True, 48)}'
                 f'<div style="display: flex; gap: 8px;">{btn("Pedir otra fecha", "cal", "sec", True)}{btn("Preguntar a " + d["de"], "mail", "sec", True)}</div>'
                 f'<p style="font-size: 13.5px; color: {MUTED};">"Pedir otra fecha" le llega a {d["de"]} con tu motivo; la fecha cambia cuando la acepta.</p></div>')
    if d.get('hilo'):      # live: notes on the ask (fl.notas_bloque): an answer pasted in stays here
        L.append(notas_bloque({**d['hilo'], 'tel': False}))
    inner = sheet_head(d['kicker'], d['titulo']) + f'<div style="padding: 10px 16px 18px; display: flex; flex-direction: column; gap: 14px;">{"".join(L)}</div>'
    return d['titulo'], p_sheet('Tarea de ' + d['de'], inner, 56)


# ---------------- Sort and filter: the one control, as a sheet ----------------
def orden_hoja(d):
    # d: sub (what is sorted), ordenes and mostrar [label, what it means, chosen], iniciativas [label, chosen], ver (the button);
    # titulo_ini (live only): the third section's title when it filters by something else (Persona in Plan de 90 días).
    sec = lambda t: f'<p style="font-size: 13px; font-weight: 700; color: {MUTED}; text-transform: uppercase; letter-spacing: .04em; padding: 16px 0 2px;">{t}</p>'
    I = d['iniciativas']
    inner = (sheet_head('', 'Ordenar y filtrar', d['sub'], 24)
             + '<div style="padding: 0 16px 16px;">'
             + sec('Ordenar por') + ''.join(opcion(t, s, sub) for t, sub, s in d['ordenes'])
             + sec('Mostrar') + ''.join(opcion(t, s, sub) for t, sub, s in d['mostrar'])
             + (sec(d.get('titulo_ini') or 'Iniciativa') + ''.join(opcion(t, s) for t, s in I) if len(I) > 1 else '')
             + f'<div style="display: flex; padding-top: 16px;">{btn(d["ver"], None, "pri", True, 48)}</div></div>')
    return 'Ordenar y filtrar', p_sheet('Ordenar y filtrar', inner, 40)


# ---------------- On the computer: the table of asks, and who delivers ----------------
def pedidos_comp(P):
    # P: titulo, cuenta, dir (Dirección's view: the person each is for, and whether it was opened), controles [label, chosen],
    # pedir (the "Pedir algo" button), nota, filas, pie, ver and ir, vacio. A row: k, due, tono, titulo, ini, para, de,
    # vio [what, tone], prio.
    al = ['left', 'left', 'left', 'left', 'left', 'left'] if P['dir'] else ['left', 'left', 'left', 'left']
    pr = lambda p: chip('Alta', 'acc') if p == 'Alta' else mut(p)
    rows = []
    for x in P['filas']:
        tt = f'<b style="font-weight: 650;">{x["titulo"]}</b>' + (f'<div style="font-size: 13.5px; color: {MUTED};">{x["ini"]}</div>' if x['ini'] else '')
        quien = f'<span style="display: inline-flex; align-items: center; gap: 6px;">{quien_pidio(x["de"])}{x["de"]}</span>'
        vio = chip(x['vio'][0], x['vio'][1]) if x['vio'][1] != 'n' else mut(nw(x['vio'][0]))
        rows.append(tr([chip(x['due'], x['tono']), tt, nw(x['para']), nw(quien), vio, pr(x['prio'])] if P['dir'] else [chip(x['due'], x['tono']), tt, nw(quien), pr(x['prio'])],
                       al, key=x['k']))
    cab = ['Para cuándo', 'Lo que pediste', 'Para', 'La pidió', 'La vio', 'Prioridad'] if P['dir'] else ['Para cuándo', 'Lo que te piden', 'La pidió', 'Prioridad']
    cuerpo = (table(cab, rows, al) if rows else _vacio(P['vacio']))
    cnt = f'<span class="num" style="font-size: 15px; color: {MUTED}; font-weight: 600;">{P["cuenta"]}</span>'
    return (f'<section>{sec_h(P["titulo"] + " " + cnt, "")}'
            + d_controles([d_drop(l + ':', v) for l, v in P['controles']], btn('Pedir algo', 'plus', 'pri', h=40) if P['pedir'] else '')
            + hint(P['nota']) + cuerpo
            + f'<div style="display: flex; justify-content: space-between; align-items: center; padding-top: 6px;"><span style="font-size: 14px; color: {MUTED};">'
            f'{P["pie"]}</span>{ir(lnk(P["ver"]), P["ir"]) if P["ver"] else ""}</div></section>')


def cumple_card(Q):
    # Q: nota, filas [person, done on time, due this month, what is late ('' when nothing), tone].
    F = Q['filas']
    return card(h2('Quién cumple', f'<span style="font-size: 13.5px; color: {MUTED};">Hechas a tiempo en {Q["mes"]}</span>')
                + '<div style="display: flex; flex-direction: column; gap: 14px; margin-top: -4px;">'
                + ''.join(f'<div><div style="display: flex; justify-content: space-between; gap: 8px;"><b>{p}</b><span class="num" style="font-weight: 650;">{a} de {t}</span></div>'
                          f'<div style="margin-top: 6px;">{sbar(round(a / t * 100) if t else 0, None, ACC, RULE, 8)}</div>'
                          f'<p style="font-size: 13.5px; color: {RED if k == "r" else (GRN if k == "g" else MUTED)}; margin-top: 4px; font-weight: 600;">{n}</p></div>'
                          for p, a, t, n, k in F) + '</div>'
                + f'<p style="font-size: 13.5px; color: {MUTED};">{Q["nota"]}</p>')


# ---------------- Dirección on the phone: what it asked, on its Inicio ----------------
def pediste_tel(P):
    # P: cuenta, nota, filas [k, titulo, para, due, tono, vio [what, tone], prio], ver and ir. Live only: titulo (the section's
    # title, 'Lo que pediste' by default) and sin_pedir (no "Pedir algo" link: the Monday review).
    F = P['filas']

    def fila(x, line):
        dk = f' data-k="{x["k"]}"' if x['k'] else ''
        vio = chip(x['vio'][0], x['vio'][1]) if x['vio'][1] != 'n' else ''
        return (f'<button type="button"{dk} style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; '
                f'color: {INK}; padding: 10px 0; display: block; min-height: 56px;"><span style="display: block; font-weight: 650; font-size: 15.5px; line-height: 1.3;">{x["titulo"]}</span>'
                f'<span style="display: block; font-size: 13.5px; color: {MUTED}; margin-top: 2px;">Para {x["para"]}</span>'
                f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">{chip("Alta", "acc") if x["prio"] == "Alta" else ""}{chip(x["due"], x["tono"])}{vio}</span></button>')
    lista = ''.join(fila(x, i < len(F) - 1) for i, x in enumerate(F)) if F else _vacio(P['vacio'])
    return (f'<section style="margin: 16px 16px 0; border: 1px solid {RULE}; border-top: 4px solid {ACC}; background: {CARD}; border-radius: 12px; padding: 12px 14px 6px;">'
            f'<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;"><h2 style="font-size: 18px; font-weight: 700;">{P.get("titulo") or "Lo que pediste"}</h2>'
            f'{p_count(P["cuenta"])}</div><p style="font-size: 14px; color: {MUTED}; margin: 2px 0 4px;">{P["nota"]}</p>{lista}'
            f'<div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid {RULE}; margin-top: 2px;">'
            f'{"<span></span>" if P.get("sin_pedir") else ir(p_link("Pedir algo"), P["pedir"])}{ir(p_link(P["ver"]), P["ir"]) if P["ver"] else ""}</div></section>')


# ---------------- What the person asked on an ask (a new date, a question), for Dirección on the task's card ----------------
def respuesta_pide(R):
    # R: h (the buttons' height: 40 on the computer, 44 on the phone); fecha [who asks for which date, why] or None; pregunta [who asks, the question, the answer or ''] or None; texto (being written), error.
    L = []
    if R['fecha']:
        L.append(f'<div style="padding: 12px 14px; border-radius: 12px; background: {AMBT}; border: 1px solid {AMBL};"><p style="font-weight: 650;">{R["fecha"][0]}</p>'
                 f'<p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">{R["fecha"][1]}</p>'
                 f'<div style="display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap;">{btn("Aceptar la fecha", "check", "pri", False, R["h"])}{btn("Dejar la fecha", None, "sec", False, R["h"])}</div></div>')
    if R['pregunta']:
        Q = R['pregunta']
        resp = (f'<p style="font-size: 14px; margin-top: 6px;"><b>Respuesta:</b> {Q[2]}</p>' if Q[2] else
                '<label for="resp" style="display: block; font-size: 14px; font-weight: 700; margin: 10px 0 6px;">Tu respuesta</label>'
                f'<textarea id="resp" rows="2" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;">{R["texto"]}</textarea>'
                + (f'<p role="alert" style="font-size: 13px; color: {RED}; margin-top: 6px;">{R["error"]}</p>' if R['error'] else '')
                + f'<div style="display: flex; margin-top: 8px;">{btn("Responder", None, "pri", False, R["h"])}</div>')
        L.append(f'<div style="padding: 12px 14px; border-radius: 12px; border: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{Q[0]}</p>'
                 f'<p style="margin-top: 2px;">{Q[1]}</p>{resp}</div>')
    return ''.join(L)


# ---------------- The person's side of an ask on the computer's task card ----------------
def pide_acciones(A):
    # A: de (who asked), pide (an open ask for another date, said) or '', pregunta [question, answer or ''] or None, hecha.
    L = []
    if A['pide']:
        L.append(f'<p style="padding: 10px 12px; border-radius: 10px; background: {AMBT}; border: 1px solid {AMBL}; font-size: 14.5px;">{A["pide"]}</p>')
    if A['pregunta']:
        Q = A['pregunta']
        L.append(f'<div style="padding: 10px 12px; border-radius: 10px; border: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Tu pregunta</p>'
                 f'<p style="margin-top: 2px;">{Q[0]}</p><p style="font-size: 14px; margin-top: 6px; color: {MUTED if not Q[1] else INK};">'
                 f'{("<b>" + A["de"] + ":</b> " + Q[1]) if Q[1] else "Sin respuesta todavía."}</p></div>')
    if not A['hecha']:
        L.append(f'<div style="display: flex; flex-wrap: wrap; gap: 6px;">{sbtn("Pedir otra fecha", icon="cal")}{sbtn("Preguntar a " + A["de"], icon="mail")}</div>')
    return ''.join(L)


# ---------------- Buzón: what is answered right there ----------------
def _caja(tel, inner, k=''):
    dk = f' data-k="{k}"' if k else ''
    return (f'<section{dk} style="{"margin: 12px 16px 0;" if tel else "margin-bottom: 12px;"} border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 12px 14px 14px;">'
            f'{inner}</section>')


def por_confirmar(P):
    # P: tel, cuenta, nota, filas [k (the order's number), cab (number and day), titulo (client and amount), texto (why it is here), elegido
    # (the kind already said, or '')]. A kind opens the order's form with it chosen.
    tel = P['tel']; F = P['filas']
    cab = (f'<div style="{"padding: 18px 16px 0;" if tel else "margin-bottom: 8px;"} display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">'
           f'<h2 style="font-size: {17 if tel else 17}px; font-weight: 700;">Pedidos por decir qué son</h2>{p_count(P["cuenta"])}</div>')
    cajas = ''.join(_caja(tel, f'<p style="font-size: 13.5px; color: {MUTED};"><b style="color: {INK};">Pedido por confirmar</b> · {x["cab"]}</p>'
                               f'<p style="font-weight: 650; margin-top: 4px;">{x["titulo"]}</p><p style="font-size: 14px; color: {MUTED};">{x["texto"]}</p>{tipo_btns(x["elegido"])}', x['k']) for x in F)
    return cab + cajas + (f'<p style="font-size: 13.5px; color: {MUTED}; {"padding: 8px 16px 0;" if tel else "margin: -2px 0 18px;"}">{P["nota"]}</p>')


def piden_tareas(P):
    # P: tel, cuenta, filas [k (t<task id>), cab (whose task and which), html (fg.respuesta_pide, drawn), ir (the task)].
    tel = P['tel']
    cab = (f'<div style="{"padding: 18px 16px 0;" if tel else "margin-bottom: 8px;"} display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">'
           f'<h2 style="font-size: 17px; font-weight: 700;">Lo que te piden en las tareas</h2>{p_count(P["cuenta"])}</div>')
    return cab + ''.join(_caja(tel, f'<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 8px;">'
                                    f'<p style="font-size: 14px; font-weight: 650;">{x["cab"]}</p>{ir(lnk("Abrir"), x["ir"])}</div>{x["html"]}', x['k']) for x in P['filas'])


# ---------------- Samples: the canvas frames ----------------
def _pd(k, titulo, de, cuando, due, tono, prio='Normal', ini='', nueva=False):
    return {'k': k, 'titulo': titulo, 'de': de, 'cuando': cuando, 'due': due, 'tono': tono, 'prio': prio, 'ini': ini, 'nueva': nueva, 'extra': None}


PIDE_JL = {'cuenta': '5 por hacer', 'nota': 'Eric y Carlos. Ven cuándo la abres y cuándo la terminas.', 'orden': 'por fecha, todas',
           'grupos': [['Vencida', 1, [_pd('', 'Agendar la cata en Querétaro con 6 restaurantes', 'Eric', 'el 9 dic', 'Vencida 2 días', 'r', 'Alta', 'Querétaro 2027')]],
                      ['Hoy', 1, [_pd('', 'Mandar la lista de 15 restaurantes de lujo de San Miguel', 'Eric', 'ayer', 'Hoy', 'a', 'Alta', 'San Miguel de lujo', True)]],
                      ['Esta semana', 1, [{**_pd('', 'Llamar a las 2 cuentas cerca del 8%', 'Carlos', 'el 14 dic', 'Vie 18', 'n', 'Normal', 'Bonificación 8%'), 'extra': ['Carlos te contestó', 'acc']}]],
                      ['Después', 2, [_pd('', 'Proponer 2 fechas fijas de capacitación en enero', 'Eric', 'el 11 dic', 'Lun 21', 'n', 'Normal', 'Capacitaciones 2027'),
                                      _pd('', 'Completar el directorio de tus cuentas', 'Eric', 'el 1 dic', 'Lun 28', 'n', 'Baja', 'Directorio al día')]]],
           'hechas': '1 hecha esta semana', 'ver': 'Ver las hechas', 'ir': '', 'vacio': 'Dirección no te ha pedido nada por ahora.'}
INICIO_PIDE_TEL = {
    'titulo': 'Inicio de José Luis, lo que le pide Dirección arriba', 'buzon': 1, 'fecha': 'Miércoles 16 de diciembre', 'hola': 'Hola, José Luis',
    'banda': [['Contactos esta semana', '14 de 30', 'Al miércoles el ritmo pide 18. Te faltan 4.', 47, 60, None, ''],
              ['Venta de diciembre', '$112,300', '70% de $160,000. Vas $29,719 arriba del ritmo.', 70, 52, None, ''],
              ['CRM de la semana', 'Faltan 2 fechas', 'Y 1 vencida. Cierra el lunes 21 a las 9 pm.', None, None, 'r', '']],
    'pide': PIDE_JL,
    'urgente': [['2 contactos sin próxima fecha y 1 cuenta vencida', 'Bistró Corredor, Café Arriero y 1 más. Si el lunes siguen así, la semana cuesta 5% de tu comisión.', 'CRM', 'r', ''],
                ['1 lead por contactar', 'Andrea Solís. Llegó ayer por correo.', '1 día', 'a', '']],
    'calma': '',
    'hoy': {'cuenta': '4 cuentas', 'vacio': '', 'enlace': '', 'ir': '',
            'filas': [['La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', '', '', ''],
                      ['Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', 'Ya le tocaba pedir', 'a', '']]},
    'mias': {'enlace': '', 'ir': '', 'filas': [{'k': '', 'titulo': 'Llevar muestras a Hotel Piedra Viva', 'sub': 'La agregaste tú', 'cuando': 'Jue 17', 'tono': 'n', 'prioridad': 'Normal', 'campana': ''}]},
    'anio': [['Venta del año', '$1,284,600', '92% de $1,397,500. Vas $35,481 abajo de la meta a la fecha.', 92, 94, None, ''],
             ['Contactos del año', '310 de 468', 'Desde el 31 de agosto. La meta es de 30 por semana.', 66, None, None, '']], 'anio_titulo': 'Tu año',
    'salud': {'cuenta': '1 aviso', 'vacio': '', 'filas': [['Vinoteca Salto y Café Arriero ya debían pedir', 'Pedidos esperados por $19,700.', '']]},
}
PEDIDO_HOJA = {
    'kicker': 'Te la pidió Eric · el 9 de diciembre', 'titulo': 'Agendar la cata en Querétaro con 6 restaurantes', 'de': 'Eric',
    'cuando': ['Vencida hace 2 días', 'Era para el lunes 14', 'r'],
    'detalle': 'Invita a 6 restaurantes de Querétaro a una cata en la bodega o en un restaurante que pagamos nosotros. Manda a Eric la fecha y la lista de invitados.',
    'ini': {'nombre': 'Querétaro 2027', 'texto': 'Va en 2 de 6 tareas.'}, 'prio': 'Alta', 'cuenta': 'Ninguna en particular', 've': ['Eric la ve', 'Abierta hoy, 9:12'],
    'pide': None, 'pregunta': None, 'hecha': False, 'nota': '', 'error': '', 'cierre': False,
}
ORDEN_HOJA = {
    'sub': 'Lo que te pide Dirección',
    'ordenes': [['Para cuándo', 'Lo vencido primero, luego hoy, esta semana y después.', True], ['Prioridad', 'Alta, normal, baja; dentro de cada una, por fecha.', False],
                ['Quién la pidió', 'Eric, luego Carlos.', False], ['Iniciativa', '', False]],
    'mostrar': [['Por hacer', '5', True], ['Hechas', '1 esta semana', False]],
    'iniciativas': [['Todas', True], ['Querétaro 2027', False], ['San Miguel de lujo', False], ['Bonificación 8%', False], ['Capacitaciones 2027', False]],
    'ver': 'Ver 5 tareas',
}


def _fp(k, due, tono, titulo, ini, para, de, vio, vk, prio):
    return {'k': k, 'due': due, 'tono': tono, 'titulo': titulo, 'ini': ini, 'para': para, 'de': de, 'vio': [vio, vk], 'prio': prio}


PEDISTE_COMP = {
    'titulo': 'Lo que pediste', 'cuenta': '10', 'dir': True, 'pedir': True,
    'controles': [['Ordenar', 'Para cuándo'], ['Iniciativa', 'Todas'], ['Mostrar', 'Por hacer']],
    'nota': 'Lo vencido primero. A cada quien le llega arriba de su Inicio, con tu nombre; "La vio" dice si ya la abrió.',
    'filas': [_fp('', 'Vencida 6 días', 'r', 'Proponer los vinos de cierre de inicio de año', 'Cierres de inicio de año', 'Carlos', 'Eric', 'Abierta el 10 dic', 'n', 'Alta'),
              _fp('', 'Vencida 2 días', 'r', 'Agendar la cata en Querétaro con 6 restaurantes', 'Querétaro 2027', 'José Luis', 'Eric', 'Abierta hoy', 'n', 'Alta'),
              _fp('', 'Hoy', 'a', 'Mandar la lista de 15 restaurantes de lujo de San Miguel', 'San Miguel de lujo', 'José Luis', 'Eric', 'Sin abrir', 'a', 'Alta'),
              _fp('', 'Vie 18', 'n', 'Agendar la cata en Monterrey con Vinpar', 'Monterrey con Vinpar', 'Carlos', 'Eric', 'Pide otra fecha', 'a', 'Alta'),
              _fp('', 'Vie 18', 'n', 'Llamar a las 2 cuentas cerca del 8%', 'Bonificación 8%', 'José Luis', 'Carlos', 'Abierta ayer', 'n', 'Normal'),
              _fp('', 'Mar 22', 'n', 'Reporte de venta por cuenta de Ópalo', '', 'Daniel', 'Carlos', 'Preguntó algo', 'a', 'Normal')],
    'pie': 'José Luis 5 por hacer · Carlos 4 · Daniel 1', 'ver': 'Ver las 10', 'ir': '', 'vacio': 'No has pedido nada por ahora.',
}
CUMPLE = {'mes': 'diciembre', 'nota': 'Lo que pide Carlos cuenta igual. La revisión del lunes empieza por aquí.',
          'filas': [['José Luis', 4, 6, '1 vencida', 'r'], ['Carlos', 2, 5, '1 vencida, 1 sin abrir', 'r'], ['Daniel', 1, 1, 'Al día', 'g']]}
PEDISTE_TEL = {'cuenta': '10 por hacer', 'nota': '2 vencidas y 2 sin abrir.', 'pedir': '', 'ver': 'Ver las 10', 'ir': '', 'vacio': 'No has pedido nada por ahora.',
               'filas': [{'k': '', 'titulo': 'Proponer los vinos de cierre de inicio de año', 'para': 'Carlos', 'due': 'Vencida 6 días', 'tono': 'r', 'vio': ['Abierta el 10 dic', 'n'], 'prio': 'Alta'},
                         {'k': '', 'titulo': 'Agendar la cata en Querétaro con 6 restaurantes', 'para': 'José Luis', 'due': 'Vencida 2 días', 'tono': 'r', 'vio': ['Abierta hoy', 'n'], 'prio': 'Alta'},
                         {'k': '', 'titulo': 'Mandar la lista de 15 restaurantes de lujo de San Miguel', 'para': 'José Luis', 'due': 'Hoy', 'tono': 'a', 'vio': ['Sin abrir', 'a'], 'prio': 'Alta'}]}
RESPUESTA = {'h': 40, 'fecha': ['Carlos pide moverla al lunes 21', 'Vinpar cierra por inventario hasta el 19.'], 'pregunta': None, 'texto': '', 'error': ''}


def g_d_inicio():
    return fv.inicio_comp({**fv.INICIO_COMP, 'titulo': 'Inicio de Dirección con lo que pediste', 'arriba': pedidos_comp(PEDISTE_COMP), 'lado': cumple_card(CUMPLE)})


def g_p_dir_inicio():
    return fv.inicio_dir_tel({**fv.INICIO_DIR_TEL, 'titulo': 'Inicio de Dirección en teléfono con lo que pediste', 'arriba': pediste_tel(PEDISTE_TEL)})


def g_d_tarea():
    return fv.tareas_comp({**fv.TAREAS_COMP, 'ficha': {**fv.TAREAS_COMP['ficha'], 'extra': respuesta_pide(RESPUESTA)}})


def g_p_tarea_dir():
    return fv.tarea_tel({**fv.TAREA_TEL, 'extra': respuesta_pide({**RESPUESTA, 'h': 44, 'fecha': None, 'pregunta': ['Pregunta de José Luis · hoy', '¿La cata puede ser en el restaurante y no en la bodega?', '']})})


def g_d_tarea_rep():
    return fv.tareas_comp({**fv.TAREAS_COMP, 'ficha': {**fv.TAREAS_COMP['ficha'], 'admin': False, 'extra': pide_acciones({'de': 'Eric', 'pide': 'Pediste moverla al lunes 21. Eric todavía no contesta.',
                                                                                                                   'pregunta': ['¿Los precios van con o sin IVA?', 'Sin IVA, como en la lista 2027.'], 'hecha': False})}})


CONFIRMAR = {'cuenta': '2', 'nota': 'Elige qué es y, si hace falta, escribe a quién se le vendió. Dirección lo verifica después; mientras tanto no cuenta en ninguna cifra.',
             'filas': [{'k': '', 'cab': 'SO-1193 · 12 dic', 'titulo': 'Público en general · $11,400', 'texto': 'Va a nombre de "Público en general". No cuenta como venta hasta que digas qué es.', 'elegido': ''},
                       {'k': '', 'cab': 'SO-1187 · 9 dic', 'titulo': 'Público en general · $17,200', 'texto': 'Va a nombre de "Público en general". No cuenta como venta hasta que digas qué es.', 'elegido': ''}]}


def g_p_buzon():
    return fv.buzon_tel({**fv.BUZON_TEL, 'arriba': por_confirmar({**CONFIRMAR, 'tel': True})})


def g_d_buzon():
    return fv.buzon_comp({**fv.BUZON_COMP, 'arriba': piden_tareas({'tel': False, 'cuenta': '2', 'filas': [
        {'k': '', 'cab': 'Carlos · Agendar tres catas virtuales', 'html': respuesta_pide(RESPUESTA), 'ir': ''},
        {'k': '', 'cab': 'Daniel · Reporte de venta por cuenta de Ópalo', 'html': respuesta_pide({**RESPUESTA, 'fecha': None, 'pregunta': ['Pregunta de Daniel · ayer', '¿Solo Ópalo Polanco o también Ópalo Roma?', '']}), 'ir': ''}]})})


# ---------------- Seguimientos del CRM: the follow-ups Spark drew from the CRM, folded under what Dirección asks ----------------
SEG = {'tel': True, 'abierto': True, 'titulo': 'Seguimientos del CRM', 'cuenta': '3', 'tono': 'r',
       'nota': '1 vencido. Cuentas que Spark sacó del CRM: reconectar, el 8%, cobranza y seguimientos atrasados. No son pedidos de Dirección.',
       'filas': [{'k': '31', 'titulo': 'Casa Olmo: cobrar la factura vencida', 'sub': 'Casa Olmo · Seguimientos vencidos', 'due': 'Vencida 2 días', 'tono': 'r'},
                 {'k': '12', 'titulo': 'Reconectar con Fonda Ámbar: compra menos que hace un año', 'sub': 'Fonda Ámbar · Reconectar clientes', 'due': 'Vie 18', 'tono': 'n'}],
       'ver': 'Ver en Tareas', 'ir': '#/tareas'}


def seg_bloque(S=SEG):
    # S: tel (phone margins), abierto (unfolded), titulo, cuenta, tono of the count ('r' when some are late), nota, filas
    # [k, titulo, sub, due, tono], ver and ir. Folded it is one row; its header unfolds it in place. Live only.
    F = S['filas']
    head = (f'<button type="button" aria-expanded="{"true" if S["abierto"] else "false"}" style="width: 100%; min-height: 52px; display: flex; align-items: center; gap: 10px; border: 0; '
            f'background: transparent; color: {INK}; text-align: left; padding: 0;"><span style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">'
            f'<span style="font-size: {17 if S["tel"] else 17.5}px; font-weight: 700;">{S["titulo"]}</span>{chip(S["cuenta"], S["tono"])}</span>{ic("x" if S["abierto"] else "down", 18)}</button>')
    filas = ''
    if S['abierto']:
        # one column: the title, then the tag and the account on one line under it (Eric, 17 Dec: no split columns on the phone)
        filas = (''.join(f'<button type="button" data-k="{x["k"]}" style="width: 100%; display: block; border: 0; border-top: 1px solid {RULE}; background: transparent; '
                         f'color: {INK}; text-align: left; padding: 10px 0; min-height: 52px;"><span style="display: block; font-weight: 650; line-height: 1.3;">{x["titulo"]}</span>'
                         f'<span style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 5px;">{chip(x["due"], x["tono"])}'
                         f'<span style="font-size: 13.5px; color: {MUTED};">{x["sub"]}</span></span></button>' for x in F)
                 + f'<div style="border-top: 1px solid {RULE}; padding-top: 8px;">{ir(lnk(S["ver"]), S["ir"])}</div>')
    return (f'<section data-seg style="margin: {"16px 16px 0" if S["tel"] else "18px 0 0"}; border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 4px 14px {"12px" if S["abierto"] else "10px"};">'
            f'{head}<p style="font-size: 13.5px; color: {MUTED}; margin-top: -4px;">{S["nota"]}</p>{filas}</section>')
