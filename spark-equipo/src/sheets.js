// Daily copy of the reps' CRM sheet ("CRM Ventas Dos Búhos"), read through the cellar Worker's service account (the sheet is shared with it).
// Goes away when the reps log straight into Spark.

const TABS = { 'José Luis': 'Actividad - José Luis', 'Carlos': 'Actividad - Carlos', 'Daniel': 'Actividad - Daniel' };
const COLS = ['fecha', 'zona', 'cuenta', 'tipo', 'distribuidor', 'actividad', 'medio', 'etapa', 'contacto', 'telefono', 'muestras', 'resultado', 'siguiente_paso', 'proximo', 'pedido'];
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = new TextEncoder();

async function googleToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claim = b64u(enc.encode(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600 })));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + claim)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }) });
  const j = await r.json();
  if (!j.access_token) throw new Error('Google no entregó token: ' + (j.error_description || j.error || r.status));
  return j.access_token;
}

// "Próximo contacto" is often typed as text ("3 dic", "24 Nov", "3/12", "3 de diciembre"). Turned into a date so Seguimiento and
// the weekly rule can read it. The year is the contact's, or the next one when the month is well before the contact's.
const MESES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12 };
export function proximoFecha(txt, fecha) {
  const t = String(txt || '').trim().toLowerCase();
  if (!t || /^\d{4}-\d{2}-\d{2}$/.test(t)) return String(txt || '').trim();
  let d, m, y;
  const a = t.match(/^(\d{1,2})\s*(?:de\s+)?([a-zá-ú]{3})[a-zá-ú]*\.?(?:\s*(?:de\s+)?(\d{4}))?$/), b = t.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?$/);
  if (a && MESES[a[2]]) [d, m, y] = [+a[1], MESES[a[2]], a[3] ? +a[3] : null];
  else if (b) { [d, m, y] = [+b[1], +b[2], b[3] ? +(b[3].length === 2 ? '20' + b[3] : b[3]) : null]; if (m > 12 && d <= 12) [d, m] = [m, d]; }   // day/month, unless the second number can't be a month (12/16/2026)
  else return String(txt).trim();
  if (m < 1 || m > 12 || d < 1 || d > 31) return String(txt).trim();
  if (!y) { const fy = +fecha.slice(0, 4), fm = +fecha.slice(5, 7); y = m < fm - 6 ? fy + 1 : fy; }
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return new Date(iso + 'T12:00:00Z').toISOString().slice(0, 10) === iso ? iso : String(txt).trim();
}

// Some rows come with the date shown as text ("Monday 9 November", "lunes 9 de noviembre") when the cell's format changed.
// Read as a date in the sheet's year: the current year, or the previous one when the month is well ahead of today.
const MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
export function fechaFila(txt, hoy = new Date().toISOString().slice(0, 10)) {
  const t = String(txt || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const a = t.toLowerCase().match(/^(?:[a-zá-ú]+,?\s+)?(\d{1,2})\s+(?:de\s+)?([a-zá-ú]+)(?:,?\s+(?:de\s+)?(\d{4}))?$/);
  if (!a || !MONTHS[a[2]]) {   // short forms the reps type: "4 dic", "7/12", "15/12/26"
    if (!/^\d{1,2}(\s*(de\s+)?[a-zá-ú]{3}|[/-]\d{1,2})/.test(t.toLowerCase())) return '';
    const iso = proximoFecha(t, hoy); return /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso <= sumaD(hoy, 7) ? iso : '';
  }
  const m = MONTHS[a[2]], d = +a[1], hy = +hoy.slice(0, 4), hm = +hoy.slice(5, 7);
  const y = a[3] ? +a[3] : m > hm + 1 ? hy - 1 : hy;
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return new Date(iso + 'T12:00:00Z').toISOString().slice(0, 10) === iso ? iso : '';
}

const sumaD = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
// Sheets set to US dates turn "7/12" (7 December) into 12 July. Rows are appended in order, so a date that falls well before
// the row above it, and that makes sense with day and month swapped, is read swapped.
export function corrigeVolteadas(fechas, hoy) {
  let prev = '';
  return fechas.map((f) => { let x = f;
    if (x && prev && x < sumaD(prev, -20)) { const [y, m, d] = x.split('-'); const sw = `${y}-${d}-${m}`;
      if (+d <= 12 && new Date(sw + 'T12:00:00Z').toISOString().slice(0, 10) === sw && sw >= sumaD(prev, -3) && sw <= sumaD(hoy || sw, 1)) x = sw; }
    if (x) prev = x > prev ? x : prev; return x; });
}
export function rowsFromValues(persona, values, hoy) {
  const filas = (values || []).slice(1), F = corrigeVolteadas(filas.map((r) => (r ? fechaFila(r[0], hoy) : '')), hoy);
  return filas.map((r, i) => (r ? { r: [F[i], ...r.slice(1)], fila: i + 2 } : null)).filter((x) => x && x.r[0])
    .map(({ r, fila }) => { const o = { persona, ...Object.fromEntries(COLS.map((k, i) => [k, String(r[i] ?? '').trim()])), fila }; o.proximo = proximoFecha(fechaFila(o.proximo, hoy) || o.proximo, o.fecha); return o; });
}

// Email the CRM sheet has to be shared with (viewer is enough).
export async function sheetEmail(env) {
  if (env.SHEETS) return env.SHEETS.email();
  try { return JSON.parse(env.GOOGLE_SA_KEY).client_email; } catch { return ''; }
}

// The "Distribuidores" tab: distributor scouting, one row per distributor. Columns A–Q in this order.
const DIST_COLS = ['nombre', 'plaza', 'zona', 'tipo', 'estado', 'contacto', 'telefono', 'email', 'status', 'avance', 'siguiente', 'ultimo', 'proximo', 'motivo', 'linea', 'responsable', 'notas'];
// Dates typed as 2026-11-17 or 17/11/2026 both end up as 2026-11-17; anything else is dropped.
const fecha = (v) => { v = String(v || '').trim(); const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
export function distFromValues(values) {
  return (values || []).slice(1).filter((r) => r && String(r[0] || '').trim())
    .map((r) => { const o = Object.fromEntries(DIST_COLS.map((k, i) => [k, String(r[i] ?? '').trim()])); o.ultimo = fecha(o.ultimo); o.proximo = fecha(o.proximo); return o; });
}

// With the SHEETS binding the cellar Worker reads the sheet with its own service account; GOOGLE_SA_KEY is only a fallback.
async function tabValues(env, ranges = Object.values(TABS).map((tab) => `'${tab}'!A1:O5000`)) {
  if (env.SHEETS) return env.SHEETS.values(env.CRM_SHEET_ID, ranges);
  const token = await googleToken(JSON.parse(env.GOOGLE_SA_KEY));
  const u = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${env.CRM_SHEET_ID}/values:batchGet`);
  for (const r of ranges) u.searchParams.append('ranges', r);
  const r = await fetch(u, { headers: { Authorization: 'Bearer ' + token } });
  const j = await r.json();
  if (!j.valueRanges) throw new Error('Google Sheets: ' + (j.error?.message || r.status));
  return j.valueRanges.map((v) => v.values || []);
}

const llave = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
// primera: the first read of the day (6 am). A row it finds was typed after the last read of the evening, so it is dated the day before.
// Two-way: contacts logged in the app that are not in the sheet yet are appended to the rep's tab (oldest first).
// Returns how many went in; a failure leaves them pending for the next try and is reported, never thrown.
// "'Actividad - Carlos'!A1051:O1052" → 1051
export const filaDe = (rango) => { const m = /![A-Z]+(\d+)/.exec(String(rango || '')); return m ? +m[1] : null; };
export const TAB_DE = TABS, COLUMNAS = COLS;
export async function subeApp(env) {
  if (!env.SHEETS_W) return { pendientes: 0, error: 'Falta la conexión SHEETS_W' };
  const P = (await env.DB.prepare("SELECT rowid AS rid, * FROM activity WHERE origen = 'app' AND en_hoja = 0 ORDER BY fecha, rowid LIMIT 200").all()).results;
  let subidos = 0, error = '';
  for (const [persona, tab] of Object.entries(TABS)) {
    const L = P.filter((x) => x.persona === persona);
    if (!L.length) continue;
    try { const r = await env.SHEETS_W.append(env.CRM_SHEET_ID, tab, L.map((x) => COLS.map((k) => x[k] ?? '')));
      const f0 = filaDe(r && r.rango);      // the appended rows are consecutive from the first one the sheet reports
      await env.DB.batch(L.map((x, i) => env.DB.prepare('UPDATE activity SET en_hoja = 1, fila = ? WHERE rowid = ?').bind(f0 ? f0 + i : null, x.rid))); subidos += L.length; }
    catch (e) { error = String(e.message || e); }
  }
  return { subidos, pendientes: P.length - subidos, error };
}
export async function syncSheet(env, { primera = false } = {}) {
  if (!env.SHEETS && !env.GOOGLE_SA_KEY) return { skipped: 'Falta la conexión con Google Sheets' };
  const sube = await subeApp(env);
  const vals = await tabValues(env);
  const rows = Object.keys(TABS).flatMap((p, i) => rowsFromValues(p, vals[i]));
  if (!rows.length) throw new Error('La hoja no devolvió renglones; no se reemplazó nada');
  // The sheet is the source of truth for now: replace the copy in one batch.
  // The sheet has no timestamp, so the first sync that sees a row dates it: that is the "logged on" date for the 48-hour rule.
  // The very first run (nothing seen yet) is different: every row already in the sheet is a backlog nobody logged today, so
  // those rows get no date at all. Dating them would make three weeks of silence read as "logged today".
  // A row is known by person, day and account. The note is left out of the key on purpose: correcting a typo in it must not
  // make the contact look logged again today. Keys from before this change carried the note; a row still found under its
  // old key keeps the date it had.
  const V = new Map((await env.DB.prepare('SELECT clave, visto FROM vistos').all()).results.map((r) => [r.clave, r.visto]));
  const dia = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: env.TZ || 'America/Mexico_City' }).format(d);
  const hoy = V.size ? dia(primera ? new Date(Date.now() - 864e5) : new Date()) : '';
  const clave = (x) => [x.persona, x.fecha, llave(x.cuenta)].join('|'), vieja = (x) => [x.persona, x.fecha, x.cuenta, (x.resultado || '').slice(0, 80)].join('|');
  const visto = env.DB.prepare('INSERT OR IGNORE INTO vistos (clave, visto) VALUES (?, ?)'), nuevos = [];
  for (const x of rows) { const k = clave(x); let v = V.get(k);
    if (v === undefined) { const o = V.get(vieja(x)); v = o !== undefined ? o : hoy; V.set(k, v); nuevos.push(visto.bind(k, v)); }
    x.registrado = v; }
  // Filled into a staging table in batches, then swapped in with one batch (a single transaction), so a read during the
  // sync sees the whole old copy or the whole new one, never part of it (migration 0027).
  const C = ['persona', ...COLS, 'registrado', 'fila'].join(', ');
  const ins = env.DB.prepare(`INSERT INTO activity_nuevo (${C}) VALUES (${Array(COLS.length + 3).fill('?').join(',')})`);
  const stmts = [env.DB.prepare('DELETE FROM activity_nuevo'), ...nuevos, ...rows.map((x) => ins.bind(x.persona, ...COLS.map((k) => x[k]), x.registrado, x.fila ?? null))];
  for (let i = 0; i < stmts.length; i += 90) await env.DB.batch(stmts.slice(i, i + 90));
  await env.DB.batch([env.DB.prepare("DELETE FROM activity WHERE origen = 'hoja' OR (origen = 'app' AND en_hoja = 1)"),
    env.DB.prepare(`INSERT INTO activity (${C}) SELECT ${C} FROM activity_nuevo`), env.DB.prepare('DELETE FROM activity_nuevo')]);
  // Distributor scouting tab. A missing or empty tab leaves the last copy in place.
  let distribuidores = 0;
  try {
    const d = distFromValues((await tabValues(env, ["'Distribuidores'!A1:Q1000"]))[0]);
    if (d.length) {
      const CD = DIST_COLS.join(', '), insD = env.DB.prepare(`INSERT INTO distribuidores_nuevo (${CD}) VALUES (${Array(DIST_COLS.length).fill('?').join(',')})`);
      const sd = [env.DB.prepare('DELETE FROM distribuidores_nuevo'), ...d.map((x) => insD.bind(...DIST_COLS.map((k) => x[k])))];
      for (let i = 0; i < sd.length; i += 90) await env.DB.batch(sd.slice(i, i + 90));
      await env.DB.batch([env.DB.prepare('DELETE FROM distribuidores'), env.DB.prepare(`INSERT INTO distribuidores (${CD}) SELECT ${CD} FROM distribuidores_nuevo`), env.DB.prepare('DELETE FROM distribuidores_nuevo')]);
      distribuidores = d.length;
    }
  } catch (e) { return { rows: rows.length, a_la_hoja: sube, distribuidores_error: String(e.message || e) }; }
  return { rows: rows.length, a_la_hoja: sube, distribuidores };
}
