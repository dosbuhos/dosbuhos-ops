const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
import { readFileSync } from 'node:fs';
const src = readFileSync('/home/claude/dosbuhos-ops/spark-equipo/public/n/app.js', 'utf8');
const rutas = [...new Set([...src.slice(src.indexOf('const LUGARES'), src.indexOf('};', src.indexOf('const LUGARES'))).matchAll(/'(#\/[^']+)'/g)].map((m) => m[1]))];
const [U, R] = process.argv.slice(2), W = +(process.env.W || 320);
const nav = await pw.chromium.launch(), out = [];
for (const [base, quien] of [[U, 'dir'], [R, 'rep']]) for (const r of rutas) {
  const p = await nav.newPage({ viewport: { width: W, height: 800 } }); await p.goto(base + r); await p.waitForTimeout(700);
  const f = await p.evaluate((W) => {
    const malos = [], vis = (e) => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getClientRects().length; };
    const enScroll = (e) => { for (let x = e.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll)/.test(s.overflowX)) return true; if (s.display === 'none') return true; } return false; };
    if (document.documentElement.scrollWidth > W + 1) malos.push(`page ${document.documentElement.scrollWidth}px wide`);
    for (const e of document.querySelectorAll('.marco *')) { if (!vis(e) || enScroll(e)) continue; const b = e.getBoundingClientRect(); if (b.width && b.right > W + 1 && e.children.length === 0 && e.textContent.trim()) malos.push(`cut: "${e.textContent.trim().slice(0, 40)}" right ${Math.round(b.right)}`); }
    // sibling buttons overlapping each other
    for (const g of document.querySelectorAll('.marco div, .marco nav')) { const B = [...g.children].filter((x) => x.tagName === 'BUTTON' && vis(x)); for (let i = 1; i < B.length; i++) { const a = B[i - 1].getBoundingClientRect(), b = B[i].getBoundingClientRect(); if (Math.abs(a.top - b.top) < 4 && a.right > b.left + 1) malos.push(`overlap: "${B[i - 1].textContent.trim().slice(0, 20)}" / "${B[i].textContent.trim().slice(0, 20)}"`); } }
    // text wider than its button
    for (const b of document.querySelectorAll('.marco button')) { if (!vis(b) || enScroll(b)) continue; if (b.scrollWidth > b.clientWidth + 2) malos.push(`button text spills: "${b.textContent.trim().slice(0, 30)}"`); }
    return [...new Set(malos)].slice(0, 6);
  }, W);
  if (f.length) out.push(`${quien} ${r}: ${f.join(' | ')}`);
  await p.close();
}
console.log(out.join('\n') || 'nothing at ' + W); await nav.close();
