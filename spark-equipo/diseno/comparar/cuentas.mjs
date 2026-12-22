// Walks Cuentas (Seguimiento, the card of an account, Registrar contacto, the Registrar menu and Cobranza) on the invented model:
// as Dirección on the computer and on the phone, and as a rep on the phone. The saves go to the stand-in of app.mjs.
//   DATOS=modelo SERVIR=1 node app.mjs   and   DATOS=modelo:rep SERVIR=1 node app.mjs      then      node cuentas.mjs <Dirección's address> <the rep's address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); p.setDefaultTimeout(6000); await p.goto(`${base}#/inicio`); await p.waitForSelector('.marco'); await p.goto(`${base}${ruta}`); await p.waitForTimeout(400); return p; };
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash)), txt = (p, sel) => p.locator(sel).first().innerText({ timeout: 3000 }).catch(() => '(no está)'), w = (p) => p.waitForTimeout(350), hay = async (p, sel, t) => (await txt(p, sel)).includes(t);
const fecha = async (p, k, d) => { await p.locator(`[data-campo="${k}"] button`).click(); await p.locator(`[data-campo="${k}"] input[type="date"]`).evaluate((i, v) => { i.value = v; i.dispatchEvent(new Event('change')); }, d); await w(p); };
const S = '#/cuentas/seguimiento', C = '#/cuentas/cobranza';
const chip = (p, t) => p.locator('.marco button').filter({ hasText: new RegExp(`^${t}\\s*\\d+$`) });      // a filter of the list: its name and its count

{ const p = await abre(dir, S, 1366), lista = '.marco table';
  debe(await p.locator('tr[data-k]').count() === 5 && (await txt(p, 'aside h2')) === 'Hotel Piedra Viva', 'computer: the overdue accounts, with the most overdue one open');
  await p.locator('tr[data-k="Ópalo Polanco"]').click(); await w(p);
  debe(await hash(p) === `${S}/Ópalo Polanco` && (await txt(p, 'aside h2')) === 'Ópalo Polanco' && await hay(p, 'aside', 'Registrar contacto'), 'computer: a row opens its card');
  await p.locator('.marco button:text-is("Carlos")').click(); await w(p);
  debe(await hash(p) === S && await p.locator('tr[data-k]').count() === 0 && await hay(p, '.marco', 'No hay cuentas en esta lista.'), 'computer: one person, and a list with nothing says so');
  await chip(p, 'Todas').click(); await w(p); debe(await p.locator('tr[data-k]').count() === 2, 'computer: all of Carlos\'s accounts');
  await p.locator('.marco button:text-is("Equipo")').click(); await w(p); debe(await p.locator('tr[data-k]').count() === 14, 'computer: the whole team\'s accounts');
  await chip(p, 'Vencidas').click(); await w(p); await p.locator('tr[data-k="Hotel Piedra Viva"]').click(); await w(p);
  await p.locator('aside :is(a, button):has-text("Ver los 5 registros")').click(); await w(p); debe(!(await hay(p, 'aside', 'Ver los 5 registros')) && await hay(p, 'aside', 'Pidió la lista de precios.'), 'computer: the whole history of the account');
  // a note on the account, which is not a contact
  await p.locator('aside [data-notas] textarea').fill('Cambian de gerente en enero'); await p.locator('aside [data-notas] button:has-text("Guardar nota")').click(); await w(p);
  debe(await hay(p, 'aside [data-notas]', 'Cambian de gerente en enero'), 'computer: a note on the account is saved and shown');
  await p.locator('aside button:has-text("Registrar contacto")').click(); await w(p);
  debe(await hash(p) === `${S}/Hotel Piedra Viva/+contacto` && await hay(p, 'aside', 'A nombre de') && (await txt(p, 'aside h2')) === 'Hotel Piedra Viva', 'computer: the contact form takes the card\'s place');
  await p.locator('aside button:has-text("Guardar")').click(); await w(p); debe((await txt(p, '[data-campo="nota"] [role="alert"]')) === 'Elige cómo quedó o escribe qué pasó.', 'computer: a contact with nothing in it is not saved');
  await p.locator('[data-campo="quedo"] button:text-is("Hizo pedido")').click(); await w(p); await p.locator('[data-campo="proximo"] button:text-is("En una semana")').click(); await w(p);
  await p.locator('[data-campo="sigue"] input').fill('Confirmar la entrega'); await p.locator('aside button:has-text("Guardar")').click(); await w(p);
  debe(await hash(p) === `${S}/Hotel Piedra Viva` && await hay(p, 'aside', 'Contacto guardado. También quedó en la hoja de Drive de José Luis.'), 'computer: saved, back on the card, which says so');
  debe(await p.locator('tr[data-k]').count() === 4 && await hay(p, 'aside', 'Hizo pedido') && await hay(p, 'aside', 'Confirmar la entrega'), 'computer: the account left the overdue list and its card carries the contact');
  await p.locator('aside button[aria-label="Cerrar"]').click(); await w(p); debe(await hash(p) === S && await hay(p, 'aside', 'Ninguna cuenta elegida'), 'computer: the card closes');
  // the Registrar menu
  await p.locator('header button:has-text("Registrar")').click(); await w(p);
  debe(await hash(p) === `${S}/+registrar` && await hay(p, '[role="dialog"]', 'Contacto con una cuenta') && await hay(p, '[role="dialog"]', 'Tarea para alguien del equipo'), 'computer: Registrar opens its menu');
  await p.locator('#busca').pressSequentially('opa'); await w(p);
  debe(await p.locator('#busca').inputValue() === 'opa' && await p.locator('[role="dialog"] [data-ir*="contacto"]').count() === 4 && await p.evaluate(() => document.activeElement.id === 'busca'), 'computer: the search of the menu narrows the accounts and keeps the cursor');
  await p.locator('.marco table').click({ position: { x: 5, y: 5 } }); await w(p); debe(await hash(p) === S, 'computer: a tap outside closes the menu');
  await p.locator('header button:has-text("Registrar")').click(); await w(p); await p.locator('#busca').pressSequentially('coyo'); await w(p); await p.locator('[role="dialog"] [data-ir*="contacto"]').first().click(); await w(p);
  debe(await hash(p) === `${S}/Ópalo Coyoacán/+contacto` && await p.locator('[data-campo="persona"] select').inputValue() === 'Daniel', 'computer: from the menu, the contact form of the account picked, in its owner\'s name');
  await p.locator('aside button:text-is("Cancelar")').click(); await w(p); debe(await hash(p) === S, 'computer: Cancelar goes back to where Registrar was opened');
  await p.locator('tr[data-k="Hostal Cuatro Vientos"]').click(); await w(p); await p.locator('aside :is(a, button):has-text("Hacerle una tarea a José Luis")').click(); await w(p);
  debe(await hash(p) === '#/tareas/+tarea' && await p.locator('[data-campo="persona"] button[aria-pressed="true"]').innerText() === 'José Luis' && await p.locator('[data-campo="cuenta"] input').inputValue() === 'Hostal Cuatro Vientos', 'computer: a task about the account, for whoever carries it');
  await p.close(); }

{ const p = await abre(rep, S, 390), hoja = '[role="dialog"]';
  debe(await p.locator(`[data-ir^="${S}/"]`).count() === 2 && await hay(p, '.marco', 'Hoy tocan 4 cuentas más.'), 'phone: the rep\'s overdue accounts, and what is due today');
  await p.locator(':is(a, button):has-text("Verlas")').click(); await w(p); debe(await p.locator(`[data-ir^="${S}/"]`).count() === 5, 'phone: "Verlas" shows the accounts that are on time');
  await chip(p, 'Vencidas').click(); await w(p); await p.locator(`[data-ir="${S}/${encodeURIComponent('Hotel Piedra Viva')}"]`).click(); await w(p);
  debe(await hash(p) === `${S}/Hotel Piedra Viva` && (await txt(p, `${hoja} h1`)) === 'Hotel Piedra Viva' && await hay(p, hoja, 'Vencido desde el 26 nov'), 'phone: an account opens its card');
  await p.locator(`${hoja} :is(a, button):has-text("Ver los 5 registros")`).click(); await w(p); debe(!(await hay(p, hoja, 'Ver los 5 registros')), 'phone: the whole history');
  await p.locator(`${hoja} button:has-text("Registrar contacto")`).click(); await w(p); debe(await hash(p) === `${S}/Hotel Piedra Viva/+contacto` && await hay(p, hoja, 'Cómo quedó'), 'phone: the contact form is a sheet');
  await p.locator(`${hoja} button:has-text("Guardar")`).click(); await w(p); debe((await txt(p, '[data-campo="nota"] [role="alert"]')) === 'Elige cómo quedó o escribe qué pasó.', 'phone: a contact with nothing in it is not saved');
  await p.locator('[data-campo="nota"] textarea').fill('Hablé con <Mariana>: quiere 2 cajas'); await p.locator(`${hoja} button:has-text("Más detalles")`).click(); await w(p);
  debe(await p.locator('[data-campo="nota"] textarea').inputValue() === 'Hablé con <Mariana>: quiere 2 cajas' && await hay(p, hoja, 'Qué fue') && await hay(p, hoja, 'Menos detalles'), 'phone: the details unfold and what was typed stays');
  await p.locator('[data-campo="botellas"] input').fill('24'); await p.locator(`${hoja} a:text-is("cambiar")`).click(); await w(p); debe(await p.locator('[data-campo="fecha"]').count() === 1, 'phone: "cambiar" lets the day of the contact be set');
  await fecha(p, 'fecha', '2026-12-15'); debe(await hay(p, '[data-campo="fecha"]', 'Martes 15 de diciembre') && await hay(p, hoja, 'Martes 15 de diciembre'), 'phone: the day of the contact, in words');
  await p.locator('[data-campo="proximo"] button:text-is("Otra fecha")').click(); await w(p); await p.locator(`${hoja} button:has-text("Guardar")`).click(); await w(p);
  debe((await txt(p, '[data-campo="proximo_f"] [role="alert"]')) === 'Elige la fecha.', 'phone: "Otra fecha" asks for the date');
  await fecha(p, 'proximo_f', '2027-01-08');
  await p.route('**/api/actividad', (r) => r.abort()); await p.locator(`${hoja} button:has-text("Guardar")`).click(); await w(p);
  debe(await hay(p, hoja, 'Sin conexión. No se guardó.') && await p.locator(`${hoja} button:has-text("Reintentar")`).count() === 1 && await p.locator('[data-campo="nota"] textarea').inputValue() === 'Hablé con <Mariana>: quiere 2 cajas', 'phone: with no signal it says so and keeps what was written');
  await p.unroute('**/api/actividad'); await p.evaluate(() => dispatchEvent(new Event('online'))); await w(p); await w(p);
  debe(await hash(p) === `${S}/Hotel Piedra Viva` && await hay(p, hoja, 'Contacto guardado. También quedó en tu hoja de Drive.'), 'phone: it is sent by itself when the signal is back, and the card says it was saved');
  debe(await hay(p, hoja, 'Hablé con <Mariana>: quiere 2 cajas') && await hay(p, hoja, 'Ayer · Visita') && !(await hay(p, hoja, 'Vencido desde')), 'phone: the card carries the contact, escaped, on its day, and is no longer overdue');
  await p.locator(`${hoja} button[aria-label="Cerrar"]`).click(); await w(p); debe(await hash(p) === S && await p.locator(`[data-ir^="${S}/"]`).count() === 1, 'phone: back on the list, with one overdue account less');
  // the plus
  await p.locator('button[aria-label="Registrar"]').click(); await w(p);
  debe(await hash(p) === `${S}/+registrar` && await hay(p, hoja, 'Te tocan hoy') && await p.locator(`${hoja} [data-ir*="contacto"]`).count() === 3, 'phone: the plus offers the accounts due today');
  await p.locator(`${hoja} [data-ir*="Vinoteca"]`).click(); await w(p); debe(await hash(p) === `${S}/Vinoteca Salto/+contacto` && (await txt(p, `${hoja} h1`)) === 'Vinoteca Salto', 'phone: from the plus, the contact form of the account picked');
  await p.locator('[data-campo="quedo"] button:text-is("No contestó")').click(); await w(p); await p.locator('[data-campo="proximo"] button:text-is("Mañana")').click(); await w(p); await p.locator(`${hoja} button:has-text("Guardar")`).click(); await w(p);
  // Carlos, 22 Dec: saved from the plus, the person is back where the plus was opened, to go on with the next one, and a note
  // at the bottom says what was saved and offers to correct it
  debe(await hash(p) === S && await hay(p, '#aviso', 'Contacto guardado · Vinoteca Salto') && await p.locator('#aviso button:text-is("Corregir")').count() === 1, 'phone: saved from the plus, back on the list with a note that offers to correct it');
  await p.locator('#aviso button:text-is("Corregir")').click(); await w(p);
  debe(await hash(p) === `${S}/+corregir` && (await p.locator('[role="dialog"] textarea').inputValue()).startsWith('No contestó'), 'phone: Corregir opens the contact just saved, with what was written');
  await p.locator('[role="dialog"] textarea').fill('No contestó; dejé mensaje con el gerente'); await p.locator('[role="dialog"] button:has-text("Guardar corrección")').click(); await w(p); await w(p);
  debe(await hash(p) === S && await hay(p, '#aviso', 'Corrección guardada.'), 'phone: the correction is saved and the list is back');
  await p.evaluate((h) => { location.hash = h; }, `${S}/Vinoteca Salto`); await w(p); await w(p);
  debe(await hay(p, hoja, 'dejé mensaje con el gerente'), 'phone: the account\'s card carries the corrected note');
  await p.close(); }

{ const p = await abre(dir, '#/inicio', 390), hoja = '[role="dialog"]';
  await p.locator('button[aria-label="Registrar"]').click(); await w(p); debe(await hash(p) === '#/inicio/+registrar' && await hay(p, hoja, 'Tarea para alguien del equipo'), 'phone, Dirección: the plus opens on any live screen');
  await p.locator(`${hoja} #busca`).pressSequentially('piedra'); await w(p); await p.locator(`${hoja} [data-ir*="contacto"]`).first().click(); await w(p);
  debe(await hash(p) === `${S}/Hotel Piedra Viva/+contacto` && await p.locator('[data-campo="persona"] select').inputValue() === 'José Luis', 'phone, Dirección: a contact in the name of whoever carries the account');
  await p.locator(`${hoja} button[aria-label="Cerrar"]`).click(); await w(p); debe(await hash(p) === '#/inicio', 'phone, Dirección: closing goes back to where the plus was tapped');
  await p.locator('button[aria-label="Registrar"]').click(); await w(p); await p.locator(`${hoja} button:has-text("Tarea para alguien del equipo")`).click(); await w(p);
  debe(await hash(p) === '#/tareas/+tarea', 'phone, Dirección: the plus leads to a new task');
  await p.close(); }

// Cobranza: who owes, what was done about it, and registering a follow-up
{ const p = await abre(dir, C, 1366);
  debe(await p.locator('tr[data-k]').count() === 4 && (await txt(p, 'aside h2')) === 'Norvin' && await hay(p, '.marco', 'Sin gestión en 30 días'), 'computer, Cobranza: the oldest debts, with the first client open');
  await p.locator('tr[data-k="Bar Mezquite"]').click(); await w(p); debe(await hash(p) === `${C}/Bar Mezquite` && (await txt(p, 'aside h2')) === 'Bar Mezquite' && await hay(p, 'aside', 'F-21500'), 'computer, Cobranza: a row opens what that client owes');
  await p.locator('aside button:has-text("Registrar gestión")').click(); await w(p);
  debe(await hash(p) === `${C}/Bar Mezquite/+cobro` && await hay(p, 'aside', 'Saldo $21,500 en 1 factura. La más antigua venció hace 97 días.'), 'computer, Cobranza: the follow-up form takes the card\'s place');
  await p.locator('aside button:has-text("Guardar")').click(); await w(p); debe((await txt(p, '[data-campo="nota"] [role="alert"]')) === 'Falta este dato.', 'computer, Cobranza: a follow-up needs what happened');
  await p.locator('[data-campo="nota"] textarea').fill('Hablé con Tomás: paga la mitad el <22>'); await fecha(p, 'promesa', '2026-12-22'); await p.locator('[data-campo="monto"] input').fill('10,750');
  await p.locator('aside button:has-text("Guardar")').click(); await w(p);
  debe(await hash(p) === `${C}/Bar Mezquite` && await hay(p, 'aside', 'Hablé con Tomás: paga la mitad el <22>. Prometió pagar el 22 dic: $10,750.') && await hay(p, 'aside', '$10,750'), 'computer, Cobranza: saved, the card carries the follow-up and the promise');
  debe(await hay(p, 'tr[data-k="Bar Mezquite"]', 'Hoy. Hablé con Tomás') && await hay(p, 'tr[data-k="Bar Mezquite"]', '$10,750') && !(await hay(p, '.marco section', 'Bar Mezquite · José Luis')), 'computer, Cobranza: the list says so and the client no longer waits for a call');
  await p.locator('.marco a:text-is("Abrir")').first().click(); await w(p); debe(await hash(p) === `${C}/Norvin` && (await txt(p, 'aside h2')) === 'Norvin', 'computer, Cobranza: "Abrir" opens the client that needs a call');
  await chip(p, 'Por conciliar').click(); await w(p); debe(await p.locator('tr[data-k]').count() === 1 && await hay(p, '.marco table', 'Público en general') && await hay(p, '.marco', 'toca a Contabilidad'), 'computer, Cobranza: what the books have to reconcile, apart');
  await p.locator('.marco button:text-is("Carlos")').click(); await w(p); await chip(p, 'Todas').click(); await w(p); debe(await p.locator('tr[data-k]').count() === 1 && await hay(p, '.marco', '$135,900'), 'computer, Cobranza: one person\'s clients');
  await p.locator('aside :is(a, button):has-text("Abrir la ficha de la cuenta")').click(); await w(p); debe(await hash(p) === `${S}/Norvin`, 'computer, Cobranza: from the debt to the account\'s card');
  await p.close(); }
{ const p = await abre(rep, C, 390), hoja = '[role="dialog"]';
  debe(await hay(p, '.marco', 'Por cobrar de tus cuentas') && await hay(p, '.marco', '$59,100') && await p.locator(`[data-ir^="${C}/"]`).count() === 5, 'phone, Cobranza: what the rep\'s clients owe');
  await p.locator(`[data-ir="${C}/${encodeURIComponent('La Barra de Ana')}"]`).click(); await w(p);
  debe(await hash(p) === `${C}/La Barra de Ana` && (await txt(p, `${hoja} h1`)) === 'La Barra de Ana' && await hay(p, hoja, 'Prometió pagar el 19 dic'), 'phone, Cobranza: a client opens as a sheet');
  await p.locator(`${hoja} button:has-text("Registrar gestión")`).click(); await w(p); await p.locator('[data-campo="nota"] textarea').fill('Confirmó la transferencia'); await p.locator(`${hoja} button:has-text("Guardar")`).click(); await w(p);
  debe(await hash(p) === `${C}/La Barra de Ana` && await hay(p, hoja, 'Confirmó la transferencia.') && await hay(p, hoja, '16 dic (José Luis)'), 'phone, Cobranza: the follow-up is saved and shows on the client');
  await p.locator(`${hoja} button[aria-label="Cerrar"]`).click(); await w(p); debe(await hash(p) === C, 'phone, Cobranza: back on the list');
  await chip(p, 'Todas').click(); await w(p); debe(await p.locator(`.marco > div [data-ir^="${C}/"]`).count() >= 4, 'phone, Cobranza: every client that owes');
  await p.close(); }
console.log(fallos.length ? 'FALLA: ' + fallos.join(' | ') : 'Cuentas: Seguimiento, la ficha, registrar un contacto, el menú de Registrar y Cobranza funcionan en computadora y en teléfono'); await nav.close(); process.exit(fallos.length ? 1 : 0);
