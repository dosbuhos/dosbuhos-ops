// Bundles the kit's own template code for the browser: the app paints with the code that drew the frames, so a screen
// cannot drift from its mock-up by being typed again. Today the bundle is every reference frame on the kit's sample
// (../app/muestra.js); ../comparar/app.mjs opens each one in the app's shell and compares it with ../ref.
//   node empaca.mjs        needs ../unido/conjuntos.json, which UNIDO=1 node build-u.mjs writes next to pulso.css
// DISENO=<path to reservaciones/diseno/> when the kit is run from a copy outside the repo.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, statSync, mkdirSync } from 'node:fs';
const KIT = new URL('.', import.meta.url).pathname, DISENO = process.env.DISENO || new URL('..', import.meta.url).pathname, APP = `${DISENO}app/`;
const esbuild = createRequire(`${DISENO}../package.json`)('esbuild');
const { roots } = JSON.parse(readFileSync(`${KIT}cierre.json`, 'utf8')), marcos = JSON.parse(readFileSync(`${DISENO}ref/marcos.json`, 'utf8'));
const seccion = (a) => marcos.find((m) => m.marco === a).seccion;
// one import per page module, plus the two phone sheets only the final kit draws (wrapped as build-u.mjs wraps them)
const entrada = `${roots.map(([f], i) => `import * as p${i} from '../${f}';`).join('\n')}
import { marcos as RTEL } from '../u/r-tel.mjs'; import { TEMA } from '../u/base.mjs'; import { enLineaU } from '../src/unido.mjs';
const hoja = (n) => { const f = RTEL[n](TEMA.beige, {}); return '<div class="pg movil">' + enLineaU(f.html, f.css) + '</div>'; };
export const marcos = {
${roots.map(([, a], i) => `  ${JSON.stringify(a)}: { seccion: ${JSON.stringify(seccion(a))}, html: p${i}.html },`).join('\n')}
  'Hibrido-tel-ficha': { seccion: 'reservas', html: hoja('ficha') },
  'Hibrido-tel-resumen': { seccion: 'reservas', html: hoja('resumen') },
};
`;
mkdirSync(APP, { recursive: true });
const comun = { bundle: true, platform: 'browser', target: 'es2020', legalComments: 'none', logLevel: 'warning',
  // the kit picks its single-stylesheet path by this variable; juice and cheerio (Node only) are never called on that path
  define: { 'process.env.UNIDO': '"1"' }, alias: { juice: `${KIT}navegador/vacio.mjs`, cheerio: `${KIT}navegador/vacio.mjs`, 'pulso-conjuntos': `${DISENO}unido/conjuntos.json` } };
const unidoNav = { name: 'unido', setup(b) { b.onResolve({ filter: /unido\.mjs$/ }, () => ({ path: `${KIT}navegador/unido-nav.mjs` })); } };
await esbuild.build({ ...comun, stdin: { contents: entrada, resolveDir: `${KIT}navegador`, sourcefile: 'entrada.mjs', loader: 'js' }, format: 'esm', outfile: `${APP}muestra.js`, plugins: [unidoNav] });
console.log(`app/muestra.js: ${roots.length + 2} marcos, ${statSync(`${APP}muestra.js`).size} bytes`);

// The day page as code that runs again for each day's data (../app/dia.js): the same modules, bundled so that the file
// with the sample day (datos-sabado.mjs) is replaced by whatever the caller passes. construir(datos) returns the views.
// Until every hand-written value of the sample has moved into that file or become a rule (../mapa-reservas.md), only
// the rows follow the data.
const DATOS = ['DIA', 'HOY', 'CERRADO', 'VINIERON', 'AHORA', 'RESERVAS', 'WALKINS', 'MESAS', 'CLIMA', 'SEMANA', 'NORMAL', 'LEIDO', 'SELECCION', 'SELECCION_TEL', 'SEMANAS', 'PENDIENTES', 'YO', 'MENSAJES', 'MES', 'VENTAS', 'RESENAS', 'CONVERSACIONES', 'LISTA'];
const deFuera = { name: 'datos', setup(b) {
  b.onResolve({ filter: /datos-sabado\.mjs$/ }, () => ({ path: 'datos', namespace: 'pulso-datos' }));
  b.onLoad({ filter: /.*/, namespace: 'pulso-datos' }, () => ({ loader: 'js', contents: `${DATOS.map((k) => `export const ${k} = __DATOS.${k};`).join('\n')}\nexport const ms = (f, hhmm) => Date.parse(f + 'T' + hhmm + ':00-06:00');` })); } };
const entradaDia = `import { html as pc } from '../src/hibrido-d.mjs'; import { paginas, sinMarco } from '../src/hib.mjs'; import { paginas as PT } from '../src/mz-tel.mjs'; import { paginas as PM } from '../src/mz-mes.mjs'; import { paginas as PV } from '../src/mz-ven.mjs'; import { paginas as PR, sinMarco as SR } from '../src/mz-res.mjs'; import { paginas as PC } from '../src/mz-men.mjs'; import { hayResenas, hayConversaciones } from '../src/datos.mjs'; import { html as ventasPc } from '../src/hibrido-v.mjs'; import { hayVentas } from '../src/datos.mjs'; import { tel as otroTel, pc as otroPc, estado as otro } from '../src/mz-dias.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs'; import { TEMA } from '../u/base.mjs'; import { enLineaU } from '../src/unido.mjs';
const hoja = (n) => { const f = RTEL[n](TEMA.beige, {}); return '<div class="pg movil">' + enLineaU(f.html, f.css) + '</div>'; };
export const vistas = { 'Hibrido-reservas': pc, 'Hibrido-reservas-mesas': paginas['Hibrido-reservas-mesas'].html, 'Hibrido-tel-reservas': paginas['Hibrido-tel-reservas'].html, 'Hibrido-tel-ficha': hoja('ficha'), 'Hibrido-tel-resumen': hoja('resumen'),
  // the day page when the day is not a today with bookings (src/mz-dias.mjs); null on such a day, when the two above are the page
  'Dia-pc': otroPc && otroPc.html, 'Dia-tel': otroTel && otroTel.html,
  // the Semana page, when the data brings its two weeks (SEMANAS); null without them
  'Hibrido-reservas-semana': paginas['Hibrido-reservas-semana'] && paginas['Hibrido-reservas-semana'].html, 'Hibrido-tel-semana': PT['Hibrido-tel-semana'] && PT['Hibrido-tel-semana'].html,
  // the Meses page, when the data brings its month (MES); null without it
  'Hibrido-reservas-meses-2': PM['Hibrido-reservas-meses-2'] && PM['Hibrido-reservas-meses-2'].html, 'Hibrido-tel-meses-2': PM['Hibrido-tel-meses-2'] && PM['Hibrido-tel-meses-2'].html,
  // Ventas: the summary on the computer and the page on the phone, when the data brings a period's sales (VENTAS); null without them
  'Hibrido-ventas': hayVentas ? ventasPc : null, 'Hibrido-tel-ventas': hayVentas ? paginas['Hibrido-tel-ventas'].html : null,
  // the week's products and wine (computer)
  'Hibrido-ventas-productos': hayVentas ? paginas['Hibrido-ventas-productos'].html : null, 'Hibrido-tel-ventas-productos': hayVentas ? sinMarco['Hibrido-tel-ventas-productos'] : null,
  // the reports Horas and Huéspedes: the computer's from the frames (src/mz-ven.mjs), the phone's without one
  'Hibrido-ventas-horas': hayVentas ? PV['Hibrido-ventas-horas'].html : null, 'Hibrido-tel-ventas-horas': hayVentas ? sinMarco['Hibrido-tel-ventas-horas'] : null,
  'Hibrido-ventas-huespedes': hayVentas ? PV['Hibrido-ventas-huespedes'].html : null, 'Hibrido-tel-ventas-huespedes': hayVentas ? sinMarco['Hibrido-tel-ventas-huespedes'] : null,
  // Reseñas, when the data brings the period's reviews (RESENAS): the list with the review open, the report, and on the
  // phone the list, the review's sheet and the report (the last without a frame)
  'Hibrido-resenas': hayResenas ? PR['Hibrido-resenas'].html : null, 'Hibrido-resenas-dicen': hayResenas ? PR['Hibrido-resenas-dicen'].html : null,
  'Hibrido-tel-resenas': hayResenas ? PR['Hibrido-tel-resenas'].html : null, 'Hibrido-tel-resena': hayResenas ? PR['Hibrido-tel-resena'].html : null, 'Hibrido-tel-resenas-dicen': hayResenas ? SR['Hibrido-tel-resenas-dicen'] : null,
  // Mensajes, when the data brings the period's conversations (CONVERSACIONES): the inbox with the conversation open on
  // the computer; on the phone the list and the conversation's sheet
  'Hibrido-mensajes': hayConversaciones ? PC['Hibrido-mensajes'].html : null, 'Hibrido-tel-mensajes': hayConversaciones ? PC['Hibrido-tel-mensajes'].html : null,
  'Hibrido-tel-conversacion': hayConversaciones ? PC['Hibrido-tel-conversacion'].html : null,
  // Mensajes' Equipos and Tito (management), from the same data; the phone shows the same page with its tables sliding
  'Hibrido-mensajes-equipos': hayConversaciones ? PC['Hibrido-mensajes-equipos'].html : null, 'Hibrido-mensajes-tito': hayConversaciones ? PC['Hibrido-mensajes-tito'].html : null };
// which of those it is: cerrado, adelante, pasado or vacio; null when the approved page is the one to show
export const otroDia = otro;`;
const r = await esbuild.build({ ...comun, stdin: { contents: entradaDia, resolveDir: `${KIT}navegador`, sourcefile: 'dia.mjs', loader: 'js' }, format: 'iife', globalName: '__pulso', write: false, plugins: [unidoNav, deFuera] });
writeFileSync(`${APP}dia.js`, `// Generated by kit/empaca.mjs. Do not edit.\nexport function construir(__DATOS) {\n${r.outputFiles[0].text}\nreturn __pulso;\n}\n`);
const S = await import(`${KIT}datos-sabado.mjs`);
writeFileSync(`${APP}muestra-datos.json`, JSON.stringify(Object.fromEntries(DATOS.map((k) => [k, S[k]]))));
// the made-up days of the other-day frames, as data: what ../comparar/app.mjs feeds the page to compare it with them
{ const M = await import(`${KIT}dias-de-muestra.mjs`); for (const [k, d] of Object.entries(M)) writeFileSync(`${APP}otro-${k.replace('DIA_', '').toLowerCase()}.json`, JSON.stringify(d)); }
console.log(`app/dia.js: ${statSync(`${APP}dia.js`).size} bytes; app/muestra-datos.json: ${statSync(`${APP}muestra-datos.json`).size} bytes`);
