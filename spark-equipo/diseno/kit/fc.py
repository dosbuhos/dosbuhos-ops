# Stage 0 of the rollout (15 Dec 2026): the computer screens the Final never drew. Dirección (Eric) at 1366.
import re, json
import datos
from fd2 import *
from fd import CT, VT, PT, PRT, nw, acts, segl, sbtn, kvd, mut, num, hint, filt, people, pg, sec_h
from r3 import head_card
import fd, fd2, fp2

RT = ['Materiales de venta', 'Premios']


def rsearch(ph, w=300):
    return (f'<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; min-width: {w}px; border-radius: 10px; background: #5a5852; padding: 0 12px; '
            f'color: {BANDTXT};">{ic("search", 18)}<span>{ph}</span></label>')


def rright(admin_btn):
    return f'<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">{rsearch("Buscar ficha, vino, precio o premio")}{btn(admin_btn, "plus", "band")}</div>'


def rband(active):
    return band('Recursos', RT, active, [
        d_stat('Materiales', '35', '12 fichas, 2 listas de precios, 3 presentaciones y 18 fotos.'),
        d_stat('Compartidos en diciembre', '46', 'El más compartido: la ficha del Chenin Blanc 2024, 14 veces.'),
        d_stat('Promoción vigente', 'Bonificación 8%', 'Hasta el 31 de diciembre. 4 cuentas ya la ganaron y 6 están cerca.'),
        d_stat('Lista de precios 2027', 'Falta', 'Compromiso de Dirección para el jueves 17.', tone='a'),
    ], right=rright('Agregar material'))


def rchips(active):
    return status_tabs([('Fichas', 12, 'n'), ('Listas de precios', 2, 'n'), ('Presentaciones', 3, 'n'), ('Fotos', 18, 'n'), ('Dónde nos venden', 14, 'n')], active)


def li(n, s2, right=''):
    return (f'<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid {RULE};"><span style="min-width: 0;">'
            f'<b style="font-weight: 650;">{n}</b><br><span style="font-size: 13px; color: {MUTED};">{s2}</span></span>{right}</li>')


# ---------------- Recursos: Materiales de venta ----------------
def recursos():
    def promo(t, d, when, k, mine):
        return (f'<div style="flex: 1 1 320px; min-width: 0; padding: 12px 16px; border-radius: 12px; border: 1px solid {RULE}; background: {CARD};">'
                f'<div style="display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;"><b>{t}</b>{chip(when, k)}</div>'
                f'<p style="font-size: 14.5px; margin-top: 4px;">{d}</p><p style="font-size: 13.5px; color: {MUTED}; margin-top: 4px;">{mine}</p></div>')
    promos = (sec_h('Promociones', lnk('Abrir en Plan'))
              + '<div style="display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 26px;">'
              + promo('Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', 'Hasta el 31 dic', 'g', '4 cuentas ya la ganaron y 6 están cerca.')
              + promo('Cierres de inicio de año', 'Grenache 2021 y Malbec 2020 a precio especial, hasta agotar.', 'Empieza el 5 ene', 'n', 'Carlos entrega la lista de vinos y precios el 19 dic.')
              + '</div>')
    wa = (f'<button type="button" aria-label="Mandar por WhatsApp" style="width: 40px; height: 40px; border-radius: 10px; border: 1px solid {FIELD}; background: transparent; color: {INK}; '
          f'display: inline-grid; place-items: center;">{ic("wa", 18)}</button>')
    al = ['left', 'left', 'left', 'right', 'right']
    R = [('Chenin Blanc 2024', 'Ficha técnica y nota de cata', 'PDF · 2 páginas', 'Español e inglés', '14', True),
         ('Rosado 2025', 'Ficha técnica', 'PDF · 2 páginas', 'Español e inglés', '9', False),
         ('Grenache Gran Reserva 2019', 'Ficha técnica · Gran Oro en Bruselas 2024', 'PDF · 2 páginas', 'Español', '7', False),
         ('Tinto Joven Syrah 2023', 'Ficha técnica', 'PDF · 2 páginas', 'Español', '5', False),
         ('Sauvignon Blanc 2024', 'Ficha técnica y nota de cata', 'PDF · 2 páginas', 'Español e inglés', '4', False),
         ('Tempranillo Gran Reserva 2022', 'Ficha técnica', 'PDF · 2 páginas', 'Español', '3', False)]
    rows = [tr([nm(t, d), mut(nw(f)), mut(nw(i)), num(c, False), wa], al, sel=s)
            for t, d, f, i, c, s in R]
    reglas = (f'<a href="#" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 22px; padding: 12px 0; border-top: 1px solid {RULE}; border-bottom: 1px solid {RULE}; '
              f'color: {INK}; text-decoration: none;"><span><b style="font-weight: 700;">Reglas del equipo</b><br><span style="font-size: 14px; color: {MUTED};">CRM semanal, comisión y KPIs: cómo se mide el trabajo</span></span>'
              f'{ic("right", 18, CHEV)}</a>')
    left = (promos + filt(rchips('Fichas')) + hint('La más compartida del mes primero. Una fila abre el material; el botón lo manda por WhatsApp sin abrirlo.')
            + table(['Material', 'Formato', 'Idioma', 'Compartido en dic', ''], rows, al) + lnk('Ver las 12 fichas') + reglas)
    right = card(f"""{head_card('Ficha técnica y nota de cata · PDF', 'Chenin Blanc 2024', '2 páginas · español e inglés · actualizada el 3 de noviembre')}
{acts([('Abrir', 'doc'), ('Copiar liga', None)], ('Mandar por WhatsApp', 'wa'))}
<div>{h2('Compartida en diciembre', mut('14 veces'))}<div style="margin-top: 4px;">{kvd('José Luis', '8')}{kvd('Carlos', '4')}{kvd('Daniel', '2')}</div></div>
<div>{h2('A quién se le mandó')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">
{li('Restaurante Ébano', 'Carlos · ayer, por WhatsApp')}{li('Bodega Querétaro Gourmet', 'José Luis · 12 dic, por WhatsApp')}{li('Rosa de Sal', 'José Luis · 10 dic, por correo')}</ul>{lnk('Ver los 14')}</div>
<div style="display: flex; gap: 4px 18px; flex-wrap: wrap; border-top: 1px solid {RULE}; padding-top: 8px;">{lnk('Cambiar el archivo')}<a href="#" style="color: {MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">Quitar</a></div>""")
    return pg('Recursos, materiales de venta, etapa 0', 'Recursos', rband('Materiales de venta'), split(left, right))


# ---------------- Recursos: Dónde nos venden (the list the QR card shows) ----------------
def donde():
    def grupo(t, n, body):
        cnt = f'<span class="num" style="font-size: 14px; color: {MUTED}; font-weight: 500;">{n}</span>'
        return f'<section style="margin-top: 22px;">{sec_h(t + " " + cnt, sbtn("Copiar lista"))}{body}</section>'
    al = ['left', 'left', 'left']
    D = [('Ciudad de México y Centro', 'Ópalo Distribución', 'Renata Solís, ventas · 55 5555 0131'), ('Monterrey', 'Norvin', 'Héctor Garza, compras · 81 5555 0132'),
         ('Los Cabos', 'Cava Los Cabos', 'Paula Meza, ventas · 624 555 0133'), ('Cancún y Riviera Maya', 'Distribuidora Peninsular', 'Iván Cetina, ventas · 998 555 0134')]
    dist = table(['Plaza', 'Distribuidor', 'Para pedir'], [tr([f'<b style="font-weight: 650;">{p}</b>', d, mut(c)], al) for p, d, c in D], al)
    S = [('San Miguel de Allende', 'Hacienda Tres Cruces · Hotel Piedra Viva · La Mezcalera del Jardín · Cantina Los Arcos · Rosa de Sal'),
         ('Ciudad de México', 'Grupo Pinar Polanco · Bistró Lumbre · Mesón Tula, Condesa'), ('Querétaro', 'Casa Olmo'), ('Tulum', 'Casa Ceiba')]
    sirven = table(['Plaza', 'Restaurantes y hoteles'], [tr([f'<b style="font-weight: 650;">{nw(p)}</b>', l]) for p, l in S])
    U = [('Texas', 'Hill Country Wine Co. · Gulf Coast Spirits'), ('California', 'Pacific Cellars · Bay Wine Merchants · Sierra Imports'), ('Colorado', 'Front Range Beverage'),
         ('Illinois', 'Prairie Wine Partners'), ('Arizona', 'Sonoran Spirits'), ('Georgia', 'Peachtree Imports'), ('Nueva York', 'Hudson Selections')]
    usa = (table(['Estado', 'Distribuidores'], [tr([f'<b style="font-weight: 650;">{nw(p)}</b>', l]) for p, l in U])
           + f'<p style="font-size: 14.5px; padding: 12px 0; border-bottom: 1px solid {RULE};"><b>Cuentas en Texas:</b> Casa Ribera, Houston · Bodega Álamo, San Antonio · Hotel Pecos, Austin · La Loma Cantina, Austin · '
             f'Mesa Verde Kitchen, Dallas · Riverbend Wine Bar, San Antonio · Casa Lirio, Houston · The Copper Oak, Dallas · Olmo &amp; Vine, Austin.</p>')
    left = (filt(rchips('Dónde nos venden')) + hint('A quién mandar a un cliente que pregunta dónde comprar. En el Bajío y Querétaro vende directo la bodega.')
            + grupo('México: distribuidores', 4, dist) + grupo('México: dónde nos sirven', 10, sirven)
            + grupo('Estados Unidos: importador Lone Star Vinos', '10 distribuidores en 7 estados', usa))
    right = card(f"""{head_card('La lista de la tarjeta QR', 'Dónde nos venden', 'México y Estados Unidos. Es la misma del kit de prensa.')}
{acts([('Copiar todo', None), ('Abrir la tarjeta', None)], ('Mandar por WhatsApp', 'wa'))}
<div>{kvd('Distribuidores', '14: 4 en México y 10 en Estados Unidos', 130)}{kvd('Restaurantes y hoteles', '10 en México y 9 en Texas', 130)}{kvd('Se actualizó', 'el 13 de noviembre, con el reporte del importador', 130)}</div>
<div style="padding: 12px 14px; border-radius: 12px; background: {ACCT};"><p style="font-size: 13px; font-weight: 700; color: {ACC};">De dónde sale</p>
<p style="margin-top: 4px;">De Prospectos: los distribuidores catalogados y, en Estados Unidos, lo que está marcado para mostrarse en la tarjeta. Lo que cambies allá cambia aquí.</p></div>
<div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">{lnk('Abrir Distribuidores')}{lnk('Abrir Estados Unidos')}</div>""")
    return pg('Recursos, dónde nos venden, etapa 0', 'Recursos', rband('Materiales de venta'), split(left, right))


# ---------------- Recursos: Premios (the app's own list, public/marca.js) ----------------
MED = {'gg': ('Gran Oro', 4), 'g': ('Oro', 3), 's': ('Plata', 2), 'b': ('Bronce', 1), 'm': ('Mérito', 0)}
FAMILIA = [('Moscato Giallo Pet Nat', 'Espontáneo Pet Nat'), ('Moscato Giallo', '1524 Moscato Giallo'), ('Anaranjado', 'Espontáneo Anaranjado'), ('Grenache', 'Grenache Gran Reserva'),
           ('Aglianico', 'Aglianico Gran Reserva'), ('Tempranillo', 'Tempranillo Gran Reserva'), ('Cabernet Franc', 'Cabernet Franc Gran Reserva'), ('Cabernet Sauvignon', 'Cabernet Sauvignon Gran Reserva'),
           ('Sauvignon Blanc', 'Sauvignon Blanc'), ('Chenin Blanc', 'Chenin Blanc'), ('Espumoso Ros', '1524 Espumoso Rosé'), ('Espumoso Blanco', '1524 Espumoso Blanco'),
           ('Mosaico Tinto', '1524 Mosaico Tinto'), ('Selección Especial', 'Selección Especial'), ('Chardonnay', 'Chardonnay')]
DISC = {'gg': '#a67c00', 'g': '#a67c00', 's': '#868682', 'b': '#96592b', 'm': 'transparent'}


def _pts(m):
    return int(m.split(' ')[0]) if 'pts' in m else 0


def _corto(c):
    c = c.replace('Concours Mondial de Bruxelles', 'Bruselas').replace('Los Angeles International Wine Competition', 'Los Ángeles').replace('Los Angeles International · Label Design', 'Los Ángeles')
    return re.sub(r'Guía Catadores.*', 'Guía Catadores', re.sub(r'Bacchus.*', 'Bacchus', c))


def _premios():
    P = datos.premios()
    todos = []
    for p in P:
        for v, m in p['vinos']:
            y = re.search(r'(?:19|20)\d{2}', v)
            fam = next((f for f in FAMILIA if f[0] in v), (v, v))
            todos.append({'vino': v, 'm': m, 'p': p, 'cosecha': y.group(0) if y else '', 'fam': fam[1], 'etq': 'Label Design' in p['concurso']})
    return P, todos


def _peso(x):
    return _pts(x['m']) / 10 - 6 if _pts(x['m']) else MED[x['m']][1] + .5


def _frase(x):
    a = f'{_pts(x["m"])} puntos' if _pts(x['m']) else MED[x['m']][0] + (' al diseño de etiqueta' if x['etq'] else '')
    return a + f' · {_corto(x["p"]["concurso"])}' + (f' {x["p"]["anio"]}' if x['p']['anio'] else '')


def _lugar(x):
    # What sits beside the mark: for a score the guide and its year, for a medal the full phrase.
    return _corto(x['p']['concurso']) + (f' {x["p"]["anio"]}' if x['p']['anio'] else '') if _pts(x['m']) else _frase(x)


def _marca(m, size=16):
    if _pts(m):
        return f'<b class="num" style="font-weight: 700; white-space: nowrap;">{_pts(m)} <span style="font-size: 12.5px; font-weight: 500; color: {MUTED};">pts</span></b>'
    return (f'<span style="display: inline-block; width: {size}px; height: {size}px; border-radius: 50%; background: {DISC[m]}; border: 1.5px solid {"#8d877b" if m == "m" else DISC[m]}; '
            f'vertical-align: -3px;"></span>')


def premios():
    P, todos = _premios()
    cuenta = lambda k: sum(1 for x in todos if x['m'] == k and not x['etq'])
    mejor = max(todos, key=lambda x: _pts(x['m']))
    n90 = len({x['vino'] for x in todos if _pts(x['m']) >= 90})
    b = band('Recursos', RT, 'Premios', [
        d_stat('Gran Medalla de Oro', str(cuenta('gg')), 'Grenache 2019 · Bruselas 2024.'),
        d_stat('Medallas de oro', str(cuenta('g')), 'Bacchus 2026 y Los Ángeles 2025.'),
        d_stat('Medallas de plata', str(cuenta('s')), 'Bruselas y Los Ángeles, de 2021 a 2026.'),
        d_stat('Puntaje más alto', str(_pts(mejor['m'])), f'{mejor["vino"]} · Guía Catadores 2027.'),
        d_stat('Vinos con 90 puntos o más', str(n90), 'Guía Catadores del Vino Mexicano.'),
    ], right=rsearch('Buscar vino'))
    dest = [next(x for x in todos if x['m'] == 'gg'), mejor] + [x for x in todos if x['m'] == 'g']

    def tile(x):
        big = (f'<span class="num" style="font-size: 26px; font-weight: 700; line-height: 1;">{_pts(x["m"])}</span>' if _pts(x['m'])
               else f'<span style="width: 26px; height: 26px; border-radius: 50%; background: {DISC[x["m"]]}; display: block;"></span>')
        t = f'{_pts(x["m"])} puntos' if _pts(x['m']) else ('Gran Medalla de Oro' if x['m'] == 'gg' else 'Medalla de ' + MED[x['m']][0].lower())
        return (f'<div style="flex: 1 1 250px; min-width: 0; border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; align-items: center;">'
                f'<span style="flex: none; width: 34px; display: grid; place-items: center;">{big}</span><span style="min-width: 0;"><b style="display: block; font-weight: 700; font-size: 14.5px;">{t}</b>'
                f'<span style="display: block; font-size: 14px;">{x["vino"]}</span><span style="display: block; font-size: 13px; color: {MUTED};">{_corto(x["p"]["concurso"])} {x["p"]["anio"] or ""}</span></span></div>')
    abrir = sec_h('Para abrir la conversación') + f'<div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 26px;">{"".join(tile(x) for x in dest[:5])}</div>'
    G = {}
    for x in todos:
        G.setdefault(x['fam'], []).append(x)
    fam = sorted(({'n': k, 'L': sorted(L, key=lambda x: (-_peso(x), -(x['p']['anio'] or 0)))} for k, L in G.items()), key=lambda g: (-_peso(g['L'][0]), -len(g['L'])))
    al = ['left', 'left', 'right', 'left']
    rows = [tr([f'<b style="font-weight: 700;">{g["n"]}</b>', f'{_marca(g["L"][0]["m"])} <span style="margin-left: 6px;">{_lugar(g["L"][0])}</span>', num(str(len(g['L'])), False),
                mut(', '.join(sorted({x['cosecha'] for x in g['L'] if x['cosecha']}, reverse=True)[:4]))], al, sel=(i == 0)) for i, g in enumerate(fam[:8])]
    lista = (f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 8px;">{h2("Todos los reconocimientos")}{segl(["Por vino", "Por concurso"], "Por vino")}</div>'
             + hint('El vino con el premio más alto primero. Una fila abre todo lo que ha ganado, listo para copiar.')
             + table(['Vino', 'Lo mejor', 'Reconocimientos', 'Cosechas premiadas'], rows, al) + lnk(f'Ver los {len(fam)} vinos'))
    g0 = fam[0]
    items = ''.join(f'<li style="display: flex; gap: 10px; align-items: baseline; padding: 9px 0; border-bottom: 1px solid {RULE};"><span style="flex: 0 0 58px;">{_marca(x["m"])}</span>'
                    f'<span style="flex: 1; min-width: 0;">{_lugar(x)}</span>'
                    f'<span style="font-size: 13px; color: {MUTED}; white-space: nowrap;">{"Cosecha " + x["cosecha"] if x["cosecha"] else ""}</span></li>' for x in g0['L'])
    right = card(f"""{head_card('Vino · ' + str(len(g0['L'])) + ' reconocimientos', g0['n'], 'Del más alto al más reciente')}
{acts([('Copiar', None), ('Ver la ficha', 'doc')], ('Mandar por WhatsApp', 'wa'))}
<ul style="list-style: none; padding: 0; margin: 0;">{items}</ul>
<div>{h2('Para mandar')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">{li('Premios y puntajes (español)', 'PDF · 1 página · una hoja para mandar o imprimir', sbtn('Copiar liga'))}{li('Awards and scores (English)', 'PDF · 1 página', sbtn('Copiar liga'))}</ul></div>
<p style="font-size: 13px; color: {MUTED};">Fuente: la hoja de premios de Dos Búhos y la Guía Catadores del Vino Mexicano de Rodolfo Gerschman. Es la misma lista de la tarjeta QR y el kit de prensa.</p>""")
    return pg('Recursos, premios, etapa 0', 'Recursos', b, split(abrir + lista, right))


# ---------------- Buzón (Dirección: questions asked, notes written, notices from Spark) ----------------
def buzon():
    b = band('Buzón', None, None, [
        d_stat('Preguntas sin responder', '1', 'José Luis, desde ayer: los $28,600 a "Público en general".', tone='r'),
        d_stat('Avisos de hoy', '2', 'Daniel va atrás y hay un lead sin dueño hace 4 días.', tone='a'),
        d_stat('Respuesta a tus preguntas', '1.3 días', 'Promedio de diciembre. Noviembre: 2.6.'),
        d_stat('Notas que escribiste', '4', 'Esta semana. 3 para José Luis y 1 para Carlos.'),
    ], right=btn('Nueva pregunta', 'plus'))
    f = filt(people(), status_tabs([('Todo', 9, 'n'), ('Preguntas', 3, 'r'), ('Notas', 4, 'n'), ('Avisos', 2, 'a')], 'Todo'))
    al = ['left', 'left', 'left', 'left']
    L = [('Ayer', 'José Luis', '¿Los $28,600 a "Público en general" son ventas o muestras?', 'Pregunta tuya', chip('Sin responder', 'r'), True),
         ('Hoy', 'Daniel', 'Va atrás: 9 contactos de 18 y 3 cuentas vencidas', 'Aviso de Spark', chip('Aviso', 'a'), False),
         ('Hoy', 'Sin dueño', 'Lead sin dueño hace 4 días: Grupo Montaña, Monterrey', 'Aviso de Spark', chip('Aviso', 'a'), False),
         ('Hoy', 'José Luis', 'Bien: Rosa de Sal pidió $13,600', 'Nota tuya', chip('Nota', 'g'), False),
         ('Ayer', 'Carlos', 'Bien: Bistró Lumbre quiere el Chenin Blanc por copa', 'Nota tuya', chip('Nota', 'g'), False),
         ('Lunes', 'Carlos', '¿Qué vinos van en los cierres de inicio de año?', 'Pregunta tuya', chip('Respondida', 'g'), False),
         ('Lunes', 'Daniel', '¿Por qué 3 cuentas quedaron sin próxima fecha?', 'Pregunta tuya', chip('Respondida', 'g'), False),
         ('Lunes', 'José Luis', 'La propuesta de Nube Baja la revisa Diane antes', 'Nota tuya', chip('Nota', 'n'), False),
         ('Lunes', 'José Luis', 'Semana del 7 al 13: tu CRM quedó al día', 'Nota tuya', chip('Nota', 'g'), False)]
    rows = [tr([mut(nw(d)), nw(q), nm(t, k), e], al, sel=s) for d, q, t, k, e, s in L]
    left = f + hint('Lo que falta por responder primero; después, lo más reciente.') + table(['Cuándo', 'De quién o para quién', 'Mensaje', 'Estado'], rows, al)
    right = card(f"""{head_card('Pregunta para José Luis · ayer, 17:20', 'Público en general', 'Para hoy. Sin respuesta desde hace 1 día.')}
<div style="padding: 12px 14px; border-radius: 12px; background: {REDT}; border: 1px solid {REDL};"><p style="font-size: 13px; font-weight: 700; color: {RED};">Tu pregunta</p>
<p style="margin-top: 4px; font-weight: 600;">En Zoho hay $28,600 en pedidos a "Público en general" a tu nombre. ¿Son ventas o muestras? ¿A qué clientes van?</p></div>
{acts([('Ver los 2 pedidos', None), ('Cambiar la pregunta', None)], ('Recordarle por WhatsApp', 'wa'))}
<div>{kvd('La vio', 'Ayer a las 18:05, en el teléfono')}{kvd('Cuenta en', 'Revisión del lunes: preguntas sin responder')}</div>
<div><label for="nt" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Escribirle una nota</label>
<textarea id="nt" rows="3" placeholder="Lo que quieres que sepa" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;"></textarea>
<div style="display: flex; margin-top: 8px;">{btn('Mandar nota', None, 'sec', True)}</div></div>
<div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">{lnk('Ver todo lo de José Luis')}<a href="#" style="color: {MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">Quitar la pregunta</a></div>""")
    return pg('Buzón de Dirección, etapa 0', None, b, split(left, right))


# ---------------- Ajustes (Dirección only) ----------------
def ajustes():
    b = band('Ajustes', None, None, [
        d_stat('Hoja del CRM', 'Hoy, 6:00', 'Diario a las 6:00. 412 renglones.', tone='g'),
        d_stat('Zoho', 'Hoy, 12:00', 'A las 6:00, 12:00 y 18:00. 9 órdenes nuevas en diciembre.', tone='g'),
        d_stat('Siguientes pasos sugeridos', 'Hoy, 6:10', 'Para 14 cuentas con contacto reciente.', tone='g'),
        d_stat('Accesos', '5 personas', '3 del equipo de ventas y 2 de Dirección.'),
    ], right=btn('Sincronizar ahora', None, 'band'))

    def row(t, d, right):
        return (f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid {RULE};"><div style="min-width: 0;">'
                f'<p style="font-weight: 700;">{t}</p><p style="font-size: 14px; color: {MUTED};">{d}</p></div><div style="display: flex; gap: 8px; align-items: center; flex: none;">{right}</div></div>')
    datos = (f'<section>{sec_h("Datos")}'
             + row('Hoja del CRM', 'Lee la hoja de Drive todos los días a las 6:00. Última vez: hoy a las 6:00, 412 renglones.', chip('Bien', 'g'))
             + row('Zoho', 'Lee órdenes, facturas y cobranza a las 6:00, 12:00 y 18:00. Última vez: hoy a las 12:00.', chip('Bien', 'g'))
             + row('Siguientes pasos sugeridos', 'Después de leer la hoja. Última vez: hoy a las 6:10, para 14 cuentas.', chip('Bien', 'g'))
             + row('Reporte del importador de Estados Unidos', 'Se sube a mano. El último, del 13 de noviembre.', sbtn('Subir reporte nuevo')) + '</section>')
    al = ['left', 'left', 'left', 'right']
    A = [('joseluis@dosbuhos.example', 'José Luis', 'Vendedor: ve lo suyo'), ('daniel@dosbuhos.example', 'Daniel', 'Vendedor: ve lo suyo'),
         ('carlos@dosbuhos.example', 'Carlos', 'Director comercial: ve a todos, no da accesos'), ('eric@dosbuhos.example', 'Eric', 'Dirección: ve y cambia todo'),
         ('diane@dosbuhos.example', 'Diane', 'Dirección: ve y cambia todo')]
    quita = lambda: f'<a href="#" style="color: {MUTED}; font-weight: 650;">Quitar</a>'
    inp = f'min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};'
    alta = (f'<div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; margin-top: 12px;">'
            f'<div style="flex: 2 1 240px; min-width: 0;"><label for="a1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px;">Correo con el que entra al Hub</label><input id="a1" placeholder="nombre@dosbuhos.com" style="width: 100%; {inp}"></div>'
            f'<div style="flex: 1 1 150px; min-width: 0;"><label for="a2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px;">Quién es</label><select id="a2" style="width: 100%; {inp}"><option>José Luis</option></select></div>'
            f'{btn("Dar acceso", None, "sec")}</div>')
    accesos = (f'<section style="margin-top: 28px;">{sec_h("Quién ve qué", lnk("Ver el detalle por pantalla"))}'
               + hint('Un vendedor ve lo suyo, más el total del equipo contra la meta. Carlos y Dirección ven a todos. Aquí se liga el correo con el que entra cada quien.')
               + table(['Correo', 'Persona', 'Qué ve', ''], [tr([f'<b style="font-weight: 650;">{c}</b>', p, mut(q), quita()], al) for c, p, q in A], al) + alta + '</section>')
    reglas = (f'<section style="margin-top: 28px;">{sec_h("Metas y reglas")}'
              + row('Contactos por semana', '30 por persona. Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.', '')
              + row('Cierre de la semana', 'El lunes a las 21:00. Queda fija el martes a las 6:00.', '')
              + row('Semana sin el CRM al día', 'Cuesta 5% de la comisión del mes, cada vez.', '')
              + row('Peso de los KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.', '')
              + row('Eventos', 'La venta esperada debe ser al menos 3 veces el costo, con el vino a $300 por botella.', '')
              + row('Presupuesto 2026 y metas 2027', 'Se cargan en Plan, en Promociones y estrategia.', lnk('Abrir')) + '</section>')
    valor = (f'<section style="margin-top: 28px;">{sec_h("Valor al año y lo probable")}'
             + row('Valor al año de un prospecto', 'Spark pone el promedio de lo que nos compran al año las cuentas de ese tipo, y lo marca como Estimado hasta que quien lo lleva lo ajusta.', lnk('Ver los promedios'))
             + row('Lo probable, por etapa', 'Leads 10%, contacto inicial 15% y en proceso 35%: de cada 100 que llegaron ahí, los que terminaron comprando. Se vuelve a calcular cada mes.', lnk('Ver el historial'))
             + row('Próximo pedido de un cliente', 'Su pedido promedio, en la fecha que marca su ritmo. Los que compran por un distribuidor no tienen estimado.', '') + '</section>')
    correos = card(h2('Resúmenes por correo') + '<div style="margin-top: -8px;">'
                   + ''.join(f'<div style="padding: 10px 0; border-bottom: 1px solid {RULE};"><p style="font-weight: 650;">{t}</p><p style="font-size: 13.5px; color: {MUTED};">{d}</p></div>' for t, d in [
                       ('Resumen diario', 'Todos los días a las 7:00, a Eric y Diane. El de hoy salió a las 7:00.'),
                       ('Resumen para la junta', 'Los martes a las 7:30, con la semana ya cerrada.'),
                       ('Aviso al vendedor', 'En el momento, cuando le llega un lead, una tarea o una pregunta.')]) + '</div>'
                   + f'<div style="display: flex;">{lnk("Cambiar horas y destinatarios")}</div>')
    version = card(h2('Esta versión') + f'<div style="margin-top: -6px;">{kvd("Spark", "Versión del 16 de diciembre")}{kvd("Entraste como", "Eric · Dirección")}</div>')
    return pg('Ajustes, etapa 0', None, b, split(datos + accesos + reglas + valor, correos + '<div style="height: 16px;"></div>' + version))


# ---------------- Registrar on the computer: the menu under the button, and the form in the place of the card ----------------
def registrar_menu():
    def acc(n, s, line=True):
        return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; padding: 9px 0; '
                f'display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 52px;"><span style="min-width: 0;"><b style="display: block; font-weight: 700;">{n}</b>'
                f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{s}</span></span>{ic("right", 18, CHEV)}</button>')

    def opt(icon, title, sub, new=False, line=True):
        tag = chip('Nuevo', 'acc') if new else ''
        return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; background: transparent; color: {INK}; '
                f'padding: 10px 0; display: flex; align-items: center; gap: 12px; min-height: 56px;">'
                f'<span style="width: 36px; height: 36px; border-radius: 10px; background: {ACCT}; color: {ACC}; display: grid; place-items: center; flex: none;">{ic(icon, 18)}</span>'
                f'<span style="flex: 1; min-width: 0;"><span style="display: flex; align-items: center; gap: 8px; font-weight: 700;">{title}{tag}</span>'
                f'<span style="display: block; font-size: 13.5px; color: {MUTED};">{sub}</span></span>{ic("right", 18, CHEV)}</button>')
    menu = (f'<div style="position: relative; height: 0; z-index: 5;"><section role="dialog" aria-label="Registrar" style="position: absolute; top: -4px; right: 132px; width: 400px; background: {GROUND}; '
            f'border: 1px solid {RULE}; border-radius: 14px; box-shadow: 0 14px 36px rgba(28,26,24,.3); padding: 16px 18px 8px;">'
            f'<p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Contacto con una cuenta</p>'
            f'<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; padding: 0 12px; color: {MUTED};">{ic("search", 18)}<span>Buscar cuenta</span></label>'
            f'<p style="font-size: 13px; color: {MUTED}; font-weight: 650; margin-top: 12px;">Las últimas que abriste</p>'
            + acc('Mesón Tula, Condesa', 'Carlos · seguimiento vencido hace 1 día') + acc('Hotel Piedra Viva', 'José Luis · seguimiento vencido hace 9 días')
            + acc('Lone Star Vinos', 'Tito · casa · importador en Texas', False)
            + f'<p style="font-size: 14px; font-weight: 700; margin-top: 14px; padding-top: 12px; border-top: 1px solid {RULE};">Otra cosa</p>'
            + opt('check', 'Tarea para alguien del equipo', 'Qué, quién y para cuándo') + opt('plus', 'Cliente o prospecto nuevo', 'Un lugar que vas a trabajar tú')
            + opt('pin', 'Lead para alguien del equipo', 'Un lugar que conociste y quieres que otro siga', True) + opt('cal', 'Evento', 'Una cata, capacitación o cena por autorizar', line=False)
            + '</section></div>')
    html = fd.inicio()
    i = html.index('</header>') + len('</header>')
    html = html[:i] + menu + html[i:]
    return html.replace('<title>Inicio de Dirección, final</title>', '<title>Registrar en computadora, el menú, etapa 0</title>')


def registrar_panel():
    from phone import seg_btns, lab
    inp = f'width: 100%; min-height: 44px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 0 12px; font: inherit; color: {INK};'
    form = card(f'''<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">Registrar contacto</p>
<h2 style="font-family: {SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">Hotel Piedra Viva</h2></div>{icon_btn('x', 'Cerrar sin guardar', color=INK)}</div>
<div><label for="q0" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">A nombre de</label><select id="q0" style="{inp}"><option>José Luis</option></select></div>
<div>{lab('Cómo', f'<span style="font-size: 13px; color: {MUTED};">Hoy, 11:40 · <a href="#">cambiar</a></span>')}{seg_btns(['WhatsApp', 'Llamada', 'Visita', 'Correo'], 'Llamada')}</div>
<div>{lab('Cómo quedó')}{seg_btns(['Hizo pedido', 'Quiere muestra o cata', 'Lo va a pensar', 'No contestó', 'No por ahora'], 'Quiere muestra o cata')}</div>
<div><label for="q1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué pasó</label>
<textarea id="q1" rows="3" style="width: 100%; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: none;">Mariana confirma la cata el viernes con el chef. José Luis lleva Tempranillo Gran Reserva y Tinto Joven Syrah.</textarea></div>
<div>{lab('Próximo contacto')}{seg_btns(['Mañana', 'Viernes 18', 'En una semana', 'En dos semanas', 'Otra fecha', 'Cerrar la cuenta'], 'Viernes 18')}
<p style="font-size: 13px; color: {MUTED}; margin-top: 8px;">Sin fecha, este contacto cuenta contra su CRM de la semana.</p></div>
<div><label for="q2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué sigue</label><input id="q2" value="Cata con el chef: llevar 2 tintos" style="{inp}"></div>
<button type="button" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: {INK}; font-weight: 650; display: inline-flex; align-items: center; gap: 6px; text-align: left;">{ic('down', 18)}Más detalles: tipo de visita, etapa, botellas, tiempo</button>
<div style="display: flex; gap: 8px; border-top: 1px solid {RULE}; padding-top: 14px;">{btn('Guardar', 'check', 'pri', True, 48)}{btn('Cancelar', None, 'sec', False, 48)}</div>
<p style="font-size: 13px; color: {MUTED}; text-align: center; margin-top: -6px;">También queda en la hoja de Drive de José Luis.</p>''')
    html = fd.seguimiento()
    i, j = html.index('<aside'), html.index('</aside>') + len('</aside>')
    html = html[:i] + form + html[j:]
    return html.replace('<title>Seguimiento con la ficha abierta, final</title>', '<title>Registrar en computadora, el formulario en el lugar de la ficha, etapa 0</title>')
