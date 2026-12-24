// The events app behind apps.dosbuhos.com/eventos/: Inicio, Buzón, Tareas and the Monday review (Eric, 22 Dec 2026:
// "Let's build that Spark functionality in here. I think they could be a very similar app").
//   ponerAlDia(env, persona, ahora)  Pulso writes the questions its data leaves open, and drops the ones that solved themselves
//   estadoDe(env, yo, ahora)         everything the screens draw
//   api(env, ...)                    the routes under /api/ev
// An answer about a lead goes straight to its card in the CRM. One that would move sales, points or the months before
// Pulso waits for the owner (`decide`).
import { fechaLocal, esFecha, sumarDias, diaSemana, lunesDe, diasEntre } from './fechas.js';
import { PERSONAS, DESDE, MOTIVOS, METAS, mesDe, mesValido, api as apiKpis } from './kpis.js';
import { marcarEstado, notaValida, SIN_MOVIMIENTO_MS, SIN_RESPUESTA_MS } from './conversaciones.js';
import { fijarValor } from './valor.js';

const DIA = 86_400_000;
/** How many questions about leads are open at once: the biggest deals first, and more come in as he answers. */
export const TOPE_PROSPECTOS = 5;
/** The days start running in January, when his months begin to count: nothing asked over Christmas is late. */
export const ARRANQUE = '2027-01-04';
const N = 'nota', despues = (t) => ({ k: 'despues', t, fecha: 'Cuándo', nota: 'Qué falta', opcional: true });
/** What can be answered to each kind. `nota`, `monto`, `fecha`, `contacto`: what the option asks for, with its label. */
const TIPOS = {
  sin: { ops: [{ k: 'contactado', t: 'Ya le escribí', [N]: 'Qué le dijiste' }, { k: 'noubico', t: 'No sé quién es', [N]: 'Algo que ayude a encontrarlo', opcional: true }, { k: 'perdida', t: 'No se pudo contactar', [N]: 'Qué pasó' }] },
  frio: { ops: [{ k: 'seguimos', t: 'Sigue en pie', [N]: 'Qué pasó y qué sigue' }, { k: 'propuesta', t: 'Ya le mandé propuesta', [N]: 'Qué le mandaste' }, despues('Retomar después'), { k: 'perdida', t: 'Se perdió', [N]: 'Por qué' }] },
  contacto: { ops: [{ k: 'contacto', t: 'Sí lo tengo', contacto: 'Teléfono o correo' }, { k: 'no', t: 'No lo tengo', [N]: 'Cómo lo vas a conseguir', opcional: true }] },
  monto: { decide: true, ops: [{ k: 'monto', t: 'Ya lo sé', monto: 'Valor del contrato, con IVA' }, { k: 'perdida', t: 'No se cerró', [N]: 'Qué pasó' }] },
  motivo: { ops: MOTIVOS.map((t) => ({ k: t, t, [N]: 'Qué pasó', opcional: true })) },
  venta: { decide: true, ops: [{ k: 'nuevo', t: 'Es un evento nuevo', [N]: 'Cómo lo distingues del otro' }, { k: 'mismo', t: 'Es el mismo evento', [N]: 'Algo que Eric deba saber', opcional: true }] },
  visita: { decide: true, final: true, ops: [{ k: 'explica', t: 'Explicar', [N]: 'Para qué fue' }] },
  sigue: { ops: [{ k: 'hecho', t: 'Ya quedó', [N]: 'Qué salió' }, despues('Todavía no')] },
  hist: { decide: true, ops: [{ k: 'si', t: 'Fue una venta nueva', [N]: 'Qué se vendió y cuándo' }, { k: 'no', t: 'Fue pago de algo ya vendido', [N]: 'De qué evento' }, { k: 'nose', t: 'No lo sé', [N]: 'Dónde se puede ver' }] },
  libre: { ops: [{ k: 'texto', t: 'Responder', [N]: 'Tu respuesta' }] },
};
const txt = (s, n) => String(s ?? '').trim().slice(0, n), pesos = (n) => `$${Math.round(n || 0).toLocaleString('en-US')}`;
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const diaTxt = (f) => `${Number(f.slice(8))} de ${MES[Number(f.slice(5, 7)) - 1]}`;
const todos = async (env, sql, ...v) => (await env.DB.prepare(sql).bind(...v).all()).results || [];
/** `n` business days after a day (Monday to Friday). */
export function habiles(f, n) { let d = f; while (n > 0) { d = sumarDias(d, 1); if (![0, 6].includes(diaSemana(d))) n--; } return d; }
const nombreDe = (c) => c.nombre || 'Prospecto sin nombre';

/** His open leads, each with the last time anything happened to it. */
async function prospectosDe(env, persona) {
  return todos(env, `SELECT c.id, c.nombre, c.pregunta, c.canal, c.fuente, c.contacto, c.estado, c.valor, c.creada, c.ruta_en, coalesce((SELECT max(en) FROM conv_historial WHERE conv = c.id), c.ruta_en, c.creada) AS mov
    FROM conversaciones c WHERE c.asignado = ? AND c.area = 'eventos' AND c.unida_a = '' AND c.tipo NOT IN ('proveedor', 'servicio')
      AND (c.estado IN ('contactado', 'propuesta') OR (c.estado IN ('', 'pendiente') AND c.seguimiento = 1)) ORDER BY coalesce(c.valor, 0) DESC, c.creada`, persona);
}
const sinContestar = (c) => c.estado === '' || c.estado === 'pendiente', frio = (c, ahora) => !sinContestar(c) && ahora - c.mov >= SIN_MOVIMIENTO_MS;

/** Where they wrote and what they left, so the person can be told apart from the rest. */
const deDonde = (c) => `Escribió por ${c.canal === 'correo' ? 'correo' : c.fuente || 'el chat del sitio'} el ${diaTxt(fechaLocal(c.creada))}. ${c.contacto ? `Dejó ${c.contacto}.` : 'No dejó teléfono ni correo.'}`;
/** What the data leaves open today: { clave, tipo, ref, mes, titulo, texto }. `prospecto`: counts toward the limit. */
async function abiertas(env, persona, ahora) {
  const hoy = fechaLocal(ahora), out = [], leads = await prospectosDe(env, persona);
  const luego = new Map(); for (const x of await todos(env, "SELECT tipo, ref, max(hasta) AS hasta FROM ev_preguntas WHERE persona = ? AND hasta <> '' GROUP BY tipo, ref", persona)) luego.set(`${x.tipo}:${x.ref}`, x.hasta);
  for (const c of leads) {
    const que = [c.pregunta ? `${c.pregunta.replace(/[.\s]+$/, '')}.` : '', c.valor ? `Vale unos ${pesos(c.valor)}.` : ''].filter(Boolean).join(' ');
    if (sinContestar(c)) { if (ahora - Math.max(c.creada, c.ruta_en || 0) >= SIN_RESPUESTA_MS) out.push({ prospecto: 1, clave: `sin:${c.id}`, tipo: 'sin', ref: c.id, titulo: `¿Ya le contestaste a ${c.nombre || 'este prospecto'}?`, texto: `${que} ${deDonde(c)} Sigue sin primera respuesta.`.trim() }); }
    else if (frio(c, ahora) && !((luego.get(`frio:${c.id}`) || '') > hoy)) out.push({ prospecto: 1, clave: `frio:${c.id}:${c.mov}`, tipo: 'frio', ref: c.id, titulo: `¿Cómo va ${c.nombre || 'este prospecto'}?`, texto: `${que} ${c.canal === 'manual' ? '' : `${deDonde(c)} `}Nada se ha movido desde el ${diaTxt(fechaLocal(c.mov))}.`.trim() });
    else if (c.canal === 'manual' && !c.contacto) out.push({ prospecto: 1, clave: `contacto:${c.id}`, tipo: 'contacto', ref: c.id, titulo: `¿Tienes un teléfono o correo de ${c.nombre || 'este prospecto'}?`, texto: 'Su ficha no lo tiene, y sin eso nadie puede darle seguimiento.' });
  }
  for (const c of await todos(env, "SELECT id, nombre, pregunta FROM conversaciones WHERE asignado = ? AND area = 'eventos' AND unida_a = '' AND estado = 'ganada' AND (valor IS NULL OR valor = 0 OR valor_fijo = 0) AND estado_en >= ?", persona, Date.parse(`${DESDE}-01T00:00:00-06:00`)))
    out.push({ clave: `monto:${c.id}`, tipo: 'monto', ref: c.id, titulo: `¿En cuánto se cerró ${c.nombre || 'este prospecto'}?`, texto: 'Está marcada Ganada, pero sin el monto real no cuenta en las ventas del mes.' });
  // the score's own doubts, in the months that can still change
  const ant = sumarDias(`${hoy.slice(0, 7)}-01`, -1).slice(0, 7);
  for (const m of [ant, hoy.slice(0, 7)]) {
    if (!mesValido(m, hoy)) continue; const D = await mesDe(env, persona, m, ahora); if (D.aprobado) continue;
    for (const v of D.detalle.ventas) if (v.aviso && !v.fuera) out.push({ clave: `venta:${v.ref}`, tipo: 'venta', ref: v.ref, mes: m, titulo: `¿${v.cliente} es un evento nuevo?`, texto: `${pesos(v.monto)}. ${v.aviso}.` });
    for (const v of D.detalle.visitas) if (v.aviso && !v.fuera) out.push({ clave: `visita:${v.id}`, tipo: 'visita', ref: v.ref, mes: m, titulo: `¿Para qué fue la visita a ${v.quien}?`, texto: `Fue el ${diaTxt(v.fecha)}. ${v.aviso}.` });
    for (const x of D.detalle.cancelaciones) if (!x.motivo) out.push({ clave: `motivo:${x.ref}`, tipo: 'motivo', ref: x.ref, mes: m, titulo: `¿Por qué se canceló ${x.cliente}?`, texto: `Se canceló el ${diaTxt(x.fecha)}. Sin el motivo no se puede entregar el reporte.` });
  }
  // a week after a visit: what came of the next step he wrote
  for (const v of await todos(env, "SELECT id, quien, fecha, siguiente FROM kpi_registros WHERE persona = ? AND tipo = 'visita' AND siguiente <> '' AND fecha BETWEEN ? AND ?", persona, sumarDias(hoy, -60), sumarDias(hoy, -7))) {
    const h = luego.get(`sigue:${v.id}`) || ''; if (h > hoy) continue;
    out.push({ clave: `sigue:${v.id}${h ? `:${h}` : ''}`, tipo: 'sigue', ref: String(v.id), titulo: `¿Qué pasó con ${v.quien}?`, texto: `La visita fue el ${diaTxt(v.fecha)}. El siguiente paso era: ${v.siguiente.replace(/[.\s]+$/, '')}.` });
  }
  // the months before Pulso, only once the owner shows them to him
  for (const l of await todos(env, "SELECT l.id, l.mes, l.cliente, l.detalle, l.monto FROM kpi_historial_lineas l WHERE l.persona = ?1 AND l.cuenta = 'duda' AND l.mes <> '' AND EXISTS (SELECT 1 FROM kpi_historial WHERE persona = ?1 AND visible = 1) ORDER BY l.monto DESC", persona))
    out.push({ clave: `hist:${l.id}`, tipo: 'hist', ref: String(l.id), titulo: `¿Qué fue ${l.cliente}?`, texto: `En ${MES[Number(l.mes.slice(5)) - 1]} se reportaron ${pesos(l.monto)}${l.detalle ? ` (${l.detalle.replace(/[.\s]+$/, '')})` : ''} y no queda claro si fue una venta nueva.` });
  return out;
}

export async function ponerAlDia(env, persona, ahora) {
  const hoy = fechaLocal(ahora), vence = habiles(hoy > ARRANQUE ? hoy : ARRANQUE, 2), hay = await abiertas(env, persona, ahora), filas = await todos(env, "SELECT id, clave, tipo, respondida, cerrada FROM ev_preguntas WHERE persona = ? AND de = 'pulso'", persona);
  const de = new Map(filas.map((x) => [x.clave, x])), vivas = new Set(hay.map((x) => x.clave)), cambios = [];
  for (const x of filas) if (!x.respondida && !x.cerrada && !vivas.has(x.clave)) cambios.push(env.DB.prepare('UPDATE ev_preguntas SET cerrada = ? WHERE id = ?').bind(ahora, x.id));
  const abierta = (x) => { const y = de.get(x.clave); return y && !y.respondida && !y.cerrada; };
  let lugar = TOPE_PROSPECTOS - hay.filter((x) => x.prospecto && abierta(x)).length, esperan = 0;
  for (const x of hay) {
    const y = de.get(x.clave); if (y && (y.respondida || !y.cerrada)) continue;
    if (x.prospecto) { if (lugar <= 0) { esperan++; continue; } lugar--; }
    cambios.push(y ? env.DB.prepare('UPDATE ev_preguntas SET cerrada = NULL, vista = NULL, titulo = ?, texto = ?, creada = ?, vence = ? WHERE id = ?').bind(x.titulo, x.texto, ahora, vence, y.id)
      : env.DB.prepare("INSERT OR IGNORE INTO ev_preguntas (persona, para, de, clave, tipo, ref, mes, titulo, texto, creada, vence) VALUES (?, ?, 'pulso', ?, ?, ?, ?, ?, ?, ?, ?)").bind(persona, persona, x.clave, x.tipo, x.ref, x.mes || '', x.titulo, x.texto, ahora, vence));
  }
  if (cambios.length) await env.DB.batch(cambios);
  return { esperan };
}
/** The hourly job: the questions exist, and their days run, even if nobody opened the app. */
export async function cronBuzon(env, ahora) {
  for (const p of Object.keys(PERSONAS)) await ponerAlDia(env, p, ahora);
  // what was settled half a year ago goes, names and all; the owner's decisions stay
  await env.DB.prepare("DELETE FROM ev_preguntas WHERE decidida = '' AND coalesce(respondida, cerrada) < ?").bind(ahora - 180 * DIA).run();
  return { ok: true };
}

const verPregunta = (q, hoy, conv) => { const T = TIPOS[q.tipo] || TIPOS.libre, abierta = !q.respondida && !q.cerrada;
  return { id: q.id, tipo: q.tipo, para: q.para, de: q.de, titulo: q.titulo, texto: q.texto, creada: fechaLocal(q.creada), vence: q.vence, tarde: abierta && !!q.vence && q.vence < hoy, vista: q.vista ? fechaLocal(q.vista) : '', vistaEn: q.vista_en,
    abierta, ops: abierta ? T.ops.filter((o) => !(q.tipo === 'frio' && o.k === 'propuesta' && conv.get(q.ref) === 'propuesta')) : [], opcion: T.ops.find((o) => o.k === q.opcion && q.tipo !== 'libre')?.t || '', respuesta: q.respuesta, dato: q.dato, respondida: q.respondida ? fechaLocal(q.respondida) : '', respondio: q.respondio,
    decide: !!T.decide && !!q.respondida && !q.decidida, final: !!T.final, espera: !!T.decide, decidida: q.decidida, notaDir: q.nota_dir, leida: !!q.leida, lead: ['sin', 'frio', 'contacto', 'monto'].includes(q.tipo) ? q.ref : '' }; };
const verTarea = (t, hoy) => ({ id: t.id, titulo: t.titulo, detalle: t.detalle, prioridad: t.prioridad, vence: t.vence, tarde: !t.hecha && t.vence < hoy, de: t.de, creada: fechaLocal(t.creada), vista: t.vista ? fechaLocal(t.vista) : '', hecha: t.hecha ? fechaLocal(t.hecha) : '', nota: t.nota,
  pideFecha: t.pide_fecha, pideMotivo: t.pide_motivo, pregunta: t.pregunta, respuesta: t.respuesta });

/** Everything the screens draw. `yo`: { nombre, luis, dueno }. */
export async function estadoDe(env, persona, yo, ahora) {
  const hoy = fechaLocal(ahora), { esperan } = await ponerAlDia(env, persona, ahora), hace30 = ahora - 30 * DIA;
  const [pre, tar, leads, m] = await Promise.all([
    todos(env, 'SELECT * FROM ev_preguntas WHERE persona = ? AND cerrada IS NULL AND (respondida IS NULL OR respondida >= ?) ORDER BY respondida IS NOT NULL, respondida DESC, vence, id', persona, hace30),
    todos(env, "SELECT * FROM ev_tareas WHERE persona = ? AND (hecha IS NULL OR hecha >= ?) ORDER BY hecha IS NOT NULL, hecha DESC, vence, CASE prioridad WHEN 'Alta' THEN 0 WHEN 'Normal' THEN 1 ELSE 2 END, id", persona, hace30),
    prospectosDe(env, persona), mesDe(env, persona, hoy.slice(0, 7), ahora)]);
  const conv = new Map(leads.map((c) => [c.id, c.estado])), h = m.hechos;
  return { yo, nombre: PERSONAS[persona].nombre, hoy, esperan, preguntas: pre.map((q) => verPregunta(q, hoy, conv)), tareas: tar.map((t) => verTarea(t, hoy)),
    mes: { mes: m.mes, total: m.total, nivel: m.nivel, prueba: m.prueba, ventas: h.ventas - Math.min(h.ventas, h.canceladas || 0), meta: METAS.ventas, minimo: METAS.minimo, visitas: h.visitas, metaVisitas: METAS.visitas, cotizaciones: h.cotizaciones, metaCotizaciones: METAS.cotizaciones, quedan: m.quedan, limite: m.limite, puedeEntregar: m.puedeEntregar, entregado: m.entregado },
    prospectos: { abiertos: leads.length, valor: leads.reduce((s, c) => s + (c.valor || 0), 0), sin: leads.filter(sinContestar).length, frios: leads.filter((c) => frio(c, ahora)).length, valorFrio: leads.filter((c) => frio(c, ahora)).reduce((s, c) => s + (c.valor || 0), 0) } };
}

/** The week for the Monday meeting: what he did, against the week before, and what is stuck today. */
export async function semanaDe(env, persona, lunes, ahora) {
  const hoy = fechaLocal(ahora), P = PERSONAS[persona], antes = sumarDias(lunes, -7), meses = new Map();
  for (const f of [antes, sumarDias(antes, 6), lunes, sumarDias(lunes, 6)]) { const m = f.slice(0, 7); if (!meses.has(m) && mesValido(m, hoy)) meses.set(m, await mesDe(env, persona, m, ahora, true)); }
  const una = async (l) => {
    const fin = sumarDias(l, 6), en = (x) => x.fecha >= l && x.fecha <= fin, junta = (k) => [...meses.values()].flatMap((m) => m.detalle[k].filter(en)), a = Date.parse(`${l}T00:00:00-06:00`), ventas = junta('ventas').filter((v) => !v.fuera);
    const mov = await todos(env, "SELECT DISTINCT h.conv FROM conv_historial h JOIN conversaciones c ON c.id = h.conv WHERE c.asignado = ? AND h.quien LIKE ? AND h.en >= ? AND h.en < ?", persona, `${P.firma}%`, a, a + 7 * DIA);
    const tareas = await todos(env, 'SELECT titulo, nota, vence, hecha FROM ev_tareas WHERE persona = ? AND hecha >= ? AND hecha < ? ORDER BY hecha', persona, a, a + 7 * DIA), resp = await todos(env, 'SELECT id FROM ev_preguntas WHERE persona = ? AND para = ? AND respondida >= ? AND respondida < ?', persona, persona, a, a + 7 * DIA);
    return { vendido: ventas.reduce((s, v) => s + v.monto, 0), ventas: ventas.map((v) => ({ cliente: v.cliente, monto: v.monto, fecha: v.fecha })), prospectos: mov.length, cotizaciones: junta('cotizaciones').length, visitas: junta('visitas').filter((v) => !v.fuera).map((v) => ({ quien: v.quien, siguiente: v.siguiente, fecha: v.fecha })), tareas: tareas.map((t) => ({ titulo: t.titulo, nota: t.nota, tarde: fechaLocal(t.hecha) > t.vence })), respondidas: resp.length };
  };
  const leads = (await prospectosDe(env, persona)).filter((c) => sinContestar(c) || frio(c, ahora)).slice(0, 8);
  return { lunes, fin: sumarDias(lunes, 6), enCurso: lunes === lunesDe(hoy), anterior: lunes > PRIMERA ? antes : '', siguiente: lunes < lunesDe(hoy) ? sumarDias(lunes, 7) : '', esta: await una(lunes), pasada: lunes > PRIMERA ? await una(antes) : null,
    parados: leads.map((c) => ({ id: c.id, nombre: nombreDe(c), que: c.pregunta, valor: c.valor || 0, sin: sinContestar(c), dias: diasEntre(fechaLocal(c.mov), hoy) })) };
}
/** Pulso started counting this week. */
export const PRIMERA = '2026-12-21';

const mal = (error, status = 400) => ({ status, cuerpo: { error } });
/** The routes. `yo`: { nombre, luis, dueno }: Luis answers, the bosses ask and hand out, only the owner decides on sales. */
export async function api(env, { metodo, ruta, url, cuerpo: b = {}, yo, ahora, persona = 'luis' }) {
  const hoy = fechaLocal(ahora), listo = async () => ({ cuerpo: await estadoDe(env, persona, yo, ahora) }), jefe = !yo.luis, id = Number(b.id) || 0, run = (sql, ...v) => env.DB.prepare(sql).bind(...v).run();
  if (metodo === 'GET' && ruta === '/ev') return listo();
  if (metodo === 'GET' && ruta === '/ev/cuenta') return { cuerpo: { n: await cuantas(env, persona, yo) } };
  if (metodo === 'GET' && ruta === '/ev/lunes') { if (!jefe) return mal('La revisión del lunes es de Dirección.', 403); const s = url.searchParams.get('s') || lunesDe(hoy); return esFecha(s) && lunesDe(s) === s && s >= PRIMERA && s <= hoy ? { cuerpo: await semanaDe(env, persona, s, ahora) } : mal('Semana inválida'); }
  if (metodo !== 'POST') return mal('No existe', 404);
  const futura = (f) => esFecha(f) && f >= hoy && f <= sumarDias(hoy, 365);

  if (ruta === '/ev/visto') {   // opening the page marks what is new there
    if (yo.luis) { if (b.que === 'tareas') await run('UPDATE ev_tareas SET vista = ? WHERE persona = ? AND vista IS NULL', ahora, persona);
      else { await run('UPDATE ev_preguntas SET vista = ?, vista_en = ? WHERE persona = ? AND para = ? AND vista IS NULL AND cerrada IS NULL', ahora, b.tel ? 'telefono' : 'computadora', persona, persona); await run("UPDATE ev_preguntas SET leida = ? WHERE persona = ? AND para = 'direccion' AND respondida IS NOT NULL AND leida IS NULL", ahora, persona); } }
    else await run('UPDATE ev_preguntas SET leida = ? WHERE persona = ? AND para = ? AND respondida IS NOT NULL AND leida IS NULL AND de = ?', ahora, persona, persona, yo.nombre);
    return { cuerpo: { ok: true } };
  }
  if (ruta === '/ev/pregunta') {   // a boss asks Luis, or Luis asks the bosses
    const t = txt(b.texto, 600), vence = String(b.vence || '') || habiles(hoy, 2); if (t.length < 5) return mal('Escribe tu pregunta.'); if (!futura(vence)) return mal('Elige un día de hoy en adelante.');
    const ya = await env.DB.prepare("SELECT 1 FROM ev_preguntas WHERE persona = ? AND tipo = 'libre' AND titulo = ? AND de = ? AND creada > ?").bind(persona, t, yo.nombre, ahora - 120_000).first();   // the same tap twice
    if (!ya) await run("INSERT INTO ev_preguntas (persona, para, de, clave, tipo, titulo, creada, vence) VALUES (?, ?, ?, ?, 'libre', ?, ?, ?)", persona, jefe ? persona : 'direccion', yo.nombre, `libre:${crypto.randomUUID()}`, t, ahora, vence);
    return listo();
  }
  if (ruta.startsWith('/ev/pregunta/') || ruta === '/ev/responder' || ruta === '/ev/decidir') {
    const q = await env.DB.prepare('SELECT * FROM ev_preguntas WHERE id = ? AND persona = ?').bind(id, persona).first(); if (!q || q.cerrada) return mal('Esa pregunta ya no está. Recarga la página.', 404);
    if (ruta === '/ev/pregunta/quitar') { if (q.de !== yo.nombre || q.respondida) return mal('Solo quien la escribió puede quitarla, antes de que la contesten.', 403); await run('DELETE FROM ev_preguntas WHERE id = ?', id); return listo(); }
    if (ruta === '/ev/responder') return (await responder(env, q, b, { persona, yo, ahora, hoy, run, futura })) || listo();
    if (ruta === '/ev/decidir') return (await decidir(env, q, b, { persona, yo, ahora, hoy, run })) || listo();
    return mal('No existe', 404);
  }
  if (ruta === '/ev/tarea') {
    if (!jefe) return mal('Las tareas las pone Dirección.', 403);
    const t = txt(b.titulo, 160), d = txt(b.detalle, 1000), p = ['Alta', 'Normal', 'Baja'].includes(b.prioridad) ? b.prioridad : 'Normal', vence = String(b.vence || ''); if (t.length < 4) return mal('Escribe qué hay que hacer.'); if (!esFecha(vence)) return mal('Elige para cuándo.');
    if (id) { const x = await env.DB.prepare('SELECT vence FROM ev_tareas WHERE id = ? AND persona = ? AND hecha IS NULL').bind(id, persona).first(); if (!x) return mal('Esa tarea ya no está abierta.', 404); if (vence !== x.vence && !futura(vence)) return mal('Elige un día de hoy en adelante.'); await run("UPDATE ev_tareas SET titulo = ?, detalle = ?, prioridad = ?, vence = ?, pide_fecha = CASE WHEN vence = ? THEN pide_fecha ELSE '' END WHERE id = ?", t, d, p, vence, vence, id); }
    else { if (!futura(vence)) return mal('Elige un día de hoy en adelante.');
      if (!(await env.DB.prepare('SELECT 1 FROM ev_tareas WHERE persona = ? AND titulo = ? AND creada > ?').bind(persona, t, ahora - 120_000).first())) await run('INSERT INTO ev_tareas (persona, titulo, detalle, prioridad, vence, de, creada) VALUES (?, ?, ?, ?, ?, ?, ?)', persona, t, d, p, vence, yo.nombre, ahora); }
    return listo();
  }
  if (ruta.startsWith('/ev/tarea/')) {
    const que = ruta.slice(10), t = await env.DB.prepare('SELECT * FROM ev_tareas WHERE id = ? AND persona = ?').bind(id, persona).first(); if (!t) return mal('Esa tarea ya no está.', 404);
    if (que === 'hecha') { const nota = txt(b.nota, 600); if (t.hecha) return listo(); if (!notaValida(nota)) return mal('Escribe en pocas palabras qué salió.'); await run("UPDATE ev_tareas SET hecha = ?, nota = ?, pide_fecha = '', vista = coalesce(vista, ?) WHERE id = ?", ahora, nota, ahora, id); return listo(); }
    if (que === 'pide') { if (jefe) return mal('Eso lo pide Luis.', 403); if (t.hecha) return mal('Esa tarea ya está cerrada.');
      if (b.pregunta !== undefined) { const p = txt(b.pregunta, 600); if (p.length < 5) return mal('Escribe tu pregunta.'); await run("UPDATE ev_tareas SET pregunta = ?, respuesta = '' WHERE id = ?", p, id); return listo(); }
      const m = txt(b.motivo, 300); if (!futura(String(b.fecha || ''))) return mal('Elige un día de hoy en adelante.'); if (m.length < 5) return mal('Escribe por qué necesitas otra fecha.'); await run('UPDATE ev_tareas SET pide_fecha = ?, pide_motivo = ? WHERE id = ?', b.fecha, m, id); return listo(); }
    if (!jefe) return mal('Eso lo decide Dirección.', 403);
    if (que === 'fecha') { if (!t.pide_fecha) return listo(); await run("UPDATE ev_tareas SET vence = ?, pide_fecha = '', pide_motivo = '' WHERE id = ?", b.si === true ? t.pide_fecha : t.vence, id); return listo(); }
    if (que === 'responder') { const r = txt(b.respuesta, 600); if (r.length < 2) return mal('Escribe tu respuesta.'); await run('UPDATE ev_tareas SET respuesta = ? WHERE id = ?', r, id); return listo(); }
    if (que === 'reabrir') { await run("UPDATE ev_tareas SET hecha = NULL WHERE id = ?", id); return listo(); }
    if (que === 'quitar') { await run('DELETE FROM ev_tareas WHERE id = ?', id); return listo(); }
  }
  return mal('No existe', 404);
}
/** The number on the Buzón: for Luis what he has to answer or just got answered; for a boss what waits on them. */
async function cuantas(env, persona, yo) {
  const uno = async (sql, ...v) => (await env.DB.prepare(sql).bind(...v).first()).n, deciden = Object.keys(TIPOS).filter((k) => TIPOS[k].decide).map((k) => `'${k}'`).join(', ');
  if (yo.luis) return uno("SELECT count(*) AS n FROM ev_preguntas WHERE persona = ?1 AND cerrada IS NULL AND ((para = ?1 AND respondida IS NULL) OR (para = 'direccion' AND respondida IS NOT NULL AND leida IS NULL))", persona);
  return (await uno(`SELECT count(*) AS n FROM ev_preguntas WHERE persona = ? AND cerrada IS NULL AND ((para = 'direccion' AND respondida IS NULL)${yo.dueno ? ` OR (respondida IS NOT NULL AND decidida = '' AND tipo IN (${deciden}))` : ''} OR (de = ? AND para <> 'direccion' AND respondida IS NOT NULL AND leida IS NULL))`, persona, yo.nombre))
    + (await uno("SELECT count(*) AS n FROM ev_tareas WHERE persona = ? AND hecha IS NULL AND (pide_fecha <> '' OR (pregunta <> '' AND respuesta = ''))", persona));
}

async function responder(env, q, b, { persona, yo, ahora, hoy, run, futura }) {
  if (q.respondida) return mal('Esa pregunta ya está contestada. Recarga la página.', 409);
  if (q.para === 'direccion' ? yo.luis : !yo.luis) return mal(q.para === 'direccion' ? 'Esta la contesta Dirección.' : 'Esta la contesta Luis.', 403);
  const o = (TIPOS[q.tipo] || TIPOS.libre).ops.find((x) => x.k === b.opcion); if (!o) return mal('Elige una respuesta.');
  const nota = txt(b.nota, 600), fecha = String(b.fecha || ''); let dato = '', hasta = '';
  if (o.nota && !o.opcional && (q.tipo === 'libre' ? nota.length < 2 : !notaValida(nota))) return mal(`Escribe en pocas palabras: ${o.nota.toLowerCase()}.`);
  if (o.fecha) { if (!futura(fecha) || fecha === hoy || fecha > sumarDias(hoy, 120)) return mal('Elige un día a partir de mañana, de aquí a cuatro meses.'); hasta = dato = fecha; }
  if (o.monto) { const n = Math.round(Number(String(b.monto ?? '').replace(/[$,\s]/g, ''))); if (!(n > 0 && n <= 5_000_000)) return mal('Escribe el valor del contrato en pesos.'); dato = String(n); }
  if (o.contacto) { const c = txt(b.contacto, 120); if (!/^\S+@\S+\.\S+$/.test(c) && c.replace(/\D/g, '').length < 10) return mal('Escribe un teléfono de 10 dígitos o un correo.'); dato = c; }
  // about a lead: the answer is a movement on its card, signed by him
  if (['sin', 'frio', 'contacto'].includes(q.tipo)) {
    const c = await env.DB.prepare('SELECT estado FROM conversaciones WHERE id = ? AND asignado = ?').bind(q.ref, persona).first(); if (!c) return mal('Ese prospecto ya no está en tu lista. Recarga la página.', 409);
    if (o.k === 'contacto') await run("UPDATE conversaciones SET contacto = ? WHERE id = ? AND contacto = ''", dato, q.ref);
    else if (o.k !== 'no' && o.k !== 'noubico') await marcarEstado(env, q.ref, { estado: ['contactado', 'propuesta', 'perdida'].includes(o.k) ? o.k : c.estado, nota: hasta ? `Retomar el ${diaTxt(hasta)}.${nota ? ` ${nota}` : ''}` : nota, quien: yo.nombre }, ahora);
  }
  if (q.tipo === 'motivo') { const r = await apiKpis(env, { metodo: 'POST', ruta: '/kpis/cancelar', url: new URL('https://x/'), cuerpo: { ref: q.ref, motivo: o.k, nota, m: q.mes }, quien: { persona }, ahora }); if (r.status && r.status !== 200) return r; }
  await run("UPDATE ev_preguntas SET opcion = ?, respuesta = ?, dato = ?, hasta = ?, respondida = ?, respondio = ?, nota_dir = '', leida = NULL WHERE id = ? AND respondida IS NULL", o.k, nota, dato, hasta, ahora, yo.nombre, q.id);
  return null;
}

/** The owner's word on an answer that moves something. Yes applies it; no sends it back with a note (a visit just stops counting). */
async function decidir(env, q, b, { persona, yo, ahora, hoy, run }) {
  const T = TIPOS[q.tipo] || {}; if (!yo.dueno) return mal('Eso lo decide Eric.', 403); if (!T.decide || !q.respondida || q.decidida) return mal('Eso ya está decidido. Recarga la página.', 409);
  const si = b.si === true, nota = txt(b.nota, 600), kpi = (ruta, cuerpo) => apiKpis(env, { metodo: 'POST', ruta, url: new URL('https://x/'), cuerpo, quien: { dueno: true, persona, nombre: yo.nombre }, ahora }), fallo = (r) => r.status && r.status !== 200;
  if (!si && !T.final) {
    if (!notaValida(nota)) return mal('Escríbele qué falta o qué no cuadra.');
    await run("UPDATE ev_preguntas SET respondida = NULL, opcion = '', dato = '', nota_dir = ?, vista = NULL, vence = ? WHERE id = ?", nota, habiles(hoy, 2), q.id); return null;
  }
  let r = {};
  if (q.tipo === 'monto') { if (q.opcion === 'monto') { if (!(await fijarValor(env, q.ref, Number(q.dato), PERSONAS[persona].nombre))) return mal('Ese prospecto ya no existe.', 404); } else await marcarEstado(env, q.ref, { estado: 'perdida', nota: q.respuesta, quien: PERSONAS[persona].nombre }, ahora); }
  if (q.tipo === 'venta' && q.opcion === 'mismo') r = await kpi('/kpis/venta/cuenta', { m: q.mes, ref: q.ref, si: false });
  if (q.tipo === 'visita' && !si) r = await kpi('/kpis/venta/cuenta', { m: q.mes, ref: q.ref, si: false });
  if (q.tipo === 'hist' && q.opcion !== 'nose') r = await kpi('/kpis/historial/linea', { id: Number(q.ref), cuenta: q.opcion });
  if (fallo(r)) return r;
  await run('UPDATE ev_preguntas SET decidida = ?, decidio = ?, nota_dir = ?, leida = ? WHERE id = ?', si ? 'si' : 'no', yo.nombre, nota, ahora, q.id);
  return null;
}
