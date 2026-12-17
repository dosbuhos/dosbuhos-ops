// The week's roll-up for the Monday-review conversation, emailed on Tuesday morning: the week that closed Monday at 21:00
// is frozen by then (semanas_regla) and Claude has read its notes (kpi_calidad). Per person: the weekly rule, contacts
// against the goal, capacitaciones, quality with its reasons, tasks closed and late; the team's orders against the week
// before; and "Para la junta": five to eight points Claude picks from the week's notes, each naming the account and who acts.
import { GENTE } from './calc.js';
import { sumaDias } from '../public/regla.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dia = (d) => { const t = new Date(d + 'T12:00:00Z'); return `${t.getUTCDate()} ${MESES[t.getUTCMonth()]}`; };
const peso = (n) => '$' + Math.round(n).toLocaleString('en-US');
import { esc as e2, sobre, seccion, tarjeta, linea, tag, barra, p } from './correo.js';
const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

const SISTEMA = `Eres el director comercial de Bodega Dos Búhos (vino orgánico de San Miguel de Allende; vende a restaurantes, hoteles, tiendas y distribuidores). Te paso los contactos que el equipo registró en el CRM durante una semana, las tareas que cerraron con su nota y los pedidos. Prepara los puntos para la junta semanal del lunes con Dirección.

Elige de 5 a 8 puntos que pidan una decisión o una acción esta semana: un cliente que pidió algo (muestras, precio, cata, capacitación), una oportunidad de pedido o de carta, una cuenta que se está enfriando o que se queja, cobranza que se atora, un distribuidor nuevo que avanza, un patrón que se repite en varias notas. Nada que ya esté resuelto. Cada punto nombra la cuenta, dice qué pasó en una frase y qué hay que hacer, y quién lo hace (Carlos, José Luis, Daniel o Dirección).

Entrega el resultado llamando a la herramienta puntos, una sola vez. Español de México, frases cortas, sin adjetivos de relleno.`;
const HERRAMIENTA = { name: 'puntos', description: 'Los puntos para la junta.', input_schema: { type: 'object', required: ['puntos'], properties: { puntos: { type: 'array', maxItems: 8, items: { type: 'object', required: ['titulo', 'accion', 'quien'], properties: { titulo: { type: 'string' }, accion: { type: 'string' }, quien: { type: 'string' }, cuenta: { type: 'string' } } } } } } };

export async function secreto(v) { try { return typeof v === 'string' ? v : (v && typeof v.get === 'function' ? (await v.get()) || '' : ''); } catch { return ''; } }

// Claude's points for the meeting. No key or an error: an empty list and the reason, never a made-up point.
export async function puntosJunta(env, contactos, tareas, pedidos) {
  const key = await secreto(env.ANTHROPIC_API_KEY);
  if (!key || !contactos.length) return { puntos: [], nota: key ? 'Sin contactos en la semana.' : 'Falta la llave de Claude.' };
  const datos = { contactos: contactos.slice(0, 250).map((c) => ({ persona: c.persona, fecha: c.fecha, cuenta: c.cuenta, actividad: c.actividad, resultado: c.resultado, siguiente_paso: c.siguiente_paso, proximo: c.proximo })),
    tareas_cerradas: tareas.map((t) => ({ persona: t.persona, titulo: t.titulo, nota: t.nota })), pedidos: pedidos.map((o) => ({ cliente: o.cliente, vendedor: o.vendedor, antes_de_impuestos: Math.round(o.total / 1.4674) })) };
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 4000, system: SISTEMA, thinking: { type: 'between_tools' }, tools: [HERRAMIENTA], messages: [{ role: 'user', content: JSON.stringify(datos) }] }) });
    if (!r.ok) return { puntos: [], nota: `Claude no respondió (${r.status}).` };
    const j = await r.json(), uso = (j.content || []).find((c) => c.type === 'tool_use');
    // this model takes no forced tool_choice (a forced tool returned 400), so the prompt asks for the tool
    if (!uso) return { puntos: [], nota: 'Claude no devolvió puntos esta vez.' };
    const P = (uso?.input?.puntos || []).filter((p) => p && p.titulo && p.accion).slice(0, 8);
    return { puntos: P, nota: '' };
  } catch (e) { return { puntos: [], nota: 'Claude no respondió.' }; }
}

// m: the full model. lunes: the Monday of the week judged. congeladas: frozen verdicts. calidad: kpi_calidad rows (razones parsed).
export function resumenSemanal({ m, tareas = [], congeladas = [], calidad = [], lunes, hoy, puntos = { puntos: [], nota: '' }, url = 'https://spark.dosbuhos.com' }) {
  const dom = sumaDias(lunes, 6), prev = sumaDias(lunes, -7), enSem = (f) => f >= lunes && f <= dom;
  const C_ = (m.contactos || []).filter((c) => enSem(c.fecha));
  const filas = GENTE.map((p) => {
    const mios = C_.filter((c) => c.persona === p), w = (m.semanas || []).find((x) => x.persona === p && x.semana === lunes) || { contactos: mios.length, meta: 30 };
    const v = congeladas.find((x) => x.persona === p && x.semana === lunes), q = calidad.find((x) => x.persona === p && x.semana === lunes);
    const capa = mios.filter((c) => /capacitaci/i.test(c.actividad || '')).length;
    const T = tareas.filter((t) => t.persona === p), hechas = T.filter((t) => t.estado === 'hecha' && t.hecha_fecha >= lunes && t.hecha_fecha <= dom), tarde = T.filter((t) => t.estado !== 'hecha' && t.vence < hoy);
    return { p, n: mios.length, meta: w.meta || 30, capa, v, q, hechas, tarde, cuentas: new Set(mios.map((c) => (c.cuenta || '').toLowerCase())).size };
  });
  const ped = (m.ordenes || []).filter((o) => enSem(o.fecha)), pedAnt = (m.ordenes || []).filter((o) => o.fecha >= prev && o.fecha < lunes);
  const tot = (L) => L.reduce((t, o) => t + o.total, 0) / 1.4674;
  // ---- Each person: the weekly rule (frozen Monday 9 pm), contacts against the goal, capacitaciones, quality, tasks ----
  const persona = (f) => tarjeta(
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="font-size:17px;font-weight:700">${esc(f.p)}<div style="font-size:13px;font-weight:400;color:#655f56">${f.cuentas} cuentas tocadas</div></td>`
    + `<td align="right" style="vertical-align:top">${f.v ? (f.v.al_dia ? tag('Al día', 'g') : tag('No al día: 5%', 'r')) : tag('Sin congelar', 'n')}</td></tr></table>`
    + (f.v && !f.v.al_dia ? `<div style="font-size:13.5px;line-height:19px;color:#a3301e;margin-top:6px">${f.v.razones.map(esc).join('<br>')}</div>` : '')
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px"><tr><td style="font-size:14px;color:#655f56">Contactos</td><td align="right" style="font-size:15px;font-weight:700">${f.n} de ${f.meta}</td></tr></table>`
    + `<div style="margin-top:6px">${barra(f.n / (f.meta || 30) * 100, f.n >= f.meta ? 'g' : f.n >= f.meta / 2 ? 'a' : 'r')}</div>`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px"><tr><td style="font-size:14px;color:#655f56">Calidad de las notas</td><td align="right" style="font-size:15px;font-weight:700">${f.q ? `${f.q.ajuste ?? f.q.puntos} de 100` : 'Sin calificar'}</td></tr></table>`
    + (f.q ? `<div style="margin-top:6px">${barra(f.q.ajuste ?? f.q.puntos, 'v')}</div>${(f.q.razones || []).length ? `<div style="font-size:13.5px;line-height:19px;color:#655f56;margin-top:6px">${f.q.razones.map(esc).join('<br>')}</div>` : ''}` : '')
    + linea('Capacitaciones', '', `${f.capa} de 2 al mes`) + linea('Tareas', '', `${plural(f.hechas.length, 'cerrada', 'cerradas')} · ${plural(f.tarde.length, 'vencida', 'vencidas')}`, true));
  const tareasHtml = filas.filter((f) => f.hechas.length || f.tarde.length).map((f) => tarjeta(
    `<div style="font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#655f56;margin-bottom:2px">${esc(f.p)} · ${f.hechas.length} cerradas · ${f.tarde.length} vencidas</div>`
    + [...f.hechas.slice(0, 8).map((t) => [esc(t.titulo), t.nota ? esc(String(t.nota).slice(0, 180)) : 'Cerrada.', '']),
       ...f.tarde.slice(0, 6).map((t) => [esc(t.titulo), `<span style="color:#a3301e">Vencida desde el ${dia(t.vence)}</span>`, ''])].map((x, i, L) => linea(x[0], x[1], x[2], i === L.length - 1)).join('')
    + (f.tarde.length > 6 ? p(`y ${f.tarde.length - 6} vencidas más`, 'mute', 'margin-top:6px') : ''))).join('') || tarjeta(p('Nadie cerró ni dejó vencer tareas.'));
  const junta = puntos.puntos.length
    ? tarjeta(puntos.puntos.map((x, i, L) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>`
      + `<td style="width:34px;vertical-align:top;padding:10px 0"><div style="width:26px;height:26px;border-radius:13px;background:#7a1f33;color:#fff;font-size:13px;font-weight:700;line-height:26px;text-align:center">${i + 1}</div></td>`
      + `<td style="padding:10px 0;${i === L.length - 1 ? '' : 'border-bottom:1px solid #dcd6c8;'}vertical-align:top"><div style="font-size:15px;line-height:21px;font-weight:700">${esc(x.titulo)}${x.cuenta ? ` <span style="font-weight:400;color:#655f56">· ${esc(x.cuenta)}</span>` : ''}</div>`
      + `<div style="font-size:14px;line-height:20px;margin-top:2px">${esc(x.accion)} <span style="color:#655f56">· ${esc(x.quien)}</span></div></td></tr></table>`).join('')
      + p('Puntos elegidos por Claude de las notas del CRM; revísalos antes de la junta.', 'mute', 'margin-top:8px'))
    : tarjeta(p(esc(puntos.nota || 'Sin puntos esta semana.')));
  const tw = tot(ped), ta = tot(pedAnt), cambio = ta ? Math.round((tw - ta) / ta * 100) : null;
  const pedidos = tarjeta(ped.length ? ped.map((o) => linea(esc(o.cliente), esc(o.vendedor), peso(o.total / 1.4674))).join('') + linea('Total antes de impuestos', `La semana anterior: ${peso(ta)}`, peso(tw), true) : p('Sin pedidos en la semana.'));
  const alDia = congeladas.filter((v) => v.semana === lunes && v.al_dia).length, conVeredicto = congeladas.filter((v) => v.semana === lunes).length;
  const asunto = `Spark · semana del ${dia(lunes)} al ${dia(dom)} · para la junta`;
  const html = sobre({
    titulo: `Semana del ${dia(lunes)} al ${dia(dom)}`, kicker: 'Resumen de la semana para la junta', sub: 'Lo que el equipo hizo, cómo quedó cada uno y lo que hay que decidir.',
    preheader: `${C_.length} contactos · ${ped.length} pedidos por ${peso(tw)} · ${puntos.puntos.length ? plural(puntos.puntos.length, 'punto', 'puntos') + ' para la junta' : 'sin puntos'}`,
    filas: [['Contactos del equipo', String(C_.length), `Meta: ${30 * filas.length} en la semana.`, C_.length >= 30 * filas.length ? 'g' : null],
      ['Pedidos de la semana', peso(tw), `${plural(ped.length, 'pedido', 'pedidos')} antes de impuestos.${cambio != null ? ` La semana anterior: ${peso(ta)} (${cambio >= 0 ? '+' : ''}${cambio}%).` : ''}`, null],
      ['CRM al día', conVeredicto ? `${alDia} de ${conVeredicto}` : '—', 'Quién quedó al día el lunes a las 9 pm.', conVeredicto && alDia < conVeredicto ? 'r' : conVeredicto ? 'g' : null]],
    cuerpo: seccion('Para la junta', puntos.puntos.length ? plural(puntos.puntos.length, 'punto', 'puntos') : '') + junta
      + seccion('Cada persona') + filas.map(persona).join('') + seccion('Tareas') + tareasHtml + seccion('Pedidos de la semana') + pedidos,
    boton: ['Abrir la Revisión del lunes', 'https://apps.dosbuhos.com/spark/n/#/plan/lunes'],
    pie: 'Contactos: meta de 30 por semana. "No al día" descuenta 5% de la comisión del mes por cada semana. La calidad la califica Claude de las notas de la semana y Dirección la puede corregir.<br>Te llega a ti porque estás en Dirección.',
  });
  return { asunto, html };
}
