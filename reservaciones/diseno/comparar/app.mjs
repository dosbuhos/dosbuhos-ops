// Opens every reference frame in the app's shell (../app), painted by a real browser from the bundled kit code and the
// single stylesheet, and compares it with ../ref: same text, same boxes, no pixel apart.
//   node app.mjs [frame ...]        DETALLE=1 prints the first differences and writes ../app/dif-<frame>.png
//   SERVIR=1 node app.mjs           only serves the shell, to look at it by hand (prints the address)
//   FIJOS=1 node app.mjs            lists what the day page still prints from the sample when it is fed another day
import { readFileSync, writeFileSync } from 'node:fs';
import { comparar } from './compara.mjs';
import { servir, DISENO, REF } from './servir.mjs';
await import('../kit/empaca.mjs');   // the bundle is rebuilt from the kit every time: it is never out of date
const { base, cerrar } = await servir(), srv = { close: cerrar };
if (process.env.SERVIR) { console.log(base); await new Promise(() => {}); }
// What is still hand-written: feed the day page a day where every row, time, count, name and table differs, and list the
// texts with a figure, a guest or a table in them that came out exactly as on the sample. Scales (10:00, 12:00...) show up
// too.
if (process.env.FIJOS) { const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs')), nav = await pw.chromium.launch(), pag = await nav.newPage();
  await import('../kit/empaca.mjs'); await pag.goto(base);
  const r = await pag.evaluate(async () => { const { construir } = await import('./dia.js'), d0 = await (await fetch('muestra-datos.json')).json(), d = structuredClone(d0);
    const mas = (h) => { if (!h) return h; const t = Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) + 30; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
    const mesa = (m) => m.split('+').map((x) => x.replace(/\d+$/, (n) => (Number(n) % (x.startsWith('M') ? 8 : x.startsWith('ARC') ? 4 : x.startsWith('PIR') ? 3 : 2)) + 1)).join('+');
    const nombres = d0.RESERVAS.flatMap((x) => [x[2], x[3]]), dos = (n) => String(n).padStart(2, '0');
    const antes8 = (f) => f.replace(/-(\d\d)( |$)/, (m, x, fin) => `-${dos(Math.max(1, Number(x) - 8))}${fin}`), min7 = (t) => t.replace(/:(\d\d)$/, (m, x) => `:${dos((Number(x) + 7) % 60)}`);
    d.DIA = '2026-12-11'; d.AHORA = '15:10'; d.LEIDO = 7; d.CLIMA = { grados: 17, cielo: 'nublado', icono: 'nube', atardece: '18:05' }; d.NORMAL = d0.NORMAL.map((n, i) => n + (i % 3));
    d.SEMANA = [['2026-12-09', 14, 9, 31], ['2026-12-10', 8, 12, 27], ['2026-12-11', 0, 0, 33, 22], ['2026-12-12', 37, 0, 75, 41], ['2026-12-13', 26, 0, 68, 50]].map(([fecha, res, walk, normal, sinRes]) => ({ fecha, ...(fecha === d.DIA ? { muestras: 4 } : { res }), walk, normal, ...(sinRes ? { sinRes } : {}) }));
    d.RESERVAS.forEach((x, i) => { x[0] = mas(x[0]); x[1] += 1; x[2] = `Nombre${i}`; x[3] = `Apellido${i}`; x[4] = mesa(x[4]); const o = x[7]; o.id = String(3000000000 + i * 7);
      for (const k of ['llego', 'sentado', 'salio']) if (o[k]) o[k] = mas(o[k]); for (const k of ['creada', 'confirmada']) if (o[k]) o[k] = min7(antes8(o[k]));
      if (o.ultima) o.ultima = antes8(o.ultima); if (o.antes) o.antes = o.antes.map(([f, p, m, n]) => [antes8(f), p + 1, mesa(m), ...(n ? [n] : [])]); if (o.visitas) o.visitas += 2;
      if (o.tel) o.tel = o.tel.replace(/\d{4}$/, '9999'); if (o.correo) o.correo = `otro${i}@example.com`; for (const k of ['pide', 'nota']) if (o[k]) o[k] = `Otra ${o[k]}`; });
    d.SELECCION = d.RESERVAS[11][7].id; d.SELECCION_TEL = d.RESERVAS[2][7].id;
    d.WALKINS.forEach((w) => { w[0] = mas(w[0]); w[1] += 1; w[2] = mesa(w[2]); if (w[3]) w[3] = mas(w[3]); });
    const textos = (h) => { const e = document.createElement('div'); e.innerHTML = h; const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), out = []; for (let n; (n = tw.nextNode());) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t && !['STYLE', 'SCRIPT'].includes(n.parentElement.tagName)) out.push(t); } return out; };
    let a, b; try { a = construir(d0).vistas; b = construir(d).vistas; } catch (e) { return { error: String(e && e.stack || e).slice(0, 400) }; }
    const sosp = (t) => /\d/.test(t) || nombres.some((n) => t.includes(n)) || /\b(M|ARC|PIC|PIR|REC)\d/.test(t), out = {};
    for (const k of Object.keys(a)) { const antes = new Set(textos(a[k])); out[k] = [...new Set(textos(b[k]).filter((t) => antes.has(t) && sosp(t)))]; }
    return out; });
  await nav.close(); srv.close();
  if (r.error) { console.log('no se pudo construir con otro día:', r.error); process.exit(1); }
  for (const [k, v] of Object.entries(r)) { console.log(`${k}: ${v.length} textos siguen fijos`); console.log('  ' + v.map((t) => t.slice(0, 90)).join(' | ')); }
  process.exit(0); }
const marcos = JSON.parse(readFileSync(`${REF}marcos.json`, 'utf8')), cuales = process.argv.slice(2).length ? process.argv.slice(2) : marcos.map((m) => m.marco); let bien = 0;
// A frame of the day page on another day is not in the sample bundle: the app builds it from that made-up day's data
// (kit/otros-marcos.mjs), the path a real day takes.
const { OTROS } = await import('../kit/otros-marcos.mjs'), ruta = (a) => { const o = OTROS.find((x) => x.marco === a); return o ? `#/dia/${o.vista}/${o.archivo}` : `#/marco/${a}`; };
for (const a of cuales) { const m = marcos.find((x) => x.marco === a); if (!m) { console.log(`NO ${a}: no existe en ref/marcos.json`); continue; }
  const r = await comparar({ referencia: `${REF}${a}.html`, vivo: `${base}${ruta(a)}`, ancho: m.ancho, salida: process.env.DETALLE ? `${DISENO}app/dif-${a}.png` : undefined });
  if (r.todo) { bien++; continue; }
  if (process.env.DETALLE) console.log(JSON.stringify({ textosSoloRef: r.textos.soloReferencia.slice(0, 6), textosSoloVivo: r.textos.soloVivo.slice(0, 6), porDesfase: r.cajas.porDesfase, primeras: r.cajas.primeras.slice(0, 5), cajasSoloRef: r.cajas.soloReferencia, cajasSoloVivo: r.cajas.soloVivo }).slice(0, 2200));
  console.log(`NO ${a} @${m.ancho}: textos ${r.pasa.textos ? 'ok' : 'x'} | cajas ${r.cajas.fuera}/${r.cajas.emparejadas} (ref ${r.cajas.referencia}, vivo ${r.cajas.vivo}) | pixeles ${(r.pixeles.parte * 100).toFixed(3)}% alto ${r.pixeles.altoReferencia}/${r.pixeles.altoVivo}`); }
console.log(`la app pinta igual que su referencia: ${bien} de ${cuales.length}`);
// The day page built from data (app/dia.js): fed the sample it must equal its frame, and fed another day it must follow.
let dia = 0; const DIA = ['Hibrido-reservas', 'Hibrido-reservas-mesas', 'Hibrido-tel-reservas', 'Hibrido-tel-ficha', 'Hibrido-tel-resumen', 'Hibrido-reservas-semana', 'Hibrido-tel-semana', 'Hibrido-reservas-meses-2', 'Hibrido-tel-meses-2', 'Hibrido-ventas', 'Hibrido-tel-ventas', 'Hibrido-ventas-productos', 'Hibrido-ventas-horas', 'Hibrido-ventas-huespedes'].filter((a) => cuales.includes(a));
for (const a of DIA) { const m = marcos.find((x) => x.marco === a), r = await comparar({ referencia: `${REF}${a}.html`, vivo: `${base}#/dia/${a}`, ancho: m.ancho });
  if (r.todo) dia++; else console.log(`NO ${a} desde datos: textos ${r.pasa.textos ? 'ok' : 'x'} | cajas ${r.cajas.fuera}/${r.cajas.emparejadas} | pixeles ${(r.pixeles.parte * 100).toFixed(3)}%`); }
if (DIA.length) { const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs')), nav = await pw.chromium.launch(), pag = await nav.newPage();
  await pag.goto(base); const otro = await pag.evaluate(async () => { const { construir } = await import('./dia.js'), d = await (await fetch('muestra-datos.json')).json();
    const i = d.RESERVAS.findIndex((r) => r[2] === 'Emily'); d.RESERVAS[i][2] = 'Zenón'; d.RESERVAS[i][3] = 'Prueba'; d.RESERVAS[i][1] += 5;
    const v = construir(d).vistas, t = (h) => { const e = document.createElement('div'); e.innerHTML = h; const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), o = []; for (let n; (n = tw.nextNode());) o.push(n.nodeValue); return o.join(' '); };
    const v0 = construir(await (await fetch('muestra-datos.json')).json()).vistas;
    return Object.fromEntries(Object.entries(v).filter(([k]) => ['Hibrido-reservas', 'Hibrido-tel-reservas'].includes(k)).map(([k, h]) => [k, { nombre: t(h).includes('Zenón Prueba'), viejo: t(h).includes('Emily Carter'), esperadas: /\b96\b/.test(t(h)) && !/\b96\b/.test(t(v0[k])) && /\b61\b/.test(t(v0[k])) && !/\b61\b/.test(t(h)) }])); });
  await nav.close(); const sigue = Object.values(otro).every((x) => x.nombre && !x.viejo && x.esperadas);
  console.log(`el día desde datos: ${dia} de ${DIA.length} iguales a su referencia; con otro día ${sigue ? 'sigue los datos (nombre, total y el día en la tira)' : 'NO sigue: ' + JSON.stringify(otro)}`);
  if (dia !== DIA.length || !sigue) bien = -1;
  // The adapter (app/adaptar.js): the sample as /api/semana would answer it must give the very same pages as the sample itself.
  const { semanaDeMuestra, semanasDeMuestra, mesDeMuestra, ventasDeMuestra, AHORA_MS } = await import('./muestra-semana.mjs'); writeFileSync(`${DISENO}app/muestra-semana.json`, JSON.stringify(semanaDeMuestra()));
  writeFileSync(`${DISENO}app/muestra-mes.json`, JSON.stringify(mesDeMuestra())); writeFileSync(`${DISENO}app/muestra-ventas.json`, JSON.stringify(ventasDeMuestra()));
  writeFileSync(`${DISENO}app/muestra-semanas.json`, JSON.stringify(semanasDeMuestra()));
  const nav2 = await pw.chromium.launch(), pag2 = await nav2.newPage(); await pag2.goto(base);
  const ad = await pag2.evaluate(async (ahora) => { const [{ construir }, { adaptar, adaptarSemanas, adaptarMes, adaptarVentas }, muestra, semana, semanas, mes, ventas] = await Promise.all([import('./dia.js'), import('./adaptar.js'), fetch('muestra-datos.json').then((r) => r.json()), fetch('muestra-semana.json').then((r) => r.json()), fetch('muestra-semanas.json').then((r) => r.json()), fetch('muestra-mes.json').then((r) => r.json()), fetch('muestra-ventas.json').then((r) => r.json())]);
    const SEMANA = ['Hibrido-reservas-semana', 'Hibrido-tel-semana'], MESES = ['Hibrido-reservas-meses-2', 'Hibrido-tel-meses-2'], VENTAS = ['Hibrido-ventas', 'Hibrido-tel-ventas', 'Hibrido-ventas-productos', 'Hibrido-tel-ventas-productos', 'Hibrido-ventas-horas', 'Hibrido-tel-ventas-horas', 'Hibrido-ventas-huespedes', 'Hibrido-tel-ventas-huespedes'], a = construir(muestra).vistas, out = {};
    // the number on Mensajes is not in the answer yet: it is given here as the sample has it, so the bars can be compared
    const b = construir({ ...adaptar(semana, { ahora, seleccion: muestra.SELECCION, seleccionTel: muestra.SELECCION_TEL }), MENSAJES: muestra.MENSAJES }).vistas;
    // the Semana page: its two weeks as two answers, the day behind it being whatever today is in them
    const c = construir({ ...adaptar(semanas[0], { ahora }), ...adaptarSemanas(semanas, semanas[0]), MENSAJES: muestra.MENSAJES }).vistas;
    // the Meses page: its month as the answer of /api/mes. Three things the sample has are not in an answer and are set
    // back as the sample has them: the year counted on everyone who came (the Worker answers restaurant guests), the
    // weeks' own notes, and the note typed on a week ahead.
    const M = adaptarMes(mes).MES; M.anio = muestra.MES.anio; M.notas = muestra.MES.notas; M.ritmo.forEach((x, i) => { if (muestra.MES.ritmo[i].nota) x.nota = muestra.MES.ritmo[i].nota; });
    const d = construir({ ...adaptar(semanas[0], { ahora }), MES: M, MENSAJES: muestra.MENSAJES }).vistas;
    // the Ventas pages: the week as two answers of /api/ventas (it and the week before). Set back as the sample has
    // them: the wine labels and their total (typed apart from the products), how far back the best guests go, and the
    // note that a year back has no private events (an answer always says both; the sample says neither).
    // Also not in the sample: how many products were sold in all (its two pages say 16 and 47) and that the list goes on;
    // what an hour is and how many checks each hour had (an answer always says; the mock-up's Horas page does not).
    // And only in the sample: the two things its Horas page says that sales by the hour cannot prove (notas).
    const VV = adaptarVentas(ventas[0], ventas[1], { ahora }).VENTAS; VV.vinos = muestra.VENTAS.vinos; delete VV.vinoTotal; delete VV.clientesDias; delete VV.anioSinEventos; delete VV.productosTotal; delete VV.masProductos; delete VV.vinoAparte; delete VV.horaDe; for (const d of VV.dias) delete d.cuentasHora; VV.notas = muestra.VENTAS.notas;
    const e = construir({ ...adaptar(semana, { ahora, seleccion: muestra.SELECCION, seleccionTel: muestra.SELECCION_TEL }), MENSAJES: muestra.MENSAJES, VENTAS: VV }).vistas;
    // The Reseñas and Mensajes pages are left out: their samples carry parts typed by hand (written for the mock-ups) that
    // no answer of /api/resenas or /api/conversaciones gives back, so resenas-reales.mjs and mensajes-reales.mjs check
    // them on the real reviews and conversations instead.
    for (const k of Object.keys(a)) { if (/resena|mensajes|conversacion/.test(k)) continue; const x = a[k], y = VENTAS.includes(k) ? e[k] : MESES.includes(k) ? d[k] : SEMANA.includes(k) ? c[k] : b[k]; if (x === y) continue; if (x == null || y == null) { out[k] = `una de las dos no existe: ${x == null} ${y == null}`; continue; }
      let i = 0; while (x[i] === y[i]) i++; out[k] = `en ${i}: «${x.slice(Math.max(0, i - 60), i + 60)}» frente a «${y.slice(Math.max(0, i - 60), i + 60)}»`; }
    return { vistas: Object.keys(a).filter((k) => a[k] != null && !/resena|mensajes|conversacion/.test(k)).length, distintas: out }; }, AHORA_MS);
  await nav2.close(); const igual = !Object.keys(ad.distintas).length;
  console.log(`el adaptador, con la muestra como la contesta /api/semana: ${igual ? `las ${ad.vistas} vistas salen idénticas` : 'DISTINTO ' + JSON.stringify(ad.distintas).slice(0, 1400)}`);
  if (!igual) bien = -1; }
srv.close(); process.exit(bien === cuales.length ? 0 : 1);
