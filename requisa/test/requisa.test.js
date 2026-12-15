import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCFDI, normalizaUnidad, huella, ivaEsperado } from '../src/cfdi.js';
import { unzip } from '../src/zip.js';
import { revisaCFDI, revisaIVA, revisaPrecio, revisaCadencia, revisaFraccionamiento } from '../src/intel.js';

const dump = new URL('./fixtures/dump.zip', import.meta.url);

test('lee un CFDI real y saca el precio por unidad base', async () => {
  const files = [];
  for await (const f of unzip(await readFile(dump).then((b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), (n) => n.endsWith('.xml'))) files.push(f);
  assert.equal(files.length, 2, 'solo los .xml');

  const a = parseCFDI(new TextDecoder().decode(files[0].bytes), files[0].name);
  assert.equal(a.header.uuid, '11111111-1111-1111-1111-111111111111');
  assert.equal(a.header.emisor_rfc, 'AALA920220DQA');
  assert.equal(a.header.metodo_pago, 'PPD');
  assert.equal(a.items[0].precio_base, 55);          // 1100 / 20 kg
  assert.equal(a.items[0].unidad_base, 'kg');
});

test('un paquete de 12 rollos se vuelve precio por rollo', async () => {
  const u = normalizaUnidad('Papel higienico jumbo paquete de 12 rollos', 'XPK');
  assert.equal(u.unidad_base, 'pza');
  assert.equal(u.factor, 12);
});

test('la huella junta dos redacciones del mismo producto', () => {
  assert.equal(huella('Gatos - Whiskas Alimento - Bulto de 20 Kg'), huella('WHISKAS ALIMENTO GATOS 20KG'));
});

test('el IVA 0% en croquetas levanta bandera: ahi la tasa es ley', () => {
  assert.equal(ivaEsperado('10121801').tasa, 0.16);
  const b = revisaIVA({ clave_prodserv: '10121801', descripcion: 'croquetas', iva_tasa: 0, importe: 1100 },
    null, { uuid: 'u', emisor_rfc: 'r' });
  assert.equal(b.tipo, 'iva_mal');
});

test('el agua embotellada al 16% ya no levanta bandera', () => {
  // 50202310 sits in the "alimentos" range but is correctly 16%. The old hardcoded table called this
  // an error 275 times over five years; nothing in law says it is one.
  assert.equal(ivaEsperado('50202310'), null);
  const norma = { tasa: 0.16, n: 275, pct: 0.97 };
  assert.equal(revisaIVA({ clave_prodserv: '50202310', descripcion: 'AGUA JUMEX 600 ML', iva_tasa: 0.16, importe: 20 },
    norma, { uuid: 'u', emisor_rfc: 'r' }), null);
});

test('una clave con tasas mezcladas no dice nada', () => {
  // 60/40 across the ledger is the vendor deciding per product, not a mistake anyone can call.
  const mezclada = { tasa: 0.16, n: 200, pct: 0.6 };
  assert.equal(revisaIVA({ clave_prodserv: '99999999', descripcion: 'x', iva_tasa: 0, importe: 10 },
    mezclada, { uuid: 'u', emisor_rfc: 'r' }), null);
  // but a near-unanimous family with volume does
  const firme = { tasa: 0.16, n: 300, pct: 0.98 };
  assert.equal(revisaIVA({ clave_prodserv: '99999999', descripcion: 'x', iva_tasa: 0, importe: 10 },
    firme, { uuid: 'u', emisor_rfc: 'r' }).tipo, 'iva_mal');
});

test('una PPD no levanta bandera al cargarla', () => {
  // Every deferred factura is PPD: flagging on sight marked all 2,374 of them. Only the ones still
  // without a complemento after dias_ppd matter, and that is decided in the repaso.
  const b = revisaCFDI({ uuid: 'u', emisor_rfc: 'r', metodo_pago: 'PPD', forma_pago: '99', total: 1100 }, []);
  assert.deepEqual(b, []);
});

test('una subida de precio se detecta contra el promedio', () => {
  const hist = [{ precio_base: 50 }, { precio_base: 52 }, { precio_base: 51 }];
  const b = revisaPrecio({ id: 1, nombre: 'Croquetas', unidad_base: 'kg' }, { precio_base: 62, importe: 1240, emisor_rfc: 'r' }, hist, 8);
  assert.equal(b.tipo, 'precio_alza');
  assert.match(b.detalle, /kg/);
  assert.equal(revisaPrecio({ id: 1, nombre: 'x', unidad_base: 'kg' }, { precio_base: 52, importe: 1, emisor_rfc: 'r' }, hist, 8), null);
});

test('comprar mucho mas seguido se detecta', () => {
  const f = ['2026-01-01', '2026-01-19', '2026-02-06', '2026-02-24', '2026-02-28'];
  const b = revisaCadencia({ id: 1, nombre: 'Papel' }, f);
  assert.equal(b.tipo, 'cadencia');
  assert.equal(revisaCadencia({ id: 1, nombre: 'Papel' }, f.slice(0, 4).concat('2026-03-14')), null);
});

test('compras partidas bajo el umbral se detectan', () => {
  const reqs = [
    { id: 1, folio: 'R-0001', solicitante: 'a@x', solicitante_nombre: 'A', monto_estimado: 4800, creado_at: '2026-11-01' },
    { id: 2, folio: 'R-0002', solicitante: 'a@x', solicitante_nombre: 'A', monto_estimado: 4700, creado_at: '2026-11-03' },
    { id: 3, folio: 'R-0003', solicitante: 'b@x', solicitante_nombre: 'B', monto_estimado: 4900, creado_at: '2026-11-03' },
  ];
  const b = revisaFraccionamiento(reqs, 5000, 7);
  assert.equal(b.length, 1);
  assert.equal(b[0].tipo, 'fraccionamiento');
});
