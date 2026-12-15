// Bundles the kit's own template code for the browser: the app paints with the code that drew the frames, so a screen
// cannot drift from its mock-up by being typed again. Today the bundle is every reference frame on the kit's sample
// (../app/muestra.js); ../comparar/app.mjs opens each one in the app's shell and compares it with ../ref.
//   node empaca.mjs        needs ../unido/conjuntos.json, which UNIDO=1 node build-u.mjs writes next to pulso.css
// DISENO=<path to reservaciones/diseno/> when the kit is run from a copy outside the repo.
import { createRequire } from 'node:module';
import { readFileSync, statSync, mkdirSync } from 'node:fs';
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
await esbuild.build({ stdin: { contents: entrada, resolveDir: `${KIT}navegador`, sourcefile: 'entrada.mjs', loader: 'js' }, bundle: true, format: 'esm', platform: 'browser', target: 'es2020', outfile: `${APP}muestra.js`, legalComments: 'none', logLevel: 'warning',
  // the kit picks its single-stylesheet path by this variable; juice and cheerio (Node only) are never called on that path
  define: { 'process.env.UNIDO': '"1"' }, alias: { juice: `${KIT}navegador/vacio.mjs`, cheerio: `${KIT}navegador/vacio.mjs`, 'pulso-conjuntos': `${DISENO}unido/conjuntos.json` },
  plugins: [{ name: 'unido', setup(b) { b.onResolve({ filter: /unido\.mjs$/ }, () => ({ path: `${KIT}navegador/unido-nav.mjs` })); } }] });
console.log(`app/muestra.js: ${roots.length + 2} marcos, ${statSync(`${APP}muestra.js`).size} bytes`);
