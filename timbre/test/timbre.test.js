import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entorno, siembra } from './entorno.mjs';
import worker from '../src/worker.js';
import { urlSegura, limiteDe, atajo, whatsapp } from '../src/comun.js';
import { montoReembolso } from '../public/reglas.js';
import { liga, mandaResumen } from '../src/resumen.js';
import { leer, dondePedir, intentar, guardaXML } from '../src/proceso.js';
import { delPedido, revisaContabilidad } from '../src/contabilidad.js';
import { revisaSAT, expresion, lee as leeSAT } from '../src/sat.js';

import { pareja, revisaCorreo, sinRespuesta } from '../src/correo.js';
import { fila as renglon, leeEstado, cruza } from '../src/tarjetas.js';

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
  const env = entorno(); await siembra(env, [{ estado: 'manual', comercio: '<b>Tienda</b>', total: 100 }, { canal: 'eeuu', estado: 'recibo', comercio: 'HEB', total: 20, moneda: 'USD', reembolso: 'pendiente', pago: 'persona', a_quien: 'Eric' }, { estado: 'facturado', comercio: 'Ya', total: 5, reembolso: 'pendiente', pago: 'persona', a_quien: 'Eric' }]);
  assert.match((await mandaResumen(env)).error, /Falta el correo/); assert.equal((await pide(env, '/ajustes', 'PUT', { brenda_correo: 'a@gmail.com' })).s, 400); await pide(env, '/ajustes', 'PUT', { brenda_correo: 'uno@dosbuhos.com, dos@dosbuhos.com' });
  assert.equal((await mandaResumen(env)).ok, true); assert.ok(env.correos[0][2].includes('&lt;b&gt;')); assert.ok(env.correos[0][2].includes('$20.00 USD')); assert.ok((await mandaResumen(env)).omitido);
  const l = await liga(env), d = await pide(env, l + '/datos'); assert.equal(d.j.tickets.length, 1); assert.equal(d.j.reembolsos.length, 2);
  assert.equal((await pide(env, l + '/marca/3', 'POST', { que: 'no_dan' })).s, 404, 'una ya facturada no se cambia desde la liga');
  assert.equal((await pide(env, l + '/marca/1', 'POST', { que: 'pedida' })).j.estado, 'pedida'); assert.equal((await pide(env, l + '/paga', 'POST', { ids: [2, 3], como: 'transferencia' })).j.cuantos, 2);
  assert.equal((await pide(env, l.slice(0, -1) + (l.endsWith('0') ? '1' : '0') + '/datos')).s, 403);
});
test('el CSV no lleva fórmulas', async () => { const env = entorno(); await siembra(env, [{ estado: 'manual', comercio: '=HYPERLINK("x")', fecha: '2026-12-02', total: 1 }]); assert.ok((await pide(env, '/gastos.csv?mes=2026-12')).j.includes(`"'=HYPERLINK`)); });

test('la factura del correo busca su compra, y ante la duda no toca nada', () => {
  const f = { total: 116, moneda: 'MXN', fecha: '2026-12-10', emisor_rfc: 'AAA010101AAA', emisor_nombre: 'CONCESIONARIA VUELA COMPANIA DE AVIACION' }, t = (o) => ({ id: 1, total: 116, moneda: 'MXN', fecha: '2026-12-09', estado: 'manual', comercio: 'Volaris', rfc_emisor: '', creado: 0, ...o });
  assert.equal(pareja(f, [t()])?.id, 1); assert.equal(pareja(f, [t(), t({ id: 2 })]), null, 'dos iguales'); assert.equal(pareja(f, [t({ comercio: 'Pemex' })]), null, 'otro nombre y nadie la ha pedido');
  assert.equal(pareja(f, [t({ comercio: 'Pemex', estado: 'pedida' })])?.id, 1); assert.equal(pareja(f, [t({ rfc_emisor: 'BBB010101BBB' })]), null); assert.equal(pareja(f, [t({ fecha: '2026-12-20' })]), null, 'factura anterior a la compra'); assert.equal(pareja(f, [t({ moneda: 'USD' })]), null);
});
test('tres paquetes iguales del mismo vendedor: cada factura toma el siguiente que espera', () => {
  const f = { fecha: '2026-12-23', total: 410.2, moneda: 'MXN', emisor_rfc: 'DCM991109KR2', emisor_nombre: 'DEREMATE.COM DE MEXICO' }, t = (id, o = {}) => ({ id, comercio: 'Mercado Libre, copas de grappa', rfc_emisor: 'DCM991109KR2', fecha: '2026-12-02', total: 410.2, moneda: 'MXN', estado: 'manual', creado: 0, ...o });
  assert.equal(pareja(f, [t(1), t(2), t(3)])?.id, 1); assert.equal(pareja(f, [t(1), t(2, { fecha: '2026-12-10' })]), null, 'dos compras distintas');
});
test('revisa el correo: guarda XML y PDF, y no vuelve a leer lo visto', async () => {
  let leidos = 0; const CORREO = { list: async () => ({ mensajes: [{ id: 'a1', ms: Date.now() }], siguiente: null }), adjuntos: async () => { leidos++; return [{ nombre: 'f.xml', bytes: xml() }, { nombre: 'f.pdf', bytes: new TextEncoder().encode('%PDF-1.4 ' + 'x'.repeat(100)) }]; } };
  const env = entorno({ CORREO }); await siembra(env, [{ estado: 'pedida', comercio: 'La Tienda', fecha: '2026-12-09', total: 116 }]);
  assert.deepEqual(await revisaCorreo(env), { nuevos: 1, casados: 1 }); const t = await fila(env, 1); assert.equal(t.estado, 'facturado'); assert.ok(t.pdf_key); const n = leidos; assert.deepEqual(await revisaCorreo(env), { nuevos: 0, casados: 0 }); assert.equal(leidos, n);
});
test('lo pedido que no llega en 5 días vuelve a rojo', async () => {
  const env = entorno(), D = 864e5; await siembra(env, [{ estado: 'pedida', comercio: 'A', pedida_en: Date.now() - 6 * D }, { estado: 'pedida', comercio: 'B', pedida_en: Date.now() - 2 * D, creado: Date.now() - 30 * D }]);
  assert.equal(await sinRespuesta(env), 1); assert.equal((await fila(env, 1)).estado, 'manual'); assert.equal((await fila(env, 2)).estado, 'pedida');
});
test('una fila del estado de cuenta: nunca guarda números largos', () => { assert.deepEqual(renglon('2026-12-01|OXXO 4152313412341234|1,250.50|MXN|MX|comidas'), { fecha: '2026-12-01', comercio: 'OXXO', monto: 1250.5, moneda: 'MXN', mx: true, categoria: 'comidas' }); assert.equal(renglon('Saldo anterior|x|-5|MXN|MX'), null); });
test('la auditoría de una tarjeta', async () => {
  const env = entorno(); env.REQUISA = { prepare: () => ({ bind: () => ({ all: async () => ({ results: [{ uuid: 'Q1', emisor_nombre: 'FERRETERIA EL TORNILLO SA', fecha: '2026-12-06', total: 330, moneda: 'MXN' }] }) }) }) };
  await siembra(env, [{ estado: 'facturado', comercio: 'Luka Pokes', fecha: '2026-12-09', total: 375, uuid: 'u1' }, { estado: 'manual', comercio: 'Pemex', fecha: '2026-12-02', total: 900 }, { canal: 'linea', estado: 'espera', comercio: 'Volaris', fecha: '2026-12-13', total: 18000 }]);
  await env.ARCHIVO.put('estados/x', new TextEncoder().encode('fecha,comercio,monto\n'), { httpMetadata: { contentType: 'text/csv' } }); await env.DB.prepare("INSERT INTO estados_cuenta (archivo_key, subido) VALUES ('estados/x', 1)").run();
  const filas = ['2026-12-10|LUKA POKES QRO|375.00|MXN|MX|comidas', '2026-12-02|GASOLINERA|900|MXN|MX|gasolina', '2026-12-05|FERRETERIA TORNILLO|330.00|MXN|MX|mantenimiento', '2026-12-07|OXXO|88.50|MXN|MX|comidas', '2026-12-07|OXXO|88.50|MXN|MX|comidas', '2026-12-08|HEB SAN ANTONIO|40|MXN|US|comidas', '2026-12-13|VOLARIS|1000|USD|MX|vuelos'];
  await leeEstado(env, 1, async () => ({ content: [{ type: 'tool_use', name: 'cargos', input: { banco: 'BBVA', tarjeta: '4152313412341234', filas } }] }));
  const d = (await pide(env, '/tarjetas/1')).j; assert.equal(d.tarjeta, '1234'); assert.deepEqual(d.cargos.map((c) => [c.comercio.split(' ')[0], c.estado]), [['GASOLINERA', 'pedida'], ['FERRETERIA', 'ok'], ['OXXO', 'falta'], ['OXXO', 'falta'], ['HEB', 'no_lleva'], ['LUKA', 'ok'], ['VOLARIS', 'pedida']]); assert.equal(env.r2.has('estados/x'), false, 'el archivo se borra');
  const ids = d.cargos.filter((c) => c.estado === 'falta').map((c) => c.id); assert.equal((await pide(env, '/tarjetas/1/pedir', 'POST', { ids })).j.cuantos, 2); assert.equal((await pide(env, '/tarjetas/1/pedir', 'POST', { ids })).j.cuantos, 0); await cruza(env, 1);
  assert.equal((await env.DB.prepare("SELECT COUNT(*) n FROM cargos WHERE estado='falta'").first()).n, 0); assert.equal((await env.DB.prepare('SELECT COUNT(DISTINCT ticket_id) n FROM cargos WHERE ticket_id IS NOT NULL').first()).n, 5);
});
test('las tarjetas solo las ve un administrador', async () => { const env = entorno({ ENVIRONMENT: '', DEV_USER: '', HUB_SECRET: 'k' }), u = btoa(JSON.stringify({ email: 'x@dosbuhos.com', name: 'X' })), ts = String(Math.floor(Date.now() / 1000)), k = await crypto.subtle.importKey('raw', new TextEncoder().encode('k'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${ts}.${JSON.stringify({ email: 'x@dosbuhos.com', name: 'X' })}`))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), H = { 'X-DB-User': u, 'X-DB-Ts': ts, 'X-DB-Sig': sig };
  assert.equal((await worker.fetch(new Request(U + '/api/estado', { headers: H }), env)).status, 200); for (const p of ['/tarjetas', '/tarjetas/1']) assert.equal((await worker.fetch(new Request(U + '/api' + p, { headers: H }), env)).status, 403); });

test('personal, una parte, y quién le debe a quién', async () => {
  const env = entorno(); await siembra(env, [{ estado: 'facturado', comercio: 'Costco', fecha: '2026-12-10', total: 1000, nombre: 'Eric', creado_por: 'otro@dosbuhos.com' }, { estado: 'manual', motivo: 'sin_portal', comercio: 'Cine', fecha: '2026-12-11', total: 300, nombre: 'Eric' }]);
  await pide(env, '/tickets/1', 'PUT', { parte: '250', pago: 'empresa' }); let t = await fila(env, 1); assert.deepEqual([t.personal, t.parte, t.reembolso], [0, 250, 'pendiente']);
  let c = (await pide(env, '/estado')).j.tickets.find((x) => x.id === 1); assert.deepEqual([c.monto_r, c.debe], [250, true], 'Eric le debe a la empresa');
  await pide(env, '/tickets/1', 'PUT', { pago: 'persona' }); c = (await pide(env, '/estado')).j.tickets.find((x) => x.id === 1); assert.deepEqual([c.monto_r, c.debe], [750, false], 'la empresa le debe a Eric lo que no fue personal');
  assert.equal((await pide(env, '/tickets/1', 'PUT', { parte: '1000' })).s, 400);
  await pide(env, '/tickets/2', 'PUT', { personal: true }); t = await fila(env, 2); assert.deepEqual([t.estado, t.motivo, t.reembolso], ['sin_factura', 'personal', ''], 'nadie persigue la factura ni inventa una deuda');
  assert.ok(!(await pide(env, '/gastos.csv?mes=2026-12')).j.includes('Cine')); assert.ok((await pide(env, '/gastos.csv?ids=2')).j.includes('Cine'));
  await pide(env, '/tickets/2', 'PUT', { personal: false }); assert.equal((await fila(env, 2)).estado, 'tramite'); assert.equal(env.corridas.length, 1);
});
test('varios a la vez, y la categoría se aprende', async () => {
  const env = entorno(), x = { estado: 'facturado', fecha: '2026-12-10', total: 10, categoria: 'otros' }; await siembra(env, [{ ...x, comercio: 'A' }, { ...x, comercio: 'B' }, { ...x, comercio: 'C' }]);
  assert.equal((await pide(env, '/tickets/lote', 'POST', { ids: [1, 2], categoria: 'eventos' })).j.cuantos, 2); assert.deepEqual([(await fila(env, 1)).categoria, (await fila(env, 1)).cat_manual, (await fila(env, 3)).categoria], ['eventos', 1, 'otros']);
  assert.equal((await pide(env, '/tickets/lote', 'POST', { ids: [2, 3], borrar: true })).j.cuantos, 2); assert.equal(await fila(env, 3), null);
});
test('la misma foto dos veces es un solo gasto, y un PDF también entra', async () => {
  const env = entorno(), a = await pide(env, '/tickets?id=abcdefgh1', 'POST', new Uint8Array(3000), 'image/jpeg'), b = await pide(env, '/tickets?id=abcdefgh1', 'POST', new Uint8Array(3000), 'image/jpeg'); assert.equal(a.j.id, b.j.id); assert.equal(env.corridas.length, 1);
  assert.equal((await pide(env, '/tickets?id=abcdefgh2', 'POST', new Uint8Array(3000), 'application/pdf')).j.foto, 'pdf');
});
test('el zip para contabilidad se puede abrir', async () => {
  const { unzip } = await import('../src/zip.js'), env = entorno(); await siembra(env, [{ estado: 'facturado', comercio: 'Café Ñu', fecha: '2026-12-10', total: 1, xml_key: 'x', foto_key: 'f.jpg' }]); await env.ARCHIVO.put('x', new TextEncoder().encode('<xml/>')); await env.ARCHIVO.put('f.jpg', new Uint8Array([1, 2, 3]));
  const r = await worker.fetch(new Request(U + '/api/paquete.zip?mes=2026-12'), env), o = {}; for await (const f of unzip(await r.arrayBuffer())) o[f.name] = f.bytes.length; assert.deepEqual(o, { 'T-0001 2026-12-10 Cafe Nu.xml': 6, 'T-0001 2026-12-10 Cafe Nu ticket.jpg': 3 });
});

test('un número de WhatsApp queda listo para abrir el chat', () => { for (const [a, b] of [['415 123 4567', '524151234567'], ['+52 1 415 123 4567', '524151234567'], ['044 415 123 4567', '524151234567'], ['+1 (512) 555-0101', '15125550101'], ['1234567', ''], ['', '']]) assert.equal(whatsapp(a), b, a); });
test('sin portal: se pide a mano y se recuerda para el mismo comercio', async () => {
  const env = entorno(); await siembra(env, [{ canal: 'fisico', estado: 'tramite', comercio: 'La Fonda', fecha: '2026-12-20', total: 500, url: 'https://otra-fonda.com' }, { canal: 'fisico', estado: 'nuevo', comercio: 'LA FONDA', fecha: '2026-12-21', total: 300 }, { canal: 'fisico', estado: 'nuevo', comercio: 'La Fonda', fecha: '2026-12-22', total: 200, qr: 'https://lafonda.mx/factura' }]);
  const va = async (r, m, b) => { const x = await worker.fetch(new Request('http://localhost/api/' + r, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) }), env); return [x.status, await x.json()]; }, t = (id) => env.DB.prepare('SELECT * FROM tickets WHERE id=?').bind(id).first();
  assert.equal((await va('tickets/1/marca', 'POST', { que: 'directo' }))[0], 200); let a = await t(1); assert.deepEqual([a.estado, a.motivo, a.a_mano, a.corrida], ['manual', 'directo', 1, 1]);
  assert.equal((await va('tickets/1', 'PUT', { whatsapp: '123' }))[0], 400); assert.equal((await va('tickets/1', 'PUT', { whatsapp: '415 123 4567' }))[0], 200); a = await t(1); assert.equal(a.motivo_texto, 'Se pide por WhatsApp al 415 123 4567.');
  assert.equal(await dondePedir(env, 2), false); const b = await t(2); assert.deepEqual([b.estado, b.motivo, b.whatsapp, b.a_mano], ['manual', 'directo', '524151234567', 1]);
  assert.equal(await dondePedir(env, 3), true, 'si este ticket sí trae QR, se intenta el portal'); assert.equal((await t(3)).estado, 'tramite');
  await va('tickets/2/reintentar', 'POST'); assert.equal((await t(2)).a_mano, -1);
});
test('marcado a mano al tomar la foto, o mientras se lee, no busca portal', async () => {
  const env = entorno(); await siembra(env, []); const r = await worker.fetch(new Request('http://localhost/api/tickets?mano=1&id=abcdefgh1', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: new Uint8Array(1200) }), env), x = await r.json(); assert.equal(r.status, 201);
  const t = await env.DB.prepare('SELECT * FROM tickets WHERE id=?').bind(x.id).first(); assert.equal(t.a_mano, 1); await env.DB.prepare("UPDATE tickets SET comercio='Tacos Don Pepe', telefono='415 555 0000' WHERE id=?").bind(x.id).run();
  assert.equal(await dondePedir(env, x.id), false); assert.equal((await env.DB.prepare('SELECT motivo_texto m FROM tickets WHERE id=?').bind(x.id).first()).m, 'Se pide directo al comercio, tel. 415 555 0000.');
});
test('quien abre la lista puede guardar el contacto del comercio', async () => {
  const env = entorno(); await siembra(env, [{ canal: 'fisico', estado: 'manual', motivo: 'sin_portal', comercio: 'La Fonda', fecha: '2026-12-20', total: 500 }]); const u = await liga(env);
  const r = await worker.fetch(new Request(`${u}/contacto/1`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ whatsapp: '4151234567', correo_vendedor: '' }) }), env); assert.equal(r.status, 200);
  const d = await (await worker.fetch(new Request(`${u}/datos`), env)).json(); assert.equal(d.tickets[0].whatsapp, '524151234567');
});

const sat = (estado, cod = 'S - Comprobante obtenido satisfactoriamente.', canc = '') => `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><ConsultaResponse xmlns="http://tempuri.org/"><ConsultaResult xmlns:a="http://schemas.datacontract.org/2004/07/Sat.Cfdi.Negocio.ConsultaCfdi.Servicio"><a:CodigoEstatus>${cod}</a:CodigoEstatus><a:EsCancelable>Cancelable con aceptación</a:EsCancelable><a:Estado>${estado}</a:Estado><a:EstatusCancelacion>${canc}</a:EstatusCancelacion></ConsultaResult></ConsultaResponse></s:Body></s:Envelope>`;
test('lo que contesta el SAT', () => {
  assert.equal(leeSAT(sat('Vigente')), 'vigente'); assert.equal(leeSAT(sat('Vigente', undefined, 'En proceso')), 'en_proceso'); assert.equal(leeSAT(sat('Cancelado')), 'cancelado');
  assert.equal(leeSAT(sat('No Encontrado', 'N - 602: Comprobante no encontrado.')), 'no_encontrado'); assert.equal(leeSAT(sat('No Encontrado', 'N - 601: La expresión impresa proporcionada no es válida.')), ''); assert.equal(leeSAT('<html>mantenimiento</html>'), '');
  assert.equal(expresion({ emisor: 'A&B010101AAA', receptor: 'EKU9003173C9', total: 116, uuid: 'U-1', sello: 'xxxx12345678' }), '?re=A&amp;B010101AAA&rr=EKU9003173C9&tt=116.00&id=U-1&fe=12345678');
});
test('una factura cancelada vuelve a pendientes, y la misma ya no entra', async () => {
  const env = entorno(); await siembra(env, [{ canal: 'fisico', estado: 'manual', comercio: 'Prueba', fecha: '2026-12-10', total: 116 }]); assert.equal(await guardaXML(env, await fila(env, 1), xml()), ''); let r = sat('Vigente'), n = 0; const busca = async (u, o) => { n++; assert.match(o.body, /tt=116\.00/); return new Response(r); };
  await revisaSAT(env, { busca }); assert.equal((await fila(env, 1)).sat_estado, 'vigente'); await revisaSAT(env, { busca }); assert.equal(n, 1, 'no pregunta otra vez el mismo día');
  const luego = Date.now() + 8 * 864e5; await revisaSAT(env, { ahora: luego, busca: async () => { throw new Error('caído'); } }); assert.equal((await fila(env, 1)).estado, 'facturado', 'si el SAT falla no cambia nada');
  r = sat('Cancelado'); assert.deepEqual(await revisaSAT(env, { ahora: luego + 8 * 864e5, busca }), { vistas: 1, canceladas: 1 }); const t = await fila(env, 1); assert.deepEqual([t.estado, t.motivo], ['manual', 'cancelada']); assert.match(await guardaXML(env, t, xml()), /cancelaron/);
});
test('un ticket en varias fotos es un solo gasto y se lee al llegar la última', async () => {
  const env = entorno(); await siembra(env, []); const sube = async (r) => { const x = await worker.fetch(new Request(U + '/api' + r, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: new Uint8Array(1200) }), env); return [x.status, await x.json()]; };
  const [, t] = await sube('/tickets?id=largo-0001&parte=1'); assert.equal(env.corridas.length, 0); await sube(`/tickets/${t.id}/foto?n=1`); await sube(`/tickets/${t.id}/foto?n=1`); assert.equal(env.corridas.length, 0); await sube(`/tickets/${t.id}/foto?n=2&fin=1`); assert.equal(env.corridas.length, 1);
  assert.equal(JSON.parse((await fila(env, t.id)).fotos).length, 2, 'mandada dos veces, guardada una'); assert.equal((await worker.fetch(new Request(`${U}/api/tickets/${t.id}/foto?n=2`), env)).status, 200); assert.equal((await sube(`/tickets/${t.id}/foto?n=5`))[0], 400);
  await env.DB.prepare("UPDATE tickets SET estado='manual', comercio='X' WHERE id=?").bind(t.id).run(); await sube(`/tickets/${t.id}/foto`); const f = await fila(env, t.id); assert.deepEqual([f.estado, f.releer], ['leyendo', 1]);
  await worker.fetch(new Request(`${U}/api/tickets/${t.id}`, { method: 'DELETE' }), env); assert.equal(env.r2.size, 0, 'al borrar no queda ninguna foto');
});
test('la constancia se sube en Ajustes y sale en la lista', async () => {
  const env = entorno(); await siembra(env, []); assert.equal((await worker.fetch(new Request(U + '/api/constancia'), env)).status, 404); assert.equal((await worker.fetch(new Request(U + '/api/constancia', { method: 'POST', body: 'hola mundo' }), env)).status, 415);
  assert.equal((await worker.fetch(new Request(U + '/api/constancia', { method: 'POST', body: '%PDF-1.7 prueba' }), env)).status, 200); const l = await liga(env); assert.equal((await worker.fetch(new Request(l + '/constancia'), env)).status, 200); assert.equal((await worker.fetch(new Request(l.slice(0, -1) + 'z/constancia'), env)).status, 403);
});
test('el asunto del correo dice lo que vence', async () => {
  const env = entorno(); const d = new Date(Date.now() + 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' }); await siembra(env, [{ canal: 'fisico', estado: 'manual', motivo: 'captcha', comercio: 'A', total: 100, fecha: '2026-12-01', limite: d }, { canal: 'fisico', estado: 'manual', motivo: 'captcha', comercio: 'B', total: 50, fecha: '2026-12-01' }]);
  await env.DB.prepare("INSERT OR REPLACE INTO ajustes VALUES ('brenda_correo','facturacion@dosbuhos.com')").run(); await mandaResumen(env); assert.match(env.correos[0][1], /^Faltan 2 facturas por pedir \(\$150\.00\), 1 vence mañana$/);
});

test('los pedidos de Amazon y Mercado Libre se cierran con lo que ya tiene contabilidad', async () => {
  const { DatabaseSync } = await import('node:sqlite'), db = new DatabaseSync(':memory:'); db.exec("CREATE TABLE cfdi (uuid TEXT, tipo TEXT, emisor_rfc TEXT, emisor_nombre TEXT, receptor_rfc TEXT, fecha TEXT, total REAL, iva_trasladado REAL, moneda TEXT); CREATE TABLE cfdi_item (uuid TEXT, descripcion TEXT, fecha TEXT)");
  const mete = (u, r, n, f, tot, d) => { db.prepare("INSERT INTO cfdi VALUES (?,'I',?,?,'EKU9003173C9',?,?,1,'MXN')").run(u, r, n, f, tot); db.prepare('INSERT INTO cfdi_item VALUES (?,?,?)').run(u, d, f); };
  mete('AAAA0000-1', 'ANE140618P37', 'SERVICIOS COMERCIALES AMAZON MEXICO', '2026-12-06T10:00:00', 543.07, 'Amazon Basics - Funda protectora de colchón ajustable'); mete('BBBB0000-2', 'FIE010101AAA', 'FIERRO 300', '2026-12-03T10:00:00', 105, 'Extensión Eléctrica Doméstica 3 M Blanca Con Clavija Plana'); mete('CCCC0000-3', 'XXX010101AAA', 'OTRO VENDEDOR', '2026-12-05T10:00:00', 495, 'Servicio de limpieza'); mete('DDDD0000-4', 'FON010101AAA', 'LA FONDA DEL CENTRO', '2026-12-08T10:00:00', 300, 'Consumo');
  const REQUISA = { prepare: (q) => ({ bind: (...v) => ({ all: async () => ({ results: db.prepare(q).all(...v) }) }) }) }, env = entorno({ REQUISA }), ped = (o) => ({ canal: 'linea', estado: 'manual', motivo: 'cuenta', fecha: '2026-11-30', ...o });
  await siembra(env, [ped({ comercio: 'Amazon, funda de colchón', total: 543.06, datos: '{"Producto":"Amazon Basics Funda protectora"}' }), ped({ comercio: 'Mercado Libre, extensión', datos: '{"Producto":"Extensión Eléctrica Doméstica 3 M Blanca Con Clavija Plana Ed-3b"}' }), ped({ comercio: 'Amazon, funda iPad', total: 495, datos: '{"Producto":"ProCase Funda para iPad"}' }), { canal: 'fisico', estado: 'pedida', comercio: 'La Fonda', fecha: '2026-12-07', total: 300 }]);
  assert.equal(await revisaContabilidad(env), 3); assert.deepEqual([(await fila(env, 1)).estado, (await fila(env, 2)).total, (await fila(env, 3)).estado, (await fila(env, 4)).uuid], ['facturado', 105, 'manual', 'DDDD0000-4'], 'mismo monto de otro vendedor no cuenta');
  assert.equal(delPedido({ comercio: 'Amazon', total: 10, moneda: 'MXN', datos: '{}' }, [1, 2].map((i) => ({ uuid: 'u' + i, total: 10, moneda: 'MXN', emisor_rfc: 'ANE140618P37', conceptos: 'x' }))), null, 'dos posibles: ninguna');
});
test('un pedido no abre el robot ni va en el correo de Brenda', async () => { const env = entorno(); await siembra(env, [{ canal: 'linea', estado: 'nuevo', comercio: 'Mercado Libre, trampa', fecha: '2026-12-11', url: 'https://myaccount.mercadolibre.com.mx/my_purchases/1/status' }]); assert.equal(await dondePedir(env, 1), false); const t = await fila(env, 1); assert.deepEqual([t.estado, t.motivo], ['manual', 'cuenta']); const d = await (await worker.fetch(new Request((await liga(env)) + '/datos'), env)).json(); assert.equal(d.tickets.length, 0); });

test('sin señal: el cambio se ve igual que como lo guarda el servidor', async () => {
  const { uno } = await import('../public/reglas.js'), env = entorno(); await siembra(env, [{ canal: 'fisico', estado: 'manual', motivo: 'captcha', comercio: 'La Fonda', fecha: '2026-12-20', total: 500, nombre: 'Eric' }, { canal: 'fisico', estado: 'facturado', comercio: 'B', fecha: '2026-12-20', total: 80, nombre: 'Melanie' }]);
  const api = async (r, m = 'GET', b) => (await worker.fetch(new Request(`${U}/${r}`, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) }), env)).json(), de = async (id) => (await api('api/estado')).tickets.find((t) => t.id === id);
  const campos = ['estado', 'motivo', 'personal', 'parte', 'pago', 'reembolso', 'debe', 'monto_r', 'a_quien', 'total', 'categoria', 'nota', 'pagado_en', 'pagado_como'], pasos = [['api/tickets/1', 'PUT', { pago: 'persona' }], ['api/tickets/1', 'PUT', { parte: '100', personal: false }], ['api/tickets/1', 'PUT', { personal: true, parte: 0 }], ['api/tickets/1', 'PUT', { total: '$1,200.50', nota: 'x', categoria: 'comidas' }], ['api/tickets/1', 'PUT', { personal: false, parte: 0 }], ['api/tickets/1/marca', 'POST', { que: 'espera' }], ['api/tickets/2', 'PUT', { pago: 'persona' }], ['api/reembolsos', 'POST', { ids: [2], como: 'cheque', en: '2026-12-22', ref: '7' }], ['api/reembolsos', 'POST', { ids: [2], deshacer: true }]];
  for (const [ruta, method, cuerpo] of pasos) { const id = cuerpo.ids?.[0] || Number(ruta.match(/\d+/)[0]), v = uno(await de(id), { ruta, method, cuerpo }); await api(ruta, method, cuerpo); const s = await de(id); for (const k of campos) assert.equal(v[k] ?? '', s[k] ?? '', `${ruta} ${JSON.stringify(cuerpo)}: ${k}`); }
  assert.equal(uno(await de(1), { ruta: 'api/tickets/lote', method: 'POST', cuerpo: { ids: [1], borrar: true } }), null); assert.throws(() => uno({ id: 1, total: 50 }, { ruta: 'api/tickets/1', method: 'PUT', cuerpo: { parte: 80 } }), /menor que el total/);
});
test('una compra mandada dos veces se guarda una, y el respaldo trae todo para el teléfono', async () => {
  const env = entorno(); await siembra(env, [{ canal: 'fisico', estado: 'manual', comercio: 'La Fonda', fecha: '2026-12-20', total: 500, whatsapp: '524151234567' }]); const b = { id: 'abcdefgh-1', comercio: 'Amazon', fecha: '2026-12-20', total: '10' }, m = () => worker.fetch(new Request(U + '/api/linea', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }), env);
  await m(); await m(); assert.equal((await env.DB.prepare('SELECT COUNT(*) n FROM tickets').first()).n, 2); const r = await (await worker.fetch(new Request(U + '/api/respaldo'), env)).json(); assert.equal(r.tickets.length, 2); assert.equal(r.fiscal.rfc, 'EKU9003173C9'); assert.equal(r.tickets.find((t) => t.id === 1).whatsapp, '524151234567'); assert.ok(r.tickets.find((t) => t.id === 2).historial.length);
});

test('la tarjeta de una persona se recuerda: el siguiente ticket ya queda por reembolsar', async () => {
  const env = entorno({ ANTHROPIC_API_KEY: 'k' }); await siembra(env, [{ canal: 'fisico', estado: 'facturado', comercio: 'A', fecha: '2026-12-01', total: 10, tarjeta: '4417', pago: 'persona', a_quien: 'Eric', nombre: 'Eric' }, { canal: 'fisico', estado: 'leyendo', foto_key: 'f.jpg', nombre: 'Melanie' }]); await env.ARCHIVO.put('f.jpg', new Uint8Array(900), { httpMetadata: { contentType: 'image/jpeg' } });
  const antes = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'ticket', input: { es_ticket: true, pais: 'MX', comercio: 'Amazon', fecha: '2026-12-20', total: 300, moneda: 'MXN', tarjeta: '**** 4417', categoria: 'otros', codigos: [] } }], stop_reason: 'tool_use' }), { headers: { 'content-type': 'application/json' } });
  try { await leer(env, 2); } finally { globalThis.fetch = antes; } const t = await fila(env, 2); assert.deepEqual([t.tarjeta, t.pago, t.reembolso, t.a_quien], ['4417', 'persona', 'pendiente', 'Eric']);
});

const conLectura = async (input, fn) => { const antes = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'ticket', input: { es_ticket: true, pais: 'MX', moneda: 'MXN', categoria: 'comidas', codigos: [], ...input } }], stop_reason: 'tool_use' }), { headers: { 'content-type': 'application/json' } }); try { return await fn(); } finally { globalThis.fetch = antes; } };
test('una foto borrosa pide otra de cerca; la de cerca corrige lo leído, no lo escrito', async () => {
  const env = entorno({ ANTHROPIC_API_KEY: 'k' }); await siembra(env, [{ canal: 'fisico', estado: 'leyendo', foto_key: 'f.jpg', nombre: 'Eric', creado_por: 'eric@dosbuhos.com' }]); const jpg = { httpMetadata: { contentType: 'image/jpeg' } }; await env.ARCHIVO.put('f.jpg', new Uint8Array(900), jpg);
  const api = (r, m, b, h = {}) => worker.fetch(new Request(`${U}/api/${r}`, { method: m, headers: h, body: b }), env), sube = (q = '') => api('tickets/1/foto' + q, 'POST', new Uint8Array(900), { 'content-type': 'image/jpeg' });
  assert.equal(await conLectura({ comercio: 'La Fonda', fecha: '2026-12-20', total: 80, codigos: [{ nombre: 'Folio', valor: 'A1?2' }], ilegible: ['Total', 'Folio'] }, () => leer(env, 1)), false);
  let t = await fila(env, 1); assert.deepEqual([t.estado, t.motivo, t.dudas], ['manual', 'foto', '["total","Folio"]']); assert.match(t.motivo_texto, /el total y Folio/);
  assert.equal((await (await worker.fetch(new Request((await liga(env)) + '/datos'), env)).json()).tickets.length, 1);
  await api('tickets/1', 'PUT', JSON.stringify({ fecha: '2026-12-19' })); assert.equal((await fila(env, 1)).estado, 'manual');
  await sube('?sigue=1'); assert.equal(env.corridas.length, 0); await sube(); assert.equal(env.corridas.length, 1); t = await fila(env, 1); assert.deepEqual([t.releer, t.estado, JSON.parse(t.fotos).length], [1, 'leyendo', 2]);
  assert.equal(await conLectura({ comercio: 'La Fonda', fecha: '2026-12-20', total: 860, codigos: [{ nombre: 'Folio', valor: 'A182' }], ilegible: [] }, () => leer(env, 1)), true);
  t = await fila(env, 1); assert.deepEqual([t.total, t.fecha, JSON.parse(t.datos), t.dudas, t.releer], [860, '2026-12-19', { Folio: 'A182' }, '[]', 0]);
});
test('escribir lo que no se leía basta para seguir, y a la tercera foto ya no se pide otra', async () => {
  const env = entorno({ ANTHROPIC_API_KEY: 'k' }); await siembra(env, [{ canal: 'fisico', estado: 'manual', motivo: 'foto', dudas: '["Folio"]', datos: '{"Folio":"?"}', comercio: 'X', fecha: '2026-12-20', total: 5, foto_key: 'f.jpg', fotos: '["f.jpg.1","f.jpg.2"]' }]);
  await worker.fetch(new Request(U + '/api/tickets/1', { method: 'PUT', body: JSON.stringify({ datos: { Folio: 'A9' } }) }), env); let t = await fila(env, 1); assert.deepEqual([t.estado, t.dudas, t.escrito, env.corridas.length], ['tramite', '[]', '["datos.Folio"]', 1]);
  for (const k of ['f.jpg', 'f.jpg.1', 'f.jpg.2']) await env.ARCHIVO.put(k, new Uint8Array(900), { httpMetadata: { contentType: 'image/jpeg' } }); await env.DB.prepare('UPDATE tickets SET releer=1').run();
  await conLectura({ comercio: 'X', total: 5, fecha: '2026-12-20', ilegible: ['Caja', 'Folio'] }, () => leer(env, 1)); t = await fila(env, 1); assert.deepEqual([t.motivo, t.dudas, JSON.parse(t.datos).Folio], ['datos', '["Caja"]', 'A9']);
});
test('si el portal todavía no tiene el ticket se intenta cada día; un captcha no', async () => {
  const { aManual, cuandoOtra } = await import('../src/proceso.js'), env = entorno(), u = 'https://ejemplo.com/', lejos = '2099-01-01', f = { canal: 'fisico', estado: 'tramite', url: u, fecha: '2026-12-20', total: 9 };
  await siembra(env, [{ ...f, comercio: 'A', limite: lejos }, { ...f, comercio: 'B', limite: lejos }, { ...f, comercio: 'C', limite: lejos }]);
  await aManual(env, 1, 'todavia', 'No está registrado.'); await aManual(env, 2, 'captcha'); await aManual(env, 3, 'todavia', 'No está.'); let t = await fila(env, 1); assert.deepEqual([t.motivo, t.revisiones, t.revisar > Date.now()], ['todavia', 1, true]); assert.equal((await fila(env, 2)).revisar, 0);
  const lista = async () => (await (await worker.fetch(new Request((await liga(env)) + '/datos'), env)).json()).tickets.map((x) => x.comercio); assert.deepEqual((await lista()).sort(), ['A', 'B', 'C']);
  await worker.fetch(new Request(U + '/api/tickets/3/marca', { method: 'POST', body: JSON.stringify({ que: 'pedida' }) }), env); await env.DB.prepare('UPDATE tickets SET revisar=1').run(); env.corridas.length = 0;
  await worker.scheduled({ cron: '*/30 * * * *' }, env); assert.deepEqual(env.corridas.map((c) => c.params.id), [1]); assert.equal((await fila(env, 1)).estado, 'tramite');
  await env.DB.prepare("UPDATE tickets SET limite='2020-01-01', revisiones=3 WHERE id=1").run(); await aManual(env, 1, 'todavia', 'x'); t = await fila(env, 1); assert.deepEqual([t.motivo, t.revisar], ['datos', 0]); assert.match(t.motivo_texto, /4 intentos/); assert.ok((await lista()).includes('A'));
  assert.equal(cuandoOtra({ url: u, limite: '', revisiones: 10 }, 'todavia'), 0); assert.ok(cuandoOtra({ url: u, limite: '', revisiones: 9 }, 'todavia')); assert.equal(cuandoOtra({ url: u, limite: lejos, revisiones: 5 }, 'error'), 0);
});
test('un plazo de 48 horas: avisa en el momento, reintenta seguido y se recuerda para el comercio', async () => {
  const { aManual, cuandoOtra } = await import('../src/proceso.js'), { avisaUrgentes } = await import('../src/resumen.js'), { venceDe, plazoDe, uno } = await import('../public/reglas.js');
  assert.deepEqual(['hoy', '48', 'no', '0', '999', 'x', null].map(plazoDe), ['hoy', '48', 'no', '', '', '', '']); const c = Date.parse('2026-12-20T20:00:00-06:00');
  assert.equal(venceDe({ creado: c, fecha: '2026-12-20', hora: '14:30' }, '48'), Date.parse('2026-12-22T14:30:00-06:00')); assert.equal(venceDe({ creado: c, fecha: '2026-12-20' }, '24'), c + 864e5); assert.equal(venceDe({ creado: c, fecha: '2026-12-20' }, 'hoy'), Date.parse('2026-12-20T23:59:00-06:00')); assert.equal(venceDe({ creado: c }, 'no'), 0);
  const env = entorno({ ANTHROPIC_API_KEY: 'k' }), f = { canal: 'fisico', url: 'https://ejemplo.com/', total: 9, creado: Date.now(), creado_por: 'eric@dosbuhos.com' }; await siembra(env, [{ ...f, estado: 'tramite', comercio: 'La Fonda' }, { canal: 'fisico', estado: 'leyendo', foto_key: 'f.jpg', nombre: 'Eric' }, { ...f, estado: 'tramite', comercio: 'Otro' }]);
  await env.DB.prepare("INSERT INTO ajustes VALUES ('brenda_correo','facturacion@dosbuhos.com') ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor").run();
  const pon = (id, b) => worker.fetch(new Request(`${U}/api/tickets/${id}`, { method: 'PUT', body: JSON.stringify(b) }), env);
  await pon(1, { plazo: '48' }); let t = await fila(env, 1); assert.equal(t.vence, venceDe(t, '48')); assert.equal(env.correos.length, 0);   // the robot is still at it
  assert.equal((await pon(1, { plazo: '500' })).status, 400); assert.equal(uno({ ...t, espera: false }, { ruta: 'api/tickets/1', method: 'PUT', cuerpo: { plazo: '48' } }).limite, t.limite);
  await aManual(env, 1, 'todavia', 'No está.'); await aManual(env, 3, 'captcha'); t = await fila(env, 1); assert.ok(t.revisar - Date.now() < 4 * 36e5);
  assert.equal(await avisaUrgentes(env), 1); assert.equal(await avisaUrgentes(env), 0); assert.equal(env.correos[0][0], 'facturacion@dosbuhos.com'); assert.match(env.correos[0][1], /^URGENTE: factura de La Fonda, pedir antes de las /);
  assert.equal(await avisaUrgentes(env, t.vence - 11 * 36e5), 1); assert.equal(env.correos[1][0], 'facturacion@dosbuhos.com,eric@dosbuhos.com'); assert.equal(await avisaUrgentes(env, t.vence - 36e5), 0); assert.equal(cuandoOtra(t, 'todavia', t.vence - 36e5), 0);
  await env.ARCHIVO.put('f.jpg', new Uint8Array(900), { httpMetadata: { contentType: 'image/jpeg' } }); await conLectura({ comercio: 'La Fonda', fecha: new Date(Date.now() - 216e5).toISOString().slice(0, 10), total: 5 }, () => leer(env, 2)); t = await fila(env, 2); assert.equal(t.plazo, '48'); assert.ok(t.vence > Date.now());
  await pon(2, { plazo: 'no' }); t = await fila(env, 2); assert.deepEqual([t.vence, t.plazo], [0, 'no']);
});
test('lo nuevo le llega a Brenda a la mañana siguiente; los recordatorios, cada dos días', async () => {
  const { mandaResumen } = await import('../src/resumen.js'), env = entorno(); await siembra(env, [{ canal: 'fisico', estado: 'manual', motivo: 'captcha', comercio: 'A', total: 5 }]); await env.DB.prepare("INSERT INTO ajustes VALUES ('brenda_correo','facturacion@dosbuhos.com'), ('resumen_dias','2') ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor").run();
  const a = Date.now(); assert.ok((await mandaResumen(env, { ahora: a })).ok); assert.ok((await mandaResumen(env, { ahora: a + 864e5 })).omitido); await env.DB.prepare("INSERT INTO tickets (folio, canal, estado, motivo, comercio, creado, actualizado) VALUES ('T-0009','fisico','manual','captcha','B',1,1)").run(); assert.ok((await mandaResumen(env, { ahora: a + 864e5 })).ok);
});
test('lo que se contesta mientras se lee la foto no se pierde', async () => {
  const env = entorno({ ANTHROPIC_API_KEY: 'k' }); await siembra(env, [{ canal: 'fisico', estado: 'nuevo', foto_key: 'f.jpg', nombre: 'Eric', creado_por: 'eric@dosbuhos.com' }, { canal: 'fisico', estado: 'nuevo', foto_key: 'f.jpg', nombre: 'Eric', creado_por: 'eric@dosbuhos.com' }]); await env.ARCHIVO.put('f.jpg', new Uint8Array(900), { httpMetadata: { contentType: 'image/jpeg' } });
  const lee = async (id, b, x) => { await conLectura({ comercio: 'HEB', fecha: '2026-12-20', total: 96, ...x }, async () => { const f = globalThis.fetch; globalThis.fetch = async (...a) => { await worker.fetch(new Request(`${U}/api/tickets/${id}`, { method: 'PUT', body: JSON.stringify(b) }), env); return f(...a); }; await leer(env, id); }); return fila(env, id); };
  let t = await lee(1, { pago: 'empresa' }, { pais: 'US', moneda: 'USD' }); assert.deepEqual([t.canal, t.estado, t.pago, t.reembolso], ['eeuu', 'recibo', 'empresa', '']);
  t = await lee(2, { pago: 'persona', personal: true, plazo: '48' }, { total: 97 }); assert.deepEqual([t.estado, t.personal, t.reembolso, t.plazo, t.vence > 0], ['sin_factura', 1, '', '48', true]);
});

test('pedirla por correo: sale de facturación con el ticket y la constancia, una sola vez, y sola cuando no hay otra', async () => {
  const { pideSolo, contestaron } = await import('../src/pide.js'); let lista = []; const env = entorno({ CORREO: { list: async () => ({ mensajes: lista }), adjuntos: async () => [] } }), f = { canal: 'fisico', estado: 'manual', comercio: 'Maison Kayser', fecha: '2026-12-22', total: 574, correo_vendedor: 'facturas@ejemplo.com', foto_key: 'f.jpg', fotos: '["f.jpg.1"]', datos: '{"Referencia":"2022"}' };
  await siembra(env, [{ ...f, motivo: 'error' }, { ...f, motivo: 'captcha' }, { ...f, motivo: 'directo', correo_vendedor: '', comercio: 'Sin correo' }]); for (const k of ['f.jpg', 'f.jpg.1']) await env.ARCHIVO.put(k, new Uint8Array(900), { httpMetadata: { contentType: 'image/jpeg' } }); await env.ARCHIVO.put('empresa/constancia.pdf', new Uint8Array(50), {});
  const toca = (id) => worker.fetch(new Request(`${U}/api/tickets/${id}/correo`, { method: 'POST', body: '{}' }), env);
  assert.equal(await pideSolo(env, 1), false); const r = await toca(1); assert.deepEqual(await r.json(), { ok: true, para: 'facturas@ejemplo.com', constancia: true });
  const [para, asunto, texto, adj] = env.pedidos[0]; assert.equal(para, 'facturas@ejemplo.com'); assert.match(asunto, /^Solicitud de factura, Maison Kayser, 22 de diciembre de 2026/); assert.match(texto, /RFC: EKU9003173C9/); assert.match(texto, /Referencia: 2022/); assert.deepEqual(adj.map((a) => a.nombre), ['Ticket T-0001.jpg', 'Ticket T-0001 foto 2.jpg', 'Constancia de situacion fiscal.pdf']);
  assert.equal((await toca(1)).status, 400); assert.equal(env.pedidos.length, 1); let t = await fila(env, 1); assert.deepEqual([t.estado, t.correo_hilo], ['pedida', 'h1']);
  assert.equal(await pideSolo(env, 2), true); assert.equal(await pideSolo(env, 2), false); assert.equal(await pideSolo(env, 3), false); assert.equal((await toca(3)).status, 400);
  const m = Date.now() + 1000; lista = [{ id: '1', hilo: 'h1', ms: m, de: 'x@ejemplo.com', asunto: 'Re', extracto: 'Me falta el uso de CFDI' }, { id: '2', hilo: 'h2', ms: m, de: 'mailer-daemon@googlemail.com', asunto: 'Delivery', extracto: 'Address not found' }];
  assert.equal(await contestaron(env), 2); assert.equal(await contestaron(env), 0); t = await fila(env, 1); assert.deepEqual([t.estado, t.motivo], ['manual', 'contesto']); assert.match(t.motivo_texto, /Me falta el uso/); assert.equal((await fila(env, 2)).correo_vendedor, '');
  env.PIDE.pide = async () => { throw new Error('caído'); }; await env.DB.prepare('UPDATE tickets SET correo_en=1 WHERE id=1').run(); assert.equal((await toca(1)).status, 400); t = await fila(env, 1); assert.deepEqual([t.correo_en, t.estado], [1, 'manual']);
});
test('el QR es una encuesta: se marca, se va al portal bueno, y el siguiente ticket ya no pasa por ahí', async () => {
  const env = entorno(), qr = 'http://s.maison-kayser.com.mx/1'; await siembra(env, [{ canal: 'fisico', estado: 'tramite', comercio: 'Maison Kayser', fecha: '2026-12-22', total: 574, qr, url: qr }, { canal: 'fisico', estado: 'leyendo', comercio: 'Maison Kayser', fecha: '2026-12-23', total: 80, qr: qr + '2' }]);
  await env.DB.prepare("INSERT INTO portales (host, comercio, url, notas, exitos, fallos, actualizado, no_sirve) VALUES ('s.maison-kayser.com.mx','','','',0,1,1,1)").run();
  for (const id of [1, 2]) { assert.equal(await dondePedir(env, id), true); assert.equal((await fila(env, id)).url, 'https://www.maison-kayser.com.mx/general-4'); }
});
test('la constancia sale sola del buzón: la más nueva, con nuestro RFC y de los nuestros', async () => {
  const { revisaConstancia } = await import('../src/correo.js'), a = Date.now(), pdf = (s) => new TextEncoder().encode('%PDF-1.4 ' + s.padEnd(80)), arch = { 1: [['Csf_EKU9003173C9.pdf', 'vieja']], 2: [['Factura EKU9003173C9.pdf', 'no'], ['Csf_EKU9003173C9-4.pdf', 'nueva']], 3: [['Csf_EKU9003173C9.pdf', 'ajena']], 4: [['CSF OTRO010101AAA.pdf', 'otra']] };
  const m = (id, d, de) => ({ id: String(id), ms: a - d * 864e5, de }), env = entorno({ CORREO: { list: async () => ({ mensajes: [m(1, 60, 'C <c@dosbuhos.com>'), m(2, 20, 'R <g@linktey.com>'), m(3, 1, 'x@otro.com'), m(4, 2, 'b@dosbuhos.com')] }), adjuntos: async (_, id) => arch[id].map(([nombre, s]) => ({ nombre, bytes: pdf(s) })) } }); await siembra(env, []);
  assert.equal(await revisaConstancia(env, a), 'Csf_EKU9003173C9-4.pdf'); assert.match(new TextDecoder().decode(env.r2.get('empresa/constancia.pdf').b), /nueva/); assert.equal(await revisaConstancia(env, a), ''); assert.equal(await revisaConstancia(env, a + 864e5), '');
});
test('TotalGas: la portada impresa lleva al portal de su estación; el portal de otra empresa se deja sin marcarlo malo', async () => {
  const env = entorno(); await siembra(env, [{ canal: 'fisico', estado: 'tramite', comercio: 'SMA Picachos', fecha: '2026-12-22', total: 1080.49, url: 'https://www.totalgas.com/' }, { canal: 'fisico', estado: 'tramite', comercio: 'Raro', fecha: '2026-12-22', total: 10, url: 'https://facturacion.walmartmexico.com.mx/' }]);
  assert.equal(await dondePedir(env, 1), true); assert.equal((await fila(env, 1)).url, 'http://picachos.totalgasonline.com:8439/facturacion/');
  const pag = { setDefaultTimeout() {}, evaluateOnNewDocument: async () => {}, evaluate: async (f) => (f.name === 'hayCaptcha' ? '' : null), setViewport: async () => {}, on() {}, goto: async () => {}, frames: () => [], screenshot: async () => new Uint8Array(9), url: () => 'https://x.mx' }, nav = { newPage: async () => pag, on() {}, off() {}, pages: async () => [pag] };
  assert.equal(await intentar(env, 2, nav, { decide: async () => ({ accion: 'detener', motivo: 'otro_comercio', porque: 'Es de Walmart.', leccion: 'x' }) }), 'fin');
  const t = await fila(env, 2), p = await env.DB.prepare("SELECT * FROM portales WHERE host='facturacion.walmartmexico.com.mx'").first(); assert.deepEqual([t.estado, t.motivo, t.url, p.no_sirve, p.notas], ['manual', 'sin_portal', '', 0, '']);
});
test('Picachos queda urgente solo, con 72 horas desde la hora del ticket, aunque diga mes actual', async () => {
  const env = entorno({ ANTHROPIC_API_KEY: 'k' }); await siembra(env, [{ canal: 'fisico', estado: 'leyendo', foto_key: 'f.jpg', nombre: 'Eric', creado: Date.parse('2026-12-22T15:30:00-06:00') }]); await env.ARCHIVO.put('f.jpg', new Uint8Array(900), { httpMetadata: { contentType: 'image/jpeg' } });
  await conLectura({ comercio: 'SMA Picachos', fecha: '2026-12-22', hora: '14:42', total: 1080.49, dias_para_facturar: 9 }, () => leer(env, 1)); const t = await fila(env, 1); assert.deepEqual([t.plazo, t.vence, t.limite], ['72', 1798231320000, '2026-12-25']);
});

test('se devuelve lo que se cargó a la tarjeta, con propina o solo una parte de la cuenta', () => {
  const t = { total: 8270, pago: 'persona', personal: 0, parte: 0, devolver: 0 };
  assert.equal(montoReembolso(t), 8270); assert.equal(montoReembolso({ ...t, devolver: 5198 }), 5198); assert.equal(montoReembolso({ ...t, pago: 'empresa', devolver: 5198 }), 0);
});
