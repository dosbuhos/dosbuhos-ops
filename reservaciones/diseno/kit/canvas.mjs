// Turns each mock-up module into a Design-canvas artboard (.dc.html): class styles are inlined, the page basics and the
// table "place" rules stay in <helmet>, and a plain copy is written next to it to compare against the class-based preview.
//   node canvas.mjs <module>:<file-stem> ...     e.g.  node canvas.mjs reservas-d:Main ventas-d:Ventas-escritorio
import { writeFileSync, mkdirSync } from 'node:fs';
import juice from 'juice';
import { load } from 'cheerio';
import { CSS as KIT } from './src/kit.mjs';

const RAIZ = '/home/claude/pulso-canvas/project';
const FUENTES = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;display=swap';
// Page basics and what belongs to a place in a table (tables.md): these are not inlined.
const HELMET = `body{margin:0}
*{box-sizing:border-box}
h1,h2,h3,p{margin:0}
button{font:inherit;cursor:pointer}
a{color:inherit;text-decoration:none}
svg{flex:none}
.t{border-collapse:separate;border-spacing:0;overflow:clip}
.t tbody tr:last-child th,.t tbody tr:last-child td{border-bottom:0!important}
.t th:last-child,.t td:last-child{padding-right:0!important}`;
const FUERA = [/^body\b/, /^\*/, /^h1\b/, /^button\b/, /^a\b/, /^table\b/, /^svg\b/, /^\.t tbody tr:last-child/, /^\.t \.u\b/];
const limpiar = (css) => css.split('}').map((r) => r.trim()).filter((r) => r && !FUERA.some((x) => x.test(r))).map((r) => `${r}}`).join('\n').replace(/"/g, "'");

mkdirSync(RAIZ, { recursive: true }); mkdirSync('out', { recursive: true });
for (const arg of process.argv.slice(2)) {
  const [mod, stem] = arg.split(':'), p = await import(`./src/${mod}.mjs?${Date.now()}`);
  const css = limpiar(KIT + p.css);
  let cuerpo = juice(`<style>${css}</style>${p.html}`, { removeStyleTags: true, preserveMediaQueries: false, preserveFontFaces: false, applyWidthAttributes: false, applyHeightAttributes: false, applyAttributesTableElements: false, inlinePseudoElements: false, xmlMode: false });
  const $ = load(cuerpo, null, false);
  $('[class]').each((_, e) => { const c = ($(e).attr('class') || '').split(/\s+/); if (c.includes('t') && e.tagName === 'table') $(e).attr('class', 't'); else $(e).removeAttr('class'); });
  cuerpo = $.html().replace(/&quot;/g, "'").trim();
  if (/\{\{/.test(cuerpo)) throw new Error(`${stem}: a "{{" in the markup`);
  if (/<style|<script|class="(?!t")/.test(cuerpo)) throw new Error(`${stem}: leftover style, script or class`);
  const dc = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${p.meta.titulo}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="${FUENTES}">
<style>
${HELMET}
</style>
</helmet>
${cuerpo}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${p.meta.w},"height":__ALTO__}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
  writeFileSync(`${RAIZ}/${stem}.dc.html`, dc);
  // the same markup as a plain page, with the local fonts, to measure and compare
  const local = `@font-face { font-family: "Archivo"; src: url(fonts/archivo-latin-standard-normal.woff2) format("woff2-variations"); font-weight: 100 900; font-stretch: 62% 125%; unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Archivo"; src: url(fonts/archivo-latin-ext-standard-normal.woff2) format("woff2-variations"); font-weight: 100 900; font-stretch: 62% 125%; unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+2113,U+2C60-2C7F,U+A720-A7FF; }
@font-face { font-family: "Bodoni Moda"; src: url(fonts/bodoni-moda-latin-standard-normal.woff2) format("woff2-variations"); font-weight: 400 900; unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family: "Bodoni Moda"; src: url(fonts/bodoni-moda-latin-ext-standard-normal.woff2) format("woff2-variations"); font-weight: 400 900; unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+2113,U+2C60-2C7F,U+A720-A7FF; }`;
  writeFileSync(`out/dc-${stem}.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${p.meta.titulo}</title><style>${local}\n${HELMET}</style></head><body>${cuerpo}</body></html>`);
  console.log(stem, 'dc', dc.length, 'bytes; elementos', $('*').length);
}
