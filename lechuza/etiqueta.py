#!/usr/bin/env python3
"""Wrap one of our real labels (the printer's PDF) onto a bottle that ChatGPT drew with a blank label.

ChatGPT draws the bottle to exact size with a blank wrap-around label; this puts the real label on it:
the true label size for that bottle, wrapped as a cylinder, turned so both ends sit behind the bottle
(only label shows across the band), lit by the photo's own light, on heavy textured stock with edge
thickness. OpenAI's own guide: what must stay exact is composited, not drawn.

  python3 lechuza/etiqueta.py escena.png salida.png etiquetas/espontaneo-2023.json \
      --caja 0.67 0.89 0.40 0.666 [--borde -96]

--caja  x0 x1 y0 y1: a box around the bottle body and its blank label, as fractions of the image
--borde where the label's left end sits, in degrees from the front (behind the bottle: below -90)
"""
import argparse, json, os, subprocess, tempfile
import numpy as np, cv2
from PIL import Image

DIAMETRO_MM = {'espumoso': 90.0, 'borgona': 80.0, 'burdeos': 75.0}   # 75 cl bottles
SS = 3                                                               # work at 3x, bring back down

def etiqueta_plana(pdf):
    """Render the PDF at 300 dpi and cut the label out (rounded corners kept). Returns RGBA and its height in mm."""
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['pdftoppm', '-r', '300', '-png', '-singlefile', pdf, os.path.join(d, 'e')], check=True)
        im = np.array(Image.open(os.path.join(d, 'e.png')).convert('RGB'))
    fg = (im.min(axis=2) < 235).astype(np.uint8)
    n, cc, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); x, y, w, h = st[k, :4]
    m = (cc[y:y+h, x:x+w] == k).astype(np.uint8) * 255
    ff = m.copy(); cv2.floodFill(ff, np.zeros((h+2, w+2), np.uint8), (0, 0), 255); m = m | cv2.bitwise_not(ff)
    return np.dstack([im[y:y+h, x:x+w], m]).astype(np.float32), h / 300 * 25.4

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('escena'); ap.add_argument('salida'); ap.add_argument('ficha')
    ap.add_argument('--caja', nargs=4, type=float, required=True)
    ap.add_argument('--borde', type=float, default=-96)
    a = ap.parse_args()
    ficha = json.load(open(a.ficha)); base = os.path.dirname(os.path.abspath(a.ficha))
    L, alto_mm = etiqueta_plana(os.path.join(base, ficha['pdf']))
    art, art_a = L[..., :3], L[..., 3] / 255.0
    ah, aw = art.shape[:2]
    orig = np.array(Image.open(a.escena).convert('RGB')).astype(np.float32)
    H0, W0 = orig.shape[:2]
    X0, X1, Y0, Y1 = int(W0*a.caja[0]), int(W0*a.caja[1]), int(H0*a.caja[2]), int(H0*a.caja[3])
    box0 = orig[Y0:Y1, X0:X1]
    box = cv2.resize(box0, None, fx=SS, fy=SS, interpolation=cv2.INTER_CUBIC)
    bh, bw = box.shape[:2]
    hsv = cv2.cvtColor(np.clip(box, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.int32)
    glass = (hsv[..., 2] < 105) & (hsv[..., 1] > 85)
    paper = (hsv[..., 2] >= 95) & (hsv[..., 1] < 120) & ~glass
    # the silhouette from the wall (the window highlight on the glass is bright, not green)
    wall = np.median(box[:, :6*SS].reshape(-1, 3), axis=0)
    notwall = np.abs(box - wall).max(axis=2) > 38
    gr = np.nonzero(glass.sum(1) > bw * 0.4)[0]
    xl_g = np.median([np.nonzero(glass[r])[0].min() for r in gr]); xr_g = np.median([np.nonzero(glass[r])[0].max() for r in gr])
    lt0 = np.nonzero((paper & ~glass)[:, int(xl_g):int(xr_g)].mean(1) > 0.6)[0].min()
    def run(r):
        c0 = int((xl_g + xr_g) / 2); p = c0; q = c0
        while p > 0 and notwall[r, p-1]: p -= 1
        while q < bw-1 and notwall[r, q+1]: q += 1
        return p, q
    ab = np.array([run(r) for r in gr if lt0 - 80*SS//3 <= r < lt0 - 6*SS])
    xl, xr = np.median(ab[:, 0]), np.median(ab[:, 1]); cx, R = (xl + xr) / 2, (xr - xl) / 2
    inb = np.zeros_like(paper); inb[:, int(xl)+2*SS:int(xr)-2*SS] = True
    pm = cv2.morphologyEx((paper & inb).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, cc, st, _ = cv2.connectedComponentsWithStats(pm, 8); band = cc == (1 + np.argmax(st[1:, cv2.CC_STAT_AREA]))
    cols = np.arange(int(np.ceil(xl)), int(np.floor(xr)) + 1)
    phi = np.arcsin(np.clip((cols - cx) / R, -0.9999, 0.9999))
    v = np.array([np.nonzero(band[:, c])[0].max() if band[:, c].any() else np.nan for c in cols], float)
    ok = ~np.isnan(v) & (np.abs(phi) < 1.15)
    p0, p1 = np.linalg.lstsq(np.stack([np.ones(ok.sum()), np.cos(phi[ok])], 1), v[ok], rcond=None)[0]
    bot = p0 + p1 * np.cos(phi) + SS * 0.8
    h = 2 * R * alto_mm / DIAMETRO_MM[ficha['botella']]
    top = bot - h - p1 * 0.10 * (1 - np.cos(phi))
    sc = h / ah; frente = ficha['frente'] * aw
    U_C = -np.radians(a.borde) * R / sc            # label px at the front of the bottle
    print('bottle R %.1f px; label %.1f mm tall; front of label at %.0f deg' % (R / SS, alto_mm, np.degrees((frente - U_C) * sc / R)))
    # heavy stock: fibre and felt texture, embossed by the window light from the upper left
    rng = np.random.default_rng(23); bl = lambda x, s: cv2.GaussianBlur(x, (0, 0), s)
    nz = rng.standard_normal((ah, aw)).astype(np.float32); n2 = rng.standard_normal((ah, aw)).astype(np.float32)
    hm = bl(nz, 2.0) + bl(nz, 6.0) * 4.0 + bl(n2, 14.0) * 9.0
    fib = np.zeros((ah, aw), np.float32)
    for _ in range(1800):
        x, y = rng.uniform(0, aw), rng.uniform(0, ah); t = rng.uniform(0, np.pi); l = rng.uniform(25, 90)
        cv2.line(fib, (int(x), int(y)), (int(x + l*np.cos(t)), int(y + l*np.sin(t))), float(rng.uniform(0.4, 1.0)), 3, cv2.LINE_AA)
    hm = hm / np.std(hm) + bl(fib, 2.5) * 1.6; hm = (hm - hm.mean()) / hm.std()
    gy, gx = np.gradient(bl(hm, 2.0)); gx, gy = gx / np.std(gx), gy / np.std(gy)
    m3 = bl(rng.standard_normal((ah, aw)).astype(np.float32), 18.0)
    tex = np.clip((1 + 0.045 * (-gx * 0.75 - gy * 0.45)) * (1 + 0.022 * m3 / np.std(m3)), 0.85, 1.15)
    pack = np.dstack([art, art_a * 255, tex * 100]).astype(np.float32)
    mapx = np.zeros((bh, bw), np.float32); mapy = np.zeros((bh, bw), np.float32); inside = np.zeros((bh, bw), np.float32)
    r = np.arange(bh)
    for i, c in enumerate(cols):
        vv = (r - top[i]) / (bot[i] - top[i]); good = (vv >= 0) & (vv <= 1)
        inside[good, c] = 1; mapx[:, c] = U_C + R * phi[i] / sc; mapy[:, c] = np.clip(vv, 0, 1) * (ah - 1)
    wr = cv2.remap(pack, mapx, mapy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    warped, wa, wtex = wr[..., :3], wr[..., 3] / 255.0, np.where(wr[..., 4] > 0, wr[..., 4] / 100.0, 1.0)
    # light: the blank label's own profile across the bottle, plus the round fall-off from the window
    Lg = cv2.cvtColor(np.clip(box, 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    prof = np.array([np.median(Lg[band[:, c], c]) if band[:, c].sum() > 8 else np.nan for c in cols])
    ii = np.arange(len(cols)); okp = ~np.isnan(prof); prof = np.interp(ii, ii[okp], prof[okp])
    prof = cv2.GaussianBlur(prof.reshape(1, -1), (0, 0), 3 * SS).ravel()
    shade = np.ones((bh, bw), np.float32)
    for i, c in enumerate(cols):
        shade[:, c] = prof[i] / np.percentile(prof, 97) * np.clip((0.22 + 0.78*np.cos(phi[i] + 0.55)) / (0.22 + 0.78*np.cos(0.3)), 0.12, 1.03)
    shade = np.clip(shade, 0.07, 1.05)
    lit = band & (Lg > np.percentile(Lg[band], 75)); paper_rgb = np.median(box[lit], axis=0) * 1.02
    lab = warped * 1.10 * (paper_rgb / np.array([220., 216., 207.]))[None, None] * shade[..., None] * wtex[..., None]
    lab = np.clip(lab + rng.normal(0, 1.2, (bh, bw, 1)), 0, 255)
    fade = np.clip((1 - np.abs((np.arange(bw) - cx) / R)) / 0.008, 0, 1)[None, :]
    alpha = cv2.GaussianBlur(inside * wa * fade, (0, 0), 0.5 * SS)[..., None]
    res = box.copy()
    for i, c in enumerate(cols):                      # paper thickness: hairline shadow under the bottom edge
        b0 = int(np.floor(bot[i]))
        for d, f in enumerate([0.62, 0.72, 0.82, 0.9, 0.96]):
            if 0 <= b0 + 1 + d < bh: res[b0 + 1 + d, c] *= f
    res = res * (1 - alpha) + lab * alpha
    for i, c in enumerate(cols):                      # and the lit top edge
        t0 = int(np.ceil(top[i]))
        for d, f in enumerate([1.10, 1.05]):
            if 0 <= t0 + d < bh: res[t0 + d, c] = np.clip(res[t0 + d, c] * (1 + (f - 1) * shade[t0 + d, c]), 0, 255)
        if 0 <= t0 - 1 < bh: res[t0 - 1, c] *= 0.85
    down = cv2.resize(res, (box0.shape[1], box0.shape[0]), interpolation=cv2.INTER_AREA)
    chg = np.zeros((bh, bw), np.float32)
    for i, c in enumerate(cols): chg[max(0, int(top[i]) - 2*SS):min(bh, int(bot[i]) + 7*SS), c] = 1
    chg = cv2.resize(chg, (box0.shape[1], box0.shape[0]), interpolation=cv2.INTER_AREA)[..., None]
    orig[Y0:Y1, X0:X1] = box0 * (1 - chg) + down * chg
    Image.fromarray(np.clip(orig, 0, 255).astype(np.uint8)).save(a.salida)

if __name__ == '__main__':
    main()
