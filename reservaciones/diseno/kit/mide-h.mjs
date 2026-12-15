import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-first-run'] });
for (const arg of process.argv.slice(2)) { const [stem, W = '1440'] = arg.split(':'), ancho = Number(W); const o = [];
  for (const [f, sal] of [[stem, 'a'], [`dc-${stem}`, 'b']]) { const p = await (await b.newContext({ viewport: { width: ancho, height: 900 } })).newPage(); await p.goto(`file:///tmp/mock/out/${f}.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    o.push(await p.evaluate(() => document.documentElement.scrollHeight)); await p.screenshot({ path: `/tmp/mock/shots/cmp-${sal}.png`, fullPage: true }); await p.close(); }
  const dif = execSync(`python3 -c "
from PIL import Image, ImageChops
a=Image.open('/tmp/mock/shots/cmp-a.png').convert('RGB'); b=Image.open('/tmp/mock/shots/cmp-b.png').convert('RGB')
print('tam distinto' if a.size!=b.size else '%.3f%%' % (100*sum(1 for p in ImageChops.difference(a,b).convert('L').getdata() if p>24)/(a.size[0]*a.size[1])))
"`).toString().trim();
  const ruta = `/home/claude/pulso-canvas/project/${stem}.dc.html`; writeFileSync(ruta, readFileSync(ruta, 'utf8').replace(/"height":(__ALTO__|\d+)/, `"height":${o[1]}`));
  console.log(stem, 'previa', o[0], 'artboard', o[1], o[0] === o[1] ? 'IGUAL' : 'DISTINTO', 'pixeles distintos', dif);
  for (const w of (ancho > 500 ? [390, 600, 1024, 1280, 1366] : [])) { const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); await p.goto(`file:///tmp/mock/out/${stem}.html`); await p.waitForTimeout(250);
    const r = await p.evaluate((W) => { const fuera = []; for (const e of document.querySelectorAll('.pg *')) { const q = e.getBoundingClientRect(); if (!q.width) continue; let caja = false; for (let x = e.parentElement; x; x = x.parentElement) if (getComputedStyle(x).overflowX === 'auto') caja = true; if (q.right > W + 1 && !caja) fuera.push(`${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]} ${Math.round(q.right)}`); } return { ancho: document.documentElement.scrollWidth, fuera: fuera.slice(0, 4) }; }, w);
    if (r.ancho > w || r.fuera.length) console.log('   REVISAR @' + w, r.ancho, r.fuera.join(' | ')); await p.close(); } }
await b.close();
