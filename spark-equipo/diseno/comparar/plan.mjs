// Walks Plan on the invented model: Dirección on the computer (the Monday review, a number typed in, a commitment marked
// done, the 90-day plan shown and changed, an event authorized, a promotion's accounts) and on the phone, and a rep on the
// phone (his events: one closed, one asked for; the promotions). The saves go to the stand-in of app.mjs.
//   DATOS=modelo SERVIR=1 node app.mjs   and   DATOS=modelo:rep SERVIR=1 node app.mjs      then      node plan.mjs <Dirección's address> <the rep's address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const [dir, rep] = process.argv.slice(2), nav = await pw.chromium.launch(), fallos = [], debe = (ok, que) => { if (!ok) fallos.push(que); };
await (await import('./filtro.mjs')).parche(nav);
const abre = async (base, ruta, ancho) => { const p = await nav.newPage({ viewport: { width: ancho, height: 900 } }); p.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200))); p.setDefaultTimeout(6000);
  await p.goto(`${base}#/inicio`); await p.waitForSelector('.marco'); await p.goto(`${base}${ruta}`); await p.waitForTimeout(400); return p; };
const hash = (p) => p.evaluate(() => decodeURIComponent(location.hash)), w = (p) => p.waitForTimeout(350);
const hay = async (p, sel, t) => (await p.locator(sel).filter({ hasText: t }).count()) > 0;
const ancho = (p) => p.evaluate(() => document.documentElement.scrollWidth), boton = (p, t, en = '.marco') => p.locator(`${en} button, ${en} a`).filter({ hasText: new RegExp(t) }).first();
const pestana = async (p, t) => { await p.locator('.marco nav button').filter({ hasText: new RegExp(`^${t}`) }).first().click(); await w(p); };
const fila = (p, t) => p.locator('.marco table tbody tr').filter({ hasText: t }).first();
const guarda = async (p, t, en) => { await boton(p, `^${t}$`, en).click(); await w(p); await w(p); };

try {
// ---------------- Dirección, on the computer ----------------
{ const p = await abre(dir, '#/plan/lunes', 1366);
  debe(await hay(p, '.marco', 'Venta de noviembre y diciembre') && await hay(p, '.marco', 'Para decidir') && !(await hay(p, '.marco', 'Datos de ejemplo')), 'computer: the Monday review on real data');
  debe(!(await hay(p, '.marco main', 'Cartera al corriente')), 'computer: a consultant who left is not in the review');
  // it starts with what was asked and is late or unopened; a step of the agenda scrolls, an ask opens its card
  debe(await hay(p, '.marco main', '1. Lo que se pidió') && await hay(p, '.marco main', 'Lo que sale de esta junta'), 'computer: the review starts with what was asked, and ends with what comes out of it');
  await p.locator('.marco main a').filter({ hasText: /Persona por persona/ }).first().click(); await w(p); debe(await hash(p) === '#/plan/lunes', 'computer: a step of the agenda stays on the review');
  { const k = await p.locator('.marco main section:has-text("1. Lo que se pidió") tr[data-k]').first().getAttribute('data-k');
    await p.locator('.marco main section:has-text("1. Lo que se pidió") tr[data-k]').first().click(); await w(p); debe(await hash(p) === `#/tareas/${k}`, 'computer: an ask of the review opens its card');
    await p.goto(`${dir}#/plan/lunes`); await w(p); }
  // a number typed in by hand
  await p.locator('.marco button').filter({ hasText: /^Distribuidores nuevos con pedido/ }).first().click(); await w(p);
  debe(await hash(p) === '#/plan/lunes/+lunes_numero' && await hay(p, '.marco aside', 'Valor de hoy'), 'computer: a number typed in by hand opens its form');
  await p.locator('.marco aside [data-campo="valor"] input').fill('2'); await guarda(p, 'Guardar', '.marco aside');
  debe(await hash(p) === '#/plan/lunes' && await hay(p, '.marco', '2 de 3'), 'computer: and the band reads the new value');
  // a person's points open in place, and one becomes a task
  await p.locator('.marco [data-k="Carlos"] button[aria-expanded]').click(); await w(p);
  debe(await hay(p, '.marco [data-k="Carlos"]', 'Distribuidores: reuniones hechas.') && await hay(p, '.marco [data-k="Carlos"]', 'Hacer tarea'), 'computer: a person\'s points open in place');
  await boton(p, '^Hacer tarea$', '.marco [data-k="Carlos"]').click(); await w(p);
  debe(await hash(p) === '#/tareas/+tarea' && (await p.locator('.marco aside [data-campo="titulo"] textarea').inputValue()) === 'Distribuidores: reuniones hechas.', 'computer: a point becomes a task of that person');
  debe(await hay(p, '.marco aside [data-campo="persona"] [aria-pressed="true"]', 'Carlos'), 'computer: and the task is his');
  await boton(p, '^Cancelar$', '.marco aside').click(); await w(p); debe(await hash(p) === '#/plan/lunes', 'computer: cancelled, back to the review');
  // what waits for a decision: Dirección's own commitment, marked done
  await boton(p, '^Hecho$', '.marco [data-k="plan~4"]').click(); await w(p);
  debe(await hash(p) === '#/plan/lunes/+compromiso_hecho' && await hay(p, '.marco aside', 'Reglas de custodia de <muestras>'), 'computer: "Hecho" asks what was done');
  await p.locator('.marco aside [data-campo="nota"] textarea').fill('Firmadas; están en la carpeta de contratos.'); await guarda(p, 'Marcar hecho', '.marco aside');
  debe(await hash(p) === '#/plan/lunes' && !(await p.locator('.marco [data-k="plan~4"]').count()), 'computer: done, it leaves what waits for a decision');
  // the 90-day plan
  await pestana(p, 'Plan de 90 días'); debe(await hash(p) === '#/plan/90' && await hay(p, '.marco', 'Cada iniciativa es lo que Dirección quiere lograr') && await hay(p, '.marco aside', 'Por qué'), 'computer: the 90-day plan tab: initiatives, the first one open');
  // one sorter: whose initiatives and in what order, in a sheet over the page
  await p.locator('.marco main button:has-text("Persona:")').click(); await w(p); debe(await p.locator('.encima-pide [role="dialog"]').count() === 1, 'computer: the plan\'s sorter opens over the page');
  await p.locator('.encima-pide button[role="menuitemradio"]:has-text("José Luis")').first().click(); await w(p); await p.locator('.encima-pide button[aria-label="Cerrar"]').click(); await w(p);
  debe((await p.locator('.marco main').innerText()).replace(/\s+/g, ' ').includes('Persona: José Luis'), 'computer: the plan narrowed to one person');
  await p.locator('.marco main button:has-text("Persona:")').click(); await w(p); await p.locator('.encima-pide button[role="menuitemradio"]:has-text("Todos")').first().click(); await w(p); await p.locator('.encima-pide button[aria-label="Cerrar"]').click(); await w(p);
  await boton(p, '^Nueva iniciativa$', '.marco').click(); await w(p); debe(await hash(p) === '#/plan/90/+iniciativa', 'computer: a new initiative opens its form');
  await p.locator('.marco aside [data-campo="nombre"] input').fill('Monterrey con Vinpar'); await p.locator('.marco aside [data-campo="porque"] textarea').fill('Activar a Vinpar con catas a grupos de restaurantes.');
  await guarda(p, 'Crear iniciativa', '.marco aside'); debe(decodeURIComponent(await hash(p)) === '#/plan/90/Monterrey con Vinpar' && await hay(p, '.marco aside', 'Activar a Vinpar'), 'computer: created, its card open');
  await boton(p, '^Pedir algo para esta iniciativa$', '.marco aside').click(); await w(p); debe((await hash(p)).endsWith('/+pedir') && (await p.locator('.marco [data-campo="lote"] input').inputValue()) === 'Monterrey con Vinpar', 'computer: an ask for it, its initiative written in');
  await p.goto(`${dir}#/plan/compromisos`); await w(p); debe(await hay(p, '.marco', 'Vencen en siete días'), 'computer: Dirección\'s commitments, a link away');
  await boton(p, '^Vencidos', '.marco main').click(); await w(p); await fila(p, 'Lista de precios 2027').click(); await w(p);
  debe(await hash(p) === '#/plan/compromisos/1' && await hay(p, '.marco aside', 'Solo tú'), 'computer: a row opens its commitment');
  await boton(p, '^Mostrar al equipo$', '.marco aside').click(); await w(p); await w(p);
  debe(await hay(p, '.marco aside', 'Ocultar al equipo') && await hay(p, '.marco aside', 'Todo el equipo'), 'computer: shown to the team, one commitment at a time');
  await boton(p, '^Cambiar fecha$', '.marco aside').click(); await w(p); debe(await hash(p) === '#/plan/compromisos/1/+compromiso_fecha', 'computer: "Cambiar fecha" opens its form');
  await boton(p, '^Cancelar$', '.marco aside').click(); await w(p);
  await boton(p, '^Quitar$', '.marco aside').click(); await w(p); debe(await hay(p, '.marco aside', 'Toca otra vez para quitarlo'), 'computer: removing asks for a second tap');
  await boton(p, '^Toca otra vez', '.marco aside').click(); await w(p); await w(p); debe(await hash(p) === '#/plan/compromisos' && !(await hay(p, '.marco', 'Lista de precios 2027')), 'computer: and it is gone');
  await boton(p, '^Agregar compromiso$', '.marco').click(); await w(p); debe(await hash(p) === '#/plan/compromisos/+compromiso' && await hay(p, '.marco aside', 'Nuevo compromiso'), 'computer: a new commitment');
  await guarda(p, 'Guardar', '.marco aside'); debe(await p.locator('.marco aside [role="alert"]').count() === 2, 'computer: it needs a date and what will be done');
  await p.locator('.marco aside [data-campo="titulo"] textarea').fill('Cata en <Monterrey> con Norvin'); await boton(p, '^Carlos$', '.marco aside').click(); await w(p);
  await p.evaluate(() => { const i = document.createElement('input'); i.id = 'x'; document.body.appendChild(i); });      // the date comes from the device's calendar: given here as it would arrive
  await boton(p, 'Elegir fecha', '.marco aside').click(); await w(p);
  await p.locator('.marco aside [data-campo="fecha"] input[type="date"]').evaluate((i) => { i.value = '2026-12-21'; i.dispatchEvent(new Event('change')); }); await w(p);
  await guarda(p, 'Guardar', '.marco aside'); await boton(p, '^Esta semana', '.marco main').click(); await w(p);
  debe(await hash(p) === '#/plan/compromisos' && await hay(p, '.marco table', 'Cata en <Monterrey> con Norvin'), 'computer: saved, it is in this week\'s list');
  // events
  await pestana(p, 'Eventos'); await fila(p, 'Capacitación en Ópalo').click(); await w(p);
  debe(await hash(p) === '#/plan/eventos/2' && await hay(p, '.marco aside', '$6,000') && await hay(p, '.marco aside', 'Autorizar'), 'computer: an event to authorize');
  await boton(p, '^Autorizar$', '.marco aside').click(); await w(p); debe(await hash(p) === '#/plan/eventos/2/+evento_autorizar' && (await p.locator('.marco aside [data-campo="botellas"] input').inputValue()) === '12', 'computer: authorizing starts from what was asked');
  await guarda(p, 'Autorizar', '.marco aside'); debe(await hay(p, '.marco main', /Autorizados\s*1/) && await hay(p, '.marco aside', 'Lo autorizó'), 'computer: authorized');
  // promotions
  await pestana(p, 'Promociones y estrategia'); await boton(p, '^Ver las 3 cuentas$', '.marco [data-k="p1"]').click(); await w(p);
  debe(await hash(p) === '#/plan/estrategia/p1' && await hay(p, '.marco aside', 'Fonda Ámbar · José Luis') && await hay(p, '.marco aside', 'Le faltan $4,200'), 'computer: a promotion\'s accounts in the card');
  await boton(p, '^Ocultar al equipo$', '.marco aside').click(); await w(p); await w(p); debe(await hay(p, '.marco aside', 'Solo administradores'), 'computer: a promotion hidden from the team');
  await p.locator('.marco aside button[aria-label="Cerrar"]').click(); await w(p); debe(await hash(p) === '#/plan/estrategia' && await hay(p, '.marco', 'Documentos de estrategia'), 'computer: closed, the documents are back');
  debe(await ancho(p) <= 1366, 'computer: nothing wider than the screen');
  await p.close(); }

// ---------------- Dirección, on the phone ----------------
{ const p = await abre(dir, '#/plan/compromisos', 390);
  debe(await hay(p, '.marco', 'Plan de 90 días') && await p.locator('.marco [data-k="3"]').count() === 1, 'phone, Dirección: the plan');
  await p.locator('.marco [data-k="3"] button').first().click(); await w(p);
  debe(await hash(p) === '#/plan/compromisos/3/+compromiso_hecho' && await hay(p, '.marco', 'Lista de restaurantes de lujo en San Miguel'), 'phone, Dirección: the circle marks it done');
  await p.goBack(); await w(p); await p.locator('.marco [data-k="3"] button').nth(1).click(); await w(p);
  debe(await hash(p) === '#/plan/compromisos/3' && await hay(p, '.marco', '15 lugares con comprador'), 'phone, Dirección: the text opens the commitment');
  await p.goBack(); await w(p); await pestana(p, 'Lunes'); debe(await hash(p) === '#/plan/lunes' && await hay(p, '.marco', 'Persona por persona') && await hay(p, '.marco', '1. Lo que se pidió') && !(await hay(p, '.marco section:has-text("1. Lo que se pidió")', 'Pedir algo')), 'phone, Dirección: the review, starting with what was asked');
  debe(await ancho(p) <= 390, 'phone, Dirección: nothing wider than the screen');
  await p.close(); }

// ---------------- A rep, on the phone ----------------
{ const p = await abre(rep, '#/plan/90', 390);
  debe(await hash(p) === '#/plan/90' && await hay(p, '.marco', 'Tus iniciativas'), 'phone, rep: Plan opens on the 90-day plan, his initiatives');
  await p.goto(`${rep}#/plan/eventos`); await w(p);
  debe(await hay(p, '.marco', 'Falta el resultado de Capacitación en Hacienda Tres Cruces') && !(await hay(p, '.marco', 'Capacitación en Ópalo')), 'phone, rep: what he owes, and only his own events');
  await p.locator('.marco [data-ir="#/plan/eventos/3"]').first().click(); await w(p);
  debe(await hash(p) === '#/plan/eventos/3' && await hay(p, '.marco', 'Cerrar evento'), 'phone, rep: the event to close');
  await boton(p, '^Cerrar evento$').click(); await w(p); debe(await hash(p) === '#/plan/eventos/3/+evento_cerrar', 'phone, rep: its form');
  for (const [k, v] of [['contactos', '9'], ['cuentas_nuevas', '1'], ['botellas_usadas', '6'], ['venta_real', '10,700']]) await p.locator(`.marco [data-campo="${k}"] input`).fill(v);
  await p.locator('.marco [data-campo="reporte"] textarea').fill('Nueve meseros y el gerente; pidieron 2 cajas.'); await guarda(p, 'Cerrar evento');
  debe(await hay(p, '.marco', 'Cerrado') && await hay(p, '.marco', '$10,700'), 'phone, rep: closed, with its sale');
  await p.goto(`${rep}#/plan/eventos`); await w(p); await boton(p, '^Pedir un evento$').click(); await w(p);
  await p.locator('.marco [data-campo="nombre"] input').fill('Cata en Bistró Corredor'); await p.locator('.marco [data-campo="botellas"] input').fill('6'); await p.locator('.marco [data-campo="venta"] input').fill('9,000');
  await p.locator('.marco [data-campo="objetivo"] textarea').fill('Copeo del Rosado.'); await p.locator('.marco [data-campo="botellas"] input').dispatchEvent('input'); await w(p);
  await boton(p, 'Elegir fecha').click(); await w(p);
  await p.locator('.marco [data-campo="fecha"] input[type="date"]').evaluate((i) => { i.value = '2027-01-15'; i.dispatchEvent(new Event('change')); }); await w(p);
  debe(await hay(p, '.marco', 'Pasa el filtro.'), 'phone, rep: the form says whether it passes the filter');
  await guarda(p, 'Enviar solicitud'); debe(await hash(p) === '#/plan/eventos' && await hay(p, '.marco', 'Cata en Bistró Corredor'), 'phone, rep: asked, it waits for authorization');
  await pestana(p, 'Promociones y estrategia'); debe(await hash(p) === '#/plan/estrategia' && await hay(p, '.marco', 'Tu meta 2026'), 'phone, rep: the promotions');
  await p.locator('.marco [data-ir="#/plan/estrategia/p1"]').first().click(); await w(p);
  debe(await hay(p, '.marco', 'Fonda Ámbar') && !(await hay(p, '.marco', 'Casa Olmo')), 'phone, rep: a promotion with only his accounts');
  debe(await ancho(p) <= 390, 'phone, rep: nothing wider than the screen');
  await p.close(); }

} catch (e) { fallos.push('el paseo se detuvo: ' + String(e).split('\n').slice(0, 3).join(' ').slice(0, 300)); }
await nav.close();
console.log(fallos.length ? `FALLA (${fallos.length}):\n- ${fallos.join('\n- ')}` : 'Plan: el paseo pasa');
process.exit(fallos.length ? 1 : 0);
