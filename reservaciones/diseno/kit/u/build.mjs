// Builds the local previews of the final version: node u/build.mjs <module>:<frame>[:oscuro][:<width>] ...
//   e.g. node u/build.mjs r-tel:hoy r-tel:hoy:oscuro r-tel:hoy::360  ->  out/u-r-tel-hoy.html, out/u-r-tel-hoy-oscuro.html, out/u-r-tel-hoy-360.html
import { writeFileSync, mkdirSync } from 'node:fs';
import { TEMA } from './base.mjs';
export const FUENTES = `
@font-face { font-family: "Archivo"; src: url(fonts/archivo-latin-standard-normal.woff2) format("woff2-variations"); font-weight: 100 900; font-stretch: 62% 125%; unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Archivo"; src: url(fonts/archivo-latin-ext-standard-normal.woff2) format("woff2-variations"); font-weight: 100 900; font-stretch: 62% 125%; unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+2113,U+2C60-2C7F,U+A720-A7FF; }
@font-face { font-family: "Bodoni Moda"; src: url(fonts/bodoni-moda-latin-standard-normal.woff2) format("woff2-variations"); font-weight: 400 900; unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Bodoni Moda"; src: url(fonts/bodoni-moda-latin-ext-standard-normal.woff2) format("woff2-variations"); font-weight: 400 900; unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+2113,U+2C60-2C7F,U+A720-A7FF; }
`;
export async function marco(arg) {
  const [mod, nombre, modo = '', ancho = ''] = arg.split(':'), m = await import(`./${mod}.mjs?${Date.now()}`), T = TEMA[modo] || TEMA.claro;
  const f = m.marcos[nombre](T, ancho ? { w: Number(ancho) } : {});
  return { ...f, T, archivo: `u-${mod}-${nombre}${TEMA[modo] && modo !== 'claro' ? `-${modo}` : ''}${ancho ? `-${ancho}` : ''}` };
}
if (process.argv[1].endsWith('build.mjs')) {
  mkdirSync('out', { recursive: true });
  for (const arg of process.argv.slice(2)) {
    const f = await marco(arg);
    writeFileSync(`out/${f.archivo}.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${f.titulo}</title><style>${FUENTES}body{margin:0;background:${f.T.pagina}}${f.css}</style></head><body>${f.html}</body></html>`);
    console.log(f.archivo, f.w);
  }
}
