// Minimal fake of the Stripe endpoints the app reads, for local testing only.
// Usage: node test/mock-stripe.mjs  (listens on 127.0.0.1:8788). Data is fictional.
import http from 'node:http';

const at = (ymd) => Math.floor(Date.parse(ymd + 'T18:00:00Z') / 1000); // local noon in Mexico City
const cust = (id, name, email, extra = {}) => ({ id, object: 'customer', name, email, phone: '+52 415 000 0000', address: { line1: 'Calle Demo 1', city: 'San Miguel de Allende', state: 'GTO', postal_code: '37700', country: 'MX' }, ...extra });
const price = (id, product, amount, interval_count) => ({ id, product, unit_amount: amount, currency: 'mxn', recurring: { interval: 'month', interval_count } });
const sub = (id, customer, p, start, extra = {}) => ({ id, object: 'subscription', customer, status: 'active', start_date: at(start), created: at(start), canceled_at: null, ended_at: null, cancel_at: null, pause_collection: null, items: { data: [{ id: 'si_' + id, price: p }] }, ...extra });

const products = [
  { id: 'prod_bronce', name: 'Círculo Bronce' },
  { id: 'prod_plata', name: 'Círculo Plata' },
  { id: 'prod_mesa', name: 'Club De Vinos Dos Buhos (La Mesa)' }, // like production: no club word in the name
  { id: 'prod_diamante', name: 'Club de Vinos Dos Buhos (Circulo Diamante)' },
  { id: 'prod_club', name: 'Club de Vinos Dos Búhos' }, // the original club: no keyword → must be mapped by hand
];
const P = {
  bronce: price('price_bronce', 'prod_bronce', 360000, 3),
  plata: price('price_plata', 'prod_plata', 645000, 3),
  mesa: price('price_mesa', 'prod_mesa', 590000, 1),
  club: price('price_club', 'prod_club', 317000, 3),
};
const subscriptions = [
  sub('sub_A', cust('cus_A', 'Valeria Prueba', 'valeria@example.com', { shipping: { name: 'Valeria Prueba', address: { line1: 'Privada Ejemplo 12', city: 'San Miguel de Allende', state: 'GTO', postal_code: '37700', country: 'MX' } } }), P.mesa, '2026-08-06'),
  sub('sub_B', cust('cus_B', 'Mario Ejemplo', 'mario@example.com'), P.bronce, '2026-07-14'),
  sub('sub_C', cust('cus_C', 'Lucía Demo', 'lucia@example.com'), P.club, '2026-02-12'),
  sub('sub_D', cust('cus_D', 'Pedro Cancelado', 'pedro@example.com'), P.bronce, '2026-03-01', { status: 'canceled', canceled_at: at('2026-07-20'), ended_at: at('2026-08-01') }),
  sub('sub_E', cust('cus_E', 'Ana Pausa', 'ana@example.com'), P.bronce, '2026-05-02', { pause_collection: { behavior: 'void', resumes_at: at('2026-12-01') } }),
  sub('sub_F', cust('cus_F', 'Jorge Nuevo', null), P.plata, '2026-10-16'),
  sub('sub_G', cust('cus_G', 'Fallido Inicial', 'x@example.com'), P.bronce, '2026-10-01', { status: 'incomplete_expired' }),
];
const inv = (id, s, periodStart, newShape, extra = {}) => ({
  id, object: 'invoice', status: 'paid', customer: s.customer.id, attempted: true, attempt_count: 1, currency: 'mxn', amount_due: s.items.data[0].price.unit_amount, amount_paid: s.items.data[0].price.unit_amount, created: at(periodStart),
  status_transitions: { paid_at: at(periodStart) },
  lines: { data: [{ period: { start: at(periodStart), end: at(periodStart) + 86400 * 28 } }] },
  ...(newShape ? { parent: { type: 'subscription_details', subscription_details: { subscription: s.id } } } : { subscription: s.id }),
  ...extra,
});
const invoices = [
  inv('in_A1', subscriptions[0], '2026-08-06', true), inv('in_A2', subscriptions[0], '2026-09-06', false), inv('in_A3', subscriptions[0], '2026-10-06', true),
  inv('in_B1', subscriptions[1], '2026-07-14', true), inv('in_B2', subscriptions[1], '2026-10-14', true),
  inv('in_C1', subscriptions[2], '2026-02-12', false),
];

// Members who left and came back under a NEW Stripe customer (like production: different case, trailing space).
// Stage 1 (GET /__stage?n=1): their old, canceled subscriptions. Stage 2: the new paid ones.
const stage1 = [
  sub('sub_R1', cust('cus_R1', 'Rosa Regresó', 'rosa@example.com'), P.club, '2026-01-08', { status: 'canceled', canceled_at: at('2026-06-01'), ended_at: at('2026-07-08') }),
  sub('sub_J1', cust('cus_J1', 'Joel Prueba Tapia', 'joel1@example.com'), P.club, '2026-02-03', { status: 'canceled', canceled_at: at('2026-05-20'), ended_at: at('2026-08-03') }),
];
const stage2 = [
  sub('sub_R2', cust('cus_R2', 'rosa regreso ', null), P.club, '2026-10-10'),
  sub('sub_J2', cust('cus_J2', 'joel prueba tapia ', 'joel.nuevo@example.com'), P.club, '2026-10-12'),
];
const stageInvoices = [
  [inv('in_R1a', stage1[0], '2026-01-08', true), inv('in_R1f', stage1[0], '2026-04-08', true, { status: 'open', amount_paid: 0 }), inv('in_J1a', stage1[1], '2026-02-03', false)],
  [inv('in_R2', stage2[0], '2026-10-10', true), inv('in_J2', stage2[1], '2026-10-12', true)],
];
// Stage 3: three people sign up to products the app has never seen. One it can place by itself (named Oro, billed
// monthly like Oro), one whose name says nothing, and one whose name says Plata but bills monthly (Plata is quarterly).
const stage3Products = [
  { id: 'prod_oro', name: 'Club de Vinos Dos Búhos (Circulo Oro)' },
  { id: 'prod_cava', name: 'Membresía Cava' },
  { id: 'prod_plata_mes', name: 'Club de Vinos Dos Buhos (Circulo Plata)' },
];
const stage3 = [
  sub('sub_O', cust('cus_O', 'Omar Oro', 'omar@example.com'), price('price_oro', 'prod_oro', 320000, 1), '2026-10-12'),
  sub('sub_N', cust('cus_N', 'Nora Nueva', 'nora@example.com'), price('price_cava', 'prod_cava', 280000, 1), '2026-10-12'),
  sub('sub_Q', cust('cus_Q', 'Quique Mensual', 'quique@example.com'), price('price_plata_mes', 'prod_plata_mes', 215000, 1), '2026-10-13'),
];
stageInvoices.push([inv('in_O1', stage3[0], '2026-10-12', true), inv('in_N1', stage3[1], '2026-10-12', true), inv('in_Q1', stage3[2], '2026-10-13', true)]);
let stage = 0, failing = false;

const list = (data) => ({ object: 'list', data, has_more: false });
export const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__stage') { stage = Number(url.searchParams.get('n')) || 0; res.writeHead(200); return res.end('ok'); }
  if (url.pathname === '/__fail') { failing = url.searchParams.get('on') === '1'; res.writeHead(200); return res.end('ok'); }
  if (req.headers.authorization !== 'Bearer sk_test_local_mock') { res.writeHead(401); return res.end(JSON.stringify({ error: { message: 'bad key' } })); }
  if (!req.headers['stripe-version']) { res.writeHead(400); return res.end(JSON.stringify({ error: { message: 'no version' } })); }
  const allSubs = [...subscriptions, ...(stage >= 1 ? stage1 : []), ...(stage >= 2 ? stage2 : []), ...(stage >= 3 ? stage3 : [])];
  const allInvoices = [...invoices, ...(stage >= 1 ? stageInvoices[0] : []), ...(stage >= 2 ? stageInvoices[1] : []), ...(stage >= 3 ? stageInvoices[2] : [])];
  const allProducts = [...products, ...(stage >= 3 ? stage3Products : [])];
  const customer = url.searchParams.get('customer'), status = url.searchParams.get('status'), ofSub = url.searchParams.get('subscription');
  const subOf = (i) => i.subscription || i.parent?.subscription_details?.subscription;
  const custOf = (x) => typeof x.customer === 'string' ? x.customer : x.customer?.id;
  if (failing && customer) { res.writeHead(500, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ error: { message: 'mock outage' } })); }
  let body;
  if (url.pathname === '/v1/products') body = list(allProducts);
  else if (url.pathname === '/v1/subscriptions') body = list(allSubs.filter(s => !customer || custOf(s) === customer).map(s => customer ? { ...s, customer: custOf(s) } : s));
  else if (url.pathname === '/v1/invoices') body = list(allInvoices.filter(i => (!customer || i.customer === customer) && (!status || i.status === status) && (!ofSub || subOf(i) === ofSub)));
  else if (url.pathname.startsWith('/v1/customers/')) body = allSubs.map(s => s.customer).find(c => c.id === url.pathname.split('/')[3]) || null;
  else if (url.pathname.startsWith('/v1/products/')) body = allProducts.find(p => p.id === url.pathname.split('/')[3]) || null;
  res.writeHead(body ? 200 : 404, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body || { error: { message: 'not found' } }));
});
if (process.argv[1] && process.argv[1].endsWith('mock-stripe.mjs')) server.listen(8788, '127.0.0.1', () => console.log('mock stripe on 8788'));
export { subscriptions, at };
