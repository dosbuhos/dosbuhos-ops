// Reservas on the phone, the two pages the hybrid still lacked: Semana and Meses. One column, nothing scrolls sideways:
// a day is a card with its bar; the month is a five-column calendar (Wednesday to Sunday) that fits the screen.
import { C, IC, IC2, cssZf, enLinea } from './mz.mjs';
import { css as cssRM } from './reservas-m.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { cssPc as cssRpcF } from '../u/r-pc.mjs';
import { TEMA, barraTel, navTel } from '../u/base.mjs';
import { semanas, mes, mesTotales, ritmo, comoReservan, anticipacion, nPendientesDias } from '../u/r-datos.mjs';
import { tituloSemanas, heroesSemana, escalaSemanas, hayNormalSemanas, hayTardias, normalEnSemanas, contraNormal, diceDia, conEstimacion, pendientesTxt } from '../u/s-dice.mjs';
import { gancho } from './dia.mjs';

const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), pc = (a, b) => Math.round(((a - b) / b) * 100);
const cssT = `
.zt-sec { padding: 20px 16px 6px; display: flex; flex-direction: column; gap: 4px; }
.zt-h { font-size: 24px; line-height: 1.15; }
.zt-d { display: flex; flex-direction: column; gap: 7px; padding: 14px 16px 15px; border-top: 1px solid ${B.raya}; }
.zt-hoy { background: ${B.hoja2}; box-shadow: inset 3px 0 0 ${B.acento}; }
.zt-1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.zt-n { display: inline-flex; align-items: center; gap: 8px; }
.zt-v { font-size: 24px; line-height: 1; }
.zt-2 { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; font-size: 13px; color: ${B.tinta3}; }
.zt-cal { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1px; background: ${B.raya}; border-top: 1px solid ${B.raya}; border-bottom: 1px solid ${B.raya}; }
.zt-ch { background: ${B.hoja}; padding: 7px 0 6px; font-size: 13px; font-weight: 600; color: ${B.tinta3}; text-align: center; }
.zt-c { background: ${B.hoja}; padding: 7px 8px 9px; min-height: 74px; display: flex; flex-direction: column; gap: 4px; }
.zt-cn { display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: ${B.tinta2}; }
.zt-cv { font-size: 21px; line-height: 1.05; }
.zt-p { width: 7px; height: 7px; border-radius: 50%; display: block; }
.zt-blk { padding: 4px 16px 18px; }
`;
const cssF = FR.css + cssRpcF(B) + cssZf(B) + cssT, lin = (h) => enLinea(h, cssF);
const seg = (n, st, h = 12) => (n ? `<span class="db-s" style="flex: ${n} 1 0; height: ${h}px; ${st}"></span>` : '');
const barraDia = (x, escala = 100, h = 12) => `<div class="db" style="height: ${h}px"><div class="db-f" style="width: ${Math.min(100, (x.total / escala) * 100).toFixed(1)}%; height: ${h}px">${seg(x.res, `background: ${B.dato}`, h)}${seg(x.walk, `background: ${B.d[2]}`, h)}${seg(x.falta, `background: ${B.datoF}; box-shadow: inset 0 0 0 1.5px ${B.dato}`, h)}${seg(x.sinRes, `background: ${B.d[1]}`, h)}</div>${x.normal > 0 ? `<span class="db-n" style="left: ${Math.min(100, (x.normal / escala) * 100).toFixed(1)}%${h < 12 ? '; top: -3px; height: 13px; border-left-width: 1.5px' : ''}"></span>` : ''}</div>`;
const leyendaDe = (conNormal) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${B.dato}"></span>Llegó con reservación</span><span class="ley-i"><span class="sw" style="background: ${B.d[2]}"></span>Llegó sin reservación</span><span class="ley-i"><span class="sw" style="background: ${B.datoF}; box-shadow: inset 0 0 0 1.5px ${B.dato}"></span>Reservó y falta</span><span class="ley-i"><span class="sw" style="background: ${B.d[1]}"></span>Sin reservar, estimación</span>${conNormal ? `<span class="ley-i"><span style="width: 0; height: 14px; border-left: 2px solid ${B.tinta}; display: block; margin: 0 4px"></span>Un día normal</span>` : ''}</div>`, leyenda = leyendaDe(true);
const perM = (t, a, b) => `<div class="m-per"><button class="m-per-b" type="button" aria-label="${a}">${IC.izq(22)}</button><h1 class="m-titulo-t bodoni" style="text-align: center">${t}</h1><button class="m-per-b" type="button" aria-label="${b}">${IC.der(22)}</button></div>`;
const heroM = (n, t, s) => `<div class="m-heroe"><div class="m-heroe-n cif">${n}</div><div><div class="m-heroe-t">${t}</div><p class="m-heroe-s">${s}</p></div></div>`;
const cssPag = cssRM + `
.m-per { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin: 2px -10px 0; }
.m-per-b { flex: none; width: 44px; height: 44px; border: 0; background: transparent; color: ${C.papel}; display: grid; place-items: center; border-radius: 12px; }
`;

// ---------- Semana ----------
// a line with nothing to say is left out: no usual day to compare with, no weather on record
const diaT = (x) => { const dice = diceDia(x), contra = contraNormal(x), clima = x.clima ? `<span style="display: inline-flex; align-items: center; gap: 5px">${IC2[x.clima[0]](15)}${x.clima[1]}°, ${x.clima[2]}</span>` : '';
  return `<a class="zt-d${x.hoy ? ' zt-hoy' : ''}" href="#dia-${x.n}"${gancho('fecha', x.fecha)}>
    <span class="zt-1"><span class="zt-n"><span class="tit">${x.d} ${x.n}</span>${x.hoy ? '<span class="hoy-p">hoy</span>' : ''}</span><span><span class="fig zt-v">${x.total}</span> <span class="sm sec">${x.pasado ? 'atendidas' : 'esperadas'}</span></span></span>
    ${barraDia(x, escalaSemanas)}
    <span class="sec">${dice}</span>
    ${contra || clima ? `<span class="zt-2">${contra ? `<span>${contra[0].toUpperCase()}${contra.slice(1)}</span>` : '<span></span>'}${clima}</span>` : ''}
    ${x.mal ? `<span class="t-mal neg">${x.mal}</span>` : ''}
  </a>`; };
const May = (t) => t[0].toUpperCase() + t.slice(1);
const bandaSem = `<section class="m-banda" aria-label="Las dos semanas">
  <div>
    <div class="m-clima">${IC2.calendario(17)}<span>Miércoles a domingo.</span></div>
    ${perM(tituloSemanas, 'Dos semanas antes', 'Dos semanas después')}
  </div>
  ${heroesSemana.map((h) => heroM(h.n, h.tm, h.sm)).join('\n  ')}
</section>`;
const cuerpoSem = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Las dos semanas, día por día">
    ${nPendientesDias ? `<div style="padding: 14px 16px 2px">
      <a class="p-brief" href="#porresolver">${IC2.alerta(22)}<span class="p-brief-t"><span class="neg t-mal">Por resolver en otros días, ${nPendientesDias}</span><span class="sm mut">${pendientesTxt}</span></span>${IC2.der(20)}</a>
    </div>` : ''}
    ${semanas.map((s, n) => { const sub = [s.conRango ? May(s.rango) : '', n && conEstimacion(s) ? 'Lo reservado hasta hoy más lo que suele llegar sin reservar' : ''].filter(Boolean).join('. ');
      return `<div class="zt-sec"${n ? ` style="border-top: 1px solid ${B.raya}"` : ''}><h2 class="dsp zt-h">${s.titulo}</h2>${sub ? `<span class="sm mut">${sub}${n && conEstimacion(s) ? '.' : ''}</span>` : ''}${n ? '' : `<div style="padding-top: 6px">${leyendaDe(hayNormalSemanas)}</div>`}</div>
    ${s.dias.map(diaT).join('\n')}`; }).join('\n    ')}
    <div class="pie" style="border-top: 1px solid ${B.raya}"><span>${hayTardias ? 'Sin reservar: quienes suelen reservar todavía o llegar sin reservación, el promedio de los últimos seis de ese día de la semana.' : 'Sin reservar: el promedio de los últimos seis de ese día de la semana.'}</span>${hayNormalSemanas ? `<span>Un día normal: el promedio de ese día ${normalEnSemanas}.</span>` : ''}</div>
  </section>
</main></div>`;

// ---------- Meses ----------
const m = mesTotales, NOTA = { 24: 'Nochebuena', 31: 'Fin de año' }, HOY = 19;
const celda = (x) => { const hoy = x.n === HOY, mal = x.n === 30;
  return `<a class="zt-c" href="#dia-${x.n}"${hoy ? ` style="background: ${B.hoja2}; box-shadow: inset 0 0 0 2px ${B.acento}"` : ''}>
    <span class="zt-cn"><span class="tab neg" style="color: ${B.tinta}">${x.n}</span>${mal ? `<span class="zt-p" style="background: ${B.mal}"></span>` : NOTA[x.n] ? `<span class="zt-p" style="background: ${B.tinta3}"></span>` : ''}</span>
    <span class="fig zt-cv"${x.pasado || hoy ? '' : ` style="color: ${B.tinta2}"`}>${x.total}</span>
    ${barraDia(x, 100, 7)}
  </a>`; };
const tot = comoReservan.reduce((a, x) => a + x[1], 0), maxR = 110;
const barras = (filas, pct) => `<div>${filas.map(([e, v], i) => `<div class="bh-f"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="bh-1"><span>${e}</span><span class="neg tab">${pct(v)}%</span></div><span class="bh-b" style="width: ${pct(v)}%"></span></div>`).join('')}</div>`;
const bandaMes = `<section class="m-banda" aria-label="El mes">
  <div>
    <div class="m-clima">${IC2.calendario(17)}<span>${m.dias} días de servicio en el mes. Van 13.</span></div>
    ${perM('Diciembre de 2026', 'Mes anterior', 'Mes siguiente')}
  </div>
  ${heroM(m.hecho, 'personas atendidas hasta ayer', 'En 13 días de servicio. 209 llegaron con reservación, el 37%.')}
  ${heroM(m.cierre.toLocaleString('en-US'), 'esperadas al cierre del mes', `${Math.abs(pc(m.cierre, m.normal))}% ${m.cierre < m.normal ? 'abajo' : 'arriba'} de un mes normal.`)}
</section>`;
const cuerpoMes = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="El mes, día por día">
    <div class="zt-sec"><h2 class="dsp zt-h">Personas por día</h2><div style="padding: 6px 0 8px">${leyenda}</div></div>
    <div class="zt-cal">${['Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<span class="zt-ch">${d}</span>`).join('')}
      ${mes.flat().map(celda).join('\n      ')}
    </div>
    <div class="pie"><span><span class="neg t-mal">30, un grupo sin teléfono.</span> 24, Nochebuena. 31, Fin de año.</span><span>Toca un día para abrirlo.</span></div>
    <div class="zt-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zt-h">Lo que viene</h2><span class="sec">Navidad va 9% atrás de como iba hace un año a estas alturas; Año Nuevo va adelante.</span></div>
    <div class="zt-blk">${ritmo.slice(0, 5).map((x, i) => `<div class="rt-f"${i ? '' : ' style="border-top: 0"'}><div class="rt-1"><span><span class="neg">${x.s}</span>${x.nota ? `<span class="sm mut">, ${x.nota}</span>` : ''}</span><span class="sm"><span class="neg tab" style="font-size: 15px">${x.res}</span> y ${x.antes} hace un año</span></div><div class="rt-b"><span class="rt-s" style="width: ${((x.res / maxR) * 100).toFixed(1)}%"></span><span class="rt-t" style="left: ${((x.antes / maxR) * 100).toFixed(1)}%"></span></div></div>`).join('')}
      <div class="ley" style="padding-top: 6px"><span class="ley-i"><span class="sw" style="background: ${B.datoF}; box-shadow: inset 0 0 0 1.5px ${B.dato}"></span>Personas reservadas hoy</span><span class="ley-i"><span style="width: 0; height: 14px; border-left: 2px solid ${B.tinta}; display: block; margin: 0 4px"></span>Hace un año, a estas alturas</span></div>
    </div>
    <div class="zt-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zt-h">Cómo llegan</h2><span class="sm mut">Personas, últimos 90 días</span></div>
    <div class="zt-blk">${barras(comoReservan, (v) => Math.round((v / tot) * 100))}</div>
    <div class="zt-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zt-h">Con cuánta anticipación</h2><span class="sm mut">Reservaciones, últimos 90 días</span></div>
    <div class="zt-blk">${barras(anticipacion, (v) => v)}</div>
  </section>
</main></div>`;

const marco = (vista, bandaH, cuerpo) => `<div class="pg movil">
${lin(barraTel(B, ['Día', 'Semana', 'Meses'], vista, 'Qué días ver'))}
${bandaH}
${lin(cuerpo)}
${lin(navTel('reservas'))}
</div>`;
export const paginas = {
  'Hibrido-tel-semana': semanas.length ? { css: cssPag, html: marco('Semana', bandaSem, cuerpoSem), meta: { archivo: 'Hibrido-tel-semana', titulo: 'Reservas en teléfono, híbrido: semana', w: 390 } } : null,
  'Hibrido-tel-meses': { css: cssPag, html: marco('Meses', bandaMes, cuerpoMes), meta: { archivo: 'Hibrido-tel-meses', titulo: 'Reservas en teléfono, híbrido: meses', w: 390 } },
};
