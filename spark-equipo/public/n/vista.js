// What the live screens share: reading a tapped control and saving.
import { guarda } from './vivo.js';

export const texto = (e) => e.textContent.replace(/\s+/g, ' ').trim();
// Saving from a live screen: once at a time, and what the server says when it refuses goes under the field (est.error).
export async function salva(est, ruta, cuerpo, luego) {
  if (est.guardando) return false;
  est.guardando = true;
  try { await guarda(ruta, cuerpo); est.error = ''; if (luego) luego(); } catch (err) { est.error = err.message; } finally { est.guardando = false; }
  return true;
}
// The same, for a screen with several fields: `donde` receives what the server says when it refuses.
export async function manda(est, ruta, cuerpo, donde, luego) {
  if (est.guardando) return false;
  est.guardando = true;
  try { await guarda(ruta, cuerpo); if (luego) luego(); } catch (err) { donde(err.message); } finally { est.guardando = false; }
  return true;
}
// The button or link tapped, and the group of choices it belongs to (buttons side by side, one of them pressed), if any.
export const tocado = (e) => { const b = e.target.closest('button, a'), g = b && b.tagName === 'BUTTON' && !b.closest('nav, header') ? b.parentElement : null;
  return { b, t: b ? texto(b) : '', grupo: g && g.querySelector(':scope > [aria-pressed="true"]') ? g : null }; };

// The sort-and-filter sheet over the computer's page: the sheet's own panel, in a veil that closes on a tap.
export const encima = (html) => {
  const s = html.slice(html.indexOf('<section role="dialog"'), html.lastIndexOf('</div>')).replace('border-radius: 18px 18px 0 0;', 'border-radius: 18px;');
  return `\n<div class="encima encima-pide" style="position: fixed; inset: 0; z-index: 40; background: rgba(28,26,24,.45); display: flex; justify-content: center; align-items: flex-start; padding: 72px 16px 24px; overflow: auto;"><div style="width: min(460px, 100%);">${s}</div></div>`;
};
