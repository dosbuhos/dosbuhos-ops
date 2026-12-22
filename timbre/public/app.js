// Timbre. One list of expenses (Gastos), what needs a person (Por resolver), who owes whom (Reembolsos) and the month
// (Resumen). Lists show, the sheet edits; one tap changes what changes most. No framework, no build step.
import { $, esc, pesos, dia, plazo, toast, pide, manda, copiables, paresFiscales, correoVendedor, NOMBRE } from './comun.js';
import { VACIO, ORDEN, FACTURA, factura, filtra, agrupa, suma, cuantosFiltros, fechaDe, mesMas, enPeriodo } from './datos.js';
import { cola, inicia, agrega, reintenta, quita } from './fotos.js';

const guardado = (() => { try { return JSON.parse(sessionStorage.getItem('timbre') || '{}'); } catch { return {}; } })();
const S = { d: null, vista: 'gastos', periodo: guardado.periodo || '', f: { ...VACIO, ...guardado.f }, orden: guardado.orden || 'fecha', sub: {}, sel: null, abierto: null, ids: [], tope: 80 };
const recuerda = () => { try { sessionStorage.setItem('timbre', JSON.stringify({ periodo: S.periodo, f: S.f, orden: S.orden })); } catch { /* private window */ } };
const I = {
  gastos: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>', resolver: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/>', camara: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>',
  reembolsos: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>', resumen: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>', busca: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', filtro: '<path d="M4 6h16M7 12h10M10 18h4"/>', orden: '<path d="M8 4v16M8 20l-3.5-3.5M8 20l3.5-3.5M16 20V4M16 4l-3.5 3.5M16 4l3.5 3.5"/>',
  ok: '<path d="M20 6.5L9.5 17 4 11.5"/>', alerta: '<path d="M12 8v5M12 16.5v.1"/><circle cx="12" cy="12" r="9"/>', gira: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4h-4"/>', reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', persona: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-6 7.5-6s6.500 2 7.500 6"/>', pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 16.500h4"/>', baja: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 20h14"/>', tarjeta: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10.500h18"/>',
  comidas: '<path d="M7 3v7a2.500 2.500 0 0 0 2.500 2.500V21M5 3v5M9.500 3v5M17 21V3c-2.500 1-3.500 4-3.500 7v3H17"/>', vuelos: '<path d="M21 15.500v-2l-7.500-4.600V4.400a1.500 1.500 0 0 0-3 0v4.500L3 13.500v2l7.500-2.200v4.200L8.400 19v1.600l3.600-1 3.600 1V19l-2.100-1.500v-4.200z"/>', hospedaje: '<path d="M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11.500" r="1.800"/>', transporte: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16"/><circle cx="7.500" cy="17" r="1.800"/><circle cx="16.500" cy="17" r="1.800"/>', gasolina: '<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M4 20h11M5 11h9M14 9h2.500l2 2.500V17a1.500 1.500 0 0 0 3 0"/>', casetas: '<path d="M8 21L10 3h4l2 18M12 7v2M12 12v2M12 17v2"/>', insumos: '<path d="M4 9h16l-1.500 10h-13zM8 9l3-5M16 9l-3-5"/>', bodega: '<path d="M8 3h8l.5 6a4.500 4.500 0 0 1-9 0zM12 13.500V21M8.500 21h7"/>', mantenimiento: '<path d="M14.500 6.500a4 4 0 0 0 5 5L11 20a2.100 2.100 0 0 1-3-3l8.500-8.500"/>', oficina: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', software: '<rect x="3" y="5" width="18" height="12" rx="1.500"/><path d="M9 20h6"/>', mercadotecnia: '<path d="M4 10v4h3l8 4V6L7 10zM18.500 9.500a4 4 0 0 1 0 5"/>', eventos: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', otros: '<circle cx="6" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="18" cy="12" r="1.200"/>',
};
const ico = (k, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k] || I.otros}</svg>`;
// Short names for the rows; the long ones are for choosing.
const BREVE = { comidas: 'Comidas', transporte: 'Transporte', casetas: 'Casetas', insumos: 'Insumos', bodega: 'Bodega', mantenimiento: 'Mantenimiento', oficina: 'Oficina', software: 'Software' }, C = (k) => BREVE[k] || N()[k];
const N = () => Object.fromEntries(S.d.categorias), ts = () => S.d.tickets, de = (id) => ts().find((t) => t.id === id);
const dinero = (l) => l.map(([k, v]) => pesos(v, k));
const EST = {
  nuevo: ['gris', 'reloj', 'En fila'], leyendo: ['gris gira', 'gira', 'Leyendo'], tramite: ['gris gira', 'gira', 'Pidiendo la factura'], enviada: ['gris', 'reloj', 'Pedida, falta el XML'], facturado: ['verde', 'ok', 'Con factura'], manual: ['rojo', 'alerta', 'Por resolver'],
  pedida: ['ambar', 'reloj', 'Pedida a mano'], sin_factura: ['gris', 'x', 'Sin factura'], duplicado: ['gris', 'x', 'Repetido'], recibo: ['gris', 'ok', 'Recibo de EE. UU.'], espera: ['gris', 'reloj', 'En espera'],
};
const est = (t, largo = false) => { const [c, i, x] = EST[t.estado] || EST.nuevo; return `<span class="est ${c}">${ico(i)}<span>${esc(largo && t.motivo_texto ? t.motivo_texto : x)}</span></span>`; };
const etiquetas = (t) => `${t.personal ? '<span class="tag per">Personal</span>' : ''}${t.parte ? `<span class="tag per">${pesos(t.parte, t.moneda)} personal</span>` : ''}${t.reembolso === 'pendiente' ? `<span class="tag deb">${t.debe ? `${esc(t.a_quien)} lo debe` : `Se le debe a ${esc(t.a_quien)}`}</span>` : ''}`;
const mini = (t) => `<span class="mini">${ico(t.foto === 'pdf' ? 'pdf' : t.categoria || 'otros')}${t.foto === 'img' ? `<img src="api/tickets/${t.id}/mini" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
/** One expense, the same everywhere. The name takes the whole row; the amounts line up on the right. */
function fila(t, o = {}) {
  const lee = t.total == null && ['nuevo', 'leyendo'].includes(t.estado), n = t.comercio || (lee ? 'Ticket nuevo' : 'No se pudo leer'), marcado = S.sel?.has(t.id);
  const v = o.plazo && t.limite ? plazo(t.limite, S.d.hoy) : '', cerca = v && /pasó|hoy|mañana|en [1-5] días/.test(v);
  return `<button class="gasto ${t.personal ? 'es-per' : ''}" data-abre="${t.id}" ${S.sel ? `role="checkbox" aria-checked="${marcado}"` : ''}>${S.sel ? `<span class="marca-c">${marcado ? ico('ok') : ''}</span>` : mini(t)}<span class="g-c"><b>${esc(n)}</b>
    <span class="g-2"><span>${esc(o.fecha ? dia(fechaDe(t)) + ', ' : '')}${esc(o.sinCat ? t.nombre || 'Timbre' : C(t.categoria) || 'Sin categoría')}${o.sinCat || o.sinQuien ? '' : `, ${esc(t.nombre || 'Timbre')}`}</span><strong>${lee ? '…' : pesos(o.monto ? t.monto_r : t.total, t.moneda)}</strong></span>
    <span class="g-3">${o.motivo ? `<span class="est rojo"><span>${esc(t.motivo_texto || 'Hay que pedirla a mano')}</span></span>` : o.sinEstado ? '' : est(t)}${o.sinTag ? '' : etiquetas(t)}</span>${v ? `<span class="g-3 ${cerca ? 'rojo' : 'gris'}">${v}</span>` : ''}</span></button>`;
}
const vacio = (i, t, s, x = '') => `<div class="vacio">${ico(i)}<b>${t}</b><span>${s}</span>${x}</div>`;
const lista = (l, o) => `<div class="lista-g">${l.map((t) => fila(t, o)).join('')}</div>`;

// ---------- the band under the header: the page's number, its period and its tabs ----------
const nomMes = (m) => { const [a, b] = m.split('-').map(Number); return new Date(Date.UTC(a, b - 1, 15)).toLocaleDateString('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(' de ', ' ').replace(/^./, (c) => c.toUpperCase()); };
const nomPer = (p) => (p === 'todo' ? 'Todas las fechas' : p.includes('_') ? p.split('_').map((f) => (f ? dia(f) : '…')).join(' a ') : p.length === 4 ? `Año ${p}` : nomMes(p));
const periodo = () => { const m = /^\d{4}-\d\d$/.test(S.periodo); return `<div class="per">${m ? `<button data-mes="-1" aria-label="Mes anterior">${ico('izq')}</button>` : ''}<button class="per-n" data-periodo>${esc(nomPer(S.periodo))}</button>${m ? `<button data-mes="1" aria-label="Mes siguiente" ${S.periodo >= S.d.hoy.slice(0, 7) ? 'disabled' : ''}>${ico('der')}</button>` : ''}</div>`; };
const pestanas = (l, v, n = {}) => `<div class="pest" role="tablist">${l.map(([k, t]) => `<button role="tab" data-sub="${k}" aria-selected="${v === k}">${t}${n[k] ? ` <em>${n[k]}</em>` : ''}</button>`).join('')}</div>`;
const numero = (l, nota) => `<div class="num"><strong>${l[0] || '$0.00'}</strong>${l.slice(1).map((x) => `<span>+ ${x}</span>`).join('')}</div>${nota ? `<p class="num-n">${nota}</p>` : ''}`;
const pendientes = () => ts().filter((t) => t.estado === 'manual' && !t.personal).sort((a, b) => ((a.limite || '9') < (b.limite || '9') ? -1 : 1));
const enCamino = () => ts().filter((t) => !t.personal && ['nuevo', 'leyendo', 'tramite', 'enviada', 'pedida', 'espera'].includes(t.estado));

const P = {
  gastos() {
    const v = filtra(ts(), S.f, S.periodo, N()), n = cuantosFiltros(S.f), neg = v.filter((t) => !t.personal && t.estado !== 'duplicado'), ll = neg.filter((t) => factura(t) !== 'na'), con = ll.filter((t) => t.estado === 'facturado').length;
    const cinta = periodo() + numero(dinero(S.f.tipo === 'personal' ? suma(v, (t) => (t.personal ? t.total : t.parte)) : suma(v)), ll.length ? `${con} de ${ll.length} con factura` : v.length ? '' : 'Sin gastos') + pestanas([['', 'Todos'], ['fisico', 'Tickets'], ['linea', 'En línea'], ['eeuu', 'EE. UU.']], S.f.canal);
    const g = agrupa(v, S.orden, N()), k = S.orden.replace('-', ''); S.ids = g.flatMap((x) => x.ts.map((t) => t.id)); let q = S.tope;
    const chips = [...S.f.quien.map((x) => ['quien', x, x]), ...S.f.cat.map((x) => ['cat', x, C(x)]), ...S.f.fac.map((x) => ['fac', x, FACTURA[x]]), ...(S.f.tipo ? [['tipo', '', S.f.tipo === 'personal' ? 'Personal' : 'Negocio']] : []), ...(S.f.pago ? [['pago', '', S.f.pago === 'persona' ? 'Lo pagó una persona' : 'Lo pagó la empresa']] : []), ...(S.f.min || S.f.max ? [['monto', '', `${S.f.min ? 'desde $' + S.f.min : ''} ${S.f.max ? 'hasta $' + S.f.max : ''}`.trim()]] : [])];
    const cuerpo = !ts().length && !cola.length ? vacio('camara', 'Toma tu primer ticket', 'Estíralo y que salga completo, con el QR. Timbre lo lee, pide la factura y lo guarda aquí.') : `<div class="util"><label class="busca">${ico('busca')}<input id="q" type="search" value="${esc(S.f.q)}" placeholder="Buscar" aria-label="Buscar por comercio, monto, folio o nota" enterkeyhint="search"></label><button class="ub" data-filtros aria-label="Filtros${n ? `, ${n} puestos` : ''}">${ico('filtro')}${n ? `<em>${n}</em>` : ''}</button><button class="ub ${S.orden !== 'fecha' ? 'puesto' : ''}" data-orden aria-label="Ordenar">${ico('orden')}</button></div>
      ${chips.length ? `<div class="fichas">${chips.map(([a, b, c]) => `<button data-quita="${a}" data-v="${esc(b)}">${esc(c)}${ico('x')}</button>`).join('')}</div>` : ''}${subiendo()}
      ${v.length ? `<div class="cab-l"><span>${v.length === 1 ? '1 gasto' : `${v.length} gastos`}${S.orden !== 'fecha' ? `, por ${ORDEN[S.orden].split(',')[0].toLowerCase()}` : ''}</span><button class="lnk" data-sel>${S.sel ? 'Cancelar' : 'Seleccionar'}</button></div>` : ''}
      ${g.map((x) => { if (q <= 0) return ''; const l = x.ts.slice(0, q); q -= l.length; const s = dinero(suma(x.ts)); return `${x.titulo ? `<div class="grupo-t ${k === 'fecha' ? 'dia-t' : ''}"><h2>${esc(k === 'fecha' ? diaLargo(x.clave) : x.titulo)}</h2>${k === 'fecha' && x.ts.length < 2 ? '' : `<span>${s.join(' + ')}</span>`}</div>` : ''}${lista(l, { fecha: k !== 'fecha', sinCat: k === 'cat', sinQuien: k === 'quien' })}`; }).join('')}
      ${S.ids.length > S.tope ? `<button class="btn ancho" data-mas-g>Ver más</button>` : ''}${v.length ? '' : !cola.length ? vacio('busca', 'Nada con esos filtros', S.periodo === 'todo' ? 'Prueba con otra búsqueda.' : `Solo se está viendo ${esc(nomPer(S.periodo).toLowerCase())}.`, `${S.periodo === 'todo' ? '' : '<button class="btn" data-todo>Buscar en todas las fechas</button>'}${n || S.f.q || S.f.canal ? '<button class="btn" data-limpia>Quitar filtros</button>' : ''}`) : ''}`;
    return [cinta, cuerpo];
  },
  resolver() {
    const u = pendientes(), c = enCamino(), v = S.sub.resolver ||= u.length || !c.length ? 'u' : 'c', l = v === 'u' ? u : c; S.ids = l.map((t) => t.id);
    return [numero([l.length === 1 ? '1 compra' : `${l.length} compras`], l.length ? `${dinero(suma(l)).join(' + ')} sin factura` : '') + pestanas([['u', 'Necesitan a alguien'], ['c', 'En camino']], v, { u: u.length, c: c.length }),
      l.length ? lista(l, { fecha: true, plazo: true, motivo: v === 'u', sinTag: true }) : v === 'u' ? vacio('ok', 'Nada por resolver', 'Lo que Timbre no pueda facturar solo aparece aquí, con lo que hace falta.') : vacio('reloj', 'Nada en camino', 'Aquí se ve lo que ya se pidió y todavía no llega.')];
  },
  reembolsos() {
    const r = ts().filter((t) => t.reembolso && t.estado !== 'duplicado'), pend = r.filter((t) => t.reembolso === 'pendiente'), a = pend.filter((t) => !t.debe), b = pend.filter((t) => t.debe), z = r.filter((t) => t.reembolso === 'pagado').sort((x, y) => (x.pagado_en < y.pagado_en ? 1 : -1)), v = S.sub.reembolsos ||= a.length || !b.length ? 'a' : 'b', l = { a, b, z }[v]; S.ids = l.map((t) => t.id);
    const mr = (x) => dinero(suma(x, (t) => t.monto_r)), g = {}; for (const t of l) (g[t.a_quien || 'Sin nombre'] ||= []).push(t);
    return [numero(mr(l), v === 'a' ? 'que la empresa debe' : v === 'b' ? 'que le deben a la empresa' : 'ya liquidados') + pestanas([['a', 'Por pagar'], ['b', 'Por devolver'], ['z', 'Listos']], v, { a: a.length, b: b.length }),
      !l.length ? vacio('reembolsos', { a: 'No se le debe a nadie', b: 'Nadie le debe a la empresa', z: 'Aún no hay pagos' }[v], { a: 'Los recibos de Estados Unidos y lo que alguien pague de su dinero aparece aquí.', b: 'Un gasto personal pagado con dinero de la empresa aparece aquí hasta que se devuelva.', z: 'Los pagos registrados quedan aquí con su fecha y referencia.' }[v])
        : v === 'z' ? lista(z, { fecha: true, monto: true, sinEstado: true, sinTag: true }).replace(/<span class="g-3"><\/span>/g, '') : Object.entries(g).map(([q, x]) => `<div class="grupo-t persona-t"><h2>${esc(q)}</h2><span>${mr(x).join(' + ')}</span></div>${lista(x, { fecha: true, monto: true, sinTag: true, sinEstado: true, sinQuien: true })}<button class="btn ancho" data-pagar="${esc(q)}">Registrar ${v === 'a' ? 'el pago' : 'la devolución'}</button>`).join('')];
  },
  resumen() {
    const v = ts().filter((t) => enPeriodo(fechaDe(t), S.periodo) && !t.personal && t.estado !== 'duplicado'), mx = (l) => (suma(l).find(([k]) => k === 'MXN') || [0, 0])[1], tot = mx(v), m = /^\d{4}-\d\d$/.test(S.periodo), ant = m ? mx(ts().filter((t) => fechaDe(t).startsWith(mesMas(S.periodo, -1)) && !t.personal && t.estado !== 'duplicado')) : 0;
    const dif = ant ? Math.round((tot - ant) / ant * 100) : 0, cinta = periodo() + numero(dinero(suma(v)), m && ant ? `${Math.abs(dif)}% ${dif > 0 ? 'más' : 'menos'} que en ${nomMes(mesMas(S.periodo, -1)).split(' ')[0].toLowerCase()} (${pesos(ant)})` : `${v.length} ${v.length === 1 ? 'gasto' : 'gastos'}`);
    if (!v.length) return [cinta, vacio('resumen', 'Sin gastos en estas fechas', 'Cambia de mes con las flechas.') + extras()];
    const ll = v.filter((t) => factura(t) !== 'na'), con = ll.filter((t) => t.estado === 'facturado'), pct = ll.length ? Math.round(con.length / ll.length * 100) : 100, falta = dinero(suma(ll.filter((t) => t.estado !== 'facturado')));
    const barras = (k, nom) => { const g = {}; for (const t of v) (g[k(t)] ||= []).push(t); const l = Object.entries(g).map(([a, x]) => [a, x, mx(x), dinero(suma(x))]).sort((a, b) => b[2] - a[2]), max = Math.max(1, ...l.map((x) => x[2])); return l.map(([a, x, n, d]) => `<button class="cat" data-ver="${nom}" data-v="${esc(a)}"><span>${esc(nom === 'cat' ? C(a) : a)}<em>${d.join(' + ') || '$0.00'}</em></span><i style="width:${Math.max(1, n / max * 100)}%"></i><small>${x.length === 1 ? '1 gasto' : `${x.length} gastos`}</small></button>`).join(''); };
    return [cinta, `${ll.length ? `<div class="grupo-t"><h2>Facturas</h2><span>${pct}%</span></div><button class="cat" data-ver="fac" data-v="falta"><i class="riel"><i style="width:${pct}%"></i></i><small>${con.length} de ${ll.length} ya tienen factura${falta.length ? `. Faltan ${falta.join(' + ')}` : ''}</small></button>` : ''}
      <div class="grupo-t"><h2>Por categoría</h2></div>${barras((t) => t.categoria || 'otros', 'cat')}<div class="grupo-t"><h2>Por persona</h2></div>${barras((t) => t.nombre || 'Timbre', 'quien')}${extras()}`];
  },
};
const extras = () => { const mes = /^\d{4}(-\d\d)?$/.test(S.periodo) ? S.periodo : ''; return `<div class="grupo-t"><h2>Para contabilidad</h2></div><div class="acciones">${mes ? `<a class="btn ancho" href="api/paquete.zip?mes=${mes}" download>${ico('baja')}Todas las facturas y fotos (ZIP)</a><a class="btn ancho" href="api/gastos.csv?mes=${mes}" download>${ico('baja')}Lista para Excel</a>` : '<p class="note">Elige un mes o un año para descargar.</p>'}${S.d.yo.admin ? `<button class="btn ancho" data-tarjetas>${ico('tarjeta')}Revisar una tarjeta</button>` : ''}</div>`; };
const diaLargo = (f) => { const d = Math.round((Date.parse(S.d.hoy) - Date.parse(f)) / 864e5); if (d === 0) return 'Hoy'; if (d === 1) return 'Ayer'; const x = new Date(f + 'T12:00:00Z').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', ...(f.slice(0, 4) !== S.d.hoy.slice(0, 4) ? { year: 'numeric' } : {}) }); return x.charAt(0).toUpperCase() + x.slice(1); };
const subiendo = () => (cola.length ? `<div class="lista-g">${cola.map((x) => `<div class="gasto sube"><span class="mini">${x.url ? `<img src="${x.url}" alt="">` : ico('pdf')}</span><span class="g-c"><b>${x.error ? 'No se subió' : 'Subiendo'}</b><span class="g-3 ${x.error ? 'rojo' : 'gris'}">${esc(x.error || x.paso)}</span>${x.error ? `<span class="dos"><button class="btn sm" data-otra="${x.id}">Reintentar</button><button class="btn sm" data-tira="${x.id}">Quitar</button></span>` : ''}</span></div>`).join('')}</div>` : '');

function tabs() {
  const n = { resolver: pendientes().length, reembolsos: ts().filter((t) => t.reembolso === 'pendiente').length }, a = (k, t, rojo) => `<a href="#${k}" ${S.vista === k ? 'aria-current="page"' : ''}><span class="tab-i">${ico(k)}${n[k] ? `<em class="${rojo ? 'rojo' : ''}">${n[k]}</em>` : ''}</span>${t}</a>`;
  $('#tabs').innerHTML = a('gastos', 'Gastos') + a('resolver', 'Por resolver', 1) + `<button class="disparo" data-camara aria-label="Tomar foto de un ticket"><span>${ico('camara')}</span><b>Ticket</b></button>` + a('reembolsos', 'Reembolsos') + a('resumen', 'Resumen');
  if (navigator.setAppBadge) (n.resolver ? navigator.setAppBadge(n.resolver) : navigator.clearAppBadge()).catch(() => {});
}
function pinta() {
  if (!S.d) return; const foco = document.activeElement?.id === 'q' ? $('#q').selectionStart : -1; tabs(); $('#cuenta .avatar').textContent = (S.d.yo.nombre || '?')[0];
  const [c, m] = P[S.vista](); $('#cinta').innerHTML = `<div>${c}</div>`;
  $('#main').innerHTML = (S.d.listo ? '' : `<div class="bloque-rojo"><b>Faltan los datos fiscales</b><span>Sin ellos no se puede pedir ninguna factura.</span>${S.d.yo.admin ? '<button class="btn sep" data-ajustes>Ponerlos</button>' : ''}</div>`) + (S.vista !== 'gastos' ? subiendo() : '') + m;
  if (foco >= 0) { $('#q')?.focus(); $('#q')?.setSelectionRange(foco, foco); } lote(); recuerda();
}
function lote() {
  const l = $('#lote'), n = S.sel?.size || 0; l.hidden = !S.sel; document.body.classList.toggle('eligiendo', !!S.sel); if (!S.sel) return;
  const x = [...S.sel].map(de).filter(Boolean); l.innerHTML = `<div><div class="lote-t"><b>${n ? (n === 1 ? '1 elegido' : `${n} elegidos`) : 'Toca los gastos'}</b><span>${dinero(suma(x, (t) => t.total)).join(' + ')}</span><button class="lnk" data-sel-todos>${n === S.ids.length ? 'Ninguno' : 'Todos'}</button></div><div class="lote-b"><button class="btn" data-lote="categoria" ${n ? '' : 'disabled'}>Categoría</button><button class="btn" data-lote="tipo" ${n ? '' : 'disabled'}>Tipo de gasto</button><button class="btn" data-lote="bajar" ${n ? '' : 'disabled'}>Descargar</button><button class="btn peligro" data-lote="borrar" ${n ? '' : 'disabled'}>Borrar</button></div></div>`;
}
async function carga() {
  try { S.d = await pide('api/estado'); if (!S.periodo) { const h = S.d.hoy.slice(0, 7), u = ts().map((t) => fechaDe(t).slice(0, 7)).sort().pop(); S.periodo = ts().some((t) => fechaDe(t).startsWith(h)) || !u ? h : u; } pinta(); return true; }
  catch (e) { if (S.d) toast(e.message, 'mal'); else $('#main').innerHTML = vacio('alerta', 'No cargó', esc(e.message), '<button class="btn" data-recarga>Intentar otra vez</button>'); return false; }
}
setInterval(() => { if (!document.hidden && S.d && ts().some((t) => ['nuevo', 'leyendo', 'tramite'].includes(t.estado)) && !$('#dlg').open && !S.sel) carga(); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.d && !$('#dlg').open && !S.sel) carga(); });

// ---------- sheets ----------
function hoja(titulo, html, o = {}) { const d = $('#dlg'); d.dataset.vista = o.vista || ''; d.innerHTML = `<div class="hoja-cab">${o.nav || ''}<h2 id="dlg-t" tabindex="-1" autofocus>${titulo}</h2><button class="ico" data-cerrar aria-label="Cerrar">${ico('x')}</button></div><div class="cuerpo">${html}</div>${o.pie ? `<div class="pie">${o.pie}</div>` : ''}`; if (!d.open) d.showModal(); if (!o.quieta) d.scrollTop = 0; }
const cierra = () => { if ($('#dlg').open) $('#dlg').close(); S.abierto = null; };
const opciones = (l, v) => l.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
const seg = (nom, l, v) => `<div class="seg" role="radiogroup" aria-label="${nom}">${l.map(([k, t]) => `<button type="button" role="radio" data-${nom}="${k}" aria-checked="${k === v}">${t}</button>`).join('')}</div>`;
const gente = () => [...new Set([S.d.yo.nombre, ...ts().flatMap((t) => [t.nombre, t.a_quien])].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

async function abre(id, quieta = false) { let t; try { t = await pide(`api/tickets/${id}`); } catch (e) { return toast(e.message, 'mal'); } S.abierto = t; ficha(quieta); }
function ficha(quieta) {
  const t = S.abierto, id = t.id, m = t.estado === 'manual' && !t.personal, us = t.canal === 'eeuu', i = S.ids.indexOf(id), ped = ['manual', 'pedida', 'espera'].includes(t.estado) && !us && !t.personal, cerrado = t.reembolso === 'pagado', tipo = S.parte === id ? 'parte' : t.personal ? 'personal' : t.parte ? 'parte' : 'negocio';
  const archivo = `<label class="foto-campo">${ico('pdf')}<span>Subir el XML o el PDF<i>El que mandó el comercio</i></span><input type="file" data-archivo accept=".xml,.pdf,application/pdf,text/xml,application/xml" multiple></label>`;
  const q = gente(), quien = `<label>${t.debe || t.pago !== 'persona' ? 'Quién lo debe' : 'A quién se le paga'}<select data-aquien>${opciones([...q.map((x) => [x, x]), ['+', 'Otra persona…']], t.a_quien || t.nombre)}</select></label>`;
  hoja(esc(t.comercio || 'Ticket'), `<div class="monto-g"><strong>${pesos(t.total, t.moneda)}</strong><p>${t.fecha ? diaLargo(t.fecha) : 'Sin fecha'}</p><p>${esc(t.folio)}, lo subió ${esc(t.nombre || 'Timbre')}${us && t.propina ? `, con ${pesos(t.propina, t.moneda)} de propina` : ''}</p></div>
    ${m ? `<div class="bloque-rojo"><b>${esc(t.motivo_texto)}</b>${t.limite && !us ? `<span>${plazo(t.limite, S.d.hoy)}</span>` : ''}</div>` : `<div class="estado-g">${est(t, true)}</div>`}
    ${t.xml ? `<div class="dos"><a class="btn" href="api/tickets/${id}/pdf" target="_blank" rel="noopener" ${t.pdf ? '' : 'hidden'}>${ico('pdf')}Factura</a><a class="btn" href="api/tickets/${id}/xml" download>${ico('baja')}XML</a></div>` : ''}
    ${ped ? `${t.url ? `<a class="btn pri grande" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Abrir el portal</a>` : ''}${t.correo_vendedor ? `<a class="btn ${t.url ? '' : 'pri'} grande" href="${esc(correoVendedor(t, t.fiscal))}" target="_blank" rel="noopener" data-correo>Pedirla por correo</a>` : ''}
      <details ${t.url ? 'open' : ''}><summary>Datos para copiar</summary><div>${copiables([...Object.entries(t.datos), ['Fecha', t.fecha], ['Total', t.total != null ? t.total.toFixed(2) : ''], ...paresFiscales(t.fiscal)])}</div></details>${archivo}${t.estado === 'pedida' ? '' : '<button class="btn ancho" data-marca="pedida">Ya la pedí</button>'}` : ''}
    ${t.estado === 'enviada' ? archivo : ''}${t.estado === 'duplicado' ? '<button class="btn ancho" data-marca="distinto">No es repetido</button>' : ''}
    <div class="campos"><label>Categoría<select data-cat>${opciones(S.d.categorias, t.categoria || 'otros')}</select></label>
    ${cerrado ? `<div class="liquidado">${est({ estado: 'facturado' }).replace('Con factura', t.debe ? 'Devuelto' : 'Reembolsado')}<p>${pesos(t.monto_r, t.moneda)}, ${esc(t.a_quien)}, ${dia(t.pagado_en)}, ${esc([t.pagado_como, t.pagado_ref].filter(Boolean).join(' '))}</p><button class="btn ancho" data-despagar>Regresar a pendiente</button></div>`
    : `<div class="campo-g"><span>Tipo de gasto</span>${t.puede ? seg('tipo', [['negocio', 'Negocio'], ['personal', 'Personal'], ['parte', 'Una parte']], tipo) : `<p>${t.personal ? 'Personal' : 'Negocio'}</p>`}${tipo === 'parte' ? `<form id="f-parte" class="pila"><label>Cuánto fue personal<input name="parte" inputmode="decimal" value="${t.parte || ''}" required></label><button class="btn ancho">Guardar esa parte</button></form>` : ''}</div>
      <div class="campo-g"><span>Se pagó con dinero de</span>${seg('pago', [['empresa', 'La empresa'], ['persona', 'Una persona']], t.pago || (t.personal || t.parte ? '' : 'empresa'))}${t.reembolso ? quien + `<p class="note">${t.debe ? `${esc(t.a_quien)} le debe ${pesos(t.monto_r, t.moneda)} a la empresa.` : `La empresa le debe ${pesos(t.monto_r, t.moneda)} a ${esc(t.a_quien)}.`}</p>` : (t.personal || t.parte) && !t.pago ? '<p class="note">Si fue con dinero de la empresa, queda en Por devolver.</p>' : ''}</div>`}
    <label>Nota<textarea data-nota maxlength="500" rows="2" placeholder="Para qué fue">${esc(t.nota)}</textarea></label></div>
    ${t.foto === 'img' ? `<button class="foto-b" data-visor="foto"><img src="api/tickets/${id}/foto" alt="Foto del ticket, toca para ampliar" loading="lazy"></button>` : t.foto === 'pdf' ? `<a class="btn ancho" href="api/tickets/${id}/foto" target="_blank" rel="noopener">${ico('pdf')}Ver el recibo</a>` : ''}
    <details ${m && t.motivo === 'datos' ? 'open' : ''}><summary>Corregir los datos</summary><div><form id="f-ticket" class="pila"><label>Comercio<input name="comercio" value="${esc(t.comercio)}" maxlength="120"></label><label>Fecha de compra<input name="fecha" type="date" value="${esc(t.fecha)}"></label><label>Total<input name="total" inputmode="decimal" value="${t.total ?? ''}"></label>
      ${us ? '' : `<label>Página para facturar<input name="url" inputmode="url" value="${esc(t.url)}" placeholder="factura.comercio.com.mx"></label><label>Correo del comercio<input name="correo_vendedor" type="email" value="${esc(t.correo_vendedor)}"></label>${Object.entries(t.datos).map(([k, v]) => `<label>${esc(k)}<input data-dato="${esc(k)}" value="${esc(v)}"></label>`).join('')}`}<button class="btn pri ancho">Guardar</button></form></div></details>
    <details><summary>Historial</summary><div><ul class="hist">${t.historial.map((h) => `<li>${esc(h.texto)}<small>${esc(h.quien)}, ${new Date(h.en).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small></li>`).join('')}</ul>${t.pantalla ? `<button class="btn ancho" data-visor="pantalla">Lo último que vio Timbre en el portal</button>` : ''}</div></details>
    <details><summary>Más opciones</summary><div>${!us && !t.personal && !['facturado', 'leyendo', 'tramite', 'nuevo', 'duplicado'].includes(t.estado) && t.motivo !== 'captcha' ? '<button class="btn ancho" data-reintentar>Que Timbre lo intente otra vez</button>' : ''}${m || t.estado === 'pedida' ? '<button class="btn ancho" data-marca="espera">Dejar en espera</button><button class="btn ancho" data-marca="sin_factura">Se queda sin factura</button>' : ''}${['pedida', 'sin_factura', 'espera'].includes(t.estado) && !t.personal ? '<button class="btn ancho" data-marca="manual">Regresar a Por resolver</button>' : ''}${t.puede ? '<button class="btn ancho peligro" data-borrar>Borrar</button>' : '<p class="note">Solo quien lo subió o un administrador puede borrarlo.</p>'}</div></details>`,
  { quieta, vista: 'ficha', nav: i >= 0 && S.ids.length > 1 ? `<button class="ico" data-va="-1" aria-label="Anterior" ${i ? '' : 'disabled'}>${ico('izq')}</button><button class="ico" data-va="1" aria-label="Siguiente" ${i < S.ids.length - 1 ? '' : 'disabled'}>${ico('der')}</button>` : '' });
}
/** Saves one thing at once and shows it; the list behind follows. */
async function pon(c, msg = 'Guardado', deshace = null) { const id = S.abierto.id; await manda(`api/tickets/${id}`, c, 'PUT'); await abre(id, true); toast(msg, 'ok', deshace && ['Deshacer', () => seguro(null, async () => { await manda(`api/tickets/${id}`, deshace, 'PUT'); await carga(); if (S.abierto?.id === id) await abre(id, true); })]); carga(); }

function filtros() {
  const f = S.f, ch = (k, l) => `<div class="ops">${l.map(([v, t]) => `<button type="button" data-op="${k}" data-v="${esc(v)}" aria-pressed="${Array.isArray(f[k]) ? f[k].includes(v) : f[k] === v}">${esc(t)}</button>`).join('')}</div>`, usados = new Set(ts().map((t) => t.categoria || 'otros')), n = filtra(ts(), f, S.periodo, N()).length;
  hoja('Filtros', `<div class="campo-g"><span>Fechas</span><button class="btn ancho cap" data-periodo>${esc(nomPer(S.periodo))}</button></div><div class="campo-g"><span>Quién lo subió</span>${ch('quien', [...new Set(ts().map((t) => t.nombre || 'Timbre'))].sort().map((x) => [x, x]))}</div><div class="campo-g"><span>Factura</span>${ch('fac', Object.entries(FACTURA))}</div><div class="campo-g"><span>Tipo de gasto</span>${ch('tipo', [['negocio', 'Negocio'], ['personal', 'Personal']])}</div><div class="campo-g"><span>Se pagó con dinero de</span>${ch('pago', [['empresa', 'La empresa'], ['persona', 'Una persona']])}</div>
    <div class="campo-g"><span>Categoría</span>${ch('cat', S.d.categorias.filter(([k]) => usados.has(k)).map(([k]) => [k, C(k)]))}</div><label>Desde este monto<input data-monto="min" inputmode="decimal" value="${esc(f.min)}"></label><label>Hasta este monto<input data-monto="max" inputmode="decimal" value="${esc(f.max)}"></label>`, { quieta: $('#dlg').dataset.vista === 'filtros' && $('#dlg').open, vista: 'filtros', pie: `<button class="btn" data-limpia>Limpiar</button><button class="btn pri" data-cerrar>${n === 1 ? 'Ver 1 gasto' : `Ver ${n} gastos`}</button>` });
}
const elige = (titulo, l, v, dato) => hoja(titulo, `<div class="menu">${l.map(([k, t]) => `<button data-${dato}="${esc(k)}" aria-pressed="${k === v}">${esc(t)}${k === v ? ico('ok') : ''}</button>`).join('')}</div>`);
function periodos() {
  const h = S.d.hoy.slice(0, 7), a = h.slice(0, 4); hoja('Fechas', `<div class="menu">${[[h, 'Este mes'], [mesMas(h, -1), 'El mes pasado'], [a, 'Este año'], [String(a - 1), 'El año pasado'], ['todo', 'Todas las fechas']].map(([k, t]) => `<button data-per="${k}" aria-pressed="${k === S.periodo}">${t}${k === S.periodo ? ico('ok') : ''}</button>`).join('')}</div><form id="f-per" class="pila"><label>Desde<input type="date" name="a" value="${S.periodo.includes('_') ? S.periodo.split('_')[0] : ''}"></label><label>Hasta<input type="date" name="b" value="${S.periodo.includes('_') ? S.periodo.split('_')[1] : ''}"></label><button class="btn pri ancho">Ver esas fechas</button></form>`);
}
const otras = () => hoja('Agregar', `<div class="menu"><button data-galeria>${ico('gastos')}<span>Fotos o PDF<small>Varios a la vez, cada uno es un gasto</small></span></button><button data-linea>${ico('vuelos')}<span>Compra en línea o vuelo<small>Escribe los datos y Timbre pide la factura</small></span></button></div>`);
function nuevaCompra() {
  hoja('Compra en línea', `<form id="f-linea" class="pila"><label>Qué compraste<select name="tipo"><option value="vuelo">Un vuelo</option><option value="">Otra cosa</option></select></label><label>Comercio o aerolínea<input name="comercio" required maxlength="120" list="aer"></label><datalist id="aer"><option>Volaris</option><option>Viva Aerobus</option><option>Aeroméxico</option><option>Amazon México</option><option>Mercado Libre</option></datalist>
    <label>Fecha de compra<input name="fecha" type="date" required max="${S.d.hoy}" value="${S.d.hoy}"></label><label>Total<input name="total" inputmode="decimal"></label><label>Moneda<select name="moneda"><option>MXN</option><option>USD</option></select></label><label><span id="l-cod">Clave de reservación</span><input name="codigo" autocapitalize="characters" autocomplete="off"></label>
    <div class="pila" id="pas"><label>Nombre del pasajero<input name="pas_nombre"></label><label>Apellidos del pasajero<input name="pas_apellidos"></label></div><div class="pila" id="otra" hidden><label>Categoría<select name="categoria">${opciones(S.d.categorias, 'otros')}</select></label><label>Página para facturar<input name="url" inputmode="url" placeholder="Si la conoces"></label></div><button class="btn pri grande">Pedir la factura</button></form>`);
}
function ajustes() {
  const a = S.d.ajustes, yo = `<p class="note">${esc(S.d.yo.email)}</p>`; if (!a) return hoja(esc(S.d.yo.nombre), `${yo}<p>Los datos fiscales y el correo de pendientes los cambia un administrador.</p><a class="btn ancho" href="/">Ir a las otras apps</a>`);
  const c = (k, t, x = '') => `<label>${t}<input name="${k}" value="${esc(a[k] || '')}" ${x}></label>`;
  hoja('Ajustes', `${yo}<a class="btn ancho" href="/">Ir a las otras apps</a><form id="f-aj" class="pila"><h3 class="h2s">Correo de pendientes</h3><p class="note">Lo que hay que pedir a mano y los reembolsos por pagar. Trae una liga donde se marca cada uno, sin entrar a la app.</p>${c('brenda_nombre', 'Para quién')}${c('brenda_correo', 'Correos @dosbuhos.com', 'placeholder="nombre@dosbuhos.com" autocapitalize="none"')}
    <label>Cada cuánto<select name="resumen_dias">${opciones([['1', 'Todos los días'], ['2', 'Cada 2 días'], ['3', 'Cada 3 días'], ['7', 'Cada semana']], a.resumen_dias)}</select></label>${a.resumen_ultimo ? `<p class="note">El último salió el ${new Date(a.resumen_ultimo).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}.</p>` : ''}
    <h3 class="h2s">Datos fiscales</h3><p class="note">Como aparecen en la constancia, sin “S. de R.L. de C.V.”.</p>${Object.entries(NOMBRE).map(([k, t]) => c('f_' + k, t)).join('')}${c('f_regimen_clave', 'Clave del régimen')}${c('f_uso_cfdi_clave', 'Clave del uso de CFDI')}<button class="btn pri grande">Guardar</button></form><button class="btn ancho" data-resumen>Mandar el correo ahora</button>`);
}
function pagar(q) {
  const b = S.sub.reembolsos === 'b', l = ts().filter((t) => t.reembolso === 'pendiente' && t.debe === b && t.total != null && (t.a_quien || 'Sin nombre') === q && t.estado !== 'duplicado');
  hoja(b ? `Devolución de ${esc(q)}` : `Pago a ${esc(q)}`, `<form id="f-paga" class="pila"><div class="monto-g" id="p-suma"></div><div>${l.map((t) => `<label class="check"><input type="checkbox" name="sel" value="${t.id}" checked><span><b>${esc(t.comercio || t.folio)}</b><span class="note">${pesos(t.monto_r, t.moneda)}, ${dia(t.fecha)}</span></span></label>`).join('')}</div><label>Cómo se pagó<select name="como"><option value="transferencia">Transferencia</option><option value="cheque">Cheque</option><option value="efectivo">Efectivo</option></select></label><label>Fecha del pago<input type="date" name="en" value="${S.d.hoy}" required></label><label>Referencia o número de cheque<input name="ref" maxlength="80"></label><button class="btn pri grande">Marcar como pagado</button></form>`);
  const f = $('#f-paga'), s = () => { const x = [...f.querySelectorAll('[name=sel]:checked')].map((i) => l.find((t) => t.id === +i.value)), d = dinero(suma(x, (t) => t.monto_r)); $('#p-suma').innerHTML = (d.length ? d : ['$0.00']).map((v) => `<strong>${v}</strong>`).join(''); f.querySelector('.pri').disabled = !x.length; }; f.addEventListener('change', s); s();
}

// ---------- the card audit ----------
const rango = (e) => (e.desde ? `${dia(e.desde)} al ${dia(e.hasta)}` : '');
async function tarjetas() {
  let r; try { r = await pide('api/tarjetas'); } catch (e) { return toast(e.message, 'mal'); } S.abierto = null;
  hoja('Tarjetas', `<p class="note">Sube el estado de cuenta y Timbre dice qué compras no tienen factura. El archivo se borra al terminar de leerlo; quedan las compras.</p><label class="foto-campo">${ico('tarjeta')}<span>Subir un estado de cuenta<i>PDF o CSV, un mes a la vez</i></span><input type="file" data-estado accept=".pdf,.csv,application/pdf,text/csv"></label>
    <div class="menu">${r.estados.map((e) => `<button data-estado-id="${e.id}" ${e.estado === 'leyendo' ? 'disabled' : ''}><span>${esc(e.nombre || 'Estado de cuenta')}${e.tarjeta ? ` ···${esc(e.tarjeta)}` : ''}${rango(e) ? `<small>${rango(e)}</small>` : ''}${e.estado === 'leyendo' ? `<span class="est gris gira">${ico('gira')}<span>Leyendo, tarda unos minutos</span></span>` : e.estado === 'error' ? `<span class="est rojo">${ico('alerta')}<span>${esc(e.error)}</span></span>` : e.faltan ? `<span class="est rojo">${ico('alerta')}<span>${e.faltan === 1 ? 'A 1 compra le falta factura' : `A ${e.faltan} compras les falta factura`}</span></span>` : `<span class="est verde">${ico('ok')}<span>Nada por pedir</span></span>`}</span></button>`).join('')}</div>`, { vista: 'tarjetas' });
  clearTimeout(tarjetas.t); if (r.estados.some((e) => e.estado === 'leyendo')) tarjetas.t = setTimeout(() => { if ($('#dlg').open && $('#dlg').dataset.vista === 'tarjetas') tarjetas(); }, 6000);
}
async function tarjeta(id) {
  let e; try { e = await pide(`api/tarjetas/${id}`); } catch (x) { return toast(x.message, 'mal'); } S.tarjeta = id; const g = (k) => e.cargos.filter((c) => c.estado === k), F = g('falta'), uno = (c, x = '') => `<div class="cargo"><b>${esc(c.comercio)}</b><span class="note">${pesos(c.monto, c.moneda)}, ${dia(c.fecha)}</span>${x}</div>`;
  const sec = (t, l, f) => (l.length ? `<details><summary>${t} (${l.length})</summary><div>${l.map(f).join('')}</div></details>` : '');
  hoja(`${esc(e.nombre || 'Tarjeta')}${e.tarjeta ? ` ···${esc(e.tarjeta)}` : ''}`, `<p class="note">${rango(e)}, ${e.cargos.length} compras</p>${e.error ? `<div class="bloque-rojo"><b>${esc(e.error)}</b></div>` : ''}
    ${F.length ? `<form id="f-cargos" class="pila"><div class="monto-g">${dinero(suma(F.map((c) => ({ ...c, total: c.monto })), (c) => c.total)).map((s) => `<strong>${s}</strong>`).join('')}<p>sin factura</p></div><div>${F.map((c) => `<label class="check"><input type="checkbox" name="sel" value="${c.id}" checked><span><b>${esc(c.comercio)}</b><span class="note">${pesos(c.monto, c.moneda)}, ${dia(c.fecha)}</span></span></label>`).join('')}</div><button class="btn pri grande">Pasar a Por resolver</button><button type="button" class="btn ancho" data-no-lleva>Las marcadas no llevan factura</button></form>` : `<span class="est verde">${ico('ok')}<span>Todas las compras tienen factura o ya están pedidas</span></span>`}
    ${sec('Ya están en Timbre, falta la factura', g('pedida'), (c) => uno(c, `<button class="btn ancho" data-abre="${c.ticket_id}">Abrir ${esc(c.factura)}</button>`))}${sec('Con factura', g('ok'), (c) => uno(c, `<span class="note">${esc(c.factura)}</span>`))}${sec('No llevan factura', g('no_lleva'), (c) => uno(c, c.ticket_id ? '' : `<button class="btn ancho" data-lleva="${c.id}">Sí lleva</button>`))}
    <button class="btn ancho" data-tarjetas>Ver todas las tarjetas</button><button class="btn ancho peligro" data-borra-estado>Borrar esta revisión</button>`, { vista: 'tarjeta' });
}

// ---------- what happens on each tap ----------
const seguro = async (b, fn) => { if (b) b.disabled = true; try { await fn(); } catch (e) { toast(e.message, 'mal'); } finally { if (b) b.disabled = false; } };
let porBorrar = null;
/** Gone from the screen at once, from the server six seconds later: time to say Deshacer. */
function borra(ids) {
  porBorrar?.ya(); const antes = S.d.tickets; S.d.tickets = antes.filter((t) => !ids.includes(t.id)); cierra(); S.sel = null; pinta();
  const ya = () => { clearTimeout(reloj); porBorrar = null; fetch('api/tickets/lote', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids, borrar: true }) }).then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) toast(d.error || 'No se pudo borrar.', 'mal'); else if (d.no) toast(`${d.no === 1 ? 'Uno no se borró' : `${d.no} no se borraron`}: son de otra persona.`, 'mal'); carga(); }).catch(() => { toast('Sin conexión: no se borró.', 'mal'); carga(); }); }, reloj = setTimeout(ya, 6000);
  porBorrar = { ya }; toast(ids.length === 1 ? 'Borrado' : `${ids.length} borrados`, '', ['Deshacer', () => { clearTimeout(reloj); porBorrar = null; S.d.tickets = antes; pinta(); }]);
}
addEventListener('pagehide', () => porBorrar?.ya());
const enLote = async (c, msg) => { const r = await manda('api/tickets/lote', { ids: [...S.sel], ...c }); S.sel = null; cierra(); await carga(); toast(r.no ? `${msg}. ${r.no === 1 ? 'Uno es' : `${r.no} son`} de otra persona y no cambió.` : msg, 'ok'); };
const filtro = (c) => { Object.assign(S.f, c); S.tope = 80; pinta(); if ($('#dlg').open && $('#dlg').dataset.vista === 'filtros') filtros(); };
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest(s), id = S.abierto?.id; let b;
  if (e.target === $('#dlg') || q('[data-cerrar]')) return cierra();
  if (q('#visor')) return $('#visor').close();
  if (q('[data-camara]')) return $('#camara').click();
  if (q('#mas')) return otras(); if (q('[data-galeria]')) { cierra(); return $('#galeria').click(); } if (q('[data-linea]')) return nuevaCompra();
  if (q('#cuenta') || q('[data-ajustes]')) return S.d && ajustes();
  if (q('[data-recarga]')) return carga();
  if ((b = q('[data-otra]'))) return reintenta(b.dataset.otra); if ((b = q('[data-tira]'))) return quita(b.dataset.tira);
  // the list
  if (S.sel && (b = q('main [data-abre]'))) { const i = +b.dataset.abre; S.sel.has(i) ? S.sel.delete(i) : S.sel.add(i); return pinta(); }
  if ((b = q('[data-abre]'))) return abre(+b.dataset.abre);
  if ((b = q('[data-va]'))) return abre(S.ids[S.ids.indexOf(id) + +b.dataset.va]);
  if ((b = q('[data-sub]'))) { if (S.vista === 'gastos') return filtro({ canal: b.dataset.sub }); S.sub[S.vista] = b.dataset.sub; return pinta(); }
  if ((b = q('[data-mes]'))) { S.periodo = mesMas(S.periodo, +b.dataset.mes); S.tope = 80; return pinta(); }
  if (q('[data-periodo]')) return periodos(); if ((b = q('[data-per]'))) { S.periodo = b.dataset.per; cierra(); return pinta(); }
  if (q('[data-todo]')) { S.periodo = 'todo'; return pinta(); } if (q('[data-limpia]')) return filtro({ ...VACIO, quien: [], cat: [], fac: [] });
  if (q('[data-filtros]')) return filtros(); if (q('[data-orden]')) return elige('Ordenar por', Object.entries(ORDEN), S.orden, 'ord'); if ((b = q('[data-ord]'))) { S.orden = b.dataset.ord; cierra(); return pinta(); }
  if ((b = q('[data-op]'))) { const { op, v } = b.dataset, a = S.f[op]; return filtro({ [op]: Array.isArray(a) ? (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]) : a === v ? '' : v }); }
  if ((b = q('[data-quita]'))) { const { quita: k, v } = b.dataset; return filtro(k === 'monto' ? { min: '', max: '' } : { [k]: Array.isArray(S.f[k]) ? S.f[k].filter((x) => x !== v) : '' }); }
  if ((b = q('[data-ver]'))) { const { ver, v } = b.dataset; S.f = { ...VACIO, quien: [], cat: [], fac: ver === 'fac' ? ['resolver', 'camino', 'sin'] : [], ...(ver === 'fac' ? {} : { [ver]: [v] }) }; location.hash = 'gastos'; return; }
  if (q('[data-mas-g]')) { S.tope += 120; return pinta(); }
  if (q('[data-sel]')) { S.sel = S.sel ? null : new Set(); return pinta(); } if (q('[data-sel-todos]')) { S.sel = S.sel.size === S.ids.length ? new Set() : new Set(S.ids); return pinta(); }
  if ((b = q('[data-lote]'))) { const k = b.dataset.lote, ids = [...S.sel]; if (k === 'borrar') return borra(ids); if (k === 'categoria') return elige('Cambiar la categoría', S.d.categorias, '', 'lcat'); if (k === 'tipo') return elige('Tipo de gasto', [['negocio', 'Negocio'], ['personal', 'Personal']], '', 'ltipo'); return hoja('Descargar', `<div class="acciones"><a class="btn ancho" href="api/paquete.zip?ids=${ids}" download>${ico('baja')}Facturas y fotos (ZIP)</a><a class="btn ancho" href="api/gastos.csv?ids=${ids}" download>${ico('baja')}Lista para Excel</a></div>`); }
  if ((b = q('[data-lcat]'))) return seguro(b, () => enLote({ categoria: b.dataset.lcat }, 'Categoría cambiada')); if ((b = q('[data-ltipo]'))) return seguro(b, () => enLote({ personal: b.dataset.ltipo === 'personal' }, b.dataset.ltipo === 'personal' ? 'Marcados como personales' : 'Marcados como negocio'));
  if ((b = q('[data-pagar]'))) return pagar(b.dataset.pagar);
  // the sheet
  if ((b = q('[data-tipo]'))) { const k = b.dataset.tipo, t = S.abierto; S.parte = k === 'parte' ? id : 0; if (k === 'parte') { ficha(true); return $('#f-parte input')?.focus(); } if (k === 'personal' ? t.personal : !t.personal && !t.parte) return ficha(true); return seguro(b, () => pon({ personal: k === 'personal', parte: 0 }, k === 'personal' ? 'Marcado como personal' : 'Marcado como negocio', { personal: t.personal, parte: t.parte, pago: t.pago })); }
  if ((b = q('[data-pago]'))) { const t = S.abierto; return seguro(b, () => pon({ pago: b.dataset.pago }, 'Guardado', { pago: t.pago })); }
  if ((b = q('[data-visor]'))) { const v = $('#visor'); v.innerHTML = `<img src="api/tickets/${id}/${b.dataset.visor}" alt="Foto del ticket"><button class="ico" aria-label="Cerrar">${ico('x')}</button>`; return v.showModal(); }
  if (q('[data-correo]')) return void setTimeout(() => toast('Cuando lo mandes, marca “Ya la pedí”.'), 400);
  if ((b = q('[data-marca]'))) return seguro(b, async () => { await manda(`api/tickets/${id}/marca`, { que: b.dataset.marca }); cierra(); toast('Guardado', 'ok'); await carga(); });
  if ((b = q('[data-reintentar]'))) return seguro(b, async () => { await manda(`api/tickets/${id}/reintentar`); cierra(); toast('Timbre lo intenta otra vez', 'ok'); await carga(); });
  if ((b = q('[data-despagar]'))) return seguro(b, async () => { await manda('api/reembolsos', { ids: [id], deshacer: true }); toast('Volvió a pendiente', 'ok'); await abre(id, true); await carga(); });
  if (q('[data-borrar]')) return borra([id]);
  if ((b = q('[data-resumen]'))) return seguro(b, async () => { const r = await manda('api/resumen'); toast(`Enviado a ${r.para}`, 'ok'); });
  // cards
  if (q('[data-tarjetas]')) return tarjetas(); if ((b = q('[data-estado-id]'))) return tarjeta(+b.dataset.estadoId);
  if ((b = q('[data-no-lleva]'))) return seguro(b, async () => { for (const i of new FormData($('#f-cargos')).getAll('sel')) await manda(`api/cargos/${i}`, { lleva: false }); toast('Guardado', 'ok'); await tarjeta(S.tarjeta); });
  if ((b = q('[data-lleva]'))) return seguro(b, async () => { await manda(`api/cargos/${b.dataset.lleva}`, { lleva: true }); await tarjeta(S.tarjeta); });
  if ((b = q('[data-borra-estado]'))) { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Toca otra vez para borrar'; return; } return seguro(b, async () => { await manda(`api/tarjetas/${S.tarjeta}`, null, 'DELETE'); toast('Borrado', 'ok'); await tarjetas(); }); }
});
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'q') { clearTimeout(filtro.t); filtro.t = setTimeout(() => filtro({ q: t.value }), 160); } if (t.dataset.monto) { S.f[t.dataset.monto] = t.value.replace(/[^\d.]/g, ''); pinta(); const n = filtra(ts(), S.f, S.periodo, N()).length; $('#dlg .pie .pri').textContent = n === 1 ? 'Ver 1 gasto' : `Ver ${n} gastos`; } });
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'camara' || t.id === 'galeria') { const f = [...t.files]; t.value = ''; if (f.length) { S.f = { ...VACIO, quien: [], cat: [], fac: [] }; if (S.vista !== 'gastos') location.hash = 'gastos'; agrega(f); if (t.id === 'camara') toast('Ticket guardado', 'ok', ['Tomar otro', () => $('#camara').click()]); } return; }
  if (t.dataset.cat !== undefined) { const a = S.abierto.categoria; return seguro(t, () => pon({ categoria: t.value }, 'Categoría cambiada. Se usará también la próxima vez.', { categoria: a })); }
  if (t.dataset.aquien !== undefined) { const v = t.value === '+' ? prompt('¿Cómo se llama?') : t.value; if (!v) return ficha(true); return seguro(t, () => pon({ a_quien: v })); }
  if (t.dataset.nota !== undefined) { const id = S.abierto.id; return seguro(null, async () => { await manda(`api/tickets/${id}`, { nota: t.value }, 'PUT'); toast('Nota guardada', 'ok'); carga(); }); }
  if (t.dataset.estado !== undefined && t.files[0]) return seguro(t, async () => { await pide('api/tarjetas', { method: 'POST', body: t.files[0] }); toast('Recibido. Se está leyendo.', 'ok'); await tarjetas(); });
  if (t.dataset.archivo !== undefined) { const f = [...t.files], id = S.abierto.id; return seguro(t, async () => { let r; for (const x of f.sort((a) => (/\.pdf$/i.test(a.name) ? -1 : 1))) r = await pide(`api/tickets/${id}/archivo`, { method: 'POST', body: x }); toast(r.falta || 'Factura guardada', r.falta ? '' : 'ok'); await carga(); await abre(id); }); }
  if (t.name === 'tipo' && t.form?.getAttribute('id') === 'f-linea') { const v = t.value === 'vuelo'; $('#pas').hidden = !v; $('#otra').hidden = v; $('#l-cod').textContent = v ? 'Clave de reservación' : 'Número de pedido'; }
});
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target, quien = f.getAttribute('id'), b = f.querySelector('.btn:not([type=button])'), v = Object.fromEntries(new FormData(f)), sel = new FormData(f).getAll('sel').map(Number);
  seguro(b, async () => {
    if (quien === 'f-ticket') { const ds = [...f.querySelectorAll('[data-dato]')]; if (ds.length) v.datos = Object.fromEntries(ds.map((i) => [i.dataset.dato, i.value])); await pon(v); }
    if (quien === 'f-parte') { const t = S.abierto; S.parte = 0; await pon({ parte: v.parte.replace(/[$,\s]/g, ''), personal: false }, 'Guardado', { parte: t.parte, personal: t.personal }); }
    if (quien === 'f-per') { if (!v.a && !v.b) throw new Error('Pon al menos una fecha.'); if (v.a && v.b && v.a > v.b) throw new Error('La primera fecha tiene que ser antes que la segunda.'); S.periodo = `${v.a}_${v.b}`; cierra(); pinta(); }
    if (quien === 'f-linea') { await manda('api/linea', v); cierra(); toast('Compra agregada', 'ok'); await carga(); }
    if (quien === 'f-aj') { await manda('api/ajustes', v, 'PUT'); cierra(); toast('Guardado', 'ok'); await carga(); }
    if (quien === 'f-paga') { const r = await manda('api/reembolsos', { ids: sel, como: v.como, en: v.en, ref: v.ref }); cierra(); toast(r.cuantos === 1 ? 'Pago registrado' : `${r.cuantos} pagos registrados`, 'ok'); await carga(); }
    if (quien === 'f-cargos') { if (!sel.length) throw new Error('Marca al menos una.'); const r = await manda(`api/tarjetas/${S.tarjeta}/pedir`, { ids: sel }); toast(r.cuantos === 1 ? '1 compra pasó a Por resolver' : `${r.cuantos} compras pasaron a Por resolver`, 'ok'); await carga(); await tarjeta(S.tarjeta); }
  });
});
$('#dlg').addEventListener('close', () => { S.abierto = null; S.parte = 0; });
document.addEventListener('keydown', (e) => { if (S.abierto && $('#dlg').open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && ['ArrowLeft', 'ArrowRight'].includes(e.key)) $(`[data-va="${e.key === 'ArrowLeft' ? -1 : 1}"]:not([disabled])`)?.click(); if (e.key === '/' && !$('#dlg').open && document.activeElement === document.body && $('#q')) { e.preventDefault(); $('#q').focus(); } });
const ruta = () => { const h = location.hash.slice(1); S.vista = P[h] ? h : 'gastos'; S.sel = null; S.tope = 80; pinta(); scrollTo(0, 0); };
addEventListener('hashchange', ruta); ruta(); carga().then(() => inicia(() => S.d && pinta(), async () => { await carga(); }));
