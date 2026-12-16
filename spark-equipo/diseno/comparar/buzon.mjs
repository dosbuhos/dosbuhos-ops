// Walks Buzón on the invented model: Dirección on the computer (a note, reopening and removing a question, the people and
// the kinds of message, a notice that leads somewhere), then a rep answering on the phone and on the computer.
//   DATOS=modelo SERVIR=1 node app.mjs  and  DATOS=modelo:rep SERVIR=1 node app.mjs,  then  node buzon.mjs <address of the first> <address of the second>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); await p.goto(`${base}#/buzon`); await p.waitForSelector('.marco'); await p.waitForTimeout(300); return p; };
const hash = (p) => p.evaluate(() => location.hash), txt = (p, sel) => p.locator(sel).first().innerText(), w = (p) => p.waitForTimeout(350);
{ const p = await abre(dir, 1366);
  debe((await txt(p, 'main')).includes('Lo que te piden en las tareas') && (await txt(p, 'main')).includes('Carlos pide moverla'), 'computer, Dirección: what people asked on their tasks, in the Buzón');
  await p.locator('section[data-k="t10"] textarea').fill('Las dos.'); await p.locator('section[data-k="t10"] button:text-is("Responder")').click(); await w(p);
  debe(!(await p.locator('section[data-k="t10"]').count()), 'computer, Dirección: answering a question on a task takes it out of the Buzón');
  debe((await txt(p, 'aside')).includes('Sin responder') && (await txt(p, 'aside')).includes('Ayer a las 18:05, en el teléfono'), 'computer: the open question is chosen, with when it was seen');
  await p.locator('aside button:text-is("Mandar nota")').click(); await w(p); debe((await txt(p, 'aside [role="alert"]')) === 'Escribe la nota.', 'computer: an empty note is refused');
  await p.locator('#nt').fill('Llámale hoy <por favor>'); await p.locator('aside button:text-is("Mandar nota")').click(); await w(p);
  debe((await txt(p, 'main button:has-text("Notas")')).includes('4') && (await txt(p, 'main table')).includes('Llámale hoy <por favor>'), 'computer: the note is in the list, escaped');
  debe(await p.locator('#nt').inputValue() === '', 'computer: the field is empty again');
  await p.locator('tr[data-k="p2"]').click(); await w(p); debe(await hash(p) === '#/buzon/p2' && (await txt(p, 'aside')).includes('Respuesta de Carlos'), 'computer: an answered question shows its answer');
  await p.locator('aside button:text-is("Reabrir")').click(); await w(p); debe((await txt(p, 'tr[data-k="p2"]')).includes('Sin responder'), 'computer: reopened, it waits again');
  await p.locator('aside a:text-is("Quitar la pregunta")').click(); await w(p); debe(await p.locator('tr[data-k="p2"]').count() === 1 && (await txt(p, 'aside')).includes('Toca otra vez para quitarla'), 'computer: removing asks for a second tap');
  await p.locator('aside a:text-is("Toca otra vez para quitarla")').click(); await w(p); debe(await p.locator('tr[data-k="p2"]').count() === 0 && await hash(p) === '#/buzon', 'computer: removed');
  await p.locator('main button:text-is("Carlos")').click(); await w(p); debe((await p.locator('main table tbody tr').allInnerTexts()).every((t) => t.includes('Carlos')), 'computer: one person\'s messages');
  await p.locator('main button:text-is("Equipo")').click(); await w(p); await p.locator('main button:has-text("Avisos")').click(); await w(p);
  debe((await p.locator('main table tbody tr').allInnerTexts()).every((t) => t.includes('Aviso de Spark')), 'computer: only the notices');
  await p.locator('tr[data-k="a0"]').click(); await w(p); await p.locator('aside button:text-is("Ver su semana")').click(); await w(p); debe((await hash(p)).startsWith('#/inicio/'), 'computer: a notice leads to what it points at');
  await p.close(); }
{ const p = await abre(rep, 390);
  debe((await txt(p, 'header')).includes('3'), 'phone, rep: opening the Buzón marks the note as seen (the bell counts the question and the two orders)');
  debe((await txt(p, '.marco')).includes('Pedidos por decir qué son'), 'phone, rep: the orders to say what they are, in the Buzón');
  await p.locator('section[data-k] button:text-is("Muestra o cortesía")').first().click(); await w(p); debe((await hash(p)).endsWith('/+confirmar'), 'phone, rep: a kind opens the order\'s form');
  debe((await p.locator('[role="dialog"] [aria-pressed="true"]').allInnerTexts()).some((x) => x.includes('Muestra o cortesía')), 'phone, rep: with that kind chosen');
  await p.goBack(); await w(p);
  await p.locator('section[data-k="1"] button:text-is("Responder")').click(); await w(p); debe((await txt(p, 'section[data-k="1"] [role="alert"]')) === 'Escribe tu respuesta.', 'phone: an empty answer is refused');
  await p.locator('section[data-k="1"] textarea').fill('Son muestras para Casa Olmo'); await p.locator('section[data-k="1"] button:text-is("Responder")').click(); await w(p);
  debe(await p.locator('section[data-k="1"]').count() === 0 && (await txt(p, '.marco')).includes('Respondiste hoy: Son muestras para Casa Olmo'), 'phone: answered, it moves to the list');
  await p.locator('button:has-text("Notas")').click(); await w(p); debe(!(await txt(p, '.marco')).includes('Aviso de Spark'), 'phone: only the notes');
  await p.close(); }
console.log(fallos.length ? 'FALLA: ' + fallos.join(' | ') : 'Buzón muestra, guarda y lleva a donde debe, en computadora y en teléfono'); await nav.close(); process.exit(fallos.length ? 1 : 0);
