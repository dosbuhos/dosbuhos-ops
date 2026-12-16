// Ventas, Lo que viene on real data, in the shape the kit's screens take (kit/fx.js: viene_comp, viene_tel).
// What should come in the four weeks that start tomorrow: the reorders of clients who already buy (their average order
// on the date their rhythm marks), the first orders of places that do not buy yet (by the chance of their stage, in the
// week of their next contact) and what clients promised to pay. And the same as a funnel in money: who is due an order,
// and what the new places would be worth a year. The reckoning is ../estima.js, with the company-wide figures the
// worker sends (D.estimados). Orders are before taxes; a promise is what the client pays. Pure; names are escaped here.
import { esc, plural, MES, DIA3, utc, masDias, dias, buzon, quien } from './vivo.js';
import { GENTE, CASA, peso, sumar, leadsSinAvance, diaDe } from './num.js';
import { nombreDe } from './inicio.js';
import { pestanas } from './ventas.js';
import { libro } from './cobranza.js';
import { norm, rutaCliente, claveDe, lineaDe } from './cuentas.js';
import { VENTANA, resurtidos, atino, estimados, valorDe, claseDe, etapaDe } from '../estima.js';

const enc = encodeURIComponent, m3 = (d) => MES[+d.slice(5, 7) - 1].slice(0, 3), dm = (d) => `${+d.slice(8, 10)} ${m3(d)}`, largo = (d) => `${+d.slice(8, 10)} de ${MES[+d.slice(5, 7) - 1]}`;
const esF = (s) => /^\d{4}-\d\d-\d\d$/.test(s || ''), pct = (x) => Math.round(x * 100);
const NO_FACTURA = ['Daniel'];      // sells through a distributor: his places are worth what they would buy there, and bring no first order of ours
const ETAPAS = [['lead', 'Leads sin avance'], ['inicial', 'Contacto inicial'], ['proceso', 'En proceso']];
const TARDE = 'Ya les tocaba';
/** The four weeks that start tomorrow: each [first day, last day]. */
export const semanas = (hoy) => [0, 1, 2, 3].map((i) => [masDias(hoy, 1 + 7 * i), masDias(hoy, 7 + 7 * i)]);
const rango = ([a, b]) => (a.slice(5, 7) === b.slice(5, 7) ? `${+a.slice(8)} al ${+b.slice(8)} ${m3(b)}` : `${dm(a)} al ${dm(b)}`);
const semDe = (hoy, f) => (f <= hoy ? 0 : Math.min(3, Math.floor((dias(hoy, f) - 1) / 7)));
const contacto = (d) => (d == null ? 'sin contacto registrado' : d <= 0 ? 'contacto hoy' : d === 1 ? 'contacto ayer' : d <= 30 ? `contacto hace ${d} días` : `${d} días sin contacto`);
// a lead nobody has moved has no contact yet: what counts is since when it waits
const espera = (x) => (x.lead ? (x.dias == null ? 'sin respuesta' : x.dias <= 0 ? 'llegó hoy' : x.dias === 1 ? 'llegó ayer' : `${x.dias} días sin respuesta`) : contacto(x.dias));
const CANAL = { chat: 'Chat', correo: 'Correo', manual: 'A mano' };

// Everything that comes, for everybody the signed-in person may see: built once for each model.
const TODO = new WeakMap();
function todo(D) {
  if (TODO.has(D)) return TODO.get(D);
  const hoy = D.hoy, fin = masDias(hoy, VENTANA), E = D.estimados || estimados(D), S = D.seguimiento || [], porCli = new Map();
  for (const s of S) if (s.cliente && !porCli.has(s.cliente)) porCli.set(s.cliente, s);
  // 1. the reorders: one line for each order expected
  const R = resurtidos(D.ordenes || [], hoy, E.temporadas[0]).map((r) => { const s = porCli.get(r.cliente);
    return { ...r, persona: r.vendedor, semana: semDe(hoy, r.fecha), sinContacto: s ? s.dias_sin_contacto : null, vencido: !!s && s.estado === 'vencida', ruta: rutaCliente(D, r.cliente) }; });
  // 2. the places that do not buy yet, each once: the CRM's accounts with no client behind them, the prospects being worked
  //    (the zone lists and the distributors' list) and the leads nobody has moved
  const tipoDe = new Map(); for (const c of D.contactos || []) { const k = `${c.persona}|${norm(c.cuenta)}`; if (c.tipo && !tipoDe.has(k)) tipoDe.set(k, c.tipo); }
  // what whoever carries a place said it could be worth a year (the worker's valores, by the place's key): it replaces Spark's estimate
  const dicho = (nombre) => { const a = (D.valores || {})[norm(nombre)]; return a && a.valor > 0 ? a.valor : 0; }, clientes = new Set((D.clientes || []).map((c) => norm(c.cliente))), L = [];
  const pon = (x) => { const v = valorDe({ clase: x.clase, valor: x.valor || 0 }, E), p = E.prob[x.etapa] || 0; L.push({ ...x, anual: v.anual, primer: v.primer, ajustado: v.ajustado || !!x.dePulso, prob: p, probable: Math.round(v.anual * p) }); };
  for (const s of S) { if (s.cliente || s.estado === 'cerrada' || s.pausa || s.de_archivo) continue; const e = etapaDe(s.etapa); if (!e) continue;
    const d = lineaDe(D, s), tipo = (d && d.tipo) || tipoDe.get(`${s.persona}|${norm(s.cuenta)}`) || '';
    pon({ nombre: s.cuenta, etapa: e, sinEtapa: !norm(s.etapa), persona: s.persona, dias: s.dias_sin_contacto, proximo: esF(s.proximo) ? s.proximo : '', clase: claseDe(tipo), que: [tipo, d && d.ciudad].filter(Boolean).join(' · ') || 'Cuenta del CRM', valor: dicho(s.cuenta),
      ruta: `#/cuentas/seguimiento/${enc(claveDe(D, s))}`, crm: true }); }
  let porContactar = 0;
  for (const p of D.prospectos || []) { if (p.clase === 'cliente') continue; if (['Sin contactar', 'Por contactar'].includes(p.avance)) { porContactar++; continue; } if (p.avance !== 'En proceso') continue;
    const k = norm(p.nombre), x = L.find((y) => norm(y.nombre) === k || (k.length >= 5 && norm(y.nombre).includes(k)));
    if (x) { if (!x.clase) { const v = valorDe({ clase: p.clase, valor: x.ajustado ? x.anual : 0 }, E); Object.assign(x, { clase: p.clase, anual: v.anual, primer: v.primer, probable: Math.round(v.anual * x.prob) }); } continue; }      // the same place, already counted as an account: it keeps its stage and takes the prospect's kind
    if (clientes.has(k)) continue;
    pon({ nombre: p.nombre, etapa: 'proceso', persona: GENTE.includes(p.responsable) ? p.responsable : GENTE.includes(p.contacto_por) ? p.contacto_por : p.de_carlos ? 'Carlos' : '', dias: p.dias, proximo: esF(p.proximo) ? p.proximo : '', clase: p.clase === 'dist' || p.clase === 'horeca' ? p.clase : 'tienda',
      que: [p.tipo, p.ciudades || p.plaza].filter(Boolean).join(' · '), valor: dicho(p.nombre), ruta: p.clase === 'dist' ? '#/prospectos/distribuidores' : '#/prospectos/zonas', crm: false }); }
  // a lead nobody has moved is worth what Pulso reckoned for it, or a typical first order: one purchase, not a year (the same figure as on Leads entrantes)
  for (const l of leadsSinAvance(D)) { const v = l.valor > 0 ? l.valor : E.primer.todos, p = E.prob.lead || 0;
    L.push({ nombre: l.nombre || l.contacto || 'Lead', etapa: 'lead', persona: GENTE.includes(l.de) ? l.de : '', dias: l.creada ? Math.max(0, dias(diaDe(l.creada), hoy)) : null, proximo: '', clase: '', que: [CANAL[l.canal] || l.canal, l.motivo].filter(Boolean).join(' · ') || 'Lead',
      anual: v, primer: v, ajustado: false, dePulso: l.valor > 0, prob: p, probable: Math.round(v * p), ruta: `#/prospectos/leads/${enc(l.id)}`, crm: false, lead: true }); }
  // the first orders: a place with a stage whose next contact falls in these weeks, of someone who invoices
  const N = L.filter((x) => x.etapa !== 'lead' && x.proximo && x.proximo >= hoy && x.proximo <= fin && !NO_FACTURA.includes(x.persona)).map((x) => ({ ...x, fecha: x.proximo, semana: semDe(hoy, x.proximo), monto: Math.round(x.primer * x.prob) }));
  // 3. what clients promised to pay in these weeks
  const C = libro(D).L.filter((g) => g.promesa && !g.promesa.vencida && g.promesa.fecha <= fin).map((g) => ({ cliente: g.cliente, persona: g.vendedor, fecha: g.promesa.fecha, semana: semDe(hoy, g.promesa.fecha), monto: Math.round(g.promesa.monto), parcial: g.promesa.monto < g.saldo - 1, saldo: g.saldo }));
  const T = { hoy, fin, E, R, L, N, C, porContactar };
  TODO.set(D, T); return T;
}
// Whose numbers are in view: the person chosen, or everybody; a rep sees his own.
function alcance(D, est) {
  const yo = D.yo, elegida = yo.admin ? est.persona || '' : yo.persona, T = todo(D), de = (X) => (yo.admin && !elegida ? X : X.filter((x) => x.persona === elegida));
  return { yo, elegida, T, R: de(T.R), L: de(T.L), N: de(T.N), C: de(T.C), personas: yo.admin ? ['Equipo', ...GENTE, nombreDe(CASA)] : [], persona: yo.admin ? (elegida ? nombreDe(elegida) : 'Equipo') : '' };
}
const clientesDe = (R) => new Set(R.map((r) => r.cliente)).size;
/** What comes in four weeks for a person (or everybody), in two lines: for Ventas del mes on the phone. */
export function vieneEn4(D, est = {}) {
  const A = alcance(D, est), total = sumar(A.R, (r) => r.monto) + sumar(A.N, (r) => r.monto) + sumar(A.C, (r) => r.monto), n = clientesDe(A.R);
  return [peso(total), [n ? `${plural(n, 'cliente', 'clientes')} a los que les toca pedir` : '', A.C.length ? plural(A.C.length, 'promesa de pago', 'promesas de pago') : ''].filter(Boolean).join(' y ') + (n || A.C.length ? '.' : 'Nada a la vista todavía.')];
}
const cuandoDe = (hoy, f, exacto) => (f === hoy ? 'Hoy' : exacto ? (dias(hoy, f) <= 6 ? `${DIA3[new Date(utc(f)).getUTCDay()]} ${+f.slice(8)}` : dm(f)) : `Hacia el ${dm(f)}`);
const sabeR = (r) => `Pide cada ${r.cada} días${r.tarde ? ` y lleva ${r.dias}` : ''}.${r.vencido ? ' Tiene seguimiento vencido.' : ''}`;
// The bars of who is due an order: the late ones, then each week.
function barrasTocan(A) {
  const S = semanas(A.T.hoy), G = [[TARDE, A.R.filter((r) => r.tarde), true], ...S.map((w, i) => [rango(w), A.R.filter((r) => !r.tarde && r.semana === i), false])], tope = Math.max(1, ...G.map(([, L]) => sumar(L, (r) => r.monto)));
  return G.map(([label, L, tarde]) => ({ label, L, tarde, n: clientesDe(L), monto: sumar(L, (r) => r.monto), pct: Math.round(sumar(L, (r) => r.monto) / tope * 100) }));
}
// The funnel of the new places, by stage.
function barrasEmbudo(A) {
  const G = ETAPAS.map(([k, label]) => ({ k, label, L: A.L.filter((x) => x.etapa === k).sort((a, b) => b.anual - a.anual) })).filter((g) => g.k !== 'lead' || g.L.length), tope = Math.max(1, ...G.map((g) => sumar(g.L, (x) => x.anual)));
  return G.map((g) => ({ ...g, n: g.L.length, anual: sumar(g.L, (x) => x.anual), probable: sumar(g.L, (x) => x.probable), pct: Math.round(sumar(g.L, (x) => x.anual) / tope * 100) }));
}
const frio = (d) => d == null || d > 30;
const quienR = (D, r, conQuien) => [esc(r.cliente), `Pide cada ${r.cada} días · último pedido ${dm(r.ultima)}`, `${conQuien ? `${esc(nombreDe(r.persona))} · ` : ''}${contacto(r.sinContacto)}`, frio(r.sinContacto), `~${peso(r.monto)}`, `Promedio ${peso(r.prom)}`, r.ruta];
const quienL = (x, conQuien) => [esc(x.nombre), esc(x.que), `${conQuien && x.persona ? `${esc(x.persona)} · ` : ''}${espera(x)}`, frio(x.dias), peso(x.anual), x.dePulso ? 'De Pulso' : x.ajustado ? 'Ajustado' : x.lead ? 'Primer pedido' : 'Estimado', x.ruta];
const pieEmbudo = (A) => { const sinEtapa = A.L.filter((x) => x.sinEtapa).length, pc = A.yo.admin && !A.elegida ? A.T.porContactar : 0;
  return ['El valor lo estima Spark por tipo de cuenta: lo que compra al año, en promedio, un cliente nuestro de ese tipo.', A.L.some((x) => x.lead) ? 'Un lead vale lo que Pulso le estimó o un primer pedido típico.' : '', pc ? `${pc === 1 ? 'El prospecto por contactar no suma' : `Los ${pc} prospectos por contactar no suman`}: todavía no hay un primer contacto.` : '',
    sinEtapa ? `${plural(sinEtapa, 'cuenta no tiene', 'cuentas no tienen')} etapa en el CRM: ${sinEtapa === 1 ? 'cuenta' : 'cuentan'} como contacto inicial.` : ''].filter(Boolean).join(' '); };

// ---------------- Lo que viene, computer (kit: fx.viene_comp). est: { vista, persona, barra: the key of a bar or null, todos } ----------------
export function vieneComp(D, est = {}) {
  const A = alcance(D, est), { yo, T } = A, hoy = T.hoy, E = T.E, S = semanas(hoy), equipo = yo.admin && !A.elegida, tu = !yo.admin;
  const sR = sumar(A.R, (r) => r.monto), sN = sumar(A.N, (r) => r.monto), sC = sumar(A.C, (r) => r.monto), total = sR + sN + sC, nR = clientesDe(A.R), tarde = clientesDe(A.R.filter((r) => r.tarde));
  const base = { titulo: 'Lo que viene', buzon: buzon(D), quien: quien(yo).etiqueta, panel: '', pestanas: pestanas(D, false), personas: A.personas, persona: A.persona, vivo_k: true };
  const s = (l, v, t) => ({ l, v, t, pct: null, pace: null, tono: null });
  if (est.vista === 'Embudo') {
    const B = barrasTocan(A), F = barrasEmbudo(A), anual = sumar(A.L, (x) => x.anual), probable = sumar(A.L, (x) => x.probable);
    const abiertas = [...B.map((b) => `toca:${b.label}`), ...F.map((f) => `etapa:${f.label}`)], porDefecto = B[0].n ? `toca:${TARDE}` : (F.slice().sort((a, b) => b.anual - a.anual)[0] || {}).n ? `etapa:${F.slice().sort((a, b) => b.anual - a.anual)[0].label}` : '';
    const barra = est.barra === null ? '' : abiertas.includes(est.barra) ? est.barra : porDefecto;
    let ficha = null;
    if (barra.startsWith('toca:')) { const b = B.find((x) => `toca:${x.label}` === barra), L = b.L.slice().sort((x, y) => y.monto - x.monto), frios = b.L.filter((r) => frio(r.sinContacto));
      ficha = { antes: 'Clientes que ya compran', nombre: b.label, sub: `${plural(b.n, 'cliente', 'clientes')} · ${peso(b.monto)}`, chips: [],
        aviso: frios.length ? [`${plural(clientesDe(frios), 'cliente no tiene', 'clientes no tienen')} contacto en los últimos 30 días.`, b.tarde ? 'Son los primeros a los que hay que buscar.' : 'Conviene buscarlos antes de su fecha.', 'Verlos en Seguimiento', '#/cuentas/seguimiento'] : null,
        quienes: L.slice(0, est.todos ? 99 : 10).map((r) => quienR(D, r, yo.admin)), resto: !est.todos && L.length > 10 ? `Ver los ${L.length}` : '', pie: 'Su pedido promedio, por lo que suele cumplirse.' }; }
    if (barra.startsWith('etapa:')) { const f = F.find((x) => `etapa:${x.label}` === barra), crm = f.L.filter((x) => x.crm).length, dist = f.L.filter((x) => x.clase === 'dist' && frio(x.dias));
      ficha = { antes: 'Clientes nuevos · etapa', nombre: f.label, sub: f.k === 'lead' ? plural(f.n, 'lead sin avance', 'leads sin avance') : crm && crm < f.n ? `${plural(f.n, 'lugar', 'lugares')}: ${plural(crm, 'cuenta', 'cuentas')} y ${plural(f.n - crm, 'prospecto', 'prospectos')}` : plural(f.n, 'lugar', 'lugares'),
        chips: [[f.k === 'lead' ? `${peso(f.anual)} en primeros pedidos` : `${peso(f.anual)} al año`, 'n'], [`Lo probable ${peso(f.probable)}`, 'g']],
        aviso: dist.length ? [`${plural(dist.length, 'distribuidor lleva', 'distribuidores llevan')} más de 30 días sin contacto.`, `${dist.length === 1 ? 'Vale' : 'Valen'} ${peso(sumar(dist, (x) => x.anual))} al año.`, 'Verlos en Distribuidores', '#/prospectos/distribuidores'] : null,
        quienes: f.L.slice(0, est.todos ? 99 : 10).map((x) => quienL(x, yo.admin)), resto: !est.todos && f.L.length > 10 ? `Ver los ${f.L.length}` : '', pie: f.k === 'lead' ? 'Un lead vale lo que Pulso le estimó o, si no, un primer pedido típico.' : 'El valor es un estimado por tipo de cuenta, o el que ajustó quien lo lleva.' }; }
    const per = (p) => { const r = T.R.filter((x) => x.persona === p), l = T.L.filter((x) => x.persona === p); return { r, l, n: clientesDe(r), sr: sumar(r, (x) => x.monto), a: sumar(l, (x) => x.anual), pr: sumar(l, (x) => x.probable) }; };
    const filaP = (nombre, x, sin) => [nombre, x.n ? [plural(x.n, 'cliente', 'clientes'), peso(x.sr)] : null, sin, x.l.length ? [plural(x.l.length, 'lugar', 'lugares'), peso(x.a)] : ['', '—'], x.l.length ? peso(x.pr) : '—'];
    const persigue = !equipo ? [] : [...[...GENTE, CASA].map((p) => [p, per(p)]).filter(([, x]) => x.n || x.l.length).map(([p, x]) => filaP(nombreDe(p), x, NO_FACTURA.includes(p) ? 'Vende por su distribuidor' : 'Nadie por ahora')),
      ...(T.L.some((x) => !x.persona) ? [filaP('Sin dueño', per(''), 'No aplica')] : [])];
    return { ...base, vista: 'Embudo', pista: 'Elige una barra para ver quién está ahí.',
      banda: [s('Les toca pedir', peso(sR), nR ? `${plural(nR, 'cliente', 'clientes')} en las próximas 4 semanas.${tarde ? ` ${tarde === 1 ? '1 ya se pasó' : `${tarde} ya se pasaron`} de su fecha.` : ''}` : 'Ningún cliente con ritmo tiene pedido a la vista.'),
        s('Clientes nuevos, al año', peso(anual), A.L.length ? `${A.L.length} en el embudo, si todos compran.` : 'Nadie en el embudo todavía.'), s('Lo probable de los nuevos', peso(probable), 'Al año, por lo que ha cerrado antes cada etapa.'),
        s('Próximas 4 semanas', peso(total), 'Resurtidos, primeros pedidos y cobranza: está en Semana por semana.')],
      tocan: { nota: 'Su pedido promedio, por lo que suele cumplirse', total: [String(nR), peso(sR)], filas: B.map((b) => [b.label, b.tarde, String(b.n), peso(b.monto), b.pct, barra === `toca:${b.label}`]) },
      embudo: { nota: 'Lo que valdrían al año si compran', total: [String(A.L.length), peso(anual), peso(probable)], filas: F.map((f) => [f.label, String(f.n), peso(f.anual), peso(f.probable), f.pct, barra === `etapa:${f.label}`]), pie: pieEmbudo(A) },
      persigue, ficha, barra };
  }
  // week by week
  const fila = (X) => [0, 1, 2, 3].map((i) => sumar(X.filter((x) => x.semana === i), (x) => x.monto)), filas = [['Resurtidos esperados', fila(A.R)], ['Primeros pedidos de clientes nuevos', fila(A.N)], ['Cobranza prometida', fila(A.C)]];
  const G = [...A.R.map((r) => ({ f: r.fecha, tarde: r.tarde, m: r.monto, fila: [r.tarde ? 'Ya le tocaba' : cuandoDe(hoy, r.fecha, false), r.tarde, 'Resurtido', 'acc', esc(r.cliente), sabeR(r), esc(nombreDe(r.persona)), `~${peso(r.monto)}`, r.ruta] })),
    ...A.N.map((x) => ({ f: x.fecha, tarde: false, m: x.monto, fila: [cuandoDe(hoy, x.fecha, false), false, 'Cliente nuevo', 'a', esc(x.nombre), `Primer pedido de ${peso(x.primer)} con ${pct(x.prob)}% de probabilidad.`, esc(x.persona), `~${peso(x.monto)}`, x.ruta] })),
    ...A.C.map((c) => ({ f: c.fecha, tarde: false, m: c.monto, fila: [cuandoDe(hoy, c.fecha, true), false, 'Cobranza', 'n', esc(c.cliente), c.parcial ? `Pago parcial prometido; debe ${peso(c.saldo)}.` : 'Prometió pagar ese día.', esc(nombreDe(c.persona)), peso(c.monto), `#/cuentas/cobranza/${enc(c.cliente)}`] }))];
  const ver = (est.todos ? G : G.slice().sort((a, b) => b.m - a.m).slice(0, 8)).sort((a, b) => (a.tarde !== b.tarde ? (a.tarde ? -1 : 1) : a.f < b.f ? -1 : a.f > b.f ? 1 : b.m - a.m));
  const quienes = [...GENTE, CASA].map((p) => [nombreDe(p), sumar(T.R.filter((x) => x.persona === p), (x) => x.monto) + sumar(T.N.filter((x) => x.persona === p), (x) => x.monto) + sumar(T.C.filter((x) => x.persona === p), (x) => x.monto)]).filter(([, v]) => v > 0);
  const At = atino(D.ordenes || [], hoy, 12, E.temporadas), u = At.ultima;
  return { ...base, vista: 'Semana por semana',
    banda: [s('Próximas 4 semanas', peso(total), `Lo que debería entrar del ${largo(S[0][0])} al ${largo(S[3][1])}.`),
      s('Resurtidos esperados', peso(sR), nR ? `${plural(nR, 'cliente', 'clientes')} a los que les toca pedir, por su ritmo y su pedido promedio.` : 'Ningún cliente con ritmo tiene pedido a la vista.'),
      s('Primeros pedidos de clientes nuevos', peso(sN), A.N.length ? `De ${plural(A.N.length, 'prospecto', 'prospectos')} con próximo contacto en estas fechas, por la probabilidad de su etapa.` : 'Ningún prospecto tiene próximo contacto en estas fechas.'),
      s('Cobranza prometida', peso(sC), A.C.length ? `Lo que ${plural(A.C.length, 'cliente dijo', 'clientes dijeron')} que ${A.C.length === 1 ? 'paga' : 'pagan'} en estas fechas.` : 'Nadie ha prometido pagar en estas fechas.')],
    semanas: { nota: 'Pedidos antes de IEPS e IVA', cols: S.map(rango), tope: Math.max(1, ...filas.flatMap(([, v]) => v)), filas },
    grande: { nota: 'Por fecha', resto: !est.todos && G.length > ver.length ? `Ver los ${G.length}` : '', vacio: tu ? 'Nada a la vista en estas cuatro semanas. Ponle fecha de próximo contacto a tus prospectos para que cuenten.' : 'Nada a la vista en estas cuatro semanas.', filas: ver.map((x) => x.fila) },
    porpersona: equipo ? quienes.map(([n, v]) => [n, peso(v)]) : [],
    como: [['Resurtido:', `el pedido promedio del cliente en la fecha de su ritmo, por lo que suele entrar de clientes así (de 50 a 85%) y por la temporada (×${E.temporadas[0]}: lo que estas semanas vendieron el año pasado contra el promedio). Los que ya se pasaron cuentan en la primera semana.`],
      ['Clientes nuevos:', `el primer pedido típico de su tipo de cuenta, por la probabilidad de su etapa (contacto inicial ${pct(E.prob.inicial)}%, en proceso ${pct(E.prob.proceso)}%), en la semana de su próximo contacto.`], ['Cobranza:', 'lo que cada cliente prometió y para cuándo, con impuestos.']],
    atino: u ? `Para las 4 semanas que terminan hoy esperaba ${peso(u.esperaba)} de resurtidos y entraron ${peso(u.entro)}.${At.desvio != null && At.ventanas.length >= 6 ? ` En el último año se desvió ${At.desvio}% en promedio.` : ''}` : '' };
}

// ---------------- Lo que viene, phone (kit: fx.viene_tel). est: { persona, barra, todos } ----------------
export function vieneTel(D, est = {}) {
  const A = alcance(D, est), { yo, T } = A, hoy = T.hoy, S = semanas(hoy), equipo = yo.admin && !A.elegida, tu = !yo.admin;
  const sR = sumar(A.R, (r) => r.monto), sN = sumar(A.N, (r) => r.monto), sC = sumar(A.C, (r) => r.monto), nR = clientesDe(A.R), tarde = clientesDe(A.R.filter((r) => r.tarde));
  const B = barrasTocan(A), F = barrasEmbudo(A), anual = sumar(A.L, (x) => x.anual), probable = sumar(A.L, (x) => x.probable), n5 = est.todos ? 99 : 5;
  const bt = (k, label, cuantos, monto, p, L, dentro) => ({ label, cuantos, monto, pct: p, abierta: est.barra === k, dentro: est.barra === k ? dentro(L.slice(0, n5)) : [], resto: est.barra === k && L.length > n5 ? `Ver los ${L.length}` : '', k });
  const per = (p) => { const r = T.R.filter((x) => x.persona === p), l = T.L.filter((x) => x.persona === p); return [sumar(l, (x) => x.anual), sumar(l, (x) => x.probable), sumar(r, (x) => x.monto), r.length + l.length]; };
  return { titulo: 'Lo que viene', buzon: buzon(D), atras: 'Ventas', dir: !!yo.admin, personas: A.personas, persona: A.persona,
    heroe: ['Próximas 4 semanas', peso(sR + sN + sC), `Del ${largo(S[0][0])} al ${largo(S[3][1])}`],
    banda: [['Les toca pedir', peso(sR), nR ? `${plural(nR, 'cliente', 'clientes')}.${tarde ? ` ${tarde === 1 ? '1 ya se pasó' : `${tarde} ya se pasaron`} de su fecha.` : ''}` : 'Ningún cliente con ritmo tiene pedido a la vista.'],
      ['Primeros pedidos de clientes nuevos', peso(sN), A.N.length ? `De ${plural(A.N.length, 'prospecto', 'prospectos')}, por la probabilidad de su etapa.` : 'Ningún prospecto tiene próximo contacto en estas fechas.'],
      ['Cobranza prometida', peso(sC), A.C.length ? `${plural(A.C.length, 'cliente dijo', 'clientes dijeron')} que ${A.C.length === 1 ? 'paga' : 'pagan'} en estas fechas.` : 'Nadie ha prometido pagar en estas fechas.']],
    pista: 'Toca una barra para ver quién está ahí.',
    tocan: { cuenta: `${plural(nR, 'cliente', 'clientes')} · ${peso(sR)}`, filas: B.map((b) => bt(`toca:${b.label}`, b.label, plural(b.n, 'cliente', 'clientes'), peso(b.monto), b.pct, b.L.slice().sort((x, y) => y.monto - x.monto),
      (L) => L.map((r) => [esc(r.cliente), `${yo.admin ? `${esc(nombreDe(r.persona))} · ` : ''}${sabeR(r)}`, `~${peso(r.monto)}`, frio(r.sinContacto), r.ruta]))) },
    nuevos: { cuenta: `${A.L.length} · ${peso(anual)} al año`, filas: F.map((f) => bt(`etapa:${f.label}`, f.k === 'lead' ? 'Leads' : f.label, f.k === 'lead' ? `${f.n} sin avance` : plural(f.n, 'lugar', 'lugares'), peso(f.anual), f.pct, f.L,
        (L) => L.map((x) => [esc(x.nombre), `${yo.admin && x.persona ? `${esc(x.persona)} · ` : ''}${espera(x)}`, peso(x.anual), frio(x.dias), x.ruta]))),
      pie: A.L.length ? ['Lo que valdrían al año si compran. Lo probable: ', peso(probable), `. ${pieEmbudo(A)}`] : null },
    persigue: !equipo ? [] : [...[...GENTE, CASA].map((p) => [p, per(p)]).filter(([, x]) => x[3]).map(([p, x]) => [nombreDe(p), peso(x[0]), `lo probable ${peso(x[1])} · ${NO_FACTURA.includes(p) ? 'vende por su distribuidor' : `les toca pedir ${peso(x[2])}`}`]),
      ...(T.L.some((x) => !x.persona) ? [['Sin dueño', peso(per('')[0]), `lo probable ${peso(per('')[1])}`]] : [])] };
}
