// The owner's daily summary by email: what the team did yesterday, how each person stands this week against the contact goal
// and the weekly CRM rule, tasks that are late or were closed, and yesterday's orders. Built from the same model as the app
// (worker.js `modelo`) and sent at 7:30 in San Miguel through the cellar Worker's GmailSend entrypoint.
import { GENTE } from './calc.js';
import { semanaDe, lunesDe, sumaDias } from '../public/regla.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dia = (d) => { const t = new Date(d + 'T12:00:00Z'); return `${DIAS[t.getUTCDay()]} ${t.getUTCDate()} ${MESES[t.getUTCMonth()]}`; };
const peso = (n) => '$' + Math.round(n).toLocaleString('en-US');
const dDias = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

const C = { ink: '#1f2328', mute: '#6b7280', line: '#e5e7eb', ok: '#1a7f37', warn: '#9a6700', bad: '#cf222e', bg: '#f6f8fa' };
const h2 = (t) => `<h2 style="font-size:15px;margin:22px 0 8px;color:${C.ink}">${esc(t)}</h2>`;
const tag = (t, k) => `<span style="display:inline-block;padding:1px 7px;border-radius:10px;font-size:12px;font-weight:600;color:${C[k]};background:${C.bg}">${esc(t)}</span>`;
const td = (x, extra = '') => `<td style="padding:6px 8px;border-top:1px solid ${C.line};vertical-align:top;${extra}">${x}</td>`;
const th = (x, extra = '') => `<th style="padding:6px 8px;text-align:left;font-size:12px;color:${C.mute};font-weight:600;${extra}">${x}</th>`;
const tabla = (cab, filas) => `<table style="border-collapse:collapse;width:100%;font-size:14px">${cab ? `<tr>${cab}</tr>` : ''}${filas.join('')}</table>`;

// `m` is the full model (admin view). `hoy` is today in San Miguel. Returns { asunto, html, avisos } where avisos counts the
// items that need attention (used in the subject line).
export function resumenDiario({ m, tareas = [], hoy, url = 'https://spark.dosbuhos.com' }) {
  const ayer = sumaDias(hoy, -1), lunes = lunesDe(hoy), semanaNueva = hoy === lunes;
  // On Monday the week to show is the one that just ended (its deadline is tonight); other days, the current one.
  const sem = semanaNueva ? sumaDias(lunes, -7) : lunes;
  let avisos = 0;

  // ---- Per person: yesterday, the week against the goal, the weekly rule ----
  const filas = GENTE.map((p) => {
    const ay = (m.contactos || []).filter((c) => c.persona === p && c.fecha === ayer);
    const w = (m.semanas || []).find((x) => x.persona === p && x.semana === sem) || { contactos: 0, meta: 0 };
    const r = semanaDe(m.contactos || [], m.seguimiento || [], p, sem);
    // "No contacts yet" is not worth a warning on the first two days of the week.
    const razones = r.razones.filter((z) => !/^Ningún contacto/.test(z) || dDias(sem, hoy) >= 3);
    const ok = !razones.length;
    if (!ok) avisos++;
    const pc = w.meta ? Math.round(w.contactos / w.meta * 100) : null;
    return { p, ay, w, pc, ok, razones };
  });
  const tablaGente = tabla(th('') + th('Ayer', 'text-align:right') + th(semanaNueva ? 'Semana pasada' : 'Semana') + th('CRM al día'),
    filas.map((f) => `<tr>${td(`<b>${esc(f.p)}</b>`)}${td(String(f.ay.length), 'text-align:right')}${td(f.w.meta ? `${f.w.contactos} de ${f.w.meta} ${tag(f.pc + '%', f.pc >= 100 ? 'ok' : f.pc >= 50 ? 'warn' : 'bad')}` : String(f.w.contactos))}${td(f.ok ? tag('Sí', 'ok') : tag('No', 'bad') + '<div style="font-size:12px;color:' + C.mute + ';margin-top:3px">' + f.razones.map(esc).join('<br>') + '</div>')}</tr>`));

  // ---- Yesterday's contacts, by person: account, activity and what came out of it ----
  const contactosAyer = filas.filter((f) => f.ay.length).map((f) => `<p style="margin:10px 0 4px"><b>${esc(f.p)}</b> · ${plural(f.ay.length, 'contacto', 'contactos')}</p>`
    + `<ul style="margin:0;padding-left:18px;font-size:13px;color:${C.ink}">${f.ay.slice(0, 12).map((c) => `<li style="margin:2px 0"><b>${esc(c.cuenta || 'Sin cuenta')}</b>${c.actividad ? ` · ${esc(c.actividad)}` : ''}${c.resultado ? ` · <span style="color:${C.mute}">${esc(String(c.resultado).slice(0, 140))}</span>` : ''}</li>`).join('')}${f.ay.length > 12 ? `<li style="color:${C.mute}">y ${f.ay.length - 12} más</li>` : ''}</ul>`).join('');
  const sinNada = filas.filter((f) => !f.ay.length).map((f) => f.p);

  // ---- Tasks ----
  const abiertas = tareas.filter((t) => t.estado !== 'hecha');
  const vencidas = abiertas.filter((t) => t.vence < hoy).sort((a, b) => (a.vence < b.vence ? -1 : 1));
  const pronto = abiertas.filter((t) => t.vence >= hoy && dDias(hoy, t.vence) <= 3);
  const cerradas = tareas.filter((t) => t.estado === 'hecha' && t.hecha_fecha === ayer);
  avisos += vencidas.length ? 1 : 0;
  const porPersona = (L) => GENTE.map((p) => [p, L.filter((t) => t.persona === p)]).filter(([, x]) => x.length);
  const bloqueTareas = [
    vencidas.length ? `<p style="margin:6px 0">${tag(plural(vencidas.length, 'vencida', 'vencidas'), 'bad')} ${porPersona(vencidas).map(([p, x]) => `${esc(p)} ${x.length}`).join(' · ')}</p>`
      + `<ul style="margin:0;padding-left:18px;font-size:13px">${vencidas.slice(0, 8).map((t) => `<li style="margin:2px 0">${esc(t.persona)}: ${esc(t.titulo)} <span style="color:${C.mute}">(vencía ${dia(t.vence)})</span></li>`).join('')}${vencidas.length > 8 ? `<li style="color:${C.mute}">y ${vencidas.length - 8} más</li>` : ''}</ul>` : '',
    pronto.length ? `<p style="margin:10px 0 6px">${tag(plural(pronto.length, 'vence en tres días', 'vencen en tres días'), 'warn')} ${porPersona(pronto).map(([p, x]) => `${esc(p)} ${x.length}`).join(' · ')}</p>` : '',
    cerradas.length ? `<p style="margin:10px 0 4px">${tag(plural(cerradas.length, 'cerrada ayer', 'cerradas ayer'), 'ok')}</p><ul style="margin:0;padding-left:18px;font-size:13px">${cerradas.map((t) => `<li style="margin:2px 0">${esc(t.persona)}: ${esc(t.titulo)}${t.nota ? ` · <span style="color:${C.mute}">${esc(String(t.nota).slice(0, 160))}</span>` : ''}</li>`).join('')}</ul>` : '',
  ].filter(Boolean).join('') || `<p style="margin:6px 0;color:${C.mute}">Nada vencido ni cerrado ayer.</p>`;

  // ---- Yesterday's orders (before tax: totals carry IEPS and IVA, removed with the same factor as the app) ----
  const ped = (m.ordenes || []).filter((o) => o.fecha === ayer);
  const bloquePedidos = ped.length
    ? tabla('', ped.map((o) => `<tr>${td(esc(o.cliente))}${td(esc(o.vendedor), 'color:' + C.mute)}${td(peso(o.total / 1.4674), 'text-align:right')}</tr>`))
      + `<p style="margin:6px 0;font-size:13px;color:${C.mute}">Total antes de impuestos: <b style="color:${C.ink}">${peso(ped.reduce((t, o) => t + o.total, 0) / 1.4674)}</b></p>`
    : `<p style="margin:6px 0;color:${C.mute}">Sin pedidos ayer.</p>`;

  const titulo = `Spark · ${dia(hoy)}`;
  const asunto = `${titulo}${avisos ? ` · ${plural(avisos, 'aviso', 'avisos')}` : ''}`;
  const html = `<!doctype html><html><body style="margin:0;background:#fff">
<div style="max-width:620px;margin:0 auto;padding:18px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:${C.ink};line-height:1.45">
<h1 style="font-size:19px;margin:0 0 2px">Resumen del CRM</h1>
<p style="margin:0 0 6px;color:${C.mute};font-size:13px">${esc(dia(hoy))} · actividad de ayer (${esc(dia(ayer))})${semanaNueva ? ' · hoy a las 9 pm cierra la semana pasada' : ''}</p>
${h2(semanaNueva ? 'El equipo: semana que cierra hoy' : 'El equipo esta semana')}
${tablaGente}
<p style="margin:6px 0;font-size:12px;color:${C.mute}">Meta: 6 contactos por día hábil (30 por semana). "CRM al día" es la regla semanal: cada semana que no queda al día el lunes a las 9 pm descuenta 5% de la comisión del mes.</p>
${h2('Contactos de ayer')}
${contactosAyer || `<p style="margin:6px 0;color:${C.mute}">Nadie registró contactos ayer.</p>`}
${contactosAyer && sinNada.length ? `<p style="margin:8px 0;font-size:13px">${tag('Sin contactos ayer', 'warn')} ${sinNada.map(esc).join(', ')}</p>` : ''}
${h2('Tareas')}
${bloqueTareas}
${h2('Pedidos de ayer')}
${bloquePedidos}
<p style="margin:26px 0 0;font-size:13px"><a href="${esc(url)}" style="color:#0969da">Abrir Spark</a></p>
</div></body></html>`;
  return { asunto, html, avisos };
}
