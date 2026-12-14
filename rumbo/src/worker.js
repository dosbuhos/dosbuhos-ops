// Rumbo — the F&B director's guide: his initiatives, weekly check-ins, wins and a score per initiative.
// Served behind the Hub at /rumbo/. The scoring rules live in src/score.js; the ideas library in src/data/biblioteca.json.
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { calificar, general, lectura, hoyEn, masDias, dias, ETAPAS, ACTIVAS, VENTANA } from './score.js';
import { club, clubDias, clubNuevos } from './club.js';
import { resenas } from './resenas.js';
import { tablero, lectura as lecturaQ, trimestre, lunes, mesDeSemana } from './kpis.js';
import biblioteca from './data/biblioteca.json';
import rol from './data/rol.json';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (msg, status = 400) => json({ error: msg }, status);
const AREAS = ['bar', 'restaurante', 'enoturismo', 'eventos', 'club', 'alianzas', 'marketing', 'costos', 'controles', 'equipo'];
const TIPOS_C = ['operador', 'hotel', 'planner', 'etiqueta', 'empresa', 'evento', 'otro'];
const ETAPAS_C = ['contacto', 'conversacion', 'propuesta', 'ganado', 'perdido'];
const AREA_DE_TIPO = { evento: 'eventos', otro: 'alianzas' };   // everything else is an alliance
const TIPO_NOMBRE = { operador: 'tour operator', hotel: 'hotel', planner: 'wedding planner', etiqueta: 'private label', empresa: 'company', evento: 'event', otro: 'client' };
const TEMAS = ['personal', 'servicio', 'cocina', 'proveedores', 'clientes', 'eventos', 'otro'];
const TIPOS = ['ingreso', 'ahorro', 'base'];
const lista = (s) => (s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
const txt = (v, max = 400) => String(v ?? '').trim().slice(0, max);
const fecha = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '');
const num = (v) => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
const ahora = () => new Date().toISOString();
const jparse = (s, d = {}) => { try { return JSON.parse(s || ''); } catch { return d; } };
const TOPE = (env) => Number(env.TOPE_ACTIVAS) || 10;

// Who is asking. Fails closed: without the Hub's signature nothing is served (the workers.dev address is public).
async function quien(request, env) {
  let who = null;
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) who = { email: env.DEV_USER, name: env.DEV_NAME || 'Dev', hubAdmin: env.DEV_ADMIN === '1' };
  else if (env.HUB_SECRET) who = await hubUser(request, env);
  if (!who) return null;
  const email = who.email.toLowerCase();
  const admin = !!who.hubAdmin || lista(env.ADMIN_EMAILS).includes(email);
  const director = lista(env.DIRECTOR_EMAILS).includes(email);
  return { email, nombre: who.name || email, admin, director, puede: admin || director };
}

const all = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results);

async function estado(env, yo) {
  const hoy = hoyEn(env.TZ);
  const desde = masDias(hoy, -(VENTANA - 1));
  const [inis, medidas, pasos, registros, logros, comentarios, cl, mando, contactos] = await Promise.all([
    all(env, 'SELECT * FROM iniciativas ORDER BY id'), all(env, 'SELECT * FROM medidas ORDER BY id'), all(env, 'SELECT * FROM pasos ORDER BY orden, id'),
    all(env, 'SELECT * FROM registros ORDER BY fecha DESC, id DESC'), all(env, 'SELECT * FROM logros ORDER BY fecha DESC, id DESC'),
    all(env, 'SELECT * FROM comentarios ORDER BY id'), club(env, hoy),
    all(env, 'SELECT * FROM mando WHERE fecha >= ? ORDER BY fecha DESC, id DESC', masDias(hoy, -120)),
    all(env, 'SELECT * FROM contactos ORDER BY id DESC')]);
  const [reps, cier, bases, cd] = await Promise.all([all(env, 'SELECT * FROM reportes ORDER BY semana DESC'), all(env, 'SELECT * FROM cierres ORDER BY mes DESC'),
    all(env, 'SELECT * FROM kpi_base'), clubDias(env, trimestre(masDias(trimestre(hoy).inicio, -1)).inicio)]);
  const desdeSc0 = fecha(env.SCORECARD_DESDE) || hoy;
  const [gg, acts, ventas, nuevos, ajC] = await Promise.all([resenas(env, trimestre(masDias(trimestre(hoy).inicio, -1)).inicio),
    all(env, 'SELECT * FROM actividades ORDER BY fecha DESC, id DESC'), all(env, 'SELECT * FROM club_ventas ORDER BY inicio DESC, id DESC'),
    clubNuevos(env, masDias(desdeSc0 < hoy ? desdeSc0 : hoy, -30)), env.DB.prepare("SELECT v FROM ajustes WHERE k = 'comision_club'").first()]);
  // CRM history on each lead, newest first, and the meetings with partners that feed KPI 7.
  for (const c of contactos) { c.actividades = acts.filter((a) => a.contacto_id === c.id); c.ultimoToque = c.actividades[0] ? c.actividades[0].fecha : ''; }
  const reunionesDias = {};
  for (const a of acts) { const c = contactos.find((x) => x.id === a.contacto_id);
    if (a.tipo === 'reunion' && c && ['operador', 'hotel', 'planner'].includes(c.tipo)) reunionesDias[a.fecha] = (reunionesDias[a.fecha] || 0) + 1; }
  // The Google rating's baseline is the listing's rating the first time Rumbo sees it after the scorecard starts.
  if (gg && gg.promedio != null && hoy >= (fecha(env.SCORECARD_DESDE) || '') && !bases.some((b) => b.kpi === 13)) {
    await env.DB.prepare("INSERT OR IGNORE INTO kpi_base (kpi, base, por, actualizado) VALUES (13, ?, 'auto', ?)").bind(gg.promedio, ahora()).run();
    bases.push({ kpi: 13, base: gg.promedio, por: 'auto' });
  }
  const autos = cl ? { club_altas: cl.altas, club_neto: cl.neto } : {};
  for (const r of registros) { try { r.valores = JSON.parse(r.valores || '{}'); } catch { r.valores = {}; } }
  const por = (rows, k) => rows.reduce((m, r) => (m.set(r[k], [...(m.get(r[k]) || []), r]), m), new Map());
  const mI = por(medidas, 'iniciativa_id'), pI = por(pasos, 'iniciativa_id'), rI = por(registros, 'iniciativa_id');
  const iniciativas = inis.map((i) => {
    const o = { ...i, medidas: mI.get(i.id) || [], pasos: pI.get(i.id) || [], registros: rI.get(i.id) || [] };
    o.score = calificar(o, hoy, autos);
    o.medidas = o.medidas.map((m) => ({ ...m, lectura: lectura(m, o.registros, hoy, autos) }));
    o.logros = logros.filter((l) => l.iniciativa_id === i.id).length;
    // Tracker columns: actual revenue (check-in impact plus won leads), estimated margin, and the 60-day rule.
    o.real = registros.filter((r) => r.iniciativa_id === i.id).reduce((a, r) => a + (r.impacto || 0), 0)
      + contactos.filter((c) => c.iniciativa_id === i.id && c.etapa === 'ganado').reduce((a, c) => a + (c.valor || 0), 0);
    o.margenEst = o.real > 0 && o.costo != null ? Math.round(100 * (o.real - o.costo) / o.real) : null;
    o.diasVivo = i.etapa === 'marcha' && i.lanzada ? dias(i.lanzada, hoy) : null;
    o.sin60 = o.diasVivo != null && o.diasVivo >= 60 && o.real <= 0 && i.tipo !== 'base';
    return o;
  });
  // Money made or saved, as estimated at each check-in: last 28 days and since the start, split by the initiative's type.
  const tipoDe = new Map(inis.map((i) => [i.id, i.tipo]));
  const impacto = { ventana: 0, total: 0, ingreso: 0, ahorro: 0, registros: 0 }, v28 = { ingreso: 0, ahorro: 0 };
  for (const r of registros) if (r.impacto) {
    const k = tipoDe.get(r.iniciativa_id) === 'ahorro' ? 'ahorro' : 'ingreso';
    impacto.total += r.impacto; impacto.registros++; impacto[k] += r.impacto;
    if (r.fecha >= desde) { impacto.ventana += r.impacto; v28[k] += r.impacto; }
  }
  // Won leads count as revenue from the day they were won.
  for (const c of contactos) if (c.etapa === 'ganado' && c.valor) {
    impacto.total += c.valor; impacto.ingreso += c.valor; impacto.registros++;
    if (c.cerrado >= desde) { impacto.ventana += c.valor; v28.ingreso += c.valor; }
  }
  // Admins only: does the logged work cover what the role costs? Savings count in full, revenue at the margin.
  let cobertura = null;
  if (yo.admin && !yo.director) {
    const aj = Object.fromEntries((await all(env, 'SELECT k, v FROM ajustes')).map((x) => [x.k, x.v]));
    const costo = Number(aj.costo_mensual) || 0, margen = aj.margen != null ? Number(aj.margen) : 35;
    const aporte = Math.round(v28.ahorro + v28.ingreso * margen / 100);
    cobertura = { costo, margen, ingreso: v28.ingreso, ahorro: v28.ahorro, aporte, pct: costo ? Math.round(100 * aporte / costo) : null,
      ingresoNecesario: costo && margen ? Math.round((costo - Math.min(costo, v28.ahorro)) / (margen / 100)) : null };
  }
  // The restaurant in the team's hands: what they solved without escalating vs. each time Eric stepped in, last 28 days.
  const m28 = mando.filter((m) => m.fecha >= desde), res = m28.filter((m) => m.tipo === 'resuelto').length, inter = m28.length - res;
  const autonomia = { resueltos: res, intervenciones: inter, pct: m28.length ? Math.round(100 * res / m28.length) : null, meta: 95, recientes: mando.slice(0, 30) };
  // ---- Eric's scorecard (src/kpis.js), fed by the Monday reports, the monthly closes, the club and the CRM.
  const reportes = reps.map((r) => ({ ...r, datos: jparse(r.datos) })), cierres = cier.map((c) => ({ ...c, datos: jparse(c.datos) }));
  const visitantesMes = {};
  for (const r of reportes) { const v = Number(r.datos.visitantes); if (v) { const m = mesDeSemana(r.semana); visitantesMes[m] = (visitantesMes[m] || 0) + v; } }
  const ctx = { reportes: reportes.map((r) => ({ semana: r.semana, ...r.datos })), cierres, club: cd, iniciativas: inis, contactos, desde: fecha(env.SCORECARD_DESDE),
    bases: Object.fromEntries(bases.map((b) => [b.kpi, b.base])), basesAuto: bases.filter((b) => b.por === 'auto').map((b) => b.kpi), visitantesMes, reuniones: reunionesDias,
    google: gg ? { promedio: gg.promedio, dias5: Object.fromEntries(Object.entries(gg.dias).map(([d, x]) => [d, x.n5])) } : null };
  const tb = tablero(ctx, hoy), qAnt = trimestre(masDias(trimestre(hoy).inicio, -1)), tbAnt = tablero(ctx, qAnt.fin);
  // The Monday report: the week that ended last Sunday, due Monday before noon. Automatic lines are filled here.
  const semanaDebida = masDias(lunes(hoy), -7);
  const sumDias = (dd, a, b) => Object.entries(dd || {}).filter(([d]) => d >= a && d <= b).reduce((x, [, k]) => x + k, 0);
  const autoReporte = (sem) => { const fin = masDias(sem, 6);
    return { club: cd ? sumDias(cd.altas, sem, fin) : null, clubMes: cd ? sumDias(cd.altas, fin.slice(0, 7) + '-01', fin) : null,
      socios: contactos.filter((c) => c.etapa === 'ganado' && ['operador', 'hotel', 'planner'].includes(c.tipo) && c.cerrado >= sem && c.cerrado <= fin).map((c) => c.negocio || c.nombre),
      lanzadas: inis.filter((i) => i.lanzada >= sem && i.lanzada <= fin).map((i) => i.titulo),
      logros: logros.filter((l) => l.fecha >= sem && l.fecha <= fin).map((l) => l.titulo),
      reuniones: Object.entries(reunionesDias).filter(([d]) => d >= sem && d <= fin).reduce((x, [, k]) => x + k, 0),
      ventasClub: ventas.filter((v) => v.inicio >= sem && v.inicio <= fin).length,
      resenas: gg ? Object.entries(gg.dias).filter(([d]) => d >= sem && d <= fin).reduce((x, [, v]) => ({ n: x.n + v.n, n5: x.n5 + v.n5 }), { n: 0, n5: 0 }) : null }; };
  const desdeSc = fecha(env.SCORECARD_DESDE) || '0000';
  const semanas = [...new Set([semanaDebida, lunes(hoy), ...reportes.map((r) => r.semana)])].filter((x) => x >= lunes(desdeSc === '0000' ? '2000-01-03' : desdeSc)).sort().reverse().slice(0, 16);
  const informes = semanas.map((s) => { const r = reportes.find((x) => x.semana === s);
    return { semana: s, datos: r ? r.datos : {}, enviado: r ? r.enviado : '', actualizado: r ? r.actualizado : '', auto: autoReporte(s) }; });
  return { hoy, ventana: VENTANA, yo, desde: fecha(env.SCORECARD_DESDE), tablero: tb, tableroAnt: tbAnt, lecturaQ: lecturaQ(tb, tbAnt), informes, semanaDebida, cierres: cierres.slice(0, 12),
    enCurso: inis.filter((i) => i.etapa === 'marcha').map((i) => i.titulo),
    // Wine club sign-ups he claims (commission basis) and the new subscriptions still unclaimed.
    clubVentas: ventas, clubNuevos: nuevos ? nuevos.map((x) => ({ ...x, reclamada: ventas.some((v) => v.subscription_id === x.id) })) : null,
    comisionClub: ajC && ajC.v !== '' ? Number(ajC.v) : null,
    google: gg ? { promedio: gg.promedio, total: gg.total, ultima: gg.ultima, menciones: gg.menciones,
      mes5: Object.entries(gg.dias).filter(([d]) => d.startsWith(hoy.slice(0, 7))).reduce((x, [, v]) => x + v.n5, 0) } : null, iniciativas, logros, comentarios, club: cl, score: general(iniciativas, hoy, autos), impacto, cobertura, autonomia, contactos, tiposContacto: TIPOS_C, temas: TEMAS,
    tope: TOPE(env), activas: iniciativas.filter((i) => ACTIVAS.includes(i.etapa)).length, biblioteca, rol, areas: AREAS };
}

async function activas(env) { return (await env.DB.prepare(`SELECT COUNT(*) n FROM iniciativas WHERE etapa IN ('planeacion','marcha')`).first()).n; }
const medidaOk = (m) => ({ nombre: txt(m.nombre, 80), unidad: txt(m.unidad, 16), meta: num(m.meta), periodo: m.periodo === 'semana' ? 'semana' : 'mes',
  modo: m.modo === 'ultimo' ? 'ultimo' : 'suma', sentido: m.sentido === 'baja' ? 'baja' : 'sube', auto: ['club_altas', 'club_neto'].includes(m.auto) ? m.auto : '' });
const insMedida = (env, id, m) => env.DB.prepare('INSERT INTO medidas (iniciativa_id, nombre, unidad, meta, periodo, modo, sentido, auto) VALUES (?,?,?,?,?,?,?,?)')
  .bind(id, m.nombre, m.unidad, m.meta, m.periodo, m.modo, m.sentido, m.auto);

async function api(request, env, url, yo) {
  const p = url.pathname.replace(/^\/api/, ''), M = request.method;
  if (M === 'GET' && p === '/estado') return json(await estado(env, yo));
  const mArch = p.match(/^\/archivos\/(\d+)$/);
  if (M === 'GET' && mArch) {
    const a = await env.DB.prepare('SELECT mime, datos FROM archivos WHERE id = ?').bind(+mArch[1]).first();
    if (!a) return mal('Not found', 404);
    return new Response(a.datos instanceof ArrayBuffer ? a.datos : new Uint8Array(a.datos), { headers: { 'content-type': a.mime, 'cache-control': 'private, max-age=86400' } });
  }
  if (M === 'GET') return mal('Not found', 404);
  const b = M === 'DELETE' ? {} : await request.json().catch(() => ({}));

  // Comments: anyone who can open the app.
  if (M === 'POST' && p === '/comentarios') {
    const t = txt(b.texto, 1000); if (!t || !['iniciativa', 'logro'].includes(b.tipo) || !Number(b.ref_id)) return mal('Write a comment');
    await env.DB.prepare('INSERT INTO comentarios (tipo, ref_id, texto, por, nombre, creado) VALUES (?,?,?,?,?,?)').bind(b.tipo, +b.ref_id, t, yo.email, yo.nombre, ahora()).run();
    return json({ ok: true });
  }
  const mCom = p.match(/^\/comentarios\/(\d+)$/);
  if (M === 'DELETE' && mCom) { await env.DB.prepare('DELETE FROM comentarios WHERE id = ? AND (por = ? OR ? = 1)').bind(+mCom[1], yo.email, yo.admin ? 1 : 0).run(); return json({ ok: true }); }

  if (!yo.puede) return mal('Read only', 403);

  // ---- Private settings (admins who are not the director): monthly cost and margin.
  if (M === 'PUT' && p === '/ajustes') {
    if (!yo.admin || yo.director) return mal('Owner only', 403);
    const costo = num(b.costo_mensual), margen = num(b.margen);
    if (costo == null || costo < 0 || margen == null || margen <= 0 || margen > 100) return mal('Check the cost and margin');
    await env.DB.batch([['costo_mensual', costo], ['margen', margen]].map(([k, v]) =>
      env.DB.prepare('INSERT INTO ajustes (k, v, actualizado, por) VALUES (?,?,?,?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, actualizado = excluded.actualizado, por = excluded.por').bind(k, String(v), ahora(), yo.email)));
    return json({ ok: true });
  }

  // ---- The restaurant in the team's hands. The director logs what was solved; an admin logs each time they stepped in.
  if (M === 'POST' && p === '/mando') {
    const tipo = b.tipo === 'intervencion' ? 'intervencion' : 'resuelto';
    if (tipo === 'intervencion' && !yo.admin) return mal('Only the owner logs his own interventions', 403);
    const f = fecha(b.fecha) || hoyEn(env.TZ); if (f > hoyEn(env.TZ)) return mal('The date can\'t be in the future');
    await env.DB.prepare('INSERT INTO mando (tipo, fecha, tema, nota, por, nombre, creado) VALUES (?,?,?,?,?,?,?)')
      .bind(tipo, f, TEMAS.includes(b.tema) ? b.tema : 'otro', txt(b.nota, 400), yo.email, yo.nombre, ahora()).run();
    return json({ ok: true });
  }
  const mMando = p.match(/^\/mando\/(\d+)$/);
  if (mMando && M === 'DELETE') { await env.DB.prepare('DELETE FROM mando WHERE id = ? AND (por = ? OR ? = 1)').bind(+mMando[1], yo.email, yo.admin ? 1 : 0).run(); return json({ ok: true }); }

  // ---- The Monday report and the monthly close. Numbers only where numbers go; text is trimmed.
  const mRep = p.match(/^\/reportes\/(\d{4}-\d{2}-\d{2})$/);
  if (mRep && M === 'PUT') {
    const sem = mRep[1]; if (lunes(sem) !== sem || sem > hoyEn(env.TZ)) return mal('Pick the Monday of a week that has started');
    const d = b.datos || {}, v = d.ventas || {};
    const datos = { ventas: { restaurante: num(v.restaurante), enoturismo: num(v.enoturismo), eventos: num(v.eventos) },
      cubiertos: num(d.cubiertos), visitantes: num(d.visitantes), resenas: num(d.resenas), resenas_5: num(d.resenas_5), reuniones: num(d.reuniones),
      promociones: txt(d.promociones, 600),
      ganados: [0, 1, 2].map((i) => txt((d.ganados || [])[i], 300)), problemas: [0, 1, 2].map((i) => txt((d.problemas || [])[i], 300)),
      ayuda: (d.ayuda || []).slice(0, 6).map((x) => ({ de: txt(x.de, 40), que: txt(x.que, 300), cuando: fecha(x.cuando) })).filter((x) => x.que) };
    const antes = await env.DB.prepare('SELECT enviado FROM reportes WHERE semana = ?').bind(sem).first();
    const enviado = b.enviar ? (antes && antes.enviado) || ahora() : (antes ? antes.enviado : '');
    await env.DB.prepare('INSERT INTO reportes (semana, datos, enviado, por, actualizado) VALUES (?,?,?,?,?) ON CONFLICT(semana) DO UPDATE SET datos = excluded.datos, enviado = excluded.enviado, por = excluded.por, actualizado = excluded.actualizado')
      .bind(sem, JSON.stringify(datos), enviado, yo.email, ahora()).run();
    return json({ ok: true, enviado });
  }
  const mCie = p.match(/^\/cierres\/(\d{4}-\d{2})$/);
  if (mCie && M === 'PUT') {
    const mes = mCie[1]; if (mes > hoyEn(env.TZ).slice(0, 7)) return mal('That month has not started');
    const d = b.datos || {}, campos = ['costo_alimentos', 'costo_bebidas', 'nomina', 'merma', 'eventos', 'eventos_paquete', 'paquetes', 'quejas', 'quejas_resueltas', 'google'];
    const datos = Object.fromEntries(campos.map((k) => [k, num(d[k])]));
    if (datos.google != null && (datos.google < 1 || datos.google > 5)) return mal('The Google rating goes from 1 to 5');
    if (datos.quejas_resueltas != null && datos.quejas != null && datos.quejas_resueltas > datos.quejas) return mal('Resolved complaints can’t be more than complaints received');
    await env.DB.prepare('INSERT INTO cierres (mes, datos, por, actualizado) VALUES (?,?,?,?) ON CONFLICT(mes) DO UPDATE SET datos = excluded.datos, por = excluded.por, actualizado = excluded.actualizado')
      .bind(mes, JSON.stringify(datos), yo.email, ahora()).run();
    return json({ ok: true });
  }
  const mBase = p.match(/^\/bases\/(\d+)$/);
  if (mBase && M === 'PUT') {
    if (!yo.admin || yo.director) return mal('Owner only', 403);
    const base = num(b.base);
    if (base == null) await env.DB.prepare('DELETE FROM kpi_base WHERE kpi = ?').bind(+mBase[1]).run();
    else await env.DB.prepare('INSERT INTO kpi_base (kpi, base, por, actualizado) VALUES (?,?,?,?) ON CONFLICT(kpi) DO UPDATE SET base = excluded.base, por = excluded.por, actualizado = excluded.actualizado').bind(+mBase[1], base, yo.email, ahora()).run();
    return json({ ok: true });
  }

  // ---- Initiatives
  if (M === 'POST' && p === '/iniciativas') {
    const carta = b.clave ? biblioteca.find((c) => c.clave === b.clave) : null;
    if (b.clave && !carta) return mal('That idea does not exist');
    if (carta && (await env.DB.prepare(`SELECT id FROM iniciativas WHERE clave = ? AND etapa NOT IN ('cerrada')`).bind(carta.clave).first())) return mal('You already have this initiative');
    // A suggestion from an admin who is not the director lands as an idea; so does anything past the cap.
    const sugerida = yo.admin && !yo.director;
    let etapa = sugerida || b.etapa === 'idea' ? 'idea' : 'planeacion';
    const tope = TOPE(env); let aviso = '';
    if (etapa === 'planeacion' && (await activas(env)) >= tope) { etapa = 'idea'; aviso = `You already have ${tope} active initiatives. Saved as an idea: close or pause one to start it.`; }
    const titulo = txt(carta ? carta.titulo : b.titulo, 120); if (!titulo) return mal('Enter a title');
    const area = AREAS.includes(carta?.area || b.area) ? carta?.area || b.area : 'restaurante', tipo = TIPOS.includes(carta?.tipo || b.tipo) ? carta?.tipo || b.tipo : 'ingreso';
    const r = await env.DB.prepare('INSERT INTO iniciativas (titulo, area, tipo, origen, clave, porque, etapa, creado, por, actualizado) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .bind(titulo, area, tipo, sugerida ? 'sugerida' : carta ? 'biblioteca' : 'propia', carta?.clave || '', txt(carta ? carta.paga : b.porque, 600), etapa, ahora(), yo.email, ahora()).run();
    const id = r.meta.last_row_id, lote = [];
    (carta ? carta.pasos : (b.pasos || [])).map((t) => txt(t, 200)).filter(Boolean).slice(0, 12).forEach((t, i) => lote.push(env.DB.prepare('INSERT INTO pasos (iniciativa_id, texto, orden) VALUES (?,?,?)').bind(id, t, i)));
    (carta ? carta.medidas : (b.medidas || [])).map(medidaOk).filter((m) => m.nombre).slice(0, 6).forEach((m) => lote.push(insMedida(env, id, m)));
    if (lote.length) await env.DB.batch(lote);
    return json({ ok: true, id, etapa, aviso });
  }
  const mIni = p.match(/^\/iniciativas\/(\d+)(?:\/(pasos|medidas|registros))?$/);
  if (mIni) {
    const id = +mIni[1], sub = mIni[2];
    const ini = await env.DB.prepare('SELECT * FROM iniciativas WHERE id = ?').bind(id).first();
    if (!ini) return mal('Not found', 404);
    if (!sub && M === 'PATCH') {
      const set = [], val = [];
      if (b.etapa !== undefined) {
        if (!ETAPAS.includes(b.etapa)) return mal('Invalid stage');
        const tope = TOPE(env);
        if (ACTIVAS.includes(b.etapa) && !ACTIVAS.includes(ini.etapa) && (await activas(env)) >= tope) return mal(`You already have ${tope} active initiatives. Close or pause one first.`, 409);
        set.push('etapa = ?'); val.push(b.etapa);
        // Going Live stamps the launch date the 60-day rule counts from.
        if (b.etapa === 'marcha' && !ini.lanzada && b.lanzada === undefined) { set.push('lanzada = ?'); val.push(hoyEn(env.TZ)); }
      }
      if (b.titulo !== undefined) { const t = txt(b.titulo, 120); if (!t) return mal('Enter a title'); set.push('titulo = ?'); val.push(t); }
      if (b.porque !== undefined) { set.push('porque = ?'); val.push(txt(b.porque, 600)); }
      if (b.area !== undefined && AREAS.includes(b.area)) { set.push('area = ?'); val.push(b.area); }
      if (b.tipo !== undefined && TIPOS.includes(b.tipo)) { set.push('tipo = ?'); val.push(b.tipo); }
      if (b.siguiente !== undefined) { set.push('siguiente = ?'); val.push(txt(b.siguiente, 200)); }
      if (b.siguiente_fecha !== undefined) { set.push('siguiente_fecha = ?'); val.push(fecha(b.siguiente_fecha)); }
      if (b.revisar !== undefined) { set.push('revisar = ?'); val.push(b.revisar ? 1 : 0); }
      if (b.meta_ingreso !== undefined) { set.push('meta_ingreso = ?'); val.push(num(b.meta_ingreso)); }
      if (b.costo !== undefined) { set.push('costo = ?'); val.push(num(b.costo)); }
      if (b.lanzada !== undefined) { set.push('lanzada = ?'); val.push(fecha(b.lanzada)); }
      if (b.leccion !== undefined) { set.push('leccion = ?'); val.push(txt(b.leccion, 1500)); }
      if (!set.length) return mal('Nothing to change');
      await env.DB.prepare(`UPDATE iniciativas SET ${set.join(', ')}, actualizado = ? WHERE id = ?`).bind(...val, ahora(), id).run();
      return json({ ok: true });
    }
    if (!sub && M === 'DELETE') { await env.DB.batch([env.DB.prepare('DELETE FROM comentarios WHERE tipo = ? AND ref_id = ?').bind('iniciativa', id), env.DB.prepare('DELETE FROM iniciativas WHERE id = ?').bind(id)]); return json({ ok: true }); }
    if (sub === 'pasos' && M === 'POST') {
      const t = txt(b.texto, 200); if (!t) return mal('Enter a milestone');
      const o = await env.DB.prepare('SELECT COALESCE(MAX(orden), -1) + 1 o FROM pasos WHERE iniciativa_id = ?').bind(id).first();
      await env.DB.prepare('INSERT INTO pasos (iniciativa_id, texto, orden) VALUES (?,?,?)').bind(id, t, o.o).run(); return json({ ok: true });
    }
    if (sub === 'medidas' && M === 'POST') { const m = medidaOk(b); if (!m.nombre) return mal('Enter a name'); await insMedida(env, id, m).run(); return json({ ok: true }); }
    if (sub === 'registros' && M === 'POST') {
      const f = fecha(b.fecha) || hoyEn(env.TZ); if (f > hoyEn(env.TZ)) return mal('The date can\'t be in the future');
      const ids = new Set((await all(env, "SELECT id FROM medidas WHERE iniciativa_id = ? AND auto = ''", id)).map((m) => String(m.id))), valores = {};
      for (const [k, v] of Object.entries(b.valores || {})) if (ids.has(String(k)) && num(v) != null) valores[k] = num(v);
      const nota = txt(b.nota, 1000), impacto = num(b.impacto);
      if (!nota && !Object.keys(valores).length && impacto == null) return mal('Enter a number or a note');
      const lote = [env.DB.prepare('INSERT INTO registros (iniciativa_id, fecha, nota, valores, impacto, por, creado) VALUES (?,?,?,?,?,?,?)').bind(id, f, nota, JSON.stringify(valores), impacto, yo.email, ahora())];
      if (b.siguiente !== undefined) lote.push(env.DB.prepare('UPDATE iniciativas SET siguiente = ?, siguiente_fecha = ?, actualizado = ? WHERE id = ?').bind(txt(b.siguiente, 200), fecha(b.siguiente_fecha), ahora(), id));
      // The first check-in on a plan means it is running.
      if (ini.etapa === 'planeacion' && b.arrancar) lote.push(env.DB.prepare("UPDATE iniciativas SET etapa = 'marcha', lanzada = CASE WHEN lanzada = '' THEN ? ELSE lanzada END WHERE id = ?").bind(hoyEn(env.TZ), id));
      await env.DB.batch(lote); return json({ ok: true });
    }
  }
  const mPaso = p.match(/^\/pasos\/(\d+)$/);
  if (mPaso && M === 'PATCH') {
    if (b.hecho !== undefined) await env.DB.prepare('UPDATE pasos SET hecho = ?, hecho_fecha = ? WHERE id = ?').bind(b.hecho ? 1 : 0, b.hecho ? hoyEn(env.TZ) : '', +mPaso[1]).run();
    if (b.texto !== undefined && txt(b.texto, 200)) await env.DB.prepare('UPDATE pasos SET texto = ? WHERE id = ?').bind(txt(b.texto, 200), +mPaso[1]).run();
    return json({ ok: true });
  }
  if (mPaso && M === 'DELETE') { await env.DB.prepare('DELETE FROM pasos WHERE id = ?').bind(+mPaso[1]).run(); return json({ ok: true }); }
  const mMed = p.match(/^\/medidas\/(\d+)$/);
  if (mMed && M === 'PATCH') { const m = medidaOk(b); if (!m.nombre) return mal('Enter a name');
    await env.DB.prepare('UPDATE medidas SET nombre = ?, unidad = ?, meta = ?, periodo = ?, modo = ?, sentido = ? WHERE id = ?').bind(m.nombre, m.unidad, m.meta, m.periodo, m.modo, m.sentido, +mMed[1]).run(); return json({ ok: true }); }
  if (mMed && M === 'DELETE') { await env.DB.prepare('DELETE FROM medidas WHERE id = ?').bind(+mMed[1]).run(); return json({ ok: true }); }
  const mReg = p.match(/^\/registros\/(\d+)$/);
  if (mReg && M === 'DELETE') { await env.DB.prepare('DELETE FROM registros WHERE id = ?').bind(+mReg[1]).run(); return json({ ok: true }); }

  // ---- CRM history: log a touch on a lead, optionally setting its next step in the same go.
  const mAct = p.match(/^\/contactos\/(\d+)\/actividades$/);
  if (mAct && M === 'POST') {
    const cid = +mAct[1], c = await env.DB.prepare('SELECT id, etapa FROM contactos WHERE id = ?').bind(cid).first();
    if (!c) return mal('Not found', 404);
    const tipo = ['llamada', 'whatsapp', 'correo', 'reunion', 'nota'].includes(b.tipo) ? b.tipo : 'nota', f = fecha(b.fecha) || hoyEn(env.TZ);
    if (f > hoyEn(env.TZ)) return mal('The date can’t be in the future');
    const texto = txt(b.texto, 1000); if (!texto && tipo === 'nota') return mal('Write what happened');
    const lote = [env.DB.prepare('INSERT INTO actividades (contacto_id, tipo, texto, fecha, por, creado) VALUES (?,?,?,?,?,?)').bind(cid, tipo, texto, f, yo.email, ahora())];
    if (b.siguiente !== undefined && !['ganado', 'perdido'].includes(c.etapa))
      lote.push(env.DB.prepare('UPDATE contactos SET siguiente = ?, siguiente_fecha = ?, actualizado = ? WHERE id = ?').bind(txt(b.siguiente, 160), fecha(b.siguiente_fecha), ahora(), cid));
    if (b.etapa && ETAPAS_C.includes(b.etapa) && !['ganado', 'perdido'].includes(b.etapa) && b.etapa !== c.etapa)
      lote.push(env.DB.prepare('UPDATE contactos SET etapa = ?, actualizado = ? WHERE id = ?').bind(b.etapa, ahora(), cid));
    await env.DB.batch(lote);
    return json({ ok: true });
  }
  const mActD = p.match(/^\/actividades\/(\d+)$/);
  if (mActD && M === 'DELETE') { await env.DB.prepare('DELETE FROM actividades WHERE id = ?').bind(+mActD[1]).run(); return json({ ok: true }); }

  // ---- Wine club sign-ups he closed. Only real new subscriptions can be claimed, once each.
  if (M === 'POST' && p === '/club-ventas') {
    const sid = Number(b.subscription_id); if (!sid || !env.CLUB) return mal('Pick a sign-up');
    const s = (await clubNuevos(env, '2000-01-01') || []).find((x) => x.id === sid);
    if (!s) return mal('That sign-up isn’t in the club system');
    if (await env.DB.prepare('SELECT 1 FROM club_ventas WHERE subscription_id = ?').bind(sid).first()) return mal('Already claimed', 409);
    await env.DB.prepare('INSERT INTO club_ventas (subscription_id, socio, inicio, monto, cada, quien, nota, por, creado) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(sid, s.socio, s.inicio, s.monto, s.cada, txt(b.quien, 60) || 'Michael', txt(b.nota, 300), yo.email, ahora()).run();
    return json({ ok: true });
  }
  const mCv = p.match(/^\/club-ventas\/(\d+)$/);
  if (mCv && M === 'DELETE') { await env.DB.prepare('DELETE FROM club_ventas WHERE id = ?').bind(+mCv[1]).run(); return json({ ok: true }); }
  if (M === 'PUT' && p === '/comision') {
    if (!yo.admin || yo.director) return mal('Owner only', 403);
    const v = num(b.comision); if (v != null && v < 0) return mal('Check the amount');
    await env.DB.prepare('INSERT INTO ajustes (k, v, actualizado, por) VALUES (?,?,?,?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, actualizado = excluded.actualizado, por = excluded.por').bind('comision_club', v == null ? '' : String(v), ahora(), yo.email).run();
    return json({ ok: true });
  }

  // ---- Leads. Moving to "ganado" creates the win; moving out of it removes that automatic win again.
  const mCon = p.match(/^\/contactos(?:\/(\d+))?$/);
  if (mCon && (M === 'POST' || M === 'PATCH')) {
    const id = mCon[1] ? +mCon[1] : null; if ((M === 'PATCH') !== !!id) return mal('Not found', 404);
    const antes = id ? await env.DB.prepare('SELECT * FROM contactos WHERE id = ?').bind(id).first() : null;
    if (id && !antes) return mal('Not found', 404);
    const c = { ...(antes || { tipo: 'otro', etapa: 'contacto' }) };
    for (const k of ['nombre', 'negocio', 'telefono', 'email', 'siguiente', 'nota']) if (b[k] !== undefined) c[k] = txt(b[k], k === 'nota' ? 800 : 160);
    if (b.tipo !== undefined) c.tipo = TIPOS_C.includes(b.tipo) ? b.tipo : 'otro';
    if (b.etapa !== undefined) { if (!ETAPAS_C.includes(b.etapa)) return mal('Invalid stage'); c.etapa = b.etapa; }
    if (b.valor !== undefined) c.valor = num(b.valor);
    if (b.siguiente_fecha !== undefined) c.siguiente_fecha = fecha(b.siguiente_fecha);
    if (b.iniciativa_id !== undefined) c.iniciativa_id = Number(b.iniciativa_id) || null;
    if (!c.nombre && !c.negocio) return mal('Enter the name or the business');
    const hoy = hoyEn(env.TZ), cerrado = ['ganado', 'perdido'].includes(c.etapa);
    c.cerrado = cerrado ? (antes && antes.etapa === c.etapa && antes.cerrado ? antes.cerrado : hoy) : '';
    if (cerrado) { c.siguiente = ''; c.siguiente_fecha = ''; }
    // The automatic win follows the stage.
    if (c.etapa === 'ganado' && !c.logro_id) {
      const quien = c.negocio || c.nombre, detalle = `Won: ${TIPO_NOMBRE[c.tipo]}${c.valor ? `, estimated value $${Math.round(c.valor).toLocaleString('en-US')}` : ''}.${c.nota ? ' ' + c.nota : ''}`;
      c.logro_id = (await env.DB.prepare('INSERT INTO logros (titulo, detalle, area, iniciativa_id, fecha, etapa, url, revisar, por, creado) VALUES (?,?,?,?,?,?,?,0,?,?)')
        .bind(`Client won: ${quien}`, detalle, AREA_DE_TIPO[c.tipo] || 'alianzas', c.iniciativa_id, c.cerrado, 'resultado', '', yo.email, ahora()).run()).meta.last_row_id;
    } else if (c.etapa !== 'ganado' && c.logro_id && antes && antes.etapa === 'ganado') {
      const lg = await env.DB.prepare('SELECT titulo FROM logros WHERE id = ?').bind(c.logro_id).first();
      if (lg && (lg.titulo.startsWith('Client won:') || lg.titulo.startsWith('Cliente ganado:'))) await env.DB.prepare('DELETE FROM logros WHERE id = ?').bind(c.logro_id).run();
      c.logro_id = null;
    }
    const v = [c.nombre || '', c.negocio || '', c.tipo, c.telefono || '', c.email || '', c.valor ?? null, c.etapa, c.siguiente || '', c.siguiente_fecha || '', c.iniciativa_id ?? null, c.nota || '', c.cerrado, c.logro_id ?? null];
    if (!id) {
      const r = await env.DB.prepare('INSERT INTO contactos (nombre, negocio, tipo, telefono, email, valor, etapa, siguiente, siguiente_fecha, iniciativa_id, nota, cerrado, logro_id, creado, actualizado, por) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(...v, ahora(), ahora(), yo.email).run();
      return json({ ok: true, id: r.meta.last_row_id, ganado: c.etapa === 'ganado' });
    }
    await env.DB.prepare('UPDATE contactos SET nombre = ?, negocio = ?, tipo = ?, telefono = ?, email = ?, valor = ?, etapa = ?, siguiente = ?, siguiente_fecha = ?, iniciativa_id = ?, nota = ?, cerrado = ?, logro_id = ?, actualizado = ? WHERE id = ?')
      .bind(...v, ahora(), id).run();
    return json({ ok: true, ganado: c.etapa === 'ganado' && antes.etapa !== 'ganado' });
  }
  if (mCon && mCon[1] && M === 'DELETE') { await env.DB.prepare('DELETE FROM contactos WHERE id = ?').bind(+mCon[1]).run(); return json({ ok: true }); }

  // ---- Wins
  const mLog = p.match(/^\/logros(?:\/(\d+))?$/);
  if (mLog && (M === 'POST' || M === 'PATCH')) {
    const id = mLog[1] ? +mLog[1] : null; if ((M === 'PATCH') !== !!id) return mal('Not found', 404);
    const titulo = txt(b.titulo, 140); if (!titulo) return mal('Enter a title');
    let url_ = txt(b.url, 500); if (url_ && !/^https?:\/\//i.test(url_)) url_ = 'https://' + url_;
    const v = [titulo, txt(b.detalle, 1500), AREAS.includes(b.area) ? b.area : 'restaurante', Number(b.iniciativa_id) || null, fecha(b.fecha) || hoyEn(env.TZ),
      ['propuesta', 'marcha', 'resultado'].includes(b.etapa) ? b.etapa : 'marcha', url_];
    let archivo = undefined;
    if (b.foto && typeof b.foto === 'string') {
      const m = b.foto.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/); if (!m) return mal('Could not read the photo');
      const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)); if (bin.length > 1_400_000) return mal('The photo is too large');
      archivo = (await env.DB.prepare('INSERT INTO archivos (nombre, mime, datos, bytes, creado, por) VALUES (?,?,?,?,?,?)').bind('logro', m[1], bin, bin.length, ahora(), yo.email).run()).meta.last_row_id;
    } else if (b.foto === null) archivo = null;
    if (!id) {
      const r = await env.DB.prepare('INSERT INTO logros (titulo, detalle, area, iniciativa_id, fecha, etapa, url, archivo_id, por, creado) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(...v, archivo ?? null, yo.email, ahora()).run();
      return json({ ok: true, id: r.meta.last_row_id });
    }
    await env.DB.prepare(`UPDATE logros SET titulo = ?, detalle = ?, area = ?, iniciativa_id = ?, fecha = ?, etapa = ?, url = ?, revisar = 0${archivo !== undefined ? ', archivo_id = ?' : ''} WHERE id = ?`)
      .bind(...v, ...(archivo !== undefined ? [archivo] : []), id).run();
    return json({ ok: true });
  }
  if (mLog && mLog[1] && M === 'DELETE') { await env.DB.batch([env.DB.prepare('DELETE FROM comentarios WHERE tipo = ? AND ref_id = ?').bind('logro', +mLog[1]), env.DB.prepare('DELETE FROM logros WHERE id = ?').bind(+mLog[1])]); return json({ ok: true }); }
  return mal('Not found', 404);
}

export default {
  async fetch(request, env) {
    env = await withHubSecret(env);
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const yo = await quien(request, env);
    if (!yo) return mal('Open Rumbo from the Hub: apps.dosbuhos.com', 401);
    try { return await api(request, env, url, yo); } catch (e) { console.log('api', url.pathname, String(e && e.stack || e)); return mal('Something went wrong. Try again.', 500); }
  },
};
