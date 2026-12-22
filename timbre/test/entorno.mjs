// A stand-in for the Worker's bindings (D1 on node:sqlite, R2 in memory), for the tests and for looking at the screens:
//   node test/entorno.mjs   → http://localhost:8799 with sample purchases
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import worker from '../src/worker.js';
const aqui = new URL('..', import.meta.url);

export function entorno(extra = {}) {
  const db = new DatabaseSync(':memory:'); for (const f of readdirSync(new URL('migrations/', aqui)).sort()) db.exec(readFileSync(new URL('migrations/' + f, aqui), 'utf8'));
  const st = (sql, v = []) => ({ bind: (...x) => st(sql, x.map((y) => (y === undefined ? null : y))), all: async () => ({ results: db.prepare(sql).all(...v).map((r) => ({ ...r })) }), first: async () => { const r = db.prepare(sql).get(...v); return r ? { ...r } : null; }, run: async () => { const r = db.prepare(sql).run(...v); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } });
  const r2 = new Map(), env = { DB: { prepare: (s) => st(s), batch: async (l) => { for (const x of l) await x.run(); } }, r2, corridas: [], correos: [],
    ARCHIVO: { put: async (k, b, o = {}) => { r2.set(k, { b: new Uint8Array(b), ...o }); }, get: async (k) => { const x = r2.get(k); return x ? { body: x.b, httpMetadata: x.httpMetadata, arrayBuffer: async () => x.b.buffer.slice(x.b.byteOffset, x.b.byteOffset + x.b.byteLength) } : null; }, delete: async (k) => { r2.delete(k); } },
    FLUJO: { create: async (x) => { env.corridas.push(x); } }, MAIL: { send: async (...a) => { env.correos.push(a); } }, PIDE: { pide: async (...a) => { env.pedidos.push(a); return { id: 'm1', hilo: 'h' + env.pedidos.length }; } }, pedidos: [], HUB_SECRET: 'secreto-de-prueba', ORIGEN: 'http://localhost:8799', TZ: 'America/Mexico_City', ENVIRONMENT: 'dev', DEV_USER: 'eric@dosbuhos.com', ...extra };
  return env;
}
export const FISCAL = { f_razon_social: 'EMPRESA DE PRUEBA', f_rfc: 'EKU9003173C9', f_cp: '37700', f_regimen: 'General de Ley Personas Morales', f_regimen_clave: '601', f_uso_cfdi: 'Gastos en general', f_uso_cfdi_clave: 'G03', f_correo: 'facturas@ejemplo.com' };
export async function siembra(env, ts) {
  for (const [k, v] of Object.entries(FISCAL)) await env.DB.prepare('INSERT INTO ajustes VALUES (?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor').bind(k, v).run();
  let n = 0; for (const t of ts) { const x = { folio: `T-${String(++n).padStart(4, '0')}`, creado: Date.now() - n * 3.6e6, actualizado: Date.now(), ...t }, k = Object.keys(x); await env.DB.prepare(`INSERT INTO tickets (${k}) VALUES (${k.map(() => '?')})`).bind(...Object.values(x)).run(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), env = entorno({ ASSETS: { fetch: async (r) => { const p = new URL(r.url).pathname; try { return new Response(readFileSync(new URL('public' + (p === '/' ? '/index.html' : p), aqui)), { headers: { 'content-type': { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', wasm: 'application/wasm', woff2: 'font/woff2', webmanifest: 'application/json' }[(p === '/' ? 'html' : p.split('.').pop())] || 'image/png' } }); } catch { return new Response('no', { status: 404 }); } } } });
  if (process.env.VACIO !== '1') {
    const foto = process.env.FOTO; if (foto) env.r2.set('fotos/a.jpg', { b: new Uint8Array(readFileSync(foto)), httpMetadata: { contentType: 'image/jpeg' } });
    const f = foto ? { foto_key: 'fotos/a.jpg' } : {};
    await siembra(env, [
      { ...f, canal: 'fisico', estado: 'tramite', comercio: 'Ferretería La Estrella', fecha: d(0), total: 1284.5, nombre: 'Adrián', categoria: 'mantenimiento', url: 'https://ejemplo.com' },
      { ...f, canal: 'fisico', estado: 'manual', motivo: 'captcha', motivo_texto: 'El portal pide comprobar que eres una persona.', comercio: 'Gasolinera El Mirador', fecha: d(2), total: 950, nombre: 'Melanie', categoria: 'gasolina', url: 'https://facturacion.ejemplo.com', limite: d(-3), datos: '{"Folio":"88213","Web ID":"7F2A"}' },
      { ...f, canal: 'fisico', estado: 'manual', motivo: 'directo', motivo_texto: 'Se pide por WhatsApp al 415 123 4567.', comercio: 'La Cocina de Abajo', correo_vendedor: 'facturas@lacocina.mx', fecha: d(4), total: 1860, nombre: 'Eric', categoria: 'comidas', whatsapp: '524151234567', a_mano: 1, reembolso: 'pendiente', pago: 'persona', a_quien: 'Eric' },
      { ...f, canal: 'fisico', estado: 'facturado', comercio: 'Luka Pokes', fecha: d(12), total: 375, nombre: 'Eric', categoria: 'comidas', xml_key: 'x', pdf_key: 'y', uuid: 'a' },
      { ...f, canal: 'fisico', estado: 'facturado', comercio: 'Papelería Central de San Miguel de Allende', fecha: d(8), total: 412.3, nombre: 'Brenda', categoria: 'oficina', xml_key: 'x', uuid: 'b' },
      { canal: 'linea', tipo: 'vuelo', estado: 'facturado', comercio: 'Volaris', fecha: d(10), total: 278.41, moneda: 'USD', categoria: 'vuelos', xml_key: 'x', uuid: 'c', datos: '{"Clave de reservación":"ABC123"}' },
      { canal: 'linea', tipo: 'vuelo', estado: 'espera', comercio: 'Volaris', fecha: d(8), total: 9240, categoria: 'vuelos', datos: '{"Clave de reservación":"DEF456"}' },
      { canal: 'linea', tipo: 'vuelo', estado: 'manual', motivo: 'captcha', motivo_texto: 'El portal pide comprobar que eres una persona.', comercio: 'Viva Aerobus', fecha: d(20), limite: d(-10), total: 3120, categoria: 'vuelos', url: 'https://facturacion.vivaaerobus.com', correo_vendedor: 'facturacion.electronica@vivaaerobus.com', datos: '{"Clave de reservación":"GHI789","Apellidos del pasajero":"Prueba"}' },
      { ...f, canal: 'eeuu', estado: 'recibo', comercio: 'Home Depot', fecha: d(3), total: 214.86, moneda: 'USD', nombre: 'Eric', categoria: 'mantenimiento', reembolso: 'pendiente', pago: 'persona', a_quien: 'Eric' },
      { ...f, canal: 'eeuu', estado: 'recibo', comercio: 'Central Market', fecha: d(5), total: 96.4, propina: 0, moneda: 'USD', nombre: 'Melanie', categoria: 'comidas', reembolso: 'pendiente', pago: 'persona', a_quien: 'Melanie' },
      { ...f, canal: 'eeuu', estado: 'recibo', comercio: 'FedEx Office', fecha: d(15), total: 41.2, moneda: 'USD', nombre: 'Eric', categoria: 'oficina', reembolso: 'pagado', pago: 'persona', a_quien: 'Eric', pagado_en: d(6), pagado_como: 'transferencia', pagado_ref: 'SPEI 4410' },
      ...[['Costco Querétaro', 4210.9, 'insumos', 'Melanie', 1], ['OXXO San Miguel', 88.5, 'comidas', 'Eric', 1], ['Pemex Dolores', 1100, 'gasolina', 'Adrián', 3], ['Home Depot León', 2140, 'mantenimiento', 'Adrián', 6], ['Caseta Palmillas', 91, 'casetas', 'Eric', 7], ['Hotel Matilda', 5400, 'hospedaje', 'Eric', 9], ['Office Depot', 640.2, 'oficina', 'Brenda', 11], ['Google Workspace', 1890, 'software', 'Eric', 13], ['La Comer', 980.4, 'insumos', 'Lalo', 14], ['Uber', 143.7, 'transporte', 'Melanie', 16], ['Vivero Los Pinos', 3350, 'bodega', 'Adrián', 35], ['Pemex Dolores', 900, 'gasolina', 'Adrián', 40], ['Costco Querétaro', 6120, 'insumos', 'Melanie', 44], ['Hotel Matilda', 5400, 'hospedaje', 'Eric', 70]].map(([comercio, total, categoria, nombre, n], i) => ({ ...f, canal: 'fisico', estado: i % 4 === 3 ? 'pedida' : 'facturado', comercio, total, categoria, nombre, fecha: d(n), ...(i === 1 ? { personal: 1, pago: 'empresa', reembolso: 'pendiente', a_quien: 'Eric' } : {}) })),
      { ...f, canal: 'fisico', estado: 'manual', motivo: 'foto', motivo_texto: 'No se lee bien el total y Folio. Toma una foto de cerca de esa parte.', dudas: '["total","Folio"]', datos: '{"Folio":"A-10?2"}', comercio: 'Mercado San Juan', fecha: d(6), nombre: 'Eric', creado_por: 'eric@dosbuhos.com', categoria: 'comidas', ...(process.env.CERCA ? { creado: Date.now() - 6e4 } : {}) },
      { ...f, canal: 'fisico', estado: 'manual', motivo: 'todavia', motivo_texto: 'El portal responde que el ticket no está registrado.', revisar: Date.now() + 864e5, revisiones: 1, datos: '{"Transaction ID":"7nl"}', comercio: 'Venta a bordo', fecha: d(6), limite: d(-9), total: 59, nombre: 'Eric', categoria: 'comidas', url: 'https://ejemplo.com/f' },
    ]);
  }
  if (process.env.VACIO !== '1') { for (const [n, k, e] of [['BBVA Azul', '1234', 'listo'], ['Chase', '', 'leyendo']]) await env.DB.prepare('INSERT INTO estados_cuenta (nombre, tarjeta, desde, hasta, estado, subido) VALUES (?,?,?,?,?,1)').bind(n, k, d(30), d(1), e).run();
    for (const [f, c, m, es] of [[2, 'Gasolinera El Mirador', 950, 'falta'], [12, 'Luka Pokes', 375, 'falta'], [9, 'OXXO San Miguel de Allende', 188.5, 'falta'], [14, 'Home Depot Querétaro', 2140, 'falta'], [5, 'HEB San Antonio', 96, 'no_lleva']]) await env.DB.prepare('INSERT INTO cargos (estado_id, fecha, comercio, monto, estado) VALUES (1,?,?,?,?)').bind(d(f), c, m, es).run(); }
  createServer(async (q, s) => { const c = []; for await (const x of q) c.push(x); const r = await worker.fetch(new Request('http://localhost:8799' + q.url, { method: q.method, headers: q.headers, ...(c.length ? { body: Buffer.concat(c) } : {}) }), env); s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer())); }).listen(8799, async () => { const { liga } = await import('../src/resumen.js'); console.log(await liga(env)); });
}
