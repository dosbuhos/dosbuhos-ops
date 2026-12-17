// Walks Recursos (third version, 17 Dec 2026) on the invented model: Dirección on the computer (the five tabs, a material
// opened, removed and added, the team's rules, the photos by category, a wine's card, the awards, where we are sold) and a
// rep on the phone (his card, a wine's sheet, the photos, a photo opened big, the awards). Saves go to app.mjs's stand-in.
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
{ const p = await abre(dir, '#/recursos/mandar', 1366);
  debe(await hay(p, '.marco', 'Ligas para el cliente') && await p.locator('.marco [data-k^="b-"]').count() === 4 && await hay(p, '.marco [data-k="club"]', 'Club de vino'), 'computer: the links for the client, each with its photo');
  await p.locator('.marco [data-k="b-visita"] [data-mandar]').click(); await w(p);
  debe((await p.evaluate(() => window.abiertas)).some((u) => /wa\.me.*opentable/.test(decodeURIComponent(u))), 'computer: Mandar opens WhatsApp with the link');
  for (const [t, r] of [['Vinos', '#/recursos/vinos'], ['Materiales y fotos', '#/recursos/materiales'], ['Premios', '#/recursos/premios'], ['Dónde nos venden', '#/recursos/donde'], ['Para mandar', '#/recursos/mandar']]) { await pestana(p, t); debe(await hash(p) === r, `computer: the tab ${t}`); }
  await pestana(p, 'Materiales y fotos');
  debe(await hay(p, '.marco', 'Lista de precios 2027') && await hay(p, '.marco', 'Falta. Cuando Dirección') && await hay(p, '.marco', 'Brand deck 2025'), 'computer: the materials on real data');
  await p.locator('.marco [data-k="m1"] p').first().click(); await w(p);
  debe(await hash(p) === '#/recursos/materiales/m1' && await hay(p, '.marco aside', 'PDF · 16 páginas') && await hay(p, '.marco nav button', 'Dónde nos venden'), 'computer: a material Dirección added opens its card, with the new tabs');
  await boton(p, '^Quitar$', '.marco aside').click(); await w(p); await boton(p, '^Toca otra vez', '.marco aside').click(); await w(p); await w(p);
  debe(await hash(p) === '#/recursos/materiales' && !(await hay(p, '.marco', 'Brand deck 2025')), 'computer: removed after a second tap');
  await pestana(p, 'Materiales y fotos'); await boton(p, '^Agregar material$').click(); await w(p); debe(await hash(p) === '#/recursos/materiales/+material', 'computer: a new material');
  await p.locator('.marco aside [data-campo="titulo"] input').fill('Lista de precios 2027'); await p.locator('.marco aside [data-campo="url"] input').fill('drive.google.com/x');
  await boton(p, '^Agregar$', '.marco aside').click(); await w(p); debe(await hay(p, '.marco aside [role="alert"]', 'https://'), 'computer: a link has to start with https://');
  await p.locator('.marco aside [data-campo="url"] input').fill('https://drive.google.com/precios'); await boton(p, '^Agregar$', '.marco aside').click(); await w(p); await w(p);
  debe(await hash(p) === '#/recursos/materiales' && !(await hay(p, '.marco', 'Falta. Cuando Dirección')), 'computer: saved, the price list is there to send');
  await boton(p, '^Reglas del equipo').click(); await w(p);
  debe(await hash(p) === '#/recursos/materiales/reglas' && await hay(p, '.marco aside', 'Semana sin el CRM al día'), 'computer: the team\'s rules in the card');
  await p.goto(`${dir}#/recursos/materiales`); await w(p);
  await p.locator('.marco [data-fotos]').click(); await w(p); await w(p);
  debe(await p.locator('.marco [data-cat]').count() > 10 && await hay(p, '.marco', 'fotos, por categoría'), 'computer: the photos open by category');
  await p.locator('.marco [data-cat="2"]').click(); await w(p); await w(p);
  debe(await hash(p) === '#/recursos/fotos/2' && await p.locator('.marco [data-foto]').count() > 5, 'computer: a category opens its photos');
  await p.locator('.marco [data-categorias]').click(); await w(p); debe(await hash(p) === '#/recursos/materiales', 'computer: back to the categories');
  await pestana(p, 'Vinos'); await p.locator('.marco [data-filtro-abre]').click(); await p.locator('.marco [data-filtro-hoja] button').filter({ hasText: /^Blancos/ }).first().click(); await w(p);
  debe(await hay(p, '.marco [data-filtro-abre]', 'Blancos') && await hay(p, '.marco', 'Chenin Blanc') && !(await hay(p, '.marco', 'Aglianico')), 'computer: the wines of one family');
  await p.locator('.marco [data-vino="chenin"]').click(); await w(p);
  debe(await hash(p) === '#/recursos/vinos/chenin' && await hay(p, '.marco aside', 'Chenin Blanc') && await hay(p, '.marco nav button', 'Materiales y fotos'), 'computer: a wine opens its card');
  await pestana(p, 'Premios'); debe(await hash(p) === '#/recursos/premios' && await hay(p, '.marco', 'Lo más reciente'), 'computer: the awards');
  await p.locator('.marco [data-k="v1"] p').first().click(); await w(p); debe(await hash(p) === '#/recursos/premios/v1' && await hay(p, '.marco aside h2', 'Aglianico Gran Reserva'), 'computer: a wine opens with what it won');
  await pestana(p, 'Dónde nos venden'); await p.locator('.marco [data-filtro-abre]').click(); await p.locator('.marco [data-filtro-hoja] button').filter({ hasText: /^Tiendas/ }).first().click(); await w(p);
  debe(await hay(p, '.marco main', 'Cava Sautto') && !(await hay(p, '.marco main', 'Vivid Distribución')), 'computer: where we are sold, by kind');
  await p.locator('.marco [data-mandar-lista]').click(); await w(p);
  debe((await p.evaluate(() => window.abiertas)).some((u) => /Tiendas en México/.test(decodeURIComponent(u))), 'computer: the list goes by WhatsApp');
  debe(await ancho(p) <= 1366, 'computer: nothing wider than the screen');
  await p.close(); }

// ---------------- A rep, on the phone ----------------
{ const p = await abre(rep, '#/inicio', 390);
  await p.locator('.marco nav[aria-label="Secciones"] a').filter({ hasText: 'Recursos' }).click(); await w(p);
  debe(await hash(p) === '#/recursos/mandar' && await hay(p, '.marco', 'Ligas para el cliente'), 'phone, rep: the bottom bar leads to the links');
  debe(await hay(p, '.marco [data-k="tarjeta"]', 'hola.dosbuhos.com/joseluis'), 'phone, rep: his own card');
  await p.locator('.marco [data-k="b-restaurante"] [data-abrir]').click(); await w(p);
  debe((await p.evaluate(() => window.abiertas)).some((u) => /opentable/.test(u)), 'phone, rep: Abrir opens the link');
  await pestana(p, 'Vinos'); await p.locator('.marco [data-vino="chenin"]').click(); await w(p);
  debe(await hash(p) === '#/recursos/vinos/chenin' && await hay(p, '[role="dialog"]', 'Mandar este vino por WhatsApp'), 'phone, rep: a wine opens its sheet');
  await p.goBack(); await w(p); debe(await hash(p) === '#/recursos/vinos', 'phone, rep: back to the wines');
  await pestana(p, 'Materiales y fotos'); debe(!(await hay(p, '.marco', 'Agregar material')), 'phone, rep: only Dirección adds materials');
  await p.locator('.marco [data-k="fichas"] [data-abrir]').click(); await w(p);
  debe((await p.evaluate(() => window.abiertas)).some((u) => /Fichas-Tecnicas/.test(u)), 'phone, rep: a document opens');
  await p.locator('.marco [data-fotos]').click(); await w(p); await w(p); await p.locator('.marco [data-cat="1"]').click(); await w(p); await w(p);
  await p.locator('.marco [data-foto="0"]').click(); await w(p);
  debe(await p.locator('[data-foto-hoja]').count() === 1, 'phone, rep: a photo opens big');
  await p.locator('[data-mandar-foto]').click(); await w(p);
  debe((await p.evaluate(() => window.abiertas)).some((u) => /press%2Ffiles|press\/files/.test(u)), 'phone, rep: the photo goes by WhatsApp');
  await p.locator('[data-cerrar-foto]').click(); await w(p); debe(await p.locator('[data-foto-hoja]').count() === 0, 'phone, rep: and closes');
  await p.goto(`${rep}#/recursos/premios`); await w(p);
  await p.locator('.marco [data-k="v0"] p').first().click(); await w(p); debe(await hash(p) === '#/recursos/premios/v0' && await hay(p, '.marco', 'Del más alto al más reciente'), 'phone, rep: a wine opens');
  for (const r of ['mandar', 'vinos', 'materiales', 'premios', 'donde', 'fotos/0']) { await p.goto(`${rep}#/recursos/${r}`); await w(p); debe(await ancho(p) <= 390, `phone, rep: ${r} fits the screen`); }
  await p.close(); }

} catch (e) { fallos.push('el paseo se detuvo: ' + String(e).split('\n').slice(0, 3).join(' ').slice(0, 300)); }
await nav.close();
console.log(fallos.length ? `FALLA (${fallos.length}):\n- ${fallos.join('\n- ')}` : 'Recursos: el paseo pasa');
process.exit(fallos.length ? 1 : 0);
