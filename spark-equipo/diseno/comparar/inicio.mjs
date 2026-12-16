// Walks Inicio on the invented model (test/modelo.js): Dirección on the computer and on the phone, then a rep.
//   DATOS=modelo SERVIR=1 node app.mjs  and  DATOS=modelo:rep SERVIR=1 node app.mjs,  then  node inicio.mjs <address of the first> <address of the second>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
const abre = async (base, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); await p.goto(`${base}#/`); await p.waitForSelector('.marco'); await p.waitForTimeout(200); return p; };
const hash = (p) => p.evaluate(() => location.hash), txt = (p, sel) => p.locator(sel).first().innerText(), espera = (p) => p.waitForTimeout(250);
{ const p = await abre(dir, 1366);
  debe(await hash(p) === '#/inicio', 'the app opens on Inicio'); debe(!(await p.locator('.tira').count()), 'Inicio carries no "Datos de ejemplo" strip');
  debe((await txt(p, 'main table')).includes('Tito · casa'), 'computer: the team table has the house');
  await p.locator('main button:text-is("El año")').click(); await espera(p); debe((await txt(p, 'main table')).includes('Crecimiento contra 2025'), 'computer: the year view of the team');
  await p.locator('main button:text-is("Esta semana")').click(); await espera(p);
  await p.locator('main button:text-is("José Luis")').click(); await espera(p);
  debe(await hash(p) === '#/inicio/Jos%C3%A9%20Luis', 'computer: a person is a route'); debe((await txt(p, 'main')).includes('Pregunta de Eric sin responder'), 'computer: that person\'s urgent list');
  debe(await p.locator('main table tbody tr').count() === 1, 'computer: only that person\'s row');
  await p.locator('main a:text-is("Ver las tareas")').click(); await espera(p); debe(await hash(p) === '#/tareas/1', 'computer: an overdue task opens in Tareas');
  await p.goBack(); await espera(p); await p.locator('main button:text-is("Equipo")').click(); await espera(p); debe(await hash(p) === '#/inicio', 'computer: back to the team');
  await p.locator('main a:text-is("Ver su semana")').first().click(); await espera(p); debe((await hash(p)).startsWith('#/inicio/'), 'computer: "Ver su semana" opens the person');
  await p.goto(`${dir}#/inicio`); await espera(p); await p.locator('main a:text-is("Cobranza")').click(); await espera(p); debe(await hash(p) === '#/cuentas/cobranza' && await p.locator('.tira').count() === 0, 'computer: the health of the book leads to Cobranza');
  await p.goto(`${dir}#/inicio`); await espera(p); await p.locator('main a:text-is("Ver los pedidos")').click(); await espera(p); debe(await hash(p) === '#/ventas/confirmar' && await p.locator('.tira').count() === 0, 'computer: the orders to confirm lead to Ventas, Por confirmar');
  await p.locator('header nav a:text-is("Prospectos"), header nav button:text-is("Prospectos")').first().click(); await espera(p); debe((await hash(p)) === '#/prospectos/leads' && await p.locator('.tira').count() === 0, 'computer: the bar leads to Prospectos, on real data');
  await p.locator('header nav a:text-is("Recursos"), header nav button:text-is("Recursos")').first().click(); await espera(p); debe((await hash(p)).startsWith('#/ver/'), 'computer: a place without live data yet shows its sample');
  debe(await p.locator('.tira').count() === 1, 'and says it is sample data');
  await p.locator('header nav a:text-is("Inicio"), header nav button:text-is("Inicio")').first().click(); await espera(p); debe(await hash(p) === '#/inicio', 'the top bar leads back to the live Inicio');
  await p.close(); }
{ const p = await abre(dir, 390);
  debe((await txt(p, '.marco')).includes('El equipo'), 'phone, Dirección: the team block');
  await p.locator('button:text-is("El año")').click(); await espera(p); debe((await txt(p, '.marco')).includes('Los contactos del año cuentan desde el 31 de agosto'), 'phone: the year view');
  await p.locator('button:text-is("Esta semana")').click(); await espera(p);
  await p.locator('button:has-text("Daniel va atrás")').click(); await espera(p); debe(await hash(p) === '#/inicio/Daniel', 'phone: an urgent row opens the person');
  debe((await txt(p, '.marco')).includes('Su año') && (await txt(p, '.marco')).includes('Daniel · Embajador en CDMX'), 'phone: the person\'s page in Dirección\'s voice');
  await p.locator('nav[aria-label="Secciones"] >> text=Inicio').click(); await espera(p); debe(await hash(p) === '#/inicio', 'phone: the bar leads back to the team');
  await p.close(); }
{ const p = await abre(rep, 390);
  const t = await txt(p, '.marco'); debe(t.includes('Hola, José Luis') && t.includes('Tu año') && t.includes('Contactar hoy'), 'phone, rep: his own page');
  await p.locator('button:has-text("Enviar cotización a Casa Olmo")').first().click(); await espera(p); debe(await hash(p) === '#/tareas/2', 'phone, rep: a task of the week opens');
  await p.goBack(); await espera(p); await p.locator('button:has-text("Hotel Piedra Viva")').first().click(); await espera(p); debe(decodeURIComponent(await hash(p)) === '#/cuentas/seguimiento/Hotel Piedra Viva' && (await p.locator('[role="dialog"] h1').innerText()) === 'Hotel Piedra Viva', 'phone, rep: an account leads to its card in Cuentas');
  await p.close(); }
{ const p = await abre(rep, 1366);
  const t = await txt(p, 'main'); debe(t.includes('Tu avance') && !t.includes('Abrir la revisión del lunes') && !t.includes('Equipo'), 'computer, rep: his own page, no team and no Monday review');
  await p.close(); }
console.log(fallos.length ? 'FALLA: ' + fallos.join(' | ') : 'Inicio muestra lo que debe y lleva a donde debe, en computadora y en teléfono, para Dirección y para un vendedor'); await nav.close(); process.exit(fallos.length ? 1 : 0);
