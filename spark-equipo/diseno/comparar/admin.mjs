// Walks the admin actions that came over from today's app, on the invented model: whose sale an order is (Ventas del mes),
// the month-end close and the quality score (KPIs), as Dirección on the computer; a rep sees none of the buttons.
//   DATOS=modelo SERVIR=1 node app.mjs   and   DATOS=modelo:rep SERVIR=1 node app.mjs      then      node admin.mjs <Dirección's address> <the rep's address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200)));
  await p.goto(`${base}#/inicio`); await p.waitForSelector('.marco'); await p.goto(`${base}${ruta}`); await p.waitForTimeout(700); return p; };
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash)), w = (p) => p.waitForTimeout(400);
const hay = async (p, sel, t) => (await p.locator(sel).filter({ hasText: t }).count()) > 0;
const boton = (p, t, en = '.marco') => p.locator(`${en} button, ${en} a`).filter({ hasText: new RegExp(t) }).first();

try {
{ const p = await abre(dir, '#/ventas/mes', 1366);
  await p.locator('.marco a[data-ir*="SO-1201"]').click(); await w(p);
  debe(await hash(p) === '#/ventas/mes/SO-1201/+reasignar' && await hay(p, '.encima', 'Como está en Zoho: José Luis'), 'the seller of an order opens whose sale it is, over the page');
  await p.keyboard.press('Escape'); await w(p); debe(await hash(p) === '#/ventas/mes', 'Escape closes it');
  await p.locator('.marco a[data-ir*="SO-1201"]').click(); await w(p);
  await boton(p, '^José Luis$', '.encima').click(); await p.locator('.encima [data-campo="nota"] input').fill('Era de José Luis'); await boton(p, 'Guardar', '.encima').click(); await w(p); await w(p);
  debe(await hash(p) === '#/ventas/mes' && await hay(p, '.marco tr', /SO-1201[\s\S]*José Luis/), 'saved, the order is José Luis\'s again');
  await p.goto(`${dir}#/ventas/kpis`); await w(p);
  debe(await hay(p, '.marco aside', 'Noviembre terminó: falta correr el ensayo'), 'KPIs: the month that ended waits');
  await boton(p, '^Correr el ensayo de noviembre$').click(); await w(p); await w(p);
  debe(await hay(p, '.marco aside', /Ensayo de noviembre: no descuenta nada\. Lo corrió/) && await hay(p, '.marco aside button', 'Volver a correr el ensayo'), 'KPIs: the dry run, run');
  await boton(p, '^Corregir la calificación$').click(); await w(p);
  debe(await hash(p) === '#/ventas/kpis/+calidad' && await hay(p, '.encima', 'José Luis · semana del'), 'KPIs: the score of the board in view, in a form over the page');
  await p.locator('.encima [data-campo="puntos"] input').fill('70'); await boton(p, 'Guardar', '.encima').click(); await w(p); await w(p);
  debe(await hash(p) === '#/ventas/kpis' && await hay(p, '.marco aside', /corregida\s*70/), 'KPIs: the score corrected');
  await p.close(); }
{ const p = await abre(rep, '#/ventas/kpis', 1366);
  debe(!(await hay(p, '.marco button', /Correr el ensayo|Corregir la calificación|Calificar otra vez/)) && await hay(p, '.marco aside', 'Lo corre Carlos'), 'a rep sees the close, not the buttons');
  await p.goto(`${rep}#/ventas/mes`); await w(p); debe(!(await p.locator('.marco a[data-ir*="+reasignar"]').count()), 'a rep cannot move an order');
  await p.close(); }
} catch (e) { fallos.push('el paseo se detuvo: ' + String(e).slice(0, 300)); }
await nav.close();
console.log(fallos.length ? `FALLA (${fallos.length}):\n- ${fallos.join('\n- ')}` : 'Acciones de Dirección: el paseo pasa');
process.exit(fallos.length ? 1 : 0);
