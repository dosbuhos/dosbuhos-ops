// Cava — the San Antonio wine cave shared by Eric and Diane. Rack map, bottles, notes, quick tastings, pulls.
// Served behind the Hub at /cava/. The page is static (public/); this Worker answers /api/*.
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { makeCode } from './code.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const str = (v, max = 400) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v) => (Number.isInteger(Number(v)) && v !== '' && v !== null ? Number(v) : null);
const TYPES = ['Red', 'White', 'Rosé', 'Orange', 'Sparkling', 'Fortified', 'Aperitif'];
const BUYERS = ['', 'Eric', 'Diane', 'Both'];
const DRINK = ['', 'Drink now', 'Hold', 'Past it'];
const QUALITY = ['', 'Faulty', 'Poor', 'Acceptable', 'Good', 'Very good', 'Outstanding'];   // WSET
const AGAIN = ['', 'Yes', 'Maybe', 'No'];
const ROWS = 8, SLOTS = 9;   // rack 1: rows 0 (floor) … 8, slots 1 (right) … 9

// Who is asking. Fails closed: without the Hub signature nothing is served (the workers.dev address is public).
async function quien(request, env) {
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) return { email: env.DEV_USER, name: 'Eric' };
  if (!env.HUB_SECRET) return null;
  const who = await hubUser(request, env);
  if (!who) return null;
  const first = String(who.name || who.email).split(/[\s@]/)[0];
  return { email: who.email.toLowerCase(), name: first.charAt(0).toUpperCase() + first.slice(1) };
}

async function cave(env) {
  const all = (sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results);
  const [wines, bottles, tastes, notes] = await Promise.all([
    all('SELECT * FROM wines ORDER BY name, vintage'),
    all('SELECT id, wine_id, rack, row, slot, bought_by, added_at, added_by FROM bottles WHERE pulled_at IS NULL'),
    all('SELECT wine_id, COUNT(*) n, MAX(at) last, (SELECT score FROM tastings t2 WHERE t2.wine_id = t.wine_id ORDER BY at DESC LIMIT 1) score FROM tastings t GROUP BY wine_id'),
    all('SELECT wine_id, COUNT(*) n FROM notes GROUP BY wine_id')]);
  const tm = new Map(tastes.map((t) => [t.wine_id, t])), nm = new Map(notes.map((n) => [n.wine_id, n.n]));
  for (const w of wines) { const t = tm.get(w.id); w.tastings = t ? t.n : 0; w.score = t ? t.score : null; w.tasted_at = t ? t.last : null; w.notes = nm.get(w.id) || 0; }
  return { wines, bottles, rows: ROWS, slots: SLOTS };
}

async function wineDetail(env, id) {
  const w = await env.DB.prepare('SELECT * FROM wines WHERE id = ?').bind(id).first();
  if (!w) return null;
  const all = (sql) => env.DB.prepare(sql).bind(id).all().then((r) => r.results);
  const [bottles, notes, tastings] = await Promise.all([
    all('SELECT * FROM bottles WHERE wine_id = ? ORDER BY pulled_at IS NOT NULL, row DESC, slot'),
    all('SELECT * FROM notes WHERE wine_id = ? ORDER BY at DESC'),
    all('SELECT * FROM tastings WHERE wine_id = ? ORDER BY at DESC')]);
  for (const t of tastings) { t.tasters = JSON.parse(t.tasters || '[]'); t.aromas = JSON.parse(t.aromas || '[]'); }
  return { wine: w, bottles, notes, tastings };
}

function wineFields(b, partial) {
  const f = {};
  for (const k of ['name', 'producer', 'vintage', 'region', 'about', 'flag']) if (!partial || k in b) f[k] = str(b[k], k === 'about' || k === 'flag' ? 1000 : 160);
  if (!partial || 'type' in b) f.type = TYPES.includes(b.type) ? b.type : 'Red';
  if (!partial || 'ours' in b) f.ours = b.ours ? 1 : 0;
  return f;
}

async function api(request, env, who, url) {
  const p = url.pathname.replace(/^.*?\/api\//, '/'), m = request.method, now = Date.now();
  const body = m === 'POST' || m === 'PATCH' ? await request.json().catch(() => ({})) : {};
  let r;

  if (p === '/cave' && m === 'GET') return json({ ...(await cave(env)), me: who.name });

  if ((r = p.match(/^\/wine\/(\d+)$/))) {
    const id = Number(r[1]);
    if (m === 'GET') { const d = await wineDetail(env, id); return d ? json(d) : bad('That wine is not in the cave.', 404); }
    if (m === 'PATCH') {
      const f = wineFields(body, true);
      if ('name' in f && !f.name) return bad('The wine needs a name.');
      const keys = Object.keys(f);
      if (!keys.length) return bad('Nothing to change.');
      await env.DB.prepare(`UPDATE wines SET ${keys.map((k) => k + ' = ?').join(', ')}, updated_at = ? WHERE id = ?`).bind(...keys.map((k) => f[k]), now, id).run();
      return json(await wineDetail(env, id));
    }
  }

  // A wine with no bottles: something tasted outside the cave (AOC, San Miguel…). It shows in Tasted, not on the rack.
  if (p === '/wines' && m === 'POST') {
    const f = wineFields(body, false);
    if (!f.name) return bad('Give the wine a name.');
    const codes = new Set((await env.DB.prepare('SELECT code FROM wines').all()).results.map((x) => x.code));
    const res = await env.DB.prepare('INSERT INTO wines (code, name, producer, vintage, region, type, about, flag, ours, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .bind(makeCode(f.name, f.vintage, codes), f.name, f.producer, f.vintage, f.region, f.type, f.about, f.flag, f.ours, now, now).run();
    return json({ id: res.meta.last_row_id });
  }

  // Add bottles: an existing wine (wine_id) or a new one (wine {...}), into one or more open slots.
  if (p === '/bottles' && m === 'POST') {
    const slots = Array.isArray(body.slots) ? body.slots : [];
    // Off the rack: a count of bottles kept somewhere without a slot (a case on the floor, a box…).
    const off = int(body.off), place = str(body.place, 40) || 'Off the rack';
    if (!slots.length && !(off >= 1 && off <= 48)) return bad('Choose at least one open slot, or say how many go off the rack.');
    for (const s of slots) if (int(s.row) === null || int(s.slot) === null || s.row < 0 || s.row > ROWS || s.slot < 1 || s.slot > SLOTS) return bad('That slot is not on the rack.');
    const by = BUYERS.includes(body.bought_by) ? body.bought_by : '';
    let wineId = int(body.wine_id);
    if (!wineId) {
      const f = wineFields(body.wine || {}, false);
      if (!f.name) return bad('Give the wine a name.');
      const codes = new Set((await env.DB.prepare('SELECT code FROM wines').all()).results.map((x) => x.code));
      const res = await env.DB.prepare('INSERT INTO wines (code, name, producer, vintage, region, type, about, flag, ours, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        .bind(makeCode(f.name, f.vintage, codes), f.name, f.producer, f.vintage, f.region, f.type, f.about, f.flag, f.ours, now, now).run();
      wineId = res.meta.last_row_id;
    }
    if (!slots.length) {
      await env.DB.batch(Array.from({ length: off }, () => env.DB.prepare('INSERT INTO bottles (wine_id, rack, row, slot, bought_by, added_at, added_by) VALUES (?,?,NULL,NULL,?,?,?)').bind(wineId, place, by, now, who.name)));
      if (str(body.note, 2000)) await env.DB.prepare('INSERT INTO notes (wine_id, at, by, text) VALUES (?,?,?,?)').bind(wineId, now, who.name, str(body.note, 2000)).run();
      return json({ wine_id: wineId, ...(await cave(env)) });
    }
    const taken = (await env.DB.prepare('SELECT row, slot FROM bottles WHERE pulled_at IS NULL AND row IS NOT NULL').all()).results;
    const busy = new Set(taken.map((t) => t.row + '-' + t.slot));
    const clash = slots.find((s) => busy.has(s.row + '-' + s.slot));
    if (clash) return bad(`Row ${clash.row}, slot ${clash.slot} already has a bottle. Pick another open slot.`, 409);
    await env.DB.batch(slots.map((s) => env.DB.prepare('INSERT INTO bottles (wine_id, row, slot, bought_by, added_at, added_by) VALUES (?,?,?,?,?,?)').bind(wineId, s.row, s.slot, by, now, who.name)));
    if (str(body.note, 2000)) await env.DB.prepare('INSERT INTO notes (wine_id, at, by, text) VALUES (?,?,?,?)').bind(wineId, now, who.name, str(body.note, 2000)).run();
    return json({ wine_id: wineId, ...(await cave(env)) });
  }

  // Pulled bottles, newest first, with whether the wine has a tasting since it was pulled (a day's grace either side).
  if (p === '/pulled' && m === 'GET') {
    const { results } = await env.DB.prepare(`SELECT b.id, b.wine_id, b.row, b.slot, b.pulled_at, b.pulled_by, b.pull_reason, w.name, w.vintage, w.producer, w.type,
        (SELECT COUNT(*) FROM tastings t WHERE t.wine_id = b.wine_id AND t.at >= b.pulled_at - 86400000) AS tastings,
        (SELECT t.score FROM tastings t WHERE t.wine_id = b.wine_id AND t.at >= b.pulled_at - 86400000 ORDER BY t.at DESC LIMIT 1) AS score
      FROM bottles b JOIN wines w ON w.id = b.wine_id WHERE b.pulled_at IS NOT NULL AND b.hidden_at IS NULL ORDER BY b.pulled_at DESC LIMIT 300`).all();
    return json({ pulled: results });
  }

  if ((r = p.match(/^\/bottle\/(\d+)(\/pull|\/undo|\/hide|\/unhide)?$/))) {
    const id = Number(r[1]);
    const b = await env.DB.prepare('SELECT * FROM bottles WHERE id = ?').bind(id).first();
    if (!b) return bad('That bottle is not in the cave.', 404);
    if (r[2] === '/pull' && m === 'POST') {
      if (b.pulled_at) return bad('That bottle was already pulled.', 409);
      await env.DB.prepare('UPDATE bottles SET pulled_at = ?, pulled_by = ?, pull_reason = ? WHERE id = ?').bind(now, who.name, str(body.reason, 60) || 'Opened', id).run();
      return json({ ok: true, ...(await cave(env)) });
    }
    if (r[2] === '/undo' && m === 'POST') {
      if (!b.pulled_at) return json({ ok: true });
      const busy = await env.DB.prepare('SELECT id FROM bottles WHERE pulled_at IS NULL AND row = ? AND slot = ?').bind(b.row, b.slot).first();
      await env.DB.prepare('UPDATE bottles SET pulled_at = NULL, pulled_by = \'\', pull_reason = \'\', hidden_at = NULL, row = ?, slot = ? WHERE id = ?')
        .bind(busy ? null : b.row, busy ? null : b.slot, id).run();
      return json({ ok: true, ...(await cave(env)) });
    }
    // Take a pulled bottle off the Pulled list (its history stays), or bring it back.
    if ((r[2] === '/hide' || r[2] === '/unhide') && m === 'POST') {
      if (!b.pulled_at) return bad('Only pulled bottles can be taken off the Pulled list.');
      await env.DB.prepare('UPDATE bottles SET hidden_at = ? WHERE id = ?').bind(r[2] === '/hide' ? now : null, id).run();
      return json({ ok: true });
    }
    if (!r[2] && m === 'PATCH') {
      if ('bought_by' in body) {
        if (!BUYERS.includes(body.bought_by)) return bad('Bought by is Eric, Diane or Both.');
        await env.DB.prepare('UPDATE bottles SET bought_by = ? WHERE id = ?').bind(body.bought_by, id).run();
      }
      if ('row' in body || 'slot' in body) {
        const row = int(body.row), slot = int(body.slot);
        if (row === null || slot === null || row < 0 || row > ROWS || slot < 1 || slot > SLOTS) return bad('That slot is not on the rack.');
        const busy = await env.DB.prepare('SELECT id FROM bottles WHERE pulled_at IS NULL AND row = ? AND slot = ? AND id != ?').bind(row, slot, id).first();
        if (busy) return bad(`Row ${row}, slot ${slot} already has a bottle.`, 409);
        await env.DB.prepare('UPDATE bottles SET rack = \'Rack 1\', row = ?, slot = ? WHERE id = ?').bind(row, slot, id).run();
      }
      return json({ ok: true, ...(await cave(env)) });
    }
  }

  if ((r = p.match(/^\/wine\/(\d+)\/notes$/)) && m === 'POST') {
    const text = str(body.text, 2000);
    if (!text) return bad('Write the note first.');
    await env.DB.prepare('INSERT INTO notes (wine_id, at, by, text) VALUES (?,?,?,?)').bind(Number(r[1]), now, who.name, text).run();
    return json(await wineDetail(env, Number(r[1])));
  }
  if ((r = p.match(/^\/note\/(\d+)$/)) && m === 'DELETE') {
    const n = await env.DB.prepare('SELECT wine_id FROM notes WHERE id = ?').bind(Number(r[1])).first();
    if (!n) return bad('That note is gone.', 404);
    await env.DB.prepare('DELETE FROM notes WHERE id = ?').bind(Number(r[1])).run();
    return json(await wineDetail(env, n.wine_id));
  }

  if ((r = p.match(/^\/wine\/(\d+)\/tastings$/)) && m === 'POST') {
    const lvl = (k, max = 5) => { const v = int(body[k]); return v && v >= 1 && v <= max ? v : null; };
    const score = int(body.score);
    if (score !== null && (score < 50 || score > 100)) return bad('Score goes from 50 to 100.');
    const list = (v, max) => (Array.isArray(v) ? v.map((x) => str(x, 40)).filter(Boolean).slice(0, max) : []);
    await env.DB.prepare('INSERT INTO tastings (wine_id, at, by, tasters, look, aromas, acidity, tannin, body, alcohol, sweetness, finish, score, drink, impression, place, colour, nose, mousse, quality, again, note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(Number(r[1]), now, who.name, JSON.stringify(list(body.tasters, 8)), str(body.look, 20), JSON.stringify(list(body.aromas, 40)),
        lvl('acidity'), lvl('tannin'), lvl('body'), lvl('alcohol'), lvl('sweetness', 6), lvl('finish'), score, DRINK.includes(body.drink) ? body.drink : '', str(body.impression, 2000), str(body.place, 80),
        str(body.colour, 20), lvl('nose'), lvl('mousse', 3), QUALITY.includes(body.quality) ? body.quality : '', AGAIN.includes(body.again) ? body.again : '', str(body.note, 600)).run();
    return json(await wineDetail(env, Number(r[1])));
  }
  if ((r = p.match(/^\/tasting\/(\d+)$/)) && m === 'DELETE') {
    const t = await env.DB.prepare('SELECT wine_id FROM tastings WHERE id = ?').bind(Number(r[1])).first();
    if (!t) return bad('That tasting is gone.', 404);
    await env.DB.prepare('DELETE FROM tastings WHERE id = ?').bind(Number(r[1])).run();
    return json(await wineDetail(env, t.wine_id));
  }

  // Every tasting, newest first, with the wine: the Tasted tab and the ranking.
  if (p === '/tastings' && m === 'GET') {
    const rows = (await env.DB.prepare('SELECT t.id, t.wine_id, t.at, t.by, t.score, t.drink, t.impression, t.aromas, t.place, t.quality, t.again, t.note, w.name, w.vintage, w.producer, w.type FROM tastings t JOIN wines w ON w.id = t.wine_id ORDER BY t.at DESC LIMIT 500').all()).results;
    for (const t of rows) t.aromas = JSON.parse(t.aromas || '[]');
    return json({ tastings: rows });
  }

  // Label photo: the page sends a resized JPEG.
  if ((r = p.match(/^\/wine\/(\d+)\/photo$/)) && m === 'PUT') {
    const id = Number(r[1]), type = request.headers.get('content-type') || '';
    if (!/^image\/(jpeg|png|webp)$/.test(type)) return bad('Send a JPEG, PNG or WebP photo.');
    const buf = await request.arrayBuffer();
    if (buf.byteLength > 6e6) return bad('That photo is too big (6 MB max).');
    const key = `label/${id}-${now}.${type.split('/')[1]}`;
    await env.FOTOS.put(key, buf, { httpMetadata: { contentType: type } });
    const old = await env.DB.prepare('SELECT photo FROM wines WHERE id = ?').bind(id).first();
    await env.DB.prepare('UPDATE wines SET photo = ?, updated_at = ? WHERE id = ?').bind(key, now, id).run();
    if (old?.photo) await env.FOTOS.delete(old.photo);
    return json(await wineDetail(env, id));
  }
  if ((r = p.match(/^\/photo\/(label\/[\w.-]+)$/)) && m === 'GET') {
    const o = await env.FOTOS.get(r[1]);
    // Starter label crops ship with the app in public/labels/ (label/<id>.jpg → /labels/<id>.jpg). A photo taken in the app replaces them in R2.
    if (!o) return env.ASSETS.fetch(new Request(new URL('/' + r[1].replace(/^label\//, 'labels/'), request.url)));
    return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'image/jpeg', 'cache-control': 'private, max-age=31536000, immutable' } });
  }

  return bad('Not found.', 404);
}

export default {
  async fetch(request, env) {
    env = await withHubSecret(env);
    const url = new URL(request.url);
    if (!url.pathname.includes('/api/')) return env.ASSETS.fetch(request);
    const who = await quien(request, env);
    if (!who) return bad('Open Cava from the Hub (apps.dosbuhos.com/cava/).', 401);
    try { return await api(request, env, who, url); }
    catch (e) { console.log('cava api', String(e && e.stack || e)); return bad('Something went wrong saving that. Try again.', 500); }
  }
};
