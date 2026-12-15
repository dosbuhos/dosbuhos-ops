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
const C = { ink: '#1c1a18', mute: '#6b6459', line: '#dcd6c8', ok: '#2a6a3c', warn: '#855600', bad: '#a3301e', bg: '#f6f4ee', band: '#444340' };
const tag = (t, k) => `<span style="display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;font-weight:600;color:${C[k]};background:#fff;border:1px solid ${C.line}">${esc(t)}</span>`;
const h2 = (t) => `<h2 style="font-size:16px;margin:26px 0 8px;color:${C.ink}">${esc(t)}</h2>`;

const SISTEMA = `Eres el director comercial de Bodega Dos Búhos (vino orgánico de San Miguel de Allende; vende a restaurantes, hoteles, tiendas y distribuidores). Te paso los contactos que el equipo registró en el CRM durante una semana, las tareas que cerraron con su nota y los pedidos. Prepara los puntos para la junta semanal del lunes con Dirección.

Elige de 5 a 8 puntos que pidan una decisión o una acción esta semana: un cliente que pidió algo (muestras, precio, cata, capacitación), una oportunidad de pedido o de carta, una cuenta que se está enfriando o que se queja, cobranza que se atora, un distribuidor nuevo que avanza, un patrón que se repite en varias notas. Nada que ya esté resuelto. Cada punto nombra la cuenta, dice qué pasó en una frase y qué hay que hacer, y quién lo hace (Carlos, José Luis, Daniel o Dirección).

Entrega el resultado llamando a la herramienta puntos, una sola vez. Español de México, frases cortas, sin adjetivos de relleno.`;
const HERRAMIENTA = { name: 'puntos', description: 'Los puntos para la junta.', input_schema: { type: 'object', required: ['puntos'], properties: { puntos: { type: 'array', maxItems: 8, items: { type: 'object', required: ['titulo', 'accion', 'quien'], properties: { titulo: { type: 'string' }, accion: { type: 'string' }, quien: { type: 'string' }, cuenta: { type: 'string' } } } } } } };

async function secreto(v) { try { return typeof v === 'string' ? v : (v && typeof v.get === 'function' ? (await v.get()) || '' : ''); } catch { return ''; } }

// Claude's points for the meeting. No key or an error: an empty list and the reason, never a made-up point.
export async function puntosJunta(env, contactos, tareas, pedidos) {
  const key = await secreto(env.ANTHROPIC_API_KEY);
  if (!key || !contactos.length) return { puntos: [], nota: key ? 'Sin contactos en la semana.' : 'Falta la llave de Claude.' };
  const datos = { contactos: contactos.slice(0, 250).map((c) => ({ persona: c.persona, fecha: c.fecha, cuenta: c.cuenta, actividad: c.actividad, resultado: c.resultado, siguiente_paso: c.siguiente_paso, proximo: c.proximo })),
    tareas_cerradas: tareas.map((t) => ({ persona: t.persona, titulo: t.titulo, nota: t.nota })), pedidos: pedidos.map((o) => ({ cliente: o.cliente, vendedor: o.vendedor, antes_de_impuestos: Math.round(o.total / 1.4674) })) };
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 3000, system: SISTEMA, tools: [HERRAMIENTA], tool_choice: { type: 'tool', name: 'puntos' }, messages: [{ role: 'user', content: JSON.stringify(datos) }] }) });
    if (!r.ok) return { puntos: [], nota: `Claude no respondió (${r.status}).` };
    const j = await r.json(), uso = (j.content || []).find((c) => c.type === 'tool_use');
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
  const fila = (f) => `<tr>
    <td style="padding:8px;border-top:1px solid ${C.line};vertical-align:top"><b>${esc(f.p)}</b><div style="font-size:12px;color:${C.mute}">${f.cuentas} cuentas tocadas</div></td>
    <td style="padding:8px;border-top:1px solid ${C.line};vertical-align:top;text-align:right">${f.n} <span style="color:${C.mute}">de ${f.meta}</span><div>${tag(Math.round(f.n / (f.meta || 30) * 100) + '%', f.n >= f.meta ? 'ok' : f.n >= f.meta / 2 ? 'warn' : 'bad')}</div></td>
    <td style="padding:8px;border-top:1px solid ${C.line};vertical-align:top;text-align:right">${f.capa} <span style="color:${C.mute}">de 2 al mes</span></td>
    <td style="padding:8px;border-top:1px solid ${C.line};vertical-align:top">${f.v ? (f.v.al_dia ? tag('Al día', 'ok') : tag('No al día: 5%', 'bad') + `<div style="font-size:12px;color:${C.mute};margin-top:3px">${f.v.razones.map(esc).join('<br>')}</div>`) : `<span style="color:${C.mute}">Sin congelar</span>`}</td>
    <td style="padding:8px;border-top:1px solid ${C.line};vertical-align:top">${f.q ? `<b>${f.q.ajuste ?? f.q.puntos}</b> <span style="color:${C.mute}">de 100</span><div style="font-size:12px;color:${C.mute};margin-top:3px">${(f.q.razones || []).map(esc).join('<br>')}</div>` : `<span style="color:${C.mute}">Sin calificar</span>`}</td></tr>`;
  const tareasHtml = filas.filter((f) => f.hechas.length || f.tarde.length).map((f) => `<p style="margin:12px 0 4px"><b>${esc(f.p)}</b> · ${f.hechas.length} cerradas · ${f.tarde.length} vencidas</p>
    <ul style="margin:0;padding-left:18px;font-size:13px">${f.hechas.slice(0, 8).map((t) => `<li style="margin:2px 0">${esc(t.titulo)}${t.nota ? ` · <span style="color:${C.mute}">${esc(String(t.nota).slice(0, 180))}</span>` : ''}</li>`).join('')}
    ${f.tarde.slice(0, 6).map((t) => `<li style="margin:2px 0;color:${C.bad}">Vencida desde el ${dia(t.vence)}: ${esc(t.titulo)}</li>`).join('')}${f.tarde.length > 6 ? `<li style="color:${C.mute}">y ${f.tarde.length - 6} vencidas más</li>` : ''}</ul>`).join('') || `<p style="color:${C.mute}">Nadie cerró ni dejó vencer tareas.</p>`;
  const junta = puntos.puntos.length ? `<ol style="margin:0;padding-left:20px">${puntos.puntos.map((x) => `<li style="margin:0 0 10px"><b>${esc(x.titulo)}</b>${x.cuenta ? ` <span style="color:${C.mute}">· ${esc(x.cuenta)}</span>` : ''}<div>${esc(x.accion)} <span style="color:${C.mute}">· ${esc(x.quien)}</span></div></li>`).join('')}</ol><p style="font-size:12px;color:${C.mute};margin:6px 0 0">Puntos elegidos por Claude de las notas del CRM; revísalos antes de la junta.</p>` : `<p style="color:${C.mute}">${esc(puntos.nota || 'Sin puntos esta semana.')}</p>`;
  const asunto = `Spark · semana del ${dia(lunes)} al ${dia(dom)} · para la junta`;
  const html = `<!doctype html><html><body style="margin:0;background:${C.bg}">
<div style="max-width:680px;margin:0 auto;padding:0 0 24px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:${C.ink};line-height:1.45">
<div style="background:${C.band};color:#f1ecdf;padding:18px 18px 16px"><div style="font-size:13px;color:#c9c4b7">Resumen de la semana para la junta</div>
<h1 style="font-size:22px;margin:2px 0 8px">Semana del ${dia(lunes)} al ${dia(dom)}</h1>
<div style="font-size:14px">${C_.length} contactos del equipo · ${ped.length} pedidos por ${peso(tot(ped))} antes de impuestos <span style="color:#c9c4b7">(semana anterior ${peso(tot(pedAnt))})</span></div></div>
<div style="padding:0 16px">
${h2('Para la junta')}${junta}
${h2('Cada persona')}
<table style="border-collapse:collapse;width:100%;font-size:14px"><tr style="font-size:12px;color:${C.mute};text-align:left"><th style="padding:6px 8px"></th><th style="padding:6px 8px;text-align:right">Contactos</th><th style="padding:6px 8px;text-align:right">Capacitaciones</th><th style="padding:6px 8px">Regla semanal</th><th style="padding:6px 8px">Calidad</th></tr>${filas.map(fila).join('')}</table>
${h2('Tareas')}${tareasHtml}
${h2('Pedidos de la semana')}${ped.length ? `<table style="border-collapse:collapse;width:100%;font-size:13px">${ped.map((o) => `<tr><td style="padding:5px 8px;border-top:1px solid ${C.line}">${esc(o.cliente)}</td><td style="padding:5px 8px;border-top:1px solid ${C.line};color:${C.mute}">${esc(o.vendedor)}</td><td style="padding:5px 8px;border-top:1px solid ${C.line};text-align:right">${peso(o.total / 1.4674)}</td></tr>`).join('')}</table>` : `<p style="color:${C.mute}">Sin pedidos.</p>`}
<p style="margin:26px 0 0;font-size:13px"><a href="${esc(url)}/#lunes" style="color:#0b5cad">Abrir la Revisión del lunes en Spark</a></p>
</div></div></body></html>`;
  return { asunto, html };
}
