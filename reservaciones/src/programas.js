// Programas (Eric, 17 Dec 2026): what Dos Búhos is actually running this month, and whether it is picking up.
//   programas(env, hoy, { dinero })        active and recent programs, each with its number, plus the calendar's suggestions
//   guardarPrograma(env, datos, quien, ahora)   create (from a suggestion or by hand) or change one
//   escribir(env, id, que, ahora)          Claude writes the marketing brief ('brief') or the AI-image prompt ('imagen')
// A program's number comes from what the house already records: the Parrot item whose name holds `producto` (units, and
// pesos for those who see money), the checks closed at its discount %, and, when it runs on a weekday, the people
// booked in OpenTable that weekday. Each is
// compared with the same dates a year before; with no record then, the card says so instead of inventing a comparison.
import { FECHAS, IDEAS, CONCIERTO, mesMas } from './meses.js';
import { secreto } from './chatbase.js';

const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];
const DIA = 86_400_000;
export const TIPOS = ['promocion', 'continuo'], ESTADOS = ['activo', 'pausado', 'terminado'];
const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const sumar = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
const anioAntes = (f) => `${Number(f.slice(0, 4)) - 1}${f.slice(4)}`;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** The window a program is measured over: a promotion from its start to today (or its end); a standing one, the last 4 weeks. */
export function ventana(p, hoy) {
  if (p.tipo === 'continuo') { const d = sumar(hoy, -27); return { desde: d > p.desde ? d : p.desde, hasta: hoy, texto: 'últimas 4 semanas' }; }
  const hasta = p.hasta && p.hasta < hoy ? p.hasta : hoy;
  return hasta < p.desde ? null : { desde: p.desde, hasta, texto: p.hasta && p.hasta <= hoy ? 'toda la promoción' : 'desde que empezó' };
}

async function medir(env, p, hoy) {
  const v = ventana(p, hoy); if (!v) return { ventana: null };
  const g = env.GROWTH, a = { desde: anioAntes(v.desde), hasta: anioAntes(v.hasta) }, out = { ventana: v.texto, desde: v.desde, hasta: v.hasta };
  const palabra = String(p.producto || '').trim().toLowerCase();
  if (palabra) {
    const q = `SELECT SUM(i.quantity) AS u, SUM(COALESCE(i.subtotal_minor, CAST(ROUND(i.total_minor / 1.16) AS INTEGER))) AS neto FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid
      WHERE o.status = 'FINISHED' AND i.status = 'ACTIVE' AND i.local_date BETWEEN ? AND ? AND lower(i.item_name) LIKE ?`;
    const [x, y, hubo] = await Promise.all([g.prepare(q).bind(v.desde, v.hasta, `%${palabra}%`).first(), g.prepare(q).bind(a.desde, a.hasta, `%${palabra}%`).first(),
      g.prepare("SELECT 1 AS x FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ? LIMIT 1").bind(a.desde, a.hasta).first()]);
    out.vendido = { u: Math.round(x?.u || 0), neto: Math.round((x?.neto || 0) / 100), antes: hubo ? { u: Math.round(y?.u || 0), neto: Math.round((y?.neto || 0) / 100) } : null };
  }
  // a discount program: the checks closed at that % off, what was given away, and their average check against the rest
  const pct = Number(p.descuento) || 0;
  if (pct > 0 && pct < 100) {
    const q = `SELECT COUNT(*) AS n, SUM(discounts_minor) AS d, AVG(total_minor - taxes_minor) AS prom FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ?
      AND discounts_minor > 0 AND ROUND(100.0 * discounts_minor / (total_minor + discounts_minor)) = ?`;
    const [x, todas] = await Promise.all([g.prepare(q).bind(v.desde, v.hasta, pct).first(),
      g.prepare("SELECT COUNT(*) AS n, AVG(total_minor - taxes_minor) AS prom FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ? AND discounts_minor = 0 AND total_minor > 0").bind(v.desde, v.hasta).first()]);
    out.descuento = { pct, cuentas: x?.n || 0, regalado: Math.round((x?.d || 0) / 100), promedio: Math.round((x?.prom || 0) / 100), promedioResto: Math.round((todas?.prom || 0) / 100), cuentasResto: todas?.n || 0 };
  }
  if (p.dia_semana != null && p.dia_semana >= 0 && p.dia_semana <= 6) {
    const q = `SELECT SUM(COALESCE(party_size, 0)) AS p, COUNT(DISTINCT service_date) AS d FROM ot_reservations WHERE service_date BETWEEN ? AND ?
      AND strftime('%w', service_date) = ? AND status NOT IN ('cancelled', 'no_show')`;
    const [x, y] = await Promise.all([g.prepare(q).bind(v.desde, v.hasta, String(p.dia_semana)).first(), g.prepare(q).bind(a.desde, a.hasta, String(p.dia_semana)).first()]);
    out.personas = { n: x?.p || 0, dias: x?.d || 0, antes: y?.d ? { n: y.p || 0, dias: y.d } : null, dia: DIAS[p.dia_semana] };
  }
  return out;
}

/** The calendar's ideas for this month and the next two, minus the ones already running. */
export function sugerencias(hoy, ya = []) {
  const meses = [0, 1, 2].map((n) => mesMas(hoy.slice(0, 7), n)), out = [], usadas = new Set(ya.map((p) => p.origen).filter(Boolean));
  for (const m of meses) {
    const fechas = FECHAS.filter((x) => x.f.startsWith(m) && x.f >= hoy).sort((a, b) => a.f.localeCompare(b.f)).map((x) => ({ ...x, mes: m }));
    const ideas = [...(Number(m.slice(5)) >= 2 && Number(m.slice(5)) <= 11 ? [CONCIERTO] : []), ...(IDEAS[Number(m.slice(5))] || [])]
      .filter((i) => !FECHAS.some((x) => x.f.startsWith(m) && x.t.split(' ')[0] === i.t.split(' ')[0])).map((x) => ({ ...x, mes: m }));
    for (const s of [...fechas, ...ideas]) { const clave = `sugerencia:${s.f || s.mes}:${s.t}`; if (!usadas.has(clave)) out.push({ ...s, clave }); }
  }
  return out;
}

export async function programas(env, hoy, { dinero = false } = {}) {
  const filas = await todos(env.DB, "SELECT * FROM programas WHERE estado <> 'terminado' OR hasta >= ? ORDER BY CASE estado WHEN 'activo' THEN 0 WHEN 'pausado' THEN 1 ELSE 2 END, tipo DESC, desde", sumar(hoy, -45));
  const lista = [];
  for (const p of filas) {
    const m = await medir(env, p, hoy).catch(() => ({ ventana: null }));
    if (m.vendido && !dinero) { delete m.vendido.neto; if (m.vendido.antes) delete m.vendido.antes.neto; }
    if (m.descuento && !dinero) m.descuento = { pct: m.descuento.pct, cuentas: m.descuento.cuentas };
    lista.push({ id: p.id, titulo: p.titulo, tipo: p.tipo, estado: p.estado === 'activo' && p.tipo === 'promocion' && p.hasta && p.hasta < hoy ? 'terminado' : p.estado,
      empieza: p.desde > hoy, desde: p.desde, hasta: p.hasta, cuando: p.cuando, diaSemana: p.dia_semana, producto: p.producto, descuento: p.descuento, idea: p.idea, medir: p.medir,
      responsable: p.responsable, brief: p.brief, imagen: p.prompt_imagen, actualizada: p.actualizada, por: p.por, numeros: m });
  }
  return { hoy, programas: lista, sugerencias: sugerencias(hoy, filas) };
}

const limpio = (s, n) => String(s ?? '').replace(/\s+$/g, '').slice(0, n);
export async function guardarPrograma(env, d, quien, ahora) {
  const db = env.DB, id = Number(d.id) || 0, previo = id ? await db.prepare('SELECT * FROM programas WHERE id=?').bind(id).first() : null;
  if (id && !previo) return { error: 'No existe ese programa.' };
  const p = { ...(previo || {}), ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) };
  const titulo = limpio(p.titulo, 120).trim(), tipo = TIPOS.includes(p.tipo) ? p.tipo : 'promocion', estado = ESTADOS.includes(p.estado) ? p.estado : 'activo';
  if (titulo.length < 3) return { error: 'Ponle un nombre al programa.' };
  if (!esFecha(p.desde)) return { error: 'Falta la fecha en que empieza.' };
  const hasta = tipo === 'continuo' ? null : esFecha(p.hasta) ? p.hasta : null;
  if (tipo === 'promocion' && !hasta) return { error: 'Falta la fecha en que termina.' };
  if (hasta && hasta < p.desde) return { error: 'Termina antes de empezar.' };
  const ds = p.dia_semana === '' || p.dia_semana == null ? null : Number(p.dia_semana), dia = Number.isInteger(ds) && ds >= 0 && ds <= 6 ? ds : null;
  const pd = p.descuento === '' || p.descuento == null ? null : Math.round(Number(p.descuento)), desc = pd > 0 && pd < 100 ? pd : null;
  const v = [titulo, tipo, estado, p.desde, hasta, limpio(p.cuando, 80), dia, limpio(p.producto, 60).trim(), desc, limpio(p.idea, 1200), limpio(p.medir, 400), limpio(p.responsable, 80),
    limpio(p.brief, 6000), limpio(p.prompt_imagen ?? p.imagen, 3000), limpio(p.origen, 200), ahora, limpio(quien, 80)];
  if (previo) {
    await db.prepare('UPDATE programas SET titulo=?, tipo=?, estado=?, desde=?, hasta=?, cuando=?, dia_semana=?, producto=?, descuento=?, idea=?, medir=?, responsable=?, brief=?, prompt_imagen=?, origen=?, actualizada=?, por=? WHERE id=?').bind(...v, id).run();
    return { ok: true, id };
  }
  if (p.origen && await db.prepare('SELECT 1 AS x FROM programas WHERE origen=?').bind(limpio(p.origen, 200)).first()) return { error: 'Esa sugerencia ya está activa.' };
  const r = await db.prepare('INSERT INTO programas (titulo, tipo, estado, desde, hasta, cuando, dia_semana, producto, descuento, idea, medir, responsable, brief, prompt_imagen, origen, actualizada, por, creada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(...v, ahora).run();
  return { ok: true, id: Number(r.meta?.last_row_id) || (await db.prepare('SELECT MAX(id) AS id FROM programas').first()).id };
}

/** An active program from a suggestion: its dates around the calendar date (or the whole month), ready to edit. */
export function desdeSugerencia(s, hoy) {
  if (s.f) { const desde = sumar(s.f, -14) < hoy ? hoy : sumar(s.f, -14); return { titulo: s.t, tipo: 'promocion', desde, hasta: sumar(s.f, 1), cuando: s.f, idea: s.idea, medir: s.medir, origen: s.clave }; }
  const ult = new Date(Date.UTC(Number(s.mes.slice(0, 4)), Number(s.mes.slice(5)), 0)).toISOString().slice(0, 10), ini = `${s.mes}-01` < hoy ? hoy : `${s.mes}-01`;
  return { titulo: s.t, tipo: 'promocion', desde: ini, hasta: ult, cuando: '', idea: s.idea, medir: s.medir, origen: s.clave };
}

const CASA = `Bodega Dos Búhos: viñedo orgánico certificado a 2,000 m en San Miguel de Allende, Guanajuato. Restaurante de comida de temporada con productos de la huerta orgánica bajo los mezquites, visitas guiadas y catas, eventos y bodas. Clientes: turistas mexicanos y extranjeros, residentes de Estados Unidos y Canadá en San Miguel, grupos y empresas. Canales: Instagram y Facebook, correo a la lista (Klaviyo), WhatsApp de la bodega, OpenTable, hoteles y concierges, el sitio dosbuhos.com. Tono: cálido, sencillo, concreto; nada de frases de relleno ni superlativos vacíos.`;
const PIDE = {
  brief: (p) => `Escribe en español el brief de esta promoción para el equipo de marketing de Dos Búhos. Secciones con títulos cortos: Qué es (2 o 3 frases), Para quién, Cuándo y cupo, Cómo difundirlo (canales concretos con fechas relativas: cuántos días antes, qué publicar en cada uno), Texto para Instagram (máximo 60 palabras, sin hashtags de relleno; 3 hashtags al final), Texto para el correo (asunto y 3 o 4 frases), Qué medir. Sin inventar precios ni datos que no estén abajo: donde falte un dato, escribe [definir].`,
  imagen: (p) => `Write one prompt in English for an AI image generator (Midjourney or similar) to create the main image for this promotion. Photographic, natural light, the real setting of an organic vineyard and restaurant in the high desert of central Mexico (mesquite trees, stone and adobe, vines, mountains), editorial magazine look (Condé Nast Traveler, Food & Wine). Name the subject, composition, light, lens and mood. No text in the image, no logos, no recognizable people's faces in close-up. Then, on a new line starting with "Formatos:", list the crops to ask for (4:5 for Instagram feed, 9:16 for stories, 16:9 for email header). Reply with the prompt and that line only.`,
};
export async function escribir(env, id, que, ahora, fetcher = fetch) {
  if (!PIDE[que]) return { error: 'No sé qué escribir.' };
  const db = env.DB, p = await db.prepare('SELECT * FROM programas WHERE id=?').bind(Number(id) || 0).first();
  if (!p) return { error: 'No existe ese programa.' };
  const key = await secreto(env.ANTHROPIC_API_KEY); if (!key) return { error: 'Falta la clave de Claude.' };
  const datos = `${CASA}\n\nPrograma: ${p.titulo}\nTipo: ${p.tipo === 'continuo' ? 'continuo, cada semana' : 'promoción con fechas'}\nFechas: ${p.desde}${p.hasta ? ` a ${p.hasta}` : ' en adelante'}${p.cuando ? ` (${p.cuando})` : ''}\nQué es: ${p.idea || '[definir]'}\nCómo se mide: ${p.medir || '[definir]'}`;
  const r = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 1500, messages: [{ role: 'user', content: `${PIDE[que](p)}\n\n${datos}` }] }) });
  if (!r.ok) return { error: `Claude ${r.status}` };
  const j = await r.json(), texto = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('').trim();
  if (!texto) return { error: 'Claude no escribió nada. Intenta de nuevo.' };
  await db.prepare(`UPDATE programas SET ${que === 'brief' ? 'brief' : 'prompt_imagen'}=?, actualizada=? WHERE id=?`).bind(texto.slice(0, que === 'brief' ? 6000 : 3000), ahora, p.id).run();
  return { ok: true, texto };
}
