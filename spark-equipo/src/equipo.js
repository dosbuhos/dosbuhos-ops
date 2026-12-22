// The reps' daily email (Eric, 17 Dec 2026): the general picture Dirección gets, plus what is overdue, today's priorities and a
// strategic reading for that person, so nobody can say they get no direction. Also the team's temperature, which goes in the
// owner's summary too. Built from the same data as the app (worker.js `datos`) and the app's own functions, so the email and
// the screens never disagree. Sent at 7:30 in San Miguel, Monday to Saturday, to EQUIPO_PARA through the cellar's GmailSend.
import { esc, sobre, seccion, tarjeta, linea, tag, barra, p, C } from './correo.js';
import { lista, proximoPedido, aTiempo, mezclaDe } from '../public/n/cuentas.js';
import { sinContacto } from '../public/n/inicio.js';
import { ventas, GENTE } from '../public/n/num.js';
import { esPedido } from '../public/n/pide.js';
import { logrosDe } from '../public/n/logros.js';
import { CASA } from '../public/n/num.js';
import { semanaDe, lunesDe, sumaDias } from '../public/regla.js';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fecha = (d) => new Date(d + 'T12:00:00Z');
const dia = (d) => `${DIAS[fecha(d).getUTCDay()]} ${fecha(d).getUTCDate()} de ${MESES[fecha(d).getUTCMonth()]}`;
const diaCorto = (d) => `${fecha(d).getUTCDate()} ${MESES[fecha(d).getUTCMonth()].slice(0, 3)}`;
const dDias = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);
const peso = (n) => '$' + Math.round(n).toLocaleString('en-US');
const mesAntes = (m, k = 1) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 - k, 1)).toISOString().slice(0, 7);
const tope = (x) => Math.max(0, Math.min(100, Math.round(x)));

// ---------------- The temperature: one number out of 100 for how the team (or one person) is moving ----------------
// The average of what can be measured today, each out of 100:
//   Ventas del mes: sold before taxes against the month's budget at today's pace.
//   Contactos: this week's contacts against the weekly goal at today's pace (Monday counts as day 1 of 5).
//   CRM al día: of the people, how many keep the weekly rule this week (after Wednesday; before, everyone counts as up to date).
//   Seguimientos a tiempo: of this month's follow-ups that fell due, the share made by their date.
//   Prospección: this month's share of contacts that went to new accounts, against the best month of the last three.
// Under 45 is "Frío", 45 to 69 "Tibio", 70 and up "Caliente".
export function temperatura(D, P) {
  const hoy = D.hoy, mes = hoy.slice(0, 7), lunes = lunesDe(hoy), habiles = Math.min(5, Math.max(1, dDias(lunes, hoy) + 1)), partes = [];
  const v = ventas(D, P.length === 1 ? P[0] : P);
  if (v.conMeta && v.metaMes) { const r = v.mes / (v.metaMes * v.paso); partes.push(['Ventas del mes', tope(r * 100), `${peso(v.mes)} de ${peso(v.metaMes)}; ${Math.round(r * 100)}% del ritmo.`]); }
  const S = P.map((p) => (D.semanas || []).find((r) => r.persona === p && r.semana === lunes)).filter((r) => r && r.meta);
  if (S.length) { const n = S.reduce((t, r) => t + (r.contactos || 0), 0), meta = S.reduce((t, r) => t + r.meta, 0) * habiles / 5;
    partes.push(['Contactos de la semana', tope((n / meta) * 100), `${n} de ${Math.round(meta)} al ritmo de hoy.`]); }
  if (dDias(lunes, hoy) >= 2) { const ok = P.filter((p) => !semanaDe(D.contactos || [], D.seguimiento || [], p, lunes).razones.filter((z) => !/^Ningún contacto/.test(z)).length).length;
    partes.push(['CRM al día', tope((ok / P.length) * 100), P.length === 1 ? (ok ? 'Al día esta semana.' : 'No al día esta semana.') : `${ok} de ${P.length} al día esta semana.`]); }
  const t = aTiempo(D, P, mes);
  if (t != null) partes.push(['Seguimientos a tiempo', tope(t), `${t}% de los que vencieron en ${MESES[+mes.slice(5) - 1]}.`]);
  const M = mezclaDe(D, P, mes), mejor = Math.max(...[1, 2, 3].map((k) => mezclaDe(D, P, mesAntes(mes, k)).p), 0);
  if (M.n && mejor) partes.push(['Prospección', tope((M.p / mejor) * 100), `${M.p}% de los contactos; el mejor de los últimos tres meses fue ${mejor}%.`]);
  if (!partes.length) return null;
  const g = Math.round(partes.reduce((s, x) => s + x[1], 0) / partes.length);
  return { grados: g, zona: g >= 70 ? 'Caliente' : g >= 45 ? 'Tibio' : 'Frío', partes, prospeccion: M };
}

// The thermometer, drawn with tables (mail apps read no gradients or SVG reliably): the scale in three zones, the reading
// as a filled bar in the zone's colour, the degrees large, then what makes it up, one bar each.
const ZONA = { Frío: '#1a7fa8', Tibio: '#a87410', Caliente: '#7a1f33' };
export function termometro(T, quien = 'El equipo', otro = null) {
  if (!T) return tarjeta(p('Todavía no hay datos para tomar la temperatura.'));
  const col = ZONA[T.zona], fila = (l, v, s) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px"><tr>`
    + `<td style="font-size:14px;color:${C.tinta};font-weight:650">${esc(l)}</td><td align="right" style="font-size:14px;font-weight:700;white-space:nowrap">${v}</td></tr></table>`
    + `<div style="margin-top:5px">${barra(v, v >= 70 ? 'g' : v >= 45 ? 'a' : 'r')}</div><div style="font-size:13px;line-height:18px;color:${C.mute};margin-top:3px">${esc(s)}</div>`;
  const escala = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;border-collapse:separate"><tr>`
    + [['Frío', 45], ['Tibio', 25], ['Caliente', 30]].map(([z, w]) => `<td width="${w}%" style="font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;color:${z === T.zona ? ZONA[z] : C.mute};font-weight:${z === T.zona ? 800 : 600};padding-bottom:4px">${z}</td>`).join('')
    + '</tr></table>'
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr><td style="background:${C.regla};border-radius:7px;height:14px;line-height:14px;font-size:0">`
    + `<table role="presentation" width="${Math.max(3, T.grados)}%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${col};border-radius:7px;height:14px;line-height:14px;font-size:0">&nbsp;</td></tr></table></td></tr></table>`;
  return tarjeta(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="font-size:15px;font-weight:700">${esc(quien)}</td>`
    + `<td align="right" style="white-space:nowrap"><span style="font-size:30px;line-height:32px;font-weight:800;color:${col}">${T.grados}°</span> <span style="font-size:14px;font-weight:700;color:${col}">${T.zona}</span></td></tr></table>`
    + escala + (otro ? `<div style="font-size:13.5px;color:${C.mute};margin-top:8px">${otro}</div>` : '')
    + T.partes.map(([l, v, s]) => fila(l, v, s)).join(''));
}

// ---------------- The team's wins of the last 30 days, first in both emails (Eric, 17 Dec: celebrate them) ----------------
export function logrosCorreo(todos) {
  const L = logrosDe(todos, [...GENTE, CASA]), hoy = todos.hoy, quien = (p) => (p === CASA ? 'La casa' : p);
  if (!L.nuevas.length && !L.regresos.length) return '';
  const filas = [...L.nuevas.map((x) => linea(`✨ ${esc(x.cliente)}`, `${esc(quien(x.quien))} abrió la cuenta · primer pedido ${peso(x.total / 1.4674)} · ${diaCorto(x.fecha)}`, tag('Cuenta nueva', 'g'))),
    ...L.regresos.map((x) => linea(esc(x.cliente), `${esc(quien(x.quien))} la recuperó tras ${plural(x.tras, 'día', 'días')} sin pedir · ${peso(x.total / 1.4674)} · ${diaCorto(x.fecha)}`, tag('Regresó', 'n')))];
  return seccion('Logros del equipo', 'últimos 30 días') + tarjeta(`<div style="font-size:15px;line-height:22px"><b style="font-size:24px;color:${C.vino}">${L.mes}</b> ${plural(L.mes, 'cuenta nueva', 'cuentas nuevas').replace(/^\d+ /, '')} en ${L.nombreMes}`
    + `<div style="font-size:13.5px;color:${C.mute}">En ${L.nombreAntes}: ${L.antes}.</div></div>` + filas.slice(0, 6).map((f, i, F) => (i === F.length - 1 ? f.replace(/border-bottom:1px solid [^;]+;/g, '') : f)).join(''), 'v');
}

// ---------------- What the person should do today, worked out from the app's own lists ----------------
export function prioridades(D, persona) {
  const hoy = D.hoy, out = [];
  const T = (D.tareas || []).filter((t) => t.persona === persona && t.estado !== 'hecha'), pedidos = T.filter(esPedido);
  const venc = pedidos.filter((t) => t.vence && t.vence < hoy).sort((a, b) => (a.vence < b.vence ? -1 : 1)), hoyT = pedidos.filter((t) => t.vence === hoy);
  for (const t of venc.slice(0, 2)) out.push(['Pedido de Dirección vencido', `${t.titulo}. Vencía el ${diaCorto(t.vence)} (${plural(dDias(t.vence, hoy), 'día', 'días')}).`, 'r']);
  for (const t of hoyT.slice(0, 2)) out.push(['Pedido de Dirección que vence hoy', t.titulo, 'a']);
  const S = lista(D, [persona], 'Todas'), tocan = S.filter((s) => s.proximo === hoy);
  if (tocan.length) out.push([`Te ${tocan.length === 1 ? 'toca' : 'tocan'} hoy`, tocan.length > 4 ? `Y ${tocan.length - 4} más en Spark.` : 'Seguimiento con fecha de hoy.', '', tocan.slice(0, 4).map((s) => [s.cuenta, ''])]);
  const Z = sinContacto(D, [persona]);
  if (Z.length) out.push(['Compran y nadie los contacta', 'Una visita o una llamada, y regístrala.', 'r', Z.slice(0, 3).map((z) => [z.cliente, z.d == null ? 'sin contacto' : `${z.d} días`])]);
  const pronto = S.filter((s) => s.cliente).map((s) => ({ s, x: proximoPedido(D, s) })).filter(({ x }) => x.fecha && x.fecha <= sumaDias(hoy, 7) && x.v).sort((a, b) => b.x.v - a.x.v);
  if (pronto.length) out.push(['Deberían volver a pedir esta semana', 'Adelántate al pedido.', 'a', pronto.slice(0, 3).map(({ s, x }) => [s.cuenta, `~${peso(x.v)}`])]);
  const v = S.filter((s) => s.estado === 'vencida').sort((a, b) => (b.dias_vencido || 0) - (a.dias_vencido || 0));
  if (v.length) out.push([`${plural(v.length, 'seguimiento vencido', 'seguimientos vencidos')}`, `Empieza por ${v[0].cuenta} (${plural(v[0].dias_vencido || 0, 'día', 'días')}).`, 'a']);
  return out.slice(0, 5);
}

// The facts the strategic reading is written from: only numbers the email also shows.
export function hechos(D, todos, persona) {
  const hoy = D.hoy, mes = hoy.slice(0, 7), M = mezclaDe(D, [persona], mes), A = mezclaDe(D, [persona], mesAntes(mes)), E = mezclaDe(todos, GENTE, mes);
  const v = ventas(D, persona), S = lista(D, [persona], 'Todas'), T = (D.tareas || []).filter((t) => t.persona === persona && t.estado !== 'hecha' && esPedido(t));
  return { persona, hoy: dia(hoy), prospeccion: { este_mes: M.p, mes_pasado: A.p, equipo: E.p, contactos_mes: M.n },
    ventas_mes: v.conMeta && v.metaMes ? { vendido: Math.round(v.mes), meta: Math.round(v.metaMes), ritmo_pct: Math.round((v.mes / (v.metaMes * v.paso)) * 100) } : null,
    pedidos_de_direccion: { abiertos: T.length, vencidos: T.filter((t) => t.vence && t.vence < hoy).map((t) => t.titulo).slice(0, 5) },
    seguimientos_vencidos: S.filter((s) => s.estado === 'vencida').length,
    compran_sin_contacto: sinContacto(D, [persona]).slice(0, 5).map((z) => ({ cliente: z.cliente, dias: z.d, cuenta_nueva: z.nueva })),
    deberian_pedir_esta_semana: S.filter((s) => s.cliente).map((s) => ({ s, x: proximoPedido(D, s) })).filter(({ x }) => x.fecha && x.fecha <= sumaDias(hoy, 7) && x.v).slice(0, 5).map(({ s, x }) => ({ cuenta: s.cuenta, aprox: x.v })),
    temperatura_suya: (temperatura(D, [persona]) || {}).grados ?? null, temperatura_equipo: (temperatura(todos, GENTE) || {}).grados ?? null };
}

// When Claude gives nothing, the reading comes from rules over the same facts.
export function lecturaBase(H) {
  const L = [], P = H.prospeccion;
  if (P.contactos_mes && P.este_mes < Math.max(20, P.mes_pasado)) L.push({ titulo: 'Abre cuentas nuevas', texto: `${P.este_mes}% de tus contactos fue prospección (equipo ${P.equipo}%). Aparta hoy un bloque solo para prospectos y regístralos como Prospección.` });
  if (H.compran_sin_contacto.length) L.push({ titulo: 'Cuida a quien ya compra', texto: `${plural(H.compran_sin_contacto.length, 'cliente compra', 'clientes compran')} sin contacto reciente. Una cuenta que no visitas la visita la competencia.` });
  if (H.deberian_pedir_esta_semana.length) L.push({ titulo: 'Adelántate al resurtido', texto: `${plural(H.deberian_pedir_esta_semana.length, 'cuenta debería', 'cuentas deberían')} pedir esta semana. Llama antes de que se les acabe el vino.` });
  if (H.pedidos_de_direccion.vencidos.length) L.push({ titulo: 'Cierra lo que pidió Dirección', texto: `Tienes ${plural(H.pedidos_de_direccion.vencidos.length, 'pedido vencido', 'pedidos vencidos')}. Ciérralos hoy o pide otra fecha en Spark con tu razón.` });
  if (H.ventas_mes && H.ventas_mes.ritmo_pct < 90) L.push({ titulo: 'Ventas abajo del ritmo', texto: `Vas al ${H.ventas_mes.ritmo_pct}% del ritmo del mes. Las cuentas que deberían pedir son el camino más corto.` });
  return L.slice(0, 3);
}

const SISTEMA = `Eres el director comercial de Bodega Dos Búhos, una bodega orgánica de San Miguel de Allende que vende a restaurantes, hoteles y tiendas.
Cada mañana escribes a un vendedor de tu equipo una "Lectura del día": tres puntos estratégicos breves para que sepa en qué enfocarse.
Reglas:
- Español de México, de tú, directo y respetuoso. Sin halagos, sin relleno, sin signos de exclamación.
- Usa SOLO los datos que te doy. No inventes cifras, metas, cuentas ni hechos. Si un dato falta, no lo menciones.
- Cada punto: un título de 2 a 5 palabras y una sola frase corta (máximo 22 palabras) que diga qué hacer hoy o esta semana.
- No enumeres cuentas: la lista de cuentas ya va en las prioridades del correo.
- Prioriza: abrir cuentas nuevas (prospección), no perder a quien ya compra (contacto y resurtido) y cumplir lo que pidió Dirección.
- No menciones a otros vendedores por nombre; compara solo con "el equipo".
Responde llamando a la herramienta "lectura".`;
const HERRAMIENTA = { name: 'lectura', description: 'Los tres puntos de la lectura del día.', input_schema: { type: 'object', properties: {
  puntos: { type: 'array', maxItems: 3, items: { type: 'object', properties: { titulo: { type: 'string' }, texto: { type: 'string' } }, required: ['titulo', 'texto'] } } }, required: ['puntos'] } };

// Claude writes the reading from the facts; on any failure the rules write it.
export async function lectura(env, H, secreto) {
  const base = lecturaBase(H);
  try {
    const key = secreto ? await secreto(env.ANTHROPIC_API_KEY) : null;
    if (!key) return { puntos: base, fuente: 'reglas' };
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 2000, system: SISTEMA, tools: [HERRAMIENTA], messages: [{ role: 'user', content: JSON.stringify(H) }] }) });
    if (!r.ok) return { puntos: base, fuente: 'reglas' };
    const j = await r.json(), uso = (j.content || []).find((c) => c.type === 'tool_use');
    const P = ((uso && uso.input && uso.input.puntos) || []).filter((x) => x && x.titulo && x.texto).slice(0, 3);
    return P.length ? { puntos: P, fuente: 'claude' } : { puntos: base, fuente: 'reglas' };
  } catch (e) { return { puntos: base, fuente: 'reglas' }; }
}

// ---------------- The email ----------------
// D: the person's own data (as the app gives it to him). todos: Dirección's data, for the team's picture. lect: { puntos }.
export function correoVendedor({ D, todos, persona, lect, url = 'https://apps.dosbuhos.com/spark/' }) {
  const hoy = D.hoy, ayer = sumaDias(hoy, -1), lunes = lunesDe(hoy), mes = hoy.slice(0, 7), nombre = persona;
  const Te = temperatura(todos, GENTE), Tp = temperatura(D, [persona]);
  const T = (D.tareas || []).filter((t) => t.persona === persona && t.estado !== 'hecha'), pedidos = T.filter(esPedido).sort((a, b) => ((a.vence || '9') < (b.vence || '9') ? -1 : 1));
  const venc = pedidos.filter((t) => t.vence && t.vence < hoy), S = lista(D, [persona], 'Todas'), vSeg = S.filter((s) => s.estado === 'vencida').sort((a, b) => (b.dias_vencido || 0) - (a.dias_vencido || 0));
  const w = (D.semanas || []).find((r) => r.persona === persona && r.semana === lunes) || { contactos: 0, meta: 0 }, M = mezclaDe(D, [persona], mes);
  const ayerN = (D.contactos || []).filter((c) => c.persona === persona && c.fecha === ayer).length, P = prioridades(D, persona);

  // the accounts of a priority, one per row with its detail on the right, so the line never runs on (Eric, 22 Dec)
  const filasDe = (L) => (L && L.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:6px">${L.map(([a, b]) => `<tr><td style="padding:5px 0;border-top:1px solid ${C.regla};font-size:14.5px;line-height:20px;font-weight:600;color:${C.tinta}">${esc(a)}</td>`
    + `<td align="right" style="padding:5px 0 5px 10px;border-top:1px solid ${C.regla};font-size:13.5px;line-height:20px;color:${C.mute};white-space:nowrap">${esc(b)}</td></tr>`).join('')}</table>` : '');
  const prio = P.length ? P.map(([t, s, k, L], i) => tarjeta(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>`
    + `<td width="28" style="vertical-align:top;font-size:20px;line-height:22px;font-weight:800;color:${C.vino}">${i + 1}</td>`
    + `<td style="vertical-align:top"><div style="font-size:15.5px;line-height:21px;font-weight:700">${esc(t)}</div><div style="font-size:14px;line-height:20px;color:${C.mute};margin-top:2px">${esc(s)}</div>${filasDe(L)}</td></tr></table>`, k)).join('')
    : tarjeta(p('Nada urgente hoy. Usa el día para prospectar: cuentas nuevas, registradas como Prospección.', 'tinta'), 'g');
  const lec = (lect && lect.puntos && lect.puntos.length) ? tarjeta(lect.puntos.map((x, i, L) => linea(esc(x.titulo), esc(x.texto), '', i === L.length - 1)).join('')) : '';
  const pide = pedidos.length ? tarjeta(pedidos.slice(0, 10).map((t, i, L) => linea(esc(t.titulo), t.vence ? `Para el ${diaCorto(t.vence)}` : 'Sin fecha',
    t.vence && t.vence < hoy ? tag(`Vencida ${plural(dDias(t.vence, hoy), 'día', 'días')}`, 'r') : t.vence === hoy ? tag('Vence hoy', 'a') : '', i === L.length - 1)).join(''), venc.length ? 'r' : '')
    : tarjeta(p('No tienes pedidos de Dirección abiertos.', 'tinta'), 'g');
  const segs = vSeg.length ? tarjeta(vSeg.slice(0, 6).map((s, i, L) => linea(esc(s.cuenta), esc(String(s.sugerencia || s.ultima_nota || '').slice(0, 140)), tag(plural(s.dias_vencido || 0, 'día', 'días'), 'r'), i === L.length - 1 && vSeg.length <= 6)).join('')
    + (vSeg.length > 6 ? p(`y ${vSeg.length - 6} más en Spark, en Cuentas → Seguimiento.`, 'mute', 'margin-top:6px') : ''), 'a') : tarjeta(p('Ningún seguimiento vencido.', 'tinta'), 'g');
  const equipo = tarjeta(GENTE.map((g, i) => { const r = (todos.semanas || []).find((x) => x.persona === g && x.semana === lunes) || { contactos: 0, meta: 0 }, m = mezclaDe(todos, [g], mes);
    return linea(esc(g) + (g === persona ? ' (tú)' : ''), `${r.meta ? `${r.contactos} de ${r.meta} contactos esta semana` : `${r.contactos} contactos esta semana`} · ${m.p}% prospección en el mes`, '', i === GENTE.length - 1); }).join(''));

  const asunto = `Tu día en Spark · ${dia(hoy)}${venc.length ? ` · ${plural(venc.length, 'pedido vencido', 'pedidos vencidos')}` : ''}`;
  const html = sobre({
    titulo: `Buenos días, ${nombre}`, kicker: `Tu día · ${dia(hoy)}`, sub: 'Lo que pide Dirección, tus prioridades de hoy y cómo va el equipo.',
    preheader: `${P.length ? plural(P.length, 'prioridad', 'prioridades') + ' para hoy' : 'Día libre de urgencias'} · el equipo está ${Te ? `a ${Te.grados}° (${Te.zona.toLowerCase()})` : 'sin temperatura'}`,
    filas: [['Pedidos de Dirección', String(pedidos.length), venc.length ? `${plural(venc.length, 'vencido', 'vencidos')}. Empieza por ahí.` : pedidos.length ? 'Ninguno vencido.' : 'Ninguno abierto.', venc.length ? 'r' : pedidos.length ? null : 'g'],
      ['Contactos de la semana', w.meta ? `${w.contactos} de ${w.meta}` : String(w.contactos), `Ayer: ${plural(ayerN, 'contacto', 'contactos')}.`, w.meta && w.contactos < w.meta * Math.min(5, dDias(lunes, hoy) + 1) / 5 ? 'a' : null],
      ['Prospección este mes', `${M.p}%`, `${plural(M.pn, 'contacto', 'contactos')} de ${M.n} fueron a cuentas nuevas.`, M.n && M.p < 20 ? 'a' : null],
      ['Seguimientos vencidos', String(vSeg.length), vSeg.length ? `El más viejo: ${plural(vSeg[0].dias_vencido || 0, 'día', 'días')}.` : 'Al día.', vSeg.length ? 'r' : 'g']],
    cuerpo: logrosCorreo(todos) + seccion('Prioridades de hoy', 'en este orden') + prio
      + (lec ? seccion('Lectura del día', 'de Dirección') + lec : '')
      + seccion('Lo que te pide Dirección', plural(pedidos.length, 'abierto', 'abiertos')) + pide
      + seccion('Seguimientos vencidos', plural(vSeg.length, 'cuenta', 'cuentas')) + segs
      + seccion('Temperatura del equipo') + termometro(Te, 'El equipo', Tp ? `Tú: <b style="color:${ZONA[Tp.zona]}">${Tp.grados}° ${Tp.zona.toLowerCase()}</b>.` : null)
      + seccion('El equipo esta semana') + equipo,
    boton: ['Abrir Spark', url],
    pie: 'La temperatura junta ventas contra presupuesto, contactos contra la meta, la regla del CRM, seguimientos a tiempo y prospección; cada parte sobre 100. Frío: menos de 45. Tibio: de 45 a 69. Caliente: 70 o más.<br>Te llega cada mañana de lunes a sábado. Lo que ves aquí es lo mismo que ves en Spark.',
  });
  return { asunto, html, prioridades: P.length, vencidos: venc.length };
}
