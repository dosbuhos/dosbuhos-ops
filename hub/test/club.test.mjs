// npm test. Club de beneficios: the rules (src/club-core.js) and the Worker end to end (src/index.js) against in-memory
// SQLite standing in for D1 — the Hub with migrations 0001 + 0004, and a fake wine club built from wineclub/migrations.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/index.js';
import { hmac } from '../src/auth.js';
import * as C from '../src/club-core.js';
import { syncWineclub } from '../src/club-wineclub.js';

function d1(files) {
  const db = new DatabaseSync(':memory:');
  for (const f of files) db.exec(readFileSync(f, 'utf8'));
  // Every program launched, so the rules are tested on all of them (the launch switch has its own test).
  if (files === HUB) db.exec('UPDATE club_programs SET launched = 1');
  const stmt = (q, args = []) => ({
    bind: (...a) => stmt(q, a),
    run: async () => { const r = db.prepare(q).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    all: async () => ({ results: db.prepare(q).all(...args).map(x => ({ ...x })) }),
    first: async () => { const r = db.prepare(q).get(...args); return r ? { ...r } : null; },
  });
  return { db, prepare: q => stmt(q), batch: async list => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
}
const HUB = ['0001_init.sql', '0004_club.sql', '0005_club_members.sql', '0007_club_invite_only.sql', '0021_club_member_numbers.sql', '0022_club_program_launched.sql', '0023_club_gifts.sql', '0024_club_gifts_giftable.sql', '0025_club_change_requests.sql', '0026_club_wine_shop_only.sql'].map(f => new URL('../migrations/' + f, import.meta.url));
const WC_DIR = new URL('../../wineclub/migrations/', import.meta.url);
const WC = readdirSync(WC_DIR).filter(f => f.endsWith('.sql')).sort().map(f => new URL(f, WC_DIR));

async function setup({ launchAll = true } = {}) {
  const DB = d1(HUB);
  // d1(HUB) launches every program so the rules can be tested; here, put back what migration 0022 leaves live.
  if (!launchAll) DB.db.prepare("UPDATE club_programs SET launched = CASE WHEN id IN ('fundadores', 'amigos') THEN 1 ELSE 0 END").run();
  const env = { DB, SESSION_SECRET: 'test', GOOGLE_CLIENT_ID: 'x', ASSETS: { fetch: async req => new Response('<!doctype html><title>' + new URL(req.url).pathname + '</title>', { headers: { 'content-type': 'text/html' } }) } };
  const now = Date.now();
  DB.db.prepare("INSERT INTO users (email, name, is_admin, active, created_at) VALUES ('admin@x.test', 'Admin', 0, 1, ?), ('staff@x.test', 'Host', 0, 1, ?), ('other@x.test', 'Otro', 0, 1, ?)").run(now, now, now);
  DB.db.prepare("INSERT INTO grants (email, slug, role, created_at) VALUES ('admin@x.test', 'club', 'admin', ?), ('staff@x.test', 'club', 'editor', ?)").run(now, now);
  const cookies = {};
  for (const who of ['admin', 'staff', 'other']) {
    const sid = 's-' + who, exp = Math.floor(now / 1000) + 3600;
    DB.db.prepare('INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)').run(sid, who + '@x.test', now, exp * 1000);
    cookies[who] = 'hub_session=' + encodeURIComponent(`${sid}|${exp}|${await hmac(env, `${sid}|${exp}`)}`);
  }
  const call = async (who, method, path, body, raw = false) => {
    const headers = {};
    if (who) headers.cookie = cookies[who];
    let b;
    if (body instanceof URLSearchParams) { b = body.toString(); headers['content-type'] = 'application/x-www-form-urlencoded'; }
    else if (body !== undefined) { b = JSON.stringify(body); headers['content-type'] = 'application/json'; }
    const res = await worker.fetch(new Request('https://hub.test' + path, { method, headers, body: b, redirect: 'manual' }), env, { waitUntil() {} });
    if (raw) return res;
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text, location: res.headers.get('location'), headers: res.headers };
  };
  return { env, DB, call };
}
const form = o => new URLSearchParams(o);
const addPerson = (DB, name, extra = {}) => {
  const r = DB.db.prepare("INSERT INTO club_people (card_code, name, phone, email, staff_note, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(extra.code || C.token(18), name, extra.phone || '', extra.email || '', extra.note || '', Date.now());
  const id = Number(r.lastInsertRowid);
  for (const p of extra.programs || []) DB.db.prepare("INSERT INTO club_memberships (person_id, program_id, status, created_at) VALUES (?, ?, ?, ?)").run(id, p, extra.status || 'active', Date.now());
  return { id, code: DB.db.prepare('SELECT card_code FROM club_people WHERE id = ?').get(id).card_code };
};

// ---------- rules ----------
test('seeded badge colours all carry white text at 4.5:1 or better', () => {
  const { DB } = { DB: d1(HUB) };
  for (const p of DB.db.prepare('SELECT id, color FROM club_programs').all()) assert.ok(C.contrastOnWhite(p.color) >= 4.5, `${p.id} ${p.color} ${C.contrastOnWhite(p.color).toFixed(2)}`);
  // and every seeded cell starts "por confirmar"
  assert.equal(DB.db.prepare('SELECT COUNT(*) AS n FROM club_cells WHERE confirmed = 1').get().n, 0);
  assert.ok(DB.db.prepare("SELECT 1 FROM apps WHERE slug = 'club' AND section = 'hospitalidad' AND name = 'Club de beneficios' AND mode = 'internal'").get());
});

test('best value per benefit across programs, no stacking, source program kept', async () => {
  const DB = d1(HUB);
  const cat = { programs: DB.db.prepare('SELECT * FROM club_programs').all(), benefits: DB.db.prepare('SELECT * FROM club_benefits').all(), cells: DB.db.prepare('SELECT * FROM club_cells').all() };
  // Amigos y familia + Nivel 2 by spend.
  const eff = C.effectivePrograms({ programs: cat.programs, memberships: [{ program_id: 'amigos', status: 'active' }], spend: 12000 });
  assert.deepEqual(eff.programs.map(p => p.id), ['amigos', 'nivel-2']);
  const r = Object.fromEntries(C.resolve({ ...cat, programs: eff.programs, used: { recorridos: 1 } }).map(x => [x.benefit_id, x]));
  assert.equal(r.vino.value, 25); assert.equal(r.vino.program_id, 'amigos');
  assert.deepEqual(r.vino.others, [{ program: 'Nivel 2', value: 15, text: '' }]);
  assert.equal(r.restaurante.value, 10); assert.equal(r.restaurante.program_id, 'amigos', 'tie → the program listed first');
  assert.equal(r.recorridos.program_id, 'nivel-2'); assert.equal(r.recorridos.left, 3);
  assert.equal(r.eventos.value, 20);
  assert.ok(!r.copa, 'Nivel 1 copa is not inherited by Nivel 2');
  assert.match(C.staffHead(r.restaurante) + ' · ' + C.staffRule(r.restaurante), /^10% sobre toda la cuenta · Socio presente · hasta 4 acompañantes · no se combina/);
  assert.equal(C.guestPhrase(r.vino), '25% en vino para llevar, en la tienda de la bodega');
  // Empleados 30% beats Nivel 3 15%; Nivel 3 brings VIP.
  const e2 = C.effectivePrograms({ programs: cat.programs, memberships: [{ program_id: 'empleados', status: 'active' }], spend: 25000 });
  const r2 = Object.fromEntries(C.resolve({ ...cat, programs: e2.programs }).map(x => [x.benefit_id, x]));
  assert.equal(r2.restaurante.value, 30); assert.equal(r2.restaurante.program_id, 'empleados'); assert.ok(r2.vip);
});

test('purchase level: Nivel 1 from the first peso, invitation-only people without spend have no level, manual floor', () => {
  const programs = d1(HUB).db.prepare('SELECT * FROM club_programs').all();
  assert.equal(C.levelFromSpend(1, programs).id, 'nivel-1');
  assert.equal(C.levelFromSpend(9999.99, programs).id, 'nivel-1');
  assert.equal(C.levelFromSpend(10000, programs).id, 'nivel-2');
  assert.equal(C.levelFromSpend(20000, programs).id, 'nivel-3');
  assert.deepEqual(C.nextLevel(3600, programs, C.levelFromSpend(3600, programs)).missing, 6400);
  assert.equal(C.nextLevel(25000, programs, C.levelFromSpend(25000, programs)), null);
  assert.deepEqual(C.effectivePrograms({ programs, memberships: [{ program_id: 'novios', status: 'active' }], spend: 0 }).programs.map(p => p.id), ['novios']);
  assert.deepEqual(C.effectivePrograms({ programs, memberships: [], spend: 0 }).programs.map(p => p.id), ['nivel-1'], 'joined from a purchase link');
  assert.deepEqual(C.effectivePrograms({ programs, memberships: [{ program_id: 'pro-1', status: 'pending' }], spend: 0 }).programs, [], 'pending only: nothing yet');
  const f = C.effectivePrograms({ programs, memberships: [{ program_id: 'nivel-3', status: 'active' }], spend: 500 });
  assert.equal(f.level.id, 'nivel-3'); assert.equal(f.manualLevel, true);
});

test('novios paste and phone normalisation', () => {
  const { rows, errors } = C.parseNovios('Ana y Luis Pérez, 415 123 4567, ana@x.test, 17/05/2025\nMaría\tmaria@x.test\t2024-11-02\nSin datos\n\n');
  assert.equal(rows.length, 2); assert.equal(errors.length, 1);
  assert.deepEqual(rows[0], { name: 'Ana y Luis Pérez', phone: '524151234567', email: 'ana@x.test', wedding: '2025-05-17' });
  assert.equal(rows[1].wedding, '2024-11-02');
  assert.equal(C.normPhone('+52 1 415 123 4567'), '524151234567');
  assert.equal(C.normPhone('+1 (210) 555-0100'), '12105550100');
});

// ---------- permissions ----------
test('permissions: guest, staff and admin; staff cannot edit programs; no grant = no access', async () => {
  const { call } = await setup();
  const g = await call(null, 'GET', '/club/');
  assert.equal(g.status, 200); assert.match(g.text, /Entrar con Google/);
  assert.equal((await call(null, 'GET', '/club/api/boot')).status, 401);
  assert.equal((await call('other', 'GET', '/club/api/boot')).status, 403);
  assert.equal((await call('staff', 'GET', '/club/api/boot')).json.role, 'staff');
  assert.equal((await call('admin', 'GET', '/club/api/boot')).json.role, 'admin');
  for (const [m, path, body] of [['PUT', '/club/api/cell', { program_id: 'amigos', benefit_id: 'vino', value: 50 }], ['POST', '/club/api/programs', { name: 'X' }],
    ['PATCH', '/club/api/programs/amigos', { name: 'Y' }], ['POST', '/club/api/benefits', { name: 'B', kind: 'yes_no' }], ['PATCH', '/club/api/benefits/vino', { name: 'Z' }],
    ['POST', '/club/api/invites', { program_id: 'amigos' }], ['GET', '/club/api/invites'], ['POST', '/club/api/novios', { text: 'A, 4151234567' }], ['PUT', '/club/api/config', { milestone_every: 5 }]]) {
    const r = await call('staff', m, path, body);
    assert.equal(r.status, 403, `${m} ${path}`);
  }
  const ok = await call('admin', 'PUT', '/club/api/cell', { program_id: 'amigos', benefit_id: 'vino', value: 30, confirmed: true });
  assert.equal(ok.status, 200); assert.equal(ok.json.cell.value, 30); assert.equal(ok.json.cell.confirmed, 1);
  assert.equal((await call('admin', 'PATCH', '/club/api/programs/amigos', { color: '#f5f5f5' })).status, 400, 'too light for white text');
});

test('the public card shows only this person: no staff notes, no phones, nobody else; staff get the staff view', async () => {
  const { DB, call } = await setup();
  const ana = addPerson(DB, 'Ana López', { phone: '524151112222', note: 'Alérgica a nueces — SECRETO', programs: ['amigos'] });
  addPerson(DB, 'Beto Otro', { phone: '524153334444', programs: ['amigos'] });
  const r = await call(null, 'GET', '/c/' + ana.code);
  assert.equal(r.status, 200);
  assert.match(r.text, /Ana López/); assert.match(r.text, /Amigos y familia/); assert.match(r.text, /25% en vino para llevar/);
  assert.doesNotMatch(r.text, /SECRETO|nueces|Beto|4151112222|415 111/);
  assert.match(r.headers.get('cache-control'), /^private, max-age=/);
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
  const s = await call('staff', 'GET', '/c/' + ana.code);
  assert.equal(s.status, 303); assert.equal(s.location, '/club/#c/' + ana.code);
  assert.equal((await call('staff', 'GET', '/c/' + ana.code + '?invitado=1')).status, 200);
  assert.equal((await call('other', 'GET', '/c/' + ana.code)).status, 200, 'a Hub user without a club grant is a guest here');
  assert.equal((await call(null, 'GET', '/c/' + 'x'.repeat(24))).status, 404);
  // The staff API does show the note.
  const d = await call('staff', 'GET', '/club/api/person/' + ana.id);
  assert.match(d.json.person.staff_note, /SECRETO/);
  assert.equal((await call('staff', 'PATCH', '/club/api/person/' + ana.id, { vip: 1 })).status, 403, 'staff edit notes only');
  assert.equal((await call('staff', 'PATCH', '/club/api/person/' + ana.id, { staff_note: 'Mesa junto a la ventana' })).status, 200);
});

test('lost card: the same neutral answer whether or not the number exists; a request only for members', async () => {
  const { DB, call } = await setup();
  addPerson(DB, 'Ana López', { phone: '524151112222', programs: ['amigos'] });
  assert.equal((await call(null, 'GET', '/c/')).status, 200, 'the lost-card page opens');
  assert.equal((await call(null, 'POST', '/c/perdi', form({ phone: '12' }))).status, 400, 'a bad number shows the form again');
  const a = await call(null, 'POST', '/c/perdi', form({ phone: '415 111 2222' }));
  const b = await call(null, 'POST', '/c/perdi', form({ phone: '415 999 0000' }));
  assert.equal(a.status, 200); assert.equal(a.text, b.text);
  await call(null, 'POST', '/c/perdi', form({ phone: '4151112222' }));
  assert.equal(DB.db.prepare('SELECT COUNT(*) AS n FROM club_card_requests').get().n, 1);
  const hoy = await call('staff', 'GET', '/club/api/hoy');
  assert.equal(hoy.json.resend.length, 1);
  assert.match(decodeURIComponent(hoy.json.resend[0].wa), /^https:\/\/wa\.me\/524151112222\?text=Hola Ana, esta es tu tarjeta del club de Dos Búhos: https:\/\/hub\.test\/c\//);
});

// ---------- invitations ----------
test('invites: personal (one use), multi-use with max uses, expiry, revoke, approval queue', async () => {
  const { DB, call } = await setup();
  const mk = async b => (await call('admin', 'POST', '/club/api/invites', b)).json.invite;
  // Amigos y familia is personal-only: no group links. With an email or WhatsApp only that person gets the card.
  assert.equal((await call('admin', 'POST', '/club/api/invites', { program_id: 'amigos', kind: 'link', label: 'Para todos' })).status, 400);
  // Open single-use invite: no name, email or WhatsApp. First to sign up gets the card (and FF001), then it's dead; 14-day expiry.
  const open = await mk({ program_id: 'amigos', kind: 'personal' });
  assert.equal(open.max_uses, 1); assert.ok(open.expires_at > Date.now() + 13 * 864e5 && open.expires_at < Date.now() + 15 * 864e5);
  const otok = open.url.split('/c/i/')[1];
  const first = await call(null, 'POST', '/c/i/' + otok, form({ name: 'Prima Lupe', phone: '415 300 4000', email: 'lupe@correo.test', terms: '1' }));
  assert.equal(first.status, 303);
  assert.equal(DB.db.prepare("SELECT member_no FROM club_people WHERE name = 'Prima Lupe'").get().member_no, 'FF001');
  assert.match((await call(null, 'GET', first.location)).text, /Nº FF001/);
  assert.equal((await call(null, 'POST', '/c/i/' + otok, form({ name: 'Otro', phone: '415 300 4001', email: 'o@correo.test', terms: '1' }))).status, 410, 'single use');
  const fam = await mk({ program_id: 'amigos', kind: 'personal', name: 'Tía Carmen', phone: '415 222 3333', email: 'Carmen@Correo.test' });
  assert.match(fam.wa, /^https:\/\/wa\.me\/524152223333\?text=Hola%20T%C3%ADa%3A/);
  assert.equal(fam.max_uses, 1); assert.equal(fam.requires_approval, false);
  // The message to paste: welcome, the program's benefits, how to activate, how to use it.
  assert.match(fam.text, /bienvenida al club de Dos Búhos como parte de Amigos y familia/);
  assert.match(fam.text, /Tus beneficios:\n• .*restaurante/); assert.match(fam.text, /1\. Abre este enlace: https:\/\/hub\.test\/c\/i\//);
  if (process.env.SHOW_INVITE) console.log(fam.text);
  const tok = fam.url.split('/c/i/')[1];
  const formHtml = (await call(null, 'GET', '/c/i/' + tok)).text;
  assert.match(formHtml, /Hola, Tía/); assert.doesNotMatch(formHtml, /carmen@correo/i, 'the invited email is never shown');
  const bad = await call(null, 'POST', '/c/i/' + tok, form({ name: 'Tía Carmen', phone: '123', email: 'carmen@correo.test', terms: '1' }));
  assert.equal(bad.status, 400); assert.match(bad.text, /Revisa tu número/);
  const fwd = await call(null, 'POST', '/c/i/' + tok, form({ name: 'Amigo de Carmen', phone: '415 999 8888', email: 'otro@correo.test', terms: '1' }));
  assert.equal(fwd.status, 400); assert.match(fwd.text, /no coincide con la invitación/);
  assert.equal(DB.db.prepare("SELECT uses FROM club_invites WHERE token = ?").get(tok).uses, 0, 'a wrong email does not use up the invite');
  const ok = await call(null, 'POST', '/c/i/' + tok, form({ name: 'Tía Carmen', phone: '415 222 3333', email: ' carmen@CORREO.test ', terms: '1', bday: '3', bmonth: '7' }));
  assert.equal(ok.status, 303); assert.match(ok.location, /^\/c\/[A-Za-z0-9_-]{24}\?ok=nuevo$/);
  const p = DB.db.prepare("SELECT * FROM club_people WHERE name = 'Tía Carmen'").get();
  assert.equal(p.birthday, '07-03'); assert.equal(p.phone, '524152223333'); assert.equal(p.member_no, 'FF002', 'numbers go up within the prefix');
  // WhatsApp-only invite: only that number gets the card, and the email is still asked (for Notas del Viñedo).
  const wa = await mk({ program_id: 'amigos', kind: 'personal', name: 'Primo Juan', phone: '415 444 5555' });
  const wtok = wa.url.split('/c/i/')[1];
  const wform = (await call(null, 'GET', '/c/i/' + wtok)).text;
  assert.doesNotMatch(wform, /444 5555/, 'the invited number is never shown'); assert.match(wform, /Notas del Viñedo/);
  const wbad = await call(null, 'POST', '/c/i/' + wtok, form({ name: 'Otro', phone: '415 111 0000', email: 'x@correo.test', terms: '1' }));
  assert.equal(wbad.status, 400); assert.match(wbad.text, /WhatsApp no coincide/);
  const wnoemail = await call(null, 'POST', '/c/i/' + wtok, form({ name: 'Primo Juan', phone: '415 444 5555', terms: '1' }));
  assert.equal(wnoemail.status, 400); assert.match(wnoemail.text, /Escribe tu correo/);
  assert.equal((await call(null, 'POST', '/c/i/' + wtok, form({ name: 'Primo Juan', phone: '(415) 444-5555', email: 'juan@correo.test', terms: '1' }))).status, 303);
  assert.match((await call(null, 'GET', ok.location)).text, /25% en vino/);
  assert.match((await call(null, 'GET', '/c/i/' + tok)).text, /ya se usó/, 'one use only');
  assert.equal((await call(null, 'POST', '/c/i/' + tok, form({ name: 'Otra', phone: '4150000000', terms: '1' }))).status, 410);

  // Distributor link: needs approval (Profesionales default), max 2 uses.
  const dist = await mk({ program_id: 'pro-1', kind: 'link', label: 'Distribuidores 2026', max_uses: 2 });
  assert.equal(dist.requires_approval, true);
  const dtok = dist.url.split('/c/i/')[1];
  assert.match((await call(null, 'GET', '/c/i/' + dtok)).text, /A qué te dedicas/);
  assert.equal((await call(null, 'POST', '/c/i/' + dtok, form({ name: 'Dist Uno', phone: '4155550001', terms: '1' }))).status, 400, 'pro type required');
  const d1r = await call(null, 'POST', '/c/i/' + dtok, form({ name: 'Dist Uno', phone: '4155550001', terms: '1', pro_type: 'distribuidor' }));
  const card = await call(null, 'GET', d1r.location);
  assert.match(card.text, /en revisión/); assert.doesNotMatch(card.text, /Tus beneficios/);
  // Same number again: neutral answer, no second person, no card shown.
  const again = await call(null, 'POST', '/c/i/' + dtok, form({ name: 'Impostor', phone: '415 555 0001', terms: '1', pro_type: 'cliente' }));
  assert.equal(again.status, 200); assert.match(again.text, /Ya tienes tarjeta/); assert.doesNotMatch(again.text, /\/c\/[A-Za-z0-9_-]{24}/);
  assert.equal(DB.db.prepare("SELECT COUNT(*) AS n FROM club_people WHERE phone = '524155550001'").get().n, 1);
  assert.match((await call(null, 'GET', '/c/i/' + dtok)).text, /ya se usó/, 'max 2 uses reached');

  const hoyStaff = await call('staff', 'GET', '/club/api/hoy');
  assert.equal(hoyStaff.json.approvals.length, 0, 'approvals are for admins');
  const hoy = await call('admin', 'GET', '/club/api/hoy');
  assert.equal(hoy.json.approvals.length, 1); assert.equal(hoy.json.approvals[0].pro_type, 'Distribuidor');
  assert.equal((await call('staff', 'POST', `/club/api/membership/${hoy.json.approvals[0].id}/decide`, { approve: true })).status, 403);
  assert.equal((await call('admin', 'POST', `/club/api/membership/${hoy.json.approvals[0].id}/decide`, { approve: true, program_id: 'pro-2' })).status, 200);
  const after = await call(null, 'GET', d1r.location.split('?')[0]);
  assert.match(after.text, /Profesionales 2/); assert.match(after.text, /20% en vino/);

  // Expired and revoked links.
  const old = await mk({ program_id: 'novios', kind: 'link', label: 'Viejo', expires_days: 1 });
  DB.db.prepare('UPDATE club_invites SET expires_at = ? WHERE id = ?').run(Date.now() - 1000, old.id);
  assert.match((await call(null, 'GET', '/c/i/' + old.url.split('/c/i/')[1])).text, /ya venció/);
  const rev = await mk({ program_id: 'novios', kind: 'link', label: 'Cancelado' });
  await call('admin', 'POST', `/club/api/invites/${rev.id}/revoke`);
  assert.match((await call(null, 'GET', '/c/i/' + rev.url.split('/c/i/')[1])).text, /ya no está activa/);
  assert.ok(DB.db.prepare("SELECT COUNT(*) AS n FROM club_audit WHERE action = 'invite.create' AND actor = 'admin@x.test'").get().n >= 4);
});

// ---------- visits: counts, undo, lo trajo ----------
test('register a visit: counts decrement per person, cannot overspend, undo within 10 minutes only', async () => {
  const { DB, call } = await setup();
  const pro = addPerson(DB, 'Paola Tours', { programs: ['pro-1'] });
  const g = addPerson(DB, 'Gaby Nivel', { programs: [] });
  DB.db.prepare("INSERT INTO club_purchases (person_id, day, amount, channel, status, created_at) VALUES (?, ?, 12000, 'tienda', 'approved', ?)").run(g.id, C.today(), Date.now());
  let d = (await call('staff', 'GET', '/club/api/person/' + g.id)).json;
  const rec = d.benefits.find(b => b.benefit_id === 'recorridos');
  assert.equal(rec.left, 4); assert.equal(d.level.id, 'nivel-2');
  assert.match(d.benefits.find(b => b.benefit_id === 'restaurante').rule, /hasta 4 acompañantes/);
  const v = await call('staff', 'POST', `/club/api/person/${g.id}/visit`, { party_size: 3, benefits: [{ benefit_id: 'recorridos', qty: 3 }, { benefit_id: 'restaurante' }],
    parrot_check: 'A-1042', check_total: 2000, discount_total: 200, brought_by: pro.id, note: 'Mesa 4' });
  assert.equal(v.status, 200, v.text);
  d = (await call('staff', 'GET', '/club/api/person/' + g.id)).json;
  assert.equal(d.benefits.find(b => b.benefit_id === 'recorridos').left, 1);
  assert.equal(d.spend, 13800, 'paid = check − discount counts');
  assert.equal(d.visits[0].brought_by_name, 'Paola Tours'); assert.equal(d.visits[0].can_undo, true);
  const over = await call('staff', 'POST', `/club/api/person/${g.id}/visit`, { party_size: 2, benefits: [{ benefit_id: 'recorridos', qty: 2 }] });
  assert.equal(over.status, 400); assert.match(over.json.message, /solo quedan 1/);
  assert.equal((await call('staff', 'POST', `/club/api/person/${g.id}/visit`, { benefits: [{ benefit_id: 'vip' }] })).status, 400, 'Nivel 2 has no VIP');
  // Another staff member cannot undo it; the author can.
  DB.db.prepare("INSERT INTO grants (email, slug, role, created_at) VALUES ('other@x.test', 'club', 'viewer', 1)").run();
  assert.equal((await call('other', 'POST', `/club/api/visit/${v.json.id}/undo`)).status, 403);
  assert.equal((await call('staff', 'POST', `/club/api/visit/${v.json.id}/undo`)).status, 200);
  d = (await call('staff', 'GET', '/club/api/person/' + g.id)).json;
  assert.equal(d.benefits.find(b => b.benefit_id === 'recorridos').left, 4); assert.equal(d.spend, 12000);
  // After 10 minutes, no undo.
  const v2 = await call('staff', 'POST', `/club/api/person/${g.id}/visit`, { party_size: 2, benefits: [{ benefit_id: 'recorridos', qty: 2 }], brought_by: pro.id });
  DB.db.prepare('UPDATE club_visits SET created_at = ? WHERE id = ?').run(Date.now() - 11 * 60e3, v2.json.id);
  const late = await call('staff', 'POST', `/club/api/visit/${v2.json.id}/undo`);
  assert.equal(late.status, 400); assert.match(late.json.message, /10 minutos/);
  const res = (await call('staff', 'GET', '/club/api/resumen')).json;
  const pp = res.pros.find(x => x.id === pro.id);
  assert.equal(pp.people, 2); assert.equal(pp.visits, 1); assert.equal(pp.milestone.next, 200);
  assert.ok(DB.db.prepare("SELECT COUNT(*) AS n FROM club_audit WHERE action IN ('visit.add', 'visit.undo') AND actor = 'staff@x.test'").get().n >= 3);
});

// ---------- receipts and levels ----------
test('the card page script parses (inline JS in a template literal is easy to break)', async () => {
  const { DB, call } = await setup();
  const a = addPerson(DB, 'Ana JS', { programs: [] });
  const html = (await call(null, 'GET', `/c/${a.code}`)).text;
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.ok(scripts.length);
  for (const sc of scripts) new Function('return async () => {' + sc + '}');
});

test('"Sumar mi ticket": the scanned QR is kept once, per card; a second scan is recognized', async () => {
  const { DB, call } = await setup();
  const a = addPerson(DB, 'Ana QR', { programs: [] }), b = addPerson(DB, 'Beto QR', { programs: [] });
  const qr = 'https://factura.parrot.rest/abc123XYZ';
  assert.equal((await call(null, 'POST', `/c/${a.code}/ticket`, { qr })).status, 200);
  const again = await call(null, 'POST', `/c/${a.code}/ticket`, { qr });
  assert.equal(again.status, 409); assert.match(again.text, /ya está en tu tarjeta/);
  const other = await call(null, 'POST', `/c/${b.code}/ticket`, { qr });
  assert.equal(other.status, 409); assert.match(other.text, /otra tarjeta/);
  assert.equal((await call(null, 'POST', `/c/${a.code}/ticket`, { qr: 'x' })).status, 400);
  const card = await call(null, 'GET', `/c/${a.code}`);
  assert.match(card.text, /Ticket escaneado/); assert.match(card.text, /Sumar mi ticket/);
});

test('level from spend: visits + approved receipts + subscription charges; pending and rejected receipts do not count', async () => {
  const { DB, call } = await setup();
  const g = addPerson(DB, 'Rita Recibos', { programs: [] });
  const tiny = 'data:image/jpeg;base64,' + Buffer.from('fakejpeg').toString('base64');
  const up = await call(null, 'POST', `/c/${g.code}/compra`, { amount: 9000, day: C.today(), channel: 'tienda', photo: tiny });
  assert.equal(up.status, 200, up.text);
  assert.equal((await call(null, 'POST', `/c/${g.code}/compra`, { amount: 500, day: C.today(), channel: 'tienda' })).status, 400, 'photo required');
  DB.db.prepare("INSERT INTO club_sub_charges (key, person_id, day, amount, estimated, synced_at) VALUES ('1:1', ?, ?, 3600, 1, 1), ('1:0', ?, ?, 3600, 0, 1)").run(g.id, C.addDays(C.today(), -30), g.id, C.addDays(C.today(), -400));
  let card = await call(null, 'GET', `/c/${g.code}`);
  assert.match(card.text, /Nivel 1/); assert.match(card.text, /Te faltan <b>\$6,400<\/b> para Nivel 2/); assert.match(card.text, /en revisión/);
  const hoy = (await call('staff', 'GET', '/club/api/hoy')).json;
  assert.equal(hoy.receipts.length, 1);
  const photo = await call('staff', 'GET', `/club/api/photo/${hoy.receipts[0].id}`, undefined, true);
  assert.equal(photo.headers.get('content-type'), 'image/jpeg');
  assert.equal((await call(null, 'GET', `/club/api/photo/${hoy.receipts[0].id}`)).status, 401, 'photos are staff only');
  await call('staff', 'POST', `/club/api/purchase/${hoy.receipts[0].id}/decide`, { approve: true, amount: 8500 });
  card = await call(null, 'GET', `/c/${g.code}`);
  assert.match(card.text, /Nivel 2/); assert.match(card.text, /\$12,100 en compras/); assert.match(card.text, /suscripción estimada/);
  // A rejected receipt never counts.
  await call(null, 'POST', `/c/${g.code}/compra`, { amount: 50000, day: C.today(), channel: 'punto_externo', photo: tiny });
  const h2 = (await call('staff', 'GET', '/club/api/hoy')).json;
  await call('staff', 'POST', `/club/api/purchase/${h2.receipts[0].id}/decide`, { approve: false, reason: 'Ticket ilegible' });
  assert.equal((await call('staff', 'GET', '/club/api/person/' + g.id)).json.spend, 12100);
  assert.equal((await call('staff', 'GET', '/club/api/person/' + g.id)).json.level.id, 'nivel-2');
});

test('"Voy a ir" from the card shows on Hoy; the shift sees VIPs who checked in', async () => {
  const { DB, call } = await setup();
  const a = addPerson(DB, 'Ana López', { programs: ['amigos'] });
  const r = await call(null, 'POST', `/c/${a.code}/voy`, form({ day: C.today(), time: '14:00', party: '4', reservation_name: 'López' }));
  assert.equal(r.status, 303);
  let hoy = (await call('staff', 'GET', '/club/api/hoy')).json;
  assert.equal(hoy.announced.length, 1);
  assert.deepEqual([hoy.announced[0].name, hoy.announced[0].party_size, hoy.announced[0].time, hoy.announced[0].reservation_name, hoy.announced[0].programs[0].name], ['Ana López', 4, '14:00', 'López', 'Amigos y familia']);
  await call('staff', 'POST', `/club/api/person/${a.id}/visit`, { party_size: 4, benefits: [{ benefit_id: 'restaurante' }], check_total: 3000, discount_total: 300 });
  hoy = (await call('staff', 'GET', '/club/api/hoy')).json;
  assert.equal(hoy.announced[0].here, true); assert.equal(hoy.vip_now[0].name, 'Ana López');
  assert.equal(DB.db.prepare('SELECT announcement_id FROM club_visits').get().announcement_id, hoy.announced[0].id);
});

test('moves between programs are admin-only, need a reason, and are audited', async () => {
  const { DB, call } = await setup();
  const p = addPerson(DB, 'Pepe Pro', { programs: ['pro-1'] });
  assert.equal((await call('staff', 'POST', `/club/api/person/${p.id}/move`, { from_program: 'pro-1', to_program: 'pro-2', reason: 'x' })).status, 403);
  assert.equal((await call('admin', 'POST', `/club/api/person/${p.id}/move`, { from_program: 'pro-1', to_program: 'pro-2' })).status, 400);
  assert.equal((await call('admin', 'POST', `/club/api/person/${p.id}/move`, { from_program: 'pro-1', to_program: 'pro-2', reason: 'Trajo 3 bodas en 2026' })).status, 200);
  const d = (await call('admin', 'GET', '/club/api/person/' + p.id)).json;
  assert.deepEqual(d.programs.map(x => x.id), ['pro-2']);
  assert.equal(d.moves[0].detail.reason, 'Trajo 3 bodas en 2026');
});

test('novios bulk add: creates people once, adds the program, gives a WhatsApp link per couple', async () => {
  const { DB, call } = await setup();
  addPerson(DB, 'Ya Existía', { phone: '524157778888' });
  const r = await call('admin', 'POST', '/club/api/novios', { text: 'Ana y Luis, 415 123 4567, ana@x.test, 2025-05-17\nYa Existía, 4157778888\nMal' });
  assert.equal(r.json.created, 1); assert.equal(r.json.existing, 1); assert.equal(r.json.errors.length, 1);
  const list = (await call('admin', 'GET', '/club/api/novios')).json.people;
  assert.equal(list.length, 2);
  assert.ok(list.every(x => x.wa.startsWith('https://wa.me/52')));
  await call('admin', 'POST', `/club/api/person/${list[0].id}/sent`);
  assert.ok((await call('admin', 'GET', '/club/api/novios')).json.people.some(x => x.card_sent_at));
});

// ---------- the wine club ----------
test('wine club sync: match by email or phone, founders get Fundadores, charges (exact and estimated), merged skipped', async () => {
  const { DB, env, call } = await setup();
  const W = d1(WC);
  const day = C.today(), recent = C.addDays(day, -20), old = C.addDays(day, -500);
  W.db.exec(`INSERT INTO stripe_products (product_id, name, club_id) VALUES ('prod_b', 'Bronce', 2), ('prod_f', 'Fundadores', 1);
    INSERT INTO members (id, name, email, phone) VALUES (1, 'Socia Bronce', 'BRONCE@x.test', NULL), (2, 'Socio Fundador', NULL, '415 444 5555'), (3, 'Duplicado', 'dup@x.test', NULL), (4, 'Ex socio', 'ex@x.test', NULL);
    UPDATE members SET merged_into = 1 WHERE id = 3;
    INSERT INTO subscriptions (id, member_id, stripe_product_id, price_amount, status, start_date) VALUES (10, 1, 'prod_b', 360000, 'active', '2025-01-01'), (20, 2, 'prod_f', 300000, 'active', '2024-01-01'),
      (30, 3, 'prod_b', 360000, 'active', '2025-01-01'), (40, 4, 'prod_b', 360000, 'canceled', '2023-01-01');
    INSERT INTO fulfillments (subscription_id, k, paid_on, paid_amount, stripe_invoice_id) VALUES (10, 1, '${recent}', 360000, 'in_1'), (10, 0, '${old}', 360000, 'in_0'), (20, 5, '${recent}', NULL, 'in_2'), (30, 1, '${recent}', 360000, 'in_3'), (40, 9, '${old}', 360000, 'in_4');
    INSERT INTO fulfillments (subscription_id, k, status, done_on) VALUES (20, 4, 'delivered', '${C.addDays(day, -100)}');`);
  const existing = addPerson(DB, 'Socia B', { email: 'bronce@x.test', programs: ['amigos'] });
  assert.deepEqual(await syncWineclub(env), { ok: true, skipped: true, message: 'Sin conexión a la base del club de vinos (WINECLUB_DB).' });
  env.WINECLUB_DB = W;
  const r = await syncWineclub(env);
  assert.equal(r.members, 2); assert.equal(r.created, 1); assert.equal(r.matched, 1); assert.equal(r.founders, 1); assert.equal(r.charges, 3); assert.equal(r.estimated, 2);
  assert.equal(DB.db.prepare('SELECT wineclub_member_id FROM club_people WHERE id = ?').get(existing.id).wineclub_member_id, 1);
  assert.equal(DB.db.prepare("SELECT COUNT(*) AS n FROM club_people WHERE name = 'Duplicado' OR name = 'Ex socio'").get().n, 0);
  const f = DB.db.prepare("SELECT * FROM club_people WHERE wineclub_member_id = 2").get();
  assert.equal(f.phone, '524154445555'); assert.equal(f.source, 'wineclub');
  const fd = (await call('staff', 'GET', '/club/api/person/' + f.id)).json;
  assert.deepEqual(fd.programs.map(p => p.id), ['fundadores', 'nivel-2'], 'founder at $3,000 a quarter = $12,000/yr commitment');
  assert.equal(fd.spend, 6000); assert.equal(fd.spend_estimated, 6000);
  assert.equal((await call('staff', 'GET', '/club/api/person/' + existing.id)).json.spend, 3600);
  // Re-sync is idempotent; when the founder cancels, Fundadores ends.
  await syncWineclub(env);
  assert.equal(DB.db.prepare('SELECT COUNT(*) AS n FROM club_sub_charges').get().n, 3);
  W.db.exec("UPDATE subscriptions SET status = 'canceled', ended_on = '2020-01-01' WHERE id = 20");
  const r3 = await syncWineclub(env);
  assert.equal(r3.ended, 1);
  assert.deepEqual((await call('staff', 'GET', '/club/api/person/' + f.id)).json.programs.map(p => p.id), ['nivel-1']);
});

test('an active Círculo subscriber is placed by the higher of 12-month spend and the annual commitment', async () => {
  const programs = d1(HUB).db.prepare('SELECT * FROM club_programs').all();
  const e = C.effectivePrograms({ programs, memberships: [], spend: 3600, commitment: 14400 });
  assert.equal(e.level.id, 'nivel-2'); assert.equal(e.bySubscription, true);
  assert.equal(C.nextLevel(e.basis, programs, e.level).missing, 5600);
  const e2 = C.effectivePrograms({ programs, memberships: [], spend: 21000, commitment: 14400 });
  assert.equal(e2.level.id, 'nivel-3'); assert.equal(e2.bySubscription, false, 'spend set it');
  const e3 = C.effectivePrograms({ programs, memberships: [], spend: 12000, commitment: 14400 });
  assert.equal(e3.level.id, 'nivel-2'); assert.equal(e3.bySubscription, false, 'same level either way');

  const { DB, env, call } = await setup();
  const W = d1(WC);
  const day = C.today();
  // Bronce: quarterly in Stripe (month × 3) at $3,600, joined last month: one charge paid. Monthly Oro by club cadence only.
  W.db.exec(`INSERT INTO stripe_products (product_id, name, club_id) VALUES ('prod_b', 'Bronce', 2), ('prod_o', 'Oro', 4);
    INSERT INTO members (id, name, email) VALUES (1, 'Nueva Bronce', 'nb@x.test'), (2, 'Oro Mensual', 'oro@x.test'), (3, 'Bronce Cancelado', 'bc@x.test');
    INSERT INTO subscriptions (id, member_id, stripe_product_id, price_amount, billing_interval, billing_interval_count, status, start_date) VALUES
      (1, 1, 'prod_b', 360000, 'month', 3, 'active', '${C.addDays(day, -30)}'), (2, 2, 'prod_o', 250000, NULL, NULL, 'active', '${C.addDays(day, -10)}'),
      (3, 3, 'prod_b', 360000, 'month', 3, 'canceled', '${C.addDays(day, -200)}');
    INSERT INTO fulfillments (subscription_id, k, paid_on, paid_amount, stripe_invoice_id) VALUES (1, 0, '${C.addDays(day, -30)}', 360000, 'in_1'), (3, 0, '${C.addDays(day, -200)}', 360000, 'in_3');`);
  env.WINECLUB_DB = W;
  await syncWineclub(env);
  const id = n => DB.db.prepare('SELECT id, card_code, sub_commitment FROM club_people WHERE name = ?').get(n);
  const nb = id('Nueva Bronce');
  assert.equal(nb.sub_commitment, 14400);
  const card = await call(null, 'GET', '/c/' + nb.card_code);
  assert.match(card.text, /Nivel 2 · por tu suscripción/); assert.match(card.text, /15% en vino/);
  assert.match(card.text, /Te faltan <b>\$5,600<\/b> para Nivel 3/);
  assert.equal((await call('staff', 'GET', '/club/api/person/' + nb.id)).json.by_subscription, true);
  assert.equal(id('Oro Mensual').sub_commitment, 30000);
  assert.match((await call(null, 'GET', '/c/' + id('Oro Mensual').card_code)).text, /Nivel 3 · por tu suscripción/);
  // Cancelled: only the real spend counts.
  const bc = id('Bronce Cancelado');
  assert.equal(bc.sub_commitment, 0);
  assert.doesNotMatch((await call(null, 'GET', '/c/' + bc.card_code)).text, /por tu suscripción/);
  // When the subscription ends, the next sync drops the commitment.
  W.db.exec("UPDATE subscriptions SET status = 'canceled', ended_on = '2020-01-01' WHERE id = 1");
  await syncWineclub(env);
  assert.equal(id('Nueva Bronce').sub_commitment, 0);
  assert.match((await call(null, 'GET', '/c/' + nb.card_code)).text, /<h2>Nivel 1<\/h2>/);
});

// ---------- Socios, vigencia, pagos, preguntas (Join It parity) ----------
test('months add and renew: end-of-month clamps, renewal counts from expiry when still running', () => {
  assert.equal(C.addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(C.addMonths('2026-11-04', 12), '2027-11-04');
  assert.equal(C.renewTo('2026-12-01', 12, '2026-11-04'), '2027-12-01', 'still running → from its expiry');
  assert.equal(C.renewTo('2026-10-01', 12, '2026-11-04'), '2027-11-04', 'already expired → from today');
  assert.equal(C.renewTo('', 0, '2026-11-04'), '', 'no duration → no expiry');
  assert.deepEqual(C.fieldValue({ kind: 'choice', options: 'A\nB', label: 'X' }, 'C'), ['', 'Elige una opción: X']);
  assert.deepEqual(C.fieldValue({ kind: 'yes_no', label: 'X' }, 'Sí'), ['Sí', '']);
  assert.deepEqual(C.fieldValue({ kind: 'text', label: 'X', required: 1 }, ' '), ['', 'Responde: X']);
});

test('expired membership: benefits stop at the door and on the card, filters find it, renewal with payment brings it back', async () => {
  const { DB, call } = await setup();
  const day = C.today();
  const ana = addPerson(DB, 'Ana López', { phone: '524151112222', programs: ['amigos'] });
  DB.db.prepare('UPDATE club_memberships SET expires_on = ? WHERE person_id = ?').run(C.addDays(day, -3), ana.id);
  const d = (await call('staff', 'GET', '/club/api/person/' + ana.id)).json;
  assert.equal(d.expired.length, 1);
  assert.ok(!d.programs.some(p => p.id === 'amigos'), 'Amigos y familia no longer applies');
  assert.ok(!d.benefits.some(b => b.program_id === 'amigos'));
  const card = (await call(null, 'GET', '/c/' + ana.code)).text;
  assert.match(card, /venció el/); assert.doesNotMatch(card, /25% en vino para llevar/);
  const venc = (await call('staff', 'GET', '/club/api/members?estado=vencidos')).json;
  assert.equal(venc.counts.vencidos, 1); assert.deepEqual(venc.people.map(p => p.id), [ana.id]);
  // staff can't take money or renew
  assert.equal((await call('staff', 'POST', `/club/api/person/${ana.id}/payment`, { amount: 500, program_id: 'amigos', extend: true })).status, 403);
  DB.db.prepare("UPDATE club_programs SET duration_months = 12, fee_mxn = 500 WHERE id = 'amigos'").run();
  const pay = await call('admin', 'POST', `/club/api/person/${ana.id}/payment`, { amount: 500, method: 'efectivo', program_id: 'amigos', extend: true });
  assert.equal(pay.status, 200); assert.equal(pay.json.extended_to, C.addMonths(day, 12), 'expired → a year from today');
  const d2 = (await call('admin', 'GET', '/club/api/person/' + ana.id)).json;
  assert.equal(d2.expired.length, 0); assert.equal(d2.valid_until, C.addMonths(day, 12));
  assert.ok(d2.programs.some(p => p.id === 'amigos'));
  assert.equal(d2.payments.length, 1); assert.equal(d2.payments[0].extended_to, C.addMonths(day, 12));
  assert.match((await call(null, 'GET', '/c/' + ana.code)).text, /Vigente hasta el/);
  // a fee is not a purchase: the level doesn't move
  assert.equal(d2.spend, 0);
  // void keeps the row
  assert.equal((await call('admin', 'POST', `/club/api/payment/${d2.payments[0].id}/void`)).status, 200);
  assert.ok((await call('admin', 'GET', '/club/api/person/' + ana.id)).json.payments[0].voided_at);
});

test('new members get the program duration; wine club members follow Stripe', async () => {
  const { DB, call } = await setup();
  DB.db.prepare("UPDATE club_programs SET duration_months = 6 WHERE id = 'amigos'").run();
  const r = await call('admin', 'POST', '/club/api/people', { name: 'Beto Ruiz', phone: '415 222 3333', program_id: 'amigos' });
  assert.equal(r.status, 200);
  assert.equal(DB.db.prepare('SELECT expires_on FROM club_memberships WHERE person_id = ?').get(r.json.id).expires_on, C.addMonths(C.today(), 6));
  const none = await call('admin', 'POST', '/club/api/people', { name: 'Caro Díaz', email: 'caro@x.test', program_id: 'amigos', expires_on: '' });
  assert.equal(DB.db.prepare('SELECT expires_on FROM club_memberships WHERE person_id = ?').get(none.json.id).expires_on, '', 'explicit “sin vencimiento”');
  const dup = await call('admin', 'POST', '/club/api/people', { name: 'Beto otra vez', phone: '4152223333', program_id: 'amigos' });
  assert.equal(dup.status, 409); assert.equal(dup.json.id, r.json.id);
  assert.equal((await call('admin', 'POST', '/club/api/people', { name: 'Sin contacto', program_id: 'amigos' })).status, 400);
  assert.equal((await call('admin', 'POST', '/club/api/people', { name: 'Nivel', phone: '4159998888', program_id: 'nivel-2' })).status, 400, 'purchase levels are automatic');
  assert.equal((await call('staff', 'POST', '/club/api/people', { name: 'X', phone: '4159998887', program_id: 'amigos' })).status, 403);
  const { addMembership } = await import('../src/club-data.js');
  const p = addPerson(DB, 'Socio Círculo', { phone: '524150001111' });
  const env2 = { DB };
  await addMembership(env2, p.id, 'amigos', { source: 'wineclub' });
  assert.equal(DB.db.prepare('SELECT expires_on FROM club_memberships WHERE person_id = ?').get(p.id).expires_on, '');
});

test('questions: required ones block sign-up, staff-only ones never reach the guest, answers export', async () => {
  const { DB, call } = await setup();
  const q1 = (await call('admin', 'POST', '/club/api/fields', { label: '¿Cómo nos conociste?', kind: 'choice', options: 'Instagram\nUn amigo\nHotel', required: true, program_id: 'amigos' })).json.id;
  const q2 = (await call('admin', 'POST', '/club/api/fields', { label: 'Recomendado por', kind: 'text', staff_only: true })).json.id;
  assert.equal((await call('admin', 'POST', '/club/api/fields', { label: 'Mala', kind: 'choice', options: 'Solo una' })).status, 400);
  assert.equal((await call('staff', 'POST', '/club/api/fields', { label: 'X' })).status, 403);
  const inv = (await call('admin', 'POST', '/club/api/invites', { program_id: 'amigos', kind: 'personal', name: 'Dana Pérez', email: 'dana@x.test' })).json.invite;
  const tok = inv.url.split('/c/i/')[1];
  const pageHtml = (await call(null, 'GET', '/c/i/' + tok)).text;
  assert.match(pageHtml, /Cómo nos conociste/); assert.doesNotMatch(pageHtml, /Recomendado por/);
  const base = { name: 'Dana Pérez', phone: '4153334444', email: 'dana@x.test', terms: '1' };
  const bad = await call(null, 'POST', '/c/i/' + tok, form(base));
  assert.equal(bad.status, 400); assert.match(bad.text, /Elige una opción|Responde/);
  const ok = await call(null, 'POST', '/c/i/' + tok, form({ ...base, ['f_' + q1]: 'Hotel' }));
  assert.equal(ok.status, 303);
  const pid = DB.db.prepare("SELECT id FROM club_people WHERE phone = '524153334444'").get().id;
  assert.equal(DB.db.prepare('SELECT value FROM club_field_values WHERE person_id = ? AND field_id = ?').get(pid, q1).value, 'Hotel');
  assert.equal((await call('admin', 'PUT', `/club/api/person/${pid}/fields`, { values: { [q2]: 'Rosewood' } })).status, 200);
  const csv = await call('admin', 'GET', '/club/api/members.csv');
  assert.equal(csv.status, 200); assert.match(csv.headers.get('content-type'), /text\/csv/);
  assert.match(csv.text, /Cómo nos conociste/); assert.match(csv.text, /Dana Pérez/); assert.match(csv.text, /Rosewood/);
  const code = DB.db.prepare('SELECT card_code FROM club_people WHERE id = ?').get(pid).card_code;
  assert.ok(!csv.text.includes(code), 'card links (credentials) are never exported');
  assert.equal((await call('staff', 'GET', '/club/api/members.csv')).status, 403);
  // the guest card never shows answers or contact details; "Mis datos" only adds or replaces
  const card = (await call(null, 'GET', '/c/' + code)).text;
  assert.doesNotMatch(card, /Rosewood|Recomendado por|4153334444|415 333|<option selected>Hotel/);
  assert.match(card, /Mis datos/);
  assert.equal((await call(null, 'POST', `/c/${code}/datos`, form({ email: 'dana@x.test', bday: '9', bmonth: '3', ['f_' + q1]: '' }))).status, 303);
  const row = DB.db.prepare('SELECT email, birthday FROM club_people WHERE id = ?').get(pid);
  assert.deepEqual({ ...row }, { email: 'dana@x.test', birthday: '03-09' });
  assert.equal(DB.db.prepare('SELECT value FROM club_field_values WHERE person_id = ? AND field_id = ?').get(pid, q1).value, 'Hotel', 'blank keeps the answer');
  assert.doesNotMatch((await call(null, 'GET', '/c/' + code)).text, /dana@x\.test/);
});

test('Socios: counts, search, sort and paging', async () => {
  const { DB, call } = await setup();
  for (let i = 0; i < 55; i++) addPerson(DB, `Persona ${String(i).padStart(2, '0')}`, { phone: '52415000' + String(1000 + i), programs: ['amigos'] });
  const blocked = addPerson(DB, 'Zeta Bloqueada', { phone: '524159990000', programs: ['amigos'] });
  DB.db.prepare("UPDATE club_people SET status = 'blocked' WHERE id = ?").run(blocked.id);
  const r = (await call('staff', 'GET', '/club/api/members?orden=nombre')).json;
  assert.equal(r.total, 56); assert.equal(r.people.length, 50); assert.equal(r.next, 50);
  assert.equal(r.people[0].name, 'Persona 00'); assert.equal(r.counts.bloqueados, 1);
  const more = (await call('staff', 'GET', '/club/api/members?orden=nombre&desde=50')).json;
  assert.equal(more.people.length, 6); assert.equal(more.next, null);
  assert.deepEqual((await call('staff', 'GET', '/club/api/members?q=1042')).json.people.map(p => p.name), ['Persona 42']);
  assert.deepEqual((await call('staff', 'GET', '/club/api/members?estado=bloqueados')).json.people.map(p => p.name), ['Zeta Bloqueada']);
  assert.equal((await call('staff', 'GET', '/club/api/members?programa=empleados')).json.total, 0);
});

test('membership types: only launched programs apply on cards and take invitations', async () => {
  const { DB, call } = await setup({ launchAll: false });
  assert.deepEqual(DB.db.prepare('SELECT id FROM club_programs WHERE launched = 1 ORDER BY id').all().map(r => r.id), ['amigos', 'fundadores']);
  const r = await call('admin', 'POST', '/club/api/invites', { program_id: 'empleados', kind: 'personal' });
  assert.equal(r.status, 400); assert.match(r.json.message || r.text, /no está lanzado/);
  assert.equal((await call('admin', 'PATCH', '/club/api/programs/empleados', { launched: true })).status, 200);
  assert.equal((await call('admin', 'POST', '/club/api/invites', { program_id: 'empleados', kind: 'personal' })).status, 200);
});

test('Sumar mi ticket: only cards that earn a purchase level; invitation-only cards neither show it nor accept tickets', async () => {
  const { DB, call } = await setup();
  const fam = addPerson(DB, 'Solo Amigos', { phone: '524150001111', programs: ['amigos'] });
  const card = await call(null, 'GET', '/c/' + fam.code);
  assert.doesNotMatch(card.text, /id="ticket"/); assert.match(card.text, /Tarjeta en vivo/); assert.match(card.text, /mc-feather/);
  assert.equal((await call(null, 'POST', '/c/' + fam.code + '/ticket', { qr: 'https://factura.example/123456' })).status, 403);
});

test('Regalos: off until an admin turns them on; only the chosen programs; one redemption with a code; undo brings it back', async () => {
  const { DB, call } = await setup();
  const eq = addPerson(DB, 'Ana Equipo', { phone: '524150002222', programs: ['empleados'] });
  const fam = addPerson(DB, 'Beto Amigo', { phone: '524150003333', programs: ['amigos'] });
  const tour = DB.db.prepare("SELECT id FROM club_gifts WHERE name = 'Tour y cata para 2'").get().id;
  // Seeded switched off: nothing on the card.
  assert.doesNotMatch((await call(null, 'GET', '/c/' + eq.code)).text, /data-gift=/); assert.match((await call(null, 'GET', '/c/' + eq.code)).text, /Vuelve a esta sección de vez en cuando/);
  assert.equal((await call(null, 'POST', `/c/${eq.code}/regalo/${tour}`, form({}))).location, `/c/${eq.code}?ok=regalo_no`);
  // Staff can't switch it on; the admin can.
  assert.equal((await call('staff', 'PATCH', '/club/api/gifts/' + tour, { active: true })).status, 403);
  assert.equal((await call('admin', 'PATCH', '/club/api/gifts/' + tour, { active: true })).status, 200);
  const card = await call(null, 'GET', '/c/' + eq.code);
  assert.match(card.text, /Tus regalos/); assert.match(card.text, /Tour y cata para 2/); assert.match(card.text, /si no lo usas, se pierde/); assert.match(card.text, />Canjear</); assert.match(card.text, /id="bell"/);
  assert.doesNotMatch((await call(null, 'GET', '/c/' + fam.code)).text, /data-gift=/);
  // Redeem: a code shows on the card, the gift leaves the list, a second try is refused.
  assert.equal((await call(null, 'POST', `/c/${eq.code}/regalo/${tour}`, form({}))).location, `/c/${eq.code}?ok=regalo`);
  const after = await call(null, 'GET', '/c/' + eq.code + '?ok=regalo');
  const code = after.text.match(/class="k">(R-[A-Z0-9]{4})</)[1];
  // The tour can be given away: the code stays on the card with a WhatsApp link until the semester ends, and the next one waits.
  assert.match(after.text, /Mandarlo por WhatsApp/); assert.match(after.text, /wa\.me\/\?text=/); assert.match(after.text, /el siguiente, desde el/);
  assert.doesNotMatch(after.text, /data-gift=/);
  assert.equal((await call(null, 'POST', `/c/${eq.code}/regalo/${tour}`, form({}))).location, `/c/${eq.code}?ok=regalo_no`);
  assert.equal(DB.db.prepare('SELECT COUNT(*) AS n FROM club_gift_redemptions').get().n, 1);
  // Front desk looks the code up (any staff); the admin sees it in the list and can undo it.
  const look = await call('staff', 'GET', '/club/api/gifts/code?q=' + code.slice(2).toLowerCase());
  assert.equal(look.json.redemption.name, 'Ana Equipo');
  assert.equal(look.json.redemption.expires.slice(5), C.today().slice(5, 7) <= '06' ? '06-30' : '12-31');
  // Front desk marks it used once; then it leaves the card and can't be used again.
  assert.equal((await call('staff', 'POST', `/club/api/gifts/redemption/${look.json.redemption.id}/used`)).status, 200);
  assert.equal((await call('staff', 'POST', `/club/api/gifts/redemption/${look.json.redemption.id}/used`)).status, 400);
  assert.doesNotMatch((await call(null, 'GET', '/c/' + eq.code)).text, /Mandarlo por WhatsApp/);
  const list = await call('admin', 'GET', '/club/api/gifts');
  assert.equal(list.json.gifts.find(g => g.id === tour).redeemed, 1);
  assert.equal((await call('staff', 'POST', `/club/api/gifts/redemption/${list.json.redemptions[0].id}/undo`)).status, 403);
  assert.equal((await call('admin', 'POST', `/club/api/gifts/redemption/${list.json.redemptions[0].id}/undo`)).status, 200);
  assert.match((await call(null, 'GET', '/c/' + eq.code)).text, new RegExp(`data-gift="${tour}"`));
});

test('Regalos: birthday gift only in the birthday month; no birthday asks for it; custom gifts with an end date', async () => {
  const { DB, call } = await setup();
  const month = C.today().slice(5, 7), other = String((Number(month) % 12) + 1).padStart(2, '0');
  const now = addPerson(DB, 'Cumple Hoy', { programs: ['empleados'] });
  const later = addPerson(DB, 'Cumple Luego', { programs: ['empleados'] });
  const none = addPerson(DB, 'Sin Fecha', { programs: ['empleados'] });
  DB.db.prepare('UPDATE club_people SET birthday = ? WHERE id = ?').run(month + '-15', now.id);
  DB.db.prepare('UPDATE club_people SET birthday = ? WHERE id = ?').run(other + '-15', later.id);
  const bday = DB.db.prepare("SELECT id FROM club_gifts WHERE kind = 'cumple'").get().id;
  await call('admin', 'PATCH', '/club/api/gifts/' + bday, { active: true });
  assert.match((await call(null, 'GET', '/c/' + now.code)).text, /Botella de cumpleaños/);
  assert.doesNotMatch((await call(null, 'GET', '/c/' + later.code)).text, /data-gift=/);
  assert.match((await call(null, 'GET', '/c/' + none.code)).text, /agrega tu fecha/);
  assert.match((await call(null, 'GET', '/c/' + now.code)).text, /Mosaico Tinto o Mosaico Blanco/);
  await call(null, 'POST', `/c/${now.code}/regalo/${bday}`, form({}));
  assert.equal(DB.db.prepare('SELECT period FROM club_gift_redemptions').get().period, C.today().slice(0, 4));
  const bc = await call(null, 'GET', '/c/' + now.code);
  assert.match(bc.text, /Regalo canjeado/); assert.doesNotMatch(bc.text, /Mandarlo por WhatsApp/); assert.match(bc.text, /Ya canjeados/);
  // A custom gift: needs recipients before it can be switched on; an end date in the past hides it.
  const bad = await call('admin', 'POST', '/club/api/gifts', { name: '' });
  assert.equal(bad.status, 400);
  const mk = await call('admin', 'POST', '/club/api/gifts', { name: 'Vendimia en familia', kind: 'unico', program_ids: [] });
  assert.equal((await call('admin', 'PATCH', '/club/api/gifts/' + mk.json.id, { active: true })).status, 400);
  await call('admin', 'PATCH', '/club/api/gifts/' + mk.json.id, { program_ids: ['empleados', 'nope'], active: true });
  assert.deepEqual((await call('admin', 'GET', '/club/api/gifts')).json.gifts.find(g => g.id === mk.json.id).program_ids, ['empleados']);
  assert.match((await call(null, 'GET', '/c/' + later.code)).text, /Vendimia en familia/);
  await call('admin', 'PATCH', '/club/api/gifts/' + mk.json.id, { valid_until: C.addDays(C.today(), -1) });
  assert.doesNotMatch((await call(null, 'GET', '/c/' + later.code)).text, /Vendimia en familia/);
});

test('Mis datos: name and WhatsApp changes wait for an admin; email changes at once', async () => {
  const { DB, call } = await setup();
  const p = addPerson(DB, 'Ana Original', { phone: '524150004444', programs: ['amigos'] });
  const r = await call(null, 'POST', `/c/${p.code}/datos`, form({ name: 'Ana Nueva', phone: '415 000 5555', email: 'ana@x.test' }));
  assert.equal(r.location, `/c/${p.code}?ok=cambio`);
  const row = DB.db.prepare('SELECT name, phone, email FROM club_people WHERE id = ?').get(p.id);
  assert.equal(row.name, 'Ana Original'); assert.equal(row.phone, '524150004444'); assert.equal(row.email, 'ana@x.test');
  assert.match((await call(null, 'GET', `/c/${p.code}`)).text, /Cambio en revisión/);
  const hoy = await call('admin', 'GET', '/club/api/hoy');
  assert.equal(hoy.json.changes.length, 1); assert.equal(hoy.json.changes[0].new_name, 'Ana Nueva');
  assert.equal((await call('staff', 'GET', '/club/api/hoy')).json.changes.length, 0);
  assert.equal((await call('staff', 'POST', `/club/api/change/${hoy.json.changes[0].id}/decide`, { approve: true })).status, 403);
  assert.equal((await call('admin', 'POST', `/club/api/change/${hoy.json.changes[0].id}/decide`, { approve: true })).status, 200);
  const after = DB.db.prepare('SELECT name, phone FROM club_people WHERE id = ?').get(p.id);
  assert.equal(after.name, 'Ana Nueva'); assert.equal(after.phone, '524150005555');
});
