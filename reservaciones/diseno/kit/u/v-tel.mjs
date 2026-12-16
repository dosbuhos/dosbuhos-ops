// Ventas on the phone, final version: the answer, why it moved, the days, and one row per deeper report with its own
// headline. Single column; every figure has its words next to it.
import { IC, esc, pesos, cssBase, cssCromo, barraTel, navTel } from './base.mjs';
import { hayPuente, SIN_CUENTAS, vacioDice } from './v-dice.mjs';
import { cssV, V, titular, kpisTel, tendencia, leyendaTendencia, diasTel, leyendaDias, puente, DICE, DEFS, miniLineas, miniHoras, miniQuien, miniPagos, LINEAS_P, PAGOS } from './v-partes.mjs';

const cssTel = (T, w) => cssBase(T) + cssCromo(T) + cssV(T) + `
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

export const marcos = {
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
  ${SIN_CUENTAS ? '' : `<section class="p-sec p-sec-g" aria-label="Los días">
    <div><h2 class="tit">Los días</h2><p class="mod-p" style="margin-top: 4px">${DICE.dias}</p></div>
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
