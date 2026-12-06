import test from 'node:test';
import assert from 'node:assert/strict';
import { clubByRule, autoClub, billMonths } from '../src/stripe.js';

// The clubs as they are in production.
const CLUBS = [
  { id: 1, name: 'Socios Fundadores', cadence_months: 3, keywords: 'fundador,fundadores' },
  { id: 2, name: 'Círculo Bronce', cadence_months: 3, keywords: 'bronce' },
  { id: 3, name: 'Círculo Plata', cadence_months: 3, keywords: 'plata' },
  { id: 4, name: 'Círculo Oro', cadence_months: 1, keywords: 'oro' },
  { id: 5, name: 'Círculo Diamante', cadence_months: 1, keywords: 'diamante' },
];
const sub = (months, extra = {}) => ({ status: 'active', billing_interval: 'month', billing_interval_count: months, club_id_override: null, ...extra });
const rule = (name, subs) => { const r = clubByRule(name, subs, CLUBS); return [r.club?.name || null, r.why]; };

test('a product is placed by the app only when its name and its billing rhythm point to the same club', () => {
  assert.deepEqual(rule('Club de Vinos Dos Búhos (Circulo Oro)', [sub(1), sub(1)]), ['Círculo Oro', null], 'named Oro, billed monthly like Oro');
  assert.deepEqual(rule('Club de Vinos Dos Buhos (Circulo Bronce)', [sub(3)]), ['Círculo Bronce', null]);
  assert.deepEqual(rule('Club de Vinos Plata', [sub(3), sub(3, { status: 'canceled' })]), ['Círculo Plata', null]);
  assert.deepEqual(rule('Círculo Diamante anual', [sub(1, { billing_interval: 'year' })]), ['Círculo Diamante', 'rhythm'], 'a yearly charge is not a monthly club');
});

test('when the name does not say which club, the team is asked', () => {
  assert.deepEqual(rule('Club de Vinos Dos Buhos', [sub(3)]), [null, 'name']);
  assert.deepEqual(rule('Club De Vinos Dos Buhos (La Mesa)', [sub(1)]), [null, 'name']);
  assert.deepEqual(rule('Club de Vinos Dos Buhos (Founders Circle)', [sub(3)]), [null, 'name']);
  assert.deepEqual(rule('Programa de Pagos Musa', [sub(1, { billing_interval: 'week' })]), [null, 'name']);
  assert.deepEqual(rule('Mejora de Plata a Oro', [sub(1)]), [null, 'name'], 'two clubs in one name is no answer');
  assert.deepEqual(rule('Tesoro del mes', [sub(1)]), [null, 'name'], '"oro" inside another word does not count');
  assert.deepEqual(rule(null, [sub(1)]), [null, 'name']);
});

test('when the name says one club but the billing does not fit it, the team is asked', () => {
  assert.deepEqual(rule('Club de Vinos Dos Buhos (Circulo Plata)', [sub(1)]), ['Círculo Plata', 'rhythm']);
  assert.deepEqual(rule('Club de Vinos Oro', [sub(1), sub(3)]), ['Círculo Oro', 'rhythm'], 'every subscription has to fit, not most');
  assert.deepEqual(rule('Club de Vinos Oro', [sub(1, { billing_interval: 'week' })]), ['Círculo Oro', 'rhythm']);
});

test('nobody subscribed any more, a first payment that never completed and hand-placed members do not decide', () => {
  assert.deepEqual(rule('Club de Vinos Oro', [sub(1, { status: 'canceled' })]), ['Círculo Oro', 'ended']);
  assert.deepEqual(rule('Club de Vinos Oro', [sub(1, { status: 'incomplete' })]), ['Círculo Oro', 'ended'], 'wait for the first payment');
  assert.deepEqual(rule('Club de Vinos Oro', []), ['Círculo Oro', 'ended']);
  assert.deepEqual(rule('Club de Vinos Oro', [sub(1), sub(3, { status: 'incomplete_expired' })]), ['Círculo Oro', null], 'a failed sign-up is not a subscription');
  assert.deepEqual(rule('Club de Vinos Oro', [sub(1), sub(3, { club_id_override: 2 })]), ['Círculo Oro', null], 'a member placed by hand keeps their own club');
});

test('billing rhythm in months; name matching ignores accents and case', () => {
  assert.equal(billMonths(sub(3)), 3); assert.equal(billMonths(sub(1, { billing_interval: 'year' })), 12); assert.equal(billMonths(sub(1, { billing_interval: 'week' })), null);
  assert.equal(autoClub('CÍRCULO ORO', CLUBS), 4); assert.equal(autoClub('Socios fundadores 2021', CLUBS), 1);
});
