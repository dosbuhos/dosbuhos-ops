// Builds the local previews (plain HTML with a stylesheet) of each mock-up. The canvas artboards are made from the same
// markup by canvas.mjs, with the styles inlined.
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CSS } from './src/kit.mjs';
const FUENTES = `
@font-face { font-family: "Archivo"; src: url(fonts/archivo-latin-standard-normal.woff2) format("woff2-variations"); font-weight: 100 900; font-stretch: 62% 125%; unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Archivo"; src: url(fonts/archivo-latin-ext-standard-normal.woff2) format("woff2-variations"); font-weight: 100 900; font-stretch: 62% 125%; unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+2113,U+2C60-2C7F,U+A720-A7FF; }
@font-face { font-family: "Bodoni Moda"; src: url(fonts/bodoni-moda-latin-standard-normal.woff2) format("woff2-variations"); font-weight: 400 900; unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Bodoni Moda"; src: url(fonts/bodoni-moda-latin-ext-standard-normal.woff2) format("woff2-variations"); font-weight: 400 900; unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+2113,U+2C60-2C7F,U+A720-A7FF; }
`;
// The canvas keeps these three table rules in its <helmet> with !important (canvas.mjs). The previews carry the same ones
// last, so a preview and its canvas frame are the same picture down to the line under a table's last row.
const LIENZO = `
.t{border-collapse:separate;border-spacing:0;overflow:clip}
.t tbody tr:last-child th,.t tbody tr:last-child td{border-bottom:0!important}
.t th:last-child,.t td:last-child{padding-right:0!important}`;
/** One mock-up as a page: p is { css, html, meta: { titulo } }. */
export const documento = (p) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${p.meta.titulo}</title><style>${FUENTES}${CSS}${p.css}${LIENZO}</style></head><body>${p.html}</body></html>`;
// run as a script: node build.mjs <module> ...
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync('out', { recursive: true });
  for (const m of process.argv.slice(2)) {
    const p = await import(`./src/${m}.mjs?${Date.now()}`), doc = documento(p);
    writeFileSync(`out/${p.meta.archivo}.html`, doc);
    console.log(p.meta.archivo, doc.length);
  }
}
