// The month's KPIs of who sells events (Eric, 21 Dec 2026: "an online KPI tracker for Luis so that he doesn't submit it
// manually"). The scoring is Anexo B of his contract (July 2026): six weighted KPIs, a wine bonus and a deduction for
// incidents. Pulso counts what it already knows (leads, first replies, proposals and closed deals in the CRM; quotes in
// Velada); the person logs only field visits and direct wine sales; the owner marks conduct and incidents and approves.
//   calcular(hechos)        pure: the facts of a month to points
//   mesDe(env, persona, m)  the month with its points and where each one comes from
//   api(env, ...)           the routes, for the person's own link and for the owner behind the Hub
import { fechaLocal, esFecha, finDeMes, sumarDias, diaSemana, lunesDe, diasEntre } from './fechas.js';

const HORA = 3_600_000, DIA = 24 * HORA;
/** Who has KPIs, and how their work shows up: the name that starts their CRM entries and Velada's "Prepara". */
export const PERSONAS = { luis: { nombre: 'Luis Quezada', firma: 'Luis Quezada', velada: /\bluis\b/i } };
/** The first month kept, and the first that counts: December 2026 is only a trial (Pulso held nothing before the 21st). */
export const DESDE = '2026-12', OFICIAL = '2027-01';
export const PESOS = { ventas: 55, cotizaciones: 13, visitas: 11, respuesta: 9, reporte: 8, conducta: 4 };
export const METAS = { ventas: 160_000, minimo: 80_000, piso: 40_000, tope: 140, prospectos: 10, cotizaciones: 8, visitas: 4, porSemana: 2, vino: 15_000 };
/** Commission by the month's total, same steps as Velada's `luisTramos` (cotizador/public/reglas.js). */
export const TRAMOS = [{ hasta: 80_000, pct: 0 }, { hasta: 150_000, pct: 3 }, { hasta: 250_000, pct: 4 }, { hasta: Infinity, pct: 5 }];
export const NIVELES = [[96, 'Sobresaliente'], [80, 'Progresando'], [64, 'En desarrollo'], [-Infinity, 'Por debajo del estándar']];
/** A visit is outreach: with someone who may buy, or with someone who can send clients. Coordinating an event already sold is
 *  not one, whoever it is with (Eric, 22 Dec 2026, about a wedding DJ). OTRO counts, marked for Eric. */
export const OTRO = 'Otro aliado';
const VISITAS = { aliado: ['Hotel o concierge', 'Wedding planner', 'Agencia o tour operador', 'Venue o hacienda', 'Renta de casas', 'Fotógrafo o video', 'Florista', 'Oficina de turismo', 'Feria o networking', OTRO], cliente: ['Empresa', 'Pareja', 'Familia', 'Club u organización'] };
export const CLASES = { visita: VISITAS, vino: ['Botellas', 'Club'], venta: ['Recorrido privado', 'Pedida de mano', 'Evento pequeño', 'Restaurante'] };
/** Counted for now, but flagged for Eric to decide (22 Dec 2026: "Allow it and we can revisit"). */
export const POR_REVISAR = 'Restaurante';
/** Why an event fell through. */
export const MOTIVOS = ['El cliente', 'Precio', 'Fecha', 'Clima', 'Falla nuestra'];

const uno = (x) => Math.round((x + Number.EPSILON) * 10) / 10, pct = (a, b) => (b ? Math.min(100, (a / b) * 100) : 100);
export const nivelDe = (t) => NIVELES.find(([min]) => t >= min)[1];
export function comisionDe(ventas) { const t = TRAMOS.find((x) => ventas <= x.hasta); return { pct: t.pct, monto: Math.round(ventas * t.pct) / 100 }; }

/** What the score counts: the month's new sales less what was cancelled from approved months, never below zero. The
 *  commission stays on the new sales: a cancelled event already pays none, and taking it off here would charge it twice. */
export const netoDe = (h) => Math.max(0, h.ventas - (h.canceladas || 0));
/** Points of a month. `reporte`: 100 turned in on time, 50 late, 0 not yet. */
export function calcular(h) {
  const neto = netoDe(h), k = {
    ventas: neto < METAS.piso ? 0 : Math.min(METAS.tope, Math.round((neto / METAS.ventas) * 100)),
    cotizaciones: Math.round((pct(h.prospectos, METAS.prospectos) + pct(h.cotizaciones, METAS.cotizaciones)) / 2),
    visitas: Math.round(pct(h.visitas, METAS.visitas)),
    respuesta: Math.round(pct(h.aTiempo, h.consultas)),
    reporte: Math.round((h.reporte + pct(h.movimientos, h.movimientosMeta)) / 2),
    conducta: h.conducta ? 100 : 0,
  };
  const puntos = Object.fromEntries(Object.keys(k).map((x) => [x, (k[x] * PESOS[x]) / 100]));
  const base = Object.values(puntos).reduce((a, b) => a + b, 0), bono = h.vino >= METAS.vino ? 5 : 0, resta = Math.min(20, (h.incidencias || 0) * 10);
  const total = uno(base + bono - resta);
  return { calif: k, puntos: Object.fromEntries(Object.entries(puntos).map(([x, v]) => [x, uno(v)])), bono, resta, total, nivel: nivelDe(total), comision: comisionDe(h.ventas) };
}

/** What would still add points this month, the biggest first. */
export function faltantes(h) {
  const hoy = calcular(h).total, neto = netoDe(h), con = (o) => uno(calcular({ ...h, ...o }).total - hoy), out = [];
  const meta = [METAS.piso, METAS.minimo, 120_000, METAS.ventas, (METAS.ventas * METAS.tope) / 100].find((x) => neto < x);
  if (meta) out.push({ que: 'ventas', falta: meta - h.ventas + (h.canceladas || 0), meta, puntos: con({ ventas: meta + (h.canceladas || 0) }) });
  if (h.vino < METAS.vino) out.push({ que: 'vino', falta: METAS.vino - h.vino, lleva: h.vino, puntos: con({ vino: METAS.vino }) });
  if (!h.reporte) out.push({ que: 'reporte', puntos: con({ reporte: 100 }) });
  if (h.visitas < METAS.visitas) out.push({ que: 'visita', lleva: h.visitas, puntos: con({ visitas: h.visitas + 1 }) });
  if (h.cotizaciones < METAS.cotizaciones) out.push({ que: 'cotizacion', lleva: h.cotizaciones, puntos: con({ cotizaciones: h.cotizaciones + 1 }) });
  return out.filter((x) => x.puntos > 0).sort((a, b) => b.puntos - a.puntos);
}

/** The last business day of a month (Monday to Friday): the day the report is due. */
export function ultimoHabil(mes) { let d = finDeMes(`${mes}-01`); while ([0, 6].includes(diaSemana(d))) d = sumarDias(d, -1); return d; }
/** The weeks of a month, each belonging to the month that holds its Thursday: four or five. */
export function semanasDe(mes) {
  const out = []; let l = lunesDe(`${mes}-01`);
  for (; l <= finDeMes(`${mes}-01`); l = sumarDias(l, 7)) if (sumarDias(l, 3).slice(0, 7) === mes) out.push(l);
  return out;
}
const msDe = (f) => Date.parse(`${f}T00:00:00-06:00`);
const plano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** The same client written in two places ("Oliverio Fernández · BNI", "Oliverio Fernandez"). */
export const mismoCliente = (a, b) => { const x = plano(a), y = plano(b); return Math.min(x.length, y.length) >= 6 && x.includes(' ') && y.includes(' ') && (` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `)); };

// words that say nothing about who the client is
const VACIAS = new Set('boda bodas evento eventos familia grupo hotel cena comida fiesta posada aniversario cumpleanos corporativo empresa recorrido visita pedida mano para desde pago anticipo mensualidad'.split(' '));
const claves = (s) => plano(s).split(' ').filter((w) => w.length >= 4 && !VACIAS.has(w));
/** How alike two clients are: 2 the same, 1 they share a name (ask), 0 nothing. */
export function parecido(a, b) { const x = plano(a); if (x && x === plano(b)) return 2; if (mismoCliente(a, b)) return 2; const k = new Set(claves(b)); return claves(a).some((w) => k.has(w)) ? 1 : 0; }

/** Every deal already closed, whatever month: the ones from before Pulso, Velada's confirmed quotes (anyone's: a sale of
 *  Melanie's is not his either), the CRM's won ones and the small sales he logged. `suyo`: he may pick it from the list. */
export async function tratosDe(env, persona) {
  const P = PERSONAS[persona], todo = async (db, sql, ...v) => (await db.prepare(sql).bind(...v).all()).results || [];
  const [cancelados, viejos, crm, regs, vel] = await Promise.all([
    todo(env.DB, 'SELECT ref FROM kpi_cancelaciones WHERE persona = ?', persona),
    todo(env.DB, 'SELECT id, cliente, detalle, fecha, monto FROM kpi_tratos WHERE persona = ?', persona),
    todo(env.DB, `SELECT c.id, c.nombre, c.pregunta, c.asignado, (SELECT max(en) FROM conv_historial WHERE conv = c.id AND estado = 'ganada') AS en FROM conversaciones c WHERE c.estado = 'ganada' AND c.unida_a = '' AND c.area = 'eventos'`),
    todo(env.DB, "SELECT id, quien, clase, fecha, monto FROM kpi_registros WHERE persona = ? AND tipo = 'venta' AND trato = ''", persona),
    todo(env.VELADA, "SELECT q.id, q.por, q.cliente, q.evento, (SELECT max(en) FROM quote_hitos WHERE quote_id = q.id AND estado = 'confirmada') AS en FROM quotes q WHERE q.estado = 'confirmada'"),
  ]);
  const fuera = new Set(cancelados.map((x) => x.ref));   // a client who cancelled may buy again
  return [
    ...viejos.map((x) => ({ ref: `tr:${x.id}`, cliente: x.cliente, detalle: x.detalle, fecha: x.fecha, monto: x.monto, suyo: true })),
    ...vel.map((x) => ({ ref: `ve:${x.id}`, cliente: x.cliente || x.evento || '', detalle: x.evento || '', fecha: x.en ? fechaLocal(Date.parse(`${x.en.replace(' ', 'T')}Z`)) : '', suyo: P.velada.test(x.por || '') })),
    ...crm.map((x) => ({ ref: `cr:${x.id}`, cliente: x.nombre || '', detalle: x.pregunta || '', fecha: x.en ? fechaLocal(x.en) : '', suyo: x.asignado === persona })),
    ...regs.map((x) => ({ ref: `rg:${x.id}`, cliente: x.quien, detalle: x.clase, fecha: x.fecha, monto: x.monto, suyo: true })),
  ].filter((x) => x.cliente && (/^(ve|cr):/.test(x.ref) || !fuera.has(x.ref))).sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
}

const deUtc = (t) => Date.parse(`${t.replace(' ', 'T')}Z`);
/** What each approved month counted: ref to { cliente, monto, mes }. */
async function contadasDe(env, persona) {
  const out = new Map(), cerrados = new Set();
  for (const x of (await env.DB.prepare("SELECT mes, foto FROM kpi_meses WHERE persona = ? AND aprobado IS NOT NULL AND foto <> '' ORDER BY mes").bind(persona).all()).results || []) {
    cerrados.add(x.mes); for (const v of JSON.parse(x.foto).detalle.ventas) if (!v.fuera) out.set(v.ref, { cliente: v.cliente, monto: v.monto, mes: x.mes });
  }
  return { contadas: out, cerrados };
}
/** The month a cancellation comes off: none if the sale's month was still open, else the month it happened (or this one). */
const mesQueResta = (ref, fecha, hoy, { contadas, cerrados }) => { const c = contadas.get(ref), m = fecha.slice(0, 7); return !c ? '' : m >= c.mes && m <= hoy.slice(0, 7) && !cerrados.has(m) ? m : hoy.slice(0, 7); };

/** The cancellations, kept in step with Velada and the CRM: a sale that stopped being confirmed or won gets its row (the
 *  reason is asked later), and one that came back before its month closed loses it. */
export async function cancelacionesDe(env, persona, ahora) {
  const P = PERSONAS[persona], hoy = fechaLocal(ahora), todo = async (db, sql, ...v) => (await db.prepare(sql).bind(...v).all()).results || [], leer = () => todo(env.DB, 'SELECT * FROM kpi_cancelaciones WHERE persona = ? ORDER BY fecha, id', persona);
  const [filas, libro, vel, crm] = await Promise.all([leer(), contadasDe(env, persona),
    todo(env.VELADA, `SELECT q.id, q.por, q.cliente, q.evento, q.estado, q.total, json_extract(q.data, '$._calc.baseComision') AS neto,
      (SELECT max(en) FROM quote_hitos WHERE quote_id = q.id AND estado = 'confirmada') AS si, (SELECT max(en) FROM quote_hitos WHERE quote_id = q.id) AS ultimo FROM quotes q WHERE EXISTS (SELECT 1 FROM quote_hitos WHERE quote_id = q.id AND estado = 'confirmada')`),
    todo(env.DB, `SELECT c.id, c.asignado, c.nombre, c.pregunta, c.estado, c.valor, c.valor_fijo, c.unida_a, max(CASE WHEN h.estado = 'ganada' THEN h.en END) AS si, max(CASE WHEN h.estado <> '' THEN h.en END) AS ultimo
      FROM conversaciones c JOIN conv_historial h ON h.conv = c.id WHERE c.area = 'eventos' GROUP BY c.id HAVING si IS NOT NULL`)]);
  const tratos = new Map([
    ...vel.map((q) => [`ve:${q.id}`, { suyo: P.velada.test(q.por || ''), vive: q.estado === 'confirmada', no: q.estado === 'cancelada', cliente: q.cliente || q.evento || 'Sin nombre', monto: Math.round(q.neto ?? q.total / 1.16), si: deUtc(q.si), ultimo: deUtc(q.ultimo) }]),
    // one merged into another conversation is not a cancellation
    ...crm.map((c) => [`cr:${c.id}`, { suyo: c.asignado === persona, vive: c.estado === 'ganada' || !!c.unida_a, no: c.estado === 'perdida', cliente: c.nombre || c.pregunta || 'Sin nombre', monto: c.valor_fijo && c.valor ? Math.round(c.valor / 1.16) : 0, si: c.si, ultimo: c.ultimo }]),
  ]);
  const tiene = new Set(filas.map((x) => x.ref)), cambios = [];
  for (const x of filas) if (tratos.get(x.ref)?.vive && !libro.cerrados.has(x.mes)) cambios.push(env.DB.prepare('DELETE FROM kpi_cancelaciones WHERE id = ?').bind(x.id));
  const nueva = (ref, cliente, monto, mesVenta, fecha) => cambios.push(env.DB.prepare('INSERT OR IGNORE INTO kpi_cancelaciones (persona, ref, cliente, monto, mes_venta, fecha, mes, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(persona, ref, cliente, monto, mesVenta, fecha, mesQueResta(ref, fecha, hoy, libro), ahora));
  // counted in an approved month and no longer standing, whatever it turned into (a deleted quote takes today's date)
  for (const [ref, c] of libro.contadas) { const t = tratos.get(ref); if (/^(ve|cr):/.test(ref) && !tiene.has(ref) && !t?.vive) nueva(ref, c.cliente, c.monto, c.mes, t ? fechaLocal(t.ultimo) : hoy); }
  const enVelada = (c) => [...tratos].some(([ref, t]) => ref.startsWith('ve:') && mismoCliente(t.cliente, c.cliente));   // the same deal in both apps is one cancellation
  // in a month still open: only a real cancellation, not a wrong tap put right within the hour
  for (const [ref, t] of tratos) if (t.suyo && t.no && !tiene.has(ref) && !libro.contadas.has(ref) && t.ultimo - t.si >= HORA && fechaLocal(t.si).slice(0, 7) >= DESDE && !(ref.startsWith('cr:') && enVelada(t))) nueva(ref, t.cliente, t.monto, fechaLocal(t.si).slice(0, 7), fechaLocal(t.ultimo));
  if (cambios.length) await env.DB.batch(cambios);
  return { filas: cambios.length ? await leer() : filas, tratos, ...libro };
}

/** Everything the month is made of, read from the CRM, Velada and what the person logged. */
async function hechosDe(env, persona, mes, ahora) {
  const P = PERSONAS[persona], a = msDe(`${mes}-01`), b = msDe(sumarDias(finDeMes(`${mes}-01`), 1)), todo = async (sql, ...v) => (await env.DB.prepare(sql).bind(...v).all()).results || [];
  const [can, convs, hist, regs, fila, ajustes, viejos] = await Promise.all([
    cancelacionesDe(env, persona, ahora),
    todo(`SELECT id, canal, fuente, nombre, pregunta, creada, ruta_en, estado, valor, valor_fijo FROM conversaciones
      WHERE asignado = ? AND unida_a = '' AND area = 'eventos' AND tipo NOT IN ('proveedor', 'servicio') AND estado <> 'descartado'`, persona),
    todo(`SELECT h.conv, h.estado, h.quien, h.en FROM conv_historial h JOIN conversaciones c ON c.id = h.conv WHERE c.asignado = ? ORDER BY h.en, h.id`, persona),
    todo('SELECT id, tipo, fecha, quien, clase, nota, monto, contacto, telefono, trato, aviso, siguiente, foto <> \'\' AS foto FROM kpi_registros WHERE persona = ? AND fecha BETWEEN ? AND ? ORDER BY fecha, id', persona, `${mes}-01`, finDeMes(`${mes}-01`)),
    env.DB.prepare('SELECT * FROM kpi_meses WHERE persona = ? AND mes = ?').bind(persona, mes).first(),
    todo('SELECT id, accion, ref, cliente, monto FROM kpi_ajustes WHERE persona = ? AND mes = ? ORDER BY id', persona, mes),
    todo('SELECT cliente, fecha FROM kpi_tratos WHERE persona = ?', persona),
  ]);
  // Velada's quotes this person prepared, with the day each one was sent and confirmed
  const cot = ((await env.VELADA.prepare(`SELECT q.id, q.por, q.cliente, q.evento, q.pax, q.total, q.estado, json_extract(q.data, '$._calc.baseComision') AS neto,
      (SELECT min(en) FROM quote_hitos WHERE quote_id = q.id AND estado IN ('enviada', 'confirmada')) AS enviada,
      (SELECT max(en) FROM quote_hitos WHERE quote_id = q.id AND estado = 'confirmada') AS confirmada FROM quotes q WHERE q.estado IN ('enviada', 'confirmada')`).all()).results || [])
    .filter((q) => P.velada.test(q.por || '')).map((q) => ({ ...q, enviada: q.enviada ? Date.parse(`${q.enviada.replace(' ', 'T')}Z`) : 0, confirmada: q.confirmada ? Date.parse(`${q.confirmada.replace(' ', 'T')}Z`) : 0 }));
  const en = (t) => t >= a && t < b, de = new Map(); for (const h of hist) { if (!de.has(h.conv)) de.set(h.conv, []); de.get(h.conv).push(h); }
  const primera = (c, estados) => (de.get(c.id) || []).find((h) => estados.includes(h.estado))?.en || 0, RESPONDE = ['contactado', 'propuesta', 'ganada', 'perdida', 'resuelto'];
  const nombre = (c) => c.nombre || c.pregunta || 'Sin nombre';

  // sales: contracts confirmed in Velada, and deals won in the CRM that are not that same client
  // what he explained in the Buzón and the owner accepted is no longer a doubt (src/buzon-eventos.js)
  const claras = new Set((await todo("SELECT ref FROM ev_preguntas WHERE persona = ? AND tipo IN ('venta', 'visita') AND decidida = 'si'", persona)).map((x) => x.ref));
  const quitadas = new Set(ajustes.filter((x) => x.accion === 'quitar').map((x) => x.ref)), ventas = [], sinMonto = [];
  for (const q of cot) if (q.estado === 'confirmada' && en(q.confirmada)) ventas.push({ ref: `ve:${q.id}`, cliente: q.cliente || q.evento, detalle: [q.evento, q.pax ? `${q.pax} personas` : ''].filter(Boolean).join(', '), monto: Math.round(q.neto ?? q.total / 1.16), fecha: fechaLocal(q.confirmada), de: 'Velada' });
  for (const c of convs) {
    if (c.estado !== 'ganada') continue;
    const g = (de.get(c.id) || []).filter((h) => h.estado === 'ganada').pop()?.en || 0;
    // won before its quote was cancelled, it is that same deal: it falls with it. Won after, the client came back
    if (!en(g) || [...can.tratos].some(([ref, t]) => ref.startsWith('ve:') && t.suyo && (t.vive || g <= t.ultimo) && mismoCliente(t.cliente, c.nombre))) continue;
    // a value nobody confirmed is Claude's estimate: it waits for the real amount instead of counting
    if (!c.valor_fijo || !c.valor) sinMonto.push({ cliente: nombre(c), fecha: fechaLocal(g) });
    else ventas.push({ ref: `cr:${c.id}`, cliente: nombre(c), detalle: c.pregunta || '', monto: Math.round(c.valor / 1.16), fecha: fechaLocal(g), de: 'CRM' });
  }
  for (const x of ajustes) if (x.accion === 'agregar') ventas.push({ ref: `aj:${x.id}`, cliente: x.cliente, detalle: 'Agregada en la revisión', monto: x.monto, fecha: '', de: 'Revisión' });
  // small sales he logs himself; the same client already counted from Velada or the CRM does not count twice
  // a deal from before Pulso that shows up now (put in Velada late, say) already counted when it closed
  for (const v of ventas) { const t = /^(ve|cr):/.test(v.ref) && viejos.find((x) => parecido(x.cliente, v.cliente) === 2); if (t) Object.assign(v, { repetida: 'antes', antes: t.fecha }); }
  const mayores = ventas.filter((v) => /^(ve|cr):/.test(v.ref));
  for (const r of regs) if (r.tipo === 'venta') {
    const ya = !r.trato && mayores.find((v) => mismoCliente(v.cliente, r.quien)); if (claras.has(`rg:${r.id}`)) r.aviso = '';
    ventas.push({ ref: `rg:${r.id}`, id: r.id, cliente: r.quien, detalle: [r.clase, r.nota].filter(Boolean).join(': '), monto: r.monto, fecha: r.fecha, de: 'Registrada', aviso: r.aviso, revisar: r.clase === POR_REVISAR || !!r.aviso, repetida: ya ? ya.de : '' });
  }
  // cancelled while its month was open: it leaves the month, and shows with the cancellations. Cancelled after the month
  // was approved: it stays there if that month is ever reopened, because it already comes off in another one
  const caidas = new Map(can.filas.map((x) => [x.ref, x]));
  for (let i = ventas.length; i--;) { const c = caidas.get(ventas[i].ref); if (c && !c.mes && c.mes_venta === mes) ventas.splice(i, 1); }
  for (const c of can.filas) if (c.mes && c.mes_venta === mes && !ventas.some((v) => v.ref === c.ref)) ventas.push({ ref: c.ref, cliente: c.cliente, detalle: 'Se canceló después', monto: c.monto, fecha: '', de: '' });
  // only a shared name with an old deal ("Yanira Robles", "Yanira y Omar"): it counts, and Eric looks at it
  for (const v of ventas) if (/^(ve|cr):/.test(v.ref) && !v.repetida && !claras.has(v.ref)) { const t = viejos.find((x) => parecido(x.cliente, v.cliente) === 1); if (t) Object.assign(v, { revisar: true, aviso: `Se parece a ${t.cliente}, de ${mesDicho(t.fecha)}` }); }
  // already counted in another approved month, under this ref or as the same client's deal in the other app
  for (const v of ventas) {
    if (!/^(ve|cr):/.test(v.ref) || v.repetida) continue;
    const y = [...can.contadas].find(([ref, c]) => c.mes !== mes && !caidas.has(ref) && (ref === v.ref || (/^(ve|cr):/.test(ref) && ref.slice(0, 2) !== v.ref.slice(0, 2) && mismoCliente(c.cliente, v.cliente))));
    if (y) Object.assign(v, { repetida: 'antes', antes: `${y[1].mes}-01` });
  }
  for (const v of ventas) v.fuera = quitadas.has(v.ref) || !!v.repetida;
  const cancelaciones = can.filas.filter((x) => x.mes === mes || (!x.mes && [x.mes_venta, x.fecha.slice(0, 7)].includes(mes)))
    .map((x) => ({ id: x.id, ref: x.ref, cliente: x.cliente, monto: x.monto, mesVenta: x.mes_venta, fecha: x.fecha, motivo: x.motivo, nota: x.nota, perdonada: !!x.perdonada, resta: x.mes === mes && !x.perdonada, contaba: x.mes === mes, mano: !/^(ve|cr):/.test(x.ref) }));

  // prospects first contacted this month; proposals sent, once per client
  const prospectos = convs.map((c) => ({ c, t: primera(c, RESPONDE) })).filter((x) => en(x.t)).map((x) => ({ cliente: nombre(x.c), fecha: fechaLocal(x.t) }));
  const vista = new Set(), otra = (q) => { const k = `${plano(q.cliente)}|${plano(q.evento)}`; return !vista.has(k) && vista.add(k); };   // versions of one proposal are one
  const cotizaciones = cot.filter((q) => en(q.enviada) && (!plano(q.cliente) || otra(q))).map((q) => ({ cliente: q.cliente || q.evento || 'Sin nombre', fecha: fechaLocal(q.enviada), de: 'Velada' }));
  for (const c of convs) { const t = primera(c, ['propuesta']); if (en(t) && !cot.some((q) => q.enviada && mismoCliente(q.cliente, c.nombre))) cotizaciones.push({ cliente: nombre(c), fecha: fechaLocal(t), de: 'CRM' }); }

  // first reply: from when the lead reached this person; one still inside its 24 hours is not judged yet
  const respuestas = [];
  for (const c of convs) {
    if (c.canal === 'manual' || !en(c.creada)) continue;
    const r = primera(c, RESPONDE), ini = c.ruta_en && c.ruta_en > c.creada && (!r || c.ruta_en <= r) ? c.ruta_en : c.creada;
    const horas = Math.max(0, ((r || ahora) - ini) / HORA); if (!r && horas < 24) continue;
    respuestas.push({ cliente: nombre(c), horas: Math.round(horas), aTiempo: !!r && horas <= 24, sin: !r });
  }
  // the CRM kept up to date: days with something written by the person, up to two a week
  const semanas = semanasDe(mes), dias = new Set([...hist.filter((h) => String(h.quien).startsWith(P.firma)).map((h) => fechaLocal(h.en)), ...regs.map((r) => r.fecha)]);
  const porSemana = semanas.map((l) => ({ lunes: l, dias: Math.min(METAS.porSemana, [...dias].filter((d) => lunesDe(d) === l).length) }));

  const visitas = regs.filter((r) => r.tipo === 'visita').map((r) => ({ ...r, aviso: claras.has(`rg:${r.id}`) ? '' : r.aviso, ref: `rg:${r.id}`, fuera: quitadas.has(`rg:${r.id}`), revisar: !!r.aviso && !claras.has(`rg:${r.id}`) })), vinos = regs.filter((r) => r.tipo === 'vino'), limite = ultimoHabil(mes);
  const hechos = {
    ventas: ventas.reduce((s, v) => s + (v.fuera ? 0 : v.monto), 0), canceladas: cancelaciones.reduce((s, x) => s + (x.resta ? x.monto : 0), 0), porRevisar: ventas.reduce((s, v) => s + (v.revisar && !v.fuera ? v.monto : 0), 0), prospectos: prospectos.length, cotizaciones: cotizaciones.length, visitas: visitas.filter((v) => !v.fuera).length, visitasRevisar: visitas.filter((v) => v.revisar && !v.fuera).length,
    aTiempo: respuestas.filter((r) => r.aTiempo).length, consultas: respuestas.length, movimientos: porSemana.reduce((s, x) => s + x.dias, 0), movimientosMeta: semanas.length * METAS.porSemana,
    reporte: !fila?.entregado ? 0 : fechaLocal(fila.entregado) <= limite ? 100 : 50, vino: vinos.reduce((s, r) => s + r.monto, 0),
    conducta: fila ? !!fila.conducta : true, incidencias: fila?.incidencias || 0,
  };
  return { hechos, detalle: { ventas, cancelaciones, sinMonto, prospectos, cotizaciones, respuestas, porSemana, visitas, vinos }, fila, limite };
}

export const mesValido = (m, hoy) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m || '') && m >= DESDE && m <= hoy.slice(0, 7);

/** A month as the screens show it. An approved month is the one that was approved, not what the data says today. */
export async function mesDe(env, persona, mes, ahora, dueno = false) {
  const hoy = fechaLocal(ahora), fin = finDeMes(`${mes}-01`);
  const cerrado = await env.DB.prepare("SELECT * FROM kpi_meses WHERE persona = ? AND mes = ? AND aprobado IS NOT NULL AND foto <> ''").bind(persona, mes).first();
  let cuerpo;
  if (cerrado) cuerpo = JSON.parse(cerrado.foto);
  else { const { hechos, detalle, limite } = await hechosDe(env, persona, mes, ahora); cuerpo = { hechos, detalle, limite, ...calcular(hechos), faltan: faltantes(hechos) }; }
  const fila = cerrado || (await env.DB.prepare('SELECT * FROM kpi_meses WHERE persona = ? AND mes = ?').bind(persona, mes).first());
  const historia = ((await env.DB.prepare("SELECT mes, foto FROM kpi_meses WHERE persona = ? AND aprobado IS NOT NULL AND foto <> '' AND mes <= ? ORDER BY mes DESC LIMIT 6").bind(persona, mes).all()).results || []).map((x) => ({ mes: x.mes, total: JSON.parse(x.foto).total })).reverse();
  const abre = sumarDias(cuerpo.limite, -5);
  return { persona, nombre: PERSONAS[persona].nombre, mes, hoy, enCurso: hoy <= fin, quedan: Math.max(0, diasEntre(hoy, fin)), prueba: mes < OFICIAL, pesos: PESOS, metas: METAS, clases: CLASES, motivos: MOTIVOS, tramos: TRAMOS.map((t) => ({ hasta: Number.isFinite(t.hasta) ? t.hasta : null, pct: t.pct })), ...cuerpo,
    entregado: fila?.entregado ? fechaLocal(fila.entregado) : null, puedeEntregar: !fila?.entregado && hoy >= abre, abre,
    aprobado: fila?.aprobado ? fechaLocal(fila.aprobado) : null, nota: fila?.aprobado ? fila.nota : '', historial: !!(await env.DB.prepare('SELECT max(visible) AS v, count(*) AS n FROM kpi_historial WHERE persona = ?').bind(persona).first().then((x) => (dueno ? x.n : x.v))), obstaculos: fila?.obstaculos || '', plan: fila?.plan || '', historia,
    anterior: mes > DESDE ? sumarDias(`${mes}-01`, -1).slice(0, 7) : null, siguiente: mes < hoy.slice(0, 7) ? sumarDias(fin, 1).slice(0, 7) : null };
}

/** The months before Pulso: what was reported, what were new sales, and the asterisks. Never scored. */
export async function historialDe(env, persona, dueno) {
  const [meses, lineas] = (await Promise.all(['SELECT mes, reportado, notas, mejorar, visible FROM kpi_historial WHERE persona = ? ORDER BY mes', "SELECT id, mes, cliente, detalle, monto, cuenta, nota FROM kpi_historial_lineas WHERE persona = ? ORDER BY mes, CASE cuenta WHEN 'si' THEN 0 WHEN 'duda' THEN 1 ELSE 2 END, monto DESC"]
    .map((q) => env.DB.prepare(q).bind(persona).all()))).map((r) => r.results || []);
  const visible = meses.some((x) => x.visible); if (!meses.length || (!dueno && !visible)) return null;
  const suma = (m, c) => lineas.filter((x) => x.mes === m && x.cuenta === c).reduce((t, x) => t + x.monto, 0), general = meses.find((x) => !x.mes);
  return { nombre: PERSONAS[persona].nombre, dueno, visible, minimo: METAS.minimo, notas: JSON.parse(general?.notas || '[]'), mejorar: JSON.parse(general?.mejorar || '[]'), retomar: lineas.filter((x) => !x.mes),
    meses: meses.filter((x) => x.mes).map((x) => ({ mes: x.mes, reportado: x.reportado, nuevas: suma(x.mes, 'si'), dudas: suma(x.mes, 'duda'), notas: JSON.parse(x.notas), lineas: lineas.filter((l) => l.mes === x.mes) })) };
}

const NOMBRES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], mesDicho = (f) => `${NOMBRES[Number(f.slice(5, 7)) - 1]} de ${f.slice(0, 4)}`;
const estaCerrado = async (env, persona, mes) => !!(await env.DB.prepare('SELECT 1 FROM kpi_meses WHERE persona = ? AND mes = ? AND aprobado IS NOT NULL').bind(persona, mes).first());
const txt = (s, n) => String(s ?? '').trim().slice(0, n), entero = (x) => { const n = Math.round(Number(String(x ?? '').replace(/[$,\s]/g, ''))); return Number.isFinite(n) ? n : 0; };
/** Who approves: the owner only (KPI_APROBAR). */
export const puedeAprobarKpis = (env, yo) => String(env.KPI_APROBAR || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).includes(String(yo?.email || '').toLowerCase());

/** The routes under /api/kpis. `quien`: { persona } from their own signed link, or { dueno, nombre } behind the Hub.
 *  Answers { status?, cuerpo }. */
export async function api(env, { metodo, ruta, url, cuerpo: b = {}, quien, ahora }) {
  const mal = (error, status = 400) => ({ status, cuerpo: { error } }), hoy = fechaLocal(ahora), dueno = !!quien.dueno;
  const persona = quien.persona || 'luis'; if (!(persona in PERSONAS) || (!dueno && !quien.persona)) return mal('No existe', 404);
  const conYo = async (m) => ({ cuerpo: { ...(await mesDe(env, persona, m, ahora, dueno)), dueno, mira: !!quien.mira } });

  if (metodo === 'GET' && ruta === '/kpis') { const m = url.searchParams.get('m') || hoy.slice(0, 7); return mesValido(m, hoy) ? conYo(m) : mal('Mes inválido'); }
  if (metodo === 'GET' && ruta === '/kpis/foto') {
    const f = await env.DB.prepare('SELECT foto FROM kpi_registros WHERE id = ? AND persona = ?').bind(Number(url.searchParams.get('id')) || 0, persona).first();
    return f?.foto ? { cuerpo: { foto: f.foto } } : mal('Sin foto', 404);
  }
  if (metodo === 'GET' && ruta === '/kpis/historial') { const h = await historialDe(env, persona, dueno); return h ? { cuerpo: h } : mal('Todavía no hay historial.', 404); }
  if (metodo === 'GET' && ruta === '/kpis/tratos') return { cuerpo: { tratos: (await tratosDe(env, persona)).filter((x) => x.suyo).map(({ ref, cliente, detalle, fecha }) => ({ ref, cliente, detalle: detalle.slice(0, 80), fecha, donde: /^ve:/.test(ref) ? 'Velada' : /^cr:/.test(ref) ? 'CRM' : '' })) } };
  if (metodo === 'GET' && ruta === '/kpis/pendientes') {   // months turned in and waiting for the owner
    if (!dueno) return mal('No existe', 404);
    return { cuerpo: { meses: ((await env.DB.prepare('SELECT persona, mes FROM kpi_meses WHERE entregado IS NOT NULL AND aprobado IS NULL AND mes >= ? ORDER BY mes').bind(OFICIAL).all()).results || []) } };
  }
  if (metodo !== 'POST') return mal('No existe', 404);
  if (quien.mira) return mal('Aquí solo puedes ver: Luis registra y Eric aprueba.', 403);

  if (ruta === '/kpis/historial/linea' || ruta === '/kpis/historial/mostrar') {
    if (!dueno) return mal('Eso lo decide Eric.', 403);
    if (ruta.endsWith('mostrar')) await env.DB.prepare('UPDATE kpi_historial SET visible = ? WHERE persona = ?').bind(b.si === true ? 1 : 0, persona).run();
    else { if (!['si', 'no'].includes(b.cuenta)) return mal('Elige si cuenta o no.'); await env.DB.prepare("UPDATE kpi_historial_lineas SET cuenta = ? WHERE id = ? AND persona = ? AND mes <> ''").bind(b.cuenta, Number(b.id) || 0, persona).run(); }
    return { cuerpo: await historialDe(env, persona, true) };
  }
  if (ruta === '/kpis/registro') {
    const tipo = ['vino', 'venta'].includes(b.tipo) ? b.tipo : 'visita', dinero = tipo !== 'visita', contacto = txt(b.contacto, 120), trato = tipo === 'venta' ? txt(b.trato, 200) : '', fecha = String(b.fecha || ''), m = fecha.slice(0, 7), a0 = txt(b.quien, 120), nota = txt(b.nota, 600), siguiente = tipo === 'visita' ? txt(b.siguiente, 300) : '', monto = entero(b.monto), foto = String(b.foto || '');
    if (tipo === 'visita' && b.para === 'evento') return mal('Coordinar un evento ya vendido no es visita de campo: es parte de atender esa venta.');
    if (tipo === 'visita' && !(b.para in VISITAS)) return mal('Elige para qué fue la visita.');
    const tratos = tipo === 'vino' ? [] : await tratosDe(env, persona), elegido = trato ? tratos.find((x) => x.ref === trato && x.suyo) : null, a = elegido ? elegido.cliente : a0; let aviso = '';
    if (trato && !elegido) return mal('Ese evento ya no está en la lista. Vuelve a abrirla.');
    if (!a) return mal(tipo === 'visita' ? 'Escribe a quién visitaste.' : 'Escribe a quién le vendiste.');
    if (!esFecha(fecha) || fecha > hoy) return mal('Elige un día que ya pasó o el de hoy.');
    if (!mesValido(m, hoy) || (await estaCerrado(env, persona, m))) return mal('Ese mes ya está cerrado. Avísale a Eric si falta algo.');
    if (dinero && (monto <= 0 || monto > 5_000_000)) return mal('Escribe el monto de la venta, sin IVA.');
    if (tipo === 'visita' && contacto.length < 2) return mal('Escribe con quién hablaste.');
    if (tipo === 'visita' && nota.length < 5) return mal('Escribe en pocas palabras qué salió de la visita.');
    if (tipo === 'visita' && siguiente.length < 5) return mal('Escribe cuál es el siguiente paso.');
    const clases = tipo === 'visita' ? VISITAS[b.para] : CLASES[tipo]; if (tipo === 'visita' && !clases.includes(b.clase)) return mal(b.para === 'aliado' ? 'Elige qué tipo de aliado es.' : 'Elige qué tipo de cliente es.');
    if (foto && (foto.length > 700_000 || !/^[A-Za-z0-9+/=]+$/.test(foto))) return mal('La foto es muy grande. Prueba con otra.');
    if (elegido) {   // a payment is never a sale; only something new the client added is, and Eric looks at it
      if (b.que !== 'extra') return mal(`Los pagos no se registran: ${a} ya contó${elegido.fecha ? ` en ${mesDicho(elegido.fecha)}` : ''}.`);
      if (nota.length < 5) return mal('Escribe qué agregó el cliente.');
      aviso = 'Servicio adicional de un evento ya vendido';
    }
    // the same tap twice on a slow connection is one visit
    const ya = await env.DB.prepare('SELECT id FROM kpi_registros WHERE persona = ? AND tipo = ? AND fecha = ? AND quien = ? AND monto = ? AND creado > ?').bind(persona, tipo, fecha, a, dinero ? monto : 0, ahora - 120_000).first();
    if (!ya && tipo === 'venta' && !elegido) {   // one deal, one sale: the same client is refused, a shared name has to be confirmed
      const igual = tratos.find((x) => parecido(x.cliente, a) === 2), cerca = tratos.filter((x) => parecido(x.cliente, a) === 1).slice(0, 4), di = (x) => ({ cliente: x.cliente, fecha: x.fecha });
      if (igual) return { status: 409, cuerpo: { error: `${igual.cliente} ya está registrado${igual.fecha ? ` y contó en ${mesDicho(igual.fecha)}` : ''}. Si es un pago, no se registra. Si agregó algo nuevo, elige “Evento que ya tengo”.`, igual: di(igual) } };
      if (cerca.length && b.otro !== true) return { status: 409, cuerpo: { error: `Se parece a ${cerca.map((x) => `${x.cliente}${x.fecha ? ` (${mesDicho(x.fecha)})` : ''}`).join(', ')}. ¿Es otro cliente?`, cerca: cerca.map(di) } };
      const volvio = (await cancelacionesDe(env, persona, ahora)).filas.find((x) => parecido(x.cliente, a) === 2);   // so a deposit that was kept does not come in as a sale
      if (volvio) aviso = `Este cliente canceló un evento de ${mesDicho(volvio.mes_venta)}`;
      else if (cerca.length) aviso = `Se parece a ${cerca[0].cliente}`.slice(0, 160);
    }
    if (!ya && tipo === 'visita') {   // what Eric should look at; it counts until he says it does not
      const evento = tratos.find((x) => parecido(x.cliente, a) === 2 || parecido(x.cliente, contacto) === 2);
      const otra = ((await env.DB.prepare("SELECT quien, fecha FROM kpi_registros WHERE persona = ? AND tipo = 'visita' AND substr(fecha, 1, 7) = ?").bind(persona, m).all()).results || []).find((x) => parecido(x.quien, a) === 2);
      if (evento) aviso = `Es cliente de un evento ya vendido: ${evento.cliente}`.slice(0, 160); else if (otra) aviso = 'Segunda visita al mismo lugar este mes'; else if (b.clase === OTRO) aviso = 'No está en la lista de aliados';
    }
    if (!ya) await env.DB.prepare('INSERT INTO kpi_registros (persona, tipo, fecha, quien, clase, nota, monto, foto, creado, contacto, telefono, trato, aviso, siguiente) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(persona, tipo, fecha, a, elegido ? 'Servicio adicional' : clases.includes(b.clase) ? b.clase : clases[0], nota, dinero ? monto : 0, foto, ahora, dinero ? '' : contacto, dinero ? '' : txt(b.telefono, 120), elegido ? trato : '', aviso, siguiente).run();
    return conYo(m);
  }
  if (ruta === '/kpis/registro/quitar') {
    const r = await env.DB.prepare('SELECT fecha FROM kpi_registros WHERE id = ? AND persona = ?').bind(Number(b.id) || 0, persona).first();
    if (!r) return mal('Ya no está.', 404);
    if (await estaCerrado(env, persona, r.fecha.slice(0, 7))) return mal('Ese mes ya está cerrado.');
    await env.DB.batch([env.DB.prepare('DELETE FROM kpi_registros WHERE id = ? AND persona = ?').bind(Number(b.id), persona), env.DB.prepare('DELETE FROM kpi_cancelaciones WHERE persona = ? AND ref = ?').bind(persona, `rg:${Number(b.id)}`)]);
    return conYo(r.fecha.slice(0, 7));
  }

  const m = String(b.m || ''); if (!mesValido(m, hoy)) return mal('Mes inválido');
  if (ruta === '/kpis/cancelar') {   // a sale that fell through, or the reason of one Pulso already noticed
    const ref = txt(b.ref, 200), motivo = txt(b.motivo, 40), nota = txt(b.nota, 600), can = await cancelacionesDe(env, persona, ahora), ya = can.filas.find((x) => x.ref === ref), firma = dueno ? quien.nombre || 'Eric' : PERSONAS[persona].nombre;
    if (!MOTIVOS.includes(motivo)) return mal('Elige por qué se canceló.');
    if (ya) {
      if (can.cerrados.has(ya.mes || ya.mes_venta)) return mal('Ese mes ya está aprobado.');
      await env.DB.prepare('UPDATE kpi_cancelaciones SET motivo = ?, nota = ?, quien = ? WHERE id = ?').bind(motivo, nota, firma, ya.id).run();
      return conYo(m);
    }
    const t = (await tratosDe(env, persona)).find((x) => x.ref === ref && x.suyo), c = can.contadas.get(ref); if (!t && !c) return mal('Ese evento ya no está en la lista. Vuelve a abrirla.');
    // the event itself lives there: it has to stop there first, or the team goes on preparing it
    if (/^ve:/.test(ref)) return mal('Primero cámbialo a Cancelada en Velada, para que nadie lo prepare. Luego aquí eliges el motivo.');
    if (/^cr:/.test(ref)) return mal('Primero márcalo Perdida en el CRM. Luego aquí eliges el motivo.');
    const fecha = String(b.fecha || ''), mesVenta = c?.mes || t.fecha.slice(0, 7);
    if (!esFecha(fecha) || fecha > hoy) return mal('Elige un día que ya pasó o el de hoy.');
    if (fecha < (t?.fecha || `${mesVenta}-01`)) return mal('La cancelación no puede ser antes de la venta.');
    await env.DB.prepare('INSERT OR IGNORE INTO kpi_cancelaciones (persona, ref, cliente, monto, mes_venta, fecha, mes, motivo, nota, quien, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(persona, ref, c?.cliente || t.cliente, c?.monto ?? (t.monto || 0), mesVenta, fecha, mesQueResta(ref, fecha, hoy, can), motivo, nota, firma, ahora).run();
    return conYo(m);
  }
  if (ruta === '/kpis/cancelar/quitar' || ruta === '/kpis/cancelar/perdonar') {
    const x = await env.DB.prepare('SELECT id, ref, mes, mes_venta FROM kpi_cancelaciones WHERE id = ? AND persona = ?').bind(Number(b.id) || 0, persona).first(); if (!x) return mal('Ya no está.', 404);
    if (ruta.endsWith('perdonar') && !dueno) return mal('Eso lo decide Eric.', 403);
    if (await estaCerrado(env, persona, x.mes || x.mes_venta)) return mal('Ese mes ya está aprobado.');
    if (ruta.endsWith('perdonar')) await env.DB.prepare('UPDATE kpi_cancelaciones SET perdonada = ? WHERE id = ?').bind(b.si === true ? 1 : 0, x.id).run();
    else if (/^(ve|cr):/.test(x.ref)) return mal(`Si el evento sigue en pie, márcalo ${x.ref.startsWith('ve') ? 'Confirmada en Velada' : 'Ganada en el CRM'}.`);
    else await env.DB.prepare('DELETE FROM kpi_cancelaciones WHERE id = ?').bind(x.id).run();
    return conYo(m);
  }
  const cerrado = await estaCerrado(env, persona, m);
  if (ruta === '/kpis/entregar') {
    if (dueno) return mal('El reporte lo entrega quien lo hizo.', 403);
    if (cerrado) return mal('Ese mes ya está aprobado.');
    if (hoy < sumarDias(ultimoHabil(m), -5)) return mal('Todavía no: el reporte se entrega en los últimos días del mes.');
    const sin = (await hechosDe(env, persona, m, ahora)).detalle.cancelaciones.filter((x) => !x.motivo);
    if (sin.length) return mal(`Falta decir por qué se canceló ${sin.map((x) => x.cliente).join(', ')}. Está en Ventas.`);
    await env.DB.prepare('INSERT INTO kpi_meses (persona, mes, entregado, obstaculos, plan) VALUES (?, ?, ?, ?, ?) ON CONFLICT(persona, mes) DO UPDATE SET entregado = COALESCE(kpi_meses.entregado, excluded.entregado), obstaculos = excluded.obstaculos, plan = excluded.plan').bind(persona, m, ahora, txt(b.obstaculos, 1000), txt(b.plan, 1000)).run();
    return conYo(m);
  }
  if (!dueno) return mal('Eso lo decide Eric.', 403);
  if (ruta === '/kpis/reabrir') { await env.DB.prepare("UPDATE kpi_meses SET aprobado = NULL, aprobado_por = '', foto = '' WHERE persona = ? AND mes = ?").bind(persona, m).run(); return conYo(m); }
  if (cerrado) return mal('El mes está aprobado. Reábrelo para cambiarlo.');
  if (ruta === '/kpis/venta') {
    const cliente = txt(b.cliente, 120), monto = entero(b.monto); if (!cliente || monto <= 0 || monto > 50_000_000) return mal('Escribe el cliente y el monto sin IVA.');
    await env.DB.prepare("INSERT INTO kpi_ajustes (persona, mes, accion, cliente, monto, por, creado) VALUES (?, ?, 'agregar', ?, ?, ?, ?)").bind(persona, m, cliente, monto, quien.nombre || '', ahora).run();
    return conYo(m);
  }
  if (ruta === '/kpis/venta/cuenta') {   // a sale counts or not; one added in the review is simply taken out
    const ref = txt(b.ref, 200);
    if (ref.startsWith('aj:')) await env.DB.prepare("DELETE FROM kpi_ajustes WHERE id = ? AND persona = ? AND mes = ? AND accion = 'agregar'").bind(Number(ref.slice(3)) || 0, persona, m).run();
    else { await env.DB.prepare("DELETE FROM kpi_ajustes WHERE persona = ? AND mes = ? AND accion = 'quitar' AND ref = ?").bind(persona, m, ref).run();
      if (b.si === false && /^(ve|cr|rg):/.test(ref)) await env.DB.prepare("INSERT INTO kpi_ajustes (persona, mes, accion, ref, por, creado) VALUES (?, ?, 'quitar', ?, ?, ?)").bind(persona, m, ref, quien.nombre || '', ahora).run(); }
    return conYo(m);
  }
  if (ruta === '/kpis/aprobar') {
    if (m < OFICIAL) return mal('Este mes es de prueba: no se aprueba.');
    if (hoy <= finDeMes(`${m}-01`)) return mal('El mes sigue en curso. Se aprueba cuando termina.');
    const conducta = b.conducta !== false, incidencias = Math.max(0, Math.min(2, entero(b.incidencias)));
    const { hechos, detalle, limite } = await hechosDe(env, persona, m, ahora), h = { ...hechos, conducta, incidencias };
    const foto = JSON.stringify({ hechos: h, detalle, limite, ...calcular(h), faltan: [] });
    await env.DB.prepare(`INSERT INTO kpi_meses (persona, mes, conducta, incidencias, nota, aprobado, aprobado_por, foto) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(persona, mes) DO UPDATE SET conducta = excluded.conducta, incidencias = excluded.incidencias, nota = excluded.nota, aprobado = excluded.aprobado, aprobado_por = excluded.aprobado_por, foto = excluded.foto`)
      .bind(persona, m, conducta ? 1 : 0, incidencias, txt(b.nota, 1000), ahora, quien.nombre || '', foto).run();
    return conYo(m);
  }
  return mal('No existe', 404);
}
