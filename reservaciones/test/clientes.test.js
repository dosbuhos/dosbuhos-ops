import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, growth, reserva, cuenta, ms } from './d1.js';
import { reporte } from '../src/clientes.js';

const AHORA = ms('2026-12-06', '08:00');
const pago = (db, o) => db.prepare(`INSERT INTO stripe_payments (id, created_at, local_date, currency, amount_minor, refunded_minor, status, source, card_country, fetched_at) VALUES (?, 0, ?, 'MXN', ?, 0, 'succeeded', ?, ?, 0)`)
  .run(o.id, o.fecha, o.monto ?? 100000, o.source ?? 'rezdy', o.pais);

test('guests as groups: where they pay from, how they book, what they spend', async () => {
  const G = growth(), { d1 } = propia();
  pago(G.db, { id: 'a', fecha: '2026-11-01', pais: 'US', monto: 200000 }); pago(G.db, { id: 'b', fecha: '2026-11-02', pais: 'US' });
  pago(G.db, { id: 'c', fecha: '2026-11-03', pais: 'MX', source: 'web_store' }); pago(G.db, { id: 'd', fecha: '2026-11-04', pais: 'CA', source: 'wine_club' });
  pago(G.db, { id: 'e', fecha: '2023-05-01', pais: 'MX' });                                         // older: only in year over year
  reserva(G.db, { fecha: '2026-11-20', personas: 2, creada: ms('2026-11-20', '09:00') });            // same day
  reserva(G.db, { fecha: '2026-11-21', personas: 6, creada: ms('2026-11-01') });                     // 20 days ahead
  reserva(G.db, { fecha: '2026-11-22', personas: 2, estado: 'no_show', creada: ms('2026-11-21') });
  cuenta(G.db, { fecha: '2026-11-21', comensales: 4, total: 232000, iva: 32000 });
  await d1.prepare("INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, pais, mensajes, transcripcion, firma) VALUES ('c1','chat','w',?,?,'Germany',1,'[]','x')").bind(AHORA - 5 * 86_400_000, AHORA).run();
  const r = await reporte({ GROWTH: G.d1, DB: d1 }, '365', AHORA);
  assert.deepEqual(r.paises.map((x) => [x.pais, x.n]), [['Estados Unidos', 2], ['México', 1], ['Canadá', 1]]);
  assert.equal(r.resumen.internacional, 75); assert.equal(r.resumen.principal.pais, 'Estados Unidos');
  assert.deepEqual(r.porAnio.map((x) => [x.anio, x.mx, x.us, x.otros]), [['2023', 1, 0, 0], ['2026', 1, 2, 1]]);
  assert.deepEqual(r.porCanal.find((x) => x.canal === 'rezdy'), { canal: 'rezdy', nombre: 'Visitas y catas', n: 2, pctMx: 0, pctUs: 100, pctOtros: 0, monto: 300000 });
  assert.deepEqual(r.chats.paises, [{ codigo: 'DE', pais: 'Alemania', n: 1 }]);
  assert.equal(r.resumen.reservas, 3); assert.equal(r.resumen.noShow, 33.3); assert.equal(r.resumen.grupoPromedio, 4);
  assert.deepEqual(r.porGrupo.map((g) => [g.grupo, g.reservas, g.noShow]), [['1–2', 2, 50], ['3–4', 0, null], ['5–8', 1, 0], ['9 o más', 0, null]]);
  assert.equal(r.porAnticipo.find((a) => a.anticipo === 'El mismo día').reservas, 1);
  assert.equal(r.porAnticipo.find((a) => a.anticipo === '8 a 30 días').reservas, 1);
  assert.equal(r.gasto.porComensal, 50000); assert.equal(r.gasto.visita.promedio, 150000);
});
