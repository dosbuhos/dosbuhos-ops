// Small shared helpers.

export const json = (o, status = 200, extra = {}) =>
  new Response(JSON.stringify(o), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      // Never cache an /api response anywhere. Every one of them is per-user and
      // auth-dependent; a shared cache handing one staff member's body to another
      // shows up as "logged in as someone else" right after a login.
      'cache-control': 'no-store, no-cache, must-revalidate',
      pragma: 'no-cache',
      expires: '0',
      ...extra,
    },
  });

export const mal = (error, status = 400, extra = {}) => json({ error, ...extra }, status);

/**
 * An ISO-8601 string the browser can parse.
 *
 * Rows migrated from Supabase carry Postgres' own rendering, like
 * "2026-08-07T17:15:30.758253+00" — the bare "+00" offset is not valid ISO and
 * Date rejects it in some engines. Rows this Worker writes use
 * strftime('%Y-%m-%dT%H:%M:%fZ'). Both shapes have to come out the same.
 */
export function iso(value) {
  if (!value) return null;
  let s = String(value).trim();
  if (!s) return null;
  // "2026-08-07 17:15:30" -> "2026-08-07T17:15:30"
  if (s.includes(' ') && !s.includes('T')) s = s.replace(' ', 'T');
  // "+00" / "-06" -> "+00:00" / "-06:00"
  s = s.replace(/([+-]\d{2})$/, '$1:00');
  // no zone at all means UTC: that is what the old server stored
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(s)) s += 'Z';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Now, in the shape the migrations use for defaults. */
export const now = () => new Date().toISOString().replace(/(\.\d{3})Z$/, '$1Z');

export const rows = (r) => (r && r.results) || [];
export const lista = (s) => String(s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
export const txt = (v, max = 4000) => String(v ?? '').trim().slice(0, max);
