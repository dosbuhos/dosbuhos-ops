// The steps of a run, without the Workers-only modules so they can be tested.
import { parseCFDI } from './cfdi.js';
import { leeTicket, buscaPortal } from './leer.js';
import { buscaEnContabilidad } from './contabilidad.js';
import { pide, herramienta } from './claude.js';
import { tramita, HERRAMIENTA, SISTEMA } from './robot.js';
import { all, one, run, cambia, anota, ajustes, fiscales, conocido, atajo, urlSegura, limiteDe, datosDe, hoy, MOTIVOS, comoPedir, deAntes, fotosDe, lista, pideCerca, plazoDe, conPlazo } from './comun.js';

// Sellers often upload their sales days later, and portals go down: those are worth another look every day, until the deadline
// (or a few tries without one). A human check, a sign-in or a missing piece would only stop the robot again.
const OTRA_VEZ = { todavia: 30, error: 5 }, DIA = 86_400_000;
export function cuandoOtra(t, motivo, ahora = Date.now()) {
  // Urgent: every three hours while there is time.
  if (t.vence && OTRA_VEZ[motivo] && t.url && t.a_mano !== 1) return ahora + 3 * 36e5 < t.vence ? ahora + 3 * 36e5 : 0;
  const n = t.revisiones || 0; if (!OTRA_VEZ[motivo] || !t.url || t.a_mano === 1 || n >= (t.limite ? OTRA_VEZ[motivo] : Math.min(10, OTRA_VEZ[motivo]))) return 0;
  const en = ahora + DIA; return t.limite && new Date(en).toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' }) > t.limite ? 0 : en;
}
export async function aManual(env, id, motivo, texto) {
  const t = await one(env, 'SELECT * FROM tickets WHERE id=?', id), en = cuandoOtra(t, motivo);
  if (en) {
    await cambia(env, id, { estado: 'manual', motivo, motivo_texto: String(texto || MOTIVOS[motivo]).slice(0, 300), revisar: en, revisiones: (t.revisiones || 0) + 1 });
    await anota(env, id, `${texto || MOTIVOS[motivo]} Se intenta otra vez ${t.vence ? 'en 3 horas' : 'mañana'}.`); return;
  }
  if (motivo === 'todavia') { motivo = 'datos'; texto = t.revisiones ? `Después de ${t.revisiones + 1} intentos el portal sigue sin tener el ticket. Revisa que los códigos estén bien.` : texto; }
  await cambia(env, id, { estado: 'manual', motivo, motivo_texto: String(texto || MOTIVOS[motivo] || '').slice(0, 300), revisar: 0 });
  await anota(env, id, `Necesita a una persona: ${texto || MOTIVOS[motivo] || motivo}`);
}

/** Same purchase already here? The QR settles it; without one, the vendor, day and amount do. */
export async function repetido(env, t) {
  if (await one(env, "SELECT id FROM historial WHERE ticket_id=? AND texto='No es repetido.' LIMIT 1", t.id)) return '';   // a person already said so
  if (t.qr) { const r = await one(env, "SELECT folio FROM tickets WHERE qr=? AND id<>? AND estado<>'duplicado' ORDER BY id LIMIT 1", t.qr, t.id); if (r) return r.folio; }
  if (!t.total || !t.fecha || !t.comercio || t.qr) return '';
  const r = (await all(env, "SELECT folio, datos, qr FROM tickets WHERE id<>? AND fecha=? AND total=? AND lower(comercio)=lower(?) AND estado<>'duplicado' ORDER BY id", t.id, t.fecha, t.total, t.comercio)).find((x) => x.datos === t.datos);
  return r ? r.folio : '';
}

export async function leer(env, id) {
  let t = await one(env, 'SELECT * FROM tickets WHERE id=?', id); if (!t) return false;
  if (t.foto_key && (!t.comercio || t.releer)) {
    await cambia(env, id, { estado: 'leyendo' });
    const hojas = []; for (const k of fotosDe(t)) { const o = await env.ARCHIVO.get(k); if (o) hojas.push({ bytes: new Uint8Array(await o.arrayBuffer()), tipo: o.httpMetadata?.contentType || 'image/jpeg' }); } if (!hojas.length) throw new Error('No está la foto.');
    const d = await leeTicket(env, hojas, hoy());
    // Another photo came in while this one was being read: the run that came with it reads them all.
    // And whoever uploaded it answers how it was paid meanwhile: that is taken from the ticket as it is now.
    const ya = await one(env, 'SELECT * FROM tickets WHERE id=?', id); if (!ya || ya.fotos !== t.fotos) return false; t = ya; const escrito = new Set(lista(t.escrito));
    const { es_ticket, dias, horas, pais, dudas: vistas, ...campos } = d, dudas = vistas.filter((x) => !escrito.has(x) && !escrito.has('datos.' + x));
    // Abroad there is no factura to ask for, only money to pay back to whoever paid.
    if (pais !== 'MX' && t.canal === 'fisico' && es_ticket) { campos.canal = 'eeuu'; if (!t.pago && !t.personal) Object.assign(campos, { pago: 'persona', reembolso: 'pendiente', a_quien: t.a_quien || t.nombre }); t.canal = 'eeuu'; }
    // The category a person last gave this vendor wins over the guess.
    const regla = d.comercio && await one(env, "SELECT categoria FROM tickets WHERE cat_manual=1 AND id<>? AND ((rfc_emisor<>'' AND rfc_emisor=?) OR lower(comercio)=lower(?)) ORDER BY actualizado DESC LIMIT 1", id, d.rfc_emisor, d.comercio); if (regla) campos.categoria = regla.categoria;
    // What a person typed always wins. A second reading, with more photos, corrects the first one.
    for (const k of Object.keys(campos)) if (k !== 'datos' && k !== 'canal' && (escrito.has(k) || (t[k] && k !== 'moneda' && (!t.releer || !campos[k] || k === 'a_mano' || (k === 'categoria' && t.cat_manual))))) delete campos[k];
    const antes = datosDe(t), suyos = Object.fromEntries(Object.entries(antes).filter(([k]) => escrito.has('datos.' + k)));
    Object.assign(campos, { releer: 0, dudas: JSON.stringify(dudas), datos: JSON.stringify(t.releer && Object.keys(d.datos).length ? { ...d.datos, ...suyos } : { ...d.datos, ...antes }) }); if (!t.limite || (t.releer && campos.fecha && campos.fecha !== t.fecha)) campos.limite = limiteDe({ ...t, ...campos }, dias);
    // Only hours to ask: a person said so here, the ticket says it, or a person said it about this vendor before.
    const plazo = t.plazo || (horas ? plazoDe(horas >= 1000 ? 'hoy' : horas) : dias ? '' : (await one(env, "SELECT plazo FROM tickets WHERE plazo<>'' AND id<>? AND ((rfc_emisor<>'' AND rfc_emisor=?) OR lower(comercio)=lower(?)) ORDER BY id DESC LIMIT 1", id, d.rfc_emisor, d.comercio))?.plazo || '') || conocido({ comercio: d.comercio, url: d.url, qr: t.qr })?.plazo || '';
    if (plazo && plazo !== 'no') { const { plazo: p, vence, limite } = conPlazo({ ...t, ...campos }, plazo); Object.assign(campos, { plazo: p, vence, limite }); }
    // Somebody's own card: once one ticket says so, the next ones with that card already know who has to be paid back.
    if (campos.tarjeta && !t.pago && !t.personal && t.canal === 'fisico') { const a = await one(env, "SELECT pago, a_quien FROM tickets WHERE tarjeta=? AND pago<>'' AND personal=0 AND id<>? ORDER BY actualizado DESC LIMIT 1", campos.tarjeta, id); if (a?.pago === 'persona') { await cambia(env, id, { pago: 'persona', reembolso: 'pendiente', a_quien: a.a_quien || t.nombre }); await anota(env, id, `Tarjeta ${campos.tarjeta}: es de ${a.a_quien || t.nombre}. Se le reembolsa.`); } }
    await cambia(env, id, campos);
    if (!es_ticket) { await aManual(env, id, 'datos', 'La foto no parece un ticket.'); return false; }
    // Ask for a close-up while whoever took it still has the paper at hand. With a QR the portal usually knows the codes already;
    // after three photos it is the ticket that cannot be read, not the picture.
    const faltan = !(d.comercio || t.comercio) ? ['comercio'] : dudas.filter((x) => !t.qr || ['comercio', 'total', 'fecha'].includes(x));
    if (faltan.length && t.canal !== 'eeuu' && !t.personal) {
      const pdf = /\.pdf$/.test(t.foto_key), otra = !pdf && hojas.length < 3; await aManual(env, id, otra ? 'foto' : 'datos', otra ? pideCerca(faltan) : `${pideCerca(faltan).split('. ')[0]}. Escríbelo en Corregir los datos.`); return false;
    }
    await anota(env, id, `Leído: ${d.comercio}${d.total ? ` por $${d.total.toFixed(2)} ${d.moneda}` : ''}${d.fecha ? `, ${d.fecha}` : ''}.`);
  } else if (!t.limite) await cambia(env, id, { limite: limiteDe(t) });
  // A US receipt is done once it is read: there is no factura to ask for, only money to pay back.
  if (t.canal === 'eeuu') { const r = await one(env, 'SELECT * FROM tickets WHERE id=?', id), rep = await repetido(env, r); await cambia(env, id, rep ? { estado: 'duplicado', reembolso: '', motivo_texto: `Es el mismo que ${rep}` } : { estado: 'recibo', limite: '' }); if (rep) await anota(env, id, `Repetido: ya está como ${rep}.`); return false; }
  const n = await one(env, 'SELECT * FROM tickets WHERE id=?', id), rep = await repetido(env, n);
  if (rep) { await cambia(env, id, { estado: 'duplicado', motivo_texto: `Es el mismo que ${rep}` }); await anota(env, id, `Repetido: ya está como ${rep}.`); return false; }
  if (n.personal) { await cambia(env, id, { estado: 'sin_factura', motivo: 'personal', motivo_texto: '' }); return false; }
  return true;
}

export async function dondePedir(env, id, evita = '') {
  const t = await one(env, 'SELECT * FROM tickets WHERE id=?', id), c = conocido(t);
  if (c?.cuenta) { if (!(await buscaEnContabilidad(env, t).catch(() => false))) await aManual(env, id, 'cuenta', `Se pide desde la cuenta de ${c.cuenta}, en el pedido.`); return false; }
  // Plenty of vendors have no portal: a person said so on this ticket, or on an earlier one from the same place.
  const antes = await deAntes(env, t), whats = t.whatsapp || antes.whatsapp || '', correo = t.correo_vendedor || antes.correo || c?.correo || '', suyo = { whatsapp: whats, correo_vendedor: correo };
  if (t.a_mano === 1 || (antes.a_mano === 1 && t.a_mano !== -1 && !urlSegura(t.qr) && !t.url)) { await cambia(env, id, { ...suyo, a_mano: 1 }); await aManual(env, id, 'directo', comoPedir({ ...t, ...suyo })); return false; }
  // Addresses that turned out to be something else (a survey behind the QR) are skipped, here and on that vendor's next tickets.
  const sirve = async (u) => (u && !(await one(env, 'SELECT host FROM portales WHERE host=? AND no_sirve=1', new URL(u).hostname)) ? u : ''), qr = await sirve(urlSegura(t.qr));
  // Only the vendor's front page was printed, and its portal is known: straight there.
  const suya = await sirve(t.url), portada = suya && /^\/?$/.test(new URL(suya).pathname + new URL(suya).search);
  let url = qr || (portada && c?.url) || suya || c?.url || '', de = qr ? 'del QR' : 'del ticket';
  if (!url && t.rfc_emisor) url = (await one(env, "SELECT p.url FROM portales p JOIN tickets k ON k.url LIKE '%' || p.host || '%' WHERE k.rfc_emisor=? AND p.exitos>0 LIMIT 1", t.rfc_emisor))?.url || '';
  if (!url) { url = await buscaPortal(env, t, evita).catch(() => ''); de = 'por búsqueda'; if (url && evita && new URL(url).hostname === evita) url = ''; }
  if (!url) { await cambia(env, id, suyo); await aManual(env, id, 'sin_portal', comoPedir({ ...t, ...suyo })); return false; }
  if (c?.captcha) { await cambia(env, id, { url, ...suyo }); await aManual(env, id, 'captcha', MOTIVOS.captcha); return false; }
  await cambia(env, id, { url: atajo(url), ...suyo, estado: 'tramite', motivo: '', motivo_texto: '' });
  await anota(env, id, `Portal: ${new URL(url).hostname} (${de}).`); return true;
}

/** Keep the XML if it is ours. Returns '' or what is wrong with it. */
export async function guardaXML(env, t, bytes, quien = 'Timbre') {
  const p = parseCFDI(new TextDecoder().decode(bytes)); if (p.error) return 'Ese archivo no es una factura (CFDI) válida.';
  const h = p.header, rfc = (await ajustes(env)).f_rfc || '';
  if (rfc && h.receptor_rfc !== rfc) return `La factura está a nombre de ${h.receptor_rfc}, no de ${rfc}.`;
  if (t.motivo === 'cancelada' && h.uuid === t.uuid) return 'Esa es la factura que cancelaron. Hace falta la nueva.';
  const otro = await one(env, 'SELECT folio FROM tickets WHERE uuid=? AND id<>?', h.uuid, t.id); if (otro) return `Esa factura ya está en ${otro.folio}.`;
  if (t.total && t.moneda === h.moneda && Math.abs(h.total - t.total) > 1 && Math.abs(h.total - t.total - (t.propina || 0)) > 1) return `La factura es por $${h.total.toFixed(2)} y la compra por $${Number(t.total).toFixed(2)}.`;
  const key = `facturas/${t.folio}.xml`; if (t.motivo === 'cancelada' && t.xml_key) { const v = await env.ARCHIVO.get(t.xml_key); if (v) await env.ARCHIVO.put(`facturas/${t.folio}-cancelada-${t.uuid.slice(0, 8)}.xml`, await v.arrayBuffer(), { httpMetadata: { contentType: 'application/xml' } }); if (t.pdf_key) await cambia(env, t.id, { pdf_key: '' }); }
  await env.ARCHIVO.put(key, bytes, { httpMetadata: { contentType: 'application/xml' } });
  await cambia(env, t.id, { xml_key: key, uuid: h.uuid, factura_total: h.total, iva: t.iva ?? h.iva_trasladado, rfc_emisor: h.emisor_rfc, comercio: t.comercio || h.emisor_nombre || '', total: t.total ?? h.total, fecha: t.fecha || String(h.fecha || '').slice(0, 10), estado: 'facturado', motivo: '', motivo_texto: '', sat_estado: '' }); await run(env, 'UPDATE tickets SET sat_visto=0 WHERE id=?', t.id);
  await anota(env, t.id, `Factura guardada (${h.uuid.slice(0, 8)}…) por $${h.total.toFixed(2)}.`, quien); return '';
}
export async function guardaPDF(env, t, bytes) { const key = `facturas/${t.folio}.pdf`; await env.ARCHIVO.put(key, bytes, { httpMetadata: { contentType: 'application/pdf' } }); await cambia(env, t.id, { pdf_key: key }); }

const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8190) s += btoa(String.fromCharCode(...u.subarray(i, i + 8190))); return s; };
export const decisor = (env) => async ({ fiscal, ticket, notas, soloDescarga, estado, captura }) => herramienta(await pide(env, { system: SISTEMA, tools: [HERRAMIENTA], content: [
  ...(captura ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64(new Uint8Array(captura)) } }] : []),
  { type: 'text', text: `DATOS FISCALES\n${JSON.stringify(fiscal)}\n\nTICKET\n${JSON.stringify(ticket)}\n\n${soloDescarga ? 'Esta factura YA se pidió antes: no la generes otra vez, solo búscala y descarga el XML y el PDF.\n\n' : ''}${notas ? `LO QUE FUNCIONÓ ANTES EN ESTE PORTAL\n${notas}\n\n` : ''}AHORA\n${JSON.stringify(estado).slice(0, 45_000)}` }] }), 'paso');

/** One attempt. 'fin' = settled either way; 'archivo' = asked for, files not here yet; 'otra' = worth trying again later. */
export async function intentar(env, id, browser, { ultimo = false, decide = decisor(env) } = {}) {
  const t = await one(env, 'SELECT * FROM tickets WHERE id=?', id), aj = await ajustes(env), fiscal = fiscales(aj);
  if (!fiscal.rfc || !fiscal.razon_social || !fiscal.cp) { await aManual(env, id, 'datos', 'Faltan los datos fiscales de la empresa en Ajustes.'); return 'fin'; }
  const ticket = { comercio: t.comercio, fecha: t.fecha, total: t.total, propina: t.propina, moneda: t.moneda, tarjeta: t.tarjeta, codigos: datosDe(t), qr: t.qr, url: t.url };
  const host = new URL(t.url).hostname, p = await one(env, 'SELECT * FROM portales WHERE host=?', host);
  await cambia(env, id, { intentos: t.intentos + 1 });
  const r = await tramita(browser, ticket, fiscal, { decide, notas: p?.notas || '', soloDescarga: t.estado === 'enviada', log: (m) => console.log('timbre', t.folio, m) });
  if (r.pantalla) { const key = `pantallas/${t.folio}.jpg`; await env.ARCHIVO.put(key, r.pantalla, { httpMetadata: { contentType: 'image/jpeg' } }); await cambia(env, id, { pantalla_key: key }); }
  const bien = !!r.xml, leccion = r.motivo === 'otro_comercio' ? '' : String(r.leccion || '').slice(0, 700);
  await run(env, `INSERT INTO portales (host, comercio, url, notas, exitos, fallos, actualizado) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(host) DO UPDATE SET exitos=exitos+excluded.exitos, fallos=fallos+excluded.fallos, notas=CASE WHEN excluded.notas<>'' THEN excluded.notas ELSE notas END, actualizado=excluded.actualizado`,
    host, t.comercio, new URL(t.url).origin + '/', leccion, bien ? 1 : 0, bien ? 0 : 1, Date.now());
  if (r.pdf) await guardaPDF(env, t, r.pdf);
  if (r.xml) { const mal = await guardaXML(env, t, r.xml); if (mal) await aManual(env, id, 'distinta', mal); return 'fin'; }
  if (r.resultado === 'alto' && ['otra_pagina', 'otro_comercio'].includes(r.motivo)) {
    // Somebody else's portal is a good one for their tickets: only this ticket leaves it.
    const ajeno = r.motivo === 'otro_comercio'; if (ajeno) await cambia(env, id, { url: '', ...(t.qr && urlSegura(t.qr) && new URL(urlSegura(t.qr)).hostname === host ? { qr: '' } : {}) }); else await run(env, 'UPDATE portales SET no_sirve=1 WHERE host=? AND exitos=0', host);
    await anota(env, id, `${host} ${ajeno ? 'es de otro comercio' : 'no es para facturar'}: ${r.texto}`);
    // Once per ticket: look for the right one and go there now.
    if (!ultimo && !(await one(env, "SELECT id FROM historial WHERE ticket_id=? AND texto='Se busca el portal correcto.' LIMIT 1", id))) { await anota(env, id, 'Se busca el portal correcto.'); if (await dondePedir(env, id, ajeno ? host : '')) return 'ya'; return 'fin'; }
    await aManual(env, id, 'sin_portal', comoPedir(t)); return 'fin';
  }
  if (r.resultado === 'alto') { await aManual(env, id, r.motivo, r.texto); return 'fin'; }
  if (r.resultado === 'listo') {
    if (ultimo) { await aManual(env, id, 'sin_archivo', `Se pidió; el XML debe llegar a ${fiscal.correo}. Súbelo aquí.`); return 'fin'; }
    if (t.estado !== 'enviada') { await cambia(env, id, { estado: 'enviada' }); await anota(env, id, `Pedida en el portal. La mandan a ${fiscal.correo}; se vuelve a buscar el XML.`); }
    return 'archivo';
  }
  await anota(env, id, `Intento ${t.intentos + 1}: ${r.texto || 'el portal no respondió'}${ultimo ? '' : '. Se intenta otra vez más tarde.'}`); return 'otra';
}
