// Ventas, Por confirmar on real data, in the shape the kit's screens take (kit/fx.js: confirmar_comp, confirmar_tel).
// The orders Zoho holds that may not be a sale (the worker's `revision`): whoever made one says what it is, Dirección has
// the last word, and until then it counts in no figure. Amounts are before taxes. Pure; what a person typed is escaped.
import { esc, plural, MES, corta, buzon, quien } from './vivo.js';
import { GENTE, CASA, neto, peso, sumar } from './num.js';
import { nombreDe } from './inicio.js';
import { pestanas, pestanaConfirmar } from './ventas.js';

const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const TIPOS = { venta: 'Sí es venta', muestra: 'Muestra o cortesía', traspaso: 'Traspaso de inventario', no_venta: 'No es venta' };
const CORTO = { venta: 'Venta', muestra: 'Muestras', traspaso: 'Traspaso', no_venta: 'No es venta' };
/** Why an order was set apart, in a few words. */
export const motivo = (r) => (/p[uú]blico en general/i.test(r.motivo || '') ? 'A nombre de "Público en general"' : /sin factura/i.test(r.motivo || '') ? esc(String(r.motivo).replace(/ del pedido$/, '')) : esc(r.motivo || 'En revisión'));
/** Who may give the last word on an order: Dirección, and an administrator who carries no accounts. */
export const verifica = (D) => !!D.yo.admin && (!!D.yo.dueno || !D.yo.persona);
/** Who may say what an order is: whoever made it, and any administrator; never once it is verified. */
export const puedeDecir = (D, r) => r.estado !== 'verificado' && (!!D.yo.admin || r.vendedor === D.yo.persona);
export const pedidoDe = (D, numero) => (D.revision || []).find((r) => r.numero === numero && (D.yo.admin || r.vendedor === D.yo.persona)) || null;
const nombre = (s) => String(s || '').trim().split(/\s+/)[0];
// What is said of an order by where it stands: what its rep said, Dirección's verdict, and both as one line of a list.
const dijoDe = (r) => `${esc(nombre(r.anoto) || r.vendedor)} dice: ${TIPOS[r.dijo || r.tipo] ? TIPOS[r.dijo || r.tipo].toLowerCase() : 'sin decir'}.${r.nota ? ` "${esc(corta(r.nota, 120))}"` : ''}`;
const veredicto = (r) => `${r.tipo === 'venta' ? 'Sí fue venta' : TIPOS[r.tipo] || 'Verificado'}. Verificó ${esc(nombre(r.verifico))} el ${dm(r.verificado)}.${r.nota_conta ? ` "${esc(corta(r.nota_conta, 120))}"` : ''}`;
const dice = (r) => (r.estado === 'pendiente' ? motivo(r) : r.estado === 'anotado' ? `${motivo(r)}. ${dijoDe(r)}` : veredicto(r));
// The same for the phone, where the line also says the day and the client (once: "Público en general" is the reason itself).
const frase = (r, conQuien) => { const g = /^A nombre de/.test(motivo(r)), cab = `${dm(r.fecha)}${conQuien ? ` · ${esc(nombreDe(r.vendedor))}` : ''}, ${g ? 'a nombre de "Público en general".' : `${esc(r.cliente)}.`}`;
  return r.estado === 'verificado' ? `${cab} ${veredicto(r)}` : `${cab}${g ? '' : ` ${motivo(r)}.`}${r.estado === 'anotado' ? ` ${dijoDe(r)}` : ''}`; };
/** The question of the Buzón about an order, if there is one: the latest that names its number. */
export const preguntaDe = (D, r) => (D.preguntas || []).filter((p) => p.para === r.vendedor && String(p.texto || '').includes(r.numero)).sort((a, b) => (a.creada < b.creada ? 1 : -1))[0] || null;
/** What Dirección asks the rep about an order, ready to send from the Buzón. */
export const textoPregunta = (r) => `${r.numero} del ${dm(r.fecha)} por ${peso(neto(r.total))} a nombre de ${r.cliente}: ¿es venta, muestras o traspaso? Dilo en Ventas, Por confirmar.`;
const GRUPOS = [['Por decir qué son', 'pendiente', 'a'], ['Esperan verificación', 'anotado', 'n'], ['Verificados', 'verificado', 'g']];
function libro(D, est) {
  const yo = D.yo, elegida = yo.admin ? est.persona || '' : yo.persona, R = (D.revision || []).filter((r) => (elegida ? r.vendedor === elegida : yo.admin || r.vendedor === yo.persona)).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const de = (e) => R.filter((r) => r.estado === e), n = (L) => neto(sumar(L, (r) => r.total)), ym = D.hoy.slice(0, 7), V = de('verificado').filter((r) => (r.verificado || '').slice(0, 7) === ym);
  return { yo, elegida, R, de, n, V, P: de('pendiente'), A: de('anotado'), personas: yo.admin ? ['Equipo', ...GENTE, nombreDe(CASA)] : [], persona: yo.admin ? (elegida ? nombreDe(elegida) : 'Equipo') : '' };
}
const banda = (D, B, tu) => { const mes = MES[+D.hoy.slice(5, 7) - 1], vta = B.V.filter((r) => r.tipo === 'venta'), mue = B.V.filter((r) => r.tipo === 'muestra'), otros = B.V.length - vta.length - mue.length;
  return [['Por decir qué son', String(B.P.length), B.P.length ? `${peso(B.n(B.P))} ${tu ? 'que todavía no cuentan en tu venta' : 'fuera de la venta'}.` : 'Nada espera que digan qué es.', B.P.length ? 'a' : null],
    ['Esperan verificación', String(B.A.length), `${B.A.length ? `${peso(B.n(B.A))}. ` : ''}Dirección da la verificación final.`, null],
    [`Verificados en ${mes}`, String(B.V.length), B.V.length ? [vta.length ? `${peso(B.n(vta))} sí ${vta.length === 1 ? 'fue' : 'fueron'} venta` : '', mue.length ? `${peso(B.n(mue))} eran muestras` : '', otros ? `${plural(otros, 'pedido no era', 'pedidos no eran')} venta` : ''].filter(Boolean).join('; ') + '.' : 'Ninguno todavía.', null]]; };
const PORQUE = 'Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Spark aparta los que van a "Público en general" y los que llevan más de 14 días sin factura. Quien hizo el pedido dice qué es; mientras tanto no cuenta en ninguna cifra.';

// ---------------- Por confirmar, computer (kit: fx.confirmar_comp). est: { persona, filtro, elegido: an order's number or null } ----------------
export function confirmarComp(D, est = {}) {
  const B = libro(D, est), yo = D.yo, F = [...GRUPOS.map(([t, e, k]) => [t, B.de(e), k]), ['Todos', B.R, 'n']], filtro = F.some(([t]) => t === est.filtro) ? est.filtro : 'Todos';
  const ver = GRUPOS.filter(([t]) => filtro === 'Todos' || t === filtro), enVista = ver.flatMap(([, e]) => B.de(e));
  const el = est.elegido === null ? null : (est.elegido && B.R.find((r) => r.numero === est.elegido)) || enVista[0] || null, v = verifica(D);
  const fila = (r) => ({ k: r.numero, cliente: esc(r.cliente), orden: `${esc(r.numero)} · ${dm(r.fecha)}`, quien: esc(nombreDe(r.vendedor)), porque: dice(r), monto: peso(neto(r.total)),
    estado: r.estado === 'pendiente' ? ['Falta decir', 'a'] : r.estado === 'anotado' ? ['Espera verificación', 'n'] : [CORTO[r.tipo] || 'Verificado', r.tipo === 'venta' ? 'g' : 'n'], boton: r.estado === 'anotado' && v ? 'Verificar' : '', sel: !!el && el.numero === r.numero });
  let ficha = null;
  if (el) { const dicho = [];
    if (el.estado !== 'pendiente') { dicho.push(['Qué es', esc(TIPOS[el.dijo || el.tipo] || '')]); if (el.nota) dicho.push(['Nota', esc(el.nota)]); dicho.push(['Lo dijo', `${esc(nombre(el.anoto))}${el.anotado ? `, el ${dm(el.anotado)}` : ''}`]); }
    if (el.estado === 'verificado') { dicho.push(['Veredicto', esc(TIPOS[el.tipo] || '')]); if (el.nota_conta) dicho.push(['Nota de Dirección', esc(el.nota_conta)]); dicho.push(['Verificó', `${esc(nombre(el.verifico))}, el ${dm(el.verificado)}`]); }
    const q = el.estado === 'pendiente' ? preguntaDe(D, el) : null;
    if (q) dicho.push(['En el Buzón', q.respondida ? `Contestó el ${dm(q.respondida)}: "${esc(corta(q.respuesta, 140))}"` : `${esc(nombre(q.creada_por) || 'Dirección')} ${el.vendedor === yo.persona ? 'te' : 'le'} preguntó el ${dm(q.creada)}. Sin respuesta.`]);
    // what the person may do with the order in view: say what it is, give the last word, or (Dirección) take a verification back
    const mio = el.vendedor === yo.persona, A = el.estado === 'pendiente' ? [...(puedeDecir(D, el) ? [['Decir qué es', true]] : []), ...(yo.admin && !mio && GENTE.includes(el.vendedor) && !(q && !q.respondida) ? [[`Preguntarle a ${el.vendedor}`, false]] : [])]
      : el.estado === 'anotado' ? [...(v ? [['Verificar', true]] : []), ...(puedeDecir(D, el) && !v ? [[mio ? 'Cambiar lo que dije' : 'Cambiar lo que dijo', false]] : [])]
      : yo.dueno ? [['Reabrir la verificación', false]] : [];
    const dijo = est.guardado ? (est.guardadoDe === 'verificar' ? 'Verificado.' : v ? 'Guardado. Falta tu verificación.' : 'Guardado. Dirección lo verifica; mientras tanto no cuenta en ninguna cifra.') : '';
    ficha = { antes: `${esc(el.numero)} · ${dm(el.fecha)} · ${esc(nombreDe(el.vendedor))}`, nombre: esc(el.cliente), sub: motivo(el) + '.',
      celdas: [['Antes de impuestos', peso(neto(el.total)), true], ['Cuenta como venta', el.cuenta ? 'Sí' : el.estado === 'verificado' ? 'No' : 'Todavía no', false]], dicho, forma: null, guardado: dijo, error: esc(est.error || ''), acciones: A }; }
  const pest = pestanas(D, false);
  return { titulo: 'Pedidos por confirmar', buzon: buzon(D), quien: quien(yo).etiqueta, panel: '', pestanas: pest, pestana: pestanaConfirmar(D), imprimir: '',
    banda: banda(D, B, !yo.admin).map(([l, x, t, k]) => ({ l, v: x, t, pct: null, pace: null, tono: k })), porque: PORQUE, personas: B.personas, persona: B.persona,
    filtros: F.map(([t, L, k]) => [t, L.length, k]), filtro, vacio: filtro === 'Todos' ? 'Ningún pedido está apartado: todo lo de Zoho cuenta como venta.' : 'Ningún pedido en esta lista.',
    grupos: ver.map(([t, e]) => [t, B.de(e).length, B.de(e).map(fila)]).filter(([, n]) => n), ficha, elegido: el ? el.numero : '',
    // for the question Dirección may send about the order in view
    pregunta: el && el.estado === 'pendiente' ? { persona: el.vendedor, texto: textoPregunta(el) } : null };
}

// ---------------- Por confirmar, phone (kit: fx.confirmar_tel). est: { persona, filtro } ----------------
export function confirmarTel(D, est = {}) {
  const B = libro(D, est), yo = D.yo, tu = !yo.admin, F = [['Todos', B.R, 'n'], ...GRUPOS.map(([t, e, k]) => [t, B.de(e), k])], filtro = F.some(([t]) => t === est.filtro) ? est.filtro : 'Todos', v = verifica(D), hoy = D.hoy;
  const fila = (r) => [`${esc(r.numero)} · ${peso(neto(r.total))}`, frase(r, yo.admin && !B.elegida),
    r.estado === 'pendiente' ? 'Falta decir' : r.estado === 'anotado' ? (v ? 'Verificar' : 'En espera') : CORTO[r.tipo] || 'Verificado', r.estado === 'pendiente' ? 'a' : r.estado === 'anotado' ? (v ? 'acc' : 'n') : r.tipo === 'venta' ? 'g' : 'n',
    r.estado === 'anotado' && v ? `#/ventas/confirmar/${encodeURIComponent(r.numero)}/+verificar` : puedeDecir(D, r) ? `#/ventas/confirmar/${encodeURIComponent(r.numero)}/+confirmar` : ''];
  const ve = (t) => filtro === 'Todos' || filtro === t, q = (D.preguntas || []).find((p) => !p.respondida && (yo.admin || p.para === yo.persona) && /pedido|p[uú]blico en general|SO-/i.test(p.texto || ''));
  return { titulo: 'Por confirmar', buzon: buzon(D), mes: `${may(MES[+hoy.slice(5, 7) - 1])} ${hoy.slice(0, 4)}`, pestanas: pestanas(D, true), antes: false, despues: false, personas: B.personas, persona: B.persona,
    banda: banda(D, B, tu), porque: tu ? 'Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Di qué es cada uno; mientras tanto no cuenta en ninguna cifra.' : 'Zoho guarda como pedido cosas que no son venta. Quien hizo el pedido dice qué es y Dirección lo verifica; mientras tanto no cuenta en ninguna cifra.',
    filtros: F.map(([t, L, k]) => [t, L.length, k]), filtro, vacio: filtro === 'Todos' ? 'Ningún pedido está apartado.' : 'Ningún pedido en esta lista.',
    pendientes: ve('Por decir qué son') && B.P.length ? ['Por decir qué son', B.P.length, B.P.map(fila)] : null,
    grupos: [['Esperan verificación', B.A], ['Verificados', B.de('verificado')]].filter(([t, L]) => ve(t) && L.length).map(([t, L]) => [t, String(L.length), L.slice(0, est.todos ? 99 : 8).map(fila)]),
    aviso: q && tu ? [`<b>${esc(nombre(q.creada_por) || 'Dirección')} te preguntó</b> por ${B.P.length === 1 ? 'este pedido' : 'estos pedidos'}.`, 'Abrir el Buzón', '#/buzon'] : null };
}
