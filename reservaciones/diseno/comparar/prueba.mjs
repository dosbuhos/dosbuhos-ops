// Proves the comparison catches what it has to, before any live screen is judged with it. Each reference frame is
// compared with itself (everything must match) and with four spoiled copies: a changed word, a block moved 2 px, a
// colour one step off and type half a pixel smaller. Each fault must fail the check that names it and the pixel check.
// A check that misses its fault fails here, not in production.
//   node prueba.mjs [frame ...]
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { comparar } from './compara.mjs';
const REF = new URL('../ref/', import.meta.url).pathname, TMP = `${REF}_prueba/`;
const marcos = JSON.parse(readFileSync(`${REF}marcos.json`, 'utf8'));
const cuales = process.argv.length > 2 ? process.argv.slice(2) : ['Hibrido-reservas', 'Hibrido-tel-reservas', 'Hibrido-ventas', 'Hibrido-tel-crm'];
const FALTAS = [
  ['una palabra cambiada', '<script>document.querySelector("h1").textContent += ".";</script>', 'textos'],
  ['un bloque 2 px abajo', '<style>h1{position:relative;top:2px}</style>', 'cajas'],
  ['un color un paso distinto', '<style>h1{color:#f1ecde!important}</style>', 'cajas'],
  ['letra medio pixel menor', '<script>{const h=document.querySelector("h1");h.style.fontSize=(parseFloat(getComputedStyle(h).fontSize)-0.5)+"px";}</script>', 'cajas'],
];
mkdirSync(TMP, { recursive: true }); let mal = 0;
const fila = (m, caso, r, ok) => { if (!ok) mal++; console.log(`${ok ? 'ok   ' : 'FALLA'} ${m.marco} @${m.ancho}  ${caso}: textos ${r.pasa.textos ? 'iguales' : 'distintos'}, cajas fuera ${r.cajas.fuera}, pixeles ${(r.pixeles.parte * 100).toFixed(3)}%`); };
for (const nombre of cuales) { const m = marcos.find((x) => x.marco === nombre); if (!m) { console.log('no existe', nombre); mal++; continue; }
  const ref = `${REF}${m.marco}.html`, html = readFileSync(ref, 'utf8').replace(/url\(fonts\//g, 'url(../fonts/');
  const mismo = await comparar({ referencia: ref, vivo: ref, ancho: m.ancho });
  fila(m, 'contra si mismo', mismo, mismo.todo && mismo.pixeles.distintos === 0);
  for (const [caso, falta, debe] of FALTAS) { const f = `${TMP}${m.marco}.html`; writeFileSync(f, html.replace('</body>', `${falta}</body>`));
    const r = await comparar({ referencia: ref, vivo: f, ancho: m.ancho }); fila(m, caso, r, !r.pasa[debe] && !r.pasa.pixeles && !r.todo); }
}
rmSync(TMP, { recursive: true, force: true });
console.log(mal ? `\n${mal} caso(s) fallaron` : '\nLa comparacion detecta las cuatro faltas y no inventa ninguna.'); process.exit(mal ? 1 : 0);
