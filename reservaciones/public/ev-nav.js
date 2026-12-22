// The events app's places, the same bar on every page (Inicio, Buzón, Prospectos, Mi mes, Recursos): at the bottom on
// the phone, on top on the computer. Loaded by eventos.html, mes.html and the list; behind Pulso's own address it does nothing.
const ruta = location.pathname, EN_EVENTOS = !ruta.startsWith('/reservaciones/') && !/^\/s\//.test(ruta), raiz = /\/(prospectos|equipo)\//.test(ruta) ? '../' : './';
const ic = (d) => `<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const L = [['', 'Inicio', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], ['#/buzon', 'Buzón', 'M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5'], ['prospectos/', 'Prospectos', 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.500a3.500 3.500 0 0 1 0 6.200M18 14.500c2 .8 3.200 2.600 3.500 5.500'], ['mes', 'Mi mes', 'M5 20V10M12 20V4M19 20v-7'], ['#/recursos', 'Recursos', 'M4 5h6l2 2h8v12H4z']];
let n = 0;
function aqui() { if (/\/(prospectos|equipo)\//.test(ruta)) return 'prospectos/'; if (/\/mes$/.test(ruta)) return 'mes'; const h = location.hash; return /^#\/buzon/.test(h) ? '#/buzon' : /^#\/recursos/.test(h) ? '#/recursos' : ''; }
function pintar() {
  let nav = document.getElementById('ev-nav'); if (!nav) { nav = document.createElement('nav'); nav.id = 'ev-nav'; nav.setAttribute('aria-label', 'Lugares'); document.body.prepend(nav); }
  const a = aqui(); nav.innerHTML = `<div>${L.map(([h, t, d]) => `<a href="${raiz}${h}"${h === a ? ' aria-current="page"' : ''}><span>${ic(d)}${h === '#/buzon' && n ? `<i aria-hidden="true">${n > 99 ? '99+' : n}</i>` : ''}</span>${t}${h === '#/buzon' && n ? `<em>, ${n} por atender</em>` : ''}</a>`).join('')}</div>`;
}
export function ponCuenta(x) { n = x; if (EN_EVENTOS) pintar(); }
export async function leerCuenta() { try { const r = await fetch(new URL(`${raiz}api/ev/cuenta`, location.href), { cache: 'no-store' }); if (r.ok) ponCuenta((await r.json()).n || 0); } catch { /* the bar works without its number */ } }
if (EN_EVENTOS) {
  const s = document.createElement('style');
  s.textContent = `#ev-nav { background: #261f1a; color: #c4bcaf; font: 600 12px/1.2 Archivo, system-ui, sans-serif; position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; padding-bottom: env(safe-area-inset-bottom); border-top: 1px solid #4a4038; }
#ev-nav > div { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); max-width: 620px; margin: 0 auto; } #ev-nav a { min-height: 58px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: inherit; text-decoration: none; }
#ev-nav a[aria-current] { color: #fff; box-shadow: inset 0 3px 0 #5fc4cf; } #ev-nav a:focus-visible { outline: 3px solid #5fc4cf; outline-offset: -3px; } #ev-nav span { position: relative; display: block; height: 23px; } #ev-nav i { position: absolute; top: -5px; left: 14px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: #c23b25; color: #fff; font: 700 11.5px/18px Archivo, system-ui, sans-serif; text-align: center; }
#ev-nav em { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } body { padding-bottom: calc(59px + env(safe-area-inset-bottom)) !important; }
html.escribe #ev-nav { display: none; }
@media (min-width: 900px) { body { padding-bottom: 0 !important; } #ev-nav, html.escribe #ev-nav { display: block; position: static; border-top: 0; border-bottom: 1px solid #4a4038; font-size: 15px; } #ev-nav > div { display: flex; max-width: 1376px; padding: 0 20px; } #ev-nav a { flex-direction: row; min-height: 48px; gap: 8px; padding: 0 14px; } #ev-nav a[aria-current] { box-shadow: inset 0 -3px 0 #5fc4cf; } #ev-nav a:has(i) { gap: 15px; } }`;
  // it steps aside while something is typed, and comes back a moment after: back at once, it would land under the finger
  // that is tapping the button there
  let t; const campo = (e) => e.target.matches?.('textarea, [contenteditable], input:not([type=checkbox], [type=radio], [type=button])');
  document.addEventListener('focusin', (e) => { if (campo(e)) { clearTimeout(t); document.documentElement.classList.add('escribe'); } });
  document.addEventListener('focusout', (e) => { if (campo(e)) { clearTimeout(t); t = setTimeout(() => document.documentElement.classList.remove('escribe'), 400); } });
  document.head.append(s); pintar(); leerCuenta(); addEventListener('hashchange', pintar);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) leerCuenta(); });
}
