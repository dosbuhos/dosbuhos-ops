// Prospectos → Embudo on real data: the cash that is expected to come in, from the clients who already buy (each one's
// reorders at its own rhythm, the way "Lo que viene" reckons four weeks, carried to the end of the third month ahead) and
// from new ones (each place's value a year by the chance of its stage), month by month, against what was really sold; and
// both pipelines as boards. In the shape the kit's screens take (kit/fi.js). Pure; amounts before taxes.
import { esc, plural, MES, dias, masDias, corta, fechaCorta, buzon, quien } from './vivo.js';
import { GENTE, CASA, neto, peso, sumar } from './num.js';
import { porCliente, temporada, CUMPLE, INACTIVO, atino } from '../estima.js';
import { estimadosDe, lugares, leads } from './prospectos.js';
import { norm } from './cuentas.js';

const enc = encodeURIComponent, Mes = (m) => MES[m - 1][0].toUpperCase() + MES[m - 1].slice(1), corto = (m) => Mes(m).slice(0, 3);
const finDe = (y, m) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10), mesDe = (f) => +f.slice(5, 7), anioDe = (f) => +f.slice(0, 4);
export const PESTANAS = ['Embudo', 'Zonas y prospectos', 'Distribuidores'];
const iniciales = (n) => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('');
const tamano = (c) => (c.total12 > 200000 ? 'Grande' : c.total12 >= 50000 ? 'Mediano' : 'Chico');

// The months of the reckoning: two before, this one, three ahead. [year, month, first day, last day]
function meses(hoy) {
  const y = anioDe(hoy), m = mesDe(hoy), R = [];
  for (let i = -2; i <= 3; i++) { const t = new Date(Date.UTC(y, m - 1 + i, 1)); const yy = t.getUTCFullYear(), mm = t.getUTCMonth() + 1; R.push([yy, mm, `${yy}-${String(mm).padStart(2, '0')}-01`, finDe(yy, mm), i]); }
  return R;
}

/** The reorders expected from the clients who already buy, until a day: one late order today for a client past its date,
 *  then each one at its rhythm. monto: its average order by how much of that tends to come in, by the season. */
export function reordenes(D, fin) {
  const hoy = D.hoy, O = D.ordenes || [], T = new Map(), out = [];
  const t = (f) => { const k = f.slice(0, 7); if (!T.has(k)) T.set(k, temporada(O, masDias(`${k}-01`, -1))); return T.get(k); };
  for (const c of porCliente(O, hoy)) {
    if (!c.cada || c.dias > INACTIVO || !(c.prom > 0) || (!D.yo.admin && c.vendedor !== D.yo.persona)) continue;
    let sig = masDias(c.ultima, c.cada);
    const ev = (fecha, tarde, grupo) => out.push({ cliente: c.cliente, vendedor: c.vendedor, fecha, tarde, cada: c.cada, ultima: c.ultima, atraso: tarde ? dias(sig, hoy) : 0, tamano: tamano(c), monto: Math.round(c.prom * CUMPLE[grupo] * t(fecha)) });
    if (sig <= hoy) { ev(hoy, true, c.dias / c.cada <= 2.5 ? 'tarde' : 'muyTarde'); sig = masDias(hoy, c.cada); }
    for (let f = sig; f <= fin; f = masDias(f, c.cada)) ev(f, false, c.cada <= 21 ? 'frecuente' : 'enFecha');
  }
  return out.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : b.monto - a.monto));
}

/** The places that do not buy yet, in the stages of the board, with the chance of each stage. */
export function nuevos(D) {
  const E = estimadosDe(D), P = E.prob, cat = Math.max(P.proceso, 0.5);
  const L = leads(D).filter((x) => !x.contactado).map((x) => ({ etapa: 'Leads sin avance', nombre: x.nombre, tipo: `Lead · ${x.canal.toLowerCase()}`, lugar: '', valor: x.valor, prob: P.lead, quien: x.de || 'Sin dueño',
    paso: x.de ? (x.dias > 0 ? `Llegó hace ${plural(x.dias, 'día', 'días')}` : 'Llegó hoy') : `Sin dueño · ${plural(x.dias, 'día', 'días')}`, tono: x.de ? (x.dias >= 2 ? 'a' : 'n') : 'r', ir: `#/prospectos/leads/${enc(x.id)}` }));
  const etapa = { 'Por contactar': ['Por contactar', P.inicial], 'En proceso': ['En proceso', P.proceso], Catalogado: ['Catalogados sin pedido', cat] };
  const G = lugares(D).filter((x) => etapa[x.estado]).map((x) => { const [e, p] = etapa[x.estado];
    return { etapa: e, nombre: x.nombre, tipo: x.tipo || (x.clase === 'dist' ? 'Distribuidor' : 'Cuenta'), lugar: x.ciudad || x.zonaNombre || '', valor: x.valor.anual, prob: p, quien: x.quien || 'Sin dueño',
      paso: x.proximo ? `${fechaCorta(x.proximo, D.hoy)}${x.paso ? ` · ${corta(x.paso, 24).toLowerCase()}` : ''}` : 'Sin siguiente paso', tono: x.proximo ? (x.proximo < D.hoy ? 'r' : 'n') : 'r', ir: `#/prospectos/zonas/p~${enc(x.nombre)}` }; });
  return [...L, ...G];
}

const ETAPAS = ['Leads sin avance', 'Por contactar', 'En proceso', 'Catalogados sin pedido'];

/** Everything the Embudo shows. est: { lado: 'hoy' | 'nuevos', etapa (phone: the column in view) } */
export function embudo(D) {
  const hoy = D.hoy, yo = D.yo, M = meses(hoy), fin = M[5][3], R = reordenes(D, fin), N = nuevos(D), E = estimadosDe(D);
  const O = (D.ordenes || []).filter((o) => yo.admin || o.vendedor === yo.persona), real = (a, b) => Math.round(neto(sumar(O.filter((o) => o.fecha >= a && o.fecha <= b), (o) => o.total)));
  const porMesN = sumar(N, (x) => (x.valor * x.prob) / 12);
  const filas = M.map(([y, m, a, b, i]) => { const r = i < 0 ? real(a, b) : i === 0 ? real(a, hoy) : 0, h = i < 0 ? 0 : sumar(R.filter((x) => x.fecha >= (i === 0 ? hoy : a) && x.fecha <= b), (x) => x.monto), n = i > 0 ? Math.round(porMesN) : 0;
    return { y, m, i, real: r, hoy: Math.round(h), nuevos: n, total: r + Math.round(h) + n }; });
  const futuro = filas.filter((f) => f.i >= 0), hoyT = sumar(futuro, (f) => f.hoy), nuevosT = sumar(futuro, (f) => f.nuevos);
  const tocaba = R.filter((x) => x.tarde), ganados = porCliente(D.ordenes || [], hoy).filter((c) => c.primera.slice(0, 7) === hoy.slice(0, 7) && (yo.admin || c.vendedor === yo.persona));
  const sinPaso = N.filter((x) => x.etapa !== 'Leads sin avance' && x.paso === 'Sin siguiente paso');
  const A = atino(D.ordenes || [], hoy, 3, E.temporadas || null);
  return { hoy, M, R, N, E, filas, hoyT, nuevosT, tocaba, ganados, sinPaso, A, fin };
}

// ---------------- The pieces of the screens ----------------
const barras = (X, tel) => ({ max: Math.max(...X.filas.map((f) => f.total), 1),
  filas: X.filas.map((f) => ({ mes: tel ? corto(f.m) : Mes(f.m), real: f.real, hoy: f.hoy, nuevos: f.nuevos, total: f.total, etiqueta: tel ? `$${Math.round(f.total / 1000)}k` : peso(f.total),
    sub: f.i < 0 ? 'Real' : f.i === 0 ? 'Real y lo que falta' : 'Estimado', ahora: f.i === 0 })) });
const atinoDe = (X) => ({ filas: X.A.ventanas.slice(0, 3).map((v) => [`${+v.desde.slice(8)} ${MES[mesDe(v.desde) - 1].slice(0, 3)} al ${+v.hasta.slice(8)} ${MES[mesDe(v.hasta) - 1].slice(0, 3)}`, peso(v.esperaba), peso(v.entro),
  v.entro ? `${v.esperaba >= v.entro ? '+' : '−'}${Math.round(Math.abs(v.esperaba - v.entro) / v.entro * 100)}%` : '—']),
  nota: X.A.desvio != null ? `En promedio, lo que esperamos de los clientes de hoy en cuatro semanas se desvía ${X.A.desvio}% de lo que entra.` : 'Todavía no hay historia para medirlo.' });

function columnasHoy(X, tel) {
  const mes = X.M[2], R = X.R, col = (nombre, sub, L) => ({ ir: '#/cuentas/comova', nombre, cuenta: plural(new Set(L.map((x) => x.cliente)).size, 'cliente', 'clientes'), valor: peso(sumar(L, (x) => x.monto)), sub, total: L.length,
    cartas: L.slice(0, tel ? 6 : 3).map((x) => ({ nombre: esc(x.cliente), tipo: x.tamano, lugar: `pide cada ${x.cada} días`, valor: peso(x.monto), quien: esc(x.vendedor === CASA ? 'Tito casa' : x.vendedor),
      paso: x.tarde ? `Ya le tocaba · ${plural(x.atraso, 'día', 'días')}` : dias(X.hoy, x.fecha) <= 14 ? fechaCorta(x.fecha, X.hoy) : fechaCortaDe(x.fecha), tono: x.tarde ? 'r' : dias(X.hoy, x.fecha) <= 7 ? 'a' : 'n', ir: `#/cuentas/directorio/${enc(norm(x.cliente))}` })) });
  const C = [col('Ya les tocaba', 'Ya pasó su fecha de pedido.', R.filter((x) => x.tarde)), col(`Resto de ${MES[mes[1] - 1]}`, `Hasta el ${+mes[3].slice(8)} de ${MES[mes[1] - 1]}.`, R.filter((x) => !x.tarde && x.fecha <= mes[3]))];
  for (const [y, m, a, b] of X.M.slice(3)) C.push(col(Mes(m), `${plural(R.filter((x) => x.fecha >= a && x.fecha <= b).length, 'pedido esperado', 'pedidos esperados')}.`, R.filter((x) => x.fecha >= a && x.fecha <= b)));
  return C;
}
const fechaCortaDe = (f) => `${+f.slice(8)} ${MES[mesDe(f) - 1].slice(0, 3)}`;
function columnasNuevos(X, tel) {
  const C = ETAPAS.map((e) => { const L = X.N.filter((x) => x.etapa === e).sort((a, b) => b.valor - a.valor), anual = sumar(L, (x) => x.valor), meses3 = Math.round(sumar(L, (x) => x.valor * x.prob) / 4);
    return { ir: e === 'Leads sin avance' ? '#/prospectos/leads' : '#/prospectos/zonas', nombre: e, cuenta: plural(L.length, 'lugar', 'lugares'), valor: peso(meses3), sub: `Valen ${peso(anual)} al año si todos compran.`, total: L.length,
      cartas: L.slice(0, tel ? 6 : 3).map((x) => ({ nombre: esc(x.nombre), tipo: esc(x.tipo), lugar: esc(x.lugar), valor: peso(x.valor), quien: esc(x.quien), paso: esc(x.paso), tono: x.tono, ir: x.ir })) }; });
  const G = X.ganados;
  C.push({ ir: '#/cuentas/comova', nombre: `Primer pedido en ${MES[mesDe(X.M[2][2]) - 1]}`, cuenta: plural(G.length, 'cliente nuevo', 'clientes nuevos'), valor: peso(sumar(G, (c) => c.primerPedido)), sub: 'Ya compraron: sus resurtidos cuentan en Clientes de hoy.', total: G.length,
    cartas: G.slice(0, tel ? 6 : 3).map((c) => ({ nombre: esc(c.cliente), tipo: 'Cliente nuevo', lugar: '', valor: peso(c.primerPedido), quien: esc(c.vendedor), paso: `Pidió el ${fechaCortaDe(c.primera)}`, tono: 'g', ir: `#/cuentas/directorio/${enc(norm(c.cliente))}` })) });
  return C;
}

/** The Embudo on the computer (kit: fi.embudo_comp). */
export function embudoComp(D, est = {}) {
  const X = embudo(D), lado = est.lado === 'nuevos' ? 'nuevos' : 'hoy', ahora = X.filas.find((f) => f.i === 0), ult = X.M[5];
  return { titulo: 'Prospectos', buzon: buzon(D), quien: quien(D.yo).etiqueta, pestanas: PESTANAS, boton: 'Nuevo lead',
    banda: [[`Estimado al ${+ult[3].slice(8)} de ${MES[ult[1] - 1]}`, peso(X.hoyT + X.nuevosT), `Clientes de hoy ${peso(X.hoyT)} + clientes nuevos ${peso(X.nuevosT)}.`, null, null, null],
      [`${Mes(ahora.m)}: real contra estimado`, peso(ahora.real), `De ${peso(ahora.total)} que esperamos al ${+X.M[2][3].slice(8)}: falta ${peso(ahora.hoy)} de resurtidos.`, ahora.total ? Math.round(ahora.real / ahora.total * 100) : null, null, null],
      ['Ya les tocaba pedir', peso(sumar(X.tocaba, (x) => x.monto)), `${plural(X.tocaba.length, 'cliente de hoy', 'clientes de hoy')} ya pasaron su fecha.`, null, null, X.tocaba.length ? 'r' : null],
      [`Ganados en ${MES[ahora.m - 1]}`, String(X.ganados.length), X.ganados.length ? `Primer pedido por ${peso(sumar(X.ganados, (c) => c.primerPedido))}.` : 'Ningún cliente nuevo todavía.', null, null, X.ganados.length ? 'g' : null],
      ['Sin siguiente paso', String(X.sinPaso.length), 'Lugares nuevos sin fecha de próximo contacto.', null, null, X.sinPaso.length ? 'r' : null]],
    grafica: barras(X, false), atino: atinoDe(X), lado, lados: [`Clientes de hoy · ${peso(X.hoyT)}`, `Clientes nuevos · ${peso(X.nuevosT)}`],
    nota: lado === 'hoy' ? 'Lo que cada cliente pide a su ritmo, cuándo le toca y cuánto. Un pedido que ya pasó su fecha va primero.' : 'Lo que valdría cada lugar a tres meses, por lo que hemos cerrado antes en cada etapa. Quien lo lleva ajusta su valor en su ficha.',
    columnas: lado === 'hoy' ? columnasHoy(X, false) : columnasNuevos(X, false) };
}

/** The Embudo on the phone (kit: fi.embudo_tel). est.etapa: the column in view. */
export function embudoTel(D, est = {}) {
  const X = embudo(D), lado = est.lado === 'nuevos' ? 'nuevos' : 'hoy', C = lado === 'hoy' ? columnasHoy(X, true) : columnasNuevos(X, true), i = Math.max(0, Math.min(C.length - 1, est.etapa || 0)), ahora = X.filas.find((f) => f.i === 0), ult = X.M[5];
  return { buzon: buzon(D), pestanas: PESTANAS,
    banda: [[`Estimado al ${+ult[3].slice(8)} de ${MES[ult[1] - 1]}`, peso(X.hoyT + X.nuevosT), `Clientes de hoy ${peso(X.hoyT)} + nuevos ${peso(X.nuevosT)}.`, null, null],
      [`${Mes(ahora.m)}: real contra estimado`, peso(ahora.real), `De ${peso(ahora.total)} que esperamos.`, ahora.total ? Math.round(ahora.real / ahora.total * 100) : null, null],
      ['Ya les tocaba pedir', peso(sumar(X.tocaba, (x) => x.monto)), `${plural(X.tocaba.length, 'cliente', 'clientes')}.`, null, X.tocaba.length ? 'r' : null]],
    grafica: barras(X, true), lado, lados: ['Clientes de hoy', 'Clientes nuevos'], etapa: i, etapas: C.map((c) => [c.nombre, c.total, c.valor]), columna: C[i], siguiente: C[i + 1] ? C[i + 1].nombre : '', anterior: C[i - 1] ? C[i - 1].nombre : '' };
}
