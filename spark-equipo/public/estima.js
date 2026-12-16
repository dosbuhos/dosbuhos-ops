// What Spark estimates from the company's own history, as plain functions with no page state: the orders that should
// come in the next four weeks from clients who already buy, and what a place that does not buy yet could be worth.
// The worker reckons the company-wide figures once (estimados), before a rep's model is cut to their own rows, so
// Dirección and a rep read the same numbers; the new app uses them in Ventas, Lo que viene and in Prospectos.
// Amounts are before taxes.
const utc = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const dias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5), masDias = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
const neto = (n) => n / 1.4674, suma = (L, f) => L.reduce((t, x) => t + (f(x) || 0), 0);
const mediana = (a) => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; };
const media = (a) => (a.length ? suma(a, (x) => x) / a.length : 0), entre = (x, a, b) => Math.max(a, Math.min(b, x));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

/** The window of "Lo que viene": the four weeks that start tomorrow. */
export const VENTANA = 28;
/** A client stops being expected after this many days without an order. */
export const INACTIVO = 180;
// Of each peso expected from clients like these, how much has come in. Measured on our own orders on 15 Dec 2026, over 21
// windows of four weeks: who orders every three weeks or less and is due (0.88), who orders less often and is due (0.67),
// who is past their date by up to two and a half times their rhythm (0.78) and who is further past it (0.50).
export const CUMPLE = { frecuente: 0.85, enFecha: 0.65, tarde: 0.75, muyTarde: 0.5 };
// Where the chance that a place ends up buying starts, by its stage, before our own history says otherwise; and how many
// accounts of history that starting point weighs as.
export const PRIOR = { lead: 0.10, inicial: 0.15, proceso: 0.35 }, PESO_PRIOR = 20;
/** Sales with no client behind them: they have no rhythm and no account. */
export const esGenerico = (cliente) => /p[uú]blico en general|mercado libre/i.test(cliente || '');

/** Each client's buying history up to a day. ordenes: { fecha, cliente, vendedor, total (with taxes) }. Two orders the same
 *  day are one purchase. cada: its rhythm in days (the median gap; null until it has bought three times). */
export function porCliente(ordenes, hoy) {
  const M = new Map();
  for (const o of ordenes) { if (o.fecha > hoy || !(o.total > 0) || esGenerico(o.cliente)) continue; if (!M.has(o.cliente)) M.set(o.cliente, []); M.get(o.cliente).push(o); }
  const out = [];
  for (const [cliente, L] of M) {
    L.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
    let vendedor = L[0].vendedor;      // the latest order decides whose client it is; a house sale does not take a rep's client (src/calc.js)
    for (const o of L) if (o.vendedor !== 'Tito' || vendedor === 'Tito') vendedor = o.vendedor;
    const fechas = [...new Set(L.map((o) => o.fecha))], ultima = fechas[fechas.length - 1], en12 = L.filter((o) => dias(o.fecha, hoy) <= 365), compras12 = new Set(en12.map((o) => o.fecha)).size;
    const total12 = neto(suma(en12, (o) => o.total)), gaps = fechas.slice(1).map((f, i) => dias(fechas[i], f));
    out.push({ cliente, vendedor, compras: fechas.length, primera: fechas[0], ultima, dias: dias(ultima, hoy), cada: fechas.length >= 3 ? Math.max(7, Math.round(mediana(gaps))) : null, total12,
      prom: compras12 ? total12 / compras12 : 0, primerPedido: neto(suma(L.filter((o) => o.fecha === fechas[0]), (o) => o.total)) });
  }
  return out;
}

/** The season of the four weeks that start after a day: what was sold in those same weeks a year before, against the
 *  average four weeks of that year. Between 0.5 and 1.5; 1 when the orders do not reach a year back. */
export function temporada(ordenes, hoy) {
  const O = ordenes.filter((o) => o.total > 0 && !esGenerico(o.cliente)), de = (a, b) => suma(O.filter((o) => o.fecha > a && o.fecha <= b), (o) => o.total);
  const hace = masDias(hoy, -364);
  if (!O.some((o) => o.fecha <= hace)) return 1;
  const antes = de(hace, masDias(hoy, -364 + VENTANA)), prom = de(hace, hoy) / 13;
  return prom > 0 ? Math.round(entre(antes / prom, 0.5, 1.5) * 100) / 100 : 1;
}

/** The orders expected in the four weeks after a day from clients who already buy: each client with a rhythm, on the date
 *  the rhythm marks (more than once when it orders often); one that is already past its date counts once, as late.
 *  monto: its average order of the last twelve months, by how much of it has come in from clients like it, by the season.
 *  t: the season (temporada). */
export function resurtidos(ordenes, hoy, t = temporada(ordenes, hoy)) {
  const fin = masDias(hoy, VENTANA), out = [];
  for (const c of porCliente(ordenes, hoy)) {
    if (!c.cada || c.dias > INACTIVO || !(c.prom > 0)) continue;
    const sig = masDias(c.ultima, c.cada), mas = (fecha, tarde, grupo) => out.push({ cliente: c.cliente, vendedor: c.vendedor, fecha, tarde, grupo, cada: c.cada, dias: c.dias, ultima: c.ultima, prom: Math.round(c.prom), monto: Math.round(c.prom * CUMPLE[grupo] * t) });
    if (sig > fin) continue;
    if (sig <= hoy) mas(sig, true, c.dias / c.cada <= 2.5 ? 'tarde' : 'muyTarde');
    else for (let f = sig; f <= fin; f = masDias(f, c.cada)) mas(f, false, c.cada <= 21 ? 'frecuente' : 'enFecha');
  }
  return out;
}

/** How well the reckoning of the reorders has done: for each of the last n windows of four weeks, what it expected with
 *  what was known then and what the clients with a rhythm ordered. temporadas: the season of each window, the latest first
 *  (as estimados gives them); without them each is taken from these orders. */
export function atino(ordenes, hoy, n = 12, temporadas = null) {
  const V = [];
  for (let i = 1; i <= n; i++) {
    const X = masDias(hoy, -VENTANA * i), t = temporadas && temporadas[i] != null ? temporadas[i] : temporada(ordenes, X);
    const con = new Set(porCliente(ordenes, X).filter((c) => c.cada && c.dias <= INACTIVO).map((c) => c.cliente));
    if (!con.size) continue;
    const esperaba = suma(resurtidos(ordenes, X, t), (r) => r.monto), entro = Math.round(neto(suma(ordenes.filter((o) => o.fecha > X && o.fecha <= masDias(X, VENTANA) && con.has(o.cliente)), (o) => o.total)));
    V.push({ desde: masDias(X, 1), hasta: masDias(X, VENTANA), esperaba, entro });
  }
  const conVenta = V.filter((v) => v.entro > 0);
  return { ventanas: V, ultima: V[0] || null, desvio: conVenta.length ? Math.round(media(conVenta.map((v) => Math.abs(v.esperaba - v.entro) / v.entro)) * 100) : null };
}

/** The kind of place, by what its type says: a distributor, a restaurant, bar or hotel, a shop, or something else. */
export const claseDe = (tipo) => { const t = String(tipo || ''); return /distribu|br[oó]ker|importador/i.test(t) ? 'dist' : /retail|tienda|autoservicio|vinater|departament/i.test(t) ? 'tienda' : /restaur|\bbar\b|hotel|caf[eé]|catering|evento/i.test(t) ? 'horeca' : t.trim() ? 'otro' : ''; };
/** The stage of a place that does not buy yet, by what the CRM says: 'inicial', 'proceso', or '' when it is not in the funnel
 *  (it already buys, or it was let go). An account with contacts and no stage has had its first contact. */
export const etapaDe = (e) => { const t = norm(e); return /^(en )?proceso$|^propuesta$|^negociaci[oó]n$/.test(t) ? 'proceso' : /^catalogado$|^compra regular$|^inactivo$|^rechazad[oa]$|^cerrad[oa]/.test(t) ? '' : 'inicial'; };

/** The company-wide figures the estimates rest on, from the whole model (before it is cut to one person's rows):
 *   temporadas  the season of the window that starts tomorrow, and of each of the twelve before it (for atino)
 *   anual       what a client of each kind buys in a year, on average: distributors, restaurants and hotels, and every account that is not a distributor
 *   primer      the first order of a new client of each kind (the median)
 *   prob        the chance that a place ends up buying, by its stage: where it starts (PRIOR) moved by what our own accounts have done
 *   n           how much history each figure has behind it */
export function estimados(m) {
  const hoy = m.hoy, O = m.ordenes || [], C = porCliente(O, hoy), tipo = new Map((m.directorio || []).map((d) => [d.nombre, d.tipo || '']));
  const desde = C.reduce((x, c) => (c.primera < x ? c.primera : x), hoy), act = C.filter((c) => c.total12 > 0), cls = (c) => claseDe(tipo.get(c.cliente));
  const de = (L, f) => L.map(f), dist = act.filter((c) => cls(c) === 'dist'), horeca = act.filter((c) => cls(c) === 'horeca'), directo = act.filter((c) => cls(c) !== 'dist');
  const nuevos = C.filter((c) => dias(desde, c.primera) > 90), nd = nuevos.filter((c) => cls(c) === 'dist'), nh = nuevos.filter((c) => cls(c) === 'horeca');
  const todos = Math.round(media(de(act, (c) => c.total12))), dir = directo.length >= 5 ? Math.round(media(de(directo, (c) => c.total12))) : todos, p0 = Math.round(mediana(de(nuevos, (c) => c.primerPedido)));
  const anual = { dist: dist.length >= 5 ? Math.round(media(de(dist, (c) => c.total12))) : todos, horeca: horeca.length >= 8 ? Math.round(media(de(horeca, (c) => c.total12))) : dir, directo: dir };
  const primer = { dist: nd.length >= 5 ? Math.round(mediana(de(nd, (c) => c.primerPedido))) : p0, horeca: nh.length >= 5 ? Math.round(mediana(de(nh, (c) => c.primerPedido))) : p0, todos: p0 };
  // The stages our accounts have been seen at before they bought, and whether they bought afterwards. Only people who
  // invoice count (who sells through a distributor never shows a first order), and only stages seen at least 60 days ago.
  const facturan = new Set(O.map((o) => o.vendedor)), primera = new Map(C.map((c) => [c.cliente, c.primera])), cli = new Map((m.seguimiento || []).map((s) => [`${s.persona}|${norm(s.cuenta)}`, s.cliente || '']));
  const cuentas = new Map();
  for (const c of m.contactos || []) { if (!facturan.has(c.persona)) continue; const k = `${c.persona}|${norm(c.cuenta)}`; if (!cuentas.has(k)) cuentas.set(k, []); cuentas.get(k).push(c); }
  const H = { inicial: [0, 0], proceso: [0, 0] };
  for (const [k, L] of cuentas) { const f1 = primera.get(cli.get(k) || '') || '';
    for (const e of ['inicial', 'proceso']) { const vista = L.filter((c) => etapaDe(c.etapa) === e).reduce((x, c) => (c.fecha < x ? c.fecha : x), '9'); if (vista === '9' || (f1 && f1 <= vista) || dias(vista, hoy) < 60) continue; H[e][0]++; if (f1) H[e][1]++; } }
  const p = (e) => Math.round((H[e][1] + PRIOR[e] * PESO_PRIOR) / (H[e][0] + PESO_PRIOR) * 100) / 100;
  return { temporadas: Array.from({ length: 13 }, (_, i) => temporada(O, masDias(hoy, -VENTANA * i))), anual, primer, prob: { lead: PRIOR.lead, inicial: p('inicial'), proceso: p('proceso') },
    n: { dist: dist.length, horeca: horeca.length, directo: directo.length, nuevos: nuevos.length, inicial: H.inicial, proceso: H.proceso } };
}

/** What a place that does not buy yet is worth: a year of purchases and its first order. lugar: { clase, valor: what whoever
 *  carries it says it is worth a year (0 when nobody has said) }. E: estimados. */
export function valorDe(lugar, E) {
  const k = lugar.clase === 'dist' ? 'dist' : lugar.clase === 'horeca' ? 'horeca' : 'directo', base = E.anual[k] || 0, p1 = E.primer[lugar.clase === 'dist' ? 'dist' : lugar.clase === 'horeca' ? 'horeca' : 'todos'] || 0;
  if (lugar.valor > 0) return { anual: Math.round(lugar.valor), primer: base > 0 ? Math.round(p1 * lugar.valor / base) : p1, ajustado: true };
  return { anual: base, primer: p1, ajustado: false };
}
