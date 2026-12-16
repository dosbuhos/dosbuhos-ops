// Ventas, desktop: the hybrid Eric asked for on 15 Dec. The first proposal's dark header (the number, the two
// comparisons and twelve weeks) over the final version's report sheet, which then starts at the indicators.
import { C, IC, pesos, lineas } from './kit.mjs';
import { V } from './datos.mjs';
import { barra } from './comun.mjs';
import { css as cssV1, mil } from './ventas-d.mjs';
import { cssHb, enLinea, BEIGE } from './hibrido-d.mjs';
import { TEMA, IC as IC2 } from '../u/base.mjs';
import { cssPc, hojaResumen } from '../u/v-pc.mjs';
import { DEFS } from '../u/v-partes.mjs';
import { W, PERIODO, ANIO_ANTES, tituloV, leidoV, heroeNota, climaIcono, climaLinea, comparaciones, hayTendencia, tendenciaTitulo, tendenciaEjes, tendenciaAriaCorta } from '../u/v-dice.mjs';

const T = BEIGE, pc = (a, b) => Math.round(((a - b) / b) * 100);
const hoja = enLinea(hojaResumen(T, { heroe: false }), cssPc(T));
const VISTAS = ['Resumen', 'Productos y vino', 'Horas', 'Huéspedes', 'Pagos'];

export const bandaV = (vista) => `<section class="banda"><div class="banda-in">
  <div class="hb-nav">
    <nav class="hb-vistas" aria-label="Vistas">${VISTAS.map((v) => `<a class="hb-v${v === vista ? ' hb-v-on' : ''}" href="#${v}"${v === vista ? ' aria-current="page"' : ''}>${v}</a>`).join('')}</nav>
    <div class="hb-acc"><span class="hb-eti">Comparar con</span><div class="hb-segd" role="group" aria-label="Con qué comparar"><button class="hb-segd-b hb-segd-on" type="button" aria-pressed="true">${W.LaAntes}</button><button class="hb-segd-b" type="button">${W.Misma}</button></div><button class="hb-b" type="button" style="background: transparent">${IC2.descargar(16)}Descargar</button></div>
  </div>
  <div class="b1">
    <div>
      <div class="clima">${(IC[climaIcono] || IC2.calendario)(18)}<span>${climaLinea}</span></div>
      <div class="titulo"><h1 class="titulo-t bodoni">${tituloV}</h1><div class="nav-p"><button class="titulo-b" type="button" aria-label="${W.ir[0]}">${IC.izq(20)}</button><button class="titulo-b" type="button" aria-label="${W.ir[1]}">${IC.der(20)}</button></div></div>
    </div>
    <div class="per">
      <div class="per-s" role="group" aria-label="Periodo">${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(([k, t]) => `<button class="per-b${k === PERIODO ? ' per-on' : ''}" type="button"${k === PERIODO ? ' aria-pressed="true"' : ''}>${t}</button>`).join('')}</div>
      <button class="per-h" type="button">${W.Esta}</button>
    </div>
  </div>
  <div class="b2">
    <div class="izq">
      <div>
        <div class="heroe-n cif">${pesos(V.neto)}</div>
        <div class="heroe-t">${W.heroe}</div>
        <p class="heroe-s">${heroeNota}</p>
      </div>
      ${comparaciones.length ? `<div class="comp">
        ${comparaciones.map(([p, t]) => `<div class="comp-f"><span class="comp-d cif tab">${p < 0 ? IC.baja(11) : IC.sube(11)}${Math.abs(p)}%</span><span>${t}</span></div>`).join('\n        ')}
      </div>` : ''}
    </div>
    ${hayTendencia ? `<div class="pulso">
      <div class="pulso-c"><span class="pulso-t">${tendenciaTitulo}</span>
        <div class="ley"><span class="ley-i"><span class="ley-l"></span>Este año</span><span class="ley-i"><span class="ley-l" style="border-color: #8d8a80"></span>${W.mismas}</span></div>
      </div>
      ${lineas({ w: 800, h: 214, a: V.tendencia.map((x) => x[0]), b: V.tendencia.map((x) => x[1]), ejes: tendenciaEjes(false), fmt: (v) => mil(v), osc: true, rot: ['', `en ${ANIO_ANTES}`], aria: tendenciaAriaCorta })}
    </div>` : ''}
  </div>
</div></section>`;

export const css = cssV1 + cssHb + `
.hb-eti { font-size: 13px; color: ${C.tenue}; }
.hb-pie { font-size: 13px; color: ${C.muted}; max-width: 980px; padding: 0 4px; }
`;

export const html = `<div class="pg">
${barra('ventas', { nota: leidoV, nueva: false })}

${bandaV('Resumen')}

<main class="cuerpo" style="padding-bottom: 48px; gap: 16px">
${hoja}
<p class="hb-pie">${DEFS}</p>
</main>
</div>`;

export const meta = { archivo: 'Hibrido-ventas', titulo: 'Ventas, híbrido', w: 1440, pagina: true };
