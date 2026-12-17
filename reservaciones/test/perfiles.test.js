// Guest profiles: Parrot's spellings of the house's wines, what one visit's checks say, a guest's profile against the
// house, and the whole read from earlier visits to their checks and lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vinoDe, consumoDe, perfilDe, referencia, perfiles } from '../src/perfiles.js';
import { growth, reserva, cuenta } from './d1.js';

test('the house\'s wines are named one way however Parrot spells them, with their style and how they were served', () => {
  const casos = [
    [['Copa Tempranillo GR 2022', 'Vinos por Copa'], ['Tempranillo GR', 'tinto', 'copa']],
    [['Tempranillo GR 2022 Copa', 'Vinos por Copa'], ['Tempranillo GR', 'tinto', 'copa']],
    [['Botella Tempranillo GR 2022', 'Vinos por Botella'], ['Tempranillo GR', 'tinto', 'botella']],
    [['Tienda Tempranillo GR 2022', 'Vino Para Llevar'], ['Tempranillo GR', 'tinto', 'llevar']],
    [['Tempranillo 1524 2021 Copa', 'Vinos por Copa'], ['1524 Tempranillo', 'tinto', 'copa']],
    [['Rosé Cab Franc Copeo', 'Vinos por Copa'], ['Rosé Cabernet Franc', 'rosado', 'copa']],
    [['Copa Cab Sauv GR', 'Vinos por Copa'], ['Cabernet Sauvignon GR', 'tinto', 'copa']],
    [['Cabernet Sauvignon 2023 Copa', 'Vinos por Copa'], ['Cabernet Sauvignon', 'tinto', 'copa']],
    [['Tienda Espontáneo Cab Sauvignon 2023', 'Vino Para Llevar'], ['Cabernet Sauvignon Espontáneo', 'tinto', 'llevar']],
    [['Botella Espontáneo Sauvignon Blanc 2023', 'Vinos por Botella'], ['Sauvignon Blanc Espontáneo', 'blanco', 'botella']],
    [['Copa Semillón Sauvignon Blanc 2021', 'Vinos por Copa'], ['Semillón Sauvignon Blanc', 'blanco', 'copa']],
    [['Copa Moscato Pet-Nat', 'Para Empezar'], ['Moscato Giallo Pet-Nat', 'espumoso', 'copa']],
    [['Moscato Giallo Espumoso Copa', 'Vinos por Copa'], ['1524 Espumoso Moscato', 'espumoso', 'copa']],
    [['Rosado Espumoso por Copa', 'Vinos por Copa'], ['1524 Espumoso Rosé', 'espumoso', 'copa']],
    [["Vin d'Orange Amre Copa", 'Postres y Fortificados'], ["Vin d'Orange Amère", 'aperitivo', 'copa']],
    [['Tienda 1524 Vermut Anaranjado 2023', 'Vino Para Llevar'], ['1524 Vermut Anaranjado', 'aperitivo', 'llevar']],
    [['Botella Anaranjado 2024', 'Vinos por Botella'], ['Anaranjado', 'naranja', 'botella']],
    [['Montepulciano 1524', 'Postres y Fortificados', 118800], ['Montepulciano', 'fortificado', 'botella']],
    [['Copa Sel Especial', 'Vinos por Copa'], ['Selección Especial', 'tinto', 'copa']],
    [['Tienda Búholais', 'Vino Para Llevar'], ['Buholais Petite Syrah', 'tinto', 'llevar']],
    [['Syrah Joven', 'Vinos por Copa'], ['Syrah Joven', 'tinto', 'copa']],
    [['Vino Nuevo 2025 Copa', 'Vinos por Copa'], ['Vino Nuevo', null, 'copa']],          // not in the list yet: its own name
  ];
  for (const [[nombre, cat, precio], esperado] of casos) {
    const v = vinoDe(nombre, cat, precio);
    assert.deepEqual(v && [v.nombre, v.estilo, v.forma], esperado, nombre);
  }
  for (const [nombre, cat] of [['Tienda Verjus', 'Vino Para Llevar'], ['Tarta de Limón', 'Postres y Fortificados'], ['Búho Spritz', 'Para Empezar'], ['Pizza Blanca', 'Pizzas']]) assert.equal(vinoDe(nombre, cat), null, nombre);
});

const linea = (nombre, cat, q, t) => ({ nombre, cat, q, t });
test('a guest\'s profile: spend per person against the house\'s top tenth, the style they drink, the last visit first', () => {
  const ultima = consumoDe([
    linea('Botella Tempranillo GR 2022', 'Vinos por Botella', 1, 89700), linea('Copa Mosaico Blanco 2023', 'Vinos por Copa', 2, 36000),
    linea('Tienda Tempranillo GR 2022', 'Vino Para Llevar', 2, 179400), linea('Rib Eye Wagyu', 'Platos Fuertes', 2, 190000),
    linea('Kale Toscano Compartir', 'Ensaladas', 1, 21000), linea('Birthday Dessert', 'Postres y Fortificados', 1, 0),
    linea('Maridaje', 'Degustaciones', 2, 390000), linea('Búho Spritz', 'Para Empezar', 2, 36000)]);
  assert.deepEqual(ultima.platos.map((p) => p.nombre), ['Rib Eye Wagyu', 'Kale Toscano']);     // the free dessert is no dish they chose
  assert.deepEqual(ultima.experiencias.map((x) => x.nombre), ['Maridaje']);
  const antes = consumoDe([linea('Tempranillo GR 2022 Copa', 'Vinos por Copa', 3, 64800), linea('Pizza Champiñones', 'Pizzas', 1, 26000)]);
  const casa = { porPersona: 60000, alto: 130000 };
  const p = perfilDe([{ fecha: '2026-11-14', personas: 4, mesa: 'M4', neto: 600000, ...ultima }, { fecha: '2026-10-03', personas: 2, mesa: 'M2', neto: 120000, ...antes }], casa);
  assert.deepEqual({ visitas: p.visitas, neto: p.neto, personas: p.personas, porPersona: p.porPersona, alto: p.alto, estilo: p.estilo, llevar: p.llevar },
    { visitas: 2, neto: 720000, personas: 6, porPersona: 120000, alto: false, estilo: 'tinto', llevar: 2 });
  assert.deepEqual(p.vinos, [{ nombre: 'Tempranillo GR', estilo: 'tinto', veces: 2 }, { nombre: 'Mosaico Blanco', estilo: 'blanco', veces: 1 }]);
  assert.deepEqual(p.ultima, { fecha: '2026-11-14', personas: 4, mesa: 'M4', neto: 600000,
    vinos: [{ nombre: 'Tempranillo GR', copas: 0, botellas: 1, llevar: 2 }, { nombre: 'Mosaico Blanco', copas: 2, botellas: 0, llevar: 0 }],
    platos: ['Rib Eye Wagyu', 'Kale Toscano'], experiencias: ['Maridaje'] });
  assert.equal(perfilDe([{ fecha: '2026-11-14', personas: 2, neto: 300000, ...antes }], casa).alto, true);      // 1,500 a person
  assert.equal(perfilDe([{ fecha: '2026-11-14', personas: 2, neto: 300000, ...antes }], null).alto, false);     // no yardstick, no label
  assert.equal(perfilDe([{ fecha: '2026-11-14', personas: 2, neto: 1, ...consumoDe([linea('Copa Mosaico Blanco 2023', 'Vinos por Copa', 1, 18000)]) }], casa).estilo, null);   // one glass tells nothing
});

test('the house\'s yardstick: spend per person on dine-in checks of the last 90 days with head counts, and the top tenth', async () => {
  const G = growth();
  // 36 checks of 400 a person and 4 of 1,500, and checks that do not count: before 4 Nov, take-away, voided, no count
  for (let i = 0; i < 36; i++) cuenta(G.db, { fecha: '2026-12-01', mesa: `A${i}`, comensales: 2, total: 92800, iva: 12800 });
  for (let i = 0; i < 4; i++) cuenta(G.db, { fecha: '2026-12-02', mesa: `B${i}`, comensales: 2, total: 348000, iva: 48000 });
  cuenta(G.db, { fecha: '2026-11-03', comensales: 1, total: 1160000, iva: 160000 });
  cuenta(G.db, { fecha: '2026-12-03', tipo: 'TAKE_OUT', comensales: 1, total: 1160000, iva: 160000 });
  cuenta(G.db, { fecha: '2026-12-03', estado: 'VOIDED', comensales: 1, total: 1160000, iva: 160000 });
  cuenta(G.db, { fecha: '2026-12-03', comensales: 0, total: 1160000, iva: 160000 });
  const r = await referencia(G.d1, '2026-12-17');
  assert.deepEqual(r, { porPersona: 51000, alto: 150000, cuentas: 40, desde: '2026-11-04', hasta: '2026-12-16' });
  assert.equal(await referencia(growth().d1, '2026-12-17'), null);                             // too few checks to say
});

test('profiles from earlier visits: their checks by table and time, and what was ordered on them', async () => {
  const G = growth();
  const v1 = reserva(G.db, { fecha: '2026-11-14', hora: '13:00', personas: 2, mesa: 'M4', estado: 'completed' });
  const v2 = reserva(G.db, { fecha: '2026-11-21', hora: '14:00', personas: 3, mesa: 'ARC1', estado: 'completed' });
  const viejo = reserva(G.db, { fecha: '2026-07-04', hora: '14:00', personas: 2, mesa: 'M4', estado: 'completed' });
  cuenta(G.db, { fecha: '2026-11-14', hora: '13:10', mesa: 'M4', comensales: 2, total: 232000, iva: 32000, items: [
    { nombre: 'Botella Syrah Joven 2024', categoria: 'Vinos por Botella', total: 60300 }, { nombre: 'Pizza Clásica', categoria: 'Pizzas', total: 26000 }] });
  cuenta(G.db, { fecha: '2026-11-14', hora: '19:00', mesa: 'M4', comensales: 2, total: 116000, iva: 16000 });   // another table's dinner
  cuenta(G.db, { fecha: '2026-11-21', hora: '14:05', mesa: 'ARC1', comensales: 3, total: 348000, iva: 48000, items: [
    { nombre: 'Copa Syrah Joven 2024', categoria: 'Vinos por Copa', cantidad: 3, total: 45000 }, { nombre: 'Tacos de Pato', categoria: 'Platos Fuertes', total: 32000 },
    { nombre: 'Copa Mosaico Blanco 2023', categoria: 'Vinos por Copa', total: 18000, estado: 'CANCELLED' }] });
  const historial = new Map([['hoy', { previas: [
    { id: v2, fecha: '2026-11-21', estado: 'completed', personas: 3, mesa: 'ARC1' }, { id: v1, fecha: '2026-11-14', estado: 'completed', personas: 2, mesa: 'M4' },
    { id: viejo, fecha: '2026-07-04', estado: 'completed', personas: 2, mesa: 'M4' }] }], ['nuevo', { previas: [] }]]);
  const r = await perfiles(G.d1, historial, '2026-11-26');
  assert.deepEqual([...r.porVisita], [[v2, 300000], [v1, 200000]]);                          // before Parrot: no check, no amount
  const p = r.porReserva.get('hoy');
  assert.deepEqual({ visitas: p.visitas, neto: p.neto, porPersona: p.porPersona, estilo: p.estilo }, { visitas: 2, neto: 500000, porPersona: 100000, estilo: 'tinto' });
  assert.deepEqual(p.vinos, [{ nombre: 'Syrah Joven', estilo: 'tinto', veces: 2 }]);
  assert.deepEqual(p.ultima.vinos, [{ nombre: 'Syrah Joven', copas: 3, botellas: 0, llevar: 0 }]);   // the cancelled glass is not theirs
  assert.deepEqual(p.ultima.platos, ['Tacos de Pato']);
  assert.equal(r.porReserva.has('nuevo'), false);
});
