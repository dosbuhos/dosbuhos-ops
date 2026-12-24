// The flyer studio (Eric, 19 Dec 2026): opened from a program's "Imagen con IA". It makes the flyer the way the January
// ads were made (src/flyer.js runs Claude and the image model; lechuza/PLAYBOOK.md is the method), draws it here with
// the Lechuza fonts on a 1080 × 1350 canvas, lets the team change the words and ask for changes in plain Spanish, keeps
// every picture, downloads the feed and Stories sizes, and lets Eric or Diana approve it with a grade.
//   abrirFlyer({ llave, titulo, volver })   llave: 'p:<program id>' or 's:<catalog key>:<YYYY-MM>'
//   dibujar(canvas, imagen, maqueta, o)     the renderer (also used for the Stories size and the approval copy)
const AQUI = new URL('./', import.meta.url);
const W = 1080, H = 1350, HS = 1920;
import { montarPublicar } from './publicar.js';   // posting an approved flyer to Facebook and Instagram (Eric, 20 Dec 2026)
import { montarDatos } from './flyer-datos.js';   // the official facts and "Rehacer con estos datos" (Eric, 20 Dec 2026)
const C = { fondo: '#f6f4ee', hoja: '#fdfcf9', tinta: '#1c1a18', tinta2: '#4a463f', mut: '#69635a', raya: '#dcd6c8', acento: '#0a6f7c', acentoF: '#ddeeef', rojo: '#a3301e', rojoF: '#f7e4df', verde: '#2a6a3c', verdeF: '#e2eddf', ambar: '#855600', ambarF: '#f6ead0' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---- fonts and pictures ----
// Bodoni's hairlines (the e and t bars, the hyphen) are cut for headlines: under TEXTO px the opsz-11 'Texto' cut is used
// instead, or they vanish (the first background flyer's Claude check caught 'Pet-Nat' printing as 'Pet Nat', 20 Dec 2026).
const TEXTO = 72;
const FAM = { bodoni: 'LZ Bodoni', 'bodoni-italica': 'LZ Bodoni Italica', 'bodoni-texto': 'LZ Bodoni Texto', 'bodoni-texto-italica': 'LZ Bodoni Texto Italica', 'bodoni-grabado': 'LZ Bodoni Grabado', 'archivo-cartel': 'LZ Archivo Cartel', 'archivo-datos': 'LZ Archivo Datos', 'archivo-texto': 'LZ Archivo Texto', caveat: 'LZ Caveat' };
let fuentes = null;
export function cargarFuentes() {
  if (!fuentes) fuentes = Promise.all(Object.entries(FAM).map(([k, fam]) => new FontFace(fam, `url(${new URL(`flyer/fuentes/${k}.woff2`, AQUI)})`).load().then((f) => document.fonts.add(f)).catch(() => {})));
  return fuentes;
}
const imagenes = new Map();
const cargarImg = (src) => { if (!imagenes.has(src)) imagenes.set(src, new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { imagenes.delete(src); mal(new Error('No se pudo cargar la imagen.')); }; i.src = src; })); return imagenes.get(src); };
const urlImg = (id, n) => new URL(`api/flyer/img?id=${id}&n=${n}`, document.baseURI).href;
const logo = (color) => cargarImg(new URL(`flyer/logo-${color === 'blanco' ? 'blanco' : 'negro'}.png`, AQUI).href);

// ---- drawing ----
/** Text with *italic* words split in runs; italics are always Bodoni italic (the Grabado and Cartel second lines too). */
const runs = (t) => String(t).split(/(\*[^*]+\*)/).filter(Boolean).map((s) => (/^\*.+\*$/.test(s) ? { t: s.slice(1, -1), it: true } : { t: s, it: false }));
function fuenteDe(e, it) { let k = it ? (e.fuente === 'bodoni-grabado' ? 'bodoni-grabado' : 'bodoni-italica') : e.tipo === 'mano' ? 'caveat' : (e.fuente || 'archivo-datos');
  if ((k === 'bodoni' || k === 'bodoni-italica') && e.tam < TEXTO) k = k === 'bodoni' ? 'bodoni-texto' : 'bodoni-texto-italica';
  return `${e.tam}px "${FAM[k]}"`; }
// tracked capitals need wider word spaces, as in print: a space is at least 0.28 em, plus the tracking
const avance = (ctx, ch, tam, sp) => (ch === ' ' ? Math.max(ctx.measureText(' ').width, 0.28 * tam) : ctx.measureText(ch).width) + sp;
function anchoRun(ctx, r, e, tam) { ctx.font = fuenteDe({ ...e, tam }, r.it); const t = !r.it && e.mayusculas ? r.t.toUpperCase() : r.t, sp = (e.espaciado || 0) * tam;
  return sp ? [...t].reduce((a, ch) => a + avance(ctx, ch, tam, sp), 0) - sp : ctx.measureText(t).width; }
const anchoLinea = (ctx, rs, e, tam) => rs.reduce((a, r) => a + anchoRun(ctx, r, e, tam), 0);
function pintarRun(ctx, r, e, tam, x, y) { ctx.font = fuenteDe({ ...e, tam }, r.it); const t = !r.it && e.mayusculas ? r.t.toUpperCase() : r.t, sp = (e.espaciado || 0) * tam;
  if (!sp) { ctx.fillText(t, x, y); return ctx.measureText(t).width; }
  let a = 0; for (const ch of t) { if (ch !== ' ') ctx.fillText(ch, x + a, y); a += avance(ctx, ch, tam, sp); } return a - sp; }
/** Lines to draw: each \n line, wrapped to the element's width (the headline shrinks instead, so it never breaks). */
function lineas(ctx, e) {
  const brutas = String(e.texto || '').split('\n'), max = e.ancho || W - 168;
  if (e.id === 'titular') { let tam = e.tam; const rs = brutas.map(runs); while (tam > e.tam * 0.5 && rs.some((l) => anchoLinea(ctx, l, e, tam) > max)) tam -= 2; return { tam, ls: rs }; }
  const ls = [];
  for (const b of brutas) {
    let actual = [];
    const palabras = runs(b).flatMap((r) => r.t.split(/(\s+)/).filter((w) => w !== '').map((w) => ({ t: w, it: r.it })));
    for (const p of palabras) { const prueba = [...actual, p]; if (actual.length && /\S/.test(p.t) && anchoLinea(ctx, prueba, e, e.tam) > max) { ls.push(actual); actual = [p]; } else actual = prueba; }
    while (actual.length && !/\S/.test(actual[actual.length - 1].t)) actual.pop(); while (actual.length && !/\S/.test(actual[0].t)) actual.shift();
    ls.push(actual);
  }
  return { tam: e.tam, ls };
}
function pintarTexto(ctx, e, dy) {
  const { tam, ls } = lineas(ctx, e), paso = tam * (e.interlinea || 1.15); let x0 = Infinity, x1 = -Infinity;
  ctx.save(); ctx.fillStyle = e.color || C.tinta; ctx.globalAlpha = e.tipo === 'mano' ? 0.86 : (e.opacidad ?? 1); ctx.textBaseline = 'alphabetic';
  if (e.mezcla === 'multiply' || e.tipo === 'mano') ctx.globalCompositeOperation = 'multiply';
  if (e.tipo === 'mano' && e.rot) { ctx.translate(e.x, e.y + dy); ctx.rotate((e.rot * Math.PI) / 180); ctx.translate(-e.x, -(e.y + dy)); }
  ls.forEach((l, i) => {
    const w = anchoLinea(ctx, l, e, tam), y = e.y + dy + i * paso; let x = e.alinear === 'centro' ? e.x - w / 2 : e.alinear === 'der' ? e.x - w : e.x;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + w);
    for (const r of l) x += pintarRun(ctx, r, e, tam, x, y);
  });
  ctx.restore();
  return ls.length ? [Math.round(x0), Math.round(e.y + dy - tam * 0.78), Math.round(x1), Math.round(e.y + dy + (ls.length - 1) * paso + tam * 0.24)] : null;
}
/** The picture fills the canvas like the 1080 × 1350 flyer. `subir` lifts it and the gap at the bottom is filled with
 *  the surface just above, in a mirror. For Stories (alto 1920) each band above and below continues the flyer's edge:
 *  a plain edge (paper, wall, wood) is repeated as a thin strip, flipped each time; a busy one (shadows, objects cut by
 *  the edge) gets the picture itself, blurred, so nothing repeats into a pattern. */
const TIRA = 72;
function lisa(ctx, y) {                                      // is this strip of the canvas a plain surface?
  const d = ctx.getImageData(0, y, W, TIRA).data; let n = 0, s = 0, s2 = 0;
  for (let i = 0; i < d.length; i += 16) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; n++; s += l; s2 += l * l; }
  return Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) < 14;
}
function pintarFondo(ctx, img, subir, alto, dy) {
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  const arriba = dy - subir + (H - dh) / 2, fin = dy + H; let abajo = arriba + dh;
  ctx.drawImage(img, (W - dw) / 2, arriba, dw, dh);
  const copia = () => { const c = document.createElement('canvas'); c.width = W; c.height = alto; c.getContext('2d').drawImage(ctx.canvas, 0, 0); return c; };
  while (abajo < fin - 0.5) { const t = Math.min(abajo - Math.max(arriba, 0), fin - abajo), c = copia(); if (t <= 0) break;
    ctx.save(); ctx.translate(0, 2 * abajo); ctx.scale(1, -1); ctx.drawImage(c, 0, abajo - t, W, t, 0, abajo - t, W, t); ctx.restore(); abajo += t; }
  if (alto <= H) return;
  const c = copia(), lisaAbajo = lisa(ctx, fin - TIRA), lisaArriba = lisa(ctx, dy);
  // the blurred picture, for a busy edge: drawn tiny and stretched back (a blur that works in every browser)
  let borroso = null;
  if (!lisaAbajo || !lisaArriba) { const p = document.createElement('canvas'); p.width = 18; p.height = 32; const pc = p.getContext('2d'); pc.imageSmoothingQuality = 'high';
    const k = Math.max(18 / img.naturalWidth, 32 / img.naturalHeight); pc.drawImage(img, (18 - img.naturalWidth * k) / 2, (32 - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    borroso = document.createElement('canvas'); borroso.width = W; borroso.height = alto; const bc = borroso.getContext('2d'); bc.imageSmoothingEnabled = true; bc.imageSmoothingQuality = 'high'; bc.drawImage(p, 0, 0, W, alto); }
  if (lisaAbajo) for (let y = fin, k = 0; y < alto; y += TIRA, k++) { ctx.save();
    if (k % 2 === 0) { ctx.translate(0, 2 * y); ctx.scale(1, -1); ctx.drawImage(c, 0, fin - TIRA, W, TIRA, 0, y - TIRA, W, TIRA); } else ctx.drawImage(c, 0, fin - TIRA, W, TIRA, 0, y, W, TIRA);
    ctx.restore(); }
  else ctx.drawImage(borroso, 0, fin, W, alto - fin, 0, fin, W, alto - fin);
  if (lisaArriba) for (let y = dy, k = 0; y > 0; y -= TIRA, k++) { ctx.save();
    if (k % 2 === 0) { ctx.translate(0, 2 * y); ctx.scale(1, -1); ctx.drawImage(c, 0, dy, W, TIRA, 0, y, W, TIRA); } else ctx.drawImage(c, 0, dy, W, TIRA, 0, y - TIRA, W, TIRA);
    ctx.restore(); }
  else ctx.drawImage(borroso, 0, 0, W, dy, 0, 0, W, dy);
}
/** Draws a flyer. o.alto 1920 makes the Stories size (the flyer centred, the picture extended above and below).
 *  Returns the boxes of what it drew, by element id, for Claude's check. */
export async function dibujar(canvas, img, maqueta, o = {}) {
  await cargarFuentes();
  const alto = o.alto || H, dy = (alto - H) / 2, ctx = canvas.getContext('2d'), m = maqueta || { subir: 0, elementos: [] };
  canvas.width = W; canvas.height = alto;
  ctx.fillStyle = '#e9e4d8'; ctx.fillRect(0, 0, W, alto);
  if (img) pintarFondo(ctx, img, m.subir || 0, alto, dy);
  const cajas = {};
  for (const e of m.elementos || []) {
    if (e.tipo === 'texto' || e.tipo === 'mano') { if (String(e.texto || '').trim()) { const b = pintarTexto(ctx, e, dy); if (b) cajas[e.id] = b; } continue; }
    ctx.save(); if (e.mezcla === 'multiply') ctx.globalCompositeOperation = 'multiply';
    if (e.tipo === 'linea') { ctx.strokeStyle = e.color; ctx.lineWidth = e.grosor; ctx.beginPath(); ctx.moveTo(e.x, e.y + dy); ctx.lineTo(e.x2, e.y2 + dy); ctx.stroke(); }
    if (e.tipo === 'caja') { if (e.relleno) { ctx.fillStyle = e.relleno; ctx.fillRect(e.x, e.y + dy, e.w, e.h); } if (e.grosor) { ctx.strokeStyle = e.color; ctx.lineWidth = e.grosor; ctx.strokeRect(e.x, e.y + dy, e.w, e.h); } cajas[e.id] = [e.x, e.y, e.x + e.w, e.y + e.h].map(Math.round); }
    if (e.tipo === 'logo') { try { const L = await logo(e.color), w = e.ancho, h = (w * L.naturalHeight) / L.naturalWidth, a = e.ancla || 'der-abajo';
      const x = a.startsWith('der') ? e.x - w : a.startsWith('centro') ? e.x - w / 2 : e.x, y = a.endsWith('abajo') ? e.y - h : e.y;
      ctx.drawImage(L, x, y + dy, w, h); cajas.logo = [x, y, x + w, y + h].map(Math.round); } catch { /* the logo will be there on the next draw */ } }
    ctx.restore();
  }
  return cajas;
}

// ---- talking to the server ----
async function enviar(ruta, cuerpo) {
  const res = await fetch(new URL(`api/flyer/${ruta}`, document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(cuerpo) }).catch(() => null);
  if (!res) throw new Error('Sin conexión.'); const j = await res.json().catch(() => ({})); if (!res.ok) throw new Error(j.error || `No se pudo (${res.status}).`); return j;
}

// ---- the window ----
// the background job's steps (src/flyer.js TRABAJO), as the screen says them; a full flyer takes about 15 minutes
const ETAPAS = { idea: 'Claude piensa la idea y escribe el prompt', imagen: 'Se hace la imagen', maqueta: 'Claude acomoda el texto', revision: 'Claude revisa el flyer terminado', cambio: 'Claude hace el cambio', limpiar: 'Se quitan las letras de la imagen', leer: 'Claude lee el anuncio' };
const PASOS = ['idea', 'imagen', 'maqueta', 'revision'];
const ETIQUETA = { titular: 'Titular', subtitulo: 'Subtítulo', datos: 'Datos', precio: 'Precio', precio_nota: 'Nota del precio', cierre: 'Cierre' };
const NOTAS = ['A', 'A-', 'B+', 'B', 'B-', 'C'];
let v = null;                                              // the open studio

export async function abrirFlyer({ llave, titulo, volver, id = 0, nuevo = false }) {
  cerrar();
  const raiz = document.createElement('div'); raiz.id = 'flyer'; document.body.append(raiz);
  v = { llave, titulo, volver, raiz, flyers: [], f: null, puede: false, aprueba: false, trabajando: false, error: '', aviso: '', pedido: '', nota: '', cal: '', reloj: null, sondeo: null, guardarT: null, pintarT: null };
  raiz.addEventListener('click', tocar); raiz.addEventListener('input', escribir); raiz.addEventListener('change', escribir);
  document.addEventListener('keydown', teclaEsc); document.documentElement.style.overflow = 'hidden';
  pintar(); cargarFuentes();
  try { const j = await leerFlyers(), fs = j.flyers || []; if (!v) return;
    Object.assign(v, { flyers: fs, puede: !!j.puede, aprueba: !!j.aprueba, f: nuevo ? null : fs.find((x) => x.id === id) || fs[0] || null }); }
  catch { if (v) v.error = 'No se pudieron leer los flyers. Revisa la conexión.'; }
  if (!v) return; vigilar(); pintar();
}
const leerFlyers = () => fetch(new URL(`api/flyer?llave=${encodeURIComponent(v.llave)}`, document.baseURI), { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
/** While the flyer on screen is being made, read it every few seconds; when the job ends, show the result. The job runs on
 *  the server, so closing this window changes nothing: reopening it picks up wherever the job is. */
function vigilar() {
  if (!v) return; v.trabajando = !!(v.f && v.f.trabajo);
  clearInterval(v.sondeo); clearInterval(v.reloj); v.sondeo = v.reloj = null;
  if (!v.flyers.some((x) => x.trabajo) && !v.trabajando) return;      // every slot keeps its status up to date
  v.reloj = setInterval(() => { const r = v && v.raiz.querySelector('[data-reloj]'); if (r) r.textContent = reloj(); }, 1000);
  v.sondeo = setInterval(async () => {
    if (!v || document.visibilityState !== 'visible') return;
    const antes = v.f, otros = v.flyers.map((x) => `${x.id}:${x.trabajo}:${x.version}`).join(); let j; try { j = await leerFlyers(); } catch { return; }
    if (!v || v.f !== antes) return;
    v.flyers = j.flyers || []; const f = antes ? v.flyers.find((x) => x.id === antes.id) || antes : null;
    const cambio = !!f && f.trabajo !== antes.trabajo, slots = v.flyers.map((x) => `${x.id}:${x.trabajo}:${x.version}`).join() !== otros;
    v.f = f;
    if (!f || !antes.trabajo) { if (slots) { vigilar(); pintar(); } return; }
    if (!f.trabajo) {
      v.aviso = f.trabajoError ? '' : antes.trabajo === 'cambio' ? ((f.revision && f.revision.explicacion) || 'Cambio hecho.') : 'Listo. Revisa las palabras y descárgalo, o pide un cambio.';
      dispatchEvent(new Event('pulso:avisos'));                 // the red dot on Programas, read now
      vigilar(); pintar(); return;
    }
    if (cambio || slots || f.version !== antes.version) pintar();
  }, 5000);
}
function cerrar() {
  if (!v) return; const { raiz, volver, reloj, sondeo } = v; clearInterval(reloj); clearInterval(sondeo); v = null; raiz.remove();
  for (const c of document.querySelectorAll('[data-flyers]')) miniaturas(c);          // the card's thumbnails, up to date
  document.removeEventListener('keydown', teclaEsc); document.documentElement.style.overflow = '';
  if (volver && volver.isConnected) volver.focus();
}
function teclaEsc(e) { if (e.key === 'Escape' && v) cerrar(); }
const incompleto = (f) => !f.direccion || !f.version || !f.maqueta;

const btn = (fuerte, extra = '') => `display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 0 14px; border-radius: 9px; font: 650 15px Archivo, system-ui, sans-serif; cursor: pointer; ${fuerte ? `background: ${C.acento}; border: 1px solid ${C.acento}; color: #fff;` : `background: ${C.fondo}; border: 1px solid #c9c2b2; color: ${C.tinta};`} ${extra}`;
const campo = 'width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 9px; background: #fff; font: 400 15.5px/1.45 Archivo, system-ui, sans-serif; color: #1c1a18;';
const rotulo = (t, para) => `<label${para ? ` for="${para}"` : ''} style="display: block; font-size: 13px; font-weight: 650; color: ${C.mut}; margin: 0 0 5px;">${t}</label>`;
const caja = (col, fondo, html) => `<div role="status" style="padding: 11px 13px; border-radius: 10px; background: ${fondo}; color: ${C.tinta}; line-height: 1.45; font-size: 14.5px; border-left: 3px solid ${col};">${html}</div>`;

function pintar() {
  if (!v) return; const { f } = v, ancho = matchMedia('(min-width: 900px)').matches;
  const y = v.raiz.querySelector('[data-cuerpo]')?.scrollTop || 0, foco = document.activeElement && v.raiz.contains(document.activeElement) ? document.activeElement.id : '';
  const dir = f && f.direccion, ver = (f && f.versiones) || [];
  const t = v.trabajando ? f.trabajo : '', n = t === 'limpiar' ? 0 : t === 'leer' ? 1 : PASOS.indexOf(t);
  const progreso = t ? `<div style="display: flex; flex-direction: column; gap: 8px; padding: 14px; border-radius: 12px; background: ${C.acentoF};" role="status" aria-live="polite">
      <div style="display: flex; align-items: center; gap: 10px;"><span class="fl-gira" aria-hidden="true" style="width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid ${C.acento}; border-right-color: transparent; flex: none;"></span><b style="font-size: 15.5px;">${esc(ETAPAS[t] || 'Trabajando')}…</b></div>
      <span style="font-size: 13.5px; color: ${C.tinta2};">${n >= 0 ? `Paso ${n + 1} de ${PASOS.length} · ` : ''}<span data-reloj>${reloj()}</span>${t === 'cambio' ? ' · unos 5 minutos' : ' · unos 6 minutos en total'}</span>
      <span style="font-size: 14px; color: ${C.tinta};">Puedes cerrar esta ventana, o Pulso: el flyer se sigue haciendo. Aquí lo encuentras, y te sale un punto rojo en Programas cuando esté listo.</span></div>` : '';
  const vacio = !f && !v.trabajando ? `<div style="display: flex; flex-direction: column; gap: 12px;">
      <p style="margin: 0; font-size: 15.5px; line-height: 1.5;">Claude hace el flyer con Lechuza, como los anuncios de enero: la idea, el titular, la imagen, el texto acomodado y una revisión final. Tarda unos 6 minutos, y no hace falta esperar con Pulso abierto.</p>
      <div>${rotulo('¿Algo en especial? (opcional)', 'fl-pedido')}<textarea id="fl-pedido" data-pedido rows="2" style="${campo}" placeholder="Por ejemplo: que se vea la capilla, o un tono más divertido">${esc(v.pedido)}</textarea></div>
      ${v.puede ? `<button type="button" data-hacer style="${btn(true, 'width: 100%;')}">Hacer el flyer</button>` : `<p style="margin: 0; color: ${C.mut};">Tu cuenta puede ver los flyers pero no hacerlos.</p>`}</div>` : '';
  // ready (picture and layout, nothing running): the picture is a button that opens it big, to save or share it
  const listo = !!(f && f.version && f.maqueta && !v.trabajando);
  const vista = f && f.version ? `<${listo ? 'button type="button" data-ampliar aria-label="Ver el flyer en grande"' : 'div'} style="${listo ? 'all: unset; box-sizing: border-box; cursor: zoom-in; ' : ''}position: relative; display: block; width: 100%; aspect-ratio: 4 / 5; border-radius: 10px; overflow: hidden; background: #e9e4d8; box-shadow: 0 1px 0 rgba(0,0,0,.04), 0 6px 24px rgba(28,26,24,.12);"><canvas data-lienzo width="1080" height="1350" style="width: 100%; height: 100%; display: block;" aria-label="El flyer"></canvas></${listo ? 'button' : 'div'}>`
    : f && !v.trabajando && !incompleto(f) ? caja(C.ambar, C.ambarF, 'Este flyer todavía no tiene imagen.') : '';
  const estado = f ? (f.estado === 'aprobado' ? `<span style="display: inline-flex; align-items: center; min-height: 26px; padding: 2px 9px; border-radius: 6px; font-size: 13px; font-weight: 650; color: ${C.verde}; background: ${C.verdeF};">Aprobado · ${esc(f.calificacion)}${f.aprobadoPor ? ` · ${esc(f.aprobadoPor)}` : ''}</span>`
    : `<span style="display: inline-flex; align-items: center; min-height: 26px; padding: 2px 9px; border-radius: 6px; font-size: 13px; font-weight: 650; color: ${C.tinta2}; background: #ebe7dd;">Borrador</span>`) : '';
  const idea = dir ? `<div style="display: flex; flex-direction: column; gap: 6px;"><div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">${rotulo('La idea')}${estado}</div>
      <p style="margin: 0; font-size: 15px; line-height: 1.5;">${esc(dir.notas || dir.idea || '')}</p><p style="margin: 0; font-size: 13px; color: ${C.mut};">Truco: ${esc(dir.truco || '')} · Voz ${esc(dir.voz || '')}</p></div>` : '';
  const textos = f && f.maqueta && !v.trabajando ? (f.maqueta.elementos || []).filter((e) => (e.tipo === 'texto' || e.tipo === 'mano') && (ETIQUETA[e.id] || e.nombre)).map((e) => {
    const id = `fl-t-${e.id}`, filas = Math.min(5, Math.max(1, String(e.texto || '').split('\n').length));
    return `<div>${rotulo(esc(e.nombre || ETIQUETA[e.id]), id)}<textarea id="${id}" data-el="${esc(e.id)}" rows="${filas}" style="${campo} resize: vertical; overflow: hidden;${e.id === 'titular' ? ' font-size: 17px;' : ''}" ${v.puede ? '' : 'readonly'}>${esc(e.texto || '')}</textarea></div>`; }).join('') : '';
  const ayudaT = textos ? `<p style="margin: 0; font-size: 13px; color: ${C.mut};">Entre *asteriscos* va en itálica. Cada renglón es una línea.</p>` : '';
  const delChat = f && f.delChat && !v.trabajando ? `<div style="display: flex; flex-direction: column; gap: 4px;">${rotulo('Hecho en el chat')}<p style="margin: 0; font-size: 14px; line-height: 1.45; color: ${C.tinta2};">El texto viene dibujado en la imagen. Para corregir fechas, horario o precio, escríbelos en Datos oficiales y toca "Rehacer con datos editables": el texto queda aparte y se puede cambiar.</p></div>` : '';
  const cambiar = f && f.version && v.puede && !v.trabajando && !f.delChat ? `<div style="display: flex; flex-direction: column; gap: 8px;">${rotulo('Pedir un cambio', 'fl-cambio')}
      <textarea id="fl-cambio" data-cambio rows="2" style="${campo}" placeholder="Por ejemplo: la copa más a la izquierda, o el precio más grande">${esc(v.pedido)}</textarea>
      <button type="button" data-cambiar style="${btn(false, 'width: 100%;')}">Pedir el cambio a Claude</button></div>` : '';
  const versiones = ver.length > 1 && !v.trabajando ? `<div>${rotulo(`Imágenes (${ver.length})`)}<div style="display: flex; gap: 8px; flex-wrap: wrap;">${ver.map((x) => `<button type="button" data-ver="${x.n}" aria-pressed="${x.n === f.version}" title="${esc(x.pedido || 'La primera')}" style="width: 64px; height: 80px; padding: 0; border-radius: 7px; overflow: hidden; border: 2px solid ${x.n === f.version ? C.acento : 'transparent'}; background: #e9e4d8; cursor: pointer;"><img src="${urlImg(f.id, x.n)}" alt="Imagen ${x.n}" style="width: 100%; height: 100%; object-fit: cover; display: block;"></button>`).join('')}</div><p style="margin: 6px 0 0; font-size: 13px; color: ${C.mut};">Imagen ${f.version} de ${ver.length}: ${esc((ver.find((x) => x.n === f.version) || {}).pedido || 'la primera')}</p></div>` : '';
  // share and download right under the picture (Eric, 24 Dec 2026: "The app doesn't let me click on the image and save it.
  // Or share it"). Share opens the phone's own menu (WhatsApp, Instagram, Fotos); where there is none, it downloads.
  // A chat-made ad has its type in the picture, so it can't be laid out again as a 9:16 story.
  const verbo = COMPARTE ? 'Compartir' : 'Descargar', clave = COMPARTE ? 'data-compartir' : 'data-bajar';
  const acciones = listo ? `<div style="display: flex; flex-direction: column; gap: 8px;"><div style="display: flex; gap: 8px;">${COMPARTE ? `<button type="button" data-compartir="feed" style="${btn(true, 'flex: 1 1 0; min-width: 0;')}">Compartir</button>` : ''}<button type="button" data-bajar="feed" style="${btn(!COMPARTE, 'flex: 1 1 0; min-width: 0;')}">Descargar</button></div>
      ${f.delChat ? '' : `<button type="button" ${clave}="historia" style="${btn(false, 'width: 100%;')}">${verbo} en tamaño historia (9:16)</button>`}</div>` : '';
  const aprobar = f && f.version && f.maqueta && v.aprueba && !v.trabajando ? `<div style="display: flex; flex-direction: column; gap: 8px; padding-top: 12px; border-top: 1px solid ${C.raya};">${rotulo(f.estado === 'aprobado' ? 'Cambiar la calificación' : 'Aprobar y calificar', 'fl-cal')}
      <select id="fl-cal" data-cal style="${campo}"><option value="">Calificación</option>${NOTAS.map((n) => `<option${(v.cal || f.calificacion) === n ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <textarea data-nota rows="2" aria-label="Qué funciona y qué no" style="${campo}" placeholder="Qué funciona y qué no (Claude lo lee en los siguientes flyers)">${esc(v.nota || f.nota || '')}</textarea>
      <button type="button" data-aprobar style="${btn(true, 'width: 100%;')}">${f.estado === 'aprobado' ? 'Guardar la calificación' : 'Aprobar'}</button></div>` : '';
  const mas = f && v.puede && !v.trabajando ? `<div style="display: flex; gap: 8px;">${incompleto(f) ? `<button type="button" data-seguir style="${btn(true, 'flex: 1 1 0; min-width: 0;')}">Seguir</button>` : ''}<button type="button" data-quitar style="${btn(false, 'flex: 1 1 0; min-width: 0;')}">Quitar este flyer</button></div>` : '';
  const parado = f && !t && f.trabajoError ? `${incompleto(f) ? 'El flyer se quedó a medias' : 'El cambio no salió'}: ${f.trabajoError}${incompleto(f) && v.puede ? ' Toca "Seguir" para terminarlo; lo que ya está hecho no se repite.' : ''}` : '';
  const vistos = (f && !t && f.revision && f.revision.problemas) || [];
  const avisos = [v.error ? caja(C.rojo, C.rojoF, esc(v.error)) : '', parado ? caja(C.rojo, C.rojoF, esc(parado)) : '', v.aviso ? caja(C.acento, C.acentoF, esc(v.aviso)) : '',
    !parado && f && !t && incompleto(f) ? caja(C.acento, C.acentoF, 'Este flyer se quedó a medias. Toca "Seguir" para terminarlo.') : '',
    vistos.length ? `<details style="font-size: 14px; color: ${C.tinta2};"><summary style="cursor: pointer; min-height: 32px; display: flex; align-items: center;">Lo que Claude revisó y corrigió (${vistos.length})</summary><ul style="margin: 4px 0 0; padding-left: 18px; line-height: 1.45;">${vistos.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></details>` : ''].join('');
  const dos = ancho && f && f.version;
  const col1 = `<div style="display: flex; flex-direction: column; gap: 12px;${dos ? ' position: sticky; top: 0;' : ''}">${vista}${acciones}${progreso}</div>`;
  const faltaT = textos ? '<div data-faltan></div>' : '';
  const publicarT = f && f.estado === 'aprobado' && f.version && !v.trabajando ? '<div data-publicar></div>' : '';
  const datosT = !v.trabajando ? '<div data-datos-oficiales></div>' : '';
  const col2 = `<div style="display: flex; flex-direction: column; gap: 16px;">${ranuras()}${avisos}${vacio}${idea}${faltaT}${datosT}${textos}${ayudaT}${delChat}${cambiar}${versiones}${aprobar}${publicarT}${mas}</div>`;
  v.raiz.innerHTML = `<style>#flyer .fl-gira { animation: fl-g 0.9s linear infinite; } @keyframes fl-g { to { transform: rotate(360deg); } } @media (prefers-reduced-motion: reduce) { #flyer .fl-gira { animation: none; } } #flyer button:focus-visible, #flyer textarea:focus-visible, #flyer select:focus-visible { outline: 2px solid ${C.acento}; outline-offset: 2px; }</style>
  <div data-velo style="position: fixed; inset: 0; z-index: 80; background: rgba(28,26,24,.5); display: flex; align-items: ${ancho ? 'center' : 'flex-end'}; justify-content: center;">
   <div role="dialog" aria-modal="true" aria-label="Flyer de ${esc(v.titulo)}" style="width: ${ancho ? 'min(1080px, 94vw)' : '100%'}; max-height: ${ancho ? '92vh; max-height: 92dvh' : '96vh; max-height: 94dvh'}; display: flex; flex-direction: column; background: ${C.fondo}; border-radius: ${ancho ? '16px' : '16px 16px 0 0'}; overflow: hidden; color: ${C.tinta}; font: 400 15px Archivo, system-ui, sans-serif;">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 4px 6px 16px; border-bottom: 1px solid ${C.raya}; flex: none;">
     <span style="font-size: 15px; font-weight: 650; min-width: 0; overflow-wrap: anywhere;">Flyer · ${esc(v.titulo)}</span>
     <button type="button" data-cerrar aria-label="Cerrar" style="width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: ${C.tinta}; cursor: pointer;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <div data-cuerpo style="overflow: auto; overscroll-behavior: contain; padding: 16px 16px calc(24px + env(safe-area-inset-bottom));">
     <div style="display: grid; grid-template-columns: ${dos ? 'minmax(0, 1fr) minmax(0, 1fr)' : 'minmax(0, 1fr)'}; gap: 20px; align-items: start;">${col1}${col2}</div>
    </div></div></div>`;
  const c = v.raiz.querySelector('[data-cuerpo]'); if (c) c.scrollTop = y;
  if (foco) { const el = v.raiz.querySelector(`#${CSS.escape(foco)}`); if (el) el.focus(); }
  for (const t of v.raiz.querySelectorAll('textarea')) crecer(t);
  marcarFaltas();
  redibujar(); pintarMinis(); montarPublicar(v.raiz, v.f); montarDatos(v.raiz, v.llave, v.f, empezar);
}
/** A fact Claude did not have is written [DEFINIR]: say which fields still have it, and keep the flyer from leaving
 *  (download, approve) until someone writes it in. Runs after every paint and every keystroke. */
const faltan = (f) => (f && f.maqueta && f.maqueta.elementos || []).filter((e) => /DEFINIR/i.test(String(e.texto || ''))).map((e) => e.nombre || ETIQUETA[e.id] || e.id);
function marcarFaltas() {
  if (!v) return; const l = faltan(v.f), caja1 = v.raiz.querySelector('[data-faltan]');
  if (caja1) caja1.innerHTML = l.length ? caja(C.ambar, C.ambarF, `<b>Falta un dato.</b> ${esc(l.join(', '))} dice${l.length > 1 ? 'n' : ''} [DEFINIR]: escribe la hora, el precio o lo que falte en su lugar. Mientras diga [DEFINIR] no se puede aprobar ni publicar; si lo compartes o lo descargas, sale así.`) : '';
  for (const b of v.raiz.querySelectorAll('[data-aprobar]')) { b.disabled = l.length > 0; b.style.opacity = l.length ? '.45' : ''; b.style.cursor = l.length ? 'not-allowed' : 'pointer'; }
  // sharing it to show someone is fine; the second tap makes sure nobody sends [DEFINIR] by mistake
  for (const b of v.raiz.querySelectorAll('[data-bajar], [data-compartir]')) b.dataset.falta = l.length ? '1' : '';
}
// ---- the program's flyers as slots (Eric, 20 Dec 2026: "several slots so that you can see the different ones you've
// generated, maybe with a maximum of like 5 or 10"): a small picture of each, its state, and "+ Otra idea" up to MAX.
// The server holds the same limit (src/flyer.js MAX_FLYERS).
const MAX = 5;                                             // Eric: "maybe 6 slots is too much"
const estadoSlot = (x) => (x.trabajo ? 'Haciéndose' : x.trabajoError ? 'Se detuvo' : x.estado === 'aprobado' ? `Aprobado · ${x.calificacion}` : incompleto(x) ? 'A medias' : 'Borrador');
/** One flyer as a tile: its small picture (drawn by pintarMinis) and its state; `attrs` says what a tap does. */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const nombreMes = (m) => { const [a, n] = String(m || '').split('-').map(Number); return n ? `${MESES[n - 1]} ${a}` : ''; };
function tile(x, on, attrs, extra = '') {
  const t = (x.direccion && x.direccion.titular || '').replace(/\*/g, '');
  return `<button type="button" ${attrs} aria-pressed="${on}" aria-label="${esc(`${t || 'Flyer sin idea todavía'}: ${estadoSlot(x)}`)}" style="flex: none; width: 84px; padding: 0; border: 0; background: transparent; cursor: pointer; display: flex; flex-direction: column; gap: 4px; text-align: left; font: inherit; color: ${C.tinta};">
      <span style="position: relative; display: block; width: 84px; height: 105px; border-radius: 7px; overflow: hidden; background: #e9e4d8; outline: 2px solid ${on ? C.acento : 'transparent'}; outline-offset: 2px;">${x.version ? `<img data-mini="${x.id}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block;">` : ''}${x.trabajo ? `<span class="fl-gira" aria-hidden="true" style="position: absolute; left: 32px; top: 42px; width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid ${C.acento}; border-right-color: transparent;"></span>` : ''}</span>
      <span style="font-size: 12px; line-height: 1.25; color: ${x.trabajoError ? C.rojo : x.estado === 'aprobado' ? C.verde : C.tinta2}; font-weight: ${on ? 650 : 500};">${esc(estadoSlot(x))}</span>${extra ? `<span style="font-size: 12px; line-height: 1.25; color: ${C.mut}; margin-top: -3px;">${esc(extra)}</span>` : ''}</button>`;
}
const tileNuevo = (lleno, attrs) => (lleno ? `<span style="flex: none; width: 84px; height: 105px; display: flex; align-items: center; justify-content: center; text-align: center; padding: 6px; box-sizing: border-box; border: 1px dashed #c9c2b2; border-radius: 7px; font-size: 12px; line-height: 1.3; color: ${C.mut};">Quita uno para hacer otro</span>`
  : `<button type="button" ${attrs} style="flex: none; width: 84px; height: 105px; border: 1px dashed ${C.acento}; border-radius: 7px; background: transparent; color: ${C.acento}; font: 650 13px Archivo, system-ui, sans-serif; cursor: pointer;">+ Otra idea</button>`);
// the new one first: on a phone the row scrolls
const filaTiles = (titulo, html) => `<div>${rotulo(titulo)}<div style="display: flex; gap: 10px; overflow-x: auto; padding: 3px 3px 4px; scrollbar-width: thin;">${html}</div></div>`;
function ranuras() {
  if (!v || (!v.flyers.length && !v.f)) return '';
  const lista = v.flyers.slice(0, MAX), lleno = v.flyers.length >= MAX;
  return filaTiles(`Flyers de este programa (${v.flyers.length} de ${MAX})`, `${v.puede ? tileNuevo(lleno, 'data-otro') : ''}${lista.map((x) => tile(x, !!(v.f && x.id === v.f.id), `data-abrir="${x.id}"`)).join('')}`);
}
/** The same row on the program's card (Eric, 20 Dec 2026: "on this screen you could see the 5 flyers as thumbnails once
 *  there's at least one made"): each tile opens the studio on that flyer; "+ Otra idea" opens it on a new one. Programas
 *  calls it on any [data-flyers] container after painting a card, and again when the studio closes. */
export async function miniaturas(caja) {
  const llave = caja && caja.dataset.flyers; if (!llave) return;
  let j; try { j = await fetch(new URL(`api/flyer?llave=${encodeURIComponent(llave)}`, document.baseURI), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)); } catch { return; }
  const fs = (j && j.flyers) || [], ot = (j && j.otros) || []; if ((!fs.length && !ot.length) || !caja.isConnected) return;
  if (caja.boton === undefined) caja.boton = caja.innerHTML;                  // "Hacer el flyer", kept while this month has none
  const lleno = fs.length >= MAX;
  // the same idea's flyers from other months, under their own heading and with their month, open on their own month
  const otros = ot.length ? `<div style="margin-top: 14px;">${filaTiles('Hechos para otro mes', ot.map((x) => tile(x, false, `data-accion="flyer" data-flyer-id="${x.id}" data-flyer-llave="${esc(x.llave)}"`, nombreMes(x.mes))).join(''))}</div>` : '';
  caja.innerHTML = `<style>.fl-gira { animation: fl-g 0.9s linear infinite; } @keyframes fl-g { to { transform: rotate(360deg); } } @media (prefers-reduced-motion: reduce) { .fl-gira { animation: none; } }</style>`
    + (fs.length ? filaTiles(`Flyers (${fs.length} de ${MAX})`, `${j.puede ? tileNuevo(lleno, 'data-accion="flyer" data-nuevo="1"') : ''}${fs.slice(0, MAX).map((x) => tile(x, false, `data-accion="flyer" data-flyer-id="${x.id}"`)).join('')}`) : caja.boton) + otros;
  await pintarMinis(caja, fs.concat(ot));
  if (fs.concat(ot).some((x) => x.trabajo)) setTimeout(() => { if (caja.isConnected) miniaturas(caja); }, 15000);   // one being made: look again
}
const minis = new Map();                                   // id:version:layout → a small JPEG of the drawn flyer
async function pintarMinis(raiz = v && v.raiz, lista = v && v.flyers) {
  if (!raiz || !lista) return;
  for (const im of raiz.querySelectorAll('img[data-mini]')) {
    const x = lista.find((y) => y.id === Number(im.dataset.mini)); if (!x || !x.version) continue;
    const k = `${x.id}:${x.version}:${x.maqueta ? JSON.stringify(x.maqueta).length : 0}:${x.actualizado}`;
    if (!minis.has(k)) minis.set(k, (async () => { const img = await cargarImg(urlImg(x.id, x.version)), c = document.createElement('canvas'); await dibujar(c, img, x.maqueta);
      const p = document.createElement('canvas'); p.width = 168; p.height = 210; p.getContext('2d').drawImage(c, 0, 0, 168, 210); return p.toDataURL('image/jpeg', 0.85); })().catch(() => ''));
    const url = await minis.get(k); if (url && im.isConnected) im.src = url;
  }
}
/** A text box as tall as its text, so nothing hides behind a scroll. */
const crecer = (t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
const reloj = () => { const d = v && v.f && v.f.trabajoDesde, s = d ? Math.max(0, Math.floor((Date.now() - d) / 1000)) : 0; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

let ultimoDibujo = 0;
async function redibujar() {
  if (!v || !v.f || !v.f.version) return; const lienzo = v.raiz.querySelector('[data-lienzo]'); if (!lienzo) return;
  const n = ++ultimoDibujo, f = v.f; let img; try { img = await cargarImg(urlImg(f.id, f.version)); } catch { return; }
  if (n !== ultimoDibujo || !v || v.f !== f) return;
  const r = await dibujar(lienzo, img, f.maqueta);
  clearTimeout(calentar); if (f.maqueta) calentar = setTimeout(() => { if (v && v.f === f && !v.trabajando) jpeg(H).catch(() => {}); }, 700);
  return r;
}

// ---- the work: a background job on the server (src/flyer-flujo.js) ----
async function empezar(ruta, cuerpo) {
  if (!v || v.trabajando) return; Object.assign(v, { error: '', aviso: '' });
  try { const j = await enviar(ruta, cuerpo); poner(j.flyer); v.pedido = ''; } catch (e) { if (v) v.error = String(e.message || e); }
  if (!v) return; vigilar(); pintar();
}
const poner = (f) => { if (!v) return; v.f = f; const i = v.flyers.findIndex((x) => x.id === f.id); if (i >= 0) v.flyers[i] = f; else v.flyers.unshift(f); };
// ---- share it, save it, see it big (Eric, 24 Dec 2026) ----
let calentar = null;
const hechos = new Map();                 // the finished JPEG of what is on screen, by flyer, version, size and texts
const COMPARTE = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'f.jpg', { type: 'image/jpeg' })] })); } catch { return false; } })();
function jpeg(alto = H) {
  const f = v.f, k = `${f.id}:${f.version}:${alto}:${JSON.stringify(f.maqueta)}`;
  if (!hechos.has(k)) {
    if (hechos.size > 6) hechos.clear();
    const p = renderJpeg(alto).then(({ c }) => new Promise((ok, mal) => c.toBlob((bl) => (bl ? ok(bl) : mal(new Error('No se pudo hacer la imagen.'))), 'image/jpeg', 0.93)));
    hechos.set(k, p); p.catch(() => hechos.delete(k));
  }
  return hechos.get(k);
}
const nombreArchivo = (alto) => `${String((v.f.direccion && v.f.direccion.titular) || v.titulo).replace(/\*/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'flyer'}${alto === HS ? '-historia' : ''}.jpg`;
function bajarBlob(bl, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = nombre; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
/** The phone's share menu with the JPEG; 'otra' when the phone wants a fresh tap (the image took too long the first time). */
async function compartir(bl, nombre, titulo) {
  const file = new File([bl], nombre, { type: 'image/jpeg' });
  if (!COMPARTE || !navigator.canShare({ files: [file] })) { bajarBlob(bl, nombre); return 'bajado'; }
  try { await navigator.share({ files: [file], title: titulo }); return 'ok'; }
  catch (e) { if (e.name === 'AbortError') return 'cancelado'; if (e.name === 'NotAllowedError') return 'otra'; throw e; }
}
/** The flyer full screen, as a plain image: long-press saves or shares it like any photo; Share and Download below. */
async function verGrande() {
  if (!v || document.querySelector('[data-grande]')) return;
  let bl; try { bl = await jpeg(H); } catch (e) { v.error = String(e.message || e); pintar(); return; }
  if (!v) return;
  const titulo = v.titulo, nombre = nombreArchivo(H), falta = faltan(v.f).length > 0, url = URL.createObjectURL(bl), volverA = document.activeElement;
  const capa = document.createElement('div'); capa.dataset.grande = '1';
  capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-label', `El flyer de ${titulo}, en grande`);
  capa.style.cssText = 'position: fixed; inset: 0; z-index: 95; display: flex; flex-direction: column; background: #14120f; color: #f1ecdf; font: 400 15px Archivo, system-ui, sans-serif;';
  const pista = matchMedia('(pointer: coarse)').matches ? 'Mantén presionada la imagen para guardarla' : 'Clic derecho en la imagen para guardarla';
  capa.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: calc(6px + env(safe-area-inset-top)) 4px 6px 16px; flex: none;">
      <span style="font-size: 13.5px; color: #cfc8b8; min-width: 0;">${pista}</span>
      <button type="button" data-x aria-label="Cerrar" style="width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: #f1ecdf; cursor: pointer;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div data-fondo style="flex: 1 1 0; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 0 12px;"><img src="${url}" alt="El flyer de ${esc(titulo)}" style="display: block; max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 6px;"></div>
    ${falta ? '<p style="margin: 10px 16px 0; font-size: 13.5px; line-height: 1.4; color: #f0c56b;">Todavía dice [DEFINIR]: si lo compartes así, sale con [DEFINIR].</p>' : ''}
    <p data-msj role="status" style="margin: 8px 16px 0; font-size: 13.5px; color: #cfc8b8; min-height: 0;"></p>
    <div style="display: flex; gap: 8px; padding: 10px 16px calc(14px + env(safe-area-inset-bottom)); flex: none;">
      ${COMPARTE ? `<button type="button" data-c style="${btn(true, 'flex: 1 1 0; min-width: 0;')}">Compartir</button>` : ''}
      <button type="button" data-d style="${btn(!COMPARTE, 'flex: 1 1 0; min-width: 0;')}">Descargar</button></div>`;
  const quitar = () => { removeEventListener('keydown', tecla, true); URL.revokeObjectURL(url); capa.remove(); if (volverA && volverA.isConnected) volverA.focus(); };
  const tecla = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); quitar(); } };
  capa.addEventListener('click', async (e) => {
    if (e.target.matches('[data-fondo]') || e.target.closest('[data-x]')) { quitar(); return; }
    if (e.target.closest('[data-d]')) { bajarBlob(bl, nombre); return; }
    if (e.target.closest('[data-c]')) { try { if ((await compartir(bl, nombre, titulo)) === 'otra') capa.querySelector('[data-msj]').textContent = 'Toca Compartir otra vez.'; } catch (err) { capa.querySelector('[data-msj]').textContent = String(err.message || err); } }
  });
  addEventListener('keydown', tecla, true);
  document.body.append(capa); capa.querySelector('[data-x]').focus();
}
async function renderJpeg(alto = H) { const img = await cargarImg(urlImg(v.f.id, v.f.version)), c = document.createElement('canvas'), cajas = await dibujar(c, img, v.f.maqueta, { alto }); return { url: c.toDataURL('image/jpeg', 0.9), cajas, c }; }

// ---- what the team does ----
async function tocar(e) {
  if (!v) return;
  if (e.target.matches('[data-velo]')) { cerrar(); return; }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.hasAttribute('data-cerrar')) { cerrar(); return; }
  if (b.hasAttribute('data-ampliar')) { verGrande(); return; }
  if (b.dataset.compartir || b.dataset.bajar) {
    if (b.dataset.falta === '1' && b.dataset.seguro !== '1') {
      const antes = b.textContent; b.dataset.seguro = '1'; b.textContent = 'Dice [DEFINIR]: toca otra vez';
      setTimeout(() => { if (b.isConnected && b.dataset.seguro === '1') { b.dataset.seguro = ''; b.textContent = antes; } }, 4000); return;
    }
    const alto = (b.dataset.compartir || b.dataset.bajar) === 'historia' ? HS : H, comparte = !!b.dataset.compartir;
    try { const bl = await jpeg(alto), nombre = nombreArchivo(alto);
      if (!comparte) bajarBlob(bl, nombre);
      else if ((await compartir(bl, nombre, v.titulo)) === 'otra') { v.aviso = 'La imagen ya está lista: toca Compartir otra vez.'; pintar(); } }
    catch (err) { if (v) { v.error = String(err.message || err); pintar(); } }
    return;
  }
  if (b.dataset.abrir) { v.f = v.flyers.find((x) => x.id === Number(b.dataset.abrir)) || v.f; Object.assign(v, { error: '', aviso: '' }); vigilar(); pintar(); return; }
  if (b.hasAttribute('data-otro')) { v.f = null; v.pedido = ''; Object.assign(v, { error: '', aviso: '' }); vigilar(); pintar(); return; }   // the start form, with its "¿Algo en especial?"
  if (v.trabajando) return;
  if (b.hasAttribute('data-hacer')) return empezar('hacer', { llave: v.llave, pedido: v.pedido });
  if (b.hasAttribute('data-seguir')) return empezar('hacer', { llave: v.llave, id: v.f.id });
  if (b.dataset.ver) { const n = Number(b.dataset.ver); try { const j = await enviar('version', { id: v.f.id, n }); poner(j.flyer); pintar(); } catch (err) { v.error = String(err.message || err); pintar(); } return; }
  if (b.hasAttribute('data-cambiar')) {
    const p = (v.raiz.querySelector('[data-cambio]') || {}).value || ''; if (!p.trim()) { v.error = 'Escribe qué cambiar.'; pintar(); return; }
    v.pedido = p; return empezar('cambiar', { id: v.f.id, pedido: p });
  }
  if (b.hasAttribute('data-aprobar')) {
    const cal = v.raiz.querySelector('[data-cal]').value, nota = v.raiz.querySelector('[data-nota]').value; if (!cal) { v.error = 'Elige una calificación.'; pintar(); return; }
    b.disabled = true; try { const { url } = await renderJpeg(); const j = await enviar('aprobar', { id: v.f.id, calificacion: cal, nota, render: url }); poner(j.flyer); Object.assign(v, { error: '', aviso: 'Aprobado. Los siguientes flyers aprenden de esta calificación.', cal: '', nota: '' }); }
    catch (err) { v.error = String(err.message || err); } pintar(); return;
  }
  if (b.hasAttribute('data-quitar')) {
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = 'Toca otra vez para quitarlo'; b.style.borderColor = C.rojo; b.style.color = C.rojo; setTimeout(() => { if (b.isConnected) { b.dataset.seguro = ''; b.textContent = 'Quitar este flyer'; b.style.borderColor = ''; b.style.color = ''; } }, 4000); return; }
    try { await enviar('descartar', { id: v.f.id }); v.flyers = v.flyers.filter((x) => x.id !== v.f.id); v.f = v.flyers[0] || null; v.aviso = 'Flyer quitado.'; } catch (err) { v.error = String(err.message || err); } pintar();
  }
}
function escribir(e) {
  if (!v) return; const t = e.target; if (t.localName === 'textarea') crecer(t);
  if (t.matches('[data-pedido]') || t.matches('[data-cambio]')) { v.pedido = t.value; return; }
  if (t.matches('[data-cal]')) { v.cal = t.value; return; }
  if (t.matches('[data-nota]')) { v.nota = t.value; return; }
  const id = t.dataset.el; if (!id || !v.f || !v.f.maqueta || !v.puede) return;
  const el = v.f.maqueta.elementos.find((x) => x.id === id); if (!el) return; el.texto = t.value; marcarFaltas();
  clearTimeout(v.pintarT); v.pintarT = setTimeout(redibujar, 120);
  clearTimeout(v.guardarT); const f = v.f; v.guardarT = setTimeout(() => enviar('guardar', { id: f.id, maqueta: f.maqueta }).catch((err) => { if (v) { v.error = `No se guardó: ${err.message}`; pintar(); } }), 1200);
}
