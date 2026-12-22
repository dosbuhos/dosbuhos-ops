// Spark Equipo — the sales team's numbers on their phone: weekly pace, follow-ups, sales, zones and effectiveness.
// Served behind the Hub at /spark/. Reads a daily copy of the CRM sheet and of Zoho; all figures come from src/calc.js.
import { soloCRM } from './directorio.js';
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { puerta } from './previa.js';
import { leadsAbiertos, anotarEnPulso, duenoDe, nuevoLead } from './leads.js';
import { build, paraVer, soloSuyo, hoyEn, GENTE, PERSONAS, CASA, VENDEDORES, norm, esInterno, deEric, vendedorDe, masDias, conciliador, PLAN_GENTE, EVENTO_TOPE, BOTELLA_MUESTRA } from './calc.js';
import { sugerir } from './ai.js';
import { syncZoho, syncLineas, syncContactos } from './zoho.js';
import { syncSheet, sheetEmail, subeApp, TAB_DE, COLUMNAS } from './sheets.js';
import zonasCfg from './data/zonas.json';
import prospectos from './data/prospectos.json';
import aliasSeed from './data/alias.json';
import cobranzaArchivo from './data/cobranza.json';
import presupuesto from './data/presupuesto.json';
import prospCarlos from './data/prospeccion_carlos.json';
import usa from './data/usa.json';
import { encuestaPublica } from './encuesta.js';
import { resumenDiario } from './resumen.js';
import { calificaSemana } from './calidad.js';
import { resumenSemanal, puntosJunta, secreto } from './semanal.js';
import { buscaCuenta } from './correos.js';
import { correoVendedor, lectura, hechos, temperatura, termometro, logrosCorreo } from './equipo.js';
import { diff, NO_VENTA, APLICA_AJUSTE, enDuda, estadoRev, TIPOS_REV, REVISION_DIAS } from './calc.js';
import { cierreDe, REGLA_DESDE, AJUSTE_DESDE, SEMANAL_MES, semanaDe, mesSemanal, lunesDe, sumaDias } from '../public/regla.js';
import { estimados } from '../public/estima.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const setMeta = (env, k, v) => env.DB.prepare('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, String(v)).run();

// Who is asking. Fails closed: without HUB_SECRET nothing private is served (the workers.dev address is public).
async function quien(request, env) {
  let who = null;
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) who = { email: env.DEV_USER, name: 'Dev', hubAdmin: env.DEV_ADMIN !== '0' };
  else if (env.HUB_SECRET) who = await hubUser(request, env);
  if (!who) return null;
  const email = who.email.toLowerCase();
  const p = await env.DB.prepare('SELECT persona, rol FROM people WHERE email = ?').bind(email).first();
  const admin = !!who.hubAdmin || (env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).includes(email) || p?.rol === 'admin';
  return { email, nombre: who.name || email, admin, dueno: !!who.hubAdmin, persona: p?.persona || null };
}

async function modelo(env, conActividad) {
  const all = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
  const [activity, orders, invoices, alias] = await Promise.all([
    all('SELECT * FROM activity'), all('SELECT * FROM orders'), all('SELECT * FROM invoices'), all('SELECT * FROM alias')]);
  // Time the reps corrected on sheet rows (kept apart because the sheet copy is replaced on every sync).
  const tiempos = new Map((await all('SELECT * FROM tiempos')).map((t) => [`${t.persona}|${t.fecha}|${t.clave}|${t.actividad}`, t.minutos]));
  for (const r of activity) if (!r.minutos) { const t = tiempos.get(`${r.persona}|${r.fecha}|${norm(r.cuenta)}|${r.actividad || ''}`); if (t) r.minutos = t; }
  // Export orders are keyed in Zoho in US dollars with 0% tax, but the Zoho record says MXN at rate 1 (their terms read
  // "Precios expresados en dólares americanos"). Turn them into pesos here. Every screen divides totals by 1.4674 to drop
  // IEPS and IVA, so the peso amount is grossed up by the same factor to come out right after that division.
  const usd = Number(env.USD_MXN) || 17.5;
  for (const o of orders) if (deEric(o.cliente)) { o.usd = o.total; o.total = o.total * usd * 1.4674; if (o.saldo) o.saldo = o.saldo * usd * 1.4674; }
  // Sales credited to someone other than the salesperson on the Zoho order: a single order, or every order of an account.
  const asig = await all('SELECT * FROM asignaciones'), porOrden = new Map(asig.filter((a) => a.tipo === 'orden').map((a) => [a.clave, a.vendedor])), porCuenta = new Map(asig.filter((a) => a.tipo === 'cuenta').map((a) => [norm(a.clave), a.vendedor]));
  for (const o of orders) { const v = porOrden.get(o.numero) || porCuenta.get(norm(o.cliente)); if (v) { o.vendedor_zoho = o.vendedor; o.vendedor = v; } }
  for (let i = orders.length - 1; i >= 0; i--) if (orders[i].vendedor === NO_VENTA) orders.splice(i, 1);   // not a sale: out of every figure
  // Orders that may not be a sale (see enDuda in calc.js): listed for review, and out of the sales figures until someone
  // says they are a sale. Receivables keep them unless they turned out not to be a sale.
  const notas = new Map((await all('SELECT * FROM revisiones')).map((r) => [r.numero, r])), hoyRev = hoyEn(env.TZ), revision = [], sinCobro = new Set(), todas = orders.slice();
  for (let i = orders.length - 1; i >= 0; i--) { const o = orders[i], r = notas.get(o.numero), motivo = enDuda(o, hoyRev);
    if (!motivo && !r) continue;
    const e = estadoRev(r);
    revision.push({ numero: o.numero, fecha: o.fecha, cliente: o.cliente, vendedor: deEric(o.cliente) ? CASA : vendedorDe(o.vendedor) || 'Sin vendedor', total: o.total, motivo: motivo || 'Revisado', estado: e.estado, tipo: e.tipo, cuenta: e.cuenta,
      nota: r?.nota || '', anoto: r?.anoto || '', anotado: r?.anotado || '', dijo: r?.tipo || '', verifico: r?.verifico || '', verificado: r?.verificado || '', nota_conta: r?.nota_conta || '' });
    if (!e.cobrar) sinCobro.add(o.numero);
    if (!e.cuenta) orders.splice(i, 1);
  }
  const cobrables = todas.filter((o) => !sinCobro.has(o.numero));
  // No invoice copy (the Zoho token can't read invoices): a sales order stands in for its invoice, dated as the order.
  // Every order that is not void or draft counts, invoiced or not: counting only invoiced ones made the current year look
  // worse than last year, whose orders are all invoiced by now.
  const inv = invoices.length ? invoices : orders.filter((o) => !['void', 'draft'].includes(o.estado))
    .map((o) => ({ id: o.id, fecha: o.fecha, cliente_id: o.cliente_id, cliente: o.cliente, vendedor: o.vendedor, total: o.total, estado: o.estado }));
  // Distributor scouting: the copy of the sheet's "Distribuidores" tab; until the first sync, the list imported from Carlos's file.
  const zonaDe = (n) => { const k = norm(n); const z = zonasCfg.zonas.find((x) => k && (norm(x.nombre).startsWith(k) || k.startsWith(norm(x.nombre).split(' (')[0]))); return z ? z.zona : ''; };
  const hoja = (await all('SELECT * FROM distribuidores')).map((d) => ({ ...d, zona: zonaDe(d.zona), comentarios: d.siguiente, status: /^rechaz/i.test(d.estado) ? d.motivo || d.status : d.status,
    grupo: /^rechaz/i.test(d.estado) ? 'Rechazada' : /^catalog/i.test(d.estado) ? 'Catalogado' : /^por contactar/i.test(d.estado) || !d.estado ? 'Por contactar' : 'En proceso' })).filter((d) => d.zona);
  // Accounts created in Spark join the prospect list of their zone until they buy.
  const nuevas = (await all("SELECT * FROM cuentas WHERE origen = 'app'")).filter((c) => zonasCfg.zonas.some((z) => z.zona === c.zona))
    .map((c) => ({ zona: c.zona, nombre: c.nombre, tipo: c.tipo || 'Prospecto', ciudades: [c.ciudad, c.estado].filter(Boolean).join(', '), razon: '', estado: 'Prospecto del equipo', fuente: '', claves: norm(c.nombre),
      nueva: true, contacto: c.contacto, telefono: c.telefono, email: c.email, vendedor: c.vendedor }));
  const m = build({ activity, orders, invoices: inv, alias, zonasCfg, prospectos: [...prospectos, ...nuevas], distribuidores: hoja.length ? hoja : prospCarlos, hoy: hoyEn(env.TZ) });
  m.dist_fuente = hoja.length ? 'hoja' : 'archivo'; m.crm_hoja = env.CRM_SHEET_ID;
  // What the new app's estimates rest on (the season, what a client of each kind buys, the chance of each stage), reckoned on
  // the whole company before a rep's model is cut to their own rows, so everybody reads the same figures.
  m.estimados = estimados(m);
  m.asignaciones = asig;
  m.revision = revision.sort((a, b) => (a.fecha < b.fecha ? 1 : -1)); m.reglas_revision = { dias: REVISION_DIAS, tipos: TIPOS_REV };
  // Receivables straight from Zoho: invoiced sales orders with a balance. Due date is taken as 30 days after the order
  // (the usual terms); the invoice's own due date needs invoice access the Zoho token does not have.
  if (cobrables.some((o) => o.saldo != null)) m.por_cobrar = cobrables.filter((o) => o.saldo > 0.5 && o.estado !== 'void' && ['invoiced', 'partially_invoiced'].includes(o.facturacion) && !esInterno(o.cliente))
    .map((o) => ({ fecha: o.fecha, vence: masDias(o.fecha, 30), factura: o.numero, cliente: o.cliente, saldo: Math.round(o.saldo * 100) / 100, vendedor: deEric(o.cliente) ? CASA : vendedorDe(o.vendedor) || 'Sin vendedor', pronostico: 0, comentario: '' }));
  return conActividad ? { m, activity } : m;
}

async function sync(env, what, opts) {
  const out = {};
  if ((await env.DB.prepare('SELECT COUNT(*) n FROM alias').first()).n === 0) {
    await env.DB.batch(aliasSeed.map((a) => env.DB.prepare('INSERT OR IGNORE INTO alias (cliente, claves, nota) VALUES (?,?,?)').bind(a.cliente, a.claves, a.nota || '')));
  }
  for (const [name, fn] of [['hoja', syncSheet], ['zoho', syncZoho], ['lineas', (e, o) => syncLineas(e, (o && o.n) || 25)], ['contactos', syncContactos], ['correos', (e, o) => syncCorreos(e, (o && o.n) || 12)]]) {
    if (what && what !== name) continue;
    try { out[name] = await fn(env, opts); await setMeta(env, 'sync_' + name, JSON.stringify({ at: new Date().toISOString(), ok: !out[name].skipped, ...out[name] })); }
    catch (e) { out[name] = { error: String(e.message || e) }; await setMeta(env, 'sync_' + name, JSON.stringify({ at: new Date().toISOString(), ok: false, error: out[name].error })); }
  }
  // Claude's suggested next steps, from the notes just synced. A few accounts per run; the rest follow on the next runs.
  if (!what || what === 'ia') {
    try { const { m, activity } = await modelo(env, true); out.ia = await sugerir(env, m, activity); await setMeta(env, 'sync_ia', JSON.stringify({ at: new Date().toISOString(), ok: !out.ia.skipped, ...out.ia })); }
    catch (e) { out.ia = { error: String(e.message || e) }; await setMeta(env, 'sync_ia', JSON.stringify({ at: new Date().toISOString(), ok: false, error: out.ia.error })); }
  }
  return out;
}

// The id of the deployed version (version metadata binding). Empty in a setup without the binding: the app then shows no notice.
const version = (env) => (env.VERSION && env.VERSION.id) || '';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), p = url.pathname;
    // Client survey: public, no sign-in. The link carries a random token.
    if (p.startsWith('/e/')) return encuestaPublica(request, env, p.slice(3).replace(/\/$/, ''));
    // The app is the redesign under /n/; / sends there and keeps today's app at /?hoy=1 for two weeks (src/previa.js).
    if (p === '/' || p === '/index.html' || p === '/n' || p === '/n/' || p === '/n/index.html') return puerta(request, env, p);
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(request);
    env = await withHubSecret(env);   // HUB_SECRET from the Secrets Store
    const yo = await quien(request, env);
    if (!yo) return json({ error: 'Entra por el Hub: apps.dosbuhos.com' }, 401);
    if (!yo.admin && !yo.persona) return json({ error: 'Tu correo todavía no está ligado a un vendedor. Pídele a Eric que te dé de alta en Ajustes.', yo }, 403);

    // Which deployment is answering: an open tab compares it with the one it loaded and offers to reload.
    if (p === '/api/version' && request.method === 'GET') return json({ v: version(env) });
    if (p === '/api/data' && request.method === 'GET') return json(await datos(env, yo));
    // The QR card's photo library (hola.dosbuhos.com/press/library), for Recursos → Materiales y fotos: [{ es, items: [[thumb, full]] }].
    // The card serves it without CORS, so it comes through here; the edge keeps it an hour.
    if (p === '/api/fotos' && request.method === 'GET') {
      const r = await fetch('https://hola.dosbuhos.com/press/library/gallery.json', { cf: { cacheTtl: 3600, cacheEverything: true } });
      if (!r.ok) return json({ error: 'No se pudo leer la galería.' }, 502);
      const G = await r.json();
      return json((Array.isArray(G) ? G : []).map((c) => ({ es: String(c.es || c.en || ''), items: (c.items || []).filter((x) => Array.isArray(x) && x.length > 1).map(([t, f]) => [String(t), String(f)]) })));
    }
    // Original document of a promotion. The team only reaches files of promotions marked visible.
    if (p.startsWith('/api/archivo/') && request.method === 'GET') {
      const id = Number(p.split('/')[3]) || 0;
      const f = await env.DB.prepare('SELECT a.nombre, a.mime, a.datos, (SELECT MAX(visible) FROM promociones WHERE archivo_id = a.id) AS visible FROM archivos a WHERE a.id = ?').bind(id).first();
      if (!f || (!yo.admin && !f.visible)) return json({ error: 'No existe ese documento' }, 404);
      return new Response(new Uint8Array(f.datos), { headers: { 'content-type': f.mime, 'content-disposition': `inline; filename="${f.nombre.replace(/[^\w. -]/g, '_')}"`, 'cache-control': 'private, max-age=300' } });
    }
    const cuerpo = async () => request.json().catch(() => ({})), txt = (v, n = 300) => String(v ?? '').trim().slice(0, n), HOY = hoyEn(env.TZ);
    const quienEs = (b) => (yo.admin && PERSONAS.includes(b.persona) ? b.persona : yo.persona);
    // A contact logged in the app. Kept apart from the sheet copy (origen 'app'), so a sheet sync never removes it.
    if (p === '/api/actividad' && request.method === 'POST') {
      const b = await cuerpo(), persona = quienEs(b);
      if (!persona) return json({ error: 'Elige a nombre de quién se registra' }, 400);
      if (!txt(b.cuenta) || !txt(b.resultado, 2000)) return json({ error: 'Faltan la cuenta y lo que pasó' }, 400);
      const fecha = /^\d{4}-\d\d-\d\d$/.test(b.fecha || '') && b.fecha <= HOY ? b.fecha : HOY, prox = /^\d{4}-\d\d-\d\d$/.test(b.proximo || '') ? b.proximo : '';
      await env.DB.prepare("INSERT INTO activity (persona, fecha, zona, cuenta, tipo, actividad, medio, etapa, contacto, telefono, resultado, siguiente_paso, proximo, minutos, botellas_mes, registrado, origen) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'app')")
        .bind(persona, fecha, txt(b.zona, 40), txt(b.cuenta, 120), txt(b.tipo, 40), txt(b.actividad, 40) || 'Seguimiento', txt(b.medio, 40), txt(b.etapa, 40), txt(b.contacto, 120), txt(b.telefono, 120), txt(b.resultado, 2000), txt(b.siguiente_paso, 500), prox,
          Number(b.minutos) > 0 ? Math.min(600, Math.round(Number(b.minutos))) : null, Number(b.botellas_mes) > 0 ? Math.round(Number(b.botellas_mes)) : null, HOY).run();
      if (b.pausa === 'si' || b.pausa === 'no') await ponPausa(env, txt(b.cuenta, 120), b.pausa === 'si', HOY, yo.nombre || yo.email);
      ctx.waitUntil(subeApp(env).catch(() => {}));   // also into the rep's tab of the CRM sheet (retried at each sync if it fails)
      return json({ ok: true });
    }
    // A contact corrected after it was logged (Carlos, 22 Dec: once saved there was no way back to fix it). The row is found by
    // who, day, account and the start of its note (ids change at each sheet sync); it is rewritten here and, when it is already in
    // the rep's CRM tab, on its row there too, so the next sync does not bring the old text back. Only the person's own contacts
    // of the last 30 days (Dirección: anyone's).
    if (p === '/api/actividad/corregir' && request.method === 'POST') {
      const b = await cuerpo(), persona = quienEs(b), a = b.antes || {}, c = b.cambios || {};
      if (!persona || (!yo.admin && b.persona && b.persona !== yo.persona)) return json({ error: 'Solo puedes corregir tus propios contactos' }, 403);
      if (!/^\d{4}-\d\d-\d\d$/.test(a.fecha || '') || !txt(a.cuenta)) return json({ error: 'Falta qué contacto corregir' }, 400);
      if (a.fecha < sumaDias(HOY, -30)) return json({ error: 'Solo se corrigen contactos de los últimos 30 días' }, 400);
      const r = await env.DB.prepare('SELECT rowid AS rid, * FROM activity WHERE persona = ? AND fecha = ? AND cuenta = ? AND substr(resultado, 1, 60) = substr(?, 1, 60) ORDER BY rowid DESC LIMIT 1')
        .bind(persona, a.fecha, txt(a.cuenta, 120), txt(a.resultado, 2000)).first();
      if (!r) return json({ error: 'Ese contacto ya no está igual; abre la cuenta otra vez' }, 404);
      const n = { ...r };
      if (c.fecha !== undefined) { if (!/^\d{4}-\d\d-\d\d$/.test(c.fecha) || c.fecha > HOY) return json({ error: 'La fecha no puede ser después de hoy' }, 400); n.fecha = c.fecha; }
      if (c.proximo !== undefined) { if (c.proximo && (!/^\d{4}-\d\d-\d\d$/.test(c.proximo) || c.proximo < n.fecha)) return json({ error: 'El próximo contacto va después del contacto' }, 400); n.proximo = c.proximo || ''; }
      if (c.resultado !== undefined) { if (!txt(c.resultado, 2000)) return json({ error: 'Falta qué pasó' }, 400); n.resultado = txt(c.resultado, 2000); }
      for (const k of ['siguiente_paso', 'actividad', 'medio']) if (c[k] !== undefined) n[k] = txt(c[k], k === 'siguiente_paso' ? 500 : 40);
      const enHoja = r.origen === 'hoja' || r.en_hoja;
      if (enHoja) {
        if (!r.fila || !env.SHEETS_W || !env.SHEETS_W.update) return json({ error: 'Este contacto ya está en tu hoja del CRM; corrígelo ahí por hoy' }, 409);
        try { await env.SHEETS_W.update(env.CRM_SHEET_ID, TAB_DE[persona], r.fila, COLUMNAS.map((k) => n[k] ?? ''), { cuenta: r.cuenta }); }
        catch (e) { return json({ error: 'No se pudo corregir en la hoja del CRM: ' + String(e.message || e) }, 502); }
      }
      await env.DB.prepare('UPDATE activity SET fecha = ?, resultado = ?, siguiente_paso = ?, proximo = ?, actividad = ?, medio = ? WHERE rowid = ?')
        .bind(n.fecha, n.resultado, n.siguiente_paso, n.proximo, n.actividad, n.medio, r.rid).run();
      return json({ ok: true, en_hoja: !!enHoja });
    }
    // Time a contact really took (corrects the estimate).
    if (p === '/api/tiempo' && request.method === 'POST') {
      const b = await cuerpo(), persona = yo.admin && PERSONAS.includes(b.persona) ? b.persona : yo.persona, min = Math.round(Number(b.minutos));
      if (!persona || (!yo.admin && b.persona && b.persona !== yo.persona)) return json({ error: 'Solo puedes corregir tus propios contactos' }, 403);
      if (!(min > 0 && min <= 600) || !/^\d{4}-\d\d-\d\d$/.test(b.fecha || '') || !txt(b.cuenta)) return json({ error: 'Pon los minutos (1 a 600)' }, 400);
      await env.DB.prepare('INSERT INTO tiempos (persona, fecha, clave, actividad, minutos) VALUES (?,?,?,?,?) ON CONFLICT(persona, fecha, clave, actividad) DO UPDATE SET minutos = excluded.minutos').bind(persona, b.fecha, norm(b.cuenta), txt(b.actividad, 40), min).run();
      await env.DB.prepare("UPDATE activity SET minutos = ? WHERE origen = 'app' AND persona = ? AND fecha = ? AND cuenta = ? AND actividad = ?").bind(min, persona, b.fecha, txt(b.cuenta, 120), txt(b.actividad, 40)).run();
      return json({ ok: true });
    }
    // What someone adds or corrects about an account (contact details, by-the-glass, stage).
    // A new account: a prospect that is not in Zoho yet. Needs a name, a zone and a way to reach someone there.
    if (p === '/api/cuenta/nueva' && request.method === 'POST') {
      const b = await cuerpo(), nombre = txt(b.nombre, 160), persona = quienEs(b) || (yo.admin ? CASA : null);
      if (!nombre) return json({ error: 'Falta el nombre de la cuenta' }, 400);
      if (!zonasCfg.zonas.some((z) => z.zona === b.zona)) return json({ error: 'Elige la zona' }, 400);
      if (!txt(b.telefono) && !txt(b.email)) return json({ error: 'Pon al menos un teléfono o un correo del contacto' }, 400);
      const ya = await env.DB.prepare('SELECT nombre FROM cuentas WHERE clave = ?').bind(norm(nombre)).first();
      if (ya) return json({ error: `Ya existe la cuenta "${ya.nombre}". Elígela de la lista.` }, 409);
      await env.DB.prepare(`INSERT INTO cuentas (clave, nombre, contacto, puesto, email, telefono, ciudad, estado, tipo, notas, zona, vendedor, origen, creado, actualizado, por) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'app',?,?,?)`)
        .bind(norm(nombre), nombre, txt(b.contacto, 120), txt(b.puesto, 80), txt(b.email, 160), txt(b.telefono, 80), txt(b.ciudad, 80), txt(b.estado, 60), txt(b.tipo, 60), txt(b.notas, 1000), b.zona, persona || '', HOY, HOY, yo.nombre || yo.email).run();
      return json({ ok: true });
    }
    // What a place that does not buy yet could be worth a year: said by whoever carries it, or by Dirección. No value (or zero) goes back to Spark's estimate.
    if (p === '/api/cuenta/valor' && request.method === 'POST') {
      const b = await cuerpo(), nombre = txt(b.nombre, 160), valor = Math.round(Number(b.valor) || 0), clave = norm(nombre);
      if (!clave) return json({ error: 'Falta el nombre de la cuenta' }, 400);
      if (valor < 0 || valor > 50000000) return json({ error: 'Ese valor no parece el de una cuenta en un año' }, 400);
      if (!yo.admin) { const c = await env.DB.prepare('SELECT vendedor FROM cuentas WHERE clave = ?').bind(clave).first(); if (c && c.vendedor && c.vendedor !== yo.persona) return json({ error: 'Esta cuenta es de ' + c.vendedor }, 403); }
      if (!valor) await env.DB.prepare('DELETE FROM valores WHERE clave = ?').bind(clave).run();
      else await env.DB.prepare('INSERT INTO valores (clave, nombre, valor, nota, por, fecha) VALUES (?,?,?,?,?,?) ON CONFLICT(clave) DO UPDATE SET nombre = excluded.nombre, valor = excluded.valor, nota = excluded.nota, por = excluded.por, fecha = excluded.fecha')
        .bind(clave, nombre, valor, txt(b.nota, 400), yo.nombre || yo.email, HOY).run();
      return json({ ok: true });
    }
    if (p === '/api/cuenta' && request.method === 'POST') {
      const b = await cuerpo(), nombre = txt(b.nombre, 160);
      if (!nombre) return json({ error: 'Falta el nombre de la cuenta' }, 400);
      const copeo = ['si', 'propuesto', 'no', ''].includes(b.copeo) ? b.copeo : '';
      await env.DB.prepare(`INSERT INTO cuentas (clave, nombre, contacto, puesto, email, telefono, ciudad, estado, tipo, notas, copeo, copeo_vino, fase, botellas_mes, actualizado, por, carta) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(clave) DO UPDATE SET nombre=excluded.nombre, contacto=excluded.contacto, puesto=excluded.puesto, email=excluded.email, telefono=excluded.telefono, ciudad=excluded.ciudad, estado=excluded.estado, tipo=excluded.tipo, notas=excluded.notas,
          copeo=excluded.copeo, copeo_vino=excluded.copeo_vino, fase=excluded.fase, botellas_mes=excluded.botellas_mes, actualizado=excluded.actualizado, por=excluded.por, carta=excluded.carta`)
        .bind(norm(nombre), nombre, txt(b.contacto, 120), txt(b.puesto, 80), txt(b.email, 160), txt(b.telefono, 80), txt(b.ciudad, 80), txt(b.estado, 60), txt(b.tipo, 60), txt(b.notas, 1000), copeo, txt(b.copeo_vino, 120), txt(b.fase, 40),
          Number(b.botellas_mes) > 0 ? Math.round(Number(b.botellas_mes)) : null, HOY, yo.nombre || yo.email, txt(b.carta, 600)).run();
      if (b.pausa === 'si' || b.pausa === 'no') await ponPausa(env, nombre, b.pausa === 'si', HOY, yo.nombre || yo.email);
      return json({ ok: true });
    }
    // A new survey link for a client. The rep sends it from their own phone.
    if (p === '/api/encuestas' && request.method === 'POST') {
      const b = await cuerpo(), cliente = txt(b.cliente, 160), persona = quienEs(b) || 'Eric';
      if (!cliente) return json({ error: 'Falta el cliente' }, 400);
      const token = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
      await env.DB.prepare('INSERT INTO encuestas (token, cliente, clave, persona, creada) VALUES (?,?,?,?,?)').bind(token, cliente, norm(cliente), persona, HOY).run();
      return json({ ok: true, token, url: `${env.SURVEY_ORIGIN || 'https://spark-equipo.dos-buhos.workers.dev'}/e/${token}` });
    }
    // A collection follow-up: what was said and when they promised to pay.
    if (p === '/api/cobros' && request.method === 'POST') {
      const b = await cuerpo();
      if (!txt(b.cliente) || !txt(b.nota, 1000)) return json({ error: 'Faltan el cliente y la nota' }, 400);
      await env.DB.prepare('INSERT INTO cobros (cliente, factura, nota, promesa, monto, por, creado) VALUES (?,?,?,?,?,?,?)').bind(txt(b.cliente, 160), txt(b.factura, 40), txt(b.nota, 1000), /^\d{4}-\d\d-\d\d$/.test(b.promesa || '') ? b.promesa : '', Number(b.monto) > 0 ? Number(b.monto) : null, yo.nombre || yo.email, HOY).run();
      return json({ ok: true });
    }
    // Open questions: the person asked (or an admin) writes the answer.
    if (p === '/api/buzon/hecho' && request.method === 'POST') {
      const b = await cuerpo(), clave = txt(b.clave, 200);
      if (!clave) return json({ error: 'Falta la nota' }, 400);
      if (b.deshacer) await env.DB.prepare('DELETE FROM buzon_hechos WHERE email = ? AND clave = ?').bind(yo.email, clave).run();
      else await env.DB.prepare('INSERT OR IGNORE INTO buzon_hechos (email, clave, fecha) VALUES (?,?,?)').bind(yo.email, clave, hoyEn(env.TZ)).run();
      return json({ ok: true });
    }
    // The first time a person opens the Buzón, their questions and notes are marked as seen (when, and on what), for Dirección to know.
    if (p === '/api/buzon/visto' && request.method === 'POST') {
      if (yo.admin || !yo.persona) return json({ ok: true });
      const b = await request.json().catch(() => ({})), en = b.tel ? 'teléfono' : 'computadora', ya = new Date().toISOString();
      await env.DB.batch(['preguntas', 'notas'].map((t) => env.DB.prepare(`UPDATE ${t} SET vista = ?, vista_en = ? WHERE para = ? AND vista = ''`).bind(ya, en, yo.persona)));
      return json({ ok: true });
    }
    if (p === '/api/preguntas/responder' && request.method === 'POST') {
      const b = await request.json().catch(() => ({})), txt = String(b.respuesta || '').trim().slice(0, 2000);
      const q = await env.DB.prepare('SELECT * FROM preguntas WHERE id = ?').bind(Number(b.id) || 0).first();
      if (!q) return json({ error: 'Esa pregunta ya no existe' }, 404);
      if (!yo.admin && q.para !== yo.persona) return json({ error: 'Esta pregunta es para ' + q.para }, 403);
      if (!txt) return json({ error: 'Escribe la respuesta' }, 400);
      await env.DB.prepare('UPDATE preguntas SET respuesta = ?, respondio = ?, respondida = ? WHERE id = ?').bind(txt, yo.email, hoyEn(env.TZ), q.id).run();
      return json({ ok: true });
    }
    // Month-end close of the 48-hour rule. Carlos applies it (or the owner): the figures of a finished month are frozen with
    // the late contacts behind them. Months before the rule adjusts pay are dry runs and can be run again; a real close stays.
    if (p === '/api/cierre' && request.method === 'POST') {
      const b = await cuerpo(), mes = String(b.mes || '');
      if (!yo.dueno && yo.persona !== APLICA_AJUSTE) return json({ error: `El ajuste lo aplica ${APLICA_AJUSTE}` }, 403);
      if (!/^\d{4}-\d\d$/.test(mes) || mes < REGLA_DESDE.slice(0, 7) || mes >= HOY.slice(0, 7)) return json({ error: 'Solo se cierra un mes que ya terminó' }, 400);
      const ensayo = mes < AJUSTE_DESDE ? 1 : 0, ya = await env.DB.prepare('SELECT ensayo FROM cierres WHERE mes = ? LIMIT 1').bind(mes).first();
      if (ya && !ya.ensayo) return json({ error: 'Ese mes ya está cerrado. Si un registro estaba mal, Dirección lo reabre.' }, 409);
      const m = await modelo(env);
      if (mes >= SEMANAL_MES) {
        // The weekly rule: 5% off the month's commission per week not up to date, at most 20%. Every week of the month must be over.
        const cong = await congeladas(env), M = GENTE.map((g) => [g, mesSemanal(m.contactos, m.seguimiento, cong, g, mes, HOY)]);
        if (M.some(([, x]) => !x.completo)) return json({ error: 'Falta que termine la última semana del mes (cierra el lunes siguiente).' }, 400);
        await env.DB.batch(M.map(([g, x]) => env.DB.prepare('INSERT INTO cierres (mes, persona, contactos, tarde, pct, ajuste, detalle, ensayo, aplicado, aplico) VALUES (?,?,?,?,?,?,?,0,?,?) ON CONFLICT(mes, persona) DO UPDATE SET contactos = excluded.contactos, tarde = excluded.tarde, pct = excluded.pct, ajuste = excluded.ajuste, detalle = excluded.detalle, ensayo = 0, aplicado = excluded.aplicado, aplico = excluded.aplico')
          .bind(mes, g, x.juzgadas, x.malas, x.juzgadas ? Math.round((x.juzgadas - x.malas) / x.juzgadas * 100) : null, x.ajuste,
            JSON.stringify(x.semanas.filter((w) => !w.al_dia).map((w) => ({ semana: w.semana, razones: w.razones }))), HOY, yo.nombre || yo.email)));
        return json({ ok: true, ensayo: false });
      }
      await env.DB.batch(GENTE.map((g) => { const c = cierreDe(m.contactos, g, mes);
        return env.DB.prepare('INSERT INTO cierres (mes, persona, contactos, tarde, pct, ajuste, detalle, ensayo, aplicado, aplico) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(mes, persona) DO UPDATE SET contactos = excluded.contactos, tarde = excluded.tarde, pct = excluded.pct, ajuste = excluded.ajuste, detalle = excluded.detalle, ensayo = excluded.ensayo, aplicado = excluded.aplicado, aplico = excluded.aplico')
          .bind(mes, g, c.n, c.tarde, c.pc, c.ajuste, JSON.stringify(c.tardios), ensayo, HOY, yo.nombre || yo.email); }));
      return json({ ok: true, ensayo: !!ensayo });
    }
    // A questioned order: whoever made it (or an admin) says what it is, with a note. Contabilidad confirms afterwards.
    if (p === '/api/revision' && request.method === 'POST') {
      const b = await cuerpo(), numero = txt(b.numero, 40), m = await modelo(env), r = m.revision.find((x) => x.numero === numero);
      if (!r) return json({ error: 'Ese pedido no está en revisión' }, 404);
      if (!yo.admin && r.vendedor !== yo.persona) return json({ error: 'Este pedido es de ' + r.vendedor }, 403);
      if (r.estado === 'verificado') return json({ error: 'Contabilidad ya lo verificó. Si está mal, Dirección lo reabre.' }, 409);
      if (!TIPOS_REV[b.tipo]) return json({ error: 'Elige qué es este pedido' }, 400);
      if (!txt(b.nota, 600)) return json({ error: 'Escribe una nota: a quién se le vendió o para qué salió el vino' }, 400);
      await env.DB.prepare('INSERT INTO revisiones (numero, tipo, nota, anoto, anotado) VALUES (?,?,?,?,?) ON CONFLICT(numero) DO UPDATE SET tipo = excluded.tipo, nota = excluded.nota, anoto = excluded.anoto, anotado = excluded.anotado')
        .bind(numero, b.tipo, txt(b.nota, 600), yo.nombre || yo.email, HOY).run();
      return json({ ok: true });
    }
    // The plan: whoever owns a commitment (or an admin) marks it done, with a note on what was delivered and where it shows.
    if (p === '/api/plan/hecho' && request.method === 'POST') {
      const b = await cuerpo(), c = await env.DB.prepare('SELECT * FROM compromisos WHERE id = ?').bind(Number(b.id) || 0).first();
      if (!c || (!c.visible && !yo.dueno)) return json({ error: 'No existe ese compromiso' }, 404);
      if (!yo.admin && c.persona !== yo.persona) return json({ error: 'Este compromiso es de ' + c.persona }, 403);
      if (b.deshacer) await env.DB.prepare("UPDATE compromisos SET estado = 'pendiente', hecho_fecha = '', hecho_por = '' WHERE id = ?").bind(c.id).run();
      else {
        if (!txt(b.nota, 1000)) return json({ error: 'Escribe qué quedó hecho y dónde se ve' }, 400);
        await env.DB.prepare("UPDATE compromisos SET estado = 'hecho', hecho_fecha = ?, hecho_por = ?, nota = ? WHERE id = ?").bind(HOY, yo.nombre || yo.email, txt(b.nota, 1000), c.id).run();
      }
      return json({ ok: true });
    }
    // Tasks: the person it belongs to (or an admin) closes it with a note of what came out of it, or reopens it.
    if (p === '/api/tareas/hecha' && request.method === 'POST') {
      const b = await cuerpo(), t = await env.DB.prepare('SELECT * FROM tareas WHERE id = ?').bind(Number(b.id) || 0).first();
      if (!t) return json({ error: 'No existe esa tarea' }, 404);
      if (!yo.admin && t.persona !== yo.persona) return json({ error: 'Esta tarea es de ' + t.persona }, 403);
      if (b.deshacer) await env.DB.prepare("UPDATE tareas SET estado = 'pendiente', hecha_fecha = '', hecha_por = '', nota = '' WHERE id = ?").bind(t.id).run();
      else {
        if (!txt(b.nota, 1000)) return json({ error: 'Escribe qué resultó' }, 400);
        await env.DB.prepare("UPDATE tareas SET estado = 'hecha', hecha_fecha = ?, hecha_por = ?, nota = ? WHERE id = ?").bind(HOY, yo.nombre || yo.email, txt(b.nota, 1000), t.id).run();
        // A task made from a lead: Pulso learns what came out of it, and the lead moves to "en contacto".
        if (t.lead) await anotarEnPulso(env, t.lead, { nota: `${t.persona} (Spark): ${txt(b.nota, 400)}`, quien: t.persona, estado: 'contactado' }).catch(() => {});
      }
      return json({ ok: true });
    }
    // Lo que pide Dirección, from the person's side: opening a task (Dirección sees when), asking for another date with why
    // (the date changes only when Dirección accepts it), and asking a question about it (Dirección answers on the task).
    // A note on a task (its person or Dirección) or on an account (anyone on the team). Notes are not CRM contacts.
    if ((p === '/api/notas/tarea' || p === '/api/notas/cuenta') && request.method === 'POST') {
      const b = await cuerpo(), texto = txt(b.texto, 6000), autor = yo.persona || (yo.dueno ? 'Eric' : yo.nombre || yo.email), ya = new Date().toISOString();
      if (!texto) return json({ error: 'Escribe la nota' }, 400);
      if (p === '/api/notas/tarea') {
        const t = await env.DB.prepare('SELECT id, persona FROM tareas WHERE id = ?').bind(Number(b.id) || 0).first();
        if (!t) return json({ error: 'No existe esa tarea' }, 404);
        if (!yo.admin && t.persona !== yo.persona) return json({ error: 'Esta tarea es de ' + t.persona }, 403);
        await env.DB.prepare('INSERT INTO notas_tarea (tarea, texto, persona, por, cuando) VALUES (?,?,?,?,?)').bind(t.id, texto, autor, yo.email || '', ya).run();
      } else {
        const cuenta = txt(b.cuenta, 200);
        if (!cuenta) return json({ error: 'Falta la cuenta' }, 400);
        await env.DB.prepare('INSERT INTO notas_cuenta (clave, cuenta, texto, persona, por, cuando) VALUES (?,?,?,?,?,?)').bind(norm(cuenta), cuenta, texto, autor, yo.email || '', ya).run();
      }
      return json({ ok: true });
    }
    if (p === '/api/tareas/pide' && request.method === 'POST') {
      const b = await cuerpo(), t = await env.DB.prepare('SELECT * FROM tareas WHERE id = ?').bind(Number(b.id) || 0).first(), ya = new Date().toISOString();
      if (!t) return json({ error: 'No existe esa tarea' }, 404);
      if (t.persona !== yo.persona) return json(b.vista ? { ok: true } : { error: 'Esta tarea es de ' + t.persona }, b.vista ? 200 : 403);
      if (b.vista) { if (!t.vista) await env.DB.prepare('UPDATE tareas SET vista = ? WHERE id = ?').bind(ya, t.id).run(); return json({ ok: true }); }
      if (b.fecha !== undefined) {
        const f = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '') ? b.fecha : '', motivo = txt(b.motivo, 400);
        if (!f || f <= HOY) return json({ error: 'Elige una fecha después de hoy' }, 400);
        if (!motivo) return json({ error: 'Di por qué necesitas otra fecha' }, 400);
        await env.DB.prepare('UPDATE tareas SET pide_fecha = ?, pide_motivo = ?, pide_cuando = ? WHERE id = ?').bind(f, motivo, ya, t.id).run();
        return json({ ok: true });
      }
      const q = txt(b.pregunta, 600);
      if (!q) return json({ error: 'Escribe tu pregunta' }, 400);
      await env.DB.prepare("UPDATE tareas SET pregunta = ?, pregunta_cuando = ?, respuesta = '', respuesta_cuando = '' WHERE id = ?").bind(q, ya, t.id).run();
      return json({ ok: true });
    }
    // A lead brought in by hand (a restaurant Eric visited, someone who asked at a tasting): it is added to Pulso, where the
    // leads live. Dirección says whose it is; a rep who can hold leads in Pulso adds his own.
    if (p === '/api/leads/nuevo' && request.method === 'POST') {
      const b = await cuerpo(), nombre = txt(b.nombre, 80), pide = txt(b.pide, 240), suyo = ['José Luis', 'Carlos'].includes(yo.persona) ? yo.persona : '';
      if (!yo.admin && !suyo) return json({ error: 'Pídele a Dirección que lo dé de alta' }, 403);
      if (!nombre || !pide) return json({ error: 'Falta quién es y qué busca' }, 400);
      const id = await nuevoLead(env, { nombre, pide, contacto: txt(b.contacto, 120) || '', area: ['mayoreo', 'vino', 'club'].includes(b.area) ? b.area : 'mayoreo', valor: Math.max(0, Math.round(Number(b.valor) || 0)),
        de: yo.admin ? (['José Luis', 'Carlos'].includes(b.de) ? b.de : '') : suyo }, yo.nombre || yo.email);
      if (!id) return json({ error: 'No se pudo dar de alta: Pulso no respondió' }, 502);
      return json({ ok: true, id });
    }
    // A lead's owner (or an admin) says what happened: contacted, with a note, or not applicable. Both go to Pulso.
    if (p === '/api/leads' && request.method === 'POST') {
      const b = await cuerpo(), lead = /^(cb|gm|mn):[\w:@.-]{1,200}$/.test(b.id || '') ? b.id : '';
      if (!lead || !['contacte', 'descartar'].includes(b.accion)) return json({ error: 'Falta el lead' }, 400);
      if (!yo.admin && (await duenoDe(env, lead)) !== yo.persona) return json({ error: 'Este lead no es tuyo' }, 403);
      const nota = txt(b.nota, 400) || '';
      if (b.accion === 'contacte' && !nota) return json({ error: 'Escribe qué pasó' }, 400);
      await anotarEnPulso(env, lead, b.accion === 'contacte' ? { nota: `${yo.persona || yo.nombre} (Spark): ${nota}`, quien: yo.persona || yo.nombre || yo.email, estado: 'contactado' }
        : { nota: `No aplica para ventas${nota ? ': ' + nota : ''}`, quien: yo.persona || yo.nombre || yo.email, estado: 'descartado' });
      return json({ ok: true });
    }
    // Events: anyone on the team asks for one with its numbers; whoever asked (or an admin) closes it with what came out of it.
    if (p === '/api/eventos' && request.method === 'POST') {
      const b = await cuerpo(), n = (v) => Math.max(0, Math.round(Number(v) || 0)), fecha = /^\d{4}-\d\d-\d\d$/.test(b.fecha || '') ? b.fecha : '';
      if (b.cerrar) {
        const e = await env.DB.prepare('SELECT * FROM eventos WHERE id = ?').bind(Number(b.cerrar) || 0).first();
        if (!e) return json({ error: 'No existe ese evento' }, 404);
        if (!yo.admin && e.persona !== yo.persona) return json({ error: 'Este evento lo pidió ' + e.persona }, 403);
        if (!['aprobado', 'cerrado'].includes(e.estado)) return json({ error: 'Solo se cierra un evento autorizado' }, 400);
        if (!txt(b.reporte, 2000)) return json({ error: 'Escribe qué pasó y qué sigue' }, 400);
        await env.DB.prepare("UPDATE eventos SET estado = 'cerrado', contactos = ?, cuentas_nuevas = ?, botellas_usadas = ?, venta_real = ?, reporte = ?, cerrado = ? WHERE id = ?")
          .bind(n(b.contactos), n(b.cuentas_nuevas), n(b.botellas_usadas), n(b.venta_real), txt(b.reporte, 2000), e.cerrado || HOY, e.id).run();
        return json({ ok: true });
      }
      if (!txt(b.nombre) || !fecha || !txt(b.objetivo, 1000)) return json({ error: 'Faltan el nombre, la fecha y para qué vamos' }, 400);
      await env.DB.prepare('INSERT INTO eventos (persona, nombre, tipo, lugar, fecha, objetivo, cuentas_objetivo, distribuidor, costo, botellas, venta_esperada, estado, creado, por) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(quienEs(b) || yo.nombre || yo.email, txt(b.nombre, 160), txt(b.tipo, 60), txt(b.lugar, 120), fecha, txt(b.objetivo, 1000), txt(b.cuentas_objetivo, 1000), txt(b.distribuidor, 120), n(b.costo), n(b.botellas), n(b.venta_esperada), 'solicitado', HOY, yo.nombre || yo.email).run();
      return json({ ok: true });
    }
    // Everything below is for admins. The 404 comes after the team routes above: placed earlier, it made them unreachable.
    // Contact data found in the mail: "Usar" puts it on the account (that field only), "No es" drops it. Anyone on the team.
    if (p === '/api/sugerencia' && request.method === 'POST') {
      const b = await request.json().catch(() => ({})), x = await env.DB.prepare("SELECT * FROM sugerencias_contacto WHERE id = ? AND estado = 'pendiente'").bind(Number(b.id) || 0).first();
      if (!x) return json({ error: 'Ya no está pendiente' }, 404);
      const ya = new Date().toISOString(), por = yo.persona || yo.nombre || yo.email || '';
      if (b.accion === 'usar' && ['telefono', 'contacto', 'email'].includes(x.campo)) {
        await env.DB.batch([
          env.DB.prepare(`INSERT INTO cuentas (clave, nombre, ${x.campo}, actualizado, por) VALUES (?,?,?,?,?) ON CONFLICT(clave) DO UPDATE SET ${x.campo}=excluded.${x.campo}, actualizado=excluded.actualizado, por=excluded.por`).bind(x.clave, x.cuenta, x.valor, ya.slice(0, 10), por),
          env.DB.prepare("UPDATE sugerencias_contacto SET estado = 'usada', resuelta = ?, por = ? WHERE id = ?").bind(ya, por, x.id),
          // one value per field: the other suggestions for it go
          env.DB.prepare("UPDATE sugerencias_contacto SET estado = 'descartada', resuelta = ?, por = ? WHERE clave = ? AND campo = ? AND estado = 'pendiente'").bind(ya, por, x.clave, x.campo)]);
      } else await env.DB.prepare("UPDATE sugerencias_contacto SET estado = 'descartada', resuelta = ?, por = ? WHERE id = ?").bind(ya, por, x.id).run();
      return json({ ok: true });
    }
    if (!p.startsWith('/api/admin/')) return json({ error: 'No existe' }, 404);
    if (!yo.admin) return json({ error: 'Solo administradores' }, 403);
    // A manager who also carries accounts (Carlos) sees everyone, but logins, sales credits and order verdicts are for
    // managers without a book of their own, so nobody rules on their own numbers.
    const sinCartera = yo.dueno || !yo.persona;
    if (['/api/admin/people', '/api/admin/asignar', '/api/admin/revision'].includes(p) && request.method === 'POST' && !sinCartera) return json({ error: 'Esto lo hace Dirección' }, 403);
    // Monday review: the numbers Spark cannot compute yet are typed in by an admin during the review.
    if (p === '/api/admin/lunes' && request.method === 'POST') {
      const b = await cuerpo(), row = await env.DB.prepare("SELECT v FROM meta WHERE k = 'lunes_cfg'").first();
      let cfg = null; try { cfg = row ? JSON.parse(row.v) : null; } catch { cfg = null; }
      const n = cfg && (cfg.numeros || []).find((x) => x.clave === b.clave && x.tipo === 'manual');
      if (!n) return json({ error: 'Ese número no se captura a mano' }, 400);
      n.valor = Math.max(0, Math.round(Number(b.valor) || 0)); n.actualizado = HOY; n.por = yo.nombre || yo.email;
      await env.DB.prepare("UPDATE meta SET v = ? WHERE k = 'lunes_cfg'").bind(JSON.stringify(cfg)).run();
      return json({ ok: true });
    }
    // Deciding on an event. Up to EVENTO_TOPE (money plus wine) any admin decides; above it, only the owner.
    if (p === '/api/admin/eventos' && request.method === 'POST') {
      const b = await cuerpo(), e = await env.DB.prepare('SELECT * FROM eventos WHERE id = ?').bind(Number(b.id) || 0).first(), n = (v, d) => Math.max(0, Math.round(Number(v === '' || v == null ? d : v) || 0));
      if (!e) return json({ error: 'No existe ese evento' }, 404);
      if (e.persona === yo.persona && !yo.dueno) return json({ error: 'Tu propio evento lo decide Dirección' }, 403);
      if (b.borrar) { await env.DB.prepare('DELETE FROM eventos WHERE id = ?').bind(e.id).run(); return json({ ok: true }); }
      if (e.costo + e.botellas * BOTELLA_MUESTRA > EVENTO_TOPE && !yo.dueno) return json({ error: 'Con el vino pasa de $' + EVENTO_TOPE.toLocaleString('en-US') + ': lo decide Dirección' }, 403);
      const si = b.decision === 'aprobado';
      if (!si && !txt(b.nota, 600)) return json({ error: 'Escribe por qué no' }, 400);
      await env.DB.prepare('UPDATE eventos SET estado = ?, decidio = ?, decidido = ?, nota_decision = ?, botellas_aprobadas = ?, costo_aprobado = ? WHERE id = ?')
        .bind(si ? 'aprobado' : 'rechazado', yo.nombre || yo.email, HOY, txt(b.nota, 600), si ? n(b.botellas_aprobadas, e.botellas) : 0, si ? n(b.costo_aprobado, e.costo) : 0, e.id).run();
      return json({ ok: true });
    }
    // The plan itself (add, change, show to the team, remove) belongs to the owner.
    // Tasks are handed out by admins (Dirección and the commercial manager): create, change or remove.
    // Quality score: run it for a week now ({ semana, rehacer }), or override one person's score ({ semana, persona, puntos }).
    if (p === '/api/admin/calidad' && request.method === 'POST') {
      const b = await cuerpo(), sem = /^\d{4}-\d{2}-\d{2}$/.test(b.semana || '') ? lunesDe(b.semana) : undefined;
      if (b.persona) { if (!yo.dueno && !(yo.admin && !yo.persona)) return json({ error: 'Esto lo hace Dirección' }, 403);
        const v = b.puntos === '' || b.puntos == null ? null : Math.max(0, Math.min(100, Math.round(Number(b.puntos))));
        await env.DB.prepare('UPDATE kpi_calidad SET ajuste = ?, ajusto = ? WHERE semana = ? AND persona = ?').bind(v, v == null ? '' : (yo.nombre || yo.email), sem, b.persona).run();
        return json({ ok: true }); }
      return json(await calidadSemana(env, !!b.rehacer, sem));
    }
    // The week's roll-up: GET previews it (?semana=YYYY-MM-DD, a Monday), POST sends it now.
    if (p === '/api/admin/semanal' && yo.dueno) {
      const q = new URL(request.url).searchParams.get('semana'), sem = /^\d{4}-\d{2}-\d{2}$/.test(q || '') ? lunesDe(q) : undefined;
      if (request.method === 'POST') return json(await enviaSemanal(env, sem));
      const r = await armaSemanal(env, sem);
      return new Response(r.html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    // The owner's daily summary: GET shows it as a page (preview), POST sends it now.
    // The reps' daily email: GET shows a person's email; POST ?prueba=1 sends every one to RESUMEN_PARA (the owner) only.
    if (p === '/api/admin/equipo' && yo.dueno && request.method === 'GET') {
      const persona = url.searchParams.get('persona') || 'José Luis';
      const r = await armaVendedor(env, persona);
      return new Response(r.html, { headers: { 'content-type': 'text/html; charset=utf-8', 'x-asunto': encodeURIComponent(r.asunto), 'x-lectura': r.fuente } });
    }
    if (p === '/api/admin/equipo' && yo.dueno && request.method === 'POST') return json(await enviaEquipo(env, { prueba: url.searchParams.get('prueba') === '1' }));
    if (p === '/api/admin/resumen' && yo.dueno) {
      if (request.method === 'POST') return json(await enviaResumen(env));
      const r = await armaResumen(env);
      return new Response(r.html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    if (p === '/api/admin/tareas' && request.method === 'POST') {
      const b = await cuerpo();
      if (b.borrar) { await env.DB.prepare('DELETE FROM tareas WHERE id = ?').bind(Number(b.borrar) || 0).run(); return json({ ok: true }); }
      // A new date the person asked for: Dirección accepts it (the task moves) or keeps the date it set. Either way the ask closes.
      if (b.id && b.fecha_pedida !== undefined) {
        const t = await env.DB.prepare('SELECT * FROM tareas WHERE id = ?').bind(Number(b.id)).first();
        if (!t || !t.pide_fecha) return json({ error: 'Esa tarea no tiene una fecha pedida' }, 400);
        await env.DB.prepare("UPDATE tareas SET vence = CASE WHEN ? THEN pide_fecha ELSE vence END, pide_fecha = '', pide_motivo = '', pide_cuando = '' WHERE id = ?")
          .bind(b.fecha_pedida ? 1 : 0, t.id).run();
        return json({ ok: true });
      }
      // Dirección's answer to the person's question about a task.
      if (b.id && b.respuesta !== undefined) {
        const r = txt(b.respuesta, 600);
        if (!r) return json({ error: 'Escribe la respuesta' }, 400);
        await env.DB.prepare('UPDATE tareas SET respuesta = ?, respuesta_cuando = ? WHERE id = ?').bind(r, new Date().toISOString(), Number(b.id)).run();
        return json({ ok: true });
      }
      // Which list a task belongs to: what Dirección asked, or a follow-up of the CRM (migration 0028).
      if (b.id && b.tipo !== undefined && b.titulo === undefined) {
        if (!['pedido', 'seguimiento'].includes(b.tipo)) return json({ error: 'Tipo de tarea desconocido' }, 400);
        await env.DB.prepare('UPDATE tareas SET tipo = ? WHERE id = ?').bind(b.tipo, Number(b.id)).run(); return json({ ok: true });
      }
      const prioridad = ['Alta', 'Normal', 'Baja'].includes(b.prioridad) ? b.prioridad : null;
      // Only the priority of a task that exists: the three buttons on its card.
      if (b.id && prioridad && b.titulo === undefined) { await env.DB.prepare('UPDATE tareas SET prioridad = ? WHERE id = ?').bind(prioridad, Number(b.id)).run(); return json({ ok: true }); }
      const persona = GENTE.includes(b.persona) ? b.persona : null, titulo = txt(b.titulo, 300), vence = /^\d{4}-\d{2}-\d{2}$/.test(b.vence || '') ? b.vence : null;
      if (!persona || !titulo || !vence) return json({ error: 'Falta a quién, qué o para cuándo' }, 400);
      const v = [persona, titulo, txt(b.detalle, 1000) || '', txt(b.cuenta, 200) || '', txt(b.lote, 100) || '', vence];
      if (b.id) await env.DB.prepare('UPDATE tareas SET persona = ?, titulo = ?, detalle = ?, cuenta = ?, lote = ?, vence = ?, prioridad = COALESCE(?, prioridad) WHERE id = ?').bind(...v, prioridad, Number(b.id)).run();
      else {
        // From a lead (Prospectos → Leads entrantes): the task keeps the conversation, and Pulso notes who has it.
        const lead = /^(cb|gm|mn):[\w:@.-]{1,200}$/.test(b.lead || '') ? b.lead : '';
        // a lead's task and one marked as a follow-up go to "Seguimientos del CRM"; everything else is an ask of Dirección
        const tipo = b.tipo === 'seguimiento' || lead ? 'seguimiento' : 'pedido';
        await env.DB.prepare('INSERT INTO tareas (persona, titulo, detalle, cuenta, lote, vence, creada_por, creada, lead, prioridad, tipo) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(...v, yo.nombre || yo.email, HOY, lead, prioridad || 'Normal', tipo).run();
        if (lead) await anotarEnPulso(env, lead, { nota: `Tarea en Spark para ${persona}, para el ${vence}: ${titulo}`, quien: yo.nombre || yo.email }).catch(() => {});
      }
      return json({ ok: true });
    }
    // Initiatives of the 90-day plan: created, changed, shown or hidden, closed or removed. Renaming one renames its tasks'
    // campaign, so its tasks follow it.
    if (p === '/api/admin/iniciativas' && request.method === 'POST') {
      const b = await cuerpo(), ya = await env.DB.prepare('SELECT * FROM iniciativas WHERE id = ?').bind(Number(b.id) || 0).first();
      if (b.borrar) { if (ya) await env.DB.prepare('DELETE FROM iniciativas WHERE id = ?').bind(ya.id).run(); return json({ ok: true }); }
      if (ya && b.visible !== undefined && b.nombre === undefined) { await env.DB.prepare('UPDATE iniciativas SET visible = ? WHERE id = ?').bind(b.visible ? 1 : 0, ya.id).run(); return json({ ok: true }); }
      if (ya && b.cerrar !== undefined && b.nombre === undefined) { await env.DB.prepare('UPDATE iniciativas SET cerrada = ? WHERE id = ?').bind(b.cerrar ? HOY : '', ya.id).run(); return json({ ok: true }); }
      const nombre = txt(b.nombre, 80), limite = /^\d{4}-\d{2}-\d{2}$/.test(b.limite || '') ? b.limite : '';
      if (!nombre) return json({ error: 'Ponle nombre a la iniciativa' }, 400);
      if (!txt(b.porque, 600)) return json({ error: 'Di por qué importa: es lo que lee el equipo' }, 400);
      const otra = await env.DB.prepare('SELECT id FROM iniciativas WHERE nombre = ?').bind(nombre).first();
      if (otra && (!ya || otra.id !== ya.id)) return json({ error: 'Ya hay una iniciativa con ese nombre' }, 400);
      const v = [nombre, txt(b.porque, 600), txt(b.mide, 200), limite, txt(b.lleva, 120)];
      if (ya) {
        await env.DB.prepare('UPDATE iniciativas SET nombre = ?, porque = ?, mide = ?, limite = ?, lleva = ? WHERE id = ?').bind(...v, ya.id).run();
        if (ya.nombre !== nombre) await env.DB.prepare('UPDATE tareas SET lote = ? WHERE lote = ?').bind(nombre, ya.nombre).run();
      } else {
        await env.DB.prepare('INSERT INTO iniciativas (nombre, porque, mide, limite, lleva, visible, creada, creada_por) VALUES (?,?,?,?,?,?,?,?)')
          .bind(...v, b.visible === false ? 0 : 1, HOY, yo.nombre || yo.email).run();
        // a campaign of tasks that gets its card (and maybe a better name): its tasks follow it
        const de = txt(b.de, 80); if (de && de !== nombre) await env.DB.prepare('UPDATE tareas SET lote = ? WHERE lote = ?').bind(nombre, de).run();
      }
      return json({ ok: true });
    }
    // A lead that is nothing for sales (spam, a question already answered): closed in Pulso as not applicable.
    if (p === '/api/admin/leads' && request.method === 'POST') {
      const b = await cuerpo(), lead = /^(cb|gm|mn):[\w:@.-]{1,200}$/.test(b.id || '') ? b.id : '';
      if (!lead || b.accion !== 'descartar') return json({ error: 'Falta el lead' }, 400);
      await anotarEnPulso(env, lead, { nota: `No aplica para ventas${txt(b.nota, 300) ? ': ' + txt(b.nota, 300) : ''}`, quien: yo.nombre || yo.email, estado: 'descartado' });
      return json({ ok: true });
    }
    if (p === '/api/admin/plan' && request.method === 'POST') {
      if (!yo.dueno) return json({ error: 'Solo Eric cambia el plan' }, 403);
      const b = await cuerpo(), fecha = /^\d{4}-\d\d-\d\d$/.test(b.fecha || '') ? b.fecha : '';
      if (b.borrar) { await env.DB.prepare('DELETE FROM compromisos WHERE id = ?').bind(Number(b.borrar) || 0).run(); return json({ ok: true }); }
      // Showing a commitment to the team is done one at a time, by id: there is no bulk switch for the whole plan.
      if (b.publicar) {
        if (typeof b.publicar !== 'number') return json({ error: 'Se muestra un compromiso a la vez' }, 400);
        await env.DB.prepare('UPDATE compromisos SET visible = ? WHERE id = ?').bind(b.ocultar ? 0 : 1, b.publicar).run();
        return json({ ok: true });
      }
      if (!PLAN_GENTE.includes(b.persona) || !txt(b.titulo) || !fecha) return json({ error: 'Faltan la persona, el compromiso y la fecha' }, 400);
      if (b.id) await env.DB.prepare('UPDATE compromisos SET persona = ?, titulo = ?, medida = ?, fecha = ?, etapa = ? WHERE id = ?').bind(b.persona, txt(b.titulo, 300), txt(b.medida, 400), fecha, txt(b.etapa, 40), Number(b.id)).run();
      else await env.DB.prepare('INSERT INTO compromisos (persona, titulo, medida, fecha, etapa, visible, origen, creado, por) VALUES (?,?,?,?,?,?,?,?,?)').bind(b.persona, txt(b.titulo, 300), txt(b.medida, 400), fecha, txt(b.etapa, 40), b.visible === 'si' ? 1 : 0, 'Spark', HOY, yo.nombre || yo.email).run();
      return json({ ok: true });
    }

    // Order detail from Zoho (lines, reference, addresses, invoice status), for the owner's reviews. Up to 15 orders per call.
    if (p === '/api/admin/pedidos' && request.method === 'GET') {
      if (!(yo.dueno || (env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).includes(yo.email))) return json({ error: 'Solo Dirección' }, 403);
      const ids = (new URL(request.url).searchParams.get('ids') || '').split(',').filter((x) => /^\d+$/.test(x)).slice(0, 15), out = [];
      for (const id of ids) { try { out.push(await env.ZOHO.order(id)); } catch (e) { out.push({ id, error: String(e && e.message || e) }); } }
      return json({ pedidos: out });
    }
    // Sales mailboxes, read-only, for the owner only (Hub admin or ADMIN_EMAILS), not for every Spark admin.
    if (p === '/api/admin/correo' && request.method === 'GET') {
      const dueno = yo.dueno || (env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).includes(yo.email);
      if (!dueno) return json({ error: 'Solo Dirección' }, 403);
      const u = new URL(request.url).searchParams;
      try {
        if (u.get('hilo')) return json({ hilo: await env.GMAIL.thread(u.get('buzon'), u.get('hilo')) });
        return json(await env.GMAIL.list(u.get('buzon'), u.get('q') || '', u.get('pagina') || '', 40));
      } catch (e) { return json({ error: String(e && e.message || e) }, 502); }
    }
    // A note from Dirección to one person. It shows in that person's Buzón; it asks for nothing back.
    if (p === '/api/admin/notas' && request.method === 'POST') {
      const b = await request.json().catch(() => ({}));
      if (b.borrar) { await env.DB.prepare('DELETE FROM notas WHERE id = ?').bind(Number(b.borrar) || 0).run(); return json({ ok: true }); }
      const txt = String(b.texto || '').trim().slice(0, 1000);
      if (!GENTE.includes(b.para) || !txt) return json({ error: 'Elige para quién es y escribe la nota' }, 400);
      await env.DB.prepare('INSERT INTO notas (para, texto, creada, creada_por) VALUES (?,?,?,?)').bind(b.para, txt, new Date().toISOString(), yo.nombre || yo.email).run();
      return json({ ok: true });
    }
    if (p === '/api/admin/preguntas' && request.method === 'POST') {
      const b = await request.json().catch(() => ({}));
      if (b.borrar) { await env.DB.prepare('DELETE FROM preguntas WHERE id = ?').bind(Number(b.borrar) || 0).run(); return json({ ok: true }); }
      if (b.reabrir_cierre) { if (!yo.dueno) return json({ error: 'Solo Dirección reabre un cierre' }, 403); await env.DB.prepare('DELETE FROM cierres WHERE mes = ?').bind(String(b.reabrir_cierre)).run(); return json({ ok: true }); }
      if (b.reabrir) { await env.DB.prepare("UPDATE preguntas SET respondida = '' WHERE id = ?").bind(Number(b.reabrir) || 0).run(); return json({ ok: true }); }
      const txt = String(b.texto || '').trim().slice(0, 1000);
      // Changing a question that exists: its text and its date. Whoever it is for sees it as new.
      if (b.id) { if (!txt) return json({ error: 'Escribe la pregunta' }, 400);
        await env.DB.prepare("UPDATE preguntas SET texto = ?, fecha = ?, vista = '', vista_en = '' WHERE id = ?").bind(txt, /^\d{4}-\d\d-\d\d$/.test(b.fecha || '') ? b.fecha : '', Number(b.id)).run(); return json({ ok: true }); }
      if (!GENTE.includes(b.para) || !txt) return json({ error: 'Elige para quién es y escribe la pregunta' }, 400);
      await env.DB.prepare('INSERT INTO preguntas (para, texto, creada, creada_por, fecha) VALUES (?,?,?,?,?)').bind(b.para, txt, hoyEn(env.TZ), yo.nombre || yo.email, /^\d{4}-\d\d-\d\d$/.test(b.fecha || '') ? b.fecha : '').run();
      return json({ ok: true });
    }
    if ((p === '/api/admin/estrategia' || p === '/api/admin/promociones') && request.method === 'POST') {
      const b = await cuerpo(), T = p.endsWith('estrategia') ? 'estrategia' : 'promociones', fecha = (v) => (/^\d{4}-\d\d-\d\d$/.test(v || '') ? v : '');
      if (b.borrar) { if (T === 'promociones') await env.DB.prepare('DELETE FROM archivos WHERE id = (SELECT archivo_id FROM promociones WHERE id = ?)').bind(Number(b.borrar) || 0).run();
        await env.DB.prepare(`DELETE FROM ${T} WHERE id = ?`).bind(Number(b.borrar) || 0).run(); return json({ ok: true }); }
      if (b.visible_id) { await env.DB.prepare(`UPDATE ${T} SET visible = ? WHERE id = ?`).bind(b.visible ? 1 : 0, Number(b.visible_id) || 0).run(); return json({ ok: true }); }
      // An attached original: base64 from the form, stored as a blob. D1 holds up to 2 MB per value.
      const guardaArchivo = async (f) => {
        if (!f || !f.b64) return null;
        if (!['application/pdf', 'image/png', 'image/jpeg'].includes(f.mime)) throw new Error('El documento debe ser PDF, PNG o JPG');
        const bin = Uint8Array.from(atob(f.b64), (ch) => ch.charCodeAt(0));
        if (bin.length > 1500000) throw new Error('El documento pesa más de 1.5 MB; redúcelo y vuelve a subirlo');
        const r = await env.DB.prepare('INSERT INTO archivos (nombre, mime, datos, bytes, creado, por) VALUES (?,?,?,?,?,?)').bind(txt(f.nombre, 160) || 'documento', f.mime, bin, bin.length, HOY, yo.nombre || yo.email).run();
        return { id: r.meta.last_row_id, nombre: txt(f.nombre, 160) || 'documento' };
      };
      if (T === 'promociones' && b.archivo_para) {
        let a; try { a = await guardaArchivo(b.archivo); } catch (e) { return json({ error: e.message }, 400); }
        if (!a) return json({ error: 'Elige el documento' }, 400);
        const antes = await env.DB.prepare('SELECT archivo_id FROM promociones WHERE id = ?').bind(Number(b.archivo_para) || 0).first();
        await env.DB.prepare('UPDATE promociones SET archivo_id = ?, archivo_nombre = ? WHERE id = ?').bind(a.id, a.nombre, Number(b.archivo_para) || 0).run();
        if (antes && antes.archivo_id) await env.DB.prepare('DELETE FROM archivos WHERE id = ?').bind(antes.archivo_id).run();
        return json({ ok: true });
      }
      if (T === 'estrategia') {
        if (!txt(b.titulo) || (b.url && !/^https:\/\//.test(b.url))) return json({ error: 'Pon un título; la liga, si hay, debe empezar con https://' }, 400);
        await env.DB.prepare('INSERT INTO estrategia (tipo, titulo, url, nota, anio, visible, creado, por) VALUES (?,?,?,?,?,?,?,?)').bind(b.tipo === 'meta' ? 'meta' : 'documento', txt(b.titulo, 200), txt(b.url, 600), txt(b.nota, 2000), Number(b.anio) || Number(HOY.slice(0, 4)), b.visible === 'si' ? 1 : 0, HOY, yo.nombre || yo.email).run();
      } else {
        if (!txt(b.nombre)) return json({ error: 'Falta el nombre de la promoción' }, 400);
        let a; try { a = await guardaArchivo(b.archivo); } catch (e) { return json({ error: e.message }, 400); }
        await env.DB.prepare('INSERT INTO promociones (nombre, resumen, detalle, aplica, inicio, fin, autorizo, autorizada, visible, creado, por, archivo_id, archivo_nombre) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(txt(b.nombre, 200), txt(b.resumen, 400), txt(b.detalle, 5000), txt(b.aplica, 200), fecha(b.inicio), fecha(b.fin), txt(b.autorizo, 80), fecha(b.autorizada), b.visible === 'no' ? 0 : 1, HOY, yo.nombre || yo.email, a ? a.id : null, a ? a.nombre : '').run();
      }
      return json({ ok: true });
    }
    if (p === '/api/admin/materiales' && request.method === 'POST') {
      const b = await cuerpo();
      if (b.borrar) { await env.DB.prepare('DELETE FROM materiales WHERE id = ?').bind(Number(b.borrar) || 0).run(); return json({ ok: true }); }
      if (!txt(b.titulo) || !/^https:\/\//.test(b.url || '') || !txt(b.categoria)) return json({ error: 'Pon categoría, título y una liga https://' }, 400);
      await env.DB.prepare('INSERT INTO materiales (categoria, titulo, url, nota, creado, por) VALUES (?,?,?,?,?,?)').bind(txt(b.categoria, 60), txt(b.titulo, 160), txt(b.url, 600), txt(b.nota, 300), HOY, yo.nombre || yo.email).run();
      return json({ ok: true });
    }
    // ?solo=lineas&n=80 reads up to 80 orders' lines at once (Zoho allows about 100 calls a minute), to fill the history faster
    if (p === '/api/admin/sync' && request.method === 'POST') return json(await sync(env, url.searchParams.get('solo'), { n: Math.min(80, Number(url.searchParams.get('n')) || 25) }));
    // Final word on a questioned order. It needs the team's note first; the owner can reopen a verified one.
    if (p === '/api/admin/revision' && request.method === 'POST') {
      const b = await cuerpo(), numero = txt(b.numero, 40), r = await env.DB.prepare('SELECT * FROM revisiones WHERE numero = ?').bind(numero).first();
      if (!r) return json({ error: 'Primero falta la nota de quien hizo el pedido' }, 400);
      if (b.reabrir) { if (!yo.dueno) return json({ error: 'Solo Dirección reabre una verificación' }, 403);
        await env.DB.prepare("UPDATE revisiones SET verificado = '', verifico = '', veredicto = '', nota_conta = '' WHERE numero = ?").bind(numero).run(); return json({ ok: true }); }
      if (r.verificado) return json({ error: 'Ya está verificado' }, 409);
      if (!TIPOS_REV[b.veredicto]) return json({ error: 'Elige el veredicto' }, 400);
      if (b.veredicto !== r.tipo && !txt(b.nota, 600)) return json({ error: 'Si no coincide con la nota del equipo, escribe por qué' }, 400);
      await env.DB.prepare('UPDATE revisiones SET verificado = ?, verifico = ?, veredicto = ?, nota_conta = ? WHERE numero = ?').bind(HOY, yo.nombre || yo.email, b.veredicto, txt(b.nota, 600), numero).run();
      return json({ ok: true });
    }
    // Credit an order (or a whole account) to someone else, or put it back the way Zoho has it.
    if (p === '/api/admin/asignar' && request.method === 'POST') {
      const b = await cuerpo(), tipo = b.tipo === 'cuenta' ? 'cuenta' : 'orden', clave = txt(b.clave, 160);
      if (!clave) return json({ error: 'Falta la orden o la cuenta' }, 400);
      if (!b.vendedor) await env.DB.prepare('DELETE FROM asignaciones WHERE tipo = ? AND clave = ?').bind(tipo, clave).run();
      else if (![...VENDEDORES, CASA].includes(b.vendedor)) return json({ error: 'Elige a quién se le acredita' }, 400);
      else await env.DB.prepare('INSERT INTO asignaciones (tipo, clave, vendedor, nota, por, creado) VALUES (?,?,?,?,?,?) ON CONFLICT(tipo, clave) DO UPDATE SET vendedor = excluded.vendedor, nota = excluded.nota, por = excluded.por, creado = excluded.creado')
        .bind(tipo, clave, b.vendedor, txt(b.nota, 300), yo.nombre || yo.email, HOY).run();
      return json({ ok: true });
    }
    if (p === '/api/admin/people' && request.method === 'GET') return json({ people: (await env.DB.prepare('SELECT * FROM people ORDER BY persona, email').all()).results, gente: PERSONAS, correo_hoja: await sheetEmail(env).catch(() => '') });
    if (p === '/api/admin/people' && request.method === 'POST') {
      const b = await request.json().catch(() => ({}));
      const email = String(b.email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Correo inválido' }, 400);
      if (b.borrar) { await env.DB.prepare('DELETE FROM people WHERE email = ?').bind(email).run(); return json({ ok: true }); }
      const rol = b.rol === 'admin' ? 'admin' : 'rep', persona = PERSONAS.includes(b.persona) ? b.persona : null;
      if (rol === 'rep' && !persona) return json({ error: 'Elige a quién corresponde' }, 400);
      await env.DB.prepare('INSERT INTO people (email, persona, rol) VALUES (?,?,?) ON CONFLICT(email) DO UPDATE SET persona=excluded.persona, rol=excluded.rol').bind(email, persona, rol).run();
      return json({ ok: true });
    }
    return json({ error: 'No existe' }, 404);
  },

  // The CRM sheet is read every hour from 6:00 to 21:00 in San Miguel (12:00 to 03:00 UTC), so a contact is dated the day
  // it was typed. 6:00: sheet, Zoho and suggestions. Noon and 6 pm: the same. The other hours: the sheet only.
  async scheduled(event, env, ctx) {
    // The noon and 6 pm runs also continue the suggestions (sync writes them whenever `what` is empty or 'ia').
    const c = event.cron;
    // 6:00 on Tuesday: after the first read of the day, the week that ended on Sunday is frozen (its deadline was Monday).
    // 7:30: the owner's daily summary; on Tuesday also the week's roll-up for the meeting (the week froze Monday 21:00).
    if (c === '30 13 * * *') { const dS = new Date(hoyEn(env.TZ) + 'T12:00:00Z').getUTCDay();
      return ctx.waitUntil(enviaResumen(env).then(() => (dS === 2 ? enviaSemanal(env) : null)).then(() => (dS !== 0 ? enviaEquipo(env) : null))); }
    ctx.waitUntil(c === '0 12 * * *' ? sync(env, null, { primera: true }).then(() => congelaSemana(env)).then(() => calidadSemana(env)) : c === '0 18 * * *' || c === '0 0 * * *' ? sync(env, null) : sync(env, 'hoja'));
  }
};

// Marks or clears "shipments on hold for collections" on an account without touching the rest of its record.
// The date it was first put on hold is kept while it stays on hold.
async function ponPausa(env, nombre, si, hoy, por) {
  await env.DB.prepare(`INSERT INTO cuentas (clave, nombre, pausa, pausa_desde, actualizado, por) VALUES (?,?,?,?,?,?)
    ON CONFLICT(clave) DO UPDATE SET pausa_desde = CASE WHEN excluded.pausa = '' THEN '' WHEN cuentas.pausa = '' THEN excluded.pausa_desde ELSE cuentas.pausa_desde END,
      pausa = excluded.pausa, actualizado = excluded.actualizado, por = excluded.por`)
    .bind(norm(nombre), nombre, si ? 'cobranza' : '', si ? hoy : '', hoy, por).run();
}

// Everything the app reads, for one person (the same as GET /api/data; the reps' daily email uses it too).
async function datos(env, yo) {
    const m = paraVer(await modelo(env), yo);
    const sug = new Map((await env.DB.prepare('SELECT persona, clave, texto FROM sugerencias').all()).results.map((r) => [r.persona + '|' + r.clave, r.texto]));
    for (const r of m.seguimiento) r.sugerencia = sug.get(r.persona + '|' + norm(r.cuenta)) || '';
    const todo = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
    const [cuentas, encuestas, materiales, cobros] = await Promise.all([todo('SELECT * FROM cuentas'), todo('SELECT * FROM encuestas ORDER BY creada DESC'), todo('SELECT * FROM materiales ORDER BY categoria, id'), todo('SELECT * FROM cobros ORDER BY id DESC')]);
    // The client book: Zoho clients with what the notes say, then what people corrected, then the US accounts from the importer's report.
    const edit = new Map(cuentas.map((c) => [c.clave, c])), CAMPOS = ['contacto', 'puesto', 'email', 'telefono', 'ciudad', 'estado', 'tipo', 'notas'];
    for (const d of m.directorio) { const e = edit.get(d.clave); if (e) for (const k of CAMPOS) if (e[k]) d[k] = e[k]; }
    // what Zoho has (migration 0031) fills what is still empty: the client's email, phone and contact person; a rep's data wins
    const zc = await todo('SELECT o.cliente, z.persona, z.email, z.telefono, z.movil FROM zoho_contactos z JOIN (SELECT DISTINCT cliente, cliente_id FROM orders) o ON o.cliente_id = z.id').catch(() => []);
    const deZ = new Map(zc.map((z) => [norm(z.cliente), z]));
    for (const d of m.directorio) { const z = deZ.get(d.clave); if (!z) continue; const de = [];
      if (!d.email && z.email) { d.email = z.email; de.push('email'); }
      if (!d.telefono && (z.movil || z.telefono)) { d.telefono = z.movil || z.telefono; de.push('telefono'); }
      if (!d.contacto && z.persona) { d.contacto = z.persona; de.push('contacto'); }
      if (de.length) d.de_zoho = de; }
    // Shipments on hold for collections: shown wherever the account is listed as needing a contact.
    const pausa = (n) => { const e = edit.get(norm(n)); return e && e.pausa ? e.pausa_desde || 'si' : ''; };
    for (const r of m.seguimiento) r.pausa = pausa(r.cuenta);
    for (const c of m.cobertura) c.pausa = pausa(c.cliente);
    for (const d of m.directorio) d.pausa = pausa(d.nombre);
    // Accounts created in Spark that are not Zoho clients yet.
    const yaEsta = new Set(m.directorio.map((d) => d.clave)), zn = new Map(zonasCfg.zonas.map((z) => [z.zona, z.nombre]));
    for (const c of cuentas.filter((x) => x.origen === 'app' && !yaEsta.has(x.clave))) m.directorio.push({ clave: c.clave, nombre: c.nombre, pais: 'México', zona: c.zona, zona_nombre: zn.get(c.zona) || 'Sin zona', vendedor: c.vendedor || '',
      tipo: c.tipo, contacto: c.contacto, puesto: c.puesto, email: c.email, telefono: c.telefono, ciudad: c.ciudad, estado: c.estado, notas: c.notas, vendido: 0, prospecto: true, ultimo_contacto: '' });
    // Accounts that live only in the CRM, with the contact details the rep already wrote there (src/directorio.js).
    m.directorio.push(...soloCRM(m.contactos, m.directorio, edit, zn));
    for (const u of usa.cuentas) { const clave = norm(u.nombre), e = edit.get(clave) || {}; m.directorio.push({ clave, nombre: u.nombre, pais: 'Estados Unidos', zona: 'usa', zona_nombre: 'Estados Unidos · ' + u.estado, vendedor: 'Eric (La Competencia)', tipo: e.tipo || u.tipo,
      contacto: e.contacto || '', puesto: e.puesto || '', email: e.email || '', telefono: e.telefono || '', ciudad: e.ciudad || u.ciudad, estado: e.estado || u.estado, notas: e.notas || `${u.cajas} cajas en 2026 · ${u.vinos.join(', ')} · rep. ${u.rep}`, direccion: u.direccion, cajas: u.cajas, ultimo_mes: u.ultimo_mes }); }
    // Strategy and promotions: admins see everything, the team only what was marked visible.
    const ve = yo.admin ? '' : ' WHERE visible = 1';
    m.estrategia = await todo('SELECT * FROM estrategia' + ve + ' ORDER BY tipo DESC, id DESC'); m.promociones = await todo('SELECT * FROM promociones' + ve + ' ORDER BY inicio DESC, id DESC');
    // What whoever carries a place says it could be worth a year (the new app's Prospectos and Lo que viene): by the place's key, for everybody.
    m.valores = Object.fromEntries((await todo('SELECT * FROM valores').catch(() => [])).map((x) => [x.clave, { valor: x.valor, nota: x.nota, por: x.por, fecha: x.fecha }]));
    m.cuentas = cuentas; m.encuestas = encuestas; m.encuesta_base = env.SURVEY_ORIGIN || 'https://spark-equipo.dos-buhos.workers.dev';
    m.materiales = materiales; m.usa_envios = usa.envios; m.prosp_carlos = prospCarlos; m.presupuesto = presupuesto;
    // Receivables: Carlos's file (a dated snapshot, since the Zoho token can't read invoices) plus the follow-up notes made here.
    const deZoho = m.por_cobrar; delete m.por_cobrar;
    const nota = new Map(cobranzaArchivo.facturas.filter((f) => f.comentario).map((f) => [norm(f.cliente), f.comentario]));
    if (deZoho) m.cobranza = { fuente: 'zoho', corte: m.hoy, facturas: deZoho.map((f) => ({ ...f, comentario: nota.get(norm(f.cliente)) || '', dias: diff(f.vence, m.hoy) })), gestiones: cobros };
    else m.cobranza = { fuente: 'archivo', corte: cobranzaArchivo.corte, facturas: cobranzaArchivo.facturas.map((f) => ({ ...f, dias: /^\d{4}-\d\d-\d\d$/.test(f.vence) ? diff(f.vence, m.hoy) : null })), gestiones: cobros };
    // Which invoices are a bookkeeping gap and not debt to chase: sales to "Público en general" and the export account (a
    // pattern over the client name, kept in the database because it names accounts), and balances on orders older than a
    // cut-off date (kept there too). Each receivable is marked here, once; the screens count the marked ones apart.
    const cc = Object.fromEntries((await env.DB.prepare("SELECT k, v FROM meta WHERE k IN ('cobranza_conciliar', 'cobranza_conciliar_antes')").all()).results.map((r) => [r.k, r.v]));
    const esConc = conciliador(cc.cobranza_conciliar, cc.cobranza_conciliar_antes);
    for (const f of m.cobranza.facturas) f.conciliar = esConc(f);
    if (cc.cobranza_conciliar) m.cobranza.conciliar = cc.cobranza_conciliar;   // older tabs still read the pattern
    if (cc.cobranza_conciliar_antes) m.cobranza.conciliar_antes = cc.cobranza_conciliar_antes;
    // The 90-day plan and event requests. Plan drafts are the owner's until he publishes them.
    m.tareas = await todo('SELECT * FROM tareas ORDER BY vence, id');
    // Initiatives (Plan de 90 días): a rep sees those shown to the team.
    m.iniciativas = (await todo('SELECT * FROM iniciativas ORDER BY id')).filter((x) => yo.admin || x.visible);
    // Notes on tasks and on accounts (migration 0029); a rep's model keeps those of his own tasks and accounts (calc.js soloSuyo).
    m.notas_tarea = await todo('SELECT * FROM notas_tarea ORDER BY cuando, id');
    // what each account bought in the last 12 months, by wine (lines of its Zoho orders, migration 0030)
    m.vinos_cuenta = await todo(`SELECT o.cliente, l.vino, SUM(l.cantidad) botellas, COUNT(DISTINCT o.id) pedidos, MAX(o.fecha) ultima FROM lineas l JOIN orders o ON o.id = l.orden
      WHERE o.fecha >= date('now', '-365 day') GROUP BY o.cliente, l.vino ORDER BY o.cliente, botellas DESC`);
    m.notas_cuenta = await todo('SELECT * FROM notas_cuenta ORDER BY cuando DESC, id DESC LIMIT 3000');
    // contact data found in the reps' mail, waiting for someone to use it or drop it (src/correos.js, migration 0032)
    m.sugerencias_contacto = await todo("SELECT id, clave, cuenta, campo, valor, fuente FROM sugerencias_contacto WHERE estado = 'pendiente' ORDER BY id").catch(() => []);
    m.calidad = (await todo('SELECT * FROM kpi_calidad ORDER BY semana DESC')).map((r) => { let z = []; try { z = JSON.parse(r.razones); } catch { /* keep empty */ } return { ...r, razones: z }; });
    // Wine leads that came in through Pulso, for whoever hands out tasks (src/leads.js).
    // Admins see every lead; a rep, the ones Pulso gave him (José Luis first for wine, Eric 9 Dec 2026).
    m.leads = (await leadsAbiertos(env)).filter((l) => yo.admin || (yo.persona && l.de === yo.persona));
    m.plan = await todo('SELECT * FROM compromisos' + (yo.dueno ? '' : ' WHERE visible = 1') + ' ORDER BY fecha, orden, id');
    m.eventos = await todo('SELECT * FROM eventos ORDER BY fecha DESC, id DESC');
    m.reglas = { plan_gente: PLAN_GENTE, evento_tope: EVENTO_TOPE, botella_muestra: BOTELLA_MUESTRA, aplica_ajuste: APLICA_AJUSTE };
    // Month-end closes of the 48-hour rule: everyone sees them, with the late contacts behind each figure.
    m.semanas_regla = await congeladas(env);
    m.cierres = (await todo('SELECT * FROM cierres ORDER BY mes DESC, persona')).map((c) => { let d = []; try { d = JSON.parse(c.detalle); } catch { d = []; } return { ...c, detalle: d }; });
    // The Monday review: its numbers and each person's review points are kept in the database (they name accounts).
    // The owner sees it as a draft; the team sees it once at least one commitment of the plan is published.
    const lcfg = await env.DB.prepare("SELECT v FROM meta WHERE k = 'lunes_cfg'").first();
    if (lcfg) { const pub = (await env.DB.prepare('SELECT COUNT(*) AS n FROM compromisos WHERE visible = 1').first()).n > 0;
      if (yo.dueno || pub) { try { m.lunes = { ...JSON.parse(lcfg.v), publicado: pub }; } catch { /* a broken config hides the screen */ } } }
    // Promotions with per-account targets: what each account has ordered in the period and whether it owes past due.
    for (const pr of m.promociones) {
      let M = null; try { M = pr.metas ? JSON.parse(pr.metas) : null; } catch { M = null; }
      delete pr.metas;
      if (!Array.isArray(M) || !pr.inicio || !pr.fin) continue;
      const ped = (await env.DB.prepare("SELECT cliente, SUM(total) t, COUNT(*) n FROM orders WHERE fecha BETWEEN ? AND ? AND estado NOT IN ('void','draft') GROUP BY cliente").bind(pr.inicio, pr.fin).all()).results;
      const lleva = new Map(ped.map((r) => [norm(r.cliente), r])), dueno = new Map(m.clientes.map((c) => [norm(c.cliente), c.vendedor]));
      pr.avance = M.map((x) => { const K = (x.clientes || [x.cuenta]).map(norm), de = (f) => K.reduce((t, k) => t + ((lleva.get(k) || {})[f] || 0), 0);
        const venc = (m.cobranza.facturas || []).filter((f) => K.includes(norm(f.cliente)) && (f.dias || 0) > 0 && !f.conciliar).reduce((t, f) => t + (f.saldo || 0), 0);
        return { cuenta: x.cuenta, vendedor: K.map((k) => dueno.get(k)).find(Boolean) || '', base: x.base, objetivo: x.objetivo, lleva: Math.round(de('t')), pedidos: de('n'), vencido: Math.round(venc) }; });
    }
    m.preguntas = (await env.DB.prepare('SELECT * FROM preguntas ORDER BY respondida != \'\', id DESC').all()).results;
    m.notas = (await env.DB.prepare('SELECT * FROM notas ORDER BY id DESC LIMIT 300').all()).results;   // what Dirección wrote to each person
    m.hechos = (await env.DB.prepare('SELECT clave FROM buzon_hechos WHERE email = ?').bind(yo.email).all()).results.map((r) => r.clave);   // inbox notes this person marked done
    const meta = (await env.DB.prepare("SELECT k, v FROM meta WHERE k LIKE 'sync_%'").all()).results;
    if (!yo.admin) soloSuyo(m, yo.persona);   // reps see only their own book
  return { ...m, v: version(env), sync: Object.fromEntries(meta.map((r) => [r.k.slice(5), JSON.parse(r.v)])) };
}

// ---- The owner's daily summary (src/resumen.js) ----
async function armaResumen(env) {
  const m = await modelo(env), tareas = (await env.DB.prepare('SELECT * FROM tareas').all()).results;
  // the team's temperature, from the same data the app reads (src/equipo.js)
  let temp = '';
  let logros = '';
  try { const todos = await datos(env, DIRECCION); temp = termometro(temperatura(todos, GENTE_EQ), 'El equipo'); logros = logrosCorreo(todos); } catch (e) { temp = ''; }
  return resumenDiario({ m, tareas, hoy: hoyEn(env.TZ), temp, logros });
}

// ---- The reps' daily email (src/equipo.js): EQUIPO_PARA is "Name=address,Name=address", dosbuhos.com addresses only ----
const DIRECCION = { admin: true, dueno: true, email: '', nombre: 'Spark', persona: null };
const GENTE_EQ = ['José Luis', 'Carlos', 'Daniel'];
const destinatarios = (env) => String(env.EQUIPO_PARA || '').split(',').map((x) => x.split('=').map((y) => y.trim())).filter(([n, e]) => n && /@dosbuhos\.com$/i.test(e || ''));
async function armaVendedor(env, persona, todos) {
  todos = todos || await datos(env, DIRECCION);
  const D = await datos(env, { admin: false, dueno: false, email: '', nombre: persona, persona });
  const lect = await lectura(env, hechos(D, todos, persona), secreto);
  return { ...correoVendedor({ D, todos, persona, lect }), fuente: lect.fuente };
}
// ---- Contact data from the reps' mail (src/correos.js): a few accounts a run, the biggest buyers first ----
// Accounts in Mexico with an email (theirs or Zoho's) and no phone or no contact person, not read in the last 30 days.
async function syncCorreos(env, n = 12) {
  if (!env.GMAIL) return { skipped: 'Falta la conexión GMAIL' };
  const buzones = String(env.CORREOS_CLIENTES || '').split(',').map((x) => x.trim().toLowerCase()).filter((x) => /@dosbuhos\.com$/.test(x));
  if (!buzones.length) return { skipped: 'Sin buzones' };
  const todos = await datos(env, DIRECCION), ya = new Date().toISOString(), hace = new Date(Date.now() - 30 * 864e5).toISOString();
  const leidas = new Map((await env.DB.prepare('SELECT clave, cuando FROM contacto_escaneo').all()).results.map((r) => [r.clave, r.cuando]));
  const C = (todos.directorio || []).filter((d) => d.pais === 'México' && d.email && (!d.telefono || !d.contacto) && !((leidas.get(d.clave) || '') > hace))
    .sort((a, b) => (b.vendido || 0) - (a.vendido || 0)).slice(0, n);
  let hallados = 0;
  for (const d of C) {
    let S = [];
    try { S = await buscaCuenta(env, buzones, { clave: d.clave, nombre: d.nombre, email: d.email, telefono: d.telefono || '', contacto: d.contacto || '' }); } catch (e) { S = []; }
    const q = S.map((x) => env.DB.prepare('INSERT OR IGNORE INTO sugerencias_contacto (clave, cuenta, campo, valor, fuente, creada) VALUES (?,?,?,?,?,?)').bind(d.clave, d.nombre, x.campo, x.valor, x.fuente, ya));
    q.push(env.DB.prepare('INSERT INTO contacto_escaneo (clave, cuando, hallados) VALUES (?,?,?) ON CONFLICT(clave) DO UPDATE SET cuando=excluded.cuando, hallados=excluded.hallados').bind(d.clave, ya, S.length));
    await env.DB.batch(q); hallados += S.length;
  }
  const faltan = (todos.directorio || []).filter((d) => d.pais === 'México' && d.email && (!d.telefono || !d.contacto)).length - C.length;
  return { leidas: C.length, hallados, faltan };
}

// Monday to Saturday. The result of each send is kept in meta 'equipo' for Ajustes.
async function enviaEquipo(env, { prueba = false } = {}) {
  const out = { at: new Date().toISOString(), envios: [] };
  try {
    if (!env.MAIL) throw new Error('Falta la conexión MAIL (cellar → GmailSend)');
    const todos = await datos(env, DIRECCION);
    for (const [persona, email] of destinatarios(env)) {
      try { const r = await armaVendedor(env, persona, todos), para = prueba ? env.RESUMEN_PARA : email;
        await env.MAIL.send(para, prueba ? `[Prueba para ${persona}] ${r.asunto}` : r.asunto, r.html);
        out.envios.push({ persona, para, ok: true, asunto: r.asunto, lectura: r.fuente }); }
      catch (e) { out.envios.push({ persona, ok: false, error: String(e.message || e) }); }
    }
  } catch (e) { out.error = String(e.message || e); }
  if (!prueba) await setMeta(env, 'equipo', JSON.stringify(out));
  return out;
}
// Sends it to RESUMEN_PARA through the cellar Worker (GmailSend). The result is kept in meta 'resumen' for Ajustes.
async function enviaResumen(env) {
  let out;
  try {
    if (!env.MAIL) throw new Error('Falta la conexión MAIL (cellar → GmailSend)');
    const r = await armaResumen(env);
    await env.MAIL.send(env.RESUMEN_PARA, r.asunto, r.html);
    out = { at: new Date().toISOString(), ok: true, para: env.RESUMEN_PARA, asunto: r.asunto };
  } catch (e) { out = { at: new Date().toISOString(), ok: false, error: String(e.message || e) }; }
  await setMeta(env, 'resumen', JSON.stringify(out));
  return out;
}

// ---- The week's roll-up for the meeting (src/semanal.js): last week, sent Tuesday morning ----
async function armaSemanal(env, semana) {
  const hoy = hoyEn(env.TZ), lunes = semana || sumaDias(lunesDe(hoy), -7), dom = sumaDias(lunes, 6);
  const m = await modelo(env), tareas = (await env.DB.prepare('SELECT * FROM tareas').all()).results;
  const calidad = (await env.DB.prepare('SELECT * FROM kpi_calidad WHERE semana = ?').bind(lunes).all()).results.map((r) => { let z = []; try { z = JSON.parse(r.razones); } catch { /* keep empty */ } return { ...r, razones: z }; });
  const enSem = (f) => f >= lunes && f <= dom;
  const puntos = await puntosJunta(env, (m.contactos || []).filter((c) => enSem(c.fecha)), tareas.filter((t) => t.estado === 'hecha' && enSem(t.hecha_fecha || '')), (m.ordenes || []).filter((o) => enSem(o.fecha)));
  return resumenSemanal({ m, tareas, congeladas: await congeladas(env), calidad, lunes, hoy, puntos });
}
async function enviaSemanal(env, semana) {
  let out;
  try { if (!env.MAIL) throw new Error('Falta la conexión MAIL (cellar → GmailSend)');
    const r = await armaSemanal(env, semana); await env.MAIL.send(env.RESUMEN_PARA, r.asunto, r.html);
    out = { at: new Date().toISOString(), ok: true, asunto: r.asunto }; }
  catch (e) { out = { at: new Date().toISOString(), ok: false, error: String(e.message || e) }; }
  await setMeta(env, 'semanal', JSON.stringify(out));
  return out;
}

// ---- Quality of the contacts (src/calidad.js): last week, scored once the week has closed ----
async function calidadSemana(env, rehacer = false, semana) {
  const hoy = hoyEn(env.TZ), lunes = semana || sumaDias(lunesDe(hoy), -7);
  if (sumaDias(lunes, 7) >= hoy && !semana) return { skipped: 'La semana todavía no cierra' };
  try { const m = await modelo(env); const r = await calificaSemana(env, m.contactos, lunes, { rehacer });
    await setMeta(env, 'sync_calidad', JSON.stringify({ at: new Date().toISOString(), ok: true, semana: lunes, ...r })); return r; }
  catch (e) { await setMeta(env, 'sync_calidad', JSON.stringify({ at: new Date().toISOString(), ok: false, error: String(e.message || e) })); return { error: String(e.message || e) }; }
}

// ---- The weekly rule: frozen weeks ----
async function congeladas(env) {
  const L = (await env.DB.prepare('SELECT * FROM semanas_regla ORDER BY semana DESC, persona').all()).results;
  return L.map((r) => { let d = {}, z = []; try { d = JSON.parse(r.detalle); z = JSON.parse(r.razones); } catch { /* keep empty */ }
    return { semana: r.semana, persona: r.persona, hasta: sumaDias(r.semana, 6), limite: sumaDias(r.semana, 7), contactos: r.contactos, al_dia: !!r.al_dia, razones: z,
      tarde: d.tarde || [], sin_fecha: d.sin_fecha || [], vencidas: d.vencidas || [], congelado: r.congelado }; });
}
// Freezes last week for each rep, once its Monday deadline has passed. Runs every morning; only writes a week not yet frozen.
export async function congelaSemana(env, hoy = hoyEn(env.TZ)) {
  const lunes = sumaDias(lunesDe(hoy), -7);
  if (sumaDias(lunes, 7) >= hoy) return;
  const m = await modelo(env);
  await env.DB.batch(GENTE.map((g) => { const w = semanaDe(m.contactos, m.seguimiento, g, lunes);
    return env.DB.prepare('INSERT OR IGNORE INTO semanas_regla (semana, persona, contactos, al_dia, razones, detalle, congelado) VALUES (?,?,?,?,?,?,?)')
      .bind(lunes, g, w.contactos, w.al_dia ? 1 : 0, JSON.stringify(w.razones), JSON.stringify({ tarde: w.tarde, sin_fecha: w.sin_fecha, vencidas: w.vencidas }), hoy); }));
}
