// Staff sessions. The tokens have to stay compatible with the ones jsonwebtoken
// issued at Replit, or the move logs everyone out.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signSession, verifySession, sessionCookie, clearedCookie } from '../src/auth.js';

const SECRET = 'a-test-secret-of-at-least-32-characters';

test('a token signed here verifies here', async () => {
  const token = await signSession({ userId: 45, role: 'staff' }, SECRET);
  assert.deepEqual(await verifySession(token, SECRET), { userId: 45, role: 'staff' });
});

test('it is a three-part HS256 JWT, as jsonwebtoken produced', async () => {
  const token = await signSession({ userId: 1, role: 'admin' }, SECRET);
  const [head, body, sig] = token.split('.');
  assert.ok(head && body && sig);
  const decode = (s) => JSON.parse(Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
  assert.deepEqual(decode(head), { alg: 'HS256', typ: 'JWT' });
  const claims = decode(body);
  assert.equal(claims.sub, '1');
  assert.equal(claims.role, 'admin');
  assert.equal(claims.iss, 'dos-buhos-staff');
  assert.equal(claims.aud, 'dos-buhos-staff-app');
  assert.equal(claims.exp - claims.iat, 7 * 24 * 60 * 60, 'still a 7 day session');
});

test('another secret does not verify', async () => {
  const token = await signSession({ userId: 45, role: 'staff' }, SECRET);
  assert.equal(await verifySession(token, 'a-different-secret-of-32-characters!'), null);
});

test('a tampered payload does not verify', async () => {
  const token = await signSession({ userId: 45, role: 'staff' }, SECRET);
  const [head, , sig] = token.split('.');
  const forged = Buffer.from(JSON.stringify({
    sub: '1', role: 'admin', iss: 'dos-buhos-staff', aud: 'dos-buhos-staff-app',
    iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 60,
  })).toString('base64url');
  assert.equal(await verifySession(`${head}.${forged}.${sig}`, SECRET), null);
});

test('garbage does not verify', async () => {
  for (const bad of ['', 'x', 'a.b', 'a.b.c', null, undefined]) {
    assert.equal(await verifySession(bad, SECRET), null);
  }
});

test('an expired token does not verify', async () => {
  // Hand-roll one that expired an hour ago, signed correctly.
  const enc = new TextEncoder();
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const past = Math.floor(Date.now() / 1000) - 3600;
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const bodyPart = b64({ sub: '45', role: 'staff', iat: past - 60, exp: past, iss: 'dos-buhos-staff', aud: 'dos-buhos-staff-app' });
  const key = await crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = Buffer.from(await crypto.subtle.sign('HMAC', key, enc.encode(`${head}.${bodyPart}`))).toString('base64url');
  assert.equal(await verifySession(`${head}.${bodyPart}.${sig}`, SECRET), null);
});

test('a token for another audience does not verify', async () => {
  const enc = new TextEncoder();
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const nowS = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const bodyPart = b64({ sub: '45', role: 'staff', iat: nowS, exp: nowS + 600, iss: 'someone-else', aud: 'someone-else' });
  const key = await crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = Buffer.from(await crypto.subtle.sign('HMAC', key, enc.encode(`${head}.${bodyPart}`))).toString('base64url');
  assert.equal(await verifySession(`${head}.${bodyPart}.${sig}`, SECRET), null);
});

test('the session cookie is httpOnly, secure and lax', async () => {
  const c = sessionCookie('abc');
  assert.match(c, /^token=abc;/);
  assert.match(c, /HttpOnly/);
  assert.match(c, /Secure/);
  assert.match(c, /SameSite=Lax/);
  assert.match(clearedCookie, /Max-Age=0/);
});
