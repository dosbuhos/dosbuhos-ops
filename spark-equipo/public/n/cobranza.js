// Cobranza on real data, in the shape the kit's screens take (kit/fw.js: cobranza_tel, cobro_ficha_tel, cobranza_comp).
// What is owed comes from Zoho (invoiced orders with a balance; due 30 days after the order) and what was done to collect it
// from the follow-ups people register here. Invoices the books still have to reconcile (sales to "Público en general",
// exports with no payment applied) are kept apart, as in today's app. Pure; what a person typed is escaped here.
import { esc, dias, plural, corta, MES, buzon, quien, pidio, primerTel, hiloCuenta } from './vivo.js';
import { GENTE, CASA, peso, sumar, pc, porConciliar } from './num.js';
import { norm, claveDe } from './cuentas.js';

const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, enc = encodeURIComponent, may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const esF = (s) => /^\d{4}-\d\d-\d\d$/.test(s || ''), hace = (d) => (d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`), punto = (t) => (/[.!?…"”]$/.test(t) ? t : `${t}.`);
const deQuien = (p) => (p === CASA ? 'Tito · casa' : p), suyo = (p) => (p === CASA ? 'la casa' : p);      // the house account: its name in a column, and after a client's name
const TRAMOS = [['Más de 90 días', 'r', (d) => d > 90], ['61 a 90', 'a', (d) => d > 60 && d <= 90], ['31 a 60', 'n', (d) => d > 30 && d <= 60], ['Todas', 'n', () => true]];
const EDADES = [['Hasta 30 días', (d) => d <= 30], ['31 a 60', (d) => d > 30 && d <= 60], ['61 a 90', (d) => d > 60 && d <= 90], ['Más de 90', (d) => d > 90]];
const tono = (d) => (d > 90 ? 'r' : d > 30 ? 'a' : 'n');

/** What is owed in the book in view, by client: the oldest invoice first. persona: one person, or '' for everybody the signed-in person may see. */
export function libro(D, persona = '') {
  const yo = D.yo, C = D.cobranza || {}, hoy = D.hoy, mes = hoy.slice(0, 7);
  const F0 = (C.facturas || []).filter((f) => (yo.admin ? !persona || f.vendedor === persona : f.vendedor === yo.persona));
  const G = new Map();      // what was done to collect from each client, the latest first
  for (const g of [...(C.gestiones || [])].sort((a, b) => (a.creado < b.creado ? 1 : a.creado > b.creado ? -1 : (b.id || 0) - (a.id || 0)))) { const k = norm(g.cliente); if (!G.has(k)) G.set(k, []); G.get(k).push(g); }
  const grupos = (L) => { const M = new Map();
    for (const f of L) { const g = M.get(f.cliente) || { cliente: f.cliente, vendedor: f.vendedor, facturas: [], saldo: 0, dias: -1e9 }; g.facturas.push(f); g.saldo += f.saldo; g.dias = Math.max(g.dias, f.dias == null ? 0 : f.dias); if (f.comentario) g.comentario = f.comentario; M.set(f.cliente, g); }
    return [...M.values()].map((g) => { const gs = G.get(norm(g.cliente)) || [], u = gs[0] || null, p = gs.find((x) => esF(x.promesa)) || null;
      g.facturas.sort((a, b) => (b.dias || 0) - (a.dias || 0));
      return { ...g, gestiones: gs, ultima: u, sinGestion: u ? Math.max(0, dias(u.creado, hoy)) : null,
        promesa: p ? { fecha: p.promesa, monto: Math.min(p.monto > 0 ? p.monto : g.saldo, g.saldo), vencida: p.promesa < hoy, delMes: p.promesa.slice(0, 7) === mes && p.promesa >= hoy } : null }; })
      .sort((a, b) => b.dias - a.dias || b.saldo - a.saldo); };
  const F = F0.filter((f) => !porConciliar(f)), FC = F0.filter(porConciliar), L = grupos(F), clientes = new Set(F0.map((f) => norm(f.cliente)));
  return { F, L, conciliar: grupos(FC), mes, gestionesMes: (C.gestiones || []).filter((g) => clientes.has(norm(g.cliente)) && String(g.creado || '').slice(0, 7) === mes).length };
}
/** One client of the book, by its name in a route. */
export const clienteDe = (D, nombre) => { const B = libro(D), k = norm(nombre); return [...B.L, ...B.conciliar].find((g) => norm(g.cliente) === k) || null; };

// What the band and the bars say about a book.
function cifras(B) {
  const total = sumar(B.F, (f) => f.saldo), v90 = B.F.filter((f) => (f.dias || 0) > 90), viejo = sumar(v90, (f) => f.saldo), prom = B.L.filter((g) => g.promesa && !g.promesa.vencida);
  return { total, viejo, n: B.F.length, m: B.L.length, m90: new Set(v90.map((f) => f.cliente)).size, prometido: sumar(prom, (g) => g.promesa.monto), nProm: prom.length,
    delMes: sumar(B.L.filter((g) => g.promesa && g.promesa.delMes), (g) => g.promesa.monto), edades: EDADES.map(([t, es]) => [t, Math.round(sumar(B.F.filter((f) => es(f.dias || 0)), (f) => f.saldo))]) };
}
// The lists of the page: the chips with their counts, the one in view and its clients.
function listas(B, pedido) {
  const C = [...TRAMOS.map(([t, k, es]) => [t, k, B.L.filter((g) => es(g.dias))]), ...(B.conciliar.length ? [['Por conciliar', 'n', B.conciliar]] : [])];
  const filtro = C.some(([t]) => t === pedido) ? pedido : C[0][2].length ? C[0][0] : 'Todas';
  return { filtros: C.map(([t, k, L]) => [t, L.length, k]), filtro, lista: C.find(([t]) => t === filtro)[2] };
}
const NOTA = { 'Por conciliar': 'Facturas a "Público en general" y de exportación que en Zoho no tienen pago aplicado. No cuentan en el vencido: toca a Contabilidad conciliarlas.' };
// Who needs a call: more than 90 days overdue and nobody has followed up in the last 30 days.
const sinGestion = (B) => B.L.filter((g) => g.dias > 90 && (g.sinGestion == null || g.sinGestion > 30)).sort((a, b) => b.saldo - a.saldo);
const debe = (g, pausa) => `${peso(g.saldo)} en ${plural(g.facturas.length, 'factura', 'facturas')}${g.facturas.length > 1 ? `. La más vieja, de ${g.dias} días` : ` de ${g.dias} días`}.${pausa ? ' Envíos pausados.' : ''}`;
// What the collection file says of a client, when nobody has registered a follow-up in Spark: it goes with what the client owes.
const nota = (g) => (!g.ultima && g.comentario ? ` Nota de cobranza: ${esc(punto(corta(g.comentario, 70)))}` : '');
const vieja = (g) => (g.dias > 0 ? [plural(g.dias, 'día', 'días'), tono(g.dias)] : ['Al corriente', 'g']);
const promete = (g, mes) => (!g.promesa ? 'Sin promesa' : g.promesa.vencida ? `Era para el ${dm(g.promesa.fecha)}` : g.promesa.fecha.slice(0, 7) === mes ? peso(g.promesa.monto) : `${peso(g.promesa.monto)} en ${MES[+g.promesa.fecha.slice(5, 7) - 1].slice(0, 3)}`);
const dirDe = (D, cliente) => (D.directorio || []).find((d) => norm(d.nombre) === norm(cliente)) || {};
const ruta = (g) => `#/cuentas/cobranza/${enc(g.cliente)}`;

// ---------------- Cobranza, phone (kit: fw.cobranza_tel). est: { filtro, todas } ----------------
export function cobTel(D, est = {}) {
  const yo = D.yo, B = libro(D), c = cifras(B), V = listas(B, est.filtro), U = sinGestion(B), ver = est.todas ? V.lista : V.lista.slice(0, 30), tu = yo.admin ? 'del' : 'de tu', tope = Math.max(1, ...c.edades.map(([, v]) => v));
  return { titulo: 'Cobranza', buzon: buzon(D), hero: [yo.admin ? 'Por cobrar del equipo' : 'Por cobrar de tus cuentas', peso(c.total), c.n ? `${plural(c.n, 'factura', 'facturas')} de ${plural(c.m, 'cliente', 'clientes')}` : 'Nadie debe nada.'],
    banda: [['Vencido de más de 90 días', peso(c.viejo), c.viejo ? `${pc(c.viejo, c.total)}% ${tu} saldo, en ${plural(c.m90, 'cliente', 'clientes')}.` : 'Nada tan viejo.', c.viejo ? 'r' : null],
      ['Prometido', peso(c.prometido), c.nProm ? `${c.nProm === 1 ? '1 cliente dijo' : `${c.nProm} clientes dijeron`} cuándo ${c.nProm === 1 ? 'paga' : 'pagan'}.` : 'Nadie ha dicho cuándo paga.', null]],
    urgente: ['Sin gestión en 30 días', U.slice(0, 3).map((g) => [esc(g.cliente) + (yo.admin ? ` · ${esc(suyo(g.vendedor))}` : ''), `${debe(g, dirDe(D, g.cliente).pausa)}${g.promesa ? '' : ' Sin promesa de pago.'}${nota(g)}`, g.sinGestion == null ? 'Sin gestión' : plural(g.sinGestion, 'día', 'días'), ruta(g)]),
      U.length, U.length > 3 ? `Los 3 que más deben; los otros ${U.length - 3} están en la lista.` : ''],
    filtros: V.filtros, filtro: V.filtro, nota: NOTA[V.filtro] || 'La factura más vieja primero. Toca un cliente para ver sus facturas y registrar la gestión.',
    filas: ver.map((g) => { const e = vieja(g);
      return [esc(g.cliente), peso(g.saldo), plural(g.facturas.length, 'factura', 'facturas'), e[0], e[1],
        esc([yo.admin ? deQuien(g.vendedor) : '', g.ultima ? `Última gestión ${hace(g.sinGestion)}` : 'Sin gestión', !g.promesa ? 'sin promesa' : g.promesa.vencida ? `prometió pagar el ${dm(g.promesa.fecha)}` : `paga el ${+g.promesa.fecha.slice(8)} de ${MES[+g.promesa.fecha.slice(5, 7) - 1]}`].filter(Boolean).join(' · ')), ruta(g)]; }),
    vacio: V.filtro === 'Todas' ? 'Nadie debe nada.' : 'Ningún cliente en esta lista.', resto: V.lista.length > ver.length ? `Ver los ${V.lista.length - ver.length} restantes` : '',
    edades: { total: peso(c.total), filas: c.edades, tope } };
}

// What both cards say about one client's debt.
function ficha(D, g) {
  const hoy = D.hoy, Y = hoy.slice(0, 4), d = dirDe(D, g.cliente), c = (D.clientes || []).find((x) => x.cliente === g.cliente), s = (D.seguimiento || []).find((x) => x.cliente === g.cliente) || (D.seguimiento || []).find((x) => norm(x.cuenta) === norm(g.cliente));
  return { d, c, s, tel: primerTel(d.telefono), contacto: [[d.contacto, d.puesto].filter(Boolean).join(', '), d.telefono].filter(Boolean).join(' · '),
    lugar: [d.ciudad || d.zona_nombre, String(d.tipo || '').toLowerCase()].filter(Boolean), pausa: d.pausa ? `Envíos pausados${esF(d.pausa) ? ` desde el ${dm(d.pausa)}` : ''}` : '', compro: [`Compró ${Y}`, c ? peso(c.actual) : '—'],
    facturas: g.facturas.map((f) => ({ k: esc(`${f.factura || 'Sin número'} · ${dm(f.fecha)}`), saldo: peso(f.saldo), edad: (f.dias || 0) > 0 ? plural(f.dias, 'día', 'días') : esF(f.vence) ? `vence el ${dm(f.vence)}` : 'al corriente', rojo: (f.dias || 0) > 90 })),
    gestiones: g.gestiones.map((x) => [`${dm(x.creado)}${x.por ? ` (${esc(GENTE.find((p) => String(x.por).startsWith(p)) || pidio(x.por))})` : ''}:`, esc(punto(corta(x.nota, 400))) + (esF(x.promesa) ? ` Prometió pagar el ${dm(x.promesa)}${x.monto > 0 ? `: ${peso(x.monto)}` : ''}.` : '')]),
    irCuenta: s ? `#/cuentas/seguimiento/${enc(claveDe(D, s))}` : '' };
}
const prometeN = (g) => (!g.promesa ? ['Sin promesa', '', ''] : [peso(g.promesa.monto), g.promesa.vencida ? `era para el ${dm(g.promesa.fecha)}` : `el ${+g.promesa.fecha.slice(8)} de ${MES[+g.promesa.fecha.slice(5, 7) - 1]}`, g.promesa.vencida ? 'r' : '']);

/** What one client owes, as a sheet on the phone (kit: fw.cobro_ficha_tel). null when the name is of no client this person may see. */
export function cobFichaTel(D, nombre, est = {}) {
  const g = clienteDe(D, nombre); if (!g) return null;
  const f = ficha(D, g), p = prometeN(g), tramo = TRAMOS.find(([, , es]) => es(g.dias));
  return { hilo: hiloCuenta(D, g.cliente, est, true), titulo: esc(g.cliente), antes: esc(['Cobranza', ...f.lugar, D.yo.admin ? deQuien(g.vendedor) : ''].filter(Boolean).join(' · ')), nombre: esc(g.cliente), sub: esc(f.contacto), bajo: 40,
    etiquetas: [...(g.dias > 30 ? [[tramo[0], tramo[1] === 'n' ? 'a' : tramo[1]]] : []), ...(g.sinGestion == null ? [['Sin gestión', g.dias > 90 ? 'r' : 'n']] : g.sinGestion > 30 ? [[`Sin gestión hace ${g.sinGestion} días`, 'r']] : []), ...(f.pausa ? [['Envíos pausados', 'r']] : [])],
    acciones: f.tel ? [['WhatsApp', 'wa'], ['Llamar', 'tel']] : [],
    numeros: [['Saldo', peso(g.saldo), plural(g.facturas.length, 'factura', 'facturas'), g.dias > 90 ? 'r' : ''], ['Promete', p[0], p[1], p[2]],
      [`Compró en ${D.hoy.slice(0, 4)}`, f.compro[1], f.c && f.c.ultima_factura ? `última factura el ${+f.c.ultima_factura.slice(8)} de ${MES[+f.c.ultima_factura.slice(5, 7) - 1]}` : '', '']],
    facturas: f.facturas.map((x) => [x.k, x.saldo, x.edad, x.rojo ? 'r' : '']), gestiones: f.gestiones, enlace: f.irCuenta ? 'Abrir la ficha de la cuenta' : '', ir: f.irCuenta, tel: f.tel, cliente: g.cliente };
}

// ---------------- Cobranza with the card, computer (kit: fw.cobranza_comp). est: { persona, filtro, elegida: a client's name or null } ----------------
export function cobComp(D, est = {}) {
  const yo = D.yo, persona = yo.admin ? est.persona || '' : '', B = libro(D, persona), c = cifras(B), V = listas(B, est.filtro), U = sinGestion(B), mes = MES[+D.hoy.slice(5, 7) - 1], tope = Math.max(1, ...c.edades.map(([, v]) => v));
  const el = est.elegida === null ? null : (est.elegida && [...B.L, ...B.conciliar].find((g) => norm(g.cliente) === norm(est.elegida))) || V.lista[0] || null;
  let fichaD = null;
  if (el) { const f = ficha(D, el), p = prometeN(el);
    fichaD = { hilo: hiloCuenta(D, el.cliente, est), antes: esc([deQuien(el.vendedor), ...f.lugar].filter(Boolean).join(' · ')), nombre: esc(el.cliente), sub: f.pausa || esc(f.contacto), acciones: f.tel ? [['Llamar', 'tel'], ['WhatsApp', 'wa']] : [],
      numeros: [['Saldo', peso(el.saldo), '', el.dias > 30 ? 'r' : ''], el.promesa ? ['Promete', p[0], p[1], ''] : ['Promete', '—', 'Sin promesa', ''], [f.compro[0], f.compro[1], '', '']], facturas: f.facturas.map((x) => [x.k, `${x.saldo} · ${x.edad}`]), gestiones: f.gestiones,
      enlaces: f.irCuenta ? ['Abrir la ficha de la cuenta'] : [], tel: f.tel, irCuenta: f.irCuenta }; }
  return { titulo: 'Cobranza', panel: '', buzon: buzon(D), quien: quien(yo).etiqueta,
    banda: [['Por cobrar', peso(c.total), c.n ? `${plural(c.n, 'factura', 'facturas')} de ${plural(c.m, 'cliente', 'clientes')}.` : 'Nadie debe nada.', null],
      ['Vencido de más de 90 días', peso(c.viejo), c.viejo ? `${pc(c.viejo, c.total)}% del saldo, en ${plural(c.m90, 'cliente', 'clientes')}.` : 'Nada tan viejo.', c.viejo ? 'r' : null],
      [`Se espera cobrar en ${mes}`, peso(c.delMes), `${c.delMes ? 'Según lo que prometió cada cliente.' : 'Nadie ha prometido pagar este mes.'} Gestiones del mes: ${B.gestionesMes}.`, null]],
    edades: c.edades.map(([t, v], i) => [t, Math.round(v / tope * 100), peso(v), i === 3]),
    urgente: ['Sin gestión en 30 días', U.slice(0, 3).map((g) => [esc(g.cliente) + (yo.admin && !persona ? ` · ${esc(suyo(g.vendedor))}` : ''), debe(g, dirDe(D, g.cliente).pausa) + nota(g), g.sinGestion == null ? 'Sin gestión' : plural(g.sinGestion, 'día', 'días'), 'Abrir', ruta(g)]),
      U.length, U.length > 3 ? `Son los 3 que más deben. Los otros ${U.length - 3} están en la lista.` : ''],
    personas: yo.admin ? ['Equipo', ...GENTE] : null, persona: persona || 'Equipo', filtros: V.filtros, filtro: V.filtro, nota: NOTA[V.filtro] || 'La factura más vieja primero.', vacio: V.filtro === 'Todas' ? 'Nadie debe nada.' : 'Ningún cliente en esta lista.', mes: mes.slice(0, 3),
    filas: V.lista.map((g) => ({ k: g.cliente, cliente: esc(g.cliente), persona: esc(deQuien(g.vendedor)), facturas: String(g.facturas.length), saldo: peso(g.saldo), vieja: vieja(g),
      gestion: g.ultima ? esc(punto(`${may(hace(g.sinGestion))}. ${corta(g.ultima.nota, 64)}`)) : esc(corta(g.comentario || '', 64)) || 'Sin gestión', pronostico: promete(g, B.mes), sel: !!el && el.cliente === g.cliente })),
    ficha: fichaD, elegida: el ? el.cliente : '', tel: fichaD ? fichaD.tel : '', irCuenta: fichaD ? fichaD.irCuenta : '' };
}
