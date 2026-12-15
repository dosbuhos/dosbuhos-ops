// The few places where Python and JavaScript do not agree, for the modules convierte.py writes from the kit. Hand-written.
export const t = (x) => (Array.isArray(x) ? x.length > 0 : x instanceof Set ? x.size > 0 : x && typeof x === 'object' ? Object.keys(x).length > 0 : !!x);
export const o = (a, b) => (t(a) ? a : b);
export const a = (x, y) => (t(x) ? y : x);
export const iter = (x) => (Array.isArray(x) ? x : typeof x === 'string' || x instanceof Set ? [...x] : Object.keys(x));
export const str = (x) => (x == null ? 'None' : x === true ? 'True' : x === false ? 'False' : String(x));
export const fstr = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
// 1234567 -> 1,234,567
export const comma = (x) => { const [i, f] = String(x).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : ''); };
// Python rounds an exact half to the even neighbour (2.5 -> 2, 0.25 -> 0.2); toFixed and Math.round take it up.
// A number is exactly on a half at n decimals only when it is an odd multiple of 1/2^(n+1) (that product is exact).
export const fixed = (x, n) => { const k = x * 2 ** (n + 1); if (Number.isInteger(k) && k % 2 !== 0) { const lo = Math.floor(x * 10 ** n); return ((lo % 2 === 0 ? lo : lo + 1) / 10 ** n).toFixed(n); } return x.toFixed(n); };
export const round = (x, n) => { if (n !== undefined) return Number(fixed(x, n)); const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : f % 2 === 0 ? f : f + 1; };
export const int = (x) => (typeof x === 'string' ? parseInt(x, 10) : Math.trunc(x));
export const sum = (xs) => xs.reduce((p, q) => p + q, 0);
export const range = (p, q, c = 1) => { if (q === undefined) { q = p; p = 0; } const out = []; for (let i = p; c > 0 ? i < q : i > q; i += c) out.push(i); return out; };
export const enumerate = (xs, s = 0) => xs.map((x, i) => [i + s, x]);
export const zip = (...xs) => Array.from({ length: Math.min(...xs.map((x) => x.length)) }, (_, i) => xs.map((x) => x[i]));
export const cmp = (p, q) => { if (Array.isArray(p)) { for (let i = 0; i < Math.min(p.length, q.length); i++) { const c = cmp(p[i], q[i]); if (c) return c; } return p.length - q.length; } return p < q ? -1 : p > q ? 1 : 0; };
// stable, like sorted(): equal keys keep their order, also when reversed
export const sorted = (xs, key = (x) => x, reverse = false) => xs.map((x, i) => [key(x), i, x]).sort((p, q) => (reverse ? -1 : 1) * cmp(p[0], q[0]) || p[1] - q[1]).map((k) => k[2]);
export const max_por = (xs, key) => xs.reduce((m, x) => (cmp(key(x), key(m)) > 0 ? x : m));
export const min_por = (xs, key) => xs.reduce((m, x) => (cmp(key(x), key(m)) < 0 ? x : m));
export const next = (xs, d) => { if (xs.length) return xs[0]; if (d === undefined) throw new Error('next() de una lista vacía'); return d; };
export const eq = (p, q) => (Array.isArray(p) && Array.isArray(q) ? p.length === q.length && p.every((x, i) => eq(x, q[i])) : p === q);
export const in_ = (x, c) => (typeof c === 'string' || Array.isArray(c) ? c.includes(x) : c instanceof Set ? c.has(x) : x in c);
export const mul = (x, n) => (typeof x === 'string' ? x.repeat(n) : Array.isArray(x) ? Array.from({ length: n }, () => x).flat() : x * n);
// '${:,}'.format(1200) and 'a %(b)s' % {b: 1}
export const format = (f, ...v) => { let i = 0; return f.replace(/\{(:,)?\}/g, (m, c) => (c ? comma(v[i++]) : str(v[i++]))); };
export const mod = (f, d) => f.replace(/%\((\w+)\)s/g, (m, k) => String(d[k]));
export const radians = (x) => x * (Math.PI / 180);
export const re_sub = (p, r, s, f = '') => s.replace(new RegExp(p, 'g' + f), () => r);
export const re_search = (p, s, f = '') => { const m = new RegExp(p, f).exec(s); return m && { group: (i = 0) => m[i], start: () => m.index, end: () => m.index + m[0].length }; };
