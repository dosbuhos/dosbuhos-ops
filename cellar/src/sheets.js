// Google Sheets for the cellar calendar, through a Google Cloud service account (secret GOOGLE_SA_JSON).
// Share the Excellovint sheet with the service account's email as Editor. Only SHEET_ID is reachable.

let tok = null; // { access, exp }
// Base URL of the Sheets API. Local tests point SHEETS_API at a mock server and set SHEETS_MOCK=1 (no Google sign-in).
export const sheetsBase = (env) => env.SHEETS_API || 'https://sheets.googleapis.com/v4/spreadsheets/';
const b64u = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uBuf = (buf) => b64u(String.fromCharCode(...new Uint8Array(buf)));

export async function accessToken(env) {
  if (env.SHEETS_MOCK === '1') return 'mock';
  if (tok && tok.exp > Date.now() + 60000) return tok.access;
  const sa = JSON.parse(env.GOOGLE_SA_JSON);
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + claim));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + claim + '.' + b64uBuf(sig) }) });
  const j = await r.json();
  if (!r.ok) throw new Error('Google sign-in for the service account failed: ' + (j.error_description || j.error || r.status));
  tok = { access: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return tok.access;
}

// Same tool names and arguments as the Google Sheets connector the artifact used.
export async function sheetsTool(env, tool, a) {
  if (!env.GOOGLE_SA_JSON && env.SHEETS_MOCK !== '1') return { status: 503, body: { code: 'tool_error', message: 'Google Sheets is not set up on the server yet (GOOGLE_SA_JSON).' } };
  const id = a.spreadsheetId;
  if (id !== env.SHEET_ID) return { status: 403, body: { code: 'tool_error', message: 'Only the Excellovint sheet is allowed.' } };
  const base = sheetsBase(env) + encodeURIComponent(id);
  let url, init = {};
  if (tool === 'get_values') url = base + '/values/' + encodeURIComponent(a.range);
  else if (tool === 'update_values') {
    url = base + '/values/' + encodeURIComponent(a.range) + '?valueInputOption=' + (a.valueInputOption || 'USER_ENTERED');
    init = { method: 'PUT', body: JSON.stringify({ range: a.range, majorDimension: 'ROWS', values: a.values }) };
  } else if (tool === 'append_values') {
    url = base + '/values/' + encodeURIComponent(a.range) + ':append?valueInputOption=' + (a.valueInputOption || 'USER_ENTERED') + '&insertDataOption=INSERT_ROWS';
    init = { method: 'POST', body: JSON.stringify({ values: a.values }) };
  } else if (tool === 'get_spreadsheet') {
    const q = new URLSearchParams();
    if (a.includeGridData) q.set('includeGridData', 'true');
    for (const r of a.ranges || []) q.append('ranges', r);
    if (a.fields && a.fields.length) q.set('fields', a.fields.join(','));
    url = base + '?' + q;
  } else if (tool === 'update_spreadsheet') {
    url = base + ':batchUpdate';
    init = { method: 'POST', body: JSON.stringify({ requests: a.requests }) };
  } else return { status: 400, body: { code: 'tool_error', message: 'Unknown tool ' + tool } };

  const r = await fetch(url, Object.assign(init, { headers: { authorization: 'Bearer ' + await accessToken(env), 'content-type': 'application/json' } }));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { status: r.status === 429 ? 429 : 502, body: { code: 'tool_error', message: (j.error && j.error.message) || 'Google Sheets error ' + r.status, result: j } };
  return { status: 200, body: { payload: j } };
}

// Read-only values for other Dos Búhos Workers (Spark Equipo reads the reps' CRM sheet), so the service-account key lives in
// this Worker only. Reached through the SheetsRead entrypoint in index.js: service bindings only, never a public URL.
// Only the sheets listed in SHEETS_READ_IDS can be read this way, and each must be shared with the service account's email.
export function saEmail(env) { try { return JSON.parse(env.GOOGLE_SA_JSON).client_email || ''; } catch { return ''; } }
// render: optional valueRenderOption ('UNFORMATTED_VALUE' gives numbers as numbers, not "$1,234.00").
export async function readValues(env, sheetId, ranges, render) {
  const ok = String(env.SHEETS_READ_IDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!ok.includes(sheetId)) throw new Error('Hoja no permitida: ' + sheetId);
  const u = new URL(sheetsBase(env) + sheetId + '/values:batchGet');
  for (const r of ranges || []) u.searchParams.append('ranges', r);
  if (render === 'UNFORMATTED_VALUE' || render === 'FORMULA') u.searchParams.set('valueRenderOption', render);
  const r = await fetch(u, { headers: { Authorization: 'Bearer ' + await accessToken(env) } });
  const j = await r.json();
  if (!r.ok) throw new Error('Google Sheets: ' + (j.error?.message || r.status));
  return (j.valueRanges || []).map((v) => v.values || []);
}

// Append-only writes for Spark Equipo: a contact logged in the app is added as a new row at the end of that rep's tab of the
// CRM sheet, so the sheet stays the full record. Only sheets in SHEETS_WRITE_IDS and tabs named "Actividad - <persona>".
// Values are written RAW (dates as yyyy-mm-dd text) so the sheet's US locale cannot flip day and month.
export async function appendRows(env, sheetId, tab, rows) {
  const ok = String(env.SHEETS_WRITE_IDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!ok.includes(sheetId)) throw new Error('Hoja no permitida: ' + sheetId);
  if (!/^Actividad - [^'!]+$/.test(tab || '')) throw new Error('Pestaña no permitida: ' + tab);
  if (!Array.isArray(rows) || !rows.length || rows.length > 200) throw new Error('Renglones inválidos');
  const range = `'${tab}'!A:O`;
  const r = await fetch(sheetsBase(env) + sheetId + '/values/' + encodeURIComponent(range) + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',
    { method: 'POST', headers: { authorization: 'Bearer ' + await accessToken(env), 'content-type': 'application/json' }, body: JSON.stringify({ values: rows.map((x) => x.map((v) => String(v ?? ''))) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Google Sheets: ' + (j.error?.message || r.status));
  return { filas: rows.length, rango: j.updates?.updatedRange || '' };
}

// Rewrites one row of a rep's activity tab (Spark: a contact corrected after it was logged). The row is read first and must
// still hold the same date and account the caller expects, so a row moved by hand in the sheet is never overwritten.
export async function updateRow(env, sheetId, tab, fila, values, antes) {
  const ok = String(env.SHEETS_WRITE_IDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!ok.includes(sheetId)) throw new Error('Hoja no permitida: ' + sheetId);
  if (!/^Actividad - [^'!]+$/.test(tab || '')) throw new Error('Pestaña no permitida: ' + tab);
  if (!Number.isInteger(fila) || fila < 2 || fila > 20000) throw new Error('Renglón inválido');
  if (!Array.isArray(values) || !values.length || values.length > 15) throw new Error('Valores inválidos');
  const range = `'${tab}'!A${fila}:O${fila}`, auth = { authorization: 'Bearer ' + await accessToken(env) };
  const g = await fetch(sheetsBase(env) + sheetId + '/values/' + encodeURIComponent(range) + '?valueRenderOption=FORMATTED_VALUE', { headers: auth });
  const cur = ((await g.json().catch(() => ({}))).values || [[]])[0] || [];
  const mismo = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
  if (!antes || !mismo(cur[2], antes.cuenta)) throw new Error('El renglón de la hoja cambió; no se tocó');
  const r = await fetch(sheetsBase(env) + sheetId + '/values/' + encodeURIComponent(range) + '?valueInputOption=RAW',      // as append does: a phone like +52… must not become a formula
    { method: 'PUT', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ values: [values.map((v) => String(v ?? ''))] }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Google Sheets: ' + (j.error?.message || r.status));
  return { fila, rango: j.updatedRange || range };
}
