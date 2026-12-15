import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const F = ['u-r-tel-hoy', 'u-r-tel-ficha', 'u-r-tel-resumen', 'u-v-tel-resumen', 'u-r-pc-hoy', 'u-r-pc-mesas', 'u-r-pc-semana', 'u-r-pc-meses', 'u-v-pc-resumen', 'u-v-pc-productos'];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--disable-background-networking', '--no-first-run'] });
let todo = '';
for (const a of F) { const p = await (await b.newContext({ viewport: { width: a.includes('-pc-') ? 1366 : 390, height: 900 } })).newPage(); await p.goto(`file:///tmp/mock/out/${a}.html`); await p.waitForTimeout(250);
  const t = await p.evaluate(() => document.querySelector('.pg').innerText.replace(/\n{2,}/g, '\n')); todo += `\n===== ${a}\n${t}\n`; await p.close(); }
writeFileSync('/tmp/mock/texto.txt', todo); await b.close();
