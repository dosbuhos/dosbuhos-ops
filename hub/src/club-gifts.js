// Regalos: one-time gifts members redeem from their card in front of staff. Shared by the card (club-public.js)
// and the staff API (club.js). A redemption gets a short code front desk types into the Parrot check.
import * as C from './club-core.js';
import { clubAudit } from './club-data.js';

export const GIFT_KINDS = { cumple: 'Cumpleaños (en su mes, una vez al año)', unico: 'Una sola vez' };
// How long the code stays on the card after redeeming, so front desk can still read it.
export const SHOW_CODE_MS = 2 * 3600 * 1000;
const CODE_CHARS = 'ACDEFGHJKMNPQRTUVWXY34679'; // no 0/O, 1/I/L, 2/Z, 5/S, 8/B

const progIds = g => { try { const a = JSON.parse(g.program_ids || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };
export const giftOut = (g, counts = {}) => ({ ...g, program_ids: progIds(g), active: !!g.active, archived: !!g.archived, redeemed: counts[g.id] || 0 });

// Which gift period applies today: birthdays once per calendar year in the birthday month; the rest once ever.
function periodFor(g, person, day) {
  if (g.kind === 'cumple') {
    if (!/^\d{2}-\d{2}$/.test(person.birthday || '')) return null;
    return person.birthday.slice(0, 2) === day.slice(5, 7) ? day.slice(0, 4) : null;
  }
  return 'unico';
}

// Gifts for a card: what can be redeemed now, codes redeemed in the last two hours, and whether a birthday gift
// is waiting on a birthday the member hasn't given yet.
export async function giftsFor(env, person, st, day = C.today()) {
  const out = { available: [], recent: [], needBirthday: false };
  if (person.status !== 'active') return out;
  const mine = new Set(st.programs.map(p => String(p.id)));
  const gifts = (await env.DB.prepare('SELECT * FROM club_gifts WHERE active = 1 AND archived = 0 ORDER BY id').all()).results
    .filter(g => progIds(g).some(id => mine.has(id)) && (!g.valid_until || day <= g.valid_until));
  const reds = (await env.DB.prepare('SELECT r.*, g.name, g.staff_note FROM club_gift_redemptions r JOIN club_gifts g ON g.id = r.gift_id WHERE r.person_id = ? AND r.undone_at IS NULL ORDER BY r.redeemed_at DESC').bind(person.id).all()).results;
  const used = new Set(reds.map(r => r.gift_id + '|' + r.period));
  for (const g of gifts) {
    const period = periodFor(g, person, day);
    if (period === null) { if (g.kind === 'cumple' && !person.birthday) out.needBirthday = true; continue; }
    if (!used.has(g.id + '|' + period)) out.available.push({ id: g.id, kind: g.kind, name: g.name, detail: g.detail, valid_until: g.valid_until });
  }
  out.recent = reds.filter(r => Date.now() - r.redeemed_at < SHOW_CODE_MS);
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
  return { out };
}

export async function giftsApi(request, env, p, m, me, admin) {
  const body = async () => { try { return await request.json(); } catch { return {}; } };
  let mm;
  if (p === '/club/api/gifts' && m === 'GET') {
    const [gifts, counts, reds] = await Promise.all([
      env.DB.prepare('SELECT * FROM club_gifts ORDER BY archived, active DESC, id').all(),
      env.DB.prepare('SELECT gift_id, COUNT(*) AS n FROM club_gift_redemptions WHERE undone_at IS NULL GROUP BY gift_id').all(),
      env.DB.prepare(`SELECT r.id, r.gift_id, r.person_id, r.period, r.code, r.redeemed_at, r.undone_at, g.name AS gift, p.name, p.member_no
        FROM club_gift_redemptions r JOIN club_gifts g ON g.id = r.gift_id JOIN club_people p ON p.id = r.person_id ORDER BY r.redeemed_at DESC LIMIT 100`).all(),
    ]);
    const c = Object.fromEntries(counts.results.map(r => [r.gift_id, r.n]));
    return J({ gifts: gifts.results.map(g => giftOut(g, c)), redemptions: reds.results, kinds: GIFT_KINDS });
  }
  if (p === '/club/api/gifts' && m === 'POST') {
    if (!admin) return NO('Solo quien administra el club crea regalos.');
    const b = await body();
    const programs = (await env.DB.prepare('SELECT id FROM club_programs').all()).results;
    const { out, error } = cleanGift({ kind: 'unico', detail: '', staff_note: '', valid_until: '', program_ids: [], active: false, ...b, name: b.name ?? '' }, programs);
    if (error) return BAD(error);
    const now = Date.now();
    const r = await env.DB.prepare('INSERT INTO club_gifts (kind, name, detail, staff_note, program_ids, valid_until, active, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(out.kind, out.name, out.detail, out.staff_note, out.program_ids, out.valid_until, out.active, me, now, now).run();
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
    const r = await env.DB.prepare(`SELECT r.*, g.name AS gift, g.staff_note, p.name, p.member_no FROM club_gift_redemptions r
      JOIN club_gifts g ON g.id = r.gift_id JOIN club_people p ON p.id = r.person_id WHERE r.code = ?`).bind(code).first();
    return r ? J({ redemption: r }) : J({ code: 'not_found', message: 'No existe ese código.' }, 404);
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
