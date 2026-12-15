// Chrome and small parts shared by the four screens: the wood top bar, the charcoal band, headings, buttons, legends,
// and the phone's top bar and bottom tabs.
import { C, IC } from './kit.mjs';
import { leido } from './dia.mjs';

export const cssComun = `
.top { background: ${C.madera}; color: ${C.papel}; }
.top-in { max-width: 1440px; margin: 0 auto; padding: 0 40px; min-height: 58px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 36px; }
.marca { display: flex; align-items: center; gap: 10px; }
.marca-n { font-size: 25px; line-height: 1; color: ${C.papel}; }
.nav { display: flex; flex-wrap: wrap; gap: 4px 28px; flex: 1 1 auto; }
.nav-a { display: flex; align-items: center; gap: 7px; min-height: 58px; font-size: 15px; font-weight: 550; color: #b9b2a4; }
.nav-on { color: ${C.papel}; box-shadow: inset 0 -2px 0 ${C.papel}; }
.nav-n { font-size: 12px; font-weight: 700; background: ${C.etiqueta3}; color: ${C.papel}; border-radius: 9px; padding: 1px 7px; }
.top-d { display: flex; align-items: center; gap: 14px; }
.top-nota { font-size: 13px; color: #b9b2a4; }
.ib { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 10px; border: 0; background: transparent; color: ${C.papel}; }
.btn-papel { display: flex; align-items: center; gap: 7px; height: 38px; padding: 0 14px 0 11px; border-radius: 10px; border: 0; background: ${C.papel}; color: ${C.tinta}; font-size: 14.5px; font-weight: 650; }
.yo { width: 34px; height: 34px; border-radius: 50%; background: ${C.etiqueta}; color: ${C.papel}; display: grid; place-items: center; font-size: 14px; font-weight: 700; }

.banda { background: ${C.etiqueta}; color: ${C.papel}; }
.banda-in { max-width: 1440px; margin: 0 auto; padding: 22px 40px 28px; display: flex; flex-direction: column; gap: 22px; }
.titulo { display: flex; align-items: center; gap: 12px; }
.titulo-t { font-size: 44px; line-height: 1.04; color: ${C.papel}; }
.titulo-b { flex: none; width: 38px; height: 38px; border-radius: 50%; border: 1px solid ${C.etiqueta3}; background: transparent; color: ${C.papel}; display: grid; place-items: center; }
.cuerpo { max-width: 1440px; margin: 0 auto; padding: 36px 40px 72px; display: flex; flex-direction: column; gap: 52px; }
.h2 { font-size: 28px; line-height: 1.12; color: ${C.tinta}; }
.h3 { font-size: 23px; line-height: 1.15; color: ${C.tinta}; }
.sub { font-size: 14.5px; color: ${C.muted}; }
.b { display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border-radius: 9px; border: 1px solid ${C.raya2}; background: ${C.hoja}; font-size: 14px; font-weight: 650; color: ${C.tinta}; white-space: nowrap; }
.b-i { width: 36px; padding: 0; justify-content: center; }
.b-p { background: ${C.tinta}; border-color: ${C.tinta}; color: ${C.hoja}; }
.b-s { height: 32px; font-size: 13.5px; padding: 0 11px; }
.b-i2 { width: 32px; padding: 0; justify-content: center; }
.ley { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px; color: ${C.tenue}; }
.ley-i { display: flex; align-items: center; gap: 6px; }
.sw { flex: none; width: 10px; height: 10px; border-radius: 3px; display: block; }
.sube { color: ${C.ok}; } .baja { color: ${C.mal}; }
.delta { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; white-space: nowrap; }

.m-acd { border-bottom: 1px solid ${C.raya}; }
.m-acd-u { border-bottom: 0; }
.m-acd-b { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; width: 100%; min-height: 48px; padding: 14px 0; border: 0; background: transparent; color: ${C.tinta}; text-align: left; }
.m-acd-x { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.m-acd-t { font-size: 22px; line-height: 1.15; }
.m-acd-s { font-size: 15px; color: ${C.tinta2}; }
.m-acd-i { flex: none; display: grid; place-items: center; width: 24px; height: 28px; }
.m-acd-c { display: flex; flex-direction: column; gap: 12px; padding: 0 0 20px; }
.m-top { background: ${C.madera}; color: ${C.papel}; display: flex; align-items: center; justify-content: space-between; padding: 0 8px 0 16px; min-height: 52px; }
.m-marca-n { font-size: 22px; line-height: 1; color: ${C.papel}; }
.m-ib { width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: ${C.papel}; border-radius: 12px; }
.m-pie { display: flex; background: ${C.hoja}; border-top: 1px solid ${C.raya2}; padding: 4px 6px 8px; }
.m-tab { flex: 1; min-height: 52px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 12px; font-weight: 600; color: ${C.muted}; position: relative; }
.m-tab-on { color: ${C.tinta}; font-weight: 700; }
.m-tab-n { position: absolute; top: 4px; left: 50%; margin-left: 6px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 9px; background: ${C.tinta}; color: ${C.hoja}; font-size: 11px; font-weight: 700; display: grid; place-items: center; }
`;

const SECCIONES = [['reservas', 'Reservas', 'campana'], ['ventas', 'Ventas', 'ventas'], ['mensajes', 'Mensajes', 'chat'], ['resenas', 'Reseñas', 'estrella']];

/** Desktop top bar. One slim row gives the page its whole width (today's app spends 184 px on a sidebar). */
export function barra(actual, { nota = leido, nueva = true } = {}) {
  return `<header class="top"><div class="top-in">
  <div class="marca">${IC.pulso(22)}<span class="marca-n bodoni">Pulso</span></div>
  <nav class="nav" aria-label="Secciones">${SECCIONES.map(([k, t]) => `<a class="nav-a${k === actual ? ' nav-on' : ''}" href="#${k}"${k === actual ? ' aria-current="page"' : ''}>${t}${k === 'mensajes' ? '<span class="nav-n">3</span>' : ''}</a>`).join('')}</nav>
  <div class="top-d"><span class="top-nota">${nota}</span><button class="ib" type="button" aria-label="Actualizar">${IC.giro(20)}</button>${nueva ? `<button class="btn-papel" type="button">${IC.mas(18)}Nueva reservación</button>` : ''}<span class="yo" role="img" aria-label="Eric">E</span></div>
</div></header>`;
}

/** Phone top bar: the mark and two actions. */
export function barraM({ nueva = true } = {}) {
  return `<header class="m-top"><div class="marca">${IC.pulso(19)}<span class="m-marca-n bodoni">Pulso</span></div><div style="display: flex">${nueva ? `<button class="m-ib" type="button" aria-label="Nueva reservación">${IC.mas(22)}</button>` : ''}<button class="m-ib" type="button" aria-label="Actualizar">${IC.giro(21)}</button></div></header>`;
}

/** Phone bottom tabs. */
export function pieM(actual) {
  return `<nav class="m-pie" aria-label="Secciones">${SECCIONES.map(([k, t, i]) => `<a class="m-tab${k === actual ? ' m-tab-on' : ''}" href="#${k}"${k === actual ? ' aria-current="page"' : ''}>${IC[i](22)}<span>${t}</span>${k === 'mensajes' ? '<span class="m-tab-n">3</span>' : ''}</a>`).join('')}</nav>`;
}

/** One foldable block on the phone: its title and its one-line finding always show; the detail opens under it. */
export const acordeon = (titulo, resumen, contenido, { abierto = false, ultimo = false } = {}) => `<div class="m-acd${ultimo ? ' m-acd-u' : ''}"><button class="m-acd-b" type="button" aria-expanded="${abierto}"><span class="m-acd-x"><span class="m-acd-t bodoni bodoni-t">${titulo}</span><span class="m-acd-s">${resumen}</span></span><span class="m-acd-i">${abierto ? IC.arriba(22) : IC.abajo(22)}</span></button>${abierto ? `<div class="m-acd-c">${contenido}</div>` : ''}</div>`;
