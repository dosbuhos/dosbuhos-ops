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

import { esc as e2, sobre, seccion, tarjeta, linea, tag, barra, p } from './correo.js';
const DIAL = (d) => { const t = new Date(d + 'T12:00:00Z'); const n = DIAS[t.getUTCDay()]; return `${n[0].toUpperCase()}${n.slice(1)} ${t.getUTCDate()} de ${MESES_L[t.getUTCMonth()]}`; };
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// `m` is the full model (admin view). `hoy` is today in San Miguel. Returns { asunto, html, avisos } where avisos counts the
// items that need attention (used in the subject line).
export function resumenDiario({ m, tareas = [], hoy, temp = '', logros = '', url = 'https://spark.dosbuhos.com' }) {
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
  // ---- The team this week: one card per person, the week against the goal, yesterday, and the weekly rule ----
  const equipo = filas.map((f) => tarjeta(
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="font-size:17px;font-weight:700">${esc(f.p)}</td>`
    + `<td align="right">${f.ok ? tag('CRM al día', 'g') : tag('CRM no al día', 'r')}</td></tr></table>`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px"><tr><td style="font-size:14px;color:#655f56">${semanaNueva ? 'Contactos de la semana pasada' : 'Contactos de la semana'}</td>`
    + `<td align="right" style="font-size:15px;font-weight:700;white-space:nowrap">${f.w.meta ? `${f.w.contactos} de ${f.w.meta}${semanaNueva ? '' : ' al ritmo'}` : f.w.contactos}</td></tr></table>`
    + (f.w.meta ? `<div style="margin-top:6px">${barra(f.pc, f.pc >= 100 ? 'g' : f.pc >= 50 ? 'a' : 'r')}</div>` : '')
    + p(`Ayer: ${plural(f.ay.length, 'contacto', 'contactos')}.`, 'mute', 'margin-top:8px')
    + (f.ok ? '' : `<div style="font-size:13.5px;line-height:19px;color:#a3301e;margin-top:6px">${f.razones.map(esc).join('<br>')}</div>`))).join('');

  // ---- Yesterday's contacts, by person: account, activity and what came out of it ----
  const sinNada = filas.filter((f) => !f.ay.length).map((f) => f.p);
  const contactosAyer = filas.filter((f) => f.ay.length).map((f) => tarjeta(
    `<div style="font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#655f56;margin-bottom:2px">${esc(f.p)} · ${plural(f.ay.length, 'contacto', 'contactos')}</div>`
    + f.ay.slice(0, 12).map((c, i, L) => linea(esc(c.cuenta || 'Sin cuenta'), [c.actividad ? esc(c.actividad) : '', c.resultado ? esc(String(c.resultado).slice(0, 160)) : ''].filter(Boolean).join(' · '), '', i === L.length - 1 && f.ay.length <= 12)).join('')
    + (f.ay.length > 12 ? p(`y ${f.ay.length - 12} más`, 'mute', 'margin-top:6px') : ''))).join('');

  // ---- Tasks ----
  const abiertas = tareas.filter((t) => t.estado !== 'hecha');
  const vencidas = abiertas.filter((t) => t.vence < hoy).sort((a, b) => (a.vence < b.vence ? -1 : 1));
  const pronto = abiertas.filter((t) => t.vence >= hoy && dDias(hoy, t.vence) <= 3);
  const cerradas = tareas.filter((t) => t.estado === 'hecha' && t.hecha_fecha === ayer);
  avisos += vencidas.length ? 1 : 0;
  const bloqueTareas = [
    vencidas.length ? tarjeta(`<div style="margin-bottom:4px">${tag(plural(vencidas.length, 'vencida', 'vencidas'), 'r')}</div>`
      + vencidas.slice(0, 8).map((t, i, L) => linea(esc(t.titulo), `${esc(t.persona)} · vencía el ${dia(t.vence)}`, '', i === L.length - 1)).join('') + (vencidas.length > 8 ? p(`y ${vencidas.length - 8} más`, 'mute', 'margin-top:6px') : ''), 'r') : '',
    pronto.length ? tarjeta(`<div style="margin-bottom:4px">${tag(plural(pronto.length, 'vence en tres días', 'vencen en tres días'), 'a')}</div>`
      + pronto.slice(0, 8).map((t, i, L) => linea(esc(t.titulo), `${esc(t.persona)} · ${dia(t.vence)}`, '', i === L.length - 1)).join('')) : '',
    cerradas.length ? tarjeta(`<div style="margin-bottom:4px">${tag(plural(cerradas.length, 'cerrada ayer', 'cerradas ayer'), 'g')}</div>`
      + cerradas.map((t, i, L) => linea(esc(t.titulo), `${esc(t.persona)}${t.nota ? ` · ${esc(String(t.nota).slice(0, 160))}` : ''}`, '', i === L.length - 1)).join(''), 'g') : '',
  ].filter(Boolean).join('') || tarjeta(p('Nada vencido ni cerrado ayer.'));

  // ---- Yesterday's orders (before tax: totals carry IEPS and IVA, removed with the same factor as the app) ----
  const ped = (m.ordenes || []).filter((o) => o.fecha === ayer), totalPed = ped.reduce((t, o) => t + o.total, 0) / 1.4674;
  const bloquePedidos = tarjeta(ped.length
    ? ped.map((o) => linea(esc(o.cliente), esc(o.vendedor), peso(o.total / 1.4674))).join('') + linea('Total antes de impuestos', '', peso(totalPed), true)
    : p('Sin pedidos ayer.'));

  // ---- Needs attention: who is not up to date and what is late, on top ----
  const fuera = filas.filter((f) => !f.ok);
  const atencion = fuera.length || vencidas.length
    ? tarjeta(fuera.map((f, i) => linea(`${esc(f.p)}: CRM no al día`, f.razones.map(esc).join(' · '), '', i === fuera.length - 1 && !vencidas.length)).join('')
      + (vencidas.length ? linea(plural(vencidas.length, 'tarea vencida', 'tareas vencidas'), GENTE.map((p_) => [p_, vencidas.filter((t) => t.persona === p_).length]).filter(([, n]) => n).map(([p_, n]) => `${esc(p_)} ${n}`).join(' · '), '', true) : ''), 'r')
    : tarjeta(p('Todo al día: nadie se atrasó con el CRM y no hay tareas vencidas.', 'tinta'), 'g');

  const titulo = `Spark · ${dia(hoy)}`;
  const asunto = `${titulo}${avisos ? ` · ${plural(avisos, 'aviso', 'avisos')}` : ''}`;
  const nAyer = filas.reduce((t, f) => t + f.ay.length, 0);
  const html = sobre({
    titulo: DIAL(hoy), kicker: 'Resumen del CRM', sub: `Lo que pasó ayer, ${e2(dia(ayer))}.${semanaNueva ? ' Hoy a las 9 pm cierra la semana pasada.' : ''}`,
    preheader: `${plural(nAyer, 'contacto', 'contactos')} ayer · ${ped.length ? `${plural(ped.length, 'pedido', 'pedidos')} por ${peso(totalPed)}` : 'sin pedidos'} · ${avisos ? plural(avisos, 'aviso', 'avisos') : 'todo al día'}`,
    filas: [['Contactos de ayer', String(nAyer), filas.map((f) => `${f.p} ${f.ay.length}`).join(' · '), nAyer ? null : 'a'],
      ['Pedidos de ayer', peso(totalPed), ped.length ? `${plural(ped.length, 'pedido', 'pedidos')}, antes de impuestos.` : 'Ningún pedido.', null],
      ['Avisos', String(avisos), avisos ? 'Abajo, en "Necesita atención".' : 'Nada que atender.', avisos ? 'r' : 'g']],
    cuerpo: logros + seccion('Necesita atención') + atencion + (temp ? seccion('Temperatura del equipo') + temp : '')
      + seccion(semanaNueva ? 'El equipo: la semana que cierra hoy' : 'El equipo esta semana', 'Meta: 30 por semana') + equipo
      + seccion('Contactos de ayer', plural(nAyer, 'contacto', 'contactos')) + (contactosAyer || tarjeta(p('Nadie registró contactos ayer.')))
      + (contactosAyer && sinNada.length ? tarjeta(p(`Sin contactos ayer: ${sinNada.map(esc).join(', ')}.`, 'tinta'), 'a') : '')
      + seccion('Tareas') + bloqueTareas + seccion('Pedidos de ayer') + bloquePedidos,
    boton: ['Abrir Spark', url],
    pie: 'Meta: 6 contactos por día hábil (30 por semana). "CRM al día" es la regla semanal: cada semana que no queda al día el lunes a las 9 pm descuenta 5% de la comisión del mes.<br>Te llega a ti porque estás en Dirección.',
  });
  return { asunto, html, avisos };
}
