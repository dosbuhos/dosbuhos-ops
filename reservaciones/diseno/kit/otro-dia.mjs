// The kit's page code run on another day's data, in Node: for the mock-ups of states the sample Saturday cannot show (a
// day already served, a day ahead, a day nobody booked). The same trick empaca.mjs uses for the browser: the modules are
// bundled with the file of the sample day (datos-sabado.mjs) replaced by what the caller passes.
//   const { tel, pc } = await kitCon(datos, 'src/mz-dias.mjs', 'pasado');
// esbuild lives with the app's tools: from a copy of the kit outside the repo, DISENO=<path to reservaciones/diseno/>.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const KIT = new URL('.', import.meta.url).pathname, DISENO = process.env.DISENO || new URL('..', import.meta.url).pathname;
let esbuild; try { esbuild = createRequire(`${DISENO}../package.json`)('esbuild'); } catch { throw new Error('otro-dia.mjs needs esbuild from the app: run with DISENO=<path to reservaciones/diseno/>'); }
// every name the sample exports is an input: what a day does not give is undefined
const NOMBRES = Object.keys(await import('./datos-sabado.mjs'));
/** The exports of one kit module (a path from the kit's root) evaluated on `datos`. `nombre` names the bundle in out/. */
export async function kitCon(datos, modulo, nombre) {
  const deFuera = { name: 'datos', setup(b) {
    b.onResolve({ filter: /datos-sabado\.mjs$/ }, () => ({ path: 'datos', namespace: 'pulso-datos' }));
    b.onLoad({ filter: /.*/, namespace: 'pulso-datos' }, () => ({ loader: 'js', contents: `const D = ${JSON.stringify(datos)};\n${NOMBRES.map((k) => (k === 'ms' ? "export const ms = (f, hhmm) => Date.parse(f + 'T' + hhmm + ':00-06:00');" : `export const ${k} = D.${k};`)).join('\n')}` })); } };
  // the registry of style sets (src/unido.mjs) stays one for the whole process: with UNIDO=1 the sets another day's page uses
  // are named in the same list as everyone else's, so build-u.mjs writes them into the one stylesheet
  const unRegistro = { name: 'registro', setup(b) { b.onResolve({ filter: /(^|\/)unido\.mjs$/ }, (a) => ({ path: pathToFileURL(resolve(a.resolveDir, a.path)).href, external: true })); } };
  const r = await esbuild.build({ entryPoints: [`${KIT}${modulo}`], bundle: true, platform: 'node', format: 'esm', packages: 'external', write: false, logLevel: 'warning', plugins: [deFuera, unRegistro] });
  mkdirSync(`${KIT}out`, { recursive: true }); const f = `${KIT}out/_kit-${nombre}.mjs`; writeFileSync(f, r.outputFiles[0].text);
  return import(`${pathToFileURL(f).href}?${Date.now()}`);
}
