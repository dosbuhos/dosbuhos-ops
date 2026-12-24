// Velada (cotizador de eventos) — static app behind the Hub's Google sign-in (src/sesion.js),
// plus POST /pdf: renders the client proposal as a real PDF with Browser Rendering (binding BROWSER).
// The event page (/evento, /ajustes, /api/events, /api/settings, /pdf/doc) is only reachable through the Hub as app `velada`
// (apps.dosbuhos.com/velada/, Google sign-in, granted per person in Admin → People): v1 is Eric and Melanie.
// Optional secret ANTHROPIC_API_KEY: Claude writes the proposal's opening note for the client; without it a template note is used.
import BASE from '../data/base.json';
import puppeteer from '@cloudflare/puppeteer';
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { firmar, leer, rolDe, rutaSana, cookieDe, galleta, ABIERTO, reglasLimpias } from './sesion.js';
import { vistaVenta, inglesVenta, nombreDe, esSuya, datosParaVenta, operacion, completar, lozaVenta } from './venta.js';
import '../public/reglas.js';   // the same file the pages load; here it leaves its functions in globalThis.VELADA
import '../public/precios.js';
const REGLAS = globalThis.VELADA, PRECIOS = globalThis.VELADA_PRECIOS;
import { proposalHTML, introText, temporada, deDia } from './proposal.js';
import { docHTML } from './docs.js';
import { ordenSinMontos } from './orden.js';
import { withContract, contractOnly } from './contrato.js';
import CONTRATO from './contrato-eventos.pdf';   // Melanie's event contract, bundled as data (wrangler rules), not served publicly

const enc = new TextEncoder();
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', ...extra } });

// Opening note for the cover. With ANTHROPIC_API_KEY set, Claude writes 2–3 plain sentences from the quote; otherwise the template.
// Reads a secret that may be a plain Worker secret (string) or a Secrets Store binding (object with get()).
async function secret(v) { try { return typeof v === 'string' ? v : (v && typeof v.get === 'function' ? (await v.get()) || '' : ''); } catch (e) { return ''; } }

const DIAG = { binding: '', key: '', api: '' };   // last run, for ?html=1 debugging (never the key itself)
async function aiNote(d, env) {
  const v = env.ANTHROPIC_API_KEY;
  DIAG.binding = v === undefined ? 'missing' : typeof v === 'string' ? 'string' : (v && typeof v.get === 'function' ? 'secrets-store' : typeof v);
  let apiKey = '';
  try { apiKey = await secret(v); DIAG.key = apiKey ? `ok(${apiKey.length})` : 'empty'; } catch (e) { DIAG.key = 'error: ' + (e && e.message); }
  if (!apiKey) return '';
  const facts = {
    cliente: d.cliente, evento: d.evento, fecha: d.fecha, hora: d.hora, invitados: d.pax,
    espacio: d.space?.est ? 'la hacienda completa en exclusiva' : d.space?.name, horas: d.space?.hrs,
    incluye: (d.fb?.lines || []).filter(l => l[2] !== 'sub' && l[2] !== 'red').map(l => l[0]),
    velada: (d.it || []).map(r => r[1] + ': ' + r[2]),
    temporada: temporada(d), momento: deDia(d) ? 'comida, de día' : 'cena, de noche',
    espacioIncluido: /Espacio incluido/.test(JSON.stringify(d.sp?.lines || [])),
  };
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ctrl.signal,
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 500, thinking: { type: 'disabled' },
        system: 'Escribes la nota de apertura de una propuesta de evento de Bodega Dos Búhos, viñedo orgánico certificado y restaurante en San Miguel de Allende. Voz: cálida, concreta, de la casa; como quien recibe a un amigo. Sin superlativos, sin adjetivos de relleno, sin frases de marketing, sin emojis, sin signos de exclamación. Español de México, trato de usted. Entre dos y tres frases, máximo 80 palabras, un solo párrafo, sin encabezado ni despedida. Tu trabajo es ayudar a cerrar: di por qué vale la pena venir, no repitas precios. Usa la temporada del viñedo si viene en los datos, el momento del día y uno o dos elementos concretos de la cotización (el espacio en exclusiva, el menú, la barra o el recorrido). Si el espacio va incluido, menciónalo como parte de la experiencia. Si hay nombre, dirígete al cliente por su nombre. Es la primera página de un documento impreso, no un correo: escribe como carta. Nunca abras con frases de correo o de presentación ("le escribimos", "nos dirigimos a usted", "nos da gusto saludarle", "le compartimos", "en seguimiento a", "por medio de la presente", "desde Bodega Dos Búhos"). Entra directo a su evento: la tarde, el lugar, lo que van a vivir.',
        messages: [{ role: 'user', content: 'Datos de la cotización (JSON):\n' + JSON.stringify(facts) }],
      }),
    });
    DIAG.api = String(r.status);
    if (!r.ok) { DIAG.api += ' ' + (await r.text()).slice(0, 200); return ''; }
    const j = await r.json();
    DIAG.shape = JSON.stringify({ type: j.type, stop: j.stop_reason, model: j.model, blocks: (j.content || []).map(c => c.type), err: j.error }).slice(0, 300);
    let txt = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join(' ').replace(/\s+/g, ' ').trim();
    txt = txt.replace(/^["“«]|["”»]$/g, '').trim();
    // 21 dic 2026 (Eric): a proposal is a printed letter, not an email. Drop an email-style opening sentence if the model writes one.
    txt = txt.replace(/^[^.]*\b(le[s]? escribimos|nos dirigimos|le[s]? compartimos|nos da gusto saludar|por medio de la presente|en seguimiento a)\b[^.]*\.\s*/i, '').trim();
    if (txt.length > 620) { const cut = txt.slice(0, 620).lastIndexOf('. '); txt = cut > 200 ? txt.slice(0, cut + 1) : txt; }   // keep it to a cover-sized paragraph
    DIAG.api += ` len=${txt.length}`;
    return txt.length > 20 ? txt : '';
  } catch (e) { DIAG.api = 'error: ' + (e && e.message); return ''; } finally { clearTimeout(t); }
}

// A PDF's file name travels in the URL (POST /pdf/<name>.pdf): Chrome's PDF viewer saves under the URL's last segment,
// so without it the file is saved as "doc" or "pdf" with no extension.
const pdfName = (url, base, fallback) => { const t = decodeURIComponent(url.pathname.slice(base.length).replace(/^\//, '')).replace(/\.pdf$/i, ''); const n = t ? safeLong(t) : ''; return (n || fallback) + '.pdf'; };
const safeLong = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\- ,]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 140);
const safeName = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- ]+/g, '').trim().slice(0, 60);

const ESTADOS = new Set(['borrador', 'enviada', 'confirmada', 'cancelada']);
const newId = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(10)); return Array.from(b, x => a[x % a.length]).join(''); };
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
// Who is saving: the Hub sign-in name when proxied through the Hub; otherwise the quote's "Prepara" field (the quoter on
// velada.dosbuhos.com signs in through the Hub too since 24 dic 2026).
const quien = (who, b) => str(who ? (who.name || String(who.email || '').split('@')[0]) : (b && (b.yo || b.por)), 80);   // b.yo: who is on this device (19 dic 2026)
// vende: the salesperson's version (src/venta.js): only the quotes prepared under their name, no deleting, no costs sent.
async function quotesApi(request, env, url, who, vende) {
  if (vende) { const m0 = url.pathname.match(/^\/api\/quotes\/([a-z0-9]+)/);
    if (request.method === 'DELETE') return json({ error: 'Método' }, 405);
    if (m0 && !esSuya(await env.DB.prepare('SELECT por FROM quotes WHERE id = ?').bind(m0[1]).first(), who)) return json({ error: 'No existe' }, 404); }
  // Presence (19 dic 2026): POST /api/quotes/:id/aqui {dev, yo} every 30 s from the open screen; answers who else has it open.
  const pa = url.pathname.match(/^\/api\/quotes\/([a-z0-9]+)\/aqui$/);
  if (pa && request.method === 'POST') {
    let b = {}; try { b = await request.json(); } catch {}
    const dev = str(b.dev, 40), yo = str(who ? (who.name || String(who.email || '').split('@')[0]) : b.yo, 60) || 'Alguien';
    const row = await env.DB.prepare("SELECT editor, editor_at, rev, updated_by, updated_at, (julianday('now') - julianday(nullif(editor_at, ''))) * 86400 AS hace FROM quotes WHERE id = ?").bind(pa[1]).first();
    if (!row) return json({ error: 'No existe' }, 404);
    const [odev, oyo] = String(row.editor || '').split('|'), otro = odev && odev !== dev && row.hace != null && row.hace < 75 ? { yo: oyo || 'Alguien', hace: Math.round(row.hace) } : null;
    if (!otro || b.tomar) await env.DB.prepare("UPDATE quotes SET editor = ?, editor_at = datetime('now') WHERE id = ?").bind(`${dev}|${yo}`, pa[1]).run();
    return json({ otro, rev: row.rev, updated_by: row.updated_by, updated_at: row.updated_at });
  }
  const m = url.pathname.match(/^\/api\/quotes(?:\/([a-z0-9]+))?\/?$/);
  if (!m) return json({ error: 'Ruta' }, 404);
  const id = m[1] || '';
  const COLS = 'id, created_at, updated_at, por, cliente, evento, fecha, fecha_iso, pax, total, estado, rev';
  if (request.method === 'GET' && !id) {
    // Last edit = the later of the quote and its event sheet, with whoever made it.
    const q = str(url.searchParams.get('q') || '', 80).toLowerCase();
    const SEL = `SELECT q.id, q.created_at, q.por, q.cliente, q.evento, q.fecha, q.fecha_iso, q.pax, q.total, q.estado, q.created_by,
      max(q.updated_at, coalesce(e.updated_at, '')) AS updated_at,
      CASE WHEN coalesce(e.updated_at, '') > q.updated_at THEN e.updated_by ELSE q.updated_by END AS updated_by,
      json_extract(q.data, '$.sp_space') AS espacio FROM quotes q LEFT JOIN events e ON e.quote_id = q.id`;
    const rows = q
      ? await env.DB.prepare(`${SEL} WHERE lower(q.cliente || ' ' || q.evento || ' ' || q.fecha || ' ' || q.por || ' ' || q.created_by) LIKE ? ORDER BY updated_at DESC LIMIT 200`).bind(`%${q}%`).all()
      : await env.DB.prepare(`${SEL} ORDER BY updated_at DESC LIMIT 200`).all();
    return json({ quotes: (rows.results || []).filter(x => !vende || esSuya(x, who)) });
  }
  if (request.method === 'GET') {
    const row = await env.DB.prepare(`SELECT ${COLS}, data FROM quotes WHERE id = ?`).bind(id).first();
    if (!row) return json({ error: 'No existe' }, 404);
    try { row.data = JSON.parse(row.data); } catch { row.data = {}; }
    if (vende) row.data = datosParaVenta(row.data);
    return json(row);
  }
  if (request.method === 'DELETE' && id) {
    await env.DB.batch([env.DB.prepare('DELETE FROM events WHERE quote_id = ?').bind(id), env.DB.prepare('DELETE FROM quotes WHERE id = ?').bind(id)]);   // the event sheet goes with it
    return json({ ok: true });
  }
  if ((request.method === 'POST' && !id) || (request.method === 'PUT' && id)) {
    let b; try { b = await request.json(); } catch { return json({ error: 'JSON' }, 400); }
    if (vende) {
      b.por = nombreDe(who); if (b.data && typeof b.data === 'object') { b.data.cv_por = b.por;
        const ant = id ? await env.DB.prepare('SELECT data FROM quotes WHERE id = ?').bind(id).first() : null; let a = {}; try { a = ant ? JSON.parse(ant.data) : {}; } catch {}
        b.data = completar(b.data, a, await lado(env)); }
    }
    const estado = ESTADOS.has(b.estado) ? b.estado : 'borrador';
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(String(b.fecha_iso || '')) ? String(b.fecha_iso) : '';
    const vals = [str(b.por, 80), str(b.cliente), str(b.evento), str(b.fecha, 120), iso, Math.max(0, Math.floor(Number(b.pax) || 0)), Math.max(0, Math.round(Number(b.total) || 0)), estado, JSON.stringify(b.data && typeof b.data === 'object' ? b.data : {})];
    if (request.method === 'POST') {
      const nid = newId();
      const by = quien(who, b);
      await env.DB.prepare('INSERT INTO quotes (id, por, cliente, evento, fecha, fecha_iso, pax, total, estado, data, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(nid, ...vals, by, by).run();
      return json({ id: nid, rev: 0 });
    }
    // A save based on an older revision is refused: someone else saved in between (19 dic 2026). Old clients (no rev) still save.
    const base = Number.isInteger(b.rev) ? b.rev : null;
    const r = await env.DB.prepare(`UPDATE quotes SET por = ?, cliente = ?, evento = ?, fecha = ?, fecha_iso = ?, pax = ?, total = ?, estado = ?, data = ?, updated_by = coalesce(nullif(?, ''), updated_by), created_by = CASE WHEN created_by = '' THEN ? ELSE created_by END, updated_at = datetime('now'), rev = rev + 1 WHERE id = ?${base === null ? '' : ' AND rev = ?'}`).bind(...vals, quien(who, b), quien(who, b), id, ...(base === null ? [] : [base])).run();
    if (!r.meta || !r.meta.changes) {
      const cur = await env.DB.prepare('SELECT rev, updated_by, updated_at FROM quotes WHERE id = ?').bind(id).first();
      if (!cur) return json({ error: 'No existe' }, 404);
      return json({ error: 'conflict', rev: cur.rev, updated_by: cur.updated_by, updated_at: cur.updated_at }, 409);
    }
    const nr = await env.DB.prepare('SELECT rev FROM quotes WHERE id = ?').bind(id).first();
    return json({ id, rev: nr ? nr.rev : null });
  }
  if (request.method === 'PATCH' && id) {   // only the estado
    let b; try { b = await request.json(); } catch { return json({ error: 'JSON' }, 400); }
    if (!ESTADOS.has(b.estado)) return json({ error: 'estado' }, 400);
    await env.DB.prepare("UPDATE quotes SET estado = ?, updated_by = coalesce(nullif(?, ''), updated_by), updated_at = datetime('now') WHERE id = ?").bind(b.estado, quien(who, b), id).run();
    return json({ id, estado: b.estado });
  }
  return json({ error: 'Método' }, 405);
}

// The cost side a salesperson's save and rent charge need: pay rules, Lalo's costs and the price list.
async function lado(env) {
  const { reglas } = await readReglas(env);
  return { CFG: REGLAS.config(reglas), lalo: await menusLalo(env), P: PRECIOS };
}
// Event sheet per quote (D1 `events`, one JSON document) and the editable pay rules (D1 `settings`, key 'reglas').
async function eventsApi(request, env, url, who) {
  const id = (url.pathname.match(/^\/api\/events\/([a-z0-9]+)\/?$/) || [])[1];
  if (!id) return json({ error: 'Ruta' }, 404);
  if (request.method === 'GET') {
    const row = await env.DB.prepare('SELECT data, updated_by, updated_at FROM events WHERE quote_id = ?').bind(id).first();
    let data = {}; try { data = row ? JSON.parse(row.data) : {}; } catch { data = {}; }
    return json({ quote_id: id, data, updated_by: row?.updated_by || '', updated_at: row?.updated_at || '' });
  }
  if (request.method === 'PUT') {
    const txt = await request.text();
    if (txt.length > 300000) return json({ error: 'Demasiado grande' }, 413);
    let b; try { b = JSON.parse(txt); } catch { return json({ error: 'JSON' }, 400); }
    const data = b && typeof b.data === 'object' && b.data ? b.data : {};
    const q = await env.DB.prepare('SELECT id FROM quotes WHERE id = ?').bind(id).first();
    if (!q) return json({ error: 'No existe la cotización' }, 404);
    await env.DB.prepare("INSERT INTO events (quote_id, data, updated_by, updated_at) VALUES (?, ?, ?, datetime('now')) ON CONFLICT(quote_id) DO UPDATE SET data = excluded.data, updated_by = excluded.updated_by, updated_at = excluded.updated_at")
      .bind(id, JSON.stringify(data), quien(who, null)).run();   // name, like the quotes
    return json({ ok: true, updated_at: new Date().toISOString() });
  }
  return json({ error: 'Método' }, 405);
}
// Keys the quote page may read (client-facing): the tip %, the provider's rate and name, cash helpers.
const QUOTE_KEYS = ['mobiliarioMax', 'margenOperacion', 'minimo', 'minimoHoraExtra', 'propina', 'linoHora', 'linoNombre', 'stdMesero', 'stdBarra', 'maxMesero', 'maxBarra', 'maxJefe', 'jefeDesde', 'valet', 'banos', 'efectivoFactor', 'menus', 'sobremesaHoras', 'sobremesaCopa', 'minimoPax', 'paxNocheMin'];
// Keys the quote page needs to price our crew at real cost (the accountants validate them in the Supuestos sheet).
const COST_KEYS = ['puntos', 'bandas', 'dia', 'extra', 'topeExtra', 'extraDesde', 'montajeAntes', 'montajeDespues', 'garantiaHora', 'jornadaHoras', 'enManoExtra', 'enManoNomina', 'costoNomina', 'externoHora', 'costoExterno',
  'transporte', 'comida', 'isn', 'extraExentasDia', 'prestacionesEvento', 'equipo', 'meseros', 'equipoMax'];
async function readReglas(env) {
  const row = await env.DB.prepare("SELECT v, updated_by, updated_at FROM settings WHERE k = 'reglas'").first();
  let v = {}; try { v = row ? JSON.parse(row.v) : {}; } catch { v = {}; }
  return { reglas: v, updated_by: row?.updated_by || '', updated_at: row?.updated_at || '' };
}
async function settingsApi(request, env, url, who, admin, ctx) {
  if (!admin && request.method === 'GET' && url.searchParams.get('scope') === 'quote') {   // the salesperson: prices only
    const { CFG, lalo } = await lado(env), quote = {};
    for (const k of ['mobiliarioMax', 'minimo', 'minimoPax', 'minimoHoraExtra', 'propina', 'linoHora', 'linoNombre', 'stdMesero', 'stdBarra', 'maxMesero', 'maxBarra', 'maxJefe', 'jefeDesde', 'menus', 'sobremesaHoras', 'sobremesaCopa', 'paxNocheMin', 'turnoMinimo', 'montajeDespues', 'deposito']) if (CFG[k] !== undefined) quote[k] = CFG[k];
    quote.tarde = { ...CFG.tarde }; delete quote.tarde.equipo;
    if (lalo.menus && Object.keys(lalo.menus).length) quote.menus = Object.assign({}, quote.menus, lalo.menus);
    if (lalo.loza) quote.loza = lozaVenta(lalo.loza);
    if (lalo.cocina && lalo.cocina.length) quote.cocina = lalo.cocina;
    return json({ quote });
  }
  if (request.method === 'GET' && url.searchParams.get('scope') === 'quote') {
    const { reglas } = await readReglas(env), quote = {};
    for (const k of QUOTE_KEYS) if (reglas[k] !== undefined) quote[k] = reglas[k];
    // Cost side for the "personal de operación" charge: overtime rates and payroll loads (no names, no commission).
    const costo = {};
    for (const k of COST_KEYS) if (reglas[k] !== undefined) costo[k] = reglas[k];
    // Lalo's sheet is the source of the menu texts when it has them (Ajustes → Menús is the fallback).
    const lalo = await menusLalo(env, ctx);
    if (lalo && lalo.menus && Object.keys(lalo.menus).length) quote.menus = Object.assign({}, quote.menus || {}, lalo.menus);
    if (lalo && lalo.loza) quote.loza = lalo.loza;
    if (lalo && lalo.costos) quote.costos = lalo.costos;   // food cost per menu for the margin line (cost / price only)
    if (lalo && lalo.cocina && lalo.cocina.length) quote.cocina = lalo.cocina;   // Lalo's kitchen overrides (tab Cocina por evento)
    return json({ quote, costo });
  }
  if (!admin) return json({ error: 'Solo Eric y Melanie (Velada en el Hub).' }, 403);
  if (request.method === 'GET') return json(await readReglas(env));
  if (request.method === 'PUT') {
    let b; try { b = await request.json(); } catch { return json({ error: 'JSON' }, 400); }
    const v = b && typeof b.reglas === 'object' && b.reglas ? b.reglas : {};
    await env.DB.prepare("INSERT INTO settings (k, v, updated_by, updated_at) VALUES ('reglas', ?, ?, datetime('now')) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_by = excluded.updated_by, updated_at = excluded.updated_at")
      .bind(JSON.stringify(v), str(who?.email, 120)).run();
    return json({ ok: true });
  }
  return json({ error: 'Método' }, 405);
}
// "Velada · Supuestos para contabilidad" (Google Sheet the accountants validate), read through the cellar Worker's SheetsRead.
// Every tab may hold one or more tables whose header row has "Clave" and "Valor"; each row below it with a Clave is
// returned, up to the next blank row.
// Ajustes decides what to do with them (rows marked "Lee" fill the pay rules; "Compara" rows are only compared).
// Base de datos (19 dic 2026): every number the quoter uses lives in data/base.json in the repo, one key per tab of the
// old "Velada · Base maestra" sheet, rows as they were in the sheet. Edits are commits (who, what, rollback). Google Sheets
// are only copies people review. baseValues() answers the same "'Tab'!A1:Z9" ranges the sheet reader used to.
function baseValues(ranges) {
  return ranges.map(r => {
    const m = /^'?(.+?)'?!([A-Z]+)(\d+)/.exec(r); if (!m) return [];
    const t = BASE[m[1]]; if (!t) return [];
    return t.filas.slice(Math.max(0, Number(m[3]) - t.desde_fila)).map(row => row.slice());
  });
}
const BASE_URL = 'https://github.com/dosbuhos/dosbuhos-ops/blob/main/cotizador/data/base.json';
const SUP_TABS = ['Personal y nómina', 'Espacios y renta', 'Barra y vinos'];   // Base maestra tab names (19 dic 2026)
async function supuestosApi(env) {
  const tabs = baseValues(SUP_TABS.map(t => `'${t}'!A1:Z400`));
  const rows = parseTablas(tabs, SUP_TABS);
  // Pending from the review copies (19 dic 2026): what Antonio marked Cambiar, and every row of Lalo's copy that differs
  // from the Base maestra. Never applied automatically; Eric or Melanie copy what is right into the Base maestra.
  const pendientes = [];
  try {
    if (env.REVISION_NOMINA_ID && env.SHEETS) {
      const [vn] = await env.SHEETS.values(env.REVISION_NOMINA_ID, ["'Valores de nómina'!A1:Z400"], 'UNFORMATTED_VALUE');
      parseTablas([vn], ['Antonio']).filter(x => /cambiar/i.test(x.estado)).forEach(x => pendientes.push({ quien: 'Antonio', que: x.concepto, ahora: x.valor, nota: x.nota }));
    }
    if (env.REVISION_LALO_ID && env.SHEETS) {
      const R = ["'Platos'!A1:E400", "'Resumen'!A6:G40", "'Cocina por evento'!A5:J60"], RM = ["'Menús · platos y costo'!A1:E400", "'Menús · precios'!A6:G40", "'Cocina por evento'!A5:J60"];
      const lr = await env.SHEETS.values(env.REVISION_LALO_ID, R, 'UNFORMATTED_VALUE'), mr = baseValues(RM);
      const T = ['Platos', 'Precios de menús', 'Cocina por evento'], key = r => (r || []).map(x => String(x ?? '').trim()).join(' | ');
      lr.forEach((tab, i) => { const m = new Set((mr[i] || []).map(key)); (tab || []).forEach(r => { const k = key(r); if (k.replace(/[ |]/g, '') && !m.has(k)) pendientes.push({ quien: 'Lalo', que: T[i], ahora: k.replace(/( \| )+$/, ''), nota: '' }); }); });
    }
  } catch (e) { pendientes.push({ quien: 'Velada', que: 'No se pudieron leer las copias de revisión', ahora: String(e.message || e).slice(0, 160), nota: '' }); }
  const lalo = await menusLalo(env, null, true);
  return json({ id: 'base.json', url: BASE_URL, rows, pendientes: pendientes.slice(0, 80), leido: new Date().toISOString(), lalo });
}
// Every tab may hold tables whose header row has "Clave" and "Valor"; each row below it with a Clave is one value.
function parseTablas(tabs, names) {
  const rows = [];
  tabs.forEach((vals, ti) => {
    let H = null;
    for (const r of vals) {
      const cells = r.map(x => typeof x === 'string' ? x.trim() : x);
      if (!cells.some(x => x !== '' && x != null)) { H = null; continue; }   // a blank row ends the table
      if (cells.includes('Clave') && cells.includes('Valor')) { H = {}; cells.forEach((c, i) => { if (typeof c === 'string' && c) H[c] = i; }); continue; }
      if (!H) continue;
      const g = k => H[k] === undefined ? '' : (cells[H[k]] ?? '');
      const clave = String(g('Clave') || '').trim();
      if (!clave) continue;
      rows.push({ hoja: names[ti], concepto: String(g('Concepto') || g('Puesto') || g('Nombre') || clave), valor: g('Valor'), unidad: String(g('Unidad') || ''),
        estado: String(g('Estado') || ''), valido: String(g('Validó') || ''), nota: String(g('Nota de contabilidad') || ''), velada: String(g('Velada') || 'Compara'), clave });
    }
  });
  return rows;
}
// "Velada · Menús y costeo (Lalo)" (18 dic 2026). Tab Platos: Menú | Tiempo | Plato | Costo por persona | Nota, one row
// per dish (two options in a course = two rows with the same Tiempo; Tiempo "Nota" is the closing note). Tab Resumen: each
// menu's price, cost, cap and %. Built into the same "Tiempo: a | b" text the quote already parses, keyed like reglas.menus.
// Cached in D1 (settings 'menusLalo') for 10 minutes; a stale cache is served while a refresh runs in the background.
const LALO_KEYS = { 'menú esencial': 'esencial', 'menú selección': 'seleccion', 'menú reserva': 'reserva', 'parrillada de la huerta': 'huerta',
  'parrillada fuego y bodega': 'fuego', 'canapés de la casa': 'canapes', 'barra botanera de feria': 'botanera' };
async function leerLalo(env) {
  const [platos, resumen, lozaRows, cocRows] = baseValues(["'Menús · platos y costo'!A1:E400", "'Menús · precios'!A6:G40", "'Loza rentada'!A1:F60", "'Cocina por evento'!A5:J60"]);
  // Tab "Cocina por evento" (19 dic 2026): Lalo's kitchen and dishwasher counts by size and service. A row only changes the
  // quoter when its CAMBIAR box is ticked and it has a new number; hidden columns I:J carry the size limit and service key.
  const cocina = [];
  for (const r of cocRows || []) {
    if (!r || r[4] !== true) continue;
    const hasta = Number(r[8]) || 0, fmt = String(r[9] || ''), coc = r[5] === '' || r[5] == null ? null : Number(r[5]), lav = r[6] === '' || r[6] == null ? null : Number(r[6]);
    if (hasta && fmt && (coc != null || lav != null)) cocina.push({ hasta, fmt, coc, lav });
  }
  const by = {}, nota = {};
  let head = false;
  for (const r of platos || []) {
    const c = (r || []).map(x => typeof x === 'string' ? x.trim() : x);
    if (!head) { head = c[0] === 'Menú' && /tiempo/i.test(String(c[1] || '')); continue; }
    const k = LALO_KEYS[String(c[0] || '').toLowerCase()], t = String(c[1] || ''), d = String(c[2] || '');
    if (!k || !t || !d) continue;
    if (/^nota$/i.test(t)) { nota[k] = d; continue; }
    by[k] = by[k] || []; let cur = by[k].find(x => x[0] === t); if (!cur) by[k].push(cur = [t, []]); cur[1].push(d);
  }
  const menus = {};
  for (const k of Object.keys(by)) menus[k] = by[k].map(([t, ds]) => `${t}: ${ds.join(' | ')}`).join('\n') + (nota[k] ? `\nNota: ${nota[k]}` : '');
  // Cost per person from the dishes (the sheet's formulas, now in code): menus in courses take the dearest option of each
  // course; grills, bites and bars add everything on the table. A cost typed in the row itself (column C) wins.
  const FACTOR = 3.33, platosDe = k => (platos || []).filter(r => LALO_KEYS[String((r && r[0]) || '').trim().toLowerCase()] === k && Number(r[3]) > 0);
  const costoDe = (menu, como) => { const k = LALO_KEYS[String(menu).replace(/\s*·.*$/, '').trim().toLowerCase()]; if (!k) return 0; const P = platosDe(k);
    if (/más cara/i.test(como || '')) { const by = {}; P.forEach(r => { const t = String(r[1]); by[t] = Math.max(by[t] || 0, Number(r[3]) || 0); }); return Object.values(by).reduce((a, b) => a + b, 0); }
    return P.reduce((a, r) => a + (Number(r[3]) || 0), 0); };
  const costos = (resumen || []).slice(1).filter(r => r && r[0]).map(r => { const precio = Number(r[1]) || 0, manual = Number(r[2]) || 0;
    return { menu: String(r[0]), precio, costo: manual || costoDe(r[0], r[6]), tope: precio ? Math.round(precio / FACTOR * 100) / 100 : 0 }; });
  // Tab "Loza rentada": above `desde` guests everything is rented; cost per guest by kind of menu (before margin).
  const loza = {};
  for (const r of lozaRows || []) {
    const a = String((r && r[0]) || '').trim();
    if (/^se renta todo/i.test(a)) loza.desde = Number(r[1]) || 50;
    else if (/^flete/i.test(a)) loza.flete = Number(r[1]) || 0;
    else if (/^margen/i.test(a)) loza.margen = Number(r[1]) || 0;
    else if (/^costo por invitado/i.test(a)) Object.assign(loza, { tiempos: Number(r[2]) || 0, parrillada: Number(r[3]) || 0, bocados: Number(r[4]) || 0, barra: Number(r[5]) || 0 });
  }
  return { menus, costos, cocina, loza: loza.tiempos != null ? loza : null, at: Date.now(), url: BASE_URL };
}
// ---- Revisar antes de enviar (19 dic 2026) ----
// Prices that feed the quoter come from Ajustes (accountants' sheet) and Lalo's sheet. Their current values are compared with
// the last approved snapshot (settings key 'precios_base'); anything that moved more than 10 % is flagged so a bad edit in a
// Google Sheet can't slip into a quote unseen. The first check ever saves the snapshot as the base.
function flatNums(o, pre, out) {
  out = out || {};
  for (const [k, v] of Object.entries(o || {})) {
    const key = pre ? pre + '.' + k : k;
    if (typeof v === 'number' && isFinite(v)) out[key] = v;
    else if (v && typeof v === 'object' && !Array.isArray(v)) flatNums(v, key, out);
  }
  return out;
}
async function preciosActuales(env, ctx) {
  const { reglas } = await readReglas(env), lalo = await menusLalo(env, ctx), out = flatNums(reglas, 'reglas');
  for (const c of (lalo && lalo.costos) || []) { out[`costo · ${c.menu}`] = c.costo; if (c.precio) out[`precio · ${c.menu}`] = c.precio; }
  Object.assign(out, flatNums((lalo && lalo.loza) || {}, 'loza'));
  delete out['loza.at'];
  return { vals: out, costos: (lalo && lalo.costos) || [], laloError: lalo && lalo.error ? String(lalo.error) : '' };
}
async function aiAudit(env, facts) {
  let apiKey = ''; try { apiKey = await secret(env.ANTHROPIC_API_KEY); } catch (e) {}
  if (!apiKey) return { ok: false, puntos: [], nota: 'Sin llave de IA' };
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctrl.signal,
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 500, thinking: { type: 'disabled' },
        system: 'Eres el gerente de eventos de Bodega Dos Búhos (viñedo y restaurante en San Miguel de Allende). Recibes la cotización completa por dentro, no la vista del cliente, y tu único trabajo es detectar si algo se rompió a último momento. Así cotizamos: (1) Alimentos y bebidas llevan IVA 16 %; la propina es 15 % de alimentos y bebidas antes de IVA, en efectivo, no se factura (con factura completa va servicio 15 % y cargo administrativo 4 % en su lugar). (2) El espacio: la renta del espacio, las horas adicionales, la hacienda completa y los espacios adicionales forman la base del descuento; el personal de operación y el estacionamiento y sanitarios atendidos nunca llevan descuento porque los pagamos nosotros. Al cliente se le muestra renta + personal + estacionamiento en una sola línea, así que el porcentaje de descuento NO se calcula sobre esa línea sino sobre baseDelDescuento. Luego IVA 16 %. (3) Otros servicios que contratamos nosotros llevan IVA y una coordinación de 10 a 20 % (mínimo $2,500); los que el cliente paga directo van aparte. (4) Pagos directos: meseros banqueteros externos y la propina, en efectivo. (5) pagoDosBuhos = totalAlimentos + totalEspacio + totalOtros; totalEvento = pagoDosBuhos + totalDirectos. Otras pruebas ya revisaron precios contra la base aprobada, costo de menús, la suma de renglones y totales, el tamaño del descuento y el mobiliario: no los repitas. Señala solo errores reales: una suma o un IVA que no cuadre por más de $5 siguiendo estas reglas, cantidades incoherentes (invitados, horas, personas), un precio por invitado fuera de lo normal para un evento privado (normalmente $1,200 a $4,500 MXN con IVA), datos que faltan o algo que no tenga sentido entre el tipo de evento, el menú, la barra y el horario. No des consejos de venta ni recordatorios. Antes de afirmar que algo no cuadra, haz la cuenta en silencio. Si la cuenta sí cuadra, NO lo menciones: nunca escribas un punto para decir que algo está bien, cuadra o es correcto. Cada punto debe ser un problema que alguien tenga que corregir. Responde solo con JSON: {"puntos": ["..."]}, máximo 3 puntos, cada uno de una frase corta en español. Si todo se ve bien, {"puntos": []}.',
        messages: [{ role: 'user', content: 'Cotización por dentro (JSON):\n' + JSON.stringify(facts).slice(0, 20000) }] }) });
    if (!r.ok) return { ok: false, puntos: [], nota: 'La IA no respondió (' + r.status + ')' };
    const j = await r.json(), txt = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join(' ');
    const m = txt.match(/\{[\s\S]*\}/); const o = m ? JSON.parse(m[0]) : { puntos: [] };
    // The model sometimes reports checks that passed ("…así que cuadra", "ambos correctos"); those are not problems.
    const bien = /(así que cuadra|sí cuadra|cuadra(n)?\.?$|coincide(n)?\.?$|correct[oa]s?\.?$|ambos correctos|está bien|todo bien|dentro del rango normal)/i, mal = /(no cuadra|no coincide|incorrect|error|falta|debería|no corresponde|revisa)/i;
    return { ok: true, puntos: (Array.isArray(o.puntos) ? o.puntos : []).map(String).filter(p => !(bien.test(p.trim()) && !mal.test(p))).slice(0, 3) };
  } catch (e) { return { ok: false, puntos: [], nota: 'La IA no respondió a tiempo' }; } finally { clearTimeout(t); }
}
// English proposal (19 dic 2026). The proposal is laid out in Spanish (src/proposal.js); for an English PDF every visible
// text node of the finished HTML is translated in one AI call and swapped in place. Numbers, prices and names stay as they are.
const LETRAS = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2}/;
function textosDe(html) {
  const out = new Set(), body = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
  for (const m of body.matchAll(/>([^<>]+)</g)) { const t = m[1].trim(); if (t && LETRAS.test(t) && t.length < 2000) out.add(t); }
  return [...out];
}
async function traducir(env, textos) {
  if (!textos.length) return {};
  const apiKey = await secret(env.ANTHROPIC_API_KEY).catch(() => '');
  if (!apiKey) throw new Error('Sin llave de IA para traducir');
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 45000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctrl.signal,
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 16000, thinking: { type: 'disabled' },
        system: 'You translate a Spanish event proposal from Bodega Dos Búhos (a certified organic winery, restaurant and event venue in San Miguel de Allende, Mexico) into warm, graceful American English, the way a fine hotel or wedding venue would write to a guest. It should read as if written in English, not translated: natural phrasing, never word for word. You get a JSON array of strings; answer with only a JSON array of the same length and order, each item the English of the matching item. Keep every number, price, percentage, time, email, phone and URL exactly. Use these names every time: "Parrillada fuego y bodega" = "Fire & Cellar Grill"; "Parrillada de la huerta" = "Garden Grill"; "Menú Esencial" = "Essential Menu"; "Menú Selección" = "Selection Menu"; "Menú Reserva" = "Reserve Menu"; "Canapés de la casa" = "House Canapés"; "Barra botanera de feria" = "Mexican Fair Snack Bar"; "La Bodega de Arte" = "the Bodega de Arte, our art gallery cellar" the first time and "the Bodega de Arte" after; "El Winegarden" = "the Winegarden"; "La Fuente de las Cuatro Estaciones" = "the Four Seasons Fountain"; "Patio Central" = "the Central Courtyard"; "Bajo el mezquite" = "Under the Mesquite"; "la hacienda" = "the hacienda"; "recorrido" = "vineyard tour"; "sobremesa" = "lingering at the table"; "barra libre" = "open bar"; "meseros banqueteros" = "banquet servers"; "propina" = "gratuity"; "IVA" = "VAT (IVA)" the first time and "VAT" after; "espumoso" = "sparkling wine"; "nuestro X" (a wine or product) = "our X". Keep Dos Búhos, wine names and people\'s names as they are. Headings: "Así imaginamos su velada" = "Your evening, as we imagine it"; "El lugar" = "The setting"; "Su celebración, en detalle" = "Your celebration, in detail"; "La mesa y la copa" = "At the table and in the glass"; "Para completar la fiesta" = "To round out the celebration"; "Su celebración completa" = "Your complete celebration"; "Cómo seguimos" = "Next steps"; "Su evento, en detalle" = "Your event, in detail"; "Su evento completo" = "Your event, all in"; "Incluye" = "Included"; "Aparte" = "Not included"; "Montaje y desmontaje" = "Setup and teardown"; "consumo mínimo" = "minimum spend" (never "consumption" or "spending"); "Espacio incluido por consumo mínimo" = "Venue included with minimum spend"; "Renta del espacio" = "Venue rental"; "Directo al equipo, en efectivo" = "Paid directly to the service team, in cash"; "Para apartar la fecha" = "To hold the date"; "Saldo" = "Balance"; "Depósito de seguridad" = "Security deposit". Address the client as "you", never "your spending" or "your consumption". Every line must read like a printed letter from a fine venue: no email phrases ("we are writing to you", "we hope this finds you well"), no clunky literal phrasing. Prices are in Mexican pesos (MXN). If an item is already English or is only a name, return it unchanged.',
        messages: [{ role: 'user', content: JSON.stringify(textos) }] }) });
    if (!r.ok) throw new Error('La IA no respondió (' + r.status + ')');
    const j = await r.json(), txt = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const a = JSON.parse(txt.slice(txt.indexOf('['), txt.lastIndexOf(']') + 1));
    if (!Array.isArray(a) || a.length !== textos.length) throw new Error('La traducción llegó incompleta');
    const map = {}; textos.forEach((x, i) => { if (typeof a[i] === 'string' && a[i].trim()) map[x] = a[i]; }); return map;
  } finally { clearTimeout(t); }
}
function aplicarTraduccion(html, map) {
  if (!map) return html;
  const parts = html.split(/(<(?:script|style)[\s\S]*?<\/(?:script|style)>)/i);
  return parts.map((p, i) => i % 2 ? p : p.replace(/>([^<>]+)</g, (all, t) => { const k = t.trim(); return map[k] ? '>' + t.replace(k, map[k]) + '<' : all; }))
    .join('').replace(/<html lang="es"/i, '<html lang="en"');
}

async function revisarApi(request, env, ctx, who, admin) {
  const cur = await preciosActuales(env, ctx);
  const row = await env.DB.prepare("SELECT v, updated_by, updated_at FROM settings WHERE k = 'precios_base'").first();
  if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/aprobar')) {
    if (!admin) return json({ error: 'Solo Eric y Melanie (Velada en el Hub).' }, 403);
    await env.DB.prepare("INSERT INTO settings (k, v, updated_by, updated_at) VALUES ('precios_base', ?, ?, datetime('now')) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_by = excluded.updated_by, updated_at = excluded.updated_at").bind(JSON.stringify(cur.vals), who || '').run();
    return json({ ok: true });
  }
  let body = {}; try { body = await request.json(); } catch (e) {}
  let base = null; try { base = row ? JSON.parse(row.v) : null; } catch (e) {}
  const cambios = [];
  if (!base) {
    await env.DB.prepare("INSERT INTO settings (k, v, updated_by, updated_at) VALUES ('precios_base', ?, ?, datetime('now')) ON CONFLICT(k) DO NOTHING").bind(JSON.stringify(cur.vals), who || 'primera revisión').run();
  } else {
    for (const [k, v] of Object.entries(cur.vals)) {
      const b = base[k];
      if (b === undefined) { cambios.push({ k, antes: null, ahora: v, pct: null }); continue; }
      const pct = b ? (v - b) / Math.abs(b) * 100 : (v ? 100 : 0);
      if (Math.abs(pct) > 10) cambios.push({ k, antes: b, ahora: v, pct: Math.round(pct) });
    }
    for (const k of Object.keys(base)) if (cur.vals[k] === undefined && /^costo|^precio/.test(k)) cambios.push({ k, antes: base[k], ahora: null, pct: null });
  }
  const ia = body.facts ? await aiAudit(env, body.facts) : { ok: false, puntos: [] };
  if (!admin) return json({ ia });
  return json({ base: { nueva: !base, at: row ? row.updated_at : '', por: row ? row.updated_by : '' }, cambios, costos: cur.costos, laloError: cur.laloError, ia });
}
async function menusLalo(env, ctx, fresh) {
  // From data/base.json (19 dic 2026): no sheet, no cache; a change arrives with the deploy that carries it.
  try { return await leerLalo(env); } catch (e) { return { menus: {}, costos: [], error: String(e.message || e) }; }
}
// The client proposal as PDF bytes (contract attached when the quote says so). Used by the saved-quotes list.
async function renderProposal(env, d, note, origin, tr) {
  const browser = await puppeteer.launch(env.BROWSER);
  try {
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(20000);
    await page.setContent(aplicarTraduccion(proposalHTML(d, origin, note || ''), tr), { waitUntil: 'load' });
    await page.evaluateHandle('document.fonts.ready');
    let pdf = await page.pdf({ format: 'letter', printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    if (d.contrato && d.contrato.adjunto) pdf = await withContract(pdf, CONTRATO, d.contrato.caratula);
    return pdf;
  } finally { try { await browser.close(); } catch (e) {} }
}
async function renderPDF(env, html, landscape) {
  const browser = await puppeteer.launch(env.BROWSER);
  try {
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(20000);
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluateHandle('document.fonts.ready');
    return await page.pdf({ format: 'letter', landscape: !!landscape, printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  } finally { try { await browser.close(); } catch (e) {} }
}

export default {
  async fetch(request, env, ctx) {
    env = await withHubSecret(env);   // HUB_SECRET from the Secrets Store
    const url = new URL(request.url);
    let who = env.HUB_SECRET ? await hubUser(request, env) : null;   // no key, nobody gets in; set when proxied through the Hub (signed with HUB_SECRET)

    // The front door (24 dic 2026): everything here needs a Google sign-in through the Hub (src/sesion.js). `velada` and
    // `personal` are pages the Hub proxies; `cotizador` is the way in to this address.
    const app = request.headers.get('X-DB-App') || '', HUB = env.HUB_ORIGIN || 'https://apps.dosbuhos.com', AQUI = env.VELADA_ORIGIN || 'https://velada.dosbuhos.com';
    if (app === 'cotizador') {
      if (!who) return new Response('Entra desde ' + HUB + '/cotizador/', { status: 401, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      const a = rutaSana(url.searchParams.get('a')), pase = await firmar(env, 'p', { email: String(who.email).toLowerCase(), name: who.name || who.email, rol: rolDe(who) });
      if (!pase) return new Response('Falta la llave de sesión del Hub.', { status: 500, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      return new Response(null, { status: 302, headers: { location: `${AQUI}/sesion?p=${pase}&a=${encodeURIComponent(a)}`, 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/sesion') {
      const u = await leer(env, 'p', url.searchParams.get('p')), a = rutaSana(url.searchParams.get('a'));
      const h = new Headers({ location: u ? a : `${HUB}/cotizador/?a=${encodeURIComponent(a)}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
      if (u) h.append('set-cookie', galleta(await firmar(env, 's', u)));
      return new Response(null, { status: 302, headers: h });
    }
    if (url.pathname === '/salir') return new Response(null, { status: 302, headers: { location: HUB + '/auth/salir', 'set-cookie': galleta('', 0), 'cache-control': 'no-store' } });
    const sesion = app ? null : await leer(env, 's', cookieDe(request));
    if (sesion) who = sesion;
    // Velada's internal pages come through the Hub, which has already checked the person's grant.
    const viaVelada = !!who && app === 'velada', admin = viaVelada || (!!sesion && sesion.rol === 'todo'), vende = !!sesion && sesion.rol === 'venta';
    if (!viaVelada && !sesion && !(who && app === 'personal') && !ABIERTO.test(url.pathname) && url.pathname !== '/reglas.js') {
      if (request.method === 'GET' && !url.pathname.startsWith('/api/') && url.pathname !== '/me' && !/\.(js|json)$/.test(url.pathname)) return new Response(null, { status: 302, headers: { location: `${HUB}/${url.pathname.startsWith('/personal') ? 'personal/' : `cotizador/?a=${encodeURIComponent(url.pathname + url.search)}`}`, 'cache-control': 'no-store' } });
      return json({ error: 'sesion', locked: true }, 401);
    }
    // Open folders hold files only: an address that isn't one must not fall back to the quoter's page.
    if (!sesion && !viaVelada && /^\/(fonts|img|icons)\/|^\/(favicon|robots|manifest)/.test(url.pathname)) { const r = await env.ASSETS.fetch(request); return /text\/html/.test(r.headers.get('content-type') || '') ? new Response('No existe', { status: 404 }) : r; }
    // The pay rules behind the prices: whole for Eric and Melanie, without rates or pay for anyone else.
    if (url.pathname === '/reglas.js' && !admin) return new Response(reglasLimpias(await (await env.ASSETS.fetch(new Request(new URL('/reglas.js', url)))).text(), REGLAS.DEFAULTS), { headers: { 'content-type': 'text/javascript;charset=utf-8', 'cache-control': 'no-cache' } });
    // The salesperson: an allow-list. Anything else on this address goes back to the quoter.
    if (vende) {
      const p = url.pathname, asset = async (ruta) => (await env.ASSETS.fetch(new Request(new URL(ruta, url)))).text();
      const da = (t, tipo) => new Response(t, { headers: { 'content-type': tipo + ';charset=utf-8', 'cache-control': 'no-store' } });
      if (p === '/' || p === '/index.html') return da(vistaVenta(await asset('/')), 'text/html');
      if (p === '/guia') return da(vistaVenta(await asset('/guia')), 'text/html');
      if (p === '/precios.js') return da(vistaVenta(await asset(p), true), 'text/javascript');
      if (p === '/i18n-en.js') return da(inglesVenta(await asset(p)), 'text/javascript');
      if (p === '/api/operacion' && request.method === 'POST') { let q; try { q = await request.json(); } catch { return json({ error: 'JSON' }, 400); }
        const o = operacion(q, (await lado(env)).CFG); return json({ op: o.op, nOp: o.personas, sup: o.sup, ayuda: Math.round(o.ayuda * 100) / 100 }); }
      const pdf = /^\/pdf\/q\/([^/]+)\//.exec(p);
      if (pdf && !esSuya(await env.DB.prepare('SELECT por FROM quotes WHERE id = ?').bind(decodeURIComponent(pdf[1])).first(), who)) return new Response('No existe esa cotización.', { status: 404 });
      const libre = pdf || /^\/orden\/[a-z0-9]+(\/|$)/.test(p) || p === '/i18n.js' || p === '/me' || /^\/api\/quotes(\/|$)/.test(p) || (p === '/api/settings' && request.method === 'GET' && url.searchParams.get('scope') === 'quote') || p === '/api/revisar'
        || (/^\/pdf\/[^/]+(\/[^/]+)?$/.test(p) || p === '/pdf') && !/^\/pdf\/(doc|contrato)(\/|$)/.test(p) || ABIERTO.test(p);
      if (!libre) return request.method === 'GET' && !p.startsWith('/api/') ? new Response(null, { status: 302, headers: { location: '/', 'cache-control': 'no-store' } }) : json({ error: 'No existe' }, 404);
    }

    const viaHub = app === 'personal' && (url.pathname === '/' || url.pathname === '/index.html');
    const veladaPage = /^\/(evento|ajustes)(\.html)?\/?$/.test(url.pathname);
    if (viaVelada && (url.pathname === '/' || url.pathname === '/index.html')) return env.ASSETS.fetch(new Request(new URL('/evento', request.url), request));
    if (veladaPage) {
      if (!viaVelada) return Response.redirect(`${HUB}/velada${url.pathname.replace(/\.html$/, '')}${url.search}`, 302);
      return env.ASSETS.fetch(new Request(new URL('/' + url.pathname.split('/')[1].replace(/\.html$/, ''), request.url), request));
    }
    if (viaHub) return env.ASSETS.fetch(new Request(new URL('/personal', request.url), request));
    if (url.pathname === '/personal' && !viaVelada) return Response.redirect(`${HUB}/personal/`, 302);
    // Guía del cotizador for the events team (public/guia.html): instructions, for whoever has a session.
    if (url.pathname === '/guia') return env.ASSETS.fetch(new Request(new URL('/guia', request.url), request));
    // Cómo se pagan los eventos, for the whole team (public/equipo.html): the rules only, no amounts per person, no PIN.
    if (url.pathname === '/equipo') return env.ASSETS.fetch(new Request(new URL('/equipo', request.url), request));
    // Cambios (19 dic 2026): the change log is GitHub. Velada lists the commits that touched cotizador/ (cached 10 min in
    // settings) so Eric and Melanie can see what changed, when, and who asked, without opening GitHub.
    if (url.pathname === '/api/cambios') {
      const row = await env.DB.prepare("SELECT v FROM settings WHERE k = 'cambios'").first();
      let c = null; try { c = row ? JSON.parse(row.v) : null; } catch (e) {}
      if (!c || Date.now() - (c.at || 0) > 10 * 60 * 1000) {
        try {
          const r = await fetch('https://api.github.com/repos/dosbuhos/dosbuhos-ops/commits?path=cotizador&per_page=60', { headers: { 'user-agent': 'velada-dosbuhos', accept: 'application/vnd.github+json' } });
          if (r.ok) {
            const j = await r.json();
            c = { at: Date.now(), items: j.map(x => ({ sha: x.sha.slice(0, 7), fecha: x.commit.author.date, msg: String(x.commit.message || '').split('\n')[0].replace(/^Velada( proposal)?:\s*/i, ''), url: x.html_url })) };
            await env.DB.prepare("INSERT INTO settings (k, v, updated_by, updated_at) VALUES ('cambios', ?, 'github', datetime('now')) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at").bind(JSON.stringify(c)).run();
          }
        } catch (e) {}
      }
      return json({ items: c ? c.items : [] });
    }
    if (url.pathname === '/api/equipo') {
      const { reglas } = await readReglas(env), out = {};
      for (const k of ['propina', 'equipo', 'meseros', 'puntos', 'bandas', 'topeExtra', 'extraDesde', 'montajeAntes', 'montajeDespues', 'garantiaHora']) if (reglas[k] !== undefined) out[k] = reglas[k];
      return json(out);
    }

    const ok = admin || vende;   // the shared PIN is gone (24 dic 2026): a session, or Velada through the Hub
    if (url.pathname === '/me') return json({ locked: !ok, user: who?.email || '', name: who?.name || '', admin });

    // Cotizaciones guardadas (D1 `quotes`). Same gate as the app.
    if (url.pathname.startsWith('/api/quotes')) {
      if (!ok) return json({ error: 'sesion' }, 401);
      if (!env.DB) return json({ error: 'Sin base de datos (binding DB).' }, 500);
      try { return await quotesApi(request, env, url, who, vende); }
      catch (e) { return json({ error: String(e && e.message || e) }, 500); }
    }

    if (url.pathname.startsWith('/api/events/') || url.pathname === '/api/settings' || url.pathname === '/api/supuestos' || url.pathname.startsWith('/api/revisar')) {
      if (!env.DB) return json({ error: 'Sin base de datos (binding DB).' }, 500);
      try {
        if (url.pathname.startsWith('/api/revisar')) { if (!ok && !admin) return json({ error: 'sesion' }, 401); return await revisarApi(request, env, ctx, who, admin); }
        if (url.pathname === '/api/settings') { if (!ok && !admin) return json({ error: 'sesion' }, 401); return await settingsApi(request, env, url, who, admin, ctx); }
        if (url.pathname === '/api/supuestos') { if (!admin) return json({ error: 'Solo Eric y Melanie (Velada en el Hub).' }, 403); return await supuestosApi(env); }
        if (!admin) return json({ error: 'Solo Eric y Melanie (Velada en el Hub).' }, 403);
        return await eventsApi(request, env, url, who);
      } catch (e) { return json({ error: String(e && e.message || e) }, 500); }
    }

    // The service order without amounts: /orden/<quote> on screen, /orden/<quote>/<name>.pdf to send. Any session.
    const ORD = /^\/orden\/([a-z0-9]+)(?:\/([^/]+\.pdf))?\/?$/.exec(url.pathname);
    if (ORD && request.method === 'GET' && sesion) {
      const txt = (t, c) => new Response(t, { status: c, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      const q = await env.DB.prepare('SELECT q.id, q.por, q.cliente, q.fecha_iso, q.estado, q.data, e.data AS ev FROM quotes q LEFT JOIN events e ON e.quote_id = q.id WHERE q.id = ?').bind(ORD[1]).first();
      if (!q || (vende && !esSuya(q, who))) return txt('No existe esa cotización.', 404);
      let ev = {}; try { q.data = JSON.parse(q.data); } catch { q.data = {}; } try { ev = JSON.parse(q.ev || '{}'); } catch {}
      const { CFG, lalo } = await lado(env); if (lalo.menus) CFG.menus = { ...CFG.menus, ...lalo.menus };
      const d = ordenSinMontos({ quote: q, evento: ev, CFG, V: REGLAS }); if (!d) return txt('Abre la cotización una vez en Velada para armar su orden.', 404);
      const nm = REGLAS.nombreArchivo('Orden de servicio', q.fecha_iso, q.cliente);
      if (!ORD[2]) return new Response(docHTML(d).replace(/<body[^>]*>/, x => x + `<style>@media screen{body{max-width:7.6in;margin:0 auto!important;padding:16px!important;background:#fff}}.oa{display:block;text-align:center;background:#5c1e33;color:#fff;text-decoration:none;padding:14px;border-radius:8px;font:500 16px Lato,sans-serif;margin:0 0 18px}@media print{.oa{display:none}}</style><a class="oa" target="_blank" href="/orden/${q.id}/${encodeURIComponent(nm)}.pdf">Abrir en PDF para enviar</a>`).replace('<head>', '<head><meta name="viewport" content="width=device-width,initial-scale=1">'), { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
      try { return new Response(await renderPDF(env, docHTML(d), false), { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${nm}.pdf"`, 'cache-control': 'no-store' } }); }
      catch (e) { return txt('No se pudo generar el PDF. Inténtalo de nuevo en un momento.', 500); }
    }

    // PDFs (19 dic 2026): POST stores the request as a short-lived job and answers 303 to a GET URL that ends in the file
    // name; the GET renders it. Chrome re-requests the URL with GET when the user saves a PDF, so a POST-only URL failed
    // with "network error". Event documents need the Hub admin; the proposal needs the PIN (or the Hub).
    // Saved quotes list (19 dic 2026): the proposal of a saved quote straight from its last saved state (the quoter stores
    // proposalData() as data._prop on every save), so it opens without loading the quote into the screen.
    const PDFQ = /^\/pdf\/q\/([^/]+)\/[^/]+$/.exec(url.pathname);
    if (PDFQ && request.method === 'GET') {
      if (!ok) return new Response('Entra a Velada con tu cuenta de Google e inténtalo de nuevo.', { status: 401, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      const row = await env.DB.prepare('SELECT data FROM quotes WHERE id = ?').bind(decodeURIComponent(PDFQ[1])).first();
      let d = null; try { d = row ? JSON.parse(row.data)._prop : null; } catch (e) {}
      if (!d) return new Response(row ? 'Esta cotización se guardó antes de que existiera esta liga: ábrela una vez en Velada y se genera sola.' : 'No existe esa cotización.', { status: 404, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      if (!env.BROWSER) return new Response('Browser Rendering no está configurado (binding BROWSER).', { status: 500 });
      try {
        // One proposal, one version (19 dic 2026): every "Propuesta · PDF" button (quoter, saved list, event page) comes here and
        // renders the last saved state. The AI cover note and the English translation are cached per saved version, so the
        // same version always reads the same, in either language.
        const qid = decodeURIComponent(PDFQ[1]), lang = url.searchParams.get('lang') === 'en' ? 'en' : 'es';
        const hb = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(JSON.stringify(d)));
        const h = [...new Uint8Array(hb)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
        const ck = 'prop:' + qid, crow = await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(ck).first();
        let cache = null; try { cache = crow ? JSON.parse(crow.v) : null; } catch (e) {}
        if (!cache || cache.h !== h) cache = { h };
        if (cache.note == null) cache.note = await aiNote(d, env);
        // The cached translation belongs to the saved quote, not to the layout: when the proposal gains or rewords a text (a new
        // block, a changed line), only the texts it lacks are translated and the rest keeps reading as it did (23 dic 2026).
        if (lang === 'en') { const falta = textosDe(proposalHTML(d, url.origin, cache.note)).filter(t => !(cache.tr && cache.tr[t]));
          if (falta.length) cache.tr = Object.assign({}, cache.tr || {}, await traducir(env, falta)); }
        await env.DB.prepare("INSERT INTO settings (k, v, updated_by, updated_at) VALUES (?, ?, 'pdf', datetime('now')) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at").bind(ck, JSON.stringify(cache)).run();
        if (lang === 'en') d = Object.assign({}, d, { lang: 'en' });
        const note = cache.note, pdf = await renderProposal(env, d, note, url.origin, lang === 'en' ? cache.tr : null), name = decodeURIComponent(url.pathname.split('/').pop());
        return new Response(pdf, { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${name.replace(/"/g, '')}"`, 'cache-control': 'no-store' } });
      } catch (e) { return new Response(`No se pudo generar el PDF: ${e && e.message ? e.message : e}`, { status: 500, headers: { 'content-type': 'text/plain;charset=utf-8' } }); }
    }
    const PDFJ = /^\/pdf\/(doc\/|contrato\/)?([0-9a-f-]{36})\/[^/]+$/i.exec(url.pathname);
    if (PDFJ && request.method === 'GET') {
      const kind = PDFJ[1] === 'doc/' ? 'doc' : PDFJ[1] === 'contrato/' ? 'ctr' : 'prop';
      if (kind !== 'prop' ? !admin : !ok) return new Response(kind !== 'prop' ? 'Solo Eric y Melanie (Velada en el Hub).' : 'Entra a Velada con tu cuenta de Google e inténtalo de nuevo.', { status: kind !== 'prop' ? 403 : 401, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      const row = await env.DB.prepare('SELECT data FROM pdf_jobs WHERE token = ? AND kind = ?').bind(PDFJ[2], kind).first();
      if (!row) return new Response('Este PDF ya expiró. Vuelve a generarlo desde Velada.', { status: 404, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      if (kind !== 'ctr' && !env.BROWSER) return new Response('Browser Rendering no está configurado (binding BROWSER).', { status: 500 });
      const J = JSON.parse(row.data), name = decodeURIComponent(url.pathname.split('/').pop());
      let stage = 'pdf';
      try {
        let pdf;
        if (kind === 'doc') pdf = await renderPDF(env, docHTML(J.d), J.d.landscape);
        else if (kind === 'ctr') pdf = await contractOnly(CONTRATO, J.car);
        else {
          const d = J.d, html = aplicarTraduccion(proposalHTML(d, url.origin, J.note || ''), J.tr);
          stage = 'navegador';
          const browser = await puppeteer.launch(env.BROWSER);
          try {
            const page = await browser.newPage();
            page.setDefaultNavigationTimeout(20000);
            await page.setContent(html, { waitUntil: 'load' });   // everything is inline (fonts, logos, photos): no network needed
            await page.evaluateHandle('document.fonts.ready');
            stage = 'pdf';
            pdf = await page.pdf({ format: 'letter', printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
            if (d.contrato && d.contrato.adjunto) { stage = 'contrato'; pdf = await withContract(pdf, CONTRATO, d.contrato.caratula); }
          } finally { try { await browser.close(); } catch (e) {} }
        }
        return new Response(pdf, { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${name.replace(/"/g, '')}"`, 'cache-control': 'private, max-age=3600' } });
      } catch (e) {
        return new Response(`No se pudo generar el PDF (${stage}): ${e && e.message ? e.message : e}\n\nInténtalo de nuevo en un momento; si persiste, avísale a Eric.`, { status: 500, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      }
    }
    const pdfJob = async (kind, data, name) => {
      const token = crypto.randomUUID(), now = Date.now();
      await env.DB.batch([
        env.DB.prepare('DELETE FROM pdf_jobs WHERE created < ?').bind(now - 2 * 864e5),
        env.DB.prepare('INSERT INTO pdf_jobs (token, kind, data, created) VALUES (?, ?, ?, ?)').bind(token, kind, JSON.stringify(data), now),
      ]);
      // Absolute path: the Hub re-roots it under /velada for the event pages.
      return new Response(null, { status: 303, headers: { location: `/pdf/${kind === 'doc' ? 'doc/' : kind === 'ctr' ? 'contrato/' : ''}${token}/${encodeURIComponent(name)}`, 'cache-control': 'no-store' } });
    };

    // The contract with its cover page filled in, from the event page (admin). Body: form field q = {car, name}.
    if ((url.pathname === '/pdf/contrato' || url.pathname.startsWith('/pdf/contrato/')) && request.method === 'POST') {
      if (!admin) return new Response('Solo Eric y Melanie (Velada en el Hub).', { status: 403, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      let d = {};
      try { const fd = await request.formData(); d = JSON.parse(String(fd.get('q') || '{}')); } catch (e) { return new Response('Datos inválidos', { status: 400 }); }
      return await pdfJob('ctr', { car: d.car || {} }, pdfName(url, '/pdf/contrato', `Contrato${d.car && d.car.nombre ? ' - ' + safeName(d.car.nombre) : ''}`));
    }

    // Event documents (orden de servicio, plantilla y pagos, contabilidad, cierre). Body: form field q = {title, sub, body, landscape}.
    if ((url.pathname === '/pdf/doc' || url.pathname.startsWith('/pdf/doc/')) && request.method === 'POST') {
      if (!admin) return new Response('Solo Eric y Melanie (Velada en el Hub).', { status: 403, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      let d = {};
      try { const fd = await request.formData(); d = JSON.parse(String(fd.get('q') || '{}')); } catch (e) { return new Response('Documento inválido', { status: 400 }); }
      if (url.searchParams.get('html')) return new Response(docHTML(d), { headers: { 'content-type': 'text/html;charset=utf-8' } });
      return await pdfJob('doc', { d }, pdfName(url, '/pdf/doc', `Dos Buhos - ${safeName(d.title)}${d.sub ? ' - ' + safeName(d.sub) : ''}`));
    }

    if ((url.pathname === '/pdf' || url.pathname.startsWith('/pdf/')) && request.method === 'POST') {
      if (!ok) return new Response('Entra a Velada con tu cuenta de Google e inténtalo de nuevo.', { status: 401, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      let d = {};
      try {
        const ct = request.headers.get('content-type') || '';
        if (ct.includes('application/json')) d = await request.json();
        else { const fd = await request.formData(); d = JSON.parse(String(fd.get('q') || '{}')); }
      } catch (e) { return new Response('Cotización inválida', { status: 400 }); }
      try {
        const note = url.searchParams.get('noai') ? '' : await aiNote(d, env);
        if (url.searchParams.get('html') && d.lang !== 'en') return new Response(proposalHTML(d, url.origin, note), { headers: { 'content-type': 'text/html;charset=utf-8', 'x-note': note ? 'ai' : 'template', 'x-ai-diag': encodeURIComponent(JSON.stringify(DIAG)) } });   // template preview
        let tr = null;
        if (d.lang === 'en') { tr = await traducir(env, textosDe(proposalHTML(d, url.origin, note))); if (url.searchParams.get('html')) return new Response(aplicarTraduccion(proposalHTML(d, url.origin, note), tr), { headers: { 'content-type': 'text/html;charset=utf-8' } }); }
        return await pdfJob('prop', { d, note, tr }, pdfName(url, '/pdf', `Dos Buhos - Propuesta${d.contrato && d.contrato.adjunto ? ' y contrato' : ''}${d.cliente ? ' - ' + safeName(d.cliente) : ''}`));
      } catch (e) {
        return new Response(`No se pudo preparar el PDF: ${e && e.message ? e.message : e}\n\nInténtalo de nuevo en un momento; si persiste, avísale a Eric.`, { status: 500, headers: { 'content-type': 'text/plain;charset=utf-8' } });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
