// The three Ventas pages that were missing from the hybrid: Horas, Huéspedes and Pagos. Same dark header as Resumen and
// Productos (the week's number and twelve weeks), then the report sheet for that question.
// Horas and Huéspedes are drawn from the period's facts (the rules are in ../u/v-dice.mjs): the approved frames are
// those rules on the made-up week of 7 to 13 December. Pagos is still typed and is on no page of the app.
import { T, IC2, pesos, hoja, cssZ } from './mz.mjs';
import { leidoV, SIN_CUENTAS, vacioDice, FRANJAS, HALLAZGOS_HORA, HORA_FILAS, hayCuentasHora, horaNota, parteHora, GENTE, QUIEN_COL, diceGente, diceFaltaron, clientesTitulo, CLIENTES_COL } from '../u/v-dice.mjs';
import { esc } from '../u/base.mjs';
import { barra } from './comun.mjs';
import { css as cssHV, bandaV } from './hibrido-v.mjs';
import { V, calor, quien, pagos, PAGOS, DICE, DEFS, hayHoras } from '../u/v-partes.mjs';

const pc = (a, b) => Math.round(((a - b) / b) * 100), cambio = (a, b) => { const p = pc(a, b); return `<span class="dl ${p >= 0 ? 'dl-s' : 'dl-b'}">${p >= 0 ? IC2.sube(10) : IC2.baja(10)}${Math.abs(p)}%</span>`; };
const barra1 = (v, max, color = T.dato) => `<span class="zf-bar-t"><span class="zf-bar-b" style="width: ${Math.max(v ? 0.8 : 0, max ? (v / max) * 100 : 0).toFixed(1)}%; background: ${color}"></span></span>`;
// a period with nothing sold says so instead of a sheet of zeros
const vacio = (t) => [[['1 1 320px', t, `<p class="mod-p">${vacioDice}</p>`]]];

// ---------- Horas ----------
const maxH = Math.max(0, ...HORA_FILAS.map((f) => f.v));
const franjas = `<div>${FRANJAS.map(([n, v, x], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${n}</span><span class="rk-v tab">${pesos(v)}</span></div><span class="ln-b"><span class="ln-s" style="width: ${parteHora(v)}%; background: ${T.dato}"></span></span><div class="rk-2"><span>${x}</span><span class="tab" style="flex: none">${parteHora(v)}%</span></div></div>`).join('')}</div>`;
// how many checks were opened each hour is a column of its own where the data says it
const tablaHoras = `<div class="desl"><table class="t" style="min-width: 520px">
  <thead><tr><th style="width: 16%">Hora</th><th class="n" style="width: 20%">Venta</th>${hayCuentasHora ? '<th class="n" style="width: 12%">Cuentas</th>' : ''}<th class="n" style="width: 12%">Parte</th><th style="width: ${hayCuentasHora ? 24 : 34}%; padding-left: 16px"></th><th class="n u" style="width: ${hayCuentasHora ? 16 : 18}%">Mejor día</th></tr></thead>
  <tbody>${HORA_FILAS.map((f) => `<tr><th class="tab neg">${f.h}</th><td class="n tab">${f.v ? pesos(f.v) : '<span class="mut">sin venta</span>'}</td>${hayCuentasHora ? `<td class="n tab">${f.cuentas || ''}</td>` : ''}<td class="n tab">${f.v ? `${f.p}%` : ''}</td><td style="padding-left: 16px"><span style="display: flex">${barra1(f.v, maxH, f.fuerte ? T.s[4] : T.dato)}</span></td><td class="n u">${f.mejor}</td></tr>`).join('')}</tbody>
</table></div>${horaNota ? `
<p class="sm mut">${horaNota}</p>` : ''}`;
const flojas = `<div>${HALLAZGOS_HORA.map(([n, v, x], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${n}</span></div><div class="rk-2" style="font-size: 15px"><span class="sec">${x}</span></div><div class="rk-2"><span class="tab">${v}</span></div></div>`).join('')}</div>`;
const cuerpoHoras = hoja(SIN_CUENTAS || !hayHoras ? vacio('Horas') : [
  [['8 1 640px', 'Cuándo se vende', `<p class="mod-p">${DICE.hora}</p>${calor(T)}`], ['4 1 320px', 'Por franja', franjas]],
  [['8 1 640px', 'Hora por hora', tablaHoras], ...(HALLAZGOS_HORA.length ? [['4 1 320px', 'Dónde hay lugar y dónde falta', flojas]] : [])],
]);

// ---------- Huéspedes ----------
const tablaDias = GENTE.length ? `<div class="desl"><table class="t" style="min-width: 520px">
  <thead><tr><th style="width: 22%">Día</th><th class="n" style="width: 18%">${QUIEN_COL}</th><th class="n" style="width: 20%">Con reservación</th><th class="n" style="width: 20%">Sin reservación</th><th class="n u" style="width: 20%">Reservaron</th></tr></thead>
  <tbody>${GENTE.map((g) => `<tr><th class="neg">${g.dia}</th><td class="n tab">${g.total}</td><td class="n tab">${g.con}</td><td class="n tab">${g.sin}</td><td class="n tab neg u">${g.p == null ? '' : `${g.p}%`}</td></tr>`).join('')}</tbody>
</table></div>
<p class="sm mut">${diceGente}</p>` : '<p class="mod-p">No hay conteo de quién vino en estos días.</p>';
const r = V.reservas;
const tablaRes = `<table class="t">
  <thead><tr><th style="width: 46%">Reservaciones de la semana</th><th class="n" style="width: 27%">Reservaciones</th><th class="n u" style="width: 27%">Personas</th></tr></thead>
  <tbody>${[['Atendidas', r.atendidas], ['No llegaron', r.faltaron], ['Cancelaron', r.canceladas]].map(([n, [a, b]], i) => `<tr><th${i === 1 ? ' class="t-mal neg"' : ''}>${n}</th><td class="n tab">${a}</td><td class="n tab u">${b}</td></tr>`).join('')}</tbody>
</table>${diceFaltaron ? `
<p class="sm mut">${diceFaltaron}</p>` : ''}`;
const clientes = V.clientes.length ? `<div class="desl"><table class="t" style="min-width: 520px">
  <thead><tr><th style="width: 40%">Quién</th><th class="n" style="width: 18%">Visitas</th><th class="n" style="width: 22%">Consumo</th><th class="n u" style="width: 20%">${CLIENTES_COL}</th></tr></thead>
  <tbody>${V.clientes.map(([n, v, c, u]) => `<tr><th class="neg">${esc(n)}</th><td class="n tab">${v}</td><td class="n tab neg">${pesos(c)}</td><td class="n tab u">${u}</td></tr>`).join('')}</tbody>
</table></div>
<p class="sm mut">Solo lo ven gerencia y administración.</p>` : '<p class="mod-p">Ninguna cuenta está ligada a un huésped todavía.</p>';
const cuerpoHuespedes = hoja(SIN_CUENTAS && !GENTE.length ? vacio('Huéspedes') : [
  [['4 1 320px', 'Quién vino', `${DICE.quien ? `<p class="mod-p">${DICE.quien}</p>` : ''}${quien(T)}`], ['8 1 640px', 'Día por día', tablaDias]],
  [['8 1 640px', clientesTitulo, clientes], ['4 1 320px', 'Las que no llegaron', tablaRes]],
]);

// ---------- Pagos ----------
// Still typed, and on no page of the app: built inside a guard, so a period whose facts do not fill its layout
// (fewer ways of paying, no week before) never stops the bundle.
const cuerpoPagos = (() => { try {
const cobrado = PAGOS.reduce((s, x) => s + x.v, 0), cuentasP = PAGOS.reduce((s, x) => s + x.c, 0);
const tablaPagos = `<div class="desl"><table class="t" style="min-width: 520px">
  <thead><tr><th style="width: 32%">Forma de pago</th><th class="n" style="width: 16%">Cuentas</th><th class="n" style="width: 20%">Cobrado</th><th class="n" style="width: 12%">Parte</th><th class="n u" style="width: 20%">Por cuenta</th></tr></thead>
  <tbody>${PAGOS.map((x) => `<tr><th class="neg">${x.n}</th><td class="n tab">${x.c}</td><td class="n tab">${pesos(x.v)}</td><td class="n tab">${x.p}%</td><td class="n tab u">${pesos(x.v / x.c)}</td></tr>`).join('')}
  <tr><th class="neg">Total</th><td class="n tab neg">${cuentasP}</td><td class="n tab neg">${pesos(cobrado)}</td><td class="n tab">100%</td><td class="n tab u">${pesos(cobrado / cuentasP)}</td></tr></tbody>
</table></div>
<p class="sm mut">Lo cobrado lleva IVA y propina, por eso es más que la venta neta. Las ${V.cortesias} cuentas de cortesía no llevan pago.</p>`;
const dato = (e, v, sub) => `<div class="zf-kv"><span class="sm mut">${e}</span><span class="fig zf-num">${v}</span><span class="sm mut">${sub}</span></div>`;
const propinas = `${dato('Propinas de la semana', pesos(V.propinas), `${((V.propinas / V.neto) * 100).toFixed(1)}% de la venta neta`)}
<div class="comp"><div class="comp-f"><span class="comp-d">${cambio(V.propinas, V.propinasAntes)}</span><span>contra la semana anterior, ${pesos(V.propinasAntes)}</span></div></div>
<p class="sm mut">La venta creció ${pc(V.neto, V.antes)}% en la misma semana.</p>`;
const descuentos = `${dato('Descuentos', pesos(V.descuentos), `${((V.descuentos / (V.neto + V.descuentos)) * 100).toFixed(1)}% de la venta antes de descuentos`)}
<div class="comp"><div class="comp-f"><span class="comp-d"><span class="dl">${IC2.sube(10)}${pc(V.descuentos, V.descuentosAntes)}%</span></span><span>contra la semana anterior, ${pesos(V.descuentosAntes)}</span></div></div>
<p class="sm mut">${V.cortesias} cuentas de cortesía en la semana. Ya están restados de la venta neta.</p>`;
const tarjetas = `${dato('Con tarjeta', pesos(V.tarjetas), `${Math.round((V.tarjetas / cobrado) * 100)}% de lo cobrado, en ${PAGOS[0].c + PAGOS[2].c} pagos`)}
<p class="sm mut">Crédito y débito juntos. El efectivo fueron ${pesos(PAGOS[1].v)} en ${PAGOS[1].c} pagos: es lo que debe cuadrar con la caja.</p>`;
return hoja([
  [['4 1 320px', 'Cómo pagaron', pagos(T)], ['8 1 640px', 'Por forma de pago', tablaPagos]],
  [['1 1 320px', 'Propinas', propinas], ['1 1 320px', 'Descuentos y cortesías', descuentos], ['1 1 320px', 'Tarjeta y efectivo', tarjetas]],
]); } catch (e) { return ''; } })();

const pag = (vista, cuerpo) => `<div class="pg">
${barra('ventas', { nota: leidoV, nueva: false })}

${bandaV(vista)}

<main class="cuerpo" style="padding-bottom: 48px; gap: 16px">
${cuerpo}
<p class="hb-pie">${DEFS}</p>
</main>
</div>`;
const css = cssHV + cssZ;
export const paginas = {
  'Hibrido-ventas-horas': { css, html: pag('Horas', cuerpoHoras), meta: { archivo: 'Hibrido-ventas-horas', titulo: 'Ventas, híbrido: horas', w: 1440, pagina: true } },
  'Hibrido-ventas-huespedes': { css, html: pag('Huéspedes', cuerpoHuespedes), meta: { archivo: 'Hibrido-ventas-huespedes', titulo: 'Ventas, híbrido: huéspedes', w: 1440, pagina: true } },
  'Hibrido-ventas-pagos': { css, html: pag('Pagos', cuerpoPagos), meta: { archivo: 'Hibrido-ventas-pagos', titulo: 'Ventas, híbrido: pagos', w: 1440, pagina: true } },
};
