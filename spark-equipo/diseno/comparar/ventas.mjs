// Walks Ventas on the invented model, as Dirección on the computer and as a rep on the phone: the month and its arrows,
// weeks and months, the boards of KPIs, Efectividad, the orders to confirm with their two forms, and what comes (week by
// week, the funnel and its bars). The saves go to the stand-in of app.mjs.
//   DATOS=modelo SERVIR=1 node app.mjs   and   DATOS=modelo:rep SERVIR=1 node app.mjs      then      node ventas.mjs <Dirección's address> <the rep's address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); p.setDefaultTimeout(6000);
  await p.goto(`${base}#/inicio`); await p.waitForSelector('.marco'); await p.goto(`${base}${ruta}`); await p.waitForTimeout(400); return p; };
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash)), txt = (p, sel) => p.locator(sel).first().innerText({ timeout: 3000 }).catch(() => '(no está)'), w = (p) => p.waitForTimeout(350), hay = async (p, sel, t) => (await txt(p, sel)).includes(t);
const ancho = (p) => p.evaluate(() => document.documentElement.scrollWidth), boton = (p, t) => p.locator('.marco button, .marco a').filter({ hasText: new RegExp(t) }).first();
const pestana = async (p, t) => { await p.locator('.marco nav button').filter({ hasText: new RegExp(`^${t}`) }).first().click(); await w(p); };

// ---------------- Dirección, on the computer ----------------
{ const p = await abre(dir, '#/ventas/mes', 1366);
  debe(await hay(p, '.marco', 'Vendido en diciembre') && await hay(p, '.marco', '$234,000'), 'computer: the month of the team');
  await p.locator('.marco button[aria-label="Anterior"]').first().click(); await w(p); debe(await hay(p, '.marco', 'Vendido en noviembre'), 'computer: the arrow goes to the month before');
  await p.locator('.marco button[aria-label="Siguiente"]').first().click(); await w(p); debe(await hay(p, '.marco', 'Vendido en diciembre'), 'computer: and back');
  await boton(p, '^José Luis$').click(); await w(p); debe(await hay(p, '.marco', '$112,300') && !(await hay(p, 'main', 'Tito · casa. ')), 'computer: one person\'s month');
  await boton(p, '^Sin pagar').click(); await w(p); debe(await p.locator('.marco table tbody tr').filter({ hasText: 'SO-' }).count() === 1, 'computer: the orders not paid');
  await p.locator('.marco table tbody tr').filter({ hasText: 'SO-1200' }).first().click(); await w(p); debe((await hash(p)).startsWith('#/cuentas/seguimiento/Rosa de Sal'), 'computer: an order opens the card of its account');
  await p.goBack(); await w(p);
  await pestana(p, 'Semanas y meses'); debe(await hash(p) === '#/ventas/semanas' && await hay(p, '.marco', 'Semana del 14 al 20 de diciembre'), 'computer: the week in course');
  await p.locator('.marco [aria-label="Periodo"] button, .marco [aria-label="Vista"] button').filter({ hasText: /^Mes$/ }).first().click(); await w(p); debe(await hay(p, '.marco', 'Diciembre') && await hay(p, '.marco', 'Semanas: 1 productiva'), 'computer: the month, with the same layout');
  await pestana(p, 'KPIs'); debe(await hash(p) === '#/ventas/kpis' && await hay(p, '.marco', 'Tablero de José Luis'), 'computer: the first board');
  await boton(p, '^Carlos · dirección').click(); await w(p); debe(await hay(p, '.marco', 'Tablero de Carlos, Dirección comercial') && !(await hay(p, 'main', 'Filtros para cobrar el variable')), 'computer: Carlos\'s second board, with no filters of his own');
  await boton(p, '^Daniel').click(); await w(p); debe(await hay(p, '.marco', 'Sin dato'), 'computer: a board Spark cannot measure says so');
  await pestana(p, 'Efectividad'); debe(await hash(p) === '#/ventas/efectividad' && await p.locator('.marco svg[role="img"], .marco svg').count() > 3, 'computer: the three cards of Efectividad');
  await boton(p, '^Carlos$').click(); await w(p); debe(await hay(p, 'main', '62 de 100') && !(await hay(p, 'main', '85 de 100')), 'computer: one person\'s effectiveness');
  // the orders to confirm: verify one, ask about another, take a verification back
  await pestana(p, 'Por confirmar'); debe(await hash(p) === '#/ventas/confirmar' && await hay(p, '.marco aside', 'SO-1193'), 'computer: the first order of the list is in the card');
  await p.locator('.marco tr[data-k="SO-1176"] button').click(); await w(p); debe(await hash(p) === '#/ventas/confirmar/SO-1176/+verificar' && await hay(p, '.marco aside', 'Veredicto final'), 'computer: "Verificar" in a row opens the verdict in the card\'s place');
  await p.locator('.marco aside button').filter({ hasText: /^Sí es venta$/ }).click(); await w(p); await p.locator('.marco aside button').filter({ hasText: /^Verificar$/ }).click(); await w(p);
  debe(await hay(p, '.marco aside', 'Escribe por qué no coincide'), 'computer: a verdict that differs from the team\'s asks for a note');
  await p.locator('.marco aside textarea').fill('La hacienda sí lo pagó.'); await p.locator('.marco aside button').filter({ hasText: /^Verificar$/ }).click(); await w(p); await w(p);
  debe(await hash(p) === '#/ventas/confirmar/SO-1176' && await hay(p, '.marco aside', 'Verificado.') && await hay(p, '.marco aside', 'La hacienda sí lo pagó.'), 'computer: verified, the card says so and keeps Dirección\'s note');
  debe(await hay(p, '.marco tr[data-k="SO-1176"]', 'Venta') && await hay(p, '.marco', 'Por confirmar · 2'), 'computer: the order moved to the verified ones and the tab counts one less');
  await p.locator('.marco aside button').filter({ hasText: /^Reabrir la verificación$/ }).click(); await w(p); await w(p); debe(await hay(p, '.marco tr[data-k="SO-1176"]', 'Verificar') && await hay(p, '.marco', 'Por confirmar · 3'), 'computer: a verification taken back waits for the verdict again');
  await p.locator('.marco tr[data-k="SO-1187"]').click(); await w(p); debe(await hash(p) === '#/ventas/confirmar/SO-1187' && await hay(p, '.marco aside', 'Preguntarle a José Luis'), 'computer: a row puts its order in the card');
  await p.locator('.marco aside button').filter({ hasText: /^Preguntarle a José Luis$/ }).click(); await w(p); debe(await hash(p) === '#/buzon/+pregunta' && (await p.locator('.marco aside textarea').inputValue()).startsWith('SO-1187 del 9 dic por $17,200'), 'computer: the question goes to the Buzón already written');
  await p.locator('.marco aside button').filter({ hasText: /^Preguntar$/ }).click(); await w(p); await w(p); debe(await hash(p) === '#/buzon' && await hay(p, '.marco', 'SO-1187 del 9 dic'), 'computer: asked, it is in the Buzón');
  await p.goto(`${dir}#/ventas/confirmar/SO-1187`); await w(p); debe(await hay(p, '.marco aside', 'le preguntó el 16 dic. Sin respuesta.') && !(await hay(p, '.marco aside', 'Preguntarle a')), 'computer: the card knows the question was asked');
  await p.locator('.marco aside button[aria-label="Cerrar"]').click(); await w(p); debe(await hash(p) === '#/ventas/confirmar' && await hay(p, '.marco aside', 'Ningún pedido elegido'), 'computer: the card closes');
  // what comes
  await pestana(p, 'Lo que viene'); debe(await hash(p) === '#/ventas/viene' && await hay(p, '.marco', 'Semana por semana') && await hay(p, '.marco', '$44,200'), 'computer: what comes, week by week');
  await p.locator('.marco tr').filter({ hasText: 'La Barra de Ana' }).first().click(); await w(p); debe((await hash(p)) === '#/cuentas/cobranza/La Barra de Ana', 'computer: a promise opens the client in Cobranza');
  await p.goBack(); await w(p);
  await p.locator('.marco [aria-label="Vista"] button').filter({ hasText: /^Embudo$/ }).click(); await w(p); debe(await hay(p, '.marco', 'Clientes nuevos: el embudo') && await hay(p, '.marco aside', 'Ya les tocaba'), 'computer: the funnel, with the late ones in the card');
  await p.locator('.marco button[data-k="etapa:En proceso"]').click(); await w(p); debe(await hay(p, '.marco aside', 'En proceso') && await hay(p, '.marco aside', 'Vinos del <Pacífico>') && await p.locator('.marco aside Pacífico').count() === 0, 'computer: a bar opens who is in it, with names as text');
  await boton(p, '^Carlos$').click(); await w(p); debe(await hay(p, '.marco', '$5,000') && !(await hay(p, 'main', 'Cuánto persigue cada quien')), 'computer: one person\'s funnel has no table of people');
  await p.locator('.marco aside button[aria-label="Cerrar"]').click(); await w(p); debe(await hay(p, '.marco aside', 'Ninguna barra elegida'), 'computer: the card of a bar closes');
  debe(await ancho(p) <= 1366, 'computer: nothing wider than the window');
  await p.close(); }

// ---------------- a rep, on the phone ----------------
{ const p = await abre(rep, '#/ventas/mes', 390);
  debe(await hay(p, '.marco', 'Vendido al 16 de diciembre') && await hay(p, '.marco', '70% de tu meta'), 'phone: the rep\'s month');
  await boton(p, '^Mes por mes$').click(); await w(p); debe(await hay(p, '.marco', 'Ocultar los meses') && await hay(p, '.marco', 'Enero'), 'phone: the months open under the year\'s goal');
  await boton(p, 'Lo que viene en 4 semanas').click(); await w(p); debe(await hash(p) === '#/ventas/viene' && await hay(p, '.marco', '$37,325'), 'phone: what comes in four weeks leads to its screen');
  await p.locator('.marco button[data-k="toca:Ya les tocaba"]').click(); await w(p); debe(await hay(p, '.marco', 'Mercado <Jacaranda>') && await hay(p, '.marco', 'Pide cada 33 días y lleva 50.'), 'phone: a bar opens in place');
  await p.locator('.marco button[data-k="toca:Ya les tocaba"]').click(); await w(p); debe(!(await hay(p, '.marco', 'Pide cada 33 días y lleva 50.')), 'phone: and closes');
  await p.locator('.marco a').filter({ hasText: /^Ventas$/ }).first().click(); await w(p); debe(await hash(p) === '#/ventas/mes', 'phone: back to Ventas');
  await pestana(p, 'KPIs'); debe(await hash(p) === '#/ventas/kpis' && await hay(p, '.marco', 'Filtros para cobrar el variable') && await hay(p, '.marco', 'Tu efectividad en el año'), 'phone: his board, the filters and his effectiveness');
  await boton(p, 'Tu efectividad en el año').click(); await w(p); debe(await hash(p) === '#/ventas/efectividad' && await hay(p, '.marco', 'Creces 24% sin tus cuentas heredadas'), 'phone: Efectividad opens from KPIs');
  await p.locator('.marco a').filter({ hasText: /^KPIs$/ }).first().click(); await w(p); debe(await hash(p) === '#/ventas/kpis', 'phone: and goes back');
  await pestana(p, 'Semanas y meses'); debe(await hash(p) === '#/ventas/semanas' && await hay(p, '.marco', 'Qué hiciste'), 'phone: his week');
  // says what an order is
  await pestana(p, 'Por confirmar'); debe(await hash(p) === '#/ventas/confirmar' && await hay(p, '.marco', 'Por decir qué son'), 'phone: his orders to confirm');
  await p.locator('.marco [data-ir]').filter({ hasText: 'SO-1187' }).first().click(); await w(p); debe(await hash(p) === '#/ventas/confirmar/SO-1187/+confirmar' && await hay(p, '.marco', '¿Qué es este pedido?'), 'phone: a row opens its form');
  await p.locator('.marco button').filter({ hasText: /^Guardar y mandar a verificar$/ }).click(); await w(p); debe(await hay(p, '.marco', 'Elige una opción.') && await hay(p, '.marco', 'Falta este dato.'), 'phone: the form says what is missing');
  await p.locator('.marco button').filter({ hasText: /^Muestra o cortesía$/ }).click(); await w(p); await p.locator('.marco input').first().fill('Hacienda Tres Cruces'); await p.locator('.marco textarea').fill('Muestras para la boda del 5.');
  await p.locator('.marco button').filter({ hasText: /^Guardar y mandar a verificar$/ }).click(); await w(p); await w(p);
  debe(await hash(p) === '#/ventas/confirmar' && await hay(p, '.marco', 'Esperan verificación') && await hay(p, '.marco', 'Cuenta: Hacienda Tres Cruces. Muestras para la boda del 5.'), 'phone: saved, the order waits for Dirección with the account in its note');
  await p.goBack(); await w(p); debe(await hash(p) !== '#/ventas/confirmar/SO-1187/+confirmar', 'phone: back does not open the form again');
  debe(await ancho(p) <= 390, 'phone: nothing wider than the screen');
  await p.close(); }

// ---------------- a rep, on the computer: his card says what he may do ----------------
{ const p = await abre(rep, '#/ventas/confirmar', 1366);
  debe(await hay(p, '.marco aside', 'Decir qué es') && !(await hay(p, '.marco aside', 'Preguntarle')), 'rep, computer: the card offers to say what the order is');
  await p.locator('.marco aside button').filter({ hasText: /^Decir qué es$/ }).click(); await w(p); debe((await hash(p)).endsWith('/+confirmar') && await hay(p, '.marco aside', '¿Qué es este pedido?'), 'rep, computer: the form takes the card\'s place');
  await p.locator('.marco aside button').filter({ hasText: /^Sí es venta$/ }).click(); await w(p); await p.locator('.marco aside textarea').fill('Venta de mostrador a un turista.'); await p.locator('.marco aside button').filter({ hasText: /^Guardar y mandar a verificar$/ }).click(); await w(p); await w(p);
  debe(!(await hash(p)).includes('/+') && await hay(p, '.marco aside', 'Guardado. Dirección lo verifica') && await hay(p, '.marco aside', 'Cambiar lo que dije'), 'rep, computer: saved, the card says so and lets him change it');
  await p.goto(`${rep}#/ventas/efectividad`); await w(p); debe(await hay(p, 'main', '85 de 100') && !(await hay(p, 'main', 'Carlos')), 'rep, computer: only his own effectiveness');
  await p.close(); }
console.log(fallos.length ? `FALLA: ${fallos.join(' | ')}` : 'Ventas: el mes, semanas y meses, KPIs, Efectividad, Por confirmar con sus dos formularios y Lo que viene funcionan en computadora y en teléfono');
await nav.close(); process.exit(fallos.length ? 1 : 0);
