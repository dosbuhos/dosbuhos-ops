# Shared building blocks for the Spark redesign artboards (Pulso hybrid style).
INK = '#1c1a18'; MUTED = '#655f56'; RULE = '#dcd6c8'; GROUND = '#f6f4ee'; CARD = '#f1ecdf'
TOP = '#261f1a'; BAND = '#444340'; BANDTXT = '#f1ecdf'; BANDMUTED = '#c9c4b7'
ACC = '#7a1f33'; ACCT = '#f3e4e6'; RED = '#a3301e'; REDT = '#f7e4df'; AMB = '#855600'; AMBT = '#f5e8cc'
GRN = '#2a6a3c'; GRNT = '#e2eddf'; ROSE = '#e7a9b5'
SERIF = "'Bodoni Moda', 'Bodoni 72', Didot, serif"

ICONS = {
    'spark': 'M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4L3.5 11l6.4-2.1z',
    'wa': 'M4 20l1.3-3.9A8 8 0 1 1 8 19.4zM9 9.5c.3 2 1.7 3.6 3.6 4.4l1.1-1.1 1.8.8-.4 1.6c-3 .3-6.7-3-6.6-6.3l1.6-.4.8 1.8z',
    'tel': 'M5 4h3.5l1.8 4.5-2.2 1.4a11 11 0 0 0 6 6l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z',
    'plus': 'M12 5v14M5 12h14', 'check': 'M5 12.5l4.5 4.5L19 7.5', 'right': 'M9 6l6 6-6 6', 'left': 'M15 6l-6 6 6 6',
    'x': 'M6 6l12 12M18 6L6 18', 'bell': 'M6 9a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9zM10 20.5h4',
    'home': 'M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z', 'list': 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    'chart': 'M4 20V10M10 20V4M16 20v-7M21 20H3', 'inbox': 'M3 13l3-8h12l3 8v6H3zM3 13h5l1.5 2.5h5L16 13h5',
    'cal': 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', 'info': 'M12 8h.01M11 12h1v5h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    'mic': 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3',
    'pin': 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    'down': 'M6 9l6 6 6-6', 'search': 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM16.5 16.5L21 21', 'mail': 'M3 6h18v12H3zM3 7l9 6 9-6',
    'users': 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14a7 7 0 0 1 4 7',
    'doc': 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7', 'sparkle': 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
}


def ic(name, size=18, color='currentColor', sw=1.8):
    return (f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" fill="none" stroke="{color}" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{ICONS[name]}"></path></svg>')


def doc(title, body, w=None, h=None, page=False):
    root = (f'font-family: Archivo, \'Helvetica Neue\', Arial, sans-serif; font-size: 15px; line-height: 1.45; color: {INK}; '
            f'background: {GROUND}; font-variation-settings: \'wdth\' 100; -webkit-font-smoothing: antialiased;')
    root += ' width: 100%; min-height: 100%;' if page else f' width: {w}px; position: relative;'
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;display=swap">
<style>
body{{margin:0}}
*{{box-sizing:border-box}}
h1,h2,h3,p{{margin:0}}
button{{font:inherit;cursor:pointer}}
a{{color:{ACC}}}a:hover{{color:#5a1626}}
svg{{flex:none}}
.num{{font-variant-numeric:tabular-nums}}
</style>
</helmet>
<div style="{root}">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''


def logo(size=21):
    return (f'<div style="display: inline-flex; align-items: center; gap: 8px;">{ic("spark", 20, "#e7a9b5", 1.6)}'
            f'<span style="font-family: {SERIF}; font-weight: 500; font-size: {size}px; line-height: 1; color: {BANDTXT};">Spark</span></div>')


def chip(text, kind='n', small=False):
    c = {'r': (RED, REDT), 'a': (AMB, AMBT), 'g': (GRN, GRNT), 'n': (MUTED, '#ebe6da'), 'acc': (ACC, ACCT)}[kind]
    fs = 12.5 if small else 13
    return (f'<span style="display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 999px; '
            f'background: {c[1]}; color: {c[0]}; font-size: {fs}px; font-weight: 650; white-space: nowrap;">{text}</span>')


def btn(text, icon=None, kind='pri', full=False, h=44):
    st = {'pri': f'background: {ACC}; color: #fff; border: 0;',
          'sec': f'background: transparent; color: {INK}; border: 1px solid #b9b2a4;',
          'band': f'background: transparent; color: {BANDTXT}; border: 1px solid #6b6862;'}[kind]
    w = 'flex: 1;' if full else ''
    i = ic(icon, 18) if icon else ''
    return (f'<button type="button" style="{st} {w} min-height: {h}px; padding: 0 14px; border-radius: 10px; font-weight: 650; '
            f'font-size: 15px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; white-space: nowrap;">{i}{text}</button>')


def bar(pct, pace=None, color=ACC, track=RULE, h=6, pace_color=INK):
    p = f'<span style="position: absolute; left: {pace}%; top: -3px; bottom: -3px; width: 2px; background: {pace_color};"></span>' if pace is not None else ''
    return (f'<div style="position: relative; height: {h}px; border-radius: 3px; background: {track};">'
            f'<div style="width: {min(pct,100)}%; height: 100%; border-radius: 3px; background: {color};"></div>{p}</div>')


def tabs(items, active, dark=False):
    out = []
    for t in items:
        on = t == active
        if dark:
            col = BANDTXT if on else '#b9b2a4'; bd = BANDTXT if on else 'transparent'
        else:
            col = INK if on else MUTED; bd = ACC if on else 'transparent'
        out.append(f'<button type="button" {"aria-current=\"page\" " if on else ""}style="min-height: 44px; padding: 0 2px; margin-right: 18px; '
                   f'border: 0; border-bottom: 3px solid {bd}; background: transparent; color: {col}; font-weight: {700 if on else 550}; '
                   f'font-size: 15px; white-space: nowrap;">{t}</button>')
    return '<nav style="display: flex; overflow-x: auto;">' + ''.join(out) + '</nav>'


def status_tabs(items, active):
    # items: (label, count, kind)
    out = []
    for lab, n, k in items:
        on = lab == active
        badge = {'r': RED, 'a': AMB, 'g': GRN, 'n': MUTED}[k]
        out.append(f'<button type="button" {"aria-pressed=\"true\" " if on else ""}style="min-height: 44px; padding: 0 8px; flex: 1 1 auto; justify-content: center; border-radius: 10px; '
                   f'border: 1px solid {INK if on else RULE}; background: {INK if on else "transparent"}; color: {"#f6f4ee" if on else INK}; '
                   f'font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap;">{lab}'
                   f'<span class="num" style="font-size: 13px; color: {"#f6f4ee" if on else badge}; font-weight: 700;">{n}</span></button>')
    return '<div style="display: flex; gap: 6px; flex-wrap: wrap;">' + ''.join(out) + '</div>'


def phone_top(right=''):
    return (f'<header style="background: {TOP}; color: {BANDTXT}; display: flex; align-items: center; justify-content: space-between; '
            f'min-height: 60px; padding: 0 8px 0 16px;">{logo()}<div style="display: flex; align-items: center; gap: 4px;">{right}</div></header>')


def icon_btn(name, label, badge=None, color=BANDTXT):
    b = (f'<span class="num" style="position: absolute; top: 6px; right: 5px; min-width: 18px; height: 18px; border-radius: 9px; '
         f'background: #d9543f; color: #fff; font-size: 11.5px; font-weight: 700; display: grid; place-items: center; padding: 0 4px;">{badge}</span>') if badge else ''
    return (f'<button type="button" aria-label="{label}" style="position: relative; width: 44px; height: 44px; border: 0; background: transparent; '
            f'color: {color}; display: grid; place-items: center; border-radius: 10px;">{ic(name, 22)}{b}</button>')


def bottom_tabs(active, five=False):
    items = [('Inicio', 'home'), ('Seguimiento', 'list'), ('Ventas', 'chart'), ('Buzón', 'inbox')]
    if five:
        items = [('Inicio', 'home'), ('Cuentas', 'list'), ('Ventas', 'chart'), ('Recursos', 'doc'), ('Buzón', 'inbox')]
    out = []
    for lab, i in items:
        on = lab == active
        out.append(f'<a href="#" {"aria-current=\"page\" " if on else ""}style="flex: 1; min-height: 56px; display: flex; flex-direction: column; '
                   f'align-items: center; justify-content: center; gap: 3px; color: {ACC if on else MUTED}; font-size: 12.5px; text-decoration: none; '
                   f'font-weight: {700 if on else 550};">{ic(i, 22)}{lab}</a>')
    return (f'<nav aria-label="Secciones" style="position: sticky; bottom: 0; display: flex; background: {GROUND}; '
            f'border-top: 1px solid {RULE}; padding: 4px 6px 10px;">' + ''.join(out) + '</nav>')


def stat(label, value, sub, pct=None, pace=None, color=ROSE, link='Cómo se calcula'):
    b = bar(pct, pace, color=color, track='#5c5b57', pace_color=BANDTXT) if pct is not None else ''
    return (f'<button type="button" style="text-align: left; border: 0; background: transparent; color: {BANDTXT}; padding: 0; '
            f'display: flex; flex-direction: column; gap: 6px; min-width: 0;">'
            f'<span style="font-size: 13px; color: {BANDMUTED}; font-weight: 600;">{label}</span>'
            f'<span class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05; letter-spacing: -0.01em;">{value}</span>'
            f'{b}<span style="font-size: 13.5px; color: {BANDMUTED};">{sub}</span>'
            f'<span style="font-size: 13px; color: {BANDTXT}; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: #8d8a82;">{link}</span></button>')


def arrows(label, dark=True):
    col = BANDTXT if dark else INK; bd = '#6b6862' if dark else '#b9b2a4'
    def a(n, l):
        return (f'<button type="button" aria-label="{l}" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid {bd}; '
                f'background: transparent; color: {col}; display: grid; place-items: center;">{ic(n, 20)}</button>')
    return (f'<div style="display: flex; align-items: center; gap: 8px;">{a("left", "Anterior")}'
            f'<span style="font-weight: 650; color: {col}; min-width: 0; text-align: center;">{label}</span>{a("right", "Siguiente")}</div>')


def h2(text, right=''):
    return (f'<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px;">'
            f'<h2 style="font-size: 17px; font-weight: 700;">{text}</h2>{right}</div>')


def serif_h1(text, size=30):
    return f'<h1 style="font-family: {SERIF}; font-weight: 500; font-size: {size}px; line-height: 1.1; letter-spacing: -0.01em;">{text}</h1>'
