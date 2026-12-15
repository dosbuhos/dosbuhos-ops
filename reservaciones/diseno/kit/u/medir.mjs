// Measures each artboard copy against its class-based preview (height and pixels), then writes the height into the .dc.html.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const M = JSON.parse(readFileSync('u/marcos.json', 'utf8')), RAIZ = '/home/claude/pulso-canvas/project';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--disable-background-networking', '--disable-sync', '--disable-component-update', '--no-first-run'] });
for (const m of M) { const o = [];
  for (const [f, sal] of [[m.previa, 'a'], [`dc-${m.stem}`, 'b']]) { const p = await (await b.newContext({ viewport: { width: m.w, height: 900 } })).newPage(); await p.goto(`file:///tmp/mock/out/${f}.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    o.push(await p.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth])); await p.screenshot({ path: `/tmp/mock/shots/cmp-${sal}.png`, fullPage: true }); await p.close(); }
  let dif = 'n/a'; try { dif = execSync(`python3 -c "
from PIL import Image, ImageChops
a=Image.open('/tmp/mock/shots/cmp-a.png').convert('RGB'); b=Image.open('/tmp/mock/shots/cmp-b.png').convert('RGB')
print('tam distinto' if a.size!=b.size else '%.3f%%' % (100*sum(1 for p in ImageChops.difference(a,b).convert('L').getdata() if p>24)/(a.size[0]*a.size[1])))
"`).toString().trim(); } catch (e) { dif = 'error'; }
  m.h = o[1][0]; const ruta = `${RAIZ}/${m.stem}.dc.html`; writeFileSync(ruta, readFileSync(ruta, 'utf8').replace(/"height":(__ALTO__|\d+)/, `"height":${m.h}`));
  console.log(m.stem.padEnd(28), `previa ${o[0][0]}  artboard ${o[1][0]}  ancho ${o[1][1]}/${m.w}`, o[0][0] === o[1][0] ? 'IGUAL' : 'DISTINTO', 'pixeles distintos', dif); }
writeFileSync('u/marcos.json', JSON.stringify(M, null, 1)); await b.close();
