# Recursos with everything of the QR card (round of 16 Dec, approved): what is sent most, in the order it is asked for,
# each one ready to go by WhatsApp or as a link; the 19 wines with their bottle, note, awards and price; the winery to
# invite to; and what is for the team. Frames j_* in marcos.py.
from fl import *
from desk import band, split, card, lnk
from fd import pg, sec_h
from fn import wa_btn
from fv import ir


def kit_tile(x):
    # x: k (what it is, for the live app), icono, titulo, sub, lang ('' for none), falta ('' when it is there).
    falta = x['falta']
    bg, bd = (AMBT, AMBL) if falta else (CARD, RULE)
    pie = (f'<p style="font-size: 13.5px; color: {AMB}; font-weight: 650;">{falta}</p>' if falta else
           f'<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">{btn("Abrir", "abrir", "sec", h=40)}{btn("Mandar", "wa", "sec", h=40)}{btn(x["copiar"], "link", "sec", h=40)}</div>')
    return (f'<div data-k="{x["k"]}" style="border: 1px solid {bd}; background: {bg}; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; min-width: 0;">'
            f'<div style="display: flex; justify-content: space-between; align-items: flex-start;"><span style="width: 40px; height: 40px; border-radius: 10px; background: {"#fff7e6" if falta else GROUND}; '
            f'border: 1px solid {bd}; display: grid; place-items: center; color: {AMB if falta else ACC};">{ic(x["icono"], 20)}</span>'
            + (chip(x['lang'], 'n', True) if x['lang'] else '') + '</div>'
            f'<div><p style="font-weight: 700; font-size: 16px;">{x["titulo"]}</p><p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">{x["sub"]}</p></div>{pie}</div>')


def _favorito(v, tel=False):
    # v: slug, nombre, precio, premio (the first award, or the kind), foto, ir
    if tel:
        return ir(f'<button type="button" style="width: 100%; display: flex; gap: 12px; align-items: center; border: 0; border-bottom: 1px solid {RULE}; background: transparent; text-align: left; color: {INK}; padding: 8px 0;">'
                  f'<img src="{v["foto"]}" alt="" style="width: 44px; height: 62px; object-fit: cover; border-radius: 6px; flex: none;">'
                  f'<span style="flex: 1; min-width: 0;"><b style="display: block; line-height: 1.3;">{v["nombre"]}</b><span style="font-size: 13.5px; color: {MUTED};">{v["precio"]} · {v["premio"]}</span></span>{ic("right", 18, CHEV)}</button>', v['ir'])
    return ir(f'<button type="button" style="border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 10px; display: flex; gap: 12px; align-items: center; text-align: left; color: {INK}; min-width: 0;">'
              f'<img src="{v["foto"]}" alt="" style="width: 54px; height: 76px; object-fit: cover; border-radius: 6px; flex: none;">'
              f'<span style="min-width: 0;"><b style="display: block; font-size: 14.5px; line-height: 1.25;">{v["nombre"]}</b><span style="font-size: 13px; color: {MUTED};">{v["precio"]} · {v["premio"]}</span></span></button>', v['ir'])


def mandar_comp(d):
    # d: pestanas, banda [[label, value, what it means, tone]], kit (kit_tile), favoritos, bodega [[k, icono, titulo, sub]],
    # equipo [[titulo, sub, ir]], buzon, quien.
    b = band('Recursos', d['pestanas'], 'Para mandar', [d_stat(l, v, s, tone=k) for l, v, s, k in d['banda']])
    grid = lambda html: f'<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px;">{html}</div>'
    kit = f'<section>{sec_h("Lo que más se manda", f"<span style=\"font-size: 13.5px; color: {MUTED};\">Lo mismo que trae la tarjeta QR, en el orden en que se pide</span>")}{grid("".join(kit_tile(x) for x in d["kit"]))}</section>'
    vinos = f'<section style="margin-top: 28px;">{sec_h("Los vinos que más se piden", ir(lnk(d["ver_vinos"]), "#/recursos/vinos"))}{grid("".join(_favorito(v) for v in d["favoritos"]))}</section>'
    bodega = (f'<section style="margin-top: 28px;">{sec_h("La bodega: para invitar")}'
              + grid(''.join(f'<div data-k="{k}" style="border: 1px solid {RULE}; border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; align-items: center; min-width: 0;">'
                             f'<span style="color: {ACC};">{ic(i, 22)}</span><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">{t}</p><p style="font-size: 13.5px; color: {MUTED};">{s}</p></div>{wa_btn("Mandar: " + t)}</div>'
                             for k, i, t, s in d['bodega'])) + '</section>')
    equipo = (f'<section style="margin-top: 28px;">{sec_h("Para el equipo")}'
              + ''.join(ir(f'<a href="#" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid {RULE}; color: {INK}; text-decoration: none;">'
                           f'<span><span style="display: block; font-weight: 650;">{t}</span><span style="display: block; font-size: 14px; color: {MUTED};">{s}</span></span>{ic("right", 18, CHEV)}</a>', a)
                        for t, s, a in d['equipo']) + '</section>')
    return pg('Recursos', 'Recursos', b, kit + vinos + bodega + equipo, d['buzon'], d['quien'])


def vcard(v):
    # v: slug, nombre, tipo, precio, premios [[text, tone]], foto, sel
    return (f'<button type="button" data-k="{v["slug"]}" style="border: 1px solid {"#e3c4cb" if v["sel"] else RULE}; background: {ACCT if v["sel"] else CARD}; border-radius: 12px; padding: 10px; display: flex; gap: 12px; '
            f'text-align: left; color: {INK}; min-width: 0; align-items: flex-start;">'
            f'<img src="{v["foto"]}" alt="" style="width: 64px; height: 92px; object-fit: cover; border-radius: 6px; flex: none;">'
            f'<span style="min-width: 0; display: flex; flex-direction: column; gap: 4px;"><b style="font-size: 15px; line-height: 1.25;">{v["nombre"]}</b>'
            f'<span style="font-size: 13.5px; color: {MUTED};">{v["tipo"]} · <span class="num">{v["precio"]}</span></span>'
            f'<span style="display: flex; flex-wrap: wrap; gap: 4px;">{"".join(chip(a, k, True) for a, k in v["premios"])}</span></span></button>')


def vino_ficha(F, tel=False):
    # F: nombre, tipo, uva, precio, nota, premios [[text, tone]], foto, para ('' when not said)
    img = f'<img src="{F["foto"]}" alt="Botella de {F["nombre"]}" style="width: {96 if tel else 120}px; height: {138 if tel else 172}px; object-fit: cover; border-radius: 8px; flex: none;{" margin-top: 10px;" if tel else ""}">'
    cab = (f'<div style="display: flex; gap: 16px; align-items: flex-start;">{img}<div style="flex: 1; min-width: 0;"><div style="display: flex; justify-content: space-between; gap: 6px;">'
           f'<p style="font-size: 13px; color: {MUTED}; font-weight: 650;{" padding-top: 12px;" if tel else ""}">{F["tipo"]}</p>{icon_btn("x", "Cerrar", color=INK)}</div>'
           f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: {25 if tel else 28}px; line-height: 1.1;">{F["nombre"]}</h2>'
           f'<p style="font-size: 14px; color: {MUTED}; margin-top: 4px;">{F["uva"]}</p><p class="num" style="font-size: 20px; font-weight: 700; margin-top: 6px;">{F["precio"]}</p></div></div>')
    return (cab + f'<p style="line-height: 1.5;">{F["nota"]}</p>'
            + (f'<div style="display: flex; flex-wrap: wrap; gap: 6px;">{"".join(chip(a, k) for a, k in F["premios"])}</div>' if F['premios'] else '')
            + f'<div style="display: flex; flex-direction: column; gap: 8px;">{btn("Mandar este vino por WhatsApp", "wa", "pri", True, 48 if tel else 44)}'
            f'<div style="display: flex; gap: 8px; flex-wrap: wrap;">{btn("Ficha técnica", "doc", "sec", True)}{btn("Foto", "img", "sec", True)}{btn("En la tienda", "store", "sec", True)}</div></div>'
            f'<p style="font-size: 13.5px; color: {MUTED};">El mensaje lleva el nombre, la nota de cata, los premios y la liga a la tienda.</p>')


def vinos_comp(d):
    # d: pestanas, banda, familias [[name, wines (vcard)]], ficha (vino_ficha) or None, buzon, quien.
    b = band('Recursos', d['pestanas'], 'Vinos', [d_stat(l, v, s, tone=k) for l, v, s, k in d['banda']])
    grid = ''.join(f'<section style="margin-bottom: 22px;">{sec_h(f, f"<span class=\"num\" style=\"font-size: 13.5px; color: {MUTED};\">{len(L)}</span>")}'
                   f'<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px;">{"".join(vcard(v) for v in L)}</div></section>' for f, L in d['familias'])
    right = card(f'<div style="display: flex; flex-direction: column; gap: 14px;">{vino_ficha(d["ficha"])}</div>') if d['ficha'] else ''
    return pg('Recursos: los vinos', 'Recursos', b, split(grid, right), d['buzon'], d['quien'])


def mandar_tel(d):
    # d: pestanas, kit (the same tiles, as rows), favoritos, bodega, equipo, ver_vinos, buzon.
    band_ = p_band(p_title('Recursos'), p_tabs(d['pestanas'], 'Para mandar'), pb=0)
    K = d['kit']
    # a row: tapping it opens the thing itself (to read, print or download it); WhatsApp sends it. One that is missing says so.
    fila = lambda x, line: (f'<div data-k="{x["k"]}" style="display: flex; align-items: center; gap: 10px; padding: 6px 0; border-bottom: {"1px solid " + RULE if line else "0"};">'
                            + (f'<button type="button" data-abrir style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; border: 0; background: transparent; color: {INK}; text-align: left; padding: 6px 0; min-height: 56px;">' if not x['falta'] else '<div style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 6px 0;">')
                            + f'<span style="width: 40px; height: 40px; border-radius: 10px; border: 1px solid {AMBL if x["falta"] else RULE}; background: {AMBT if x["falta"] else CARD}; display: grid; place-items: center; '
                            f'color: {AMB if x["falta"] else ACC}; flex: none;">{ic(x["icono"], 20)}</span>'
                            f'<span style="flex: 1; min-width: 0; display: block;"><span style="display: block; font-weight: 700; line-height: 1.3;">{x["titulo"]}</span><span style="display: block; font-size: 13.5px; color: {AMB if x["falta"] else MUTED}; font-weight: {650 if x["falta"] else 400};">{x["falta"] if x["falta"] else x["sub"]}</span>'
                            + ('' if x['falta'] else f'<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 650; color: {ACC}; margin-top: 3px;">{ic("abrir", 14)}Abrir</span>')
                            + '</span>' + ('</div>' if x['falta'] else '</button>')
                            + ('' if x['falta'] else wa_btn('Mandar: ' + x['titulo'])) + '</div>')
    B = d['bodega']; E = d['equipo']
    body = (p_sec('Lo que más se manda', '', ''.join(fila(x, i < len(K) - 1) for i, x in enumerate(K)), 14)
            + p_sec('Los que más se piden', ir(p_link(d['ver_vinos']), '#/recursos/vinos'), ''.join(_favorito(v, True) for v in d['favoritos']))
            + p_sec('La bodega: para invitar', '', ''.join(f'<div data-k="{k}" style="display: flex; align-items: center; gap: 10px; padding: 4px 0; border-bottom: {"1px solid " + RULE if j < len(B) - 1 else "0"};">'
                                                          f'<button type="button" data-abrir style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; border: 0; background: transparent; color: {INK}; text-align: left; min-height: 56px; padding: 6px 0;">'
                                                          f'<span style="color: {ACC}; flex: none;">{ic(i, 22)}</span><span style="flex: 1; min-width: 0; display: block;"><span style="display: block; font-weight: 700;">{t}</span><span style="display: block; font-size: 13.5px; color: {MUTED};">{s}</span></span>{ic("abrir", 16, CHEV)}</button>{wa_btn("Mandar: " + t)}</div>'
                                                          for j, (k, i, t, s) in enumerate(B)))
            + p_sec('Para el equipo', '', ''.join(ir(p_row(t, s, line=j < len(E) - 1), a) for j, (t, s, a) in enumerate(E)), 22))
    return 'Recursos', p_top(d['buzon']) + band_ + body + p_foot('Recursos')


def vinos_tel(d):
    # d: pestanas, familias [[name, wines (each: slug, nombre, precio, premio, foto, ir)]], buzon.
    band_ = p_band(p_title('Recursos'), p_tabs(d['pestanas'], 'Vinos'), pb=0)
    body = ''.join(p_sec(f, p_count(str(len(L))), ''.join(_favorito(v, True) for v in L), 14) for f, L in d['familias'])
    return 'Recursos: los vinos', p_top(d['buzon']) + band_ + body + p_foot('Recursos')


def vino_hoja(F):
    return F['nombre'], p_sheet(F['nombre'], f'<div style="padding: 4px 16px 18px; display: flex; flex-direction: column; gap: 12px;">{vino_ficha(F, True)}</div>', 48)


# ---------------- Samples: the canvas frames ----------------
FOTO = 'vinos/aglianico.webp'
KIT = [{'k': 'sommeliers', 'icono': 'doc', 'titulo': 'Presentación para sommeliers 2026', 'sub': 'La que se manda primero a un restaurante.', 'lang': 'ES', 'falta': '', 'copiar': 'Copiar liga'},
       {'k': 'fichas', 'icono': 'glass', 'titulo': 'Fichas técnicas 2025', 'sub': 'Los 19 vinos: uva, crianza, maridaje.', 'lang': 'ES · EN', 'falta': '', 'copiar': 'Copiar liga'},
       {'k': 'precios', 'icono': 'list', 'titulo': 'Lista de precios 2027', 'sub': 'Precio a restaurante, distribuidor y público.', 'lang': '', 'falta': 'Falta. Pídela a Dirección.', 'copiar': 'Copiar liga'},
       {'k': 'tarjeta', 'icono': 'spark', 'titulo': 'Tu tarjeta digital', 'sub': 'hola.dosbuhos.com/joseluis: tu contacto y todo lo de la bodega.', 'lang': 'ES · EN', 'falta': '', 'copiar': 'Liga copiada'}]
FAVS = [{'slug': 'aglianico', 'nombre': 'Aglianico Gran Reserva', 'precio': '$1,150', 'premio': '97 pts', 'foto': FOTO, 'ir': ''},
        {'slug': 'tempranillo-gr', 'nombre': 'Tempranillo Gran Reserva', 'precio': '$697', 'premio': 'Oro · Bacchus 2026', 'foto': FOTO, 'ir': ''}]
BODEGA = [['visita', 'glass', 'Visita y degustación', 'Mié a dom · OpenTable'], ['eventos', 'users', 'Eventos y bodas', 'WhatsApp de Melanie']]
EQUIPO = [['Reglas del equipo', 'CRM semanal, comisión y KPIs: cómo se mide el trabajo.', ''], ['Materiales y fotos', 'Todo lo que se ha subido, por tipo.', '']]
BANDA = [['Vinos', '19', 'Cada uno con su botella, nota de cata y premios.', None], ['Promoción vigente', 'Bonificación 8%', 'Hasta el 31 de diciembre.', None]]
PEST = ['Para mandar', 'Vinos', 'Materiales de venta', 'Premios']
FICHA = {'nombre': 'Aglianico Gran Reserva', 'tipo': 'Tinto · el insignia', 'uva': '100% Aglianico · dos barricas al año', 'precio': '$1,150', 'foto': FOTO,
         'nota': 'Suelo volcánico, uva volcánica. Fruta negra, cardamomo, clavo, una acidez que no se rinde.', 'premios': [['97 pts', 'a'], ['Plata · Bruselas 2026', 'n']], 'para': ''}


def j_d_mandar():
    return mandar_comp({'pestanas': PEST, 'banda': BANDA, 'kit': KIT, 'favoritos': FAVS, 'bodega': BODEGA, 'equipo': EQUIPO, 'ver_vinos': 'Ver los 19', 'buzon': 4, 'quien': 'Eric · Dirección'})


def j_d_vinos():
    return vinos_comp({'pestanas': PEST, 'banda': BANDA, 'buzon': 4, 'quien': 'Eric · Dirección', 'ficha': FICHA,
                       'familias': [['Gran Reserva', [{'slug': 'aglianico', 'nombre': 'Aglianico Gran Reserva', 'tipo': 'Tinto · el insignia', 'precio': '$1,150', 'premios': [['97 pts', 'a']], 'foto': FOTO, 'sel': True},
                                                      {'slug': 'grenache', 'nombre': 'Grenache Gran Reserva', 'tipo': 'Tinto · Gran Reserva', 'precio': '$939', 'premios': [], 'foto': FOTO, 'sel': False}]]]})


def j_p_mandar():
    return mandar_tel({'pestanas': PEST, 'kit': KIT, 'favoritos': FAVS, 'bodega': BODEGA, 'equipo': EQUIPO, 'ver_vinos': 'Ver los 19', 'buzon': 1})


def j_p_vinos():
    return vinos_tel({'pestanas': PEST, 'buzon': 1, 'familias': [['Gran Reserva', FAVS]]})


def j_p_vino():
    return vino_hoja(FICHA)
