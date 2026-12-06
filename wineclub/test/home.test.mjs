import test from 'node:test';
import assert from 'node:assert/strict';
import { isPaid, isLate, isUnpaid, payInfo, qrow, queuePage, savedBar, whenLocal } from '../src/queue.js';
import { displayName, staffNames } from '../src/ui.js';
import { subOccurrences } from '../src/data.js';

const TODAY = '2026-12-06';
const club = { id: 1, name: 'Socios Fundadores', bottles: 6, cadence_months: 3, allocation_mode: 'sequence' };
const base = { member_id: 1, member_name: 'Blu Mckelvain', delivery_pref: 'recoge', stripe_subscription_id: 'sub_1', product_club_id: 1, status: 'active' };
const paid = (k, on, extra = {}) => ({ k, status: null, stripe_invoice_id: 'in_' + k, paid_on: on, version: 1, ...extra });

// One member with a paid late box, one whose renewal never charged, one in payment follow-up, one due today.
function fixture() {
  const subs = [
    { ...base, id: 1, start_date: '2026-02-27' },
    { ...base, id: 2, member_id: 2, member_name: 'Anthony Sparks', start_date: '2026-07-16', status: 'canceled', ended_on: '2026-11-06' },
    { ...base, id: 3, member_id: 3, member_name: 'Ronald Henderson', start_date: '2026-07-11', payment_followup_on: '2026-10-15', payment_followup_reason: 'Pendiente de primer contacto.' },
    { ...base, id: 4, member_id: 4, member_name: 'Vanessa Shanks', start_date: '2026-09-06', delivery_pref: 'envio' },
  ];
  const fulByKey = new Map([
    [1, new Map([[1, paid(1, '2026-02-27', { status: 'handed', done_on: '2026-02-27' })], [2, paid(2, '2026-05-27', { status: 'shipped', done_on: '2026-06-01' })], [3, paid(3, '2026-08-27')], [4, paid(4, '2026-11-27')]])],
    [2, new Map([[1, paid(1, '2026-07-16', { status: 'handed', done_on: '2026-07-16' })]])],
    [3, new Map([[1, paid(1, '2026-07-11', { status: 'handed', done_on: '2026-07-11' })]])],
    [4, new Map([[1, paid(1, '2026-09-06', { status: 'handed', done_on: '2026-09-06' })], [2, paid(2, '2026-12-06')]])],
  ]);
  return { today: TODAY, subs, clubs: new Map([[1, club]]), cases: new Map(), fulByKey, pausesBySub: new Map(), settings: {}, trackingStart: '2026-01-01', legacyMembers: new Map() };
}
const occ = (ctx, subId) => subOccurrences(ctx, ctx.subs.find(s => s.id === subId), '2027-06-30');
const box = (ctx, subId, k) => occ(ctx, subId).find(o => o.k === k);

test('a box is late only when its date passed, it is paid, and it has neither left nor been held', () => {
  const ctx = fixture();
  const late = box(ctx, 1, 3);
  assert.equal(isPaid(late), true); assert.equal(isLate(late), true); assert.equal(isUnpaid(late, TODAY), false);
  assert.equal(isLate(box(ctx, 1, 2)), false, 'a shipped box is not late');
  ctx.fulByKey.get(1).get(3).status = 'held';
  assert.equal(isLate(box(ctx, 1, 3)), false, 'a box held at the winery is not late');
  assert.equal(isLate(box(ctx, 4, 2)), false, 'a box due today is not late');
});

test('a passed date with no Stripe payment is unpaid, never late', () => {
  const ctx = fixture();
  const noCharge = box(ctx, 2, 2);
  assert.equal(noCharge.state, 'overdue'); assert.equal(isLate(noCharge), false); assert.equal(isUnpaid(noCharge, TODAY), true);
  const followUp = box(ctx, 3, 2);
  assert.equal(followUp.state, 'payment_contact'); assert.equal(isUnpaid(followUp, TODAY), true); assert.equal(isLate(followUp), false);
  ctx.subs[1].stripe_subscription_id = null;
  assert.equal(isLate(box(ctx, 2, 2)), true, 'a membership billed outside Stripe has no invoice to wait for');
});

test('the payment tag is green only when Stripe attached a paid invoice', () => {
  const ctx = fixture();
  assert.deepEqual(payInfo(box(ctx, 1, 3), TODAY), { kind: 'paid', text: 'Pagada 27 ago' });
  assert.deepEqual(payInfo(box(ctx, 2, 2), TODAY), { kind: 'warn', text: 'Sin pago en Stripe' });
  assert.equal(payInfo(box(ctx, 4, 3), TODAY).text, 'Cobro por venir');
});

test('rows: paid late boxes get the answer sheet, unpaid boxes only a note, future boxes neither', () => {
  const ctx = fixture(), names = staffNames({ STAFF_NAMES: 'michael@dosbuhos.com=Michael' });
  const late = qrow(box(ctx, 1, 3), TODAY, { names });
  assert.match(late, /class="tag paid"/); assert.match(late, /Pagada 27 ago/); assert.match(late, /data-mode="full"/); assert.match(late, /data-u="\/envio\/1\/3\/actualizar"/);
  assert.match(late, /<b>101<\/b><small>días<\/small>/);
  const unpaid = qrow(box(ctx, 2, 2), TODAY, { names });
  assert.match(unpaid, /Sin pago en Stripe/); assert.match(unpaid, /data-mode="nota"/); assert.doesNotMatch(unpaid, /tag paid/);
  assert.doesNotMatch(qrow(box(ctx, 1, 5), TODAY, { names }), /data-u=/, 'a future box has no button');
  ctx.fulByKey.get(1).get(3).note = 'Viene el sábado'; ctx.fulByKey.get(1).get(3).note_by = 'michael@dosbuhos.com'; ctx.fulByKey.get(1).get(3).note_at = '2026-12-06 16:00:00';
  assert.match(qrow(box(ctx, 1, 3), TODAY, { names }), /Viene el sábado <i>Michael, 6 dic<\/i>/);
});

test('home counts paid late boxes once and keeps unpaid ones out of the number', async () => {
  const ctx = fixture();
  const html = await queuePage({ env: { STAFF_NAMES: '' }, user: { email: 'michael@dosbuhos.com', isManager: false }, ctx, url: new URL('https://x/'), okAudit: null }).text();
  assert.match(html, /<title>2 atrasadas · Puntual<\/title>/);
  assert.match(html, /<b>2<\/b><div><h1>cajas atrasadas<\/h1><span class="sub">de 1 socio<\/span>/);
  assert.match(html, /id="sinpago"[^]*Ronald Henderson[^]*Anthony Sparks/, 'oldest first');
  assert.match(html, /id="hoy"[^]*Vanessa Shanks/);
  assert.doesNotMatch(html.split('id="sinpago"')[0], /Anthony Sparks/, 'unpaid boxes are not in the late list');
});

test('home turns amber when only today is pending and green when everything paid has left', async () => {
  const ctx = fixture(), user = { email: 'm@x', isManager: false }, url = new URL('https://x/');
  for (const k of [3, 4]) Object.assign(ctx.fulByKey.get(1).get(k), { status: 'handed', done_on: TODAY });
  let html = await queuePage({ env: {}, user, ctx, url }).text();
  assert.match(html, /class="has-hero hero-now"/); assert.match(html, /caja sale hoy/);
  Object.assign(ctx.fulByKey.get(4).get(2), { status: 'shipped', done_on: TODAY });
  html = await queuePage({ env: {}, user, ctx, url }).text();
  assert.match(html, /class="has-hero hero-ok"/); assert.match(html, /Al día/);
});

test('names from Stripe are cleaned for display, on purpose-written names are left alone', () => {
  assert.equal(displayName('7192105835 janelle'), 'Janelle');
  assert.equal(displayName('MYLES MC GOURTY'), 'Myles Mc Gourty');
  assert.equal(displayName('Marlane parra'), 'Marlane Parra');
  assert.equal(displayName('Paulino A. Ruiz-Licea'), 'Paulino A. Ruiz-Licea');
  assert.equal(displayName('Greg & Cheryl Cavanagh'), 'Greg & Cheryl Cavanagh');
  assert.equal(displayName('juan de la cruz'), 'Juan de la Cruz');
  assert.equal(displayName(null), '');
});

test('staff names, local time and the saved bar', () => {
  const names = staffNames({ STAFF_NAMES: 'michael@dosbuhos.com=Michael, sommelier.aguilar@gmail.com=Ángel' });
  assert.equal(names('Michael@DosBuhos.com'), 'Michael'); assert.equal(names('sommelier.aguilar@gmail.com'), 'Ángel'); assert.equal(names('otro@x.com'), 'Otro'); assert.equal(names(''), '');
  assert.equal(whenLocal('2026-12-05 23:22:45', TODAY), 'ayer a las 5:22 pm');
  assert.equal(whenLocal('2026-12-06 15:07:20', TODAY), 'hoy a las 9:07 am');
  assert.equal(whenLocal('2026-11-11 18:47:00', TODAY), 'el 11 nov a las 12:47 pm');
  const bar = savedBar({ id: 9, action: 'nota', entity_id: '12:2', after_json: '{"note":"x"}', member_name: 'Anthony Sparks', n: 2 });
  assert.match(bar, /Anthony Sparks, caja 2:<\/b> nota guardada/); assert.match(bar, /action="\/deshacer\/9"/);
  assert.match(savedBar({ id: 1, action: 'estado: held', entity_id: '1:3', after_json: '{"status":"held"}' }), /en resguardo en bodega/);
  assert.equal(savedBar(null), '');
});
