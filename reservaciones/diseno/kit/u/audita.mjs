// One pass over every frame: overflow at its widths, small touch targets on phone frames, clipped text, tiny type.
// node u/audita.mjs
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const TEL = ['u-r-tel-hoy', 'u-r-tel-ficha', 'u-r-tel-resumen', 'u-v-tel-resumen', 'u-r-tel-hoy-oscuro'];
const PC = ['u-r-pc-hoy', 'u-r-pc-mesas', 'u-r-pc-semana', 'u-r-pc-meses', 'u-v-pc-resumen', 'u-v-pc-productos'];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--disable-background-networking', '--disable-sync', '--disable-component-update', '--no-first-run'] });
const mira = async (archivo, w, tel) => { const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage();
  await p.goto(`file:///tmp/mock/out/${archivo}.html`); await p.waitForTimeout(350);
  const r = await p.evaluate(({ W, tel }) => { const fuera = [], chicos = [], cortados = [], letra = new Set();
    for (const e of document.querySelectorAll('.pg *')) { const q = e.getBoundingClientRect(); if (!q.width) continue; const cs = getComputedStyle(e), cls = String(e.className?.baseVal ?? e.className);
      let caja = false; for (let x = e.parentElement; x; x = x.parentElement) if (getComputedStyle(x).overflowX === 'auto') caja = true;
      if (q.right > W + 1 && !caja) fuera.push(`${e.tagName.toLowerCase()}.${cls.split(' ').join('.')} ${Math.round(q.right)}`);
      if (tel && (e.tagName === 'BUTTON' || e.tagName === 'A') && (q.height < 43.5 || q.width < 43.5)) chicos.push(`${e.tagName.toLowerCase()}.${cls.split(' ')[0]} ${Math.round(q.width)}x${Math.round(q.height)} "${e.textContent.trim().slice(0, 18)}"`);
      if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible' && e.children.length === 0 && e.textContent.trim()) cortados.push(`${cls.split(' ')[0]} "${e.textContent.trim().slice(0, 26)}"`);
      if (e.children.length === 0 && e.textContent.trim() && e.closest('svg') === null) { const fs = parseFloat(cs.fontSize); if (fs < 12) letra.add(`${fs}px ${cls.split(' ')[0]} "${e.textContent.trim().slice(0, 14)}"`); } }
    for (const t of document.querySelectorAll('.pg svg text')) { const fs = parseFloat(getComputedStyle(t).fontSize) * (t.ownerSVGElement.getBoundingClientRect().width / t.ownerSVGElement.viewBox.baseVal.width || 1); if (fs < 10.5) letra.add(`svg ${fs.toFixed(1)}px "${t.textContent.slice(0, 12)}"`); }
    return { ancho: document.documentElement.scrollWidth, alto: document.documentElement.scrollHeight, fuera: fuera.slice(0, 6), chicos: [...new Set(chicos)].slice(0, 12), cortados: [...new Set(cortados)].slice(0, 8), letra: [...letra].slice(0, 8) }; }, { W: w, tel });
  const mal = r.ancho > w || r.fuera.length || r.chicos.length || r.cortados.length || r.letra.length;
  console.log(`${mal ? 'REVISAR' : 'ok     '} ${archivo} @${w} alto ${r.alto}${r.ancho > w ? ` ANCHO ${r.ancho}` : ''}`); for (const k of ['fuera', 'chicos', 'cortados', 'letra']) if (r[k].length) console.log(`   ${k}:`, r[k].join(' | '));
  await p.close(); };
for (const a of TEL) { await mira(a, 390, true); await mira(a.replace(/(-oscuro)?$/, (m) => m) === a && a.endsWith('-oscuro') ? 'u-r-tel-hoy-oscuro-360' : `${a}-360`, 360, true); }
for (const a of PC) for (const w of [390, 600, 1024, 1280, 1366, 1440]) await mira(a, w, false);
await b.close();
