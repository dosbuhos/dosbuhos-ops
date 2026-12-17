# Recursos, third version (Eric, 17 Dec 2026): one page per tab, real photos instead of icons, and the QR card's photo
# library by category. Live only (marcos.VIVOS): the app calls these with its data; no canvas frame draws them.
from fl import *
from desk import tabs, serif_h1
from fd import pg

TABS_REC = ['Para mandar', 'Vinos', 'Materiales y fotos', 'Premios', 'Dónde nos venden']
SERIF = "'Bodoni Moda', 'Bodoni 72', Didot, Georgia, serif"
CREMA = '#fbfaf6'; BORDE = '#e3ddcf'


def _shell(d, activo, cuerpo):
    # d: tel, buzon, quien. The phone: top bar, band with the title and the tabs, the page, the bottom bar.
    if d['tel']:
        b = p_band(p_title('Recursos'), p_tabs(TABS_REC, activo), pb=0)
        return 'Recursos', p_top(d['buzon']) + b + f'<div style="padding-bottom: 24px;">{cuerpo}</div>' + p_foot('Recursos')
    b = (f'<section style="background: {BAND}; color: {BANDTXT};"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 6px; display: flex; flex-direction: column; gap: 14px;">'
         f'{serif_h1("Recursos", 40)}{tabs(TABS_REC, activo, dark=True)}</div></section>')
    return 'Recursos', pg('Recursos', 'Recursos', b, f'<div style="max-width: 1180px;">{cuerpo}</div>', d['buzon'], d['quien'])


def _h2(t, kicker='', nota=''):
    k = f'<p style="font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: {ACC}; font-weight: 700;">{kicker}</p>' if kicker else ''
    n = f'<p style="font-size: 14.5px; line-height: 1.45; color: {MUTED}; margin-top: 4px;">{nota}</p>' if nota else ''
    return f'<div style="margin-bottom: 14px;">{k}<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 27px; margin-top: 2px;">{t}</h2>{n}</div>'


def _boton(t, data, primario=True, icono=''):
    if primario:
        return (f'<button type="button" {data} style="flex: 1; min-height: 44px; border: 0; border-radius: 11px; background: {ACC}; color: #fff; font-weight: 700; font-size: 15px; '
                f'display: inline-flex; align-items: center; justify-content: center; gap: 8px;">{ic(icono, 17) if icono else ""}{t}</button>')
    return (f'<button type="button" {data} style="min-width: 96px; min-height: 44px; border: 1px solid #c9c2b2; border-radius: 11px; background: transparent; color: {INK}; font-weight: 650; '
            f'font-size: 15px; padding: 0 14px;">{t}</button>')


def _pad(tel, html):
    return f'<div style="padding: 22px 16px 0;">{html}</div>' if tel else f'<div style="padding-top: 26px;">{html}</div>'


def _grid(tel, cols, html, gap=14):
    if tel:
        return f'<div style="display: flex; flex-direction: column; gap: {gap}px;">{html}</div>'
    return f'<div style="display: grid; grid-template-columns: repeat({cols}, minmax(0, 1fr)); gap: {gap + 4}px;">{html}</div>'


# ---------------- Para mandar: the links a client gets, each with its photo, and the person's own card ----------------
REC_MANDAR = {'tel': True, 'buzon': 1, 'quien': 'Eric · Dirección',
              'ligas': [{'k': 'b-visita', 'foto': 'https://hola.dosbuhos.com/photos/seated-tasting.jpg', 'titulo': 'Visita y degustación', 'sub': 'Recorrido y 4 vinos · mié a dom · OpenTable'}],
              'tarjeta': {'k': 'tarjeta', 'titulo': 'hola.dosbuhos.com/joseluis', 'sub': 'Tu tarjeta digital con todo lo de la bodega, para dejarla en cada visita.'}}


def rec_mandar(d=REC_MANDAR):
    tel = d['tel']
    tarjetas = ''.join(
        f'<div data-k="{x["k"]}" style="border-radius: 16px; overflow: hidden; background: {CREMA}; border: 1px solid {BORDE};">'
        f'<img src="{x["foto"]}" alt="" style="width: 100%; height: {150 if tel else 170}px; object-fit: cover; display: block; background: #ebe6da;">'
        f'<div style="padding: 12px 14px 14px;"><p style="font-family: {SERIF}; font-size: 23px; line-height: 1.2;">{x["titulo"]}</p>'
        f'<p style="font-size: 14px; color: {MUTED}; margin-top: 2px;">{x["sub"]}</p>'
        f'<div style="display: flex; gap: 10px; margin-top: 12px;">{_boton("Mandar", "data-mandar", True, "wa")}{_boton("Abrir", "data-abrir", False)}</div></div></div>'
        for x in d['ligas'])
    T = d['tarjeta']
    tarjeta = (f'<div data-k="{T["k"]}" style="border-radius: 16px; background: {TOP}; color: {BANDTXT}; padding: 18px; margin-top: 16px;">'
               f'<p style="font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: #e8c37a; font-weight: 700;">Tu tarjeta</p>'
               f'<p style="font-family: {SERIF}; font-size: 23px; margin-top: 6px; overflow-wrap: anywhere;">{T["titulo"]}</p>'
               f'<p style="font-size: 14px; color: {BANDMUTED}; margin-top: 4px;">{T["sub"]}</p>'
               f'<div style="display: flex; gap: 10px; margin-top: 12px; max-width: 420px;"><button type="button" data-mandar style="flex: 1; min-height: 44px; border: 0; border-radius: 11px; background: {BANDTXT}; color: {INK}; font-weight: 700;">Mandar mi tarjeta</button>'
               f'<button type="button" data-abrir style="min-width: 96px; min-height: 44px; border: 1px solid #6b6a66; border-radius: 11px; background: transparent; color: {BANDTXT}; font-weight: 650;">Abrir</button></div></div>')
    cuerpo = _pad(tel, _h2('Ligas para el cliente', 'Para mandar', 'Cada tarjeta es una liga. "Mandar" abre WhatsApp con el mensaje listo; "Abrir" te la enseña a ti.')
                  + _grid(tel, 3, tarjetas) + tarjeta)
    return _shell(d, 'Para mandar', cuerpo)


# ---------------- Vinos: one row per wine, its bottle, kind, price and medals ----------------
REC_VINOS = {'tel': True, 'buzon': 1, 'quien': 'Eric · Dirección', 'familias': ['Todas', 'Tintos'], 'familia': 'Todas', 'cuenta': '19 vinos',
             'vinos': [{'slug': 'tempranillo-gr', 'foto': 'vinos/tempranillo-gr.webp', 'nombre': 'Tempranillo Gran Reserva', 'tipo': 'Tinto · Gran Reserva', 'precio': '$697', 'premios': [['Oro · Bacchus 2026', True]]}]}


def rec_vinos(d=REC_VINOS):
    tel = d['tel']
    filtro = (p_chips([(f, '', MUTED) for f in d['familias']], d['familia'], pad='14px 16px 0') if tel
              else f'<div style="padding-top: 22px; display: flex; align-items: center; gap: 14px;">{d_filtro("Familia", d["familias"], d["familia"])}<span style="font-size: 14px; color: {MUTED}; margin-bottom: 10px;">{d["cuenta"]}</span></div>')
    filas = ''
    for v in d['vinos']:
        chips = ''.join(f'<span style="display: inline-block; padding: 3px 8px; border-radius: 999px; background: {"#f6ead0" if oro else "#ebe6da"}; color: {"#7a5200" if oro else "#4d4840"}; font-size: 12px; font-weight: 700;">{p}</span>' for p, oro in v['premios'])
        filas += (f'<button type="button" data-vino="{v["slug"]}" style="display: flex; gap: 14px; width: 100%; padding: 14px 0; border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; text-align: left;">'
                  f'<span style="flex: none; width: 76px; height: 120px; border-radius: 10px; background: #ede5d8; display: flex; align-items: flex-end; justify-content: center;">'
                  f'<img src="{v["foto"]}" alt="" style="height: 112px; width: 100%; object-fit: contain; display: block;"></span>'
                  f'<span style="flex: 1; min-width: 0; display: block;"><span style="display: block; font-weight: 700; font-size: 16px; line-height: 1.3;">{v["nombre"]}</span>'
                  f'<span style="display: block; font-size: 13.5px; color: {MUTED}; margin-top: 2px;">{v["tipo"]} · {v["precio"]}</span>'
                  f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px;">{chips}</span>'
                  f'<span style="display: inline-flex; margin-top: 9px; font-size: 14px; font-weight: 700; color: {ACC};">Ver ficha y mandar</span></span></button>')
    lista = (f'<div style="padding: 6px 16px 0;">{filas}</div>' if tel
             else f'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px;">{filas}</div>')
    return _shell(d, 'Vinos', filtro + lista)


# ---------------- Materiales y fotos: documents with their cover, then the photo library by category ----------------
REC_MATERIALES = {'tel': True, 'buzon': 1, 'quien': 'Eric · Dirección', 'boton': '', 'abierto': True, 'cargando': False,
                  'docs': [{'k': 'fichas', 'portada': 'mat/Dos-Buhos-Fichas-Tecnicas-2025-ES.webp', 'tipo': 'PDF', 'titulo': 'Fichas técnicas 2025', 'meta': 'Los 19 vinos · PDF', 'falta': ''}],
                  'cats': [{'i': '1', 'foto': 'https://hola.dosbuhos.com/press/library/thumbs/6fc63b5b4413.jpg', 'nombre': 'La finca', 'n': '22'}], 'fotos_total': 'Unas 1,000'}


def rec_materiales(d=REC_MATERIALES):
    tel = d['tel']
    docs = ''
    for x in d['docs']:
        portada = (f'<img src="{x["portada"]}" alt="" style="width: 84px; height: 60px; object-fit: cover; border-radius: 6px; box-shadow: 0 1px 3px rgba(28,26,24,.25); flex: none; background: #ebe6da;">'
                   if x['portada'] else f'<span style="width: 84px; height: 60px; border-radius: 6px; background: #ebe6da; color: {MUTED}; display: grid; place-items: center; font-size: 12px; font-weight: 700; letter-spacing: .08em; flex: none;">{x["tipo"]}</span>')
        acciones = (f'<span style="display: block; font-size: 13px; color: {AMB}; margin-top: 4px;">{x["falta"]}</span>' if x['falta']
                    else f'<span style="display: flex; gap: 16px; margin-top: 6px;"><button type="button" data-mandar style="border: 0; background: transparent; padding: 4px 0; color: {ACC}; font-weight: 700; font-size: 14px;">Mandar</button>'
                    f'<button type="button" data-abrir style="border: 0; background: transparent; padding: 4px 0; color: {INK}; font-weight: 700; font-size: 14px;">Abrir</button></span>')
        docs += (f'<div data-k="{x["k"]}" style="display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid {RULE};">{portada}'
                 f'<div style="flex: 1; min-width: 0;"><p style="font-weight: 700; font-size: 15.5px; line-height: 1.3;">{x["titulo"]}</p><p style="font-size: 13px; color: {MUTED}; margin-top: 2px;">{x["meta"]}</p>{acciones}</div></div>')
    docs_box = docs if tel else f'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px;">{docs}</div>'
    # the team's rules, and for Dirección the button to add a material
    sec = 'min-height: 44px; padding: 0 16px; border: 1px solid #c9c2b2; border-radius: 11px; background: transparent; font-weight: 650;'
    boton = (f'<div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px;"><button type="button" style="{sec} color: {INK};">Reglas del equipo</button>'
             + (f'<button type="button" style="{sec} color: {INK};">{d["boton"]}</button>' if d['boton'] else '') + '</div>')
    cats = ''.join(f'<button type="button" data-cat="{c["i"]}" style="display: block; min-width: 0; border: 0; padding: 0; background: transparent; color: {INK}; text-align: left;">'
                   f'<img src="{c["foto"]}" alt="" style="width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; border-radius: 8px; background: #ebe6da;">'
                   f'<span style="display: flex; justify-content: space-between; gap: 6px; margin-top: 6px; font-size: 14px; line-height: 1.3;"><span style="font-weight: 600;">{c["nombre"]}</span><span class="num" style="color: #8a8478; font-size: 12.5px;">{c["n"]}</span></span></button>'
                   for c in d['cats'])
    cuerpo_fotos = ''
    if d['abierto']:
        if d['cargando']:
            cuerpo_fotos = f'<p style="font-size: 14px; color: {MUTED}; padding: 4px 0 12px;">Cargando las categorías…</p>'
        elif len(d['cats']) > 0:
            cuerpo_fotos = f'<div style="display: grid; grid-template-columns: repeat({2 if tel else 4}, minmax(0, 1fr)); gap: 14px 10px; padding-bottom: 10px;">{cats}</div>'
        else:
            cuerpo_fotos = f'<p style="font-size: 14px; color: {MUTED}; padding: 4px 0 12px;">No se pudieron cargar las fotos. Abre hola.dosbuhos.com/press/library.</p>'
    fotos = (f'<section style="margin-top: 26px; border-top: 1px solid {RULE};">'
             f'<button type="button" data-fotos aria-expanded="{"true" if d["abierto"] else "false"}" style="display: flex; align-items: center; justify-content: space-between; width: 100%; border: 0; background: transparent; color: {INK}; text-align: left; padding: 18px 0 14px;">'
             f'<span><span style="display: block; font-family: {SERIF}; font-size: 28px;">Fotos</span><span style="display: block; margin-top: 2px; font-size: 14.5px; color: {MUTED};">{d["fotos_total"]}, por categoría</span></span>'
             f'{ic("x" if d["abierto"] else "down", 22)}</button>{cuerpo_fotos}</section>')
    cuerpo = _pad(tel, _h2('Para el cliente', 'Materiales de venta') + docs_box + boton + fotos)
    return _shell(d, 'Materiales y fotos', cuerpo)


# ---------------- One photo category, opened ----------------
REC_FOTOS = {'tel': True, 'buzon': 1, 'quien': 'Eric · Dirección', 'titulo': 'La finca', 'nota': '22 fotos. Toca una para abrirla en grande, mandarla o guardarla.',
             'fotos': [{'k': '0', 'thumb': 'https://hola.dosbuhos.com/press/library/thumbs/6fc63b5b4413.jpg'}]}


def rec_fotos(d=REC_FOTOS):
    tel = d['tel']
    grid = ''.join(f'<button type="button" data-foto="{f["k"]}" aria-label="Abrir la foto" style="display: block; border: 0; padding: 0; background: #ebe6da; border-radius: 4px; overflow: hidden;">'
                   f'<img src="{f["thumb"]}" alt="" loading="lazy" style="width: 100%; aspect-ratio: 1 / 1; object-fit: cover; display: block;"></button>' for f in d['fotos'])
    cuerpo = _pad(tel, f'<button type="button" data-categorias style="border: 0; background: transparent; padding: 6px 0; color: {ACC}; font-size: 12px; letter-spacing: .18em; text-transform: uppercase; font-weight: 700;">‹ Categorías</button>'
                  f'<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 30px; margin-top: 8px;">{d["titulo"]}</h2>'
                  f'<p style="font-size: 14.5px; color: {MUTED}; margin: 4px 0 12px;">{d["nota"]}</p>'
                  f'<div style="display: grid; grid-template-columns: repeat({3 if tel else 6}, minmax(0, 1fr)); gap: 4px;">{grid}</div>')
    return _shell(d, 'Materiales y fotos', cuerpo)


# ---------------- One photo, big, to send or save ----------------
REC_FOTO = {'url': 'https://hola.dosbuhos.com/press/library/thumbs/6fc63b5b4413.jpg', 'fondo': 'https://hola.dosbuhos.com/press/library/thumbs/6fc63b5b4413.jpg', 'pie': 'La finca · 1 de 22'}


def rec_foto(d=REC_FOTO):
    # a sheet over the category: the photo (its small copy shows while the big one loads), and what to do with it
    return (f'<div data-foto-hoja style="position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.92); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px; gap: 14px;">'
            f'<button type="button" data-cerrar-foto aria-label="Cerrar" style="position: absolute; top: 10px; right: 10px; width: 44px; height: 44px; border: 0; background: transparent; color: #f1ecdf; display: grid; place-items: center;">{ic("x", 24)}</button>'
            f'<img src="{d["url"]}" alt="" style="width: min(100%, 960px); height: 72vh; object-fit: contain; background: url({d["fondo"]}) center / contain no-repeat;">'
            f'<p style="color: #c9c4b7; font-size: 14px;">{d["pie"]}</p>'
            f'<div style="display: flex; gap: 10px; width: min(420px, 100%);"><button type="button" data-mandar-foto style="flex: 1; min-height: 44px; border: 0; border-radius: 11px; background: {ACC}; color: #fff; font-weight: 700;">Mandar</button>'
            f'<button type="button" data-bajar-foto style="flex: 1; min-height: 44px; border: 1px solid #6b6a66; border-radius: 11px; background: transparent; color: #f1ecdf; font-weight: 650;">Abrir en grande</button></div></div>')


# ---------------- Premios: the latest on top, then each wine with its medals ----------------
REC_PREMIOS = {'tel': True, 'buzon': 1, 'quien': 'Eric · Dirección', 'foto': 'https://hola.dosbuhos.com/photos/hacienda.jpg', 'arriba': 'Tempranillo Gran Reserva: Oro en Bacchus 2026',
               'vinos': [{'k': 'tempranillo-gr', 'nombre': 'Tempranillo Gran Reserva', 'premios': [['Oro · Bacchus 2026', True], ['95 pts · Catadores', False]]}]}


def rec_premios(d=REC_PREMIOS):
    tel = d['tel']
    hero = (f'<div style="border-radius: 16px; overflow: hidden; position: relative; height: {200 if tel else 230}px; margin: {"16px 16px 0" if tel else "26px 0 0"};">'
            f'<img src="{d["foto"]}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block;">'
            f'<div style="position: absolute; inset: 0; background: rgba(38,31,26,.66);"></div>'
            f'<div style="position: absolute; left: 20px; right: 20px; top: 22px; color: {BANDTXT};"><p style="font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: #e8c37a; font-weight: 700;">Lo más reciente</p>'
            f'<p style="font-family: {SERIF}; font-size: {24 if tel else 32}px; line-height: 1.2; margin-top: 6px;">{d["arriba"]}</p>'
            f'<button type="button" data-mandar-premios style="margin-top: 14px; min-height: 44px; padding: 0 16px; border: 0; border-radius: 11px; background: {BANDTXT}; color: {INK}; font-weight: 700;">Mandar la lista de premios</button></div></div>')
    filas = ''
    for v in d['vinos']:
        chips = ''.join(f'<span style="display: inline-block; padding: 3px 9px; border-radius: 999px; background: {"#f6ead0" if oro else "#ebe6da"}; color: {"#7a5200" if oro else "#4d4840"}; font-size: 12.5px; font-weight: 700;">{p}</span>' for p, oro in v['premios'])
        filas += (f'<div data-k="{v["k"]}" style="padding: 13px 0; border-bottom: 1px solid {RULE};"><p style="font-weight: 700; font-size: 15.5px;">{v["nombre"]}</p>'
                  f'<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px;">{chips}</div>'
                  f'<button type="button" data-mandar style="border: 0; background: transparent; padding: 6px 0 0; color: {ACC}; font-weight: 700; font-size: 14px;">Mandar</button></div>')
    lista = (f'<div style="padding: 14px 16px 0;">{filas}</div>' if tel
             else f'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px; padding-top: 14px;">{filas}</div>')
    return _shell(d, 'Premios', hero + lista)


# ---------------- Dónde nos venden: by kind, city by city ----------------
REC_DONDE = {'tel': True, 'buzon': 1, 'quien': 'Eric · Dirección', 'grupos': ['Distribuidores', 'Restaurantes'], 'grupo': 'Distribuidores',
             'filas': [['Ciudad de México', 'Grandes Viñedos de Francia · Acuyo · Vivid Distribución']], 'copiado': False}


def rec_donde(d=REC_DONDE):
    tel = d['tel']
    filtro = (p_chips([(g, '', MUTED) for g in d['grupos']], d['grupo'], pad='14px 16px 0') if tel
              else f'<div style="padding-top: 22px;">{d_filtro("Mostrar", d["grupos"], d["grupo"])}</div>')
    acciones = (f'<div style="display: flex; gap: 10px; margin: {"12px 16px 0" if tel else "0 0 6px"}; max-width: 440px;">{_boton("Mandar la lista", "data-mandar-lista", True, "wa")}'
                f'{_boton("Lista copiada" if d["copiado"] else "Copiar", "data-copiar-lista", False)}</div>')
    filas = ''.join(f'<div style="padding: 13px 0; border-bottom: 1px solid {RULE};"><p style="font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: {ACC}; font-weight: 700;">{c}</p>'
                    f'<p style="font-size: 15.5px; font-weight: 650; line-height: 1.45; margin-top: 4px;">{l}</p></div>' for c, l in d['filas'])
    lista = (f'<div style="padding: 8px 16px 0;">{filas}</div>' if tel
             else f'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 32px;">{filas}</div>')
    return _shell(d, 'Dónde nos venden', filtro + acciones + lista)


def ensayo():
    # What no frame shows, so the converter sees the types of every branch.
    for tel in [True, False]:
        rec_mandar({**REC_MANDAR, 'tel': tel})
        rec_vinos({**REC_VINOS, 'tel': tel})
        rec_materiales({**REC_MATERIALES, 'tel': tel})
        rec_materiales({**REC_MATERIALES, 'tel': tel, 'abierto': False, 'boton': 'Agregar material', 'docs': [{**REC_MATERIALES['docs'][0], 'portada': '', 'falta': 'Falta subirlo'}]})
        rec_materiales({**REC_MATERIALES, 'tel': tel, 'cargando': True})
        rec_materiales({**REC_MATERIALES, 'tel': tel, 'cats': []})
        rec_fotos({**REC_FOTOS, 'tel': tel})
        rec_premios({**REC_PREMIOS, 'tel': tel})
        rec_donde({**REC_DONDE, 'tel': tel})
        rec_donde({**REC_DONDE, 'tel': tel, 'copiado': True})
    rec_foto()
