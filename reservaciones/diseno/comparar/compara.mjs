// Compares a live screen with its reference frame (../ref/<frame>.html) at one width, three ways:
//   textos   every visible string, in order (and every aria-label): they must be the same list
//   cajas    every element that shows something (text, a background, a border, an icon, a control): its position and size
//            within 1 px, and its type and paint (size, weight, width, line height, colour, background, borders) identical
//   pixeles  full-page screenshots, pixel by pixel
// Elements are paired by what they say, in document order, so wrappers the app adds around the same content do not
// matter; what the report names is the first element that is off, with how many below it moved by the same amount.
//
//   node compara.mjs <reference.html | url> <live.html | url> <width> [diff.png]
//   import { comparar } from './compara.mjs'   ->   { textos, etiquetas, cajas, pixeles, pasa }
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import pixelmatch from 'pixelmatch';
import pngjs from 'pngjs';
const { PNG } = pngjs;
const playwright = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));

// 1 px on any box. No pixel may differ: the reference and the app are drawn by the same browser with the same fonts, so a
// difference is a real one. One that cannot be removed goes in the frame's list of exceptions with its cause.
export const TOLERANCIA = { px: 1, pixeles: 0 };

/* Runs in the page. */
const LEER = () => {
  const limpio = (t) => t.replace(/\s+/g, ' ').trim(), textos = [], etiquetas = [], cajas = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { const t = limpio(n.textContent), p = n.parentElement; if (!t || !p || ['SCRIPT', 'STYLE', 'TITLE'].includes(p.tagName)) continue;
    const cs = getComputedStyle(p), r = p.getBoundingClientRect(); if (cs.display === 'none' || cs.visibility === 'hidden' || (!r.width && !r.height)) continue; textos.push(t); }
  for (const e of document.querySelectorAll('[aria-label]')) etiquetas.push(limpio(e.getAttribute('aria-label')));
  const LADOS = ['Top', 'Right', 'Bottom', 'Left'], CONTROL = ['svg', 'img', 'button', 'input', 'select', 'textarea', 'hr'];
  const andar = (e) => { const cs = getComputedStyle(e); if (cs.display === 'none') return;
    const r = e.getBoundingClientRect(), tag = e.tagName.toLowerCase();
    const propio = limpio([...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' '));
    const borde = LADOS.filter((s) => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== 'none');
    const pinta = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || borde.length > 0 || cs.boxShadow !== 'none';
    if (r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && (propio || pinta || CONTROL.includes(tag))) {
      const c = { clave: propio ? `"${propio.slice(0, 90)}"` : `<${tag}>`, x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, estilo: {} };
      if (propio) Object.assign(c.estilo, { letra: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), tam: cs.fontSize, peso: cs.fontWeight, ancho: cs.fontStretch, linea: cs.lineHeight, espacio: cs.letterSpacing, color: cs.color, caja: cs.textTransform, raya: cs.textDecorationLine });
      if (pinta) Object.assign(c.estilo, { fondo: cs.backgroundColor, radio: cs.borderTopLeftRadius, sombra: cs.boxShadow, ...Object.fromEntries(borde.map((s) => [`borde${s}`, `${cs[`border${s}Width`]} ${cs[`border${s}Color`]}`])) });
      cajas.push(c);
    }
    if (tag === 'svg') return;                       // a drawing is one box here; its inside is judged by its text and its pixels
    for (const h of e.children) andar(h);
  };
  andar(document.body);
  return { textos, etiquetas, cajas, alto: document.documentElement.scrollHeight, ancho: document.documentElement.scrollWidth };
};

/** Longest common subsequence of two key lists: the index pairs that match, in order. */
function parejas(a, b) {
  const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { out.push([i, j]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
  return out;
}
function listas(a, b) { const p = parejas(a, b), ia = new Set(p.map((x) => x[0])), ib = new Set(p.map((x) => x[1]));
  return { iguales: p.length, soloReferencia: a.filter((_, i) => !ia.has(i)), soloVivo: b.filter((_, i) => !ib.has(i)) }; }

async function abrir(nav, donde, ancho, antes) {
  const pag = await (await nav.newContext({ viewport: { width: ancho, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage();
  if (antes) await antes(pag);
  await pag.goto(/^https?:|^file:/.test(donde) ? donde : pathToFileURL(donde).href, { waitUntil: 'load' });
  // the app's shell says when the page asked for is painted (app/app.js); a reference frame is static
  await pag.waitForFunction(() => !document.getElementById('app') || document.documentElement.dataset.listo === location.hash, null, { timeout: 20000 });
  // a page a script paints asks for its fonts at its first layout: force that layout, then wait for them
  await pag.evaluate(async () => { document.body.getBoundingClientRect(); await document.fonts.ready; }); await pag.waitForTimeout(250);
  const d = await pag.evaluate(LEER), png = PNG.sync.read(await pag.screenshot({ fullPage: true }));
  await pag.context().close(); return { ...d, png };
}

/** `antes(page)` runs on the live page before it loads: the place to answer /api/* with fixtures and to set the clock. */
export async function comparar({ referencia, vivo, ancho, salida, antes }) {
  const nav = await playwright.chromium.launch();
  try {
    const R = await abrir(nav, referencia, ancho), V = await abrir(nav, vivo, ancho, antes);
    const textos = listas(R.textos, V.textos), etiquetas = listas(R.etiquetas, V.etiquetas);
    // boxes: pair by key, then compare place and paint
    const p = parejas(R.cajas.map((c) => c.clave), V.cajas.map((c) => c.clave)), fuera = [], corridas = new Map();
    for (const [i, j] of p) { const a = R.cajas[i], b = V.cajas[j], d = { dx: b.x - a.x, dy: b.y - a.y, dw: b.w - a.w, dh: b.h - a.h };
      const lugar = Object.entries(d).filter(([, v]) => Math.abs(v) > TOLERANCIA.px).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}`);
      const pinta = [...new Set([...Object.keys(a.estilo), ...Object.keys(b.estilo)])].filter((k) => a.estilo[k] !== b.estilo[k]).map((k) => `${k}: ${a.estilo[k]} -> ${b.estilo[k]}`);
      if (lugar.length || pinta.length) { fuera.push({ clave: a.clave, en: `${Math.round(a.x)},${Math.round(a.y)}`, lugar, pinta }); const k = lugar.join(' ') || 'solo pintura'; corridas.set(k, (corridas.get(k) || 0) + 1); } }
    // a box left over on each side with the same place, size and paint is the same box under another tag (the page ground
    // painted by <body> in a frame and by the shell's <div> in the app): it is not a difference
    { const ir0 = new Set(p.map((x) => x[0])), iv0 = new Set(p.map((x) => x[1])), libresV = V.cajas.map((c, j) => j).filter((j) => !iv0.has(j) && V.cajas[j].clave.startsWith('<'));
      R.cajas.forEach((a, i) => { if (ir0.has(i) || !a.clave.startsWith('<')) return;
        const k = libresV.findIndex((j) => { const b = V.cajas[j]; return ['x', 'y', 'w', 'h'].every((q) => Math.abs(a[q] - b[q]) <= TOLERANCIA.px) && JSON.stringify(a.estilo) === JSON.stringify(b.estilo); });
        if (k >= 0) p.push([i, libresV.splice(k, 1)[0]]); }); }
    const ir = new Set(p.map((x) => x[0])), iv = new Set(p.map((x) => x[1])), suelta = (c) => `${c.clave.slice(0, 50)} @${Math.round(c.x)},${Math.round(c.y)} ${Math.round(c.w)}x${Math.round(c.h)}`;
    const cajas = { referencia: R.cajas.length, vivo: V.cajas.length, emparejadas: p.length, fuera: fuera.length, soloReferencia: R.cajas.filter((_, i) => !ir.has(i)).slice(0, 12).map(suelta), soloVivo: V.cajas.filter((_, i) => !iv.has(i)).slice(0, 12).map(suelta), primeras: fuera.slice(0, 8), porDesfase: [...corridas].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, n]) => `${n} x ${k}`) };
    // pixels: over the larger of the two pages, the missing strip counts as different
    const w = Math.max(R.png.width, V.png.width), h = Math.max(R.png.height, V.png.height), lienzo = (png, relleno) => { const o = new PNG({ width: w, height: h }); o.data.fill(relleno); PNG.bitblt(png, o, 0, 0, png.width, png.height, 0, 0); return o; };
    const dif = new PNG({ width: w, height: h }), n = pixelmatch(lienzo(R.png, 255).data, lienzo(V.png, 0).data, dif.data, w, h, { threshold: 0, includeAA: true });
    if (salida) writeFileSync(salida, PNG.sync.write(dif));
    const pixeles = { distintos: n, total: w * h, parte: n / (w * h), altoReferencia: R.alto, altoVivo: V.alto, desbordaVivo: V.ancho > ancho };
    const pasa = { textos: !textos.soloReferencia.length && !textos.soloVivo.length, cajas: !fuera.length && p.length === R.cajas.length && p.length === V.cajas.length, pixeles: pixeles.parte <= TOLERANCIA.pixeles && R.alto === V.alto };
    return { ancho, textos, etiquetas, cajas, pixeles, pasa, todo: pasa.textos && pasa.cajas && pasa.pixeles };
  } finally { await nav.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [referencia, vivo, ancho, salida] = process.argv.slice(2);
  if (!referencia || !vivo || !ancho) { console.error('node compara.mjs <reference> <live> <width> [diff.png]'); process.exit(2); }
  const r = await comparar({ referencia, vivo, ancho: Number(ancho), salida });
  console.log(JSON.stringify(r, null, 1)); process.exit(r.todo ? 0 : 1);
}
