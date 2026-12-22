// Every form of the live app, as data. Each one: `lugar` (the place where it opens on the computer, in the card's spot),
// `inicial(D, ctx)` its starting values, `arma(D, ctx, v)` what it shows now (some fields depend on others), `guarda(v, D, ctx)`
// the route and the body it saves with, and `valida` when a field alone cannot say what is wrong. ctx.arg: what was open
// when the form was called (a task, a question). `marco` and `muestra`: its frame of the canvas and the values drawn there,
// for the test that says the form is its frame.
import { ponUltimo, ultimo } from './ultimo.js';
import { GENTE, CASA } from './num.js';
import { camposFecha, fechaDe, pickDe, cuandos, piezas, fechaLarga } from './forma.js';
import { corta, pidio, esc, masDias, MES, paraWa } from './vivo.js';
import { contacto_tel, contacto_comp, registrar_menu_tel, registrar_menu_comp, MEDIOS, QUEDO, ETAPAS } from './kit/fv.js';
import { cuentaDe, norm, menuRegistrar, enHoja, lineaDe, encuestaDe } from './cuentas.js';
import { lineaPorClave, mensajeEncuesta, pendienteDe, ligaDe } from './directorio.js';
import { clienteDe } from './cobranza.js';
import { TIPOS as TIPOS_REV, motivo, pedidoDe } from './confirmar.js';
import { neto } from './num.js';
import { peso } from './num.js';
import { lugarDe as prospectoDe, leadDe, deQue } from './prospectos.js';
import { compromisoDe, gentePlan, numeroDe, eventoDe, reglasEv, veces, FILTRO, TIPOS_EVENTO, promoDe } from './plan.js';
import { utc, DIA, plural } from './vivo.js';
import { CATEGORIAS } from './recursos.js';
import { iniDe } from './ini.js';
import { cuerpoAcceso } from './ajustes.js';

const ordenDe = (D, ctx) => (D.ordenes || []).find((o) => o.orden === decodeURIComponent(ctx.arg || '')) || null;
// The quality score a form is about: the person's latest week (ctx.persona from the KPIs board in view).
// Opened by its address alone (a reload), it is the first board's person, as the KPIs page opens on that board.
const calidadDe = (D, ctx) => { const p = GENTE.includes(ctx.persona) ? ctx.persona : GENTE.find((g) => (D.calidad || []).some((q) => q.persona === g)); return (D.calidad || []).filter((q) => q.persona === p).sort((a, b) => (a.semana < b.semana ? 1 : -1))[0] || null; };
const tareaDe = (D, ctx) => (D.tareas || []).find((t) => t.id === Number(ctx.arg)) || null, preguntaDe = (D, ctx) => (D.preguntas || []).find((q) => `p${q.id}` === ctx.arg) || null;
const cuentasDe = (D) => [...new Set([...(D.seguimiento || []).map((r) => r.cuenta), ...(D.clientes || []).map((c) => c.cliente)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
const camposTarea = (D, v) => [{ k: 'persona', tipo: 'seg', t: 'De quién es', ops: GENTE }, ...camposFecha(D.hoy, v, 'cuando', 'Para cuándo'),
  { k: 'titulo', tipo: 'area', t: 'Tarea', ph: 'Qué tiene que pasar. Por ejemplo: agendar la visita del comprador a la bodega' },
  { k: 'cuenta', tipo: 'buscar', t: 'Cliente', ph: 'Buscar la cuenta', opc: true, lista: cuentasDe(D) }, { k: 'detalle', tipo: 'area', t: 'Cómo o por qué', ph: 'El contexto que necesita para hacerla bien', opc: true },
  { k: 'prioridad', tipo: 'seg', t: 'Prioridad', ops: ['Alta', 'Normal', 'Baja'] }, { k: 'lote', tipo: 'texto', t: 'Campaña', ph: 'Por ejemplo: Reconectar clientes', opc: true }];
const cuerpoTarea = (v, D) => ({ persona: v.persona, vence: fechaDe(D.hoy, v.cuando, v.cuando_f), titulo: v.titulo.trim(), cuenta: v.cuenta.trim(), detalle: v.detalle.trim(), lote: v.lote.trim(), prioridad: v.prioridad });
const camposIni = (D, v, nueva) => [{ k: 'nombre', tipo: 'texto', t: 'Nombre', ph: 'Por ejemplo: Querétaro 2027' },
  { k: 'porque', tipo: 'area', t: 'Por qué importa', ph: 'Lo que queremos lograr y por qué. Es lo que lee el equipo.' },
  { k: 'mide', tipo: 'texto', t: 'Cómo se mide', ph: 'Por ejemplo: 3 catas y un pedido de $60,000', opc: true },
  { k: 'limite', tipo: 'fecha', t: 'Fecha límite', opc: true, hoy: D.hoy }, { k: 'lleva', tipo: 'texto', t: 'Quién la lleva', ph: 'Por ejemplo: Carlos', opc: true },
  ...(nueva ? [{ k: 'visible', tipo: 'seg', t: 'Quién la ve', ops: ['Todo el equipo', 'Solo administradores'] }] : [])];
const cuerpoIni = (v) => ({ nombre: v.nombre.trim(), porque: v.porque.trim(), mide: v.mide.trim(), limite: v.limite || '', lleva: v.lleva.trim(), visible: v.visible !== 'Solo administradores' });
const falta = (D, v, k) => (v[k] === 'Otra fecha' && !v[`${k}_f`] ? { [`${k}_f`]: 'Elige la fecha.' } : null);

// ---------------- Registrar contacto: the one form with a layout of its own (kit/fv.js: contacto_tel, contacto_comp) ----------------
const ACTIVIDADES = ['Seguimiento', 'Prospección', 'Cata / prueba de vino', 'Capacitación', 'Visita del cliente a la bodega', 'Detalle o Magnum', 'Cobranza', 'Entrega', 'Evento', 'Presencia de marca'];
const A_MEDIO = { WhatsApp: 'WhatsApp', Llamada: 'Llamada', Visita: 'Presencial', Correo: 'Correo' }, DE_MEDIO = { whatsapp: 'WhatsApp', llamada: 'Llamada', presencial: 'Visita', correo: 'Correo' };
// The minutes the worker counts when none are given (src/calc.js: MINUTOS), said in the form.
const ESTIMADO = { Visita: ['60', 'Si lo dejas vacío, Spark pone 60 min por una visita.'], Llamada: ['10', 'Si lo dejas vacío, Spark pone 10 min por una llamada.'], WhatsApp: ['5', 'Si lo dejas vacío, Spark pone 5 min por un mensaje.'], Correo: ['5', 'Si lo dejas vacío, Spark pone 5 min por un mensaje.'] };
const proximos = (hoy) => { const C = cuandos(hoy); return [C[0], C[1], C[2], ['En dos semanas', masDias(hoy, 14)], C[3], ['Cerrar la cuenta', '']]; };
const suyas = (D) => (D.seguimiento || []).filter((r) => D.yo.admin || r.persona === D.yo.persona);      // the accounts this person may register a contact with
const NOMBRES = [...GENTE, 'Tito · casa'], personaDe = (n) => (n === 'Tito · casa' ? CASA : n);
// The way this person usually makes contact, to start from: the most frequent of their last thirty.
const suMedio = (D, p) => { const n = {}; for (const c of (D.contactos || []).filter((x) => x.persona === p).slice(0, 30)) { const m = DE_MEDIO[String(c.medio || '').toLowerCase()]; if (m) n[m] = (n[m] || 0) + 1; } return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([m]) => m)[0] || 'WhatsApp'; };
// The account a contact is registered with: the one open under the form. On Prospectos that is a prospect: its row of the
// CRM when it has one, and if not the prospect itself, whose first contact this is (the worker opens its row from it).
const suCuenta = (D, ctx) => { const k = ctx.arg ? decodeURIComponent(ctx.arg) : '';
  if (!String(ctx.lugar || '').startsWith('#/prospectos/')) return cuentaDe(D, k);
  const x = prospectoDe(D, k.replace(/^p~/, '')); return x ? x.fila || { cuenta: x.nombre, persona: x.quien || '', pausa: '' } : null; };
const contacto = { lugar: ['#/cuentas/seguimiento', '#/prospectos/zonas', '#/prospectos/distribuidores'], marco: 'f_p_reg', muestraDe: 'rep', muestraCtx: { arg: 'Hotel%20Piedra%20Viva', hora: '11:40' },
  muestra: { medio: 'WhatsApp', quedo: 'Quiere muestra o cata', nota: 'Mariana confirma la cata el viernes con el chef. Llevo Tempranillo Gran Reserva y Tinto Joven Syrah.', proximo: 'Viernes 18', sigue: 'Cata con el chef: llevar 2 tintos' },
  inicial: (D, ctx) => { const s = suCuenta(D, ctx), p = s && s.persona ? s.persona : D.yo.admin ? (GENTE.includes(ctx.persona) ? ctx.persona : GENTE[0]) : D.yo.persona;
    return { persona: p === CASA ? 'Tito · casa' : p, cuenta: s ? s.cuenta : '', fecha: D.hoy, cambia: false, medio: suMedio(D, p), quedo: '', nota: '', proximo: '', proximo_f: '', sigue: '', mas: false, actividad: 'Seguimiento', etapa: 'Sin cambio', botellas: '', minutos: '',
      pausa: s && s.pausa ? 'Sí, hasta que paguen' : 'No', pausada: !!(s && s.pausa) }; },
  arma: (D, ctx, v) => { const s = suCuenta(D, ctx), yo = D.yo, P = proximos(D.hoy), su = yo.admin ? 'su' : 'tu';
    const extra = [...(yo.admin ? [{ k: 'persona', tipo: 'select', t: 'A nombre de', ops: NOMBRES, movil: true }] : []), ...(s ? [] : [{ k: 'cuenta', tipo: 'buscar', t: 'Cuenta', ph: 'Buscar la cuenta', lista: [...new Set(suyas(D).map((r) => r.cuenta))].sort((a, b) => a.localeCompare(b, 'es')) }]),
      ...(v.cambia ? [{ k: 'fecha', tipo: 'fecha', t: 'Cuándo fue', max: D.hoy }] : [])], otra = v.proximo === 'Otra fecha' ? [{ k: 'proximo_f', tipo: 'fecha', t: 'Fecha del próximo contacto', min: D.hoy }] : [];
    const d = (comp, errores) => ({ titulo: 'Registrar contacto', cuenta: s ? esc(s.cuenta) : 'Registrar contacto', vivo: true, error: errores._ ? (errores._ === 'red' ? 'red' : esc(errores._)) : '',
      antes: piezas({ campos: extra.filter((c) => !(comp && c.k === 'persona')) }, v, errores, comp).join('\n') + (extra.length ? '\n' : ''), cuando: v.fecha === D.hoy ? `Hoy, ${ctx.hora || ''}`.replace(/, $/, '') : fechaLarga(v.fecha), medio: v.medio, quedo: v.quedo, nota: esc(v.nota), falta: esc(errores.nota || ''),
      proximos: P.map(([t]) => t), proximo: v.proximo, otra: otra.length ? '\n' + piezas({ campos: otra }, v, errores, comp).join('') : '', pista: `Sin fecha, este contacto cuenta contra ${su} CRM de la semana.`, sigue: esc(v.sigue),
      mas: v.mas ? { actividad: v.actividad, actividades: ACTIVIDADES, etapa: v.etapa, botellas: esc(v.botellas), minutos: esc(v.minutos), pausa: v.pausa, estimado: ESTIMADO[v.medio] || ESTIMADO.WhatsApp } : null,
      pie: enHoja(D, personaDe(v.persona), false) || 'La cuenta de la casa no lleva hoja de Drive: queda en Spark.', persona: yo.admin ? v.persona : '', personas: NOMBRES });
    return { principal: 'Guardar', hoja: (vv, errores) => contacto_tel(d(false, errores))[1], panel: (vv, errores) => contacto_comp(d(true, errores)),
      campos: [...extra, { k: 'medio', tipo: 'seg', t: 'Cómo', ops: MEDIOS }, { k: 'quedo', tipo: 'seg', t: 'Cómo quedó', ops: QUEDO, opc: true }, { k: 'nota', tipo: 'area', t: 'Qué pasó', libre: true }, { k: 'proximo', tipo: 'seg', t: 'Próximo contacto', ops: P.map(([t]) => t), opc: true },
        ...otra, { k: 'sigue', tipo: 'texto', t: 'Qué sigue', opc: true }, ...(v.mas ? [{ k: 'actividad', tipo: 'select', t: 'Qué fue', ops: ACTIVIDADES }, { k: 'etapa', tipo: 'seg', t: 'Etapa de la cuenta', ops: ETAPAS }, { k: 'botellas', tipo: 'numero', t: 'Botellas', opc: true },
          { k: 'minutos', tipo: 'numero', t: 'Minutos', opc: true }, { k: 'pausa', tipo: 'seg', t: 'Envíos pausados por cobranza', ops: ['No', 'Sí, hasta que paguen'] }] : [])] }; },
  // the two things only this form has: the link that lets the day of the contact be changed, and the fold of the details
  toca: (b, t, fo) => { if (t === 'cambiar') { fo.v.cambia = true; return 'pinta'; } if (/^(Más detalles|Menos detalles)/.test(t)) { fo.v.mas = !fo.v.mas; return 'pinta'; } return ''; },
  valida: (v, D, ctx) => { const E = {}, s = suCuenta(D, ctx);
    if (!v.quedo && !v.nota.trim()) E.nota = 'Elige cómo quedó o escribe qué pasó.';
    if (!s && v.cuenta.trim() && !suyas(D).some((r) => norm(r.cuenta) === norm(v.cuenta))) E.cuenta = 'Elige una cuenta de la lista. Si es nueva, dala de alta primero.';
    if (v.proximo === 'Otra fecha' && !v.proximo_f) E.proximo_f = 'Elige la fecha.';
    return E; },
  guarda: (v, D, ctx) => { const s = suCuenta(D, ctx), P = proximos(D.hoy), cierra = v.proximo === 'Cerrar la cuenta', prox = cierra ? '' : (P.find(([t]) => t === v.proximo) || [])[1] || (v.proximo === 'Otra fecha' ? v.proximo_f : '');
    return ['actividad', { persona: personaDe(v.persona), cuenta: s ? s.cuenta : (suyas(D).find((r) => norm(r.cuenta) === norm(v.cuenta)) || { cuenta: v.cuenta.trim() }).cuenta, fecha: v.fecha, medio: A_MEDIO[v.medio] || v.medio, actividad: v.actividad, resultado: [v.quedo, v.nota.trim()].filter(Boolean).join('. ').replace(/\.\.$/, '.'),
      siguiente_paso: cierra ? `Cerrado${v.sigue.trim() ? `: ${v.sigue.trim()}` : ''}` : v.sigue.trim(), proximo: prox,
      etapa: v.etapa === 'Sin cambio' ? '' : v.etapa, minutos: v.minutos, botellas_mes: v.botellas, pausa: v.pausa !== 'No' && !v.pausada ? 'si' : v.pausa === 'No' && v.pausada ? 'no' : '' }]; },
  // what was just saved, so the place it lands on can offer to correct it (Carlos, 22 Dec)
  despues: (resp, v, D, ctx) => { const [, b] = contacto.guarda(v, D, ctx); ponUltimo({ persona: b.persona, fecha: b.fecha, cuenta: b.cuenta, resultado: b.resultado, siguiente_paso: b.siguiente_paso, proximo: b.proximo }); } };

// ---------------- Corregir un contacto ya registrado (Carlos, 22 Dec 2026) ----------------
// The contact comes from ctx.c (a row of an account's history) or is the one just saved. Fixes the day, what happened, the
// next step and its date; the worker rewrites it in Spark and on its row of the rep's CRM sheet.
const corregir = { lugar: ['#/inicio', '#/cuentas/seguimiento', '#/prospectos/zonas', '#/prospectos/distribuidores', '#/buzon', '#/tareas'], encima: true,
  inicial: (D, ctx) => { const c = ctx.c || ultimo() || {}; return { fecha: c.fecha || D.hoy, nota: c.resultado || '', sigue: c.siguiente_paso || '', proximo: c.proximo || '' }; },
  arma: (D, ctx) => { const c = ctx.c || ultimo() || {};
    return { antes: 'Corregir', titulo: esc(c.cuenta || 'Contacto'), sub: c.persona && D.yo.admin ? `Contacto de ${esc(c.persona)}` : '', principal: 'Guardar corrección', bajo: 40,
      nota: 'Se corrige en Spark y en tu hoja del CRM.',
      campos: [{ k: 'fecha', tipo: 'fecha', t: 'Cuándo fue', max: D.hoy }, { k: 'nota', tipo: 'area', t: 'Qué pasó', filas: 4 }, { k: 'sigue', tipo: 'texto', t: 'Qué sigue', opc: true },
        { k: 'proximo', tipo: 'fecha', t: 'Próximo contacto', opc: true, min: D.hoy }] }; },
  valida: (v, D, ctx) => { const c = ctx.c || ultimo(); if (!c) return { _: 'Ese contacto ya no está. Ábrelo desde su cuenta.' };
    return v.proximo && v.proximo < v.fecha ? { proximo: 'El próximo contacto va después del contacto.' } : {}; },
  guarda: (v, D, ctx) => { const c = ctx.c || ultimo();
    return ['actividad/corregir', { persona: c.persona, antes: { fecha: c.fecha, cuenta: c.cuenta, resultado: c.resultado },
      cambios: { fecha: v.fecha, resultado: v.nota.trim(), siguiente_paso: v.sigue.trim(), proximo: v.proximo || '' } }]; },
  despues: (resp, v, D, ctx) => { const c = ctx.c || ultimo(); if (c) ponUltimo({ ...c, fecha: v.fecha, resultado: v.nota.trim(), siguiente_paso: v.sigue.trim(), proximo: v.proximo || '' }); } };

// Why an order is set apart, as the end of a sentence.
const porque = (r) => { const m = motivo(r); return /^A nombre de/.test(m) ? `va ${m[0].toLowerCase()}${m.slice(1)}` : `${m[0].toLowerCase()}${m.slice(1)}`; };
// The account a form of Cuentas is about, by where it was opened: a line of the directory, or an account of the follow-up list.
// nombre: the name its record is kept under (the directory's when it has a line there); d: its line; a: its record; s: its row in the CRM.
function fichaDe(D, ctx) {
  const k = decodeURIComponent(ctx.arg || ''), s = ctx.lugar === '#/cuentas/directorio' ? null : cuentaDe(D, k), d = (ctx.lugar === '#/cuentas/directorio' ? lineaPorClave(D, k) : s && lineaDe(D, s)) || {};
  const nombre = d.nombre || (s ? s.cuenta : ''), a = (D.cuentas || []).find((c) => c.clave === norm(nombre)) || {};
  return { nombre, d, a, s };
}
const TIPOS = ['Restaurante', 'Hotel', 'Tienda', 'Distribuidor', 'Bar', 'Evento / catering', 'Particular'], FASE0 = 'La del último registro';
const COPEO = [['', 'No sabemos'], ['si', 'Sí, nos sirven por copa'], ['propuesto', 'Propuesto, sin respuesta'], ['no', 'No']];
// The zone a new account most likely falls in: the one most of this person's accounts are in.
const suZona = (D) => { const n = {}; for (const d of D.directorio || []) if (d.zona_nombre && (D.yo.admin || d.vendedor === D.yo.persona)) n[d.zona_nombre] = (n[d.zona_nombre] || 0) + 1;
  const Z = (D.zonas || []).map((z) => z.nombre); return Object.entries(n).filter(([z]) => Z.includes(z)).sort((a, b) => b[1] - a[1]).map(([z]) => z)[0] || Z[0] || ''; };
/** A survey goes out: WhatsApp (to the account's number when there is one) or the mail program, with the message and the link. w: the window opened for it. */
export function mandaEncuesta(url, mensaje, medio, d, w) {
  const texto = `${String(mensaje || '').trim()} ${url || ''}`.trim(), tel = paraWa(d && d.telefono, !!d && !!d.pais && d.pais !== 'México');
  if (medio === 'Correo') { location.href = `mailto:${encodeURIComponent((d && d.email) || '')}?subject=${encodeURIComponent('¿Cómo te va con Dos Búhos?')}&body=${encodeURIComponent(texto)}`; return; }
  const a = `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  if (w) w.location.href = a; else window.open(a, '_blank', 'noopener');
}

// What the plus opens: not a form but the way into them. A sheet on the phone; on the computer a menu under the button.
const recientes = () => { try { return JSON.parse(localStorage.getItem('spark.recientes') || '[]'); } catch (e) { return []; } };
const registrar = { menu: true, inicial: () => ({ busca: '' }),
  arma: (D, ctx, v) => { const d = menuRegistrar(D, v.busca, recientes());
    return { campos: [], principal: '', hoja: () => registrar_menu_tel({ ...d, bajo: D.yo.admin ? 60 : 120 })[1], flota: () => registrar_menu_comp({ ...d, derecha: 24 }) }; } };

// The prospect a form of Prospectos is about: the one open under it ('p~<name>' on Zonas y prospectos, the name alone on
// Distribuidores); and the lead open on Leads entrantes.
const lugarDeCtx = (D, ctx) => prospectoDe(D, decodeURIComponent(ctx.arg || '').replace(/^p~/, '')), leadDeCtx = (D, ctx) => leadDe(D, decodeURIComponent(ctx.arg || ''));
const numero = (t) => Math.round(Number(String(t).replace(/[^\d.]/g, '')) || 0), miles = (n) => Math.round(n).toLocaleString('en-US');
// Pulso's lines of wine business, as the team says them.
const AREA_LEAD = { Mayoreo: 'mayoreo', Menudeo: 'vino', Club: 'club' };
// What the person who gets a lead's task needs to know of it: what was asked, how to reach them, and how it came in.
const detalleLead = (x) => [x.pide ? `${x.pide}${/[.!?]$/.test(x.pide) ? '' : '.'}` : '', x.contacto ? `Contacto: ${x.contacto}.` : '', x.canal === 'A mano' ? 'Lo dio de alta el equipo.' : `Llegó por ${x.canal.toLowerCase()}.`].filter(Boolean).join(' ');

// ---------------- Plan ----------------
const ETAPAS_PLAN = ['Esta semana', 'Diciembre', 'Enero', 'Febrero y marzo'];
const compromisoCtx = (D, ctx) => compromisoDe(D, ctx.id || ctx.arg);
const promoCtx = (D, ctx) => promoDe(D, String(ctx.id || ctx.arg || '').replace(/^p/, ''));
// The stage a new date falls in, as the plan names them: this week, the month (December, January), or February and March.
function etapaPara(fecha, antes) {
  if (!fecha) return antes || 'Diciembre';
  const m = +fecha.slice(5, 7);
  return m === 12 ? 'Diciembre' : m === 1 ? 'Enero' : m === 2 || m === 3 ? 'Febrero y marzo' : antes || ETAPAS_PLAN[1];
}
const camposCompromiso = (D, nuevo, c) => { const P = (D.plan || []).map((x) => x.etapa).filter(Boolean), gente = gentePlan(D);
  return [{ k: 'persona', tipo: 'seg', t: 'De quién es', ops: c && !gente.includes(c.persona) ? [...gente, c.persona] : gente }, { k: 'fecha', tipo: 'fecha', t: 'Para cuándo', min: nuevo ? D.hoy : '' },
    { k: 'titulo', tipo: 'area', t: 'Compromiso', ph: 'Qué va a quedar hecho' }, { k: 'medida', tipo: 'area', t: 'Cómo se mide', ph: 'El dato o la evidencia que dirá que se cumplió', opc: true },
    { k: 'etapa', tipo: 'seg', t: 'Etapa', ops: [...new Set([...ETAPAS_PLAN, ...P])] }, ...(nuevo ? [{ k: 'visible', tipo: 'seg', t: 'Quién lo ve', ops: ['Solo yo', 'Todo el equipo'] }] : [])]; };
// "viernes 18" within the coming week, "15 de enero" further on
const cuandoCorto = (hoy, f) => { const n = Math.round((utc(f) - utc(hoy)) / 864e5); return n >= 0 && n < 7 ? `${DIA[utc(f).getUTCDay()]} ${+f.slice(8)}` : `${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1]}`; };
// "la cata para el piso de Casa Olmo" for the usual kinds of event (all feminine); any other name is said as it was written
const EV_COMUNES = ['Cata', 'Capacitación', 'Cena', 'Comida', 'Visita', 'Gira', 'Feria', 'Degustación', 'Presentación'];
const elEvento = (n) => { const x = esc(n || 'evento'), w = x.split(' ')[0]; return EV_COMUNES.includes(w) ? `la ${w.toLowerCase()}${x.slice(w.length)}` : `el evento ${x}`; };
// whether what is asked passes the filter: the sale expected against what it costs, the wine at the price of a sample bottle
function filtroEvento(D, v) {
  const R = reglasEv(D), b = numero(v.botellas), costo = numero(v.costo) + b * R.vino, venta = numero(v.venta);
  if (!b && !numero(v.costo)) return [];
  const x = veces(venta, costo), pasa = venta >= FILTRO * costo;
  return [{ k: '_filtro', tipo: 'caja', clase: pasa ? 'g' : 'a', html: `<b>${pasa ? 'Pasa el filtro.' : 'No pasa el filtro todavía.'}</b> Cuesta ${peso(costo)} con el vino a ${peso(R.vino)} por botella. La venta esperada es ${x} veces el costo; el mínimo es ${FILTRO}.` }];
}
const liga = (u) => (u.trim() && !/^https:\/\//.test(u.trim()) ? { url: 'La liga debe empezar con https://' } : null);

export const FORMAS = {
  registrar, contacto, corregir,
  // ---------------- Tareas (only Dirección hands them out) ----------------
  tarea: { lugar: '#/tareas', admin: true, marco: 'e_p_f_tarea', muestra: { persona: 'José Luis', cuando: 'Viernes 18', titulo: 'Enviar cotización a Casa Olmo', cuenta: 'Casa Olmo', detalle: '', prioridad: 'Normal', lote: '' },
    inicial: (D, ctx) => ({ persona: ctx.persona || GENTE[0], cuando: cuandos(D.hoy)[1][0], cuando_f: '', titulo: ctx.titulo || '', cuenta: ctx.cuenta || '', detalle: ctx.detalle || '', prioridad: 'Normal', lote: ctx.lote || '' }),
    arma: (D, ctx, v) => ({ antes: 'Nueva', titulo: 'Tarea para alguien del equipo', principal: 'Crear tarea', nota: 'Le llega a su Inicio.', bajo: 40, campos: camposTarea(D, v) }),
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D) => ['admin/tareas', cuerpoTarea(v, D)] },
  // "Pedir algo" from Dirección's Inicio: the same task, asked of someone (over the page on the computer). Back to Inicio after.
  pedir: { lugar: ['#/inicio', '#/plan/90'], admin: true, encima: true,
    inicial: (D, ctx) => ({ persona: GENTE.includes(decodeURIComponent(ctx.arg || '')) ? decodeURIComponent(ctx.arg) : GENTE[0], cuando: cuandos(D.hoy)[1][0], cuando_f: '', titulo: '', cuenta: '', detalle: '', prioridad: 'Normal', lote: ctx.lote || '' }),
    arma: (D, ctx, v) => ({ antes: 'Pedir algo', titulo: 'Lo que le pides a alguien del equipo', principal: 'Pedirlo', nota: 'Le llega arriba de su Inicio con tu nombre. Ves cuándo la abre.', bajo: 40,
      campos: camposTarea(D, v).map((c) => (c.k === 'lote' ? { ...c, t: 'Iniciativa', ph: 'Por ejemplo: Querétaro 2027' } : c.k === 'titulo' ? { ...c, t: 'Qué le pides' } : c)) }),
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D) => ['admin/tareas', cuerpoTarea(v, D)] },
  // ---------------- Plan de 90 días: an initiative, new or changed (its tasks are asked with +pedir) ----------------
  iniciativa: { lugar: '#/plan/90', admin: true,
    inicial: () => ({ nombre: '', porque: '', mide: '', limite: '', lleva: '', visible: 'Todo el equipo' }),
    arma: (D, ctx, v) => ({ antes: 'Nueva', titulo: 'Iniciativa del plan', sub: 'Lo que Dirección quiere lograr y por qué. Sus tareas se piden después, desde la iniciativa.', principal: 'Crear iniciativa', bajo: 40, campos: camposIni(D, v, true) }),
    guarda: (v) => ['admin/iniciativas', cuerpoIni(v)], luego: (v) => `#/plan/90/${encodeURIComponent(v.nombre.trim())}` },
  iniciativa_editar: { lugar: '#/plan/90', admin: true,
    inicial: (D, ctx) => { const x = iniDe(D, ctx.arg || '') || { nombre: '', r: null }, r = x.r || {}; return { nombre: x.nombre, porque: r.porque || '', mide: r.mide || '', limite: r.limite || '', lleva: r.lleva || '', visible: 'Todo el equipo' }; },
    arma: (D, ctx, v) => { const x = iniDe(D, ctx.arg || ''); return { antes: 'Iniciativa', titulo: x ? esc(x.nombre) : 'Iniciativa', sub: x && !x.r ? 'Sus tareas ya existen; falta decir por qué importa y cómo se mide.' : 'Si le cambias el nombre, sus tareas lo siguen.', principal: 'Guardar', bajo: 40, campos: camposIni(D, v, x && !x.r) }; },
    guarda: (v, D, ctx) => { const x = iniDe(D, ctx.arg || ''); return ['admin/iniciativas', { ...cuerpoIni(v), id: x && x.r ? x.r.id : undefined, de: x ? x.nombre : '' }]; },
    luego: (v) => `#/plan/90/${encodeURIComponent(v.nombre.trim())}` },
  // The person's side of an ask (#/tareas/<id>): another date, with why; a question to whoever asked.
  pide_fecha: { lugar: '#/tareas',
    inicial: () => ({ cuando: 'En una semana', cuando_f: '', motivo: '' }),
    arma: (D, ctx, v) => { const t = tareaDe(D, ctx) || {}; return { antes: 'Pedir otra fecha', titulo: corta(t.titulo || 'Tarea', 60).replace(/[<>&"]/g, ''), sub: `Te la pidió ${pidio(t.creada_por)}. La fecha cambia cuando la acepte.`, principal: 'Pedir la fecha', bajo: 120,
      campos: [...camposFecha(D.hoy, v, 'cuando', 'La fecha que propones'), { k: 'motivo', tipo: 'area', t: 'Por qué', ph: 'Lo que te detiene y lo que necesitas para cumplir' }] }; },
    valida: (v, D) => falta(D, v, 'cuando'),
    guarda: (v, D, ctx) => ['tareas/pide', { id: Number(ctx.arg), fecha: fechaDe(D.hoy, v.cuando, v.cuando_f), motivo: v.motivo.trim() }] },
  pregunta: { lugar: '#/tareas',
    inicial: () => ({ pregunta: '' }),
    arma: (D, ctx) => { const t = tareaDe(D, ctx) || {}, de = pidio(t.creada_por); return { antes: `Preguntar a ${de}`, titulo: corta(t.titulo || 'Tarea', 60).replace(/[<>&"]/g, ''), sub: `${de} te contesta en esta misma tarea.`, principal: 'Mandar la pregunta', bajo: 200,
      campos: [{ k: 'pregunta', tipo: 'area', t: 'Tu pregunta', ph: 'Lo que necesitas saber para hacerla' }] }; },
    guarda: (v, D, ctx) => ['tareas/pide', { id: Number(ctx.arg), pregunta: v.pregunta.trim() }] },
  editar: { lugar: '#/tareas', admin: true,
    inicial: (D, ctx) => { const t = tareaDe(D, ctx) || {}; return { persona: t.persona || GENTE[0], cuando: pickDe(D.hoy, t.vence), cuando_f: t.vence || '', titulo: t.titulo || '', cuenta: t.cuenta || '', detalle: t.detalle || '', prioridad: t.prioridad || 'Normal', lote: t.lote || '' }; },
    arma: (D, ctx, v) => ({ antes: 'Tarea', titulo: 'Editar tarea', principal: 'Guardar', bajo: 40, campos: camposTarea(D, v) }),
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D, ctx) => ['admin/tareas', { ...cuerpoTarea(v, D), id: Number(ctx.arg) }] },
  fecha: { lugar: '#/tareas', admin: true,
    inicial: (D, ctx) => { const t = tareaDe(D, ctx) || {}; return { cuando: pickDe(D.hoy, t.vence), cuando_f: t.vence || '' }; },
    arma: (D, ctx, v) => { const t = tareaDe(D, ctx) || {}; return { antes: 'Cambiar fecha', titulo: corta(t.titulo || 'Tarea', 60).replace(/[<>&"]/g, ''), sub: `De ${t.persona || ''}`, principal: 'Guardar', bajo: 260, campos: camposFecha(D.hoy, v, 'cuando', 'Para cuándo') }; },
    valida: (v, D) => falta(D, v, 'cuando'),
    guarda: (v, D, ctx) => { const t = tareaDe(D, ctx); return ['admin/tareas', { id: t.id, persona: t.persona, titulo: t.titulo, cuenta: t.cuenta || '', detalle: t.detalle || '', lote: t.lote || '', vence: fechaDe(D.hoy, v.cuando, v.cuando_f) }]; } },
  // ---------------- Cuentas: a new account, what is known of one, and its survey ----------------
  cuenta_nueva: { lugar: '#/cuentas/directorio', marco: 'e_p_f_cuenta_nueva', muestraDe: 'rep', muestra: { nombre: 'Hacienda El Mirador', tipo: 'Hotel', zona: 'Bajío', ciudad: 'San Miguel de Allende' },
    // from a lead, a zone or the distributors' list it starts from what is already known (ctx: nombre, tipo, zona, telefono, email, lleva)
    inicial: (D, ctx = {}) => ({ nombre: ctx.nombre || '', tipo: TIPOS.includes(ctx.tipo) ? ctx.tipo : 'Restaurante', zona: (D.zonas || []).some((z) => z.nombre === ctx.zona) ? ctx.zona : suZona(D), ciudad: '', contacto: '', telefono: ctx.telefono || '', email: ctx.email || '',
      persona: D.yo.admin ? (GENTE.includes(ctx.lleva) ? ctx.lleva : 'Tito · casa') : D.yo.persona }),
    arma: (D) => ({ antes: 'Nuevo', titulo: 'Cliente o prospecto nuevo', sub: 'Un lugar que todavía no compra. Queda en el Directorio y en su zona.', principal: 'Crear cuenta', nota: 'El primer contacto se registra después.', bajo: 40,
      campos: [{ k: 'nombre', tipo: 'texto', t: 'Nombre' }, { k: 'tipo', tipo: 'seg', t: 'Tipo', ops: TIPOS }, { k: 'zona', tipo: 'select', t: 'Zona', ops: (D.zonas || []).map((z) => z.nombre) }, { k: 'ciudad', tipo: 'texto', t: 'Ciudad', libre: true },
        ...(D.yo.admin ? [{ k: 'persona', tipo: 'seg', t: 'Quién la lleva', ops: NOMBRES }] : []), { k: 'contacto', tipo: 'texto', t: 'Persona de contacto', ph: 'Nombre y puesto', libre: true },
        { k: 'telefono', tipo: 'texto', t: 'Teléfono o WhatsApp', clase: 'tel', libre: true }, { k: 'email', tipo: 'texto', t: 'Correo', clase: 'email', pista: 'Teléfono o correo: al menos uno.', libre: true }] }),
    valida: (v, D) => ({ ...(!v.telefono.trim() && !v.email.trim() ? { email: 'Pon un teléfono o un correo.' } : {}),
      ...((D.directorio || []).some((d) => norm(d.nombre) === norm(v.nombre)) || (D.seguimiento || []).some((x) => norm(x.cuenta) === norm(v.nombre)) ? { nombre: 'Ya hay una cuenta con ese nombre.' } : {}) }),
    guarda: (v, D) => ['cuenta/nueva', { nombre: v.nombre.trim(), tipo: v.tipo, zona: ((D.zonas || []).find((z) => z.nombre === v.zona) || {}).zona || '', ciudad: v.ciudad.trim(), contacto: v.contacto.trim(), telefono: v.telefono.trim(), email: v.email.trim(), persona: personaDe(v.persona) }],
    luego: (v) => `#/cuentas/directorio/${encodeURIComponent(norm(v.nombre))}` },
  // ---------------- Prospectos: what a place could be worth a year, and the leads ----------------
  valor: { lugar: ['#/prospectos/zonas', '#/prospectos/distribuidores'], marco: 'e_p_f_valor', muestraDe: 'rep', muestraCtx: { arg: 'p~Bodega%20Quer%C3%A9taro%20Gourmet', lugar: '#/prospectos/zonas' }, muestra: {},
    inicial: (D, ctx) => { const x = lugarDeCtx(D, ctx), v = x ? x.valor : null; return { valor: v && v.ajustado ? miles(v.anual) : '', nota: v && v.ajustado ? v.nota : '' }; },
    arma: (D, ctx) => { const x = lugarDeCtx(D, ctx);
      return { antes: 'Valor estimado', titulo: esc(x ? x.nombre : 'Prospecto'), sub: x ? `Spark estima ${peso(x.valor.estimado)} al año: lo que nos compra en promedio ${deQue(x.clase)}.` : '', principal: 'Guardar', nota: 'Con tu ajuste deja de decir Estimado.',
        segundo: x && x.valor.ajustado ? 'Volver al estimado de Spark' : '', bajo: 220, campos: [{ k: 'valor', tipo: 'dinero', t: 'Valor al año' }, { k: 'nota', tipo: 'area', t: 'Por qué', opc: true }] }; },
    valida: (v, D, ctx) => (!lugarDeCtx(D, ctx) ? { valor: 'Ese prospecto ya no está en la lista.' } : numero(v.valor) > 0 ? null : { valor: 'Pon cuánto podría comprar en un año.' }),
    guarda: (v, D, ctx) => ['cuenta/valor', { nombre: lugarDeCtx(D, ctx).nombre, valor: numero(v.valor), nota: v.nota.trim() }],
    segundo: (v, D, ctx) => ['cuenta/valor', { nombre: lugarDeCtx(D, ctx).nombre, valor: 0, nota: '' }] },
  // a lead added by hand: it is created in Pulso, where the leads live (src/leads.js: nuevoLead)
  lead_nuevo: { lugar: '#/prospectos/leads',
    inicial: (D) => ({ nombre: '', pide: '', contacto: '', que: 'Mayoreo', de: D.yo.admin ? GENTE[0] : D.yo.persona, valor: '' }),
    arma: (D) => ({ antes: 'Nuevo', titulo: 'Lead nuevo', sub: 'Alguien que preguntó por vino y todavía no es cuenta. Queda en esta lista y en Pulso.', principal: 'Dar de alta', nota: D.yo.admin ? 'A quien se lo des le aparece en su Inicio.' : '', bajo: 40,
      campos: [{ k: 'nombre', tipo: 'texto', t: 'Quién es', ph: 'El restaurante, la tienda o la persona' }, { k: 'pide', tipo: 'area', t: 'Qué busca', ph: 'Por ejemplo: el chef quiere probar el Chenin Blanc para su carta' },
        { k: 'contacto', tipo: 'texto', t: 'Teléfono o correo', opc: true }, { k: 'que', tipo: 'seg', t: 'Tipo de venta', ops: Object.keys(AREA_LEAD) },
        ...(D.yo.admin ? [{ k: 'de', tipo: 'seg', t: 'De quién es', ops: ['José Luis', 'Carlos'] }] : []), { k: 'valor', tipo: 'dinero', t: 'Valor estimado', opc: true, pista: 'Si lo dejas vacío, Spark pone un primer pedido típico.' }] }),
    guarda: (v) => ['leads/nuevo', { nombre: v.nombre.trim(), pide: v.pide.trim(), contacto: v.contacto.trim(), area: AREA_LEAD[v.que] || 'mayoreo', de: v.de, valor: numero(v.valor) }], luego: () => '#/prospectos/leads' },
  // Dirección hands a lead to someone as a task, with the lead tied to it
  lead_tarea: { lugar: '#/prospectos/leads', admin: true, marco: 'e_p_f_lead_tarea', muestraCtx: { arg: 'cb%3A3' }, muestra: {},
    inicial: (D, ctx) => { const x = leadDeCtx(D, ctx); return { persona: (x && x.de) || GENTE[0], cuando: cuandos(D.hoy)[1][0], cuando_f: '', titulo: x ? x.l.motivo || `Contactar a ${x.nombre}` : '', detalle: x ? detalleLead(x) : '', prioridad: 'Normal' }; },
    arma: (D, ctx, v) => { const x = leadDeCtx(D, ctx); return { antes: 'Tarea para este lead', titulo: esc(x ? x.nombre : 'Lead'), sub: esc(x ? x.pide : ''), principal: 'Crear tarea', nota: 'Le llega a su Inicio, con el lead ligado.', bajo: 40,
      campos: [{ k: 'persona', tipo: 'seg', t: 'De quién es', ops: GENTE }, ...camposFecha(D.hoy, v, 'cuando', 'Para cuándo'), { k: 'titulo', tipo: 'area', t: 'Tarea' }, { k: 'detalle', tipo: 'area', t: 'Cómo o por qué', opc: true, filas: 4 },
        { k: 'prioridad', tipo: 'seg', t: 'Prioridad', ops: ['Alta', 'Normal', 'Baja'] }] }; },
    valida: (v, D, ctx) => (leadDeCtx(D, ctx) ? falta(D, v, 'cuando') : { titulo: 'Ese lead ya no está abierto.' }),
    guarda: (v, D, ctx) => ['admin/tareas', { persona: v.persona, vence: fechaDe(D.hoy, v.cuando, v.cuando_f), titulo: v.titulo.trim(), detalle: v.detalle.trim(), cuenta: '', lote: 'Leads', prioridad: v.prioridad, lead: leadDeCtx(D, ctx).id }] },
  // a lead that is nothing for sales is closed in Pulso; whoever has it says what happened when it was contacted
  lead_noaplica: { lugar: '#/prospectos/leads', marco: 'e_p_f_lead_noaplica', muestraCtx: { arg: 'mn%3A4' }, muestra: {},
    inicial: () => ({ nota: '' }),
    arma: (D, ctx) => { const x = leadDeCtx(D, ctx); return { antes: 'No aplica para ventas', titulo: esc(x ? x.nombre : 'Lead'), sub: esc(x ? x.pide : ''), principal: 'Cerrar lead', bajo: 330,
      campos: [{ k: 'nota', tipo: 'area', t: 'Por qué', ph: 'Por ejemplo: ya le contestó Diana, o es un proveedor', opc: true }] }; },
    valida: (v, D, ctx) => (leadDeCtx(D, ctx) ? null : { nota: 'Ese lead ya no está abierto.' }),
    guarda: (v, D, ctx) => ['leads', { id: leadDeCtx(D, ctx).id, accion: 'descartar', nota: v.nota.trim() }], luego: () => '#/prospectos/leads' },
  lead_contacte: { lugar: '#/prospectos/leads', marco: 'e_p_f_lead_contacte', muestraDe: 'rep', muestraCtx: { arg: 'gm%3A2' }, muestra: {},
    inicial: () => ({ nota: '' }),
    arma: (D, ctx) => { const x = leadDeCtx(D, ctx); return { antes: x && x.contactado ? 'Anotar otro contacto' : 'Ya lo contacté', titulo: esc(x ? x.nombre : 'Lead'), sub: esc(x ? x.pide : ''), principal: 'Guardar', bajo: 330,
      campos: [{ k: 'nota', tipo: 'area', t: 'Qué pasó', ph: 'Por ejemplo: le mandé precios por WhatsApp; quiere 3 cajas para el 20' }] }; },
    valida: (v, D, ctx) => (leadDeCtx(D, ctx) ? null : { nota: 'Ese lead ya no está abierto.' }),
    guarda: (v, D, ctx) => ['leads', { id: leadDeCtx(D, ctx).id, accion: 'contacte', nota: v.nota.trim() }] },
  cuenta: { lugar: ['#/cuentas/directorio', '#/cuentas/seguimiento'], marco: 'e_p_f_cuenta_editar', muestraDe: 'rep', muestraCtx: { arg: 'hotel%20piedra%20viva', lugar: '#/cuentas/directorio' },
    muestra: { contacto: 'Mariana Ruiz', puesto: 'Compras', telefono: '415 555 0100', email: '', ciudad: 'San Miguel de Allende', estado: 'Guanajuato', tipo: 'Hotel', fase: 'Catalogado', copeo: 'Sí, nos sirven por copa', copeo_vino: 'Rosado', botellas: '36',
      pausa: 'No', notas: 'Cierran los lunes. Mariana prefiere WhatsApp antes de las 12.' },
    inicial: (D, ctx) => { const { d, a, s } = fichaDe(D, ctx), de = (k) => a[k] || d[k] || '';
      return { contacto: de('contacto'), puesto: de('puesto'), telefono: de('telefono'), email: de('email'), ciudad: de('ciudad'), estado: de('estado'), tipo: de('tipo') || 'Sin definir', fase: a.fase || FASE0, copeo: COPEO.find(([k]) => k === (a.copeo || ''))[1],
        copeo_vino: a.copeo_vino || '', carta: a.carta || '', botellas: a.botellas_mes ? String(a.botellas_mes) : '', pausa: d.pausa || (s && s.pausa) ? 'Sí, hasta que paguen' : 'No', pausada: !!(d.pausa || (s && s.pausa)), notas: a.notas || d.notas || '' }; },
    arma: (D, ctx) => ({ antes: 'Directorio', titulo: esc(fichaDe(D, ctx).nombre), sub: 'Lo que cambies aquí cambia en su ficha.', principal: 'Guardar', bajo: 40,
      campos: [{ k: 'contacto', tipo: 'texto', t: 'Persona de contacto', libre: true }, { k: 'puesto', tipo: 'texto', t: 'Puesto', ph: 'Compras, sommelier, gerente', libre: true }, { k: 'telefono', tipo: 'texto', t: 'Teléfono o WhatsApp', clase: 'tel', libre: true },
        { k: 'email', tipo: 'texto', t: 'Correo', ph: 'Falta', clase: 'email', libre: true }, { k: 'ciudad', tipo: 'texto', t: 'Ciudad', libre: true }, { k: 'estado', tipo: 'texto', t: 'Estado', libre: true },
        { k: 'tipo', tipo: 'select', t: 'Tipo de cuenta', ops: ['Sin definir', ...TIPOS] }, { k: 'fase', tipo: 'seg', t: 'Etapa', ops: [FASE0, ...ETAPAS.slice(1)] }, { k: 'copeo', tipo: 'seg', t: 'Copeo: vino por copa', ops: COPEO.map(([, t]) => t) },
        { k: 'copeo_vino', tipo: 'texto', t: 'Qué vino por copa', libre: true }, { k: 'carta', tipo: 'area', t: 'Nuestros vinos en su carta', filas: 2, ph: 'Por ejemplo: Chenin, Rosado y Tempranillo Crianza en carta; Rosado por copa', libre: true }, { k: 'botellas', tipo: 'numero', t: 'Botellas al mes que podría comprar', unidad: 'botellas', libre: true },
        { k: 'pausa', tipo: 'seg', t: 'Envíos pausados por cobranza', ops: ['No', 'Sí, hasta que paguen'] }, { k: 'notas', tipo: 'area', t: 'Notas', opc: true }] }),
    valida: (v, D, ctx) => (fichaDe(D, ctx).nombre ? {} : { contacto: 'Esa cuenta ya no está.' }),
    // the record is saved whole: what is not sent is erased
    guarda: (v, D, ctx) => ['cuenta', { nombre: fichaDe(D, ctx).nombre, contacto: v.contacto.trim(), puesto: v.puesto.trim(), email: v.email.trim(), telefono: v.telefono.trim(), ciudad: v.ciudad.trim(), estado: v.estado.trim(), tipo: v.tipo === 'Sin definir' ? '' : v.tipo,
      notas: v.notas.trim(), copeo: COPEO.find(([, t]) => t === v.copeo)[0], copeo_vino: v.copeo_vino.trim(), carta: (v.carta || '').trim(), fase: v.fase === FASE0 ? '' : v.fase, botellas_mes: v.botellas, pausa: v.pausa !== 'No' && !v.pausada ? 'si' : v.pausa === 'No' && v.pausada ? 'no' : '' }] },
  encuesta: { lugar: ['#/cuentas/directorio', '#/cuentas/seguimiento'], marco: 'e_p_f_encuesta', muestraDe: 'rep', muestraCtx: { arg: 'hotel%20piedra%20viva', lugar: '#/cuentas/directorio' },
    muestra: { mensaje: 'Hola, Mariana. En Dos Búhos queremos saber cómo vamos con ustedes. Son dos preguntas y toma un minuto.' },
    inicial: (D, ctx) => { const { d, nombre } = fichaDe(D, ctx); return { medio: 'WhatsApp', mensaje: mensajeEncuesta(D, d, !!pendienteDe(D, nombre)) }; },
    arma: (D, ctx, v) => { const { d, nombre } = fichaDe(D, ctx), u = encuestaDe(D, nombre, d.clave ? d : null).resp, quien = [d.contacto, d.puesto].filter(Boolean).join(', '), pend = pendienteDe(D, nombre);
      return { antes: 'Enviar encuesta', titulo: esc(nombre), sub: esc([quien ? `${quien}.` : '', u ? `La última fue el ${+u.respondida.slice(8)} de ${MES[+u.respondida.slice(5, 7) - 1]}: ${u.respuesta === 'feliz' ? 'contento' : 'no contento'}.` : 'Todavía no responde ninguna.'].filter(Boolean).join(' ')),
        principal: `${pend ? 'Volver a mandar' : 'Mandar'} por ${v.medio === 'Correo' ? 'correo' : 'WhatsApp'}`, icono: v.medio === 'Correo' ? 'mail' : 'wa',
        nota: pend ? `Va la misma liga que se mandó el ${+pend.creada.slice(8)} de ${MES[+pend.creada.slice(5, 7) - 1]}; no se registra otra.` : 'Queda registrada en la ficha de la cuenta, y su respuesta también.', bajo: 180,
        campos: [{ k: 'medio', tipo: 'seg', t: 'Por dónde', ops: ['WhatsApp', 'Correo'] }, { k: 'mensaje', tipo: 'area', t: 'Mensaje', filas: 4, sinMic: true, pista: 'La liga de la encuesta va al final del mensaje.' }] }; },
    valida: (v, D, ctx) => (fichaDe(D, ctx).nombre ? {} : { mensaje: 'Esa cuenta ya no está.' }),
    // a survey still waiting for its answer is sent again as it is: nothing new to save
    guarda: (v, D, ctx) => { const { d, nombre } = fichaDe(D, ctx); return pendienteDe(D, nombre) ? null : ['encuestas', { cliente: nombre, persona: d.vendedor || '' }]; },
    ventana: (v) => v.medio !== 'Correo',
    despues: (r, v, D, ctx, w) => { const { d, nombre } = fichaDe(D, ctx), pend = pendienteDe(D, nombre); mandaEncuesta(r.url || (pend ? ligaDe(D, pend) : ''), v.mensaje, v.medio, d, w); } },
  // ---------------- Ventas, Por confirmar: what an order is, and Dirección's last word ----------------
  confirmar: { lugar: ['#/ventas/confirmar', '#/buzon'], marco: 'e_p_f_confirmar', muestraDe: 'rep', muestraCtx: { arg: 'SO-1187' }, muestra: { tipo: 'Sí es venta', cuenta: 'Hacienda Tres Cruces', nota: 'Vino de la boda del 5 de diciembre. Lo pagó la hacienda de contado.' },
    inicial: (D, ctx) => { const r = pedidoDe(D, decodeURIComponent(ctx.arg || '')) || {}; return { tipo: Object.values(TIPOS_REV).includes(ctx.tipo) ? ctx.tipo : TIPOS_REV[r.dijo] || '', cuenta: '', nota: r.nota || '' }; },
    arma: (D, ctx) => { const r = pedidoDe(D, decodeURIComponent(ctx.arg || '')) || { numero: '', fecha: D.hoy, cliente: '', total: 0 };
      return { antes: `${esc(r.numero)} · ${+r.fecha.slice(8)} de ${MES[+r.fecha.slice(5, 7) - 1]}`, titulo: esc(r.cliente), sub: `${peso(neto(r.total))} antes de impuestos. Está aquí porque ${porque(r)}.`, principal: 'Guardar y mandar a verificar',
        nota: 'Dirección lo verifica después. Mientras tanto no cuenta en ninguna cifra.', bajo: 40,
        campos: [{ k: 'tipo', tipo: 'seg', t: '¿Qué es este pedido?', ops: Object.values(TIPOS_REV) }, { k: 'cuenta', tipo: 'buscar', t: 'A qué cuenta va', ph: 'Buscar la cuenta', pista: 'Queda escrita en la nota del pedido, para que Dirección sepa de quién es.', libre: true, lista: cuentasDe(D) },
          { k: 'nota', tipo: 'area', t: 'A quién se le vendió, o para qué salió el vino' }] }; },
    valida: (v, D, ctx) => (pedidoDe(D, decodeURIComponent(ctx.arg || '')) ? {} : { tipo: 'Ese pedido ya no está en revisión.' }),
    guarda: (v, D, ctx) => ['revision', { numero: decodeURIComponent(ctx.arg || ''), tipo: Object.keys(TIPOS_REV).find((k) => TIPOS_REV[k] === v.tipo), nota: [v.cuenta.trim() ? `Cuenta: ${v.cuenta.trim()}.` : '', v.nota.trim()].filter(Boolean).join(' ') }] },
  verificar: { lugar: '#/ventas/confirmar', admin: true, marco: 'e_p_f_verificar', muestraCtx: { arg: 'SO-1176' }, muestra: {},
    inicial: (D, ctx) => { const r = pedidoDe(D, decodeURIComponent(ctx.arg || '')) || {}; return { veredicto: TIPOS_REV[r.dijo || r.tipo] || '', nota: '' }; },
    arma: (D, ctx) => { const r = pedidoDe(D, decodeURIComponent(ctx.arg || '')) || { numero: '', fecha: D.hoy, cliente: '', total: 0 };
      return { antes: `Verificar ${esc(r.numero)} · ${+r.fecha.slice(8)} de ${MES[+r.fecha.slice(5, 7) - 1]}`, titulo: esc(r.cliente), sub: `${peso(neto(r.total))}. ${esc(String(r.anoto || r.vendedor || '').split(' ')[0])} dijo: ${(TIPOS_REV[r.dijo || r.tipo] || '').toLowerCase()}.${r.nota ? ` "${esc(r.nota)}"` : ''}`,
        principal: 'Verificar', bajo: 200, campos: [{ k: 'veredicto', tipo: 'seg', t: 'Veredicto final', ops: Object.values(TIPOS_REV) }, { k: 'nota', tipo: 'area', t: 'Nota', ph: 'Lo que quieras dejar escrito', opc: true, pista: 'Obligatoria si tu veredicto no coincide con el del equipo.' }] }; },
    valida: (v, D, ctx) => { const r = pedidoDe(D, decodeURIComponent(ctx.arg || '')); return !r ? { veredicto: 'Ese pedido ya no está en revisión.' } : v.veredicto && v.veredicto !== TIPOS_REV[r.dijo || r.tipo] && !v.nota.trim() ? { nota: 'Escribe por qué no coincide con lo que dijo el equipo.' } : {}; },
    guarda: (v, D, ctx) => ['admin/revision', { numero: decodeURIComponent(ctx.arg || ''), veredicto: Object.keys(TIPOS_REV).find((k) => TIPOS_REV[k] === v.veredicto), nota: v.nota.trim() }] },
  // ---------------- Ventas del mes: whose sale an order is (Dirección, from the seller of an order's row) ----------------
  // Only Spark changes: the order in Zoho stays as it is (POST /api/admin/asignar, the route today's app uses). The worker
  // lets only the owner or an administrator with no accounts of his own do it.
  reasignar: { lugar: '#/ventas/mes', admin: true, encima: true, marco: 'e_p_f_reasignar', muestraCtx: { arg: 'SO-1201' }, muestra: { nota: 'La cerró Carlos en la cata del 12 de diciembre.' },
    inicial: (D, ctx) => { const o = ordenDe(D, ctx) || {}; return { vendedor: o.vendedor === CASA ? 'Tito · casa' : o.vendedor || '', nota: '' }; },
    arma: (D, ctx) => { const o = ordenDe(D, ctx) || { orden: '', cliente: '', total: 0, fecha: D.hoy };
      return { antes: 'De quién es la venta', titulo: `${esc(o.orden)} · ${esc(o.cliente)}`, sub: `${peso(neto(o.total))} · ${+o.fecha.slice(8)} de ${MES[+o.fecha.slice(5, 7) - 1]}. Solo cambia Spark; la orden en Zoho queda igual.`, principal: 'Guardar', bajo: 260,
        campos: [{ k: 'vendedor', tipo: 'seg', t: 'Esta venta es de', ops: ['José Luis', 'Carlos', 'Tito · casa', ...(o.en_zoho ? [`Como está en Zoho: ${o.en_zoho === CASA ? 'Tito · casa' : esc(o.en_zoho)}`] : [])] },
          { k: 'nota', tipo: 'texto', t: 'Por qué', ph: 'Quién la vendió en realidad' }] }; },
    valida: (v, D, ctx) => (!ordenDe(D, ctx) ? { vendedor: 'Esa orden ya no está en Spark.' } : D.yo.persona && !D.yo.dueno ? { vendedor: 'Esto lo hace Dirección.' } : {}),
    guarda: (v, D, ctx) => ['admin/asignar', { tipo: 'orden', clave: ordenDe(D, ctx).orden, vendedor: v.vendedor === 'Tito · casa' ? CASA : /^Como está en Zoho/.test(v.vendedor) ? '' : v.vendedor, nota: v.nota.trim() }],
    luego: () => '#/ventas/mes' },
  // ---------------- KPIs: Dirección corrects a person's quality score for a week (empty gives back Spark's) ----------------
  calidad: { lugar: '#/ventas/kpis', dueno: true, encima: true,
    inicial: (D, ctx) => { const q = calidadDe(D, ctx); return { puntos: q && q.ajuste != null ? String(q.ajuste) : '' }; },
    arma: (D, ctx) => { const q = calidadDe(D, ctx) || { persona: '', semana: D.hoy, puntos: 0 };
      return { antes: 'Calidad de los contactos', titulo: `${esc(q.persona)} · semana del ${+q.semana.slice(8)} de ${MES[+q.semana.slice(5, 7) - 1]}`, sub: `Spark le puso ${q.puntos} de 100. Vacío regresa a esa.`, principal: 'Guardar', bajo: 300,
        campos: [{ k: 'puntos', tipo: 'numero', t: 'Calificación', unidad: 'de 100', opc: true }] }; },
    valida: (v, D, ctx) => (!calidadDe(D, ctx) ? { puntos: 'Esa semana ya no está.' } : v.puntos !== '' && !(+v.puntos >= 0 && +v.puntos <= 100) ? { puntos: 'Un número de 0 a 100.' } : {}),
    guarda: (v, D, ctx) => { const q = calidadDe(D, ctx); return ['admin/calidad', { semana: q.semana, persona: q.persona, puntos: String(v.puntos).trim() }]; },
    luego: () => '#/ventas/kpis' },
  // ---------------- Cobranza: what was done to collect from a client ----------------
  cobro: { lugar: '#/cuentas/cobranza', marco: 'e_p_f_cobro', muestraDe: 'rep', muestraCtx: { arg: 'Bar%20Mezquite' }, muestra: {},
    inicial: () => ({ nota: '', promesa: '', monto: '' }),
    arma: (D, ctx) => { const g = clienteDe(D, decodeURIComponent(ctx.arg || '')) || { cliente: '', saldo: 0, facturas: [], dias: 0 }, n = g.facturas.length;
      return { antes: 'Gestión de cobro', titulo: esc(g.cliente), sub: `Saldo ${peso(g.saldo)} en ${n === 1 ? '1 factura' : `${n} facturas`}. ${g.dias > 0 ? `La más antigua venció hace ${g.dias} días.` : 'Ninguna ha vencido.'}`, principal: 'Guardar',
        nota: 'Queda en la cobranza del cliente, a la vista de Dirección.', bajo: 180,
        campos: [{ k: 'nota', tipo: 'area', t: 'Qué pasó', ph: 'Con quién hablaste y qué dijo' }, { k: 'promesa', tipo: 'fecha', t: 'Fecha en que prometió pagar', opc: true, min: D.hoy },
          { k: 'monto', tipo: 'dinero', t: 'Monto prometido', ph: Math.round(g.saldo).toLocaleString('en-US'), opc: true }] }; },
    valida: (v, D, ctx) => (clienteDe(D, decodeURIComponent(ctx.arg || '')) ? {} : { nota: 'Ese cliente ya no debe nada.' }),
    guarda: (v, D, ctx) => ['cobros', { cliente: clienteDe(D, decodeURIComponent(ctx.arg || '')).cliente, nota: v.nota.trim(), promesa: v.promesa, monto: Number(String(v.monto).replace(/[^\d.]/g, '')) || '' }] },
  // ---------------- Plan: the commitments of the 90-day plan (only the owner changes them), the review's numbers, events, promotions ----------------
  compromiso: { lugar: '#/plan/compromisos', dueno: true, marco: 'e_p_f_compromiso', muestra: { persona: 'Dirección', fecha: '2026-12-31', etapa: 'Diciembre', visible: 'Solo yo' },
    inicial: (D) => ({ persona: 'Dirección', fecha: '', titulo: '', medida: '', etapa: etapaPara(D.hoy, ''), visible: 'Solo yo' }),
    arma: (D) => ({ antes: 'Plan de 90 días', titulo: 'Nuevo compromiso', principal: 'Guardar', bajo: 40, campos: camposCompromiso(D, true) }),
    guarda: (v) => ['admin/plan', { persona: v.persona, fecha: v.fecha, titulo: v.titulo.trim(), medida: v.medida.trim(), etapa: v.etapa, visible: v.visible === 'Todo el equipo' ? 'si' : 'no' }],
    luego: () => '#/plan/compromisos' },
  compromiso_editar: { lugar: '#/plan/compromisos', dueno: true,
    inicial: (D, ctx) => { const c = compromisoCtx(D, ctx) || {}; return { persona: c.persona || 'Dirección', fecha: c.fecha || '', titulo: c.titulo || '', medida: c.medida || '', etapa: c.etapa || '' }; },
    arma: (D, ctx) => ({ antes: 'Compromiso', titulo: 'Editar compromiso', principal: 'Guardar', bajo: 40, campos: camposCompromiso(D, false, compromisoCtx(D, ctx)) }),
    valida: (v, D, ctx) => (compromisoCtx(D, ctx) ? null : { titulo: 'Ese compromiso ya no está en el plan.' }),
    guarda: (v, D, ctx) => ['admin/plan', { id: compromisoCtx(D, ctx).id, persona: v.persona, fecha: v.fecha, titulo: v.titulo.trim(), medida: v.medida.trim(), etapa: v.etapa }] },
  compromiso_fecha: { lugar: ['#/plan/compromisos', '#/plan/lunes'], dueno: true,
    inicial: (D, ctx) => ({ fecha: (compromisoCtx(D, ctx) || {}).fecha || '' }),
    arma: (D, ctx) => { const c = compromisoCtx(D, ctx) || {}; return { antes: 'Cambiar fecha', titulo: esc(corta(c.titulo || 'Compromiso', 80)), sub: c.persona ? `De ${esc(c.persona)}${c.fecha ? `. Era para el ${fechaLarga(c.fecha).toLowerCase()}.` : '.'}` : '', principal: 'Guardar', bajo: 300,
      campos: [{ k: 'fecha', tipo: 'fecha', t: 'Para cuándo', min: D.hoy, hoy: D.hoy }] }; },
    valida: (v, D, ctx) => (compromisoCtx(D, ctx) ? null : { fecha: 'Ese compromiso ya no está en el plan.' }),
    guarda: (v, D, ctx) => { const c = compromisoCtx(D, ctx); return ['admin/plan', { id: c.id, persona: c.persona, titulo: c.titulo, medida: c.medida || '', etapa: etapaPara(v.fecha, c.etapa), fecha: v.fecha }]; } },
  compromiso_hecho: { lugar: ['#/plan/compromisos', '#/plan/lunes'], marco: 'e_p_f_compromiso_hecho', muestraCtx: { arg: '3' }, muestra: {},
    inicial: () => ({ nota: '' }),
    arma: (D, ctx) => { const c = compromisoCtx(D, ctx) || {};
      return { antes: 'Marcar como hecho', titulo: esc(c.titulo || 'Compromiso'), sub: `${esc(c.persona || '')}${c.fecha ? ` · para el ${cuandoCorto(D.hoy, c.fecha)}` : ''}.${c.medida ? ` Se mide: ${esc(c.medida.replace(/\.$/, ''))}.` : ''}`, principal: 'Marcar hecho', bajo: 300,
        campos: [{ k: 'nota', tipo: 'area', t: 'Qué quedó hecho y dónde se ve', ph: 'Por ejemplo: acuerdo firmado; está en la carpeta de contratos' }] }; },
    valida: (v, D, ctx) => (compromisoCtx(D, ctx) ? null : { nota: 'Ese compromiso ya no está en el plan.' }),
    guarda: (v, D, ctx) => ['plan/hecho', { id: compromisoCtx(D, ctx).id, nota: v.nota.trim() }] },
  lunes_numero: { lugar: '#/plan/lunes', admin: true, marco: 'e_p_f_lunes_numero', muestraCtx: { clave: 'distribuidores' }, muestra: {},
    inicial: (D, ctx) => ({ valor: String((numeroDe(D, ctx.clave) || {}).valor || 0) }),
    arma: (D, ctx) => { const n = numeroDe(D, ctx.clave) || { titulo: 'Número', meta: 0 };
      return { antes: 'Actualizar', titulo: esc(n.titulo), sub: `Meta: ${n.meta}${n.fecha ? ` al ${+n.fecha.slice(8)} de ${MES[+n.fecha.slice(5, 7) - 1]}` : ''}.`, principal: 'Guardar', bajo: 380,
        campos: [{ k: 'valor', tipo: 'numero', t: 'Valor de hoy', unidad: `de ${n.meta}`, pista: 'Este número se captura a mano en la revisión, hasta que Spark lo pueda calcular.' }] }; },
    valida: (v, D, ctx) => (!numeroDe(D, ctx.clave) ? { valor: 'Ese número ya no se captura a mano.' } : /^\d+$/.test(String(v.valor).trim()) ? null : { valor: 'Pon un número entero.' }),
    guarda: (v, D, ctx) => ['admin/lunes', { clave: ctx.clave, valor: numero(v.valor) }] },
  evento_pedir: { lugar: '#/plan/eventos', marco: 'e_p_f_evento_pedir', muestraDe: 'rep',
    muestra: { nombre: 'Cata para el piso de Casa Olmo', tipo: 'Cata o cena maridaje', fecha: '2027-01-07', lugar: 'Querétaro', distribuidor: 'La bodega, directo', objetivo: 'Que el piso venda por copa el Chenin Blanc y el Rosado.',
      cuentas: '14 meseros y 2 capitanes. Lucía Ferrer, gerente.', costo: '0', botellas: '8', venta: '18,000' },
    inicial: () => ({ nombre: '', tipo: 'Cata o cena maridaje', fecha: '', lugar: '', distribuidor: '', objetivo: '', cuentas: '', costo: '', botellas: '', venta: '' }),
    arma: (D, ctx, v) => ({ antes: 'Nuevo', titulo: 'Pedir un evento', sub: 'Pídelo con 15 días de anticipación.', principal: 'Enviar solicitud', nota: 'Dirección contesta en 2 días.', bajo: 40,
      campos: [{ k: 'nombre', tipo: 'texto', t: 'Evento', ph: 'Por ejemplo: Aire Tinto, Val’Quirico' }, { k: 'tipo', tipo: 'select', t: 'Qué es', ops: TIPOS_EVENTO }, { k: 'fecha', tipo: 'fecha', t: 'Fecha', min: D.hoy },
        { k: 'lugar', tipo: 'texto', t: 'Ciudad', opc: true }, { k: 'distribuidor', tipo: 'texto', t: 'Quién surte ahí', ph: 'Distribuidor, o “nadie todavía”', opc: true },
        { k: 'objetivo', tipo: 'area', t: 'Para qué vamos', ph: 'Qué cuentas o distribuidores queremos abrir o cuidar' }, { k: 'cuentas', tipo: 'area', t: 'A quién vamos a ver, con nombre', ph: 'Compradores, sommeliers, distribuidores', opc: true },
        { k: 'costo', tipo: 'dinero', t: 'Costo: lugar, viaje, hotel', opc: true }, { k: 'botellas', tipo: 'numero', t: 'Botellas que pides', unidad: 'botellas' }, { k: 'venta', tipo: 'dinero', t: 'Venta que esperas en 60 días' },
        ...filtroEvento(D, v)] }),
    valida: (v) => (/^\d+$/.test(String(v.botellas).replace(/,/g, '').trim()) ? null : { botellas: 'Pon cuántas botellas, en número.' }),
    guarda: (v) => ['eventos', { nombre: v.nombre.trim(), tipo: v.tipo, fecha: v.fecha, lugar: v.lugar.trim(), distribuidor: v.distribuidor.trim(), objetivo: v.objetivo.trim(), cuentas_objetivo: v.cuentas.trim(),
      costo: numero(v.costo), botellas: numero(v.botellas), venta_esperada: numero(v.venta) }],
    luego: () => '#/plan/eventos' },
  evento_autorizar: { lugar: '#/plan/eventos', admin: true, marco: 'e_p_f_evento_autorizar', muestraCtx: { arg: '1' }, muestra: {},
    inicial: (D, ctx) => { const e = eventoDe(D, ctx.arg) || {}; return { botellas: String(e.botellas || 0), costo: miles(e.costo || 0), nota: '' }; },
    arma: (D, ctx) => { const e = eventoDe(D, ctx.arg) || { nombre: 'Evento', persona: '', fecha: D.hoy };
      return { antes: `${esc(e.persona)} · ${fechaLarga(e.fecha).toLowerCase()}`, titulo: `Autorizar ${elEvento(e.nombre)}`, sub: `Pide ${plural(e.botellas || 0, 'botella', 'botellas')} y ${peso(e.costo || 0)} de gasto. Venta esperada: ${peso(e.venta_esperada || 0)}.`,
        principal: 'Autorizar', nota: 'Las botellas salen como pedido en $0 en Zoho.', bajo: 150,
        campos: [{ k: 'botellas', tipo: 'numero', t: 'Botellas autorizadas', unidad: 'botellas' }, { k: 'costo', tipo: 'dinero', t: 'Gasto autorizado' }, { k: 'nota', tipo: 'area', t: 'Condiciones', ph: 'Por ejemplo: va con el distribuidor; cierre en 7 días', opc: true }] }; },
    valida: (v, D, ctx) => (!eventoDe(D, ctx.arg) ? { botellas: 'Ese evento ya no está en la lista.' } : null),
    guarda: (v, D, ctx) => ['admin/eventos', { id: Number(ctx.arg), decision: 'aprobado', botellas_aprobadas: numero(v.botellas), costo_aprobado: numero(v.costo), nota: v.nota.trim() }] },
  evento_no: { lugar: '#/plan/eventos', admin: true, marco: 'e_p_f_evento_no', muestraCtx: { arg: '2' }, muestra: {},
    inicial: () => ({ nota: '' }),
    arma: (D, ctx) => { const e = eventoDe(D, ctx.arg) || { nombre: 'Evento', persona: '', fecha: D.hoy };
      return { antes: `${esc(e.persona)} · ${fechaLarga(e.fecha).toLowerCase()}`, titulo: `No autorizar ${elEvento(e.nombre)}`, sub: `${plural(e.botellas || 0, 'botella', 'botellas')} y ${peso(e.costo || 0)}. Venta esperada: ${peso(e.venta_esperada || 0)}.`,
        principal: 'No autorizar', icono: null, nota: `${esc(e.persona)} lo ve en Eventos con tu motivo.`, bajo: 300, campos: [{ k: 'nota', tipo: 'area', t: 'Por qué no' }] }; },
    valida: (v, D, ctx) => (!eventoDe(D, ctx.arg) ? { nota: 'Ese evento ya no está en la lista.' } : null),
    guarda: (v, D, ctx) => ['admin/eventos', { id: Number(ctx.arg), decision: 'rechazado', nota: v.nota.trim() }] },
  evento_cerrar: { lugar: '#/plan/eventos', marco: 'e_p_f_evento_cerrar', muestraDe: 'rep', muestraCtx: { arg: '3' }, muestra: { contactos: '9', cuentas_nuevas: '1', botellas_usadas: '6', venta_real: '10,700' },
    inicial: (D, ctx) => { const e = eventoDe(D, ctx.arg) || {}, c = e.estado === 'cerrado';
      return { contactos: c ? String(e.contactos || 0) : '', cuentas_nuevas: c ? String(e.cuentas_nuevas || 0) : '', botellas_usadas: c ? String(e.botellas_usadas || 0) : String(e.botellas_aprobadas || ''), venta_real: c ? miles(e.venta_real || 0) : '', reporte: c ? e.reporte || '' : '' }; },
    arma: (D, ctx) => { const e = eventoDe(D, ctx.arg) || { nombre: 'Evento', fecha: D.hoy }, c = e.estado === 'cerrado';
      return { antes: c ? 'Actualizar resultado' : 'Cerrar evento', titulo: esc(e.nombre), sub: `Fue el ${+e.fecha.slice(8)} de ${MES[+e.fecha.slice(5, 7) - 1]}. ${plural(e.botellas_aprobadas || 0, 'botella autorizada', 'botellas autorizadas')}.`, principal: c ? 'Guardar' : 'Cerrar evento',
        nota: 'Registra también cada contacto en su cuenta. La venta se actualiza a los 60 días; sin cierre no se autoriza el siguiente evento.', bajo: 40,
        campos: [{ k: 'contactos', tipo: 'numero', t: 'Contactos nuevos con nombre' }, { k: 'cuentas_nuevas', tipo: 'numero', t: 'Cuentas que ya compraron' }, { k: 'botellas_usadas', tipo: 'numero', t: 'Botellas usadas', unidad: 'botellas' },
          { k: 'venta_real', tipo: 'dinero', t: 'Venta a la fecha' }, { k: 'reporte', tipo: 'area', t: 'Qué pasó y qué sigue', ph: 'Con quién hablaste, qué pidieron, siguiente paso y fecha', filas: 4 }] }; },
    valida: (v, D, ctx) => (!eventoDe(D, ctx.arg) ? { reporte: 'Ese evento ya no está en la lista.' } : null),
    guarda: (v, D, ctx) => ['eventos', { cerrar: Number(ctx.arg), contactos: numero(v.contactos), cuentas_nuevas: numero(v.cuentas_nuevas), botellas_usadas: numero(v.botellas_usadas), venta_real: numero(v.venta_real), reporte: v.reporte.trim() }] },
  meta: { lugar: '#/plan/estrategia', admin: true, marco: 'e_p_f_meta', muestra: { anio: '2027' },
    inicial: (D) => ({ titulo: '', nota: '', url: '', anio: String(+D.hoy.slice(0, 4) + (+D.hoy.slice(5, 7) >= 11 ? 1 : 0)), visible: 'Solo administradores' }),
    arma: () => ({ antes: 'Promociones y estrategia', titulo: 'Nueva meta', principal: 'Guardar', bajo: 120,
      campos: [{ k: 'titulo', tipo: 'texto', t: 'Meta', ph: 'Por ejemplo: 40 cuentas con copeo al cierre de 2027' }, { k: 'nota', tipo: 'area', t: 'Cómo se mide y para cuándo' },
        { k: 'url', tipo: 'texto', t: 'Liga al documento', ph: 'https://', opc: true, clase: 'url' }, { k: 'anio', tipo: 'numero', t: 'Año' }, { k: 'visible', tipo: 'seg', t: 'Quién lo ve', ops: ['Solo administradores', 'Todo el equipo'] }] }),
    valida: (v) => liga(v.url),
    guarda: (v, D) => ['admin/estrategia', { tipo: 'meta', titulo: v.titulo.trim(), nota: v.nota.trim(), url: v.url.trim(), anio: numero(v.anio) || +D.hoy.slice(0, 4), visible: v.visible === 'Todo el equipo' ? 'si' : 'no' }] },
  documento: { lugar: '#/plan/estrategia', admin: true,
    inicial: (D) => ({ titulo: '', url: '', nota: '', anio: D.hoy.slice(0, 4), visible: 'Solo administradores' }),
    arma: () => ({ antes: 'Promociones y estrategia', titulo: 'Nuevo documento', sub: 'Una liga a Drive o a un PDF: el plan, la presentación, una lista de precios.', principal: 'Guardar', bajo: 120,
      campos: [{ k: 'titulo', tipo: 'texto', t: 'Documento', ph: 'Por ejemplo: Plan comercial 2027' }, { k: 'url', tipo: 'texto', t: 'Liga', ph: 'https://', clase: 'url' }, { k: 'nota', tipo: 'area', t: 'Qué es', opc: true },
        { k: 'anio', tipo: 'numero', t: 'Año' }, { k: 'visible', tipo: 'seg', t: 'Quién lo ve', ops: ['Solo administradores', 'Todo el equipo'] }] }),
    valida: (v) => liga(v.url),
    guarda: (v, D) => ['admin/estrategia', { tipo: 'documento', titulo: v.titulo.trim(), url: v.url.trim(), nota: v.nota.trim(), anio: numero(v.anio) || +D.hoy.slice(0, 4), visible: v.visible === 'Todo el equipo' ? 'si' : 'no' }] },
  promo: { lugar: '#/plan/estrategia', admin: true, marco: 'e_p_f_promo', muestra: {},
    inicial: (D) => ({ nombre: '', resumen: '', detalle: '', archivo: '', aplica: '', inicio: '', fin: '', autorizo: 'Eric', autorizada: D.hoy, visible: 'Todo el equipo' }),
    arma: (D) => ({ antes: 'Promociones y estrategia', titulo: 'Nueva promoción', principal: 'Guardar', bajo: 40,
      campos: [{ k: 'nombre', tipo: 'texto', t: 'Promoción', ph: 'Por ejemplo: 6 + 1 en Mosaico Blanco' }, { k: 'resumen', tipo: 'texto', t: 'La oferta en una línea', ph: '1 botella sin costo por cada 6 de la misma etiqueta' },
        { k: 'detalle', tipo: 'area', t: 'Condiciones completas', ph: 'Etiquetas, vigencia, cómo se valida', opc: true }, { k: 'archivo', tipo: 'archivo', t: 'Documento original', opc: true, pista: 'PDF, hasta 1.5 MB.' },
        { k: 'aplica', tipo: 'texto', t: 'A quién aplica', ph: 'Restaurantes de San Miguel, distribuidores, todos', opc: true }, { k: 'inicio', tipo: 'fecha', t: 'Empieza', opc: true }, { k: 'fin', tipo: 'fecha', t: 'Termina', opc: true },
        { k: 'autorizo', tipo: 'texto', t: 'Quién la autorizó' }, { k: 'autorizada', tipo: 'fecha', t: 'Fecha de autorización', hoy: D.hoy }, { k: 'visible', tipo: 'seg', t: 'Quién la ve', ops: ['Todo el equipo', 'Solo administradores'] }] }),
    valida: (v) => (v.inicio && v.fin && v.fin < v.inicio ? { fin: 'Termina antes de empezar.' } : null),
    guarda: (v) => ['admin/promociones', { nombre: v.nombre.trim(), resumen: v.resumen.trim(), detalle: v.detalle.trim(), aplica: v.aplica.trim(), inicio: v.inicio, fin: v.fin, autorizo: v.autorizo.trim(), autorizada: v.autorizada,
      visible: v.visible === 'Solo administradores' ? 'no' : 'si', ...(v.archivo_b ? { archivo: v.archivo_b } : {}) }] },
  promo_doc: { lugar: '#/plan/estrategia', admin: true, marco: 'e_p_f_promo_doc', muestraCtx: { arg: 'p1' }, muestra: {},
    inicial: () => ({ archivo: '' }),
    arma: (D, ctx) => { const p = promoCtx(D, ctx) || { nombre: 'Promoción' };
      return { antes: esc(p.nombre), titulo: p.archivo_id ? 'Cambiar el documento original' : 'Adjuntar el documento original', principal: 'Guardar', bajo: 420, campos: [{ k: 'archivo', tipo: 'archivo', t: 'Documento', pista: 'PDF, PNG o JPG, hasta 1.5 MB.' }] }; },
    valida: (v, D, ctx) => (!promoCtx(D, ctx) ? { archivo: 'Esa promoción ya no está.' } : v.archivo_b ? null : { archivo: 'Elige el documento.' }),
    guarda: (v, D, ctx) => ['admin/promociones', { archivo_para: promoCtx(D, ctx).id, archivo: v.archivo_b }] },
  // ---------------- Recursos: a material is a link (Drive, a PDF, a folder of photos) ----------------
  material: { lugar: '#/recursos/materiales', admin: true, marco: 'e_p_f_material', muestra: {},
    inicial: () => ({ titulo: '', url: '', categoria: 'Listas de precios', nota: '' }),
    arma: () => ({ antes: 'Recursos', titulo: 'Agregar material', sub: 'Por ahora son ligas: Drive, un PDF o una carpeta de fotos.', principal: 'Agregar', bajo: 180,
      campos: [{ k: 'titulo', tipo: 'texto', t: 'Título', ph: 'Por ejemplo: Lista de precios restaurantes 2027' }, { k: 'url', tipo: 'texto', t: 'Liga', ph: 'https://', clase: 'url' },
        { k: 'categoria', tipo: 'select', t: 'Categoría', ops: CATEGORIAS }, { k: 'nota', tipo: 'texto', t: 'Nota corta', opc: true }] }),
    valida: (v) => (/^https:\/\//.test(v.url.trim()) ? null : { url: 'La liga debe empezar con https://' }),
    guarda: (v) => ['admin/materiales', { titulo: v.titulo.trim(), url: v.url.trim(), categoria: v.categoria, nota: v.nota.trim() }] },
  // ---------------- Ajustes: a login for someone (on the phone; the computer gives it in the page) ----------------
  acceso: { lugar: '#/ajustes', admin: true,
    inicial: () => ({ correo: '', persona: GENTE[0] }),
    arma: () => ({ antes: 'Quién ve qué', titulo: 'Dar acceso', sub: 'El correo con el que entra al Hub y de quién es.', principal: 'Dar acceso', bajo: 300,
      campos: [{ k: 'correo', tipo: 'texto', t: 'Correo', ph: 'nombre@dosbuhos.com', clase: 'email' }, { k: 'persona', tipo: 'seg', t: 'Quién es', ops: [...GENTE, 'Administrador'] }] }),
    valida: (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.correo.trim()) ? null : { correo: 'Escribe un correo válido.' }),
    guarda: (v) => ['admin/people', cuerpoAcceso(v.correo, v.persona)] },
  // ---------------- Buzón ----------------
  pregunta: { lugar: '#/buzon', admin: true, marco: 'e_p_f_pregunta', muestra: { para: 'Carlos', texto: '', cuando: 'Viernes 18' },
    inicial: (D, ctx) => ({ para: GENTE.includes(ctx.persona) ? ctx.persona : GENTE[0], texto: ctx.texto || '', cuando: cuandos(D.hoy)[1][0], cuando_f: '' }),
    arma: (D, ctx, v) => ({ antes: 'Buzón', titulo: 'Nueva pregunta', principal: 'Preguntar', nota: 'Le llega a su Buzón. Sin respuesta, aparece en la revisión del lunes.', bajo: 200,
      campos: [{ k: 'para', tipo: 'seg', t: 'Para quién', ops: GENTE }, { k: 'texto', tipo: 'area', t: 'Pregunta', ph: 'Lo que necesitas saber' }, ...camposFecha(D.hoy, v, 'cuando', 'Para cuándo')] }),
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D) => ['admin/preguntas', { para: v.para, texto: v.texto.trim(), fecha: fechaDe(D.hoy, v.cuando, v.cuando_f) }] },
  cambiar: { lugar: '#/buzon', admin: true,
    inicial: (D, ctx) => { const q = preguntaDe(D, ctx) || {}; return { texto: q.texto || '', cuando: q.fecha ? pickDe(D.hoy, q.fecha) : '', cuando_f: q.fecha || '' }; },
    arma: (D, ctx, v) => { const q = preguntaDe(D, ctx) || {}; return { antes: `Pregunta para ${q.para || ''}`, titulo: 'Cambiar la pregunta', sub: `La hizo ${pidio(q.creada_por)}. Al cambiarla, le aparece como nueva.`, principal: 'Guardar', bajo: 200,
      campos: [{ k: 'texto', tipo: 'area', t: 'Pregunta', ph: 'Lo que necesitas saber' }, ...camposFecha(D.hoy, v, 'cuando', 'Para cuándo', { opc: true })] }; },
    valida: (v, D) => falta(D, v, 'cuando'), guarda: (v, D, ctx) => ['admin/preguntas', { id: Number(String(ctx.arg).slice(1)), texto: v.texto.trim(), fecha: v.cuando ? fechaDe(D.hoy, v.cuando, v.cuando_f) : '' }] },
};
