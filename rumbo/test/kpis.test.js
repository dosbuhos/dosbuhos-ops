import test from 'node:test';
import assert from 'node:assert/strict';
import { tablero, lectura, trimestre, lunes, mesDeSemana, avanceTrimestre, calificacion, KPIS } from '../src/kpis.js';

const vacio = { reportes: [], cierres: [], club: {}, iniciativas: [], contactos: [], bases: {}, visitantesMes: {} };
const k = (tb, id) => tb.kpis.find((x) => x.id === id);

test('18 KPIs in four sections weighted 40/30/20/10', () => {
  assert.equal(KPIS.length, 18);
  const tb = tablero(vacio, '2026-12-10');
  assert.deepEqual(tb.secciones.map((s) => s.peso), [40, 30, 20, 10]);
  assert.deepEqual(tb.secciones.map((s) => s.total), [5, 6, 3, 4]);
});

test('calendar helpers', () => {
  assert.equal(lunes('2026-12-10'), '2026-12-07');
  assert.equal(lunes('2026-12-07'), '2026-12-07');
  assert.equal(mesDeSemana('2026-11-30'), '2026-12');   // Thursday Dec 3
  const t = trimestre('2026-12-10');
  assert.deepEqual(t.meses, ['2026-10', '2026-11', '2026-12']);
  assert.equal(t.fin, '2026-12-31'); assert.equal(t.nombre, 'Q4 2026');
  assert.equal(trimestre('2027-02-01').fin, '2027-03-31');
  assert.ok(Math.abs(avanceTrimestre('2026-11-15', t) - (1 + 15 / 30) / 3) < 1e-9);
});

test('ratings follow target achievement', () => {
  assert.equal(calificacion(1), 5); assert.equal(calificacion(0.92), 4); assert.equal(calificacion(0.8), 3);
  assert.equal(calificacion(0.6), 2); assert.equal(calificacion(0.2), 1); assert.equal(calificacion(null), null);
});

test('revenue: the first four weeks set the baseline and are not scored', () => {
  const sem = ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09'];
  const reportes = sem.map((s, i) => ({ semana: s, datos: { ventas: { restaurante: i < 4 ? 100000 : 121000 } } }));
  const tb = tablero({ ...vacio, reportes: reportes.map((r) => ({ semana: r.semana, ...r.datos })) }, '2026-11-12');
  const r = k(tb, 1);
  assert.equal(r.base, 100000);
  assert.equal(r.semanas, 2); assert.equal(r.valor, 242000); assert.equal(Math.round(r.meta), 220000);
  assert.equal(r.nota, 5);
});

test('with fewer than four weeks the revenue KPI is still setting its baseline', () => {
  const tb = tablero({ ...vacio, reportes: [{ semana: '2026-12-07', ventas: { restaurante: 50000 } }] }, '2026-12-10');
  assert.equal(k(tb, 1).estado, 'base'); assert.equal(k(tb, 1).nota, null);
});

test('a baseline Eric types replaces the automatic one', () => {
  const tb = tablero({ ...vacio, bases: { 1: 80000 }, reportes: [{ semana: '2026-12-07', ventas: { restaurante: 88000 } }] }, '2026-12-10');
  assert.equal(k(tb, 1).base, 80000); assert.equal(k(tb, 1).nota, 5);
});

test('costs: lower is better against fixed targets', () => {
  const cierres = [{ mes: '2026-10', datos: { costo_alimentos: 34 } }, { mes: '2026-11', datos: { costo_alimentos: 32 } }];
  const tb = tablero({ ...vacio, cierres }, '2026-12-10');
  const f = k(tb, 15);
  assert.equal(f.valor, 33); assert.equal(f.meta, 32); assert.equal(f.nota, 4);
});

test('complaints resolved are a share of complaints received', () => {
  const tb = tablero({ ...vacio, cierres: [{ mes: '2026-11', datos: { quejas: 4, quejas_resueltas: 3 } }] }, '2026-12-10');
  assert.equal(k(tb, 14).valor, 75); assert.equal(k(tb, 14).nota, 3);
});

test('quarter targets are prorated by the closed months', () => {
  const tb = tablero({ ...vacio, cierres: [{ mes: '2026-10', datos: { paquetes: 1 } }, { mes: '2026-11', datos: { paquetes: 1 } }] }, '2026-12-10');
  assert.equal(k(tb, 9).valor, 2); assert.equal(k(tb, 9).meta, 2); assert.equal(k(tb, 9).nota, 5);
});

test('automatic: club net, launches, partners, active initiatives', () => {
  const ctx = { ...vacio,
    club: { altas: { '2026-10-03': 6, '2026-11-04': 9, '2026-12-02': 1 }, bajas: { '2026-10-09': 1, '2026-11-11': 2 } },
    iniciativas: [{ etapa: 'marcha', lanzada: '2026-11-03' }, { etapa: 'idea' }, { etapa: 'planeacion' }, { etapa: 'cerrada', lanzada: '2026-10-01' }],
    contactos: [{ etapa: 'ganado', tipo: 'hotel', cerrado: '2026-11-20' }, { etapa: 'ganado', tipo: 'etiqueta', cerrado: '2026-11-21' }] };
  const tb = tablero(ctx, '2026-12-15');
  assert.equal(k(tb, 4).valor, 13);
  assert.ok(Math.abs(k(tb, 4).meta - 8 * (2 + 15 / 31)) < 1e-9);
  assert.equal(k(tb, 6).valor, 2);
  assert.equal(k(tb, 8).valor, 1);
  assert.equal(k(tb, 10).valor, 3); assert.equal(k(tb, 10).nota, 2);
});

test('weighted total over the sections that have data', () => {
  const ctx = { ...vacio, iniciativas: Array.from({ length: 5 }, () => ({ etapa: 'marcha' })), cierres: [{ mes: '2026-11', datos: { costo_alimentos: 30 } }] };
  const tb = tablero(ctx, '2026-12-10');
  assert.equal(tb.secciones.find((s) => s.id === 'D').nota, 5);
  assert.ok(tb.total != null && tb.total > 0 && tb.total <= 5);
  assert.equal(tb.completo, false);
});

test('fairness rule', () => {
  const q = (a, b) => ({ secciones: [{ id: 'A', nota: a }, { id: 'B', nota: b }] });
  assert.equal(lectura(q(2, 4.5), null).tono, 'bien');
  assert.equal(lectura(q(2, 2), q(2.5, 2)).tono, 'mal');
  assert.equal(lectura(q(2, 2), null), null);
  assert.equal(lectura(q(4, 4), q(2, 2)), null);
});

test('the scorecard counts from its start date', () => {
  const t = trimestre('2026-12-10');
  assert.ok(Math.abs(avanceTrimestre('2026-12-10', t, '2026-12-07') - (4 / 31) / 3) < 1e-9);
  const ctx = { ...vacio, desde: '2026-12-07', club: { altas: { '2026-11-04': 9, '2026-12-08': 2 }, bajas: {} },
    iniciativas: [{ etapa: 'marcha', lanzada: '2026-11-03' }, { etapa: 'marcha', lanzada: '2026-12-08' }] };
  const tb = tablero(ctx, '2026-12-10');
  assert.equal(k(tb, 4).valor, 2); assert.equal(k(tb, 6).valor, 1); assert.equal(tb.primero, true);
  assert.equal(tablero(ctx, '2026-09-30').antes, true);
});

test('reviews come from Google: five-star count and the listing rating against its starting value', () => {
  const ctx = { ...vacio, desde: '2026-12-07', bases: { 13: 4.6 }, basesAuto: [13],
    google: { promedio: 4.62, dias5: { '2026-12-01': 3, '2026-12-08': 2, '2026-12-09': 1 } } };
  const tb = tablero(ctx, '2026-12-10');
  assert.equal(k(tb, 12).valor, 3);
  assert.equal(k(tb, 13).valor, 4.62); assert.equal(k(tb, 13).meta, 4.6); assert.equal(k(tb, 13).nota, 5); assert.equal(k(tb, 13).baseFija, false);
  assert.equal(tablero({ ...ctx, google: null }, '2026-12-10').kpis.find((x) => x.id === 13).estado, 'sin-datos');
});

test('partner meetings come from the CRM log', () => {
  const ctx = { ...vacio, desde: '2026-12-07', reuniones: { '2026-12-01': 3, '2026-12-08': 1, '2026-12-09': 2 } };
  assert.equal(k(tablero(ctx, '2026-12-10'), 7).valor, 3);
  assert.equal(k(tablero({ ...vacio, desde: '2026-12-07' }, '2026-12-10'), 7).valor, 0);
});
