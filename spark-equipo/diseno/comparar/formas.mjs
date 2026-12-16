// Walks the forms on the invented model as Dirección: a new task, editing one, changing its date, a new question and changing
// it, on the computer (the form in the card's place) and on the phone (a sheet). The saves go to the stand-in of app.mjs.
//   DATOS=modelo SERVIR=1 node app.mjs      then      node formas.mjs <that address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const base = process.argv[2], nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); await p.goto(`${base}${ruta}`); await p.waitForSelector('.marco'); await p.waitForTimeout(300); return p; };
const hash = (p) => p.evaluate(() => location.hash), txt = (p, sel) => p.locator(sel).first().innerText(), w = (p) => p.waitForTimeout(350);
const fecha = async (p, k, d) => { await p.locator(`[data-campo="${k}"] button`).click(); await p.locator(`[data-campo="${k}"] input[type="date"]`).evaluate((i, v) => { i.value = v; i.dispatchEvent(new Event('change')); }, d); await w(p); };
{ const p = await abre('#/tareas', 1366);
  await p.locator('.marco > section button:has-text("Agregar tarea")').click(); await w(p);
  debe(await hash(p) === '#/tareas/+tarea' && (await txt(p, 'aside h2')) === 'Tarea para alguien del equipo', 'computer: the task form takes the card\'s place');
  await p.locator('aside button:has-text("Crear tarea")').click(); await w(p); debe((await txt(p, '[data-campo="titulo"] [role="alert"]')) === 'Falta este dato.', 'computer: what is missing is said under its field');
  await p.locator('[data-campo="titulo"] textarea').fill('Llamar a <Norvin> por la cata'); await p.locator('[data-campo="persona"] button:text-is("Carlos")').click(); await w(p);
  debe(await p.locator('[data-campo="titulo"] textarea').inputValue() === 'Llamar a <Norvin> por la cata', 'computer: what was typed survives a choice');
  await p.locator('[data-campo="cuando"] button:text-is("Otra fecha")').click(); await w(p); await p.locator('aside button:has-text("Crear tarea")').click(); await w(p);
  debe((await txt(p, '[data-campo="cuando_f"] [role="alert"]')) === 'Elige la fecha.', 'computer: "Otra fecha" asks for the date');
  await fecha(p, 'cuando_f', '2026-12-29'); debe((await txt(p, '[data-campo="cuando_f"]')).includes('Martes 29 de diciembre'), 'computer: the date picked shows in words');
  await p.locator('[data-campo="prioridad"] button:text-is("Alta")').click(); await w(p); await p.locator('aside button:has-text("Crear tarea")').click(); await w(p);
  debe(await hash(p) === '#/tareas', 'computer: saved, the form closes'); const fila = p.locator('tr:has-text("Llamar a <Norvin> por la cata")');
  debe(await fila.count() === 1 && (await fila.innerText()).includes('Carlos') && (await fila.innerText()).includes('Alta'), 'computer: the new task is in the list, escaped, with its owner and priority');
  await p.locator('tr[data-k="3"]').click(); await w(p); await p.locator('aside button:has-text("Editar")').click(); await w(p);
  debe(await hash(p) === '#/tareas/3/+editar' && await p.locator('[data-campo="titulo"] textarea').inputValue() === 'Nube Baja: propuesta de carta de invierno', 'computer: editing starts from the task');
  await p.locator('[data-campo="titulo"] textarea').fill('Nube Baja: carta de invierno, con precios'); await p.locator('aside button:has-text("Guardar")').click(); await w(p);
  debe(await hash(p) === '#/tareas/3' && (await txt(p, 'tr[data-k="3"]')).includes('con precios'), 'computer: the edit is saved and the task stays open');
  await p.locator('aside button:has-text("Cambiar fecha")').click(); await w(p); await p.locator('[data-campo="cuando"] button:text-is("Mañana")').click(); await w(p); await p.locator('aside button:has-text("Guardar")').click(); await w(p);
  debe((await txt(p, 'tr[data-k="3"]')).includes('Jue 17'), 'computer: the new date shows in the list');
  await p.locator('aside button:has-text("Editar")').click(); await w(p); await p.locator('[data-campo="titulo"] textarea').fill('No guardar'); await p.locator('aside button:text-is("Cancelar")').click(); await w(p);
  debe(await hash(p) === '#/tareas/3' && !(await txt(p, 'tr[data-k="3"]')).includes('No guardar'), 'computer: Cancelar closes without saving');
  await p.goto(`${base}#/buzon`); await w(p); await p.locator('.marco > section button:has-text("Nueva pregunta")').click(); await w(p);
  await p.locator('[data-campo="para"] button:text-is("Daniel")').click(); await w(p); await p.locator('[data-campo="texto"] textarea').fill('¿Cuándo llega el reporte de Ópalo?'); await p.locator('aside button:has-text("Preguntar")').click(); await w(p);
  const q = p.locator('tr:has-text("¿Cuándo llega el reporte de Ópalo?")'); debe(await hash(p) === '#/buzon' && (await q.innerText()).includes('Daniel') && (await q.innerText()).includes('Sin responder'), 'computer: the new question waits in the Buzón');
  await q.click(); await w(p); await p.locator('aside button:has-text("Cambiar la pregunta")').click(); await w(p); await p.locator('[data-campo="texto"] textarea').fill('¿Cuándo llega el reporte?'); await p.locator('aside button:has-text("Guardar")').click(); await w(p);
  debe(await p.locator('tr:has-text("¿Cuándo llega el reporte?")').count() === 1, 'computer: the question was changed');
  await p.close(); }
{ const p = await abre('#/tareas/4', 390);
  await p.locator('[role="dialog"] button:has-text("Cambiar fecha")').click(); await w(p);
  debe(await hash(p) === '#/tareas/4/+fecha' && (await txt(p, '[role="dialog"]')).includes('Cambiar fecha'), 'phone: the form is a sheet');
  await p.locator('[data-campo="cuando"] button:text-is("Mañana")').click(); await w(p); await p.locator('[role="dialog"] button:has-text("Guardar")').click(); await w(p);
  debe(await hash(p) === '#/tareas/4' && (await txt(p, '[role="dialog"]')).includes('Jueves 17 dic'), 'phone: saved, back on the task with its new date');
  await p.goto(`${base}#/buzon`); await w(p); await p.locator('button:has-text("Nueva pregunta")').click(); await w(p); debe(await hash(p) === '#/buzon/+pregunta', 'phone: Dirección asks from her Buzón');
  await p.locator('[role="dialog"] button[aria-label="Cerrar"]').click(); await w(p); debe(await hash(p) === '#/buzon', 'phone: closing the sheet goes back');
  await p.close(); }
console.log(fallos.length ? 'FALLA: ' + fallos.join(' | ') : 'Los formularios abren, dicen qué falta, guardan y cierran, en computadora y en teléfono'); await nav.close(); process.exit(fallos.length ? 1 : 0);
