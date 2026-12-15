// Reservas, Meses, second take (Eric, 15 Dec: "not sure that calendar view is the most ideal... maybe you just show all the
// months, or a more consolidated view... I don't see myself really taking a look at that screen"). The 25 day cells with
// their small bars repeated Semana and asked nobody to do anything. This page answers three things instead: how the
// year is going (twelve months in the header), which weeks of this month are weak (five rows), and what is coming
// against a year ago (when to promote). Same sample as the rest.
import { C, IC, IC2, T, css, cssZf, enLinea, lin, hoja, heroe, marcha, banda, grafica, pilas, barra } from './mz.mjs';
import { navR } from './hibrido-d.mjs';
import { css as cssRM } from './reservas-m.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { marcos as RPC, cssPc as cssRpcF } from '../u/r-pc.mjs';
import { TEMA, barraTel, navTel } from '../u/base.mjs';
import { mes, mesTotales, ritmo, comoReservan, anticipacion } from '../u/r-datos.mjs';

const m = mesTotales, pc = (a, b) => Math.round(((a - b) / b) * 100), suma = (xs, f) => xs.reduce((s, x) => s + (f(x) || 0), 0);
// [month, people served, the same month of 2025 (kept since October 2025), still expected this month]
const ANIO = [['ene', 840], ['feb', 760], ['mar', 930], ['abr', 1000], ['may', 940], ['jun', 630], ['jul', 880], ['ago', 910], ['sep', 820], ['oct', 960, 720], ['nov', 1120, 980], ['dic', m.hecho, 990, m.cierre - m.hecho]];
const DIC25 = 990;
const NOTAS = ['', '', '', 'Navidad', 'Fin de año'], OJO = ['', '', '5 sin confirmar hoy', '', 'Un grupo sin teléfono'];
const semanas = mes.map((w, i) => { const hecho = suma(w, (x) => (x.pasado || x.n === 19 ? (x.res || 0) + (x.walk || 0) : 0)), total = suma(w, (x) => x.total), normal = suma(w, (x) => x.normal), reservadas = suma(w, (x) => (x.res || 0) + (x.falta || 0));
  return { i, rot: `${w[0].n} al ${w[4].n}${w[4].otro ? ` de ${w[4].otro}` : ''}`, hecho, falta: total - hecho, total, normal, reservadas, esta: w.some((x) => x.n === 19), pasada: w.every((x) => x.pasado), nota: NOTAS[i], ojo: OJO[i] }; });
const contra = (a, b) => (pc(a, b) === 0 ? 'igual que lo normal' : `${Math.abs(pc(a, b))}% ${a > b ? 'más' : 'menos'} que lo normal`);
const ESC = 290;
const barraSem = (x, X, h = 12) => `<div style="position: relative; height: ${h}px"><div style="display: flex; gap: 2px; height: ${h}px; width: ${((x.total / ESC) * 100).toFixed(1)}%">${x.hecho ? `<span style="flex: ${x.hecho} 1 0; border-radius: 3px; background: ${X.dato}"></span>` : ''}${x.falta ? `<span style="flex: ${x.falta} 1 0; border-radius: 3px; background: ${X.datoF}; box-shadow: inset 0 0 0 1.5px ${X.dato}"></span>` : ''}</div><span style="position: absolute; top: -4px; left: ${((x.normal / ESC) * 100).toFixed(1)}%; width: 0; height: ${h + 8}px; border-left: 2px solid ${X.tinta}"></span></div>`;
const leyendaSem = (X) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${X.dato}"></span>Atendidas</span><span class="ley-i"><span class="sw" style="background: ${X.datoF}; box-shadow: inset 0 0 0 1.5px ${X.dato}"></span>Esperadas: lo reservado más lo que suele llegar</span><span class="ley-i"><span style="width: 0; height: 14px; border-left: 2px solid ${X.tinta}; display: block; margin: 0 4px"></span>Una semana normal, ${semanas[0].normal}</span></div>`;
// weekdays so far this month against a normal one
const DIAS = ['Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((d, k) => { const xs = mes.map((w) => w[k]).filter((x) => x.pasado); return { d, v: Math.round(suma(xs, (x) => x.total) / xs.length), normal: xs[0].normal, n: xs.length }; });
const dias = (X) => `<div>${DIAS.map((x, i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e" style="width: 76px">${x.d}</span><span style="flex: 1; position: relative; height: 12px"><span class="zf-bar-b" style="width: ${((x.v / 84) * 100).toFixed(1)}%; background: ${X.dato}"></span><span style="position: absolute; top: -4px; left: ${((x.normal / 84) * 100).toFixed(1)}%; width: 0; height: 20px; border-left: 2px solid ${X.tinta}"></span></span><span class="zf-bar-v tab" style="width: 30px">${x.v}</span><span class="sm ${x.v < x.normal * 0.9 ? 't-mal neg' : 'mut'}" style="flex: none; width: 92px; text-align: right">${x.v === x.normal ? 'igual' : `${Math.abs(pc(x.v, x.normal))}% ${x.v > x.normal ? 'arriba' : 'abajo'}`}</span></div>`).join('')}</div>
<p class="sm mut">Promedio por día en lo que va del mes. La raya es un día normal de ese día de la semana.</p>`;
const maxR = 110;
const loQueViene = (n = 7) => `<div>${ritmo.slice(0, n).map((x, i) => `<div class="rt-f"${i ? '' : ' style="border-top: 0"'}><div class="rt-1"><span><span class="neg">${x.s}</span>${x.nota ? `<span class="sm mut">, ${x.nota}</span>` : ''}</span><span class="sm"><span class="neg tab" style="font-size: 15px">${x.res}</span> y ${x.antes} hace un año</span></div><div class="rt-b"><span class="rt-s" style="width: ${((x.res / maxR) * 100).toFixed(1)}%"></span><span class="rt-t" style="left: ${((x.antes / maxR) * 100).toFixed(1)}%"></span></div></div>`).join('')}</div>
<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}"></span>Personas reservadas hoy</span><span class="ley-i"><span style="width: 0; height: 14px; border-left: 2px solid ${T.tinta}; display: block; margin: 0 4px"></span>Las que había hace un año, a estas alturas</span></div>`;
const DICE = { semanas: 'La primera semana fue la floja. Navidad va 9% abajo de una semana normal y la de Fin de año, 17%.', viene: 'Navidad va 9% atrás de como iba hace un año; Año Nuevo va adelante. De mediados de enero en adelante casi no hay reservaciones: buen momento para una campaña.', dias: 'El sábado es el día que más pesa y es el que va abajo.' };

// ---------- computer ----------
const tablaSemanas = `<div class="desl"><table class="t" style="min-width: 860px">
  <thead><tr><th style="width: 15%">Semana</th><th class="n" style="width: 9%">Personas</th><th style="width: 30%; padding-left: 20px"></th><th style="width: 19%">Contra lo normal</th><th class="n" style="width: 11%">Con reservación</th><th style="width: 13%; padding-left: 16px">Para tener en cuenta</th><th class="u" style="width: 3%"></th></tr></thead>
  <tbody>${semanas.map((x) => `<tr${x.esta ? ` style="background: ${T.hoja2}"` : ''}><th><span class="neg">${x.rot}</span>${x.esta ? ' <span class="hoy-p" style="margin-left: 6px">esta</span>' : ''}${x.nota ? `<span class="sm mut" style="display: block">${x.nota}</span>` : ''}</th>
    <td class="n"><span class="fig" style="font-size: 19px">${x.total}</span><span class="sm mut" style="display: block">${x.pasada ? 'atendidas' : 'esperadas'}</span></td><td style="padding-left: 20px">${barraSem(x, T)}</td>
    <td class="${x.total < x.normal * 0.9 ? 't-mal neg' : ''}">${contra(x.total, x.normal)}</td><td class="n tab">${x.reservadas}</td><td style="padding-left: 16px"${x.ojo ? ' class="t-mal neg"' : ' class="mut"'}>${x.ojo || '–'}</td><td class="u" style="text-align: right; color: ${T.tinta3}">${IC2.der(18)}</td></tr>`).join('')}</tbody>
</table></div>
${leyendaSem(T)}`;
const h0 = RPC.meses(T).html, i0 = h0.indexOf('A qué hora llegan'), llegan = enLinea(h0.slice(h0.lastIndexOf('<section', i0), h0.indexOf('</section>', i0) + 10), cssRpcF(T));
const paso = `<div class="hb-paso"><button class="titulo-b" type="button" aria-label="Mes anterior">${IC.izq(20)}</button><button class="titulo-b" type="button" aria-label="Mes siguiente">${IC.der(20)}</button></div>`;
const anioSvg = (o) => pilas({ datos: ANIO.map(([e, a, ref, b], i) => ({ eje: e, a, b: b || 0, ref, hoy: i === 11, rot: o.rot ? o.rot(i, a, b) : a + (b || 0) })), rot: (d) => (typeof d.rot === 'number' ? d.rot.toLocaleString('en-US') : d.rot), aria: 'Personas atendidas por mes en 2026, con el mismo mes de 2025 de octubre a diciembre', ...o });
const bandaPc = banda({ nav: navR('Meses'), icono: IC2.calendario(18), linea: `${m.dias} días de servicio en el mes. Van 13.`, titulo: 'Diciembre de 2026', tituloExtra: paso, der: '<button class="hb-hoy" type="button">Este mes</button>', b2: `
    <div class="izq">
      ${heroe(m.hecho, 'personas atendidas hasta ayer', '209 llegaron con reservación, el 37%.')}
      ${marcha([['Al cierre, contra lo normal', m.cierre.toLocaleString('en-US'), `${Math.abs(pc(m.cierre, m.normal))}% abajo`], ['Diciembre de 2025', DIC25, `vamos ${pc(m.cierre, DIC25)}% arriba`], ['No llegaron', '9%', '11 de 118'], ['Cancelaron', 19, 'reservaciones']])}
    </div>
    ${grafica('Personas atendidas, doce meses', [[`background: ${C.papel}`, 'Atendidas'], ['background: rgba(241,236,223,.42)', 'Lo que falta del mes, estimación'], [`background: ${C.tinta}; height: 3px; width: 14px; border-radius: 2px; box-shadow: 0 0 0 1.5px ${C.papel}`, 'El mismo mes de 2025']], anioSvg({ ancho0: 30 }))}` });
const cuerpoPc = `<div class="z-hoja">
${hoja([
  [['1 1 100%', 'Las semanas de diciembre', `<p class="mod-p">${DICE.semanas}</p>${tablaSemanas}`]],
  [['8 1 640px', 'Lo que viene', `<p class="mod-p">${DICE.viene}</p>${enLinea(loQueViene(), cssRpcF(T))}`], ['4 1 320px', 'Qué días cargan el mes', `<p class="mod-p">${DICE.dias}</p>${dias(T)}`]],
])}
${llegan}
<p class="z-pie">Un mes y una semana normales: el promedio de los últimos tres meses. De 2025 hay personas por mes desde octubre. Toca una semana para abrirla.</p>
</div>`;

// ---------- phone ----------
const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), cssT = `
.zm-sec { padding: 20px 16px 6px; display: flex; flex-direction: column; gap: 4px; }
.zm-h { font-size: 24px; line-height: 1.15; }
.zm-d { display: flex; flex-direction: column; gap: 7px; padding: 14px 16px 15px; border-top: 1px solid ${B.raya}; }
.zm-1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.zm-v { font-size: 24px; line-height: 1; }
.zm-2 { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; font-size: 13px; color: ${B.tinta3}; }
.zm-blk { padding: 4px 16px 18px; }
`, linT = (h) => enLinea(h, FR.css + cssRpcF(B) + cssZf(B) + cssT);
const semT = (x) => `<a class="zm-d" href="#semana-${x.i}"${x.esta ? ` style="background: ${B.hoja2}; box-shadow: inset 3px 0 0 ${B.acento}"` : ''}>
    <span class="zm-1"><span style="display: inline-flex; align-items: center; gap: 8px"><span class="tit">${x.rot}</span>${x.esta ? '<span class="hoy-p">esta</span>' : ''}</span><span><span class="fig zm-v">${x.total}</span> <span class="sm sec">${x.pasada ? 'atendidas' : 'esperadas'}</span></span></span>
    ${barraSem(x, B)}
    <span class="zm-2"><span class="${x.total < x.normal * 0.9 ? 't-mal neg' : ''}">${contra(x.total, x.normal)[0].toUpperCase() + contra(x.total, x.normal).slice(1)}</span><span>${x.reservadas} con reservación</span></span>
    ${x.nota || x.ojo ? `<span class="zm-2">${x.nota ? `<span class="sec">${x.nota}</span>` : '<span></span>'}${x.ojo ? `<span class="t-mal neg">${x.ojo}</span>` : ''}</span>` : ''}
  </a>`;
const tot = comoReservan.reduce((a, x) => a + x[1], 0);
const barrasT = (filas, pct) => `<div>${filas.map(([e, v], i) => `<div class="bh-f"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="bh-1"><span>${e}</span><span class="neg tab">${pct(v)}%</span></div><span class="bh-b" style="width: ${pct(v)}%"></span></div>`).join('')}</div>`;
const perM = `<div class="m-per"><button class="m-per-b" type="button" aria-label="Mes anterior">${IC.izq(22)}</button><h1 class="m-titulo-t bodoni" style="text-align: center">Diciembre de 2026</h1><button class="m-per-b" type="button" aria-label="Mes siguiente">${IC.der(22)}</button></div>`;
const bandaTel = `<section class="m-banda" aria-label="El mes y el año">
  <div>
    <div class="m-clima">${IC2.calendario(17)}<span>${m.dias} días de servicio en el mes. Van 13.</span></div>
    ${perM}
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${m.hecho}</div>
    <div><div class="m-heroe-t">personas atendidas hasta ayer</div><p class="m-heroe-s">209 llegaron con reservación, el 37%.</p></div>
  </div>
  <div>
    <div class="m-fila"><span>Esperadas al cierre</span><span class="m-fila-v cif tab">${m.cierre.toLocaleString('en-US')} <span class="m-fila-u">${Math.abs(pc(m.cierre, m.normal))}% abajo de lo normal</span></span></div>
    <div class="m-fila" style="padding-bottom: 0"><span>Diciembre de 2025</span><span class="m-fila-v cif tab">${DIC25} <span class="m-fila-u">vamos ${pc(m.cierre, DIC25)}% arriba</span></span></div>
  </div>
  <div>
    <div class="m-sub">Personas atendidas, doce meses</div>
    ${anioSvg({ w: 358, h: 150, ancho0: 15, rot: (i, a, b) => (i === 5 ? a : i === 10 ? a.toLocaleString('en-US') : i === 11 ? (a + b).toLocaleString('en-US') : '') }).replace(/>(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)</g, (_, e) => `>${e[0].toUpperCase()}<`)}
    <div class="ley" style="margin-top: 8px"><span class="ley-i"><span class="sw" style="background: ${C.papel}"></span>Atendidas</span><span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.42)"></span>Lo que falta, estimación</span><span class="ley-i"><span class="sw" style="background: ${C.tinta}; height: 3px; width: 14px; border-radius: 2px; box-shadow: 0 0 0 1.5px ${C.papel}"></span>El mismo mes de 2025</span></div>
  </div>
</section>`;
const cuerpoTel = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="El mes, semana por semana, y lo que viene">
    <div class="zm-sec"><h2 class="dsp zm-h">Las semanas de diciembre</h2><span class="sec">${DICE.semanas}</span><div style="padding: 6px 0 8px">${leyendaSem(B)}</div></div>
    ${semanas.map(semT).join('\n')}
    <div class="zm-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zm-h">Lo que viene</h2><span class="sec">${DICE.viene}</span></div>
    <div class="zm-blk">${loQueViene(5)}</div>
    <div class="zm-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zm-h">Qué días cargan el mes</h2><span class="sec">${DICE.dias}</span></div>
    <div class="zm-blk">${dias(B)}</div>
    <div class="zm-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zm-h">Cómo llegan</h2><span class="sm mut">Personas, últimos 90 días</span></div>
    <div class="zm-blk">${barrasT(comoReservan, (v) => Math.round((v / tot) * 100))}</div>
    <div class="zm-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zm-h">Con cuánta anticipación</h2><span class="sm mut">Reservaciones, últimos 90 días</span></div>
    <div class="zm-blk">${barrasT(anticipacion, (v) => v)}</div>
    <div class="pie" style="border-top: 1px solid ${B.raya}"><span>Una semana normal: el promedio de los últimos tres meses.</span><span>De 2025 hay personas por mes desde octubre.</span></div>
  </section>
</main></div>`;
const cssPag = cssRM + `
.m-per { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin: 2px -10px 0; }
.m-per-b { flex: none; width: 44px; height: 44px; border: 0; background: transparent; color: ${C.papel}; display: grid; place-items: center; border-radius: 12px; }
`;
export const paginas = {
  'Hibrido-reservas-meses-2': { css, html: `<div class="pg">\n${barra('reservas')}\n\n${bandaPc}\n\n${cuerpoPc}\n</div>`, meta: { archivo: 'Hibrido-reservas-meses-2', titulo: 'Reservas, híbrido: meses, versión consolidada', w: 1440, pagina: true } },
  'Hibrido-tel-meses-2': { css: cssPag, html: `<div class="pg movil">
${linT(barraTel(B, ['Día', 'Semana', 'Meses'], 'Meses', 'Qué días ver'))}
${bandaTel}
${linT(cuerpoTel)}
${linT(navTel('reservas'))}
</div>`, meta: { archivo: 'Hibrido-tel-meses-2', titulo: 'Reservas en teléfono, híbrido: meses, versión consolidada', w: 390 } },
};
