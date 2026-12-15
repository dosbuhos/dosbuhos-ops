// Proves the app's kit (public/n/kit/*.js) gives, for every frame, the very HTML the canvas kit gave when the frame was
// drawn. Same string means same pixels: both are painted by the same stylesheet and fonts.
//   python3 ../kit/convierte.py && node kit.mjs [frame ...]
import { readFileSync } from 'node:fs';
const { PHONES, DESKS } = await import('../../public/n/kit/marcos.js');
const debe = JSON.parse(readFileSync(new URL('../kit/out/salida.json', import.meta.url), 'utf8'));
const cuales = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(debe);
let bien = 0; const mal = [];
for (const k of cuales) {
  let sale;
  try { sale = (PHONES[k] || DESKS[k])(); } catch (e) { mal.push(`${k}: ${String(e.stack || e).split('\n').slice(0, 3).join(' | ')}`); continue; }
  const a = JSON.stringify(debe[k]), b = JSON.stringify(sale);
  if (a === b) { bien++; continue; }
  let i = 0; while (a[i] === b[i]) i++;
  mal.push(`${k} en ${i}:\n   debe: ${a.slice(Math.max(0, i - 70), i + 70)}\n   sale: ${(b || 'undefined').slice(Math.max(0, i - 70), i + 70)}`);
}
for (const m of mal.slice(0, Number(process.env.VER || 6))) console.log(m);
console.log(`el kit de la app da el mismo HTML que el del lienzo: ${bien} de ${cuales.length}`);
process.exit(bien === cuales.length ? 0 : 1);
