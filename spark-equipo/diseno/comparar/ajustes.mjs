// Walks Ajustes on the invented model, as Dirección: the data read again, a login given and one taken away, on the
// computer and on the phone; a rep who reaches the address lands on his Inicio. The saves go to the stand-in of app.mjs.
//   DATOS=modelo SERVIR=1 node app.mjs   and   DATOS=modelo:rep SERVIR=1 node app.mjs      then      node ajustes.mjs <Dirección's address> <the rep's address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); p.setDefaultTimeout(6000);
  await p.goto(`${base}#/inicio`); await p.waitForSelector('.marco'); await p.goto(`${base}${ruta}`); await p.waitForTimeout(700); return p; };
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash)), w = (p) => p.waitForTimeout(400);
const hay = async (p, sel, t) => (await p.locator(sel).filter({ hasText: t }).count()) > 0;
const ancho = (p) => p.evaluate(() => document.documentElement.scrollWidth), boton = (p, t, en = '.marco') => p.locator(`${en} button, ${en} a`).filter({ hasText: new RegExp(t) }).first();

try {
{ const p = await abre(dir, '#/ajustes', 1366);
  debe(await hay(p, '.marco', 'Quién ve qué') && await hay(p, '.marco table', 'jl@bodega.example') && !(await hay(p, '.marco', 'Datos de ejemplo')), 'computer: Ajustes on real data, with who sees what');
  debe(await hay(p, '.marco section', /Accesos\s*3 personas/), 'computer: the band counts the logins');
  await boton(p, '^Sincronizar ahora$').click(); await w(p); await w(p); debe(await hay(p, '.marco main', /1,040 renglones/), 'computer: the data read again');
  await p.locator('#a1').fill('daniel@bodega.example'); await p.locator('#a1').dispatchEvent('input'); await p.locator('#a2').selectOption('Daniel'); await p.locator('#a2').dispatchEvent('input');
  await boton(p, '^Dar acceso$').click(); await w(p); await w(p); debe(await hay(p, '.marco table', 'daniel@bodega.example'), 'computer: a login given');
  await p.locator('.marco a[data-k="daniel@bodega.example"]').click(); await w(p); debe(await hay(p, '.marco a[data-k="daniel@bodega.example"]', 'Toca otra vez'), 'computer: taking it away asks for a second tap');
  await p.locator('.marco a[data-k="daniel@bodega.example"]').click(); await w(p); await w(p); debe(!(await hay(p, '.marco table', 'daniel@bodega.example')), 'computer: and it is gone');
  debe(await ancho(p) <= 1366, 'computer: nothing wider than the screen');
  await p.close(); }
{ const p = await abre(dir, '#/ajustes', 390);
  debe(await hay(p, '.marco', 'Quién ve qué') && await hay(p, '.marco', 'jl@bodega.example'), 'phone: Ajustes');
  await boton(p, '^Dar acceso$').click(); await w(p); debe(await hash(p) === '#/ajustes/+acceso', 'phone: a login is given in its form');
  await p.locator('.marco [data-campo="correo"] input').fill('ventas@bodega.example'); await boton(p, '^Carlos$').click(); await w(p); await boton(p, '^Dar acceso$', '.marco [role="dialog"]').click(); await w(p); await w(p);
  debe(await hash(p) === '#/ajustes' && await hay(p, '.marco', 'ventas@bodega.example'), 'phone: given, it is in the list');
  debe(await ancho(p) <= 390, 'phone: nothing wider than the screen');
  await p.close(); }
{ const p = await abre(rep, '#/ajustes', 390); debe(await hash(p) === '#/inicio', 'a rep does not open Ajustes'); await p.close(); }
} catch (e) { fallos.push('el paseo se detuvo: ' + String(e).split('\n').slice(0, 3).join(' ').slice(0, 300)); }
await nav.close();
console.log(fallos.length ? `FALLA (${fallos.length}):\n- ${fallos.join('\n- ')}` : 'Ajustes: el paseo pasa');
process.exit(fallos.length ? 1 : 0);
