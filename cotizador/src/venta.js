// The salesperson's Velada (Eric, 24 Dec 2026: "I just want to limit. I don't want him to see all the internal numbers").
// Same page, same prices, same proposal; what is internal is cut here, on the server, so it never reaches the browser:
// costs, margin, staff pay, commissions, the accounting documents and the change log. No approval step, and nothing on
// the page says that something is missing. What the page needs from the cost side (the operation charge inside the rent)
// is worked out here and only the charge goes back.
//
// In the pages, internal parts sit between marks: HTML <!--[i--> … <!--i]-->, JS /*[i*/ … /*i]*/, each with an optional
// replacement for the salesperson after a bar: <!--| … i]--> and /*| … i]*/. For Eric and Melanie the marks are comments.
import '../public/reglas.js';
const V = globalThis.VELADA;

const PROHIBIDO = /margen|comisi[oó]n|costoNomina|salarioDiario|efectivoFactor|costInputs|VELADA\.pagos|HUBV|rentaMelanie|Números internos|3\.33|tiempo extra|n[oó]mina|\/api\/cambios|method: "DELETE"/i;
export function vistaVenta(texto, esScript) {
  let s = texto.replace(/<!--\[i-->([\s\S]*?)<!--(?:\|([\s\S]*?))?i\]-->/g, (_, a, b) => b || '').replace(/\/\*\[i\*\/([\s\S]*?)\/\*(?:\|([\s\S]*?))?i\]\*\//g, (_, a, b) => b || '');
  // Comments tell the why of every rule: they stay with us.
  s = s.replace(/<!--(?!\[if)[\s\S]*?-->/g, '').replace(/^[ \t]*\/\/.*$/gm, '').replace(/(^|[;{}(),\]\s])[ \t]{1,}\/\/ .*$/gm, '$1').replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*$/gm, '');
  s = s.replace(/\n{2,}/g, '\n');
  if (!esScript) s = s.replace('</head>', '<style>.adm{display:none!important}</style></head>');
  const mal = PROHIBIDO.exec(s);
  if (mal) throw new Error('vista de ventas: quedó "' + mal[0] + '"');   // better no page than a leaked number
  return s;
}
/** The English texts without the lines that talk about costs or pay (they no longer appear on the page). */
export const inglesVenta = (t) => t.split('\n').filter((l) => !/margen|margin|comisi|commission|n[oó]mina|payroll|costos? (de|real)|Lalo'?s? (sheet|food|hoja)|hoja de Lalo|n[uú]meros internos|hora extra|overtime|Solo interno|· costo|con cargas|no es deducible|Contabilidad/i.test(l) || !/^\s*"/.test(l)).join('\n').replace(/^\s*\/\/.*$/gm, '');

/** The first name is how a quote says whose it is ("Prepara: Luis"). */
export const nombreDe = (who) => String(who.name || who.email || '').trim().split(/[\s@]/)[0];
export const esSuya = (row, who) => !!row && String(row.por || '').trim().toLowerCase().split(/\s+/)[0] === nombreDe(who).toLowerCase();

// Fields only Eric and Melanie set: kept as they are when the salesperson saves; the internal note isn't even sent.
const NUESTROS = ['cz_nint', 'fb_menu_pp', 'st_mescasa', 'st_trans', 'st_trans_m', 'st_comida', 'sp_val_t', 'sp_ban_t'];
export function datosParaVenta(data) {
  const d = { ...(data || {}) }; delete d._calc; delete d._prop; d._int = false; d.cz_nint = ''; return d;
}
const r2 = (x) => Math.round((x || 0) * 100) / 100, ceros = (x, max) => Math.min(max, Math.max(0, Number(x) || 0));
export function operacion(q, CFG) {
  const c = (q && q.calc) || {}, crew = c.crew || {}, renta = !!q.renta;
  const auto = Math.round((CFG.stdMesero || 150) * ceros(q.hAp, 30)), nVal = ceros(q.nVal, 50), nBan = ceros(q.nBan, 50);
  const tVal = q.tVal == null ? (CFG.valet || auto) : ceros(q.tVal, 1e5), tBan = q.tBan == null ? (CFG.banos || auto) : ceros(q.tBan, 1e5);
  const PG = V.pagos(c, CFG, {}), K = PG.costo, costo = K.extraCosto + K.externos + K.transporte + K.comida + (renta ? K.complementoCosto : 0);
  const op = costo > 0.5 ? Math.ceil(costo * (1 + (CFG.margenOperacion || 0) / 100) / 100) * 100 : 0;
  return { costo, personas: PG.filas.length, op, sup: renta && crew.lider > 0, tVal, tBan, ayuda: (nVal * tVal + nBan * tBan) * (CFG.efectivoFactor || 1) };
}
/** Same as costInputs() on the page, for quotes saved by the salesperson. */
export function insumos(F, pax, CFG, costos, P) {
  const top = 1 / 3.33, CS = costos || [], ratio = (nm) => { const c = CS.find((x) => x.menu === nm); return c && c.costo > 0 && c.precio > 0 ? c.costo / c.precio : null; };
  const nm = F.menu ? P.menus[String(F.menu)] : '', rm = nm ? ratio(nm) : null, rc = ratio('Canapés de la casa'), rb = ratio(F.bot < 190 ? 'Barra botanera de feria · hasta 2 h' : 'Barra botanera de feria · hasta 5 h');
  const alimentos = (F.menu || 0) * pax * (rm ?? top) + (F.canpp || 0) * pax * (rc ?? top) + (F.bot || 0) * pax * (rb ?? top);
  const VN = CFG.vino || {}, porInv = F.h ? (VN.b3 || 0.77) + (VN.bh || 0.255) * Math.max(0, F.h - 3) : 0;
  const copas = ((F.cpv || F.cpz) ? pax / 2 : 0) + (F.sobV && !F.sobCub ? F.sobH * pax : 0) + (F.tp || 0) * (F.tw || 0), bar = porInv * (F.bpx || 0);
  return { alimentos: Math.round(alimentos), botellas: r2((F.grb ? 0 : bar) + copas / 5), botellasGR: r2(F.grb ? bar : 0), otros: Math.round(F.h ? (P.barNA[F.h] || 0) * (F.nal || 0) * 0.3 : 0),
    fuente: (F.menu ? rm != null : true) && (!F.canpp || rc != null) && (!F.bot || rb != null) ? 'lalo' : 'tope' };
}
/** What the salesperson saves, completed: our own fields as they were, and the cost side of the numbers, so the event
 *  page and the margin read the same as if Eric or Melanie had saved it. */
export function completar(data, previo, { CFG, lalo, P }) {
  const d = { ...(data || {}) }, a = previo || {};
  for (const k of NUESTROS) if (a[k] !== undefined) d[k] = a[k]; else delete d[k];
  d._int = !!a._int;
  const C = d._calc; if (!C || typeof C !== 'object') return d;
  C.notasInternas = String(d.cz_nint || '');
  if (C.base !== undefined) { C.baseComision = C.base; delete C.base; }
  if (C.insumo) { C.costIn = insumos(C.insumo, C.pax || 0, CFG, lalo.costos, P); delete C.insumo; }
  if (C.loza && lalo.loza && C.loza.porInvitado) { const f = 1 + (lalo.loza.margen || 0), kits = [lalo.loza.tiempos, lalo.loza.parrillada, lalo.loza.bocados, lalo.loza.barra, lalo.loza.bocados + lalo.loza.barra].filter(Boolean);
    const kit = kits.find((k) => Math.ceil(k * f - 1e-9) === C.loza.porInvitado) ?? C.loza.porInvitado / f; C.loza.costo = r2(kit * C.pax); }
  if (C.operacion) {
    const nuestro = { lider: C.crew?.lider || 0, coc: C.crew?.coc || 0, lav: C.crew?.lav || 0 };
    const o = operacion({ renta: C.renta, calc: { pax: C.pax, consumo: C.consumo, consumoTour: C.tourIngreso, priv: true, montajeAntes: C.montajeAntes, hrs: C.hrs, H: C.H, fact: C.fact, crew: nuestro, transporte: C.transporte, comida: C.comida, fechaIso: C.fechaIso, inicio: C.inicio, postre: C.postre, cocinaFin: C.cocinaFin, meserosCasa: C.meserosCasa } }, CFG);
    C.operacion = { cobro: C.operacion.cobro, costo: C.operacion.cobro || C.incluido ? r2(o.costo) : 0, margen: CFG.margenOperacion, personas: o.personas };
  }
  return d;
}
/** Tableware as a price per guest: the rental cost with its margin already in, so the page prices the same without either. */
export function lozaVenta(l) {
  if (!l) return null; const f = 1 + (l.margen || 0), o = { desde: l.desde };
  for (const k of ['tiempos', 'parrillada', 'bocados', 'barra']) o[k] = (l[k] || 0) * f;
  return o;
}
