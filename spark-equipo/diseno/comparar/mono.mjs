// The monkey (Eric, 22 Dec 2026: "run simulations all night"): random taps on what a finger can reach, typing odd text,
// scrolling and going back, on the invented model, watching for what breaks: errors, blank screens, text that reads
// "undefined", screens wider than the phone, buttons that do not answer. Saves go to app.mjs's stand-in, never to Spark.
//   node mono.mjs <address of app.mjs> <width> <taps> <seed>     (noche.sh runs it for every role and width)
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const { chromium } = pw; import { mkdirSync } from 'node:fs';
const OUT = process.env.OUT || '/tmp/spark-noche'; mkdirSync(OUT, { recursive: true });
const [U, ancho, pasos, semilla] = [process.argv[2], +process.argv[3] || 390, +process.argv[4] || 200, +process.argv[5] || 1];
let r = semilla; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
const NO = /^(Quitar|Borrar|Eliminar|Cerrar sesión|Salir|Toca otra vez|Correr el ensayo|Calificar otra vez|Dictar)/i;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: ancho, height: ancho < 600 ? 844 : 900 } });
const fallas = [], ruta = [];
p.on('pageerror', (e) => fallas.push(`ERROR JS en ${ruta.at(-1)}: ${e.message}`));
p.on('dialog', (d) => { fallas.push(`diálogo del navegador en ${ruta.at(-1)}: ${d.message()}`); d.dismiss(); });
await p.addInitScript(() => { window.open = () => ({ close() {}, location: {} }); });
await p.goto(U + '#/inicio'); await p.waitForTimeout(1200);
const textos = ['Llamar el viernes', 'Probé <b>rosado</b> & chenin', 'Ñandú "comillas" \' apóstrofe', '12345', 'x'.repeat(400), '   '];
for (let i = 0; i < pasos; i++) {
  const h = await p.evaluate(() => location.hash); ruta.push(h);
  // what is wrong on this screen
  const mal = await p.evaluate(() => { const out = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`se sale ${document.documentElement.scrollWidth - innerWidth}px a lo ancho`);
    const t = (document.querySelector('.marco') || document.body).innerText.trim(); if (t.length < 20) out.push('pantalla casi vacía');
    if (/undefined|NaN|\[object Object\]|null null/.test(t)) out.push('texto roto: ' + (t.match(/[^\n]{0,160}\n?[^\n]{0,160}(undefined|NaN|\[object Object\]|null null)[^\n]{0,60}/) || [''])[0].replace(/\n/g, ' | '));
    for (const x of document.querySelectorAll('.marco button, .marco a[href], .marco [data-ir]')) { const r = x.getBoundingClientRect(); let a = x.parentElement, rueda = false; while (a) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll') { rueda = true; break; } a = a.parentElement; } if (!rueda && r.width && r.right > innerWidth + 2) { out.push('botón fuera de la pantalla: ' + (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 30)); break; } }
    return out; });
  for (const m of mal) { const k = `${m} — ${h}`; if (!fallas.includes(k)) { fallas.push(k); await p.screenshot({ path: `${OUT}/falla-${process.env.ROL || 'x'}-${ancho}-${semilla}-${fallas.length}.jpg`, type: 'jpeg', quality: 50 }).catch(() => {}); } }
  // a field: sometimes type in it
  if (rnd() < 0.25) { const f = p.locator('.marco textarea:visible, .marco input[type=text]:visible, .marco input:not([type]):visible');
    const n = await f.count(); if (n) { await f.nth(Math.floor(rnd() * n)).fill(textos[Math.floor(rnd() * textos.length)]).catch(() => {}); await p.waitForTimeout(150); continue; } }
  if (rnd() < 0.2) { await p.mouse.wheel(0, 400 + rnd() * 800); await p.waitForTimeout(150); }
  // back, now and then
  if (rnd() < 0.12) { await p.goBack().catch(() => {}); await p.waitForTimeout(400); if (!(await p.evaluate(() => location.href)).startsWith(U)) { await p.goto(U + '#/inicio'); await p.waitForTimeout(800); } continue; }
  const C = await p.evaluate((no) => { const re = new RegExp(no, 'i');
    for (const x of document.querySelectorAll('[data-mono]')) delete x.dataset.mono; // stale tags from earlier taps would point at old elements
    const modal = [...document.querySelectorAll('[data-filtro-hoja]')].find((h) => getComputedStyle(h).display !== 'none'); // an open filter sheet is modal: only its own controls are tappable
    return [...(modal || document).querySelectorAll('button, a[href], [data-ir]')].filter((x) => { const r = x.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && !x.disabled)) return false; if (x.checkVisibility && !x.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
        const e = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); return !!e && (e === x || x.contains(e)); })
      .map((x, i) => { x.dataset.mono = i; return { i, t: (x.getAttribute('aria-label') || x.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40), href: x.getAttribute('href') || '' }; })
      .filter((x) => !re.test(x.t) && !/^(https?:|mailto:|tel:|whatsapp:)/.test(x.href)); }, NO.source);
  if (!C.length) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200); if (!(await p.locator('button:visible, a[href]:visible').count())) fallas.push(`nada que tocar en ${h}`); continue; }
  const c = C[Math.floor(rnd() * C.length)];
  const t0 = Date.now();
  let porque = '';
  await p.locator(`[data-mono="${c.i}"]`).first().click({ timeout: 3000 }).catch((e) => { porque = (e.message.split('\n').filter((x) => /intercepts|not visible|not stable|outside|detached|disabled/.test(x)).pop() || e.message.split('\n')[0]).replace(/\x1b\[\d+m/g, '').trim(); });
  await p.waitForTimeout(350);
  // a tap that never lands because something else is on top (a note, a veil) is what a person feels as a dead button
  if (porque && /intercepts/.test(porque)) fallas.push(`"${c.t}" no responde en ${h}: ${porque.slice(0, 160)}`);
  if (!(await p.evaluate(() => location.href)).startsWith(U)) { await p.goto(U + '#/inicio'); await p.waitForTimeout(800); }
}
const unicas = [...new Set(fallas)];
console.log(JSON.stringify({ ancho, semilla, pasos, lugares: [...new Set(ruta.map((x) => x.split('/+')[0].split('/').slice(0, 3).join('/')))].length, fallas: unicas }, null, 1));
await b.close();
