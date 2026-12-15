import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const [, , archivo, w, salida, extra] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--disable-background-networking', '--disable-sync', '--disable-component-update', '--no-first-run', '--disable-features=OptimizationHints,MediaRouter'] });
const ctx = await b.newContext({ viewport: { width: Number(w), height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`file:///tmp/mock/out/${archivo}.html`); await p.waitForTimeout(700);
await p.evaluate(() => document.fonts.ready);
const info = await p.evaluate(() => ({ alto: document.documentElement.scrollHeight, ancho: document.documentElement.scrollWidth, fuentes: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).filter((v, i, a) => a.indexOf(v) === i) }));
await p.screenshot({ path: `/tmp/mock/shots/${salida}.png`, fullPage: true });
if (extra) { await p.setViewportSize({ width: Number(extra), height: 800 }); await p.waitForTimeout(300); const i2 = await p.evaluate(() => ({ alto: document.documentElement.scrollHeight, ancho: document.documentElement.scrollWidth })); console.log('a', extra, JSON.stringify(i2)); await p.screenshot({ path: `/tmp/mock/shots/${salida}-${extra}.png`, fullPage: true }); }
console.log(salida, JSON.stringify(info), errs.length ? errs : '');
await b.close();
