// A rep's day on purpose (22 Dec 2026, after Carlos's and José Luis's reports): the flows they use every day, with the
// mistakes people make — three contacts in a row from Registrar, a double tap on Guardar, the app left with half a note,
// saving with nothing, no signal, correcting a contact, closing a request from Dirección. Saves go to app.mjs's stand-in.
//   node dia.mjs <address of app.mjs> <width>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const { chromium } = pw;
const [U, ancho] = [process.argv[2], +process.argv[3] || 390];
const b = await chromium.launch(), fallas = [], ok = [];
const debe = (c, m) => (c ? ok : fallas).push(m);
async function pagina(w = ancho) { const p = await b.newPage({ viewport: { width: w, height: w < 600 ? 844 : 900 } }); p.on('pageerror', (e) => fallas.push('ERROR JS: ' + e.message));
  await p.addInitScript(() => { window.open = () => ({ close() {}, location: {} }); }); await p.goto(U + '#/inicio'); await p.waitForTimeout(1200); return p; }
const w = (p, ms = 450) => p.waitForTimeout(ms), h = (p) => p.evaluate(() => location.hash);
const F = '[role=dialog], aside, .encima';
const toca = async (p, t, sc = F) => { await p.locator(sc).locator(`button:text-is("${t}")`).first().click({ timeout: 4000 }); await w(p, 250); };
const nota = (p) => p.locator(`${F}`).locator('textarea').first();
const datos = (p) => p.evaluate(async () => (await (await fetch('../api/data', { cache: 'no-store' })).json()));
const desdeMenu = async (p, i = 0) => { await p.getByRole('button', { name: 'Registrar' }).first().click(); await w(p); let L = p.locator('[data-ir*="+contacto"]'); let n = await L.count();
  if (!n && await p.locator('#busca').count()) { await p.locator('#busca').pressSequentially('a'); await w(p, 400); L = p.locator('[data-ir*="+contacto"]'); n = await L.count(); }
  if (!n) { fallas.push('el menú Registrar no ofrece ninguna cuenta'); return false; } await L.nth(Math.min(i, n - 1)).click(); await w(p, 800); return true; };
const tel = ancho < 600;

// 1. three contacts in a row from the Registrar menu: each one back where it started
{ const p = await pagina(); const n0 = (await datos(p)).contactos.length;
  for (let i = 0; i < 3; i++) {
    if (!(await desdeMenu(p))) { fallas.push('1: el menú ya no ofrece cuentas'); break; }
    await toca(p, 'WhatsApp'); await toca(p, 'No contestó'); await toca(p, 'Mañana'); await toca(p, 'Guardar'); await w(p, 900);
    debe(await h(p) === '#/inicio', `1: contacto ${i + 1} desde el menú regresa a Inicio (${await h(p)})`);
  }
  debe((await datos(p)).contactos.length === n0 + 3, '1: los tres contactos quedaron, sin repetidos'); await p.close(); }

// 2. double tap on Guardar: one contact, not two
{ const p = await pagina(); const n0 = (await datos(p)).contactos.length;
  await desdeMenu(p); await toca(p, 'Llamada'); await toca(p, 'Lo va a pensar'); await toca(p, 'En una semana');
  const g = p.locator(F).locator('button:text-is("Guardar")').first(); await Promise.all([g.click().catch(() => {}), g.click({ delay: 30 }).catch(() => {})]); await w(p, 1500);
  debe((await datos(p)).contactos.length === n0 + 1, `2: doble toque en Guardar guarda uno (${(await datos(p)).contactos.length - n0})`); await p.close(); }

// 3. typed and left alone: nothing is lost when the app is left and come back to
{ const p = await pagina(); await desdeMenu(p); await toca(p, 'Visita'); await nota(p).fill('Nota larga a medio escribir');
  await p.evaluate(() => { dispatchEvent(new Event('blur')); document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('focus')); dispatchEvent(new Event('online')); }); await w(p, 3000);
  debe((await nota(p).inputValue().catch(() => '')) === 'Nota larga a medio escribir', '3: lo escrito sigue ahí al volver a la app');
  if (tel) { await p.setViewportSize({ width: 844, height: 390 }); await w(p, 800); debe((await nota(p).inputValue().catch(() => '')) === 'Nota larga a medio escribir', '3: girar el teléfono no borra lo escrito'); }
  await p.close(); }

// 4. save with nothing: it says what is missing; filled in, it saves
{ const p = await pagina(); await desdeMenu(p); const antes = await h(p); await toca(p, 'Guardar'); await w(p, 600);
  debe(await h(p) === antes && (await p.locator(F).innerText()).includes('Elige cómo quedó o escribe qué pasó'), '4: sin nada no guarda y dice qué falta');
  await nota(p).fill('Ya con nota'); await toca(p, 'Guardar'); await w(p, 900); debe(await h(p) === '#/inicio', '4: corregido, guarda y regresa'); await p.close(); }

// 5. no signal: says so, keeps the text, sends itself when back
{ const p = await pagina(); await desdeMenu(p); await toca(p, 'Correo'); await nota(p).fill('Sin señal en la sierra');
  await p.route('**/api/actividad', (r) => r.abort()); await toca(p, 'Guardar'); await w(p, 800);
  debe((await p.locator(F).innerText()).includes('Sin conexión') && (await nota(p).inputValue()) === 'Sin señal en la sierra', '5: sin señal lo dice y no pierde lo escrito');
  await p.unroute('**/api/actividad'); await p.evaluate(() => dispatchEvent(new Event('online'))); await w(p, 1500);
  debe(await h(p) === '#/inicio' && (await datos(p)).contactos.some((c) => c.resultado.includes('Sin señal en la sierra')), '5: regresa la señal y se manda solo'); await p.close(); }

// 6. correct: today's contact moved to yesterday, a next date before the contact is refused
{ const p = await pagina(); if (!(await desdeMenu(p))) { await p.close(); } else { await toca(p, 'Visita'); await nota(p).fill('Para corregir'); await toca(p, 'Mañana'); await toca(p, 'Guardar'); await w(p, 900);
  await p.locator('#aviso button:text-is("Corregir")').click(); await w(p, 700);
  const D = await datos(p), ayer = new Date(Date.parse(D.hoy + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10), antes = new Date(Date.parse(D.hoy + 'T12:00:00Z') - 3 * 864e5).toISOString().slice(0, 10);
  const pon = async (k, v) => { const c = p.locator(`${F}`).locator(`[data-campo="${k}"]`).first(); if (!(await c.count())) return false; await c.locator('button').first().click(); await w(p, 200);
    await c.locator('input[type="date"]').evaluate((i, v) => { i.value = v; i.dispatchEvent(new Event('change')); }, v); await w(p, 300); return true; };
  debe(await pon('fecha', ayer), '6: el campo de fecha se puede cambiar'); await pon('proximo', antes); await w(p, 300);
  await p.locator(F).locator('button:text-is("Guardar corrección")').first().click(); await w(p, 700);
  debe((await p.locator('.encima, [role=dialog]').first().innerText().catch(() => '')).includes('después del contacto'), '6: un próximo antes del contacto no se acepta');
  await pon('proximo', ''); await p.locator(F).locator('button:text-is("Guardar corrección")').first().click(); await w(p, 1000);
  debe((await datos(p)).contactos.some((c) => c.resultado.includes('Para corregir') && c.fecha === ayer), '6: la fecha corregida quedó'); await p.close(); } }

// 7. a request from Dirección: a note, done, gone from the list; back is the list
{ const p = await pagina(); const L = p.locator('[data-ir^="#/tareas/"]'); if (await L.count()) { const ir = await L.first().getAttribute('data-ir'); await L.first().click(); await w(p, 700);
    const T = '[role=dialog], aside, main'; const ta = p.locator(T).locator('textarea').first(); if (await ta.count()) { await ta.fill('Avance: hablé con el cliente'); await p.locator(T).locator('button:text-is("Guardar nota")').first().click().catch(() => {}); await w(p, 800); }
    debe((await p.locator(T).first().innerText()).includes('Avance: hablé con el cliente'), '7: la nota de la tarea se ve');
    await p.locator(T).locator('button:text-is("Marcar hecha")').first().click().catch(() => fallas.push('7: no hay Marcar hecha')); await w(p, 700);
    if (await p.locator('#res').count()) { await p.locator('#res').fill('Listo: pasé mis clientes'); await p.locator(T).locator('button:text-is("Marcar hecha")').first().click(); await w(p, 900); }
    else fallas.push('7: Marcar hecha no abre dónde escribir qué resultó');
    const D = await datos(p), id = Number(ir.split('/').pop());
    debe((D.tareas || []).find((t) => t.id === id)?.estado === 'hecha', '7: la tarea quedó hecha');
    await p.goto(U + '#/inicio'); await w(p, 900); debe(!(await p.locator(`[data-ir="${ir}"]`).count()), '7: ya no sale en Inicio'); }
  else if (process.env.ROL !== 'dir') fallas.push('7: no hay tareas en Inicio'); await p.close(); } // Dirección asks for tasks; none are addressed to it

console.log(JSON.stringify({ ancho, pasan: ok.length, fallas }, null, 1));
await b.close();
