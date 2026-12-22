import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entorno, siembra } from './entorno.mjs';
import worker from '../src/worker.js';
import { urlSegura, limiteDe, atajo } from '../src/comun.js';
import { liga, mandaResumen } from '../src/resumen.js';
import { leer, dondePedir, guardaXML } from '../src/proceso.js';

const U = 'http://localhost:8799';
const pide = async (env, ruta, method = 'GET', body, tipo = 'application/json') => { const r = await worker.fetch(new Request(ruta.startsWith('http') ? ruta : U + '/api' + ruta, { method, ...(body === undefined ? {} : { headers: { 'content-type': tipo }, body: tipo === 'application/json' ? JSON.stringify(body) : body }) }), env); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j }; };
const fila = (env, id) => env.DB.prepare('SELECT * FROM tickets WHERE id=?').bind(id).first();
const xml = (o = {}) => new TextEncoder().encode(`<?xml version="1.0"?><cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital" Version="4.0" Fecha="2026-12-10T10:00:00" SubTotal="100" Total="${o.total || '116.00'}" Moneda="MXN" TipoDeComprobante="I" MetodoPago="PUE"><cfdi:Emisor Rfc="AAA010101AAA" Nombre="TIENDA" RegimenFiscal="601"/><cfdi:Receptor Rfc="${o.rfc || 'EKU9003173C9'}" Nombre="EMPRESA DE PRUEBA" UsoCFDI="G03"/><cfdi:Conceptos><cfdi:Concepto ClaveProdServ="01010101" Cantidad="1" ClaveUnidad="H87" Descripcion="Cosa" ValorUnitario="100" Importe="100"/></cfdi:Conceptos><cfdi:Complemento><tfd:TimbreFiscalDigital UUID="${o.uuid || '11111111-1111-1111-1111-111111111111'}" FechaTimbrado="2026-12-10T10:00:00"/></cfdi:Complemento></cfdi:Comprobante>`);

test('sin la firma del Hub no contesta nada', async () => {
  const env = entorno({ ENVIRONMENT: '', DEV_USER: '' }); assert.equal((await pide(env, '/estado')).s, 401);
  const r = await worker.fetch(new Request(U + '/api/estado', { headers: { 'X-DB-User': btoa('{"email":"x@dosbuhos.com"}'), 'X-DB-Ts': String(Math.floor(Date.now() / 1000)), 'X-DB-Sig': 'falsa' } }), env); assert.equal(r.status, 401);
});
test('una dirección interna nunca se abre', () => { for (const u of ['http://127.0.0.1/', 'http://localhost/x', 'http://169.254.169.254/', 'http://[::1]/', 'javascript:alert(1)', 'http://a:b@c.com']) assert.equal(urlSegura(u), '', u); assert.equal(urlSegura('factura.tienda.mx'), 'https://factura.tienda.mx/'); });
test('plazos y atajo', () => { assert.equal(limiteDe({ fecha: '2026-12-09', comercio: 'Luka Pokes', url: '', qr: '' }), '2026-12-16'); assert.equal(limiteDe({ fecha: '2026-11-04', comercio: 'X', url: '', qr: '' }), '2026-11-30'); assert.match(atajo('https://portal-corntech.web.app/?codigo=AB'), /view2\?codigo=AB$/); });
test('la foto de un ticket queda con folio y arranca el proceso', async () => {
  const env = entorno(), foto = new Uint8Array(3000), a = await pide(env, '/tickets?qr=https%3A%2F%2Ftienda.mx%2F1', 'POST', foto, 'image/jpeg'); assert.equal(a.s, 201); assert.equal(a.j.folio, 'T-0001'); assert.equal(a.j.reembolso, ''); assert.equal(env.corridas.length, 1);
  assert.equal((await pide(env, '/tickets', 'POST', new Uint8Array(3000), 'text/html')).s, 415);
});
test('un recibo de Estados Unidos no pide factura: queda por reembolsar y se paga', async () => {
  const env = entorno(), a = await pide(env, '/tickets?canal=eeuu', 'POST', new Uint8Array(3000), 'image/jpeg'); assert.equal(a.j.moneda, 'USD'); assert.equal(a.j.a_quien, 'Eric');
  await pide(env, `/tickets/${a.j.id}`, 'PUT', { comercio: 'Home Depot', total: '50.25', fecha: '2026-12-10' }); assert.equal(await leer(env, a.j.id), false); assert.equal((await fila(env, a.j.id)).estado, 'recibo');
  assert.equal((await pide(env, '/reembolsos', 'POST', { ids: [a.j.id], como: 'bitcoin' })).s, 400);
  assert.equal((await pide(env, '/reembolsos', 'POST', { ids: [a.j.id], como: 'cheque', ref: '1021', en: '2026-12-20' })).j.cuantos, 1);
  const t = await fila(env, a.j.id); assert.deepEqual([t.reembolso, t.pagado_como, t.pagado_ref, t.pagado_en], ['pagado', 'cheque', '1021', '2026-12-20']);
  assert.equal((await pide(env, '/reembolsos', 'POST', { ids: [a.j.id], como: 'cheque' })).s, 400, 'no se paga dos veces');
});
test('un portal que siempre pide comprobar que es persona va directo a una persona', async () => {
  const env = entorno(); await siembra(env, [{ canal: 'linea', estado: 'tramite', comercio: 'Viva Aerobus', fecha: '2026-12-01', total: 10 }]);
  assert.equal(await dondePedir(env, 1), false); const t = await fila(env, 1); assert.deepEqual([t.estado, t.motivo, t.correo_vendedor], ['manual', 'captcha', 'facturacion.electronica@vivaaerobus.com']);
});
test('repetido, y la palabra de la persona vale', async () => {
  const env = entorno(), x = { estado: 'leyendo', comercio: 'Tienda', fecha: '2026-12-01', total: 10 }; await siembra(env, [x, x]);
  assert.equal(await leer(env, 2), false); assert.equal((await fila(env, 2)).estado, 'duplicado'); await pide(env, '/tickets/2/marca', 'POST', { que: 'distinto' }); assert.equal(await leer(env, 2), true);
});
test('solo entra un XML nuestro y por el monto de la compra', async () => {
  const env = entorno(); await siembra(env, [{ estado: 'manual', comercio: 'Tienda', total: 116 }, { estado: 'manual', comercio: 'Otra', total: 116 }]); const t = await fila(env, 1);
  assert.match(await guardaXML(env, t, xml({ rfc: 'XAXX010101000' })), /a nombre de/); assert.match(await guardaXML(env, t, xml({ total: '900.00' })), /La factura es por/); assert.equal(await guardaXML(env, t, xml()), ''); assert.equal((await fila(env, 1)).estado, 'facturado');
  assert.match(await guardaXML(env, await fila(env, 2), xml()), /ya está en T-0001/);
});
test('el resumen: sale, no se repite, y su página marca y paga', async () => {
  const env = entorno(); await siembra(env, [{ estado: 'manual', comercio: '<b>Tienda</b>', total: 100 }, { canal: 'eeuu', estado: 'recibo', comercio: 'HEB', total: 20, moneda: 'USD', reembolso: 'pendiente', a_quien: 'Eric' }, { estado: 'facturado', comercio: 'Ya', total: 5, reembolso: 'pendiente', a_quien: 'Eric' }]);
  assert.match((await mandaResumen(env)).error, /Falta el correo/); assert.equal((await pide(env, '/ajustes', 'PUT', { brenda_correo: 'a@gmail.com' })).s, 400); await pide(env, '/ajustes', 'PUT', { brenda_correo: 'uno@dosbuhos.com, dos@dosbuhos.com' });
  assert.equal((await mandaResumen(env)).ok, true); assert.ok(env.correos[0][2].includes('&lt;b&gt;')); assert.ok(env.correos[0][2].includes('$20.00 USD')); assert.ok((await mandaResumen(env)).omitido);
  const l = await liga(env), d = await pide(env, l + '/datos'); assert.equal(d.j.tickets.length, 1); assert.equal(d.j.reembolsos.length, 2);
  assert.equal((await pide(env, l + '/marca/3', 'POST', { que: 'no_dan' })).s, 404, 'una ya facturada no se cambia desde la liga');
  assert.equal((await pide(env, l + '/marca/1', 'POST', { que: 'pedida' })).j.estado, 'pedida'); assert.equal((await pide(env, l + '/paga', 'POST', { ids: [2, 3], como: 'transferencia' })).j.cuantos, 2);
  assert.equal((await pide(env, l.slice(0, -1) + (l.endsWith('0') ? '1' : '0') + '/datos')).s, 403);
});
test('el CSV no lleva fórmulas', async () => { const env = entorno(); await siembra(env, [{ estado: 'manual', comercio: '=HYPERLINK("x")', fecha: '2026-12-02', total: 1 }]); assert.ok((await pide(env, '/gastos.csv?mes=2026-12')).j.includes(`"'=HYPERLINK`)); });
