// Walks Cuentas, Directorio on the invented model: as Dirección on the computer and as a rep on the phone: the book, its search
// and its filters, the card of a line, what is known of an account, its survey and a new account. The saves go to the stand-in of app.mjs.
//   DATOS=modelo SERVIR=1 node app.mjs   and   DATOS=modelo:rep SERVIR=1 node app.mjs      then      node directorio.mjs <Dirección's address> <the rep's address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
// WhatsApp is not reached from here: the window a survey opens gets a stand-in page, and its address says what was sent
const abre = async (base, ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); p.setDefaultTimeout(6000);
  await p.context().route(/wa\.me/, (r) => r.fulfill({ contentType: 'text/html', body: 'wa' })); await p.goto(`${base}#/inicio`); await p.waitForSelector('.marco'); await p.goto(`${base}${ruta}`); await p.waitForTimeout(400); return p; };
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash)), txt = (p, sel) => p.locator(sel).first().innerText({ timeout: 3000 }).catch(() => '(no está)'), w = (p) => p.waitForTimeout(350), hay = async (p, sel, t) => (await txt(p, sel)).includes(t);
const D = '#/cuentas/directorio', H = `${D}/hotel piedra viva`, chip = (p, t) => p.locator('.marco button').filter({ hasText: new RegExp(`^${t}\\s*\\d+$`) });
const sale = async (p, boton) => { const [v] = await Promise.all([p.waitForEvent('popup'), boton.click()]); await v.waitForURL(/wa\.me/, { timeout: 5000 }).catch(() => {}); const a = decodeURIComponent(v.url()); await v.close(); await w(p); return a; };

{ const p = await abre(dir, D, 1366), fila = 'tr[data-k="hotel piedra viva"]';
  debe(await p.locator('tr[data-k]').count() === 7 && (await txt(p, 'aside h2')) === 'Café Nuevo' && await hay(p, '.marco', 'Faltan datos en 3 cuentas.'), 'computer: the book by zone, what is missing, and the first line open');
  await p.locator(fila).click(); await w(p); debe(await hash(p) === H && (await txt(p, 'aside h2')) === 'Hotel Piedra Viva' && await hay(p, 'aside', 'Encuesta para Mariana Ruiz'), 'computer: a row opens its card');
  await p.locator('#busca-dir').pressSequentially('ana'); await w(p);
  debe(await p.locator('tr[data-k]').count() === 1 && await hay(p, '.marco table', 'Rosa de Sal') && await p.locator('#busca-dir').inputValue() === 'ana' && await p.evaluate(() => document.activeElement.id === 'busca-dir') && (await txt(p, 'aside h2')) === 'Hotel Piedra Viva',
    'computer: the search finds Ana and not everybody in Guanajuato, keeps the cursor and leaves the open card alone');
  await p.locator('#busca-dir').fill('zzz'); await w(p); debe(await p.locator('tr[data-k]').count() === 0 && await hay(p, '.marco', 'Ninguna cuenta con eso.'), 'computer: a search with nothing says so');
  await p.locator('#busca-dir').fill(''); await w(p); await chip(p, 'Incompletas').click(); await w(p);
  debe(await p.locator('tr[data-k]').count() === 3 && await hash(p) === D && (await txt(p, 'aside h2')) === 'Café Nuevo', 'computer: the incomplete ones, with the first of them open');
  await chip(p, 'Estados Unidos').click(); await w(p); debe(await p.locator('tr[data-k]').count() === 2 && !(await hay(p, '.marco table', 'Falta')) && await hay(p, 'aside', 'tom@lonestar.example'), 'computer: the accounts in the United States, with nothing asked of them');
  await p.locator('tr[data-k="tejas wine bar"]').click(); await w(p); debe(await hay(p, 'aside', 'Sin contacto anotado.') && await hay(p, 'aside', '14 cajas en 2026') && !(await hay(p, 'aside', 'Encuesta')), 'computer: an account of the importer\'s report, as it is');
  await chip(p, 'Todas').click(); await w(p); await p.locator('.marco :is(a, button):text-is("Ver los 5")').click(); await w(p); debe(await hay(p, '.marco', 'Bayou Cellars') && !(await hay(p, '.marco', 'Ver los 5')), 'computer: every distributor in the United States');
  // what is known of an account
  await p.locator(fila).click(); await w(p); await p.locator('aside button:text-is("Editar")').click(); await w(p);
  debe(await hash(p) === `${H}/+cuenta` && await hay(p, 'aside', 'Lo que cambies aquí cambia en su ficha.') && await p.locator('[data-campo="contacto"] input').inputValue() === 'Mariana Ruiz', 'computer: Editar opens what is known, in the card\'s place');
  await p.locator('[data-campo="email"] input').fill('mariana@piedraviva.example'); await p.locator('[data-campo="botellas"] input').fill('36'); await p.locator('aside button:has-text("Guardar")').click(); await w(p);
  debe(await hash(p) === H && await hay(p, 'aside', 'mariana@piedraviva.example') && await hay(p, 'aside', '36 botellas al mes.') && await hay(p, 'aside', 'Actualizada') && !(await hay(p, fila, 'Falta')), 'computer: saved, the card and the row carry it');
  debe(await hay(p, '.marco', 'Faltan datos en 2 cuentas.') && (await txt(p, '.marco section')).replace(/\s+/g, ' ').includes('Con datos completos 3 de 5'), 'computer: and the book counts one more complete');
  // its survey
  await p.locator('aside button:text-is("Cambiar el mensaje")').click(); await w(p);
  debe(await hash(p) === `${H}/+encuesta` && (await p.locator('[data-campo="mensaje"] textarea').inputValue()).startsWith('Hola Mariana, soy Eric, de Dos Búhos.') && await hay(p, 'aside', 'La última fue el 14 de septiembre: contento.'), 'computer: the survey\'s message can be changed');
  await p.locator('[data-campo="medio"] button:text-is("Correo")').click(); await w(p); debe(await hay(p, 'aside', 'Mandar por correo'), 'computer: by mail too');
  await p.locator('[data-campo="medio"] button:text-is("WhatsApp")').click(); await w(p); await p.locator('[data-campo="mensaje"] textarea').fill('Hola Mariana, ¿cómo vamos?');
  let a = await sale(p, p.locator('aside button:has-text("Mandar por WhatsApp")'));
  debe(a === 'https://wa.me/524155550100?text=Hola Mariana, ¿cómo vamos? https://encuesta.example/e/t4' && await hash(p) === H && await hay(p, fila, 'Enviada hoy') && await hay(p, 'aside', 'Enviada el 16 dic, sin respuesta.') && await hay(p, 'aside', 'Volver a enviar por WhatsApp'), 'computer: the changed message goes out by WhatsApp with the link, and the book says it was sent');
  await p.locator('tr[data-k="casa olmo"]').click(); await w(p); a = await sale(p, p.locator('aside button:has-text("Volver a enviar por WhatsApp")'));
  debe(a === 'https://wa.me/525555550142?text=Hola Raúl, soy Eric, de Dos Búhos. Te dejo otra vez la encuesta: son 20 segundos para decirnos cómo te hemos atendido. Es una carita y un comentario. https://encuesta.example/e/t3' && await hay(p, 'tr[data-k="casa olmo"]', 'Enviada hace 3 días'),
    'computer: a survey still waiting for its answer goes again with the same link, and no other is registered');
  await p.locator('tr[data-k="fonda ambar"]').click(); await w(p); a = await sale(p, p.locator('aside button:has-text("Enviar por WhatsApp")'));
  debe(a.startsWith('https://wa.me/?text=Hola, soy Eric, de Dos Búhos.') && a.endsWith('https://encuesta.example/e/t5') && await hay(p, 'tr[data-k="fonda ambar"]', 'Enviada hoy'), 'computer: from the card, the survey goes out as written; with no number, WhatsApp asks whom to send it to');
  // a new account
  await p.locator('.marco button:has-text("Nueva cuenta")').click(); await w(p); debe(await hash(p) === `${D}/+cuenta_nueva` && await hay(p, 'aside', 'Cliente o prospecto nuevo') && await hay(p, 'aside', 'Quién la lleva'), 'computer: Nueva cuenta opens its form');
  await p.locator('aside button:has-text("Crear cuenta")').click(); await w(p); debe((await p.locator('aside [role="alert"]').allInnerTexts()).join('|') === 'Falta este dato.|Pon un teléfono o un correo.', 'computer: an account needs a name and a way to reach it');
  await p.locator('[data-campo="nombre"] input').fill('hotel piedra VIVA'); await p.locator('[data-campo="telefono"] input').fill('415 555 0177'); await p.locator('aside button:has-text("Crear cuenta")').click(); await w(p);
  debe((await txt(p, '[data-campo="nombre"] [role="alert"]')) === 'Ya hay una cuenta con ese nombre.', 'computer: no two accounts of one name');
  await p.locator('[data-campo="nombre"] input').fill('Hacienda El Mirador'); await p.locator('[data-campo="tipo"] button:text-is("Hotel")').click(); await w(p); await p.locator('[data-campo="persona"] button:text-is("Carlos")').click(); await w(p);
  await p.locator('aside button:has-text("Crear cuenta")').click(); await w(p);
  debe(await hash(p) === `${D}/hacienda el mirador` && (await txt(p, 'aside h2')) === 'Hacienda El Mirador' && await hay(p, 'aside', 'la atiende Carlos') && await p.locator('tr[data-k]').count() === 8 && !(await hay(p, 'aside', 'Encuesta para')), 'computer: created, its line is open, in its zone and in Carlos\'s name');
  await p.locator(fila).click(); await w(p); await p.locator('aside :is(a, button):has-text("Abrir su seguimiento")').click(); await w(p); debe(await hash(p) === '#/cuentas/seguimiento/Hotel Piedra Viva', 'computer: from the line to the account\'s follow-up');
  await p.goBack(); await w(p); debe(await hash(p) === H, 'computer: and back');
  await p.locator('aside button[aria-label="Cerrar"]').click(); await w(p); debe(await hash(p) === D && await hay(p, 'aside', 'Ninguna cuenta elegida'), 'computer: the card closes');
  await p.close(); }

{ const p = await abre(rep, D, 390), hoja = '[role="dialog"]', filas = `[data-ir^="${D}/"]`;
  debe(await p.locator(filas).count() === 4 && await hay(p, '.marco', '1 de 4') && !(await hay(p, '.marco', 'Casa Olmo')), 'phone: the rep\'s book, and the prospects nobody carries');
  await p.locator('#busca-dir').pressSequentially('ana'); await w(p); debe(await p.locator(filas).count() === 1 && await p.evaluate(() => document.activeElement.id === 'busca-dir'), 'phone: the search narrows the book and keeps the cursor');
  await p.locator('#busca-dir').fill(''); await w(p); await chip(p, 'Incompletas').click(); await w(p); debe(await p.locator(filas).count() === 3, 'phone: the incomplete ones');
  await p.locator(`[data-ir="${D}/hotel%20piedra%20viva"]`).click(); await w(p);
  debe(await hash(p) === H && (await txt(p, `${hoja} h1`)) === 'Hotel Piedra Viva' && await hay(p, hoja, 'Registrar contacto') && await hay(p, hoja, 'Enviar encuesta'), 'phone: a line opens the account\'s card');
  await p.locator(`${hoja} :is(a, button):text-is("Editar")`).click(); await w(p); debe(await hash(p) === `${H}/+cuenta` && await p.locator('[data-campo="telefono"] input').inputValue() === '415 555 0100', 'phone: Editar opens what is known of it');
  await p.locator('[data-campo="email"] input').fill('mariana@piedraviva.example'); await p.locator(`${hoja} button:has-text("Guardar")`).click(); await w(p);
  debe(await hash(p) === H && await hay(p, hoja, 'mariana@piedraviva.example') && await hay(p, hoja, 'Datos guardados.') && !(await hay(p, hoja, 'Contacto guardado')), 'phone: saved, the card carries it and says what was saved');
  await p.locator(`${hoja} button:has-text("Enviar encuesta")`).click(); await w(p); debe(await hash(p) === `${H}/+encuesta` && (await p.locator('[data-campo="mensaje"] textarea').inputValue()).startsWith('Hola Mariana, soy José Luis, de Dos Búhos.'), 'phone: the survey, in the rep\'s name');
  await p.locator('[data-campo="mensaje"] textarea').fill(' '); await p.locator(`${hoja} button:has-text("Mandar por WhatsApp")`).click(); await w(p); debe((await txt(p, '[data-campo="mensaje"] [role="alert"]')) === 'Falta este dato.' && p.context().pages().length === 1, 'phone: a survey with no message is not sent, and no window is left open');
  await p.locator('[data-campo="mensaje"] textarea').fill('Hola Mariana, ¿nos ayudas?'); const a = await sale(p, p.locator(`${hoja} button:has-text("Mandar por WhatsApp")`));
  debe(a === 'https://wa.me/524155550100?text=Hola Mariana, ¿nos ayudas? https://encuesta.example/e/t4' && await hash(p) === H && await hay(p, hoja, 'Encuesta registrada. Falta enviar el mensaje que se abrió.') && (await txt(p, hoja)).replace(/\s+/g, ' ').includes('Encuesta Enviada El 16 dic, sin respuesta'),
    'phone: the survey goes out by WhatsApp with its link, and the card says it was sent');
  await p.locator(`${hoja} button[aria-label="Cerrar"]`).click(); await w(p); debe(await hash(p) === D, 'phone: back on the book');
  // a new account, from the plus
  await p.locator('button[aria-label="Registrar"]').click(); await w(p); await p.locator(`${hoja} :is(a, button):has-text("Cliente o prospecto nuevo")`).click(); await w(p);
  debe(await hash(p) === `${D}/+cuenta_nueva` && (await txt(p, `${hoja} h1`)) === 'Cliente o prospecto nuevo' && !(await hay(p, hoja, 'Quién la lleva')), 'phone: the plus leads to a new account, the rep\'s own');
  await p.locator('[data-campo="nombre"] input').fill('Bar La Curva'); await p.locator('[data-campo="tipo"] button:text-is("Bar")').click(); await w(p); await p.locator('[data-campo="email"] input').fill('hola@lacurva.example'); await p.locator(`${hoja} button:has-text("Crear cuenta")`).click(); await w(p);
  debe(await hash(p) === `${D}/bar la curva` && (await txt(p, `${hoja} h1`)) === 'Bar La Curva' && await hay(p, hoja, 'Todavía no compra y no tiene contactos en el CRM.') && await hay(p, hoja, 'Cuenta creada.') && await hay(p, hoja, 'hola@lacurva.example'),
    'phone: created, its card is open and says what it is');
  await p.locator(`${hoja} button:has-text("Registrar contacto")`).click(); await w(p); debe(await hash(p) === '#/cuentas/seguimiento/Bar La Curva/+contacto' && (await txt(p, `${hoja} h1`)) === 'Bar La Curva', 'phone: and its first contact can be registered from there');
  await p.goBack(); await w(p); await p.locator(`${hoja} button[aria-label="Cerrar"]`).click(); await w(p); await chip(p, 'Todas').click(); await w(p); debe(await hash(p) === D && await p.locator(filas).count() === 5 && await hay(p, '.marco', 'Bar La Curva'), 'phone: back on the book, which now has it');
  await p.close(); }
console.log(fallos.length ? 'FALLA: ' + fallos.join(' | ') : 'Directorio: el libro, su búsqueda, la ficha, editar una cuenta, su encuesta y una cuenta nueva funcionan en computadora y en teléfono'); await nav.close(); process.exit(fallos.length ? 1 : 0);
