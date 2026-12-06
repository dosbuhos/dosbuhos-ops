// Home ("Cajas") and the box row used wherever a box is listed.
// Stripe says whether a box is paid; staff answer what happened to it: it left, it is held at the winery for the
// member, or why it has not gone out. One row per box, one button, one sheet.
import { esc, fdate, page, money, cadenceLabel, MESES, staffNames } from './ui.js';
import { addDays, daysBetween, weekdayMon0 } from './schedule.js';
import { allOccurrences } from './data.js';
import { recordedPending } from './visibility.js';
import { buildAlerts } from './alerts.js';
import { clubByRule, billMonths } from './stripe.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const shipHref = (o) => `/envio/${o.subId}/${o.k}`;
const short = (d, today) => fdate(d, today, { weekday: false }).toLowerCase();
const sortEff = (a, b) => a.eff.localeCompare(b.eff) || a.sub.member_name.localeCompare(b.sub.member_name, 'es');
const BLOCKED = ['payment_contact', 'payment_blocked', 'suspended'];
const pastDue = (o) => o.state === 'overdue' || o.state === 'exception';

// Stripe attached a paid invoice to this box.
export const isPaid = (o) => !!(o.f?.stripe_invoice_id && o.f?.paid_on);
// Membership billed outside Stripe: there is no invoice to wait for.
export const isManual = (o) => !o.sub.stripe_subscription_id;
// Staff owe an answer: the date passed, the box is paid (or billed by hand), and it has neither left nor been put on hold.
export const isLate = (o) => pastDue(o) && (isPaid(o) || isManual(o));
// The date passed but Stripe shows no payment for the box, or the membership is stopped for payment.
export const isUnpaid = (o, today) => (pastDue(o) && !isPaid(o) && !isManual(o)) || (BLOCKED.includes(o.state) && o.eff <= today);
// Past date, nobody recorded anything: it may already have left.
export const unconfirmed = (o) => o.state === 'overdue' && !recordedPending(o);

const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const CROSS = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const CHEV = '<svg class="bx-chev" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

// What Stripe says about this box. `kind` drives the colour and the icon: a green check only when the charge went
// through, a red cross when the date passed with no payment or the membership is stopped for payment. Never yellow:
// yellow means the box is held at the winery.
export function payInfo(o, today) {
  const f = o.f || {};
  if (isPaid(o)) return { kind: 'paid', text: `Pagada ${short(f.paid_on, today)}` };
  if (o.state === 'suspended') return { kind: 'nopay', text: 'Membresía suspendida' };
  if (o.state === 'payment_blocked') return { kind: 'nopay', text: 'Bloqueada por pago' };
  if (isManual(o)) return { kind: 'plain', text: 'Cobro manual' };
  if (o.state === 'upcoming' || o.state === 'today' || o.state === 'held' && o.eff >= today) return { kind: 'plain', text: 'Cobro por venir' };
  return { kind: 'nopay', text: 'Sin pago en Stripe' };
}
const tag = (p) => `<span class="tag ${p.kind}">${p.kind === 'paid' ? CHECK : p.kind === 'nopay' ? CROSS : ''}${esc(p.text)}</span>`;

// What staff have said about a box whose date passed.
function answer(o) {
  if (o.status === 'ready') return { kind: 'plain', text: 'Lista para salir' };
  if (o.status === 'exception') return { kind: 'warn', text: 'Con un problema' };
  if (o.status === 'needs_prep' || o.f?.delayed_until) return { kind: 'plain', text: 'No ha salido' };
  return { kind: 'none', text: 'Sin respuesta' };
}

const whenNote = (at, today) => { const d = String(at || '').slice(0, 10); return /^\d{4}-\d\d-\d\d$/.test(d) ? short(d, today) : ''; };

// One box. The row opens the box; the button opens the sheet.
// opts: back (where to return after saving), names (email → display name), club (show the club name; default true)
export function qrow(o, today, { back = '/', names = (x) => x } = {}) {
  const s = o.sub, f = o.f || {};
  const blocked = BLOCKED.includes(o.state), late = pastDue(o), unpaid = isUnpaid(o, today);
  const days = daysBetween(o.eff, today);
  const pay = payInfo(o, today);
  const ship = s.delivery_pref === 'envio';
  let lead, tone = '', tags = [tag(pay)], right = '';
  if (o.state === 'done') {
    lead = `<span class="bx-ok">${CHECK}</span>`; tone = 'done'; tags = [];
    const how = f.status === 'shipped' || f.status === 'delivered' ? 'Enviada' : f.method === 'signup' ? 'Se la llevó al inscribirse' : 'Recogida';
    right = `<span class="bx-side"><b>${esc(f.done_on ? (daysBetween(f.done_on, today) === 0 ? 'hoy' : daysBetween(f.done_on, today) === 1 ? 'ayer' : short(f.done_on, today)) : 'sin fecha')}</b><small>${esc(names(f.updated_by || f.handled_by || ''))}</small></span>`;
    tags.push(`<span class="tag plain">${esc(how)}</span>`);
  } else if (o.state === 'held') {
    lead = '<span class="bx-lead hold"><b>En</b><small>bodega</small></span>'; tone = 'hold';
    tags.push(`<span class="tag ${o.holdReleaseDue ? 'warn' : 'hold'}">${o.holdReleaseDue ? 'Fecha de resguardo cumplida' : f.hold_until ? `En resguardo hasta el ${esc(short(f.hold_until, today))}` : 'En resguardo en bodega'}</span>`);
  } else if (late || (blocked && days > 0)) {
    lead = `<span class="bx-lead ${unpaid ? 'mute' : 'late'}"><b>${days}</b><small>${days === 1 ? 'día' : 'días'}</small></span>`; tone = unpaid ? 'unpaid' : 'late';
    if (!unpaid && answer(o).kind !== 'none') tags.push(tag(answer(o)));
  } else if (o.state === 'today' || (blocked && days === 0)) {
    lead = `<span class="bx-lead now"><b class="w">Hoy</b><small>${esc(short(o.eff, today))}</small></span>`; tone = 'now';
  } else {
    const [d, mon] = short(o.eff, today).split(' ');
    lead = `<span class="bx-lead"><b>${esc(d)}</b><small>${esc(mon)}</small></span>`; tags = [];
    right = `<span class="bx-side"><small>${days === -1 ? 'mañana' : `en ${-days} días`}</small></span>`;
    if (o.delayed) tags.push('<span class="tag plain">Aplazada</span>');
  }
  if (ship && o.state !== 'done') tags.push('<span class="tag plain">Envío a domicilio</span>');
  if (o.missingAllocation && o.state !== 'upcoming') tags.push('<span class="tag warn">Falta definir botellas</span>');
  const noteText = o.state === 'held' ? (f.note || f.hold_reason) : f.note;
  const noteBy = f.note && f.note_by ? `${names(f.note_by)}${whenNote(f.note_at, today) ? ', ' + whenNote(f.note_at, today) : ''}` : '';
  const note = noteText ? `<span class="bx-note">${esc(noteText)}${noteBy ? ` <i>${esc(noteBy)}</i>` : ''}</span>` : '';
  const follow = unpaid && s.payment_followup_reason && !f.note ? `<span class="bx-note follow">${esc(s.payment_followup_reason)}</span>` : '';
  // The sheet reads everything it needs from the button.
  const mode = unpaid || blocked ? 'nota' : (late || o.state === 'today' || o.state === 'held') ? 'full' : null;
  const data = mode ? ` data-u="${shipHref(o)}/actualizar" data-v="${f.version || 0}" data-back="${esc(back)}" data-mode="${mode}" data-name="${esc(s.member_name)}" data-box="Caja ${o.n} · ${esc(o.club.name)}" data-eff="${esc(o.eff)}" data-efft="${esc(short(o.eff, today))}" data-late="${days}" data-ship="${ship ? 1 : 0}" data-first="${o.k === 1 ? 1 : 0}" data-held="${o.state === 'held' ? 1 : 0}" data-until="${esc(f.hold_until || '')}" data-pay="${esc(pay.text)}" data-payk="${pay.kind}" data-note="${esc(noteText || '')}" data-full="${shipHref(o)}"` : '';
  const btn = mode ? `<button type="button" class="bx-go${mode === 'nota' ? ' quiet' : ''}"${data} aria-label="${mode === 'nota' ? 'Nota' : 'Actualizar'}: ${esc(s.member_name)}, caja ${o.n}">${mode === 'nota' ? 'Nota' : 'Actualizar'}</button>` : (right || CHEV);
  return `<article class="bx ${tone}" id="e${o.subId}-${o.k}">
    <a class="bx-main" href="${shipHref(o)}">${lead}<span class="bx-body"><span class="bx-name">${esc(s.member_name)}</span><span class="bx-meta">Caja ${o.n} · ${esc(o.club.name)}</span>${tags.length ? `<span class="bx-tags">${tags.join('')}</span>` : ''}${note}${follow}</span></a>${btn}
  </article>`;
}

// ---------- the sheet: one answer per box ----------
export const sheet = (today) => `<dialog id="sheet" class="sheet" data-today="${today}" aria-labelledby="sh-name"><form method="post" novalidate>
  <input type="hidden" name="version"><input type="hidden" name="back" value="/">
  <div class="sh-head"><div><h2 id="sh-name"></h2><p id="sh-box"></p></div><button type="button" class="sh-x" aria-label="Cerrar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <p><span id="sh-pay" class="tag"></span></p>
  <fieldset id="sh-que"><legend>¿Qué pasó con esta caja?</legend>
    <label class="opt"><input type="radio" name="que" value="salio"><span><b>Ya salió</b><small>La recogieron o se envió</small></span></label>
    <label class="opt"><input type="radio" name="que" value="bodega"><span><b>Está en resguardo en bodega</b><small>Guardada para el socio hasta que venga o pida envío</small></span></label>
    <label class="opt"><input type="radio" name="que" value="pendiente"><span><b>No ha salido</b><small>Cuéntanos por qué</small></span></label>
    <input type="radio" name="que" value="nota" hidden>
  </fieldset>
  <div data-for="salio" hidden>
    <fieldset><legend>¿Cómo salió?</legend><div class="seg">
      <label><input type="radio" name="como" value="pickup"><span>La recogió</span></label>
      <label><input type="radio" name="como" value="courier"><span>Se envió</span></label>
      <label id="sh-first" hidden><input type="radio" name="como" value="signup"><span>Al inscribirse</span></label></div></fieldset>
    <fieldset><legend>¿Qué día?</legend><div class="seg">
      <label><input type="radio" name="dia" value="hoy"><span>Hoy<small>${esc(short(today, today))}</small></span></label>
      <label id="sh-prev"><input type="radio" name="dia" value="prev"><span>Su fecha<small id="sh-prevd"></small></span></label>
      <label><input type="radio" name="dia" value="otro"><span>Otro día<small>elegir</small></span></label></div>
      <input type="date" name="done_on" id="sh-date" max="${today}" aria-label="Fecha en que salió" hidden></fieldset>
    <label id="sh-ship" hidden>Guía de paquetería (opcional)<input name="tracking" maxlength="80" placeholder="Paquetexpress 9131254036872" autocomplete="off"></label>
  </div>
  <div data-for="bodega" hidden><label>¿Hasta cuándo se guarda? (opcional)<input type="date" name="hold_until" min="${today}"></label></div>
  <label><span id="sh-note-lab">Nota (opcional)</span><textarea name="note" rows="2" maxlength="500" placeholder="Ej. está de viaje, viene por ella el sábado"></textarea></label>
  <p class="sh-err" id="sh-err" role="alert" hidden></p>
  <button class="btn" id="sh-save">Guardar</button>
  <p class="sh-foot"><a id="sh-full" href="/">Abrir la caja completa</a> para botellas, foto o pedido de Zoho.</p>
</form></dialog>
<script>(()=>{const d=document.getElementById('sheet');if(!d)return;if(!d.showModal){document.addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(b)location.href=b.dataset.full});return}const f=d.querySelector('form'),$=s=>d.querySelector(s),today=d.dataset.today;
const show=()=>{const q=f.que.value,nota=f.dataset.mode==='nota';
d.querySelectorAll('[data-for]').forEach(p=>p.hidden=p.dataset.for!==q);
$('#sh-date').hidden=f.dia.value!=='otro';$('#sh-ship').hidden=f.como.value!=='courier';
$('#sh-note-lab').textContent=q==='pendiente'?'¿Por qué no ha salido?':nota?'Nota para el equipo':'Nota (opcional)';
$('#sh-save').textContent=q==='salio'?(f.como.value==='courier'?'Guardar envío':'Guardar entrega'):nota?'Guardar nota':'Guardar'};
document.addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(!b)return;const x=b.dataset;f.reset();delete f.dataset.busy;
f.action=x.u;f.version.value=x.v;f.back.value=x.back||'/';f.dataset.mode=x.mode;f.dataset.eff=x.eff;
$('#sh-name').textContent=x.name;$('#sh-box').textContent=x.box;const p=$('#sh-pay'),t=b.closest('.bx')&&b.closest('.bx').querySelector('.bx-tags .tag');if(t&&t.textContent===x.pay)p.innerHTML=t.innerHTML;else p.textContent=x.pay;p.className='tag '+x.payk;
$('#sh-que').hidden=x.mode==='nota';$('#sh-prev').hidden=!(x.eff<today);$('#sh-prevd').textContent=x.efft;$('#sh-first').hidden=x.first!=='1';
f.note.value=x.note||'';f.hold_until.value=x.until&&x.until>=today?x.until:'';f.como.value=x.ship==='1'?'courier':'pickup';
if(x.mode==='nota')f.que.value='nota';else if(x.held==='1')f.que.value='bodega';else if(+x.late<=3){f.que.value='salio';f.dia.value='hoy'}
$('#sh-full').href=x.full;$('#sh-err').hidden=true;const s=$('#sh-save');s.disabled=false;show();d.showModal()});
f.addEventListener('change',show);$('.sh-x').addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d)d.close()});
f.addEventListener('submit',e=>{const q=f.que.value,err=m=>{e.preventDefault();e.stopImmediatePropagation();const n=$('#sh-err');n.textContent=m;n.hidden=false};
if(!q)return err('Elige qué pasó con la caja.');
if(q==='salio'){const dia=f.dia.value;if(!dia)return err('Elige qué día salió.');if(dia==='hoy')f.done_on.value=today;if(dia==='prev')f.done_on.value=f.dataset.eff;if(!f.done_on.value)return err('Elige la fecha en que salió.')}
if(q==='pendiente'&&!f.note.value.trim())return err('Escribe por qué no ha salido.')})})();</script>`;

// "✓ Guardado" bar after a save, with undo.
export function savedBar(okAudit) {
  if (!okAudit) return '';
  const after = okAudit.after_json ? JSON.parse(okAudit.after_json) : {};
  const a = String(okAudit.action || '');
  const what = a.startsWith('nota') ? 'nota guardada' : a.startsWith('no ha salido') ? 'anotado que no ha salido'
    : after.status === 'held' ? 'en resguardo en bodega' : after.status === 'shipped' ? 'enviada' : after.status === 'handed' ? 'entregada'
    : after.status === 'delivered' ? 'recibida' : after.status === 'needs_prep' ? 'en preparación' : after.status === 'ready' ? 'lista' : after.status === 'skipped' ? 'omitida' : 'actualizada';
  const [subId, k] = String(okAudit.entity_id).split(':');
  return `<div class="saved" role="status"><span><b>${esc(okAudit.member_name || 'Caja')}, caja ${esc(okAudit.n || k)}:</b> ${esc(what)}. <a href="/envio/${esc(subId)}/${esc(k)}">Ver caja</a></span>
  <form method="post" action="/deshacer/${okAudit.id}"><button>Deshacer</button></form></div>`;
}

// ---------- fuera de la lista: members whose Stripe product has no club yet ----------
// The app places a product by itself when its name and billing rhythm point to one club (stripe.js clubByRule).
// What reaches this card is what it could not place: anyone on the team picks the club from the list, one tap.
const andList = (names, max = 4) => {
  const n = names.length > max ? [...names.slice(0, max - 1), `${names.length - max + 1} más`] : names;
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0] || '';
};
const rhythm = (s) => { const m = billMonths(s); return m ? `cobro ${cadenceLabel(m)}` : s.billing_interval === 'week' ? 'cobro semanal' : ''; };
// Staff see the billing rhythm, which is what tells the clubs apart; the amount is for administrators (UX.md: no money in notices staff see).
const priceLine = (s, withMoney) => [withMoney && s.price_amount != null ? money(s.price_amount, s.price_currency) : '', rhythm(s)].filter(Boolean).join(' con ').replace(/^cobro /, 'con cobro ');
export function askClub(unmapped, ctx, user) {
  const clubs = [...ctx.clubs.values()], groups = new Map();
  for (const s of unmapped) { const key = s.stripe_product_id || `sub${s.id}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(s); }
  return [...groups.values()].map((subs) => {
    const pid = subs[0].stripe_product_id, names = andList([...new Set(subs.map(s => s.member_name))]);
    if (!pid) return `<div class="ask-c"><p class="ask-who">${esc(names)}</p><p class="ask-p">Su membresía no tiene club. <a href="/socio/${subs[0].member_id}#membresia">Abrir su ficha</a></p></div>`;
    const prices = [...new Set(subs.map(s => priceLine(s, user.isManager)).filter(Boolean))];
    const { club: hint, why } = clubByRule(subs[0].product_name, subs, clubs);
    const reason = why === 'name' ? 'El nombre del producto no dice de qué club es.'
      : why === 'rhythm' ? `El nombre dice ${hint.name}, pero el ${rhythm(subs.find(s => billMonths(s) !== hint.cadence_months)) || 'cobro'} no coincide: ese club es ${cadenceLabel(hint.cadence_months)}.`
      : subs[0].product_relevance === 'review' ? 'Está marcado para que lo decida una persona.' : '';
    return `<div class="ask-c" id="p-${esc(pid)}">
      <p class="ask-who">${esc(names)}</p>
      <p class="ask-p">Suscripción en Stripe: <b>${esc(subs[0].product_name || 'producto sin nombre')}</b>${prices.length ? `, ${esc(prices.slice(0, 2).join(' y '))}` : ''}.</p>
      <p class="ask-p">Sus cajas no aparecen en la lista hasta elegir su club.${reason ? ` ${esc(reason)}` : ''}</p>
      <details class="ask-pick"><summary>Elegir club</summary>
        <form method="post" action="/conciliar/${esc(pid)}"><input type="hidden" name="back" value="/">
          ${clubs.map(c => `<button name="club_id" value="${c.id}"><span><b>${esc(c.name)}</b><small>${c.bottles} botellas · ${esc(cadenceLabel(c.cadence_months))}</small></span>${hint && hint.id === c.id ? '<i class="tag plain">Lo dice el nombre</i>' : ''}</button>`).join('')}
        </form></details>
      <p class="ask-foot">${user.isManager ? `¿No es del club de vinos? <a href="/conciliar#p-${esc(pid)}">Márcalo en Conciliar Stripe</a>.` : 'Si no es del club de vinos, avísale a un administrador.'}</p>
    </div>`;
  }).join('');
}

// The whole notice. Like every notice (UX.md §6) it can be hidden until tomorrow on this device; a hidden one stays
// counted in one line, so the list never looks complete while members are outside it.
const CLOSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
function outsideSection(unmapped, ctx, user) {
  const n = new Set(unmapped.map(s => s.member_id)).size;
  return `<section class="hs ask" id="fuera" aria-label="Fuera de la lista" data-day="${esc(ctx.today)}">
    <div class="hs-h"><h2>Fuera de la lista</h2><div class="ask-r"><span>${plural(n, 'socio', 'socios')}</span><button type="button" class="ask-x" aria-label="Ocultar hasta mañana" title="Ocultar hasta mañana">${CLOSE}</button></div></div>
    ${askClub(unmapped, ctx, user)}
    <p class="ask-hid"><span><b>${plural(n, 'socio sigue', 'socios siguen')} fuera de la lista</b>, oculto hasta mañana.</span><button type="button" class="ask-show">Ver</button></p>
  </section>
  <script>(()=>{const s=document.getElementById('fuera'),K='puntual-fuera',day=s.dataset.day;let v=null;try{v=localStorage.getItem(K)}catch(e){}
  const set=h=>s.classList.toggle('hid',h);set(v===day&&location.hash!=='#fuera');
  s.querySelector('.ask-x').addEventListener('click',()=>{try{localStorage.setItem(K,day)}catch(e){}set(true)});
  s.querySelector('.ask-show').addEventListener('click',()=>{try{localStorage.removeItem(K)}catch(e){}set(false)})})();</script>`;
}

// Toast after someone picked a club on that card, with undo.
export function clubBar(okClub) {
  if (!okClub) return '';
  return `<div class="saved" role="status"><span><b>${esc(andList(okClub.names) || 'Socios')}:</b> ${esc(okClub.club)}. Sus cajas ya están en la lista.</span>
  <form method="post" action="/deshacer/${okClub.id}"><button>Deshacer</button></form></div>`;
}

// "ayer a las 5:22 pm" for an audit timestamp (UTC 'YYYY-MM-DD HH:MM:SS').
export function whenLocal(at, today, tz = 'America/Mexico_City') {
  const d = new Date(String(at || '').replace(' ', 'T') + 'Z');
  if (isNaN(d)) return '';
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(d).map(x => [x.type, x.value]));
  const n = daysBetween(day, today);
  return `${n === 0 ? 'hoy' : n === 1 ? 'ayer' : 'el ' + short(day, today)} a las ${p.hour}:${p.minute} ${String(p.dayPeriod || '').toLowerCase()}`.trim();
}

// ---------- home: where are we behind ----------
export function queuePage({ env, user, ctx, url, okAudit, okClub = null, last = null }) {
  const today = ctx.today, names = staffNames(env);
  const { occ, unmapped } = allOccurrences(ctx, addDays(today, 400));
  const late = occ.filter(isLate).sort(sortEff);
  const unpaid = occ.filter(o => isUnpaid(o, today)).sort(sortEff);
  const now = occ.filter(o => o.state === 'today').sort(sortEff);
  const held = occ.filter(o => o.state === 'held').sort(sortEff);
  const upcoming = occ.filter(o => o.state === 'upcoming').sort(sortEff);
  const soon = upcoming.filter(o => o.eff <= addDays(today, 21));
  const laterBy = new Map();
  for (const o of upcoming.filter(o => o.eff > addDays(today, 21) && o.eff <= addDays(today, 130))) { const key = o.eff.slice(0, 7); laterBy.set(key, (laterBy.get(key) || 0) + 1); }
  const weekStart = addDays(today, -weekdayMon0(today));
  const recent = occ.filter(o => o.state === 'done' && (o.f?.done_on || '') >= weekStart).sort((a, b) => (b.f.done_on || '').localeCompare(a.f.done_on || '') || a.sub.member_name.localeCompare(b.sub.member_name, 'es'));
  const rows = (list) => list.map(o => qrow(o, today, { back: '/', names })).join('');
  const lateMembers = new Set(late.map(o => o.sub.member_id)).size;
  const noAnswer = late.filter(o => answer(o).kind === 'none').length;
  const oldest = late.length ? daysBetween(late[0].eff, today) : 0;
  const allStripe = late.every(isPaid);

  const tone = late.length ? 'late' : now.length ? 'now' : 'ok';
  const next = upcoming[0];
  const heroHtml = tone === 'late' ? `
    <div class="big"><b>${late.length}</b><div><h1>${late.length === 1 ? 'caja atrasada' : 'cajas atrasadas'}</h1><span class="sub">de ${plural(lateMembers, 'socio', 'socios')}</span></div></div>
    <p>La más vieja lleva <b>${plural(oldest, 'día', 'días')}</b>. ${allStripe ? (late.length === 1 ? 'Está pagada' : 'Todas están pagadas') : `${late.filter(isPaid).length} de ${late.length} están pagadas en Stripe`}: cuéntanos qué pasó con ${late.length === 1 ? 'ella' : 'cada una'}.</p>`
    : tone === 'now' ? `
    <div class="big"><b>${now.length}</b><div><h1>${now.length === 1 ? 'caja sale hoy' : 'cajas salen hoy'}</h1><span class="sub">Sin atrasos</span></div></div>
    <p>${now.length === 1 ? `${esc(now[0].sub.member_name)}, caja ${now[0].n}. Es la única pendiente.` : 'Regístralas en cuanto salgan.'}</p>`
    : `
    <div class="big ok"><span class="okmark"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div><h1 class="xl">Al día</h1><span class="sub">Todas las cajas pagadas ya salieron</span></div></div>
    <p>${next ? `La próxima sale ${daysBetween(today, next.eff) === 1 ? 'mañana' : 'el ' + esc(short(next.eff, today))}: <b>${esc(next.sub.member_name)}</b>, caja ${next.n}.` : 'No hay cajas programadas todavía.'}</p>`;

  const sec = (id, title, right, inner, cls = '') => `<section class="hs ${cls}" id="${id}" aria-label="${esc(title)}"><div class="hs-h"><h2>${title}</h2>${right ? `<span>${right}</span>` : ''}</div>${inner}</section>`;
  const alertList = buildAlerts(ctx, user);
  const body = `
  ${savedBar(okAudit) || clubBar(okClub)}
  ${unmapped.length ? outsideSection(unmapped, ctx, user) : ''}
  ${late.length ? sec('atrasadas', 'Atrasadas', noAnswer ? `${noAnswer} sin respuesta` : 'Todas con respuesta', rows(late), 'late') : ''}
  ${now.length ? sec('hoy', 'Hoy', esc(fdate(today, today).toLowerCase()), rows(now)) : ''}
  ${held.length ? sec('bodega', 'En resguardo en bodega', plural(held.length, 'caja', 'cajas'), rows(held)) : ''}
  ${unpaid.length ? sec('sinpago', 'Sin pago en Stripe', plural(unpaid.length, 'caja', 'cajas'), `<p class="hs-p">No se entregan hasta que Stripe registre el cobro. Deja una nota si sabes qué pasa con el socio.</p>${rows(unpaid)}`) : ''}
  ${sec('proximas', 'Próximas', '', `${rows(soon) || '<p class="hs-p">Nada en las próximas tres semanas.</p>'}${[...laterBy.entries()].map(([key, n]) => `<a class="hs-more" href="/calendario?meses=6">${MESES[Number(key.slice(5)) - 1].replace(/^./, c => c.toUpperCase())}: ${plural(n, 'caja', 'cajas')}${CHEV}</a>`).join('')}`)}
  ${recent.length ? sec('entregadas', 'Entregadas esta semana', '', rows(recent)) : ''}
  <p class="hs-foot">${last ? `Último registro: ${esc(names(last.who))}, ${esc(whenLocal(last.at, today, env.TIMEZONE || 'America/Mexico_City'))}. ` : ''}<a href="/equipo">Ver equipo</a> · <a href="/calendario">Calendario</a> · <a href="/preguntar">Preguntar al asistente</a></p>
  ${sheet(today)}${QCSS}`;
  const title = late.length ? `${late.length} ${late.length === 1 ? 'atrasada' : 'atrasadas'}` : now.length ? `${now.length} para hoy` : 'Al día';
  return page({ title, body, user, env, tab: 'cajas', hero: { tone, html: heroHtml }, alerts: user.isManager ? alertList.length : null });
}

// The old catch-up screen: the home list now does this job.
export function confirmPage() { return new Response(null, { status: 303, headers: { location: '/#atrasadas' } }); }

export const QCSS = `<style>
.has-hero main{background:var(--card)}
.hs{padding:0 0 6px}.hs+.hs{border-top:8px solid var(--bg)}
.hs-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:16px 20px 6px}
.hs-h h2{margin:0;font-size:15px;font-weight:800}.hs.late .hs-h h2{color:var(--red)}.hs-h span{font-size:13px;color:var(--muted);text-align:right}
.hs-p{margin:0;padding:2px 20px 10px;font-size:14px;line-height:1.45;color:var(--muted)}.hs-p b{color:var(--ink)}
.hs-more{display:flex;align-items:center;justify-content:space-between;min-height:52px;padding:0 14px 0 20px;border-top:1px solid var(--line);color:var(--wine);font-size:14.5px;font-weight:800;text-decoration:none}
.hs-foot{margin:0;padding:16px 20px 22px;border-top:8px solid var(--bg);font-size:13.5px;line-height:1.5;color:var(--muted)}.hs-foot a{font-weight:700}
.hs.ask .hs-h{align-items:center;padding-top:10px;padding-bottom:0}.hs.ask .hs-h h2{color:var(--red)}
.ask-r{display:flex;align-items:center;gap:2px}.ask-x{width:44px;height:44px;margin-right:-12px;border:0;border-radius:50%;background:none;color:var(--muted);display:grid;place-items:center;cursor:pointer}
.ask-hid{display:none;align-items:center;justify-content:space-between;gap:12px;margin:0;padding:6px 14px 6px 20px;font-size:14.5px;line-height:1.4;color:var(--muted)}.ask-hid b{color:var(--red)}
.ask-show{flex:none;min-height:44px;padding:0 12px;border:0;border-radius:12px;background:var(--grey-soft);color:var(--ink);font:inherit;font-size:14.5px;font-weight:800;cursor:pointer}
.hs.ask.hid .hs-h,.hs.ask.hid .ask-c{display:none}.hs.ask.hid .ask-hid{display:flex}
.ask-c{display:flex;flex-direction:column;gap:8px;padding:2px 20px 16px}.ask-c+.ask-c{border-top:1px solid var(--line);padding-top:14px}
.ask-who{margin:0;font-size:17px;font-weight:800;line-height:1.25;overflow-wrap:anywhere}
.ask-p{margin:0;font-size:14.5px;line-height:1.45;color:var(--muted);overflow-wrap:anywhere}.ask-p b{color:var(--ink);font-weight:700}
.ask-pick{margin-top:4px}.ask-pick>summary{list-style:none;display:flex;align-items:center;justify-content:center;min-height:52px;padding:0 16px;border-radius:14px;background:var(--wine);color:var(--on-wine);font-size:16px;font-weight:800;cursor:pointer}
.ask-pick>summary::-webkit-details-marker{display:none}.ask-pick[open]>summary{background:var(--wine-soft);color:var(--wine)}
.ask-pick form{display:flex;flex-direction:column;gap:8px;margin:10px 0 0}
.ask-pick button{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:56px;padding:8px 14px;border:1.5px solid var(--field);border-radius:14px;background:var(--card);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.ask-pick button span{display:flex;flex-direction:column;gap:1px;min-width:0}.ask-pick button b{font-size:16px;font-weight:700}.ask-pick button small{font-size:13px;color:var(--muted)}
.ask-pick button .tag{flex:none;font-style:normal}.ask-pick button:active{border-color:var(--wine);background:var(--wine-soft)}
.ask-foot{margin:0;font-size:13.5px;line-height:1.45;color:var(--muted)}.ask-foot a{font-weight:700}
.bx{display:flex;align-items:center;gap:10px;padding:0 14px 0 0;position:relative}
.bx+.bx::before,.hs-p+.bx::before{content:"";position:absolute;left:76px;right:0;top:0;height:1px;background:var(--line)}
.bx-main{flex:1;min-width:0;display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;align-items:center;padding:12px 0 12px 20px;min-height:68px;text-decoration:none;color:var(--ink)}
.bx-lead{display:flex;flex-direction:column;line-height:1}.bx-lead b{font-size:23px;font-weight:800;letter-spacing:-.02em}.bx-lead b.w{font-size:18px}
.bx-lead small{font-size:12px;font-weight:700;margin-top:4px;color:var(--muted)}
.bx-lead.late,.bx-lead.late small{color:var(--red)}.bx-lead.now,.bx-lead.now small{color:var(--amber)}.bx-lead.mute b{color:var(--muted)}
.bx-lead.hold b{font-size:15px}.bx-lead.hold,.bx-lead.hold small{color:var(--hold-ink)}
.bx-ok{width:32px;height:32px;border-radius:50%;background:var(--green-soft);color:var(--green);display:grid;place-items:center}.bx-ok svg{width:18px;height:18px}
.bx-body{min-width:0;display:flex;flex-direction:column;gap:2px}
.bx-name{font-size:16px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}.bx-meta{font-size:13.5px;line-height:1.35;color:var(--muted)}
.bx-tags{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:3px}
.tag{display:inline-flex;align-items:center;gap:4px;min-height:22px;padding:1px 8px;border-radius:999px;font-size:12.5px;font-weight:700;line-height:1.3;background:var(--grey-soft);color:var(--ink)}
.tag.paid{background:var(--green-soft);color:var(--green)}.tag.nopay{background:var(--red-soft);color:var(--red)}.tag.warn{background:var(--amber-soft);color:var(--amber)}.tag.hold{background:var(--hold-soft);color:var(--hold-ink)}
.tag.none{background:none;box-shadow:inset 0 0 0 1.5px var(--field);color:var(--muted)}
.bx-note{display:block;margin-top:4px;font-size:13.5px;line-height:1.4;color:var(--ink);overflow-wrap:anywhere}.bx-note::before{content:"Nota: ";font-weight:700}
.bx-note.follow{color:var(--muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.bx-note.follow::before{content:"Seguimiento: "}.bx-note i{font-style:normal;color:var(--muted);white-space:nowrap}.bx-note i::before{content:"· "}
.bx-go{flex:none;height:44px;min-width:96px;padding:0 13px;border:0;border-radius:12px;background:var(--wine-soft);color:var(--wine);font:inherit;font-size:14.5px;font-weight:800;cursor:pointer;white-space:nowrap}
.bx-go.quiet{min-width:72px;background:var(--grey-soft);color:var(--ink)}
.bx-side{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;font-size:13px;color:var(--muted);text-align:right;max-width:34%}.bx-side b{color:var(--ink);font-weight:700}.bx-side small{font-size:13px}
.bx-chev{flex:none;color:var(--muted)}
.saved{position:fixed;left:12px;right:12px;bottom:calc(var(--nav) + env(safe-area-inset-bottom) + 12px);z-index:40;min-height:52px;padding:8px 8px 8px 16px;border-radius:14px;background:#18211C;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:14px;line-height:1.35;box-shadow:0 10px 28px rgba(16,22,19,.35)}
.saved a{color:#B4DCC5}.saved form{margin:0;flex:none}.saved button{height:40px;padding:0 12px;border:0;border-radius:10px;background:#33403A;color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
dialog.sheet{border:0;padding:0;background:var(--card);color:var(--ink);width:100%;max-width:560px;margin:auto auto 0;border-radius:22px 22px 0 0;max-height:92dvh;overflow:auto}
dialog.sheet::backdrop{background:var(--shade)}
.sheet form{display:flex;flex-direction:column;gap:14px;padding:18px 20px calc(18px + env(safe-area-inset-bottom))}
.sheet p{margin:0}.sh-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.sh-head h2{margin:0;font-size:22px;font-weight:800;line-height:1.15;letter-spacing:-.01em;overflow-wrap:anywhere}.sh-head p{font-size:14.5px;color:var(--muted);margin-top:3px}
.sh-x{flex:none;width:44px;height:44px;margin:-8px -10px 0 0;border:0;border-radius:50%;background:none;color:var(--muted);display:grid;place-items:center;cursor:pointer}
.sheet fieldset{border:0;margin:0;padding:0;min-width:0;display:flex;flex-direction:column;gap:8px}.sheet [hidden]{display:none!important}
.sheet legend,.sheet label{padding:0;margin:0;font-size:13.5px;font-weight:700;color:var(--muted)}.sheet legend{margin-bottom:8px}
.sheet label>input,.sheet label>textarea{margin-top:8px;font-weight:400}.sheet textarea{min-height:64px}
.sheet [data-for]{display:flex;flex-direction:column;gap:14px}
.opt{display:flex!important;align-items:center;gap:12px;min-height:56px;padding:8px 14px;border:1.5px solid var(--field);border-radius:14px;cursor:pointer;color:var(--ink)!important}
.opt input{width:22px;height:22px;min-height:0;flex:none;margin:0;accent-color:var(--wine)}
.opt span{display:flex;flex-direction:column;gap:1px}.opt b{font-size:16px;font-weight:700}.opt small{font-size:13px;font-weight:400;color:var(--muted)}
.opt:has(input:checked){border-color:var(--wine);background:var(--wine-soft)}
.seg{display:flex;gap:8px}.seg label{flex:1;min-width:0;cursor:pointer}
.seg input{position:absolute;opacity:0;width:1px;height:1px;min-height:0}
.seg span{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:52px;padding:4px 6px;border:1.5px solid var(--field);border-radius:12px;background:var(--card);color:var(--ink);font-size:15px;font-weight:700;text-align:center;line-height:1.2}
.seg small{font-size:12px;font-weight:600;opacity:.8}
.seg input:checked+span{background:var(--wine);border-color:var(--wine);color:var(--on-wine)}.seg input:focus-visible+span{outline:3px solid var(--focus);outline-offset:2px}
.sh-err{padding:10px 12px;border-radius:10px;background:var(--red-soft);color:var(--red);font-size:14px;font-weight:700}
.sheet .btn{min-height:56px;font-size:17px;font-weight:800;border-radius:16px}.sh-foot{font-size:13.5px;color:var(--muted)}.sh-foot a{font-weight:700}
@media (min-width:640px){dialog.sheet{margin:auto;border-radius:22px}}
@media (min-width:960px){.has-hero main{background:none}.hs{background:var(--card);border:1px solid var(--line);border-radius:16px;margin:0 0 18px;overflow:hidden}.hs+.hs{border-top:1px solid var(--line)}.hs-foot{border:0;padding:0 4px}
.saved{left:auto;right:28px;bottom:28px;max-width:440px}}
</style>`;
