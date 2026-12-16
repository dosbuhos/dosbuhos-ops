# Saves every app frame as a page that stands on its own, in ../ref/: the references the live app is compared with. Also
# writes the list of frames (../ref/marcos.json, copied to ../../public/n/marcos.json for the app) and the app's
# stylesheet (../../public/n/spark.css), so frame and app share one set of rules.
#   python3 exporta.py
# A reference changes only when the canvas changes and Eric approves it; then the kit is edited and this is run again.
import json, os, re, sys
from bs4 import BeautifulSoup      # pip install beautifulsoup4
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import fl
from marcos import PHONES, DESKS

REF = os.path.normpath(os.path.join(AQUI, '..', 'ref'))
APP = os.path.normpath(os.path.join(AQUI, '..', '..', 'public', 'n'))
RANGO = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
RANGO_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+2113,U+2C60-2C7F,U+A720-A7FF'
FUENTES = ''.join(
    f'@font-face {{ font-family: "{fam}"; src: url(fonts/{arch}-{sub}-standard-normal.woff2) format("woff2-variations"); {ejes} unicode-range: {r}; }}\n'
    for fam, arch, ejes in (('Archivo', 'archivo', 'font-weight: 100 900; font-stretch: 62% 125%;'), ('Bodoni Moda', 'bodoni-moda', 'font-weight: 400 900;'))
    for sub, r in (('latin', RANGO), ('latin-ext', RANGO_EXT)))
# the rules every frame was drawn with (the <style> of fl.TPL)
REGLAS = re.search(r'<style>\n(.*?)</style>', fl.TPL, re.S).group(1) % {'acc': fl.ACC}
PAGINA = ('<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
          '<title>{titulo}</title><style>\n{css}</style></head><body><div style="{raiz}">\n{cuerpo}\n</div></body></html>\n')
TEL = fl.BASE + ' width: 390px; min-height: {alto}px; display: flex; flex-direction: column; position: relative;'


def partes(doc):
    """Title, root style and body of a computer page as fl.ddoc returns it."""
    m = re.search(r'<title>(.*?)</title>.*?</helmet>\n<div style="([^"]*)">\n(.*)\n</div>\n</x-dc>', doc, re.S)
    return m.group(1), m.group(2), m.group(3)


def sin_cuenta(t):
    """'Por confirmar · 2' and 'Fichas 12' without their count: what a tab or a chip is called."""
    return re.sub(r'(\s*·)?\s*\d+$', '', t.strip())


def lugar(html, tipo, nombre):
    """Where a frame stands in the app, read from its own markup: section, page tab, the choices that are on, whether it
    is a sheet. The app's preview uses it to move between frames (public/n/ruta.js)."""
    s = BeautifulSoup(html, 'html.parser')
    nav = s.select_one('nav[aria-label="Secciones"]') if tipo == 'tel' else s.select_one('header nav')
    act = nav.select_one('[aria-current="page"]') if nav else None
    tabs = next((n for n in s.select('nav') if n is not nav and n.select('button')), None)
    en = tabs.select_one('[aria-current="page"]') if tabs else None
    nombres = [sin_cuenta(b.get_text(' ', strip=True)) for b in tabs.select('button')] if tabs else []
    h1 = s.select_one('h1'); hoja = next((x for x in s.select('[role="dialog"]') if not x.find_parent(attrs={'data-filtro-hoja': True})), None)      # a filter's own sheet is not the frame being a sheet
    seccion = act.get_text(strip=True) if act else None
    if not seccion and not hoja:      # the phone pages under "Más" light no item of the bar: their tabs or title say where they are
        seccion = ('Prospectos' if 'Leads entrantes' in nombres else 'Plan' if 'Eventos' in nombres
                   else h1.get_text(strip=True) if h1 and h1.get_text(strip=True) in ('Ajustes', 'Buzón') else None)
    d = {'seccion': seccion, 'pestana': sin_cuenta(en.get_text(' ', strip=True)) if en else None,
         'hoja': hoja.get('aria-label') if hoja else None,
         'prendidos': [sin_cuenta(b.get_text(' ', strip=True)) for b in s.select('[aria-pressed="true"]')],
         'rol': 'dir' if tipo == 'comp' or '_dir_' in nombre else 'rep',
         'variante': bool(re.search(r'(_ok|_anio|_err|_emb|regpanel|regmenu|_st_[a-z]+|_largo)$', nombre))}
    return {k: v for k, v in d.items() if v}


def main():
    alturas = json.load(open(os.path.join(AQUI, 'alturas.json')))
    marcos = []
    for tipo, grupo in (('tel', PHONES), ('comp', DESKS)):
        for k, fn in grupo.items():
            ancho, alto = alturas[k]
            if tipo == 'tel':
                titulo, cuerpo = fn(); raiz = TEL.format(alto=alto)
            else:
                titulo, raiz, cuerpo = partes(fn())
            open(os.path.join(REF, k + '.html'), 'w', encoding='utf-8').write(PAGINA.format(titulo=titulo, css=FUENTES + REGLAS, raiz=raiz, cuerpo=cuerpo))
            m = {'marco': k, 'tipo': tipo, 'ancho': ancho, 'alto': alto, 'ronda': 'final' if k[0] == 'f' else 'etapa 0', 'titulo': titulo, **lugar(cuerpo, tipo, k)}
            if k[0] == 'f' and 'e' + k[1:] in grupo:
                m['sustituido_por'] = 'e' + k[1:]
            marcos.append(m)
    for d in (REF, APP):
        json.dump(marcos, open(os.path.join(d, 'marcos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    css = ('/* The one stylesheet of the new app. Written by diseno/kit/exporta.py: the fonts and the rules every approved frame was\n'
           '   drawn with. Do not edit by hand; what the app adds on top (focus, the gallery) is in app.css. */\n' + FUENTES + REGLAS)
    open(os.path.join(APP, 'spark.css'), 'w', encoding='utf-8').write(css)
    print(len(marcos), 'marcos en ref/;', sum(1 for m in marcos if 'sustituido_por' in m), 'sustituidos por su versión de la etapa 0')


if __name__ == '__main__':
    main()
