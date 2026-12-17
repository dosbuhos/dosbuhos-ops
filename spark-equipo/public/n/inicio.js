// Inicio on real data: what /api/data says, in the shape the kit's screens take (kit/fv.js: inicio_tel, inicio_dir_tel,
// inicio_comp). Pure: the model in, the screen's data out. Everything a person typed is escaped here.
import { esc, dias, masDias, plural, corta, DIA, MES, diaLargo, fechaCorta, pidio, buzon, quien, utc } from './vivo.js';
import { GENTE, CASA, neto, peso, sumar, pc, signo, ventas, contactos, semanal, urgente, tablero, leadsSinAvance, diaDe, porConciliar, noEsCliente } from './num.js';
import { SEMANA_PCT } from '../regla.js';
import { claveDe } from './cuentas.js';

export const ZONA = { 'José Luis': 'San Miguel, Bajío, Querétaro', Carlos: 'CDMX, Monterrey', Daniel: 'Embajador en CDMX', Tito: 'Eric y Diane' };
export const nombreDe = (p) => (p === CASA ? 'Tito · casa' : p), personaDe = (n) => (n === 'Tito · casa' ? CASA : n);
const enc = encodeURIComponent, may = (s) => s[0].toUpperCase() + s.slice(1), Mes = (D) => MES[+D.hoy.slice(5, 7) - 1];
const hoyLargo = (D) => `${may(DIA[utc(D.hoy).getUTCDay()])} ${+D.hoy.slice(8)} de ${Mes(D)}`;
const lista = (L) => (L.length <= 1 ? L.join('') : `${L.slice(0, -1).join(', ')} y ${L[L.length - 1]}`);
const fecha = (s) => `${+s.slice(8, 10)} de ${MES[+s.slice(5, 7) - 1]}`;
const hola = (yo) => `Hola, ${yo.dueno ? 'Eric' : yo.persona || String(yo.nombre || '').split(' ')[0]}`;
const pasos = (c, K) => [pc(c, K.completa), pc(K.ritmo, K.completa)];

// The week's CRM of one person in a few words: what is missing, its tone, and the facts behind it.
export function crm(D, p) {
  const a = semanal(D, p).actual, sf = a.sin_fecha.length, ve = a.vencidas.length, sin = !a.contactos;
  const P = [sf && (sf === 1 ? 'Falta 1 fecha' : `Faltan ${sf} fechas`), ve && plural(ve, 'vencida', 'vencidas'), sin && 'Sin contactos'].filter(Boolean);
  const corto = P.length > 1 ? [sf && `${sf} sin fecha`, ve && plural(ve, 'vencida', 'vencidas'), sin && 'sin contactos'].filter(Boolean).join(', ') : P[0] || 'Al día';
  return { a, ok: !P.length, texto: P[0] || 'Al día', corto, resto: P.slice(1), tono: !P.length ? 'g' : ve ? 'r' : 'a', sf, ve, sin, cierra: `Cierra el ${diaLargo(a.limite)} a las 9 pm.` };
}

// What cannot wait for one person, worded. voz 'tu': the person reads their own; 'su': Dirección reads someone's.
function urgentes(D, p, voz) {
  const hoy = D.hoy, tu = voz === 'tu', R = [], pon = (t, s, tag, k, ac, ir) => R.push({ t, s, tag, k, ac, ir });
  for (const u of urgente(D, p)) {
    if (u.tipo === 'preguntas') { const n = u.L.length, de = pidio(u.L[0].creada_por);
      pon(n === 1 ? `Pregunta de ${de} sin responder` : `${n} preguntas de ${de} sin responder`, esc(corta(u.L[0].texto, 120)), 'Buzón', 'r', tu ? 'Responder' : 'Ver el Buzón', '#/buzon');
    } else if (u.tipo === 'crm') { const sf = u.a.sin_fecha.length, ve = u.a.vencidas.length, N = [...new Set([...u.a.sin_fecha, ...u.a.vencidas].map((c) => c.cuenta).filter(Boolean))];
      pon([sf && plural(sf, 'contacto sin próxima fecha', 'contactos sin próxima fecha'), ve && plural(ve, 'cuenta vencida', 'cuentas vencidas')].filter(Boolean).join(' y '),
        esc(N.length ? `${N.length > 2 ? `${N.slice(0, 2).join(', ')} y ${N.length - 2} más` : lista(N)}. ` : '') + `Si el lunes ${sf + ve === 1 ? 'sigue' : 'siguen'} así, la semana cuesta ${SEMANA_PCT}% de ${tu ? 'tu' : 'su'} comisión.`,
        'CRM', 'a', 'Ver las cuentas', '#/cuentas/seguimiento');
    } else if (u.tipo === 'tareas' || u.tipo === 'plan') { const es = u.tipo === 'tareas', f = (x) => (es ? x.vence : x.fecha), V = u.venc, ir = es ? '#/tareas' : '#/plan/compromisos', ac = es ? 'Ver las tareas' : 'Abrir el plan';
      const uno = es ? 'tarea' : 'compromiso', a = es ? 'a' : 'o';
      if (V.length) { const d = Math.max(...V.map((x) => dias(f(x), hoy)));
        pon(V.length === 1 ? `${may(uno)} vencid${a}: ${esc(corta(V[0].titulo, 70))}` : `${V.length} ${uno}s vencid${a}s`,
          V.length === 1 ? `${es ? '' : 'Plan de 90 días. '}Era para el ${diaLargo(f(V[0]))}.` : esc(V.slice(0, 2).map((x) => corta(x.titulo, 50)).join(' · ')), plural(d, 'día', 'días'), es || d > 7 ? 'r' : 'a', ac, es && V.length === 1 ? `#/tareas/${V[0].id}` : ir);
      } else pon(u.L.length === 1 ? `${may(uno)} para el ${diaLargo(f(u.L[0]))}: ${esc(corta(u.L[0].titulo, 60))}` : `${u.L.length} ${uno}s vencen en estos días`,
        u.L.length === 1 ? '' : esc(u.L.slice(0, 2).map((x) => corta(x.titulo, 50)).join(' · ')), es ? 'Tareas' : 'Plan', 'a', ac, es && u.L.length === 1 ? `#/tareas/${u.L[0].id}` : ir);
    } else if (u.tipo === 'eventos') pon(plural(u.L.length, 'evento sin cerrar', 'eventos sin cerrar'), esc(u.L.slice(0, 2).map((e) => e.nombre).join(' · ')) + '. Registra contactos, botellas y venta.', 'Eventos', u.viejo > 7 ? 'r' : 'a', 'Cerrar', '#/plan/eventos');
    else if (u.tipo === 'leads') { const d = Math.max(...u.L.map((l) => dias(diaDe(l.creada || l.actualizada), hoy)));
      pon(plural(u.L.length, 'lead por contactar', 'leads por contactar'), esc(u.L.slice(0, 2).map((l) => l.nombre || l.contacto).filter(Boolean).join(' · ')), d > 0 ? plural(d, 'día', 'días') : 'Hoy', d >= 2 ? 'r' : 'a', 'Ver los leads', '#/prospectos/leads');
    } else if (u.tipo === 'confirmar') pon(plural(u.L.length, 'pedido por confirmar', 'pedidos por confirmar'), `${peso(u.total)} que no ${u.L.length === 1 ? 'cuenta' : 'cuentan'} como venta todavía.`, 'Ventas', 'a', tu ? 'Contestar en el Buzón' : 'Ver los pedidos', tu ? '#/buzon' : '#/ventas/confirmar');
    else if (u.tipo === 'registrar') pon(esc(u.f.titulo), esc(u.f.detalle || ''), 'CRM', 'a', 'Ver', '#/ventas/semanas');
    else if (u.tipo === 'seguimiento') { const L = u.L, r = L[0];
      if (L.length === 1) pon(esc(r.cuenta), `Seguimiento vencido hace ${r.dias_vencido} días${r.sugerencia || r.ultima_nota ? ': ' + esc(corta(r.sugerencia || r.ultima_nota, 90)) : '.'}`, `${r.dias_vencido} días`, 'r', 'Abrir', `#/cuentas/seguimiento/${enc(claveDe(D, r))}`);
      else pon(`${L.length} seguimientos con más de 14 días de atraso`, esc(L.slice(0, 3).map((x) => `${x.cuenta} (${x.dias_vencido} d)`).join(' · ')), `${r.dias_vencido} días`, 'r', 'Ver las cuentas', '#/cuentas/seguimiento'); }
  }
  return R;
}

// Clients who buy but nobody contacts: an order in the last 90 days and no CRM contact within the rule (a new account, its
// first order in the last 90 days, every 14 days; the others every 30). Their visits, trainings and calls, not just the order.
const normI = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
export function sinContacto(D, P) {
  const hoy = D.hoy, C = new Map();
  for (const o of D.ordenes || []) { if (!P.includes(o.vendedor) || !o.fecha) continue; const x = C.get(o.cliente) || { primera: o.fecha, ultima: o.fecha, p: o.vendedor };
    if (o.fecha < x.primera) x.primera = o.fecha; if (o.fecha > x.ultima) x.ultima = o.fecha; C.set(o.cliente, x); }
  const K = (D.contactos || []).map((k) => [normI(k.cuenta), k.fecha]), out = [];
  for (const [cli, x] of C) {
    if (dias(x.ultima, hoy) > 90 || /^publico en general$/.test(normI(cli)) || noEsCliente(cli)) continue;      // walk-in sales are no account to contact
    const c = normI(cli), nueva = dias(x.primera, hoy) <= 90, tope = nueva ? 14 : 30;
    const ult = K.filter(([n]) => n === c || (n.length > 4 && c.length > 4 && (n.includes(c) || c.includes(n)))).map(([, f]) => f).sort().pop();
    const d = ult ? dias(ult, hoy) : null;
    if (d == null || d > tope) out.push({ cliente: cli, d, nueva, p: x.p });
  }
  return out.sort((a, b) => (b.d == null ? 999 : b.d) - (a.d == null ? 999 : a.d));
}

// The health of the book: who should have ordered by now, old balances, one account that weighs too much. P: one person or several.
function salud(D, P, voz) {
  const varios = P.length > 1, U = P.map((p) => [p, urgente(D, p).filter((u) => u.info)]), de = (tipo) => U.map(([p, L]) => [p, L.find((u) => u.tipo === tipo)]).filter(([, u]) => u), F = [];
  const T = de('tocaba'), nT = sumar(T, ([, u]) => u.L.length), N = T.flatMap(([, u]) => u.L.map((c) => c.cliente));
  if (nT) F.push([nT <= 2 && !varios ? `${esc(lista(N))} ya ${nT === 1 ? 'debía' : 'debían'} pedir` : `${nT} clientes ya debían pedir`,
    varios ? `${peso(sumar(T, ([, u]) => u.esperado))} en pedidos esperados. ${T.map(([p, u]) => `${p} ${u.L.length}`).join(', ')}.` : `Pedidos esperados por ${peso(T[0][1].esperado)}.`, 'Verlos', '#/cuentas/comova']);
  const S = de('saldos'), C = [...new Set(S.flatMap(([, u]) => u.clientes))], tot = sumar(S, ([, u]) => u.total);
  if (C.length) F.push([`${plural(C.length, 'saldo', 'saldos')} de más de 90 días`,
    varios ? `${peso(tot)}. ${[...S].sort((a, b) => b[1].total - a[1].total).map(([p, u]) => `${p} ${peso(u.total)}`).join(', ')}.` : `${peso(tot)}: ${esc(lista(C.slice(0, 3)))}${C.length > 3 ? ` y ${C.length - 3} más` : ''}.`, 'Cobranza', '#/cuentas/cobranza']);
  const Z = sinContacto(D, P);
  if (Z.length) F.push([`${plural(Z.length, 'cliente compra', 'clientes compran')} y nadie ${Z.length === 1 ? 'lo' : 'los'} contacta`,
    `${esc(Z.slice(0, 3).map((z) => `${z.cliente} (${z.d == null ? 'sin contacto' : `${z.d} días`})`).join(' · '))}${Z.length > 3 ? ` y ${Z.length - 3} más` : ''}. Cuenta nueva: un contacto cada 14 días; las demás, cada 30.`,
    'Verlos', '#/cuentas/seguimiento']);
  for (const [p, u] of de('dependencia')) F.push([`${esc(u.cliente)} es el ${u.pct}% de la cartera${varios ? ` de ${p}` : ''}`,
    u.debe ? `Y debe ${peso(u.debe)} con más de 90 días. ${voz === 'tu' ? 'Abre cuentas para depender menos.' : 'Conviene abrir cuentas para depender menos.'}` : 'Una sola cuenta pesa demasiado.', 'Ver', '#/cuentas/comova']);
  return { cuenta: F.length ? plural(F.length, 'aviso', 'avisos') : 'Sin avisos', vacio: 'Nadie pasó su fecha de pedido y no hay saldos de más de 90 días.', filas: F };
}

// One person's year, as lines: [what, value, note, bar, pace, tone, where it leads]. largo: the rep's own page, with full sentences.
function anio(D, p, largo) {
  const Y = +D.hoy.slice(0, 4), V = ventas(D, p), K = contactos(D, p), e = (D.crecimiento || []).find((x) => x.persona === p), R = [];
  if (p !== 'Daniel') R.push(['Venta del año', peso(V.anio), !V.conMeta ? (p === CASA ? 'aparte del equipo' : largo ? 'Sin meta cargada.' : 'sin meta')
    : largo ? `${pc(V.anio, V.anual)}% de ${peso(V.anual)}. Vas ${peso(Math.abs(V.anio - V.aFecha))} ${V.anio >= V.aFecha ? 'arriba' : 'abajo'} de la meta a la fecha.` : `${pc(V.anio, V.anual)}% de su meta`,
    V.conMeta ? pc(V.anio, V.anual) : null, V.conMeta ? pc(V.aFecha, V.anual) : null, null, '#/ventas/mes']);
  if (e && e.total) { const n = e.nuevos.length, m = e.perdidos.length;
    R.push([largo ? 'Crecimiento' : `Crecimiento contra ${Y - 1}`, signo(e.crecimiento_pct), largo ? `Las mismas cuentas contra ${Y - 1}, sin las heredadas.` : 'sin heredadas', null, null, e.crecimiento_pct >= 0 ? 'g' : 'r', '#/cuentas/comova']);
    R.push(['Cuentas nuevas', String(n), n ? peso(neto(sumar(e.nuevos, (c) => c.monto))) + (largo ? ' este año.' : '') : '', null, null, null, '#/cuentas/comova']);
    R.push(['Dejaron de comprar', String(m), !m ? '' : largo ? (m === 1 ? `${esc(e.perdidos[0].cliente)}: ${peso(neto(e.perdidos[0].monto))} en ${Y - 1} y nada este año.` : `${esc(lista(e.perdidos.slice(0, 2).map((c) => c.cliente)))}${m > 2 ? ` y ${m - 2} más` : ''}: ${peso(neto(sumar(e.perdidos, (c) => c.monto)))} en ${Y - 1}.`)
      : esc(e.perdidos[0].cliente) + (m > 1 ? ` y ${m - 1} más` : ''), null, null, null, '#/cuentas/comova']);
  }
  R.push(['Contactos del año', largo ? `${K.anio} de ${K.metaAnio}` : String(K.anio), !K.metaAnio ? 'sin meta' : largo ? `${K.desde ? `Desde el ${fecha(K.desde)}. ` : ''}La meta es de ${K.completa} por semana.` : `de ${K.metaAnio}`, K.metaAnio ? pc(K.anio, K.metaAnio) : null, null, null, '#/ventas/semanas']);
  return R;
}
const anioNota = (D, corto) => { const d = GENTE.map((p) => contactos(D, p).desde).filter(Boolean).sort()[0], n = contactos(D, GENTE[0]).completa;
  return `Los contactos del año cuentan desde el ${d ? fecha(d) : 'primer registro'}${corto ? '' : ', la primera semana registrada'}. La meta es de ${n} por semana.`; };

// The band's numbers for one person. tel: three on the phone; the computer adds the year and the leads.
function bandaDe(D, p, voz) {
  const V = ventas(D, p), K = contactos(D, p), c = crm(D, p), hoy = D.hoy, dia = DIA[utc(hoy).getUTCDay()], [pct, paso] = pasos(K.semana, K), tu = voz === 'tu';
  const va = (n) => `${tu ? 'Vas' : 'Va'} ${peso(Math.abs(n))} ${n >= 0 ? 'arriba' : 'abajo'}`;
  return {
    contactos: ['Contactos esta semana', String(K.semana), p === CASA ? '' : `de ${K.completa}`, p === CASA ? 'Sin meta.' : K.semana >= K.ritmo ? `${tu ? 'Vas' : 'Va'} al ritmo del ${dia}.` : `Al ${dia} el ritmo pide ${K.ritmo}. ${tu ? 'Te' : 'Le'} faltan ${K.ritmo - K.semana}.`, p === CASA ? null : pct, p === CASA ? null : paso, null, '#/ventas/semanas'],
    mes: [`Venta de ${Mes(D)}`, peso(V.mes), '', V.conMeta ? `${pc(V.mes, V.metaMes)}% de ${peso(V.metaMes)}. ${va(V.mes - V.metaMes * V.paso)} del ritmo.` : p === CASA ? 'Aparte del equipo.' : 'Sin meta de venta.', V.conMeta ? pc(V.mes, V.metaMes) : null, V.conMeta ? Math.round(V.paso * 100) : null, null, '#/ventas/mes'],
    anio: ['Venta del año', peso(V.anio), '', V.conMeta ? `${pc(V.anio, V.anual)}% de ${peso(V.anual)}. ${va(V.anio - V.aFecha)} de la meta a la fecha.` : p === CASA ? 'Aparte del equipo.' : 'Sin meta de venta.', V.conMeta ? pc(V.anio, V.anual) : null, V.conMeta ? pc(V.aFecha, V.anual) : null, null, '#/ventas/mes'],
    crm: ['CRM de la semana', p === CASA ? 'No aplica' : c.texto, '', p === CASA ? 'La casa no lleva regla semanal.' : (c.resto.length ? `Y ${c.resto.join(' y ').toLowerCase()}. ` : '') + c.cierra, null, null, p === CASA ? null : c.tono, '#/cuentas/seguimiento'],
  };
}
const leadsDe = (D, p) => { const L = leadsSinAvance(D).filter((l) => l.de === p); return ['Leads por contactar', String(L.length), '', L.length ? esc(L.slice(0, 2).map((l) => l.nombre || l.contacto).filter(Boolean).join(' · ')) : 'Ninguno espera.', null, null, L.length ? 'a' : null, '#/prospectos/leads']; };

// The band for the team, as Dirección reads it.
function bandaEquipo(D) {
  const V = ventas(D, GENTE), hoy = D.hoy, dia = DIA[utc(hoy).getUTCDay()], KS = GENTE.map((p) => contactos(D, p)), c = sumar(KS, (k) => k.semana), ritmo = sumar(KS, (k) => k.ritmo), completa = sumar(KS, (k) => k.completa);
  const C = GENTE.map((p) => [p, crm(D, p)]), mal = C.filter(([, x]) => !x.ok), L = leadsSinAvance(D), sinD = L.filter((l) => !l.de), viejo = sinD.length ? Math.max(...sinD.map((l) => dias(diaDe(l.creada || l.actualizada), hoy))) : 0;
  const vamos = (n) => `Vamos ${peso(Math.abs(n))} ${n >= 0 ? 'arriba' : 'abajo'}`;
  return {
    mes: [`Venta de ${Mes(D)}`, peso(V.mes), '', V.conMeta ? `${pc(V.mes, V.metaMes)}% de ${peso(V.metaMes)}. ${vamos(V.mes - V.metaMes * V.paso)} del ritmo.` : 'Sin meta cargada.', V.conMeta ? pc(V.mes, V.metaMes) : null, V.conMeta ? Math.round(V.paso * 100) : null, null, '#/ventas/mes'],
    anio: ['Venta del año', peso(V.anio), '', V.conMeta ? `${pc(V.anio, V.anual)}% de ${peso(V.anual)}. El ritmo pide ${pc(V.aFecha, V.anual)}%: ${V.anio >= V.aFecha ? `vamos ${peso(V.anio - V.aFecha)} arriba` : `faltan ${peso(V.aFecha - V.anio)}`}.` : 'Sin meta cargada.', V.conMeta ? pc(V.anio, V.anual) : null, V.conMeta ? pc(V.aFecha, V.anual) : null, null, '#/ventas/mes'],
    contactos: ['Contactos esta semana', String(c), `de ${completa}`, `${c >= ritmo ? `Vamos al ritmo del ${dia}` : `Al ${dia} el ritmo pide ${ritmo}`}. La semana pasada: ${sumar(KS, (k) => k.pasada)}.`, pc(c, completa), pc(ritmo, completa), null, '#/ventas/semanas'],
    crm: ['CRM de la semana', `${C.length - mal.length} de ${C.length} al día`, '', mal.length ? mal.map(([p, x]) => `${p}: ${[x.sf && `${x.sf} sin fecha`, x.ve && plural(x.ve, 'vencida', 'vencidas'), x.sin && 'sin contactos'].filter(Boolean).join(', ')}.`).join(' ') : 'Nadie tiene fechas pendientes ni cuentas vencidas.', null, null, mal.length ? 'a' : 'g', '#/plan/lunes'],
    leads: ['Leads sin dueño', String(sinD.length), '', sinD.length ? (viejo ? `El más viejo llegó hace ${plural(viejo, 'día', 'días')}.` : 'Llegaron hoy.') : L.length ? `${plural(L.length, 'lead con dueño espera', 'leads con dueño esperan')} contacto.` : 'Ninguno espera.', null, null, sinD.length ? 'r' : null, '#/prospectos/leads'],
  };
}

// What needs Dirección across the team.
export function urgentesEquipo(D) {
  const hoy = D.hoy, R = [], pon = (t, tc, s, sc, tag, k, ac, ir) => R.push({ t, tc, s, sc, tag, k, ac, ir });   // tc, sc: the shorter wording for the phone
  for (const p of GENTE) { const x = crm(D, p), K = contactos(D, p);
    if (!x.sf && !x.ve) continue;
    const H = [K.semana < K.ritmo && `${K.semana} contactos de ${K.ritmo}`, x.sf && plural(x.sf, 'contacto sin fecha', 'contactos sin fecha'), x.ve && plural(x.ve, 'cuenta vencida', 'cuentas vencidas')].filter(Boolean);
    pon(`${p} va atrás: ${lista(H)}`, `${p} va atrás`, `Si el lunes sigue así, su semana cuesta ${SEMANA_PCT}% de la comisión de ${Mes(D)}.`, `${may(lista(H))}. El lunes le cuesta ${SEMANA_PCT}% de su comisión.`, 'CRM', 'r', 'Ver su semana', `#/inicio/${enc(p)}`); }
  const L = leadsSinAvance(D).filter((l) => !l.de).sort((a, b) => (a.creada || a.actualizada) - (b.creada || b.actualizada)), edad = (l) => dias(diaDe(l.creada || l.actualizada), hoy), et = (d) => (d > 0 ? plural(d, 'día', 'días') : 'Hoy');
  if (L.length > 2) pon(`${L.length} leads sin dueño`, '', esc(L.slice(0, 3).map((l) => l.nombre || l.contacto).filter(Boolean).join(' · ')), '', et(edad(L[0])), 'r', 'Asignar', '#/prospectos/leads');
  else for (const l of L) { const d = [corta(l.motivo || l.pregunta, 90).replace(/[.…]+$/, ''), l.valor ? `Valor estimado: ${peso(l.valor)}` : ''].filter(Boolean).join('. ');
    pon(`Lead sin dueño: ${esc(l.nombre || l.contacto || 'sin nombre')}`, '', esc(d) + (d ? '.' : ''), '', et(edad(l)), 'r', 'Asignar', '#/prospectos/leads'); }
  const rv = (D.revision || []).filter((r) => r.estado === 'pendiente');
  if (rv.length) { const V = [...new Set(rv.map((r) => r.vendedor).filter(Boolean))], tot = peso(neto(sumar(rv, (r) => r.total)));
    pon(`${plural(rv.length, 'pedido', 'pedidos')} por confirmar: ${tot} fuera de la venta`, plural(rv.length, 'pedido por confirmar', 'pedidos por confirmar'), V.length ? `De ${esc(lista(V))}. No cuentan hasta que digan si son venta.` : 'No cuentan hasta que alguien diga si son venta.', `${tot}${V.length ? ` de ${esc(lista(V))}` : ''} que no cuentan todavía.`, 'Ventas', 'a', 'Ver los pedidos', '#/ventas/confirmar'); }
  const ev = (D.eventos || []).filter((e) => e.estado === 'solicitado');
  if (ev.length) pon(plural(ev.length, 'evento por autorizar', 'eventos por autorizar'), '', esc(ev.slice(0, 2).map((e) => `${e.nombre} (${e.persona})`).join(' y ')) + '.', esc(ev.slice(0, 2).map((e) => e.nombre).join(' y ')) + '.', 'Eventos', 'a', 'Revisar', '#/plan/eventos');
  const pl = (D.plan || []).filter((c) => c.estado !== 'hecho' && c.fecha && c.fecha < hoy).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  if (pl.length) { const d = dias(pl[0].fecha, hoy);
    pon(pl.length === 1 ? `Compromiso vencido: ${esc(corta(pl[0].titulo, 70))}` : `${pl.length} compromisos vencidos en el plan`, '', pl.length === 1 ? `Plan de 90 días. Era para el ${fecha(pl[0].fecha)}.` : esc(pl.slice(0, 2).map((c) => corta(c.titulo, 50)).join(' · ')), pl.length === 1 ? `Plan de 90 días. Era para ${d === 1 ? 'ayer' : `el ${diaLargo(pl[0].fecha)}`}.` : '', plural(d, 'día', 'días'), d > 7 ? 'r' : 'a', 'Abrir el plan', '#/plan/compromisos'); }
  return R;
}

// What happened on the last day with activity before today, for some people.
function ayer(D, P) {
  const hoy = D.hoy, C = D.contactos.filter((c) => P.includes(c.persona) && c.fecha < hoy), O = D.ordenes.filter((o) => P.includes(o.vendedor) && o.fecha < hoy);
  const d = [...C.map((c) => c.fecha), ...O.map((o) => o.fecha)].sort().pop();
  if (!d || dias(d, hoy) > 7) return { titulo: 'Ayer', resumen: '', corto: 'Sin contactos ni pedidos.', enlace: '', ir: '#/ventas/semanas', vacio: 'Sin contactos ni pedidos en los últimos siete días.', filas: [] };
  const c = C.filter((x) => x.fecha === d), o = O.filter((x) => x.fecha === d), n = c.length + o.length;
  const tipo = (x) => ({ presencial: 'Visita', llamada: 'Llamada', whatsapp: 'WhatsApp', correo: 'Correo', videollamada: 'Videollamada', meet: 'Videollamada' }[String(x.medio || '').toLowerCase()] || x.actividad || 'Contacto');
  const F = [...o.map((x) => ['Pedido', esc(x.vendedor), esc(x.cliente), `${peso(neto(x.total))} antes de impuestos.`, 'Zoho']),
    ...c.map((x) => [esc(tipo(x)), esc(x.persona), esc(x.cuenta || 'Sin cuenta'), esc(corta(x.resultado || x.siguiente_paso, 110)), x.origen === 'hoja' ? 'Hoja' : 'App'])];
  return { titulo: dias(d, hoy) === 1 ? 'Ayer' : `El ${diaLargo(d)}`, resumen: [c.length && plural(c.length, 'contacto', 'contactos'), o.length && plural(o.length, 'pedido', 'pedidos')].filter(Boolean).join(' · '),
    corto: `${plural(c.length, 'contacto', 'contactos')} y ${plural(o.length, 'pedido', 'pedidos')}.`, enlace: n > 4 ? `Ver los ${n}` : '', ir: '#/ventas/semanas', vacio: '', filas: F.slice(0, 4) };
}

// Promotions in force or starting within thirty days: [name, what to know].
export function promos(D) {
  const hoy = D.hoy;
  return (D.promociones || []).filter((p) => (D.yo.admin || p.visible) && (!p.fin || p.fin >= hoy) && (!p.inicio || p.inicio <= masDias(hoy, 30))).map((p) => {
    const A = (p.avance || []).map((a) => ({ falta: Math.max(0, Math.round(a.objetivo - a.lleva)), pc: a.objetivo ? Math.round(a.lleva / a.objetivo * 100) : 0 })), gano = A.filter((a) => !a.falta).length, cerca = A.filter((a) => a.falta && a.pc >= 90).length;
    const cuando = p.inicio && p.inicio > hoy ? `empieza el ${fecha(p.inicio)}` : p.fin ? `termina el ${fecha(p.fin)}` : 'vigente';
    return [esc(p.nombre), cuando + (A.length ? `: ${gano === 1 ? '1 cuenta ya la ganó' : `${gano} cuentas ya la ganaron`} y ${cerca === 1 ? '1 está' : `${cerca} están`} a un pedido.` : `. ${esc(corta(p.resumen || String(p.detalle || '').split('\n')[0], 90).replace(/\.$/, ''))}.`)]; });
}

// ---------------- Inicio of a rep, phone (kit: fv.inicio_tel). With a name, that person's page as Dirección reads it ----------------
export function inicioTel(D, de) {
  const hoy = D.hoy, p = personaDe(de || D.yo.persona), voz = de ? 'su' : 'tu', B = bandaDe(D, p, voz), U = urgentes(D, p, voz), tel = ([l, v, de, s, pct, paso, tono, ir]) => [l, de ? `${v} ${de}` : v, s, pct, paso, tono, ir];
  const toca = new Set((((D.pedidos || []).find((x) => x.vendedor === p) || {}).ya_les_tocaba || []).map((c) => c.cliente));
  const bono = (cuenta) => { for (const pr of D.promociones || []) { if ((pr.fin && pr.fin < hoy) || (pr.inicio && pr.inicio > hoy)) continue;
    const a = (pr.avance || []).find((x) => x.cuenta === cuenta), falta = a ? Math.round(a.objetivo - a.lleva) : 0;
    if (a && falta > 0 && a.lleva / a.objetivo >= .75) return [`Le faltan ${peso(falta)} para ${(String(pr.nombre).match(/\d+ ?%/) || [])[0] ? 'el ' + String(pr.nombre).match(/\d+ ?%/)[0].replace(' ', '') : 'el bono'}`, 'g']; } return null; };
  const S = D.seguimiento.filter((r) => r.persona === p && r.proximo === hoy), man = D.seguimiento.filter((r) => r.persona === p && r.proximo === masDias(hoy, 1)).length;
  const T = (D.tareas || []).filter((t) => t.persona === p && t.estado !== 'hecha' && t.tipo !== 'seguimiento').sort((a, b) => (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : a.id - b.id)), en7 = masDias(hoy, 7), sem = T.filter((t) => t.vence <= en7);
  const fila = (t) => { const d = dias(hoy, t.vence); return { k: t.id, titulo: esc(t.titulo), sub: t.tipo === 'seguimiento' ? 'Seguimiento del CRM' : `De ${esc(pidio(t.creada_por))}`, cuando: d < 0 ? `Vencida ${plural(-d, 'día', 'días')}` : d === 0 ? 'Hoy' : fechaCorta(t.vence, hoy), tono: d < 0 ? 'r' : d === 0 ? 'a' : 'n', prioridad: t.prioridad || 'Normal', campana: '' }; };
  return { titulo: 'Inicio', buzon: buzon(D), fecha: hoyLargo(D), hola: de ? `${nombreDe(p)} · ${ZONA[p] || ''}` : hola(D.yo), banda: [B.contactos, B.mes, B.crm].map(tel),
    urgente: U.map((u) => [u.t, u.s, u.tag, u.k, u.ir]), calma: `Sin seguimientos vencidos ni preguntas pendientes, y ${voz} CRM está al día.`, anio_titulo: de ? 'Su año' : 'Tu año',
    hoy: { cuenta: plural(S.length, 'cuenta', 'cuentas'), vacio: `Hoy no toca ninguna cuenta.${man ? ` Mañana ${man === 1 ? 'toca 1' : `tocan ${man}`}.` : ''}`, enlace: man ? 'Ver las de mañana' : '', ir: '#/cuentas/seguimiento',
      filas: S.map((r) => { const g = r.pausa ? ['Envíos pausados', 'r'] : toca.has(r.cuenta) ? ['Ya le tocaba pedir', 'a'] : bono(r.cuenta) || ['', '']; return [esc(r.cuenta), esc(corta(r.sugerencia || r.ultima_nota, 100)), g[0], g[1], `#/cuentas/seguimiento/${enc(claveDe(D, r))}`]; }) },
    tareas: { enlace: sem.length > 3 ? `Ver las ${sem.length}` : T.length ? 'Ver todas' : '', ir: '#/tareas', vacio: 'Nada vence en estos siete días.', filas: sem.slice(0, 3).map(fila) },
    anio: anio(D, p, true), salud: (({ cuenta, vacio, filas }) => ({ cuenta, vacio, filas: filas.map(([t, s, , ir]) => [t, s, ir]) }))(salud(D, [p], voz)) };
}

// ---------------- Inicio of Dirección, phone (kit: fv.inicio_dir_tel). est: { vista: 'semana' | 'anio' } ----------------
export function inicioDirTel(D, est = {}) {
  const B = bandaEquipo(D), tel = ([l, v, de, s, pct, paso, tono, ir]) => [l, de ? `${v} ${de}` : v, s, pct, paso, tono, ir], Y = ayer(D, [...GENTE, CASA]), S = salud(D, GENTE, 'su');
  const semana = GENTE.map((p) => { const K = contactos(D, p), V = ventas(D, p), c = crm(D, p), [pct, paso] = pasos(K.semana, K);
    return { nombre: p, zona: ZONA[p] || '', contactos: K.semana, ritmo: K.ritmo, pct: pct || 0, paso: paso || 0, venta: V.conMeta ? peso(V.mes) : '', vpct: V.conMeta ? pc(V.mes, V.metaMes) : 0, vpaso: Math.round(V.paso * 100),
      crm: c.corto, tono: c.tono, nota: 'Sin meta de venta.', ir: `#/inicio/${enc(p)}` }; });
  return { titulo: 'Inicio', buzon: buzon(D), fecha: hoyLargo(D), hola: hola(D.yo), banda: [B.mes, B.contactos, B.crm, B.leads].map(tel),
    urgente: urgentesEquipo(D).map((u) => [u.tc || u.t, u.sc || u.s, u.tag, u.k, u.ir]), calma: 'Nadie va atrás, no hay leads sin dueño ni pedidos por confirmar.',
    vista: est.vista === 'anio' ? 'anio' : 'semana', mes: may(Mes(D)), lunes: '#/plan/lunes', semana,
    anio: [...GENTE, CASA].map((p) => [nombreDe(p), ZONA[p] || '', anio(D, p, false).map((f) => f.slice(0, 6)), `#/inicio/${enc(p)}`]), anio_nota: anioNota(D, true),
    salud: { cuenta: S.cuenta, vacio: S.vacio, filas: S.filas.map(([t, s, , ir]) => [t, s, ir]) }, ayer: [Y.titulo, Y.corto, Y.ir] };
}

// ---------------- Inicio on the computer (kit: fv.inicio_comp). est: { persona: '' for the team, vista } ----------------
// A rep sees only his own: no people to choose from, and the rows of the table are his.
export function inicioComp(D, est = {}) {
  const yo = D.yo, p = yo.admin ? personaDe(est.persona || '') : yo.persona, voz = yo.admin ? 'su' : 'tu', P = p ? [p] : [...GENTE, CASA], hoy = D.hoy;
  const B = p ? bandaDe(D, p, voz) : bandaEquipo(D), U = p ? urgentes(D, p, voz) : urgentesEquipo(D), Y = ayer(D, P), S = salud(D, p ? [p] : GENTE, voz), q = quien(yo);
  const semana = P.map((x) => { const K = contactos(D, x), V = ventas(D, x), c = crm(D, x), [pct, paso] = pasos(K.semana, K), casa = x === CASA, tb = casa || x === 'Daniel' ? null : tablero(D, x);
    return { nombre: nombreDe(x), zona: ZONA[x] || '', contactos: casa ? [String(K.semana), 'sin meta', null, null] : [String(K.semana), `de ${K.ritmo} al ritmo`, pct, paso],
      venta: V.conMeta ? [peso(V.mes), `${pc(V.mes, V.metaMes)}% de su meta`, pc(V.mes, V.metaMes), Math.round(V.paso * 100)] : casa ? [peso(V.mes), 'aparte del equipo', null, null] : null, nota: 'Sin meta de venta.',
      crm: casa ? null : [c.corto, c.tono], kpis: tb ? String(tb.puntos) : null,
      vencidas: String((D.tareas || []).filter((t) => t.persona === x && t.estado !== 'hecha' && t.vence < hoy).length), ir: yo.admin && !p ? `#/inicio/${enc(x)}` : '' }; });
  const anual = P.map((x) => { const L = anio(D, x, false), de = (k) => L.find((f) => f[0].startsWith(k)), v = de('Venta'), c = de('Crecimiento'), n = de('Cuentas nuevas'), m = de('Dejaron'), k = de('Contactos');
    return { nombre: nombreDe(x), zona: ZONA[x] || '', venta: v ? [v[1], v[2], v[3], v[4]] : null, nota: 'Sin meta de venta', crec: c ? [c[1], 'las mismas cuentas, sin heredadas', c[5]] : null,
      nuevas: n ? [n[1], n[2] ? `${n[2]} este año` : ''] : null, perdidas: m ? [m[1], m[2]] : null, contactos: [k[1], k[2], k[3]], ir: yo.admin && !p ? `#/inicio/${enc(x)}` : '' }; });
  return { titulo: 'Inicio', buzon: buzon(D), quien: q.etiqueta, fecha: hoyLargo(D), hola: hola(yo),
    banda: p ? [B.mes, B.anio, B.contactos, B.crm, leadsDe(D, p)] : [B.mes, B.anio, B.contactos, B.crm, B.leads],
    personas: yo.admin ? ['Equipo', ...GENTE, 'Tito · casa'] : [], persona: p ? nombreDe(p) : 'Equipo',
    urgente: U.map((u) => [u.t, u.s, u.tag, u.k, u.ac, u.ir]), calma: p ? (voz === 'tu' ? 'Sin seguimientos vencidos ni preguntas pendientes, y tu CRM está al día.' : 'Sin seguimientos vencidos ni preguntas pendientes, y su CRM está al día.') : 'Nadie va atrás, no hay leads sin dueño ni pedidos por confirmar.',
    vista: est.vista === 'anio' ? 'anio' : 'semana', lunes: '#/plan/lunes', equipo: p ? (voz === 'tu' ? 'Tu avance' : nombreDe(p)) : 'El equipo', semana, anio: anual, anio_nota: anioNota(D, false),
    ayer: { titulo: Y.titulo, resumen: Y.resumen, enlace: Y.enlace, ir: Y.ir, vacio: Y.vacio, filas: Y.filas }, salud: { cuenta: S.cuenta, vacio: S.vacio, filas: S.filas },
    promos: promos(D), promos_ir: '#/plan/estrategia' };
}
