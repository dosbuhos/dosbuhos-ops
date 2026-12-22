// The roll-up for whoever chases facturas by hand (Brenda): an email every few days with what the robot could not get, and
// the page it links to, where she says what happened with each one. The link is signed and good for 21 days; it opens without the Hub.
import { all, one, run, COMO, hoy, ajustes, fiscales, firma, montoReembolso, debe, cambia, anota, datosDe, MOTIVOS, contacto, fotosDe, masDias, plazoDe, conPlazo } from './comun.js';
import { guardaXML, guardaPDF } from './proceso.js';
import { pidePorCorreo } from './pide.js';
import { clasifica } from './robot.js';

const DIA = 86_400_000;
export async function liga(env, ahora = Date.now()) { const exp = Math.floor((ahora + 21 * DIA) / 1000).toString(36); return `${env.ORIGEN}/b/${exp}-${await firma(env, 'resumen.' + exp)}`; }
export async function ligaValida(env, token, ahora = Date.now()) {
  const [exp, f] = String(token).split('-'); if (!exp || !f || parseInt(exp, 36) * 1000 < ahora) return false;
  const q = await firma(env, 'resumen.' + exp); let d = q.length ^ f.length; for (let i = 0; i < q.length; i++) d |= q.charCodeAt(i) ^ (f.charCodeAt(i) || 0); return d === 0;
}
// Everything that stopped is here at once, also what the robot keeps trying: some vendors give only hours to ask.
// Amazon and Mercado Libre orders stay in the app: only whoever holds the account can ask for those.
const QUIENES = "motivo NOT IN ('cuenta','lista') AND canal<>'eeuu' AND personal=0";
export const PENDIENTES = `SELECT * FROM tickets WHERE estado IN ('manual','pedida') AND ${QUIENES} ORDER BY estado='pedida', CASE WHEN limite='' THEN '9999' ELSE limite END, CASE WHEN vence=0 THEN 9e15 ELSE vence END, id`;
const reintenta = (t) => t.estado === 'manual' && t.revisar > 0 && ['todavia', 'error'].includes(t.motivo);
const POR_PAGAR = "SELECT * FROM tickets WHERE reembolso='pendiente' AND total IS NOT NULL AND estado<>'duplicado' ORDER BY a_quien, fecha, id";
/** What the company owes to people, each with the amount to pay. What people owe the company stays in the app. */
export const porPagar = async (env) => (await all(env, POR_PAGAR)).filter((t) => !debe(t)).map((t) => ({ ...t, total: montoReembolso(t) }));
/** Marks receipts as paid back, with how and the reference. */
export async function paga(env, ids, b, quien) {
  if (!ids.length) return { error: 'Elige al menos un recibo.' };
  if (!COMO.includes(b.como)) return { error: 'Di si fue transferencia, cheque o efectivo.' };
  const en = /^\d{4}-\d\d-\d\d$/.test(b.en || '') ? b.en : hoy(), ref = String(b.ref || '').trim().slice(0, 80); let n = 0;
  for (const id of ids) { const t = await one(env, "SELECT id, pago FROM tickets WHERE id=? AND reembolso='pendiente'", id); if (!t) continue; await cambia(env, id, { reembolso: 'pagado', pagado_en: en, pagado_como: b.como, pagado_ref: ref, pagado_por: quien }); await anota(env, id, `${debe(t) ? 'Devuelto a la empresa' : 'Reembolsado'} por ${b.como}${ref ? ` (${ref})` : ''}.`, quien); n++; }
  return n ? { ok: true, cuantos: n } : { error: 'Esos recibos ya no están pendientes.' };
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pesos = (t) => (t.total == null ? 'Sin monto' : `$${Number(t.total).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${t.moneda === 'MXN' ? '' : ' ' + t.moneda}`);
const dia = (f) => (f ? new Date(f + 'T12:00:00Z').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : 'sin fecha');

const hora = (ms) => new Date(ms).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Mexico_City' });
const poco = (t, ahora) => t.vence - ahora < (t.plazo === 'hoy' || +t.plazo < 24 ? 3 : 12) * 36e5;
const cuando = (ms, ahora) => `${hora(ms)} de ${hoy(ms) === hoy(ahora) ? 'hoy' : hoy(ms) === masDias(hoy(ahora), 1) ? 'mañana' : `el ${dia(hoy(ms))}`}`.replace(' de el ', ' del ');
/** Vendors that give only hours: an email of its own, at once, and another one when little is left (also to whoever uploaded it). */
export async function avisaUrgentes(env, ahora = Date.now()) {
  const aj = await ajustes(env); if (!aj.brenda_correo) return 0;
  const ts = (await all(env, `SELECT * FROM tickets WHERE estado='manual' AND ${QUIENES} AND vence>? AND avisos_u<2 ORDER BY vence`, ahora)).filter((t) => !t.avisos_u || poco(t, ahora)); let n = 0;
  for (const t of ts) {
    const ultimo = poco(t, ahora), nivel = ultimo ? 2 : 1, antes = await run(env, 'UPDATE tickets SET avisos_u=? WHERE id=? AND avisos_u=?', nivel, t.id, t.avisos_u); if (antes?.meta && antes.meta.changes === 0) continue;   // another run is sending it
    const para = [...new Set([...aj.brenda_correo.split(',').map((x) => x.trim()), ...(ultimo && /@dosbuhos\.com$/.test(t.creado_por || '') ? [t.creado_por] : [])])].filter(Boolean).join(','), url = `${await liga(env, ahora)}#t${t.id}`;
    try {
      await env.MAIL.send(para, `URGENTE: factura de ${t.comercio || 'un ticket'}, pedir antes de las ${cuando(t.vence, ahora)}`, `<div style="font:15px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1d2321;max-width:560px;margin:0 auto;padding:8px 4px"><p>Hola ${esc(aj.brenda_nombre || 'Brenda')}:</p><p>Este comercio da muy poco tiempo para facturar y Timbre no pudo pedirla solo. Hay que pedirla <b style="color:#8c1d18">antes de las ${esc(cuando(t.vence, ahora))}</b>.</p><p><b style="font-size:17px">${esc(t.comercio || 'Sin nombre')}</b><br>${pesos(t)} · ${esc(dia(t.fecha))} · ${esc(t.folio)}<br><span style="color:#8c1d18">${esc(t.motivo_texto || MOTIVOS[t.motivo] || '')}</span></p><p><a href="${esc(url)}" style="display:block;background:#0f5a52;color:#fff;text-decoration:none;text-align:center;padding:15px;border-radius:12px;font-weight:600">Ver el ticket y los datos</a></p><p style="color:#5f5a52">${reintenta(t) ? 'Timbre la sigue intentando cada 3 horas. ' : ''}En cuanto la pidas, marca Ya la pedí. Gracias.</p></div>`, 'Timbre');
      await anota(env, t.id, `Aviso urgente a ${para}.`); n++;
    } catch (e) { await run(env, 'UPDATE tickets SET avisos_u=? WHERE id=?', t.avisos_u, t.id); console.log('timbre urgente', t.folio, String(e).slice(0, 200)); }
  }
  return n;
}
export function correo(ts, url, nombre, rs = []) {
  const m = ts.filter((t) => t.estado === 'manual'), p = ts.length - m.length, suma = m.filter((t) => t.moneda === 'MXN').reduce((s, t) => s + (t.total || 0), 0);
  const debe = [...new Set(rs.map((t) => t.moneda))].map((k) => pesos({ moneda: k, total: rs.filter((t) => t.moneda === k).reduce((s, t) => s + t.total, 0) })).join(' y ');
  const urge = m.filter((t) => t.limite && t.limite >= hoy() && t.limite <= masDias(hoy(), 3)), prisa = !urge.length ? '' : urge.length === 1 ? (urge[0].limite === hoy() ? ', 1 vence hoy' : urge[0].limite === masDias(hoy(), 1) ? ', 1 vence mañana' : `, 1 vence el ${dia(urge[0].limite)}`) : `, ${urge.length} vencen en estos días`;
  const asunto = !m.length ? `${rs.length === 1 ? 'Hay 1 reembolso' : `Hay ${rs.length} reembolsos`} por pagar (${debe})` : `${m.length === 1 ? 'Falta 1 factura' : `Faltan ${m.length} facturas`} por pedir${suma ? ` (${pesos({ total: suma, moneda: 'MXN' })})` : ''}${prisa}`;
  const filas = m.map((t) => `<tr><td style="padding:14px 0;border-top:1px solid #e3e0da"><b style="font-size:16px">${esc(t.comercio || 'Sin nombre')}</b><br><span style="font-size:16px">${pesos(t)}</span> · ${esc(dia(t.fecha))} · ${esc(t.folio)}<br><span style="color:#8c1d18">${esc(t.motivo_texto || MOTIVOS[t.motivo] || '')}</span>${t.limite ? `<br><span style="${urge.includes(t) ? 'color:#8c1d18;font-weight:600' : 'color:#5f5a52'}">${t.limite < hoy() ? 'El plazo pasó el' : t.limite === hoy() ? 'Vence hoy,' : 'Pedir antes del'} ${esc(dia(t.limite))}${t.vence > Date.now() ? `, a las ${esc(hora(t.vence))}` : ''}</span>` : ''}${reintenta(t) ? '<br><span style="color:#5f5a52">Timbre también la sigue intentando. Si la pides tú, marca Ya la pedí.</span>' : ''}</td></tr>`).join('');
  return { asunto, html: `<div style="font:15px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1d2321;max-width:560px;margin:0 auto;padding:8px 4px"><p>Hola ${esc(nombre || 'Brenda')}:</p>${m.length ? '<p>Estas compras no se pudieron facturar solas y hay que pedirlas a mano. En la página está la foto de cada ticket y los datos fiscales para copiar; ahí mismo marca cuáles ya pediste.</p>' : ''}${rs.length ? `<p>${rs.length === 1 ? 'Hay 1 recibo' : `Hay ${rs.length} recibos`} por reembolsar: <b>${debe}</b>. En la página están los recibos y a quién se le paga.</p>` : ''}<p><a href="${esc(url)}" style="display:block;background:#0f5a52;color:#fff;text-decoration:none;text-align:center;padding:15px;border-radius:12px;font-weight:600">Abrir la lista</a></p><table style="width:100%;border-collapse:collapse">${filas}</table>${p ? `<p style="color:#5f5a52">Además, ${p === 1 ? 'hay 1 que ya pediste y sigue sin llegar' : `hay ${p} que ya pediste y siguen sin llegar`}.</p>` : ''}<p style="color:#5f5a52">La liga sirve 21 días. Gracias.</p></div>` };
}
/** Sends it if it is due (or now, when asked from the app). */
export async function mandaResumen(env, { ya = false, ahora = Date.now() } = {}) {
  const aj = await ajustes(env), para = aj.brenda_correo;
  if (!para) return { error: `Falta el correo de ${aj.brenda_nombre || 'Brenda'} en Ajustes.` };
  // A few hours of slack, so a run at the same hour two days later still counts as two days.
  // Something she has not been told about goes out the next morning; reminders of the rest, every few days.
  const ts = await all(env, PENDIENTES), nuevas = ts.some((t) => t.estado === 'manual' && !t.avisado);
  if (!ya && !nuevas && ahora - Number(aj.resumen_ultimo || 0) < (Number(aj.resumen_dias) || 2) * DIA - 6 * 3_600_000) return { omitido: 'Todavía no toca.' };
  const rs = await porPagar(env); if (!rs.length && !ts.some((t) => t.estado === 'manual')) return { omitido: 'No hay nada pendiente.' };
  const { asunto, html } = correo(ts, await liga(env, ahora), aj.brenda_nombre, rs);
  await env.MAIL.send(para, asunto, html, 'Timbre');
  await run(env, "INSERT INTO ajustes (clave, valor) VALUES ('resumen_ultimo', ?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor", String(ahora));
  await run(env, "UPDATE tickets SET avisado=? WHERE estado='manual'", ahora);
  return { ok: true, para, cuantas: ts.filter((t) => t.estado === 'manual').length, reembolsos: rs.length };
}

/** The PDF itself, or 404 when nobody uploaded it. */
export async function constancia(env) { const o = await env.ARCHIVO.get('empresa/constancia.pdf'); return o ? new Response(o.body, { headers: { 'content-type': 'application/pdf', 'content-disposition': 'inline; filename="Constancia de situacion fiscal.pdf"', 'cache-control': 'private, max-age=300', 'x-content-type-options': 'nosniff' } }) : json({ error: 'Todavía no se sube la constancia en Ajustes.' }, 404); }
const pideCorreo = async (env, id, quien) => { const r = await pidePorCorreo(env, id, quien); return json(r, r.error ? 400 : 200); };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
/** /b/<token>… : the page, its data, the photos, and what she marks. */
export async function paginaResumen(request, env, url) {
  const [, , token, que, id] = url.pathname.split('/');
  const ok = await ligaValida(env, token);
  if (!que) { const r = await env.ASSETS.fetch(new Request(new URL('/lista.html', url))); return new Response(r.body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' } }); }
  if (!ok) return json({ error: 'La liga ya venció. Usa la del correo más reciente.' }, 403);
  const aj = await ajustes(env), quien = aj.brenda_nombre || 'Brenda';
  if (que === 'datos' && request.method === 'GET') return json({ nombre: quien, constancia: !!aj.constancia, fiscal: fiscales(aj), tickets: (await all(env, PENDIENTES)).map((t) => ({ id: t.id, folio: t.folio, estado: t.estado, comercio: t.comercio, fecha: t.fecha, total: t.total, moneda: t.moneda, limite: t.limite, vence: t.vence, plazo: t.plazo, reintenta: reintenta(t), motivo: t.motivo_texto || MOTIVOS[t.motivo] || '', url: t.a_mano === 1 ? '' : t.url, correo: t.correo_vendedor, correo_en: t.correo_en, telefono: t.telefono, whatsapp: t.whatsapp, datos: datosDe(t), foto: !t.foto_key ? '' : /\.pdf$/.test(t.foto_key) ? 'pdf' : 'img', fotos: fotosDe(t).length })), reembolsos: (await porPagar(env)).map((t) => ({ id: t.id, folio: t.folio, a_quien: t.a_quien, comercio: t.comercio, fecha: t.fecha, total: t.total, moneda: t.moneda, foto: !t.foto_key ? '' : /\.pdf$/.test(t.foto_key) ? 'pdf' : 'img', fotos: fotosDe(t).length })) });
  if (que === 'constancia') return constancia(env);
  if (que === 'paga' && request.method === 'POST') { const b = await request.json().catch(() => ({})), debidos = new Set((await porPagar(env)).map((t) => t.id)), r = await paga(env, [...new Set((b.ids || []).map(Number))].filter((i) => debidos.has(i)).slice(0, 80), b, quien); return json(r, r.error ? 400 : 200); }
  const t = await one(env, "SELECT * FROM tickets WHERE id=? AND personal=0 AND (estado IN ('manual','pedida') OR (reembolso='pendiente' AND pago='persona'))", Number(id)); if (!t) return json({ error: 'Esa compra ya no está pendiente.' }, 404);
  if (que === 'foto' && t.foto_key) { const o = await env.ARCHIVO.get(fotosDe(t)[Number(url.searchParams.get('n')) || 0] || t.foto_key); return o ? new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'image/jpeg', 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' } }) : json({ error: 'Sin foto' }, 404); }
  if (!['manual', 'pedida'].includes(t.estado)) return json({ error: 'Esa compra ya no está pendiente.' }, 404);
  if (que === 'correo' && request.method === 'POST') return pideCorreo(env, t.id, quien);
  if (que === 'marca' && request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    if (b.que === 'plazo') { const p = plazoDe(b.plazo); if (!p) return json({ error: 'Elige un plazo.' }, 400); await cambia(env, t.id, { ...conPlazo(t, p), avisos_u: 1 }); await anota(env, t.id, p === 'no' ? 'Plazo normal para facturar.' : `Plazo corto: ${p === 'hoy' ? 'el mismo día' : `${p} horas`}.`, quien); return json({ ok: true }); }
    const m = { pedida: ['pedida', 'Ya la pidió.'], no_dan: ['sin_factura', 'El comercio no la da.'], falta: ['manual', 'Sigue sin pedirse.'] }[b.que]; if (!m) return json({ error: 'No se entendió.' }, 400);
    await cambia(env, t.id, { estado: m[0], ...(m[0] === 'pedida' ? { pedida_en: Date.now(), ...(!t.url && !t.a_mano ? { a_mano: 1 } : {}) } : {}), ...(b.nota ? { nota: [t.nota, String(b.nota).slice(0, 300)].filter(Boolean).join(' · ') } : {}) }); await anota(env, t.id, m[1] + (b.nota ? ` "${String(b.nota).slice(0, 200)}"` : ''), quien); return json({ ok: true, estado: m[0] });
  }
  if (que === 'contacto' && request.method === 'POST') { const c = contacto(t, await request.json().catch(() => ({}))); if (c.error) return json(c, 400); await cambia(env, t.id, c); await anota(env, t.id, 'Guardó el contacto del comercio.', quien); return json({ ok: true }); }
  if (que === 'archivo' && request.method === 'POST') return recibeArchivo(request, env, t, quien);
  return json({ error: 'No existe.' }, 404);
}
/** An XML or PDF someone got by hand. */
export async function recibeArchivo(request, env, t, quien) {
  if (Number(request.headers.get('content-length') || 0) > 1e7) return json({ error: 'El archivo pesa demasiado.' }, 413);
  const bytes = new Uint8Array(await request.arrayBuffer()), k = clasifica(bytes);
  if (k === 'xml') { const mal = await guardaXML(env, t, bytes, quien); return mal ? json({ error: mal }, 422) : json({ ok: true, estado: 'facturado' }); }
  if (k === 'pdf') { await guardaPDF(env, t, bytes); await anota(env, t.id, 'PDF guardado.', quien); return json({ ok: true, estado: t.estado, falta: 'Falta el XML: es el que cuenta para contabilidad.' }); }
  return json({ error: 'Sube el XML o el PDF de la factura.' }, 415);
}
