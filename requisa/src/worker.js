// Requisa — purchase requests, and the supplier and price database they produce.
//
// The rule the app exists for: money does not leave before somebody with the authority to spend it
// has approved the request, and every peso that left has a factura behind it that we can read.
//
// Two inputs: the staff raising requisiciones on their phones, and the CFDI XMLs from the SAT (the
// accountants' monthly dump today, the descarga masiva later). They meet at the UUID.
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { parseCFDI } from './cfdi.js';
import { unzip } from './zip.js';
import { all, one, run, ahora, ajustes, guardaCFDI, levantaBandera, cargaAliases, uuidsConocidos, creaItemsFaltantes, guardaLote } from './db.js';
import { clasifica, asignacion } from './categoria.js';
import { TRANSICIONES, puedeMover } from './estados.js';
import { TIPOS, revisaCFDI, revisaIVA, revisaPrecio, revisaCadencia, revisaFraccionamiento, resumenMes } from './intel.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (msg, status = 400) => json({ error: msg }, status);
const lista = (s) => (s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
const txt = (v, max = 400) => String(v ?? '').trim().slice(0, max);
const nmero = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

// Green, yellow or red against the market price, for the few items that have one. An item whose pack
// size we could not read has no comparable unit price, so it gets no colour rather than a wrong one.
function semaforo(r, amarillo) {
  if (!r || !r.ref_precio || r.revisar_unidad || !r.ultimo_base) return null;
  const sobre = ((r.ultimo_base - r.ref_precio) / r.ref_precio) * 100;
  return { color: sobre <= 0 ? 'verde' : sobre <= amarillo ? 'amarillo' : 'rojo',
    sobre: Math.round(sobre), referencia: r.ref_precio, fuente: r.ref_fuente, confianza: r.ref_confianza };
}

// What each article has actually cost us, and how often. Everything in the app that counts
// money starts here, because counting it per-query is how the two kinds of CFDI got mixed up.
//
// A purchase is tipo I. A credit note is tipo E, and it gives money back, so it SUBTRACTS.
// Before this, every aggregate just summed cfdi_item with no idea which was which, so a
// cancelled purchase (invoice, then a credit note for the whole amount) showed as twice the
// spend instead of zero. $1.6M of credit notes across 70 articles was being counted as money
// spent, and a few articles whose purchase was entirely reversed sat in the price list with a
// price history that never happened.
//
// Price history is tipo I only. A credit note carries the price it is reversing, so letting it
// into the average would count the same price twice.
const ESTADISTICA_ITEM = `
  WITH h AS (
    SELECT ci.item_id, ci.importe, ci.precio_base, ci.valor_unitario, ci.fecha, c.tipo,
           ROW_NUMBER() OVER (PARTITION BY ci.item_id
             ORDER BY CASE WHEN c.tipo = 'I' THEN 0 ELSE 1 END, ci.fecha DESC) AS rk
    FROM cfdi_item ci JOIN cfdi c ON c.uuid = ci.uuid
    WHERE ci.item_id IS NOT NULL AND c.tipo IN ('I','E')
  ),
  est AS (
    SELECT item_id,
      SUM(CASE WHEN tipo = 'I' THEN importe ELSE -importe END) AS gasto,
      SUM(CASE WHEN tipo = 'I' THEN 1 ELSE 0 END) AS compras,
      SUM(CASE WHEN tipo = 'I' AND fecha >= date('now','-365 day') THEN 1 ELSE 0 END) AS compras_ano,
      SUM(CASE WHEN tipo = 'I' AND fecha >= date('now','-730 day') THEN importe ELSE 0 END) AS gasto_24m,
      SUM(CASE WHEN tipo = 'E' THEN 1 ELSE 0 END) AS devoluciones,
      MAX(CASE WHEN tipo = 'I' THEN fecha END) AS ultima,
      AVG(CASE WHEN tipo = 'I' AND precio_base > 0 THEN precio_base END) AS promedio_base,
      MAX(CASE WHEN rk = 1 AND tipo = 'I' THEN precio_base END) AS ultimo_base,
      MAX(CASE WHEN rk = 1 AND tipo = 'I' THEN valor_unitario END) AS ultimo_precio
    FROM h GROUP BY item_id
  )`;

const AREAS = ['campo', 'restaurante', 'tienda', 'mantenimiento', 'bodega', 'admin', 'otro'];
const ESTADOS = ['pendiente', 'aprobada', 'rechazada', 'comprada', 'recibida', 'cerrada', 'cancelada'];

// Who is asking. Fails closed: the workers.dev address is public, so without the Hub's signature nothing is served.
async function quien(request, env) {
  let who = null;
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) who = { email: env.DEV_USER, name: env.DEV_NAME || 'Dev', hubAdmin: env.DEV_ADMIN === '1' };
  else if (env.HUB_SECRET) who = await hubUser(request, env);
  if (!who) return null;
  const email = who.email.toLowerCase();
  const dueno = !!who.hubAdmin || lista(env.DUENO_EMAILS).includes(email);
  const jefe = dueno || lista(env.JEFE_EMAILS).includes(email);
  const compras = dueno || lista(env.COMPRAS_EMAILS).includes(email);
  return { email, nombre: who.name || email, dueno, jefe, compras };
}

// Which rung of the ladder an amount needs. Under umbral_auto nobody is asked.
function quienAprueba(monto, aj) {
  if (monto < aj.umbral_auto) return 'auto';
  if (monto < aj.umbral_direccion) return 'jefe_area';
  return 'dueno';
}
const puedeAprobar = (yo, rol) => rol === 'auto' || (rol === 'jefe_area' ? yo.jefe : yo.dueno);

// The folio is computed inside the INSERT itself. Reading the last folio and adding one
// in a separate query let two requisiciones raised at the same moment read the same
// number; the UNIQUE constraint then failed the second one. D1 runs one write at a time,
// so a subquery inside the INSERT always sees the row before it.
const FOLIO_SQL = "'R-' || printf('%04d', (SELECT COALESCE(MAX(id), 0) + 1 FROM requisicion))";

async function bitacora(env, requisicionId, accion, yo, extra = {}) {
  await run(env,
    `INSERT INTO aprobacion (requisicion_id, accion, quien, quien_nombre, monto, nota, metodo, credencial_id, firma_png, ua, at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    requisicionId, accion, yo.email, yo.nombre, extra.monto ?? null, extra.nota || null,
    extra.metodo || 'hub', extra.credencial_id || null, extra.firma_png || null, extra.ua || null, ahora());
}

// ---------- ingest ----------
// A multi-year dump is thousands of files and a Worker has a CPU budget, so the zip is parked in R2
// once and then chewed through in slices; the browser loops and shows the progress.
async function procesaLote(env, zipKey, desde, limite) {
  const obj = await env.DUMPS.get(zipKey);
  if (!obj) return { error: 'ese archivo ya no está, vuelve a subirlo' };
  const buf = await obj.arrayBuffer();

  // Read the slice out of the zip first and keep it in memory; nothing touches D1 until the whole
  // slice is parsed, so the writes can go in batches instead of one round trip per row.
  const lote = [];
  let vistos = 0, errores = 0, fin = true;
  const problemas = [];
  for await (const f of unzip(buf, (n) => /\.xml$/i.test(n))) {
    if (vistos < desde) { vistos++; continue; }
    if (vistos >= desde + limite) { fin = false; break; }
    vistos++;
    if (f.error) { errores++; problemas.push(`${f.name}: ${f.error}`); continue; }
    try {
      const parsed = parseCFDI(new TextDecoder().decode(f.bytes), f.name);
      if (parsed.error) { errores++; problemas.push(`${f.name}: ${parsed.error}`); continue; }
      lote.push(parsed);
    } catch (e) { errores++; problemas.push(`${f.name}: ${String(e && e.message || e)}`); }
  }

  // Anything already filed, and anything addressed to somebody else, drops out before the writes.
  const ajenos = lote.filter((p) => env.RFC_EMPRESA && p.header.receptor_rfc !== env.RFC_EMPRESA).length;
  const mios = lote.filter((p) => !env.RFC_EMPRESA || p.header.receptor_rfc === env.RFC_EMPRESA);
  const ya = await uuidsConocidos(env, mios.map((p) => p.header.uuid));
  const nuevos = mios.filter((p) => !ya.has(p.header.uuid));
  const duplicados = mios.length - nuevos.length;

  // One catalog lookup table for the whole slice, in memory.
  const aliases = await cargaAliases(env);
  const faltantes = new Map();
  for (const p of nuevos) for (const l of p.items) {
    if (!l.huella || aliases.has(l.huella) || faltantes.has(l.huella)) continue;
    faltantes.set(l.huella, { huella: l.huella, descripcion: l.descripcion, clave_prodserv: l.clave_prodserv,
      unidad_base: l.unidad_base, factor: l.factor, factor_fuente: l.factor_fuente });
  }
  await creaItemsFaltantes(env, [...faltantes.values()], aliases);
  await guardaLote(env, nuevos, 'dump', aliases);

  // Only the per-factura flags here. Prices, cadence and IVA need the whole ledger, so they run in the
  // repaso once the load is done rather than on a slice that has no history behind it.
  let banderas = 0;
  for (const p of nuevos) {
    for (const b of revisaCFDI(p.header, p.items)) {
      await levantaBandera(env, { ...b, severidad: TIPOS[b.tipo]?.sev, titulo: TIPOS[b.tipo]?.titulo || b.tipo });
      banderas++;
    }
  }

  return { vistos, nuevos: nuevos.length, duplicados, ajenos, errores, banderas, fin,
    articulos_nuevos: faltantes.size, problemas: problemas.slice(0, 20), siguiente: fin ? null : desde + limite };
}

// Rules that need the whole ledger. Run after a dump, and nightly by cron.
async function repasaLedger(env) {
  const aj = await ajustes(env);
  let n = 0;

  // What each SAT family is actually stamped at here, recomputed from the whole ledger. This is what
  // makes the IVA flag worth reading: it compares a line against its own family's five-year habit
  // rather than against a rate somebody guessed when writing the app.
  // Only real money teaches the habit: facturas tipo I, lines above zero. 84111506 is the code
  // SAT requires on payment complements, whose "Pago" lines are $0 at 0% IVA; 1,505 of them
  // taught the ledger that 84111506 is 0%, and every real 16% line on it (Google Ads,
  // anticipos, the e-invoicing fee) was flagged. Learned from tipo I > 0 it is 16% in 80 of 80.
  await run(env, 'DELETE FROM clave_iva');
  await run(env,
    `INSERT INTO clave_iva (clave, tasa, n, pct, actualizado_at)
     SELECT clave_prodserv, tasa, n, CAST(n AS REAL) / total, ?
     FROM (
       SELECT ci.clave_prodserv, ci.iva_tasa AS tasa, COUNT(*) AS n,
              SUM(COUNT(*)) OVER (PARTITION BY ci.clave_prodserv) AS total,
              ROW_NUMBER() OVER (PARTITION BY ci.clave_prodserv ORDER BY COUNT(*) DESC) AS rk
       FROM cfdi_item ci JOIN cfdi c ON c.uuid = ci.uuid
       WHERE ci.clave_prodserv IS NOT NULL AND ci.iva_tasa IS NOT NULL
         AND c.tipo = 'I' AND ci.importe > 0
       GROUP BY ci.clave_prodserv, ci.iva_tasa
     ) WHERE rk = 1`, ahora());

  // Lines that break their family's pattern. Only recent ones: refacturing a 2022 bill is not on.
  const normas = new Map();
  for (const r of await all(env, 'SELECT clave, tasa, n, pct FROM clave_iva')) normas.set(r.clave, r);
  for (const l of await all(env, `SELECT ci.*, c.emisor_rfc AS rfc_emisor FROM cfdi_item ci JOIN cfdi c ON c.uuid = ci.uuid
      WHERE c.tipo = 'I' AND c.fecha > date('now','-180 day') AND ci.iva_tasa IS NOT NULL LIMIT 4000`)) {
    const b = revisaIVA(l, normas.get(l.clave_prodserv), { uuid: l.uuid, emisor_rfc: l.rfc_emisor });
    if (b) { await levantaBandera(env, { ...b, severidad: TIPOS.iva_mal.sev, titulo: TIPOS.iva_mal.titulo }); n++; }
  }

  // A complemento can arrive in the same load as the factura it pays, or before it, so the link is
  // settled set-wise after the fact rather than trusted to the order rows happened to be written in.
  await run(env, `UPDATE cfdi SET pagado = 1,
      pagado_at = COALESCE(pagado_at, (SELECT MAX(fecha_pago) FROM pago_doc WHERE doc_uuid = cfdi.uuid))
    WHERE pagado = 0 AND uuid IN (SELECT doc_uuid FROM pago_doc)`);

  // A pack size read off a description can be wrong ("8L" in a cable's part number is not eight
  // litres). We cannot tell by reading, but we can tell by the spread: a real unit price does not
  // move five-fold between purchases of the same thing.
  await run(env, `UPDATE item SET revisar_unidad = 0 WHERE revisar_unidad = 1`);
  // Only items that actually carry a pack size read from their description. A service line swings in
  // price because the quantity differs every time, which is normal and not a size that was misread.
  await run(env, `UPDATE item SET revisar_unidad = 1 WHERE id IN (
    SELECT ci.item_id FROM cfdi_item ci JOIN item i2 ON i2.id = ci.item_id
    WHERE ci.precio_base > 0 AND i2.factor > 1
    GROUP BY ci.item_id HAVING COUNT(*) >= 3 AND MAX(ci.precio_base) > MIN(ci.precio_base) * 5)`);

  // Price rises: each item's latest price against the average of its previous six, in one query
  // rather than one per item.
  for (const r of await all(env, `
    WITH h AS (
      SELECT ci.item_id, ci.fecha, ci.precio_base, ci.importe, ci.emisor_rfc,
             ROW_NUMBER() OVER (PARTITION BY ci.item_id ORDER BY ci.fecha DESC) AS rk
      FROM cfdi_item ci JOIN cfdi c ON c.uuid = ci.uuid
      WHERE ci.item_id IS NOT NULL AND ci.precio_base > 0 AND c.tipo = 'I'
    ),
    previas AS (SELECT item_id, AVG(precio_base) AS media, COUNT(*) AS n FROM h WHERE rk BETWEEN 2 AND 7 GROUP BY item_id)
    SELECT h.item_id, h.precio_base, h.importe, h.emisor_rfc, h.fecha, p.media, p.n,
           i.nombre, i.unidad_base
    FROM h JOIN previas p ON p.item_id = h.item_id JOIN item i ON i.id = h.item_id
    WHERE h.rk = 1 AND p.n >= 2 AND p.media > 0 AND i.revisar_unidad = 0
      AND (h.precio_base - p.media) / p.media * 100 >= ?
      AND h.fecha > date('now','-365 day')
    ORDER BY h.importe DESC LIMIT 150`, aj.alza_pct)) {
    const b = revisaPrecio({ id: r.item_id, nombre: r.nombre, unidad_base: r.unidad_base },
      { precio_base: r.precio_base, importe: r.importe, emisor_rfc: r.emisor_rfc },
      Array.from({ length: r.n }, () => ({ precio_base: r.media })), aj.alza_pct);
    if (b) { await levantaBandera(env, { ...b, severidad: TIPOS[b.tipo].sev, titulo: TIPOS[b.tipo].titulo }); n++; }
  }

  // Cadence: the gap since the last purchase against this item's own average gap, also in one query.
  for (const r of await all(env, `
    WITH h AS (
      SELECT ci.item_id, ci.fecha, ROW_NUMBER() OVER (PARTITION BY ci.item_id ORDER BY ci.fecha DESC) AS rk,
             COUNT(*) OVER (PARTITION BY ci.item_id) AS compras
      FROM cfdi_item ci JOIN cfdi c ON c.uuid = ci.uuid WHERE ci.item_id IS NOT NULL AND c.tipo = 'I'
    ),
    bordes AS (
      SELECT item_id, compras,
             MAX(CASE WHEN rk = 1 THEN fecha END) AS ultima,
             MAX(CASE WHEN rk = 2 THEN fecha END) AS previa,
             MIN(fecha) AS primera
      FROM h GROUP BY item_id, compras
    )
    SELECT b.item_id, i.nombre, b.compras,
           julianday(b.ultima) - julianday(b.previa) AS hueco,
           (julianday(b.ultima) - julianday(b.primera)) / (b.compras - 1) AS promedio
    FROM bordes b JOIN item i ON i.id = b.item_id
    WHERE b.compras >= 5 AND b.previa IS NOT NULL AND b.ultima > date('now','-180 day')
      AND (julianday(b.ultima) - julianday(b.primera)) / (b.compras - 1) >= 7
      AND julianday(b.ultima) - julianday(b.previa) < ((julianday(b.ultima) - julianday(b.primera)) / (b.compras - 1)) * 0.5
    LIMIT 100`)) {
    await levantaBandera(env, { tipo: 'cadencia', severidad: TIPOS.cadencia.sev, titulo: TIPOS.cadencia.titulo,
      item_id: r.item_id,
      detalle: `${r.nombre} se compró a los ${Math.round(r.hueco)} días de la compra anterior; el promedio de ` +
               `sus ${r.compras} compras son ${Math.round(r.promedio)} días. Puede ser consumo real, merma o algo que ya estaba en almacén.` });
    n++;
  }

  // PPD invoices nobody ever settled.
  const corte = new Date(Date.now() - aj.dias_ppd * 86400000).toISOString();
  for (const c of await all(env, `SELECT uuid, emisor_rfc, total, fecha FROM cfdi
      WHERE metodo_pago = 'PPD' AND pagado = 0 AND fecha < ? AND tipo = 'I' LIMIT 200`, corte)) {
    await levantaBandera(env, { tipo: 'ppd_sin_pago', severidad: 'alta', titulo: TIPOS.ppd_sin_pago.titulo,
      uuid: c.uuid, rfc: c.emisor_rfc, monto: c.total,
      detalle: `Lleva ${Math.round((Date.now() - new Date(c.fecha)) / 86400000)} días sin complemento de pago.` });
    n++;
  }

  // Facturas with no requisición behind them: the real audit, SAT's list against ours. It can only
  // start once people are actually raising requisiciones — before that every factura trips it, which
  // on a five-year historical load meant 200 flags that said nothing. So it looks only at purchases
  // made after the first requisición existed.
  const arranque = await one(env, 'SELECT MIN(creado_at) AS desde FROM requisicion');
  for (const c of arranque?.desde ? await all(env, `SELECT uuid, emisor_rfc, total, fecha FROM cfdi
      WHERE requisicion_id IS NULL AND tipo = 'I' AND fecha > ? AND fecha > date('now','-90 day') LIMIT 200`,
      arranque.desde) : []) {
    await levantaBandera(env, { tipo: 'sin_requisicion', severidad: 'alta', titulo: TIPOS.sin_requisicion.titulo,
      uuid: c.uuid, rfc: c.emisor_rfc, monto: c.total,
      detalle: `Factura del ${String(c.fecha).slice(0, 10)} sin requisición asociada: nadie la autorizó en el sistema.` });
    n++;
  }

  // Split purchases under the threshold.
  const reqs = await all(env, `SELECT id, folio, solicitante, solicitante_nombre, monto_estimado, creado_at
    FROM requisicion WHERE creado_at > date('now','-60 day') ORDER BY creado_at`);
  for (const b of revisaFraccionamiento(reqs, aj.umbral_direccion, aj.ventana_fraccion)) {
    await levantaBandera(env, { ...b, severidad: TIPOS[b.tipo].sev, titulo: TIPOS[b.tipo].titulo });
    n++;
  }
  return { banderas: n };
}

export default {
  async fetch(request, rawEnv, ctx) {
    const env = await withHubSecret(rawEnv);
    const url = new URL(request.url);
    const p = url.pathname;
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(request);

    const yo = await quien(request, env);
    if (!yo) return mal('Entra por el Hub', 401);
    // Only read a body as JSON when it says it is JSON. This used to run on every POST and PUT, which
    // consumed the zip on its way to R2: the upload then hung with the stream already spent.
    const esJson = (request.headers.get('content-type') || '').includes('application/json');
    const body = esJson && (request.method === 'POST' || request.method === 'PUT')
      ? await request.json().catch(() => ({})) : {};

    try {
      // --- quién soy y cómo está todo ---
      if (p === '/api/estado') {
        const aj = await ajustes(env);
        const [cf, req, ban, prov] = await Promise.all([
          one(env, "SELECT COUNT(*) n, COALESCE(SUM(total),0) t, MIN(fecha) desde, MAX(fecha) hasta FROM cfdi WHERE tipo='I'"),
          one(env, "SELECT COUNT(*) n FROM requisicion WHERE estado='pendiente'"),
          one(env, "SELECT COUNT(*) n FROM bandera WHERE estado='abierta'"),
          one(env, 'SELECT COUNT(*) n FROM proveedor'),
        ]);
        return json({ yo, ajustes: aj, facturas: cf, pendientes: req.n, banderas: ban.n, proveedores: prov.n });
      }

      // --- para qué fue la compra ---
      // El área de cada factura sale sola de sus artículos. Lo que ninguna factura dice es si
      // el gasto fue de la operación de todos los días o de un evento, y sin ese corte no se
      // puede saber si un evento costó lo que se cobró. Brenda lo marca al capturar.
      const DESTINOS = ['carta', 'evento', 'otro'];

      if (p === '/api/destino') {
        // La cola: facturas de insumos sin marcar, la más nueva primero. Son unas cuatro al día,
        // así que la cola se mantiene corta si se atiende seguido.
        // Treinta días por defecto. Hay 703 facturas sin marcar si se mira cuatro meses atrás,
        // y pedirle a Brenda que las alcance todas es pedirle que no empiece. Lo que vale es de
        // hoy en adelante: unas cuatro al día. El resto del historial se puede marcar después,
        // o nunca, y el total va aparte para que nadie crea que la cola es más corta de lo que es.
        const dias = Math.min(Math.max(nmero(url.searchParams.get('dias')) || 30, 7), 730);
        const [pendientes, hechas, eventos, todas] = await Promise.all([
          all(env, `SELECT c.uuid, c.emisor_nombre, c.fecha, c.total, c.serie, c.folio,
              (SELECT GROUP_CONCAT(d, ' · ') FROM (
                 SELECT DISTINCT substr(ci.descripcion, 1, 40) AS d FROM cfdi_item ci
                 WHERE ci.uuid = c.uuid LIMIT 3)) AS que
            FROM cfdi c
            WHERE c.tipo = 'I' AND c.destino IS NULL AND c.fecha >= date('now', '-' || ? || ' day')
            ORDER BY c.fecha DESC LIMIT 60`, dias),
          one(env, `SELECT COUNT(*) n FROM cfdi WHERE tipo = 'I' AND destino IS NOT NULL`),
          // Los eventos ya escritos se reofrecen, para que el mismo evento no acabe con tres
          // ortografías distintas y los totales queden partidos.
          all(env, `SELECT destino_ref AS nombre, COUNT(*) AS facturas, SUM(total) AS gasto,
              MAX(fecha) AS ultima
            FROM cfdi WHERE tipo = 'I' AND destino = 'evento' AND destino_ref IS NOT NULL
            GROUP BY destino_ref ORDER BY ultima DESC LIMIT 25`),
          one(env, `SELECT COUNT(*) n FROM cfdi WHERE tipo = 'I' AND destino IS NULL
            AND fecha >= date('now', '-' || ? || ' day')`, dias),
        ]);
        return json({ pendientes, enVentana: todas?.n || 0, dias,
          marcadas: hechas?.n || 0, eventos, destinos: DESTINOS });
      }

      const mDest = p.match(/^\/api\/cfdi\/([0-9A-Fa-f-]{36})\/destino$/);
      if (mDest && request.method === 'PUT') {
        const uuid = mDest[1].toUpperCase();
        const c = await one(env, "SELECT uuid FROM cfdi WHERE uuid = ? AND tipo = 'I'", uuid);
        if (!c) return mal('No existe esa factura', 404);
        const destino = txt(body.destino, 12);
        if (!DESTINOS.includes(destino)) return mal('Destino no válido', 400);
        // Un evento sin nombre no sirve de nada: el corte que se busca es por evento.
        const ref = txt(body.destino_ref, 90);
        if (destino === 'evento' && !ref) return mal('Dinos de qué evento', 400);
        await run(env, 'UPDATE cfdi SET destino = ?, destino_ref = ?, destino_por = ?, destino_at = ? WHERE uuid = ?',
          destino, ref || null, yo.email, ahora(), uuid);
        return json({ ok: true, uuid, destino, destino_ref: ref || null });
      }

      // --- ingesta del dump ---
      if (p === '/api/ingesta/subir' && request.method === 'POST') {
        if (!yo.dueno) return mal('Solo dirección sube el dump', 403);
        return mal('usa PUT con el archivo', 400);
      }
      if (p === '/api/ingesta/archivo' && request.method === 'PUT') {
        if (!yo.dueno) return mal('Solo dirección sube el dump', 403);
        const key = `dump-${Date.now()}.zip`;
        // Buffered rather than streamed: through the Hub's proxy the body arrives without a length,
        // and R2 needs one. A dump slice is a few MB, so holding it is cheap and removes the ambiguity.
        const bytes = await request.arrayBuffer();
        if (!bytes.byteLength) return mal('Llegó vacío el archivo');
        await env.DUMPS.put(key, bytes);
        return json({ key, bytes: bytes.byteLength });
      }
      if (p === '/api/ingesta/procesar' && request.method === 'POST') {
        if (!yo.dueno) return mal('Solo dirección procesa el dump', 403);
        const r = await procesaLote(env, txt(body.key, 120), nmero(body.desde), Math.min(nmero(body.limite) || 300, 500));
        return r.error ? mal(r.error) : json(r);
      }
      if (p === '/api/ingesta/xml' && request.method === 'POST') {
        // One factura at a time: what the phone posts after scanning a QR or picking an XML.
        const parsed = parseCFDI(txt(body.xml, 400000), txt(body.archivo, 200));
        if (parsed.error) return mal(parsed.error);
        const r = await guardaCFDI(env, parsed, txt(body.origen, 20) || 'carga', env.RFC_EMPRESA, null);
        if (r.estado === 'nuevo') {
          for (const b of revisaCFDI(parsed.header, parsed.items)) {
            await levantaBandera(env, { ...b, severidad: TIPOS[b.tipo]?.sev, titulo: TIPOS[b.tipo]?.titulo || b.tipo });
          }
          if (body.requisicion_id) {
            await run(env, 'UPDATE cfdi SET requisicion_id = ? WHERE uuid = ?', nmero(body.requisicion_id), parsed.header.uuid);
            await run(env, "UPDATE requisicion SET estado='comprada', comprado_at=?, comprado_por=? WHERE id=? AND estado='aprobada'",
              ahora(), yo.email, nmero(body.requisicion_id));
            await bitacora(env, nmero(body.requisicion_id), 'compra', yo, { monto: parsed.header.total });
          }
        }
        return json({ ...r, header: parsed.header, items: parsed.items });
      }
      if (p === '/api/ingesta/repaso' && request.method === 'POST') {
        if (!yo.dueno) return mal('Solo dirección', 403);
        return json(await repasaLedger(env));
      }

      // --- requisiciones ---
      if (p === '/api/requisiciones' && request.method === 'GET') {
        const estado = url.searchParams.get('estado');
        const rows = await all(env, `SELECT r.*, (SELECT COUNT(*) FROM cfdi WHERE requisicion_id = r.id) AS facturas
          FROM requisicion r ${estado && ESTADOS.includes(estado) ? 'WHERE r.estado = ?' : ''}
          ORDER BY r.creado_at DESC LIMIT 200`, ...(estado && ESTADOS.includes(estado) ? [estado] : []));
        return json({ requisiciones: rows });
      }
      if (p === '/api/requisiciones' && request.method === 'POST') {
        const area = AREAS.includes(body.area) ? body.area : 'otro';
        const lineas = Array.isArray(body.lineas) ? body.lineas.slice(0, 30) : [];
        if (!lineas.length) return mal('Agrega al menos un artículo');
        const monto = lineas.reduce((s, l) => s + nmero(l.cantidad) * nmero(l.precio_estimado), 0);
        const aj = await ajustes(env);
        const rol = quienAprueba(monto, aj);
        const at = ahora();
        const r = await run(env,
          `INSERT INTO requisicion (folio, solicitante, solicitante_nombre, puesto, area, motivo, urgente,
            monto_estimado, estado, creado_at, decidido_at, decidido_por)
           VALUES (${FOLIO_SQL},?,?,?,?,?,?,?,?,?,?,?)`,
          yo.email, yo.nombre, txt(body.puesto, 80), area, txt(body.motivo, 500), body.urgente ? 1 : 0,
          monto, rol === 'auto' ? 'aprobada' : 'pendiente', at,
          rol === 'auto' ? at : null, rol === 'auto' ? 'sistema (bajo el umbral)' : null);
        const id = r.meta.last_row_id;
        const { folio } = await one(env, 'SELECT folio FROM requisicion WHERE id = ?', id);
        for (const l of lineas) {
          await run(env, `INSERT INTO requisicion_linea (requisicion_id, item_id, descripcion, cantidad, unidad, precio_estimado, importe_estimado)
            VALUES (?,?,?,?,?,?,?)`, id, l.item_id || null, txt(l.descripcion, 200), nmero(l.cantidad) || 1,
            txt(l.unidad, 20), nmero(l.precio_estimado), nmero(l.cantidad) * nmero(l.precio_estimado));
        }
        await bitacora(env, id, 'solicita', yo, { monto });
        if (rol === 'auto') await bitacora(env, id, 'aprueba', yo, { monto, metodo: 'sistema', nota: `Bajo el umbral de ${aj.umbral_auto}` });
        return json({ id, folio, monto, requiere: rol });
      }
      const mReq = p.match(/^\/api\/requisiciones\/(\d+)$/);
      if (mReq && request.method === 'GET') {
        const id = Number(mReq[1]);
        const [r, lineas, bit, facturas] = await Promise.all([
          one(env, 'SELECT * FROM requisicion WHERE id = ?', id),
          all(env, 'SELECT * FROM requisicion_linea WHERE requisicion_id = ?', id),
          all(env, 'SELECT * FROM aprobacion WHERE requisicion_id = ? ORDER BY id', id),
          all(env, 'SELECT uuid, emisor_nombre, fecha, total, metodo_pago, pagado FROM cfdi WHERE requisicion_id = ?', id),
        ]);
        if (!r) return mal('No existe', 404);
        return json({ requisicion: r, lineas, bitacora: bit, facturas });
      }
      const mDec = p.match(/^\/api\/requisiciones\/(\d+)\/(aprueba|rechaza|recibe|cierra|cancela)$/);
      if (mDec && request.method === 'POST') {
        const id = Number(mDec[1]), accion = mDec[2];
        const r = await one(env, 'SELECT * FROM requisicion WHERE id = ?', id);
        if (!r) return mal('No existe', 404);
        const aj = await ajustes(env);

        const no = puedeMover(r.estado, accion);
        if (no) return mal(no, 409);
        // Who may do it, per action.
        if (accion === 'aprueba' || accion === 'rechaza') {
          const rol = quienAprueba(r.monto_estimado, aj);
          if (!puedeAprobar(yo, rol)) return mal(`Esta requisición necesita ${rol === 'dueno' ? 'dirección' : 'jefe de área'}`, 403);
          if (r.solicitante === yo.email && !(rol === 'auto')) return mal('Nadie aprueba su propia requisición', 403);
        } else if (accion === 'recibe') {
          if (r.comprado_por === yo.email) return mal('Quien compra no confirma la recepción', 403);
        } else if (accion === 'cierra') {
          if (!yo.jefe) return mal('Solo jefes cierran', 403);
        } else if (r.solicitante !== yo.email && !yo.jefe) return mal('No es tuya', 403);

        // The WHERE repeats the allowed starting states, so if two people act at once only
        // the first write lands; the second sees zero rows changed and is told so.
        const { desde, a } = TRANSICIONES[accion];
        const sello = { aprueba: ', decidido_at = ?, decidido_por = ?', rechaza: ', decidido_at = ?, decidido_por = ?',
          recibe: ', recibido_at = ?, recibido_por = ?', cierra: ', cerrado_at = ?', cancela: '' }[accion];
        const valores = { aprueba: [ahora(), yo.email], rechaza: [ahora(), yo.email],
          recibe: [ahora(), yo.email], cierra: [ahora()], cancela: [] }[accion];
        const upd = await run(env,
          `UPDATE requisicion SET estado = ?${sello} WHERE id = ? AND estado IN (${desde.map(() => '?').join(',')})`,
          a, ...valores, id, ...desde);
        if (!upd.meta?.changes) return mal('Alguien más la movió hace un momento. Vuelve a abrirla.', 409);
        await bitacora(env, id, accion, yo, { monto: r.monto_estimado, nota: txt(body.nota, 500),
          metodo: body.credencial_id ? 'passkey' : 'hub', credencial_id: txt(body.credencial_id, 200),
          firma_png: txt(body.firma_png, 60000), ua: txt(request.headers.get('user-agent'), 200) });
        return json({ ok: true });
      }

      // --- el catálogo y los precios ---
      // Precios is a price list for the things we buy, so by default it shows only
      // insumos. Services, donativos, anticipos, obra, fletes, impuestos and the grape
      // contract all carry a price in the CFDI but none of them can be compared on
      // price, and together they were 41% of the ledger. They live behind ver=fuera
      // so nothing is hidden, just moved out of the way.
      if (p === '/api/items') {
        const q = txt(url.searchParams.get('q'), 60);
        const ver = txt(url.searchParams.get('ver'), 20);
        const area = txt(url.searchParams.get('area'), 20);
        const orden = txt(url.searchParams.get('orden'), 20);

        const filtros = [];
        const args = [];
        if (q) { filtros.push('i.nombre LIKE ?'); args.push(`%${q}%`); }
        if (ver === 'fuera') filtros.push('i.es_insumo = 0');
        else filtros.push('i.es_insumo = 1');
        if (ver === 'referencia') filtros.push('r.item_id IS NOT NULL');
        if (ver === 'revisar') filtros.push('i.revisar_unidad = 1');
        if (area) { filtros.push('i.categoria = ?'); args.push(area); }

        // Precios is the catalogue of what gets reordered, not the archive of everything
        // ever bought. Lifetime purchases were far too loose a test: it let through 3,401
        // articles, most of them bought twice years ago, and finding today's tomatoes in
        // there meant scrolling past octopus last bought in January 2025.
        //
        // "En uso" is two purchases or more in the last twelve months: 641 articles, which
        // is a list a person can actually browse. Twelve months rather than six so that
        // something bought each season survives. A person can override the test either way
        // with fijado and oculto, because the bottling packaging is bought once a year and
        // still needs its price watched.
        // Three ways to belong in the list. Two purchases in the last twelve months is the
        // everyday one, and it is what the kitchen's buying looks like. The winery's buying
        // doesn't: bottles, glass, capsules and wine boxes are ordered once or twice a year
        // in large amounts, and their price is worth more watching than a case of lettuce.
        // So a repeat article that moved $25,000 or more in the last two years stays, which
        // is five articles today, all of them packaging. And fijado is the hand override.
        const EN_USO = `(e.compras_ano >= 2 OR i.fijado = 1
          OR (e.compras >= 2 AND e.ultima >= date('now','-730 day') AND e.gasto_24m >= 25000))`;
        // Some supplier descriptions arrive with the supplier's own SKU glued to the front
        // ("*0781 319 8922 ACEITE HP MOTOR 2 TIEMPOS"). Nobody looks an article up by that
        // number, and alphabetically it lands them all at the very top of the list, which is
        // the worst place for them. Sort on the name without that prefix. The name itself is
        // left alone: it is the description on the invoice, and the number is worth keeping.
        // Only when the name actually opens with a code, so "50 kg. harina" keeps its 50.
        const ORDEN_NOMBRE = `COALESCE(NULLIF(LTRIM(
          CASE WHEN i.nombre GLOB '[[]*]*' AND instr(i.nombre, ']') > 0
                 THEN substr(i.nombre, instr(i.nombre, ']') + 1)
               WHEN i.nombre GLOB '[*#/.()-]*'
                 THEN LTRIM(i.nombre, '*#/.()- 0123456789')
               ELSE i.nombre END), ''), i.nombre)`;
        const enLista = ver !== 'historico' && ver !== 'unicas' && ver !== 'fuera';
        if (enLista) { filtros.push(EN_USO); filtros.push('i.oculto = 0'); }
        else if (ver === 'historico') filtros.push(`NOT ${EN_USO}`);
        else if (ver === 'unicas') filtros.push('e.compras = 1');
        const having = '';

        // Sorting by price movement needs the delta in the ORDER BY, so it is computed
        // in the select rather than in the client, which only ever has one page.
        // Alphabetical by default. The page is used to look up an article by name far more
        // often than to read a ranking, and a list ordered by spend puts the twice-a-year
        // bulk wine on top of the things bought every week.
        const orderBy = orden === 'cambio'
            ? 'CASE WHEN promedio_base > 0 AND ultimo_base > 0 THEN (ultimo_base - promedio_base) / promedio_base END DESC NULLS LAST'
          : orden === 'gasto' ? 'gasto DESC NULLS LAST'
          : orden === 'reciente' ? 'ultima DESC NULLS LAST'
          : orden === 'compras' ? 'compras DESC'
          : `${ORDEN_NOMBRE} COLLATE NOCASE ASC`;

        const rows = await all(env, `${ESTADISTICA_ITEM}
          SELECT i.id, i.nombre, i.categoria, i.es_insumo, i.unidad_base, i.factor,
            i.clave_prodserv, i.revisar_unidad, i.categoria_manual,
            r.precio AS ref_precio, r.fuente AS ref_fuente, r.confianza AS ref_confianza,
            i.fijado, i.oculto,
            e.compras, e.compras_ano, e.devoluciones, e.gasto, e.ultima, e.ultimo_precio, e.ultimo_base, e.promedio_base
          FROM item i JOIN est e ON e.item_id = i.id
          LEFT JOIN referencia r ON r.item_id = i.id
          WHERE ${filtros.join(' AND ')} ${having}
          ORDER BY ${orderBy} LIMIT 300`, ...args);

        // The area chips carry their own counts, and they count the same rows the list
        // shows, so a chip saying 312 and a list of 40 can't happen.
        const areas = await all(env, `${ESTADISTICA_ITEM}
          SELECT i.categoria, COUNT(*) AS items, SUM(e.gasto) AS gasto
          FROM item i JOIN est e ON e.item_id = i.id
          WHERE i.es_insumo = ${ver === 'fuera' ? 0 : 1} ${
            enLista ? `AND ${EN_USO} AND i.oculto = 0`
            : ver === 'historico' ? `AND NOT ${EN_USO}`
            : ver === 'unicas' ? 'AND e.compras = 1' : ''}
          GROUP BY i.categoria ORDER BY gasto DESC NULLS LAST`);

        // How many insumos have a market price to be compared against. The header shows it,
        // because a price list with four references is mostly a list of prices.
        const refs = await one(env, `SELECT COUNT(*) n FROM referencia r JOIN item i ON i.id = r.item_id
          WHERE i.es_insumo = 1`);

        const aj = await ajustes(env);
        return json({
          items: rows.map((r) => ({ ...r, semaforo: semaforo(r, aj.semaforo_amarillo) })),
          areas, amarillo: aj.semaforo_amarillo, referencias: refs?.n || 0,
        });
      }

      // Re-applies the classification rules over the whole catalog. Safe to run again:
      // it skips anything a person assigned by hand (categoria_manual = 1).
      if (p === '/api/clasificar' && request.method === 'POST') {
        // Walks the catalog by id. Without the cursor every call re-did the same first
        // page and the rest of the catalog never got classified at all.
        const TAMANO = 4000;
        const desde = nmero(body.desde);
        const pendientes = await all(env, `SELECT id, nombre, clave_prodserv FROM item
          WHERE categoria_manual = 0 AND id > ? ORDER BY id LIMIT ${TAMANO}`, desde);
        let n = 0;
        for (let i = 0; i < pendientes.length; i += 80) {
          const lote = pendientes.slice(i, i + 80).map((it) => {
            const c = clasifica(it.clave_prodserv, it.nombre);
            return env.DB.prepare('UPDATE item SET categoria = ?, es_insumo = ?, clasificacion_regla = ? WHERE id = ?')
              .bind(c.categoria, c.es_insumo, c.regla, it.id);
          });
          await env.DB.batch(lote);
          n += lote.length;
        }
        const ultimo = pendientes.length ? pendientes[pendientes.length - 1].id : desde;
        return json({ clasificados: n, desde: ultimo, restantes: pendientes.length === TAMANO });
      }

      // A person overriding the rules for one item. Sticks, so re-running the rules
      // will not undo it.
      // Keeping an article in the list, or taking it out, by hand. "En uso" is worked out
      // from the last twelve months, and it gets some things wrong in both directions: the
      // bottling packaging is bought once a year and still needs watching, and a dish that
      // came off the menu lingers for a few months. This is the override, and it sticks.
      if (p.startsWith('/api/items/') && p.endsWith('/lista') && request.method === 'PUT') {
        if (!yo.jefe) return mal('Solo jefes cambian qué aparece en el listado', 403);
        const id = Number(p.split('/')[3]);
        if (!Number.isInteger(id)) return json({ error: 'id' }, 400);
        const it = await one(env, 'SELECT id FROM item WHERE id = ?', id);
        if (!it) return mal('No existe ese artículo', 404);
        // Three states, one field each: fijado keeps it, oculto removes it, and neither
        // hands the article back to the calculation.
        const quiero = txt(body.estado, 12);
        if (!['fijado', 'oculto', 'auto'].includes(quiero)) return mal('Estado no válido', 400);
        await run(env, 'UPDATE item SET fijado = ?, oculto = ? WHERE id = ?',
          quiero === 'fijado' ? 1 : 0, quiero === 'oculto' ? 1 : 0, id);
        return json({ ok: true, estado: quiero });
      }

      if (p.startsWith('/api/items/') && p.endsWith('/categoria') && request.method === 'PUT') {
        if (!yo.jefe) return mal('Solo jefes cambian el área de un artículo', 403);
        const id = Number(p.split('/')[3]);
        if (!Number.isInteger(id)) return json({ error: 'id' }, 400);
        const it = await one(env, 'SELECT id, nombre, clave_prodserv FROM item WHERE id = ?', id);
        if (!it) return mal('No existe ese artículo', 404);
        // "Volver a la regla" undoes a hand assignment: the rules decide again, and the next
        // /api/clasificar run is free to move it.
        if (body.regla === true) {
          const c = clasifica(it.clave_prodserv, it.nombre);
          await run(env, 'UPDATE item SET categoria = ?, es_insumo = ?, categoria_manual = 0, clasificacion_regla = ? WHERE id = ?',
            c.categoria, c.es_insumo, c.regla, id);
          return json({ ok: true, ...c, manual: 0 });
        }
        const a = asignacion(txt(body.categoria, 30));
        if (!a) return mal('Esa área no existe', 400);
        const regla = 'manual:' + yo.email;
        await run(env, 'UPDATE item SET categoria = ?, es_insumo = ?, categoria_manual = 1, clasificacion_regla = ? WHERE id = ?',
          a.categoria, a.es_insumo, regla, id);
        return json({ ok: true, ...a, regla, manual: 1 });
      }
      if (p === '/api/referencias' && request.method === 'GET') {
        return json({ referencias: await all(env, `SELECT r.*, i.nombre, i.unidad_base FROM referencia r
          JOIN item i ON i.id = r.item_id ORDER BY i.nombre`) });
      }
      if (p === '/api/referencias' && request.method === 'PUT') {
        if (!yo.jefe) return mal('Solo jefes editan las referencias', 403);
        await run(env, `INSERT INTO referencia (item_id, precio, unidad, fuente, url, confianza, nota, revisado_at)
          VALUES (?,?,?,?,?,?,?,?)
          ON CONFLICT(item_id) DO UPDATE SET precio=excluded.precio, unidad=excluded.unidad, fuente=excluded.fuente,
            url=excluded.url, confianza=excluded.confianza, nota=excluded.nota, revisado_at=excluded.revisado_at`,
          nmero(body.item_id), nmero(body.precio), txt(body.unidad, 10), txt(body.fuente, 120),
          txt(body.url, 300), txt(body.confianza, 10) || 'media', txt(body.nota, 300), ahora());
        return json({ ok: true });
      }

      const mItem = p.match(/^\/api\/items\/(\d+)$/);
      if (mItem && request.method === 'PUT') {
        if (!yo.jefe) return mal('Solo jefes editan el catálogo', 403);
        await run(env, 'UPDATE item SET nombre = ?, categoria = ?, unidad_base = ?, factor = ?, factor_fuente = ? WHERE id = ?',
          txt(body.nombre, 120), txt(body.categoria, 60), txt(body.unidad_base, 10), nmero(body.factor) || 1, 'manual', Number(mItem[1]));
        return json({ ok: true });
      }
      if (mItem) {
        const id = Number(mItem[1]);
        const [item, compras] = await Promise.all([
          one(env, `SELECT i.*, r.precio AS ref_precio, r.fuente AS ref_fuente, r.url AS ref_url,
            r.confianza AS ref_confianza, r.nota AS ref_nota, r.revisado_at AS ref_at
            FROM item i LEFT JOIN referencia r ON r.item_id = i.id WHERE i.id = ?`, id),
          all(env, `SELECT ci.fecha, ci.cantidad, ci.valor_unitario, ci.precio_base, ci.importe, ci.descripcion,
              c.emisor_nombre, c.emisor_rfc, c.uuid, c.tipo
            FROM cfdi_item ci JOIN cfdi c ON c.uuid = ci.uuid WHERE ci.item_id = ? ORDER BY ci.fecha`, id),
        ]);
        if (!item) return mal('No existe', 404);
        const ajI = await ajustes(env);
        const ultimo = compras.length ? compras[compras.length - 1].precio_base : null;
        // The sheet shows whether this article is in the working list and why, so it needs
        // the same twelve-month count the list filters on.
        const haceUnAno = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
        item.compras_ano = compras.filter((c) => c.tipo === 'I' && c.fecha >= haceUnAno).length;
        return json({ item, compras, amarillo: ajI.semaforo_amarillo,
          semaforo: semaforo({ ...item, ultimo_base: ultimo }, ajI.semaforo_amarillo) });
      }

      if (p === '/api/proveedores') {
        const rows = await all(env, `SELECT p.*, COUNT(c.uuid) AS facturas, COALESCE(SUM(c.total),0) AS gasto
          FROM proveedor p LEFT JOIN cfdi c ON c.emisor_rfc = p.rfc AND c.tipo = 'I'
          GROUP BY p.rfc ORDER BY gasto DESC LIMIT 300`);
        return json({ proveedores: rows });
      }

      if (p === '/api/banderas') {
        const estado = txt(url.searchParams.get('estado'), 20) || 'abierta';
        const rows = await all(env, `SELECT b.*, c.emisor_nombre, c.fecha AS cfdi_fecha, r.folio
          FROM bandera b LEFT JOIN cfdi c ON c.uuid = b.uuid LEFT JOIN requisicion r ON r.id = b.requisicion_id
          WHERE b.estado = ? ORDER BY CASE b.severidad WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, b.creado_at DESC
          LIMIT 300`, estado);
        return json({ banderas: rows });
      }
      const mBan = p.match(/^\/api\/banderas\/(\d+)$/);
      if (mBan && request.method === 'POST') {
        const estado = ['revisada', 'ignorada', 'abierta'].includes(body.estado) ? body.estado : 'revisada';
        await run(env, 'UPDATE bandera SET estado = ?, resuelto_por = ?, resuelto_at = ?, nota_cierre = ? WHERE id = ?',
          estado, yo.email, ahora(), txt(body.nota, 300), Number(mBan[1]));
        return json({ ok: true });
      }

      // --- el reporte del gasto ---
      // Everything here is counted net of credit notes, and aggregated by SQLite rather
      // than in the Worker. The old version pulled every ledger line since 2022 into
      // memory to add them up: 40,000 rows over the wire to produce nine numbers.
      if (p === '/api/gasto' || p === '/api/reporte') {
        const desde = txt(url.searchParams.get('desde'), 10) || '2000-01-01';
        const neto = `SUM(CASE WHEN c.tipo = 'I' THEN ci.importe ELSE -ci.importe END)`;
        const netoCfdi = `SUM(CASE WHEN tipo = 'I' THEN total ELSE -total END)`;

        const [meses, areas, proveedores, cobertura, semaforos, movimientos] = await Promise.all([
          all(env, `SELECT substr(fecha,1,7) AS mes,
              SUM(CASE WHEN tipo = 'I' THEN 1 ELSE 0 END) AS facturas, ${netoCfdi} AS total
            FROM cfdi WHERE tipo IN ('I','E') AND fecha >= ? GROUP BY mes ORDER BY mes`, desde),

          all(env, `SELECT COALESCE(i.categoria,'sin_clasificar') AS categoria,
              MAX(COALESCE(i.es_insumo,0)) AS es_insumo, ${neto} AS gasto, COUNT(*) AS renglones
            FROM cfdi_item ci JOIN cfdi c ON c.uuid = ci.uuid LEFT JOIN item i ON i.id = ci.item_id
            WHERE c.tipo IN ('I','E') AND c.fecha >= ?
            GROUP BY categoria ORDER BY gasto DESC`, desde),

          all(env, `SELECT c.emisor_rfc AS rfc, MAX(c.emisor_nombre) AS nombre,
              SUM(CASE WHEN c.tipo = 'I' THEN 1 ELSE 0 END) AS facturas,
              ${netoCfdi.replace(/\btipo\b/g, 'c.tipo').replace(/\btotal\b/g, 'c.total')} AS gasto,
              MAX(c.fecha) AS ultima
            FROM cfdi c WHERE c.tipo IN ('I','E') AND c.fecha >= ?
            GROUP BY c.emisor_rfc ORDER BY gasto DESC LIMIT 15`, desde),

          // How much of what we spent had somebody authorise it first. With no requisiciones
          // raised yet this reads 0%, which is the honest answer and the point of the app.
          one(env, `SELECT ${netoCfdi} AS total,
              SUM(CASE WHEN tipo = 'I' AND requisicion_id IS NOT NULL THEN total ELSE 0 END) AS con_requisicion,
              SUM(CASE WHEN tipo = 'I' AND metodo_pago = 'PPD' AND pagado = 0 THEN total ELSE 0 END) AS ppd_sin_pago
            FROM cfdi WHERE tipo IN ('I','E') AND fecha >= ?`, desde),

          one(env, `${ESTADISTICA_ITEM}
            SELECT COUNT(*) AS con_referencia,
              SUM(CASE WHEN e.ultimo_base <= r.precio THEN 1 ELSE 0 END) AS verde,
              SUM(CASE WHEN e.ultimo_base > r.precio THEN 1 ELSE 0 END) AS sobre
            FROM referencia r JOIN item i ON i.id = r.item_id
            JOIN est e ON e.item_id = i.id
            WHERE i.revisar_unidad = 0 AND e.ultimo_base > 0`),

          // The biggest price moves among things we actually buy repeatedly: what a buyer
          // would want to look at first on a Monday.
          all(env, `${ESTADISTICA_ITEM}
            SELECT i.id, i.nombre, i.categoria, i.unidad_base, e.gasto, e.compras,
              e.ultimo_base, e.promedio_base, e.ultima,
              (e.ultimo_base - e.promedio_base) / e.promedio_base * 100 AS cambio
            FROM item i JOIN est e ON e.item_id = i.id
            WHERE i.es_insumo = 1 AND i.revisar_unidad = 0 AND e.compras >= 3
              AND e.promedio_base > 0 AND e.ultimo_base > 0 AND e.ultima >= ?
            ORDER BY ABS((e.ultimo_base - e.promedio_base) / e.promedio_base) DESC LIMIT 12`, desde),
        ]);

        return json({ desde, meses, areas, proveedores, cobertura, semaforos, movimientos });
      }

      if (p === '/api/ajustes' && request.method === 'PUT') {
        if (!yo.dueno) return mal('Solo dirección', 403);
        for (const [k, v] of Object.entries(body || {})) {
          await run(env, 'INSERT INTO ajustes (clave, valor) VALUES (?,?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor',
            txt(k, 40), txt(String(v), 40));
        }
        return json({ ok: true });
      }

      return mal('No existe esa ruta', 404);
    } catch (e) {
      console.log('requisa error', p, String(e && e.stack || e));
      return mal('Algo falló: ' + String(e && e.message || e), 500);
    }
  },

  // Nightly: the rules that need the whole ledger.
  async scheduled(event, rawEnv, ctx) {
    const env = await withHubSecret(rawEnv);
    ctx.waitUntil(repasaLedger(env).then((r) => console.log('repaso', JSON.stringify(r))));
  },
};
