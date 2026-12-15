// Final version: turns each frame into a Design-canvas artboard (.dc.html). Class styles are inlined, the page basics
// and the table "place" rules stay in <helmet>, and a plain copy is written beside it to compare with the preview.
//   node u/canvas.mjs <module>:<frame>[:oscuro]=<Stem> ...
import { writeFileSync, mkdirSync } from 'node:fs';
import juice from 'juice';
import { load } from 'cheerio';
import { marco, FUENTES as LOCALES } from './build.mjs';

const RAIZ = '/home/claude/pulso-canvas/project';
const FUENTES = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;display=swap';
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

mkdirSync(RAIZ, { recursive: true });
const hechos = [];
for (const arg of process.argv.slice(2)) {
  const [que, stem] = arg.split('='), f = await marco(que);
  let cuerpo = juice(`<style>${limpiar(f.css)}</style>${f.html}`, { removeStyleTags: true, preserveMediaQueries: false, preserveFontFaces: false, applyWidthAttributes: false, applyHeightAttributes: false, applyAttributesTableElements: false, inlinePseudoElements: false, xmlMode: false });
  const $ = load(cuerpo, null, false);
  $('[class]').each((_, e) => { const c = ($(e).attr('class') || '').split(/\s+/); if (c.includes('t') && e.tagName === 'table') $(e).attr('class', 't'); else $(e).removeAttr('class'); });
  cuerpo = $.html().replace(/&quot;/g, "'").trim();
  if (/\{\{/.test(cuerpo)) throw new Error(`${stem}: a "{{" in the markup`);
  if (/<style|<script|class="(?!t")/.test(cuerpo)) throw new Error(`${stem}: leftover style, script or class`);
  const dc = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${f.titulo}</title>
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
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${f.w},"height":__ALTO__}}'>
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
  writeFileSync(`out/dc-${stem}.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${f.titulo}</title><style>${LOCALES}\n${HELMET}</style></head><body>${cuerpo}</body></html>`);
  hechos.push({ stem, previa: f.archivo, w: f.w, titulo: f.titulo, pagina: !!f.pagina });
  console.log(stem, dc.length, 'bytes');
}
writeFileSync('u/marcos.json', JSON.stringify(hechos, null, 1));
