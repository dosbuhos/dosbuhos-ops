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

const T = BEIGE, pc = (a, b) => Math.round(((a - b) / b) * 100);
const hoja = enLinea(hojaResumen(T, { heroe: false }), cssPc(T));
const VISTAS = ['Resumen', 'Productos y vino', 'Horas', 'Huéspedes', 'Pagos'];

export const bandaV = (vista) => `<section class="banda"><div class="banda-in">
  <div class="hb-nav">
    <nav class="hb-vistas" aria-label="Vistas">${VISTAS.map((v) => `<a class="hb-v${v === vista ? ' hb-v-on' : ''}" href="#${v}"${v === vista ? ' aria-current="page"' : ''}>${v}</a>`).join('')}</nav>
    <div class="hb-acc"><span class="hb-eti">Comparar con</span><div class="hb-segd" role="group" aria-label="Con qué comparar"><button class="hb-segd-b hb-segd-on" type="button" aria-pressed="true">La semana anterior</button><button class="hb-segd-b" type="button">La misma de 2025</button></div><button class="hb-b" type="button" style="background: transparent">${IC2.descargar(16)}Descargar</button></div>
  </div>
  <div class="b1">
    <div>
      <div class="clima">${IC.sol(18)}<span>Semana soleada, de 19° a 25°. Cinco días de servicio, sin días festivos.</span></div>
      <div class="titulo"><h1 class="titulo-t bodoni">7 al 13 de diciembre</h1><div class="nav-p"><button class="titulo-b" type="button" aria-label="Semana anterior">${IC.izq(20)}</button><button class="titulo-b" type="button" aria-label="Semana siguiente">${IC.der(20)}</button></div></div>
    </div>
    <div class="per">
      <div class="per-s" role="group" aria-label="Periodo"><button class="per-b" type="button">Día</button><button class="per-b per-on" type="button" aria-pressed="true">Semana</button><button class="per-b" type="button">Mes</button><button class="per-b" type="button">Año</button></div>
      <button class="per-h" type="button">Esta semana</button>
    </div>
  </div>
  <div class="b2">
    <div class="izq">
      <div>
        <div class="heroe-n cif">${pesos(V.neto)}</div>
        <div class="heroe-t">venta neta de la semana</div>
        <p class="heroe-s">Sin IVA. Con IVA, ${pesos(V.conIva)}.</p>
      </div>
      <div class="comp">
        <div class="comp-f"><span class="comp-d cif tab">${IC.sube(11)}${pc(V.neto, V.antes)}%</span><span>contra la semana anterior, ${pesos(V.antes)}</span></div>
        <div class="comp-f"><span class="comp-d cif tab">${IC.sube(11)}${pc(V.neto, V.anio)}%</span><span>contra la misma semana de 2025, ${pesos(V.anio)}</span></div>
      </div>
    </div>
    <div class="pulso">
      <div class="pulso-c"><span class="pulso-t">Venta neta, doce semanas</span>
        <div class="ley"><span class="ley-i"><span class="ley-l"></span>Este año</span><span class="ley-i"><span class="ley-l" style="border-color: #8d8a80"></span>Las mismas semanas de 2025</span></div>
      </div>
      ${lineas({ w: 800, h: 214, a: V.tendencia.map((x) => x[0]), b: V.tendencia.map((x) => x[1]), ejes: [[0, '21 sep'], [3, '12 oct'], [6, '2 nov'], [9, '23 nov'], [11, '7 dic']], fmt: (v) => mil(v), osc: true, rot: ['', 'en 2025'] })}
    </div>
  </div>
</div></section>`;

export const css = cssV1 + cssHb + `
.hb-eti { font-size: 13px; color: ${C.tenue}; }
.hb-pie { font-size: 13px; color: ${C.muted}; max-width: 980px; padding: 0 4px; }
`;

export const html = `<div class="pg">
${barra('ventas', { nota: 'Parrot, leído hace 6 min', nueva: false })}

${bandaV('Resumen')}

<main class="cuerpo" style="padding-bottom: 48px; gap: 16px">
${hoja}
<p class="hb-pie">${DEFS}</p>
</main>
</div>`;

export const meta = { archivo: 'Hibrido-ventas', titulo: 'Ventas, híbrido', w: 1440, pagina: true };
