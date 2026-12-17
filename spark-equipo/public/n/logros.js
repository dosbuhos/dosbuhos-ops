// Wins (Eric, 17 Dec): new accounts (catalogaciones: a client's first order ever) and clients that came back (an order after
// more than 120 days without one), the last 30 days, first on Inicio and in the emails. Celebrated as a team, with Spark's ✦.
import { esc, dias, plural, MES, fechaCorta } from './vivo.js';
import { GENTE, CASA, peso, noEsCliente } from './num.js';

const nL = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const noCuenta = (c) => noEsCliente(c) || /^publico en general/.test(nL(c));
const mesAntes = (m) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
const Mes = (m) => MES[+m.slice(5, 7) - 1];

/** P: whose orders count. Returns { nuevas, regresos, mes, antes } with the wins of the last 30 days, newest first. */
export function logrosDe(D, P) {
  const hoy = D.hoy, por = new Map();
  for (const o of D.ordenes || []) { if (!o.fecha || o.fecha > hoy || !(o.total > 0) || noCuenta(o.cliente)) continue; (por.get(o.cliente) || por.set(o.cliente, []).get(o.cliente)).push(o); }
  const nuevas = [], regresos = [], mes = hoy.slice(0, 7), ma = mesAntes(mes);
  let enMes = 0, enAntes = 0;
  for (const [cliente, L] of por) {
    L.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
    const f = L[0];
    if (P.includes(f.vendedor)) { if (f.fecha.startsWith(mes)) enMes++; if (f.fecha.startsWith(ma)) enAntes++;
      if (dias(f.fecha, hoy) <= 30) nuevas.push({ cliente, quien: f.vendedor, fecha: f.fecha, total: f.total }); }
    for (let i = 1; i < L.length; i++) if (P.includes(L[i].vendedor) && dias(L[i].fecha, hoy) <= 30 && dias(L[i - 1].fecha, L[i].fecha) > 120) {
      regresos.push({ cliente, quien: L[i].vendedor, fecha: L[i].fecha, total: L[i].total, tras: dias(L[i - 1].fecha, L[i].fecha) }); break; }
  }
  const orden = (a, b) => (a.fecha < b.fecha ? 1 : -1);
  return { nuevas: nuevas.sort(orden), regresos: regresos.sort(orden), mes: enMes, antes: enAntes, nombreMes: Mes(mes), nombreAntes: Mes(ma) };
}

/** The block for the kit (fl.logros_bloque), or null when there is nothing to celebrate. */
export function logros(D, persona, tel) {
  const P = D.yo.admin ? (persona ? [persona] : [...GENTE, CASA]) : [D.yo.persona], L = logrosDe(D, P), hoy = D.hoy;
  if (!L.nuevas.length && !L.regresos.length) return null;
  const quien = (p) => (p === CASA ? 'La casa' : p), cuando = (f) => fechaCorta(f, hoy).toLowerCase(), vinos = (c) => (D.vinos_cuenta || []).filter((v) => nL(v.cliente) === nL(c)).map((v) => v.vino);
  const filas = [...L.nuevas.map((x) => { const V = vinos(x.cliente);
    return { titulo: esc(x.cliente), sub: esc(`${quien(x.quien)} abrió la cuenta · primer pedido ${peso(x.total / 1.4674)} · ${cuando(x.fecha)}${V.length ? ` · ${V.slice(0, 4).join(', ')}` : ''}`), tipo: 'Cuenta nueva' }; }),
    ...L.regresos.map((x) => ({ titulo: esc(x.cliente), sub: esc(`${quien(x.quien)} la recuperó tras ${plural(x.tras, 'día', 'días')} sin pedir · ${peso(x.total / 1.4674)} · ${cuando(x.fecha)}`), tipo: 'Regresó' }))];
  return { tel, titulo: persona || !D.yo.admin ? 'Logros' : 'Logros del equipo', cuenta: L.mes, estrellas: Math.min(L.mes, 12),
    resumen: `${L.mes === 1 ? 'cuenta nueva' : 'cuentas nuevas'} en ${L.nombreMes}. En ${L.nombreAntes}: ${L.antes}.`, filas: filas.slice(0, 5), mas: filas.length > 5 ? `y ${filas.length - 5} más en los últimos 30 días` : '' };
}
