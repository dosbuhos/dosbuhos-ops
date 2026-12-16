// Walks Tareas on an invented model, on the computer and on the phone: choosing a task, closing it with its note (and the
// refusal when the note is empty), reopening it, its priority. The saves go to the stand-in of app.mjs, never to Spark.
//   DATOS=<file.json> SERVIR=1 node app.mjs      then      node tareas.mjs <that address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const base = process.argv[2], nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); await p.goto(`${base}#/tareas`); await p.waitForSelector('.marco'); return p; };
const txt = (p, sel) => p.locator(sel).first().innerText();
{ const p = await abre(1366);
  await p.locator('tr[data-k="4"]').click(); await p.waitForTimeout(150);
  debe((await txt(p, 'aside h2')).includes('Lista de 15'), 'computer: the task chosen opens on the right'); debe((await p.evaluate(() => location.hash)) === '#/tareas/4', 'computer: its address');
  await p.locator('aside button:has-text("Marcar hecha")').click(); await p.waitForTimeout(100);
  debe(await p.locator('aside textarea#res').isVisible(), 'computer: the note is asked for'); debe(await p.evaluate(() => document.activeElement.id === 'res'), 'computer: the note has the focus');
  await p.locator('aside button:has-text("Marcar hecha")').click(); await p.waitForTimeout(100);
  debe((await txt(p, 'aside [role="alert"]')) === 'Escribe qué resultó.', 'computer: an empty note is refused');
  await p.locator('#res').fill('Cotización enviada <hoy>'); await p.screenshot({ path: '/tmp/tar_comp_nota.png' });
  await p.locator('aside button:has-text("Marcar hecha")').click(); await p.waitForTimeout(300);
  debe(await p.locator('tr[data-k="4"]').count() === 0, 'computer: the closed task leaves Por hacer');
  await p.locator('main button:has-text("Hechas")').click(); await p.waitForTimeout(150);
  debe(await p.locator('tr[data-k="4"]').count() === 1, 'computer: and shows under Hechas'); await p.locator('tr[data-k="4"]').click(); await p.waitForTimeout(150);
  debe((await txt(p, 'aside')).includes('Qué resultó: Cotización enviada <hoy>'), 'computer: with what came of it, escaped');
  await p.locator('aside button:has-text("Reabrir")').click(); await p.waitForTimeout(300);
  await p.locator('main button:has-text("Por hacer")').click(); await p.waitForTimeout(150); debe(await p.locator('tr[data-k="4"]').count() === 1, 'computer: reopened');
  await p.locator('tr[data-k="3"]').click(); await p.waitForTimeout(150); await p.locator('aside button:text-is("Alta")').click(); await p.waitForTimeout(300);
  // Tareas is what Dirección asks: the CRM's follow-up (task 2) is not in it
  debe(await p.locator('tr[data-k="2"]').count() === 0, 'computer: a follow-up of the CRM is not in Tareas');
  // a note on the task: written, saved, and shown with who wrote it
  await p.locator('aside [data-notas] textarea').fill('Propuesta: Chenin y Rosado por copa.\nDiane la revisa.'); await p.locator('aside [data-notas] button:has-text("Guardar nota")').click(); await p.waitForTimeout(400);
  debe((await txt(p, 'aside [data-notas]')).includes('Propuesta: Chenin y Rosado por copa.') && (await p.locator('aside [data-notas] textarea').inputValue()) === '', 'computer: a note on a task is saved and shown');
  debe((await txt(p, 'tr[data-k="3"]')).includes('Alta'), 'computer: the priority shows in the row'); debe((await txt(p, 'main button:has-text("Alta")')).includes('1'), 'computer: and in the count of its filter');
  await p.close(); }
{ const p = await abre(390);
  await p.locator('[data-k="4"] button').nth(1).click(); await p.waitForTimeout(200);
  debe((await txt(p, '[role="dialog"] h1')).includes('Lista de 15'), 'phone: the task opens as a sheet'); await p.screenshot({ path: '/tmp/tar_tel_hoja.png' });
  await p.locator('[role="dialog"] button:has-text("Marcar hecha")').click(); await p.waitForTimeout(100);
  debe((await txt(p, '[role="dialog"] [role="alert"]')) === 'Escribe qué resultó.', 'phone: an empty note is refused');
  await p.locator('#res').fill('Lista entregada'); await p.locator('[role="dialog"] button:has-text("Marcar hecha")').click(); await p.waitForTimeout(300);
  debe((await txt(p, '[role="dialog"]')).includes('Lista entregada') && await p.locator('[role="dialog"] button:has-text("Reabrir")').count() === 1, 'phone: closed, with its note and Reabrir');
  await p.locator('[role="dialog"] button[aria-label="Cerrar"]').click(); await p.waitForTimeout(200);
  debe((await p.evaluate(() => location.hash)) === '#/tareas' && await p.locator('[data-k="4"]').count() === 0, 'phone: back on the list, without it');
  await p.locator('[data-k="1"] button').first().click(); await p.waitForTimeout(200); debe(await p.evaluate(() => document.activeElement.id === 'res'), 'phone: the circle opens the task ready to write what came of it');
  await p.close(); }
console.log(fallos.length ? 'FALLA: ' + fallos.join(' | ') : 'Tareas guarda y muestra lo que debe, en computadora y en teléfono'); await nav.close(); process.exit(fallos.length ? 1 : 0);
