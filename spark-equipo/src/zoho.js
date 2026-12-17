// Read-only copies of Zoho Inventory sales orders and invoices, fetched through the Muestras Worker (zoho-inventory/),
// which already holds the Zoho secrets. The direct OAuth path below is only a fallback when the ZOHO binding is absent.

async function accessToken(env) {
  const u = new URL((env.ZOHO_ACCOUNTS_URL || 'https://accounts.zoho.com') + '/oauth/v2/token');
  u.searchParams.set('refresh_token', env.ZOHO_REFRESH_TOKEN);
  u.searchParams.set('client_id', env.ZOHO_CLIENT_ID);
  u.searchParams.set('client_secret', env.ZOHO_CLIENT_SECRET);
  u.searchParams.set('grant_type', 'refresh_token');
  const j = await (await fetch(u, { method: 'POST' })).json();
  if (!j.access_token) throw new Error('Zoho no entregó token: ' + JSON.stringify(j).slice(0, 200));
  return j.access_token;
}

// One page of a Zoho list. With the ZOHO binding the Muestras Worker (dosbuhos-ops) makes the call with its own secrets.
async function page(env, token, path, n) {
  if (env.ZOHO) return env.ZOHO.list(path.slice(1), n);
  const u = new URL((env.ZOHO_API_URL || 'https://www.zohoapis.com/inventory/v1') + path);
  u.searchParams.set('organization_id', env.ZOHO_ORG_ID);
  u.searchParams.set('page', String(n));
  u.searchParams.set('per_page', '200');
  const r = await fetch(u, { headers: { Authorization: 'Zoho-oauthtoken ' + token } });
  const j = await r.json();
  if (j.code !== 0) throw new Error(`Zoho ${path}: ${j.message || r.status}`);
  return j;
}

const getMeta = async (env, k) => (await env.DB.prepare('SELECT v FROM meta WHERE k=?').bind(k).first())?.v ?? null;
const setMeta = (env, k, v) => env.DB.prepare('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, String(v));

// Walks a Zoho list newest-first. The first runs go back through every page (a few per run, resuming where the last run
// stopped); after that each run re-reads the newest pages. On the 1st of the month the full walk starts again so that
// edits to old documents (voids, corrections) are picked up.
async function walk(env, token, { path, key, cursor, perRun, fresh, save }) {
  const today = new Date().toISOString().slice(0, 10);
  let at = Number(await getMeta(env, cursor) || 1);
  const done = at === 0;
  if (done && today.endsWith('-01') && (await getMeta(env, cursor + '_reset')) !== today) { at = 1; await setMeta(env, cursor + '_reset', today).run(); }
  const full = at !== 0;
  let n = full ? at : 1, last = full ? at + perRun - 1 : fresh, count = 0, more = true;
  for (; n <= last && more; n++) {
    const j = await page(env, token, path, n);
    const rows = j[key] || [];
    if (rows.length) await env.DB.batch(rows.map(save));
    count += rows.length;
    more = !!(j.page_context && j.page_context.has_more_page);
  }
  if (full) await setMeta(env, cursor, more ? n : 0).run();
  return count;
}

export async function syncZoho(env) {
  if (!env.ZOHO && !env.ZOHO_REFRESH_TOKEN) return { skipped: 'Falta la conexión con Zoho' };
  const token = env.ZOHO ? null : await accessToken(env);
  const orders = await walk(env, token, { path: '/salesorders', key: 'salesorders', cursor: 'so_page', perRun: 10, fresh: 2,
    save: (o) => env.DB.prepare(`INSERT INTO orders (id, numero, fecha, cliente_id, cliente, vendedor, total, estado, facturacion, pago, saldo) VALUES (?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET numero=excluded.numero, fecha=excluded.fecha, cliente=excluded.cliente, vendedor=excluded.vendedor, total=excluded.total, estado=excluded.estado, facturacion=excluded.facturacion, pago=excluded.pago, saldo=excluded.saldo`)
      .bind(String(o.salesorder_id), o.salesorder_number, o.date, String(o.customer_id), o.customer_name, (o.salesperson_name || '').trim(), Number(o.total), o.status, o.invoiced_status, o.paid_status, o.balance == null ? null : Number(o.balance)) });
  // The Muestras Worker's Zoho token may not be allowed to read invoices. Then the app counts invoiced sales orders
  // instead (worker.js) and says so in Ajustes.
  let invoices = 0, aviso = '';
  try { invoices = await walk(env, token, { path: '/invoices', key: 'invoices', cursor: 'inv_page', perRun: 10, fresh: 2,
    save: (x) => env.DB.prepare(`INSERT INTO invoices (id, fecha, cliente_id, cliente, vendedor, total, estado) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET fecha=excluded.fecha, cliente=excluded.cliente, vendedor=excluded.vendedor, total=excluded.total, estado=excluded.estado`)
      .bind(String(x.invoice_id), x.date, String(x.customer_id), x.customer_name, (x.salesperson_name || '').trim(), Number(x.total), x.status) });
  } catch (e) { aviso = 'Sin acceso a facturas en Zoho (' + String(e.message || e) + '): se usan las órdenes facturadas.'; }
  const pending = (await getMeta(env, 'so_page')) !== '0' || (!aviso && (await getMeta(env, 'inv_page')) !== '0');
  return { orders, invoices, pending, ...(aviso ? { aviso } : {}) };
}

// The lines of the sales orders not read yet, newest first, n per run (one Zoho call each through the ZOHO binding).
// Orders from 2025 on; a cancelled one is skipped. What each account buys comes from here (migration 0030).
export async function syncLineas(env, n = 25) {
  if (!env.ZOHO) return { skipped: 'Falta la conexión con Zoho' };
  const L = (await env.DB.prepare(`SELECT o.id FROM orders o LEFT JOIN lineas_leidas r ON r.orden = o.id WHERE r.orden IS NULL AND o.fecha >= '2025-01-01' AND COALESCE(o.estado, '') NOT IN ('void', 'draft') ORDER BY o.fecha DESC LIMIT ?`).bind(n).all()).results || [];
  let leidas = 0, errores = 0;
  for (const { id } of L) {
    try {
      const o = await env.ZOHO.order(id), suma = new Map();
      for (const l of o.lineas || []) { const v = String(l.vino || '').trim(); if (!v) continue; const x = suma.get(v) || { c: 0, p: l.precio }; x.c += Number(l.cantidad) || 0; suma.set(v, x); }
      await env.DB.batch([...[...suma].map(([v, x]) => env.DB.prepare('INSERT OR REPLACE INTO lineas (orden, vino, cantidad, precio) VALUES (?,?,?,?)').bind(id, v, x.c, x.p == null ? null : Number(x.p))),
        env.DB.prepare('INSERT OR REPLACE INTO lineas_leidas (orden, cuando) VALUES (?,?)').bind(id, new Date().toISOString())]);
      leidas++;
    } catch (e) { errores++; }
  }
  const faltan = (await env.DB.prepare(`SELECT COUNT(*) n FROM orders o LEFT JOIN lineas_leidas r ON r.orden = o.id WHERE r.orden IS NULL AND o.fecha >= '2025-01-01' AND COALESCE(o.estado, '') NOT IN ('void', 'draft')`).first()).n;
  return { leidas, errores, faltan };
}

// The client book from Zoho (migration 0031): every customer's email and phones, so an account without contact data in Spark
// shows what Zoho has. Read-only; a few pages a day.
export async function syncContactos(env) {
  if (!env.ZOHO) return { skipped: 'Falta la conexión con Zoho' };
  const ya = new Date().toISOString(); let n = 0;
  for (let pg = 1; pg <= 10; pg++) {
    const j = await env.ZOHO.list('contacts', { page: pg, filter_by: 'Status.Active' });
    const C = (j.contacts || []).filter((c) => c.contact_type === 'customer');
    if (C.length) await env.DB.batch(C.map((c) => env.DB.prepare(`INSERT INTO zoho_contactos (id, nombre, empresa, persona, email, telefono, movil, actualizado) VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET nombre=excluded.nombre, empresa=excluded.empresa, persona=excluded.persona, email=excluded.email, telefono=excluded.telefono, movil=excluded.movil, actualizado=excluded.actualizado`)
      .bind(String(c.contact_id), c.contact_name || '', c.company_name || '', [c.first_name, c.last_name].filter(Boolean).join(' ').trim(), (c.email || '').trim(), (c.phone || '').trim(), (c.mobile || '').trim(), ya)));
    n += C.length;
    if (!(j.page_context && j.page_context.has_more_page)) break;
  }
  return { contactos: n };
}
