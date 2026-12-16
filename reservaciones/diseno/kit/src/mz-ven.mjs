// The three Ventas pages that were missing from the hybrid: Horas, Huéspedes and Pagos. Same dark header as Resumen and
// Productos (the week's number and twelve weeks), then the report sheet for that question. Same made-up week (7 to 13 Dec).
import { T, IC2, pesos, hoja, cssZ } from './mz.mjs';
import { leidoV } from '../u/v-dice.mjs';
import { barra } from './comun.mjs';
import { css as cssHV, bandaV } from './hibrido-v.mjs';
import { V, calor, quien, pagos, PAGOS, DICE, DEFS } from '../u/v-partes.mjs';

const pc = (a, b) => Math.round(((a - b) / b) * 100), cambio = (a, b) => { const p = pc(a, b); return `<span class="dl ${p >= 0 ? 'dl-s' : 'dl-b'}">${p >= 0 ? IC2.sube(10) : IC2.baja(10)}${Math.abs(p)}%</span>`; };
const HORAS = [10, 11, 12, 13, 14, 15, 16, 17, 18], porHora = HORAS.map((_, i) => V.dias.reduce((s, d) => s + V.horas[d.n][i], 0)), maxH = Math.max(...porHora);
const fr = (a, b) => porHora.slice(a, b).reduce((s, v) => s + v, 0), p100 = (v) => Math.round((v / V.neto) * 100);
const barra1 = (v, max, color = T.dato) => `<span class="zf-bar-t"><span class="zf-bar-b" style="width: ${Math.max(v ? 0.8 : 0, (v / max) * 100).toFixed(1)}%; background: ${color}"></span></span>`;

// ---------- Horas ----------
const FRANJAS = [['Antes de las 13:00', fr(0, 3), 'Las visitas guiadas y las primeras mesas.'], ['De 13:00 a 15:59', fr(3, 6), 'La comida. Tres horas hacen seis de cada diez pesos.'], ['Desde las 16:00', fr(6, 9), 'Sobremesa, atardecer y tienda.']];
const franjas = `<div>${FRANJAS.map(([n, v, x], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${n}</span><span class="rk-v tab">${pesos(v)}</span></div><span class="ln-b"><span class="ln-s" style="width: ${p100(v)}%; background: ${T.dato}"></span></span><div class="rk-2"><span>${x}</span><span class="tab" style="flex: none">${p100(v)}%</span></div></div>`).join('')}</div>`;
const tablaHoras = `<div class="desl"><table class="t" style="min-width: 520px">
  <thead><tr><th style="width: 16%">Hora</th><th class="n" style="width: 20%">Venta</th><th class="n" style="width: 12%">Parte</th><th style="width: 34%; padding-left: 16px"></th><th class="n u" style="width: 18%">Mejor día</th></tr></thead>
  <tbody>${HORAS.map((h, i) => { const mejor = V.dias.reduce((m, d) => (V.horas[d.n][i] > V.horas[m.n][i] ? d : m), V.dias[0]);
    return `<tr><th class="tab neg">${h}:00</th><td class="n tab">${porHora[i] ? pesos(porHora[i]) : '<span class="mut">sin venta</span>'}</td><td class="n tab">${porHora[i] ? `${p100(porHora[i])}%` : ''}</td><td style="padding-left: 16px"><span style="display: flex">${barra1(porHora[i], maxH, porHora[i] / maxH > 0.9 ? T.s[4] : T.dato)}</span></td><td class="n u">${porHora[i] ? `${mejor.d} ${mejor.n}` : ''}</td></tr>`; }).join('')}</tbody>
</table></div>`;
const flojas = `<div>${[['Las 11:00 y las 12:00', `${pesos(fr(1, 3))}, el ${p100(fr(1, 3))}% de la semana`, 'De miércoles a viernes casi no se vende antes de la una. Es la franja con más mesas libres.'], ['Sábado y domingo a las 13:00', `${pesos(V.horas[12][3] + V.horas[13][3])} en dos horas`, 'La hora más fuerte de la semana. Aquí es donde falta mesa, no gente.'], ['Después de las 17:00', `${pesos(fr(7, 9))}, el ${p100(fr(7, 9))}%`, 'La última hora fuerte es la de las 16:00.']].map(([n, v, x], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${n}</span></div><div class="rk-2" style="font-size: 15px"><span class="sec">${x}</span></div><div class="rk-2"><span class="tab">${v}</span></div></div>`).join('')}</div>`;
const cuerpoHoras = hoja([
  [['8 1 640px', 'Cuándo se vende', `<p class="mod-p">${DICE.hora}</p>${calor(T)}`], ['4 1 320px', 'Por franja', franjas]],
  [['8 1 640px', 'Hora por hora', tablaHoras], ['4 1 320px', 'Dónde hay lugar y dónde falta', flojas]],
]);

// ---------- Huéspedes ----------
const CON = { 9: 10, 10: 8, 11: 14, 12: 22, 13: 27 };
const tablaDias = `<div class="desl"><table class="t" style="min-width: 520px">
  <thead><tr><th style="width: 22%">Día</th><th class="n" style="width: 18%">Comensales</th><th class="n" style="width: 20%">Con reservación</th><th class="n" style="width: 20%">Sin reservación</th><th class="n u" style="width: 20%">Reservaron</th></tr></thead>
  <tbody>${V.dias.map((d) => `<tr><th class="neg">${d.d} ${d.n}</th><td class="n tab">${d.com}</td><td class="n tab">${CON[d.n]}</td><td class="n tab">${d.com - CON[d.n]}</td><td class="n tab neg u">${Math.round((CON[d.n] / d.com) * 100)}%</td></tr>`).join('')}</tbody>
</table></div>
<p class="sm mut">Dos de cada tres comensales llegan sin reservar. El sábado es el día en que más se reserva.</p>`;
const r = V.reservas;
const tablaRes = `<table class="t">
  <thead><tr><th style="width: 46%">Reservaciones de la semana</th><th class="n" style="width: 27%">Reservaciones</th><th class="n u" style="width: 27%">Personas</th></tr></thead>
  <tbody>${[['Atendidas', r.atendidas], ['No llegaron', r.faltaron], ['Cancelaron', r.canceladas]].map(([n, [a, b]], i) => `<tr><th${i === 1 ? ' class="t-mal neg"' : ''}>${n}</th><td class="n tab">${a}</td><td class="n tab u">${b}</td></tr>`).join('')}</tbody>
</table>
<p class="sm mut">No llegó el ${Math.round((r.faltaron[0] / (r.atendidas[0] + r.faltaron[0])) * 100)}% de las que no cancelaron: ${r.faltaron[1]} lugares que se quedaron vacíos.</p>`;
const clientes = `<div class="desl"><table class="t" style="min-width: 520px">
  <thead><tr><th style="width: 40%">Quién</th><th class="n" style="width: 18%">Visitas</th><th class="n" style="width: 22%">Consumo</th><th class="n u" style="width: 20%">La anterior</th></tr></thead>
  <tbody>${V.clientes.map(([n, v, c, u]) => `<tr><th class="neg">${n}</th><td class="n tab">${v}</td><td class="n tab neg">${pesos(c)}</td><td class="n tab u">${u}</td></tr>`).join('')}</tbody>
</table></div>
<p class="sm mut">Solo lo ven gerencia y administración.</p>`;
const cuerpoHuespedes = hoja([
  [['4 1 320px', 'Quién vino', `<p class="mod-p">${DICE.quien}</p>${quien(T)}`], ['8 1 640px', 'Día por día', tablaDias]],
  [['8 1 640px', 'Quienes más consumieron', clientes], ['4 1 320px', 'Las que no llegaron', tablaRes]],
]);

// ---------- Pagos ----------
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
const cuerpoPagos = hoja([
  [['4 1 320px', 'Cómo pagaron', pagos(T)], ['8 1 640px', 'Por forma de pago', tablaPagos]],
  [['1 1 320px', 'Propinas', propinas], ['1 1 320px', 'Descuentos y cortesías', descuentos], ['1 1 320px', 'Tarjeta y efectivo', tarjetas]],
]);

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
