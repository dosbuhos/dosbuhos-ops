// npm test. Sign-in with a second Google address (user_aliases): the session and the audit name the person's one user.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleAuth, resolveAlias } from '../src/auth.js';

// A D1 stand-in for the few statements sign-in runs.
function fakeDb({ users = [], aliases = [] } = {}) {
  const log = { sessions: [], audit: [] };
  const run = (sql, args) => {
    if (/FROM user_aliases/.test(sql)) return aliases.find((a) => a.alias === args[0]) || null;
    if (/^SELECT email, name, is_admin, active FROM users/.test(sql)) return users.find((u) => u.email === args[0]) || null;
    if (/^INSERT INTO sessions/.test(sql)) log.sessions.push({ id: args[0], email: args[1] });
    if (/^INSERT INTO audit_log/.test(sql)) log.audit.push({ actor: args[1], action: args[2], detail: args[4] });
    return null;
  };
  return { log, prepare: (sql) => ({ bind: (...args) => ({ first: async () => run(sql, args), run: async () => (run(sql, args), { meta: {} }) }) }) };
}
const token = (claims) => `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.y`;
async function signIn(env, googleEmail) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ id_token: token({ aud: env.GOOGLE_CLIENT_ID, email: googleEmail, email_verified: true, name: 'Persona' }) }), { status: 200 });
  try {
    const url = new URL('https://apps.example.com/auth/callback?state=abc.%2F&code=c');
    return await handleAuth(new Request(url, { headers: { cookie: 'hub_state=abc.%2F' } }), env, url);
  } finally { globalThis.fetch = realFetch; }
}
const env = (db) => ({ DB: db, GOOGLE_CLIENT_ID: 'client', SESSION_SECRET: 'secret', HUB_ADMIN_EMAILS: '' });

test('an alias signs in as the user it points to', async () => {
  const db = fakeDb({ users: [{ email: 'persona@example.com', name: 'Persona', is_admin: 0, active: 1 }], aliases: [{ alias: 'otra@example.net', email: 'persona@example.com' }] });
  const r = await signIn(env(db), 'otra@example.net');
  assert.equal(r.status, 302);
  assert.deepEqual(db.log.sessions.map((s) => s.email), ['persona@example.com']);
  assert.deepEqual(db.log.audit, [{ actor: 'persona@example.com', action: 'login', detail: 'con otra@example.net' }]);
});

test('an address that is neither a user nor an alias is still turned away, under the address it used', async () => {
  const db = fakeDb({ users: [{ email: 'persona@example.com', name: 'Persona', is_admin: 0, active: 1 }] });
  const r = await signIn(env(db), 'nadie@example.net');
  assert.equal(r.status, 403);
  assert.match(await r.text(), /nadie@example\.net no tiene acceso/);
  assert.deepEqual(db.log.sessions, []);
  assert.deepEqual(db.log.audit, [{ actor: 'nadie@example.net', action: 'login.denied', detail: '' }]);
});

test('a user signing in with their own address is unchanged', async () => {
  const db = fakeDb({ users: [{ email: 'persona@example.com', name: 'Persona', is_admin: 0, active: 1 }] });
  assert.equal(await resolveAlias(env(db), 'persona@example.com'), 'persona@example.com');
  const r = await signIn(env(db), 'persona@example.com');
  assert.equal(r.status, 302);
  assert.deepEqual(db.log.audit, [{ actor: 'persona@example.com', action: 'login', detail: '' }]);
});

test('an alias pointing at a deactivated user does not get in', async () => {
  const db = fakeDb({ users: [{ email: 'persona@example.com', name: 'Persona', is_admin: 0, active: 0 }], aliases: [{ alias: 'otra@example.net', email: 'persona@example.com' }] });
  const r = await signIn(env(db), 'otra@example.net');
  assert.equal(r.status, 403);
  assert.deepEqual(db.log.sessions, []);
});
