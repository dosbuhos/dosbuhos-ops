// Regalos: one-time gifts members redeem from their card in front of staff. Shared by the card (club-public.js)
// and the staff API (club.js). A redemption gets a short code front desk types into the Parrot check.
import * as C from './club-core.js';
import { clubAudit } from './club-data.js';

export const GIFT_KINDS = { cumple: 'Cumpleaños (en su mes, una vez al año)', semestral: 'Cada semestre (ene–jun, jul–dic); si no se usa, se pierde', unico: 'Una sola vez' };
// Semester of a day: '2027-1' (Jan–Jun) or '2027-2' (Jul–Dec), and its last day.
export const semester = day => day.slice(0, 4) + (day.slice(5, 7) <= '06' ? '-1' : '-2');
export const semesterEnd = day => day.slice(0, 4) + (day.slice(5, 7) <= '06' ? '-06-30' : '-12-31');
// When a code stops being valid: birthday codes at the end of the month, semester codes at the end of the semester,
// one-time codes after 60 days (or the gift's end date if sooner).
export function codeExpires(r) {
  const d = C.today(r.redeemed_at);
  if (r.kind === 'semestral') return semesterEnd(d);
  if (r.kind === 'cumple') return C.addDays(C.addDays(d.slice(0, 8) + '01', 32).slice(0, 8) + '01', -1); // end of the month
  const e = C.addDays(d, 60);
  return r.valid_until && r.valid_until < e ? r.valid_until : e;
}
// How long a code redeemed in front of staff can be reopened from the card.
export const SHOW_CODE_MS = 15 * 60 * 1000; // a code redeemed in front of staff can be reopened for 15 minutes, then it's gone
const CODE_CHARS = 'ACDEFGHJKMNPQRTUVWXY34679'; // no 0/O, 1/I/L, 2/Z, 5/S, 8/B

const progIds = g => { try { const a = JSON.parse(g.program_ids || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };
export const giftOut = (g, counts = {}) => ({ ...g, program_ids: progIds(g), active: !!g.active, archived: !!g.archived, giftable: !!g.giftable, redeemed: counts[g.id] || 0 });

// Which gift period applies today: birthdays once per calendar year in the birthday month; the rest once ever.
function periodFor(g, person, day) {
  if (g.kind === 'cumple') {
    if (!/^\d{2}-\d{2}$/.test(person.birthday || '')) return null;
    return person.birthday.slice(0, 2) === day.slice(5, 7) ? day.slice(0, 4) : null;
  }
  if (g.kind === 'semestral') return semester(day);
  return 'unico';
}

// Gifts for a card: what can be redeemed now, codes redeemed in the last two hours, and whether a birthday gift
// is waiting on a birthday the member hasn't given yet.
export async function giftsFor(env, person, st, day = C.today()) {
  const out = { available: [], recent: [], next: [], history: [], needBirthday: false };
  if (person.status !== 'active') return out;
  const mine = new Set(st.programs.map(p => String(p.id)));
  const gifts = (await env.DB.prepare('SELECT * FROM club_gifts WHERE active = 1 AND archived = 0 ORDER BY id').all()).results
    .filter(g => progIds(g).some(id => mine.has(id)) && (!g.valid_until || day <= g.valid_until));
  const reds = (await env.DB.prepare('SELECT r.*, g.name, g.staff_note, g.giftable, g.kind, g.valid_until FROM club_gift_redemptions r JOIN club_gifts g ON g.id = r.gift_id WHERE r.person_id = ? AND r.undone_at IS NULL ORDER BY r.redeemed_at DESC').bind(person.id).all()).results;
  const used = new Set(reds.map(r => r.gift_id + '|' + r.period));
  for (const g of gifts) {
    const period = periodFor(g, person, day);
    if (period === null) { if (g.kind === 'cumple' && !person.birthday) out.needBirthday = true; continue; }
    if (used.has(g.id + '|' + period)) { if (g.kind === 'semestral') out.next.push({ name: g.name, from: C.addDays(semesterEnd(day), 1) }); continue; }
    const until = g.kind === 'semestral' ? (g.valid_until && g.valid_until < semesterEnd(day) ? g.valid_until : semesterEnd(day)) : g.valid_until;
    out.available.push({ id: g.id, kind: g.kind, name: g.name, detail: g.detail, valid_until: until, giftable: !!g.giftable });
  }
  // Codes still to show: two hours after redeeming, or, for a gift meant for a friend, until used (at most 60 days).
  out.recent = reds.filter(r => r.giftable ? !r.used_at && day <= codeExpires(r) : Date.now() - r.redeemed_at < SHOW_CODE_MS).map(r => ({ ...r, expires: codeExpires(r) }));
  // Everything redeemed before, newest first: what it was, when, and where it stands.
  out.history = reds.map(r => { const expires = codeExpires(r);
    return { name: r.name, code: r.code, redeemed_at: r.redeemed_at, used_at: r.used_at, giftable: !!r.giftable, expires,
      state: !r.giftable ? 'canjeado' : r.used_at ? 'usado' : day > expires ? 'vencido' : 'sin usar' }; });
  return out;
}

async function newCode(env) {
  for (let i = 0; i < 12; i++) {
    const b = crypto.getRandomValues(new Uint8Array(4));
    const code = 'R-' + [...b].map(x => CODE_CHARS[x % CODE_CHARS.length]).join('');
    if (!(await env.DB.prepare('SELECT 1 FROM club_gift_redemptions WHERE code = ?').bind(code).first())) return code;
  }
  throw new Error('no code');
}

// Redeem from the card. Returns { redemption } or { error }.
export async function redeemGift(env, person, st, giftId, day = C.today()) {
  const g = (await giftsFor(env, person, st, day)).available.find(x => x.id === giftId);
  if (!g) return { error: 'Este regalo ya no está disponible en tu tarjeta.' };
  const full = await env.DB.prepare('SELECT * FROM club_gifts WHERE id = ?').bind(giftId).first();
  const period = periodFor(full, person, day);
  for (let i = 0; i < 3; i++) {
    const code = await newCode(env);
    try {
      const r = await env.DB.prepare('INSERT INTO club_gift_redemptions (gift_id, person_id, period, code, redeemed_at) VALUES (?, ?, ?, ?, ?)')
        .bind(giftId, person.id, period, code, Date.now()).run();
      await clubAudit(env, 'socio', 'gift.redeem', 'person', person.id, { gift: giftId, name: full.name, code, period });
      return { redemption: { id: r.meta.last_row_id, code } };
    } catch (err) {
      // Same gift already redeemed this period (double tap), or a code clash: check which and stop or retry.
      if (await env.DB.prepare('SELECT 1 FROM club_gift_redemptions WHERE gift_id = ? AND person_id = ? AND period = ? AND undone_at IS NULL').bind(giftId, person.id, period).first())
        return { error: 'Este regalo ya se canjeó.' };
    }
  }
  return { error: 'No pudimos canjear el regalo. Intenta de nuevo.' };
}

// ---------- staff API (admin edits; everyone can look up codes) ----------
const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const BAD = message => J({ code: 'bad_request', message }, 400);
const NO = message => J({ code: 'not_granted', message }, 403);

function cleanGift(b, programs) {
  const out = {};
  if ('name' in b) { out.name = str(b.name, 80); if (!out.name) return { error: 'Escribe el nombre del regalo.' }; }
  if ('detail' in b) out.detail = str(b.detail, 300);
  if ('staff_note' in b) out.staff_note = str(b.staff_note, 300);
  if ('kind' in b) { if (!GIFT_KINDS[b.kind]) return { error: 'Elige cuándo se puede canjear.' }; out.kind = b.kind; }
  if ('valid_until' in b) { if (b.valid_until && !C.DAY_RE.test(b.valid_until)) return { error: 'Revisa la fecha de vigencia.' }; out.valid_until = b.valid_until || ''; }
  if ('program_ids' in b) {
    const ok = new Set(programs.map(p => String(p.id)));
    const ids = (Array.isArray(b.program_ids) ? b.program_ids : []).map(String).filter(id => ok.has(id));
    out.program_ids = JSON.stringify([...new Set(ids)]);
  }
  if ('active' in b) out.active = b.active ? 1 : 0;
  if ('archived' in b) out.archived = b.archived ? 1 : 0;
  if ('giftable' in b) out.giftable = b.giftable ? 1 : 0;
  return { out };
}

export async function giftsApi(request, env, p, m, me, admin) {
  const body = async () => { try { return await request.json(); } catch { return {}; } };
  let mm;
  if (p === '/club/api/gifts' && m === 'GET') {
    const [gifts, counts, reds] = await Promise.all([
      env.DB.prepare('SELECT * FROM club_gifts ORDER BY archived, active DESC, id').all(),
      env.DB.prepare('SELECT gift_id, COUNT(*) AS n FROM club_gift_redemptions WHERE undone_at IS NULL GROUP BY gift_id').all(),
      env.DB.prepare(`SELECT r.id, r.gift_id, r.person_id, r.period, r.code, r.redeemed_at, r.undone_at, r.used_at, r.used_by, g.giftable, g.kind, g.valid_until, g.name AS gift, p.name, p.member_no
        FROM club_gift_redemptions r JOIN club_gifts g ON g.id = r.gift_id JOIN club_people p ON p.id = r.person_id ORDER BY r.redeemed_at DESC LIMIT 100`).all(),
    ]);
    const c = Object.fromEntries(counts.results.map(r => [r.gift_id, r.n]));
    const today = C.today();
    return J({ gifts: gifts.results.map(g => giftOut(g, c)), redemptions: reds.results.map(r => { const expires = codeExpires(r); return { ...r, expires, expired: !!(r.giftable && !r.used_at && today > expires) }; }), kinds: GIFT_KINDS });
  }
  if (p === '/club/api/gifts' && m === 'POST') {
    if (!admin) return NO('Solo quien administra el club crea regalos.');
    const b = await body();
    const programs = (await env.DB.prepare('SELECT id FROM club_programs').all()).results;
    const { out, error } = cleanGift({ kind: 'unico', detail: '', staff_note: '', valid_until: '', program_ids: [], active: false, giftable: false, ...b, name: b.name ?? '' }, programs);
    if (error) return BAD(error);
    const now = Date.now();
    const r = await env.DB.prepare('INSERT INTO club_gifts (kind, name, detail, staff_note, program_ids, valid_until, active, giftable, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(out.kind, out.name, out.detail, out.staff_note, out.program_ids, out.valid_until, out.active, out.giftable, me, now, now).run();
    await clubAudit(env, me, 'gift.create', 'gift', r.meta.last_row_id, out);
    return J({ ok: true, id: r.meta.last_row_id });
  }
  if ((mm = p.match(/^\/club\/api\/gifts\/(\d+)$/)) && m === 'PATCH') {
    if (!admin) return NO('Solo quien administra el club cambia regalos.');
    const g = await env.DB.prepare('SELECT * FROM club_gifts WHERE id = ?').bind(Number(mm[1])).first();
    if (!g) return J({ code: 'not_found', message: 'No encontramos este regalo.' }, 404);
    const programs = (await env.DB.prepare('SELECT id FROM club_programs').all()).results;
    const { out, error } = cleanGift(await body(), programs);
    if (error) return BAD(error);
    const keys = Object.keys(out);
    if (!keys.length) return BAD('Nada que cambiar.');
    if (out.active && !(out.program_ids ? JSON.parse(out.program_ids) : progIds(g)).length) return BAD('Elige quién recibe el regalo antes de activarlo.');
    await env.DB.prepare(`UPDATE club_gifts SET ${keys.map(k => k + ' = ?').join(', ')}, updated_at = ? WHERE id = ?`).bind(...keys.map(k => out[k]), Date.now(), g.id).run();
    await clubAudit(env, me, 'gift.update', 'gift', g.id, { before: Object.fromEntries(keys.map(k => [k, g[k]])), after: out });
    return J({ ok: true });
  }
  if (p === '/club/api/gifts/code' && m === 'GET') {
    const code = str(new URL(request.url).searchParams.get('q'), 12).toUpperCase().replace(/^R?-?/, 'R-');
    const r = await env.DB.prepare(`SELECT r.*, g.name AS gift, g.staff_note, g.giftable, g.kind, g.valid_until, p.name, p.member_no FROM club_gift_redemptions r
      JOIN club_gifts g ON g.id = r.gift_id JOIN club_people p ON p.id = r.person_id WHERE r.code = ?`).bind(code).first();
    if (!r) return J({ code: 'not_found', message: 'No existe ese código.' }, 404);
    r.expires = codeExpires(r);
    r.expired = !r.used_at && C.today() > r.expires;
    return J({ redemption: r });
  }
  // Front desk accepts a code someone brought (any staff): one use only.
  if ((mm = p.match(/^\/club\/api\/gifts\/redemption\/(\d+)\/used$/)) && m === 'POST') {
    const r = await env.DB.prepare('SELECT r.*, g.kind, g.valid_until FROM club_gift_redemptions r JOIN club_gifts g ON g.id = r.gift_id WHERE r.id = ?').bind(Number(mm[1])).first();
    if (!r) return J({ code: 'not_found' }, 404);
    if (r.undone_at) return BAD('Este canje se deshizo: el código no vale.');
    if (r.used_at) return BAD('Este código ya se usó.');
    if (C.today() > codeExpires(r)) return BAD('Este código venció el ' + codeExpires(r) + '.');
    const done = await env.DB.prepare('UPDATE club_gift_redemptions SET used_at = ?, used_by = ? WHERE id = ? AND used_at IS NULL').bind(Date.now(), me, r.id).run();
    if (!done.meta.changes) return BAD('Este código ya se usó.');
    await clubAudit(env, me, 'gift.used', 'person', r.person_id, { redemption: r.id, code: r.code });
    return J({ ok: true });
  }
  if ((mm = p.match(/^\/club\/api\/gifts\/redemption\/(\d+)\/undo$/)) && m === 'POST') {
    if (!admin) return NO('Solo quien administra el club deshace un canje.');
    const r = await env.DB.prepare('SELECT * FROM club_gift_redemptions WHERE id = ?').bind(Number(mm[1])).first();
    if (!r) return J({ code: 'not_found' }, 404);
    if (!r.undone_at) {
      await env.DB.prepare('UPDATE club_gift_redemptions SET undone_at = ?, undone_by = ? WHERE id = ?').bind(Date.now(), me, r.id).run();
      await clubAudit(env, me, 'gift.undo', 'person', r.person_id, { redemption: r.id, code: r.code });
    }
    return J({ ok: true });
  }
  return null;
}
