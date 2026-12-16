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
import { elMes, comoReservan, anticipacion } from '../u/r-datos.mjs';
import { tituloMes, tituloSemanasMes, lineaMes, heroeMes, marchaMes, contraNormalMes, contraAnioMes, anioTitulo, anioRef, anioAria, anioConFalta, anioNotas, normalEs, diceSemanasMes, diceVieneMes, diceDiasMes, ritmoLeyenda, ritmoJunto, verVieneMes, verDiasMes, ventanaLlegan, ventanaAnticipacion } from '../u/m-dice.mjs';
import { gancho } from './dia.mjs';

// The month comes with the data (MES in datos-sabado.mjs, shaped in u/r-datos.mjs) and its words are rules (u/m-dice.mjs).
// Without a month there is no page: the pieces below are then built on an empty one and never shown.
const E = elMes || { semanas: [], dias: [], anioM: [], ritmo: [], tot: {} }, pc = (a, b) => Math.round(((a - b) / b) * 100);
const semanas = E.semanas, techo = (xs) => Math.ceil((Math.max(1, ...xs) * 1.1) / 10) * 10;
const contra = (a, b) => (pc(a, b) === 0 ? 'igual que lo normal' : `${Math.abs(pc(a, b))}% ${a > b ? 'más' : 'menos'} que lo normal`);
// the people the longest bar holds: a tenth more than the busiest week (or the usual one)
const ESC = techo(semanas.flatMap((x) => [x.total, x.normal])), normalSem = (semanas.find((x) => x.conNormal && x.completa) || {}).normal;
const barraSem = (x, X, h = 12) => `<div style="position: relative; height: ${h}px"><div style="display: flex; gap: 2px; height: ${h}px; width: ${((x.total / ESC) * 100).toFixed(1)}%">${x.hecho ? `<span style="flex: ${x.hecho} 1 0; border-radius: 3px; background: ${X.dato}"></span>` : ''}${x.falta ? `<span style="flex: ${x.falta} 1 0; border-radius: 3px; background: ${X.datoF}; box-shadow: inset 0 0 0 1.5px ${X.dato}"></span>` : ''}</div>${x.conNormal ? `<span style="position: absolute; top: -4px; left: ${((x.normal / ESC) * 100).toFixed(1)}%; width: 0; height: ${h + 8}px; border-left: 2px solid ${X.tinta}"></span>` : ''}</div>`;
const leyendaSem = (X) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${X.dato}"></span>Atendidas</span><span class="ley-i"><span class="sw" style="background: ${X.datoF}; box-shadow: inset 0 0 0 1.5px ${X.dato}"></span>Esperadas: lo reservado más lo que suele llegar</span>${normalSem ? `<span class="ley-i"><span style="width: 0; height: 14px; border-left: 2px solid ${X.tinta}; display: block; margin: 0 4px"></span>Una semana normal, ${normalSem}</span>` : ''}</div>`;
// weekdays so far this month against a normal one
const DIAS = E.dias, ESCD = Math.ceil(Math.max(1, ...DIAS.flatMap((x) => [x.v, x.normal])) * 1.07);
const dias = (X) => `<div>${DIAS.map((x, i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e" style="width: 76px">${x.d}</span><span style="flex: 1; position: relative; height: 12px"><span class="zf-bar-b" style="width: ${((x.v / ESCD) * 100).toFixed(1)}%; background: ${X.dato}"></span>${x.normal ? `<span style="position: absolute; top: -4px; left: ${((x.normal / ESCD) * 100).toFixed(1)}%; width: 0; height: 20px; border-left: 2px solid ${X.tinta}"></span>` : ''}</span><span class="zf-bar-v tab" style="width: 30px">${x.v}</span><span class="sm ${x.normal && x.v < x.normal * 0.9 ? 't-mal neg' : 'mut'}" style="flex: none; width: 92px; text-align: right">${!x.normal ? '' : x.v === x.normal ? 'igual' : `${Math.abs(pc(x.v, x.normal))}% ${x.v > x.normal ? 'arriba' : 'abajo'}`}</span></div>`).join('')}</div>
<p class="sm mut">Promedio por día en ${E.esteMes ? 'lo que va del mes' : 'el mes'}.${DIAS.some((x) => x.normal) ? ' La raya es un día normal de ese día de la semana.' : ''}</p>`;
const ritmo = E.ritmo, maxR = techo(ritmo.flatMap((x) => [x.res, x.ref || 0]));
const loQueViene = (n = 7) => `<div>${ritmo.slice(0, n).map((x, i) => `<div class="rt-f"${i ? '' : ' style="border-top: 0"'}><div class="rt-1"><span><span class="neg">${x.s}</span>${x.nota ? `<span class="sm mut">, ${x.nota}</span>` : ''}</span><span class="sm"><span class="neg tab" style="font-size: 15px">${x.res}</span>${ritmoJunto(x)}</span></div><div class="rt-b"><span class="rt-s" style="width: ${((x.res / maxR) * 100).toFixed(1)}%"></span>${x.ref != null ? `<span class="rt-t" style="left: ${((x.ref / maxR) * 100).toFixed(1)}%"></span>` : ''}</div></div>`).join('')}</div>
<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}"></span>Personas reservadas hoy</span>${ritmoLeyenda ? `<span class="ley-i"><span style="width: 0; height: 14px; border-left: 2px solid ${T.tinta}; display: block; margin: 0 4px"></span>${ritmoLeyenda}</span>` : ''}</div>`;
const DICE = { semanas: diceSemanasMes, viene: diceVieneMes, dias: diceDiasMes }, parrafo = (t) => (t ? `<p class="mod-p">${t}</p>` : '');

// ---------- computer ----------
const tablaSemanas = `<div class="desl"><table class="t" style="min-width: 860px">
  <thead><tr><th style="width: 15%">Semana</th><th class="n" style="width: 9%">Personas</th><th style="width: 30%; padding-left: 20px"></th><th style="width: 19%">Contra lo normal</th><th class="n" style="width: 11%">Con reservación</th><th style="width: 13%; padding-left: 16px">Para tener en cuenta</th><th class="u" style="width: 3%"></th></tr></thead>
  <tbody>${semanas.map((x) => `<tr${gancho('fecha', x.desde)}${x.esta ? ` style="background: ${T.hoja2}"` : ''}><th><span class="neg">${x.rot}</span>${x.esta ? ' <span class="hoy-p" style="margin-left: 6px">esta</span>' : ''}${x.nota ? `<span class="sm mut" style="display: block">${x.nota}</span>` : ''}</th>
    <td class="n"><span class="fig" style="font-size: 19px">${x.sinDatos ? '–' : x.total}</span><span class="sm mut" style="display: block">${x.sinDatos ? 'sin conteo' : x.pasada ? 'atendidas' : 'esperadas'}</span></td><td style="padding-left: 20px">${x.sinDatos ? '' : barraSem(x, T)}</td>
    <td class="${x.conNormal && x.total < x.normal * 0.9 ? 't-mal neg' : ''}">${x.conNormal ? contra(x.total, x.normal) : '–'}</td><td class="n tab">${x.reservadas}</td><td style="padding-left: 16px"${x.ojo ? ' class="t-mal neg"' : ' class="mut"'}>${x.ojo || '–'}</td><td class="u" style="text-align: right; color: ${T.tinta3}">${IC2.der(18)}</td></tr>`).join('')}</tbody>
</table></div>
${leyendaSem(T)}`;
const h0 = elMes ? RPC.meses(T).html : '', i0 = h0.indexOf('aria-label="Cómo llega la gente"'), llegan = i0 >= 0 ? enLinea(h0.slice(h0.lastIndexOf('<section', i0), h0.indexOf('</section>', i0) + 10), cssRpcF(T)) : '';
const paso = `<div class="hb-paso"><button class="titulo-b" type="button" aria-label="Mes anterior">${IC.izq(20)}</button><button class="titulo-b" type="button" aria-label="Mes siguiente">${IC.der(20)}</button></div>`;
// a month with no count has no column and a dash where its figure would be
const anioSvg = (o) => pilas({ datos: E.anioM.map((x) => ({ eje: x.eje, a: x.a, b: x.b, ref: x.ref, hoy: x.hoy, rot: x.sin ? '–' : x.a + x.b })), rot: (d) => (typeof d.rot === 'number' ? d.rot.toLocaleString('en-US') : d.rot), aria: anioAria, ...o });
const H = heroeMes || { n: '', t: '', s: '' };
const bandaPc = banda({ nav: navR('Meses'), icono: IC2.calendario(18), linea: lineaMes, titulo: tituloMes, tituloExtra: paso, der: '<button class="hb-hoy" type="button">Este mes</button>', b2: `
    <div class="izq">
      ${heroe(H.n, H.t, H.s)}
      ${marcha(marchaMes)}
    </div>
    ${grafica(anioTitulo, [[`background: ${C.papel}`, 'Atendidas'], ...(anioConFalta ? [['background: rgba(241,236,223,.42)', 'Lo que falta del mes, estimación']] : []), ...(anioRef ? [[`background: ${C.tinta}; height: 3px; width: 14px; border-radius: 2px; box-shadow: 0 0 0 1.5px ${C.papel}`, anioRef]] : [])], anioSvg({ ancho0: 30 }))}` });
const hayNormal = semanas.some((x) => x.conNormal);
const cuerpoPc = `<div class="z-hoja">
${hoja([
  [['1 1 100%', tituloSemanasMes, `${parrafo(DICE.semanas)}${tablaSemanas}`]],
  [...(verVieneMes ? [['8 1 640px', 'Lo que viene', `${parrafo(DICE.viene)}${enLinea(loQueViene(), cssRpcF(T))}`]] : []), ...(verDiasMes ? [['4 1 320px', 'Qué días cargan el mes', `${parrafo(DICE.dias)}${dias(T)}`]] : [])],
].filter((fila) => fila.length))}
${llegan}
<p class="z-pie">${[hayNormal ? `Un mes y una semana normales: ${normalEs}.` : '', ...anioNotas, 'Toca una semana para abrirla.'].filter(Boolean).join(' ')}</p>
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
const semT = (x) => `<a class="zm-d" href="#semana-${x.i}"${gancho('fecha', x.desde)}${x.esta ? ` style="background: ${B.hoja2}; box-shadow: inset 3px 0 0 ${B.acento}"` : ''}>
    <span class="zm-1"><span style="display: inline-flex; align-items: center; gap: 8px"><span class="tit">${x.rot}</span>${x.esta ? '<span class="hoy-p">esta</span>' : ''}</span><span><span class="fig zm-v">${x.sinDatos ? '–' : x.total}</span> <span class="sm sec">${x.sinDatos ? 'sin conteo' : x.pasada ? 'atendidas' : 'esperadas'}</span></span></span>
    ${x.sinDatos ? '' : barraSem(x, B)}
    <span class="zm-2"><span class="${x.conNormal && x.total < x.normal * 0.9 ? 't-mal neg' : ''}">${x.conNormal ? contra(x.total, x.normal)[0].toUpperCase() + contra(x.total, x.normal).slice(1) : ''}</span><span>${x.reservadas} con reservación</span></span>
    ${x.nota || x.ojo ? `<span class="zm-2">${x.nota ? `<span class="sec">${x.nota}</span>` : '<span></span>'}${x.ojo ? `<span class="t-mal neg">${x.ojo}</span>` : ''}</span>` : ''}
  </a>`;
const tot = comoReservan.reduce((a, x) => a + x[1], 0);
const barrasT = (filas, pct) => `<div>${filas.map(([e, v], i) => `<div class="bh-f"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="bh-1"><span>${e}</span><span class="neg tab">${pct(v)}%</span></div><span class="bh-b" style="width: ${pct(v)}%"></span></div>`).join('')}</div>`;
const perM = `<div class="m-per"><button class="m-per-b" type="button" aria-label="Mes anterior">${IC.izq(22)}</button><h1 class="m-titulo-t bodoni" style="text-align: center">${tituloMes}</h1><button class="m-per-b" type="button" aria-label="Mes siguiente">${IC.der(22)}</button></div>`;
// on the phone the header keeps two of the facts, and the year's chart is its columns alone: the approved frame prints
// no figure over them (the month's own are in the rows above it)
const filasTel = [contraNormalMes && [contraNormalMes[3], contraNormalMes[1], contraNormalMes[4]], contraAnioMes].filter(Boolean);
const bandaTel = `<section class="m-banda" aria-label="El mes y el año">
  <div>
    <div class="m-clima">${IC2.calendario(17)}<span>${lineaMes}</span></div>
    ${perM}
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${H.n}</div>
    <div><div class="m-heroe-t">${H.t}</div><p class="m-heroe-s">${H.s}</p></div>
  </div>
  ${filasTel.length ? `<div>
    ${filasTel.map(([e, v, u], i) => `<div class="m-fila"${i === filasTel.length - 1 ? ' style="padding-bottom: 0"' : ''}><span>${e}</span><span class="m-fila-v cif tab">${v} <span class="m-fila-u">${u}</span></span></div>`).join('\n    ')}
  </div>` : ''}
  <div>
    <div class="m-sub">${anioTitulo}</div>
    ${anioSvg({ w: 358, h: 150, ancho0: 15, rot: () => '' }).replace(/>(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)</g, (_, e) => `>${e[0].toUpperCase()}<`)}
    <div class="ley" style="margin-top: 8px"><span class="ley-i"><span class="sw" style="background: ${C.papel}"></span>Atendidas</span>${anioConFalta ? '<span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.42)"></span>Lo que falta, estimación</span>' : ''}${anioRef ? `<span class="ley-i"><span class="sw" style="background: ${C.tinta}; height: 3px; width: 14px; border-radius: 2px; box-shadow: 0 0 0 1.5px ${C.papel}"></span>${anioRef}</span>` : ''}</div>
  </div>
</section>`;
const cuerpoTel = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="El mes, semana por semana, y lo que viene">
    <div class="zm-sec"><h2 class="dsp zm-h">${tituloSemanasMes}</h2>${DICE.semanas ? `<span class="sec">${DICE.semanas}</span>` : ''}<div style="padding: 6px 0 8px">${leyendaSem(B)}</div></div>
    ${semanas.map(semT).join('\n')}
    ${verVieneMes ? `<div class="zm-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zm-h">Lo que viene</h2>${DICE.viene ? `<span class="sec">${DICE.viene}</span>` : ''}</div>
    <div class="zm-blk">${loQueViene(5)}</div>` : ''}
    ${verDiasMes ? `<div class="zm-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zm-h">Qué días cargan el mes</h2>${DICE.dias ? `<span class="sec">${DICE.dias}</span>` : ''}</div>
    <div class="zm-blk">${dias(B)}</div>` : ''}
    ${comoReservan.length ? `<div class="zm-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zm-h">Cómo llegan</h2><span class="sm mut">${ventanaLlegan}</span></div>
    <div class="zm-blk">${barrasT(comoReservan, (v) => Math.round((v / tot) * 100))}</div>` : ''}
    ${anticipacion.length ? `<div class="zm-sec" style="border-top: 1px solid ${B.raya}"><h2 class="dsp zm-h">Con cuánta anticipación</h2><span class="sm mut">${ventanaAnticipacion}</span></div>
    <div class="zm-blk">${barrasT(anticipacion, (v) => v)}</div>` : ''}
    <div class="pie" style="border-top: 1px solid ${B.raya}">${[hayNormal ? `Una semana normal: ${normalEs}.` : '', ...anioNotas].filter(Boolean).map((t) => `<span>${t}</span>`).join('')}</div>
  </section>
</main></div>`;
const cssPag = cssRM + `
.m-per { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin: 2px -10px 0; }
.m-per-b { flex: none; width: 44px; height: 44px; border: 0; background: transparent; color: ${C.papel}; display: grid; place-items: center; border-radius: 12px; }
`;
export const paginas = {
  'Hibrido-reservas-meses-2': elMes && { css, html: `<div class="pg">\n${barra('reservas')}\n\n${bandaPc}\n\n${cuerpoPc}\n</div>`, meta: { archivo: 'Hibrido-reservas-meses-2', titulo: 'Reservas, híbrido: meses, versión consolidada', w: 1440, pagina: true } },
  'Hibrido-tel-meses-2': elMes && { css: cssPag, html: `<div class="pg movil">
${linT(barraTel(B, ['Día', 'Semana', 'Meses'], 'Meses', 'Qué días ver'))}
${bandaTel}
${linT(cuerpoTel)}
${linT(navTel('reservas'))}
</div>`, meta: { archivo: 'Hibrido-tel-meses-2', titulo: 'Reservas en teléfono, híbrido: meses, versión consolidada', w: 390 } },
};
