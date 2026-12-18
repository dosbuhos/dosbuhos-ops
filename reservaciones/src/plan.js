// What a program needs and how it is launched (Eric, 18 Dec 2026, V10: "think about these programs in terms of who's
// going to run them... difficulty... staff and training"; "I really like the plan de lanzamiento. I love to project
// manage it there"; "when someone's creating a program, they can create those steps and assets, the que necesita").
//
//   recursos  what it takes: [{ t: a RECURSOS key, d: the detail in words }] ("sommelier", "Ángel guía la cata")
//   esfuerzo  facil | medio | trabajo
//   pasos     the launch plan, worked back from its start: [{ id, antes, quien, que, hecho, por }]; antes is days before
//             the start (negative: after it, as "measure a week later"), so moving the start moves the plan
//   assets    what has to be made and where it goes: [{ id, que, donde, texto, hecho }]; texto is the copy, when written
//
// Until a program's plan is saved, Pulso suggests one (planSugerido) from its own "Cómo se da a conocer" steps and the
// house's usual setup; the team edits it, and the first step ticked or the first save keeps it.
import { adelanto } from './difusion.js';

export const RECURSOS = [
  { k: 'sommelier', t: 'Sommelier (Ángel)' },
  { k: 'cocina', t: 'Cocina y menú' },
  { k: 'equipo', t: 'Equipo y capacitación' },
  { k: 'diseno', t: 'Diseño de la experiencia' },
  { k: 'espacio', t: 'Un espacio de la bodega' },
  { k: 'descuento', t: 'Descuento o regalo' },
  { k: 'aliados', t: 'Aliados' },
  { k: 'otro', t: 'Otro' },
];
const KR = new Set(RECURSOS.map((r) => r.k));
export const ESFUERZOS = [{ k: 'facil', t: 'Fácil' }, { k: 'medio', t: 'Medio' }, { k: 'trabajo', t: 'Pide trabajo' }];
const KE = new Set(ESFUERZOS.map((e) => e.k));

const json = (v, si) => { if (Array.isArray(v)) return v; if (!v) return si; try { const x = JSON.parse(v); return Array.isArray(x) ? x : si; } catch { return si; } };
const txt = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const nuevoId = (usados) => { let i = 1; while (usados.has(`p${i}`)) i++; usados.add(`p${i}`); return `p${i}`; };

/** A program's resources as stored, clean: known kinds, a short detail, no repeats. */
export function leerRecursos(v) {
  const out = [], vistos = new Set();
  for (const x of json(v, [])) {
    const r = typeof x === 'string' ? { t: x } : x || {}, t = KR.has(r.t) ? r.t : 'otro', d = txt(r.d, 80);
    if (t === 'otro' && !d) continue;
    const k = `${t}:${d.toLowerCase()}`; if (vistos.has(k)) continue; vistos.add(k); out.push({ t, d });
  }
  return out.slice(0, 12);
}
export const leerEsfuerzo = (v) => (KE.has(v) ? v : '');
/** The launch plan as stored: whole days before the start, someone, something to do. */
export function leerPasos(v) {
  const usados = new Set(), out = [];
  for (const x of json(v, [])) {
    const que = txt(x && x.que, 300); if (!que) continue;
    const a = Math.round(Number(x.antes)), antes = Number.isFinite(a) ? Math.max(-120, Math.min(365, a)) : 0;
    const id = /^p\d{1,3}$/.test(x.id) && !usados.has(x.id) ? (usados.add(x.id), x.id) : null;
    out.push({ id, antes, quien: txt(x.quien, 60), que, hecho: !!x.hecho, por: txt(x.por, 60) });
  }
  for (const p of out) if (!p.id) p.id = nuevoId(usados);
  return out.sort((a, b) => b.antes - a.antes).slice(0, 30);
}
/** A program's own dates (the Círculo's monthly gatherings): each with its day, or only its month while the day is not
 *  set, an hour and what it is. In date order; at most 40. */
export function leerFechas(v) {
  const usados = new Set(), out = [];
  for (const x of json(v, [])) {
    const que = txt(x && x.que, 120); if (!que) continue;
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(x.fecha || '') ? x.fecha : null, mes = fecha ? fecha.slice(0, 7) : /^\d{4}-\d{2}$/.test(x.mes || '') ? x.mes : null;
    if (!mes) continue;
    const hora = /^\d{2}:\d{2}$/.test(x.hora || '') ? x.hora : '';
    const id = /^f\d{1,3}$/.test(x.id) && !usados.has(x.id) ? (usados.add(x.id), x.id) : null;
    out.push({ id, fecha, mes, hora, que });
  }
  for (let i = 1, f = out.find((x) => !x.id); f; f = out.find((x) => !x.id)) { while (usados.has(`f${i}`)) i++; f.id = `f${i}`; usados.add(f.id); }
  return out.sort((a, b) => (a.fecha || `${a.mes}-99`).localeCompare(b.fecha || `${b.mes}-99`)).slice(0, 40);
}
export function leerAssets(v) {
  const usados = new Set(), out = [];
  for (const x of json(v, [])) {
    const que = txt(x && x.que, 80); if (!que) continue;
    const id = /^p\d{1,3}$/.test(x.id) && !usados.has(x.id) ? (usados.add(x.id), x.id) : null;
    out.push({ id, que, donde: txt(x.donde, 60), texto: String(x.texto ?? '').trim().slice(0, 3000), hecho: !!x.hecho });
  }
  for (const a of out) if (!a.id) a.id = nuevoId(usados);
  return out.slice(0, 20);
}

// ---- what a catalog experience needs, read from its own words (an item may say it outright: rec, esf) ----
const ESPACIOS = [[/\bcapilla\b/i, 'la capilla'], [/\bcava\b|barricas/i, 'la cava'], [/huerta/i, 'la huerta'], [/viñedo|entre las vides/i, 'el viñedo'], [/jard[ií]n/i, 'el jardín'], [/\bbarra\b/i, 'la barra'], [/terraza|patio/i, 'la terraza']];
/** x: a catalog item (src/catalogo.js) or anything with its fields: e (what it is), ali, con, fmt, desc, regalo, pp. */
export function recursosDe(x) {
  if (x.rec) return leerRecursos(x.rec);
  // the name, the line and the format say what it is; the long description only counts for words that leave no doubt
  const tg = `${x.t || ''} ${x.g || ''} ${x.fmt || ''}`, e = String(x.e || ''), todo = `${tg} ${e}`, out = [];
  if (/sommelier|[ÁA]ngel\b|maridaje|\bcatas?\b|vuelo|a ciegas/i.test(tg) || /sommelier|[ÁA]ngel\b/.test(e)) out.push({ t: 'sommelier', d: /[ÁA]ngel/.test(todo) ? 'Ángel' : '' });
  if (/\bchef\b|men[uú]\b|cocina|platillo|desayuno|cena\b|comida|picnic|tiempos|rosca|botana/i.test(tg) || /\bchef\b|men[uú] de|cinco tiempos|\bLalo\b/.test(e)) out.push({ t: 'cocina', d: '' });
  if (/capacita|meseros/i.test(`${e} ${x.ali || ''}`) || /taller|clase\b/i.test(tg)) out.push({ t: 'equipo', d: '' });
  if (x.pp && !x.desc && !x.regalo && /taller|clase|recorrido|noche|liga|concierto|mesa larga|carrera|corre/i.test(tg)) out.push({ t: 'diseno', d: '' });
  const esp = ESPACIOS.find(([re]) => re.test(todo)); if (esp) out.push({ t: 'espacio', d: esp[1] });
  if (x.desc || x.regalo) out.push({ t: 'descuento', d: x.desc ? `${x.desc}%` : '' });
  // every experience names who could help spread it (ali); one built with a partner says so in con
  if (x.con) out.push({ t: 'aliados', d: txt(String(x.con).replace(/^con\s+/i, ''), 40) });
  return leerRecursos(out);
}
/** Easy: a discount or a space with nothing to cook or teach. A lot of work: a kitchen with partners or a new design. */
export function esfuerzoDe(x, recursos = recursosDe(x)) {
  if (x.esf && KE.has(x.esf)) return x.esf;
  const k = new Set(recursos.map((r) => r.t)), pesados = ['cocina', 'diseno', 'equipo', 'aliados', 'sommelier'].filter((t) => k.has(t)).length;
  if (pesados === 0) return x.pp && x.unidad !== 'compras' && !x.desc ? 'medio' : 'facil';      // a ticketed experience needs someone to host it
  if ((k.has('cocina') && (k.has('aliados') || k.has('diseno'))) || pesados >= 4) return 'trabajo';
  return 'medio';
}

// ---- the suggested assets and plan ----
/** What has to be made for it, from where its own plan says it goes. */
export function assetsSugeridos(p) {
  const d = (Array.isArray(p.difusion) ? p.difusion : String(p.difusion || '').split('\n')).join(' ');
  const xs = [['Reel de 15 s', 'Instagram'], ['Carrusel 4:5', 'Instagram y Facebook'], ['3 historias', 'Instagram']];
  if (/klaviyo|correo/i.test(d) || !d) xs.push(['Correo', 'Klaviyo']);
  if (/c[ií]rculo|whatsapp/i.test(d)) xs.push(['Mensaje al Círculo', 'WhatsApp']);
  if (/atenci[oó]n san miguel|insiders|prensa|agenda/i.test(d)) xs.push(['Nota para la agenda', 'Atención San Miguel e Insiders\' News']);
  if (/conserje|hotel/i.test(d)) xs.push(['Tarjeta para conserjes', 'Hoteles']);
  xs.push(['Tarjeta de mesa A6', 'En la bodega']);
  return leerAssets(xs.map(([que, donde]) => ({ que, donde })));
}
const MARKETING = 'Diana', CAJA = 'Brenda';
/** The plan worked back from the start: decide and tell the partners, the assets, the setup in Parrot, OpenTable and
 *  Klaviyo, then its own steps of "Cómo se da a conocer", the start, and a week later, the measure. */
export function planSugerido(p) {
  const dif = Array.isArray(p.difusion) ? p.difusion : String(p.difusion || '').split('\n').filter((x) => x.trim());
  const A = Math.max(adelanto(dif) ?? 21, 14), resp = txt(p.responsable, 60), assets = (p.assets && p.assets.length ? p.assets : assetsSugeridos(p)).map((a) => a.que.charAt(0).toLowerCase() + a.que.slice(1));
  const conf = [p.producto ? `Parrot «${p.producto}»${p.precio ? ` $${p.precio}` : ''}` : 'Parrot: un producto propio para contarlo', p.precio && !p.descuento && p.unidad !== 'compras' ? 'OpenTable: la experiencia con prepago' : '', /klaviyo|correo/i.test(dif.join(' ')) || !dif.length ? 'Klaviyo: el segmento' : ''].filter(Boolean);
  const out = [
    { antes: A + 7, quien: resp, que: `Decidir fechas y precio${p.aliados ? '; avisar a los aliados' : ''}.` },
    { antes: A, quien: MARKETING, que: `Assets listos: ${assets.join(', ')}.` },
    { antes: A - 1, quien: `${CAJA} · ${MARKETING}`, que: `Configurar: ${conf.join('; ')}.` },
  ];
  for (const t of dif) {
    const m = /^\s*([^:]{2,40}):\s*(.+)$/.exec(t), a = adelanto([t]);
    if (a == null) continue;                            // a standing step ("Siempre: …") is no date of the plan
    const q = txt(m ? m[2] : t, 300); out.push({ antes: a, quien: MARKETING, que: q.charAt(0).toUpperCase() + q.slice(1) });
  }
  out.push({ antes: 0, quien: resp, que: p.horaDesde ? `Empieza a las ${p.horaDesde}.` : 'Empieza.' });
  out.push({ antes: -7, quien: 'Pulso', que: `Medir: ${txt(p.medir || 'personas y venta contra la meta', 200)}` });
  return leerPasos(out);
}
