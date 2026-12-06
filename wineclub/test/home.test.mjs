import test from 'node:test';
import assert from 'node:assert/strict';
import { isPaid, isLate, isUnpaid, payInfo, qrow, queuePage, savedBar, clubBar, whenLocal } from '../src/queue.js';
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

test('the payment tag is a green check only when Stripe attached a paid invoice, and a red cross when it has none', () => {
  const ctx = fixture();
  assert.deepEqual(payInfo(box(ctx, 1, 3), TODAY), { kind: 'paid', text: 'Pagada 27 ago' });
  assert.deepEqual(payInfo(box(ctx, 2, 2), TODAY), { kind: 'nopay', text: 'Sin pago en Stripe' });
  assert.deepEqual(payInfo(box(ctx, 4, 3), TODAY), { kind: 'plain', text: 'Cobro por venir' });
  const row = qrow(box(ctx, 2, 2), TODAY);
  assert.match(row, /<span class="tag nopay"><svg[^>]*><path d="M6 6l12 12M18 6 6 18"\/><\/svg>Sin pago en Stripe<\/span>/, 'red, with a cross: never colour alone');
  assert.doesNotMatch(row, /class="tag warn">(<svg[^]*?<\/svg>)?Sin pago/, 'not yellow: yellow means held at the winery');
  ctx.subs[0].suspended_on = '2026-11-01';
  assert.equal(payInfo(box(ctx, 1, 5), TODAY).kind, 'nopay', 'a membership stopped for payment is red too');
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

// ---------- members whose Stripe product has no club yet ----------
const CLUBS = [
  { id: 1, name: 'Socios Fundadores', bottles: 6, cadence_months: 3, keywords: 'fundador,fundadores' },
  { id: 3, name: 'Círculo Plata', bottles: 12, cadence_months: 3, keywords: 'plata' },
  { id: 4, name: 'Círculo Oro', bottles: 6, cadence_months: 1, keywords: 'oro' },
];
function outside(extra = {}) {
  const ctx = fixture();
  ctx.clubs = new Map(CLUBS.map(c => [c.id, { allocation_mode: 'sequence', ...c }]));
  const noClub = { ...base, product_club_id: null, stripe_product_id: 'prod_mesa', product_name: 'Club De Vinos Dos Buhos (La Mesa)', product_relevance: null,
    price_amount: 590000, price_currency: 'mxn', billing_interval: 'month', billing_interval_count: 1, start_date: '2026-12-04', ...extra };
  ctx.subs.push({ ...noClub, id: 8, member_id: 8, member_name: 'Alan Hanan' }, { ...noClub, id: 9, member_id: 9, member_name: 'Lawrence Zalinsky' });
  return ctx;
}
const home = (ctx, user, extra = {}) => queuePage({ env: {}, user, ctx, url: new URL('https://x/'), ...extra }).text();

test('a product the app could not place is a question at the top of the home that anyone on the team can answer', async () => {
  const html = await home(outside(), { email: 'michael@dosbuhos.com', isManager: false });
  assert.ok(html.indexOf('id="fuera"') > 0 && html.indexOf('id="fuera"') < html.indexOf('id="atrasadas"'), 'first thing in the list');
  const card = html.split('id="fuera"')[1].split('id="atrasadas"')[0];
  assert.match(card, /<h2>Fuera de la lista<\/h2><div class="ask-r"><span>2 socios<\/span><button type="button" class="ask-x" aria-label="Ocultar hasta mañana"/);
  assert.match(card, /<p class="ask-who">Alan Hanan y Lawrence Zalinsky<\/p>/);
  assert.match(card, /Suscripción en Stripe: <b>Club De Vinos Dos Buhos \(La Mesa\)<\/b>, con cobro mensual\.<\/p>/);
  assert.doesNotMatch(card, /\$/, 'no money in a notice staff see');
  assert.match(card, /Sus cajas no aparecen en la lista hasta elegir su club\./);
  assert.match(card, /El nombre del producto no dice de qué club es\./);
  assert.match(card, /<form method="post" action="\/conciliar\/prod_mesa"><input type="hidden" name="back" value="\/">/);
  for (const c of CLUBS) assert.match(card, new RegExp(`<button name="club_id" value="${c.id}"><span><b>${c.name}</b><small>${c.bottles} botellas · `), `one tap picks ${c.name}`);
  assert.doesNotMatch(card, /administrador les asigne|Lo dice el nombre/, 'staff are not told to wait for an administrator, and nothing is suggested');
  assert.match(card, /Si no es del club de vinos, avísale a un administrador\./);
  assert.doesNotMatch(card, /href="\/conciliar/, 'the admin screen is not offered to staff');
  // Like every notice it can be put away until tomorrow, and a hidden one still says the list is incomplete.
  assert.match(card, /data-day="2026-12-06"/);
  assert.match(card, /<p class="ask-hid"><span><b>2 socios siguen fuera de la lista<\/b>, oculto hasta mañana\.<\/span><button type="button" class="ask-show">Ver<\/button><\/p>/);
  const admin = await home(outside(), { email: 'emaycotte@gmail.com', isManager: true });
  assert.match(admin, /¿No es del club de vinos\? <a href="\/conciliar#p-prod_mesa">Márcalo en Conciliar Stripe<\/a>/);
  assert.match(admin, /<\/b>, \$5,900 MXN con cobro mensual\.<\/p>/, 'administrators see the price');
});

test('the question says why the app did not decide by itself, and marks the club the name points to', async () => {
  const staff = { email: 'michael@dosbuhos.com', isManager: false };
  const mismatch = await home(outside({ product_name: 'Club de Vinos Dos Buhos (Circulo Plata)', stripe_product_id: 'prod_plata' }), staff);
  assert.match(mismatch, /El nombre dice Círculo Plata, pero el cobro mensual no coincide: ese club es trimestral\./);
  assert.match(mismatch, /<b>Círculo Plata<\/b><small>12 botellas · trimestral<\/small><\/span><i class="tag plain">Lo dice el nombre<\/i>/);
  const review = await home(outside({ product_name: 'Club de Vinos Dos Búhos (Circulo Oro)', stripe_product_id: 'prod_oro', product_relevance: 'review' }), staff);
  assert.match(review, /Está marcado para que lo decida una persona\./);
  assert.match(review, /<b>Círculo Oro<\/b><small>6 botellas · mensual<\/small><\/span><i class="tag plain">Lo dice el nombre<\/i>/);
});

test('the toast after picking a club names the members and offers undo', () => {
  const bar = clubBar({ id: 41, club: 'Círculo Oro', names: ['Alan Hanan', 'Lawrence Zalinsky'] });
  assert.match(bar, /<b>Alan Hanan y Lawrence Zalinsky:<\/b> Círculo Oro\. Sus cajas ya están en la lista\./);
  assert.match(bar, /action="\/deshacer\/41"><button>Deshacer<\/button>/);
  assert.equal(clubBar(null), '');
  assert.match(clubBar({ id: 1, club: 'X', names: ['A', 'B', 'C', 'D', 'E', 'F'] }), /<b>A, B, C y 3 más:<\/b>/);
});
