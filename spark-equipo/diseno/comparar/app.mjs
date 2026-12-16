// Opens every reference frame in the app (public/n/, painted by a real browser from the kit's code, the one stylesheet and
// the app's fonts) and compares it with ../ref: same text, same boxes, no pixel apart.
//   node app.mjs [frame ...]      DETALLE=1 prints the first differences and writes dif-<frame>.png
//   PARTE=0 DE=2 node app.mjs     half of the frames, to run two at once
//   SERVIR=1 node app.mjs         only serves the app, to look at it by hand (prints the address)
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { comparar } from './compara.mjs';
const AQUI = new URL('.', import.meta.url).pathname, REF = join(AQUI, '..', 'ref') + '/', PUB = join(AQUI, '..', '..', 'public') + '/';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
// DATOS=modelo (Dirección) or DATOS=modelo:rep: the invented model of test/modelo.js; DATOS=<file.json>: any other one.
const DAT = process.env.DATOS || '', GUARDADO = [];
let MODELO = null;
if (/^modelo/.test(DAT)) { const m = await import('../../test/modelo.js'); MODELO = m.modelo(DAT.endsWith(':rep') ? m.REP : m.DIR); } else if (DAT) MODELO = JSON.parse(readFileSync(DAT, 'utf8'));
// What a save does to the invented model, the way the worker does it to Spark's database: enough to walk a flow. It answers
// the refusal, or nothing when the save went through.
function ensaya(ruta, b) {
  const M = MODELO, yo = M.yo, t = (M.tareas || []).find((x) => x.id === Number(b.id)), ya = '2026-12-16T18:00:00Z', sig = (L) => Math.max(0, ...L.map((x) => x.id)) + 1;
  if (ruta === 'tareas/hecha') { if (!t) return 'No existe esa tarea'; if (b.deshacer) Object.assign(t, { estado: 'pendiente', hecha_fecha: '', nota: '' }); else if (!String(b.nota || '').trim()) return 'Escribe qué resultó'; else Object.assign(t, { estado: 'hecha', hecha_fecha: M.hoy, nota: b.nota }); return ''; }
  if (ruta === 'admin/tareas') { if (b.borrar) { M.tareas = M.tareas.filter((x) => x.id !== Number(b.borrar)); return ''; }
    if (t && b.prioridad && b.titulo === undefined) { t.prioridad = b.prioridad; return ''; }
    if (!b.persona || !String(b.titulo || '').trim() || !/^\d{4}-\d\d-\d\d$/.test(b.vence || '')) return 'Falta a quién, qué o para cuándo';
    const v = { persona: b.persona, titulo: b.titulo, detalle: b.detalle || '', cuenta: b.cuenta || '', lote: b.lote || '', vence: b.vence };
    if (t) Object.assign(t, v, b.prioridad ? { prioridad: b.prioridad } : {}); else M.tareas.push({ id: sig(M.tareas), estado: 'pendiente', nota: '', hecha_fecha: '', creada_por: yo.nombre, creada: M.hoy, lead: b.lead || '', prioridad: b.prioridad || 'Normal', ...v });
    return ''; }
  if (ruta === 'buzon/visto') { for (const x of [...M.preguntas, ...M.notas]) if (x.para === yo.persona && !x.vista) Object.assign(x, { vista: ya, vista_en: b.tel ? 'teléfono' : 'computadora' }); return ''; }
  if (ruta === 'preguntas/responder') { const p = M.preguntas.find((x) => x.id === Number(b.id)); if (!p) return 'Esa pregunta ya no existe'; if (!String(b.respuesta || '').trim()) return 'Escribe la respuesta'; Object.assign(p, { respuesta: b.respuesta, respondida: M.hoy }); return ''; }
  if (ruta === 'admin/notas') { if (b.borrar) { M.notas = M.notas.filter((x) => x.id !== Number(b.borrar)); return ''; } if (!b.para || !String(b.texto || '').trim()) return 'Elige para quién es y escribe la nota';
    M.notas.unshift({ id: sig(M.notas), para: b.para, texto: b.texto, creada: ya, creada_por: yo.nombre, vista: '', vista_en: '' }); return ''; }
  if (ruta === 'admin/preguntas') { const p = M.preguntas.find((x) => x.id === Number(b.id || b.reabrir));
    if (b.borrar) { M.preguntas = M.preguntas.filter((x) => x.id !== Number(b.borrar)); return ''; } if (b.reabrir) { if (p) p.respondida = ''; return ''; }
    if (!String(b.texto || '').trim()) return 'Escribe la pregunta'; if (p) { Object.assign(p, { texto: b.texto, fecha: b.fecha || '', vista: '', vista_en: '' }); return ''; }
    if (!b.para) return 'Elige para quién es y escribe la pregunta'; M.preguntas.unshift({ id: sig(M.preguntas), para: b.para, texto: b.texto, creada: M.hoy, creada_por: yo.nombre, respuesta: '', respondio: '', respondida: '', fecha: b.fecha || '', vista: '', vista_en: '' }); return ''; }
  if (ruta === 'actividad') { if (!b.persona) return 'Elige a nombre de quién se registra'; if (!String(b.cuenta || '').trim() || !String(b.resultado || '').trim()) return 'Faltan la cuenta y lo que pasó';
    M.contactos.unshift({ id: sig(M.contactos), persona: b.persona, fecha: b.fecha || M.hoy, zona: '', cuenta: b.cuenta, tipo: '', distribuidor: '', actividad: b.actividad || 'Seguimiento', medio: b.medio || '', etapa: b.etapa || '', contacto: '', telefono: '',
      muestras: b.muestras || '', resultado: b.resultado, siguiente_paso: b.siguiente_paso || '', proximo: b.proximo || '', pedido: b.pedido || '', origen: 'app', minutos: Number(b.minutos) || 0, botellas_mes: Number(b.botellas_mes) || 0, registrado: ya, en_hoja: false, semana: '' });
    const pr = (M.prospectos || []).find((x) => x.nombre === b.cuenta); if (pr) Object.assign(pr, { avance: pr.avance === 'Sin contactar' || pr.avance === 'Por contactar' ? 'En proceso' : pr.avance, ultimo_contacto: b.fecha || M.hoy, dias: 0, contacto_por: b.persona, responsable: pr.responsable || b.persona, siguiente: b.siguiente_paso || pr.siguiente, proximo: b.proximo || '' });
    const s = M.seguimiento.find((x) => x.persona === b.persona && x.cuenta === b.cuenta), cerrada = /^cerrado/i.test(b.siguiente_paso || '');      // the worker works the follow-up out again from the contacts
    if (s) Object.assign(s, { ultimo_contacto: b.fecha || M.hoy, dias_sin_contacto: 0, proximo: b.proximo || null, dias_vencido: 0, estado: cerrada ? 'cerrada' : b.proximo ? 'al día' : 'sin fecha', ultima_nota: b.resultado, sugerencia: b.siguiente_paso || '' });
    return ''; }
  if (ruta === 'cobros') { if (!String(b.cliente || '').trim() || !String(b.nota || '').trim()) return 'Faltan el cliente y la nota';
    M.cobranza.gestiones.unshift({ id: sig(M.cobranza.gestiones), cliente: b.cliente, factura: b.factura || '', nota: b.nota, promesa: /^\d{4}-\d\d-\d\d$/.test(b.promesa || '') ? b.promesa : '', monto: Number(b.monto) > 0 ? Number(b.monto) : null, por: M.yo.nombre, creado: M.hoy }); return ''; }
  const clave = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  if (ruta === 'cuenta') { if (!String(b.nombre || '').trim()) return 'Falta el nombre de la cuenta'; const k = clave(b.nombre), d = M.directorio.find((x) => x.clave === k);      // the worker keeps the record and lays it over the line of the book
    M.cuentas = [...M.cuentas.filter((c) => c.clave !== k), { clave: k, nombre: b.nombre, contacto: b.contacto || '', puesto: b.puesto || '', email: b.email || '', telefono: b.telefono || '', ciudad: b.ciudad || '', estado: b.estado || '', tipo: b.tipo || '',
      notas: b.notas || '', copeo: b.copeo || '', copeo_vino: b.copeo_vino || '', fase: b.fase || '', botellas_mes: Number(b.botellas_mes) > 0 ? Math.round(Number(b.botellas_mes)) : null, pausa: '', actualizado: M.hoy, por: yo.nombre }];
    if (d) { for (const c of ['contacto', 'puesto', 'email', 'telefono', 'ciudad', 'estado', 'tipo', 'notas']) if (b[c]) d[c] = b[c]; if (b.pausa === 'si') d.pausa = M.hoy; if (b.pausa === 'no') d.pausa = ''; }
    return ''; }
  if (ruta === 'cuenta/nueva') { const k = clave(b.nombre), z = M.zonas.find((x) => x.zona === b.zona); if (!k) return 'Falta el nombre de la cuenta'; if (!z) return 'Elige la zona'; if (!b.telefono && !b.email) return 'Pon al menos un teléfono o un correo del contacto';
    if (M.directorio.some((x) => x.clave === k)) return 'Ya existe esa cuenta';
    M.directorio.push({ clave: k, nombre: b.nombre, pais: 'México', zona: z.zona, zona_nombre: z.nombre, vendedor: b.persona || yo.persona || '', tipo: b.tipo || '', contacto: b.contacto || '', puesto: '', telefono: b.telefono || '', email: b.email || '', ciudad: b.ciudad || '', estado: '',
      notas: '', vendido: 0, ritmo: '', dias_sin_pedir: null, ultimo_contacto: '', pausa: '', prospecto: true }); return ''; }
  if (ruta === 'encuestas') { if (!String(b.cliente || '').trim()) return 'Falta el cliente'; M.encuestas.unshift({ token: `t${M.encuestas.length + 1}`, cliente: b.cliente, clave: clave(b.cliente), persona: b.persona || yo.persona || 'Eric', creada: M.hoy, respuesta: '', comentario: '', respondida: '' }); return ''; }
  // an order set apart: whoever made it says what it is, Dirección gives the last word or takes it back (src/worker.js)
  const TIPOS_REV = ['venta', 'muestra', 'traspaso', 'no_venta'];
  if (ruta === 'revision') { const r = M.revision.find((x) => x.numero === b.numero); if (!r) return 'Ese pedido no está en revisión'; if (!yo.admin && r.vendedor !== yo.persona) return 'Este pedido es de ' + r.vendedor;
    if (r.estado === 'verificado') return 'Contabilidad ya lo verificó. Si está mal, Dirección lo reabre.'; if (!TIPOS_REV.includes(b.tipo)) return 'Elige qué es este pedido'; if (!String(b.nota || '').trim()) return 'Escribe una nota: a quién se le vendió o para qué salió el vino';
    Object.assign(r, { estado: 'anotado', tipo: b.tipo, dijo: b.tipo, nota: b.nota, anoto: yo.nombre, anotado: M.hoy, cuenta: false }); return ''; }
  if (ruta === 'admin/revision') { const r = M.revision.find((x) => x.numero === b.numero); if (!r || r.estado === 'pendiente') return 'Primero falta la nota de quien hizo el pedido';
    if (b.reabrir) { if (!yo.dueno) return 'Solo Dirección reabre una verificación'; Object.assign(r, { estado: 'anotado', tipo: r.dijo, verifico: '', verificado: '', nota_conta: '', cuenta: false }); return ''; }
    if (r.estado === 'verificado') return 'Ya está verificado'; if (!TIPOS_REV.includes(b.veredicto)) return 'Elige el veredicto'; if (b.veredicto !== r.dijo && !String(b.nota || '').trim()) return 'Si no coincide con la nota del equipo, escribe por qué';
    Object.assign(r, { estado: 'verificado', tipo: b.veredicto, verifico: yo.nombre, verificado: M.hoy, nota_conta: b.nota || '', cuenta: b.veredicto === 'venta' }); return ''; }
  // Prospectos: what a place could be worth a year, and the leads (they live in Pulso: here, in the model's list)
  if (ruta === 'cuenta/valor') { const k = clave(b.nombre), v = Math.round(Number(b.valor) || 0); if (!k) return 'Falta el nombre de la cuenta'; M.valores = M.valores || {};
    if (v > 0) M.valores[k] = { valor: v, nota: b.nota || '', por: yo.nombre, fecha: M.hoy }; else delete M.valores[k]; return ''; }
  if (ruta === 'leads/nuevo') { if (!String(b.nombre || '').trim() || !String(b.pide || '').trim()) return 'Falta quién es y qué busca'; const t = Date.parse(ya);
    M.leads.push({ id: `mn:n${M.leads.length + 1}`, nombre: b.nombre, canal: 'manual', fuente: 'Agregada a mano', creada: t, actualizada: t, contacto: b.contacto || '', pregunta: b.pide, motivo: '', resumen: '', estado: 'pendiente', prioridad: '', valor: Number(b.valor) || 0, area: b.area || 'mayoreo',
      asignado: '', de: yo.admin ? b.de || '' : yo.persona }); return ''; }
  if (ruta === 'leads' || ruta === 'admin/leads') { const l = M.leads.find((x) => x.id === b.id); if (!l) return 'Falta el lead'; if (!yo.admin && l.de !== yo.persona) return 'Este lead no es tuyo';
    if (b.accion === 'descartar') { M.leads = M.leads.filter((x) => x !== l); return ''; } if (b.accion !== 'contacte') return 'Falta el lead'; if (!String(b.nota || '').trim()) return 'Escribe qué pasó'; l.estado = 'contactado'; return ''; }
  return 'Ruta sin ensayo: ' + ruta;
}
const srv = http.createServer((q, r) => { let rel = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[/\\]+/, ''); if (!rel || rel.endsWith('/')) rel += 'index.html';
  // DATOS=<file.json>: what /api/data answers, to look at a live screen by hand with an invented model
  if (rel === 'api/data' && MODELO) { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(MODELO)); return; }
  // ...and the saves a live screen makes, applied to that invented model the way the worker applies them, so a flow can be walked
  if (q.method === 'POST' && rel.startsWith('api/') && MODELO) { let c = ''; q.on('data', (d) => { c += d; }); q.on('end', () => { const b = JSON.parse(c || '{}'), error = ensaya(rel.slice(4), b);
    GUARDADO.push([rel, b]); r.writeHead(error ? 400 : 200, { 'content-type': 'application/json' }); r.end(JSON.stringify(error ? { error } : rel === 'api/encuestas' ? { ok: true, token: MODELO.encuestas[0].token, url: `https://encuesta.example/e/${MODELO.encuestas[0].token}` } : { ok: true })); }); return; }
  const f = join(PUB, rel); if (f.startsWith(PUB) && existsSync(f) && statSync(f).isFile()) { r.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(f)); return; }
  r.writeHead(404); r.end(); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}/n/`;
if (process.env.SERVIR) { console.log(base); await new Promise(() => {}); }
const marcos = JSON.parse(readFileSync(`${REF}marcos.json`, 'utf8')), de = Number(process.env.DE || 1), parte = Number(process.env.PARTE || 0);
const cuales = (process.argv.slice(2).length ? process.argv.slice(2) : marcos.map((m) => m.marco)).filter((_, i) => i % de === parte); let bien = 0; const repetidos = [];
for (const a of cuales) { const m = marcos.find((x) => x.marco === a); if (!m) { console.log(`NO ${a}: no existe en ref/marcos.json`); continue; }
  // Chromium draws the rounded corners of a few frames in one of two ways from one run to the next (a reference against
  // itself differs in some 30 pixels half of the time). So when only the pixels differ the comparison is repeated: one
  // run with no pixel apart proves the two pages are the same picture; a real difference never gives one.
  let r, vez = 0;
  do { r = await comparar({ referencia: `${REF}${a}.html`, vivo: `${base}#/marco/${a}`, ancho: m.ancho, salida: process.env.DETALLE ? `${AQUI}dif-${a}.png` : undefined }); vez++; }
  while (!r.todo && r.pasa.textos && r.pasa.cajas && r.pixeles.altoReferencia === r.pixeles.altoVivo && vez < 4);
  if (r.todo) { bien++; if (vez > 1) repetidos.push(`${a} (${vez})`); continue; }
  if (process.env.DETALLE) console.log(JSON.stringify({ textosSoloRef: r.textos.soloReferencia.slice(0, 6), textosSoloVivo: r.textos.soloVivo.slice(0, 6), porDesfase: r.cajas.porDesfase, primeras: (r.cajas.primeras || []).slice(0, 5), cajasSoloRef: r.cajas.soloReferencia, cajasSoloVivo: r.cajas.soloVivo }).slice(0, 2200));
  console.log(`NO ${a} @${m.ancho}: textos ${r.pasa.textos ? 'ok' : 'x'} | cajas ${r.cajas.fuera}/${r.cajas.emparejadas} (ref ${r.cajas.referencia}, vivo ${r.cajas.vivo}) | pixeles ${(r.pixeles.parte * 100).toFixed(3)}% alto ${r.pixeles.altoReferencia}/${r.pixeles.altoVivo}`); }
if (repetidos.length) console.log(`iguales al repetir la medida (marco y veces): ${repetidos.join(', ')}`);
console.log(`la app pinta igual que su referencia: ${bien} de ${cuales.length}`);
srv.close(); process.exit(bien === cuales.length ? 0 : 1);
