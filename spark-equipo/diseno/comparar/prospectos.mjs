// Walks Prospectos on the invented model, as Dirección on the computer and as a rep on the phone: the leads (one handed out
// as a task, one added by hand, one closed, one passed to an account), the zones and their prospects (a first contact, a
// value said and taken back), the United States and the distributors. The saves go to the stand-in of app.mjs.
//   DATOS=modelo SERVIR=1 node app.mjs   and   DATOS=modelo:rep SERVIR=1 node app.mjs      then      node prospectos.mjs <Dirección's address> <the rep's address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); p.setDefaultTimeout(6000);
  await p.goto(`${base}#/inicio`); await p.waitForSelector('.marco'); await p.goto(`${base}${ruta}`); await p.waitForTimeout(400); return p; };
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash)), txt = (p, sel) => p.locator(sel).first().innerText({ timeout: 3000 }).then((t) => t.replace(/\s+/g, ' ')).catch(() => '(no está)'), w = (p) => p.waitForTimeout(350), hay = async (p, sel, t) => (await txt(p, sel)).includes(t);
const ancho = (p) => p.evaluate(() => document.documentElement.scrollWidth), boton = (p, t, en = '.marco') => p.locator(`${en} button, ${en} a`).filter({ hasText: new RegExp(t) }).first();
const pestana = async (p, t) => { await p.locator('.marco nav button').filter({ hasText: new RegExp(`^${t}`) }).first().click(); await w(p); };
const vista = async (p, t) => { await p.locator('.marco [aria-label="Vista"] button').filter({ hasText: new RegExp(`^${t}`) }).click(); await w(p); };
const fila = (p, t) => p.locator('.marco table tbody tr').filter({ hasText: t }).first();

// ---------------- The Embudo: the cash by month, how close the estimate came, the two pipelines ----------------
{ const p = await abre(dir, '#/prospectos/embudo', 1366);
  debe(await hay(p, '.marco', 'Lo que entra por mes') && await hay(p, '.marco', 'Cómo le atinamos') && await hay(p, '.marco', 'Ya les tocaba'), 'computer: the Embudo, its chart and the clients of today');
  debe(!(await hay(p, '.marco nav', 'Leads entrantes')), 'computer: Leads entrantes is not a tab any more');
  await vista(p, 'Clientes nuevos'); debe(await hay(p, '.marco', 'Leads sin avance') && await hay(p, '.marco', 'En proceso'), 'computer: the new clients by stage');
  await p.locator('.marco header nav a').filter({ hasText: /^Inicio$/ }).first().click(); await w(p); await p.locator('.marco header nav a').filter({ hasText: /^Prospectos$/ }).first().click(); await w(p);
  debe(await hash(p) === '#/prospectos/embudo', 'computer: Prospectos opens on the Embudo');
  await p.close(); }
{ const p = await abre(rep, '#/prospectos/embudo', 390);
  debe(await hay(p, '.marco', 'Ya les tocaba'), 'phone, rep: his clients due first');
  await p.locator('.marco button[aria-label="Etapa siguiente"]').click(); await w(p); debe(await hay(p, '.marco', 'Resto de diciembre'), 'phone, rep: the arrow moves to the next stage');
  debe((await ancho(p)) <= 390, 'phone: nothing runs off the side');
  await p.close(); }

try {
// ---------------- Dirección, on the computer ----------------
{ const p = await abre(dir, '#/prospectos/leads', 1366);
  debe(await hay(p, '.marco', 'Sin dueño') && await hay(p, '.marco aside', 'Grupo Montaña') && await hay(p, '.marco aside', 'según Pulso'), 'computer: the leads, the oldest in the card');
  // a lead is handed to someone as a task
  await fila(p, 'Andrea Solís').click(); await w(p); debe(await hash(p) === '#/prospectos/leads/gm:2' && await hay(p, '.marco aside', 'Mandar propuesta') && await hay(p, '.marco aside', 'un primer pedido típico'), 'computer: a row puts its lead in the card');
  await boton(p, '^Asignar a alguien$', '.marco aside').click(); await w(p);
  debe(await hash(p) === '#/prospectos/leads/gm:2/+lead_tarea' && await hay(p, '.marco aside', 'Tarea para este lead') && (await p.locator('.marco aside textarea').first().inputValue()) === 'Mandar propuesta', 'computer: the task of a lead starts from what Pulso says to do');
  debe((await p.locator('.marco aside textarea').nth(1).inputValue()) === 'Visita con cata para 6 personas el sábado. Contacto: andrea@ejemplo.example. Llegó por correo.', 'computer: and carries what was asked and how to reach them');
  await boton(p, '^Crear tarea$', '.marco aside').click(); await w(p); await w(p);
  debe(await hash(p) === '#/prospectos/leads/gm:2' && await hay(p, '.marco aside', 'Guardado.') && await hay(p, '.marco aside', 'Tarea de José Luis para el 18 dic: Mandar propuesta'), 'computer: with its task, the card says whose it is and for when');
  debe(await hay(p, '.marco', 'Sin avance 1') && await hay(p, '.marco', 'En proceso 3') && !(await hay(p, '.marco aside', 'Asignar a alguien')), 'computer: the lead moved to the ones in process');
  // a lead added by hand
  await boton(p, '^Nuevo lead$', '.marco section').click(); await w(p); debe((await hash(p)).endsWith('/+lead_nuevo') && await hay(p, '.marco aside', 'Lead nuevo'), 'computer: "Nuevo lead" opens its form in the card\'s place');
  await boton(p, '^Dar de alta$', '.marco aside').click(); await w(p); debe(await p.locator('.marco aside [role="alert"]').count() === 2, 'computer: a lead needs who it is and what they want');
  await p.locator('.marco aside [data-campo="nombre"] input').fill('Restaurante <Nogal>'); await p.locator('.marco aside [data-campo="pide"] textarea').fill('El chef quiere probar el Chenin Blanc.');
  await boton(p, '^Carlos$', '.marco aside').click(); await w(p); await p.locator('.marco aside [data-campo="valor"] input').fill('12,000');
  await boton(p, '^Dar de alta$', '.marco aside').click(); await w(p); await w(p);
  debe(await hash(p) === '#/prospectos/leads' && await hay(p, '.marco table', 'Restaurante <Nogal>') && await hay(p, '.marco table', 'A mano') && await hay(p, '.marco table', '$12,000') && await hay(p, '.marco', 'Sin avance 2'), 'computer: added, it is in the list as one more lead');
  debe(await p.locator('.marco table Nogal').count() === 0, 'computer: a name is text, never markup');
  // one that is nothing for sales
  await fila(p, 'Grupo Montaña').click(); await w(p); await boton(p, '^No aplica$', '.marco aside').click(); await w(p);
  debe((await hash(p)) === '#/prospectos/leads/cb:1/+lead_noaplica' && await hay(p, '.marco aside', 'No aplica para ventas'), 'computer: "No aplica" asks why');
  await boton(p, '^Cerrar lead$', '.marco aside').click(); await w(p); await w(p); debe(await hash(p) === '#/prospectos/leads' && !(await hay(p, '.marco', 'Grupo Montaña')) && await hay(p, '.marco', 'Todos 4'), 'computer: closed, it leaves the list');
  // and one that becomes an account
  await boton(p, '^Todos', '.marco main').click(); await w(p); await fila(p, 'Lucía Benítez').click(); await w(p);
  debe(await hay(p, '.marco aside', 'Anotar otro contacto') && await hay(p, '.marco aside', 'Contactado'), 'computer: a lead already contacted says so');
  await boton(p, '^Pasarlo a cuenta$', '.marco aside').click(); await w(p);
  debe(await hash(p) === '#/cuentas/directorio/+cuenta_nueva' && (await p.locator('.marco aside [data-campo="nombre"] input').inputValue()) === 'Lucía Benítez' && (await p.locator('.marco aside [data-campo="telefono"] input').inputValue()) === '4155550142', 'computer: a lead passed to an account starts the new account with its name and number');
  await p.goBack(); await w(p);

  // the zones: one opens with its territory and its prospects
  await pestana(p, 'Zonas y prospectos'); debe(await hash(p) === '#/prospectos/zonas' && await hay(p, '.marco', 'Vendido 2026 en México') && await hay(p, '.marco aside', 'CDMX y Centro'), 'computer: the zones, the widest gap first');
  await fila(p, 'Noroeste').click(); await w(p);
  debe(await hash(p) === '#/prospectos/zonas/z~noroeste' && await hay(p, '.marco aside', 'Baja California, Sonora, Sinaloa, Chihuahua, Durango y Zacatecas') && await hay(p, '.marco aside', 'Vinos del <Pacífico>') && await hay(p, '.marco aside', 'Abastos Sierra'), 'computer: a zone opens with its states and its prospects');
  await boton(p, '^Ver los 2$', '.marco aside').click(); await w(p);
  debe(await hash(p) === '#/prospectos/zonas' && await hay(p, '.marco', 'Valor al año') && (await p.locator('.marco select[aria-label="Zona"]').inputValue()) === 'Noroeste' && await p.locator('.marco table tbody tr').count() === 1, 'computer: "Ver los 2" lists the prospects of that zone');
  // a first contact with a prospect nobody had called
  await boton(p, '^Por contactar', '.marco main').click(); await w(p); debe(await hay(p, '.marco table', 'Abastos Sierra') && await hay(p, '.marco aside', 'Sin contactos registrados todavía.'), 'computer: the ones nobody has contacted');
  await boton(p, '^Registrar contacto$', '.marco aside').click(); await w(p);
  debe(await hash(p) === '#/prospectos/zonas/p~Abastos Sierra/+contacto' && await hay(p, '.marco aside', 'Abastos Sierra') && await p.locator('.marco aside [data-campo="cuenta"]').count() === 0, 'computer: the contact form opens on the prospect, with no account to look for');
  await p.locator('.marco aside textarea').first().fill('Hablé con compras: quieren lista de precios.'); await boton(p, '^Guardar$', '.marco aside').click(); await w(p); await w(p);
  debe(await hash(p) === '#/prospectos/zonas/p~Abastos Sierra' && await hay(p, '.marco aside', 'Guardado.') && await hay(p, '.marco aside', 'En proceso') && await hay(p, '.marco aside', 'Hablé con compras: quieren lista de precios.'), 'computer: with its first contact the prospect is in process, and the card tells what happened');
  // what it could be worth: said, and taken back
  await boton(p, '^Ajustar$', '.marco aside').click(); await w(p); debe((await hash(p)).endsWith('/+valor') && await hay(p, '.marco aside', 'lo que nos compra en promedio un distribuidor') && !(await hay(p, '.marco aside', 'Volver al estimado de Spark')), 'computer: the value form says what Spark estimates');
  await boton(p, '^Guardar$', '.marco aside').click(); await w(p); debe(await hay(p, '.marco aside [role="alert"]', 'Pon cuánto podría comprar en un año.'), 'computer: a value needs an amount');
  await p.locator('.marco aside [data-campo="valor"] input').fill('250,000'); await p.locator('.marco aside [data-campo="nota"] textarea').fill('Surte a 12 hoteles.'); await boton(p, '^Guardar$', '.marco aside').click(); await w(p); await w(p);
  debe(await hay(p, '.marco aside', '$250,000') && await hay(p, '.marco aside', 'Lo ajustó Eric el 16 dic.') && await hay(p, '.marco aside', '"Surte a 12 hoteles."'), 'computer: the value someone said replaces the estimate');
  await boton(p, '^Ajustar$', '.marco aside').click(); await w(p); debe((await p.locator('.marco aside [data-campo="valor"] input').inputValue()) === '250,000', 'computer: the form opens again on what was said');
  await boton(p, '^Volver al estimado de Spark$', '.marco aside').click(); await w(p); await w(p); debe(await hay(p, '.marco aside', 'Lo estima Spark') && !(await hay(p, '.marco aside', '$250,000')), 'computer: and it goes back to Spark\'s estimate');
  await boton(p, '^Hacerle tarea a Tito', '.marco aside').click().catch(() => {}); await w(p);
  // the two lists narrow the prospects
  await p.goto(`${dir}#/prospectos/zonas`); await w(p); await vista(p, 'Prospectos'); debe((await p.locator('.marco select[aria-label="Zona"]').inputValue()) === 'Noroeste' && await hay(p, '.marco main', 'Ningún prospecto en esta lista.'), 'computer: what was chosen on the place stays while on it');
  await p.locator('.marco select[aria-label="Zona"]').selectOption('Todas'); await w(p); await p.locator('.marco select[aria-label="Tipo"]').selectOption('Tiendas'); await w(p); await boton(p, '^En proceso', '.marco main').click(); await w(p);
  debe(await p.locator('.marco table tbody tr').count() === 1 && await hay(p, '.marco table', 'Selecta Occidente') && await hay(p, '.marco aside', 'Selecta Occidente'), 'computer: the kind narrows the list, and the card follows');
  await boton(p, '^Hacerle tarea a José Luis$', '.marco aside').click(); await w(p); debe(await hash(p) === '#/tareas/+tarea' && (await p.locator('.marco aside [data-campo="cuenta"] input').inputValue()) === 'Selecta Occidente', 'computer: a task about a prospect starts with whose it is and its name');
  await p.goBack(); await w(p);
  // the United States
  await vista(p, 'Estados Unidos'); debe(await hay(p, '.marco', 'Cajas enviadas en 2026') && await hay(p, '.marco aside', 'Texas') && await hay(p, '.marco aside', 'Tejas Wine Bar'), 'computer: the United States, the state with most cases in the card');
  await fila(p, 'Colorado').click(); await w(p); debe(await hash(p) === '#/prospectos/zonas/u~CO' && await hay(p, '.marco aside', 'Front Range Beverage') && await hay(p, '.marco aside', 'No sabemos en qué lugares se vende en este estado.'), 'computer: a state with a distributor and no known account says so');
  await p.locator('.marco aside button[aria-label="Cerrar"]').click(); await w(p); debe(await hash(p) === '#/prospectos/zonas' && await hay(p, '.marco', 'Cajas enviadas en 2026'), 'computer: closing the card stays on the view');
  // the distributors
  await pestana(p, 'Distribuidores'); debe(await hash(p) === '#/prospectos/distribuidores' && await hay(p, '.marco aside', 'Vinos del <Pacífico>') && await hay(p, '.marco', 'Solo fríos 1'), 'computer: the distributors, the coldest first');
  await boton(p, '^Solo fríos', '.marco main').click(); await w(p); debe(await p.locator('.marco table tbody tr').count() === 1, 'computer: only the cold ones');
  await boton(p, '^Nuevo distribuidor$', '.marco section').click(); await w(p); debe(await hash(p) === '#/cuentas/directorio/+cuenta_nueva' && await p.locator('.marco aside [data-campo="tipo"] button[aria-pressed="true"]').filter({ hasText: /^Distribuidor$/ }).count() === 1, 'computer: a new distributor is a new account of that kind');
  debe(await ancho(p) <= 1366, 'computer: nothing wider than the window');
  await p.close(); }

// ---------------- a rep, on the phone ----------------
{ const p = await abre(rep, '#/prospectos/leads', 390);
  debe(await hay(p, '.marco', 'Tus leads sin avance') && await hay(p, '.marco', 'Andrea Solís') && !(await hay(p, '.marco', 'Grupo Montaña')), 'phone: a rep sees his own leads');
  await p.locator('.marco [data-ir]').filter({ hasText: 'Andrea Solís' }).first().click(); await w(p); debe(await hash(p) === '#/prospectos/leads/gm:2' && await hay(p, '.marco', 'Qué pide') && !(await hay(p, '.marco', 'Ver la conversación')), 'phone: a lead opens as a sheet');
  await boton(p, '^Ya lo contacté$').click(); await w(p); debe((await hash(p)).endsWith('/+lead_contacte'), 'phone: "Ya lo contacté" asks what happened');
  await boton(p, '^Guardar$').click(); await w(p); debe(await p.locator('.marco [role="alert"]').count() === 1, 'phone: it needs a note');
  await p.locator('.marco textarea').fill('Le mandé precios por WhatsApp.'); await boton(p, '^Guardar$').click(); await w(p); await w(p);
  debe(await hash(p) === '#/prospectos/leads/gm:2' && await hay(p, '.marco', 'Guardado. El lead pasó a "En proceso".') && await hay(p, '.marco', 'Anotar otro contacto'), 'phone: contacted, the sheet says so');
  await p.locator('.marco button[aria-label="Cerrar"]').click(); await w(p); debe(await hash(p) === '#/prospectos/leads' && await hay(p, '.marco', 'Ninguno espera tu respuesta.'), 'phone: back on the list, nobody waits');
  // his zone and his prospects
  await pestana(p, 'Zonas y prospectos'); debe(await hash(p) === '#/prospectos/zonas' && await hay(p, '.marco', 'Tu zona') && await hay(p, '.marco', 'Bajío') && await p.locator('.marco [aria-label="Vista"]').count() === 0, 'phone: the rep\'s zone, with no other view');
  await p.locator('.marco [data-ir]').filter({ hasText: 'Bodega Querétaro Gourmet' }).first().click(); await w(p);
  debe((await hash(p)).startsWith('#/prospectos/zonas/p~Bodega Querétaro Gourmet') && await hay(p, '.marco', '$180,000') && await hay(p, '.marco', 'Lo ajustó José Luis el 12 dic.'), 'phone: a prospect\'s sheet, with the value he said');
  await boton(p, '^Ajustar$').click(); await w(p); debe((await p.locator('.marco [data-campo="valor"] input').inputValue()) === '180,000' && await hay(p, '.marco', 'Volver al estimado de Spark'), 'phone: the value form opens on it');
  await boton(p, '^Volver al estimado de Spark$').click(); await w(p); await w(p); debe(await hay(p, '.marco', 'Lo estima Spark: lo que nos compra en promedio un distribuidor.') && await hay(p, '.marco', 'Valor guardado.'), 'phone: back to the estimate');
  await boton(p, '^Registrar contacto$').click(); await w(p); debe((await hash(p)).endsWith('/+contacto') && await hay(p, '.marco', 'Bodega Querétaro Gourmet'), 'phone: a contact with the prospect');
  await p.locator('.marco button[aria-label="Cerrar"], .marco button[aria-label="Cerrar sin guardar"]').first().click(); await w(p);
  await p.locator('.marco button[aria-label="Cerrar"]').first().click(); await w(p); debe(await hash(p) === '#/prospectos/zonas', 'phone: the sheet closes back to the list');
  await pestana(p, 'Distribuidores'); debe(await hash(p) === '#/prospectos/distribuidores' && await hay(p, '.marco', 'Los que llevas, en proceso') && await p.locator('.marco [data-ir]').count() === 1, 'phone: only the distributors he carries');
  await p.locator('.marco [data-ir]').first().click(); await w(p); debe(await hash(p) === '#/prospectos/distribuidores/Bodega Querétaro Gourmet' && await hay(p, '.marco', 'Registrar contacto') && await hay(p, '.marco', 'Distribuidor con tienda · Bajío'), 'phone: a distributor opens as a sheet');
  await p.locator('.marco button[aria-label="Cerrar"]').first().click(); await w(p); debe(await hash(p) === '#/prospectos/distribuidores', 'phone: and closes back to the list');
  // the plus adds a lead too
  await p.locator('.marco button[aria-label="Registrar"]').first().click(); await w(p); debe(await hay(p, '.marco [role="dialog"]', 'Lead nuevo'), 'phone: the plus offers a new lead');
  await p.locator('.marco [role="dialog"] [data-ir]').filter({ hasText: 'Lead nuevo' }).click(); await w(p); debe(await hash(p) === '#/prospectos/leads/+lead_nuevo' && !(await hay(p, '.marco', 'De quién es')), 'phone: a rep\'s new lead is his own');
  debe(await ancho(p) <= 390, 'phone: nothing wider than the screen');
  await p.close(); }

// ---------------- Dirección, on the phone ----------------
{ const p = await abre(dir, '#/prospectos/zonas', 390);
  debe(await hay(p, '.marco', 'Vendido 2026 en México') && await p.locator('.marco [aria-label="Vista"] button').count() === 3, 'phone, Dirección: the zones, with the three views');
  await p.locator('.marco button[data-k="noroeste"]').click(); await w(p); debe(await hash(p) === '#/prospectos/zonas/z~noroeste' && await hay(p, '.marco', 'Solo Noroeste.') && await hay(p, '.marco', 'Vinos del <Pacífico>'), 'phone, Dirección: a zone leads to its prospects');
  await vista(p, 'Estados Unidos'); debe(await hash(p) === '#/prospectos/zonas' && await hay(p, '.marco', 'Cajas enviadas en 2026'), 'phone, Dirección: the United States');
  await p.locator('.marco button[data-k="TX"]').click(); await w(p); debe(await hay(p, '.marco', 'Tejas Wine Bar'), 'phone, Dirección: a state opens in place');
  await p.locator('.marco button[data-k="TX"]').click(); await w(p); debe(!(await hay(p, '.marco', 'Tejas Wine Bar')), 'phone, Dirección: and closes');
  await vista(p, 'Prospectos'); debe(await hay(p, '.marco', 'En proceso') && await p.locator('.marco [data-ir]').count() >= 4, 'phone, Dirección: every prospect in process');
  debe(await ancho(p) <= 390, 'phone, Dirección: nothing wider than the screen');
  await p.close(); }

} catch (e) { fallos.push('el paseo se detuvo: ' + String(e).split('\n').slice(0, 3).join(' ').slice(0, 300)); }
await nav.close();
console.log(fallos.length ? `FALLA (${fallos.length}):\n- ${fallos.join('\n- ')}` : 'Prospectos: el paseo pasa');
process.exit(fallos.length ? 1 : 0);
