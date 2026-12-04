// The shared signup code. Staff type it once when they create their account, so
// the app can stay open on the public workers.dev address without anyone being
// able to wander in.

const KEY = 'signup_invite_code';
// No O/0, I/1 or L: the code gets read out loud and written on paper.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generate() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (const b of bytes) suffix += ALPHABET[b % ALPHABET.length];
  return `SOMMA-${suffix}`;
}

/** The current code, creating one on first use. Safe if two admins ask at once. */
export async function inviteCode(env) {
  const row = await env.DB.prepare('SELECT value FROM app_settings WHERE key = ?').bind(KEY).first();
  if (row) return row.value;
  await env.DB.prepare('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)').bind(KEY, generate()).run();
  const ensured = await env.DB.prepare('SELECT value FROM app_settings WHERE key = ?').bind(KEY).first();
  return ensured ? ensured.value : '';
}

/** A fresh code. The previous one stops working immediately. */
export async function rotateInviteCode(env) {
  const code = generate();
  await env.DB.prepare(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).bind(KEY, code).run();
  return code;
}

export const codesMatch = (supplied, current) =>
  String(supplied || '').trim().toUpperCase() === String(current || '').trim().toUpperCase();
