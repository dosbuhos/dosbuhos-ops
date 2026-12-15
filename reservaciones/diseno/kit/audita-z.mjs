import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-first-run'] });
for (const arg of process.argv.slice(2)) { const [f, W] = arg.split(':'), w = Number(W || 390);
  const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); await p.goto(`file:///tmp/mock/out/${f}.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const r = await p.evaluate((W) => { const chicos = [], cortados = [], mini = new Set();
    for (const e of document.querySelectorAll('a, button')) { const q = e.getBoundingClientRect(); if (!q.width) continue; if (q.height < 43.5 || q.width < 43.5) chicos.push(`${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 28)} ${Math.round(q.width)}x${Math.round(q.height)}`); }
    for (const e of document.querySelectorAll('.pg *')) { const cs = getComputedStyle(e); if (e.children.length === 0 && e.textContent.trim()) { if (parseFloat(cs.fontSize) < 12) mini.add(`${e.textContent.trim().slice(0, 20)} ${cs.fontSize}`); if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible') cortados.push(e.textContent.trim().slice(0, 30)); } }
    return { ancho: document.documentElement.scrollWidth, chicos, cortados, mini: [...mini] }; }, w);
  console.log(f, '@' + w, r.ancho > w ? 'DESBORDA ' + r.ancho : 'ancho ok', '| toques chicos:', r.chicos.length ? r.chicos.join(' ; ') : 'ninguno', '| cortados:', r.cortados.length || 0, '| letra <12:', r.mini.length ? r.mini.join(' ; ') : 'no'); await p.close(); }
await b.close();
