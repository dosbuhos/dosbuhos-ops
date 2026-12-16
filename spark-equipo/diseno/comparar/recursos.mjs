// Walks Recursos on the invented model: Dirección on the computer (a material opened, removed and added, the search, the
// team's rules, where we are sold, the awards by wine and by contest) and a rep on the phone (the chips, a bottle photo,
// the rules, the awards). The saves go to the stand-in of app.mjs.
//   DATOS=modelo SERVIR=1 node app.mjs   and   DATOS=modelo:rep SERVIR=1 node app.mjs      then      node recursos.mjs <Dirección's address> <the rep's address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); p.setDefaultTimeout(6000);
  await p.addInitScript(() => { window.abiertas = []; window.open = (u) => { window.abiertas.push(u); return null; }; }); await p.goto(`${base}#/inicio`); await p.waitForSelector('.marco'); await p.goto(`${base}${ruta}`); await p.waitForTimeout(400); return p; };
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash)), w = (p) => p.waitForTimeout(350);
const hay = async (p, sel, t) => (await p.locator(sel).filter({ hasText: t }).count()) > 0;
const ancho = (p) => p.evaluate(() => document.documentElement.scrollWidth), boton = (p, t, en = '.marco') => p.locator(`${en} button, ${en} a`).filter({ hasText: new RegExp(t) }).first();
const pestana = async (p, t) => { await p.locator('.marco nav button').filter({ hasText: new RegExp(`^${t}`) }).first().click(); await w(p); };
const fila = (p, t) => p.locator('.marco table tbody tr').filter({ hasText: t }).first();
const escribe = async (p, t) => { await p.locator('#busca-rec').fill(t); await p.locator('#busca-rec').dispatchEvent('input'); await w(p); };

try {
// ---------------- Dirección, on the computer ----------------
{ const p = await abre(dir, '#/recursos/materiales', 1366);
  debe(await hay(p, '.marco', 'Lista de precios 2027') && await hay(p, '.marco', 'Abrir en Plan') && !(await hay(p, '.marco', 'Datos de ejemplo')), 'computer: the materials on real data');
  await boton(p, '^Presentaciones', '.marco main').click(); await w(p); await fila(p, 'Brand deck 2025').click(); await w(p);
  debe(await hash(p) === '#/recursos/materiales/m1' && await hay(p, '.marco aside', 'PDF · 16 páginas'), 'computer: a row opens its material');
  await boton(p, '^Quitar$', '.marco aside').click(); await w(p); await boton(p, '^Toca otra vez', '.marco aside').click(); await w(p); await w(p);
  debe(await hash(p) === '#/recursos/materiales' && !(await hay(p, '.marco', 'Brand deck 2025')), 'computer: removed after a second tap');
  await boton(p, '^Agregar material$').click(); await w(p); debe(await hash(p) === '#/recursos/materiales/+material', 'computer: a new material');
  await p.locator('.marco aside [data-campo="titulo"] input').fill('Lista de precios 2027'); await p.locator('.marco aside [data-campo="url"] input').fill('drive.google.com/x');
  await boton(p, '^Agregar$', '.marco aside').click(); await w(p); debe(await hay(p, '.marco aside [role="alert"]', 'https://'), 'computer: a link has to start with https://');
  await p.locator('.marco aside [data-campo="url"] input').fill('https://drive.google.com/precios'); await boton(p, '^Agregar$', '.marco aside').click(); await w(p); await w(p);
  debe(await hash(p) === '#/recursos/materiales' && await hay(p, '.marco section', /Lista de precios 2027\s*Lista/), 'computer: saved, the band says the price list is there');
  await escribe(p, 'chenin'); debe(await hay(p, '.marco table', 'Botella: Chenin Blanc') && (await p.locator('#busca-rec').inputValue()) === 'chenin', 'computer: the search looks through every material');
  await escribe(p, ''); await boton(p, '^Reglas del equipo').click(); await w(p);
  debe(await hash(p) === '#/recursos/materiales/reglas' && await hay(p, '.marco aside', 'Semana sin el CRM al día'), 'computer: the team\'s rules in the card');
  await boton(p, '^Dónde nos venden', '.marco main').click(); await w(p);
  debe(await hash(p) === '#/recursos/donde' && await hay(p, '.marco', 'México: distribuidores'), 'computer: where we are sold');
  await escribe(p, 'vivid'); debe(await hay(p, '.marco main', 'Vivid Distribución') && !(await hay(p, '.marco main', 'Cava Sautto')), 'computer: the search keeps the places that match');
  await escribe(p, ''); await boton(p, '^Fichas', '.marco main').click(); await w(p); debe(await hash(p) === '#/recursos/materiales' && await hay(p, '.marco table', 'Fichas técnicas 2025'), 'computer: a chip leads back to the materials, on its kind');
  await pestana(p, 'Premios'); debe(await hash(p) === '#/recursos/premios' && await hay(p, '.marco', 'Gran Medalla de Oro'), 'computer: the awards');
  await fila(p, 'Aglianico Gran Reserva').click(); await w(p); debe(await hay(p, '.marco aside h2', 'Aglianico Gran Reserva'), 'computer: a wine opens with what it won');
  await boton(p, '^Por concurso$').click(); await w(p); debe(await hay(p, '.marco main', 'Vinos premiados'), 'computer: by contest');
  debe(await ancho(p) <= 1366, 'computer: nothing wider than the screen');
  await p.close(); }

// ---------------- A rep, on the phone ----------------
{ const p = await abre(rep, '#/inicio', 390);
  await p.locator('.marco nav[aria-label="Secciones"] a').filter({ hasText: 'Recursos' }).click(); await w(p);
  debe(await hash(p) === '#/recursos/mandar' && await hay(p, '.marco', 'Lo que más se manda'), 'phone, rep: the bottom bar leads to what is sent most');
  debe(await hay(p, '.marco', 'Tu tarjeta digital') && await hay(p, '.marco', 'Aglianico Gran Reserva'), 'phone, rep: his own card and the wines asked for most');
  // a document opens to read or print it, not only to send it
  await p.locator('.marco [data-k="sommeliers"] button[data-abrir]').click(); await w(p);
  debe((await p.evaluate(() => window.abiertas)).some((u) => /Presentacion-Sommeliers/.test(u)), 'phone, rep: tapping a document opens it');
  await p.locator('.marco [data-k="b-visita"] button[data-abrir]').click(); await w(p);
  debe((await p.evaluate(() => window.abiertas)).some((u) => /opentable/.test(u)), 'phone, rep: the winery\'s rows open too');
  await p.locator('.marco a:has-text("Ver los 19")').first().click(); await w(p); debe(await hash(p) === '#/recursos/vinos', 'phone, rep: the 19 wines');
  await p.locator('.marco button:has-text("Chenin Blanc")').first().click(); await w(p); debe(await hash(p) === '#/recursos/vinos/chenin' && await hay(p, '[role="dialog"]', 'Mandar este vino por WhatsApp'), 'phone, rep: a wine opens its sheet');
  await p.goto(`${rep}#/recursos/materiales`); await w(p); debe(await hay(p, '.marco', 'Promociones'), 'phone, rep: the materials, one tab away');
  await boton(p, '^Dónde nos venden').click(); await w(p); debe(await hay(p, '.marco', 'México: distribuidores'), 'phone, rep: where we are sold, under its chip');
  await boton(p, '^Fotos').click(); await w(p); await p.locator('.marco [data-k="bchenin"] p').first().click(); await w(p);
  debe(await hash(p) === '#/recursos/materiales/bchenin' && await hay(p, '.marco', 'Mandar por WhatsApp'), 'phone, rep: a bottle photo opens');
  await p.goBack(); await w(p); await boton(p, '^Reglas del equipo').click(); await w(p); debe(await hash(p) === '#/recursos/materiales/reglas' && await hay(p, '.marco', 'CRM al día'), 'phone, rep: the rules');
  await p.goBack(); await w(p); await pestana(p, 'Premios'); debe(await hash(p) === '#/recursos/premios' && await hay(p, '.marco', 'Para abrir la conversación'), 'phone, rep: the awards');
  await p.locator('.marco [data-k="v0"] button').first().click(); await w(p); debe(await hash(p) === '#/recursos/premios/v0' && await hay(p, '.marco', 'Del más alto al más reciente'), 'phone, rep: a wine opens');
  debe(await ancho(p) <= 390, 'phone, rep: nothing wider than the screen');
  await p.close(); }

} catch (e) { fallos.push('el paseo se detuvo: ' + String(e).split('\n').slice(0, 3).join(' ').slice(0, 300)); }
await nav.close();
console.log(fallos.length ? `FALLA (${fallos.length}):\n- ${fallos.join('\n- ')}` : 'Recursos: el paseo pasa');
process.exit(fallos.length ? 1 : 0);
