// Ventas: KPIs and Efectividad on real data, in the shape the kit's screens take (kit/fx.js). The boards are today's
// (public/app.js: kpis): a sales executive's (num.js: tablero), the commercial director's and the brand ambassador's.
// What Spark cannot measure yet says "Sin dato" and adds no points. Pure; what a person typed is escaped here.
import { esc, plural, MES, DIA, utc, buzon, quien } from './vivo.js';
import { GENTE, CASA, neto, peso, sumar, pc, ventas, tablero, semanal, porConciliar } from './num.js';
import { nombreDe } from './inicio.js';
import { pestanas } from './ventas.js';
import { SEMANA_PCT, SEMANA_TOPE, mesSemanal, SEMANAL_MES, cierreDe, REGLA_DESDE, AJUSTE_DESDE } from '../regla.js';
import { rutaCliente } from './cuentas.js';

const may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s), dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, cap = (x) => Math.max(0, Math.min(1, x));
const VENDEN = GENTE.filter((p) => p !== 'Daniel');
const semana = (w) => { const f = new Date(utc(w).getTime() + 6 * 864e5).toISOString().slice(0, 10); return w.slice(5, 7) === f.slice(5, 7) ? `${+w.slice(8)} al ${+f.slice(8)} ${MES[+f.slice(5, 7) - 1].slice(0, 3)}` : `${dm(w)} al ${dm(f)}`; };
const BLOQUES = [['Resultados', 60, ['Ventas contra presupuesto', 'Cuentas nuevas calificadas', 'Copeos activos']], ['Actividad en el CRM', 25, ['Contactos del mes', 'Capacitaciones del mes', 'Seguimientos al día', 'Tareas a tiempo']], ['Calidad', 15, ['Calidad de los contactos']]];
const r0 = (x) => (x == null ? null : Math.round(x));

// The boards a person has: [key, name in the chooser, name in full, role, rows [indicator, weight, result, points or null]].
function tableros(D) {
  const yo = D.yo, F = ((D.cobranza || {}).facturas || []).filter((f) => !porConciliar(f)), saldo = (L) => sumar(L, (f) => f.saldo);
  const ejecutivo = (p) => { const T = tablero(D, p), conf = (D.cuentas || []).filter((c) => c.copeo === 'si' && (D.directorio || []).some((d) => d.clave === c.clave && d.vendedor === p)).length;
    return { k: `${p}|e`, corto: p === 'Carlos' ? 'Carlos · ejecutivo' : p, largo: `${p} · Ejecutivo comercial`, titulo: `Tablero de ${p}`, persona: p, rol: 'Ejecutivo comercial',
      filas: T.filas.map((f) => (f[0] === 'Copeos activos' ? [f[0], f[1], conf ? `${plural(conf, 'confirmado', 'confirmados')} en su ficha. Falta fijar la meta para que sume.` : 'Ninguno confirmado en la ficha de sus cuentas.', null] : f)) }; };
  const director = (p) => { const V = ventas(D, VENDEN), r = V.aFecha ? V.anio / V.aFecha : 0, t = saldo(F), ct = t ? Math.round(saldo(F.filter((f) => (f.dias || 0) <= 30)) / t * 100) : 100;
    const DP = (D.prospectos || []).filter((x) => x.de_carlos), dist = DP.filter((x) => x.avance === 'Catalogado').length;
    return { k: `${p}|d`, corto: `${p} · dirección`, largo: `${p} · Dirección comercial`, titulo: `Tablero de ${p}, Dirección comercial`, persona: p, rol: 'Dirección comercial', sub: 'Su segundo tablero, por el equipo.',
      filas: [['Venta del equipo contra presupuesto', 35, `${peso(V.anio)} de ${peso(V.aFecha)} a la fecha (${Math.round(r * 100)}%)`, 35 * cap(r)],
        ['Distribuidores activados y recomprando', 25, `${dist} de ${DP.length} prospectados ya catalogados. Solo cuenta con 2 pedidos o más y 5 cuentas activas: ninguno llega todavía.`, 0],
        ['Cuentas clave ganadas', 20, 'Spark no las registra todavía', null], ['Cartera del equipo al corriente', 10, `${ct}% al corriente (meta 90%)`, 10 * cap(ct / 90)],
        ['Productividad por ejecutivo', 5, `${Math.round(r * 100)}% del presupuesto por persona`, 5 * cap(r)], ['Apoyo en construcción de marca', 5, 'Spark no lo registra todavía', null]] }; };
  const embajador = (p) => ({ k: `${p}|a`, corto: p, largo: `${p} · Embajador de marca`, titulo: `Tablero de ${p}`, persona: p, rol: 'Embajador de marca', sub: 'Se mide por lo que su distribuidor coloca y resurte.',
    filas: [['Mantener catalogación y recompra', 50, 'Falta el reporte de venta por cuenta del distribuidor', null], ['Catalogaciones nuevas con pedido', 20, 'Sin dato', null], ['Colocaciones a copeo', 15, 'Sin dato', null], ['Mezcla premium', 5, 'Sin dato', null],
      ['Tasa de resurtido', 5, 'Sin dato', null], ['Apoyo en construcción de marca', 5, 'Sin dato', null]] });
  const de = (p) => (p === 'Daniel' ? [embajador(p)] : p === 'Carlos' ? [ejecutivo(p), director(p)] : [ejecutivo(p)]);
  const T = (yo.admin ? GENTE : [yo.persona]).filter((p) => GENTE.includes(p)).flatMap(de);
  for (const t of T) { const med = t.filas.filter((f) => f[3] != null); t.puntos = Math.round(sumar(med, (f) => f[3])); t.mide = sumar(med, (f) => f[1]); }
  return T;
}
// What has to hold to collect the variable pay, for one person: [what, how it stands, tag, tone].
function filtros(D, p, tu) {
  const S = semanal(D, p), x = S.mes, a = S.actual, u = S.ultima, le = tu ? 'te' : 'le', F = [];
  const faltan = a.razones.filter((t) => !/después del lunes/.test(t));
  F.push(['Semanas con el CRM al día', `${x.juzgadas ? `${x.juzgadas - x.malas} de ${x.juzgadas} este mes.` : 'Todavía no termina ninguna semana del mes.'}${faltan.length ? ` Esta semana ${le} falta: ${faltan.join('; ').toLowerCase()}. Si el lunes sigue así, ${SEMANA_PCT}% menos.` : ''}${x.malas ? ` Por ahora, ${x.ajuste}% menos de comisión.` : ''}`,
    x.malas ? 'No cumple' : faltan.length ? 'En riesgo' : 'Cumple', x.malas ? 'r' : faltan.length ? 'a' : 'g']);
  F.push(['CRM al día la semana pasada', u ? `Semana del ${semana(u.semana)}: ${u.al_dia ? 'al día' : (u.razones || []).join('; ').toLowerCase()}.` : 'Todavía no hay una semana terminada con la regla.', !u ? 'Sin dato' : u.al_dia ? 'Cumple' : 'No cumple', !u ? 'n' : u.al_dia ? 'g' : 'r']);
  if (p !== 'Daniel') { const venc = ((D.cobranza || {}).facturas || []).filter((f) => f.vendedor === p && (f.dias || 0) > 30 && !porConciliar(f));
    F.push(['Cartera al corriente', venc.length ? `${peso(sumar(venc, (f) => f.saldo))} con más de 30 días de vencido en ${plural(new Set(venc.map((f) => f.cliente)).size, 'cliente', 'clientes')}.` : 'Nada con más de 30 días de vencido.', venc.length ? 'No cumple' : 'Cumple', venc.length ? 'r' : 'g']); }
  return F;
}
const variable = (F) => (F.some((f) => f[2] === 'No cumple') ? 'no cumple' : F.some((f) => f[2] === 'En riesgo') ? 'en riesgo' : 'cumple');
const SERVICIO = [['Catas', 'Cata / prueba de vino'], ['Capacitaciones', 'Capacitación'], ['Visitas a la bodega', 'Visita del cliente a la bodega'], ['Detalles o Magnums', 'Detalle o Magnum']];
const servicio = (D, p) => { const ym = D.hoy.slice(0, 7), L = (D.contactos || []).filter((c) => c.persona === p && c.fecha.slice(0, 7) === ym); return SERVICIO.map(([t, a]) => [t, String(L.filter((c) => c.actividad === a).length)]); };
const calidad = (D, p) => (D.calidad || []).filter((q) => q.persona === p).sort((a, b) => (a.semana < b.semana ? 1 : -1)).slice(0, 4).map((q) => [`${semana(q.semana)}${(q.razones || []).length ? ` · ${esc(q.razones.join('; '))}` : ''}${q.ajuste != null ? ' · corregida' : ''}`, String(q.ajuste != null ? q.ajuste : q.puntos)]);
// The month's adjustment for the CRM, as it would close today: each person's weeks up to date.
// The month that ended (today's app: cierreCard). Until it is closed, how it would close and, for whoever applies it, the
// button; once closed, its frozen figures and, for the owner, "Reabrir este cierre" (second tap). Months before
// AJUSTE_DESDE are dry runs: they discount nothing and can be run again.
// Whose lines a card shows: the team for an administrator, his own for a rep (his model holds only his contacts).
const deQuien = (D) => (D.yo.admin ? GENTE : GENTE.filter((p) => p === D.yo.persona));
export const mesAntes = (hoy) => { const y = +hoy.slice(0, 4), m = +hoy.slice(5, 7); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
export function cierreAntes(D, est = {}) {
  const ant = mesAntes(D.hoy), yo = D.yo, quienAplica = (D.reglas || {}).aplica_ajuste || 'Carlos', puede = !!yo.dueno || yo.persona === quienAplica;
  if (ant < REGLA_DESDE.slice(0, 7)) return null;
  const C = (D.cierres || []).filter((c) => c.mes === ant), ens = ant < AJUSTE_DESDE, sem = ant >= SEMANAL_MES, nom = MES[+ant.slice(5, 7) - 1];
  const linea = (p, c) => (sem ? [`${p} · ${c.contactos ? `${c.contactos - c.tarde} de ${plural(c.contactos, 'semana', 'semanas')} al día` : 'ninguna semana'}`, c.ajuste ? `${c.ajuste}% menos` : 'Sin ajuste']
    : [`${p} · ${c.pct == null ? 'sin registros' : `${c.contactos - c.tarde} de ${c.contactos} a tiempo`}`, c.pct == null ? '30% menos' : c.ajuste ? `${c.ajuste}% menos` : 'Sin ajuste']);
  const vivo = (p) => { if (sem) { const x = mesSemanal(D.contactos || [], D.seguimiento || [], D.semanas_regla || [], p, ant, D.hoy); return { contactos: x.juzgadas, tarde: x.malas, ajuste: x.ajuste }; }
    const c = cierreDe(D.contactos || [], p, ant, REGLA_DESDE); return { contactos: c.n, tarde: c.tarde, pct: c.pc, ajuste: c.ajuste }; };
  const err = est.error ? `<b style="color: #a3301e;">${esc(est.error)}</b> ` : '';
  const quienFue = (c) => `${esc(c.aplico || quienAplica)} el ${+c.aplicado.slice(8, 10)} de ${MES[+c.aplicado.slice(5, 7) - 1]}`;
  if (C.length && !C[0].ensayo) return { nota: `${err}Ajuste de ${nom}: lo aplicó ${quienFue(C[0])}. Contabilidad paga las comisiones del mes con este ajuste.`, filas: C.map((c) => linea(c.persona, c)),
    botones: yo.dueno ? [est.reabrir ? 'Toca otra vez para reabrir' : 'Reabrir este cierre'] : [], pri: false, arriba: false, mes: ant };
  if (C.length) return { nota: `${err}Ensayo de ${nom}: no descuenta nada. Lo corrió ${quienFue(C[0])}.`, filas: C.map((c) => linea(c.persona, c)),
    botones: puede ? [`Volver a correr el ensayo de ${nom}`] : [], pri: false, arriba: false, mes: ant };
  return { nota: `${err}${may(nom)} terminó: falta ${ens ? 'correr el ensayo, que no descuenta nada' : 'aplicar el ajuste'}${puede ? '' : `. Lo ${ens ? 'corre' : 'aplica'} ${quienAplica}`}. Así cerraría:`,
    filas: deQuien(D).map((p) => linea(p, vivo(p))), botones: puede ? [ens ? `Correr el ensayo de ${nom}` : `Aplicar el ajuste de ${nom}`] : [], pri: true, arriba: true, mes: ant };
}

function cierre(D, est) {
  const ym = D.hoy.slice(0, 7), quienAplica = (D.reglas || {}).aplica_ajuste || 'Carlos';
  const filas = deQuien(D).map((p) => { const x = mesSemanal(D.contactos || [], D.seguimiento || [], D.semanas_regla || [], p, ym, D.hoy); return [`${p} · ${x.juzgadas ? `${x.juzgadas - x.malas} de ${plural(x.juzgadas, 'semana', 'semanas')} al día` : 'ninguna semana terminada'}`, x.ajuste ? `${x.ajuste}% menos` : 'Sin ajuste']; });
  return { titulo: 'Cierre del mes: ajuste por CRM al día', nota: `Cada semana que no está al día cuesta ${SEMANA_PCT}% de la comisión del mes, hasta ${SEMANA_TOPE}%. Al cerrar el mes, ${quienAplica} corre el ajuste y cada quien ve el suyo. Así va ${MES[+ym.slice(5, 7) - 1]}:`, filas, botones: [], principal: false, mas: cierreAntes(D, est) };
}

// ---------------- KPIs, computer (kit: fx.kpis_comp). est: { tablero: a board's key } ----------------
export function kpisComp(D, est = {}) {
  const yo = D.yo, T = tableros(D), el = T.find((t) => t.k === est.tablero) || T[0], hoy = D.hoy, mes = MES[+hoy.slice(5, 7) - 1];
  if (!el) return { vacio: true, titulo: 'KPIs', buzon: buzon(D), quien: quien(yo).etiqueta, mes: `${may(mes)} ${hoy.slice(0, 4)}`, pestanas: pestanas(D, false), antes: false, despues: false, banda: [], tableros: [], tablero: '',
    principal: { titulo: 'Sin tablero', nota: 'Las cuentas de la casa no llevan tablero.', bloques: [], total: ['', '—'] }, otros: [], variable: null, cierre: null, calidad: null, viajes: null };
  const tu = !yo.admin, F = el.rol === 'Dirección comercial' ? [] : filtros(D, el.persona, tu);
  const fila = (f) => [f[0], f[1], esc(f[2]), r0(f[3])];
  // the executive's board goes by blocks; the others are one block
  const porBloque = el.rol === 'Ejecutivo comercial' ? BLOQUES.map(([n, w, L]) => { const X = el.filas.filter((f) => L.includes(f[0])); return [`${n} · ${w}`, Math.round(sumar(X.filter((f) => f[3] != null), (f) => f[3])), X.map(fila)]; })
    : [[`${el.rol} · 100`, el.puntos, el.filas.map(fila)]];
  const Q = calidad(D, el.persona);
  return { titulo: 'KPIs', buzon: buzon(D), quien: quien(yo).etiqueta, mes: `${may(mes)} ${hoy.slice(0, 4)}`, pestanas: pestanas(D, false), antes: false, despues: false,
    banda: T.map((t) => (t.mide ? { l: esc(t.largo), v: `${t.puntos} <span style="font-size: 17px; color: #c9c4b7;">de 100</span>`, t: `${t.mide < 100 ? `Spark mide ${t.mide}% del tablero. ` : ''}${t.rol === 'Dirección comercial' ? '' : `Variable: ${variable(filtros(D, t.persona, tu))}.`}`.trim(), pct: t.puntos, pace: null, tono: null }
      : { l: esc(t.largo), v: 'Sin dato', t: `Falta el reporte de venta por cuenta de su distribuidor. Variable: ${variable(filtros(D, t.persona, tu))}.`, pct: null, pace: null, tono: null })),
    tableros: T.length > 1 ? T.map((t) => [esc(t.corto), t.mide ? t.puntos : '', 'n']) : [], tablero: esc(el.corto), claves: T.map((t) => t.k),
    principal: { titulo: esc(el.titulo), nota: `${el.rol}${el.mide < 100 ? ` · lo que Spark no mide cuenta cero hasta que haya dato` : ''}`, bloques: porBloque,
      total: [`Estimado al ${+hoy.slice(8)} de ${mes}. Ventas del año a la fecha, antes de impuestos. No sustituye el cálculo de comisiones.`, el.mide ? String(el.puntos) : '—'] },
    otros: T.filter((t) => t !== el).map((t) => ({ titulo: esc(t.largo), sub: t.sub || 'Resultados 60, actividad 25, calidad 15.', total: t.mide ? t.puntos : '—', filas: t.filas.map((f) => [f[0], f[1], r0(f[3])]) })),
    variable: F.length ? ['Filtros para cobrar el variable', F.filter((f) => f[2] !== 'Cumple').length, F] : null,
    cierre: hoy.slice(0, 7) >= SEMANAL_MES ? cierre(D, est) : null,
    calidad: Q.length ? { titulo: 'Calidad de los contactos, semana por semana', nota: yo.dueno && est.calificando ? 'Calificando otra vez la última semana…' : '', filas: Q, botones: yo.dueno ? ['Corregir la calificación', 'Calificar otra vez'] : [], principal: false } : null,
    cal_persona: el.persona, mes_antes: mesAntes(hoy),
    viajes: { titulo: 'Viajes de venta y servicio', nota: `Meta: entre 6 y 12 viajes de venta al año. Spark todavía no cuenta los viajes; esto es el servicio que ${tu ? 'registraste' : 'registró'} en ${mes}.`, filas: servicio(D, el.persona), botones: [], principal: false } };
}

// ---------------- KPIs, phone (kit: fx.kpis_tel). est: the same ----------------
export function kpisTel(D, est = {}) {
  const yo = D.yo, T = tableros(D), el = T.find((t) => t.k === est.tablero) || T[0], hoy = D.hoy, mes = MES[+hoy.slice(5, 7) - 1], tu = !yo.admin;
  const base = { titulo: 'KPIs', buzon: buzon(D), mes: `${may(mes)} ${hoy.slice(0, 4)}`, pestanas: pestanas(D, true), antes: false, despues: false, personas: T.length > 1 ? T.map((t) => esc(t.corto)) : [], persona: el ? esc(el.corto) : '', claves: T.map((t) => t.k) };
  if (!el) return { ...base, puntos: ['—', 'Sin tablero.', 'Las cuentas de la casa no llevan tablero.'], banda: [], variable: null, bloques: [], pie: '', viajes: null, efectividad: null };
  const F = el.rol === 'Dirección comercial' ? [] : filtros(D, el.persona, tu), ej = el.rol === 'Ejecutivo comercial';
  const bloques = ej ? BLOQUES.map(([n, w, L]) => [`${n} · ${w}`, el.filas.filter((f) => L.includes(f[0])).map((f) => [f[0], f[1], esc(f[2]), r0(f[3])])]) : [[`${el.rol} · 100`, el.filas.map((f) => [f[0], f[1], esc(f[2]), r0(f[3])])]];
  const E = (D.efectividad || []).find((e) => e.persona === el.persona);
  return { ...base, puntos: el.mide ? [String(el.puntos), `de 100, estimado al ${+hoy.slice(8)} ${mes.slice(0, 3)}.`, `${el.rol}.${el.mide < 100 ? ` Spark mide ${el.mide}%.` : ''}`] : ['—', 'Sin dato todavía.', `${el.rol}. Falta el reporte de su distribuidor.`],
    banda: ej ? BLOQUES.map(([n, w, L]) => { const X = el.filas.filter((f) => L.includes(f[0]) && f[3] != null), p = Math.round(sumar(X, (f) => f[3])); return [n === 'Calidad' ? 'Calidad de los contactos' : n, `${p} de ${w}`, pc(p, w) || 0]; }) : [],
    variable: F.length ? ['Filtros para cobrar el variable', F] : null, bloques,
    pie: 'Ventas del año a la fecha, antes de impuestos. No sustituye el cálculo de comisiones.',
    viajes: [`Meta: entre 6 y 12 viajes de venta al año. Esto es el servicio que ${tu ? 'registraste' : 'registró'} en ${mes}.`, servicio(D, el.persona)],
    efectividad: E ? [`Efectividad ${hoy.slice(0, 4)}`, [tu ? 'Tu efectividad en el año' : `Efectividad de ${el.persona}`, `${E.calificacion} de 100`, el.persona === 'Daniel' ? 'Lo que mueve sin llevar venta directa: sus distribuidores, las cuentas que cataloga y el trabajo de marca.' : `Cuánto de ${tu ? 'tu' : 'su'} trabajo se vuelve venta: crecimiento, clientes nuevos y contactos que compran.`, E.calificacion],
      `#/ventas/efectividad${yo.admin ? `/${encodeURIComponent(el.persona)}` : ''}`] : null };
}

// ---------------- Efectividad ----------------
// What the worker says of each person's year (D.efectividad: src/calc.js), as the screens say it. Amounts are invoiced, with taxes, as on today's page.
function tarjetaE(D, e, tu) {
  const p = e.persona, su = tu ? 'tu' : 'su', medidas = e.partes.map((x) => [x.nombre.replace(' vs. año pasado', ` contra ${+D.hoy.slice(0, 4) - 1}`), esc(String(x.valor).replace(/^(\S+%) \((.+)\)$/, '$1: $2')), x.pts, x.de]);
  const tono = e.calificacion >= 70 ? 'g' : e.calificacion >= 35 ? 'a' : 'r', S = [];
  if (e.total != null) {
    S.push(['Sin cuentas heredadas', `${e.heredadas_pct}% de ${su} venta (${peso(e.heredadas)}) viene de cuentas heredadas. El resto: ${peso(e.sin_heredadas)} contra ${peso(e.sin_heredadas_pasado)} el año pasado${e.crecimiento_pct == null ? '' : ` (${e.crecimiento_pct > 0 ? '+' : ''}${e.crecimiento_pct}%)`}.`, []]);
    const N = [...e.nuevos.map((c) => [esc(c.cliente), `${peso(c.monto)} este año`, 'Nuevo', 'g']), ...e.perdidos.map((c) => [esc(c.cliente), `${peso(c.monto)} el año pasado y nada este año`, 'Perdido', 'r'])];
    S.push([`Clientes nuevos (${e.nuevos.length}) y perdidos (${e.perdidos.length})`, N.length ? '' : 'Sin cambios en el año.', N.slice(0, 6)]);
    const R = e.prospeccion.map((x) => [esc(x.cuenta), `Primera prospección ${dm(x.primera)}${x.vendido ? ` · ${peso(x.vendido)} después` : ''}`, x.compro ? 'Compró' : 'Sin compra', x.compro ? 'g' : 'n']);
    S.push(['Prospección', R.length ? '' : 'Sin prospección registrada.', R.slice(0, 6)]);
  } else {
    S.push(['Cómo se mide', 'No lleva venta directa. Cuenta lo que compran sus distribuidores, las cuentas que cataloga y el trabajo de marca que registra.', []]);
    const C = (D.seguimiento || []).filter((s) => s.persona === p && ['Catalogado', 'Compra regular'].includes(s.etapa)).slice(0, 6).map((s) => [esc(s.cuenta), s.ultimo_contacto ? `Último contacto ${dm(s.ultimo_contacto)}` : 'Sin contacto registrado', s.etapa === 'Compra regular' ? 'Comprando' : 'Catalogada', s.etapa === 'Compra regular' ? 'g' : 'n']);
    S.push(['Cuentas catalogadas', C.length ? '' : 'Ninguna cuenta catalogada todavía.', C]);
  }
  return { nombre: p, rol: p === 'Daniel' ? 'Embajador de marca' : 'Ejecutivo comercial', puntos: e.calificacion, tono, medidas, secciones: S, resto: '', e };
}
const fraseE = (e, tu) => (e.total == null ? 'Lo que mueve sin llevar venta directa.' : e.crecimiento_pct == null ? 'Sin venta el año pasado fuera de sus cuentas heredadas.' : `${tu ? (e.crecimiento_pct >= 0 ? 'Creces' : 'Bajas') : e.crecimiento_pct >= 0 ? 'Crece' : 'Baja'} ${Math.abs(e.crecimiento_pct)}% sin ${tu ? 'tus' : 'sus'} cuentas heredadas.`);

// ---------------- Efectividad, computer (kit: fx.efect_comp). est: { persona } ----------------
export function efectComp(D, est = {}) {
  const yo = D.yo, tu = !yo.admin, E = (D.efectividad || []).filter((e) => (yo.admin ? !est.persona || e.persona === est.persona : e.persona === yo.persona));
  const T = E.map((e) => tarjetaE(D, e, tu));
  return { titulo: 'Efectividad', buzon: buzon(D), quien: quien(yo).etiqueta, anio: `Efectividad ${D.hoy.slice(0, 4)}`, pestanas: pestanas(D, false),
    banda: (D.efectividad || []).filter((e) => yo.admin || e.persona === yo.persona).map((e) => ({ l: esc(e.persona), v: `${e.calificacion} <span style="font-size: 17px; color: #c9c4b7;">de 100</span>`, t: fraseE(e, tu), pct: e.calificacion, pace: null, tono: null })),
    personas: yo.admin ? ['Equipo', ...GENTE] : [], persona: yo.admin ? est.persona || 'Equipo' : '', pista: yo.admin ? 'Dirección ve las tres. Cada vendedor ve solo la suya. Lo facturado va con impuestos, como en Cuentas.' : 'Cuánto de tu trabajo se vuelve venta. Lo facturado va con impuestos, como en Cuentas.',
    tarjetas: T.map(({ e, ...t }) => t) };
}

// ---------------- Efectividad, phone (kit: fx.efect_tel). est: { persona }; quienEs: who the route names (Dirección) ----------------
export function efectTel(D, est = {}, quienEs = '') {
  const yo = D.yo, tu = !yo.admin, p = yo.admin ? est.persona || quienEs || GENTE[0] : yo.persona, e = (D.efectividad || []).find((x) => x.persona === p), hoy = D.hoy;
  const base = { titulo: 'Efectividad', buzon: buzon(D), atras: 'KPIs', anio: `Efectividad ${hoy.slice(0, 4)}`, personas: yo.admin ? GENTE : [], persona: yo.admin ? p : '' };
  if (!e) return { ...base, puntos: ['—', 'Sin datos todavía.', ''], frase: 'Spark calcula la efectividad con los contactos y los pedidos del año.', medidas: [], secciones: [] };
  const t = tarjetaE(D, e, tu);
  return { ...base, puntos: [String(e.calificacion), `de 100, al ${+hoy.slice(8)} de ${MES[+hoy.slice(5, 7) - 1]}.`, `${t.rol}.`], frase: `${e.total == null ? '' : `Cuánto de ${tu ? 'tu' : 'su'} trabajo se vuelve venta. `}${fraseE(e, tu)}`, medidas: t.medidas,
    secciones: t.secciones.map(([h, parrafo, L]) => [h.replace(/ \(\d+\)/g, ''), /^Clientes nuevos/.test(h) ? `${plural(e.nuevos.length, 'nuevo', 'nuevos')} · ${plural(e.perdidos.length, 'perdido', 'perdidos')}` : h === 'Prospección' && e.prospeccion.length ? `${e.prospeccion.filter((x) => x.compro).length} de ${e.prospeccion.length} ya compraron` : '', parrafo, L, '']) };
}
