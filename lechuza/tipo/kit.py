# Lechuza type kit: two families (Bodoni Moda, Archivo) used across their full range, three voices.
from PIL import Image, ImageDraw, ImageFont
import os
_AQUI=os.path.dirname(os.path.abspath(__file__))
F=os.path.join(_AQUI,'fuentes')+'/'
BOD=F+'BodoniModa[opsz,wght].ttf'; BODI=F+'BodoniModa-Italic[opsz,wght].ttf'
ARC=F+'Archivo[wdth,wght].ttf'
CAVEAT=F+'Caveat[wght].ttf'   # pencil handwriting on labels and pages
_cache={}

# Bodoni Moda's variable outlines lose hairlines when rendered at high optical sizes: from opsz 28 up the upright
# 'e' loses its crossbar ("Doce" reads "Docc"), and the italic loses its "t" and "A" bars from about 28 too.
# Every Bodoni in the kit (and any font a comp script makes from BOD/BODI) is clamped below those sizes.
_OPSZ_MAX={BOD:24, BODI:24}
_set_axes=ImageFont.FreeTypeFont.set_variation_by_axes
def _safe_axes(self, axes):
    cap=_OPSZ_MAX.get(getattr(self,'path',None))
    if cap is not None and len(axes)>1: axes=[axes[0], min(axes[1], cap)]+list(axes[2:])
    return _set_axes(self, axes)
ImageFont.FreeTypeFont.set_variation_by_axes=_safe_axes
def bodoni(size, w=450, italic=False):
    # optical size follows the point size, so small Bodoni keeps its hairlines
    k=('b',size,w,italic)
    if k not in _cache:
        f=ImageFont.truetype(BODI if italic else BOD, size); f.set_variation_by_axes([w, max(11, min(96, size*0.75))]); _cache[k]=f
    return _cache[k]
def archivo(size, w=600, wd=100):
    k=('a',size,w,wd)
    if k not in _cache:
        f=ImageFont.truetype(ARC, size); f.set_variation_by_axes([w, wd]); _cache[k]=f
    return _cache[k]

def runs_width(d, runs):
    return sum(d.textlength(t, font=f) for t, f in runs)

def draw_runs(d, x, y_base, runs, fill):
    """Draw a line made of (text, font) runs on a common baseline y_base."""
    for t, f in runs:
        d.text((x, y_base), t, font=f, fill=fill, anchor='ls'); x += d.textlength(t, font=f)
    return x

def tracked(d, x, y_base, text, font, fill, track=0.12, align='l'):
    """Caps with letter-spacing (track in em). Returns the width."""
    em=font.size; w=sum(d.textlength(c, font=font) for c in text)+track*em*(len(text)-1)
    if align=='c': x-=w/2
    elif align=='r': x-=w
    for c in text:
        d.text((x, y_base), c, font=font, fill=fill, anchor='ls'); x+=d.textlength(c, font=font)+track*em
    return w

def fit_size(d, text, make, max_w, lo=20, hi=400):
    while hi-lo>1:
        m=(lo+hi)//2
        if d.textlength(text, font=make(m))<=max_w: lo=m
        else: hi=m
    return lo

def logo(base, xy, width, white=False, anchor='lt', black=False):
    L=Image.open(os.path.join(_AQUI,'..','..','card','public','press','files','logos','DosBuhos_Logo_%s.png') % ('White' if white else 'Black' if black else 'Gray')).convert('RGBA')
    L=L.resize((width,int(L.height*width/L.width)),Image.LANCZOS)
    x,y=xy
    if anchor[0]=='r': x-=L.width
    if anchor[0]=='m': x-=L.width//2
    if anchor[1]=='b': y-=L.height
    base.paste(L,(int(x),int(y)),L); return L.size
