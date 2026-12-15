// Contrast of every text pair the final version uses, both themes. Text needs 4.5; marks next to a label need 3.
import { TEMA } from './base.mjs';
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const [modo, T] of Object.entries(TEMA)) { const malo = [];
  const texto = [['tinta', 'pagina'], ['tinta', 'hoja'], ['tinta', 'hoja2'], ['tinta2', 'pagina'], ['tinta2', 'hoja'], ['tinta2', 'hoja2'], ['tinta3', 'pagina'], ['tinta3', 'hoja'], ['tinta3', 'hoja2'],
    ['mal', 'malF'], ['mal', 'hoja'], ['mal', 'hoja2'], ['mal', 'pagina'], ['ok', 'okF'], ['ok', 'hoja'], ['ok', 'pagina'], ['aviso', 'avisoF'], ['aviso', 'hoja'],
    ['papel', 'madera'], ['papel2', 'madera'], ['papel2', 'madera2'], ['papel', 'madera2'], ['sobre', 'primario'], ['hoja', 'tinta'], ['hoja', 'mal']];
  for (const [a, b] of texto) { const v = cr(T[a], T[b]); if (v < 4.5) malo.push(`${a}/${b} ${v.toFixed(2)}`); }
  // text set on the ink ramp: Mesas blocks and heat cells
  const rampa = [[T.tinta, T.d[0], 'tinta/d0'], [T.tinta, T.d[1], 'tinta/d1'], [T.tinta3, T.d[0], 'tinta3/d0'], [T.tinta3, T.hoja2, 'tinta3/hoja2'], [T.modo === 'claro' ? T.tinta : T.hoja, T.d[2], 'texto/d2'], [T.hoja, T.d[3], 'hoja/d3'], [T.modo === 'claro' ? T.hoja : T.hoja, T.d[4], 'hoja/d4'], [T.tinta2, T.d[0], 'tinta2/d0']];
  for (const [a, b, n] of rampa) { const v = cr(a, b); if (v < 4.5) malo.push(`${n} ${v.toFixed(2)}`); }
  // marks (3:1 against the surface they sit on): ramp steps that carry a bar alone, kind swatches, rules that mean something
  const marcas = [[T.d[2], T.hoja, 'd2/hoja'], [T.d[3], T.hoja, 'd3/hoja'], [T.d[4], T.hoja, 'd4/hoja'], [T.d[2], T.pagina, 'd2/pagina'], [T.d[1], T.hoja, 'd1/hoja (pale, never alone)'], ...Object.entries(T.tipo).flatMap(([k, c]) => [[c, T.hoja, `${k}/hoja`], [c, T.hoja2, `${k}/hoja2`], [c, T.d[1], `${k}/d1`], [c, T.d[0], `${k}/d0`]])];
  const flojas = marcas.filter(([a, b]) => cr(a, b) < 3).map(([a, b, n]) => `${n} ${cr(a, b).toFixed(2)}`);
  console.log(modo, '| texto bajo 4.5:', malo.join(', ') || 'ninguno', '| marcas bajo 3:', flojas.join(', ') || 'ninguna');
}
