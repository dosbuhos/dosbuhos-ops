// Arqueo — the physical count of Almacén 1, reconciled against Zoho.
// The rule the app exists for: nobody pulls bottles for an orden de venta without counting the whole SKU they touched.
// Zoho is read-only here (src/zoho.js, through the Muestras Worker). Corrections leave as a list administración keys in.
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { total, semaforo, revisa, rotacion, diasEntre, MOTIVOS } from './conteo.js';
import * as Z from './zoho.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (msg, status = 400) => json({ error: msg }, status);
const lista = (s) => (s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
const txt = (v, max = 400) => String(v ?? '').trim().slice(0, max);
const ent = (v) => Math.trunc(Number(v) || 0);
const ahora = () => new Date().toISOString();
const hoyEn = (tz) => new Date().toLocaleDateString('en-CA', { timeZone: tz || 'America/Mexico_City' });
const all = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results);
const one = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first();

const DESTINOS = ['Barra', 'Restaurante', 'Almacén 2', 'Tienda', 'Bodega CDMX', 'Evento', 'Otro'];
const MERMAS = ['rotura', 'corcho', 'etiqueta', 'mal estado', 'otro'];
const ORIGENES = ['cliente', 'consigna', 'restaurante', 'otro'];
// Movement types a person may record by hand. salida_ov and ajuste_conteo are written by the surtido flow only.
const MANUALES = { traspaso: -1, entrada: 1, devolucion: 1, merma: -1, muestra: -1 };

// Who is asking. Fails closed: without the Hub's signature nothing is served (the workers.dev address is public).
async function quien(request, env) {
  let who = null;
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) who = { email: env.DEV_USER, name: env.DEV_NAME || 'Dev', hubAdmin: env.DEV_ADMIN === '1' };
  else if (env.HUB_SECRET) who = await hubUser(request, env);
  if (!who) return null;
  const email = who.email.toLowerCase();
  const admin = !!who.hubAdmin || lista(env.ADMIN_EMAILS).includes(email);
  const almacen = admin || lista(env.ALMACEN_EMAILS).includes(email);
  return { email, nombre: who.name || email, admin, almacen };
}

async function ajustesApp(env) {
  const rows = await all(env, 'SELECT clave, valor FROM ajustes_app');
  const o = {};
  for (const r of rows) o[r.clave] = r.valor;
  return { base_cerrada: o.base_cerrada === '1', ambar: Number(o.tol_ambar || 1), rojo: Number(o.tol_rojo || 6), pct: Number(o.tol_pct || 2),
    dias_rotacion: Number(o.dias_rotacion || 45), dias_rotacion_top: Number(o.dias_rotacion_top || 30) };
}

// The SKU mirror with its balance, Zoho's number and how long since it was counted.
// `saldo` is left out for an almacenista: a visible expectation turns a count into a confirmation.
async function skus(env, verSaldos = true) {
  const rows = await all(env, `SELECT s.*, COALESCE(v.botellas, 0) AS saldo, p.codigo AS posicion,
      (SELECT COUNT(*) FROM (SELECT l.variacion FROM conteo_linea l JOIN conteo c ON c.id = l.conteo_id
         WHERE l.item_id = s.item_id AND c.estado = 'cerrado' ORDER BY l.id DESC LIMIT 2) x WHERE x.variacion <> 0) AS variaciones_seguidas
    FROM sku s LEFT JOIN saldo v ON v.item_id = s.item_id LEFT JOIN posicion p ON p.id = s.posicion_id
    ORDER BY s.nombre`);
  return rows.map((r) => ({ ...r, activo: !!r.activo, saldo: verSaldos ? r.saldo : null, zoho_stock: verSaldos ? r.zoho_stock : null }));
}

// Refresh the SKU mirror and store today's Zoho figures. New SKUs arrive with a case size of 12, editable afterwards.
async function sincroniza(env) {
  const its = await Z.items(env);
  if (!its.length) return { skus: 0 };
  const hoy = hoyEn(env.TZ), at = ahora(), db = env.DB;
  const ops = [];
  for (const i of its) {
    ops.push(db.prepare(`INSERT INTO sku (item_id, sku, nombre, activo, zoho_stock, zoho_at) VALUES (?,?,?,1,?,?)
      ON CONFLICT(item_id) DO UPDATE SET sku = excluded.sku, nombre = excluded.nombre, activo = 1,
      zoho_stock = excluded.zoho_stock, zoho_at = excluded.zoho_at`).bind(i.item_id, i.sku, i.nombre, i.stock, at));
    ops.push(db.prepare('INSERT OR REPLACE INTO zoho_snapshot (fecha, item_id, stock, disponible) VALUES (?,?,?,?)')
      .bind(hoy, i.item_id, i.stock, i.disponible));
  }
  const vivos = its.map((i) => i.item_id);
  ops.push(db.prepare(`UPDATE sku SET activo = 0 WHERE item_id NOT IN (${vivos.map(() => '?').join(',')})`).bind(...vivos));
  await db.batch(ops);
  return { skus: its.length, fecha: hoy };
}

// Órdenes de venta still to pick: what Zoho has open, minus the ones already counted here.
async function pendientes(env) {
  const abiertas = await Z.ordenes(env);
  const hechas = new Set((await all(env, `SELECT ov_id FROM conteo WHERE tipo = 'surtido' AND estado IN ('abierto','cerrado')`)).map((r) => r.ov_id));
  return abiertas.filter((o) => !hechas.has(o.ov_id));
}

// A count session becomes rows in three tables and nothing else: the session, its lines, and the movements that
// explain every bottle. The balance is a view over the movements, so it can never drift from them.
// What a saved count looked like, for a phone that sends the same count twice (it lost the answer the first time).
async function resultadoDe(env, id) {
  const tol = await ajustesApp(env);
  const ls = await all(env, `SELECT l.*, s.nombre FROM conteo_linea l JOIN sku s ON s.item_id = l.item_id WHERE l.conteo_id = ? ORDER BY l.id`, id);
  const lineas = ls.map((l) => ({ item_id: l.item_id, nombre: l.nombre, contado: l.contado, surtido: l.surtido, variacion: l.variacion,
    primero: !!l.primero, por_explicar: !!l.por_explicar, nivel: l.primero ? 'verde' : semaforo(l.variacion, l.contado, tol) }));
  return { id, repetido: true, lineas, rojas: lineas.filter((l) => l.nivel === 'rojo').length, por_explicar: lineas.filter((l) => l.por_explicar).length };
}

// `diferido`: the count was taken with no signal and reaches us later. Nobody is there to answer "why the difference",
// so it is saved as counted and each difference waits in Por explicar for the person who counted it.
// `tomado_at`: when it was counted on the floor. A wine somebody else counted after that moment keeps the later count:
// this one still records the bottles that left, but it does not move the balance back to an older truth.
async function guardaConteo(env, yo, { tipo, ov = '', ov_id = '', cliente = '', parcial = 0, lineas, uid = '', diferido = false, tomado_at = '' }) {
  if (uid) { const ya = await one(env, 'SELECT id FROM conteo WHERE uid = ?', uid); if (ya) return resultadoDe(env, ya.id); }
  const tol = await ajustesApp(env);
  const hoy = hoyEn(env.TZ), at = ahora();
  const tomado = /^\d{4}-\d\d-\d\dT/.test(tomado_at) && tomado_at < at ? tomado_at : at;
  const dia = new Date(tomado).toLocaleDateString('en-CA', { timeZone: env.TZ || 'America/Mexico_City' });   // the day it happened
  const cat = Object.fromEntries((await skus(env, true)).map((s) => [s.item_id, s]));

  // Work out every line first: nothing is written until the whole count is valid.
  const listo = [];
  for (const l of lineas || []) {
    const s = cat[String(l.item_id || '')];
    if (!s) return { error: `SKU desconocido: ${txt(l.item_id, 40)}` };
    const surtido = Math.max(0, ent(l.surtido));
    const contado = l.contado === '' || l.contado == null ? null : Math.max(0, ent(l.contado));
    if (contado === null) return { error: `Falta el conteo de ${s.nombre}` };
    // A wine nobody has counted yet has no balance to differ from: this count IS its opening balance.
    // Otherwise day one would show a huge "difference" on every wine and ask for a reason and a photo each time.
    const despues = tomado < at ? await one(env, `SELECT 1 x FROM conteo_linea cl JOIN conteo c ON c.id = cl.conteo_id
      WHERE cl.item_id = ? AND c.estado = 'cerrado' AND COALESCE(c.tomado_at, c.cerrado_at) > ? LIMIT 1`, s.item_id, tomado) : null;
    const superado = !!despues;
    const primero = !s.contado_at && !superado;
    const esperado = primero || superado ? contado : s.saldo - surtido;   // the ledger's balance once the bottles are out
    const variacion = primero || superado ? 0 : contado - esperado;
    const nivel = primero || superado ? 'verde' : semaforo(variacion, contado, tol);
    const linea = { item_id: s.item_id, nombre: s.nombre, surtido, pedido: Math.max(0, ent(l.pedido)), primero, superado,
      tarimas: Math.max(0, ent(l.tarimas)), cajas: Math.max(0, ent(l.cajas)), sueltas: Math.max(0, ent(l.sueltas)),
      contado, esperado, variacion, nivel, motivo: txt(l.motivo, 60), foto: txt(l.foto, 200), nota: txt(l.nota, 300) };
    linea.falta = revisa(linea, nivel);
    listo.push(linea);
  }
  if (!listo.length) return { error: 'El conteo no tiene líneas' };

  // Blind count, two passes: the counter types the number without seeing what was expected, and only once it is in does
  // the app show the difference and ask why. Nothing is written on this pass — the same counts come back with the reasons.
  const faltan = listo.filter((l) => l.falta);
  for (const l of listo) l.por_explicar = !!(diferido && l.falta);
  if (faltan.length && !diferido) return { faltan: listo.map(({ nombre, item_id, contado, esperado, variacion, nivel, falta }) => ({ nombre, item_id, contado, esperado, variacion, nivel, falta })) };

  const c = await env.DB.prepare(`INSERT INTO conteo (tipo, ov, ov_id, cliente, estado, parcial, usuario, abierto_at, cerrado_at, uid, tomado_at)
    VALUES (?,?,?,?,'cerrado',?,?,?,?,?,?) RETURNING id`).bind(tipo, ov, ov_id, cliente, parcial ? 1 : 0, yo.email, tomado, at, uid || null, tomado).first();

  const ops = [];
  for (const l of listo) {
    const nota = l.superado ? ['contado después por otra persona: no cambia el saldo', l.nota].filter(Boolean).join(' · ') : l.nota;
    ops.push(env.DB.prepare(`INSERT INTO conteo_linea (conteo_id, item_id, surtido, pedido, tarimas, cajas, sueltas, contado, esperado, variacion, motivo, foto, nota, primero, por_explicar)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(c.id, l.item_id, l.surtido, l.pedido, l.tarimas, l.cajas, l.sueltas, l.contado, l.esperado, l.variacion, l.motivo, l.foto, nota, l.primero ? 1 : 0, l.por_explicar ? 1 : 0));
    if (l.surtido > 0) ops.push(env.DB.prepare(`INSERT INTO movimiento (fecha, tipo, item_id, botellas, ov, conteo_id, usuario, creado_at)
      VALUES (?,'salida_ov',?,?,?,?,?,?)`).bind(dia, l.item_id, -l.surtido, ov, c.id, yo.email, at));
    // A later count already saw these bottles gone: the salida stays in the history, and this puts them back so the
    // balance is the later count's, not that count minus the same bottles twice.
    if (l.superado && l.surtido > 0) ops.push(env.DB.prepare(`INSERT INTO movimiento (fecha, tipo, item_id, botellas, motivo, nota, conteo_id, usuario, creado_at)
      VALUES (?,'ajuste_conteo',?,?,'ya incluido en un conteo posterior','llegó sin señal, después de otro conteo',?,?,?)`).bind(dia, l.item_id, l.surtido, c.id, yo.email, at));
    // The opening balance goes in as its own movement, so the ledger still explains the number.
    if (l.primero) ops.push(env.DB.prepare(`INSERT INTO movimiento (fecha, tipo, item_id, botellas, motivo, nota, conteo_id, usuario, creado_at)
      VALUES (?,'base',?,?,'primer conteo',?,?,?,?)`).bind(dia, l.item_id, l.contado + l.surtido, l.nota, c.id, yo.email, at));
    else if (!l.superado && l.variacion !== 0) ops.push(env.DB.prepare(`INSERT INTO movimiento (fecha, tipo, item_id, botellas, motivo, nota, foto, conteo_id, usuario, creado_at)
      VALUES (?,'ajuste_conteo',?,?,?,?,?,?,?,?)`).bind(dia, l.item_id, l.variacion, l.motivo, l.nota, l.foto, c.id, yo.email, at));
    if (!l.superado) ops.push(env.DB.prepare('UPDATE sku SET contado_at = ? WHERE item_id = ?').bind(dia, l.item_id));
  }
  // D1 runs a batch as one transaction; the conteo row went in just before it, so take it back out if the rest failed.
  try { await env.DB.batch(ops); }
  catch (e) { await env.DB.prepare('DELETE FROM conteo WHERE id = ?').bind(c.id).run().catch(() => {}); throw e; }
  return { id: c.id, lineas: listo.map(({ falta, ...l }) => l), rojas: listo.filter((l) => l.nivel === 'rojo').length,
    por_explicar: listo.filter((l) => l.por_explicar).length };
}

// Arqueo against Zoho, SKU by SKU. The difference is what administración has to move in Zoho.
async function conciliacion(env) {
  const rows = await all(env, `SELECT s.item_id, s.sku, s.nombre, s.activo, s.zoho_stock, s.contado_at,
      COALESCE(v.botellas, 0) AS arqueo, v.ultimo_at
    FROM sku s LEFT JOIN saldo v ON v.item_id = s.item_id WHERE s.activo = 1 ORDER BY s.nombre`);
  const hoy = hoyEn(env.TZ);
  return rows.map((r) => ({ ...r, zoho: Math.round(Number(r.zoho_stock ?? 0)), diferencia: r.arqueo - Math.round(Number(r.zoho_stock ?? 0)),
    dias_sin_contar: diasEntre(r.contado_at, hoy) }))
    .sort((a, b) => Math.abs(b.diferencia) - Math.abs(a.diferencia));
}

// How trustworthy the inventory is right now, in three numbers people can act on:
// how much of the almacén has been counted lately (by wines and by bottles), and how often a count comes out exact.
// Bottles are weighted because 6,000 bottles uncounted matters more than one slow SKU nobody touches.
async function salud(env, dias = 60) {
  const hoy = hoyEn(env.TZ);
  const skus = await all(env, `SELECT s.item_id, s.nombre, s.contado_at, COALESCE(v.botellas, 0) AS saldo
    FROM sku s LEFT JOIN saldo v ON v.item_id = s.item_id WHERE s.activo = 1`);
  const total = skus.length || 1;
  const botellas = skus.reduce((a, s) => a + Math.max(0, s.saldo), 0);
  const frescos = skus.filter((s) => s.contado_at && diasEntre(s.contado_at, hoy) <= dias);
  const botellasFrescas = frescos.reduce((a, s) => a + Math.max(0, s.saldo), 0);
  const nunca = skus.filter((s) => !s.contado_at);
  const ex = await one(env, `SELECT COUNT(*) n, SUM(CASE WHEN l.variacion = 0 THEN 1 ELSE 0 END) ok
    FROM conteo_linea l JOIN conteo c ON c.id = l.conteo_id
    WHERE c.estado = 'cerrado' AND l.primero = 0 AND date(c.cerrado_at) >= date('now', '-90 day')`);
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
  const cobertura = pct(frescos.length, total);
  const cobertura_botellas = botellas > 0 ? pct(botellasFrescas, botellas) : 0;
  const exactitud = ex?.n ? pct(ex.ok || 0, ex.n) : null;
  // One headline number. Exactitud only counts once there are counts to judge.
  const score = exactitud === null
    ? Math.round(cobertura_botellas * 0.6 + cobertura * 0.4)
    : Math.round(cobertura_botellas * 0.45 + cobertura * 0.3 + exactitud * 0.25);
  return { dias, score, cobertura, cobertura_botellas, exactitud, conteos_90d: ex?.n || 0,
    skus: total, frescos: frescos.length, nunca: nunca.length, botellas,
    viejos: skus.filter((s) => s.contado_at && diasEntre(s.contado_at, hoy) > dias)
      .sort((a, b) => b.saldo - a.saldo).slice(0, 5).map((s) => ({ nombre: s.nombre, dias: diasEntre(s.contado_at, hoy), saldo: s.saldo })),
    nunca_top: nunca.sort((a, b) => (b.zoho_stock || 0) - (a.zoho_stock || 0)).slice(0, 5).map((s) => s.nombre) };
}

// The two-month game plan to get every wine counted once.
// It only has to chase what does not move: anything that sells gets counted for free by its surtido, and the
// weekly target shrinks accordingly. Biggest stacks first, because those are the ones worth knowing.
async function plan(env) {
  const cfg = await all(env, `SELECT clave, valor FROM ajustes_app WHERE clave IN ('plan_inicio', 'plan_semanas')`);
  const o = Object.fromEntries(cfg.map((r) => [r.clave, r.valor]));
  const hoy = hoyEn(env.TZ);
  let inicio = o.plan_inicio;
  if (!inicio) {   // first look at the plan starts the clock
    inicio = hoy;
    await env.DB.prepare(`INSERT INTO ajustes_app (clave, valor) VALUES ('plan_inicio', ?)
      ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor`).bind(inicio).run();
  }
  const semanas = Math.max(2, Math.min(26, Number(o.plan_semanas || 8)));
  const skus = await all(env, `SELECT s.item_id, s.nombre, s.contado_at, s.zoho_stock, COALESCE(v.botellas, 0) AS saldo
    FROM sku s LEFT JOIN saldo v ON v.item_id = s.item_id WHERE s.activo = 1`);
  const total = skus.length;
  const hechos = skus.filter((s) => s.contado_at);
  const faltan = skus.filter((s) => !s.contado_at).sort((a, b) => (b.zoho_stock || 0) - (a.zoho_stock || 0));
  const dia = 86400000, t0 = Date.parse(inicio + 'T00:00:00'), ahoraMs = Date.parse(hoy + 'T00:00:00');
  const transcurridas = Math.max(0, Math.floor((ahoraMs - t0) / (7 * dia)));
  const semanaActual = Math.min(semanas, transcurridas + 1);
  const fecha = (ms) => new Date(ms).toISOString().slice(0, 10);
  const metas = Array.from({ length: semanas }, (_, i) => {
    const desde = t0 + i * 7 * dia, hasta = desde + 6 * dia;
    const acumulada = Math.round((total * (i + 1)) / semanas);
    return { semana: i + 1, desde: fecha(desde), hasta: fecha(hasta), meta: acumulada,
      estado: i + 1 < semanaActual ? (hechos.length >= acumulada ? 'cumplida' : 'atrasada') : i + 1 === semanaActual ? 'en curso' : 'pendiente' };
  });
  const metaHoy = metas[semanaActual - 1]?.meta || total;
  // Nobody is late inside the week they are working: judge against the last week that actually closed.
  const metaVencida = semanaActual > 1 ? metas[semanaActual - 2].meta : 0;
  const restanSemanas = Math.max(1, semanas - semanaActual + 1);
  // What to count this week beyond whatever the surtidos happen to cover.
  const porSemana = Math.ceil(faltan.length / restanSemanas);
  const estaSemana = faltan.slice(0, porSemana);
  // At the pace so far, when does it finish?
  const ritmo = transcurridas > 0 ? hechos.length / transcurridas : hechos.length;
  const proyeccion = ritmo > 0 ? fecha(ahoraMs + Math.ceil(faltan.length / ritmo) * 7 * dia) : null;
  return { inicio, semanas, semana_actual: semanaActual, hoy, total, hechos: hechos.length, faltan: faltan.length,
    meta_hoy: metaHoy, meta_vencida: metaVencida, al_corriente: hechos.length >= metaVencida, por_semana: porSemana, proyeccion,
    fin: metas[semanas - 1]?.hasta, metas,
    esta_semana: estaSemana.map((s) => ({ item_id: s.item_id, nombre: s.nombre, botellas: Math.round(s.zoho_stock || 0) })),
    botellas_sin_contar: faltan.reduce((a, s) => a + Math.round(s.zoho_stock || 0), 0) };
}

async function cron(env) {
  await sincroniza(env).catch((e) => console.log('sync', String(e)));
  try {
    // Orders Zoho itself marks as invoiced but never shipped: the bottles are billed, Zoho still holds them.
    const abiertas = await Z.ordenes(env, 8);
    const hoyMs = Date.now();
    const f = abiertas.filter((o) => o.facturada).map((o) => ({ ...o, factura: 'facturada',
      dias: Math.max(0, Math.floor((hoyMs - Date.parse(o.fecha || '')) / 86400000)) || 0 }));
    const at = ahora();
    if (f.length) await env.DB.batch(f.map((x) => env.DB.prepare(`INSERT INTO fantasma (ov, ov_id, cliente, fecha, botellas, factura, dias, visto_at, estado)
      VALUES (?,?,?,?,?,?,?,?, 'abierta') ON CONFLICT(ov) DO UPDATE SET botellas = excluded.botellas, factura = excluded.factura,
      dias = excluded.dias, visto_at = excluded.visto_at, estado = 'abierta'`)
      .bind(x.ov, x.ov_id, x.cliente, x.fecha, x.botellas, x.factura, x.dias, at)));
    const vivas = new Set(abiertas.map((o) => o.ov));
    const guardadas = await all(env, `SELECT ov FROM fantasma WHERE estado = 'abierta'`);
    const cerradas = guardadas.filter((g) => !vivas.has(g.ov)).map((g) => g.ov);
    if (cerradas.length) await env.DB.prepare(`UPDATE fantasma SET estado = 'cerrada' WHERE ov IN (${cerradas.map(() => '?').join(',')})`).bind(...cerradas).run();
  } catch (e) { console.log('fantasmas', String(e)); }
  // The rule the whole app rests on: you count every time you pull. This is what catches the times nobody did.
  // A factura means the bottles really left; no conteo against that OV means they left uncounted.
  try {
    const fs = await Z.facturas(env, 3);
    const at = ahora(), corte = new Date(Date.now() - 45 * 86400000).toISOString().slice(0, 10);
    const hechas = new Set((await all(env, `SELECT ov FROM conteo WHERE estado = 'cerrado' AND ov <> ''`)).map((r) => r.ov.toUpperCase()));
    const nuevas = fs.filter((f) => f.fecha >= corte && !hechas.has(f.ov));
    if (nuevas.length) await env.DB.batch(nuevas.map((f) => env.DB.prepare(`INSERT INTO sin_conteo (ov, cliente, fecha, factura, factura_at, vendedor, detectado_at)
      VALUES (?,?,?,?,?,?,?) ON CONFLICT(ov) DO UPDATE SET factura = excluded.factura, factura_at = excluded.factura_at`)
      .bind(f.ov, f.cliente, f.fecha, f.factura, f.fecha, f.vendedor, at)));
    // Somebody went back and counted it afterwards: close the flag rather than nag forever.
    const abiertas = await all(env, `SELECT ov FROM sin_conteo WHERE estado = 'abierta'`);
    const ya = abiertas.filter((x) => hechas.has(x.ov.toUpperCase())).map((x) => x.ov);
    if (ya.length) await env.DB.prepare(`UPDATE sin_conteo SET estado = 'resuelta', resuelto_at = ?, nota = 'se contó después'
      WHERE ov IN (${ya.map(() => '?').join(',')})`).bind(at, ...ya).run();
  } catch (e) { console.log('sin_conteo', String(e)); }
  // An adjustment marked "aplicado" is verified against the next snapshot: if Zoho still disagrees, it reopens.
  try {
    const pend = await all(env, `SELECT a.id, a.item_id, a.arqueo FROM ajuste a WHERE a.estado = 'aplicado'`);
    for (const a of pend) {
      const s = await one(env, 'SELECT zoho_stock FROM sku WHERE item_id = ?', a.item_id);
      const saldo = await one(env, 'SELECT COALESCE(botellas, 0) b FROM saldo WHERE item_id = ?', a.item_id);
      const ok = Math.round(Number(s?.zoho_stock ?? 0)) === Number(saldo?.b ?? 0);
      await env.DB.prepare(`UPDATE ajuste SET estado = ?, verificado_at = ? WHERE id = ?`).bind(ok ? 'verificado' : 'reabierto', ahora(), a.id).run();
    }
  } catch (e) { console.log('verifica', String(e)); }
}

export default {
  async fetch(request, rawEnv) {
    const env = await withHubSecret(rawEnv);
    const url = new URL(request.url);
    const p = url.pathname.replace(/^\/arqueo/, '') || '/';
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(request);

    const yo = await quien(request, env);
    if (!yo) return mal('Entra por el Hub', 401);
    const cuerpo = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
    const esc = (v) => String(v ?? '').replace(/"/g, '""');

    try {
      // ---- what the app needs to draw itself ----
      if (p === '/api/estado') {
        const [cfg, pend, rojas, aj, fan, sc, pe, ap] = await Promise.all([
          ajustesApp(env),
          one(env, `SELECT COUNT(*) n FROM conteo WHERE tipo = 'surtido' AND estado = 'cerrado' AND date(cerrado_at) = date('now')`),
          one(env, `SELECT COUNT(*) n FROM conteo_linea l JOIN conteo c ON c.id = l.conteo_id WHERE l.variacion <> 0 AND l.revisado_at IS NULL`),
          one(env, `SELECT COUNT(*) n FROM ajuste WHERE estado IN ('pendiente','reabierto')`),
          one(env, `SELECT COUNT(*) n, COALESCE(SUM(botellas),0) b FROM fantasma WHERE estado = 'abierta'`),
          one(env, `SELECT COUNT(*) n FROM sin_conteo WHERE estado = 'abierta'`),
          one(env, `SELECT COUNT(*) n FROM conteo_linea l JOIN conteo c ON c.id = l.conteo_id WHERE l.por_explicar = 1 ${yo.admin ? '' : 'AND c.usuario = ?'}`, ...(yo.admin ? [] : [yo.email])),
          one(env, `SELECT COUNT(*) n, COALESCE(SUM(stock - disponible), 0) b FROM zoho_snapshot
            WHERE fecha = (SELECT MAX(fecha) FROM zoho_snapshot) AND stock > disponible`),
        ]);
        const s = await salud(env);
        return json({ yo, cfg, salud: s, motivos: MOTIVOS, destinos: DESTINOS, mermas: MERMAS, origenes: ORIGENES,
          almacen: env.ALMACEN_NOMBRE, hoy: hoyEn(env.TZ), version: env.VERSION?.id || '',
          resumen: { surtidos_hoy: pend?.n || 0, variaciones_sin_revisar: rojas?.n || 0, ajustes_pendientes: aj?.n || 0,
            fantasmas: fan?.n || 0, botellas_fantasma: fan?.b || 0, sin_conteo: sc?.n || 0,
            por_explicar: pe?.n || 0, apartadas: Math.round(ap?.b || 0), vinos_apartados: ap?.n || 0 } });
      }

      if (p === '/api/salud') return json(await salud(env));
      if (p === '/api/plan') return json(await plan(env));

      if (p === '/api/skus') {
        const s = await skus(env, yo.admin);
        return json({ skus: s, posiciones: await all(env, 'SELECT * FROM posicion ORDER BY orden, codigo') });
      }

      // ---- the pick queue ----
      if (p === '/api/ovs') return json({ ovs: await pendientes(env) });

      if (p.startsWith('/api/ov/')) {
        const id = p.slice('/api/ov/'.length);
        if (!/^\d+$/.test(id)) return mal('OV inválida');
        const o = await Z.orden(env, id);
        if (!o) return mal('No se pudo leer la orden en Zoho', 502);
        const cat = await skus(env, false);
        const porId = new Map(cat.map((s) => [s.item_id, s]));
        const porNombre = new Map(cat.map((s) => [s.nombre.toLowerCase(), s]));
        o.lineas = o.lineas.map((l) => {
          const s = porId.get(l.item_id) || porNombre.get((l.nombre || '').toLowerCase()) || null;
          return { ...l, item_id: s ? s.item_id : '', nombre: s ? s.nombre : l.nombre, botellas_caja: s?.botellas_caja || 12,
            cajas_tarima: s?.cajas_tarima || 0, posicion: s?.posicion || '', sin_sku: !s,
            // A wine never counted yet: its first count is an opening balance, so the app asks for no reason or photo.
            primero: s ? !s.contado_at : false };
        });
        return json({ ov_id: id, ...o });
      }

      // ---- counts ----
      if (p === '/api/surtido' && request.method === 'POST') {
        if (!yo.almacen) return mal('Solo almacén y supervisores surten', 403);
        const ovId = txt(cuerpo.ov_id, 40);
        if (!/^\d+$/.test(ovId)) return mal('Falta la orden de venta');
        const uid = txt(cuerpo.uid, 60);
        const mismo = uid ? await one(env, 'SELECT id FROM conteo WHERE uid = ?', uid) : null;
        if (mismo) return json(await resultadoDe(env, mismo.id));
        const ya = await one(env, `SELECT id, usuario FROM conteo WHERE ov_id = ? AND estado = 'cerrado'`, ovId);
        if (ya) return mal(`Esa orden ya la surtió ${ya.usuario.split('@')[0]}`, 409);
        const r = await guardaConteo(env, yo, { tipo: 'surtido', ov: txt(cuerpo.ov, 40), ov_id: ovId,
          cliente: txt(cuerpo.cliente, 120), parcial: cuerpo.parcial ? 1 : 0, lineas: cuerpo.lineas,
          uid, diferido: !!cuerpo.diferido, tomado_at: txt(cuerpo.tomado_at, 40) });
        return r.error ? mal(r.error) : json(r);
      }

      if (p === '/api/conteo' && request.method === 'POST') {
        if (!yo.almacen) return mal('Solo almacén y supervisores cuentan', 403);
        const tipo = ['base', 'rotacion', 'auditoria'].includes(cuerpo.tipo) ? cuerpo.tipo : 'rotacion';
        if (tipo === 'base' && !yo.admin) return mal('La línea base la cierra un supervisor', 403);
        const r = await guardaConteo(env, yo, { tipo, lineas: cuerpo.lineas, uid: txt(cuerpo.uid, 60), diferido: !!cuerpo.diferido, tomado_at: txt(cuerpo.tomado_at, 40) });
        return r.error ? mal(r.error) : json(r);
      }

      if (p === '/api/rotacion') {
        const cfg = await ajustesApp(env);
        return json({ pendientes: rotacion(await skus(env, true), hoyEn(env.TZ), cfg).map((s) => ({ ...s, saldo: yo.admin ? s.saldo : null })) });
      }

      if (p === '/api/conteos') {
        const rows = await all(env, `SELECT c.*, (SELECT COUNT(*) FROM conteo_linea l WHERE l.conteo_id = c.id) lineas,
          (SELECT COUNT(*) FROM conteo_linea l WHERE l.conteo_id = c.id AND l.variacion <> 0) difs
          FROM conteo c WHERE c.estado = 'cerrado' ORDER BY c.id DESC LIMIT 80`);
        return json({ conteos: rows });
      }

      if (p.startsWith('/api/conteo/')) {
        const id = ent(p.slice('/api/conteo/'.length));
        const c = await one(env, 'SELECT * FROM conteo WHERE id = ?', id);
        if (!c) return mal('No existe', 404);
        return json({ conteo: c, lineas: await all(env, `SELECT l.*, s.nombre FROM conteo_linea l JOIN sku s ON s.item_id = l.item_id WHERE l.conteo_id = ? ORDER BY l.id`, id) });
      }

      // ---- variances waiting for a supervisor ----
      if (p === '/api/variaciones') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        return json({ lineas: await all(env, `SELECT l.*, s.nombre, c.tipo, c.ov, c.usuario, c.cerrado_at
          FROM conteo_linea l JOIN conteo c ON c.id = l.conteo_id JOIN sku s ON s.item_id = l.item_id
          WHERE l.variacion <> 0 AND l.revisado_at IS NULL ORDER BY ABS(l.variacion) DESC LIMIT 100`) });
      }
      if (p === '/api/revisar' && request.method === 'POST') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        await env.DB.prepare('UPDATE conteo_linea SET revisado_por = ?, revisado_at = ? WHERE id = ?').bind(yo.email, ahora(), ent(cuerpo.id)).run();
        return json({ ok: true });
      }

      // ---- other movements ----
      if (p === '/api/movimiento' && request.method === 'POST') {
        if (!yo.almacen) return mal('Solo almacén y supervisores registran movimientos', 403);
        const tipo = String(cuerpo.tipo || '');
        if (!MANUALES[tipo]) return mal('Tipo de movimiento inválido');
        const uid = txt(cuerpo.uid, 60);
        if (uid && await one(env, 'SELECT id FROM movimiento WHERE uid = ?', uid)) return json({ ok: true, repetido: true });
        const item = await one(env, 'SELECT item_id, nombre FROM sku WHERE item_id = ?', txt(cuerpo.item_id, 40));
        if (!item) return mal('SKU desconocido');
        const n = Math.abs(ent(cuerpo.botellas));
        if (!n) return mal('Faltan las botellas');
        if (tipo === 'traspaso' && !DESTINOS.includes(txt(cuerpo.destino, 40))) return mal('Falta el destino');
        if (tipo === 'merma' && !MERMAS.includes(txt(cuerpo.motivo, 40))) return mal('Falta el motivo de la merma');
        if (tipo === 'merma' && !txt(cuerpo.foto, 200)) return mal('Una merma necesita foto');
        const fecha = /^\d{4}-\d\d-\d\d$/.test(txt(cuerpo.fecha, 10)) && txt(cuerpo.fecha, 10) <= hoyEn(env.TZ) ? txt(cuerpo.fecha, 10) : hoyEn(env.TZ);
        await env.DB.prepare(`INSERT INTO movimiento (fecha, tipo, item_id, botellas, destino, motivo, nota, foto, usuario, creado_at, uid)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`).bind(fecha, tipo, item.item_id, n * MANUALES[tipo], txt(cuerpo.destino, 40),
          txt(cuerpo.motivo, 60), txt(cuerpo.nota, 300), txt(cuerpo.foto, 200), yo.email, ahora(), uid || null).run();
        return json({ ok: true });
      }

      if (p === '/api/movimientos') {
        const rows = await all(env, `SELECT m.*, s.nombre FROM movimiento m JOIN sku s ON s.item_id = m.item_id
          ORDER BY m.id DESC LIMIT 150`);
        return json({ movimientos: rows });
      }

      // ---- positions and SKU settings ----
      if (p === '/api/posicion' && request.method === 'POST') {
        if (!yo.almacen) return mal('Solo almacén y supervisores', 403);
        const codigo = txt(cuerpo.codigo, 30);
        if (!codigo) return mal('Falta el código');
        if (cuerpo.id) await env.DB.prepare('UPDATE posicion SET codigo = ?, zona = ?, nota = ?, activa = ? WHERE id = ?')
          .bind(codigo, txt(cuerpo.zona, 40), txt(cuerpo.nota, 120), cuerpo.activa === false ? 0 : 1, ent(cuerpo.id)).run();
        else await env.DB.prepare('INSERT OR IGNORE INTO posicion (codigo, zona, nota, orden) VALUES (?,?,?,?)')
          .bind(codigo, txt(cuerpo.zona, 40), txt(cuerpo.nota, 120), ent(cuerpo.orden)).run();
        return json({ ok: true });
      }
      if (p === '/api/sku' && request.method === 'POST') {
        if (!yo.almacen) return mal('Solo almacén y supervisores', 403);
        await env.DB.prepare('UPDATE sku SET botellas_caja = ?, cajas_tarima = ?, posicion_id = ? WHERE item_id = ?')
          .bind(Math.max(1, ent(cuerpo.botellas_caja) || 12), Math.max(0, ent(cuerpo.cajas_tarima)),
            cuerpo.posicion_id ? ent(cuerpo.posicion_id) : null, txt(cuerpo.item_id, 40)).run();
        return json({ ok: true });
      }

      // ---- reconciliation and the list for administración ----
      if (p === '/api/conciliacion') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        return json({ filas: await conciliacion(env), ajustes: await all(env, `SELECT a.*, s.nombre FROM ajuste a JOIN sku s ON s.item_id = a.item_id
          WHERE a.estado IN ('pendiente','reabierto') ORDER BY a.id DESC`) });
      }
      if (p === '/api/ajustes/generar' && request.method === 'POST') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        // Before the baseline every balance is zero, so this would hand administración a list that empties the almacén.
        if (!(await ajustesApp(env)).base_cerrada) return mal('Primero hay que cerrar la línea base: sin ella la lista diría que todo está en cero', 409);
        const filas = (await conciliacion(env)).filter((f) => f.diferencia !== 0);
        if (!filas.length) return json({ creados: 0 });
        const at = ahora(), hoy = hoyEn(env.TZ);
        const fecha = new Date(hoy + 'T12:00:00').toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
        await env.DB.batch(filas.map((f) => env.DB.prepare(`INSERT INTO ajuste (creado_at, item_id, botellas, arqueo, zoho, descripcion)
          VALUES (?,?,?,?,?,?)`).bind(at, f.item_id, f.diferencia, f.arqueo, f.zoho, `Resultados de inventario — conteo del ${fecha} (Arqueo)`)));
        return json({ creados: filas.length });
      }
      if (p === '/api/ajuste' && request.method === 'POST') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        await env.DB.prepare('UPDATE ajuste SET estado = ?, aplicado_por = ?, aplicado_at = ? WHERE id = ?')
          .bind('aplicado', yo.email, ahora(), ent(cuerpo.id)).run();
        return json({ ok: true });
      }
      if (p === '/api/ajustes.csv') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        const rows = await all(env, `SELECT a.*, s.sku, s.nombre FROM ajuste a JOIN sku s ON s.item_id = a.item_id
          WHERE a.estado IN ('pendiente','reabierto') ORDER BY s.nombre`);
        const csv = ['SKU,Vino,Zoho,Arqueo,Ajuste,Descripcion']
          .concat(rows.map((r) => `"${esc(r.sku)}","${esc(r.nombre)}",${r.zoho},${r.arqueo},${r.botellas > 0 ? '+' : ''}${r.botellas},"${esc(r.descripcion)}"`)).join('\n');
        return new Response('﻿' + csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="ajustes-arqueo-${hoyEn(env.TZ)}.csv"` } });
      }

      // ---- differences that arrived with nobody to explain them (counted offline) ----
      if (p === '/api/por-explicar') {
        return json({ lineas: await all(env, `SELECT l.id, l.item_id, l.contado, l.esperado, l.variacion, l.surtido, s.nombre, c.ov, c.cliente, c.tipo,
            c.usuario, COALESCE(c.tomado_at, c.cerrado_at) AS tomado_at
          FROM conteo_linea l JOIN conteo c ON c.id = l.conteo_id JOIN sku s ON s.item_id = l.item_id
          WHERE l.por_explicar = 1 ${yo.admin ? '' : 'AND c.usuario = ?'} ORDER BY l.id DESC LIMIT 100`, ...(yo.admin ? [] : [yo.email])) });
      }
      if (p === '/api/explicar' && request.method === 'POST') {
        const l = await one(env, `SELECT l.*, c.usuario FROM conteo_linea l JOIN conteo c ON c.id = l.conteo_id WHERE l.id = ? AND l.por_explicar = 1`, ent(cuerpo.id));
        if (!l) return mal('Esa diferencia ya está explicada', 404);
        if (!yo.admin && l.usuario !== yo.email) return mal('Solo quien contó o un supervisor', 403);
        const motivo = txt(cuerpo.motivo, 60), foto = txt(cuerpo.foto, 200), nota = txt(cuerpo.nota, 300);
        if (!MOTIVOS.includes(motivo)) return mal('Falta el motivo');
        if (semaforo(l.variacion, l.contado, await ajustesApp(env)) === 'rojo' && !foto) return mal('Una diferencia de este tamaño necesita foto');
        await env.DB.batch([
          env.DB.prepare('UPDATE conteo_linea SET motivo = ?, nota = ?, foto = ?, por_explicar = 0 WHERE id = ?').bind(motivo, nota, foto, l.id),
          env.DB.prepare(`UPDATE movimiento SET motivo = ?, nota = ?, foto = ? WHERE conteo_id = ? AND item_id = ? AND tipo = 'ajuste_conteo' AND motivo = ''`)
            .bind(motivo, nota, foto, l.conteo_id, l.item_id),
        ]);
        return json({ ok: true });
      }

      // ---- bottles Zoho holds apart: its stock and what it says is available for sale disagree ----
      if (p === '/api/apartadas') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        const filas = await all(env, `SELECT z.item_id, s.nombre, z.stock, z.disponible, z.stock - z.disponible AS apartadas, z.fecha, s.contado_at,
            COALESCE(v.botellas, 0) AS arqueo
          FROM zoho_snapshot z JOIN sku s ON s.item_id = z.item_id LEFT JOIN saldo v ON v.item_id = z.item_id
          WHERE z.fecha = (SELECT MAX(fecha) FROM zoho_snapshot) AND z.stock > z.disponible ORDER BY apartadas DESC`);
        return json({ filas: filas.map((f) => ({ ...f, stock: Math.round(f.stock), disponible: Math.round(f.disponible), apartadas: Math.round(f.apartadas) })) });
      }

      // ---- phantom OVs ----
      if (p === '/api/sin-conteo') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        return json({ casos: await all(env, `SELECT * FROM sin_conteo WHERE estado = 'abierta' ORDER BY factura_at DESC LIMIT 100`) });
      }
      if (p === '/api/sin-conteo/cerrar' && request.method === 'POST') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        const estado = cuerpo.estado === 'no_aplica' ? 'no_aplica' : 'resuelta';
        await env.DB.prepare(`UPDATE sin_conteo SET estado = ?, resuelto_por = ?, resuelto_at = ?, nota = ? WHERE ov = ?`)
          .bind(estado, yo.email, ahora(), txt(cuerpo.nota, 200), txt(cuerpo.ov, 40)).run();
        return json({ ok: true });
      }

      if (p === '/api/fantasmas') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        return json({ fantasmas: await all(env, `SELECT * FROM fantasma WHERE estado = 'abierta' ORDER BY botellas DESC LIMIT 200`) });
      }

      // ---- photos ----
      if (p === '/api/foto' && request.method === 'POST') {
        if (!yo.almacen) return mal('Solo almacén y supervisores', 403);
        if (!env.FOTOS) return mal('Falta el bucket de fotos', 503);
        const buf = await request.arrayBuffer();
        if (!buf.byteLength || buf.byteLength > 6_000_000) return mal('Foto vacía o muy grande');
        const key = `${hoyEn(env.TZ)}/${crypto.randomUUID()}.jpg`;
        await env.FOTOS.put(key, buf, { httpMetadata: { contentType: request.headers.get('content-type') || 'image/jpeg' } });
        return json({ foto: key });
      }
      if (p.startsWith('/api/foto/')) {
        if (!env.FOTOS) return mal('Sin fotos', 404);
        const o = await env.FOTOS.get(p.slice('/api/foto/'.length));
        if (!o) return mal('No existe', 404);
        return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'image/jpeg', 'cache-control': 'private, max-age=86400' } });
      }

      // ---- admin ----
      if (p === '/api/sync' && request.method === 'POST') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        return json(await sincroniza(env));
      }
      if (p === '/api/cfg' && request.method === 'POST') {
        if (!yo.admin) return mal('Solo supervisores', 403);
        const permitidas = ['base_cerrada', 'tol_ambar', 'tol_rojo', 'tol_pct', 'dias_rotacion', 'dias_rotacion_top', 'plan_inicio', 'plan_semanas'];
        const clave = txt(cuerpo.clave, 40);
        if (!permitidas.includes(clave)) return mal('Clave inválida');
        await env.DB.prepare('INSERT INTO ajustes_app (clave, valor) VALUES (?,?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor')
          .bind(clave, txt(cuerpo.valor, 20)).run();
        return json({ ok: true });
      }

      return mal('No existe', 404);
    } catch (e) {
      console.log('arqueo', String((e && e.stack) || e));
      return mal(String((e && e.message) || e), 500);
    }
  },

  async scheduled(_event, env, ctx) { ctx.waitUntil(cron(await withHubSecret(env))); },
};
