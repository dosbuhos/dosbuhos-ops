// Walks the app the way a person does, on the phone and on the computer, as Dirección on the invented model, and checks
// that every tap lands where it should: the bar, the page tabs, the "Más" sheet, the plus and the Registrar sheet, a choice
// of a page, back. A place on real data is named by its route (#/inicio); one that still shows the canvas sample, by its frame.
//   DATOS=modelo SERVIR=1 node app.mjs      (prints the address)      then      node paseo.mjs <that address>
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const base = process.argv[2], nav = await pw.chromium.launch(), fallos = [];
await (await import('./filtro.mjs')).parche(nav);
async function paseo(ancho, pasos) {
  const pag = await nav.newPage({ viewport: { width: ancho, height: 900 } }); pag.on('pageerror', (e) => fallos.push('error: ' + String(e).slice(0, 200)));
  await pag.goto(base); await pag.waitForFunction(() => location.hash.length > 2 && document.documentElement.dataset.listo === location.hash && document.querySelector('.marco'));
  const donde = async () => (await pag.evaluate(() => location.hash)).replace('#/ver/', ''); const camino = [await donde()];
  for (const [como, debe] of pasos) {
    if (como === 'atras') await pag.goBack(); else await pag.locator(como).first().click();
    await pag.waitForTimeout(250); const d = await donde(); camino.push(d); if (d !== debe) fallos.push(`${ancho}: ${como} -> ${d}, se esperaba ${debe}`);
  }
  console.log(ancho, camino.join(' > ')); await pag.close();
}
const barra = (t) => `.marco nav[aria-label="Secciones"] a:has-text("${t}")`, pest = (t) => `.marco nav:not([aria-label]) button:text-is("${t}")`;
await paseo(390, [[barra('Cuentas'), '#/cuentas/seguimiento'], [pest('Cobranza'), '#/cuentas/cobranza'], ['.marco button[aria-label="Más secciones"]', 'f_p_dir_menu'], ['.marco [role="dialog"] button:has-text("Plan")', '#/plan/90'], [pest('Lunes'), '#/plan/lunes'],
  [pest('90 días'), '#/plan/90'], [pest('Eventos'), '#/plan/eventos'], [barra('Recursos'), '#/recursos/mandar'], [barra('Inicio'), '#/inicio'], ['.marco button:text-is("El año")', '#/inicio'], ['.marco button[aria-label="Buzón"]', '#/buzon'], [barra('Ventas'), '#/ventas/mes'], [pest('KPIs'), '#/ventas/kpis'], [pest('Por confirmar'), '#/ventas/confirmar'], [barra('Inicio'), '#/inicio'], ['.marco a:text-is("Ver las 7")', '#/tareas'], [pest('Inicio'), '#/inicio']]);
await paseo(1366, [['.marco header nav a:text-is("Cuentas")', '#/cuentas/seguimiento'], [`.marco nav button:text-is("Directorio")`, '#/cuentas/directorio'], ['.marco header nav a:text-is("Ventas")', '#/ventas/mes'], [`.marco nav button:has-text("Por confirmar")`, '#/ventas/confirmar'], [`.marco nav button:text-is("Lo que viene")`, '#/ventas/viene'], [`.marco nav button:text-is("Efectividad")`, '#/ventas/efectividad'],
  [`.marco nav button:text-is("Semanas y meses")`, '#/ventas/semanas'],
  ['.marco header nav a:text-is("Plan")', '#/plan/90'], [`.marco nav button:text-is("Eventos")`, '#/plan/eventos'], [`.marco nav button:text-is("Promociones y estrategia")`, '#/plan/estrategia'], ['.marco header nav a:text-is("Recursos")', '#/recursos/mandar'], [`.marco nav button:text-is("Materiales y fotos")`, "#/recursos/materiales"],
  ['.marco nav button:text-is("Dónde nos venden")', '#/recursos/donde'], ['.marco header button[aria-label="Buzón"]', '#/buzon'], ['.marco header nav a:text-is("Inicio")', '#/inicio'], ['.marco button:text-is("El año")', '#/inicio'], ['.marco main tr:has-text("Agendar tres catas virtuales")', '#/inicio'], ['.marco button[aria-label="Cerrar"]', '#/inicio']]);
console.log(fallos.length ? fallos.join('\n') : 'el recorrido llega a donde debe en cada paso'); await nav.close(); process.exit(fallos.length ? 1 : 0);
