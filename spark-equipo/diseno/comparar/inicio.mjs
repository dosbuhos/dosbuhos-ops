// Walks Inicio on the invented model (test/modelo.js): Dirección on the computer and on the phone, then a rep.
//   DATOS=modelo SERVIR=1 node app.mjs  and  DATOS=modelo:rep SERVIR=1 node app.mjs,  then  node inicio.mjs <address of the first> <address of the second>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); await p.goto(`${base}#/`); await p.waitForSelector('.marco'); await p.waitForTimeout(200); return p; };
const hash = (p) => p.evaluate(() => location.hash), txt = (p, sel) => p.locator(sel).first().innerText(), espera = (p) => p.waitForTimeout(250), hay = async (p, sel, t) => (await p.locator(sel).filter({ hasText: t }).count()) > 0;
const equipo = (p) => p.locator('main table').last();      // the team table (Lo que pediste comes first)
{ const p = await abre(dir, 1366);
  debe(await hash(p) === '#/inicio', 'the app opens on Inicio'); debe(!(await p.locator('.tira').count()), 'Inicio carries no "Datos de ejemplo" strip');
  debe((await equipo(p).innerText()).includes('Tito · casa'), 'computer: the team table has the house');
  { const t = await txt(p, 'main table'); debe(t.includes('Lo que pediste') && t.includes('Agendar tres catas virtuales') && t.includes('Pide otra fecha') && t.includes('Preguntó algo') && t.includes('Sin abrir'), 'computer: Lo que pediste on top, with who opened what'); }
  debe((await txt(p, 'main')).includes('Quién cumple'), 'computer: who delivers, beside it');
  await p.locator('main button:has-text("Ordenar:")').click(); await espera(p); debe(await p.locator('.encima-pide [role="dialog"]').count() === 1, 'computer: the one control opens over the page');
  await p.locator('.encima-pide button:has-text("Prioridad")').click(); await espera(p); await p.locator('.encima-pide button[aria-label="Cerrar"]').click(); await espera(p);
  debe((await txt(p, 'main')).replace(/\s+/g, ' ').includes('Ordenar: Prioridad'), 'computer: sorted by priority');
  await p.locator('main tr:has-text("Agendar tres catas virtuales")').click(); await espera(p); debe(await hash(p) === '#/inicio' && await p.locator('.encima-tarea aside').count() === 1, 'computer: an ask opens its card over Inicio');
  debe((await txt(p, '.encima-tarea')).includes('Carlos pide moverla al martes 22'), 'computer: the asked date, on the card');
  await p.locator('.encima-tarea button:text-is("Aceptar la fecha")').click(); await espera(p); debe(!(await txt(p, '.encima-tarea')).includes('pide moverla'), 'computer: accepting the date closes the ask');
  await p.locator('.encima-tarea [data-notas] textarea').fill('Confirmo con Vinpar el martes.'); await p.locator('.encima-tarea [data-notas] button:has-text("Guardar nota")').click(); await espera(p);
  debe((await txt(p, '.encima-tarea')).includes('Confirmo con Vinpar el martes.'), 'computer: a note saved on the card over Inicio');
  await p.locator('.encima-tarea aside button[aria-label="Cerrar"]').click(); await espera(p); debe(await p.locator('.encima-tarea').count() === 0 && await hash(p) === '#/inicio', 'computer: its cross closes it, still on Inicio');
  await p.goto(`${dir}#/inicio`); await espera(p);
  await p.locator('main button:text-is("El año")').click(); await espera(p); debe((await equipo(p).innerText()).includes('Crecimiento contra 2025'), 'computer: the year view of the team');
  await p.locator('main button:text-is("Esta semana")').click(); await espera(p);
  await p.locator('main button:text-is("José Luis")').click(); await espera(p);
  debe(await hash(p) === '#/inicio/Jos%C3%A9%20Luis', 'computer: a person is a route'); debe((await txt(p, 'main')).includes('Pregunta de Eric sin responder'), 'computer: that person\'s urgent list');
  debe(await equipo(p).locator('tbody tr').count() === 1, 'computer: only that person\'s row');
  await p.locator('main a:text-is("Ver las tareas")').click(); await espera(p); debe(await hash(p) === '#/tareas/1', 'computer: an overdue task opens in Tareas');
  await p.goBack(); await espera(p); await p.locator('main button:text-is("Equipo")').click(); await espera(p); debe(await hash(p) === '#/inicio', 'computer: back to the team');
  await p.locator('main a:text-is("Ver su semana")').first().click(); await espera(p); debe((await hash(p)).startsWith('#/inicio/'), 'computer: "Ver su semana" opens the person');
  await p.goto(`${dir}#/inicio`); await espera(p); await p.locator('main a:text-is("Cobranza")').click(); await espera(p); debe(await hash(p) === '#/cuentas/cobranza' && await p.locator('.tira').count() === 0, 'computer: the health of the book leads to Cobranza');
  await p.goto(`${dir}#/inicio`); await espera(p); await p.locator('main a:text-is("Ver los pedidos")').click(); await espera(p); debe(await hash(p) === '#/ventas/confirmar' && await p.locator('.tira').count() === 0, 'computer: the orders to confirm lead to Ventas, Por confirmar');
  await p.locator('header nav a:text-is("Prospectos"), header nav button:text-is("Prospectos")').first().click(); await espera(p); debe((await hash(p)) === '#/prospectos/embudo' && await p.locator('.tira').count() === 0, 'computer: the bar leads to Prospectos, on real data');
  await p.locator('header nav a:text-is("Recursos"), header nav button:text-is("Recursos")').first().click(); await espera(p); debe((await hash(p)) === '#/recursos/mandar' && await p.locator('.tira').count() === 0, 'computer: Recursos, on real data like every place now');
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
  debe(t.includes('Lo que te pide Dirección') && t.includes('Te la pidió Eric') && t.includes('Vencida') && !t.includes('Tareas de la semana'), 'phone, rep: what Dirección asks, on top');
  await p.locator('button:has-text("Ordenar y filtrar")').click(); await espera(p); debe((await txt(p, '[role="dialog"]')).toLowerCase().includes('ordenar por'), 'phone, rep: the one control opens its sheet');
  await p.locator('[role="dialog"] button:has-text("Crecer 2027")').click(); await espera(p); await p.locator('[role="dialog"] button:has-text("Ver 1 tarea")').click(); await espera(p);
  debe((await txt(p, '.marco')).includes('Nube Baja') && !(await txt(p, '.marco')).includes('Completar el directorio de tus cuentas'), 'phone, rep: filtered by initiative');
  await p.reload(); await p.waitForTimeout(800);
  // the CRM's follow-ups: folded under what Dirección asks, never in it
  debe(await hay(p, '.marco [data-seg]', 'Seguimientos del CRM') && !(await hay(p, '.marco [data-seg]', 'Enviar cotización a Casa Olmo')), 'phone, rep: the CRM\'s follow-ups, folded');
  await p.locator('.marco [data-seg] button[aria-expanded]').click(); await espera(p);
  await p.locator('.marco [data-seg] button:has-text("Enviar cotización a Casa Olmo")').click(); await espera(p); debe(await hash(p) === '#/tareas/2' && (await txt(p, '[role="dialog"]')).includes('Seguimiento del CRM'), 'phone, rep: a follow-up opens, said to come from the CRM');
  await p.goBack(); await espera(p);
  await p.locator('button:has-text("Pasar tus clientes a tu correo")').first().click(); await espera(p); debe(await hash(p) === '#/tareas/1', 'phone, rep: an ask opens');
  { const h = await txt(p, '[role="dialog"]'); debe(h.includes('Te la pidió Eric') && h.includes('Eric la ve') && h.includes('Pedir otra fecha'), 'phone, rep: the ask\'s sheet'); }
  await p.locator('[role="dialog"] button:has-text("Pedir otra fecha")').click(); await espera(p); debe((await hash(p)).endsWith('/+pide_fecha'), 'phone, rep: Pedir otra fecha opens its form');
  await p.goBack(); await espera(p);
  await p.goBack(); await espera(p); await p.locator('button:has-text("Hotel Piedra Viva")').first().click(); await espera(p); debe(decodeURIComponent(await hash(p)) === '#/cuentas/seguimiento/Hotel Piedra Viva' && (await p.locator('[role="dialog"] h1').innerText()) === 'Hotel Piedra Viva', 'phone, rep: an account leads to its card in Cuentas');
  await p.close(); }
{ const p = await abre(rep, 1366);
  const t = await txt(p, 'main'); debe(t.includes('Tu avance') && !t.includes('Abrir la revisión del lunes') && !t.includes('Equipo'), 'computer, rep: his own page, no team and no Monday review');
  await p.close(); }
console.log(fallos.length ? 'FALLA: ' + fallos.join(' | ') : 'Inicio muestra lo que debe y lleva a donde debe, en computadora y en teléfono, para Dirección y para un vendedor'); await nav.close(); process.exit(fallos.length ? 1 : 0);
