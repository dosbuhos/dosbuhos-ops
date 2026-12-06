// "Más": what only an administrator can resolve, the rest of the club's screens, and Equipo
// (who opened the app and who recorded boxes, day by day).
import { esc, fdate, page, staffNames } from './ui.js';
import { addDays, weekdayMon0, localDate } from './schedule.js';
import { buildAlerts } from './alerts.js';
import { whenLocal } from './queue.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const CHEV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const tzOf = (env) => env.TIMEZONE || 'America/Mexico_City';

export async function recordVisit(env, who, day) {
  try {
    await env.DB.prepare(`INSERT INTO visits (who, day) VALUES (?,?) ON CONFLICT(who, day) DO UPDATE SET last_at=datetime('now'), hits=hits+1`).bind(who, day).run();
  } catch { /* the table arrives with migration 0017; a visit must never break a page */ }
}

export function masPage({ env, user, ctx }) {
  const today = ctx.today, names = staffNames(env);
  const alerts = user.isManager ? buildAlerts(ctx, user) : [];
  let sync = null; try { sync = JSON.parse(ctx.settings.last_sync || 'null'); } catch { /* unreadable setting */ }
  const row = (href, title, sub) => `<a class="mrow" href="${href}"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${CHEV}</a>`;
  const body = `<h1>Más</h1>
  ${user.isManager ? `<section class="msec"><div class="msec-h"><h2>Por resolver${alerts.length ? ` · ${alerts.length}` : ''}</h2><span>Solo lo ven administradores</span></div>
    ${alerts.length ? alerts.map(a => `<a class="todo" href="${esc(a.href)}"><b>${esc(a.title)}</b>${a.who ? `<span class="who">${esc(a.who)}</span>` : ''}<span>${esc(a.text)}</span></a>`).join('')
    : '<div class="card empty" style="margin:0"><b>Nada por resolver.</b><br>Stripe al corriente y todos los socios con club.</div>'}</section>` : ''}
  <section class="msec"><div class="msec-h"><h2>El club</h2></div><div class="mlist">
    ${row('/equipo', 'Equipo', 'Quién entra y quién registra')}
    ${row('/calendario', 'Calendario', 'Qué sale cada semana')}
    ${row('/envios', 'Todas las cajas', 'Buscar por socio, pedido o guía')}
    ${row('/clubes', 'Clubes y cajas', 'Qué botellas lleva cada caja')}
    ${user.isManager ? '' : row('/avisos', 'Avisos', 'Pagos y socios por revisar')}
    ${row('/preguntar', 'Asistente', 'Pregunta sobre socios y cajas')}
  </div></section>
  ${user.isManager ? `<section class="msec"><div class="msec-h"><h2>Administración</h2></div><div class="mlist">
    ${row('/ajustes', 'Stripe y ajustes', sync ? (sync.ok ? `Leído ${esc(whenLocal(String(sync.at).slice(0, 19).replace('T', ' '), today, tzOf(env)))} · ${plural(sync.subscriptions, 'suscripción', 'suscripciones')}` : 'La última lectura de Stripe falló') : 'Stripe aún no se ha leído')}
    ${row('/conciliar', 'Conciliar Stripe', 'Qué producto de Stripe es cada club')}
    ${row('/actividad', 'Actividad', 'Cada cambio, con quién lo hizo')}
    ${row('/ajustes/beneficios', 'Beneficios por club', 'Descuentos, catas y accesos')}
    ${row('/exportar.json', 'Descargar todo', 'Socios, cajas e historial en un archivo')}
  </div></section>` : ''}
  <section class="msec"><div class="msec-h"><h2>Tu cuenta</h2></div><div class="mlist">
    <a class="mrow" href="/auth/salir"><span><b>Cerrar sesión</b><small>${esc(names(user.email))} · ${esc(user.email)}</small></span>${CHEV}</a></div></section>
  ${MCSS}`;
  return page({ title: 'Más', body, user, env, tab: 'mas', alerts: user.isManager ? alerts.length : null });
}

export async function equipoData(env, today) {
  const from = addDays(today, -weekdayMon0(today) - 28); // Monday five weeks back
  const [visits, records, lastRec, lastVisit, firstVisit] = (await env.DB.batch([
    env.DB.prepare('SELECT who, day FROM visits WHERE day >= ?').bind(from),
    env.DB.prepare(`SELECT who, at FROM audit_log WHERE entity='fulfillment' AND who != 'cron' AND at >= ?`).bind(addDays(from, -1) + ' 00:00:00'),
    env.DB.prepare(`SELECT who, MAX(at) AS at FROM audit_log WHERE entity='fulfillment' GROUP BY who`),
    env.DB.prepare('SELECT who, MAX(last_at) AS at FROM visits GROUP BY who'),
    env.DB.prepare('SELECT MIN(day) AS day FROM visits'),
  ])).map(r => r.results);
  return { from, visits, records, lastRec, lastVisit, firstVisit: firstVisit[0]?.day || null };
}

export function equipoPage({ env, user, today, data }) {
  const names = staffNames(env), tz = tzOf(env);
  const admins = new Set(String(env.ADMIN_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean));
  // Staff first, administrators after: the people who hand over boxes are the ones to look at.
  const emails = [...new Set([env.ALLOWED_EMAILS, env.ADMIN_EMAILS].join(',').toLowerCase().split(',').map(s => s.trim()).filter(Boolean))].sort((a, b) => admins.has(a) - admins.has(b));
  const when = (at) => whenLocal(at, today, tz).replace(' a las ', ', ');
  // One card per person: two accounts with the same display name are the same person.
  const people = new Map();
  const person = (who) => { const n = names(who); if (!people.has(n)) people.set(n, { name: n, visits: new Set(), recs: new Map(), lastRec: null, lastVisit: null }); return people.get(n); };
  emails.forEach(person);
  const known = new Set(emails);
  for (const v of data.visits) if (known.has(String(v.who).toLowerCase())) person(v.who).visits.add(v.day);
  for (const r of data.records) {
    if (!known.has(String(r.who).toLowerCase())) continue;
    const day = localDate(new Date(String(r.at).replace(' ', 'T') + 'Z'), tz);
    if (day >= data.from) { const p = person(r.who); p.recs.set(day, (p.recs.get(day) || 0) + 1); }
  }
  for (const r of data.lastRec) if (known.has(String(r.who).toLowerCase())) { const p = person(r.who); if (!p.lastRec || r.at > p.lastRec) p.lastRec = r.at; }
  for (const r of data.lastVisit) if (known.has(String(r.who).toLowerCase())) { const p = person(r.who); if (!p.lastVisit || r.at > p.lastVisit) p.lastVisit = r.at; }
  const days = Array.from({ length: 35 }, (_, i) => addDays(data.from, i));
  const total = [...people.values()].reduce((a, p) => a + [...p.recs.values()].reduce((x, y) => x + y, 0), 0);
  const card = (p) => {
    const n = [...p.recs.values()].reduce((x, y) => x + y, 0);
    const grid = days.map(d => {
      const k = d > today ? 'fut' : p.recs.has(d) ? 'rec' : p.visits.has(d) ? 'vis' : '';
      const label = `${fdate(d, today)}: ${p.recs.has(d) ? plural(p.recs.get(d), 'registro', 'registros') : p.visits.has(d) ? 'entró sin registrar' : d > today ? '' : 'sin actividad'}`;
      return `<i class="${k}${d === today ? ' hoy' : ''}" title="${esc(label)}"></i>`;
    }).join('');
    return `<article class="pcard">
      <div class="pc-top"><span class="pc-av">${esc(p.name.charAt(0).toUpperCase())}</span><b>${esc(p.name)}</b></div>
      <div class="pc-info">
        <b>${n ? `${plural(n, 'registro', 'registros')} en ${plural(p.recs.size, 'día', 'días')}` : 'Ningún registro en 5 semanas'}</b>
        <span>${p.lastVisit ? `Última visita: ${esc(when(p.lastVisit))}` : 'Sin visitas desde que se cuentan'}</span>
        <span>${p.lastRec ? `Último registro: ${esc(when(p.lastRec))}` : 'Nunca ha registrado una caja'}</span>
      </div>
      <div class="pc-grid" role="img" aria-label="Actividad de ${esc(p.name)} en las últimas cinco semanas: ${plural(p.recs.size, 'día con registros', 'días con registros')}, ${plural([...p.visits].filter(d => !p.recs.has(d)).length, 'día de visita sin registro', 'días de visita sin registro')}"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>${grid}</div>
    </article>`;
  };
  const body = `<p><a href="/mas">← Más</a></p><h1>Equipo</h1>
  <p class="eq-sum">Últimas 5 semanas: ${total ? `<b>${plural(total, 'registro', 'registros')}</b> en las cajas.` : 'nadie ha registrado cajas.'}</p>
  ${[...people.values()].map(card).join('')}
  <p class="eq-leg"><span><i class="rec"></i>Registró cajas</span><span><i class="vis"></i>Entró sin registrar</span><span><i class="hoy"></i>Hoy</span></p>
  <p class="small muted">${data.firstVisit ? `Las visitas se cuentan desde el ${esc(fdate(data.firstVisit, today, { weekday: false }).toLowerCase())}.` : 'Las visitas se empiezan a contar hoy.'} Los registros vienen del historial de cambios, con la cuenta de Google de cada quien.${user.isManager ? ' <a href="/actividad">Ver cada cambio</a>' : ''}</p>
  ${MCSS}`;
  return page({ title: 'Equipo', body, user, env, tab: 'mas' });
}

const MCSS = `<style>
.msec{margin:0 0 20px}.msec-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:0 4px;margin:0 0 8px}
.msec-h h2{margin:0;font-size:15px;font-weight:800}.msec-h span{font-size:13px;color:var(--muted)}
.mlist{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.mrow{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:8px 12px 8px 16px;color:var(--ink);text-decoration:none}
.mrow+.mrow{border-top:1px solid var(--line)}.mrow b{display:block;font-size:15px;font-weight:700}.mrow small{display:block;font-size:13px;color:var(--muted);overflow-wrap:anywhere}.mrow svg{flex:none;color:var(--muted)}
.todo{display:flex;flex-direction:column;gap:3px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin:0 0 8px;color:var(--ink);text-decoration:none}
.todo b{font-size:16px;font-weight:800;line-height:1.25}.todo .who{font-size:15px;font-weight:700}.todo span{font-size:14px;line-height:1.45;color:var(--muted)}.todo .who{color:var(--ink)}
.eq-sum{margin:0 0 14px;font-size:14.5px;color:var(--muted)}.eq-sum b{color:var(--ink)}
.pcard{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"top grid" "info grid";gap:6px 14px;align-items:start;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin:0 0 10px}
.pc-top{grid-area:top;display:flex;align-items:center;gap:10px;font-size:18px}.pc-av{width:36px;height:36px;border-radius:50%;background:var(--wine-soft);color:var(--wine);display:grid;place-items:center;font-size:15px;font-weight:800;flex:none}
.pc-info{grid-area:info;display:flex;flex-direction:column;gap:2px;font-size:13.5px;line-height:1.4;color:var(--muted)}.pc-info b{font-size:15px;color:var(--ink)}
.pc-grid{grid-area:grid;display:grid;grid-template-columns:repeat(7,14px);gap:4px}.pc-grid span{font-size:10px;font-weight:700;color:var(--muted);text-align:center}
.pc-grid i,.eq-leg i{display:block;width:14px;height:14px;border-radius:4px;background:var(--grey-soft)}
.pc-grid i.rec,.eq-leg i.rec{background:var(--wine)}.pc-grid i.vis,.eq-leg i.vis{background:color-mix(in srgb,var(--wine) 35%,var(--card))}.pc-grid i.fut{background:none}
.pc-grid i.hoy,.eq-leg i.hoy{box-shadow:inset 0 0 0 1.5px var(--ink)}
.eq-leg{display:flex;flex-wrap:wrap;gap:6px 16px;margin:12px 4px;font-size:13px;color:var(--muted)}.eq-leg span{display:inline-flex;align-items:center;gap:6px}
</style>`;
