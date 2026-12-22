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
// DATOS=modelo (Dirección), DATOS=modelo:rep or DATOS=modelo:carlos (an admin who also sells): the invented model of test/modelo.js; DATOS=<file.json>: any other one.
const DAT = process.env.DATOS || '', GUARDADO = [];
// the logins Ajustes shows, invented
const GENTE_M = [{ email: 'direccion@bodega.example', persona: null, rol: 'admin' }, { email: 'jl@bodega.example', persona: 'José Luis', rol: 'rep' }, { email: 'carlos@bodega.example', persona: 'Carlos', rol: 'admin' }];
let MODELO = null;
if (/^modelo/.test(DAT)) { const m = await import('../../test/modelo.js'); MODELO = m.modelo(DAT.endsWith(':rep') ? m.REP : DAT.endsWith(':carlos') ? { admin: true, dueno: false, persona: 'Carlos', nombre: 'Carlos' } : m.DIR); } else if (DAT) MODELO = JSON.parse(readFileSync(DAT, 'utf8'));
// What a save does to the invented model, the way the worker does it to Spark's database: enough to walk a flow. It answers
// the refusal, or nothing when the save went through.
function ensaya(ruta, b) {
  const M = MODELO, yo = M.yo, t = (M.tareas || []).find((x) => x.id === Number(b.id)), ya = '2026-12-16T18:00:00Z', sig = (L) => Math.max(0, ...L.map((x) => x.id)) + 1;
  if (ruta === 'tareas/hecha') { if (!t) return 'No existe esa tarea'; if (b.deshacer) Object.assign(t, { estado: 'pendiente', hecha_fecha: '', nota: '' }); else if (!String(b.nota || '').trim()) return 'Escribe qué resultó'; else Object.assign(t, { estado: 'hecha', hecha_fecha: M.hoy, nota: b.nota }); return ''; }
  // Plan de 90 días: an initiative created or changed (the worker's /api/admin/iniciativas, enough to walk it)
  if (ruta === 'admin/iniciativas') { M.iniciativas = M.iniciativas || []; const r = M.iniciativas.find((x) => x.id === Number(b.id));
    if (r && b.visible !== undefined && b.nombre === undefined) { r.visible = b.visible ? 1 : 0; return ''; }
    if (!String(b.nombre || '').trim()) return 'Ponle nombre a la iniciativa'; if (!String(b.porque || '').trim()) return 'Di por qué importa: es lo que lee el equipo';
    const v = { nombre: b.nombre, porque: b.porque, mide: b.mide || '', limite: b.limite || '', lleva: b.lleva || '' };
    if (r) { if (r.nombre !== v.nombre) for (const t of M.tareas) if (t.lote === r.nombre) t.lote = v.nombre; Object.assign(r, v); }
    else { M.iniciativas.push({ id: sig(M.iniciativas), ...v, visible: b.visible === false ? 0 : 1, cerrada: '' }); if (b.de && b.de !== v.nombre) for (const t of M.tareas) if (t.lote === b.de) t.lote = v.nombre; }
    return ''; }
  // Lo que pide Dirección: the person opens an ask, asks another date or a question; Dirección accepts the date or answers.
  if (ruta === 'tareas/pide') { if (!t) return 'No existe esa tarea'; if (t.persona !== yo.persona) return b.vista ? '' : 'Esta tarea es de ' + t.persona;
    if (b.vista) { if (!t.vista) t.vista = ya; return ''; }
    if (b.fecha !== undefined) { if (!/^\d{4}-\d\d-\d\d$/.test(b.fecha || '') || b.fecha <= M.hoy) return 'Elige una fecha después de hoy'; if (!String(b.motivo || '').trim()) return 'Di por qué necesitas otra fecha';
      Object.assign(t, { pide_fecha: b.fecha, pide_motivo: b.motivo, pide_cuando: ya }); return ''; }
    if (!String(b.pregunta || '').trim()) return 'Escribe tu pregunta'; Object.assign(t, { pregunta: b.pregunta, pregunta_cuando: ya, respuesta: '', respuesta_cuando: '' }); return ''; }
  if (ruta === 'admin/tareas' && t && b.fecha_pedida !== undefined) { if (!t.pide_fecha) return 'Esa tarea no tiene una fecha pedida'; if (b.fecha_pedida) t.vence = t.pide_fecha; Object.assign(t, { pide_fecha: '', pide_motivo: '', pide_cuando: '' }); return ''; }
  if (ruta === 'admin/tareas' && t && b.respuesta !== undefined) { if (!String(b.respuesta).trim()) return 'Escribe la respuesta'; Object.assign(t, { respuesta: b.respuesta, respuesta_cuando: ya }); return ''; }
  if (ruta === 'admin/tareas') { if (b.borrar) { M.tareas = M.tareas.filter((x) => x.id !== Number(b.borrar)); return ''; }
    if (t && b.prioridad && b.titulo === undefined) { t.prioridad = b.prioridad; return ''; }
    if (!b.persona || !String(b.titulo || '').trim() || !/^\d{4}-\d\d-\d\d$/.test(b.vence || '')) return 'Falta a quién, qué o para cuándo';
    const v = { persona: b.persona, titulo: b.titulo, detalle: b.detalle || '', cuenta: b.cuenta || '', lote: b.lote || '', vence: b.vence };
    if (t) Object.assign(t, v, b.prioridad ? { prioridad: b.prioridad } : {}); else M.tareas.push({ id: sig(M.tareas), estado: 'pendiente', nota: '', hecha_fecha: '', creada_por: yo.nombre, creada: M.hoy, lead: b.lead || '', prioridad: b.prioridad || 'Normal', ...v });
    return ''; }
  // notes on a task or an account (migration 0029)
  if (ruta === 'notas/tarea' || ruta === 'notas/cuenta') { if (!String(b.texto || '').trim()) return 'Escribe la nota';
    const nn = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(), K = ruta === 'notas/tarea' ? 'notas_tarea' : 'notas_cuenta';
    M[K] = M[K] || []; M[K].push({ id: sig(M[K]), ...(K === 'notas_tarea' ? { tarea: Number(b.id) } : { clave: nn(b.cuenta), cuenta: b.cuenta }), texto: b.texto, persona: yo.persona || 'Eric', cuando: ya }); return ''; }
  if (ruta === 'buzon/visto') { for (const x of [...M.preguntas, ...M.notas]) if (x.para === yo.persona && !x.vista) Object.assign(x, { vista: ya, vista_en: b.tel ? 'teléfono' : 'computadora' }); return ''; }
  if (ruta === 'preguntas/responder') { const p = M.preguntas.find((x) => x.id === Number(b.id)); if (!p) return 'Esa pregunta ya no existe'; if (!String(b.respuesta || '').trim()) return 'Escribe la respuesta'; Object.assign(p, { respuesta: b.respuesta, respondida: M.hoy }); return ''; }
  if (ruta === 'admin/notas') { if (b.borrar) { M.notas = M.notas.filter((x) => x.id !== Number(b.borrar)); return ''; } if (!b.para || !String(b.texto || '').trim()) return 'Elige para quién es y escribe la nota';
    M.notas.unshift({ id: sig(M.notas), para: b.para, texto: b.texto, creada: ya, creada_por: yo.nombre, vista: '', vista_en: '' }); return ''; }
  if (ruta === 'admin/preguntas' && b.reabrir_cierre) { M.cierres = (M.cierres || []).filter((c) => c.mes !== b.reabrir_cierre); return ''; }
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
  // the worker's /api/actividad/corregir: the contact found by who, day, account and the start of its note, rewritten
  if (ruta === 'actividad/corregir') { const a = b.antes || {}, c = b.cambios || {}, p = b.persona || yo.persona;
    const x = M.contactos.find((r) => r.persona === p && r.fecha === a.fecha && r.cuenta === a.cuenta && String(r.resultado || '').slice(0, 60) === String(a.resultado || '').slice(0, 60));
    if (!x) return 'Ese contacto ya no está igual; abre la cuenta otra vez';
    if (c.fecha !== undefined && (!/^\d{4}-\d\d-\d\d$/.test(c.fecha) || c.fecha > M.hoy)) return 'La fecha no puede ser después de hoy';
    if (c.proximo && c.proximo < (c.fecha || x.fecha)) return 'El próximo contacto va después del contacto';
    if (c.resultado !== undefined && !String(c.resultado).trim()) return 'Falta qué pasó';
    for (const k of ['fecha', 'resultado', 'siguiente_paso', 'proximo', 'actividad', 'medio']) if (c[k] !== undefined) x[k] = c[k];
    const s = M.seguimiento.find((r) => r.persona === p && r.cuenta === a.cuenta); if (s && c.proximo !== undefined) Object.assign(s, { proximo: c.proximo || null, estado: c.proximo ? 'al día' : 'sin fecha' });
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
  // Plan: the commitments (only the owner changes them; whose it is or an administrator marks one done), the review's numbers, events, promotions and strategy
  const hoy = '2026-12-16', n = (v, d = 0) => Math.max(0, Math.round(Number(v === '' || v == null ? d : v) || 0));
  if (ruta === 'plan/hecho') { const c = M.plan.find((x) => x.id === Number(b.id)); if (!c) return 'No existe ese compromiso'; if (!yo.admin && c.persona !== yo.persona) return 'Este compromiso es de ' + c.persona;
    if (b.deshacer) Object.assign(c, { estado: 'pendiente', hecho_fecha: '', hecho_por: '' }); else { if (!String(b.nota || '').trim()) return 'Escribe qué quedó hecho y dónde se ve'; Object.assign(c, { estado: 'hecho', hecho_fecha: hoy, hecho_por: yo.nombre, nota: b.nota }); } return ''; }
  if (ruta === 'admin/plan') { if (!yo.dueno) return 'Solo Eric cambia el plan'; if (b.borrar) { M.plan = M.plan.filter((x) => x.id !== Number(b.borrar)); return ''; }
    if (b.publicar) { const c = M.plan.find((x) => x.id === b.publicar); if (c) c.visible = b.ocultar ? 0 : 1; return ''; }
    if (!b.persona || !String(b.titulo || '').trim() || !b.fecha) return 'Faltan la persona, el compromiso y la fecha';
    if (b.id) Object.assign(M.plan.find((x) => x.id === Number(b.id)), { persona: b.persona, titulo: b.titulo, medida: b.medida, fecha: b.fecha, etapa: b.etapa });
    else M.plan.push({ id: sig(M.plan), persona: b.persona, titulo: b.titulo, medida: b.medida, fecha: b.fecha, etapa: b.etapa, estado: 'pendiente', hecho_fecha: '', nota: '', visible: b.visible === 'si' ? 1 : 0, origen: 'Spark' }); return ''; }
  if (ruta === 'admin/lunes') { const x = (M.lunes.numeros || []).find((y) => y.clave === b.clave && y.tipo === 'manual'); if (!x) return 'Ese número no se captura a mano'; x.valor = n(b.valor); return ''; }
  if (ruta === 'eventos') { if (b.cerrar) { const e = M.eventos.find((x) => x.id === Number(b.cerrar)); if (!e) return 'No existe ese evento'; if (!String(b.reporte || '').trim()) return 'Escribe qué pasó y qué sigue';
      Object.assign(e, { estado: 'cerrado', contactos: n(b.contactos), cuentas_nuevas: n(b.cuentas_nuevas), botellas_usadas: n(b.botellas_usadas), venta_real: n(b.venta_real), reporte: b.reporte }); return ''; }
    if (!String(b.nombre || '').trim() || !b.fecha || !String(b.objetivo || '').trim()) return 'Faltan el nombre, la fecha y para qué vamos';
    M.eventos.push({ id: sig(M.eventos), persona: yo.persona || yo.nombre, nombre: b.nombre, tipo: b.tipo, lugar: b.lugar, fecha: b.fecha, objetivo: b.objetivo, cuentas_objetivo: b.cuentas_objetivo, distribuidor: b.distribuidor,
      costo: n(b.costo), botellas: n(b.botellas), venta_esperada: n(b.venta_esperada), estado: 'solicitado', creado: hoy }); return ''; }
  if (ruta === 'admin/eventos') { const e = M.eventos.find((x) => x.id === Number(b.id)); if (!e) return 'No existe ese evento'; if (e.persona === yo.persona && !yo.dueno) return 'Tu propio evento lo decide Dirección';
    if (b.borrar) { M.eventos = M.eventos.filter((x) => x !== e); return ''; } const si = b.decision === 'aprobado'; if (!si && !String(b.nota || '').trim()) return 'Escribe por qué no';
    Object.assign(e, { estado: si ? 'aprobado' : 'rechazado', decidio: yo.nombre, decidido: hoy, nota_decision: b.nota || '', botellas_aprobadas: si ? n(b.botellas_aprobadas, e.botellas) : 0, costo_aprobado: si ? n(b.costo_aprobado, e.costo) : 0 }); return ''; }
  if (ruta === 'admin/estrategia' || ruta === 'admin/promociones') { const L = ruta.endsWith('estrategia') ? M.estrategia : M.promociones;
    if (b.borrar) { L.splice(L.findIndex((x) => x.id === Number(b.borrar)), 1); return ''; }
    if (b.visible_id) { const x = L.find((y) => y.id === Number(b.visible_id)); if (x) x.visible = b.visible ? 1 : 0; return ''; }
    if (b.archivo_para) { const x = L.find((y) => y.id === Number(b.archivo_para)); if (!b.archivo || !b.archivo.b64) return 'Elige el documento'; Object.assign(x, { archivo_id: 99, archivo_nombre: b.archivo.nombre }); return ''; }
    if (L === M.estrategia) { if (!String(b.titulo || '').trim()) return 'Pon un título'; L.push({ id: sig(L), tipo: b.tipo, titulo: b.titulo, url: b.url, nota: b.nota, anio: b.anio, visible: b.visible === 'si' ? 1 : 0 }); return ''; }
    if (!String(b.nombre || '').trim()) return 'Falta el nombre de la promoción';
    L.push({ id: sig(L), nombre: b.nombre, resumen: b.resumen, detalle: b.detalle, aplica: b.aplica, inicio: b.inicio, fin: b.fin, autorizo: b.autorizo, autorizada: b.autorizada, visible: b.visible === 'no' ? 0 : 1, avance: [], archivo_id: b.archivo ? 98 : null }); return ''; }
  if (ruta === 'admin/materiales') { if (b.borrar) { M.materiales = M.materiales.filter((x) => x.id !== Number(b.borrar)); return ''; } if (!String(b.titulo || '').trim() || !/^https:\/\//.test(b.url || '') || !b.categoria) return 'Pon categoría, título y una liga https://';
    M.materiales.push({ id: sig(M.materiales), categoria: b.categoria, titulo: b.titulo, url: b.url, nota: b.nota || '' }); return ''; }
  // the month-end close, whose sale an order is, the quality score (what the worker does, in small)
  if (ruta === 'cierre') { if (!yo.dueno && yo.persona !== 'Carlos') return 'El ajuste lo aplica Carlos'; const ya2 = (M.cierres || []).find((c) => c.mes === b.mes && !c.ensayo); if (ya2) return 'Ese mes ya está cerrado.';
    M.cierres = [...['José Luis', 'Carlos', 'Daniel'].map((p) => ({ mes: b.mes, persona: p, contactos: 4, tarde: 1, pct: 75, ajuste: 5, detalle: [], ensayo: b.mes < '2026-12' ? 1 : 0, aplicado: M.hoy, aplico: yo.nombre })), ...(M.cierres || []).filter((c) => c.mes !== b.mes)]; return ''; }
  if (ruta === 'admin/asignar') { const o = M.ordenes.find((x) => x.orden === b.clave); if (!o) return 'Falta la orden'; o.en_zoho = o.en_zoho || o.vendedor; o.vendedor = b.vendedor || o.en_zoho; if (!b.vendedor) delete o.en_zoho; return ''; }
  if (ruta === 'admin/calidad') { if (b.persona) { const q = M.calidad.find((x) => x.persona === b.persona && x.semana === b.semana); if (q) q.ajuste = b.puntos === '' ? null : Number(b.puntos); } return ''; }
  if (ruta === 'admin/sync') { M.sync = { ...(M.sync || {}), hoja: { at: ya, ok: true, rows: 1040 } }; return ''; }
  if (ruta === 'admin/people') { const e = String(b.email || '').toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return 'Correo inválido'; const i = GENTE_M.findIndex((x) => x.email === e);
    if (b.borrar) { if (i >= 0) GENTE_M.splice(i, 1); return ''; } if (b.rol !== 'admin' && !b.persona) return 'Elige a quién corresponde';
    const x = { email: e, persona: b.persona || null, rol: b.rol === 'admin' ? 'admin' : 'rep' }; if (i >= 0) GENTE_M[i] = x; else GENTE_M.push(x); return ''; }
  return 'Ruta sin ensayo: ' + ruta;
}
const srv = http.createServer((q, r) => { let rel = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[/\\]+/, ''); if (!rel || rel.endsWith('/')) rel += 'index.html';
  // DATOS=<file.json>: what /api/data answers, to look at a live screen by hand with an invented model
  // who sees what (Ajustes reads it apart from the model)
  if (rel === 'api/admin/people' && q.method === 'GET' && MODELO) { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ people: GENTE_M, gente: ['José Luis', 'Carlos', 'Daniel', 'Tito'], correo_hoja: '' })); return; }
  // the QR card's photo library, from the card's own folder (the worker reads it from hola.dosbuhos.com)
  if (rel === 'api/fotos' && MODELO) { const G = JSON.parse(readFileSync(new URL('../../../card/public/press/library/gallery.json', import.meta.url), 'utf8')); r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(G.map((c) => ({ es: c.es, items: c.items })))); return; }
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
