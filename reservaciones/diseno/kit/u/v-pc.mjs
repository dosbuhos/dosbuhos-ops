// Ventas on the desktop, final version. One sheet read top to bottom like a report: the answer, the indicators, the
// days and why it moved, what sold, when and to whom. Ruled sections, not a wall of cards.
import { IC, esc, pesos, cssBase, cssCromo, barraPc, subPc, delta } from './base.mjs';
import { W, hay, hayPuente, SIN_CUENTAS, vacioDice } from './v-dice.mjs';
import { hayHoras, vinoTotal } from './v-partes.mjs';
import { cssV, V, mejores, titular, KPIS, tendencia, leyendaTendencia, diasTabla, leyendaDias, puente, lineas, vino, vinoDice, top, calor, quien, DICE, DEFS, PRODUCTOS, tablaProductos, tablaVino, suben, pagos, PAGOS, categorias, leyendaLineas } from './v-partes.mjs';

export const cssPc = (T) => cssBase(T) + cssCromo(T) + cssV(T) + `
.v-cab { max-width: 1366px; margin: 0 auto; padding: 22px 24px 18px; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px 32px; }
.d-tit { font-size: 32px; line-height: 1.08; }
.v-w { max-width: 1366px; margin: 0 auto; padding: 0 24px 40px; }
.v-hoja { background: ${T.hoja}; border: 1px solid ${T.raya}; border-radius: 12px; }
.v-f { display: flex; flex-wrap: wrap; border-top: 1px solid ${T.raya}; }
.v-c { min-width: 0; padding: 22px 24px 24px; display: flex; flex-direction: column; gap: 14px; }
.v-cl { box-shadow: inset 1px 0 0 ${T.raya}; }
.v-h { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.v-k { flex: 1 1 160px; min-width: 0; padding: 16px 24px 17px; display: flex; flex-direction: column; gap: 2px; }
.v-pie { padding: 14px 4px 0; font-size: 13px; color: ${T.tinta3}; max-width: 980px; }
.v-herr { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
.v-bus { display: flex; align-items: center; gap: 8px; width: 260px; max-width: 100%; height: 36px; padding: 0 12px; border-radius: 9px; border: 1px solid ${T.raya2}; color: ${T.tinta3}; font-size: 14px; }
.v-mov { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid ${T.raya}; }
`;
const VISTAS = ['Resumen', 'Productos y vino', 'Horas', 'Huéspedes', 'Pagos'];
const periodo = `<div class="seg" role="group" aria-label="Periodo">${['Día', 'Semana', 'Mes', 'Año'].map((x) => `<button class="seg-b${x === 'Semana' ? ' seg-on' : ''}" type="button"${x === 'Semana' ? ' aria-pressed="true"' : ''}>${x}</button>`).join('')}</div><button class="bt bt-d" type="button" aria-label="Semana anterior">${IC.izq(16)}</button><button class="bt bt-d" type="button" aria-label="Semana siguiente">${IC.der(16)}</button><button class="bt bt-d" type="button">${IC.descargar(16)}Descargar</button>`;
const cab = (h1, sub) => `<section class="v-cab"><div><h1 class="dsp d-tit">${h1}</h1><p class="sm mut" style="margin-top: 4px">${sub}</p></div><div style="display: flex; align-items: center; gap: 10px"><span class="sm mut">Comparar con</span><div class="seg" role="group" aria-label="Con qué comparar"><button class="seg-b seg-on" type="button" aria-pressed="true">La semana anterior</button><button class="seg-b" type="button">La misma de 2025</button></div></div></section>`;
const h = (t, enlace) => `<div class="v-h"><h2 class="tit">${t}</h2>${enlace ? `<a class="enl sm" href="#${esc(enlace[1])}">${enlace[0]}</a>` : ''}</div>`;

/** The summary sheet. Without `heroe` it starts at the indicators: the number and the trend live in a header above. */
export const hojaResumen = (T, { heroe = true } = {}) => `<main class="v-hoja">
${heroe ? `  <div class="v-f" style="border-top: 0">
    <section class="v-c" style="flex: 4 1 320px" aria-label="Venta neta">${titular(T)}</section>
    <section class="v-c v-cl" style="flex: 8 1 640px" aria-label="Doce semanas">
      <div class="v-h"><h2 class="tit">Doce semanas</h2>${leyendaTendencia(T)}</div>
      <div class="desl"><div style="min-width: 760px">${tendencia(T, { w: 830, h: 210 })}</div></div>
    </section>
  </div>
` : ''}${SIN_CUENTAS ? `  <section class="v-f"${heroe ? '' : ' style="border-top: 0"'} aria-label="${W.indicadores}"><div class="v-c"><p class="mod-p">${vacioDice}</p></div></section>
</main>` : `  <section class="v-f"${heroe ? '' : ' style="border-top: 0"'} aria-label="${W.indicadores}">${KPIS().map(([e, v, s], i) => `<div class="v-k${i ? ' v-cl' : ''}"><span class="sm mut">${e}</span><span class="fig kp-v">${v}</span><span class="sm mut">${s}</span></div>`).join('')}</section>
  <div class="v-f">
    <section class="v-c" style="flex: 8 1 640px" aria-label="Los días">
      ${h('Los días')}
      <p class="mod-p">${DICE.dias}</p>
      ${diasTabla()}
      ${leyendaDias(T)}
    </section>
    ${hayPuente ? `<section class="v-c v-cl" style="flex: 4 1 320px" aria-label="Por qué cambió">
      ${h('Por qué cambió')}
      <p class="mod-p">${DICE.puente}</p>
      ${puente(T, { detalle: true })}
    </section>` : ''}
  </div>
  <div class="v-f">
    <section class="v-c" style="flex: 1 1 320px" aria-label="Qué se vendió">
      ${h('Qué se vendió', ['Ver productos', 'productos'])}
      ${lineas(T, { detalle: 'cats' })}
    </section>
    ${vinoTotal ? `<section class="v-c v-cl" style="flex: 1 1 320px" aria-label="Vino">
      ${h('Vino')}
      <p class="mod-p">${vinoDice()}</p>
      ${vino()}
    </section>` : ''}
    ${PRODUCTOS.length ? `<section class="v-c v-cl" style="flex: 1 1 320px" aria-label="Lo más vendido">
      ${h('Lo más vendido', [`Ver los ${V.productosTotal || PRODUCTOS.length}`, 'productos'])}
      ${top(5)}
    </section>` : ''}
  </div>
  <div class="v-f">
    ${hayHoras ? `<section class="v-c" style="flex: 8 1 640px" aria-label="Cuándo se vende">
      ${h('Cuándo se vende', ['Ver horas', 'horas'])}
      <p class="mod-p">${DICE.hora}</p>
      ${calor(T)}
    </section>` : ''}
    <section class="v-c${hayHoras ? ' v-cl' : ''}" style="flex: 4 1 320px" aria-label="Quién vino">
      ${h('Quién vino', ['Ver huéspedes', 'huespedes'])}
      <p class="mod-p">${DICE.quien}</p>
      ${quien(T)}
      ${V.clientes.length ? `<div style="border-top: 1px solid ${T.raya}; margin-top: 4px; padding-top: 16px; display: flex; flex-direction: column; gap: 12px">
        <h3 class="neg">Quienes más consumieron${V.clientesDias ? `, últimos ${V.clientesDias} días` : ''}</h3>
        ${mejores(3)}
      </div>` : ''}
    </section>
  </div>
</main>`}`;

export const marcos = {
  resumen: (T) => ({ titulo: 'Ventas, resumen', w: 1366, pagina: true, css: cssPc(T), html: `<div class="pg">
${barraPc(T, 'ventas', { fresco: 'Parrot, hace 6 min' })}
${subPc(VISTAS, 'Resumen', periodo)}
${cab('Semana del 7 al 13 de diciembre', 'De miércoles a domingo. Cerrado lunes y martes.')}
<div class="v-w">
${hojaResumen(T)}
<p class="v-pie">${DEFS}</p>
</div>
</div>` }),

  productos: (T) => { const [sube, baja] = suben(4); const mov = ([nom, l, pz, v, d]) => `<div class="v-mov"><span style="min-width: 0"><span class="neg">${esc(nom)}</span><span class="sm mut" style="display: block">${pz} piezas, ${pesos(v)}</span></span><span class="dl ${d > 0 ? 'dl-s' : 'dl-b'}" style="flex: none">${d > 0 ? IC.sube(10) : IC.baja(10)}${Math.abs(d)}%</span></div>`;
    return { titulo: 'Ventas, productos y vino', w: 1366, pagina: true, css: cssPc(T), html: `<div class="pg">
${barraPc(T, 'ventas', { fresco: 'Parrot, hace 6 min' })}
${subPc(VISTAS, 'Productos y vino', periodo)}
${cab('Semana del 7 al 13 de diciembre', 'De miércoles a domingo. Cerrado lunes y martes.')}
<div class="v-w">
<main class="v-hoja">
  <div class="v-f" style="border-top: 0">
    <section class="v-c" style="flex: 4 1 320px" aria-label="Por línea">
      ${h('Por línea')}
      <p class="mod-p">El restaurante hace más de la mitad de la venta. La tienda fue la línea que más creció: 34%.</p>
      ${lineas(T, { detalle: 'antes' })}
    </section>
    <section class="v-c v-cl" style="flex: 8 1 640px" aria-label="Por categoría">
      <div class="v-h"><h2 class="tit">Por categoría</h2>${leyendaLineas(T)}</div>
      ${categorias(T, 8)}
    </section>
  </div>
  <div class="v-f">
    <section class="v-c" style="flex: 8 1 640px" aria-label="Productos">
      <div class="v-herr"><h2 class="tit">Productos</h2><div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px"><div class="v-bus" role="search">${IC.lupa(16)}<span>Buscar producto</span></div><button class="bt bt-d" type="button">${IC.filtro(16)}Filtrar</button><div class="seg" role="group" aria-label="Orden"><button class="seg-b seg-on" type="button" aria-pressed="true">Por venta</button><button class="seg-b" type="button">Por piezas</button></div></div></div>
      ${tablaProductos(T, 14)}
      <p class="sm mut">14 de ${PRODUCTOS.length + 31} productos vendidos esta semana. Cambio contra la semana anterior.</p>
    </section>
    <div style="flex: 4 1 320px; min-width: 0; display: flex; flex-direction: column" class="v-cl">
      <section class="v-c" aria-label="Vino por etiqueta">
        ${h('Vino por etiqueta')}
        <p class="mod-p">${vinoDice()}</p>
        ${tablaVino()}
      </section>
      <section class="v-c" style="border-top: 1px solid ${T.raya}" aria-label="Suben y bajan">
        ${h('Suben')}
        <div>${sube.map(mov).join('')}</div>
        ${h('Bajan')}
        <div>${baja.map(mov).join('')}</div>
      </section>
    </div>
  </div>
</main>
<p class="v-pie">${DEFS}</p>
</div>
</div>` }; },
};
