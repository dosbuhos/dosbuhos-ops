// Staff sessions. Username + password, no Google: most of the floor staff have no
// Google account, so somma stays outside the Hub.
//
// Tokens stay byte-compatible with the ones jsonwebtoken issued at Replit — same
// HS256, same issuer, audience, sub and role claims — so nobody is logged out by
// the move. jsonwebtoken itself needs node crypto callbacks, so the signing is
// done here with WebCrypto instead.

const ISSUER = 'dos-buhos-staff';
const AUDIENCE = 'dos-buhos-staff-app';
const TTL = 7 * 24 * 60 * 60; // seconds

const enc = new TextEncoder();
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlJson = (obj) => b64url(enc.encode(JSON.stringify(obj)));

function fromB64url(s) {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(pad + '='.repeat((4 - (pad.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function key(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signSession({ userId, role }, secret) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64urlJson({ alg: 'HS256', typ: 'JWT' });
  const body = b64urlJson({ sub: String(userId), role, iat: now, exp: now + TTL, iss: ISSUER, aud: AUDIENCE });
  const sig = await crypto.subtle.sign('HMAC', await key(secret), enc.encode(`${head}.${body}`));
  return `${head}.${body}.${b64url(sig)}`;
}

export async function verifySession(token, secret) {
  try {
    const [head, body, sig] = String(token).split('.');
    if (!head || !body || !sig) return null;
    const ok = await crypto.subtle.verify('HMAC', await key(secret), fromB64url(sig), enc.encode(`${head}.${body}`));
    if (!ok) return null;
    const claims = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    if (claims.iss !== ISSUER || claims.aud !== AUDIENCE) return null;
    if (!claims.exp || claims.exp < Math.floor(Date.now() / 1000)) return null;
    if (!claims.sub || !claims.role) return null;
    const userId = parseInt(claims.sub, 10);
    if (Number.isNaN(userId)) return null;
    return { userId, role: claims.role };
  } catch {
    return null;
  }
}

/** The session cookie, with the same name and lifetime the old server used. */
export function sessionCookie(token) {
  return `token=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${TTL}`;
}
export const clearedCookie = 'token=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0';

function cookieToken(request) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === 'token') return v.join('=');
  }
  return null;
}

/**
 * Who is asking. Returns null when there is no valid session, so every caller
 * fails closed: the workers.dev address is public.
 */
export async function whoami(request, env) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : cookieToken(request);
  if (!token) return null;
  const session = await verifySession(token, env.JWT_SECRET);
  if (!session) return null;
  const user = await env.DB.prepare('SELECT id, username, name, role FROM users WHERE id = ?').bind(session.userId).first();
  if (!user) return null;
  return { id: user.id, username: user.username, name: user.name, role: user.role, admin: user.role === 'admin' };
}
