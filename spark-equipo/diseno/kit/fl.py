# Final pass library for the Spark redesign: phone and computer primitives.
from lib import *

ICONS.update({
    'menu': 'M4 7h16M4 12h16M4 17h16',
    'plan': 'M9 11.5l2.2 2.2L15.5 9.4M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
    'nowifi': 'M4 4l16 16M8.5 12.8a5.5 5.5 0 0 1 3-1.2M5 9.4a11 11 0 0 1 3.4-2.2M12 7a11 11 0 0 1 7 2.4M14.6 11.9a5.5 5.5 0 0 1 1 .9M12 17h.01',
})
BR = '#5c5b57'      # rule on the dark band
REDL = '#e3c6bd'; AMBL = '#e8d3a8'; GRNL = '#c5dcc2'
CHEV = '#8d877b'    # chevrons on beige (3.4:1)
BCHEV = '#aaa59a'   # chevrons on the band (3.9:1)
FIELD = '#b9b2a4'

TPL = '''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>%(title)s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;display=swap">
<style>
body{margin:0}
*{box-sizing:border-box}
h1,h2,h3,p,ul,ol{margin:0}
button{font:inherit;cursor:pointer}
a{color:%(acc)s}a:hover{color:#5a1626}
svg{flex:none}
.num{font-variant-numeric:tabular-nums}
::placeholder{color:#655f56;opacity:1}
</style>
</helmet>
<div style="%(root)s">
%(body)s
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":%(w)s,"height":__PH__}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
'''
BASE = (f"font-family: Archivo, 'Helvetica Neue', Arial, sans-serif; font-size: 15px; line-height: 1.45; color: {INK}; "
        f"background: {GROUND}; font-variation-settings: 'wdth' 100; -webkit-font-smoothing: antialiased;")


def pdoc(title, body):
    # Phone frame: fixed 390 wide, as tall as its content (the builder fills __H__ and __PH__).
    root = BASE + ' width: 390px; min-height: __H__px; display: flex; flex-direction: column; position: relative;'
    return TPL % {'title': title, 'acc': ACC, 'root': root, 'body': body, 'w': 390}


def ddoc(title, body, w=1366):
    # Computer page: fluid, fills its frame.
    root = BASE + ' width: 100%; min-height: 100%;'
    return TPL % {'title': title, 'acc': ACC, 'root': root, 'body': body, 'w': w}


def bdoc(title, body, w):
    # Fixed board (map).
    root = BASE + f' width: {w}px; min-height: __H__px;'
    return TPL % {'title': title, 'acc': ACC, 'root': root, 'body': body, 'w': w}


def sbar(pct, pace=None, color=ACC, track=RULE, h=6, pace_color=INK):
    p = (f'<span style="position: absolute; left: {pace}%; top: -3px; bottom: -3px; width: 2px; background: {pace_color};"></span>'
         if pace is not None else '')
    return (f'<span style="display: block; position: relative; height: {h}px; border-radius: 3px; background: {track};">'
            f'<span style="display: block; width: {min(pct, 100)}%; height: 100%; border-radius: 3px; background: {color};"></span>{p}</span>')


# ---------------- Phone ----------------
def p_top(buzon=1):
    right = icon_btn('search', 'Buscar cuenta o material') + icon_btn('bell', 'Buzón', buzon) + icon_btn('menu', 'Más secciones')
    return (f'<header style="background: {TOP}; color: {BANDTXT}; display: flex; align-items: center; justify-content: space-between; '
            f'min-height: 56px; padding: 0 4px 0 16px;">{logo(21)}<div style="display: flex; align-items: center;">{right}</div></header>')


def p_nav(active, role='rep'):
    items = [('Inicio', 'home'), ('Cuentas', 'users'), ('Ventas', 'chart'), ('Recursos', 'doc') if role == 'rep' else ('Plan', 'plan')]
    out = ''.join(
        f'<a href="#" {"aria-current=\"page\" " if n == active else ""}style="flex: 1; min-height: 56px; display: flex; flex-direction: column; '
        f'align-items: center; justify-content: center; gap: 3px; color: {ACC if n == active else MUTED}; font-size: 12.5px; '
        f'font-weight: {700 if n == active else 550}; text-decoration: none;">{ic(i, 22)}{n}</a>' for n, i in items)
    return (f'<nav aria-label="Secciones" style="display: flex; background: {GROUND}; border-top: 1px solid {RULE}; '
            f'padding: 4px 6px 10px;">{out}</nav>')


def p_foot(active, role='rep', fab=True):
    # One round plus in the same corner of every screen with the bottom bar: it always opens the Registrar sheet.
    f = ''
    if fab:
        f = (f'<div style="display: flex; justify-content: flex-end; padding: 0 16px 10px; pointer-events: none;">'
             f'<button type="button" aria-label="Registrar" style="pointer-events: auto; width: 56px; height: 56px; border-radius: 50%; border: 0; '
             f'background: {ACC}; color: #fff; display: grid; place-items: center; box-shadow: 0 4px 14px rgba(38,31,26,.28);">{ic("plus", 26, "#fff", 2.2)}</button></div>')
    return f'<div style="margin-top: auto; position: sticky; bottom: 0; padding-top: 14px;">{f}{p_nav(active, role)}</div>'


def p_band(*parts, pb=4):
    return (f'<section style="background: {BAND}; color: {BANDTXT}; padding: 12px 16px {pb}px; display: flex; flex-direction: column; '
            f'gap: 10px;">{"".join(parts)}</section>')


def p_title(text, kicker='', right='', size=27):
    k = f'<p style="font-size: 14px; color: {BANDMUTED};">{kicker}</p>' if kicker else ''
    return (f'<div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 8px;">'
            f'<div style="min-width: 0;">{k}{serif_h1(text, size)}</div>{right}</div>')


def p_tabs(items, active):
    # Page tabs on the phone. With large system text they do not fit 360 px: the strip scrolls sideways on its own (the
    # page never does), each tab keeps its width and never runs into the next. The shell brings the active one into view.
    out = ''.join(
        f'<button type="button" {"aria-current=\"page\" " if t == active else ""}style="flex: none; min-height: 44px; min-width: 44px; padding: 0 1px; border: 0; '
        f'border-bottom: 3px solid {BANDTXT if t == active else "transparent"}; background: transparent; color: {BANDTXT if t == active else "#b9b2a4"}; '
        f'font-weight: {700 if t == active else 550}; font-size: 14.5px; font-variation-settings: \'wdth\' 88; white-space: nowrap;">{t}</button>' for t in items)
    return (f'<div><nav class="pestanas" style="display: flex; gap: 22px; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch;">{out}</nav>'
            f'<div style="border-top: 1px solid {BR};"></div></div>')


def p_stats(rows, flush=True):
    return f'<div style="margin-top: {"-10px" if flush else "0"};">{rows}</div>'


def p_stat(label, value, sub='', pct=None, pace=None, tone=None, first=False):
    col = {'r': '#f2a493', 'a': '#e8c37a', 'g': '#9fd0a8', None: BANDTXT}[tone]
    b = f'<span style="display: block; margin-top: 8px;">{sbar(pct, pace, ROSE, BR, 5, BANDTXT)}</span>' if pct is not None else ''
    s = f'<span style="display: block; font-size: 13.5px; color: {BANDMUTED}; margin-top: 5px; line-height: 1.35;">{sub}</span>' if sub else ''
    return (f'<button type="button" style="display: block; width: 100%; text-align: left; border: 0; border-top: {"0" if first else "1px solid " + BR}; '
            f'background: transparent; color: {BANDTXT}; padding: 10px 0 11px; min-height: 48px;">'
            f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">'
            f'<span style="font-size: 14px; color: {BANDMUTED}; font-weight: 600;">{label}</span>'
            f'<span style="display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;">'
            f'<span class="num" style="font-size: 20px; font-weight: 700; line-height: 1.1; color: {col};">{value}</span>{ic("right", 16, BCHEV)}</span></span>{b}{s}</button>')


def p_hero(label, value, sub=''):
    return (f'<div><p style="font-size: 13.5px; color: {BANDMUTED}; font-weight: 600;">{label}</p>'
            f'<p class="num" style="font-size: 42px; font-weight: 700; line-height: 1.05; letter-spacing: -0.015em;">{value}</p>'
            + (f'<p style="font-size: 14px; color: {BANDMUTED}; margin-top: 3px;">{sub}</p>' if sub else '') + '</div>')


def p_h2(text, right=''):
    return (f'<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 36px;">'
            f'<h2 style="font-size: 17px; font-weight: 700; display: flex; align-items: center; gap: 8px;">{text}</h2>{right}</div>')


def p_count(t):
    return f'<span class="num" style="color: {MUTED}; font-size: 14px;">{t}</span>'


def p_link(t):
    return f'<a href="#" style="display: inline-flex; align-items: center; justify-content: flex-end; min-height: 44px; min-width: 44px; font-weight: 650;">{t}</a>'


def p_sec(title, right='', body='', top=18):
    return f'<section style="padding: {top}px 16px 0;">{p_h2(title, right)}<div>{body}</div></section>'


def p_row(title, sub='', right='', line=True, extra='', rule=RULE):
    return (f'<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + rule if line else "0"}; '
            f'background: transparent; color: {INK}; padding: 11px 0; display: flex; align-items: flex-start; gap: 10px; min-height: 56px;">'
            f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; align-items: flex-start;">'
            f'<span style="font-weight: 700; font-size: 15.5px; line-height: 1.3;">{title}</span>'
            + (f'<span style="color: {MUTED}; font-size: 14px; line-height: 1.38;">{sub}</span>' if sub else '') + extra +
            f'</span><span style="display: flex; align-items: center; gap: 2px; padding-top: 1px;">{right}{ic("right", 18, CHEV)}</span></button>')


def p_block(title, n, rows, kind='r', note=''):
    bg, bd = (REDT, REDL) if kind == 'r' else (AMBT, AMBL)
    nt = f'<p style="font-size: 13.5px; color: {MUTED}; margin-top: 2px;">{note}</p>' if note else ''
    return (f'<section style="margin: 16px 16px 0; border: 1px solid {bd}; background: {bg}; border-radius: 12px; padding: 10px 14px 2px;">'
            f'<h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">{title} {chip(str(n), kind)}</h2>{nt}{rows}</section>')


def p_check(t, sub, due, k='n', p='Normal', tags='', line=True, rule=RULE, key=''):
    # key: which record this row is, for the live app (data-k). The sample passes none, so no frame carries it.
    dk = f' data-k="{key}"' if key else ''
    ring = ACC if p == 'Alta' else '#8d877b'
    pr = chip('Alta', 'acc') if p == 'Alta' else (chip('Baja', 'n') if p == 'Baja' else '')
    return (f'<div{dk} style="display: flex; align-items: flex-start; gap: 6px; border-bottom: {"1px solid " + rule if line else "0"}; padding: 8px 0;">'
            f'<button type="button" aria-label="Marcar hecha: {t}" style="width: 44px; height: 44px; margin: -4px 0 0 -10px; border: 0; '
            f'background: transparent; display: grid; place-items: center; flex: none;">'
            f'<span style="width: 24px; height: 24px; border-radius: 50%; border: 2px solid {ring}; display: block;"></span></button>'
            f'<button type="button" style="flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 4px 0 2px; '
            f'color: {INK}; min-height: 44px;"><span style="display: block; font-weight: 650; font-size: 15.5px; line-height: 1.3;">{t}</span>'
            + (f'<span style="display: block; font-size: 13.5px; color: {MUTED}; margin-top: 2px;">{sub}</span>' if sub else '')
            + f'<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">{pr}{chip(due, k)}{tags}</span></button></div>')


def p_chips(items, active, pad='14px 16px 2px'):
    # items: (label, count, colour of the count). One control, "Mostrar: <the chosen one> <its count>", that opens a sheet
    # with every choice (UX.md §7: filters behind one control, no rows of buttons). The choices keep their text and the
    # pressed one, so a screen reads a tap on them as it did on the old row of chips. The shell opens and closes the sheet.
    cur = items[0][0]; cn = items[0][1]; cc = items[0][2]; quien = False
    for l, n, c in items:
        if l == active:
            cur = l; cn = n; cc = c
        if l in ('Equipo', 'José Luis', 'Carlos', 'Daniel'):
            quien = True
    cap = 'Persona' if quien else 'Mostrar'
    opts = ''.join(
        f'<button type="button" {"aria-pressed=\"true\" " if l == active else ""}style="width: 100%; min-height: 52px; display: flex; align-items: center; gap: 10px; '
        f'border: 0; border-bottom: 1px solid {RULE}; background: transparent; color: {INK}; font-size: 16px; font-weight: {700 if l == active else 550}; text-align: left; padding: 0 2px;">'
        f'<span style="flex: 1;">{l}</span><span class="num" style="font-size: 14px; font-weight: 700; color: {c};">{n}</span>'
        f'<span style="width: 20px; display: inline-flex;">{ic("check", 18) if l == active else ""}</span></button>'
        for l, n, c in items)
    hoja = (f'<div data-filtro-hoja style="display: none; position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.45); align-items: flex-end;">'
            f'<div role="dialog" aria-label="{cap}" style="width: 100%; max-height: 80vh; overflow: auto; background: {GROUND}; border-radius: 18px 18px 0 0; padding: 6px 16px 28px;">'
            f'<div style="display: flex; align-items: center; justify-content: space-between; min-height: 52px;"><p style="font-size: 18px; font-weight: 700;">{cap}</p>'
            f'<button type="button" data-filtro-cierra aria-label="Cerrar" style="width: 44px; height: 44px; border: 0; background: transparent; color: {INK}; display: grid; place-items: center;">{ic("x", 20)}</button></div>'
            f'<div>{opts}</div></div></div>')
    abre = (f'<button type="button" data-filtro-abre aria-haspopup="dialog" style="width: 100%; min-height: 44px; display: flex; align-items: center; gap: 8px; padding: 0 12px; '
            f'border: 1px solid #c9c2b2; border-radius: 10px; background: transparent; color: {INK}; font-size: 15px; text-align: left;">'
            f'<span style="color: {MUTED};">{cap}:</span><b style="font-weight: 650;">{cur}</b><span class="num" style="font-size: 13px; font-weight: 700; color: {cc};">{cn}</span>'
            f'<span style="flex: 1;"></span>{ic("down", 18)}</button>')
    return f'<div data-filtro style="padding: {pad};">{abre}{hoja}</div>'


def d_filtro(cap, labels, active):
    # The computer's form of one filter control (UX.md §7): "<cap>: <the chosen one>" opens a small centred dialog with every
    # choice. The choices carry no aria-pressed so a screen does not read them as a row of chips; the chosen one is bold with a check.
    opts = ''.join(
        f'<button type="button" style="width: 100%; min-height: 44px; display: flex; align-items: center; gap: 10px; border: 0; border-bottom: 1px solid {RULE}; '
        f'background: transparent; color: {INK}; font-size: 15px; font-weight: {700 if l == active else 550}; text-align: left; padding: 0 2px;">'
        f'<span style="flex: 1;">{l}</span><span style="width: 20px; display: inline-flex;">{ic("check", 18) if l == active else ""}</span></button>'
        for l in labels)
    hoja = (f'<div data-filtro-hoja style="display: none; position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.45); align-items: center; justify-content: center; padding: 24px;">'
            f'<div role="dialog" aria-label="{cap}" style="width: min(420px, 100%); max-height: 80vh; overflow: auto; background: {GROUND}; border-radius: 18px; padding: 6px 18px 18px;">'
            f'<div style="display: flex; align-items: center; justify-content: space-between; min-height: 52px;"><p style="font-size: 18px; font-weight: 700;">{cap}</p>'
            f'<button type="button" data-filtro-cierra aria-label="Cerrar" style="width: 44px; height: 44px; border: 0; background: transparent; color: {INK}; display: grid; place-items: center;">{ic("x", 20)}</button></div>'
            f'<div>{opts}</div></div></div>')
    abre = (f'<button type="button" data-filtro-abre aria-haspopup="dialog" style="min-height: 40px; display: inline-flex; align-items: center; gap: 8px; padding: 0 12px; '
            f'border: 1px solid #c9c2b2; border-radius: 10px; background: transparent; color: {INK}; font-size: 14.5px;">'
            f'<span style="color: {MUTED};">{cap}:</span><b style="font-weight: 650;">{active}</b>{ic("down", 16)}</button>')
    return f'<div data-filtro style="margin-bottom: 10px;">{abre}{hoja}</div>'


def p_hint(t):
    return f'<p style="font-size: 13.5px; color: {MUTED}; padding: 8px 16px 0;">{t}</p>'


def p_yr(label, value, sub='', pct=None, pace=None, tone=None, line=True):
    # One number of the year on the light ground: name and value on a line, the bar, then what it means across the full width. Opens its screen.
    col = {'g': GRN, 'r': RED, None: INK}[tone]
    b = f'<span style="display: block; margin-top: 8px;">{sbar(pct, pace, ACC, RULE, 6, INK)}</span>' if pct is not None else ''
    s = f'<span style="display: block; font-size: 13.5px; color: {MUTED}; margin-top: 5px; line-height: 1.35;">{sub}</span>' if sub else ''
    return (f'<button type="button" style="display: block; width: 100%; text-align: left; border: 0; border-bottom: {"1px solid " + RULE if line else "0"}; '
            f'background: transparent; color: {INK}; padding: 11px 0 12px; min-height: 56px;">'
            f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">'
            f'<span style="font-size: 14px; color: {MUTED}; font-weight: 600;">{label}</span>'
            f'<span style="display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;">'
            f'<span class="num" style="font-size: 18px; font-weight: 700; line-height: 1.1; color: {col};">{value}</span>{ic("right", 16, CHEV)}</span></span>{b}{s}</button>')


def p_kv(k, v, sub='', line=True, sub_color=MUTED):
    s = f'<span style="display: block; font-size: 13px; color: {sub_color}; font-weight: {650 if sub_color != MUTED else 400};">{sub}</span>' if sub else ''
    return (f'<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 9px 0; '
            f'border-bottom: {"1px solid " + RULE if line else "0"};"><span style="font-size: 14px; color: {MUTED};">{k}</span>'
            f'<span style="text-align: right; font-weight: 650;">{v}{s}</span></div>')


def p_sheet(label, inner, under=64):
    return (f'<div style="background: rgba(28,26,24,.55); flex: 1; display: flex; flex-direction: column;">'
            f'<div aria-hidden="true" style="height: {under}px;"></div>'
            f'<section role="dialog" aria-label="{label}" style="background: {GROUND}; border-radius: 18px 18px 0 0; flex: 1; display: flex; flex-direction: column;">'
            f'<div style="display: flex; justify-content: center; padding-top: 8px;"><span style="width: 40px; height: 5px; border-radius: 3px; background: #c9c2b2;"></span></div>'
            f'{inner}</section></div>')


def sheet_head(kicker, title, sub='', size=24):
    k = f'<p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{kicker}</p>' if kicker else ''
    s = f'<p style="font-size: 14px; color: {MUTED}; margin-top: 3px;">{sub}</p>' if sub else ''
    return (f'<div style="padding: 4px 4px 0 16px; display: flex; align-items: flex-start; gap: 8px;">'
            f'<div style="flex: 1; min-width: 0; padding-top: 8px;">{k}<h1 style="font-family: {SERIF}; font-weight: 500; font-size: {size}px; '
            f'line-height: 1.15;">{title}</h1>{s}</div>{icon_btn("x", "Cerrar", color=INK)}</div>')


def p_bars(rows, total, fmt='${:,}', w1=104, w3=72):
    # label | bar | value, one colour: magnitude only
    return '<div style="display: flex; flex-direction: column; gap: 10px;">' + ''.join(
        f'<div style="display: grid; grid-template-columns: {w1}px 1fr {w3}px; align-items: center; gap: 10px; font-size: 14px;">'
        f'<span style="color: {MUTED};">{a}</span>{sbar(round(v / total * 100), color=ACC, h=10)}'
        f'<span class="num" style="text-align: right; font-weight: 650;">{fmt.format(v)}</span></div>' for a, v in rows) + '</div>'


# ---------------- Computer ----------------
NAV = ['Inicio', 'Cuentas', 'Prospectos', 'Ventas', 'Plan', 'Recursos']


def d_top(active, buzon=4, quien='Eric · Dirección'):
    # buzon, quien: what the live app knows of who is signed in; the defaults are the sample's
    nav = ''.join(
        f'<a href="#" {"aria-current=\"page\" " if n == active else ""}style="min-height: 60px; display: inline-flex; align-items: center; '
        f'padding: 0 2px; border-bottom: 3px solid {BANDTXT if n == active else "transparent"}; color: {BANDTXT if n == active else "#b9b2a4"}; '
        f'font-weight: {700 if n == active else 550}; text-decoration: none; white-space: nowrap;">{n}</a>' for n in NAV)
    # Who is signed in is a small round button with the initials, left of Registrar: the main action stays flush right, in the
    # same place for everyone, whatever the length of a name (Eric, 15 Dec). The name and the role are its label and its title.
    ini = ''.join(w[0] for w in quien.split(' · ')[0].split(' ')[:2] if w).upper()
    cuenta = (f'<button type="button" aria-label="Cuenta: {quien}" title="{quien}" style="width: 44px; height: 44px; border: 0; background: transparent; display: grid; '
              f'place-items: center; border-radius: 10px;"><span style="width: 34px; height: 34px; border-radius: 50%; border: 1px solid #6b6862; color: {BANDTXT}; '
              f'font-size: 13.5px; font-weight: 700; display: grid; place-items: center;">{ini}</span></button>')
    return (f'<header style="background: {TOP}; color: {BANDTXT}; display: flex; align-items: center; flex-wrap: wrap; gap: 8px 28px; padding: 0 24px; min-height: 60px;">'
            f'{logo(22)}<nav style="display: flex; gap: 22px; flex: 1; overflow-x: auto;">{nav}</nav>'
            f'<div style="display: flex; align-items: center; gap: 6px;">{icon_btn("search", "Buscar cuenta o material")}{icon_btn("bell", "Buzón", buzon)}{cuenta}'
            f'<button type="button" style="min-height: 44px; margin-left: 6px; padding: 0 14px; border-radius: 10px; border: 0; background: {ACC}; color: #fff; '
            f'font-weight: 650; display: inline-flex; align-items: center; gap: 6px;">{ic("plus", 18)}Registrar</button></div></header>')


def d_stat(label, value, sub, pct=None, pace=None, color=ROSE, link=None, tone=None):
    col = {'r': '#f2a493', 'a': '#e8c37a', 'g': '#9fd0a8', None: BANDTXT}[tone]
    b = f'<span style="display: block;">{sbar(pct, pace, color, BR, 6, BANDTXT)}</span>' if pct is not None else ''
    return (f'<button type="button" style="text-align: left; border: 0; background: transparent; color: {BANDTXT}; padding: 0; '
            f'display: flex; flex-direction: column; gap: 6px; min-width: 0; width: 100%;">'
            f'<span style="font-size: 13px; color: {BANDMUTED}; font-weight: 600; display: inline-flex; align-items: center; gap: 3px;">{label}{ic("right", 14, BCHEV)}</span>'
            f'<span class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05; letter-spacing: -0.01em; color: {col};">{value}</span>{b}'
            f'<span style="font-size: 13.5px; color: {BANDMUTED}; line-height: 1.4;">{sub}</span></button>')


# ---------------- Small chart: one count per month of the year (new clients). One series, each bar labelled, no legend. ----------------
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']


def mes_bars(vals, what='Clientes nuevos por mes en 2026', dark=True, h=26):
    mx_ = max(vals) or 1
    fg, mu, col, base = (BANDTXT, BANDMUTED, ROSE, BR) if dark else (INK, MUTED, ACC, RULE)
    said = ', '.join(f'{MESES[i]} {v}' for i, v in enumerate(vals) if v) or 'ninguno'
    cols = ''.join(
        f'<span style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 3px; min-width: 0;">'
        f'<span class="num" style="font-size: 12px; font-weight: 700; color: {fg}; line-height: 1; visibility: {"visible" if v else "hidden"};">{v}</span>'
        f'<span style="width: 100%; max-width: 12px; height: {max(2, round(v / mx_ * h))}px; border-radius: 2px 2px 0 0; background: {col if v else base};"></span>'
        f'<span style="font-size: 12px; color: {mu}; line-height: 1;">{MESES[i][0].upper()}</span></span>' for i, v in enumerate(vals))
    return (f'<span role="img" aria-label="{what}: {said}." style="display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; align-items: end; '
            f'height: {h + 32}px;">{cols}</span>')


def p_stat_x(label, value, sub, extra, first=False):
    # A phone band stat that carries a small chart under its line.
    return (f'<button type="button" style="display: block; width: 100%; text-align: left; border: 0; border-top: {"0" if first else "1px solid " + BR}; '
            f'background: transparent; color: {BANDTXT}; padding: 10px 0 11px; min-height: 48px;">'
            f'<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">'
            f'<span style="font-size: 14px; color: {BANDMUTED}; font-weight: 600;">{label}</span>'
            f'<span style="display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;">'
            f'<span class="num" style="font-size: 20px; font-weight: 700; line-height: 1.1;">{value}</span>{ic("right", 16, BCHEV)}</span></span>'
            f'<span style="display: block; font-size: 13.5px; color: {BANDMUTED}; margin-top: 5px; line-height: 1.35;">{sub}</span>'
            f'<span style="display: block; margin-top: 8px;">{extra}</span></button>')


def d_stat_chart(label, value, chart, sub):
    # A computer band stat with a small chart beside its number.
    return (f'<button type="button" style="text-align: left; border: 0; background: transparent; color: {BANDTXT}; padding: 0; '
            f'display: flex; flex-direction: column; gap: 6px; min-width: 0; width: 100%;">'
            f'<span style="font-size: 13px; color: {BANDMUTED}; font-weight: 600; display: inline-flex; align-items: center; gap: 3px;">{label}{ic("right", 14, BCHEV)}</span>'
            f'<span style="display: flex; align-items: flex-start; gap: 16px;"><span class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05; letter-spacing: -0.01em;">{value}</span>'
            f'<span style="flex: 1; min-width: 0; max-width: 200px; margin-top: -8px;">{chart}</span></span>'
            f'<span style="font-size: 13.5px; color: {BANDMUTED}; line-height: 1.4;">{sub}</span></button>')


def p_seg(items, active):
    # Two views of one block on the phone: one control, full width, 44 px.
    return ('<div role="group" aria-label="Vista" style="display: flex; padding: 3px; border-radius: 12px; border: 1px solid #b9b2a4; margin-top: 4px;">'
            + ''.join(f'<button type="button" {"aria-pressed=\"true\" " if t == active else ""}style="flex: 1 1 0; min-height: 44px; border: 0; border-radius: 9px; '
                      f'background: {INK if t == active else "transparent"}; color: {"#f6f4ee" if t == active else INK}; font-weight: 650; font-size: 15px;">{t}</button>' for t in items) + '</div>')


# ---------------- Notes on a task or an account: what was said lives in Spark, not in WhatsApp ----------------
NOTAS = {'ruta': 'notas/tarea', 'k': '3', 'titulo': 'Notas', 'filas': [
             {'quien': 'José Luis', 'cuando': 'Hoy, 11:40', 'texto': 'Propuesta para Nube Baja: Chenin, Rosado, Tempranillo Crianza y Aglianico.<br>Por copa a $190 los dos primeros.'},
             {'quien': 'Eric', 'cuando': 'Ayer, 18:05', 'texto': 'Que Diane la revise antes de mandarla.'}],
         'valor': '', 'placeholder': 'Escribe una nota o pega la respuesta', 'boton': 'Guardar nota', 'error': '', 'vacio': '', 'tel': True}


def notas_bloque(N=NOTAS):
    # N: ruta (where it saves: notas/tarea or notas/cuenta), k (the task's number or the account's name), titulo, filas
    # [quien, cuando, texto (escaped, line breaks as <br>)], newest first; valor (the draft), placeholder, boton, error,
    # vacio (said when there are none, '' for nothing), tel. The shell saves it (app.js: data-notas). Live only.
    F = N['filas']
    # live: the account's follow-ups from the CRM, each closed with what is written in the note (data-seg-hecho)
    S = N.get('segs') or []
    # live: an account's wines (what it buys, what is on its list) and its visits to the winery
    I = N.get('info')
    info = ''
    if I:
        filasV = ''.join(f'<div style="padding: 7px 0; border-top: 1px solid {RULE}; font-size: 14px;"><span style="display: block; font-weight: 650;">{v["vino"]}</span>'
                         f'<span style="display: block; color: {MUTED}; font-size: 13.5px;">{v["cuanto"]} · último: {v["cuando"]}</span></div>' for v in I['vinos'])
        info = (f'<div style="margin-bottom: 14px;"><p style="font-size: 14px; font-weight: 700;">Vinos que compra <span style="font-weight: 400; color: {MUTED};">· 12 meses</span></p>'
                + (filasV if len(I['vinos']) > 0 else f'<p style="font-size: 14px; color: {MUTED}; margin-top: 4px;">{I["vinosVacio"]}</p>')
                + f'<p style="font-size: 14px; font-weight: 700; margin-top: 12px;">En su carta</p>'
                + (f'<p style="font-size: 14px; margin-top: 2px;">{I["carta"]}</p>' if I['carta'] else f'<p style="font-size: 14px; color: {AMB}; margin-top: 2px;">{I["cartaVacio"]}</p>')
                + f'<p style="font-size: 14px; margin-top: 12px; padding: 8px 12px; border-radius: 10px; background: {GRNT if I["bodegaTono"] == "g" else AMBT}; color: {GRN if I["bodegaTono"] == "g" else AMB}; font-weight: 600;">{I["bodega"]}</p></div>')
    # live: contact data Spark found in the reps' mail; "Usar" or "No es" (data-sug, data-acc)
    Hh = N.get('hallado') or []
    hall = ''
    if len(Hh) > 0:
        hall = (f'<div style="border: 1px solid {RULE}; background: {GROUND}; border-radius: 10px; padding: 8px 12px; margin-bottom: 12px;"><p style="font-size: 13px; font-weight: 700;">Encontrado en los correos</p>'
                + ''.join(f'<div style="padding: 8px 0;{" border-top: 1px solid " + RULE + ";" if i > 0 else ""}"><p style="font-size: 14.5px;"><span style="color: {MUTED};">{x["campo"]}:</span> <b>{x["valor"]}</b></p>'
                          f'<p style="font-size: 12.5px; color: {MUTED}; margin-top: 2px;">{x["fuente"]}</p><div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px;">'
                          f'<button type="button" data-sug="{x["k"]}" data-acc="usar" style="min-height: 40px; padding: 0 14px; border: 0; border-radius: 10px; background: {INK}; color: #f6f4ee; font-weight: 650;">Usar</button>'
                          f'<button type="button" data-sug="{x["k"]}" data-acc="no" style="min-height: 40px; padding: 0 14px; border: 1px solid {FIELD}; border-radius: 10px; background: transparent; color: {INK}; font-weight: 650;">No es</button></div></div>'
                          for i, x in enumerate(Hh))
                + f'<p style="font-size: 12.5px; color: {MUTED}; margin-top: 2px;">Spark los leyó en los correos de ventas. Revisa antes de usarlos.</p></div>')
    segs = ''
    if len(S) > 0:
        segs = (f'<div style="border: 1px solid {AMBL}; background: {AMBT}; border-radius: 10px; padding: 8px 12px; margin-bottom: 12px;"><p style="font-size: 13px; font-weight: 700; color: {AMB};">Seguimiento del CRM</p>'
                # one column: the title, then the button and the date under it (no split columns on the phone, 17 Dec)
                + ''.join(f'<div style="padding: 8px 0;{" border-top: 1px solid " + AMBL + ";" if i > 0 else ""}">'
                          f'<span style="display: block; font-weight: 650; line-height: 1.3;">{x["titulo"]}</span>'
                          f'<span style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 6px;">'
                          f'<button type="button" data-seg-hecho="{x["k"]}" style="min-height: 40px; padding: 0 12px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; color: {INK}; font-weight: 650;">Hecho</button>'
                          f'<span style="font-size: 13px; color: {MUTED};">{x["sub"]}</span></span></div>'
                          for i, x in enumerate(S))
                + f'<p style="font-size: 12.5px; color: {MUTED}; margin-top: 2px;">Escribe abajo qué pasó y toca Hecho: queda como su respuesta.</p></div>')
    lista = ''.join(f'<li style="padding: 10px 0; border-top: 1px solid {RULE};"><p style="font-size: 13px; color: {MUTED}; font-weight: 650;">{x["quien"]} · {x["cuando"]}</p>'
                    f'<p style="font-size: 14.5px; margin-top: 2px; overflow-wrap: anywhere;">{x["texto"]}</p></li>' for x in F)
    return (f'<section data-notas="{N["ruta"]}" data-nk="{N["k"]}" style="{"padding: 14px 16px 0;" if N["tel"] else ""}">'
            + info + hall + segs
            + f'<div style="display: flex; justify-content: space-between; align-items: baseline;"><p style="font-size: 14px; font-weight: 700;">{N["titulo"]}</p>'
            + (f'<span class="num" style="font-size: 13.5px; color: {MUTED};">{len(F)}</span>' if F else '') + '</div>'
            f'<textarea data-nota rows="3" placeholder="{N["placeholder"]}" style="width: 100%; margin-top: 8px; border: 1px solid {FIELD}; border-radius: 10px; background: {GROUND}; padding: 10px 12px; font: inherit; color: {INK}; resize: vertical;">{N["valor"]}</textarea>'
            + (f'<p role="alert" style="font-size: 13px; color: {RED}; margin-top: 6px;">{N["error"]}</p>' if N['error'] else '')
            + f'<div style="display: flex; margin-top: 8px;">{btn(N["boton"], "check", "sec", True, 44)}</div>'
            + (f'<ul style="list-style: none; padding: 0; margin: 10px 0 0;">{lista}</ul>' if F else (f'<p style="font-size: 14px; color: {MUTED}; margin-top: 8px;">{N["vacio"]}</p>' if N['vacio'] else ''))
            + '</section>')


# ---------------- Prospección vs servicio (Eric, 17 Dec): where the CRM contacts go, new accounts or the ones we have ----------------
# Two series, the Embudo's validated pair on the card #f1ecdf: olive = new clients (prospección), blue = today's clients (servicio).
PROSP = '#8a8a24'; SERV = '#1a7fa8'
MEZCLA = {'tel': True, 'titulo': 'Prospección vs servicio · diciembre', 'nota': 'Contactos del CRM según su actividad. Noviembre: 21% prospección.',
          'filas': [{'quien': 'Equipo', 'n': '58 contactos', 'p': 22, 's': 78, 'pn': 13, 'sn': 45}, {'quien': 'José Luis', 'n': '31 contactos', 'p': 16, 's': 84, 'pn': 5, 'sn': 26}]}


def mezcla_bloque(M=MEZCLA):
    # M: tel, titulo, nota, filas [{quien, n (how many contacts, in words), p and s (percent), pn and sn (counts)}]. One column:
    # the name and count on a line, the 100% bar under it, then both shares in words. Live only.
    ley = (f'<span style="display: inline-flex; align-items: center; gap: 6px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {PROSP};"></span>Prospección</span>'
           f'<span style="display: inline-flex; align-items: center; gap: 6px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: {SERV};"></span>Servicio</span>')
    filas = ''
    for i, f in enumerate(M['filas']):
        barra = ''
        if f['p'] > 0:
            barra += f'<span title="Prospección {f["p"]}%" style="width: {f["p"]}%; background: {PROSP}; border-radius: 4px 0 0 4px;{" border-radius: 4px;" if f["s"] == 0 else ""}"></span>'
        if f['s'] > 0:
            barra += f'<span title="Servicio {f["s"]}%" style="flex: 1; background: {SERV}; border-radius: 0 4px 4px 0;{" border-radius: 4px;" if f["p"] == 0 else ""}"></span>'
        if f['p'] == 0 and f['s'] == 0:
            barra = f'<span style="flex: 1; background: {RULE}; border-radius: 4px;"></span>'
        if not M['tel']:
            # the computer has room for one line a person: name, bar, shares
            filas += (f'<div style="display: grid; grid-template-columns: 110px 1fr 330px; gap: 14px; align-items: center; padding: 7px 0;{" border-top: 1px solid " + RULE + ";" if i > 0 else ""}">'
                      f'<b style="font-size: 14.5px; font-weight: {750 if i == 0 else 650};">{f["quien"]}</b>'
                      f'<div style="display: flex; gap: 2px; height: {12 if i == 0 else 8}px;">{barra}</div>'
                      f'<p style="font-size: 13.5px;"><b class="num">{f["p"]}%</b> prospección ({f["pn"]}) · <b class="num">{f["s"]}%</b> servicio ({f["sn"]}) <span style="color: {MUTED};">· {f["n"]}</span></p></div>')
            continue
        filas += (f'<div style="padding: 9px 0;{" border-top: 1px solid " + RULE + ";" if i > 0 else ""}">'
                  f'<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14.5px;"><b style="font-weight: {750 if i == 0 else 650};">{f["quien"]}</b><span style="color: {MUTED}; font-size: 13.5px;">{f["n"]}</span></div>'
                  f'<div style="display: flex; gap: 2px; height: {12 if i == 0 else 8}px; margin-top: 6px;">{barra}</div>'
                  f'<p style="font-size: 13.5px; margin-top: 5px;"><b class="num">{f["p"]}%</b> prospección ({f["pn"]}) · <b class="num">{f["s"]}%</b> servicio ({f["sn"]})</p></div>')
    return (f'<section data-mezcla style="margin: {"14px 16px 0" if M["tel"] else "0 0 14px"}; border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 10px 14px 6px;">'
            f'<h2 style="font-size: 16.5px; font-weight: 700;">{M["titulo"]}</h2>'
            f'<p style="display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; color: {MUTED}; margin-top: 4px;">{ley}</p>{filas}'
            f'<p style="font-size: 13px; color: {MUTED}; padding: 4px 0 6px;">{M["nota"]}</p></section>')


# ---------------- Clients in the last 90 days (Eric, 17 Dec): reorder rate and net growth, the team and each person ----------------
CLIENTES = {'tel': True, 'titulo': 'Clientes · últimos 90 días', 'nota': 'Recompra: de los clientes que pidieron entre 90 y 180 días atrás, cuántos volvieron a pedir. Hace un mes: 64%.',
            'filas': [{'quien': 'Equipo', 'rec': 58, 'rect': '29 de 50 volvieron a pedir', 'nuevos': 6, 'perdidos': 21, 'neto': '−15', 'tono': 'r'},
                      {'quien': 'Carlos', 'rec': 70, 'rect': '14 de 20 volvieron a pedir', 'nuevos': 3, 'perdidos': 6, 'neto': '−3', 'tono': 'r'}]}


def clientes_bloque(K=CLIENTES):
    # K: tel, titulo, nota, filas [{quien, rec (0-100 or None), rect, nuevos, perdidos, neto (signed text), tono of the net}].
    # The reorder rate is a bar in the blue of today's clients; new and lost are words with their tone, never colour alone.
    filas = ''
    for i, f in enumerate(K['filas']):
        bar = (f'<div style="display: flex; height: {12 if i == 0 else 8}px; background: {RULE}; border-radius: 4px;"><span style="width: {f["rec"]}%; background: {SERV}; border-radius: 4px;"></span></div>'
               if f['rec'] is not None else f'<p style="font-size: 13.5px; color: {MUTED};">Sin clientes que comparar.</p>')
        rec = f'<b class="num">{f["rec"]}%</b> recompra <span style="color: {MUTED};">· {f["rect"]}</span>' if f['rec'] is not None else ''
        nv = f'{f["nuevos"]} {"nuevo" if f["nuevos"] == 1 else "nuevos"}'
        pd = f'{f["perdidos"]} {"perdido" if f["perdidos"] == 1 else "perdidos"}'
        neto = ((f'<span style="color: {GRN}; font-weight: 700;">+{nv}</span>' if f['nuevos'] > 0 else f'<span style="color: {MUTED};">{nv}</span>') + ' · '
                + (f'<span style="color: {RED}; font-weight: 700;">−{pd}</span>' if f['perdidos'] > 0 else f'<span style="color: {MUTED};">{pd}</span>') + ' · '
                f'<b style="color: {GRN if f["tono"] == "g" else RED if f["tono"] == "r" else INK};">neto {f["neto"]}</b>')
        linea = f'border-top: 1px solid {RULE};' if i > 0 else ''
        if not K['tel']:
            filas += (f'<div style="display: grid; grid-template-columns: 110px 1fr 300px; gap: 14px; align-items: center; padding: 7px 0; {linea}">'
                      f'<b style="font-size: 14.5px; font-weight: {750 if i == 0 else 650};">{f["quien"]}</b><div><div>{bar}</div><p style="font-size: 13.5px; margin-top: 4px;">{rec}</p></div>'
                      f'<p style="font-size: 13.5px;">{neto}</p></div>')
            continue
        if i > 0:
            # a person on the phone: the bar and one line, so the four people fit in little space
            corto = f'<b class="num">{f["rec"]}%</b> recompra · ' if f['rec'] is not None else ''
            filas += (f'<div style="padding: 8px 0; {linea}"><b style="font-size: 14.5px; font-weight: 650;">{f["quien"]}</b>'
                      + (f'<div style="margin-top: 5px;">{bar}</div>' if f['rec'] is not None else '') + f'<p style="font-size: 13.5px; margin-top: 4px;">{corto}{neto}</p></div>')
            continue
        filas += (f'<div style="padding: 9px 0; {linea}"><b style="font-size: 14.5px; font-weight: 750;">{f["quien"]}</b>'
                  f'<div style="margin-top: 6px;">{bar}</div><p style="font-size: 13.5px; margin-top: 5px;">{rec}</p><p style="font-size: 13.5px; margin-top: 3px;">{neto}</p></div>')
    return (f'<section data-clientes style="margin: {"14px 16px 0" if K["tel"] else "0 0 14px"}; border: 1px solid {RULE}; background: {CARD}; border-radius: 12px; padding: 10px 14px 6px;">'
            f'<h2 style="font-size: 16.5px; font-weight: 700;">{K["titulo"]}</h2>{filas}'
            f'<p style="font-size: 13px; color: {MUTED}; padding: 4px 0 6px;">{K["nota"]}</p></section>')


# ---------------- Wins (Eric, 17 Dec): new accounts and clients won back, celebrated first with Spark's ✦ ----------------
LOGROS = {'tel': True, 'titulo': 'Logros del equipo', 'cuenta': 3, 'estrellas': 3, 'resumen': '3 cuentas nuevas en diciembre. En noviembre: 2.', 'mas': '',
          'filas': [{'titulo': 'Casa Olmo', 'sub': 'José Luis abrió la cuenta · primer pedido $11,700 · ayer · Mosaico Blanco, Tempranillo Reserva', 'tipo': 'Cuenta nueva'},
                    {'titulo': 'Fonda Ámbar', 'sub': 'Carlos la recuperó tras 140 días sin pedir · $6,800 · 9 dic', 'tipo': 'Regresó'}]}


def logros_bloque(G=LOGROS):
    # G: tel, titulo, cuenta (new accounts this month), estrellas (kept for the data, not drawn), resumen, filas [{titulo, sub, tipo}], mas.
    # A new account gets a gold sparkle by its name (Eric, 17 Dec: the star by the account, not in the heading, and special).
    chispa = ('<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style="flex: none; filter: drop-shadow(0 0 3px rgba(232,184,74,.75));">'
              '<defs><linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a1"/><stop offset=".45" stop-color="#e8b84a"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs>'
              '<path fill="url(#oro)" d="M11 3C11.7 8.6 14.4 11.3 20 12C14.4 12.7 11.7 15.4 11 21C10.3 15.4 7.6 12.7 2 12C7.6 11.3 10.3 8.6 11 3Z"/>'
              '<path fill="url(#oro)" d="M19.5 1C19.8 2.9 20.6 3.7 22.5 4C20.6 4.3 19.8 5.1 19.5 7C19.2 5.1 18.4 4.3 16.5 4C18.4 3.7 19.2 2.9 19.5 1Z"/></svg>')
    filas = ''.join(f'<div style="padding: 9px 0; border-top: 1px solid #ecc9d0;"><div style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px;">'
                    f'<span style="display: inline-flex; align-items: center; gap: 6px;">{chispa if x["tipo"] == "Cuenta nueva" else ""}<b style="font-size: 15px;">{x["titulo"]}</b></span>'
                    f'{chip(x["tipo"], "g" if x["tipo"] == "Cuenta nueva" else "n")}</div>'
                    f'<p style="font-size: 13.5px; color: {MUTED}; margin-top: 3px;">{x["sub"]}</p></div>' for x in G['filas'])
    return (f'<section data-logros style="margin: {"14px 16px 0" if G["tel"] else "0 0 18px"}; border: 1px solid #ecc9d0; background: {ACCT}; border-radius: 12px; padding: 12px 14px 8px;">'
            f'<h2 style="font-size: 17px; font-weight: 750;">{G["titulo"]}</h2>'
            f'<p style="font-size: 14px; margin: 3px 0 6px;"><b class="num" style="color: {ACC}; font-size: 20px;">{G["cuenta"]}</b> {G["resumen"]}</p>'
            f'{filas}' + (f'<p style="font-size: 13px; color: {MUTED}; padding: 4px 0;">{G["mas"]}</p>' if G['mas'] else '') + '</section>')