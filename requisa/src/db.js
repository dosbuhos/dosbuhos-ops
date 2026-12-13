// Small helpers over D1 plus the two writes that matter: filing a parsed CFDI, and resolving a line
// to a catalog item so prices from different vendors and wordings land on the same row.
import { huella, normalizaUnidad, ivaEsperado } from './cfdi.js';

export const all = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results);
export const one = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first();
export const run = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).run();
export const ahora = () => new Date().toISOString();

export async function ajustes(env) {
  const rows = await all(env, 'SELECT clave, valor FROM ajustes');
  const o = {};
  for (const r of rows) o[r.clave] = r.valor;
  return {
    umbral_auto: Number(o.umbral_auto || 500),
    umbral_direccion: Number(o.umbral_direccion || 5000),
    alza_pct: Number(o.alza_pct || 8),
    dias_ppd: Number(o.dias_ppd || 45),
    ventana_fraccion: Number(o.ventana_fraccion || 7),
  };
}

// The catalog is grown from the data, not typed up front: the first time a wording appears it becomes an
// item; after that the alias table short-circuits the lookup. A human can merge two items later and the
// aliases follow.
export async function resuelveItem(env, linea, cache) {
  const h = linea.huella || huella(linea.descripcion);
  if (!h) return null;
  const key = `${h}|${linea.clave_prodserv || ''}`;
  if (cache && cache.has(key)) return cache.get(key);

  let hit = await one(env, 'SELECT item_id FROM item_alias WHERE descripcion = ? AND rfc IS NULL', h);
  let id = hit?.item_id;

  if (!id) {
    // Same SAT code and same word-fingerprint means the same thing, whoever sold it.
    const porClave = linea.clave_prodserv
      ? await one(env, `SELECT i.id FROM item i JOIN item_alias a ON a.item_id = i.id
                        WHERE i.clave_prodserv = ? AND a.descripcion = ? LIMIT 1`, linea.clave_prodserv, h)
      : null;
    id = porClave?.id;
  }

  if (!id) {
    const u = normalizaUnidad(linea.descripcion, linea.clave_unidad);
    const esp = ivaEsperado(linea.clave_prodserv);
    const r = await run(env,
      `INSERT INTO item (nombre, clave_prodserv, unidad_base, factor, factor_fuente, iva_esperado, creado_at)
       VALUES (?,?,?,?,?,?,?)`,
      (linea.descripcion || '').slice(0, 120), linea.clave_prodserv || null,
      u.unidad_base, u.factor, u.fuente, esp ? esp.tasa : null, ahora());
    id = r.meta.last_row_id;
    await run(env, 'INSERT OR IGNORE INTO item_alias (item_id, descripcion, rfc, confianza, creado_at) VALUES (?,?,NULL,?,?)',
      id, h, 'auto', ahora());
  }
  if (cache) cache.set(key, id);
  return id;
}

// Files one parsed CFDI. Returns 'nuevo' | 'duplicado' | 'ajeno'.
export async function guardaCFDI(env, parsed, origen, receptorEsperado, cache) {
  const { header, items, pagos } = parsed;
  if (receptorEsperado && header.receptor_rfc !== receptorEsperado) return { estado: 'ajeno', uuid: header.uuid };

  const ya = await one(env, 'SELECT uuid FROM cfdi WHERE uuid = ?', header.uuid);
  if (ya) return { estado: 'duplicado', uuid: header.uuid };

  const at = ahora();
  await run(env,
    `INSERT INTO cfdi (uuid, serie, folio, tipo, version, emisor_rfc, emisor_nombre, receptor_rfc, fecha, fecha_timbrado,
      subtotal, descuento, iva_trasladado, total, moneda, tipo_cambio, forma_pago, metodo_pago, uso_cfdi,
      pagado, origen, archivo, creado_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    header.uuid, header.serie, header.folio, header.tipo, header.version, header.emisor_rfc, header.emisor_nombre,
    header.receptor_rfc, header.fecha, header.fecha_timbrado, header.subtotal, header.descuento, header.iva_trasladado,
    header.total, header.moneda, header.tipo_cambio, header.forma_pago, header.metodo_pago, header.uso_cfdi,
    header.metodo_pago === 'PUE' ? 1 : 0, origen, header.archivo, at);

  await run(env,
    `INSERT INTO proveedor (rfc, nombre, primera_compra, ultima_compra, creado_at) VALUES (?,?,?,?,?)
     ON CONFLICT(rfc) DO UPDATE SET
       nombre = excluded.nombre,
       primera_compra = MIN(COALESCE(proveedor.primera_compra, excluded.primera_compra), excluded.primera_compra),
       ultima_compra  = MAX(COALESCE(proveedor.ultima_compra,  excluded.ultima_compra),  excluded.ultima_compra)`,
    header.emisor_rfc, header.emisor_nombre || header.emisor_rfc, header.fecha, header.fecha, at);

  for (const l of items) {
    const itemId = await resuelveItem(env, l, cache);
    await run(env,
      `INSERT INTO cfdi_item (uuid, linea, clave_prodserv, no_identificacion, descripcion, cantidad, clave_unidad,
        unidad, valor_unitario, descuento, importe, objeto_imp, iva_tasa, item_id, precio_base, fecha, emisor_rfc)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      header.uuid, l.linea, l.clave_prodserv, l.no_identificacion, l.descripcion, l.cantidad, l.clave_unidad,
      l.unidad, l.valor_unitario, l.descuento, l.importe, l.objeto_imp, l.iva_tasa, itemId, l.precio_base,
      header.fecha, header.emisor_rfc);
  }

  // A payment complemento closes out the invoices it names.
  for (const p of pagos) {
    await run(env, 'INSERT OR IGNORE INTO pago_doc (pago_uuid, doc_uuid, fecha_pago, imp_pagado, forma_pago) VALUES (?,?,?,?,?)',
      header.uuid, p.doc_uuid, p.fecha_pago, p.imp_pagado, p.forma_pago);
    await run(env, 'UPDATE cfdi SET pagado = 1, pagado_at = ? WHERE uuid = ?', p.fecha_pago || at, p.doc_uuid);
    await run(env, `UPDATE bandera SET estado = 'revisada', nota_cierre = 'Llegó el complemento de pago', resuelto_at = ?
                    WHERE tipo = 'ppd_sin_pago' AND uuid = ? AND estado = 'abierta'`, at, p.doc_uuid);
  }

  return { estado: 'nuevo', uuid: header.uuid, total: header.total, items: items.length };
}

export async function levantaBandera(env, b) {
  const t = b.tipo;
  await run(env,
    `INSERT INTO bandera (tipo, severidad, uuid, requisicion_id, item_id, rfc, titulo, detalle, monto, creado_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT DO NOTHING`,
    t, b.severidad || 'media', b.uuid || null, b.requisicion_id || null, b.item_id || null, b.rfc || null,
    b.titulo, b.detalle || null, b.monto ?? null, ahora());
}
