// node mira.mjs <frame> <text> : computed layout of the element holding <text> and its ancestors, reference vs unified
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const DISENO = process.env.DISENO || new URL('..', import.meta.url).pathname;
const [marco, texto, ancho = '1440'] = process.argv.slice(2), nav = await pw.chromium.launch();
const P = ['display', 'flexDirection', 'flexWrap', 'justifyContent', 'alignItems', 'gap', 'width', 'height', 'padding', 'margin', 'fontSize', 'lineHeight', 'whiteSpace', 'flex', 'minWidth'];
for (const [n, f] of [['ref', `${DISENO}ref/${marco}.html`], ['uni', `${DISENO}unido/${marco}.html`]]) {
  const p = await (await nav.newContext({ viewport: { width: Number(ancho), height: 900 } })).newPage(); await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready);
  const r = await p.evaluate(([t, P]) => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, e; while ((n = w.nextNode())) if (n.textContent.includes(t)) { e = n.parentElement; break; }
    const out = []; for (let i = 0; e && i < 4; i++, e = e.parentElement) { const cs = getComputedStyle(e); out.push(`${e.tagName.toLowerCase()}.${(e.getAttribute('class') || '').slice(0, 60)} | ` + P.map((k) => `${k}:${cs[k]}`).join('; ')); } return out; }, [texto, P]);
  console.log(n); r.forEach((x) => console.log('  ', x.slice(0, 520))); }
await nav.close();
