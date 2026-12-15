// Compares what the kit builds now (out/) with the saved references: run after any change to the kit's styles.
import { readFileSync } from 'node:fs';
const D = process.env.DISENO || new URL('../', import.meta.url).pathname, { comparar } = await import(`${D}comparar/compara.mjs`);
const marcos = JSON.parse(readFileSync(`${D}ref/marcos.json`, 'utf8')), U = { 'Hibrido-tel-ficha': 'u-r-tel-ficha-beige', 'Hibrido-tel-resumen': 'u-r-tel-resumen-beige' }; let bien = 0;
for (const m of marcos) { const r = await comparar({ referencia: `${D}ref/${m.marco}.html`, vivo: `out/${U[m.marco] || m.marco}.html`, ancho: m.ancho });
  if (r.todo) { bien++; continue; } const c = r.cajas.primeras[0];
  console.log(`CAMBIA ${m.marco}: textos ${r.pasa.textos ? 'ok' : 'x'} | cajas ${r.cajas.fuera} | pixeles ${(r.pixeles.parte * 100).toFixed(3)}% alto ${r.pixeles.altoReferencia}/${r.pixeles.altoVivo}${c ? ` | 1a: ${c.clave.slice(0, 30)} ${c.lugar.join(' ')} ${c.pinta.slice(0, 2).join('; ')}` : ''}`.slice(0, 300)); }
console.log(`iguales a la referencia guardada: ${bien} de ${marcos.length}`);
