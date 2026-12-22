// Asking a vendor by email: from facturacion@dosbuhos.com, with the ticket and the constancia attached. The answer comes back to that
// inbox, where src/correo.js picks up the XML by itself.
import { all, one, run, ajustes, fiscales, cambia, anota, datosDe, fotosDe, CORREO, deAntes, hoy } from './comun.js';

const DIA = 86_400_000, TOPE = 40;   // a day; nobody uploads that many, so more than that is a bug
const pesos = (t) => `$${Number(t.total || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${t.moneda}`;
const dia = (f) => (f ? new Date(f + 'T12:00:00Z').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');

export function carta(t, f, { constancia = false, otra = false } = {}) {
  const l = (o) => o.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`), foto = !!t.foto_key;
  return { asunto: `${otra ? 'Pendiente: ' : ''}Solicitud de factura, ${t.comercio}${t.fecha ? `, ${dia(t.fecha)}` : ''}${t.total ? `, ${pesos(t)}` : ''}`,
    texto: ['Buen día:', '', otra ? 'Les escribimos otra vez porque todavía no recibimos la factura (CFDI 4.0) de esta compra. ¿Nos ayudan, por favor?' : 'Les pedimos por favor la factura (CFDI 4.0) de esta compra:', '',
      ...l([['Comercio', t.comercio], ['Fecha', dia(t.fecha)], ['Total', t.total ? pesos(t) : ''], ...Object.entries(datosDe(t))]), '',
      'Datos para facturar', ...l([['Razón social', f.razon_social], ['RFC', f.rfc], ['Código postal', f.cp], ['Régimen fiscal', [f.regimen_clave, f.regimen].filter(Boolean).join(' ')], ['Uso de CFDI', [f.uso_cfdi_clave, f.uso_cfdi].filter(Boolean).join(' ')], ['Correo', f.correo]]), '',
      `${foto && constancia ? 'Adjuntamos el ticket y la constancia de situación fiscal. ' : foto ? 'Adjuntamos el ticket. ' : constancia ? 'Adjuntamos la constancia de situación fiscal. ' : ''}Por favor respondan a este correo con el XML y el PDF.`, '', 'Muchas gracias,', 'Facturación', 'Bodega Dos Búhos'].join('\n') };
}
/** Sends it and leaves the ticket as asked for. Returns { ok, para } or { error }. */
export async function pidePorCorreo(env, id, quien = 'Timbre') {
  const t = await one(env, 'SELECT * FROM tickets WHERE id=?', id); if (!t) return { error: 'Ese gasto ya no está.' };
  if (t.canal === 'eeuu' || t.personal || !['manual', 'pedida', 'espera'].includes(t.estado)) return { error: 'Ese gasto no necesita pedirse por correo.' };
  const para = t.correo_vendedor || (await deAntes(env, t)).correo || ''; if (!CORREO.test(para)) return { error: 'Falta el correo del comercio.' };
  if (!t.comercio || !t.total || !t.fecha) return { error: 'Falta el comercio, la fecha o el total.' };
  const aj = await ajustes(env), f = fiscales(aj); if (!f.rfc || !f.razon_social || !f.cp) return { error: 'Faltan los datos fiscales de la empresa en Ajustes.' };
  const ahora = Date.now(); if ((await one(env, 'SELECT COUNT(*) n FROM tickets WHERE correo_en>?', ahora - DIA)).n >= TOPE) return { error: 'Ya salieron muchos correos hoy. Intenta mañana.' };
  // Taken before sending, so two taps or a repeated step never write to the vendor twice.
  const r = await run(env, 'UPDATE tickets SET correo_en=? WHERE id=? AND correo_en<?', ahora, id, ahora - 600_000); if (!r.meta.changes) return { error: 'Ese correo acaba de salir.' };
  try {
    const adj = []; for (const [i, k] of fotosDe(t).entries()) { const o = await env.ARCHIVO.get(k); if (o) adj.push({ nombre: `Ticket ${t.folio}${i ? ` foto ${i + 1}` : ''}.${/\.pdf$/.test(k) ? 'pdf' : /\.png/.test(k) ? 'png' : 'jpg'}`, tipo: o.httpMetadata?.contentType || 'image/jpeg', bytes: new Uint8Array(await o.arrayBuffer()) }); }
    const c = await env.ARCHIVO.get('empresa/constancia.pdf'); if (c) adj.push({ nombre: 'Constancia de situacion fiscal.pdf', tipo: 'application/pdf', bytes: new Uint8Array(await c.arrayBuffer()) });
    const { asunto, texto } = carta(t, f, { constancia: !!c, otra: t.correo_en > 0 }), m = await env.PIDE.pide(para, asunto, texto, adj);
    await cambia(env, id, { estado: 'pedida', motivo: '', motivo_texto: '', pedida_en: ahora, correo_vendedor: para, correo_hilo: m.hilo || '', revisar: 0 }); await run(env, 'UPDATE tickets SET corrida=corrida+1 WHERE id=?', id);
    await anota(env, id, `Pedida por correo a ${para}, desde facturacion@dosbuhos.com${c ? '' : ' (sin constancia: falta subirla en Ajustes)'}.`, quien); return { ok: true, para, constancia: !!c };
  } catch (e) { await run(env, 'UPDATE tickets SET correo_en=? WHERE id=?', t.correo_en, id); console.log('timbre pide', t.folio, String(e).slice(0, 300)); return { error: 'No se pudo mandar el correo. Intenta otra vez.' }; }
}
/** By itself, once, when the robot has no way in and the vendor's email is known. A portal that may still work is left to the robot. */
export async function pideSolo(env, id) {
  const t = await one(env, 'SELECT * FROM tickets WHERE id=?', id); if (!t || t.estado !== 'manual' || t.correo_en || !['directo', 'sin_portal', 'captcha', 'login'].includes(t.motivo)) return false;
  if (t.whatsapp && t.motivo === 'directo' && !t.correo_vendedor) return false;
  return !!(await pidePorCorreo(env, id)).ok;
}
/** Vendors that answered without the factura (they want something, or the address bounced): back to a person, with what they said. */
export async function contestaron(env, ahora = Date.now()) {
  const ts = await all(env, "SELECT id, folio, correo_hilo, correo_en FROM tickets WHERE estado='pedida' AND correo_hilo<>'' AND correo_en>?", ahora - 20 * DIA); if (!ts.length || !env.CORREO) return 0; let n = 0;
  const l = (await env.CORREO.list('', 'in:anywhere -from:me -has:attachment newer_than:5d', null, 40)).mensajes;
  for (const m of l) {
    const t = ts.find((x) => x.correo_hilo === m.hilo && m.ms > x.correo_en); if (!t || /^facturacion@|<facturacion@dosbuhos/i.test(m.de) || await one(env, 'SELECT id FROM correos_vistos WHERE id=?', 'r:' + m.id)) continue;
    await run(env, 'INSERT OR IGNORE INTO correos_vistos (id, en) VALUES (?,?)', 'r:' + m.id, ahora); const rebota = /mailer-daemon|postmaster/i.test(m.de), dijo = String(m.extracto || '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').slice(0, 180);
    // A robot's "we got your email" is not an answer.
    if (!rebota && /no[- ]?reply|autom[aá]tic|hemos recibido|recibimos (su|tu) (correo|solicitud)/i.test(`${m.de} ${m.asunto} ${dijo}`)) { await anota(env, t.id, `Respuesta automática: ${dijo}`, 'Comercio'); continue; }
    const texto = rebota ? 'El correo del comercio no existe o rechazó el mensaje. Hay que pedirla por otro lado.' : `El comercio contestó: "${dijo}"`; await cambia(env, t.id, { estado: 'manual', motivo: 'contesto', motivo_texto: texto, ...(rebota ? { correo_vendedor: '' } : {}) }); await anota(env, t.id, texto, 'Correo'); n++;
  }
  return n;
}
