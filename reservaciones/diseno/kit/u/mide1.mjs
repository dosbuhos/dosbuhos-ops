import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-first-run'] });
const p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage(); await p.goto('file:///tmp/mock/out/u-r-pc-hoy.html'); await p.waitForTimeout(300);
console.log(JSON.stringify(await p.evaluate(() => ['.bar', '.d-bar-in', '.d-der', '.d-busca', '.d-sync', '.d-yo', '.d-sub', '.d-cab', '.d-cab-d', '.d-dos'].map((s) => { const q = document.querySelector(s).getBoundingClientRect(); return `${s} y${Math.round(q.top)} h${Math.round(q.height)} x${Math.round(q.left)} w${Math.round(q.width)}`; }))));
await b.close();
