// Avisos: everything that needs a person's attention but isn't a box to hand over.
// Collected in one place (bell in the top bar) instead of stacked on top of the work screens.
import { esc, page } from './ui.js';
import { allOccurrences } from './data.js';
import { billingIssues } from './billing.js';
import { addDays } from './schedule.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function buildAlerts(ctx, user) {
  const today = ctx.today;
  const { occ, unmapped } = allOccurrences(ctx, addDays(today, 31));
  const out = [];
  const blocked = occ.filter(o => o.state === 'payment_blocked');
  if (blocked.length) out.push({ tone: 'red', title: `${plural(blocked.length, 'caja bloqueada', 'cajas bloqueadas')} por pago`, text: 'No entregar hasta confirmar el pago en Stripe.', href: '/envios?f=cobro' });
  for (const i of billingIssues(ctx)) out.push({ tone: i.tone === 'red' ? 'red' : 'amber', title: i.title, who: i.sub.member_name, text: i.detail, href: `/socio/${i.sub.member_id}#membresia` });
  // The home asks which club they belong to; anyone on the team can answer there.
  const outside = [...new Set(unmapped.map(s => s.member_name))];
  if (outside.length) out.push({ tone: 'red', title: `${plural(outside.length, 'socio', 'socios')} sin club asignado`, text: `Sus cajas no aparecen en la lista hasta elegir su club: ${outside.join(', ')}.`, href: '/#fuera' });
  // Recorded as gone but with no day: the member's history has a hole until someone fills it in.
  const noDate = occ.filter(o => o.state === 'done' && !o.f?.done_on);
  if (noDate.length) out.push({ tone: 'amber', title: `${plural(noDate.length, 'caja entregada sin fecha', 'cajas entregadas sin fecha')}`, text: `Falta el día en que salió: ${noDate.map(o => `${o.sub.member_name}, caja ${o.n}`).join('; ')}.`, href: `/envio/${noDate[0].subId}/${noDate[0].k}` });
  const due = occ.filter(o => o.state === 'held' && o.holdReleaseDue);
  if (due.length) out.push({ tone: 'amber', title: `${plural(due.length, 'resguardo', 'resguardos')} con fecha cumplida`, text: 'Coordinar retiro o envío con el socio.', href: '/envios?f=resguardo' });
  const sync = ctx.settings.last_sync ? JSON.parse(ctx.settings.last_sync) : null;
  if (user.isManager && sync && !sync.ok) out.push({ tone: 'amber', title: 'Stripe no se sincronizó', text: sync.error || 'La última sincronización falló.', href: '/ajustes' });
  return out;
}

export function alertsPage({ env, user, ctx }) {
  const list = buildAlerts(ctx, user);
  const red = list.filter(a => a.tone === 'red'), amber = list.filter(a => a.tone !== 'red');
  const item = (a) => `<a class="avi ${a.tone}" href="${esc(a.href)}"><b>${esc(a.title)}</b>${a.who ? `<span class="who">${esc(a.who)}</span>` : ''}<span>${esc(a.text)}</span></a>`;
  const body = `
  <p><a href="/mas">← Más</a></p><h1>Avisos</h1>
  ${list.length ? `${red.length ? `<h2 class="qh">Importante <span class="n">${red.length}</span></h2>${red.map(item).join('')}` : ''}
    ${amber.length ? `<h2 class="qh">Para revisar <span class="n">${amber.length}</span></h2>${amber.map(item).join('')}` : ''}`
    : '<div class="card empty"><b>Sin avisos.</b><br>Todo sincronizado y sin pagos pendientes.</div>'}
  <p class="small muted">Los avisos se actualizan solos cuando se resuelve el problema.</p>
  <style>.avi{display:flex;flex-direction:column;gap:2px;padding:12px 14px;border-radius:12px;margin:8px 0;text-decoration:none;min-height:56px}
  .avi.red{background:var(--red-soft);color:var(--red)}.avi.amber{background:var(--amber-soft);color:var(--amber)}.avi span{font-size:14px;color:var(--ink)}.avi .who{font-weight:700;font-size:15px}
  .qh{display:flex;align-items:baseline;gap:8px;font-size:15px;font-weight:800;margin:18px 0 6px}.qh .n{font-size:13px;color:var(--muted)}</style>`;
  return page({ title: 'Avisos', body, user, env, alerts: list.length, alertsRed: red.length });
}
