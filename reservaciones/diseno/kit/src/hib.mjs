// The rest of the hybrid (Eric, 15 Dec): every page keeps the first proposal's dark header and beige ground, with the
// final version's content below it. Desktop: Mesas, Semana, Meses, Productos y vino. Phone: Reservas and Ventas.
import { C, IC } from './kit.mjs';
import { barra, barraM } from './comun.mjs';
import { AHORA, LS } from './datos.mjs';
import { reloj, cuantos } from './dia.mjs';
import { sinReservaVan, canceladas, porResolverTxt, resumenTxt } from './dice.mjs';
import { css as cssHD, bandaDia, navR, enLinea, BEIGE } from './hibrido-d.mjs';
import { css as cssHV, bandaV } from './hibrido-v.mjs';
import { css as cssRM, html as htmlRM } from './reservas-m.mjs';
import { css as cssVM, html as htmlVM } from './ventas-m.mjs';
import { marcos as RPC, cssPc as cssR } from '../u/r-pc.mjs';
import { marcos as VPC, cssPc as cssV } from '../u/v-pc.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { marcos as VTEL } from '../u/v-tel.mjs';
import { W, tituloV, enCursoNota } from '../u/v-dice.mjs';
import { TEMA, IC as IC2, barraTel, navTel } from '../u/base.mjs';
import { tarjeta, urgentes, enMesa, atendidas, vivas } from '../u/r-partes.mjs';
import { semanas, mesTotales } from '../u/r-datos.mjs';
import { tituloSemanas, heroesSemana } from '../u/s-dice.mjs';
import { DEFS } from '../u/v-partes.mjs';
import { leidoV } from '../u/v-dice.mjs';

const pc = (a, b) => Math.round(((a - b) / b) * 100);
// ---------- desktop: the final version's body, flat on beige, under the dark header ----------
const dos = (h) => h.slice(h.indexOf('<div class="d-dos">'), h.lastIndexOf('</div>'));
// the Lista / Mesas switch already sits on the dark header
const sinCambio = (h) => h.replace(/<div class="seg" role="group" aria-label="Cómo verlas">.*?<\/div>/s, '');
// The hybrid widens the final version's body: written as a rule for the single stylesheet, as a change to the inline text otherwise.
const cuerpoR = (k) => (process.env.UNIDO ? enLinea(sinCambio(dos(RPC[k](BEIGE).html)), `${cssR(BEIGE)}\n.d-dos { max-width: 1440px; padding: 32px 40px 48px; }`)
  : enLinea(sinCambio(dos(RPC[k](BEIGE).html)), cssR(BEIGE)).replace('max-width: 1366px', 'max-width: 1440px').replace('padding: 0 24px 40px', 'padding: 32px 40px 48px'));
const paso = (a, b) => `<div class="hb-paso"><button class="titulo-b" type="button" aria-label="${a}">${IC.izq(20)}</button><button class="titulo-b" type="button" aria-label="${b}">${IC.der(20)}</button></div>`;
const heroe = (n, t, s) => `<div class="heroe hb-h2"><div class="heroe-n cif">${n}</div><div><div class="heroe-t">${t}</div><p class="heroe-s">${s}</p></div></div>`;
const banda = (vista, clima, titulo, [a, b], volver, heroes) => `<section class="banda"><div class="banda-in">
${navR(vista)}
  <div class="b1">
    <div>
      <div class="clima">${IC2.calendario(18)}<span>${clima}</span></div>
      <div class="titulo"><h1 class="titulo-t bodoni">${titulo}</h1>${paso(a, b)}</div>
    </div>
    <button class="hb-hoy" type="button">${volver}</button>
  </div>
  <div class="b2">${heroes}</div>
</div></section>`;
const m = mesTotales;
// The week page needs its two weeks (SEMANAS in the day's data): without them there is no such page to build.
const bandaSemana = semanas.length ? banda('Semana', 'Miércoles a domingo. Cerrado lunes y martes.', tituloSemanas, ['Dos semanas antes', 'Dos semanas después'], 'Esta semana', heroesSemana.map((h) => heroe(h.n, h.t, h.s)).join('')) : '';
const bandaMeses = banda('Meses', '22 días de servicio en el mes. Van 13.', 'Diciembre de 2026', ['Mes anterior', 'Mes siguiente'], 'Este mes',
  heroe(m.hecho, 'personas atendidas hasta ayer', 'En 13 días de servicio. 209 llegaron con reservación, el 37%.')
  + heroe(m.cierre.toLocaleString('en-US'), 'personas esperadas al cierre del mes', `Con lo reservado y lo que suele llegar sin reservar: ${Math.abs(pc(m.cierre, m.normal))}% ${m.cierre < m.normal ? 'abajo' : 'arriba'} de un mes normal.`));
const paginaR = (b, k) => `<div class="pg">
${barra('reservas')}

${b}

${cuerpoR(k)}
</div>`;
const prod = VPC.productos(BEIGE).html, hojaProd = enLinea(prod.slice(prod.indexOf('<main class="v-hoja">'), prod.indexOf('</main>') + 7), cssV(BEIGE));

// ---------- phone ----------
export const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), FV = VTEL.resumen(B, { w: 390 });
export const corta = (h, a) => { const i = h.indexOf(a); return h.slice(i, h.indexOf('</section>', i) + 10); };
const pend = vivas.filter((r) => !r.aqui).sort((x, y) => x.t - y.t), ya = pend.filter((r) => r.t <= AHORA), luego = pend.filter((r) => r.t > AHORA);
const lim = (r) => ({ ...r, urge: null }), cartas = (rs) => `<div role="list">\n${rs.map((r, i) => tarjeta(B, lim(r), { ultima: i === rs.length - 1 })).join('\n')}\n</div>`;
const personas = (rs) => rs.reduce((s, r) => s + r.personas, 0);
// The list for the tab on screen and the visit type picked (LS in ./datos.mjs); with neither, the whole list as drawn.
const tTipo = (rs) => (LS.tipo ? rs.filter((r) => r.tipo === LS.tipo) : rs);
const tYa = tTipo(ya), tLuego = tTipo(luego), tEnMesa = tTipo(enMesa), tAtendidas = tTipo(atendidas);
const grupoTel = (t, n, rs, primero) => `    <div class="gh"${primero ? '' : ''}><h2 class="gh-t">${t}<span class="gh-n tab">${n}</span></h2></div>
    ${cartas(rs)}`;
export const cuerpoTel = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Reservaciones de hoy">
    <div style="padding: 14px 16px 2px; display: flex; flex-direction: column; gap: 10px">
      ${urgentes.length ? `<a class="p-brief" href="#porresolver">${IC2.alerta(22)}<span class="p-brief-t"><span class="neg t-mal">Por resolver, ${urgentes.length}</span><span class="sm mut">${porResolverTxt}</span></span>${IC2.der(20)}</a>
      ` : ''}<a class="p-brief" href="#resumen">${IC2.hoja(22)}<span class="p-brief-t"><span class="neg">Resumen de servicio</span><span class="sm mut">${resumenTxt}</span></span>${IC2.der(20)}</a>
    </div>
    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Reservaciones de hoy</h2></div>
    <nav class="pest p-pest" aria-label="Estado">${[['Todas', 'todas', tTipo(vivas).length], ['Por llegar', 'porllegar', tYa.length + tLuego.length], ['En mesa', 'enmesa', tEnMesa.length]].map(([t, h, n]) => `<a class="pest-a${t === LS.pestana ? ' pest-on' : ''}" href="#${h}"${t === LS.pestana ? ' aria-current="true"' : ''}>${t}<span class="pest-n tab">${n}</span></a>`).join('')}</nav>
    <div class="p-herr"><div class="fila-bt"><button class="bt" type="button" style="padding: 0; width: 44px" aria-label="Buscar huésped">${IC2.lupa(19)}</button><button class="bt" type="button">${IC2.filtro(18)}Filtrar</button></div><div class="seg" role="group" aria-label="Cómo verlas"><button class="seg-b seg-on" type="button" aria-pressed="true">${IC2.lista(17)}Lista</button><button class="seg-b" type="button">${IC2.mesas(17)}Mesas</button></div></div>
${LS.pestana === 'En mesa' ? grupoTel('En mesa', tEnMesa.length ? `${tEnMesa.length} con reservación, ${cuantos(personas(tEnMesa), 'persona', 'personas')}` : 'Nadie en mesa con reservación', tEnMesa, true)
  : LS.pestana === 'Atendidas' ? grupoTel('Ya atendidas', tAtendidas.length ? `${cuantos(tAtendidas.length, 'grupo', 'grupos')}, ${cuantos(personas(tAtendidas), 'persona', 'personas')}` : 'Nadie todavía', tAtendidas, true)
  : `    ${cartas(tYa)}
    <div style="display: flex; align-items: center; gap: 8px; padding: 9px 16px 8px; font-size: 13.5px; font-weight: 650; border-bottom: 1px solid ${B.raya}"><span style="color: ${C.luna}; display: inline-flex">${IC.luna(15)}</span><span>Ahora, ${reloj}</span><span style="flex: 1; border-top: 1.5px solid ${C.luna}"></span></div>
    ${cartas(tLuego)}${LS.pestana === 'Por llegar' ? '' : `
${grupoTel('En mesa', `${tEnMesa.length} con reservación, ${cuantos(personas(tEnMesa), 'persona', 'personas')}`, tEnMesa)}
    <div style="padding: 0 16px; border-top: 1px solid ${B.raya}"><button class="br-pl" type="button" aria-expanded="false"><span class="br-plt">Ya atendidas</span><span class="br-n">${cuantos(tAtendidas.length, 'grupo', 'grupos')}, ${cuantos(personas(tAtendidas), 'persona', 'personas')}</span><span class="br-plc">${IC2.abajo(16)}</span></button></div>`}`}
    <div class="pie" style="border-top: 1px solid ${B.raya}">${sinReservaVan ? `<span>${sinReservaVan}</span>` : ''}${canceladas(' hoy') ? `<span>${canceladas(' hoy')}</span>` : ''}</div>
  </section>
</main></div>`;
const secV = FV.html.slice(FV.html.indexOf('<section class="p-sec" aria-label="Indicadores">'), FV.html.indexOf('</main>'));

// ---- Pages of the app that no frame was drawn for (they are not among the references) ----
// A report of Ventas on the phone: the bar, a short header (the way back to the summary, the report's name, the week
// and its arrows) instead of the summary's figure and chart, the report in one column, and the sections.
const FVP = VTEL.productos(B, { w: 390 }), FVH = VTEL.horas(B, { w: 390 }), FVU = VTEL.huespedes(B, { w: 390 });
const bandaInforme = (titulo) => `<section class="m-banda" aria-label="${titulo}" style="gap: 4px; padding: 6px 16px 12px">
  <a class="m-clima" href="#Resumen" style="align-self: flex-start; min-height: 44px; padding-right: 12px; color: inherit; text-decoration: none">${IC.izq(18)}<span>Resumen de la semana</span></a>
  <h1 class="m-titulo-t bodoni" style="text-align: left">${titulo}</h1>
  <div class="m-per" style="margin-top: 0"><button class="m-per-b" type="button" aria-label="${W.ir[0]}">${IC.izq(22)}</button><span class="m-heroe-t" style="margin: 0; text-align: center">${tituloV}</span><button class="m-per-b" type="button" aria-label="${W.ir[1]}">${IC.der(22)}</button></div>${enCursoNota ? `
  <p class="m-clima" style="justify-content: center; text-align: center">${enCursoNota}</p>` : ''}
</section>`;
export const paginas = {
  'Hibrido-reservas-mesas': { css: cssHD, html: paginaR(bandaDia('mesas'), 'mesas'), meta: { archivo: 'Hibrido-reservas-mesas', titulo: 'Reservas, híbrido: mesas', w: 1440, pagina: true } },
  'Hibrido-reservas-semana': semanas.length ? { css: cssHD, html: paginaR(bandaSemana, 'semana'), meta: { archivo: 'Hibrido-reservas-semana', titulo: 'Reservas, híbrido: semana', w: 1440, pagina: true } } : null,
  'Hibrido-reservas-meses': { css: cssHD, html: paginaR(bandaMeses, 'meses'), meta: { archivo: 'Hibrido-reservas-meses', titulo: 'Reservas, híbrido: meses', w: 1440, pagina: true } },
  'Hibrido-ventas-productos': { css: cssHV, html: `<div class="pg">
${barra('ventas', { nota: leidoV, nueva: false })}

${bandaV('Productos y vino')}

<main class="cuerpo" style="padding-bottom: 48px; gap: 16px">
${hojaProd}
<p class="hb-pie">${DEFS}</p>
</main>
</div>`, meta: { archivo: 'Hibrido-ventas-productos', titulo: 'Ventas, híbrido: productos y vino', w: 1440, pagina: true } },
  'Hibrido-tel-reservas': { css: cssRM, html: `<div class="pg movil">
${enLinea(barraTel(B, ['Día', 'Semana', 'Meses'], 'Día', 'Qué días ver'), FR.css)}
${corta(htmlRM, '<section class="m-banda"')}
${enLinea(cuerpoTel, FR.css)}
${enLinea(navTel('reservas'), FR.css)}
</div>`, meta: { archivo: 'Hibrido-tel-reservas', titulo: 'Reservas en teléfono, híbrido', w: 390 } },
  'Hibrido-tel-ventas': { css: cssVM, html: `<div class="pg movil">
${barraM({ nueva: false })}
${corta(htmlVM, '<section class="m-banda"')}
${enLinea(`<div class="pg tel"><main>${secV}</main></div>`, FV.css)}
${enLinea(navTel('ventas'), FV.css)}
</div>`, meta: { archivo: 'Hibrido-tel-ventas', titulo: 'Ventas en teléfono, híbrido', w: 390 } },
};

// Defined after the frames on purpose: the unified stylesheet numbers the kit's sets of styles in the order they are
// first used, and the frames' numbering must not move because a page without a frame came in.
export const sinMarco = {
  'Hibrido-tel-ventas-productos': `<div class="pg movil">
${barraM({ nueva: false })}
${bandaInforme('Productos y vino')}
${enLinea(FVP.html, FVP.css)}
${enLinea(navTel('ventas'), FV.css)}
</div>`,
  'Hibrido-tel-ventas-horas': `<div class="pg movil">
${barraM({ nueva: false })}
${bandaInforme('Horas')}
${enLinea(FVH.html, FVH.css)}
${enLinea(navTel('ventas'), FV.css)}
</div>`,
  'Hibrido-tel-ventas-huespedes': `<div class="pg movil">
${barraM({ nueva: false })}
${bandaInforme('Huéspedes')}
${enLinea(FVU.html, FVU.css)}
${enLinea(navTel('ventas'), FV.css)}
</div>`,
};
