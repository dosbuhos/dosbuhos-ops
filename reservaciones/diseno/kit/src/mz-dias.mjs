// Day states the sample Saturday cannot show (stage 1 of the rollout; for Eric's OK, not references): the next day with
// service when today has none, a day ahead, a day already served, and today with nothing booked. The page code runs
// here on another day's data (../otro-dia.mjs, ../dias-de-muestra.mjs): this file is evaluated once per day and exports
// that day's two pages, tel and pc.
//   pasado     the band says who came; one list in time order with what OpenTable ended up holding; what is still open
//              there is the thing to resolve. Nobody to call: the card's only button opens OpenTable.
//   adelante   the band says who is expected and what to get ready; the list has no "now"; unconfirmed is to resolve.
//              When today has no service the page opens here, and a line in the band says so.
//   hoy        drawn here only when nobody has booked: the approved band, a message where the list goes, nothing to
//              show in the card.
import { C, IC, TIPO, esc, pulso } from './kit.mjs';
import { barra } from './comun.mjs';
import { reservas as R1, vivas as V1, walkins, bins, hoy, porTipo } from './datos.mjs';
import { MODO, DiaLargo, diaNombre, SEM_C, fecha, cuantos, enCuantos, climaIc } from './dia.mjs';
import { lista, canceladas, nCanceladas, sinReservaVan, siguenEn, resumenTxt, unDiaNormal, hayNormal, esperadasPc, esperadasTel, tipoV } from './dice.mjs';
import { css as cssHD, bandaDia, navR, enLinea, filas, hoja } from './hibrido-d.mjs';
import { B, FR, corta } from './hib.mjs';
import { css as cssRM, html as htmlRM } from './reservas-m.mjs';
import { IC as IC2, barraTel, navTel } from '../u/base.mjs';
import { tarjeta } from '../u/r-partes.mjs';
import { reservas as R2, urgentes, elegida } from '../u/r-datos.mjs';
import { cssEst, msj } from './mz-partes.mjs';
import { DIA, HOY, CERRADO, SEMANA, CLIMA, VINIERON } from '../datos-sabado.mjs';

const PASADO = MODO === 'pasado', DE_HOY = MODO === 'hoy';
const personas = (rs) => rs.reduce((s, r) => s + r.personas, 0), porHora = (a, b) => a.t - b.t;
// Everyone who was expected, in time order. A cancelled booking is a line at the foot, as on today's page.
const todas1 = R1.filter((r) => r.estado !== 'cancelled').sort(porHora), todas2 = R2.filter((r) => r.estado !== 'cancelled').sort(porHora);
// today with bookings is the approved page: this module has nothing to draw then (tel and pc are null)
const APROBADA = DE_HOY && todas1.length > 0;
const con = (c) => todas1.filter((r) => r.st.c === c), vinieron = todas1.filter((r) => r.aqui), vivas1 = [...V1].sort(porHora);
const atendidas = con('atendida'), noLlegaron = con('nollego'), sinCerrar = con('sincerrar'), sinConf = con('sinconf'), confirmadas = con('confirmada');
const delDia = `del ${diaNombre}`, normal = (SEMANA.find((d) => d.fecha === DIA) || {}).normal;
// by what they came for: on a day already served, those who came, so the figures add up to the band's "con reservación"
// (with no arrival on record for anyone, the bookings themselves)
const tipos = PASADO && vinieron.length ? porTipo.map((x) => { const rs = vinieron.filter((r) => r.tipo === x.k); return { ...x, n: rs.length, p: personas(rs) }; }) : porTipo;

// ---- the week's days: the one on screen is lit, today keeps its name ----
const dias = SEMANA.map((d) => { const p = fecha(d.fecha), sel = d.fecha === DIA; return { rotulo: d.fecha === HOY ? `Hoy ${p.d}` : `${SEM_C[p.w]} ${p.d}`, sel, n: sel ? (PASADO ? (VINIERON ? VINIERON.conReserva : vinieron.length ? personas(vinieron) : personas(vivas1)) : hoy.reservadas) : d.res || 0 }; });
const maxDia = Math.max(1, ...dias.map((d) => d.n));
const climaLinea = !CLIMA ? '' : MODO === 'adelante' ? `Pronóstico: ${CLIMA.grados}° y ${CLIMA.cielo}${CLIMA.lluvia >= 30 ? `, ${CLIMA.lluvia}% de probabilidad de lluvia` : ''}.` : `${CLIMA.grados}° y ${CLIMA.cielo}.`;
const manana = Date.parse(`${DIA}T12:00:00Z`) - Date.parse(`${HOY}T12:00:00Z`) === 86400000;
const cerrado = CERRADO ? `Hoy no hay servicio. Abrimos ${manana ? `mañana, ${diaNombre}` : `el ${diaNombre}`}.` : '';

// ---- the band's figure and its four facts, in the approved header's own pattern: a figure, then what it is ----
// A day already served says who came by Parrot's count. A day Parrot did not count can only count its bookings, in the
// words today's page uses for it ("N personas en M reservaciones"), and says why.
const sinParrot = PASADO && !VINIERON;
const conRes = VINIERON ? VINIERON.conReserva : personas(vinieron), sinRes = VINIERON ? VINIERON.sinRest + VINIERON.sinTours : hoy.llegaronWalk;
const cifra = !PASADO ? hoy.esperadas : VINIERON ? VINIERON.total : personas(vivas1);
const rotulo = !PASADO ? `personas esperadas el ${diaNombre}` : sinParrot ? `${cifra === 1 ? 'persona' : 'personas'} en ${cuantos(vivas1.length, 'reservación', 'reservaciones')}` : cifra === 1 ? 'persona vino' : 'personas vinieron';
const dicePasado = sinParrot ? `Parrot no tiene el conteo de ese día: solo cuentan las reservaciones.${sinRes ? ` Sin reservación se ${sinRes === 1 ? 'anotó' : 'anotaron'} ${sinRes} en OpenTable.` : ''}`
  : `${conRes} con reservación y ${sinRes} sin reservación.${normal ? ` Un ${diaNombre} normal son ${normal}.` : ''}`;
const horas = [...new Set(vivas1.map((r) => Math.floor(r.t / 60)))].map((h) => ({ h, p: personas(vivas1.filter((r) => Math.floor(r.t / 60) === h)) })), fuerte = horas.reduce((a, x) => (!a || x.p > a.p ? x : a), null);
const primera = vivas1[0], grandes = vivas1.filter((r) => r.personas >= 6), mayor = grandes.reduce((a, r) => (!a || r.personas > a.personas ? r : a), null);
const datos = PASADO ? [
  [sinParrot ? 'Con llegada registrada' : 'Con reservación', conRes, enCuantos(vinieron.length, 'mesa', 'mesas')],
  ['Sin reservación', sinRes, VINIERON ? 'según Parrot' : sinRes ? 'anotadas en OpenTable' : 'ninguna anotada'],
  // these two count bookings, as the tabs under them do
  ['No llegaron', noLlegaron.length, noLlegaron.length ? `${noLlegaron.length === 1 ? 'reservación' : 'reservaciones'}, ${cuantos(personas(noLlegaron), 'persona', 'personas')}` : sinCerrar.length ? 'ninguna marcada' : 'llegaron todos'],
  ['Sin cerrar', sinCerrar.length, sinCerrar.length ? `${sinCerrar.length === 1 ? 'reservación' : 'reservaciones'} en OpenTable` : 'todo quedó cerrado'],
] : [
  ['Sin confirmar', sinConf.length, `de ${cuantos(vivas1.length, 'reservación', 'reservaciones')}`],
  ['Primera llegada', primera ? primera.hora : '–', primera ? cuantos(personas(vivas1.filter((r) => r.t === primera.t)), 'persona', 'personas') : 'nadie ha reservado'],
  ['Hora fuerte', fuerte ? `${fuerte.h}:00` : '–', fuerte ? cuantos(fuerte.p, 'persona', 'personas') : 'nadie ha reservado'],
  ['Mesas de 6 o más', grandes.length || '–', grandes.length ? `${grandes.length > 1 ? 'la mayor ' : ''}de ${mayor.personas} personas, a las ${mayor.hora}` : 'ninguna'],
];
// the chart: on a day already served, who came against who had booked (a no-show counts among those who did not)
const binsDia = PASADO ? bins.map((b) => { const rs = todas1.filter((r) => r.t >= b.a && r.t < b.a + 30), res = personas(rs.filter((r) => r.aqui)), falta = personas(rs.filter((r) => !r.aqui)), tot = res + falta + b.walk; return { ...b, res, falta, rotulo: tot >= 10 ? tot : '' }; }) : bins;
const tituloPulso = PASADO ? 'Llegadas cada media hora' : 'Reservaciones cada media hora';
const leyenda = [...(PASADO ? [[`background: ${C.papel}`, 'Llegó con reservación'], ['background: rgba(241,236,223,.42)', 'Llegó sin reservación'], [`border: 1.5px solid ${C.papel}`, 'Reservó, sin llegada registrada']] : [[`border: 1.5px solid ${C.papel}`, 'Reservó']]), ...(hayNormal ? [['background: rgba(241,236,223,.14)', unDiaNormal]] : [])]
  .map(([estilo, t]) => `<span class="ley-i"><span class="sw" style="${estilo}"></span>${t}</span>`).join('');

// ---- what is said under the list ----
const llegaronSin = !PASADO ? '' : VINIERON ? `Sin reservación, por Parrot: ${lista([[VINIERON.sinRest, `${cuantos(VINIERON.sinRest, 'persona', 'personas')} en mesas del restaurante`], [VINIERON.sinTours, `${cuantos(VINIERON.sinTours, 'boleto', 'boletos')} de visita guiada`]].filter(([n]) => n).map(([, t]) => t))}.`
  : walkins.length ? `Sin reservación llegaron ${cuantos(hoy.llegaronWalk, 'persona', 'personas')} en ${cuantos(walkins.length, 'mesa', 'mesas')}.` : '';
const vacio = msj({ icono: IC2.calendario(24), titulo: 'Sin reservaciones por ahora.', texto: 'Una reservación nueva tarda hasta 5 minutos en aparecer aquí.', boton: `${IC.mas(18)}Nueva reservación` });
const slug = (t) => t.toLowerCase().replace(/\s+/g, '-');

export const cssDias = `
.e-av { color: ${C.aviso}; }
.dz-nada { display: flex; align-items: flex-start; gap: 9px; padding: 4px 0 2px; font-size: 15px; line-height: 1.45; color: ${C.tinta2}; }
.dz-nada-i { flex: none; display: inline-flex; padding-top: 2px; color: ${C.ok}; }
`;

// ================= computer =================
const bandaPc = `<section class="banda"><div class="banda-in">
${navR('Día', 'lista')}  <div class="b1">
    <div>${cerrado ? `
      <div class="clima">${IC2.calendario(18)}<span>${cerrado}</span></div>` : ''}
      ${climaLinea ? `<div class="clima">${IC[climaIc](18)}<span>${climaLinea}</span></div>` : ''}
      <div class="titulo"><h1 class="titulo-t bodoni">${DiaLargo}</h1><button class="titulo-b" type="button" aria-label="Elegir otra fecha">${IC.abajo(20)}</button></div>
    </div>
    <div class="dias" role="group" aria-label="Días de esta semana">
      <button class="dias-f" type="button" aria-label="Semana anterior">${IC.izq(20)}</button>
      ${dias.map((d) => `<button class="dia${d.sel ? ' dia-on' : ''}" type="button"${d.sel ? ' aria-pressed="true"' : ''}><span class="dia-d">${d.rotulo}</span><span class="dia-n cif tab">${d.n}</span><span class="dia-b"><span class="dia-bi" style="width: ${Math.round((d.n / maxDia) * 100)}%"></span></span></button>`).join('\n      ')}
      <button class="dias-f" type="button" aria-label="Semana siguiente">${IC.der(20)}</button>
    </div>
  </div>
  <div class="b2">
    <div class="izq">
      <div class="heroe">
        <div class="heroe-n cif">${cifra}</div>
        <div><div class="heroe-t">${rotulo}</div><p class="heroe-s">${PASADO ? dicePasado : esperadasPc}</p></div>
      </div>
      <div class="marcha">
        ${datos.map(([e, v, u]) => `<div class="marcha-f"><span class="marcha-e">${e}</span><span class="marcha-v cif tab">${v} <span class="marcha-u">${u}</span></span></div>`).join('\n        ')}
      </div>
    </div>
    <div class="pulso">
      <div class="pulso-c"><span class="pulso-t">${tituloPulso}</span>
        <div class="ley">${leyenda}</div>
      </div>
      ${pulso({ w: 760, h: 186, bins: binsDia, ahoraMin: -1 })}
    </div>
  </div>
</div></section>`;

const tab = ([t, n], i) => `<a class="tab-a${i ? '' : ' tab-on'}" href="#${slug(t)}">${t}<span class="tab-n">${n}</span></a>`;
const pieF = (icono, t) => `
      <div class="pie-f"><span class="c-oi">${icono}</span><span>${t}</span></div>`;
const seccion = (titulo, tabs, cuerpo, pies) => `<section class="libro" aria-label="${titulo}">
    <div class="libro-c">
      <h2 class="h2 bodoni bodoni-t libro-t hb-tit">${titulo}</h2>
      <nav class="tabs" aria-label="Estado">${tabs.map(tab).join('')}</nav>
    </div>${cuerpo}${pies.length ? `
    <div class="pie-l">${pies.join('')}
    </div>` : ''}
  </section>`;
const listaPc = `
      <div class="tipos" role="group" aria-label="Filtrar por a qué vienen">
      ${tipos.map((x) => `<button class="tipo" type="button"><span class="sw" style="background: ${TIPO[x.k][1]}"></span><span class="tipo-n">${TIPO[x.k][0]}</span><span class="tipo-v tab">${tipoV(x)}</span></button>`).join('\n      ')}
      </div>
    <div class="caja"><div class="lista" role="list">
      <div class="l-cab hb-f" aria-hidden="true">${['Hora', 'Pers.', 'Huésped', 'Mesa', 'Viene a', 'Para tener en cuenta', 'Estado', ''].map((t, k) => `<div class="l-c k${k}">${t}</div>`).join('')}</div>
${filas(todas1)}
    </div></div>`;
const seccionOtro = seccion(`Reservaciones ${delDia}`, PASADO ? [['Todas', todas1.length], ['Atendidas', atendidas.length], ['No llegaron', noLlegaron.length], ['Sin cerrar', sinCerrar.length], ['Canceladas', nCanceladas]] : [['Todas', todas1.length], ['Sin confirmar', sinConf.length], ['Confirmadas', confirmadas.length], ['Canceladas', nCanceladas]],
  todas1.length ? listaPc : `\n    ${vacio.replace('<div class="es-msj"', '<div class="es-msj" style="padding-left: 0"').replace('Sin reservaciones por ahora.', PASADO ? 'No hubo reservaciones.' : 'Sin reservaciones por ahora.')}`,
  [llegaronSin ? pieF(IC.grupo(17), llegaronSin) : '', canceladas() ? pieF(IC.prohibido(17), canceladas()) : ''].filter(Boolean));
const seccionHoy = seccion('Reservaciones de hoy', [['Todas', 0], ['Por llegar', 0], ['En mesa', 0], ['Atendidas', 0], ['Canceladas', nCanceladas]], `\n    ${vacio.replace('<div class="es-msj"', '<div class="es-msj" style="padding-left: 0"')}`,
  [sinReservaVan ? pieF(IC.grupo(17), `${sinReservaVan}${siguenEn}`) : '', canceladas() ? pieF(IC.prohibido(17), canceladas()) : ''].filter(Boolean));
// the card of the booking to look at first; with nobody booked, the panel says there is nothing to resolve (today's words)
const panel = `<aside class="hb-panel" aria-label="${elegida ? `Reservación de ${esc(elegida.nombre)}` : 'Por resolver'}">
    <nav class="hb-pt" aria-label="Qué muestra el panel">${elegida
    ? `<a class="tab-a tab-on" href="#reservacion" aria-current="true">Reservación</a><a class="tab-a" href="#porresolver">Por resolver${urgentes.length ? `<span class="hb-n tab">${urgentes.length}</span>` : ''}</a>`
    : '<a class="tab-a" href="#reservacion">Reservación</a><a class="tab-a tab-on" href="#porresolver" aria-current="true">Por resolver</a>'}</nav>
    ${elegida ? hoja : `<div class="dz-nada"><span class="dz-nada-i">${IC.palomita(18)}</span><span>Nada por resolver hoy ni el resto de la semana.</span></div>`}
  </aside>`;
const paginaPc = (banda, sec) => `<div class="pg">
${barra('reservas')}

${banda}

<main class="cuerpo" style="padding-bottom: 48px">
<div class="dos" style="gap: 32px 36px">
  ${sec}

  ${panel}
</div>
</main>
</div>`;

// ================= phone =================
const bandaTel = `<section class="m-banda" aria-label="El día">
  <div>${cerrado ? `
    <div class="m-clima" style="margin-bottom: 4px">${IC2.calendario(17)}<span>${cerrado}</span></div>` : ''}
    ${climaLinea ? `<div class="m-clima">${IC[climaIc](17)}<span>${climaLinea}</span></div>` : ''}
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">${DiaLargo}</h1><button class="m-titulo-b" type="button" aria-label="Elegir otra fecha">${IC.abajo(22)}</button></div>
  </div>
  <div class="m-dias" role="group" aria-label="Días de esta semana">
    ${dias.map((d) => `<button class="m-dia${d.sel ? ' m-dia-on' : ''}" type="button"${d.sel ? ' aria-pressed="true"' : ''}><span class="m-dia-d">${d.rotulo}</span><span class="m-dia-n cif tab">${d.n}</span></button>`).join('\n    ')}
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${cifra}</div>
    <div><div class="m-heroe-t">${rotulo}</div><p class="m-heroe-s">${PASADO ? dicePasado : esperadasTel}</p></div>
  </div>
  <div>
    ${datos.map(([e, v, u], i) => `<div class="m-fila"${i === datos.length - 1 ? ' style="padding-bottom: 0"' : ''}><span>${e}</span><span class="m-fila-v cif tab">${v} <span class="m-fila-u">${u}</span></span></div>`).join('\n    ')}
  </div>
  <div>
    <div class="m-sub">${tituloPulso}</div>
    ${pulso({ w: 358, h: 164, bins: binsDia, ahoraMin: -1, compacto: true })}
    <div class="ley" style="margin-top: 8px">${leyenda}</div>
  </div>
</section>`;
const cartas = (rs) => `<div role="list">\n${rs.map((r, i) => tarjeta(B, { ...r, urge: null }, { ultima: i === rs.length - 1 })).join('\n')}\n</div>`;
const liga = (a, icono, titulo, mal, texto) => `<a class="p-brief" href="#${a}">${icono}<span class="p-brief-t"><span class="neg${mal ? ' t-mal' : ''}">${titulo}</span><span class="sm mut">${texto}</span></span>${IC2.der(20)}</a>`;
const ligas = [urgentes.length ? liga('porresolver', IC2.alerta(22), `Por resolver, ${urgentes.length}`, true, `${urgentes.length} ${PASADO ? 'sin cerrar' : 'sin confirmar'}`) : '', !PASADO && todas2.length ? liga('resumen', IC2.hoja(22), 'Resumen de servicio', false, resumenTxt) : ''].filter(Boolean);
const pest = (tabs) => `<nav class="pest p-pest" aria-label="Estado">${tabs.map(([t, n], i) => `<a class="pest-a${i ? '' : ' pest-on'}" href="#${slug(t)}"${i ? '' : ' aria-current="true"'}>${t}<span class="pest-n tab">${n}</span></a>`).join('')}</nav>`;
const pieTel = (xs) => (xs.length ? `
    <div class="pie" style="border-top: 1px solid ${B.raya}">${xs.map((t) => `<span>${t}</span>`).join('')}</div>` : '');
const cuerpoOtro = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Reservaciones ${delDia}">${ligas.length ? `
    <div style="padding: 14px 16px 2px; display: flex; flex-direction: column; gap: 10px">
      ${ligas.join('\n      ')}
    </div>` : ''}
    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Reservaciones ${delDia}</h2></div>
    ${pest(PASADO ? [['Todas', todas2.length], ['No llegaron', noLlegaron.length], ['Sin cerrar', sinCerrar.length]] : [['Todas', todas2.length], ['Sin confirmar', sinConf.length], ['Confirmadas', confirmadas.length]])}
    <div class="p-herr"><div class="fila-bt"><button class="bt" type="button" style="padding: 0; width: 44px" aria-label="Buscar huésped">${IC2.lupa(19)}</button><button class="bt" type="button">${IC2.filtro(18)}Filtrar</button></div><div class="seg" role="group" aria-label="Cómo verlas"><button class="seg-b seg-on" type="button" aria-pressed="true">${IC2.lista(17)}Lista</button><button class="seg-b" type="button">${IC2.mesas(17)}Mesas</button></div></div>
    ${todas2.length ? cartas(todas2) : vacio.replace('Sin reservaciones por ahora.', PASADO ? 'No hubo reservaciones.' : 'Sin reservaciones por ahora.')}${pieTel([llegaronSin, canceladas()].filter(Boolean))}
  </section>
</main></div>`;
const cuerpoHoy = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Reservaciones de hoy">
    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Reservaciones de hoy</h2></div>
    ${pest([['Todas', 0], ['Por llegar', 0], ['En mesa', 0]])}
    ${vacio}${pieTel([sinReservaVan, canceladas(' hoy')].filter(Boolean))}
  </section>
</main></div>`;
const estilos = FR.css + cssEst + cssDias;
const armar = (banda, cuerpo) => `<div class="pg movil">
${enLinea(barraTel(B, ['Día', 'Semana', 'Meses'], 'Día', 'Qué días ver'), FR.css)}
${banda}
${enLinea(cuerpo, estilos)}
${enLinea(navTel('reservas'), FR.css)}
</div>`;

export const tel = APROBADA ? null : { css: cssRM + cssEst + cssDias, html: armar(DE_HOY ? corta(htmlRM, '<section class="m-banda"') : bandaTel, DE_HOY ? cuerpoHoy : cuerpoOtro) };
export const pc = APROBADA ? null : { css: cssHD + cssEst + cssDias, html: paginaPc(DE_HOY ? bandaDia('lista') : bandaPc, DE_HOY ? seccionHoy : seccionOtro) };
/** Which of the four it is, as the frames are named: cerrado, adelante, pasado, vacio. Null on today with bookings. */
export const estado = APROBADA ? null : DE_HOY ? 'vacio' : PASADO ? 'pasado' : CERRADO ? 'cerrado' : 'adelante';
