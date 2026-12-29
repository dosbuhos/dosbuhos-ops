// Timbre: photographs of tickets and online purchases go in, facturas come out. The page is static (public/); this Worker
// answers /api/* (signed by the Hub) and /b/* (the signed roll-up link). The job for each ticket is src/flujo.js.
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { all, one, run, COMO, CATEGORIAS, esCategoria, FISCALES, FOLIO, MOTIVOS, ajustes, fiscales, anota, cambia, datosDe, urlSegura, hoy, limiteDe, conocido, montoReembolso, debe, reembolsoDe, loVe, contacto, comoPedir, deAntes, fotosDe, lista, plazoDe, conPlazo } from './comun.js';
import { empaqueta } from './zip.js';
import { revisaCorreo, revisaConstancia, sinRespuesta } from './correo.js';
import { numero, reparto, MARCAS } from '../public/reglas.js';
import { revisaContabilidad } from './contabilidad.js';
import { revisaSAT } from './sat.js';
import { cruza, pideCargos } from './tarjetas.js';
import { pidePorCorreo, pideSolo, contestaron } from './pide.js';
import { mandaResumen, avisaUrgentes, paginaResumen, constancia, recibeArchivo, paga } from './resumen.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (m, s = 400) => json({ error: m }, s);
const txt = (v, n = 200) => String(v ?? '').trim().slice(0, n);
const num = numero;

// Fails closed: the workers.dev address is public, so without the Hub's signature nothing is served.
async function quien(request, env) {
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) return { email: env.DEV_USER, nombre: 'Eric', admin: true };
  if (!env.HUB_SECRET) return null;
  const w = await hubUser(request, env); if (!w) return null;
  const n = String(w.name || w.email).split(/[\s@]/)[0]; return { email: w.email.toLowerCase(), nombre: n.charAt(0).toUpperCase() + n.slice(1), admin: !!w.hubAdmin };
}
export async function arranca(env, id) {
  await run(env, 'UPDATE tickets SET corrida=corrida+1, actualizado=? WHERE id=?', Date.now(), id);
  const t = await one(env, 'SELECT corrida FROM tickets WHERE id=?', id);
  await env.FLUJO.create({ id: `t${id}-${t.corrida}-${Date.now().toString(36)}`, params: { id, corrida: t.corrida } });
}
const corto = (t) => ({ id: t.id, folio: t.folio, canal: t.canal, tipo: t.tipo, estado: t.estado, motivo: t.motivo, motivo_texto: t.motivo_texto || (t.estado === 'manual' ? MOTIVOS[t.motivo] || '' : ''), creado: t.creado, nombre: t.nombre, comercio: t.comercio, fecha: t.fecha, total: t.total, moneda: t.moneda, categoria: t.categoria, limite: t.limite, foto: !t.foto_key ? '' : /\.pdf$/.test(t.foto_key) ? 'pdf' : 'img', personal: !!t.personal, parte: t.parte || 0, devolver: t.devolver || 0, pago: t.pago, monto_r: t.reembolso ? montoReembolso(t) : 0, debe: !!t.reembolso && debe(t), mio: t.creado_por, xml: !!t.xml_key, pdf: !!t.pdf_key, nota: t.nota, reembolso: t.reembolso, a_quien: t.a_quien, propina: t.propina, pagado_en: t.pagado_en, pagado_como: t.pagado_como, pagado_ref: t.pagado_ref, dudas: lista(t.dudas), plazo: t.plazo, vence: t.vence, revisar: t.estado === 'manual' && !t.personal && ['todavia', 'error'].includes(t.motivo) ? t.revisar : 0 });

const suyo = (yo, t) => yo.admin || (!!t.creado_por && t.creado_por === yo.email);
async function borra(env, t) { for (const k of fotosDe(t).slice(1)) await env.ARCHIVO.delete(k); for (const k of ['foto_key', 'pantalla_key', 'xml_key', 'pdf_key']) if (t[k]) await env.ARCHIVO.delete(t[k]); if (t.foto_key) await env.ARCHIVO.delete(t.foto_key + '.mini'); await run(env, 'UPDATE facturas_correo SET ticket_id=NULL WHERE ticket_id=?', t.id); await run(env, 'UPDATE cargos SET ticket_id=NULL WHERE ticket_id=?', t.id); await run(env, 'DELETE FROM historial WHERE ticket_id=?', t.id); await run(env, 'DELETE FROM tickets WHERE id=?', t.id); }
/** Everything the sheet shows of one expense, but its history. */
const detalle = (yo, t) => ({ ...corto(t), mio: t.creado_por === yo.email, puede: suyo(yo, t), rfc_emisor: t.rfc_emisor, correo_vendedor: t.correo_vendedor || conocido(t)?.correo || '', telefono: t.telefono, whatsapp: t.whatsapp, a_mano: t.a_mano, correo_en: t.correo_en, iva: t.iva, propina: t.propina, tarjeta: t.tarjeta, fotos: fotosDe(t).length, sat: t.sat_estado, sat_visto: t.sat_visto, url: t.url, qr: t.qr, datos: datosDe(t), uuid: t.uuid, factura_total: t.factura_total, intentos: t.intentos, pantalla: !!t.pantalla_key });
/** Business, personal or a part of each, and who paid: from those two answers comes who owes whom. Returns an error or ''. */
async function reparte(env, t, b, yo) {
  const { error, c, sigue } = reparto(t, b, yo.nombre); if (error) return error; if (c.motivo === 'personal') c.corrida = t.corrida + 1;
  await cambia(env, t.id, c);
  if (!!c.personal !== !!t.personal) await anota(env, t.id, c.personal ? 'Lo marcó como personal.' : 'Lo marcó como gasto de la empresa.', yo.nombre); else if (c.parte !== t.parte) await anota(env, t.id, c.parte ? `Puso $${c.parte.toFixed(2)} como personal.` : 'Quitó la parte personal.', yo.nombre);
  if (c.pago !== t.pago) await anota(env, t.id, c.pago === 'persona' ? `Lo pagó ${c.a_quien || t.a_quien}, de su dinero.` : 'Se pagó con dinero de la empresa.', yo.nombre);
  if (sigue) await arranca(env, t.id); return '';
}
/** The expenses of an export: the ones picked, or a month. Personal ones stay out unless they were picked. */
async function elegidos(env, yo, url) {
  const ids = [...new Set((url.searchParams.get('ids') || '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 400), mes = /^\d{4}(-\d\d)?$/.test(url.searchParams.get('mes') || '') ? url.searchParams.get('mes') : hoy().slice(0, 7);
  const ts = ids.length ? await all(env, `SELECT * FROM tickets WHERE id IN (${ids.join(',')}) ORDER BY fecha, id`) : await all(env, "SELECT * FROM tickets WHERE substr(fecha,1,?)=? AND estado<>'duplicado' AND personal=0 ORDER BY fecha, id", mes.length, mes);
  return { ts: ts.filter((t) => loVe(yo, t)), nombre: ids.length ? `${ids.length} gastos` : `gastos ${mes}` };
}
const limpio = (s) => String(s || '').normalize('NFD').replace(/[^\w ]/g, '').trim().slice(0, 40);

async function api(request, env, yo, url) {
  const p = url.pathname.replace(/^\/api/, ''), m = request.method; let r;
  if (p === '/estado' && m === 'GET') {
    const aj = await ajustes(env), ts = await all(env, 'SELECT * FROM tickets ORDER BY COALESCE(NULLIF(fecha,\'\'), date(creado/1000,\'unixepoch\')) DESC, id DESC LIMIT 1500');
    return json({ yo, hoy: hoy(), categorias: CATEGORIAS, tickets: ts.filter((t) => loVe(yo, t)).map((t) => { const { mio, ...c } = corto(t); return { ...c, mio: mio === yo.email }; }), brenda: aj.brenda_nombre || 'Brenda', constancia: aj.constancia || '', listo: !!(aj.f_rfc && aj.f_cp && aj.f_razon_social),
      ajustes: yo.admin ? { ...Object.fromEntries(FISCALES.map((k) => ['f_' + k, aj['f_' + k] || ''])), brenda_nombre: aj.brenda_nombre, brenda_correo: aj.brenda_correo, resumen_dias: aj.resumen_dias, resumen_ultimo: Number(aj.resumen_ultimo || 0) } : null });
  }
  // Everything about the latest expenses, for the phone to keep: the sheet opens without signal too.
  if (p === '/respaldo' && m === 'GET') {
    const ts = (await all(env, 'SELECT * FROM tickets ORDER BY id DESC LIMIT 500')).filter((t) => loVe(yo, t)), h = {}; for (const x of ts.length ? await all(env, 'SELECT ticket_id, en, quien, texto FROM historial WHERE ticket_id>=? ORDER BY id DESC LIMIT 4000', ts.at(-1).id) : []) (h[x.ticket_id] ||= []).push({ en: x.en, quien: x.quien, texto: x.texto });
    return json({ fiscal: fiscales(await ajustes(env)), tickets: ts.map((t) => ({ ...detalle(yo, t), historial: (h[t.id] || []).slice(0, 12) })) });
  }
  // A new ticket: the photo is the body; the QR the phone read comes in a header field of the query.
  if (p === '/tickets' && m === 'POST') {
    const tipo = (request.headers.get('content-type') || '').split(';')[0]; if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(tipo)) return mal('Manda una foto o un PDF.', 415);
    // The phone gives each photo a name, so one sent twice over a bad signal is stored once.
    const nombre = /^[\w-]{8,60}$/.test(url.searchParams.get('id') || '') ? 'foto:' + url.searchParams.get('id') : null, ya = nombre && await one(env, 'SELECT * FROM tickets WHERE origen_ref=?', nombre); if (ya) return json(corto(ya));
    const b = await request.arrayBuffer(); if (b.byteLength < 800 || b.byteLength > 8e6) return mal('La foto no llegó bien. Intenta otra vez.', 413);
    const qr = txt(url.searchParams.get('qr'), 1500), ahora = Date.now(), key = `fotos/${ahora}-${crypto.randomUUID().slice(0, 8)}.${{ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[tipo]}`;
    await env.ARCHIVO.put(key, b, { httpMetadata: { contentType: tipo } });
    const us = url.searchParams.get('canal') === 'eeuu', mano = !us && url.searchParams.get('mano') === '1', plazo = us ? '' : plazoDe(url.searchParams.get('plazo'));
    const x = await one(env, `INSERT INTO tickets (folio, canal, creado, actualizado, creado_por, nombre, qr, foto_key, moneda, reembolso, a_quien, pago, origen_ref, a_mano) VALUES (${FOLIO}, ?, ?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *`, us ? 'eeuu' : 'fisico', ahora, ahora, yo.email, yo.nombre, us ? '' : qr, key, us ? 'USD' : 'MXN', us ? 'pendiente' : '', us ? yo.nombre : '', us ? 'persona' : '', nombre, mano ? 1 : 0);
    if (plazo) await cambia(env, x.id, conPlazo(x, plazo));
    await anota(env, x.id, us ? 'Recibo de Estados Unidos, por reembolsar.' : mano ? 'Ticket recibido. Se pide a mano.' : qr ? 'Ticket recibido, con QR.' : 'Ticket recibido.', yo.nombre); if (url.searchParams.get('parte') !== '1') await arranca(env, x.id); return json(corto(x), 201);   // parte=1: more photos of this ticket are on their way
  }
  // An online purchase typed by hand (the flights arrive on their own).
  if (p === '/linea' && m === 'POST') {
    const b = await request.json().catch(() => ({})), comercio = txt(b.comercio, 120), fecha = /^\d{4}-\d\d-\d\d$/.test(b.fecha) ? b.fecha : ''; if (!comercio || !fecha) return mal('Faltan el comercio y la fecha de compra.');
    const ref = /^[\w-]{8,60}$/.test(b.id || '') ? 'cel:' + b.id : null, ya = ref && await one(env, 'SELECT * FROM tickets WHERE origen_ref=?', ref); if (ya) return json(corto(ya));   // sent twice over a bad signal, stored once
    const vuelo = b.tipo === 'vuelo', datos = {}; if (txt(b.codigo, 60)) datos[vuelo ? 'Clave de reservación' : 'Número de pedido'] = txt(b.codigo, 60).toUpperCase(); if (vuelo) { datos['Nombre del pasajero'] = txt(b.pas_nombre, 80); datos['Apellidos del pasajero'] = txt(b.pas_apellidos, 80); }
    if (vuelo && (!datos['Clave de reservación'] || !datos['Apellidos del pasajero'])) return mal('Para un vuelo hacen falta la clave y los apellidos del pasajero.');
    const ahora = Date.now(), t = { comercio, url: urlSegura(b.url), qr: '', fecha };
    const x = await one(env, `INSERT INTO tickets (folio, canal, tipo, creado, actualizado, creado_por, nombre, comercio, fecha, total, moneda, categoria, url, datos, limite, origen_ref) VALUES (${FOLIO}, 'linea', ?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *`, vuelo ? 'vuelo' : '', ahora, ahora, yo.email, yo.nombre, comercio, fecha, num(b.total), ['MXN', 'USD', 'EUR'].includes(b.moneda) ? b.moneda : 'MXN', vuelo ? 'vuelos' : esCategoria(b.categoria) ? b.categoria : 'otros', t.url, JSON.stringify(datos), limiteDe(t), ref);
    await anota(env, x.id, 'Compra en línea agregada a mano.', yo.nombre); await arranca(env, x.id); return json(corto(x), 201);
  }
  // The same change on several at once.
  if (p === '/tickets/lote' && m === 'POST') {
    const b = await request.json().catch(() => ({})), ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isInteger))].slice(0, 200); let n = 0, no = 0;
    if ('categoria' in b && !esCategoria(b.categoria)) return mal('Esa categoría no existe.');
    for (const id of ids) { const t = await one(env, 'SELECT * FROM tickets WHERE id=?', id); if (!t || !loVe(yo, t)) continue; if ((b.borrar || 'personal' in b) && !suyo(yo, t)) { no++; continue; }
      if (b.borrar) await borra(env, t); else { if ('categoria' in b) await cambia(env, id, { categoria: b.categoria, cat_manual: 1 }); if ('personal' in b || 'pago' in b) await reparte(env, t, b, yo); } n++; }
    return n ? json({ ok: true, cuantos: n, no }) : mal(no ? 'Solo quien lo subió o un administrador puede hacer eso.' : 'Elige al menos un gasto.');
  }
  if ((r = p.match(/^\/tickets\/(\d+)(?:\/(\w+))?$/))) {
    const t = await one(env, 'SELECT * FROM tickets WHERE id=?', Number(r[1])), a = r[2] || ''; if (!t || !loVe(yo, t)) return mal('Ese ticket ya no está.', 404);
    if (!a && m === 'GET') return json({ ...detalle(yo, t), fiscal: fiscales(await ajustes(env)), historial: await all(env, 'SELECT en, quien, texto FROM historial WHERE ticket_id=? ORDER BY id DESC LIMIT 40', t.id) });
    // Another photo of the same ticket. With ?n it is one part of a batch (sent again, it lands in the same place); `fin` starts the reading.
    if (a === 'foto' && m === 'POST') {
      const tipo = (request.headers.get('content-type') || '').split(';')[0]; if (!['image/jpeg', 'image/png', 'image/webp'].includes(tipo)) return mal('Manda una foto.', 415); if (!t.foto_key) return mal('Ese gasto no tiene ticket.');
      const l = fotosDe(t).slice(1), n = Number(url.searchParams.get('n')) || l.length + 1; if (n < 1 || n > 6 || n > l.length + 1) return mal('Son hasta 7 fotos por ticket.');
      const b = await request.arrayBuffer(); if (b.byteLength < 800 || b.byteLength > 8e6) return mal('La foto no llegó bien. Intenta otra vez.', 413);
      const key = `${t.foto_key}.${n}`; await env.ARCHIVO.put(key, b, { httpMetadata: { contentType: tipo } }); const nueva = !l[n - 1]; l[n - 1] = key; await cambia(env, t.id, { fotos: JSON.stringify(l) });
      // Read again, unless more are coming (`sigue`) or the portal is already being worked on with what there was.
      const lote = url.searchParams.has('n'), primera = lote && t.estado === 'nuevo', leer = lote ? url.searchParams.get('fin') === '1' && (primera || nueva) : url.searchParams.get('sigue') !== '1';
      if (leer && (primera || ['nuevo', 'leyendo', 'manual'].includes(t.estado) || t.canal === 'eeuu')) { if (!primera) { await cambia(env, t.id, { releer: 1, estado: 'leyendo' }); await anota(env, t.id, 'Agregó otra foto del ticket.', yo.nombre); } await arranca(env, t.id); }
      return json({ ok: true, fotos: l.length + 1 });
    }
    if (a === 'mini' && m === 'PUT') { const b = await request.arrayBuffer(); if (t.foto_key && b.byteLength > 200 && b.byteLength < 90_000) await env.ARCHIVO.put(t.foto_key + '.mini', b, { httpMetadata: { contentType: 'image/jpeg' } }); return json({ ok: true }); }
    if (a === 'mini' && m === 'GET') { const o = t.foto_key && (await env.ARCHIVO.get(t.foto_key + '.mini') || (/\.pdf$/.test(t.foto_key) ? null : await env.ARCHIVO.get(t.foto_key))); return o ? new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'image/jpeg', 'cache-control': 'private, max-age=604800', 'x-content-type-options': 'nosniff' } }) : mal('No hay foto.', 404); }
    if (m === 'GET' && ['foto', 'xml', 'pdf', 'pantalla'].includes(a)) {
      const key = a === 'foto' ? fotosDe(t)[Number(url.searchParams.get('n')) || 0] : t[a + '_key'], o = key && await env.ARCHIVO.get(key); if (!o) return mal('Ese archivo no está.', 404);
      const tipo = { xml: 'application/xml', pdf: 'application/pdf' }[a] || o.httpMetadata?.contentType || 'image/jpeg', nombre = `${t.folio} ${t.comercio.normalize('NFD').replace(/[^\w ]/g, '').trim() || 'factura'}.${a}`;
      return new Response(o.body, { headers: { 'content-type': tipo, 'cache-control': 'private, max-age=60', 'x-content-type-options': 'nosniff', ...(a === 'xml' || a === 'pdf' ? { 'content-disposition': `${a === 'xml' ? 'attachment' : 'inline'}; filename="${nombre}"` } : {}) } });
    }
    if (!a && m === 'PUT') {
      const b = await request.json().catch(() => ({})), c = {};
      for (const [k, n] of [['comercio', 120], ['nota', 500]]) if (k in b) c[k] = txt(b[k], n);
      if ('total' in b) { c.total = num(b.total); if (b.total && c.total === null) return mal('El total no es un número.'); }
      if ('fecha' in b) { if (b.fecha && !/^\d{4}-\d\d-\d\d$/.test(b.fecha)) return mal('La fecha no se entiende.'); c.fecha = b.fecha || ''; if (c.fecha !== t.fecha) c.limite = limiteDe({ ...t, ...c }); }
      if ('categoria' in b) { if (!esCategoria(b.categoria)) return mal('Esa categoría no existe.'); c.categoria = b.categoria; c.cat_manual = 1; }
      const k = contacto(t, b); if (k.error) return mal(k.error); Object.assign(c, k);
      if ('a_quien' in b) c.a_quien = txt(b.a_quien, 80);
      if (('personal' in b || 'parte' in b) && !suyo(yo, t)) return mal('Solo quien lo subió o un administrador puede hacerlo personal.', 403);
      if ('url' in b) { c.url = b.url ? urlSegura(b.url) : ''; if (b.url && !c.url) return mal('Esa página no se puede abrir.'); if (c.url !== t.url) c.qr = ''; }
      if ('plazo' in b) { const p = plazoDe(b.plazo); if (!p) return mal('El plazo va de 1 a 168 horas.'); Object.assign(c, conPlazo({ ...t, ...c }, p)); if (c.vence > Date.now() && t.revisar) c.revisar = Math.min(t.revisar, Date.now() + 3 * 36e5); await anota(env, t.id, p === 'no' ? 'Plazo normal para facturar.' : `Plazo corto: ${p === 'hoy' ? 'el mismo día' : `${p} horas`}.`, yo.nombre); }
      else if ('fecha' in c && t.vence) Object.assign(c, conPlazo({ ...t, ...c }, t.plazo), { avisos_u: t.avisos_u });
      if (b.datos && typeof b.datos === 'object') c.datos = JSON.stringify(Object.fromEntries(Object.entries(b.datos).slice(0, 25).filter(([k, v]) => txt(k, 60) && txt(v)).map(([k, v]) => [txt(k, 60), txt(v)])));
      // Typed by a person: no later reading changes it. If that was what could not be read, Timbre goes on by itself.
      const viejos = datosDe(t), nuevos = c.datos ? datosDe(c) : {}, tecleado = [...['comercio', 'fecha', 'total', 'telefono', 'whatsapp', 'correo_vendedor', 'url'].filter((x) => x in c && c[x] !== t[x]), ...Object.keys(nuevos).filter((x) => nuevos[x] !== viejos[x]).map((x) => 'datos.' + x)];
      if (tecleado.length) { c.escrito = JSON.stringify([...new Set([...lista(t.escrito), ...tecleado])]); c.dudas = JSON.stringify(lista(t.dudas).filter((x) => !tecleado.includes(x) && !tecleado.includes('datos.' + x))); }
      const listo = ['foto', 'todavia'].includes(t.motivo) && t.estado === 'manual' && tecleado.length && !lista(c.dudas).length && (c.comercio ?? t.comercio); if (listo) Object.assign(c, { estado: 'tramite', motivo: '', motivo_texto: '' });
      await cambia(env, t.id, c); if (listo) { await anota(env, t.id, 'Escribió lo que no se leía.', yo.nombre); await arranca(env, t.id); } if ('personal' in b || 'parte' in b || 'pago' in b) { const e = await reparte(env, { ...t, ...c }, b, yo); if (e) return mal(e); } if (c.vence) await avisaUrgentes(env).catch((e) => console.log('timbre urgente', String(e).slice(0, 200))); return json({ ok: true });
    }
    if (!a && m === 'DELETE') { if (!suyo(yo, t)) return mal('Solo quien lo subió o un administrador puede borrarlo.', 403); await borra(env, t); return json({ ok: true }); }
    if (m === 'POST' && a === 'reintentar') { if (t.estado === 'facturado') return mal('Esa ya está facturada.'); const seguir = t.estado === 'enviada' || t.motivo === 'sin_archivo'; await cambia(env, t.id, { estado: t.foto_key && (!t.comercio || t.canal === 'eeuu') ? 'leyendo' : seguir ? 'enviada' : 'tramite', motivo: '', motivo_texto: '', dudas: '[]', ...(t.a_mano === 1 ? { a_mano: -1 } : {}) }); await anota(env, t.id, 'Pidió intentar otra vez.', yo.nombre); await arranca(env, t.id); return json({ ok: true }); }
    if (m === 'POST' && a === 'correo') { const r = await pidePorCorreo(env, t.id, yo.nombre); return json(r, r.error ? 400 : 200); }
    if (m === 'POST' && a === 'archivo') return recibeArchivo(request, env, t, yo.nombre);
    if (m === 'POST' && a === 'marca') {
      const { que } = await request.json().catch(() => ({}));
      // No portal here: a person asks. While the photo is still being read it is only noted, and the run stops by itself.
      if (que === 'directo') {
        if (t.canal === 'eeuu' || t.personal || ['facturado', 'duplicado', 'recibo'].includes(t.estado)) return mal('No se puede cambiar así.');
        const antes = await deAntes(env, t), k = { a_mano: 1, whatsapp: t.whatsapp || antes.whatsapp || '', correo_vendedor: t.correo_vendedor || antes.correo || '' }, leyendo = ['nuevo', 'leyendo'].includes(t.estado);
        await cambia(env, t.id, leyendo ? { a_mano: 1 } : { ...k, estado: 'manual', motivo: 'directo', motivo_texto: comoPedir({ ...t, ...k }), corrida: t.corrida + 1 }); await anota(env, t.id, 'Se pide a mano, directo al comercio.', yo.nombre); const solo = !leyendo && await pideSolo(env, t.id); return json({ ok: true, estado: leyendo ? t.estado : solo ? 'pedida' : 'manual', ...(solo ? { correo: k.correo_vendedor } : {}) });
      }
      const e = MARCAS[que]; if (!e || t.estado === 'facturado') return mal('No se puede cambiar así.');
      if (t.canal === 'eeuu' && que === 'distinto') { await cambia(env, t.id, { estado: 'recibo', reembolso: reembolsoDe({ ...t, pago: t.pago || 'persona' }), pago: t.pago || 'persona', motivo_texto: '' }); await anota(env, t.id, e[1], yo.nombre); return json({ ok: true, estado: 'recibo' }); }
      await cambia(env, t.id, { estado: e[0], ...(que === 'pedida' ? { pedida_en: Date.now(), ...(!t.url && !t.a_mano ? { a_mano: 1 } : {}) } : {}), ...(que === 'manual' ? {} : { motivo: '', motivo_texto: '' }) }); await run(env, 'UPDATE tickets SET corrida=corrida+1 WHERE id=?', t.id); await anota(env, t.id, e[1], yo.nombre); return json({ ok: true, estado: e[0] });
    }
  }
  // Paying people back: several receipts settled with one transfer or check.
  if (p === '/reembolsos' && m === 'POST') {
    const b = await request.json().catch(() => ({})), ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isInteger))].slice(0, 80);
    if (b.deshacer) { for (const id of ids) { const t = await one(env, "SELECT id FROM tickets WHERE id=? AND reembolso='pagado'", id); if (t) { await cambia(env, id, { reembolso: 'pendiente', pagado_en: '', pagado_como: '', pagado_ref: '', pagado_por: '' }); await anota(env, id, 'El reembolso volvió a pendiente.', yo.nombre); } } return json({ ok: true }); }
    const r = await paga(env, ids, b, yo.nombre); return r.error ? mal(r.error) : json(r);
  }
  if (p === '/gastos.csv' && m === 'GET') {
    const nom = Object.fromEntries(CATEGORIAS), { ts, nombre } = await elegidos(env, yo, url);
    // A cell that starts like a formula is written as text: a ticket's words must not run in Excel.
    const c = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s) && !/^-?\d/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    const f = ts.map((t) => [t.folio, t.fecha, t.comercio, t.rfc_emisor, nom[t.categoria] || '', t.total, t.iva, t.moneda, t.personal ? t.total : t.parte || '', { linea: 'En línea', eeuu: 'Estados Unidos' }[t.canal] || 'Ticket', t.nombre, t.tarjeta, t.estado === 'facturado' ? 'Sí' : t.canal === 'eeuu' || t.personal ? 'No aplica' : 'No', t.uuid, { pendiente: 'Pendiente', pagado: 'Pagado' }[t.reembolso] || '', t.reembolso ? (debe(t) ? `${t.a_quien} debe a la empresa` : `La empresa debe a ${t.a_quien}`) : '', t.reembolso ? montoReembolso(t) : '', t.pagado_en, [t.pagado_como, t.pagado_ref].filter(Boolean).join(' '), t.nota].map(c).join(','));
    return new Response('\ufeff' + [['Folio', 'Fecha', 'Comercio', 'RFC', 'Categoría', 'Total', 'IVA', 'Moneda', 'Parte personal', 'Tipo', 'Quién lo subió', 'Tarjeta', 'Facturado', 'UUID', 'Reembolso', 'Quién debe', 'Monto del reembolso', 'Pagado el', 'Cómo', 'Nota'].map(c).join(','), ...f].join('\r\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${nombre}.csv"` } });
  }
  // Everything the accountants need in one file: XML, PDF and the photo of each one, by folio.
  if (p === '/paquete.zip' && m === 'GET') {
    const { ts, nombre } = await elegidos(env, yo, url), hay = ts.filter((t) => t.xml_key || t.pdf_key || t.foto_key); if (!hay.length) return mal('No hay archivos que descargar.', 404);
    async function* archivos() { for (const t of hay) for (const [k, ext] of [['xml_key', 'xml'], ['pdf_key', 'pdf'], ['foto_key', t.foto_key.split('.').pop()]]) { if (k !== 'foto_key' && t.motivo === 'cancelada') continue; const o = t[k] && await env.ARCHIVO.get(t[k]); if (o) yield { nombre: `${[t.folio, t.fecha, limpio(t.comercio)].filter(Boolean).join(' ')}${k === 'foto_key' ? ' ticket' : ''}.${ext}`, bytes: new Uint8Array(await o.arrayBuffer()) }; if (k === 'foto_key') for (const [i, f] of fotosDe(t).slice(1).entries()) { const p = await env.ARCHIVO.get(f); if (p) yield { nombre: `${[t.folio, t.fecha, limpio(t.comercio)].filter(Boolean).join(' ')} ticket ${i + 2}.jpg`, bytes: new Uint8Array(await p.arrayBuffer()) }; } } }
    return new Response(empaqueta(archivos()), { headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="${nombre}.zip"` } });
  }
  // The card audit: administrators only, a statement shows everything somebody bought.
  if (/^\/(tarjetas|cargos)(\/|$)/.test(p)) {
    if (!yo.admin) return mal('Solo un administrador revisa las tarjetas.', 403);
    if (p === '/tarjetas' && m === 'GET') return json({ estados: await all(env, "SELECT e.id, e.nombre, e.tarjeta, e.desde, e.hasta, e.estado, e.error, COUNT(c.id) AS cargos, SUM(c.estado='falta') AS faltan FROM estados_cuenta e LEFT JOIN cargos c ON c.estado_id=e.id GROUP BY e.id ORDER BY e.hasta DESC, e.id DESC LIMIT 60") });
    if (p === '/tarjetas' && m === 'POST') {
      const b = await request.arrayBuffer(), u = new Uint8Array(b), pdf = new TextDecoder('latin1').decode(u.subarray(0, 5)) === '%PDF-'; if (u.length > 1.5e7) return mal('El archivo pesa demasiado. Súbelo por mes.', 413);
      if (!pdf && (u.length < 30 || u.subarray(0, 2000).includes(0))) return mal('Sube el estado de cuenta en PDF o CSV.', 415);
      const ahora = Date.now(), key = `estados/${ahora}-${crypto.randomUUID().slice(0, 8)}`; await env.ARCHIVO.put(key, b, { httpMetadata: { contentType: pdf ? 'application/pdf' : 'text/csv' } });
      const e = await one(env, 'INSERT INTO estados_cuenta (nombre, archivo_key, subido, subido_por) VALUES (?,?,?,?) RETURNING id', txt(url.searchParams.get('nombre'), 60), key, ahora, yo.nombre); await env.FLUJO.create({ id: `e${e.id}-${ahora.toString(36)}`, params: { estado_cuenta: e.id } }); return json({ id: e.id }, 201);
    }
    if ((r = p.match(/^\/cargos\/(\d+)$/)) && m === 'POST') { const { lleva } = await request.json().catch(() => ({})); await run(env, 'UPDATE cargos SET estado=?, a_mano=? WHERE id=? AND ticket_id IS NULL', lleva ? 'falta' : 'no_lleva', lleva ? 0 : 1, Number(r[1])); return json({ ok: true }); }
    if ((r = p.match(/^\/tarjetas\/(\d+)(\/pedir)?$/))) {
      const e = await one(env, 'SELECT * FROM estados_cuenta WHERE id=?', Number(r[1])); if (!e) return mal('Ese estado de cuenta ya no está.', 404);
      if (r[2] && m === 'POST') { const b = await request.json().catch(() => ({})); return json({ ok: true, cuantos: await pideCargos(env, e, (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isInteger).slice(0, 300), yo) }); }
      if (m === 'DELETE') { if (e.archivo_key) await env.ARCHIVO.delete(e.archivo_key); await run(env, 'DELETE FROM cargos WHERE estado_id=?', e.id); await run(env, 'DELETE FROM estados_cuenta WHERE id=?', e.id); return json({ ok: true }); }
      if (m === 'GET') { if (e.estado === 'listo') await cruza(env, e.id); const { archivo_key, ...v } = e; return json({ ...v, cargos: await all(env, 'SELECT id, fecha, comercio, monto, moneda, estado, a_mano, ticket_id, factura FROM cargos WHERE estado_id=? ORDER BY fecha, id', e.id) }); }
    }
  }
  // The constancia de situación fiscal, for vendors that ask for it. It lives in R2, never in this public repo.
  if (p === '/constancia' && m === 'GET') return constancia(env);
  if (p === '/constancia' && m === 'POST') {
    if (!yo.admin) return mal('Solo un administrador cambia los ajustes.', 403);
    const b = await request.arrayBuffer(); if (new TextDecoder('latin1').decode(b.slice(0, 5)) !== '%PDF-') return mal('Sube la constancia en PDF, como la da el SAT.', 415); if (b.byteLength > 6e6) return mal('El archivo pesa demasiado.', 413);
    await env.ARCHIVO.put('empresa/constancia.pdf', b, { httpMetadata: { contentType: 'application/pdf' } }); await run(env, "INSERT INTO ajustes (clave, valor) VALUES ('constancia', ?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor", hoy()); await run(env, "INSERT INTO ajustes (clave, valor) VALUES ('constancia_en', ?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor", String(Date.now())); return json({ ok: true });
  }
  if (p === '/ajustes' && m === 'PUT') {
    if (!yo.admin) return mal('Solo un administrador cambia los ajustes.', 403);
    const b = await request.json().catch(() => ({})), ok = new Set([...FISCALES.map((k) => 'f_' + k), 'brenda_nombre', 'brenda_correo', 'resumen_dias']);
    if (b.brenda_correo && !String(b.brenda_correo).split(',').every((x) => /^[a-z0-9._-]+@dosbuhos\.com$/i.test(x.trim()))) return mal('El resumen solo se puede mandar a correos @dosbuhos.com, separados por comas.');
    if (b.f_rfc && !/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i.test(b.f_rfc.trim())) return mal('El RFC no está bien escrito.');
    if ('resumen_dias' in b && !['1', '2', '3', '7'].includes(String(b.resumen_dias))) return mal('Elige cada cuántos días.');
    for (const [k, v] of Object.entries(b)) if (ok.has(k)) await run(env, 'INSERT INTO ajustes (clave, valor) VALUES (?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor', k, k === 'f_rfc' ? txt(v).toUpperCase() : k === 'brenda_correo' ? txt(v).toLowerCase() : txt(v));
    return json({ ok: true });
  }
  if (p === '/resumen' && m === 'POST') { if (!yo.admin) return mal('Solo un administrador lo manda.', 403); const x = await mandaResumen(env, { ya: true }); return x.error || x.omitido ? mal(x.error || x.omitido) : json(x); }
  return mal('No existe.', 404);
}

export default {
  async fetch(request, rawEnv) {
    const env = await withHubSecret(rawEnv), url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/b/')) return await paginaResumen(request, env, url);
      if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
      const yo = await quien(request, env); if (!yo) return mal('Entra desde apps.dosbuhos.com.', 401);
      return await api(request, env, yo, url);
    } catch (e) { console.log('timbre', url.pathname.replace(/\/b\/[^/]+/, '/b/…'), String((e && e.stack) || e).slice(0, 400)); return mal('Algo falló de nuestro lado. Intenta otra vez.', 500); }
  },
  async scheduled(event, rawEnv) {
    const env = await withHubSecret(rawEnv);
    if (event.cron === '0 15 * * *') { await revisaContabilidad(env).then((n) => n && console.log('timbre contabilidad', n)).catch((e) => console.log('timbre contabilidad', String(e).slice(0, 300))); await sinRespuesta(env).catch((e) => console.log('timbre sinRespuesta', String(e))); const r = await mandaResumen(env).catch((e) => ({ error: String(e) })); console.log('timbre resumen', JSON.stringify(r)); return; }
    // Facturas that arrived by email since the last look.
    await revisaCorreo(env).then((r) => (r.nuevos || r.casados) && console.log('timbre correo', JSON.stringify(r))).catch((e) => console.log('timbre correo', String(e).slice(0, 300)));
    await revisaConstancia(env).then((n) => n && console.log('timbre constancia', n)).catch((e) => console.log('timbre constancia', String(e).slice(0, 300)));
    await contestaron(env).then((n) => n && console.log('timbre contestaron', n)).catch((e) => console.log('timbre contestaron', String(e).slice(0, 300)));
    // Purchases the weekly email check left as 'nuevo'. A few at a time: some open a browser.
    for (const t of await all(env, "SELECT id FROM tickets WHERE estado='nuevo' AND canal='linea' ORDER BY id LIMIT 5")) { await cambia(env, t.id, { estado: 'tramite' }); await arranca(env, t.id); }
    // Photos whose other half never arrived: read what there is.
    for (const t of await all(env, "SELECT id FROM tickets WHERE estado='nuevo' AND canal<>'linea' AND creado<? LIMIT 5", Date.now() - 3_600_000)) await arranca(env, t.id);
    await revisaSAT(env).then((r) => r.vistas && console.log('timbre sat', JSON.stringify(r))).catch((e) => console.log('timbre sat', String(e).slice(0, 300)));
    // The portal did not have it yet, or was down: once a day, while nobody has taken it over.
    for (const t of await all(env, "SELECT id FROM tickets WHERE estado='manual' AND revisar>0 AND revisar<? AND motivo IN ('todavia','error') AND personal=0 ORDER BY revisar LIMIT 3", Date.now())) { await cambia(env, t.id, { estado: 'tramite', revisar: 0 }); await arranca(env, t.id); }
    // Marked urgent while the robot was in one of its long waits: start again now.
    for (const t of await all(env, "SELECT id FROM tickets WHERE estado='tramite' AND vence>? AND actualizado<? LIMIT 3", Date.now(), Date.now() - 720_000)) await arranca(env, t.id);
    await avisaUrgentes(env).then((n) => n && console.log('timbre urgentes', n)).catch((e) => console.log('timbre urgente', String(e).slice(0, 200)));
    // A run that died without a word (no movement in two days) goes to a person instead of waiting forever.
    for (const t of await all(env, "SELECT id FROM tickets WHERE estado IN ('leyendo','tramite','enviada') AND actualizado<?", Date.now() - 2 * 86_400_000)) { await cambia(env, t.id, { estado: 'manual', motivo: 'error', motivo_texto: 'Se quedó sin respuesta del portal.' }); await anota(env, t.id, 'Se quedó sin respuesta; pasa a una persona.'); }
  },
};
