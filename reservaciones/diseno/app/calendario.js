// The house's own date picker (Eric, 17 Dec 2026: the browser's "looks like Windows 95" and opened in the screen's top
// left corner). On a computer it opens under the button that asked for it; on a phone it rises from the bottom as a
// sheet with 44 px days. Weeks start on Monday, as the app's weeks do; Mondays and Tuesdays, when the winery is closed,
// are quiet but can still be picked. When the caller can count something per day (people booked), each day shows it.
//   abrirCalendario({ ancla, valor, hoy, alElegir, contar, titulo, nota })
//     ancla     the element it hangs from (and gets the focus back when it closes)
//     valor     the date picked now (YYYY-MM-DD), or ''
//     contar    optional: (mes) => Promise<Map(fecha -> number)>, drawn small under each day
//     nota      optional: what that number is, under the grid
//     alVaciar  optional: a field that may stay empty gets a "Sin fecha" button
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const C = { hoja: '#fdfcf9', tinta: '#1c1a18', mut: '#69635a', tenue: '#b4ad9f', raya: '#d2ccbe', acento: '#0a6f7c', acentoS: '#9fd3d8' };
const mesMas = (m, n) => { const [y, x] = m.split('-').map(Number); return new Date(Date.UTC(y, x - 1 + n, 1)).toISOString().slice(0, 7); };
const sumar = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const dow = (f) => new Date(`${f}T12:00:00Z`).getUTCDay();
const flecha = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

let abierto = null;
export function cerrarCalendario(devolver = true) {
  if (!abierto) return; const { raiz, fuera, tecla, ancla, quitar } = abierto; abierto = null;
  raiz.remove(); document.removeEventListener('pointerdown', fuera, true); document.removeEventListener('keydown', tecla, true); removeEventListener('resize', quitar);
  if (devolver && ancla && ancla.isConnected) ancla.focus({ preventScroll: true });
}

export function abrirCalendario({ ancla, valor = '', hoy, alElegir, contar = null, titulo = 'Elegir fecha', nota = '', alVaciar = null }) {
  cerrarCalendario(false);
  const tel = matchMedia('(max-width: 699px)').matches || !matchMedia('(pointer: fine)').matches;
  let mes = (valor || hoy).slice(0, 7), foco = valor || hoy;
  const cuentas = new Map();
  const raiz = document.createElement('div'); raiz.id = 'cal-p';
  raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', tel ? 'true' : 'false'); raiz.setAttribute('aria-label', titulo);
  const caja = document.createElement('div');
  const celda = tel ? 46 : 40;
  caja.style.cssText = tel
    ? `position: fixed; left: 0; right: 0; bottom: 0; z-index: 81; background: ${C.hoja}; border-radius: 18px 18px 0 0; padding: 10px 16px calc(16px + env(safe-area-inset-bottom)); box-shadow: 0 -10px 30px rgba(28,26,24,.18); font: 15px/1.4 Archivo, system-ui, sans-serif; color: ${C.tinta};`
    : `position: absolute; z-index: 81; width: ${celda * 7 + 28}px; background: ${C.hoja}; border: 1px solid ${C.raya}; border-radius: 14px; padding: 12px 14px 12px; box-shadow: 0 18px 40px rgba(28,26,24,.22), 0 2px 6px rgba(28,26,24,.08); font: 15px/1.4 Archivo, system-ui, sans-serif; color: ${C.tinta};`;
  if (tel) { const fondo = document.createElement('div'); fondo.dataset.fondo = ''; fondo.style.cssText = 'position: fixed; inset: 0; z-index: 80; background: rgba(28,26,24,.42);'; raiz.append(fondo); }
  raiz.append(caja);

  function pintar() {
    const ini = `${mes}-01`, primero = sumar(ini, -((dow(ini) + 6) % 7)), [y, m] = mes.split('-').map(Number);
    const finMes = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10), semanas = Math.ceil(((dow(ini) + 6) % 7 + Number(finMes.slice(8))) / 7);
    let filas = '';
    for (let s = 0; s < semanas; s++) {
      filas += '<tr>';
      for (let d = 0; d < 7; d++) {
        const f = sumar(primero, s * 7 + d), fuera = f.slice(0, 7) !== mes, w = dow(f), cerrado = w === 1 || w === 2, sel = f === valor, esHoy = f === hoy, n = cuentas.get(f);
        if (fuera) { filas += '<td></td>'; continue; }
        const color = sel ? C.hoja : cerrado ? C.tenue : C.tinta;
        const aria = `${DIAS[w]} ${Number(f.slice(8))} de ${MESES[m - 1]}${esHoy ? ', hoy' : ''}${cerrado ? ', cerrado' : ''}${n ? `, ${n} con reservación` : ''}`;
        filas += `<td style="padding: 1px; text-align: center;"><button type="button" data-f="${f}" tabindex="${f === foco ? 0 : -1}" aria-label="${aria}"${sel ? ' aria-pressed="true"' : ''}
          style="width: 100%; height: ${celda}px; min-width: ${celda}px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0; border: 0; border-radius: 10px; cursor: pointer;
          background: ${sel ? C.tinta : 'transparent'}; color: ${color}; ${esHoy && !sel ? `box-shadow: inset 0 0 0 1.5px ${C.tinta};` : ''} font: ${sel || esHoy ? 700 : 550} 15px/1 Archivo, system-ui, sans-serif; font-variant-numeric: tabular-nums;">
          <span>${Number(f.slice(8))}</span>${n ? `<span style="font-size: 10.5px; font-weight: 650; margin-top: 3px; color: ${sel ? C.acentoS : C.acento};">${n}</span>` : contar ? '<span style="font-size: 10.5px; margin-top: 3px;">&nbsp;</span>' : ''}</button></td>`;
      }
      filas += '</tr>';
    }
    const nombre = `${MESES[m - 1].charAt(0).toUpperCase()}${MESES[m - 1].slice(1)} ${y}`, redondo = 'width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%; border: 1px solid ' + C.raya + '; background: transparent; color: ' + C.tinta + '; cursor: pointer;';
    caja.innerHTML = `${tel ? `<div style="width: 40px; height: 4px; border-radius: 2px; background: ${C.raya}; margin: 0 auto 10px;"></div>` : ''}
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
        <span aria-live="polite" style="font-family: 'Bodoni Moda', 'Bodoni 72', Didot, serif; font-weight: 500; font-variation-settings: 'opsz' 28; font-size: ${tel ? 24 : 21}px; line-height: 1.1;">${nombre}</span>
        <span style="display: flex; gap: 6px;"><button type="button" data-ir="-1" aria-label="Mes anterior" style="${redondo}">${flecha('m15 6-6 6 6 6')}</button><button type="button" data-ir="1" aria-label="Mes siguiente" style="${redondo}">${flecha('m9 6 6 6-6 6')}</button></span>
      </div>
      <table role="grid" style="width: 100%; border-collapse: collapse; table-layout: fixed;"><thead><tr>${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => `<th scope="col" abbr="${DIAS[(i + 1) % 7]}"${i < 2 ? ' title="Cerrado"' : ''} style="padding: 4px 0 6px; font-size: 12.5px; font-weight: 650; color: ${i < 2 ? C.tenue : C.mut};">${d}</th>`).join('')}</tr></thead><tbody>${filas}</tbody></table>
      <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid ${C.raya}; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px;">
        ${nota && tel ? `<p style="flex: 1 1 100%; margin: 0; font-size: 13px; color: ${C.mut};"><b style="color: ${C.acento};">En azul:</b> ${nota}.</p>` : ''}
        <span style="display: flex; gap: 8px;">
          <button type="button" data-hoy style="min-height: ${tel ? 44 : 34}px; padding: 0 ${tel ? 16 : 4}px; border: ${tel ? `1px solid ${C.raya}` : 0}; border-radius: 9px; background: transparent; color: ${C.acento}; font: 650 14.5px Archivo, system-ui, sans-serif; cursor: pointer;">Hoy</button>
          ${alVaciar ? `<button type="button" data-vaciar style="min-height: ${tel ? 44 : 34}px; padding: 0 ${tel ? 16 : 8}px; border: ${tel ? `1px solid ${C.raya}` : 0}; border-radius: 9px; background: transparent; color: ${C.mut}; font: 650 14.5px Archivo, system-ui, sans-serif; cursor: pointer;">Sin fecha</button>` : ''}
        </span>
        ${nota && !tel ? `<span style="font-size: 12.5px; color: ${C.mut};"><b style="color: ${C.acento};">En azul:</b> ${nota}.</span>` : ''}
        ${tel ? `<button type="button" data-cerrar style="min-height: 44px; padding: 0 16px; border: 1px solid ${C.raya}; border-radius: 9px; background: transparent; color: ${C.tinta}; font: 650 14.5px Archivo, system-ui, sans-serif;">Cerrar</button>` : ''}
      </div>`;
  }
  function contarMes() {
    if (!contar) return; const m = mes;
    Promise.resolve(contar(m)).then((mapa) => { if (!mapa || !abierto || abierto.raiz !== raiz) return; for (const [f, n] of mapa) cuentas.set(f, n); if (mes === m) { pintar(); enfocar(false); } }).catch(() => {});
  }
  function enfocar(mover = true) { const b = caja.querySelector(`button[data-f="${foco}"]`) || caja.querySelector('button[data-f]'); if (b && mover) b.focus({ preventScroll: true }); }
  function irA(f, mover = true) { foco = f; if (f.slice(0, 7) !== mes) { mes = f.slice(0, 7); pintar(); contarMes(); } else for (const b of caja.querySelectorAll('button[data-f]')) b.tabIndex = b.dataset.f === f ? 0 : -1; enfocar(mover); }
  function elegir(f) { cerrarCalendario(true); alElegir(f); }

  caja.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) { elegir(b.dataset.f); return; }
    if (b.dataset.ir) { mes = mesMas(mes, Number(b.dataset.ir)); foco = `${mes}-01`; pintar(); contarMes(); return; }
    if (b.hasAttribute('data-hoy')) { if (mes !== hoy.slice(0, 7)) { mes = hoy.slice(0, 7); pintar(); contarMes(); } foco = hoy; enfocar(); return; }
    if (b.hasAttribute('data-vaciar')) { cerrarCalendario(true); alVaciar(); return; }
    if (b.hasAttribute('data-cerrar')) cerrarCalendario(true);
  });
  raiz.addEventListener('click', (e) => { if (e.target.hasAttribute && e.target.hasAttribute('data-fondo')) cerrarCalendario(true); });
  const fuera = (e) => { if (!tel && !raiz.contains(e.target) && !(ancla && ancla.contains(e.target))) cerrarCalendario(false); };
  const tecla = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); cerrarCalendario(true); return; }
    const en = e.target.closest && e.target.closest('#cal-p button[data-f]'); if (!en) return;
    const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (paso) { e.preventDefault(); irA(sumar(en.dataset.f, paso)); return; }
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); const m = mesMas(en.dataset.f.slice(0, 7), e.key === 'PageUp' ? -1 : 1), d = Math.min(Number(en.dataset.f.slice(8)), Number(new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).toISOString().slice(8, 10))); irA(`${m}-${String(d).padStart(2, '0')}`); return; }
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); const w = (dow(en.dataset.f) + 6) % 7; irA(sumar(en.dataset.f, e.key === 'Home' ? -w : 6 - w)); }
  };
  const quitar = () => { if (!tel) cerrarCalendario(false); };
  document.body.append(raiz); pintar();
  if (!tel && ancla) {                                          // under the button, inside the window
    const r = ancla.getBoundingClientRect(), w = caja.offsetWidth, h = caja.offsetHeight;
    const izq = Math.max(8, Math.min(r.left + scrollX + r.width / 2 - w / 2, scrollX + innerWidth - w - 8));
    const abajo = r.bottom + 8 + h <= innerHeight || r.top - 8 - h < 0;
    caja.style.left = `${Math.round(izq)}px`; caja.style.top = `${Math.round(abajo ? r.bottom + scrollY + 8 : r.top + scrollY - 8 - h)}px`;
  }
  abierto = { raiz, fuera, tecla, ancla, quitar };
  document.addEventListener('pointerdown', fuera, true); document.addEventListener('keydown', tecla, true); addEventListener('resize', quitar);
  enfocar(); contarMes();
}
