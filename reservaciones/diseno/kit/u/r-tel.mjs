// Reservas on the phone, final version: Hoy (service), the booking sheet, the pre-shift brief.
import { IC, esc, cssBase, cssCromo, barraTel, navTel, chip } from './base.mjs';
import { cssR, comoVa, leyendaPulso, elPulso, tarjeta, ficha, breve, urgentes, tranquilas, enMesa, atendidas, vivas, hoy, LIBRES } from './r-partes.mjs';
import { de, elegidaTel, avance } from './r-datos.mjs';
import { DiaLargo, climaTxt, climaIc } from '../src/dia.mjs';
import { normalSon, lista } from '../src/dice.mjs';

const cssTel = (T, w) => cssBase(T) + cssCromo(T) + cssR(T) + `
.tel { width: ${w}px; }
.p-cab { padding: 18px 16px 18px; display: flex; flex-direction: column; gap: 14px; }
.p-tit { font-size: 27px; line-height: 1.1; }
.p-dia { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; }
.p-dia-t { font-size: 24px; line-height: 1.15; padding-top: 6px; }
.p-dia-b { display: flex; flex: none; margin: -2px -10px 0 0; }
.p-clima { display: flex; align-items: center; gap: 7px; margin-top: 4px; }
.p-va { display: flex; flex-direction: column; gap: 9px; }
.p-pulso { display: flex; flex-direction: column; gap: 6px; }
.p-brief { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 10px 12px 10px 14px; border: 1px solid ${T.raya2}; border-radius: 12px; background: ${T.hoja}; }
.p-brief-t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.p-lista { background: ${T.hoja}; border-top: 1px solid ${T.raya}; }
.p-pest { padding: 2px 16px 0; }
.p-pest .pest-a { min-height: 46px; align-items: center; padding: 0; }
.p-herr { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px 4px; }
.p-herr .seg-b { min-height: 44px; }
.p-sub { display: flex; align-items: center; gap: 4px; min-height: 52px; padding: 0 8px 0 4px; }
.p-sub-t { flex: 1; font-size: 17px; font-weight: 650; color: ${T.papel}; }
.p-sub .ib { color: ${T.papel}; }
.p-doc { background: ${T.hoja}; padding: 20px 16px 24px; display: flex; flex-direction: column; gap: 16px; }
.fondo { position: relative; height: 150px; overflow: hidden; }
.velo { position: absolute; inset: 0; background: ${T.velo}; }
.hj { position: relative; margin-top: -22px; background: ${T.hoja}; border-radius: 20px 20px 0 0; padding: 8px 16px 28px; box-shadow: ${T.sombra}; }
.asa { width: 40px; height: 4px; border-radius: 2px; background: ${T.raya2}; margin: 0 auto 4px; display: block; }
.hj-x { display: flex; justify-content: flex-end; margin: -4px -10px -6px 0; }
`;
const alcance = (T) => barraTel(T, ['Día', 'Semana', 'Meses'], 'Día', 'Qué días ver');
const cabecera = (T, w) => `<section class="p-cab" aria-label="Cómo va el día">
    <div>
      <div class="p-dia"><h1 class="dsp p-dia-t">Sábado 19 de diciembre</h1><div class="p-dia-b"><button class="ib" type="button" aria-label="Día anterior">${IC.izq(22)}</button><button class="ib" type="button" aria-label="Día siguiente">${IC.der(22)}</button></div></div>
      <p class="sm mut p-clima"><span class="hoy-p">hoy</span>${IC.sol(16)}<span>24° y despejado. Servicio hasta las 18:00.</span></p>
    </div>
    <div class="p-va">
      ${comoVa()}
      <p class="dice"><b class="ink">${hoy.enMesa}</b> están en mesa. Faltan <b class="ink">${avance.porLlegar}</b> con reservación y unas ${avance.sinReserva} sin reservar. Siguiente llegada: <b class="ink">13:30</b>.</p>
      <p class="dice"><b class="ink">Mesas libres ahora:</b> ${LIBRES.length ? lista(LIBRES.map((x) => x[0])) : 'ninguna'}.</p>
    </div>
    <div class="p-pulso">
      <span class="eti">Llegadas cada media hora</span>
      ${elPulso(T, { w: w - 32, h: 112, cada: 2 })}
      ${leyendaPulso(T)}
    </div>
    <a class="p-brief" href="#resumen">${IC.hoja(22)}<span class="p-brief-t"><span class="neg">Resumen de servicio</span><span class="sm mut">1 alergia, 3 celebran, 3 mesas de 6 o más</span></span>${IC.der(20)}</a>
  </section>`;

export const marcos = {
  hoy: (T, { w = 390 } = {}) => ({ titulo: 'Reservas, hoy', w, css: cssTel(T, w), html: `<div class="pg tel">
${alcance(T)}
<main>
  ${cabecera(T, w)}
  <section class="p-lista" aria-label="Reservaciones de hoy">
    <nav class="pest p-pest" aria-label="Estado"><a class="pest-a pest-on" href="#porllegar" aria-current="true">Por llegar<span class="pest-n tab">${urgentes.length + tranquilas.length}</span></a><a class="pest-a" href="#enmesa">En mesa<span class="pest-n tab">${enMesa.length}</span></a><a class="pest-a" href="#atendidas">Atendidas<span class="pest-n tab">${atendidas.length}</span></a></nav>
    <div class="p-herr"><div class="fila-bt"><button class="bt" type="button" style="padding: 0; width: 44px" aria-label="Buscar huésped">${IC.lupa(19)}</button><button class="bt" type="button">${IC.filtro(18)}Filtrar</button></div><div class="seg" role="group" aria-label="Cómo verlas"><button class="seg-b seg-on" type="button" aria-pressed="true">${IC.lista(17)}Lista</button><button class="seg-b" type="button">${IC.mesas(17)}Mesas</button></div></div>
    <div class="gh"><h2 class="gh-t t-mal">Por resolver<span class="gh-n tab">${urgentes.length}</span></h2><button class="bt bt-t" type="button" style="min-height: 44px; font-size: 13px">${IC.orden(16)}Ver por hora</button></div>
    <div role="list">
${urgentes.map((r) => tarjeta(T, r)).join('\n')}
    </div>
    <a class="otros" href="#semana">${IC.calendario(20)}<span class="otros-t"><span class="neg" style="color: ${T.tinta}">3 por resolver en otros días.</span> Mañana, 2 sin confirmar; más adelante, 3 grupos sin teléfono.</span>${IC.der(20)}</a>
    <div class="gh"><h2 class="gh-t">Confirmadas<span class="gh-n tab">${tranquilas.length}</span></h2></div>
    <div role="list">
${tranquilas.map((r, i) => tarjeta(T, r, { ultima: i === tranquilas.length - 1 })).join('\n')}
    </div>
    <div class="pie" style="border-top: 1px solid ${T.raya}"><span>Una cancelada hoy: 12:30 para 2, en la M3.</span><span>Reservaciones de OpenTable, leídas hace 2 min.</span></div>
  </section>
</main>
${navTel('reservas')}
</div>` }),

  ficha: (T, { w = 390, r = elegidaTel } = {}) => ({ titulo: 'Reservas, ficha de la reservación', w, css: cssTel(T, w), html: `<div class="pg tel">
<div class="fondo" aria-hidden="true">${alcance(T)}<div class="p-cab"${T.banda ? ` style="background: ${T.banda}; color: ${T.bandaT}"` : ''}><div><div class="dsp p-tit">${DiaLargo}</div><p class="sm mut p-clima"${T.banda ? ` style="color: ${T.bandaT2}"` : ''}>${IC[climaIc](16)}<span>${climaTxt}</span></p></div></div><span class="velo"></span></div>
<section class="hj" role="dialog" aria-label="Reservación de ${esc(r ? r.nombre : '')}">
  <span class="asa"></span>
  <div class="hj-x"><button class="ib" type="button" aria-label="Cerrar">${IC.equis(20)}</button></div>
  ${r ? ficha(T, r) : ''}
</section>
</div>` }),

  resumen: (T, { w = 390 } = {}) => ({ titulo: 'Reservas, resumen de servicio', w, css: cssTel(T, w), html: `<div class="pg tel">
<header class="bar p-sub"><button class="ib" type="button" aria-label="Volver a hoy">${IC.izq(22)}</button><span class="p-sub-t">Resumen de servicio</span><button class="ib" type="button" aria-label="Imprimir">${IC.imprimir(20)}</button></header>
<main class="p-doc">
  <div>
    <h1 class="dsp p-tit">${DiaLargo}</h1>
    <p class="sm mut p-clima">${IC[climaIc](16)}<span>${climaTxt}</span></p>
  </div>
  <div class="p-va">
    <div class="van"><span class="fig van-n">${hoy.esperadas}</span><span class="van-t">personas esperadas</span></div>
    <p class="dice">${hoy.reservadas} con reservación en ${vivas.length} mesas y unas ${hoy.sinReserva} sin reservación. ${normalSon}</p>
  </div>
  ${breve(T)}
  <div class="fila-bt"><button class="bt bt-p bt-x" type="button">${IC.chat(17)}Mandar al equipo</button><button class="bt bt-x" type="button">${IC.imprimir(17)}Imprimir</button></div>
  <p class="sm mut">Se arma solo con lo que hay en OpenTable: la ocasión, lo que pidió el huésped y las notas de la visita.</p>
</main>
${navTel('reservas')}
</div>` }),
};
