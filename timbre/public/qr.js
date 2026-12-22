// Reads the factura QR from a photographed ticket. Thermal paper prints dots that do not touch and curls, so the plain
// read often fails: the photo is smoothed and thresholded against its surroundings at a few sizes, best guess first
// (measured on a crumpled Luka Pokes ticket, 21 Dec 2026). The phone's own reader goes first where there is one.
let listo;
const carga = () => (listo ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'zxing/zxing.js'; s.onload = () => { try { ZXingWASM.prepareZXingModule({ overrides: { locateFile: (p) => (p.endsWith('.wasm') ? new URL('zxing/zxing_reader.wasm', document.baseURI).href : p) } }); ok(ZXingWASM); } catch (e) { no(e); } }; s.onerror = () => { listo = null; no(new Error('zxing')); }; document.head.append(s); }));
function integral(g, w, h) { const W = w + 1, s = new Float64Array(W * (h + 1)); for (let y = 0; y < h; y++) { let f = 0; for (let x = 0; x < w; x++) { f += g[y * w + x]; s[(y + 1) * W + x + 1] = s[y * W + x + 1] + f; } } return s; }
function media(s, w, h, r) { const W = w + 1, o = new Float32Array(w * h); for (let y = 0; y < h; y++) { const a = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const c = Math.max(0, x - r), d = Math.min(w, x + r + 1); o[y * w + x] = (s[b * W + d] - s[a * W + d] - s[b * W + c] + s[a * W + c]) / ((b - a) * (d - c)); } } return o; }
function umbral(d, w, h, r, R, c) { const n = w * h, g = new Uint8ClampedArray(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; const s = integral(g, w, h), p = media(s, w, h, r), m = media(s, w, h, R), o = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) { const v = p[i] > m[i] - c ? 255 : 0; o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v; o[i * 4 + 3] = 255; } return new ImageData(o, w, h); }
const elige = (l) => l.filter(Boolean).sort((a, b) => /^https?:/i.test(b) - /^https?:/i.test(a))[0] || '';
export async function leeQR(img, topeMs = 12_000) {
  const fin = Date.now() + topeMs;
  if ('BarcodeDetector' in window) { try { const v = elige((await new BarcodeDetector({ formats: ['qr_code'] }).detect(img)).map((x) => x.rawValue)); if (v) return v; } catch { /* go on with ours */ } }
  let z; try { z = await carga(); } catch { return ''; }
  const an = img.width || img.naturalWidth, al = img.height || img.naturalHeight, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  let base = 0, dato = null;
  for (const [ancho, r, R, k] of [[1660, 0], [1660, 2, 40, 16], [2490, 3, 40, 8], [2490, 3, 60, 16], [1660, 1, 25, 8], [3320, 4, 60, 8], [2490, 2, 60, 8], [3320, 3, 60, 16]]) {
    if (Date.now() > fin) break;
    if (ancho !== base) { const e = Math.min(ancho / Math.min(an, al), 4200 / Math.max(an, al)); c.width = Math.round(an * e); c.height = Math.round(al * e); x.drawImage(img, 0, 0, c.width, c.height); dato = x.getImageData(0, 0, c.width, c.height); base = ancho; }
    try { const v = elige((await z.readBarcodes(r ? umbral(dato.data, c.width, c.height, r, R, k) : dato, { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 3 })).map((q) => q.text)); if (v) return v; } catch { /* next size */ }
    await new Promise((o) => setTimeout(o));
  }
  return '';
}
