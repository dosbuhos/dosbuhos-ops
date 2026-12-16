// Ventas on the phone, final version: the answer, why it moved, the days, and one row per deeper report with its own
// headline. Single column; every figure has its words next to it.
import { IC, esc, pesos, cssBase, cssCromo, barraTel, navTel } from './base.mjs';
import { W, PERIODO, hayPuente, SIN_CUENTAS, vacioDice, diceVino, vinoAparteNota, QUIENES, FRANJAS, HALLAZGOS_HORA, HORA_FILAS, hayCuentasHora, horaNota, parteHora, GENTE, diceGente, diceFaltaron, clientesTitulo } from './v-dice.mjs';
import { calor, quien, mejores, hayHoras } from './v-partes.mjs';
import { lineas, leyendaLineas, categorias, top, vino, suben, ORDENADOS, PRODUCTOS, PRODUCTOS_VISTOS, notaProductos, VINOS_VISTOS, masVinos, vinoTotal, verTodos } from './v-partes.mjs';
import { cssV, V, titular, kpisTel, tendencia, leyendaTendencia, diasTel, leyendaDias, puente, DICE, DEFS, miniLineas, miniHoras, miniQuien, miniPagos, LINEAS_P, PAGOS } from './v-partes.mjs';

export const cssTel = (T, w) => cssBase(T) + cssCromo(T) + cssV(T) + `
.tel { width: ${w}px; }
.p-cab { padding: 14px 16px 20px; display: flex; flex-direction: column; gap: 16px; }
.p-per { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin: 0 -10px; }
.p-tit { font-size: 25px; line-height: 1.1; text-align: center; }
.p-sec { background: ${T.hoja}; border-top: 1px solid ${T.raya}; padding: 18px 16px 18px; display: flex; flex-direction: column; gap: 12px; }
.p-sec-g { border-top: 8px solid ${T.pagina}; }
.p-ir { display: flex; align-items: center; gap: 12px; padding: 14px 0; border-top: 1px solid ${T.raya}; }
.p-ir-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.p-pie { padding: 16px 16px 20px; font-size: 13px; color: ${T.tinta3}; }
`;
const ir = (t, dice, mini, primero) => `<a class="p-ir" href="#${esc(t)}"${primero ? ' style="border-top: 0; padding-top: 2px"' : ''}><span class="p-ir-t"><span class="neg">${t}</span>${mini}<span class="sm sec">${dice}</span></span><span class="mut" style="display: inline-flex">${IC.der(20)}</span></a>`;

// A list of rows as the phone's lists are (the first without its rule).
const filas = (xs) => `<div>${xs.map((x, i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}>${x}</div>`).join('')}</div>`;

export const marcos = {
  /** Horas on the phone. No frame was drawn for this page: it is the computer's report in one column (when it sells,
   *  the day in three parts, hour by hour, and the slack and the strong hours). */
  horas: (T, { w = 390 } = {}) => { const max = Math.max(0, ...HORA_FILAS.map((f) => f.v));
    return { titulo: 'Ventas, horas', w, css: cssTel(T, w), html: `<div class="pg tel">
<main>
  ${SIN_CUENTAS || !hayHoras ? `<section class="p-sec" aria-label="Horas"><p class="mod-p">${vacioDice}</p></section>` : `<section class="p-sec" aria-label="Cuándo se vende">
    <div><h2 class="tit">Cuándo se vende</h2><p class="mod-p" style="margin-top: 4px">${DICE.hora}</p></div>
    ${calor(T, { tel: true })}
  </section>
  <section class="p-sec p-sec-g" aria-label="Por franja">
    <h2 class="tit">Por franja</h2>
    ${filas(FRANJAS.map(([n, v, x]) => `<div class="rk-1"><span class="rk-n">${n}</span><span class="rk-v tab">${pesos(v)}</span></div><span class="ln-b"><span class="ln-s" style="width: ${parteHora(v)}%; background: ${T.dato}"></span></span><div class="rk-2"><span>${x}</span><span class="tab" style="flex: none">${parteHora(v)}%</span></div>`))}
  </section>
  <section class="p-sec p-sec-g" aria-label="Hora por hora">
    <h2 class="tit">Hora por hora</h2>
    ${filas(HORA_FILAS.map((f) => `<div class="rk-1"><span class="rk-n tab">${f.h}</span><span class="rk-v tab">${f.v ? pesos(f.v) : '<span class="mut" style="font-weight: 400">sin venta</span>'}</span></div>${f.v ? `<span class="ln-b"><span class="ln-s" style="width: ${Math.max(0.8, (f.v / max) * 100).toFixed(1)}%; background: ${f.fuerte ? T.s[4] : T.dato}"></span></span><div class="rk-2"><span>${[`${f.p}%`, hayCuentasHora && f.cuentas ? `${f.cuentas} ${f.cuentas === 1 ? 'cuenta' : 'cuentas'}` : ''].filter(Boolean).join(', ')}</span><span style="flex: none">${f.mejor ? `Mejor día, ${f.mejor}` : ''}</span></div>` : ''}`))}
    ${horaNota ? `<p class="sm mut">${horaNota}</p>` : ''}
  </section>
  ${HALLAZGOS_HORA.length ? `<section class="p-sec p-sec-g" aria-label="Dónde hay lugar y dónde falta">
    <h2 class="tit">Dónde hay lugar y dónde falta</h2>
    ${filas(HALLAZGOS_HORA.map(([n, v, x]) => `<div class="rk-1"><span class="rk-n">${n}</span></div><div class="rk-2" style="font-size: 15px"><span class="sec">${x}</span></div><div class="rk-2"><span class="tab">${v}</span></div>`))}
  </section>` : ''}`}
  <p class="p-pie">${DEFS}</p>
</main>
</div>` }; },
  /** Huéspedes on the phone. No frame was drawn for this page either: who came, day by day, the guests who spent the
   *  most (owners only, as the whole of Ventas is) and the bookings that did not come. */
  huespedes: (T, { w = 390 } = {}) => { const r = V.reservas, uno = QUIENES === 'personas' ? 'persona' : 'comensal';
    return { titulo: 'Ventas, huéspedes', w, css: cssTel(T, w), html: `<div class="pg tel">
<main>
  ${SIN_CUENTAS && !GENTE.length ? `<section class="p-sec" aria-label="Huéspedes"><p class="mod-p">${vacioDice}</p></section>` : `<section class="p-sec" aria-label="Quién vino">
    <div><h2 class="tit">Quién vino</h2>${DICE.quien ? `<p class="mod-p" style="margin-top: 4px">${DICE.quien}</p>` : ''}</div>
    ${quien(T)}
  </section>
  <section class="p-sec p-sec-g" aria-label="Día por día">
    <h2 class="tit">Día por día</h2>
    ${GENTE.length ? `${filas(GENTE.map((g) => `<div class="rk-1"><span class="rk-n">${g.dia}</span><span class="rk-v tab">${g.total} ${g.total === 1 ? uno : QUIENES}</span></div><div class="rk-2"><span>${g.con} con reservación, ${g.sin} sin</span><span class="tab" style="flex: none">${g.p == null ? '' : `Reservó el ${g.p}%`}</span></div>`))}
    <p class="sm mut">${diceGente}</p>` : '<p class="mod-p">No hay conteo de quién vino en estos días.</p>'}
  </section>
  <section class="p-sec p-sec-g" aria-label="${clientesTitulo}">
    <h2 class="tit">${clientesTitulo}</h2>
    ${V.clientes.length ? `${mejores(V.clientes.length)}
    <p class="sm mut">Solo lo ven gerencia y administración.</p>` : '<p class="mod-p">Ninguna cuenta está ligada a un huésped todavía.</p>'}
  </section>
  <section class="p-sec p-sec-g" aria-label="Las que no llegaron">
    <h2 class="tit">Las que no llegaron</h2>
    ${filas([['Atendidas', r.atendidas], ['No llegaron', r.faltaron], ['Cancelaron', r.canceladas]].map(([n, [a, b]], i) => `<div class="rk-1"><span class="rk-n"${i === 1 ? ` style="color: ${T.mal}"` : ''}>${n}</span><span class="rk-v tab">${a} ${a === 1 ? 'reservación' : 'reservaciones'}</span></div><div class="rk-2"><span>${b} ${b === 1 ? 'persona' : 'personas'}</span></div>`))}
    ${diceFaltaron ? `<p class="sm mut">${diceFaltaron}</p>` : ''}
  </section>`}
  <p class="p-pie">${DEFS}</p>
</main>
</div>` }; },
  /** Productos y vino on the phone. No frame was drawn for this page: it is the computer's page in one column, put
   *  together from the parts the summary and that page already use (the lines, the categories, the products as the
   *  list "Lo más vendido" is, the wine by label as the summary lists it, what rose and fell). */
  productos: (T, { w = 390 } = {}) => { const [sube, baja] = suben(4), piezas = V.orden === 'piezas', vistos = PRODUCTOS_VISTOS(14);
    const mov = ([nom, , pz, v, d], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${esc(nom)}</span><span class="dl ${d > 0 ? 'dl-s' : 'dl-b'}" style="flex: none">${d > 0 ? IC.sube(10) : IC.baja(10)}${d >= 300 ? `×${Math.round(1 + d / 100)}` : `${Math.abs(d)}%`}</span></div><div class="rk-2"><span>${pz} ${pz === 1 ? 'pieza' : 'piezas'}, ${pesos(v)}</span></div></div>`;
    const orden = (t, on) => `<button class="seg-b${on ? ' seg-on' : ''}" type="button"${on ? ' aria-pressed="true"' : ''} style="flex: 1; min-height: 44px; justify-content: center">${t}</button>`;
    const liga = (href, t) => `<a class="enl" href="#${href}" style="display: flex; align-items: center; min-height: 44px">${t}</a>`;
    return { titulo: 'Ventas, productos y vino', w, css: cssTel(T, w), html: `<div class="pg tel">
<main>
  ${SIN_CUENTAS ? `<section class="p-sec" aria-label="Productos"><p class="mod-p">${vacioDice}</p></section>` : `<section class="p-sec" aria-label="Por línea">
    <div><h2 class="tit">Por línea</h2><p class="mod-p" style="margin-top: 4px">${DICE.lineas}</p></div>
    ${lineas(T, { detalle: 'antes' })}
  </section>
  <section class="p-sec p-sec-g" aria-label="Por categoría">
    <h2 class="tit">Por categoría</h2>
    ${leyendaLineas(T)}
    ${categorias(T, 8)}
  </section>
  ${PRODUCTOS.length ? `<section class="p-sec p-sec-g" aria-label="Productos">
    <h2 class="tit">Productos</h2>
    <div class="seg" role="group" aria-label="Orden" style="display: flex">${orden('Por venta', !piezas)}${orden('Por piezas', piezas)}</div>
    ${top(vistos, ORDENADOS)}
    <p class="sm mut">${notaProductos(14)}</p>
    ${!V.masProductos || PRODUCTOS.length <= 14 ? '' : V.todos ? liga('menos', 'Ver solo los primeros 14') : liga('todos', verTodos)}
  </section>` : ''}
  ${vinoTotal ? `<section class="p-sec p-sec-g" aria-label="Vino por etiqueta">
    <div><h2 class="tit">Vino por etiqueta</h2><p class="mod-p" style="margin-top: 4px">${diceVino}</p></div>
    ${vino(VINOS_VISTOS())}
    ${masVinos() ? `${masVinos()[0] ? `<p class="sm mut">${masVinos()[0]}</p>` : ''}${liga(masVinos()[1].slice(1), masVinos()[2])}` : ''}
    ${vinoAparteNota ? `<p class="sm mut">${vinoAparteNota}</p>` : ''}
  </section>` : ''}
  ${sube.length ? `<section class="p-sec p-sec-g" aria-label="Suben">
    <h2 class="tit">Suben</h2>
    <div>${sube.map(mov).join('')}</div>
  </section>` : ''}
  ${baja.length ? `<section class="p-sec p-sec-g" aria-label="Bajan">
    <h2 class="tit">Bajan</h2>
    <div>${baja.map(mov).join('')}</div>
  </section>` : ''}`}
  <p class="p-pie">${DEFS}</p>
</main>
</div>` }; },
  resumen: (T, { w = 390 } = {}) => ({ titulo: 'Ventas, resumen', w, css: cssTel(T, w), html: `<div class="pg tel">
${barraTel(T, ['Semana', 'Mes', 'Año'], 'Semana', 'Qué periodo ver')}
<main>
  <section class="p-cab" aria-label="La semana">
    <div class="p-per"><button class="ib" type="button" aria-label="Semana anterior">${IC.izq(22)}</button><h1 class="dsp p-tit">7 al 13 de diciembre</h1><button class="ib" type="button" aria-label="Semana siguiente">${IC.der(22)}</button></div>
    ${titular(T, { tel: true })}
    <div style="display: flex; flex-direction: column; gap: 6px">
      <span class="eti">Venta neta, doce semanas</span>
      ${tendencia(T, { w: w - 32, h: 150, tel: true })}
      ${leyendaTendencia(T)}
    </div>
  </section>
  <section class="p-sec" aria-label="Indicadores">
    ${SIN_CUENTAS ? `<p class="mod-p">${vacioDice}</p>` : kpisTel()}
  </section>
  ${SIN_CUENTAS || PERIODO === 'dia' ? '' : `<section class="p-sec p-sec-g" aria-label="${W.filas}">
    <div><h2 class="tit">${W.filas}</h2><p class="mod-p" style="margin-top: 4px">${DICE.dias}</p></div>
    ${diasTel()}
    ${leyendaDias(T)}
  </section>
  ${hayPuente ? `<section class="p-sec p-sec-g" aria-label="Por qué cambió">
    <div><h2 class="tit">Por qué cambió</h2><p class="mod-p" style="margin-top: 4px">${DICE.puente}</p></div>
    ${puente(T, { tel: true })}
  </section>` : ''}
  <section class="p-sec p-sec-g" aria-label="Ver más">
    <h2 class="tit">Ver más</h2>
    <div>
    ${ir('Productos y vino', LINEAS_P.length ? `${LINEAS_P.map((l, i) => `${i ? l.n.toLowerCase() : l.n} ${l.p}%`).join(', ')}.` : '', miniLineas(T), true)}
    ${ir('Horas', DICE.hora, miniHoras(T))}
    ${ir('Huéspedes', DICE.quien, miniQuien(T))}
    ${ir('Pagos', PAGOS.length ? `${PAGOS.map((x, i) => `${i ? x.n.toLowerCase() : x.n} ${x.p}%`).join(', ')}.` : '', miniPagos(T))}
    </div>
  </section>`}
  <p class="p-pie">${DEFS}</p>
</main>
${navTel('ventas')}
</div>` }),
};
