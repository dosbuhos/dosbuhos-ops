// What does not fit on a painted page: the page wider than the screen, text cut off, outside the screen or on top of other
// text. One function, run inside the page (page.evaluate(medir), or page.evaluate(medir, 'body') for a page that is not the
// app's shell). Each finding is [kind, where]; "where" carries the element's classes, so a caller can set aside what the
// design itself does (reales.mjs and kit/otros-dias-reales.mjs compare with what the sample pages do at the same width).
export const medir = (raiz = '#app') => { const W = document.documentElement.clientWidth, out = [], firma = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`;
  if (document.documentElement.scrollWidth > W + 1) out.push(['DESBORDA la página', `${document.documentElement.scrollWidth} px en ${W}`]);
  const cajas = [];
  for (const e of document.querySelectorAll(`${raiz} *`)) { if (e.closest('svg') || !e.getClientRects().length) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
    const propio = [...e.childNodes].filter((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'visible' && e.textContent.trim()) out.push([cs.textOverflow === 'ellipsis' ? 'puntos suspensivos' : 'cortado a lo ancho', `${firma(e)} «${e.textContent.trim().slice(0, 40)}»`]);
    if (e.scrollHeight > e.clientHeight + 1 && cs.overflowY !== 'visible' && cs.overflowY !== 'auto' && e.textContent.trim() && e.clientHeight > 0) out.push(['cortado a lo alto', `${firma(e)} «${e.textContent.trim().slice(0, 40)}»`]);
    // what shows of a text is what its clipping ancestors let through: a label cut by its block does not touch the next one
    let x0 = -1e9, x1 = 1e9, y0 = -1e9, y1 = 1e9; for (let p = e; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.overflowX === 'visible' && c.overflowY === 'visible') continue; const r = p.getBoundingClientRect(); x0 = Math.max(x0, r.left); x1 = Math.min(x1, r.right); y0 = Math.max(y0, r.top); y1 = Math.min(y1, r.bottom); }
    for (const n of propio) { const rg = document.createRange(); rg.selectNodeContents(n); for (const q0 of rg.getClientRects()) { const q = { left: Math.max(q0.left, x0), right: Math.min(q0.right, x1), top: Math.max(q0.top, y0), bottom: Math.min(q0.bottom, y1) }; if (q.right - q.left < 1 || q.bottom - q.top < 1) continue;
      if (q.right > W + 1 || q.left < -1) out.push(['texto fuera de la pantalla', `${firma(e)} «${n.nodeValue.trim().slice(0, 40)}»`]);
      cajas.push({ e, q, t: n.nodeValue.trim().slice(0, 28) }); } } }
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) { const a = cajas[i], b = cajas[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const x = Math.min(a.q.right, b.q.right) - Math.max(a.q.left, b.q.left), y = Math.min(a.q.bottom, b.q.bottom) - Math.max(a.q.top, b.q.top);
    if (x > 2 && y > 3) out.push(['textos encimados', `${firma(a.e)} «${a.t}» con ${firma(b.e)} «${b.t}»`]); }
  return out; };
