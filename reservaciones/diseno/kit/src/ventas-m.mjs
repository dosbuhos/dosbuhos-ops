// Ventas, phone (390 wide). The same week, in one column.
import { C, IC, esc, num, pesos, lineas } from './kit.mjs';
// V is the made-up week, always: the page below the band is the first proposal's, connected to no data. The band is the
// hybrid's and takes the period on screen (VR).
import { VM as V, V as VR } from './datos.mjs';
import { W, PERIODO, ANIO_ANTES, tituloV, heroeNota, climaIcono, climaLineaTel, comparaciones, hayTendencia, tendenciaTitulo, tendenciaEjes, tendenciaAriaCorta } from '../u/v-dice.mjs';
import { barraM, pieM, acordeon } from './comun.mjs';
import { css as cssD, delta, mil, puente, calor, lineasNegocio, conSinReserva, gastoPorLlegada, tablaClientes, formasDePago, DEFS, T } from './ventas-d.mjs';

const CLIMA = { sol: IC.sol, nube: IC.nube, solnube: IC.solnube };
const pc = (a, b) => Math.round(((a - b) / b) * 100);
const maxDia = Math.max(...V.dias.flatMap((d) => [d.v, d.anio]));

export const css = cssD + `
.movil { width: 390px; }
.m-banda { background: ${C.etiqueta}; color: ${C.papel}; padding: 14px 16px 20px; display: flex; flex-direction: column; gap: 16px; }
.m-clima { display: flex; align-items: center; gap: 7px; font-size: 14px; color: ${C.tenue}; }
.m-per { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin: 2px -10px 0; }
.m-per-b { flex: none; width: 44px; height: 44px; border: 0; background: transparent; color: ${C.papel}; display: grid; place-items: center; border-radius: 12px; }
.m-titulo-t { font-size: 27px; line-height: 1.1; text-align: center; }
.m-seg { display: flex; padding: 3px; border-radius: 13px; border: 1px solid ${C.etiqueta3}; }
.m-seg-b { flex: 1; height: 44px; border: 0; border-radius: 10px; background: transparent; color: ${C.tenue}; font-size: 15px; font-weight: 600; }
.m-seg-on { background: ${C.papel}; color: ${C.tinta}; }
.m-heroe-n { font-size: 66px; line-height: .9; font-weight: 750; letter-spacing: -0.02em; }
.m-heroe-t { font-size: 17px; font-weight: 650; line-height: 1.25; margin-top: 10px; }
.m-heroe-s { font-size: 14px; color: ${C.tenue}; }
.m-comp { display: flex; align-items: baseline; gap: 10px; padding: 9px 0; border-top: 1px solid ${C.etiqueta3}; font-size: 14.5px; color: ${C.tenue}; }
.m-comp-d { flex: none; display: inline-flex; align-items: center; gap: 5px; width: 62px; font-size: 20px; color: ${C.papel}; }
.m-sub { font-size: 15px; font-weight: 650; margin-bottom: 4px; }
.m-cuerpo { padding: 8px 16px 30px; display: flex; flex-direction: column; gap: 42px; }
.m-sec { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.m-h { font-size: 25px; line-height: 1.12; color: ${C.tinta}; }
.m-hc { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 12px; padding-bottom: 10px; border-bottom: 1px solid ${C.raya2}; }
.m-p { font-size: 15px; color: ${C.tinta2}; }
.m-k { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; padding: 13px 0; border-bottom: 1px solid ${C.raya}; }
.m-k-u { border-bottom: 1px solid ${C.raya2}; }
.m-k-e { font-size: 15px; font-weight: 650; }
.m-k-s { font-size: 13.5px; color: ${C.muted}; margin-top: 1px; }
.m-k-v { flex: none; font-size: 27px; line-height: 1.1; }
.m-d { padding: 11px 0 12px; border-bottom: 1px solid ${C.raya}; display: flex; flex-direction: column; gap: 6px; }
.m-d-u { border-bottom: 0; padding-bottom: 0; }
.m-d-c { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.m-d-n { display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 650; }
.m-d-cl { display: inline-flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 400; color: ${C.tinta2}; }
.m-d-v { font-size: 20px; }
.m-d-t { position: relative; height: 16px; }
.m-d-b { position: absolute; left: 0; top: 4px; height: 8px; background: ${C.r5}; border-radius: 0 3px 3px 0; }
.m-d-g { position: absolute; top: 0; width: 0; height: 16px; border-left: 2px solid ${C.tinta}; }
.m-d-ley { display: block; width: 0; height: 12px; border-left: 2px solid ${C.tinta}; margin: 0 4px; }
.movil .pu-f { flex-wrap: wrap; gap: 6px 12px; padding: 10px 0 12px; }
.movil .pu-e { flex: 1; width: auto; }
.movil .pu-v { width: auto; }
.movil .pu-t { flex: 1 1 100%; order: 3; height: 12px; }
.movil .pu-b { height: 12px; }
.movil .ln-c { flex-wrap: wrap; row-gap: 0; }
.movil .ln-n { flex: 1 1 80%; }
.movil .ln-v { margin-left: 18px; }
.movil .ln-p { width: auto; }
.movil .ln-d { width: auto; margin-left: auto; }
.movil .ln-e { width: 40%; }
.movil .ln-m { width: 62px; }
.m-l { padding: 11px 0 12px; border-bottom: 1px solid ${C.raya}; display: flex; flex-direction: column; gap: 3px; }
.m-l-u { border-bottom: 0; padding-bottom: 0; }
.m-l-c { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 15.5px; }
.m-l-n { font-weight: 650; min-width: 0; }
.m-l-v { flex: none; font-weight: 650; }
.m-l-s { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 13.5px; color: ${C.muted}; }
.m-l-t { height: 6px; margin-top: 4px; }
.m-l-b { display: block; height: 6px; background: ${C.r5}; border-radius: 0 3px 3px 0; }
.m-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.m-chip { min-height: 44px; padding: 0 14px; border-radius: 22px; border: 1px solid ${C.raya2}; background: transparent; color: ${C.tinta}; font-size: 14.5px; font-weight: 600; }
.m-chip-on { background: ${C.tinta}; border-color: ${C.tinta}; color: ${C.hoja}; }
.m-enl { display: flex; align-items: center; min-height: 44px; }
.m-nota { font-size: 13.5px; color: ${C.muted}; }
`;

const kpi = (e, v, s, u) => `<div class="m-k${u ? ' m-k-u' : ''}"><div><div class="m-k-e">${e}</div><div class="m-k-s">${s}</div></div><div class="m-k-v cif tab">${v}</div></div>`;
const dia = (d, u) => `<div class="m-d${u ? ' m-d-u' : ''}"><div class="m-d-c"><span class="m-d-n">${d.d} ${d.n}<span class="m-d-cl">${CLIMA[d.clima[0]](15)}${d.clima[1]}°</span></span><span class="m-d-v cif tab">${pesos(d.v)}</span></div>
      <div class="m-d-t"><span class="m-d-b" style="width: ${(d.v / maxDia * 100).toFixed(1)}%"></span><span class="m-d-g" style="left: ${(d.anio / maxDia * 100).toFixed(1)}%"></span></div>
      <div class="m-l-s"><span>${d.com} comensales, ${d.cuentas} cuentas</span><span>hace un año, ${mil(d.anio)}</span></div></div>`;
const prod = ([n, l, pz, v, d], i, u) => `<div class="m-l${u ? ' m-l-u' : ''}"><div class="m-l-c"><span class="m-l-n">${i + 1}. ${esc(n)}</span><span class="m-l-v tab">${pesos(v)}</span></div>
      <div class="m-l-s"><span>${pz} piezas, ${l.toLowerCase()}</span><span>${d === 0 ? 'igual' : `<span class="delta ${d > 0 ? 'sube' : 'baja'}">${d > 0 ? IC.sube(10) : IC.baja(10)}${Math.abs(d)}%</span>`}</span></div>
      <div class="m-l-t"><span class="m-l-b" style="width: ${(v / V.productos[0][3] * 100).toFixed(1)}%"></span></div></div>`;
const vino = (x, u) => { const p = [x.mesa ? `${x.mesa} botellas en mesa` : '', x.copas ? `${x.copas} copas` : '', x.llevar ? `${x.llevar} para llevar` : ''].filter(Boolean);
  return `<div class="m-l${u ? ' m-l-u' : ''}"><div class="m-l-c"><span class="m-l-n">${x.n}</span><span class="m-l-v tab">${pesos(x.v)}</span></div><div class="m-l-s"><span>${p.join(', ')}</span></div></div>`; };
const vinos = [...V.vinos].sort((a, b) => b.v - a.v), top = V.productos.slice(0, 5);

export const html = `<div class="pg movil">
${barraM({ nueva: false })}
<section class="m-banda" aria-label="${W.seccion}">
  <div>
    <div class="m-clima">${(IC[climaIcono] || IC.reloj)(17)}<span>${climaLineaTel}</span></div>
    <div class="m-per"><button class="m-per-b" type="button" aria-label="${W.ir[0]}">${IC.izq(22)}</button><h1 class="m-titulo-t bodoni">${tituloV}</h1><button class="m-per-b" type="button" aria-label="${W.ir[1]}">${IC.der(22)}</button></div>
  </div>
  <div class="m-seg" role="group" aria-label="Periodo">${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(([k, t]) => `<button class="m-seg-b${k === PERIODO ? ' m-seg-on' : ''}" type="button"${k === PERIODO ? ' aria-pressed="true"' : ''}>${t}</button>`).join('')}</div>
  <div>
    <div class="m-heroe-n cif">${pesos(VR.neto)}</div>
    <div class="m-heroe-t">${W.heroe}</div>
    <p class="m-heroe-s">${heroeNota}</p>
  </div>
  ${comparaciones.length ? `<div>
    ${comparaciones.map(([p, t], i, xs) => `<div class="m-comp"${i === xs.length - 1 ? ' style="padding-bottom: 0"' : ''}><span class="m-comp-d cif tab">${p < 0 ? IC.baja(11) : IC.sube(11)}${Math.abs(p)}%</span><span>${t}</span></div>`).join('\n    ')}
  </div>` : ''}
  ${hayTendencia ? `<div>
    <div class="m-sub">${tendenciaTitulo}</div>
    ${lineas({ w: 358, h: 148, a: VR.tendencia.map((x) => x[0]), b: VR.tendencia.map((x) => x[1]), ejes: tendenciaEjes(true), fmt: (v) => mil(v), osc: true, rot: ['', ''], m: true, aria: tendenciaAriaCorta })}
    <div class="ley" style="margin-top: 6px"><span class="ley-i"><span class="ley-l"></span>Este año</span><span class="ley-i"><span class="ley-l" style="border-color: #8d8a80"></span>${W.mismas}</span></div>
  </div>` : ''}
</section>

<main class="m-cuerpo">
  <section aria-label="Indicadores de la semana">
    ${kpi('Comensales', num(V.comensales), `${delta(V.comensales, V.comensalesAntes)} contra ${V.comensalesAntes} la semana anterior`)}
    ${kpi('Gasto por comensal', pesos(V.ticket), `${delta(V.ticket, V.ticketAntes)} contra ${pesos(V.ticketAntes)}. En mesas, sin IVA`)}
    ${kpi('Cuentas', num(V.cuentas), `${pesos(V.ticketCuenta)} por cuenta. ${V.cortesias} cuentas en $0`)}
    ${kpi('Propinas', pesos(V.propinas), `${(V.propinas / V.neto * 100).toFixed(1)}% de la venta neta, aparte`)}
    ${kpi('Descuentos y cortesías', pesos(V.descuentos), `${(V.descuentos / V.bruto * 100).toFixed(1)}% de la venta antes de descuentos`, true)}
  </section>

  <section class="m-sec" aria-label="Venta por día">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Venta por día</h2></div>
    <p class="m-p">${T.dia}</p>
    <div>
      ${V.dias.map((d, i) => dia(d, i === V.dias.length - 1)).join('\n      ')}
    </div>
    <div class="ley" style="color: ${C.muted}"><span class="ley-i"><span class="sw" style="background: ${C.r5}"></span>Esta semana</span><span class="ley-i"><span class="m-d-ley"></span>El mismo día de 2025</span></div>
  </section>

  <section class="m-sec" aria-label="Qué movió la venta">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Qué movió la venta</h2></div>
    <p class="m-p">${T.puente}</p>
    ${puente()}
    <div class="ley" style="color: ${C.muted}"><span class="ley-i"><span class="sw" style="background: ${C.r5}"></span>Sumó</span><span class="ley-i"><span class="sw" style="background: ${C.ladrillo}"></span>Restó</span></div>
  </section>

  <section class="m-sec" aria-label="Cuándo se vende">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Cuándo se vende</h2></div>
    <p class="m-p">${T.hora}</p>
    ${calor({ m: true })}
    <p class="m-nota">Por hora en que se abrió la cuenta. Abajo, miles de pesos por hora en la semana.</p>
  </section>

  <section class="m-sec" aria-label="Líneas de negocio">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Líneas de negocio</h2></div>
    <p class="m-p">${T.linea}</p>
    ${lineasNegocio()}
  </section>

  <section class="m-sec" aria-label="El vino">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">El vino</h2></div>
    <p class="m-p">${T.vino}</p>
    <div>
      ${vinos.map((x, i) => vino(x, i === vinos.length - 1)).join('\n      ')}
    </div>
  </section>

  <section class="m-sec" aria-label="Lo más vendido">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Lo más vendido</h2></div>
    <div class="m-chips" role="group" aria-label="Filtrar productos"><button class="m-chip m-chip-on" type="button" aria-pressed="true">Todo</button><button class="m-chip" type="button">Restaurante</button><button class="m-chip" type="button">Tours</button><button class="m-chip" type="button">Tienda</button></div>
    <p class="m-p">${T.prod}</p>
    <div>
      ${top.map((p, i) => prod(p, i, i === top.length - 1)).join('\n      ')}
    </div>
    <a class="enl m-enl" href="#productos">Ver los 32 productos</a>
  </section>

  <section aria-label="Quién vino y cómo pagó" style="border-top: 1px solid ${C.raya2}">
    ${acordeon('Con y sin reservación', T.quien, `${conSinReserva()}<a class="enl m-enl" href="#reservas">Ver las reservaciones de esas fechas</a>`, { abierto: true })}
    ${acordeon('Gasto por persona', T.gasto, `${gastoPorLlegada()}<p class="m-nota">Cuentas de Parrot ligadas a su visita en OpenTable por mesa y hora; sin IVA.</p>`)}
    ${acordeon('Mejores clientes', 'Héctor Sample gastó $7,626 en 3 visitas, en los últimos 90 días.', `${tablaClientes()}<a class="enl m-enl" href="#clientes">Ver los 10</a>`)}
    ${acordeon('Formas de pago', 'El 58% se pagó con tarjeta de crédito y el 19% en efectivo.', formasDePago(), { ultimo: true })}
  </section>

  <footer class="m-sec" style="gap: 6px" aria-label="Cómo se cuenta">${DEFS.map((d) => `<p class="m-nota">${d}</p>`).join('')}<p class="m-nota">Parrot, leído hace 12 min.</p></footer>
</main>
${pieM('ventas')}
</div>`;

export const meta = { archivo: 'Ventas-movil', titulo: 'Ventas, móvil', w: 390 };
