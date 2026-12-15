// Horizonte — Eric's personal planner. Serves the app (static assets) and two things the app needs from
// a server: Google sign-in limited to OWNER_EMAIL, and /api/sync, which stores every device's changes in
// D1 and hands back what other devices changed. The app itself runs entirely from the device's own copy.
import { applyOp, validOp } from './merge.js';
import * as gcal from './gcal.js';
import * as mcp from './mcp.js';
import * as push from './push.js';

const COOKIE = 'hz_session', STATE = 'hz_state', DAYS = 60;
// One app, one database per person. USERS maps a Google email to the D1 binding that holds that person's planner
// (OWNER_EMAIL's accounts use DB). The cookie hz_db says which database this browser's session lives in.
const DBCOOKIE = 'hz_db';
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const cookie = (name, value, maxAge) => `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

const b64bytes = (str) => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)), c => c.charCodeAt(0));
const b64json = (str) => JSON.parse(new TextDecoder().decode(b64bytes(str)));
const newSid = () => b64u(crypto.getRandomValues(new Uint8Array(32)));

// Verifies a Google ID token (from the Sign in with Google button) against Google's public keys. No client secret needed.
async function verifyGoogleIdToken(token, clientId) {
  const [h, p, sig] = String(token).split('.');
  if (!h || !p || !sig) throw new Error('malformed token');
  const header = b64json(h), payload = b64json(p);
  const jwks = await (await fetch('https://www.googleapis.com/oauth2/v3/certs', { cf: { cacheTtl: 3600, cacheEverything: true } })).json();
  const jwk = (jwks.keys || []).find(k => k.kid === header.kid);
  if (!jwk || header.alg !== 'RS256') throw new Error('unknown signing key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64bytes(sig), enc.encode(`${h}.${p}`))) throw new Error('bad signature');
  if (payload.aud !== clientId) throw new Error('wrong audience');
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss)) throw new Error('wrong issuer');
  if (!(payload.exp * 1000 > Date.now())) throw new Error('expired');
  return payload;
}
// OWNER_EMAIL may list several Google accounts (comma-separated) that share this planner, e.g. a personal and a work account.
const owners = (env) => String(env.OWNER_EMAIL || '').toLowerCase().split(/[,\s]+/).filter(Boolean);
const users = (env) => {
  let m = {}; try { m = JSON.parse(env.USERS || '{}'); } catch {}
  const out = {}; for (const [e, b] of Object.entries(m)) out[e.toLowerCase()] = b;
  for (const e of owners(env)) out[e] ??= 'DB';
  return out;
};
// The database binding for this person, or null if they can't use Horizonte.
const dbFor = (env, email) => { const b = users(env)[String(email || '').toLowerCase()]; return b && env.__dbs?.[b] ? b : null; };
// env with DB pointing at one person's database (every query in this file and the modules goes through env.DB).
const withDb = (env, b) => ({ ...env, DB: env.__dbs[b], HZ_DB: b });
const prepEnv = (env) => {
  const __dbs = {}; for (const b of new Set(['DB', ...Object.values(users(env))])) if (env[b]) __dbs[b] = env[b];
  return { ...env, __dbs, HZ_DB: 'DB' };
};
// Signed-in account belongs to the database this request is using.
const isOwner = (env, email) => !!email && dbFor(env, email) === (env.HZ_DB || 'DB');
// Finish a sign-in: open the session in that person's database and remember which database it is.
async function signIn(request, env, email) {
  const b = dbFor(env, email); if (!b) return null;
  const uenv = withDb(env, b), h = new Headers({ 'cache-control': 'no-store' });
  h.append('set-cookie', await startSession(request, uenv, email));
  h.append('set-cookie', b === 'DB' ? cookie(DBCOOKIE, '', 0) : cookie(DBCOOKIE, b, DAYS * 86400));
  return { uenv, h };
}

async function startSession(request, env, email) {
  const sid = newSid();
  await env.DB.prepare('INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(sid, email, Date.now(), Date.now() + DAYS * 864e5).run();
  return cookie(COOKIE, sid, DAYS * 86400);
}
function getCookie(request, name) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}

async function currentUser(request, env) {
  if (env.DEV_USER && /^(localhost|127\.0\.0\.1)$/.test(new URL(request.url).hostname)) return { email: env.DEV_USER };
  const sid = getCookie(request, COOKIE);
  if (!sid || sid.length < 40) return null;
  const row = await env.DB.prepare('SELECT email FROM sessions WHERE id = ? AND expires_at > ?').bind(sid, Date.now()).first();
  if (!row || !isOwner(env, row.email)) return null;
  return { email: row.email, sid };
}

function page(msg) {
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Horizonte</title>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font:16px system-ui,sans-serif;color:#16181D;background:#fff">
<div style="max-width:340px;padding:24px;text-align:center"><p>${msg}</p><p><a href="/" style="color:#1D4ED8">Back to Horizonte</a></p></div>`,
    { status: 403, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

async function auth(request, env, url, ctx) {
  const redirectUri = `${url.origin}/auth/callback`;
  if (url.pathname === '/auth/google') {
    if (!env.GOOGLE_CLIENT_SECRET) return page('Sign-in is not set up yet: the GOOGLE_CLIENT_SECRET secret is missing.');
    const state = crypto.randomUUID();
    const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account', login_hint: owners(env)[0] || '' });
    return new Response(null, { status: 302, headers: { location: 'https://accounts.google.com/o/oauth2/v2/auth?' + q, 'set-cookie': cookie(STATE, state, 600) } });
  }
  if (url.pathname === '/auth/callback') {
    const state = url.searchParams.get('state');
    if (!state || state !== getCookie(request, STATE)) return page('The sign-in expired. Try again.');
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code: url.searchParams.get('code') || '', client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'authorization_code' }) });
    const tok = await r.json();
    if (!r.ok || !tok.id_token) return page(`Google did not confirm the sign-in (${tok.error || r.status}).`);
    const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(tok.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
    const email = String(p.email || '').toLowerCase();
    if (p.aud !== env.GOOGLE_CLIENT_ID || !p.email_verified) return page(`${email || 'This account'} can't use Horizonte.`);
    const si = await signIn(request, env, email);
    if (!si) return page(`${email || 'This account'} can't use Horizonte.`);
    si.h.set('location', '/'); si.h.append('set-cookie', cookie(STATE, '', 0));
    return new Response(null, { status: 302, headers: si.h });
  }
  // Sign in with Google + calendar in one consent (code flow). Needs GOOGLE_CLIENT_SECRET.
  if (url.pathname === '/auth/code' && request.method === 'POST') {
    if (!env.GOOGLE_CLIENT_SECRET) return json({ error: 'not set up' }, 400);
    const body = await request.json().catch(() => ({}));
    let res; try { res = await gcal.exchange(env, String(body.code || '')); } catch (e) { return json({ error: `Google sign-in failed (${e.message})` }, 401); }
    const si = await signIn(request, env, res.email);
    if (!si) return json({ error: `${res.email || 'This account'} can't use Horizonte.` }, 403);
    let calendar = false;
    if (res.tok.refresh_token && /calendar/.test(res.tok.scope || '')) { await gcal.save(si.uenv, res.tok, res.email); calendar = true; ctx.waitUntil(gcal.pull(si.uenv, applyOps, { force: true }).catch(e => console.log('first pull', e.message))); }
    si.h.set('content-type', 'application/json');
    return new Response(JSON.stringify({ email: res.email, calendar }), { headers: si.h });
  }
  if (url.pathname === '/auth/gsi' && request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    let p; try { p = await verifyGoogleIdToken(body.credential, env.GOOGLE_CLIENT_ID); } catch (e) { return json({ error: `Google sign-in failed (${e.message})` }, 401); }
    const email = String(p.email || '').toLowerCase();
    if (!p.email_verified) return json({ error: `${email || 'This account'} can't use Horizonte.` }, 403);
    const si = await signIn(request, env, email);
    if (!si) return json({ error: `${email || 'This account'} can't use Horizonte.` }, 403);
    si.h.set('content-type', 'application/json');
    return new Response(JSON.stringify({ email }), { headers: si.h });
  }
  if (url.pathname === '/auth/logout') {
    const v = getCookie(request, COOKIE);
    if (v) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(v).run();
    const h = new Headers({ location: '/' }); h.append('set-cookie', cookie(COOKIE, '', 0)); h.append('set-cookie', cookie(DBCOOKIE, '', 0));
    return new Response(null, { status: 302, headers: h });
  }
  return null;
}

async function applyOps(env, ops) {
  for (const op of ops) {
    if (!validOp(op)) continue;
    const row = await env.DB.prepare('SELECT data, vers FROM rec WHERE kind = ? AND id = ?').bind(op.k, op.id).first();
    const cur = row ? { data: JSON.parse(row.data), vers: JSON.parse(row.vers) } : null;
    const next = applyOp(cur, op);
    if (!next.changed) continue;
    const { v: seq } = await env.DB.prepare("UPDATE counter SET v = v + 1 WHERE name = 'seq' RETURNING v").first();
    await env.DB.prepare('INSERT INTO rec (kind, id, data, vers, seq) VALUES (?, ?, ?, ?, ?) ON CONFLICT (kind, id) DO UPDATE SET data = excluded.data, vers = excluded.vers, seq = excluded.seq')
      .bind(op.k, op.id, JSON.stringify(next.data), JSON.stringify(next.vers), seq).run();
  }
}

const MIN_CLIENT = 65; // oldest app build allowed to sync (raise it when an old build must stop writing)
// POST /api/sync { ops: [{k, id, f, t}], cursor, v } → { cursor, changes: [{k, id, d}] }
async function sync(request, env, ctx) {
  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.ops) || body.ops.length > 500) return json({ error: 'bad request' }, 400);
  // Builds before 65 still run reflow and move tasks on their own; a tab left open on one is refused (nothing applied, nothing
  // sent back) until it reloads. 426 tells current builds to reload; old ones just show "not synced".
  if (!(Number(body.v) >= MIN_CLIENT)) return json({ error: 'reload', reload: true }, 426);
  await applyOps(env, body.ops);
  if (env.GOOGLE_CLIENT_SECRET) {
    const touched = body.ops.filter(o => o && o.k === 'task' && typeof o.id === 'string').map(o => o.id);
    if (touched.length) ctx.waitUntil(gcal.pushTasks(env, touched, applyOps).catch(e => console.log('gcal push', e.message)));
    try { await gcal.pull(env, applyOps); } catch (e) { console.log('gcal pull', e.message); }
  }
  const cursor = Number(body.cursor) || 0;
  const { results } = await env.DB.prepare('SELECT kind, id, data, seq FROM rec WHERE seq > ? ORDER BY seq LIMIT 2000').bind(cursor).all();
  const last = results.length ? results[results.length - 1].seq : cursor;
  return json({ cursor: last, more: results.length === 2000, changes: results.map(r => ({ k: r.kind, id: r.id, d: JSON.parse(r.data) })) });
}

// POST /api/import { ops } with header x-import-token: a one-time bulk import (Timestripe), sent from the browser tab that
// holds the data. Only works while a matching, unexpired row exists in import_tokens.
const IMPORT_ORIGINS = ['https://timestripe.com'];
async function importOps(request, env) {
  const origin = request.headers.get('origin') || '';
  const cors = { 'access-control-allow-origin': IMPORT_ORIGINS.includes(origin) ? origin : 'null', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type, x-import-token', vary: 'origin' };
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const tok = request.headers.get('x-import-token') || '';
  const ok = tok.length >= 32 && await env.DB.prepare('SELECT 1 FROM import_tokens WHERE token = ? AND expires_at > ?').bind(tok, Date.now()).first();
  if (!ok) return new Response('{"error":"forbidden"}', { status: 403, headers: { ...cors, 'content-type': 'application/json' } });
  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.ops) || body.ops.length > 500) return new Response('{"error":"bad request"}', { status: 400, headers: cors });
  await applyOps(env, body.ops);
  return new Response(JSON.stringify({ ok: true, n: body.ops.length }), { headers: { ...cors, 'content-type': 'application/json' } });
}

// Writes that did not come from a device (MCP): same Google Calendar follow-up as /api/sync does.
async function afterWrite(env, ctx, touched) {
  if (!env.GOOGLE_CLIENT_SECRET || !touched.length) return;
  try { await gcal.pushTasks(env, touched, applyOps); } catch (e) { console.log('gcal push', e.message); }
}

// Access tokens for assistants: GET lists, POST {name} mints one (returned once), DELETE /api/tokens/<id> revokes.
async function tokens(request, env, url) {
  if (request.method === 'GET') { const { results } = await env.DB.prepare('SELECT id, name, created, last_used FROM api_tokens ORDER BY created DESC').all(); return json({ tokens: results }); }
  if (request.method === 'POST') {
    const { name } = await request.json().catch(() => ({})); const token = mcp.newToken(), id = token.slice(3, 11);
    await env.DB.prepare('INSERT INTO api_tokens (id, hash, name, created) VALUES (?, ?, ?, ?)').bind(id, await mcp.sha256(token), String(name || 'Assistant').slice(0, 60), Date.now()).run();
    return json({ id, token, url: `${url.origin}/mcp/${token}` });
  }
  const m = url.pathname.match(/^\/api\/tokens\/([A-Za-z0-9_-]+)$/);
  if (request.method === 'DELETE' && m) { await env.DB.prepare('DELETE FROM api_tokens WHERE id = ?').bind(m[1]).run(); return json({ ok: true }); }
  return json({ error: 'not found' }, 404);
}

const worker = {
  async scheduled(event, env, ctx) {
    // Every person's planner: Google Calendar pull and reminders, each against their own database.
    const base = prepEnv(env);
    for (const b of Object.keys(base.__dbs)) {
      const e = withDb(base, b);
      if (env.GOOGLE_CLIENT_SECRET) ctx.waitUntil(gcal.pull(e, applyOps, { force: true }).catch(err => console.log('cron pull', b, err.message)));
      ctx.waitUntil(push.tick(e, env.APP_ORIGIN || 'https://horizonte.dosbuhos.com').catch(err => console.log('push tick', b, err.message)));
    }
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Pick this browser's database (set at sign-in). Unknown or missing: the main one.
    env = prepEnv(env);
    const pick = getCookie(request, DBCOOKIE);
    if (pick && env.__dbs[pick]) env = withDb(env, pick);
    if (url.pathname.startsWith('/auth/')) return (await auth(request, env, url, ctx)) || new Response('Not found', { status: 404 });
    if (url.pathname === '/api/import') return importOps(request, env);
    if (url.pathname === '/mcp' || url.pathname.startsWith('/mcp/')) return mcp.handle(request, env, ctx, url, { applyOps, afterWrite: (touched) => afterWrite(env, ctx, touched) });
    if (url.pathname.startsWith('/api/')) {
      const user = await currentUser(request, env).catch(() => null);
      if (url.pathname === '/api/me') {
        if (!user) { const r = json({ email: null, setup: true, clientId: env.GOOGLE_CLIENT_ID, calendarReady: !!env.GOOGLE_CLIENT_SECRET }, 401); if (pick) r.headers.append('Set-Cookie', cookie(DBCOOKIE, '', 0)); return r; }
        // Sliding session: every visit pushes the expiry out again, so a device in regular use never has to sign in twice.
        const res = json({ email: user.email });
        if (user.sid) { // (the local DEV_USER shortcut has no session row)
          ctx.waitUntil(env.DB.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?').bind(Date.now() + DAYS * 864e5, user.sid).run().catch(() => {}));
          res.headers.append('Set-Cookie', cookie(COOKIE, user.sid, DAYS * 86400));
          if (env.HZ_DB !== 'DB') res.headers.append('Set-Cookie', cookie(DBCOOKIE, env.HZ_DB, DAYS * 86400));
        }
        return res;
      }
      if (!user) return json({ error: 'sign in' }, 401);
      if (url.pathname === '/api/sync' && request.method === 'POST') return sync(request, env, ctx);
      if (url.pathname.startsWith('/api/tokens')) return tokens(request, env, url);
      if (url.pathname === '/api/push/done' && request.method === 'POST') { // 'Done' button on a reminder notification
        const { id } = await request.json().catch(() => ({})); if (!id) return json({ error: 'id' }, 400);
        await applyOps(env, [{ k: 'task', id: String(id), f: { status: 'done', doneAt: new Date().toISOString() }, t: `${Date.now().toString(36).padStart(9, '0')}.000.push` }]); return json({ ok: true }); }
      if (url.pathname.startsWith('/api/push/')) return push.api(request, env, url);
      if (url.pathname === '/api/gcal' && request.method === 'GET') {
        const row = await gcal.gcalRow(env);
        return json({ available: !!env.GOOGLE_CLIENT_SECRET, connected: !!row?.refresh_token, email: row?.email || null, clientId: env.GOOGLE_CLIENT_ID });
      }
      if (url.pathname === '/api/gcal/connect' && request.method === 'POST') {
        if (!env.GOOGLE_CLIENT_SECRET) return json({ error: 'Calendar link needs the GOOGLE_CLIENT_SECRET secret in Cloudflare.' }, 400);
        const { code } = await request.json().catch(() => ({}));
        try { const email = await gcal.connect(env, String(code || '')); await gcal.pull(env, applyOps, { force: true }).catch(e => console.log('first pull', e.message));
          const ids = (await env.DB.prepare("SELECT id FROM rec WHERE kind = 'task' AND json_extract(data, '$.kind') = 'meeting' AND COALESCE(json_extract(data, '$.gev'), '') = ''").all()).results.map(r => r.id);
          if (ids.length) ctx.waitUntil(gcal.pushTasks(env, ids, applyOps));
          return json({ ok: true, email }); }
        catch (e) { return json({ error: e.message }, 400); }
      }
      if (url.pathname === '/api/gcal/disconnect' && request.method === 'POST') { await env.DB.prepare('DELETE FROM gcal WHERE id = 1').run(); return json({ ok: true }); }
      return json({ error: 'not found' }, 404);
    }
    return env.ASSETS.fetch(request);
  },
};
export default worker;
