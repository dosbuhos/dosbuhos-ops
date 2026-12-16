// The forms of the live app. A form is data (formas.js): its fields, what it starts with and what it saves. It is drawn with
// the kit's own form pieces (kit/ff.js), so it looks like its frame of the canvas: a sheet on the phone, and on the computer
// the same fields in the place of the card on the right (kit/fv.js: forma_comp).
import * as ff from './kit/ff.js';
import { forma_comp } from './kit/fv.js';
import { RED } from './kit/lib.js';
import { esc, masDias, DIA, MES, utc, guarda } from './vivo.js';
import { texto } from './vista.js';

const Dia = (d) => `${DIA[utc(d).getUTCDay()][0].toUpperCase()}${DIA[utc(d).getUTCDay()].slice(1)} ${+d.slice(8)}`;
export const fechaLarga = (d) => `${Dia(d)} de ${MES[+d.slice(5, 7) - 1]}`;
// The quick picks of a date: tomorrow, the coming Friday (next Monday when Friday is tomorrow or today), in a week, another date.
export function cuandos(hoy) {
  const dow = utc(hoy).getUTCDay(), aV = (5 - dow + 7) % 7, d = aV >= 2 ? masDias(hoy, aV) : masDias(hoy, ((8 - dow) % 7) || 7);
  return [['Mañana', masDias(hoy, 1)], [Dia(d), d], ['En una semana', masDias(hoy, 7)], ['Otra fecha', '']];
}
/** The day a pick stands for ('' when "Otra fecha" has no date yet), and the pick a day falls on. */
export const fechaDe = (hoy, pick, otra) => { const c = cuandos(hoy).find(([t]) => t === pick); return c && c[1] ? c[1] : otra || ''; };
export const pickDe = (hoy, fecha) => (cuandos(hoy).find(([, d]) => d && d === fecha) || ['Otra fecha'])[0];
/** The two fields of a date: the picks, and the date itself when the pick is "Otra fecha". k: the key of the pick; the date is k + '_f'. */
export const camposFecha = (hoy, v, k, t, mas = {}) => [{ k, tipo: 'seg', t, ops: cuandos(hoy).map(([x]) => x), ...mas }, ...(v[k] === 'Otra fecha' ? [{ k: `${k}_f`, tipo: 'fecha', t: 'Fecha', min: hoy }] : [])];

const PIEZA = {
  texto: (c, v) => ff.text(c.t, esc(v), c.ph || '', !!c.opc, c.pista || '', c.clase || 'text'),
  area: (c, v, comp) => ff.area(c.t, esc(v), c.ph || '', !!c.opc, c.pista || '', c.filas || 3, !comp && !c.sinMic),
  seg: (c, v) => ff.seg(c.t, c.ops, v, !!c.opc, c.pista || '', c.extra || ''),
  select: (c, v) => ff.select(c.t, v, !!c.opc, c.pista || '', c.ops),
  // a date that may be today says so ("Hoy, 16 de diciembre") when the field is told which day today is
  fecha: (c, v) => ff.date(c.t, !v ? '' : c.hoy && v === c.hoy ? `Hoy, ${+v.slice(8)} de ${MES[+v.slice(5, 7) - 1]}` : fechaLarga(v), c.ph || 'Elegir fecha', !!c.opc, c.pista || ''),
  dinero: (c, v) => ff.money(c.t, esc(v), c.ph || '0', !!c.opc, c.pista || ''),
  numero: (c, v) => ff.num(c.t, esc(v), c.unidad || '', c.ph || '', !!c.opc, c.pista || ''),
  buscar: (c, v) => ff.search(c.t, c.ph || '', esc(v), !!c.opc, c.pista || ''),
  caja: (c) => ff.box(c.html, c.clase || 'g'),
  // a document to attach: the field holds its name; what it carries waits beside it (v[k + '_b']) until the form is saved
  archivo: (c, v) => ff.file(c.t, esc(v), !!c.opc, c.pista || ''),
};
// Each field as the kit draws it, marked with its key (so a tap or a keystroke knows whose it is) and with what is wrong with it.
export function piezas(F, v, errores, comp) {
  return F.campos.filter((c) => !c.aparte).map((c) => { let h = PIEZA[c.tipo](c, v[c.k] == null ? '' : String(v[c.k]), comp).replace('<div', `<div data-campo="${c.k}"`);
    if (errores[c.k]) h = h.replace(/<\/div>$/, `<p role="alert" style="font-size: 13px; color: ${RED}; margin-top: 8px;">${esc(errores[c.k])}</p></div>`);
    return h; });
}
// What the worker takes as a document: a PDF or a picture of up to 1.5 MB (src/worker.js: guardaArchivo).
const MIMES = ['application/pdf', 'image/png', 'image/jpeg'];
/** Why a document cannot be attached, or nothing when it can. */
export const archivoMal = (f) => (!MIMES.includes(f.type) ? 'El documento debe ser PDF, PNG o JPG.' : f.size > 1500000 ? 'Pesa más de 1.5 MB: redúcelo y vuelve a elegirlo.' : '');
const SIN_RED = 'Sin conexión. Lo que escribiste sigue aquí; se manda solo cuando vuelva la señal.';
const aviso = (t) => (t ? ff.box(`<b>No se guardó.</b> ${t === 'red' ? SIN_RED : esc(t)}`, 'r') : '');
/** The form as a sheet (phone). F: what the definition's `arma` answers; v: the values; errores: by field, and `_` for the save itself. */
const icono = (F) => (F.icono === null ? null : F.icono || 'check');      // a form that says no has no tick on its button
export const hojaTel = (F, v, errores = {}) => (F.hoja ? F.hoja(v, errores) : ff.form('', F.antes, F.titulo, F.sub || '', piezas(F, v, errores, false), F.principal, F.nota || '', icono(F), F.segundo || '', F.bajo == null ? 64 : F.bajo,
  errores._ ? `<div style="padding: 12px 16px 0;">${aviso(errores._)}</div>` : '')[1]);
/** The form in the place of the card (computer). */
export const panelComp = (F, v, errores = {}) => (F.panel ? F.panel(v, errores) : forma_comp(F.antes, F.titulo, F.sub || '', [...(errores._ ? [aviso(errores._)] : []), ...piezas(F, v, errores, true)], F.principal, F.nota || '', icono(F), F.segundo || ''));

/** A form about to be shown: its definition, what it is about (ctx) and its starting values. */
export const abreForma = (def, id, D, ctx) => ({ id, def, ctx, v: def.inicial(D, ctx), errores: {} });
/** What is missing before it can be saved: every field that does not say "opcional" has to have something. */
export function falta(F, v, def, D, ctx) {
  const E = {};
  for (const c of F.campos) if (!c.opc && !c.libre && c.tipo !== 'caja' && !String(v[c.k] == null ? '' : v[c.k]).trim()) E[c.k] = c.tipo === 'seg' || c.tipo === 'select' || c.tipo === 'fecha' ? 'Elige una opción.' : 'Falta este dato.';
  return Object.assign(E, (def.valida && def.valida(v, D, ctx)) || {});
}
/** What is typed goes to the form's values. */
export function escribeForma(e, fo) { const c = e.target.closest('[data-campo]'); if (c && 'value' in e.target) { fo.v[c.dataset.campo] = e.target.value; delete fo.errores[c.dataset.campo]; } }
/** A tap inside an open form: 'pinta' (draw it again), 'cierra', 'guarda', or 'nada'. pintar: called when a value arrives later (a date picked). */
export function tocaForma(e, fo, F, pintar) {
  const b = e.target.closest('button, a'); if (!b) return 'nada';
  const et = b.getAttribute('aria-label') || '', t = texto(b), el = b.closest('[data-campo]'), c = el && F.campos.find((x) => x.k === el.dataset.campo);
  if (et === 'Cerrar' || et === 'Cerrar sin guardar' || t === 'Cancelar') return 'cierra';
  if (fo.def.toca) { const r = fo.def.toca(b, t, fo); if (r) return r; }      // what only this form has (a fold, a link)
  if (c && c.tipo === 'seg' && c.ops.includes(t)) { fo.v[c.k] = c.opc && fo.v[c.k] === t ? '' : t; delete fo.errores[c.k]; return 'pinta'; }
  if (c && c.tipo === 'fecha') {      // the frame draws a button: the day is picked with the device's own calendar
    const i = document.createElement('input'); i.type = 'date'; i.value = fo.v[c.k] || ''; if (c.min) i.min = c.min; i.style.cssText = 'position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none;';
    el.style.position = 'relative'; el.appendChild(i); i.addEventListener('change', () => { fo.v[c.k] = i.value; delete fo.errores[c.k]; pintar(); });
    try { i.showPicker(); } catch (x) { i.focus(); i.click(); }
    return 'nada'; }
  if (c && c.tipo === 'archivo') {      // the frame draws a button: the document is picked with the device's own chooser, and read here
    const i = document.createElement('input'); i.type = 'file'; i.accept = c.acepta || MIMES.join(','); i.style.cssText = 'position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none;';
    el.style.position = 'relative'; el.appendChild(i);
    i.addEventListener('change', () => { const f = i.files && i.files[0]; if (!f) return;
      const mal = archivoMal(f); if (mal) { fo.errores[c.k] = mal; pintar(); return; }
      const lee = new FileReader(); lee.onerror = () => { fo.errores[c.k] = 'No se pudo leer el documento.'; pintar(); };
      lee.onload = () => { fo.v[`${c.k}_b`] = { nombre: f.name, mime: f.type, b64: String(lee.result).split(',')[1] }; fo.v[c.k] = f.name; delete fo.errores[c.k]; pintar(); }; lee.readAsDataURL(f); });
    i.click(); return 'nada'; }
  if (c && et === 'Dictar') { dicta(el.querySelector('textarea'), fo, c); return 'nada'; }
  if (F.segundo && t === F.segundo) return 'segundo';      // the form's other way out (a value goes back to Spark's estimate)
  return t === F.principal || t === 'Reintentar' ? 'guarda' : 'nada';
}
/** Saves an open form. It answers true when it was saved; otherwise fo.errores says why. */
export async function guardaForma(fo, F, D, segundo = false) {
  fo.errores = segundo ? {} : falta(F, fo.v, fo.def, D, fo.ctx);
  if (Object.keys(fo.errores).length || fo.guardando) return false;
  fo.guardando = true;
  // TypeError: the request never left (no signal)
  // a form may have nothing to save (a survey sent again is the same survey): guarda answers nothing, and it is done
  try { const g = segundo ? fo.def.segundo(fo.v, D, fo.ctx) : fo.def.guarda(fo.v, D, fo.ctx); fo.resp = g ? await guarda(g[0], g[1]) : {}; return true; } catch (err) { fo.errores = { _: err instanceof TypeError ? 'red' : err.message }; return false; } finally { fo.guardando = false; }
}
// Dictation, where the browser has it: what is said is added to the field.
const Voz = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
function dicta(ta, fo, c) {
  if (!Voz || !ta) return;
  const r = new Voz(); r.lang = 'es-MX'; r.interimResults = false;
  r.onresult = (ev) => { const dicho = [...ev.results].map((x) => x[0].transcript).join(' ').trim(); if (dicho) { ta.value = (ta.value ? ta.value.replace(/\s*$/, ' ') : '') + dicho; fo.v[c.k] = ta.value; } };
  try { r.start(); } catch (x) { /* already listening */ }
}
/** After a form is on the page: the lists a search field suggests from, and no microphone where the browser cannot listen. */
export function despuesForma(raiz, F) {
  for (const c of F.campos) { const el = raiz.querySelector(`[data-campo="${c.k}"]`); if (!el) continue;
    if (c.tipo === 'buscar' && c.lista && c.lista.length) { const i = el.querySelector('input'), dl = document.createElement('datalist'); dl.id = `dl-${c.k}`;
      for (const x of c.lista) { const o = document.createElement('option'); o.value = x; dl.appendChild(o); } el.appendChild(dl); i.setAttribute('list', dl.id); i.setAttribute('autocomplete', 'off'); }
    if (c.tipo === 'area' && !Voz) { const m = el.querySelector('button[aria-label="Dictar"]'); if (m) m.style.display = 'none'; } }
}
