// CRM as a section of Pulso (Eric, 15 Dec: "maybe we need a CRM menu section, so it's easier to access so each person
// can access their own CRM based on them being logged in"). The list each person opens today from a no-login link
// becomes a section behind the Hub's Google sign-in: "Las mías" for whoever signed in, the team's list beside it, and
// "Equipos" for managers (the page drawn under Mensajes would move here). Same sample as Mensajes and the personal list.
import { C, IC, IC2, T, esc, mil, enLinea, vistasNav, barra } from './mz.mjs';
import { paginas as LIS, leads, suma, cartas, gh, linT, cssTel, cssTelF, BL as B } from './mz-lis.mjs';
import { EQ, EQS, GENTE } from './mz-men.mjs';
import { barraTel } from '../u/base.mjs';

const cambia = (h, a, b) => { if (!h.includes(a)) throw new Error(`no encontré: ${a.slice(0, 70)}`); return h.replace(a, b); };

// ---------- computer: Melanie (Gerencia, head of Eventos) ----------
const cssCrm = `
.zc-yo { display: inline-flex; align-items: center; gap: 9px; }
.zc-yo-n { font-size: 14px; font-weight: 600; color: ${C.papel}; white-space: nowrap; }
@media (max-width: 1180px) { .zc-yo-n { display: none; } }
`;
/** The top bar with CRM in the menu. `ventas` false for Gerencia, who has no Ventas section today. */
const barraCrm = ({ quien, inicial, ventas }) => { let h = barra('', { nota: 'Chat y correo, leídos hace 12 min' });
  const men = '<a class="nav-a" href="#mensajes">Mensajes<span class="nav-n">3</span></a>';
  h = cambia(h, men, `${men}<a class="nav-a nav-on" href="#crm" aria-current="page">CRM</a>`);
  if (!ventas) h = cambia(h, '<a class="nav-a" href="#ventas">Ventas</a>', '');
  h = cambia(h, 'Nueva reservación', 'Agregar un cliente');
  return cambia(h, '<span class="yo" role="img" aria-label="Eric">E</span>', `<span class="zc-yo"><span class="zc-yo-n">${quien}</span><span class="yo" role="img" aria-label="Sesión de ${quien}">${inicial}</span></span>`); };
const buscar = `<div class="z-bus" role="search">${IC.lupa(17)}<span>Buscar por nombre o tema</span></div>`;
let pc = LIS['Hibrido-lista'].html.replace(/<header class="top">[\s\S]*?<\/header>/, barraCrm({ quien: 'Melanie Harris', inicial: 'M', ventas: false }));
pc = cambia(pc, vistasNav([['Todas'], ['Las mías']], 'Todas', buscar, 'De quién'), vistasNav([['Las mías'], ['Eventos'], ['Equipos']], 'Eventos', buscar, 'Qué lista ver'));
pc = cambia(pc, 'Esta liga abre solo lo de Eventos. Vale hasta el 17 de febrero; después se pide una nueva.', 'Entraste con tu cuenta de Google. Aquí está lo de Eventos, y cada cambio queda con tu nombre.');
if (!pc.includes('href="#crm"')) throw new Error('la barra no cambió');

// ---------- phone: Luis, who gets only the CRM ----------
const LUIS = 'Luis Quezada', mias = leads.filter((x) => x.dueno === LUIS), de = (...s) => mias.filter((x) => s.includes(x.st));
const M = { atender: de('tarde'), contacto: de('contactado'), propuesta: de('propuesta'), cerradas: mias.filter((x) => x.cerrada), ganadas: de('ganada'), perdidas: de('perdida') }, abiertas = mias.filter((x) => !x.cerrada);
const etapasDe = (xs) => `<div class="zl-et" role="group" aria-label="Las etapas, con cuántas hay y cuánto valen">${xs.map(([t, n, v]) => `<a class="zl-e" href="#${esc(t)}"><span class="zl-e-t">${t}</span><span class="zl-e-n cif tab">${n}</span><span class="zl-e-v tab">${v}</span></a>`).join('')}</div>`;
// on "Las mías" every card is his: the owner line would repeat his name on each one
const sinDueno = (h) => h.replaceAll(`<span><span class="mut">La tiene</span> <span class="neg">${LUIS}</span></span>`, '<span></span>');
const bandaLuis = `<section class="m-banda" aria-label="Cómo van las conversaciones de Luis">
  <div>
    <div class="m-clima">${IC.grupo(17)}<span>Eventos. Entraste con tu cuenta de Google.</span></div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">${LUIS}</h1></div>
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${M.atender.length}</div>
    <div><div class="m-heroe-t">persona espera tu respuesta</div><p class="m-heroe-s">Lucía Herrera, desde el jueves.</p></div>
  </div>
  ${etapasDe([['Por atender', M.atender.length, mil(suma(M.atender))], ['En contacto', M.contacto.length, mil(suma(M.contacto))], ['Propuesta', M.propuesta.length, 'ninguna'], ['Cerradas', M.cerradas.length, `${M.ganadas.length} ganada`]])}
  <div>
    <div class="m-fila"><span>En juego</span><span class="m-fila-v cif tab">${mil(suma(abiertas))} <span class="m-fila-u">${abiertas.length} abiertas</span></span></div>
    <div class="m-fila" style="padding-bottom: 0"><span>Ganado en 30 días</span><span class="m-fila-v cif tab">${mil(suma(M.ganadas))} <span class="m-fila-u">${M.ganadas.length} de ${M.cerradas.length}</span></span></div>
  </div>
</section>`;
const cuerpoLuis = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Las conversaciones de Luis">
    <div style="padding: 14px 16px 2px">
      <a class="p-brief" href="#porresolver">${IC2.alerta(22)}<span class="p-brief-t"><span class="neg t-mal">Por resolver, 2</span><span class="sm mut">1 sin respuesta hace 2 días y 1 sin movimiento hace 9</span></span>${IC2.der(20)}</a>
    </div>
    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Conversaciones</h2></div>
    <div class="p-herr"><button class="bt" type="button">${IC2.mas(18)}Agregar un cliente</button></div>
    ${gh('Por atender', `1 persona, ${mil(suma(M.atender))}`, true)}
    ${sinDueno(cartas(M.atender))}
    ${gh('En contacto', `2 conversaciones, ${mil(suma(M.contacto))}`)}
    ${sinDueno(cartas(M.contacto))}
    <div style="padding: 0 16px; border-top: 1px solid ${B.raya}"><button class="br-pl" type="button" aria-expanded="false"><span class="br-plt">Cerradas</span><span class="br-n">1 ganada y 1 perdida en 30 días</span><span class="br-plc">${IC2.abajo(16)}</span></button></div>
    <div class="pie" style="border-top: 1px solid ${B.raya}"><span>Aquí está solo lo tuyo. En “Eventos” está lo de todo el equipo.</span><span>Cada cambio queda con tu nombre.</span></div>
  </section>
</main></div>`;

// ---------- phone: Eric (Administración), the teams ----------
const cssQ = `
.zq { display: flex; flex-direction: column; gap: 7px; padding: 14px 16px 15px; border-top: 1px solid ${B.raya}; color: ${B.tinta}; }
.zq-1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.zq-n { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
.zq-sw { flex: none; width: 10px; height: 10px; border-radius: 3px; }
.zq-v { font-size: 22px; line-height: 1; }
.zq-2 { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; font-size: 14px; }
.zq-h { padding: 22px 16px 12px; display: flex; flex-direction: column; gap: 4px; }
`, linQ = (h) => enLinea(h, cssTelF + cssQ);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const equipo = ([k, pa, desde, ec, juego, ganado, perdido]) => { const [nombre, color, gente] = EQ[k], nada = !pa && !ec;
  return `<a class="zq" href="#${k}" aria-label="${esc(`Abrir la lista de ${nombre}`)}">
    <span class="zq-1"><span class="zq-n"><span class="zq-sw" style="background: ${color}"></span><span class="tit">${nombre}</span></span>${juego ? `<span style="white-space: nowrap"><span class="fig zq-v">${mil(juego)}</span> <span class="sm sec">en juego</span></span>` : ''}</span>
    <span class="sec" style="font-size: 14px">${gente}</span>
    <span class="zq-2">${pa ? `<span class="chip c-mal">${IC2.equis(14)}${pa} por atender, ${desde === 'hoy' ? 'de hoy' : `hace ${desde}`}</span>` : ''}${ec ? `<span>${ec} en contacto</span>` : ''}${nada ? '<span class="mut">Nada abierto</span>' : ''}</span>
    ${ganado || perdido ? `<span class="sm mut">En 30 días: ${[ganado ? `ganado ${mil(ganado)}` : '', perdido ? `perdido ${mil(perdido)}` : ''].filter(Boolean).join(' y ')}</span>` : ''}
  </a>`; };
const persona = ([n, e, ab, pa, ojo, , c]) => `<a class="zq" href="#${esc(n)}" aria-label="${esc(`Abrir la lista de ${n}`)}">
    <span class="zq-1"><span class="tit">${n}</span>${ab ? `<span style="white-space: nowrap"><span class="fig zq-v">${ab}</span> <span class="sm sec">${ab === 1 ? 'abierta' : 'abiertas'}</span></span>` : '<span class="sm mut">Nada abierto</span>'}</span>
    <span class="sec" style="font-size: 14px">${e}</span>
    ${ojo ? `<span class="t-${c} neg" style="font-size: 14px">${ojo}</span>` : ''}
  </a>`;
const totAtender = EQS.reduce((s, x) => s + x[1], 0), totJuego = EQS.reduce((s, x) => s + x[4], 0), totGanado = EQS.reduce((s, x) => s + x[5], 0);
const bandaEq = `<section class="m-banda" aria-label="Cómo van los equipos">
  <div>
    <div class="m-clima">${IC.grupo(17)}<span>${EQS.length} equipos. Lo abierto y quién lo tiene.</span></div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">Equipos</h1></div>
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${totAtender}</div>
    <div><div class="m-heroe-t">personas esperan respuesta</div><p class="m-heroe-s">La que más lleva: Lucía Herrera, 2 días. La tiene Luis.</p></div>
  </div>
  <div>
    <div class="m-fila"><span>En juego</span><span class="m-fila-v cif tab">${mil(totJuego)} <span class="m-fila-u">11 abiertas</span></span></div>
    <div class="m-fila" style="padding-bottom: 0"><span>Ganado en 30 días</span><span class="m-fila-v cif tab">${mil(totGanado)} <span class="m-fila-u">4 de 6</span></span></div>
  </div>
</section>`;
const cuerpoEq = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Los equipos y las personas">
    <div class="zq-h"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Por equipo</h2><span class="sm mut">Toca un equipo para abrir su lista.</span></div>
    ${EQS.map(equipo).join('\n')}
    <div class="zq-h" style="border-top: 1px solid ${B.raya}"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Por persona</h2><span class="sm mut">Lo que cada quien tiene abierto, sin importar el equipo.</span></div>
    ${GENTE.map(persona).join('\n')}
    <div class="pie" style="border-top: 1px solid ${B.raya}"><span>Chat y correo, leídos hace 12 min.</span></div>
  </section>
</main></div>`;
const SEC5 = [['reservas', 'Reservas', 'campana'], ['ventas', 'Ventas', 'ventas'], ['mensajes', 'Mensajes', 'chat'], ['crm', 'CRM', 'grupo'], ['resenas', 'Reseñas', 'estrella']];
const navTel5 = (actual) => `<nav class="p-nav" aria-label="Secciones">${SEC5.map(([k, t, i]) => `<a class="p-nav-a${k === actual ? ' p-nav-on' : ''}" href="#${k}"${k === actual ? ' aria-current="page"' : ''}>${IC2[i](22)}<span>${t}</span>${k === 'mensajes' ? '<span class="p-nav-n">3</span>' : ''}</a>`).join('')}</nav>`;

export const paginas = {
  'Hibrido-crm': { css: LIS['Hibrido-lista'].css + cssCrm, html: pc, meta: { archivo: 'Hibrido-crm', titulo: 'CRM dentro de Pulso: Eventos, con la sesión de Melanie', w: 1440, pagina: true } },
  'Hibrido-tel-crm': { css: cssTel, html: `<div class="pg movil">
${linT(barraTel(B, ['Las mías', 'Eventos'], 'Las mías', 'Qué lista ver'))}
${bandaLuis}
${linT(cuerpoLuis)}
</div>`, meta: { archivo: 'Hibrido-tel-crm', titulo: 'CRM dentro de Pulso en teléfono: lo de Luis, con su sesión', w: 390 } },
  'Hibrido-tel-crm-equipos': { css: cssTel, html: `<div class="pg movil">
${linT(barraTel(B, ['Las mías', 'Equipos'], 'Equipos', 'Qué ver'))}
${bandaEq}
${linQ(cuerpoEq)}
${linT(navTel5('crm'))}
</div>`, meta: { archivo: 'Hibrido-tel-crm-equipos', titulo: 'CRM dentro de Pulso en teléfono: equipos, con la sesión de Eric', w: 390 } },
};
