// Cuentas, "Cómo va cada una" on real data, in the shape the kit's screens take (kit/fw.js: comova_tel, comova_comp).
// A client's money here is what Zoho invoiced (with taxes), this year against last year to the same date, as on today's
// "Cómo va cada una"; its rhythm and its orders come from its sales orders. Pure; what a person typed is escaped here.
import { esc, dias, plural, MES, buzon, quien } from './vivo.js';
import { GENTE, CASA, peso, sumar, pc, noEsCliente } from './num.js';
import { norm, claveDe, copeoDe } from './cuentas.js';

const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, enc = encodeURIComponent, may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const signo = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}%`, conSigno = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${peso(Math.abs(n))}`;
const deQuien = (p) => (p === CASA ? 'Tito · casa' : p), suyo = (p) => (p === CASA ? 'la casa' : p);      // the house account: its name in a column, and after a client's name
const UMBRAL = 30000;      // a move of this many pesos against last year is worth a line (today's app uses the same)
const FASES = ['Contacto inicial', 'En proceso', 'Catalogado', 'Compra regular'];
const RITMO = { 'Al corriente': 'g', 'Ya le tocaba': 'a', Inactivo: 'n', Nuevo: 'acc' };
const FILTROS = [['Todas', 'n', () => true], ['Ya les tocaba', 'a', (c) => c.ritmo === 'Ya le tocaba'], ['Al corriente', 'g', (c) => c.ritmo !== 'Ya le tocaba' && c.ritmo !== 'Inactivo'], ['Inactivas', 'n', (c) => c.ritmo === 'Inactivo']];

// Everything both screens say, worked out once. persona: one person, or '' for everybody the signed-in person may see.
function cuenta(D, persona) {
  const yo = D.yo, hoy = D.hoy, Y = +hoy.slice(0, 4), mes = hoy.slice(0, 7), P = yo.admin ? (persona ? [persona] : [...GENTE, CASA]) : [yo.persona];
  const L = (D.clientes || []).filter((c) => P.includes(c.vendedor) && !noEsCliente(c.cliente)).sort((a, b) => b.actual - a.actual), R = (D.pedidos || []).filter((r) => P.includes(r.vendedor));
  const O = (D.ordenes || []).filter((o) => P.includes(o.vendedor)), deMes = (m) => O.filter((o) => o.fecha.slice(0, 7) === m), prom = (X) => (X.length ? Math.round(sumar(X, (o) => o.total) / X.length) : null);
  const antes = new Date(Date.UTC(Y, +hoy.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
  const porCliente = new Map(); for (const o of O) { const g = porCliente.get(o.cliente) || { doce: 0, ultimo: '' }; if (dias(o.fecha, hoy) <= 365) g.doce += o.total; if (o.fecha > g.ultimo) g.ultimo = o.fecha; porCliente.set(o.cliente, g); }
  const S = (D.seguimiento || []).filter((s) => P.includes(s.persona)), deCliente = new Map(); for (const s of S) if (s.cliente && !deCliente.has(s.cliente)) deCliente.set(s.cliente, s);
  const filas = L.map((c) => { const s = deCliente.get(c.cliente) || null, o = porCliente.get(c.cliente) || { doce: 0, ultimo: '' }, cp = copeoDe(D, s || { cuenta: c.cliente, cliente: c.cliente, persona: c.vendedor });
    return { c, s, doce: o.doce, ultimo: o.ultimo || c.ultima_factura || '', dif: c.actual - c.pasado_mp, copeo: cp, ir: s ? `#/cuentas/seguimiento/${enc(claveDe(D, s))}` : '' }; });
  // the biggest moves in pesos against the same date last year (a percentage alone hides how much a client is worth)
  const perd = filas.filter((f) => f.dif <= -UMBRAL && (f.c.cambio_pct == null || f.c.cambio_pct <= -30)).sort((a, b) => a.dif - b.dif);
  const gan = filas.filter((f) => f.dif >= UMBRAL && (f.c.cambio_pct == null || f.c.cambio_pct >= 25)).sort((a, b) => b.dif - a.dif);
  // of the clients who ordered in the last 90 days, how many have been to the winery (a contact 'Visita del cliente a la bodega')
  const nB = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const fueron = (D.contactos || []).filter((k) => /bodega/i.test(k.actividad || '')).map((k) => nB(k.cuenta));
  const act = [...porCliente].filter(([, g]) => g.ultimo && dias(g.ultimo, hoy) <= 90).map(([c]) => nB(c));
  const bodega = { n: act.filter((c) => fueron.some((f) => f === c || (f.length > 4 && c.length > 4 && (f.includes(c) || c.includes(f))))).length, de: act.length };
  const anual = sumar(R, (r) => sumar(r.nuevos_anio || [], (x) => x)), enAnio = Array.from({ length: 12 }, (_, i) => sumar(R, (r) => (r.nuevos_anio || [])[i] || 0));
  // before the worker sends the year month by month, the six months it does send
  if (!R.some((r) => r.nuevos_anio)) for (const r of R) for (const x of r.nuevos_por_mes || []) if (x.mes.slice(0, 4) === String(Y)) enAnio[+x.mes.slice(5, 7) - 1] += x.n;
  return { P, Y, mes, L, R, filas, perd, gan, bodega, actual: sumar(L, (c) => c.actual), mp: sumar(L, (c) => c.pasado_mp), pasado: sumar(L, (c) => c.pasado),
    activos: sumar(R, (r) => r.activos_90), clientes: sumar(R, (r) => r.clientes), nuevosMes: R.flatMap((r) => r.nuevos_mes || []), enAnio, nAnio: sumar(enAnio, (x) => x), volvieron: sumar(R, (r) => r.nuevos_anio_volvieron || 0), hayAnio: anual > 0 || R.some((r) => r.nuevos_anio),
    pedMes: deMes(mes).length, promMes: prom(deMes(mes)), promAntes: prom(deMes(antes)), antes, S };
}
const cambioDe = (c) => (c.cambio_pct == null ? [c.actual > 0 ? 'nuevo' : '', c.actual > 0 ? 'acc' : 'n'] : [signo(Math.round(c.cambio_pct)), c.cambio_pct >= 0 ? 'g' : 'r']);
// What is said of a client that moved: where it was and where it is, and why if the orders say why.
const movio = (f) => { const c = f.c;
  if (f.dif > 0) return c.cambio_pct == null ? `Cliente nuevo.${c.dias_sin_pedir != null ? ` Último pedido ${c.dias_sin_pedir === 0 ? 'hoy' : `hace ${plural(c.dias_sin_pedir, 'día', 'días')}`}.` : ''}` : `${peso(c.pasado_mp)} a ${peso(c.actual)}. ${signo(Math.round(c.cambio_pct))}.`;
  return `${peso(c.pasado_mp)} a ${peso(c.actual)}. ${c.ritmo === 'Ya le tocaba' ? `Ya le tocaba pedir: ${c.dias_sin_pedir} días.` : c.ritmo === 'Inactivo' ? `Inactivo: ${c.dias_sin_pedir} días sin pedir.` : c.dias_sin_pedir > 30 ? `Sin pedido en ${c.dias_sin_pedir} días.` : `${signo(Math.round(c.cambio_pct))}.`}`; };
const NADIE = [`Ningún cliente ha bajado ${peso(UMBRAL)} o más contra el año pasado.`, `Ningún cliente ha subido ${peso(UMBRAL)} o más contra el año pasado.`];
// The list in view: the chips with their counts and the clients of the one chosen.
function listas(K, pedido) {
  const C = [...FILTROS.map(([t, k, es]) => [t, k, K.filas.filter((f) => es(f.c))]), ['Con copeo', 'n', K.filas.filter((f) => f.copeo)]], filtro = C.some(([t]) => t === pedido) ? pedido : 'Todas';
  return { filtros: C.map(([t, k, X]) => [t, X.length, k]), filtro, lista: C.find(([t]) => t === filtro)[2] };
}
// The year's new clients in words: how many came back to order, and this month's.
const nuevosAnio = (K) => `${K.hayAnio && K.nAnio ? `${K.volvieron === 1 ? '1 ya volvió' : `${K.volvieron} ya volvieron`} a pedir (${pc(K.volvieron, K.nAnio)}%). ` : ''}${may(MES[+K.mes.slice(5, 7) - 1])}: ${K.nuevosMes.length ? `${K.nuevosMes.length} (${esc(K.nuevosMes.slice(0, 2).join(', '))}${K.nuevosMes.length > 2 ? '…' : ''})` : 'ninguno todavía'}.`;
const nuevosDice = (K) => (!K.hayAnio ? '' : `En el año: ${K.nAnio}${K.nAnio ? `, y ${K.volvieron === 1 ? '1 ya volvió' : `${K.volvieron} ya volvieron`} a pedir${K.nAnio ? ` (${pc(K.volvieron, K.nAnio)}%)` : ''}` : ''}.`);
// Where each account stands, and what the ones that do not buy yet could be worth in a year: what an account of its kind
// buys from us on average (the directory says the kind and what each one bought this year).
function embudo(D, K) {
  const E = (D.embudo || []).filter((e) => K.P.includes(e.persona)), dir = new Map((D.directorio || []).map((d) => [norm(d.nombre), d])), compran = (D.directorio || []).filter((d) => d.vendido > 0);
  // the average of its kind when at least three of that kind buy; otherwise what the account in the middle of all of them buys (one big distributor would pull an average up)
  const medio = (L) => (L.length ? sumar(L, (d) => d.vendido) / L.length : 0), V = compran.map((d) => d.vendido).sort((a, b) => a - b), general = V.length ? (V[(V.length - 1) >> 1] + V[V.length >> 1]) / 2 : 0;
  const deTipo = (t) => { const X = compran.filter((d) => d.tipo && d.tipo === t); return X.length >= 3 ? medio(X) : general; };
  const vendido = new Map(K.S.filter((s) => s.cliente).map((s) => [norm(s.cuenta), (K.L.find((c) => c.cliente === s.cliente) || {}).actual || 0]));
  const etapas = FASES.map((f, i) => { const nombres = E.flatMap((e) => (e.fases.find((x) => x.fase === f) || { cuentas: [] }).cuentas), n = sumar(E, (e) => (e.fases.find((x) => x.fase === f) || { n: 0 }).n);
    return { f, n, estimado: i < 2, valor: Math.round(i < 2 ? sumar(nombres, (c) => deTipo((dir.get(norm(c)) || {}).tipo)) : sumar(nombres, (c) => vendido.get(norm(c)) || 0)) }; });
  return { etapas, sin: sumar(E, (e) => e.sin_fase || 0), ganar: etapas[0].valor + etapas[1].valor, nGanar: etapas[0].n + etapas[1].n };
}

// The winery visits of the active clients, in words (Eric, 16 Dec: who has been to the winery and who has not).
const vinieron = (K) => (!K.bodega.de ? '' : K.bodega.n ? `${K.bodega.n} de ${K.bodega.de} ya vinieron a la bodega.` : 'Ninguno ha venido a la bodega todavía.');

// ---------------- Cómo va cada una, computer (kit: fw.comova_comp). est: { persona, filtro, todas } ----------------
export function comovaComp(D, est = {}) {
  const yo = D.yo, persona = yo.admin ? est.persona || '' : '', K = cuenta(D, persona), V = listas(K, est.filtro), E = embudo(D, K), ver = est.todas ? V.lista : V.lista.slice(0, 12), Y = K.Y, ch = K.mp ? Math.round((K.actual - K.mp) / K.mp * 100) : null;
  const tope = Math.max(1, ...E.etapas.map((e) => e.valor)), mov = (f) => [esc(f.c.cliente) + (yo.admin && !persona ? ` · ${esc(suyo(f.c.vendedor))}` : ''), movio(f), conSigno(f.dif), f.ir];
  const cop = K.filas.filter((f) => f.copeo), conf = cop.filter((f) => f.copeo[1] === 'acc').length;
  return { titulo: 'Cómo va cada una', buzon: buzon(D), quien: quien(yo).etiqueta,
    banda: [{ l: `Venta ${Y} de ${yo.admin ? 'las cuentas' : 'tus cuentas'}`, v: peso(K.actual), de: '', t: `${ch == null ? 'Sin venta' : `${signo(ch)} contra ${Y - 1}`} a la misma fecha (${peso(K.mp)}). Todo ${Y - 1}: ${peso(K.pasado)}.`, pct: null, tono: ch == null ? null : ch >= 0 ? 'g' : 'r', barras: null, que: '' },
      { l: 'Clientes activos', v: String(K.activos), de: `de ${K.clientes}`, t: `Pidieron en los últimos 90 días. ${vinieron(K)}`, pct: pc(K.activos, K.clientes) || 0, tono: null, barras: null, que: '' },
      // one number, the year's, with the months as its bars; this month is said in words (Eric, 16 Dec: one or the other, not both)
      { l: `Clientes nuevos en ${Y}`, v: String(K.hayAnio ? K.nAnio : K.nuevosMes.length), de: '', t: nuevosAnio(K), pct: null, tono: null, barras: K.enAnio, que: `Clientes nuevos por mes en ${Y}` },
      { l: 'Pedido promedio', v: K.promMes == null ? '—' : peso(K.promMes), de: '', t: `${plural(K.pedMes, 'pedido', 'pedidos')} en ${MES[+K.mes.slice(5, 7) - 1]}.${K.promAntes == null ? '' : ` ${may(MES[+K.antes.slice(5, 7) - 1])}: ${peso(K.promAntes)}.`}`, pct: null, tono: null, barras: null, que: '' },
      { l: 'Sirven por copa', v: String(conf), de: '', t: conf || cop.length ? `Confirmadas en su ficha.${cop.length - conf ? ` ${cop.length - conf} por confirmar: lo dicen las notas.` : ''}` : 'Ninguna cuenta lo tiene anotado: hay que empujar los copeos.', pct: null, tono: conf ? null : 'r', barras: null, que: '' }],
    perdidas: ['Pérdidas críticas', K.perd.slice(0, 3).map(mov), K.perd.length, NADIE[0]], ganancias: ['Ganancias fuertes', K.gan.slice(0, 3).map(mov), K.gan.length, NADIE[1]],
    embudo: { sin: E.sin ? `${E.sin} sin etapa` : '', ganar: E.nGanar ? [`Por ganar: ${peso(E.ganar)} al año`, `en ${plural(E.nGanar, 'cuenta que todavía no compra', 'cuentas que todavía no compran')} regular.`, 'Abrir Lo que viene', '#/ventas/viene'] : null,
      etapas: E.etapas.map((e) => [e.f, String(e.n), peso(e.valor), Math.round(e.valor / tope * 100), e.estimado ? 'Estimado al año si llegan a comprar.' : `Vendido en ${Y}.`]) },
    personas: yo.admin ? ['Equipo', ...GENTE] : null, persona: persona || 'Equipo', filtros: V.filtros, filtro: V.filtro, orden: 'La que más compra primero', anios: [String(Y - 1), String(Y)],
    vacio: V.filtro === 'Todas' ? 'Sin clientes facturados.' : 'Ningún cliente en esta lista.', resto: V.lista.length > ver.length ? `Ver ${V.lista.length === 1 ? 'la' : 'las'} ${V.lista.length}` : '',
    filas: ver.map((f) => { const c = f.c, k = cambioDe(c);
      return { k: c.cliente, cliente: esc(c.cliente), copeo: f.copeo ? f.copeo[0].replace(/^Copeo:? ?/, '') || 'sí' : '', persona: esc(deQuien(c.vendedor)), todo: peso(c.pasado), pasado: peso(c.pasado_mp), actual: peso(c.actual),
        dif: [f.dif ? `${conSigno(f.dif)}${c.cambio_pct == null ? ' · nuevo' : ` · ${signo(Math.round(c.cambio_pct))}`}` : 'igual', f.dif > 0 ? 'g' : f.dif < 0 ? 'r' : ''], doce: peso(f.doce), pedidos: plural(c.pedidos_12m || 0, 'pedido', 'pedidos'),
        cada: c.cada_dias ? `${c.cada_dias} días` : '—', ritmo: c.ritmo ? [c.ritmo, RITMO[c.ritmo] || 'n'] : ['Sin pedidos', 'n'], ultimo: f.ultimo ? dm(f.ultimo) + (f.ultimo.slice(0, 4) === String(Y) ? '' : ` ${f.ultimo.slice(0, 4)}`) : '—', ir: f.ir, cambio: k }; }) };
}

// ---------------- Cómo va cada una, phone (kit: fw.comova_tel). est: { filtro, todas } ----------------
export function comovaTel(D, est = {}) {
  const yo = D.yo, K = cuenta(D, ''), V = listas(K, est.filtro), E = embudo(D, K), ver = est.todas ? V.lista : V.lista.slice(0, 8), Y = K.Y, ch = K.mp ? Math.round((K.actual - K.mp) / K.mp * 100) : null;
  const mov = (f) => [esc(f.c.cliente), movio(f), conSigno(f.dif), f.ir], mesN = MES[+K.mes.slice(5, 7) - 1];
  return { titulo: 'Cómo va cada una', buzon: buzon(D),
    hero: [`${K.L.length === 1 ? (yo.admin ? 'La cuenta' : 'Tu cuenta') : `${yo.admin ? 'Las' : 'Tus'} ${K.L.length} cuentas`}, venta ${Y} al ${dm(D.hoy)}`, peso(K.actual), ch == null ? `Sin venta en ${Y - 1} a la misma fecha` : `${signo(ch)} contra ${Y - 1} a la misma fecha (${peso(K.mp)})`],
    banda: [{ l: 'Clientes activos', v: `${K.activos} de ${K.clientes}`, de: '', t: `Pidieron en los últimos 90 días. ${vinieron(K)}`, pct: pc(K.activos, K.clientes) || 0, tono: null, barras: null, que: '' },
      { l: `Clientes nuevos en ${Y}`, v: String(K.hayAnio ? K.nAnio : K.nuevosMes.length), de: '', t: nuevosAnio(K), pct: null, tono: null, barras: K.enAnio, que: `Clientes nuevos por mes en ${Y}` },
      { l: 'Pedido promedio', v: K.promMes == null ? '—' : peso(K.promMes), de: '', t: `${plural(K.pedMes, 'pedido', 'pedidos')} en ${mesN}.`, pct: null, tono: null, barras: null, que: '' }],
    perdidas: ['Pérdidas críticas', K.perd.slice(0, 3).map(mov), K.perd.length, NADIE[0]], ganancias: ['Ganancias fuertes', K.gan.slice(0, 3).map(mov), K.gan.length, NADIE[1]],
    filtros: V.filtros.map(([t, n, k]) => [t, n, t === 'Con copeo' ? 'acc' : k]), filtro: V.filtro, nota: 'La que más compra primero.', anio: String(Y), vacio: V.filtro === 'Todas' ? 'Sin clientes facturados.' : 'Ningún cliente en esta lista.',
    resto: V.lista.length > ver.length ? `Ver ${V.lista.length === 1 ? 'la' : 'las'} ${V.lista.length}` : '',
    filas: ver.map((f) => { const c = f.c, k = cambioDe(c);
      return [esc(c.cliente), peso(c.actual), k[0], k[1], esc([yo.admin ? deQuien(c.vendedor) : '', (f.s && f.s.etapa) || c.ritmo, c.cada_dias ? `cada ${c.cada_dias} días` : '', f.ultimo ? `último ${dm(f.ultimo)}` : ''].filter(Boolean).join(' · ')),
        `${Y - 1} completo ${peso(c.pasado)} · 12 meses ${peso(f.doce)}`, f.copeo ? [[f.copeo[0], f.copeo[1]]] : [], f.ir]; }),
    embudo: { filas: E.etapas.map((e) => [e.f, e.n]), tope: Math.max(1, ...E.etapas.map((e) => e.n)) } };
}
